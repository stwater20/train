"""Build the optional /live/ map geometry and preview from published feeds.

python3 tools/build_live_traffic.py /path/to/downloads
Input: Section.xml, SectionShape.xml from https://tisvcloud.freeway.gov.tw/history/motc20/
       GetRoute.gz-blobbus and GetRoute.gz-ntpcbus from
       https://tcgbusfs.blob.core.windows.net/{blobbus,ntpcbus}/GetRoute.gz
       DailyTrainTimetable-Today and DailyTimetable-Today from rail-api.sectools.tw
       (/v3/Rail/TRA/DailyTrainTimetable/Today and /v2/Rail/THSR/DailyTimetable/Today).
"""
import gzip
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1] / 'live'
folder = Path(sys.argv[1])


def save(name, data):
    target = root / (name + '.json')
    target.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(target.name, target.stat().st_size, 'bytes')


def simplify(points):
    """Douglas-Peucker in WGS84, retaining endpoints and bends over about 4 m."""
    (x, y), (u, v) = points[0], points[-1]
    dx, dy = u-x, v-y
    size = dx*dx + dy*dy
    limit = .000036**2
    split = None
    for i, (a, b) in enumerate(points[1:-1], 1):
        t = min(1, max(0, ((a-x)*dx+(b-y)*dy)/(size or 1)))
        d = (a-x-dx*t)**2 + (b-y-dy*t)**2
        if d > limit:
            limit, split = d, i
    if split is None:
        return [points[0], points[-1]]
    return simplify(points[:split+1])[:-1] + simplify(points[split:])


def sections(file):
    return {node.findtext('{*}SectionID'): node for node in ET.parse(folder / (file + '.xml')).getroot()[-1]}


roads = {}
shapes = sections('SectionShape')
for key, metadata in sections('Section').items():
    coords = []
    if key in shapes:
        raw = shapes[key].findtext('{*}Geometry')
        assert raw.startswith('LINESTRING(')
        coords = simplify([list(map(float, xy.split())) for xy in raw[11:-1].split(',')])
        assert all(118 < lon < 123 and 21 < lat < 27 for lon, lat in coords)
    roads[key] = [metadata.findtext('{*}RoadName'), metadata.findtext('{*}RoadDirection'),
                  metadata.findtext('{*}RoadSection/{*}Start'), metadata.findtext('{*}RoadSection/{*}End'), coords]
print('Sections', len(roads), 'with geometry', sum(bool(s[-1]) for s in roads.values()))
save('freeways', roads)

routes = {}
for bucket, city in [('blobbus', 'Taipei'), ('ntpcbus', 'NewTaipei')]:
    with gzip.open(folder / ('GetRoute.gz-' + bucket)) as f:
        data = json.load(f)['BusInfo']
    routes[city] = {str(r['pathAttributeId']): [r['pathAttributeName'] or r['nameZh'], r['departureZh'], r['destinationZh']]
                    for r in data}
save('bus-routes', routes)

# A dated timetable allows a film preview when both live providers are offline.
# It can serve normal queries only on its actual Taiwan service date.
tra = json.loads((folder / 'DailyTrainTimetable-Today').read_text())
hsr = json.loads((folder / 'DailyTimetable-Today').read_text())
assert tra['TrainDate'] == hsr[0]['TrainDate']


def pack(t, field):
    h = t[field]
    stops = [[s['StationID'], (s.get('ArrivalTime') or s['DepartureTime'])[:5],
              (s.get('DepartureTime') or s['ArrivalTime'])[:5]] for s in t['StopTimes']]
    return [h['TrainNo'], str(h.get('TrainTypeCode','')), h.get('TrainTypeName',{}).get('Zh_tw',''),
            h['Direction'], h['StartingStationName']['Zh_tw'], h['EndingStationName']['Zh_tw'], stops]


save('timetable', {'date': tra['TrainDate'], 'tra': [pack(t,'TrainInfo') for t in tra['TrainTimetables']],
                   'thsr': [pack(t,'DailyTrainInfo') for t in hsr]})
