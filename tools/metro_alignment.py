"""離線重建駕駛用的臺北捷運與高雄輕軌線形。執行 python3 -B tools/metro_alignment.py。"""
import heapq
import json
import math
from pathlib import Path

from build_live import meters

ROOT = Path(__file__).resolve().parents[1]


def graph(net):
    sys = net['sys']['trtc']
    edges = list(zip(sys['E'][::2], sys['E'][1::2], sys['C']))
    stops = {}
    for code, (_, _, vertex, lon, lat) in net['st']['trtc'].items():
        if vertex >= 0:
            line = next(c for a, b, c in edges if vertex in (a, b))
            stops[code] = (line, lon, lat)
    return project(sys['V'], edges, stops, 25)


def project(vertices, edges, stations, margin=0):
    """把車站投影到同線最近的邊，拆邊保留曲線和站間距離。

    即時地圖的站點指向最近頂點。簡化長直線後頂點可能相距近 600 m，
    直接取頂點會讓相鄰站距一長一短。拆邊時不跨線連接轉乘站。
    """
    points = list(vertices)
    splits = [[(0, a), (1, b)] for a, b, _ in edges]
    stops = {}
    for code, (line, lon, lat) in stations.items():
        scale = math.cos(math.radians(lat))
        candidates = []
        for i, (a, b, colour) in enumerate(edges):
            if line != colour:
                continue
            x, y = points[a]
            dx, dy = points[b][0] - x, points[b][1] - y
            s = ((lon - x)*dx*scale**2 + (lat - y)*dy) / ((dx*scale)**2 + dy**2)
            t = max(0, min(1, s))
            p = (x + t*dx, y + t*dy)
            candidates.append((meters(p, (lon, lat)), i, t, p))
        # 北投主線、支線分股。只吸到最近股道會迫使奇岩進站前折返 178°。
        # 保留附近的垂足，依行駛方向選擇接入股道，不把平行軌道間距算進站距。
        stops[code] = {}
        best = min(candidates)[0]
        for error, edge, along, projection in candidates:
            if error > best + margin:
                continue
            a, b, _ = edges[edge]
            if along in (0, 1):
                v = a if along == 0 else b
            else:
                v = len(points)
                splits[edge].append((along, v))
                points.append(projection)
            stops[code][v] = error
    adj = [[] for _ in points]
    for split in splits:
        split.sort()
        for (_, u), (_, v) in zip(split, split[1:]):
            d = meters(points[u], points[v])
            adj[u].append((v, d))
            adj[v].append((u, d))
    return points, adj, stops


def shortest(points, adj, origin, destination):
    queue = [(0, origin)]
    distance, parent = {origin: 0}, {}
    while queue:
        d, u = heapq.heappop(queue)
        if d != distance[u]:
            continue
        if u == destination:
            path = [u]
            while u != origin:
                u = parent[u]
                path.append(u)
            return [(distance[v], points[v]) for v in reversed(path)]
        for v, length in adj[u]:
            if d + length < distance.get(v, math.inf):
                distance[v], parent[v] = d + length, u
                heapq.heappush(queue, (d+length, v))
    return []


def section(points, adj, start, end):
    options = []
    for a, da in start.items():
        for b, db in end.items():
            path = shortest(points, adj, a, b)
            if len(path) >= 2:
                options.append((path[-1][0] + 3*(da+db), path))
    return min(options)[1] if options else []


def bearing(a, b):
    """從正北起算，順時針為正，對應引擎正曲率往右。"""
    return math.atan2((b[0]-a[0])*math.cos(math.radians((a[1]+b[1])/2)), b[1]-a[1])


def pairs(net):
    # 用實際營運站序，避免把橘線兩支線的端點錯接成相鄰站。
    return sorted({tuple(sorted((a, b))) for route in net['metro']['routes']
                   for a, b in zip(route['stops'], route['stops'][1:])})


def klrt_sections(data):
    """TDX 環形 LINESTRING 去掉重複尾點，以六位小數保存。站序由 C1 順行回到 C1。"""
    ring = data['ring']
    edges = [(i, (i+1) % len(ring), 'C') for i in range(len(ring))]
    codes = list(data['stations'])
    points, adj, stops = project(ring, edges, {c: ('C', *p) for c, p in data['stations'].items()})
    for start, end in zip(codes, codes[1:] + codes[:1]):
        a, b = sorted((start, end))
        path = section(points, adj, stops[a], stops[b])
        assert path and 300 < path[-1][0] < 1000, (a, b)
        yield a, b, path


def bends(path):
    """按方向累積主要轉角，留下其角度重心、建議曲線長度及弧度。"""
    runs = []
    for before, (at, p), after in zip(path, path[1:], path[2:]):
        angle = math.remainder(bearing(p, after[1]) - bearing(before[1], p), 2*math.pi)
        if abs(angle) < math.radians(2):
            continue
        if abs(angle) > math.radians(155):
            raise ValueError(f'路網接錯股道，請檢查 {p}')
        if not runs or runs[-1][-1][1]*angle < 0 or at-runs[-1][-1][0] > 330:
            runs.append([])
        runs[-1].append((at, angle))
    groups = []
    for run in runs:
        theta = sum(a for _, a in run)
        if abs(theta) < math.radians(5):
            continue
        centre = sum(x*a for x, a in run)/theta
        width = max(155 + run[-1][0]-run[0][0], 40 + 325*abs(theta))
        groups.append((centre, width, theta))
    # 大角度繞行（如關渡河彎）在簡化場景可能讓視線折返。等比例縮小
    # 全段轉角，使任兩條切線夾角不超過 110°，保留 S 彎相對方向。
    headings = [0]
    for _, _, theta in groups:
        headings.append(headings[-1]+theta)
    factor = math.radians(110) / max(math.radians(110), max(headings)-min(headings))
    return [[round(x), round(width), round(theta*factor, 5)] for x, width, theta in groups]


JS = """
// 各站對只存一份，依行車方向把左右與先後一起翻轉。
// 站距及轉折位置為簡化軌跡的公尺值。曲線資料是 [轉折中心, 建議長度, 右轉弧度]。
// 繞行超過 110° 時已縮小轉角。短站間保留直線和半徑，無法完整還原原角度。
function metroAlignment(fromCode,toCode,platLen){
  const reverse=fromCode>toCode;
  const data=metroTrackShapes[reverse?toCode+'-'+fromCode:fromCode+'-'+toCode];
  if(!data)return null;
  const [distance,...turns]=data, curves=[];
  // 相鄰站的月臺和道岔不放彎。以可用區間的中心鏡射，往返預留相同空間。
  // 高雄輕軌站距較短，遊戲中月臺兩端各留約 80 m，轉彎半徑至少 240 m。
  const tram=fromCode.startsWith('C');
  const lo=tram?100:160, hi=distance-platLen-(tram?60:120), space=hi-lo;
  if(!turns.length||space<=0)return {distance,curves};
  const scale=Math.min(1,space/turns.reduce((sum,t)=>sum+t[1],0));
  let remaining=turns.reduce((sum,t)=>sum+Math.floor(t[1]*scale),0), start=lo;
  for(const [at,width,angle] of turns){
    const span=Math.floor(width*scale);
    if(!span)continue;
    const s=Math.max(start,Math.min(hi-remaining,Math.round(at+(lo+hi-distance-span)/2)));
    const e=s+span;
    // kAt() 的兩端各有 40 m 緩和曲線。按梯形或三角形的積分換算曲率。
    const arc=span>=80?span-40:span*span/160;
    const k=Math.sign(angle)*Math.min(1/(tram?240:280),Math.abs(angle)/arc);
    curves.push(reverse?{s:lo+hi-e,e:lo+hi-s,k:-k}:{s,e,k});
    start=e;
    remaining-=span;
  }
  if(reverse)curves.reverse();
  return {distance,curves};
}
"""


def main():
    net = json.loads((ROOT/'live/net.json').read_text(encoding='utf-8'))
    points, adj, stations = graph(net)
    rows = []
    def append(a, b, path):
        data = [round(path[-1][0]), *bends(path)]
        rows.append(f"  '{a}-{b}':" + json.dumps(data, separators=(',', ':')))

    for a, b in pairs(net):
        path = section(points, adj, stations.get(a, {}), stations.get(b, {}))
        if path:
            append(a, b, path)
    print(f'TRTC: {len(rows)}/{len(pairs(net))} adjacent station pairs')
    klrt = json.loads((ROOT/'tools/data/klrt.json').read_text(encoding='utf-8'))
    for a, b, path in klrt_sections(klrt):
        append(a, b, path)
    header = (f"// Generated by tools/metro_alignment.py from live/net.json (TDX TRTC {net['v']}) "
              f"and tools/data/klrt.json (TDX KLRT {klrt['updated']}).\n")
    source = header + "'use strict';\nconst metroTrackShapes={\n" + ',\n'.join(rows) + '\n};\n' + JS
    (ROOT/'js/metro-alignment.js').write_text(source, encoding='utf-8')
    print(f"KLRT: {len(klrt['stations'])} adjacent station pairs")


if __name__ == '__main__':
    main()
