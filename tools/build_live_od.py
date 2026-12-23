"""產生「A 到 B 火車」路線頁用的資料 tools/live_od.json。

以城市為單位，從定期或當天時刻表找出臺鐵、高鐵直達車。票價來回相同，每對只存一次。
預設只把現有資料匯出成地圖用的 live/fares.json，不使用任何網路服務。

    python3 tools/build_live_od.py                    # 離線匯出票價
    python3 tools/build_live_od.py --fresh            # 更新班表，沿用既有票價
    python3 tools/build_live_od.py --refresh-fares 3  # 最多另查 3 對，先補缺漏，再更新最久未查的區間
"""
import argparse, json, sys, urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_live import CACHE, get  # noqa: E402

OUT = Path(__file__).resolve().parent / 'live_od.json'
FARES = OUT.parents[1] / 'live' / 'fares.json'

# (網址代稱, 搜尋常用寫法, 臺鐵站名, 高鐵站名)
NODES = [
    ('taipei', '台北', '臺北', '台北'), ('nangang', '南港', '南港', '南港'), ('banqiao', '板橋', '板橋', '板橋'),
    ('taoyuan', '桃園', '桃園', '桃園'), ('hsinchu', '新竹', '新竹', '新竹'), ('miaoli', '苗栗', '苗栗', '苗栗'),
    ('taichung', '台中', '臺中', '台中'), ('changhua', '彰化', '彰化', '彰化'), ('yunlin', '雲林', '斗六', '雲林'),
    ('chiayi', '嘉義', '嘉義', '嘉義'), ('tainan', '台南', '臺南', '台南'), ('kaohsiung', '高雄', '高雄', '左營'),
    ('keelung', '基隆', '基隆', None), ('ruifang', '瑞芳', '瑞芳', None), ('zhongli', '中壢', '中壢', None),
    ('fengyuan', '豐原', '豐原', None), ('yuanlin', '員林', '員林', None), ('xinying', '新營', '新營', None),
    ('gangshan', '岡山', '岡山', None), ('fengshan', '鳳山', '鳳山', None), ('pingtung', '屏東', '屏東', None),
    ('chaozhou', '潮州', '潮州', None), ('fulong', '福隆', '福隆', None), ('jiaoxi', '礁溪', '礁溪', None),
    ('yilan', '宜蘭', '宜蘭', None), ('luodong', '羅東', '羅東', None), ('suaoxin', '蘇澳', '蘇澳新', None),
    ('hualien', '花蓮', '花蓮', None), ('yuli', '玉里', '玉里', None), ('chishang', '池上', '池上', None),
    ('taitung', '台東', '臺東', None), ('zhiben', '知本', '知本', None),
]
TYPE = {'1': '太魯閣號', '2': '普悠瑪號', '3': '自強號', '11': '自強號', '4': '莒光號', '5': '復興號',
        '6': '區間車', '10': '區間快車', '7': '普快車'}


def sec(t):
    h, m = t.split(':')[:2]
    return int(h) * 3600 + int(m) * 60


def cache_file(path):
    return CACHE / (path.strip('/').replace('/', '_') + '.json')


def fetch(path):
    return get(path, fresh=True)


def try_get(path):
    """Worker 未開放定期時刻表時才改用當天時刻表。"""
    try:
        return fetch(path)
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
        return None


def days(t):
    """ServiceDay → 'MTWTFSS' 七個 0/1"""
    sd = t.get('ServiceDay') or t.get('ServiceDays') or {}
    names = ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')
    return ''.join('1' if sd.get(n) else '0' for n in names) if sd else '1111111'


def service_day(t):
    """把秒數移到 04:00～隔天 04:00 之間：過了午夜的車算前一天的末班車（最早的車 4 點半後才發車）"""
    return (t - 14400) % 86400 + 14400


def tra_stops(t):
    """臺鐵一班車的停靠站：[(車站代碼, 到站秒, 開車秒)]，跨午夜的時間往後加一天"""
    stops = [(s['StationID'], sec(s.get('ArrivalTime') or s['DepartureTime']), sec(s.get('DepartureTime') or s['ArrivalTime'])) for s in t['StopTimes']]
    for i in range(1, len(stops)):
        while stops[i][1] < stops[i - 1][2] - 43200:
            stops[i] = (stops[i][0], stops[i][1] + 86400, stops[i][2] + 86400)
    return stops


def trips(timetable, a, b):
    """所有先停 a 再停 b 的直達車：[(開車秒, 到達秒, 車種, 車次, 往哪)]"""
    rows = []
    for no, code, head, stops, dd in timetable:
        ia = next((i for i, s in enumerate(stops) if s[0] == a), -1)
        ib = next((i for i, s in enumerate(stops) if s[0] == b), -1)
        if ia < 0 or ib <= ia:
            continue
        dep, arr = stops[ia][2], stops[ib][1]
        if arr < dep:
            arr += 86400
        dep, arr = service_day(dep), arr + service_day(dep) - dep
        rows.append([dep, arr, code, no, head] + ([dd] if dd else []))
    if rows:   # 環島列車繞一大圈才到，比最快的慢很多就不算直達
        best = min(r[1] - r[0] for r in rows)
        rows = [r for r in rows if not (r[1] - r[0] > best * 2.5 and r[1] - r[0] > best + 3600)]
    return sorted(rows)


def schedule(fares):
    tra_st = {s['StationName']['Zh_tw']: s['StationID'] for s in fetch('/v3/Rail/TRA/Station')['Stations']}
    hsr_st = {s['StationName']['Zh_tw']: s['StationID'] for s in fetch('/v2/Rail/THSR/Station')}
    # 優先用定期時刻表（每班車有行駛日）；Worker 沒開放時退回當天時刻表
    general = try_get('/v3/Rail/TRA/GeneralTrainTimetable')
    hgeneral = try_get('/v2/Rail/THSR/GeneralTimetable') if general else None
    use = bool(general and hgeneral)
    tt = general if use else fetch('/v3/Rail/TRA/DailyTrainTimetable/Today')
    tra_tt = []
    for t in tt['TrainTimetables']:
        t = t.get('GeneralTimetable', t)
        info = t.get('TrainInfo') or t.get('GeneralTrainInfo')
        tra_tt.append((info['TrainNo'], str(info['TrainTypeCode']), info['EndingStationName']['Zh_tw'], tra_stops(t), days(t) if use else None))
    hsr_tt = []
    for t in (hgeneral if use else fetch('/v2/Rail/THSR/DailyTimetable/Today')):
        t = t.get('GeneralTimetable', t)
        info = t.get('DailyTrainInfo') or t.get('GeneralTrainInfo')
        stops = [(s['StationID'], sec(s.get('ArrivalTime') or s['DepartureTime']), sec(s.get('DepartureTime') or s['ArrivalTime'])) for s in t['StopTimes']]
        hsr_tt.append((info['TrainNo'], 'hsr', info['EndingStationName']['Zh_tw'], stops, days(t) if use else None))
    print('定期時刻表' if use else '當天時刻表（Worker 尚未開放定期時刻表）')

    nodes = {}
    for slug, name, tra, hsr in NODES:
        assert tra is None or tra in tra_st, tra
        assert hsr is None or hsr in hsr_st, hsr
        nodes[slug] = {'name': name, 'tra': [tra, tra_st[tra]] if tra else None, 'thsr': [hsr, hsr_st[hsr]] if hsr else None}

    pairs = {}
    for a in nodes:
        for b in nodes:
            if a == b:
                continue
            A, B = nodes[a], nodes[b]
            p = {}
            if A['tra'] and B['tra'] and A['tra'][1] != B['tra'][1]:
                r = trips(tra_tt, A['tra'][1], B['tra'][1])
                if r:
                    p['tra'] = r
            if A['thsr'] and B['thsr']:
                r = trips(hsr_tt, A['thsr'][1], B['thsr'][1])
                if r:
                    p['thsr'] = r
            if p:
                pairs[f'{a}-{b}'] = p
    if not pairs:
        raise SystemExit('沒有班次，保留原本的檔案。')
    return {'v': (tt.get('UpdateTime') or '')[:10], 'general': use, 'types': TYPE,
            'nodes': nodes, 'pairs': pairs, 'fares': fares}


def fare_paths(od):
    paths = {}
    for pair, services in od['pairs'].items():
        a, b = pair.split('-')
        for system in services:
            x, y = sorted(od['nodes'][n][system][1] for n in (a, b))
            base = '/v3/Rail/TRA' if system == 'tra' else '/v2/Rail/THSR'
            paths[f'{system}-{x}-{y}'] = f'{base}/ODFare/{x}/to/{y}'
    return paths


def parse_fare(key, data):
    def price(row, fare_class, cabin=None):
        return next((f['Price'] for f in row['Fares']
                     if f['TicketType'] == 1 and f['FareClass'] == fare_class
                     and (cabin is None or f['CabinClass'] == cabin)), None)

    if key.startswith('tra-'):
        fares = {}
        for o in sorted(data['ODFares'], key=lambda o: o.get('TravelDistance') or 0):
            k = str(o['TrainType'])
            adult = price(o, 1)
            if k not in fares and adult:
                fares[k] = [adult, price(o, 3), o.get('TravelDistance')]
        return fares
    row = data[0]
    adult = price(row, 1, 1)
    if not adult:
        return None
    return {'std': adult, 'biz': price(row, 1, 2), 'free': price(row, 1, 3), 'child': price(row, 9, 1)}


def refresh_fares(od, limit):
    paths = fare_paths(od)
    fares = od['fares']

    def priority(key):
        f = cache_file(paths[key])
        return (bool(fares.get(key)), f.stat().st_mtime if f.exists() else 0, key)

    for key in sorted(paths, key=priority)[:limit]:
        try:
            update = parse_fare(key, fetch(paths[key]))
            if not update:
                raise ValueError('票價空白')
        except (OSError, ValueError, KeyError, IndexError, TypeError) as e:
            print(f'{key} 更新中止，保留原票價。{e}', file=sys.stderr)
            return False
        fares[key] = update
    return True


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'-> {path} ({path.stat().st_size // 1024} KB)')


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--fresh', action='store_true', help='更新班表，沿用票價')
    parser.add_argument('--refresh-fares', type=int, default=0, metavar='N', help='最多更新 N 對票價')
    args = parser.parse_args()
    if args.refresh_fares < 0:
        parser.error('N 不可為負數')
    if not OUT.exists() and not args.fresh:
        parser.error('缺少 live_od.json，請先還原檔案或以 --fresh 更新班表')
    od = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'fares': {}}
    if args.fresh:
        od = schedule(od['fares'])
    complete = not args.refresh_fares or refresh_fares(od, args.refresh_fares)
    if args.fresh or args.refresh_fares:
        write_json(OUT, od)
    write_json(FARES, od['fares'])
    if not complete:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
