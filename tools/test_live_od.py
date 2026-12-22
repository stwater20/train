"""python3 -B tools/test_live_od.py — test the fare build without touching TDX or site data."""
import io
import json
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest.mock import patch

import build_live
import build_live_od as builder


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


if __name__ == '__main__':
    unittest.main()
