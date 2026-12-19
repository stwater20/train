"""產生車站列車動態頁用的資料 tools/live_stations.json。

透過 rail-api.sectools.tw（TDX 唯讀代理）抓臺鐵、高鐵的車站、路線站序與當天時刻表，
整理成每站：中英文站名、地址、所在縣市、所屬路線與相鄰車站、一天停靠班數（分車種）、各方向首末班車。
網頁本身仍即時讀資料；這份只是讓每個車站頁有自己的靜態內容（搜尋引擎看得到）。

    python3 tools/build_live_stations.py          # 用快取（tools/.cache/live/）
    python3 tools/build_live_stations.py --fresh  # 重新下載
"""
import json, re, sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_live import get  # noqa: E402  共用下載與快取

OUT = Path(__file__).resolve().parent / 'live_stations.json'
CITY = re.compile(r'^\d*\s*(.{2}[縣市])')


def slugify(en):
    return re.sub(r'[^a-z0-9]+', '-', en.lower()).strip('-')


def city_of(addr):
    m = CITY.match((addr or '').replace('台', '臺'))
    return m.group(1) if m else ''


def summarize(stops_by_station, typename):
    """stops_by_station: sid → [(time, head, type, dir)]"""
    out = {}
    for sid, rows in stops_by_station.items():
        rows.sort()
        types = Counter(typename(r[2]) for r in rows)
        first, last = {}, {}
        for t, head, ty, d in rows:
            first.setdefault(d, (t, typename(ty), head))
            last[d] = (t, typename(ty), head)
        out[sid] = {'n': len(rows), 'types': types.most_common(),
                    'first': [first[d] for d in sorted(first)], 'last': [last[d] for d in sorted(last)]}
    return out


def main():
    fresh = '--fresh' in sys.argv
    data = {'tra': {}, 'thsr': {}}

    # 臺鐵
    st = get('/v3/Rail/TRA/Station', fresh)['Stations']
    lines = {l['LineID']: l['LineName']['Zh_tw'] for l in get('/v3/Rail/TRA/Line', fresh)['Lines']}
    sol = get('/v3/Rail/TRA/StationOfLine', fresh)['StationOfLines']
    tt = get('/v3/Rail/TRA/DailyTrainTimetable/Today', fresh)
    on_line = defaultdict(list)
    for l in sol:
        seq = sorted(l['Stations'], key=lambda s: s['Sequence'])
        for i, s in enumerate(seq):
            nb = [seq[j]['StationID'] for j in (i - 1, i + 1) if 0 <= j < len(seq)]
            on_line[s['StationID']].append([lines.get(l['LineID'], l['LineID']), nb])
    stops = defaultdict(list)
    for t in tt['TrainTimetables']:
        info = t['TrainInfo']
        head = info['EndingStationName']['Zh_tw']
        for s in t['StopTimes'][:-1]:   # 終點站不算「從這站出發」
            stops[s['StationID']].append((s['DepartureTime'], head, info['TrainTypeName']['Zh_tw'], info['Direction']))
    stat = summarize(stops, lambda n: re.sub(r'\(.*\)', '', n))
    for s in st:
        sid = s['StationID']
        data['tra'][sid] = {'name': s['StationName']['Zh_tw'], 'en': s['StationName']['En'], 'slug': slugify(s['StationName']['En']),
                            'city': city_of(s.get('StationAddress')), 'addr': s.get('StationAddress', ''), 'cls': s.get('StationClass', ''),
                            'lines': on_line.get(sid, []), **stat.get(sid, {'n': 0, 'types': [], 'first': [], 'last': []})}

    # 高鐵
    hst = get('/v2/Rail/THSR/Station', fresh)
    htt = get('/v2/Rail/THSR/DailyTimetable/Today', fresh)
    hstops = defaultdict(list)
    for t in htt:
        info = t['DailyTrainInfo']
        for s in t['StopTimes'][:-1]:
            hstops[s['StationID']].append((s['DepartureTime'], info['EndingStationName']['Zh_tw'], '高鐵', info['Direction']))
    hstat = summarize(hstops, lambda n: n)
    order = [s['StationID'] for s in hst]
    for i, s in enumerate(hst):
        sid = s['StationID']
        nb = [order[j] for j in (i - 1, i + 1) if 0 <= j < len(order)]
        data['thsr'][sid] = {'name': s['StationName']['Zh_tw'], 'en': s['StationName']['En'], 'slug': slugify(s['StationName']['En']),
                             'city': (s.get('LocationCity') or '').replace('台', '臺'), 'addr': s.get('StationAddress', ''),
                             'lines': [['高鐵', nb]], **hstat.get(sid, {'n': 0, 'types': [], 'first': [], 'last': []})}

    for key in data:   # 網址要唯一
        seen = Counter(v['slug'] for v in data[key].values())
        for sid, v in data[key].items():
            if seen[v['slug']] > 1:
                v['slug'] += '-' + sid
    data['v'] = tt.get('UpdateTime', '')[:10]
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f"-> {OUT} tra {len(data['tra'])} thsr {len(data['thsr'])} ({OUT.stat().st_size // 1024} KB)")


if __name__ == '__main__':
    main()
