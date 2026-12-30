"""產生即時列車地圖用的路網檔 live/net.json。

透過 rail-api.sectools.tw（TDX 唯讀代理，不需要金鑰）抓臺鐵、高鐵、台北捷運的軌道形狀、車站與捷運站間時間，
簡化成一張「頂點 + 邊」的路網圖，車站接到最近的頂點。網頁再用最短路徑算出兩站之間實際走的軌道。

    python3 tools/build_live.py          # 用快取（tools/.cache/live/）
    python3 tools/build_live.py --fresh  # 重新下載
"""
import json, math, re, sys, time, urllib.request
from pathlib import Path

API = 'https://rail-api.sectools.tw'
ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(__file__).resolve().parent / '.cache' / 'live'
OUT = ROOT / 'live' / 'net.json'

# 每個系統：形狀、車站、簡化容許誤差（公尺）、合併頂點距離（公尺）
SYSTEMS = {
    'tra':  dict(shape='/v3/Rail/TRA/Shape', station='/v3/Rail/TRA/Station', tol=25, merge=40, snap=700),
    'thsr': dict(shape='/v2/Rail/THSR/Shape', station='/v2/Rail/THSR/Station', tol=30, merge=40, snap=1500),
    'trtc': dict(shape='/v2/Rail/Metro/Shape/TRTC', station='/v2/Rail/Metro/Station/TRTC', tol=10, merge=15, snap=400),
}
TRTC_COLORS = {'BL': '#0a6ebd', 'BR': '#c48c31', 'G': '#00845a', 'O': '#f5a818', 'R': '#e3002c'}


next_call = 0


def get(path, fresh=False):
    """路網和車站工具預設離線。明確更新才上網，失敗立即停止。"""
    global next_call
    f = CACHE / (path.strip('/').replace('/', '_') + '.json')
    if not fresh:
        if not f.exists():
            raise SystemExit(f'缺少快取 {f.name}。如需向 TDX 更新資料，請加 --fresh。')
        return json.loads(f.read_text(encoding='utf-8'))
    time.sleep(max(0, next_call - time.monotonic()))
    next_call = time.monotonic() + 15
    req = urllib.request.Request(API + path, headers={'User-Agent': 'train-sim-build', 'Origin': 'https://train.sectools.tw'})
    with urllib.request.urlopen(req, timeout=90) as response:
        raw = response.read().decode('utf-8')
    data = json.loads(raw)
    CACHE.mkdir(parents=True, exist_ok=True)
    f.write_text(raw, encoding='utf-8')
    return data


def wkt(geom):
    """LINESTRING / MULTILINESTRING → [[(lon,lat),...], ...]"""
    parts = re.findall(r'\(([^()]+)\)', geom)
    return [[tuple(map(float, p.split())) for p in part.split(',')] for part in parts]


def meters(a, b):
    k = math.cos(math.radians((a[1] + b[1]) / 2))
    return math.hypot((a[0] - b[0]) * k, a[1] - b[1]) * 111320


def rdp(pts, tol):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    k = math.cos(math.radians(a[1]))
    ax, ay, bx, by = a[0] * k, a[1], b[0] * k, b[1]
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy) or 1e-12
    best, idx = -1, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i][0] * k, pts[i][1]
        d = abs(dy * px - dx * py + bx * ay - by * ax) / L * 111320
        if d > best:
            best, idx = d, i
    if best <= tol:
        return [a, b]
    return rdp(pts[:idx + 1], tol)[:-1] + rdp(pts[idx:], tol)


def graph(lines, tol, merge):
    """把多條折線合併成一張圖：距離 merge 公尺內的頂點視為同一點（重疊路段、交會站自動接起來）"""
    V, E, grid = [], set(), {}
    cell = merge / 111320

    def vid(p):
        gx, gy = int(p[0] / cell), int(p[1] / cell)
        for x in (gx - 1, gx, gx + 1):
            for y in (gy - 1, gy, gy + 1):
                for i in grid.get((x, y), ()):
                    if meters(V[i], p) <= merge:
                        return i
        V.append(p)
        grid.setdefault((gx, gy), []).append(len(V) - 1)
        return len(V) - 1

    for line in lines:
        pts = rdp(line, tol)
        # 長直線段中間補點，讓相鄰的線能接上、車站也能貼近
        dense = [pts[0]]
        for p in pts[1:]:
            d = meters(dense[-1], p)
            n = int(d // 600)
            if n:
                a = dense[-1]
                for j in range(1, n + 1):
                    t = j / (n + 1)
                    dense.append((a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t))
            dense.append(p)
        prev = None
        for p in dense:
            i = vid(p)
            if prev is not None and prev != i:
                E.add((min(prev, i), max(prev, i)))
            prev = i
    return V, join_ends(V, E, merge * 40)


def join_ends(V, E, limit):
    """線端（只連一條邊的頂點）附近若有軌道，但在路網上要繞很遠（或根本走不到），就直接接起來。
    交會站（八堵、北新竹、竹中、臺東）常因為形狀資料斷開而接不上。"""
    import heapq
    E = set(E)
    adj = {}
    for a, b in E:
        adj.setdefault(a, set()).add(b)
        adj.setdefault(b, set()).add(a)

    def net_dist(u, v, cap):
        dist, pq = {u: 0}, [(0, u)]
        while pq:
            d, x = heapq.heappop(pq)
            if x == v:
                return d
            if d > cap or d > dist.get(x, 1e18):
                continue
            for y in adj.get(x, ()):
                nd = d + meters(V[x], V[y])
                if nd < dist.get(y, 1e18):
                    dist[y] = nd
                    heapq.heappush(pq, (nd, y))
        return 1e18

    ends = [u for u in range(len(V)) if len(adj.get(u, ())) == 1]
    for u in ends:
        cands = sorted((meters(V[u], V[v]), v) for v in range(len(V)) if v != u and meters(V[u], V[v]) <= limit)
        for d, v in cands:
            if net_dist(u, v, 3 * d + 800) > 3 * d + 800:
                E.add((min(u, v), max(u, v)))
                adj.setdefault(u, set()).add(v)
                adj.setdefault(v, set()).add(u)
                break
    return sorted(E)


def nearest(V, p):
    best, idx = 1e18, -1
    for i, v in enumerate(V):
        d = meters(v, p)
        if d < best:
            best, idx = d, i
    return idx, best


def complete_red_line(network):
    """補舊 S2S 的象山終點。站點與軌道已到 R01，時間沿用北捷公開站間資料。"""
    for route in network['metro']['routes']:
        if route['line'] != 'R' or route['stops'] != [f'R{i:02d}' for i in range(28, 1, -1)]:
            continue
        stops = route['stops'] + ['R01']
        stations = network['st']['trtc']
        if 'R01' not in stations or 'R01' not in network['metro']['lines']['R']:
            continue
        # https://data.gov.tw/dataset/128420 · same local snapshot as /metro/fare/
        source = json.loads((ROOT / 'tools/data/trtc.json').read_text(encoding='utf-8'))
        service = source['services']['淡水-廣慈/奉天宮']
        if [stations[code][0].replace('臺','台') for code in stops] != service['stops']:
            raise ValueError('Red Line station names no longer match the travel-time table')
        route.update(stops=stops, run=service['run'], dwell=service['dwell'])


def main():
    fresh = '--fresh' in sys.argv
    out = {'v': time.strftime('%Y-%m-%d'), 'sys': {}, 'st': {}}
    for key, cfg in SYSTEMS.items():
        shapes = get(cfg['shape'], fresh)
        shapes = shapes['Shapes'] if isinstance(shapes, dict) else shapes
        lines, colors = [], []
        if key == 'trtc':
            # 捷運每條線分開畫顏色：各自建圖再合併（不跨線合併頂點，轉乘站另外處理）
            V, E, C = [], [], []
            for s in shapes:
                v, e = graph(wkt(s['Geometry']), cfg['tol'], cfg['merge'])
                base = len(V)
                V += v
                E += [(a + base, b + base) for a, b in e]
                C += [s['LineID']] * len(e)
            edges_color = C
        else:
            for s in shapes:
                lines += wkt(s['Geometry'])
            V, E = graph(lines, cfg['tol'], cfg['merge'])
            edges_color = None
        st = get(cfg['station'], fresh)
        st = st['Stations'] if isinstance(st, dict) else st
        stations = {}
        for s in st:
            pos = s['StationPosition']
            p = (pos['PositionLon'], pos['PositionLat'])
            if key == 'trtc':
                line = re.match(r'[A-Z]+', s['StationID']).group(0)
                cands = [i for i, (a, b) in enumerate(E) if edges_color[i] == line]
                verts = {x for i in cands for x in E[i]}
                best, vi = 1e18, -1
                for i in verts:
                    d = meters(V[i], p)
                    if d < best:
                        best, vi = d, i
                dist = best
            else:
                vi, dist = nearest(V, p)
            if dist > cfg['snap']:
                print(f'  {key} {s["StationID"]} {s["StationName"]["Zh_tw"]} far from track: {dist:.0f} m')
                vi = -1
            name = s['StationName']
            stations[s['StationID']] = [name['Zh_tw'], (name.get('En') or '').strip(), vi, round(p[0], 5), round(p[1], 5)]
        out['sys'][key] = {
            'V': [[round(x, 5), round(y, 5)] for x, y in V],
            'E': [x for e in E for x in e],
        }
        if edges_color:
            out['sys'][key]['C'] = edges_color
        out['st'][key] = stations
        print(f'{key}: {len(V)} vertices, {len(E)} edges, {len(stations)} stations')

    # 台北捷運：各營運路線的站序與站間行駛／停站秒數（推算列車位置用）
    s2s = get('/v2/Rail/Metro/S2STravelTime/TRTC', fresh)
    routes = []
    for r in s2s:
        tt = r['TravelTimes']
        stops = [tt[0]['FromStationID']] + [t['ToStationID'] for t in tt]
        routes.append({'id': r['RouteID'], 'line': r['LineID'], 'stops': stops,
                       'run': [t['RunTime'] for t in tt], 'dwell': [t['StopTime'] for t in tt]})
    sol = get('/v2/Rail/Metro/StationOfLine/TRTC', fresh)
    out['metro'] = {'routes': routes, 'colors': TRTC_COLORS,
                    'lines': {l['LineID']: [s['StationID'] for s in l['Stations']] for l in sol}}
    complete_red_line(out)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'-> {OUT} {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
