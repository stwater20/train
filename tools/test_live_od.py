"""python3 -B tools/test_live_od.py — test the fare, timetable and line builds without touching TDX or site data."""
import io
import json
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest.mock import patch

import build_live
import build_live_lines
import build_live_od as builder
from live_line import LINES
from live_route import daytxt, hm, load_od, service, summary


class FareBuild(unittest.TestCase):
    def test_offline_export_and_bounded_refresh(self):
        od = json.loads(builder.OUT.read_text(encoding='utf-8'))
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with patch.multiple(builder, OUT=root/'od.json', FARES=root/'fares.json', CACHE=root/'cache'), patch.multiple(build_live, CACHE=root/'cache', next_call=0), \
                 patch('urllib.request.urlopen') as network, patch('time.sleep') as sleep:
                builder.OUT.write_text(json.dumps(od))
                with patch.object(sys, 'argv', ['build_live_od.py']):
                    builder.main()
                with self.assertRaises(SystemExit):
                    build_live.get('/v3/Rail/TRA/Station')
                network.assert_not_called()
                self.assertEqual(json.loads(builder.FARES.read_text()), od['fares'])

                # A missing fare gets priority. Do not retry, exhaust the batch or erase good prices on 429.
                key = 'tra-1000-4400'
                del od['fares'][key]
                fare = {'TrainType': 3, 'Fares': [{'TicketType': 1, 'FareClass': 1, 'Price': 888}]}
                network.side_effect = [
                    io.BytesIO(json.dumps({'ODFares': [fare]}).encode()),
                    urllib.error.HTTPError('https://example.test/', 429, 'limit', {}, None),
                ]
                self.assertTrue(builder.refresh_fares(od, 1))
                self.assertEqual(network.call_count, 1)
                self.assertTrue(network.call_args.args[0].full_url.endswith('/ODFare/1000/to/4400'))
                self.assertEqual(od['fares'][key]['3'][0], 888)
                before = json.dumps(od['fares'])
                with patch('sys.stderr', new=io.StringIO()):
                    self.assertFalse(builder.refresh_fares(od, 3))
                self.assertEqual(network.call_count, 2)
                self.assertGreater(sleep.call_args.args[0], 14)
                self.assertEqual(json.dumps(od['fares']), before)


ROOT = Path(__file__).resolve().parents[1]
WEEK = ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')


class Timetable(unittest.TestCase):
    def test_running_days(self):
        self.assertEqual(builder.days({'ServiceDay': {d: int(d in ('Saturday', 'Sunday')) for d in WEEK}}), '0000011')
        for mask, zh, en, ja in [('1111111', '每日', 'Daily', '毎日'), ('1111100', '週一至五', 'Mon–Fri', '月〜金'),
                                 ('0000011', '週六、日', 'Sat, Sun', '土・日'), ('1111001', '週一至四、日', 'Mon–Thu, Sun', '月〜木・日')]:
            self.assertEqual([daytxt(mask), daytxt(mask, 'en'), daytxt(mask, 'ja')], [zh, en, ja])

    def test_service_day_keeps_midnight_trains_last(self):
        # 高鐵終點站沒有開車時間；台鐵 00:01 的車是前一天的末班
        stops = builder.tra_stops({'StopTimes': [
            {'StationID': 'a', 'DepartureTime': '23:50'}, {'StationID': 'b', 'ArrivalTime': '00:01', 'DepartureTime': '00:02'},
            {'StationID': 'c', 'ArrivalTime': '00:20'}]})
        late = ('9', '6', 'c', stops, '1111111')
        early = ('1', '6', 'c', [('b', 18000, 18000), ('c', 19200, 19200)], '1111100')
        rows = builder.trips([late, early], 'b', 'c')
        self.assertEqual([(r[3], hm(r[0]), r[1] - r[0]) for r in rows], [('1', '05:00', 1200), ('9', '00:02', 1080)])
        self.assertGreater(builder.service_day(3 * 3600 + 600), builder.service_day(23 * 3600))   # 452 次 03:10 到花蓮
        sv = service(rows)
        self.assertEqual((hm(sv['first']), hm(sv['last'])), ('05:00', '00:02'))
        self.assertIn('週五週末約 1～2 班', sv['cnt'])

    def test_weekday_counts_add_up(self):
        od = load_od(ROOT)
        self.assertTrue(od['general'])
        for key in od['pairs']:
            t = summary(od, key).get('tra')
            if t:
                self.assertEqual(sum(g['n'] for g in t['groups'].values()), t['n'], key)

    def test_lines_match_saved_data(self):
        saved = json.loads(build_live_lines.OUT.read_text(encoding='utf-8'))['lines']
        self.assertEqual(set(saved), {l['slug'] for l in LINES})
        for slug, d in saved.items():
            km = [k for _, k in d['st']]
            self.assertEqual(km, sorted(km), slug)
            for way, rows in d['trains'].items():
                self.assertEqual(len({r[0] for r in rows}), len(rows), slug)
                for no, _, mask, times in rows:
                    t = [x for x in (times if way == '0' else times[::-1]) if x is not None]
                    self.assertGreater(len(t), 1, (slug, no))
                    self.assertEqual(t, sorted(t), (slug, no))
                    self.assertRegex(mask, '^[01]{7}$')
            for o in d['od']:
                for z in filter(None, (o['go'], o['back'])):
                    self.assertLessEqual(z['first'], z['last'], slug)


if __name__ == '__main__':
    unittest.main()
