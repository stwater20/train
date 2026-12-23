# -*- coding: utf-8 -*-
"""產生平溪線的線形、坡度、地形與河道資料 js/rail-map/pingxi.js。

線形、橋梁、隧道與建物取自 OpenFreeMap 向量圖磚（© OpenStreetMap contributors，ODbL 1.0），
高程取自 AWS Terrain Tiles（Terrarium）。車站依臺鐵營業里程對齊，每 10 公尺取樣一次。

    python3 tools/build_pingxi_map.py --fetch   # 下載圖磚到 tools/.cache/pingxi/ 再產生
    python3 tools/build_pingxi_map.py           # 只用已下載的圖磚

需要 numpy 與 Pillow。輸出最後會印出 js/data.js 用的坡度表。
"""
import bisect, collections, gzip, heapq, json, math, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'tools', '.cache', 'pingxi')
SNAPSHOT = '20261220_080001_pt'
TILES = 'https://tiles.openfreemap.org/planet/' + SNAPSHOT + '/14/{}/{}.pbf'
DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{}/{}.png'
MILEAGE = [0, 3500, 6400, 8200, 10200, 11200, 12900]  # 臺鐵營業里程（公尺）
END = MILEAGE[-1]
CELL, REACH = 60, 1000

NET = json.load(open(os.path.join(ROOT, 'live/net.json'), encoding='utf-8'))['st']['tra']
STATIONS = [NET[str(k)] for k in range(7330, 7337)]  # 三貂嶺 … 菁桐
LON0, LAT0 = 121.77, 25.04
KX = 111320 * math.cos(math.radians(LAT0))
KY = 110574 + 1120 * math.sin(math.radians(LAT0)) ** 2


def metres(lon, lat):
    return (lon - LON0) * KX, (lat - LAT0) * KY


def tile_of(lon, lat, z):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


def fetch():
    jobs = []
    for z, url, ext in ((14, TILES, 'pbf'), (13, DEM, 'png')):
        at = [tile_of(s[3], s[4], z) for s in STATIONS]
        xs, ys = [int(a[0]) for a in at], [int(a[1]) for a in at]
        jobs += [(url.format(x, y), f'{z}_{x}_{y}.{ext}')
                 for x in range(min(xs) - 1, max(xs) + 2) for y in range(min(ys) - 1, max(ys) + 2)]
    os.makedirs(CACHE, exist_ok=True)

    def get(job):
        path = os.path.join(CACHE, job[1])
        if not os.path.exists(path):
            request = urllib.request.Request(job[0], headers={'User-Agent': 'Mozilla/5.0'})
            data = urllib.request.urlopen(request, timeout=30).read()
            with open(path, 'wb') as f:
                f.write(data)
    with ThreadPoolExecutor(6) as pool:
        list(pool.map(get, jobs))


# ---- Mapbox Vector Tile（只讀需要的欄位）----
def varint(b, i):
    r = s = 0
    while True:
        c = b[i]
        i += 1
        r |= (c & 127) << s
        s += 7
        if c < 128:
            return r, i


def fields(b):
    i = 0
    while i < len(b):
        k, i = varint(b, i)
        kind = k & 7
        if kind == 0:
            v, i = varint(b, i)
        elif kind == 2:
            n, i = varint(b, i)
            v, i = b[i:i + n], i + n
        else:
            n = 4 if kind == 5 else 8
            v, i = b[i:i + n], i + n
        yield k >> 3, v


def packed(b):
    i, out = 0, []
    while i < len(b):
        v, i = varint(b, i)
        out.append(v)
    return out


def unzig(v):
    return (v >> 1) ^ -(v & 1)


def features(path, wanted):
    """Yield (layer, properties, parts in metres, clipped flag helper)."""
    tx, ty = map(int, re.findall(r'\d+', os.path.basename(path))[1:3])
    raw = open(path, 'rb').read()
    if raw[:2] == b'\x1f\x8b':
        raw = gzip.decompress(raw)
    for tag, layer in fields(raw):
        if tag != 3:
            continue
        name, keys, values, feats, extent = '', [], [], [], 4096
        for f, v in fields(layer):
            if f == 1: name = v.decode()
            elif f == 2: feats.append(v)
            elif f == 3: keys.append(v.decode())
            elif f == 4:
                kind, value = next(fields(v))
                values.append(value.decode() if kind == 1 else value)
            elif f == 5: extent = v
        if name not in wanted:
            continue

        def place(p):
            n = 2 ** 14
            lon = (tx + p[0] / extent) / n * 360 - 180
            lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (ty + p[1] / extent) / n))))
            return metres(lon, lat)
        for feat in feats:
            tags, geometry = [], []
            for f, v in fields(feat):
                if f == 2: tags = packed(v)
                elif f == 4: geometry = packed(v)
            parts, x, y, i = [], 0, 0, 0
            while i < len(geometry):
                command, count = geometry[i] & 7, geometry[i] >> 3
                i += 1
                if command == 7:
                    parts[-1].append(parts[-1][0])
                    continue
                for _ in range(count):
                    x, y, i = x + unzig(geometry[i]), y + unzig(geometry[i + 1]), i + 2
                    if command == 1: parts.append([(x, y)])
                    else: parts[-1].append((x, y))
            yield name, {keys[tags[k]]: values[tags[k + 1]] for k in range(0, len(tags), 2)}, parts, extent, place


def clip(a, b, size):
    """圖磚外緣有重疊，裁到邊界後相鄰圖磚的端點才會重合。"""
    t0, t1, dx, dy = 0, 1, b[0] - a[0], b[1] - a[1]
    for p, q in ((-dx, a[0]), (dx, size - a[0]), (-dy, a[1]), (dy, size - a[1])):
        if p == 0:
            if q < 0: return None
        elif p < 0: t0 = max(t0, q / p)
        else: t1 = min(t1, q / p)
    if t0 >= t1:
        return None
    return (a[0] + t0 * dx, a[1] + t0 * dy), (a[0] + t1 * dx, a[1] + t1 * dy)


class Network:
    def __init__(self, tolerance):
        self.nodes, self.links, self.cells, self.tolerance = [], collections.defaultdict(list), collections.defaultdict(list), tolerance

    def node(self, p):
        size = self.tolerance * 2
        cx, cy = int(p[0] // size), int(p[1] // size)
        for i in range(cx - 1, cx + 2):
            for j in range(cy - 1, cy + 2):
                for k in self.cells[i, j]:
                    if math.dist(self.nodes[k], p) < self.tolerance:
                        return k
        self.nodes.append(p)
        self.cells[cx, cy].append(len(self.nodes) - 1)
        return len(self.nodes) - 1

    def add(self, a, b, tag, weight=1):
        i, j = self.node(a), self.node(b)
        if i != j:
            d = math.dist(self.nodes[i], self.nodes[j]) * weight
            self.links[i].append((j, d, tag))
            self.links[j].append((i, d, tag))

    def nearest(self, p, among=None):
        return min(among or self.links, key=lambda k: math.dist(self.nodes[k], p))

    def reachable(self, start):
        seen, stack = {start}, [start]
        while stack:
            for v, _, _ in self.links[stack.pop()]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        return seen

    def path(self, a, b):
        best, back, heap = {a: 0}, {}, [(0, a)]
        while heap:
            d, u = heapq.heappop(heap)
            if u == b: break
            for v, w, tag in self.links[u]:
                if d + w < best.get(v, 1e12):
                    best[v], back[v] = d + w, (u, tag)
                    heapq.heappush(heap, (d + w, v))
        nodes, tags = [b], []
        while nodes[-1] != a:
            u, tag = back[nodes[-1]]
            nodes.append(u)
            tags.append(tag)
        return [self.nodes[k] for k in nodes[::-1]], tags[::-1]


def smooth(values, sigma):
    n = int(sigma * 4)
    kernel = np.exp(-.5 * (np.arange(-n, n + 1) / sigma) ** 2)
    padded = np.concatenate([np.full(n, values[0]), values, np.full(n, values[-1])])
    return np.convolve(padded, kernel / kernel.sum(), 'valid')


class Terrain:
    def __init__(self):
        self.tiles = {}

    def tile(self, x, y):
        if (x, y) not in self.tiles:
            path = os.path.join(CACHE, f'13_{x}_{y}.png')
            if os.path.exists(path):
                rgb = np.asarray(Image.open(path).convert('RGB')).astype(float)
                self.tiles[x, y] = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
            else:
                self.tiles[x, y] = None
        return self.tiles[x, y]

    def pixel(self, px, py):
        tile = self.tile(px // 256, py // 256)
        return None if tile is None else tile[py % 256, px % 256]

    def at(self, x, y):
        tx, ty = tile_of(x / KX + LON0, y / KY + LAT0, 13)
        fx, fy = tx * 256 - .5, ty * 256 - .5
        ix, iy = math.floor(fx), math.floor(fy)
        rows = [[self.pixel(ix + i, iy + j) for i in (0, 1)] for j in (0, 1)]
        if any(v is None for row in rows for v in row):
            return None
        u, v = fx - ix, fy - iy
        return (rows[0][0] * (1 - u) + rows[0][1] * u) * (1 - v) + (rows[1][0] * (1 - u) + rows[1][1] * u) * v


def main():
    if '--fetch' in sys.argv:
        fetch()
    rail, river, buildings = Network(2.5), Network(4), []
    for name in sorted(os.listdir(CACHE)):
        if not name.endswith('.pbf'):
            continue
        for layer, props, parts, extent, place in features(os.path.join(CACHE, name), ('transportation', 'waterway', 'building')):
            if layer == 'building':
                for part in parts:
                    cx, cy = (sum(p[k] for p in part) / len(part) for k in (0, 1))
                    if 0 <= cx < extent and 0 <= cy < extent:
                        ring = [place(p) for p in part]
                        area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:]))) / 2
                        buildings.append((*place((cx, cy)), area, props.get('render_height', 5)))
                continue
            wanted = props.get('class') == 'rail' if layer == 'transportation' else props.get('name') == '基隆河'
            if not wanted:
                continue
            for part in parts:
                for a, b in zip(part, part[1:]):
                    edge = clip(a, b, extent)
                    if edge:
                        (rail if layer == 'transportation' else river).add(
                            place(edge[0]), place(edge[1]), props.get('brunnel') or '', 1.3 if props.get('service') else 1)

    stops = [metres(s[3], s[4]) for s in STATIONS]
    branch = rail.reachable(rail.nearest(stops[3]))
    line, tags = rail.path(rail.nearest(stops[0], branch), rail.nearest(stops[-1], branch))
    line = np.array(line)
    cum = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    actual = lambda s: np.array([np.interp(s, cum, line[:, 0]), np.interp(s, cum, line[:, 1])]).T
    dense = np.arange(0, cum[-1], 5)
    points = actual(dense)
    stations = [float(dense[np.argmin(np.hypot(*(points - p).T))]) for p in stops]
    stations[0], stations[-1] = 0., float(cum[-1])
    game = lambda s: float(np.interp(s, stations, MILEAGE))
    print('surveyed', [round(s) for s in stations], 'of', round(cum[-1]))

    # 每 10 m 的方位角。先在實際里程平滑，再換到營業里程。
    fine = np.arange(0, cum[-1] + 1, 2)
    p = actual(fine)
    p = np.stack([smooth(p[:, k], 5) for k in (0, 1)], 1)
    heading = np.unwrap(np.arctan2(np.gradient(p[:, 0]), np.gradient(p[:, 1])))
    heading = smooth(heading, 6.5)
    chain = np.arange(0, END + 1, 10)
    real = np.interp(chain, MILEAGE, stations)
    bearing = np.interp(real, fine, heading)
    # 三貂嶺站內先走宜蘭線的直線，讓起點朝向固定。
    start = bearing[0]
    bearing = np.round((bearing - start) * 1000).astype(int)
    curve = np.abs(np.diff(bearing)) / 10000
    print('tightest radius', round(1 / curve.max()), 'm at', int(chain[curve.argmax()]))

    # 遊戲座標：x 向右、z 向後。和實際位置的差距隨里程記下，用來對回高程。
    middle = np.interp(np.arange(5, END, 10), chain, bearing / 1000)
    track = np.zeros((len(chain), 2))
    track[1:, 0] = np.cumsum(np.sin(middle) * 10)
    track[1:, 1] = np.cumsum(-np.cos(middle) * 10)
    right, forward = np.array([math.cos(start), -math.sin(start)]), np.array([math.sin(start), math.cos(start)])
    origin = actual(0.)
    to_real = lambda q: origin + np.outer(q[:, 0], right) - np.outer(q[:, 1], forward)
    shift = actual(real) - to_real(track)
    print('largest drift', round(np.hypot(*shift.T).max()), 'm')

    # 坡度。月台整平，其餘依平滑後的高程分段。
    dem = Terrain()
    ground = np.array([dem.at(*q) for q in actual(real)])
    inside = np.zeros(len(chain), bool)
    spans = {'bridge': [], 'tunnel': []}
    i = 0
    while i < len(tags):
        j = i
        while j < len(tags) and tags[j] == tags[i]:
            j += 1
        if tags[i] and cum[j] - cum[i] >= 9:
            a, b = round(game(cum[i])), round(game(cum[j]))
            spans[tags[i]].append([a, b])
            inside |= (chain >= a - 30) & (chain <= b + 30)
        i = j
    level = np.interp(chain, chain[~inside], ground[~inside])  # 山洞與橋面不採地表高程
    # 河谷鐵路一路往上，取移動下包絡再平滑，濾掉山坡雜訊。
    low = np.array([np.percentile(level[max(0, k - 12):k + 13], 30) for k in range(len(level))])
    level = smooth(np.maximum.accumulate(smooth(low, 14)), 16)
    knots = sorted({0, END, *range(500, END, 550)} | {m + d for m in MILEAGE[1:-1] for d in (-110, 40)} | {60, END - 110})
    knots = [k for n, k in enumerate(knots) if n == 0 or k - knots[n - 1] >= 90 or k in (END,)]
    grades = []
    for a, b in zip(knots, knots[1:]):
        flat = any(a >= m - 111 and b <= m + 61 for m in MILEAGE)
        rise = 0 if flat else float(np.interp(b, chain, level) - np.interp(a, chain, level)) / (b - a) * 1000
        grades.append([a, b, int(round(min(27, max(-6, rise))))])
    profile = np.interp(chain, *zip(*[(0, 0)] + [(b, sum(g * (y - x) / 1000 for x, y, g in grades if y <= b)) for _, b, _ in grades]))
    base = float(level[0])
    print('elevation', round(base), 'to', round(base + profile[-1]), 'm; terrain ends at', round(level[-1]), 'max grade', max(g[2] for g in grades))

    # 地形方格：靠近路線的高度跟著遊戲坡度平移，遠處保留原本高程。
    lo, hi = track.min(0) - REACH, track.max(0) + REACH
    x0, z0 = (int(v // CELL) * CELL for v in lo)
    cols, rows = int((hi[0] - x0) // CELL) + 1, int((hi[1] - z0) // CELL) + 1
    grid = []
    for r in range(rows):
        q = np.stack([x0 + np.arange(cols) * CELL, np.full(cols, z0 + r * CELL)], 1).astype(float)
        away = np.hypot(q[:, None, 0] - track[None, :, 0], q[:, None, 1] - track[None, :, 1])
        near = away.argmin(1)
        distance = away[np.arange(cols), near]
        real_q = to_real(q) + shift[near]
        row = []
        for c in range(cols):
            h = dem.at(*real_q[c]) if distance[c] <= REACH else None
            if h is None:
                row.append(None)
                continue
            fade = 1 - np.interp(distance[c], [60, 420], [0, 1])
            row.append(round(h - base + (profile[near[c]] - (level[near[c]] - base)) * fade))
        grid.append(row)

    # 基隆河沿著同一套位移移到遊戲座標，水面高度往下游遞減。
    near_river = river.reachable(river.nearest(stops[4]))
    course, _ = river.path(river.nearest(stops[-1], near_river), river.nearest(stops[0], near_river))
    course = np.array(course)
    length = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(course, axis=0).T))])
    at = np.arange(0, length[-1], 25)
    course = np.stack([smooth(np.interp(at, length, course[:, k]), 1.2) for k in (0, 1)], 1)
    line10 = actual(real)
    stream, surface = [], []
    for q in course:
        away = np.hypot(*(line10 - q).T)
        k = away.argmin()
        d = q - origin - shift[k]
        lowest = min(dem.at(q[0] + dx, q[1] + dy) for dx in (-15, 0, 15) for dy in (-15, 0, 15))
        fade = 1 - np.interp(away[k], [60, 420], [0, 1])
        stream.append((d @ right, -(d @ forward)))
        surface.append(min(lowest - base + (profile[k] - (level[k] - base)) * fade, profile[k] - 5 if away[k] < 60 else 1e9))
    surface = smooth(np.minimum.accumulate(surface), 3)
    water = [[round(x), round(z), round(float(h), 1)] for (x, z), h in zip(stream, surface)]

    # 兩側地物與建物。偏移量為負代表左窗。
    normal = np.stack([np.cos(bearing / 1000), np.sin(bearing / 1000)], 1)  # 遊戲座標的右方
    lots, homes = [], collections.Counter()
    for x, y, area, height in buildings:
        away = np.hypot(*(line10 - (x, y)).T)
        k = int(away.argmin())
        if not 4 < away[k] < 320 or k in (0, len(chain) - 1):
            continue
        d = np.array([x, y]) - origin - shift[k]
        d = np.array([d @ right, -(d @ forward)]) - track[k]
        side = 1 if d @ normal[k] > 0 else -1
        size = round(min(40, max(6, math.sqrt(area))))
        lots.append([int(chain[k]), int(side * round(away[k])), int(height), size])
        if away[k] < 70:
            for m in range(k - 2, k + 3):
                homes[m, side] += 1
    lots.sort()
    river_xy = np.array(stream)

    def cover(side):
        out = ''
        for k in range(len(chain)):
            q = track[k] + normal[k] * side * 30
            if homes[k, side]: out += 'B'
            elif np.hypot(*(river_xy - q).T).min() < 28: out += '~'
            elif inside[k]: out += 'T'
            else: out += 'T' if (k * 7919 + side) % 11 else 'h'
        return out

    def wrap(values, indent='    '):
        text, row = '', indent
        for v in values:
            v = json.dumps(v, separators=(',', ':')) + ','
            if len(row) + len(v) > 160:
                text, row = text + row + '\n', indent
            row += v
        return text + row.rstrip(',') + '\n'
    terrain = ''.join('    [' + ','.join('' if v is None else str(v) for v in row) + (',' if row[-1] is None else '') + '],\n' for row in grid)
    out = os.path.join(ROOT, 'js/rail-map/pingxi.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(f"""/* © OpenStreetMap contributors, ODbL 1.0. OpenFreeMap / © OpenMapTiles
   https://www.openstreetmap.org/copyright • snapshot 2026-12-20
   Terrain: AWS Terrain Tiles (Terrarium). Generated by tools/build_pingxi_map.py
   Railway bearings (mrad) and land cover every 10 game metres. Heights are metres above Sandiaoling.
   Lots: [chainage, right offset, estimated height, footprint size] in metres. */
'use strict';
window.RAIL_MAP={{pingxi:{{
  bearing:[
{wrap(bearing.tolist())}  ],
  left:'{cover(-1)}',
  right:'{cover(1)}',
  bridges:{json.dumps(spans['bridge'])},
  tunnels:{json.dumps(spans['tunnel'])},
  lots:[
{wrap(lots)}  ],
  river:[
{wrap(water)}  ],
  terrain:{{x:{x0},z:{z0},step:{CELL},rows:[
{terrain}  ]}}
}}}};
""")
    print('grid', cols, 'x', rows, '· lots', len(lots), '· river', len(water), '·', round(os.path.getsize(out) / 1024), 'KB')
    print('bridges', spans['bridge'], '\ntunnels', spans['tunnel'])
    print('grades:' + ','.join(f'{{s:{a},e:{b},g:{g}}}' for a, b, g in grades))


if __name__ == '__main__':
    main()
