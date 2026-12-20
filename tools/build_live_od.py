"""產生「A 到 B 火車」路線頁用的資料 tools/live_od.json。

以城市為單位（例如「高雄」= 臺鐵高雄站 + 高鐵左營站），從當天時刻表找出兩地之間每一班直達車
（臺鐵、高鐵分開），算出最快、一般行車時間、首末班與班次數，再透過 rail-api.sectools.tw（TDX 唯讀代理）
查兩站票價。票價來回相同，每一對只查一次，結果放在 tools/.cache/live/ 快取。

    python3 tools/build_live_od.py          # 用快取
    python3 tools/build_live_od.py --fresh  # 重新下載時刻表與票價
"""
import json, re, sys, time, urllib.error, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_live import API, CACHE, get  # noqa: E402

OUT = Path(__file__).resolve().parent / 'live_od.json'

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


def fetch(path):
    """跟 build_live.get 同一份快取，但呼叫間隔短一點（票價要查幾百次）"""
    f = CACHE / (path.strip('/').replace('/', '_') + '.json')
    if f.exists() and '--fresh' not in sys.argv:
        return json.loads(f.read_text(encoding='utf-8'))
    for attempt in range(6):
        try:
            req = urllib.request.Request(API + path, headers={'User-Agent': 'train-sim-build', 'Origin': 'https://train.sectools.tw'})
            raw = urllib.request.urlopen(req, timeout=60).read().decode('utf-8')
            data = json.loads(raw)
            f.write_text(raw, encoding='utf-8')
            time.sleep(3.2)   # TDX 每分鐘呼叫次數有限制
            return data
        except Exception as e:
            print('retry', path, e)
            time.sleep(20 * (attempt + 1))
    return None


def try_get(path, fresh):
    """Worker 白名單沒有這個路徑（404）就直接跳過，不要重試五次"""
    f = CACHE / (path.strip('/').replace('/', '_') + '.json')
    if not f.exists() or fresh:
        try:
            req = urllib.request.Request(API + path, headers={'User-Agent': 'train-sim-build', 'Origin': 'https://train.sectools.tw'})
            raw = urllib.request.urlopen(req, timeout=120).read().decode('utf-8')
            data = json.loads(raw)
            f.write_text(raw, encoding='utf-8')
            return data
        except urllib.error.HTTPError as e:
            if e.code == 404:
                print('skip', path, '（Worker 尚未開放）')
                return None
        except Exception:
            pass
    try:
        return get(path, fresh)
    except BaseException as e:   # build_live.get 失敗會 sys.exit
        print('skip', path, e)
        return None


def days(t):
    """ServiceDay → 'MTWTFSS' 七個 0/1"""
    sd = t.get('ServiceDay') or t.get('ServiceDays') or {}
    names = ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')
    return ''.join('1' if sd.get(n) else '0' for n in names) if sd else '1111111'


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
        rows.append([dep, arr, code, no, head] + ([dd] if dd else []))
    if rows:   # 環島列車繞一大圈才到，比最快的慢很多就不算直達
        best = min(r[1] - r[0] for r in rows)
        rows = [r for r in rows if not (r[1] - r[0] > best * 2.5 and r[1] - r[0] > best + 3600)]
    return sorted(rows)


def main():
    fresh = '--fresh' in sys.argv
    tra_st = {s['StationName']['Zh_tw']: s['StationID'] for s in get('/v3/Rail/TRA/Station', fresh)['Stations']}
    hsr_st = {s['StationName']['Zh_tw']: s['StationID'] for s in get('/v2/Rail/THSR/Station', fresh)}
    # 優先用定期時刻表（每班車有行駛日）；Worker 沒開放時退回當天時刻表
    general = try_get('/v3/Rail/TRA/GeneralTrainTimetable', fresh)
    hgeneral = try_get('/v2/Rail/THSR/GeneralTimetable', fresh)
    tt = get('/v3/Rail/TRA/DailyTrainTimetable/Today', fresh)
    use = bool(general and hgeneral)
    tra_tt = []
    for t in (general['TrainTimetables'] if use else tt['TrainTimetables']):
        t = t.get('GeneralTimetable', t)
        info = t.get('TrainInfo') or t.get('GeneralTrainInfo')
        stops = [(s['StationID'], sec(s.get('ArrivalTime') or s['DepartureTime']), sec(s.get('DepartureTime') or s['ArrivalTime'])) for s in t['StopTimes']]
        for i in range(1, len(stops)):   # 跨午夜
            while stops[i][1] < stops[i - 1][2] - 43200:
                stops[i] = (stops[i][0], stops[i][1] + 86400, stops[i][2] + 86400)
        tra_tt.append((info['TrainNo'], str(info['TrainTypeCode']), info['EndingStationName']['Zh_tw'], stops, days(t) if use else None))
    hsr_tt = []
    for t in (hgeneral if use else get('/v2/Rail/THSR/DailyTimetable/Today', fresh)):
        t = t.get('GeneralTimetable', t)
        info = t.get('DailyTrainInfo') or t.get('GeneralTrainInfo')
        stops = [(s['StationID'], sec(s.get('ArrivalTime') or s['DepartureTime']), sec(s['DepartureTime'])) for s in t['StopTimes']]
        hsr_tt.append((info['TrainNo'], 'hsr', info['EndingStationName']['Zh_tw'], stops, days(t) if use else None))
    print('定期時刻表' if use else '當天時刻表（Worker 尚未開放定期時刻表）')

    nodes = {}
    for slug, name, tra, hsr in NODES:
        assert tra is None or tra in tra_st, tra
        assert hsr is None or hsr in hsr_st, hsr
        nodes[slug] = {'name': name, 'tra': [tra, tra_st[tra]] if tra else None, 'thsr': [hsr, hsr_st[hsr]] if hsr else None}

    pairs = {}
    need = set()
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
                    need.add(('tra', *sorted([A['tra'][1], B['tra'][1]])))
            if A['thsr'] and B['thsr']:
                r = trips(hsr_tt, A['thsr'][1], B['thsr'][1])
                if r:
                    p['thsr'] = r
                    need.add(('thsr', *sorted([A['thsr'][1], B['thsr'][1]])))
            if p:
                pairs[f'{a}-{b}'] = p
    print(len(pairs), 'pairs,', len(need), 'fare lookups')

    fares = {}
    for i, (sysk, x, y) in enumerate(sorted(need)):
        if sysk == 'tra':
            d = fetch(f'/v3/Rail/TRA/ODFare/{x}/to/{y}')
            od = (d or {}).get('ODFares') or []
            byt = {}
            for o in sorted(od, key=lambda o: o.get('TravelDistance') or 0):
                k = str(o['TrainType'])
                if k in byt:
                    continue
                g = lambda fc: next((f['Price'] for f in o['Fares'] if f['TicketType'] == 1 and f['FareClass'] == fc), None)
                byt[k] = [g(1), g(3), o.get('TravelDistance')]
            fares[f'tra-{x}-{y}'] = byt
        else:
            d = fetch(f'/v2/Rail/THSR/ODFare/{x}/to/{y}')
            o = (d or [{}])[0] if d else {}
            g = lambda fc, cc: next((f['Price'] for f in o.get('Fares', []) if f['TicketType'] == 1 and f['FareClass'] == fc and f['CabinClass'] == cc), None)
            fares[f'thsr-{x}-{y}'] = {'std': g(1, 1), 'biz': g(1, 2), 'free': g(1, 3), 'child': g(9, 1)}
        if i % 25 == 0:
            print(f'  fares {i}/{len(need)}')
    out = {'v': ((general or {}).get('UpdateTime') if use else tt.get('UpdateTime', ''))[:10], 'general': use, 'types': TYPE, 'nodes': nodes, 'pairs': pairs, 'fares': fares}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'-> {OUT} ({OUT.stat().st_size // 1024} KB)')


if __name__ == '__main__':
    main()
