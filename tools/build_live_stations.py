"""產生車站列車動態頁用的資料 tools/live_stations.json。

透過 rail-api.sectools.tw（TDX 唯讀代理）抓臺鐵、高鐵的車站、路線站序與當天時刻表，
整理成每站：中英文站名、地址、所在縣市、所屬路線與相鄰車站、一天停靠班數（分車種）、各方向首末班車。
車站頁提供附日期的參考資料，選擇查詢班次或開啟地圖才讀取即時資料。

    python3 tools/build_live_stations.py --timetables-only --fresh  # 只抓兩份當日班表，保留站名和網址
    python3 tools/build_live_stations.py --fresh                   # 連車站與路線資料一起更新
    省略 --fresh 一律只讀 tools/.cache/live/。
"""
import argparse, json, re, sys
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_live import get  # noqa: E402  共用下載與快取

OUT = Path(__file__).resolve().parent / 'live_stations.json'
CITY = re.compile(r'^\d*\s*(.{2}[縣市])')
DAY_START = '04:00'  # 與 build_live_od.service_day 一致


def slugify(en):
    return re.sub(r'[^a-z0-9]+', '-', en.lower()).strip('-')


def city_of(addr):
    m = CITY.match((addr or '').replace('台', '臺'))
    return m.group(1) if m else ''


def summarize(stops_by_station, typename):
    """stops_by_station: sid → [(time, head, type, dir)]"""
    out = {}
    for sid, rows in stops_by_station.items():
        # 跨日車以行車日排序，保留原時刻供各語系標示「次日」。
        rows.sort(key=lambda row: (row[0] < DAY_START, row))
        types = Counter(typename(r[2]) for r in rows)
        first, last = {}, {}
        for t, head, ty, d in rows:
            first.setdefault(d, (t, typename(ty), head))
            last[d] = (t, typename(ty), head)
        out[sid] = {'n': len(rows), 'types': types.most_common(),
                    'first': [first[d] for d in sorted(first)], 'last': [last[d] for d in sorted(last)]}
    return out


def station_data(fresh):
    data = {'tra': {}, 'thsr': {}}

    # 臺鐵
    st = get('/v3/Rail/TRA/Station', fresh)['Stations']
    lines = {l['LineID']: l['LineName']['Zh_tw'] for l in get('/v3/Rail/TRA/Line', fresh)['Lines']}
    sol = get('/v3/Rail/TRA/StationOfLine', fresh)['StationOfLines']
    on_line = defaultdict(list)
    for l in sol:
        seq = sorted(l['Stations'], key=lambda s: s['Sequence'])
        for i, s in enumerate(seq):
            nb = [seq[j]['StationID'] for j in (i - 1, i + 1) if 0 <= j < len(seq)]
            on_line[s['StationID']].append([lines.get(l['LineID'], l['LineID']), nb])
    for s in st:
        sid = s['StationID']
        data['tra'][sid] = {'name': s['StationName']['Zh_tw'], 'en': s['StationName']['En'], 'slug': slugify(s['StationName']['En']),
                            'city': city_of(s.get('StationAddress')), 'addr': s.get('StationAddress', ''), 'cls': s.get('StationClass', ''),
                            'lines': on_line.get(sid, [])}

    # 高鐵
    hst = get('/v2/Rail/THSR/Station', fresh)
    order = [s['StationID'] for s in hst]
    for i, s in enumerate(hst):
        sid = s['StationID']
        nb = [order[j] for j in (i - 1, i + 1) if 0 <= j < len(order)]
        data['thsr'][sid] = {'name': s['StationName']['Zh_tw'], 'en': s['StationName']['En'], 'slug': slugify(s['StationName']['En']),
                             'city': (s.get('LocationCity') or '').replace('台', '臺'), 'addr': s.get('StationAddress', ''),
                             'lines': [['高鐵', nb]]}

    for key in data:   # 網址要唯一
        seen = Counter(v['slug'] for v in data[key].values())
        for sid, v in data[key].items():
            if seen[v['slug']] > 1:
                v['slug'] += '-' + sid
    return data


def departures(system, trains):
    stops = defaultdict(list)
    numbers = set()
    for train in trains:
        info = train['TrainInfo' if system == 'tra' else 'DailyTrainInfo']
        no = info['TrainNo']
        if not no or no in numbers or len(train['StopTimes']) < 2:
            raise ValueError(f'{system} 車次重複或不完整 {no}')
        numbers.add(no)
        if info.get('SuspendedFlag') == 1:
            continue
        if train['StopTimes'][0]['DepartureTime'] < DAY_START:
            raise ValueError(f'{system} {no} 凌晨始發，請核對行車日界線')
        head = info['EndingStationName']['Zh_tw']
        kind = info['TrainTypeName']['Zh_tw'] if system == 'tra' else '高鐵'
        for stop in train['StopTimes'][:-1]:  # 終點站不算「從這站出發」
            if stop.get('SuspendedFlag') == 1:
                continue
            time = stop['DepartureTime']
            if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d', time):
                raise ValueError(f'{system} {no} 發車時間有誤 {time}')
            stops[stop['StationID']].append((time, head, kind, info['Direction']))
    return summarize(stops, lambda n: re.sub(r'\(.*\)', '', n))


def update_timetables(data, tra, thsr, expected=None):
    # UpdateTime 是上游更新時間，可能比實際行車日早數天。
    day = date.fromisoformat(tra['TrainDate'])
    if {row['TrainDate'] for row in thsr} != {day.isoformat()} or (expected and day != expected):
        raise ValueError('臺鐵與高鐵班表日期不符或非當日資料')
    if data.get('v') and day < date.fromisoformat(data['v']):
        raise ValueError('快取比現有班表更舊')
    stats = {'tra': departures('tra', tra['TrainTimetables']), 'thsr': departures('thsr', thsr)}
    for key, summary in stats.items():
        served = {sid for sid, station in data[key].items() if station.get('n')}
        if not summary or not summary.keys() <= data[key].keys():
            raise ValueError(f'{key} 缺少班表或包含未知車站')
        # 網頁產生器會過濾發車數為零的站，局部更新不得增刪站頁。
        if served and served != summary.keys():
            raise ValueError(f'{key} 旅客車站有變動，請先核對 {sorted(served ^ summary.keys())}')
    for key, summary in stats.items():
        for sid, station in data[key].items():
            station.update(summary.get(sid, {'n': 0, 'types': [], 'first': [], 'last': []}))
    data['v'] = day.isoformat()


def main():
    parser = argparse.ArgumentParser(description='更新車站資料及各方向首末班車')
    parser.add_argument('--fresh', action='store_true', help='從唯讀代理下載，預設使用快取')
    parser.add_argument('--timetables-only', action='store_true', help='只更新臺鐵、高鐵時刻表統計，保留車站及網址')
    args = parser.parse_args()
    data = json.loads(OUT.read_text(encoding='utf-8')) if args.timetables_only else station_data(args.fresh)
    tra = get('/v3/Rail/TRA/DailyTrainTimetable/Today', args.fresh)
    thsr = get('/v2/Rail/THSR/DailyTimetable/Today', args.fresh)
    today = datetime.now(timezone(timedelta(hours=8))).date() if args.fresh else None
    update_timetables(data, tra, thsr, today)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f"-> {OUT} {data['v']} tra {len(data['tra'])} thsr {len(data['thsr'])} ({OUT.stat().st_size // 1024} KB)")


if __name__ == '__main__':
    main()
