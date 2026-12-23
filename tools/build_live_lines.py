"""產生線路頁用的資料 tools/live_lines.json：各線車站與里程、重點區間首末班、各班車在主要車站的時刻。

線名與切段定義在 tools/live_line.py 的 LINES，班表用台鐵的定期時刻表（每班車有行駛日）。

    python3 tools/build_live_lines.py          # 用快取（tools/.cache/live/）
    python3 tools/build_live_lines.py --fresh  # 重新下載定期時刻表
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_live import get                          # noqa: E402
from build_live_od import days, service_day, tra_stops, trips  # noqa: E402
from live_line import LINES, RESERVED               # noqa: E402

OUT = Path(__file__).resolve().parent / 'live_lines.json'


def segment(line, sol):
    """依 seg 接出 [(車站代碼, 里程)]"""
    out = []
    for code, a, b in line['seg']:
        seq = sol[code]
        names = [s['StationName']['Zh_tw'] for s in seq]
        part = seq[names.index(a):names.index(b) + 1]
        base = (out[-1][1] if out else 0) - part[0]['CumulativeDistance']
        for s in part:
            if not out or s['StationID'] != out[-1][0]:
                out.append((s['StationID'], round(s['CumulativeDistance'] + base, 1)))
    return out


def service(rows):
    """平日（週三）的班數、首末班，和一週內最快的一班"""
    wk = [r for r in rows if r[5][2] == '1']
    if not wk:
        return None
    fast = min(rows, key=lambda r: (r[1] - r[0], r[5].count('0'), r[0]))
    return {'n': len(wk), 'first': min(r[0] for r in wk), 'last': max(r[0] for r in wk), 'fast': [fast[0], fast[1], fast[3], fast[5]]}


def build(tt, sol, sid):
    trains = [(t['TrainInfo']['TrainNo'], str(t['TrainInfo']['TrainTypeCode']), t['TrainInfo']['EndingStationName']['Zh_tw'], tra_stops(t), days(t))
              for t in tt['TrainTimetables']]
    served = {s[0] for t in trains for s in t[3]}
    lines = {}
    for L in LINES:
        st = [(s, k) for s, k in segment(L, sol) if s in served]   # 號誌站、已停用的車站不列
        ids = [s for s, _ in st]
        cols = [sid[n] for n in L['cols']] if L.get('cols') else [sid[n] for n in L['pre']] + ids
        assert len(set(cols)) == len(cols), L['slug']
        own = set(ids if L.get('both') else ids[ids.index(sid[L['own'][0]]):ids.index(sid[L['own'][1]]) + 1])
        rows = {'0': [], '1': []}
        for no, ty, head, stops, dd in trains:
            if not L['all'] and ty not in RESERVED:
                continue
            at = {s: (arr, dep) for s, arr, dep in stops}
            here = [s for s, _, _ in stops if s in ids]
            hit = [s for s, _, _ in stops if s in cols]
            if len(here) < 2 or len(hit) < 2 or not (own <= set(here) if L.get('both') else own & set(here)):
                continue
            d = '0' if ids.index(here[0]) < ids.index(here[-1]) else '1'
            order = [cols.index(s) for s in hit]
            assert order == sorted(order, reverse=d == '1'), (L['slug'], no)
            end = stops[-1][0]
            times = [None if s not in at else at[s][0] if s == end else at[s][1] for s in cols]
            rows[d].append(((service_day(at[here[0]][1]), no), [no, ty, dd, times]))
        rows = {d: [r for _, r in sorted(v, key=lambda x: x[0])] for d, v in rows.items()}
        od = []
        for a, b in L['od']:
            go, back = (service(trips(trains, sid[x], sid[y])) for x, y in ((a, b), (b, a)))
            assert go or back, (L['slug'], a, b)
            od.append({'a': sid[a], 'b': sid[b], 'go': go, 'back': back})
        lines[L['slug']] = {'st': st, 'cols': cols, 'all': L['all'], 'od': od, 'trains': rows,
                            'n': {d: [sum(r[2][i] == '1' for r in v) for i in (2, 5, 6)] for d, v in rows.items()}}
    return {'v': tt['UpdateTime'][:10], 'lines': lines}


def main():
    fresh = '--fresh' in sys.argv
    tt = get('/v3/Rail/TRA/GeneralTrainTimetable', fresh)
    sol = {x['LineID']: sorted(x['Stations'], key=lambda s: s['Sequence']) for x in get('/v3/Rail/TRA/StationOfLine')['StationOfLines']}
    sid = {s['StationName']['Zh_tw']: s['StationID'] for s in get('/v3/Rail/TRA/Station')['Stations']}
    data = build(tt, sol, sid)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'-> {OUT} {len(data["lines"])} 條（{OUT.stat().st_size // 1024} KB）')


if __name__ == '__main__':
    main()
