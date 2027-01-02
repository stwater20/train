"""python3 -B tools/test_live_stations.py — 離線測試車站統計更新，不讀取 TDX。"""
import json
import sys
import unittest
from copy import deepcopy
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import call, patch

import build_live_stations as stations


class StationTimetable(unittest.TestCase):
    def setUp(self):
        self.data = {'v': '2026-12-28', 'tra': {'A': {'slug': 'old-name', 'n': 2},
                    'B': {'n': 1}, 'C': {'n': 0}}, 'thsr': {'A': {'n': 1}, 'C': {'n': 0}}}
        info = {'TrainNo': '152', 'Direction': 1, 'EndingStationName': {'Zh_tw': '汐止'}}
        stops = [{'StationID': 'B', 'DepartureTime': '23:50'},
                 {'StationID': 'A', 'DepartureTime': '00:05'}, {'StationID': 'C'}]
        morning = [{'StationID': 'A', 'DepartureTime': '05:24'}, {'StationID': 'C'}]
        self.thsr = [{'TrainDate': '2027-01-02', 'DailyTrainInfo': info, 'StopTimes': morning}]
        tra_info = dict(info, TrainTypeName={'Zh_tw': '自強(特快)'})
        self.tra = {'TrainDate': '2027-01-02', 'UpdateTime': '2026-12-29T06:52:49+08:00',
                    'TrainTimetables': [{'TrainInfo': tra_info, 'StopTimes': stops},
                                        {'TrainInfo': dict(tra_info, TrainNo='153'), 'StopTimes': morning}]}

    def test_update_only_two_timetables(self):
        with TemporaryDirectory() as tmp, patch.object(stations, 'OUT', Path(tmp)/'stations.json'), \
                patch.object(stations, 'get', side_effect=[self.tra, self.thsr]) as get, \
                patch.object(sys, 'argv', ['build_live_stations.py', '--timetables-only']):
            stations.OUT.write_text(json.dumps(self.data))
            stations.main()
            self.assertEqual(get.call_args_list, [call('/v3/Rail/TRA/DailyTrainTimetable/Today', False),
                                                  call('/v2/Rail/THSR/DailyTimetable/Today', False)])
            data = json.loads(stations.OUT.read_text())
            self.assertEqual(data['v'], '2027-01-02')
            station = data['tra']['A']
            self.assertEqual(station['slug'], 'old-name')
            self.assertEqual(station['first'], [['05:24', '自強', '汐止']])
            self.assertEqual(station['last'], [['00:05', '自強', '汐止']])
            self.assertEqual(data['tra']['C']['n'], 0)
            self.assertEqual(data['thsr']['A']['types'], [['高鐵', 1]])

    def test_invalid_data_preserves_previous_snapshot(self):
        before = deepcopy(self.data)
        with self.assertRaises(ValueError):
            stations.update_timetables(self.data, self.tra, self.thsr, date(2027, 1, 3))
        for thsr in [[], self.thsr + [dict(self.thsr[0], TrainDate='2027-01-01')]]:
            with self.assertRaises(ValueError):
                stations.update_timetables(self.data, self.tra, thsr)
        for bad in ['00:40', '25:00']:
            tra = deepcopy(self.tra)
            tra['TrainTimetables'][0]['StopTimes'][0]['DepartureTime'] = bad
            with self.assertRaises(ValueError):
                stations.update_timetables(self.data, tra, self.thsr)
        self.tra['TrainTimetables'].pop(0)  # 缺少 B 站，不能讓既有網址消失
        with self.assertRaises(ValueError):
            stations.update_timetables(self.data, self.tra, self.thsr)
        self.assertEqual(self.data, before)


if __name__ == '__main__':
    unittest.main()
