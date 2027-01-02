"""Offline checks for the playable TRA network after tools/build_pages.py."""
import json
import re
from collections import Counter, defaultdict
from html.parser import HTMLParser
from math import isfinite
from pathlib import Path
from urllib.parse import urlsplit

from taiwan_trips import records
from tourist_alignment import trace_railway

ROOT = Path(__file__).resolve().parents[1]
LINES = set('north mountain coast south pingtung south-link hualien-taitung north-link '
            'yilan shenao pingxi neiwan liujia jiji shalun chengzhui'.split())
SCENES = set('city town port coast field orchard hill river estuary industrial viaduct underground'.split())


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


def javascript_data(path, name):
    source = read(path)
    declaration = re.search(rf'\bconst\s+{name}\s*=\s*', source)
    assert declaration, (path, name)
    return json.JSONDecoder().raw_decode(source, declaration.end())[0]


def main_route(source, key):
    """The two original scenarios live directly in data.js, outside ISLAND_DATA."""
    route = re.search(rf'''\bkey\s*:\s*['"]{key}['"].*?\bstations\s*:\s*\[(.*?)\]''', source, re.S)
    assert route, key
    blocks = re.findall(r'\{([^{}]*)\}', route[1])
    if key == 'hualien':
        extension = re.search(r'''ROUTE\.key\s*===\s*['"]hualien['"]\s*\)\s*\{\s*
                              ROUTE\.extended\s*=\s*true\s*;\s*
                              ROUTE\.stations\.push\(\s*\{([^{}]*)\}''', source, re.X)
        assert extension, 'Fengtian extension'
        blocks.append(extension[1])
    stops = []
    for block in blocks:
        name = re.search(r'''\bname\s*:\s*['"]([^'"]+)['"]''', block)
        pos = re.search(r'\bpos\s*:\s*(\d+)', block)
        assert name and pos, (key, block)
        stops.append((name[1], int(pos[1])))
    return stops


def translations(row, field):
    text = row[field]
    key = row['id'], field
    assert len(text) == 3 and all(isinstance(s, str) and s.strip() for s in text), key
    assert re.search('[一-龥]', text[0]) and re.search('[a-zA-Z]', text[1]), key
    assert not re.search('[一-龥]', text[1]), key
    assert re.search('[ぁ-ヿ一-龥]' if field == 'name' else '[ぁ-ヿ]', text[2]), key


def check_geometry(row, trace):
    key, stations = row['id'], row['stations']
    points = [s[2] - stations[0][2] for s in stations]
    length = points[-1]
    assert len(points) >= 2 and points == sorted(set(points)), key
    assert all(a and b and isinstance(m, int) and isfinite(h) for a, b, m, h in stations), key
    for field in ('name', 'desc'):
        translations(row, field)
    if row.get('network'):
        for field in ('cue', 'note'):
            translations(row, field)
        ref = urlsplit(row['source'])
        assert ref.scheme == 'https' and ref.hostname, key
        assert type(row['double']) is bool and type(row['electric']) is bool, key
        assert not (row['double'] and row.get('single')), key
        assert all(k in row for k in ('zones', 'shot', 'tunnels', 'headings')), key

    for field in ('single', 'zones', 'tunnels'):
        prev = 0
        for a, b, *extra in row.get(field, []):
            assert prev <= a < b <= length, (key, field, a, b)
            if field == 'zones':
                assert a == prev and len(extra) == 1 and extra[0] in SCENES, (key, a, b, extra)
                if extra[0] in ('river', 'estuary'):
                    assert not any(a <= p <= b for p in points), (key, 'station on bridge')
                if extra[0] in ('river', 'estuary', 'underground'):
                    assert all(b <= s or e <= a for s, e in row['tunnels']), (key, 'overlap', a, b)
            else:
                assert not extra, (key, field)
                if field == 'tunnels':
                    assert not any(a <= p <= b for p in points), (key, 'station in tunnel')
            prev = b
        if field == 'zones' and 'zones' in row:
            assert prev == length, (key, 'incomplete scenery')
    if 'shot' in row:
        pos, side = row['shot']
        assert 0 <= pos <= length and side in ('L', 'R'), (key, row['shot'])
        assert not any(a <= pos <= b for a, b in row.get('tunnels', [])), (key, 'shot in tunnel')
    if 'headings' in row:
        assert len(row['headings']) == len(stations)-1, key
        for a, b, angles in zip(stations, stations[1:], row['headings']):
            assert angles == trace(a, b), (key, a[0], b[0], 'outdated bearings')
            assert angles[0] == 0 and len(angles) == len(range(0, b[2]-a[2], 120)), key


def check_lines(rows, lines, stops, trace):
    grouped = defaultdict(list)
    for row in rows:
        line = row.get('line') or {'yilan': 'yilan', 'north': 'north-link'}[row['chain']]
        grouped[line].append(row)
    assert set(grouped) | {'pingxi'} == set(lines) == LINES
    original = read('js/data.js')
    hops = Counter()
    for line, data in lines.items():
        expected = [(stops[c][0], round(km*1000)) for c, km in data['st']]
        sections = sorted(grouped[line], key=lambda r: r['stations'][0][2])
        actual = []
        if line in ('pingxi', 'hualien-taitung'):
            base = main_route(original, 'pingxi' if line == 'pingxi' else 'hualien')
            # The playable maps predate the live timetable. Intermediate
            # markers differ by at most 0.1 km. Endpoints must match exactly.
            for i, (name, pos) in enumerate(base):
                target, km = expected[i]
                tolerance = 0 if i in (0, len(base)-1) else 100
                assert name == target and abs(pos-km) <= tolerance, (line, name, pos, km)
            actual.extend(expected[:len(base)])
        for i, row in enumerate(sections):
            stations = [(name, km) for name, _, km, _ in row['stations']]
            if actual:
                assert actual[-1] == stations[0], (line, row['id'], 'broken connection')
            actual.extend(stations[1:] if actual else stations)
            nxt = sections[i+1]['id'] if i+1 < len(sections) else None
            assert row.get('next') == nxt, (line, row['id'], 'next', nxt)
        assert actual == expected, (line, actual, expected)
        for (u, a), (v, b) in zip(actual, actual[1:]):
            hops[u, v] += 1
            # Also exercise map matching on the legacy scenarios. Their
            # runtime paths use individual maps rather than generated headings.
            angles = trace((u, None, a), (v, None, b))
            assert all(abs(x-y) < 1000 for x, y in zip(angles, angles[1:])), (line, u, v)
    # Count station pairs per line, not as a set: the Liujia and Neiwan
    # services both run the first three hops from North Hsinchu to Zhuzhong.
    shared = ['北新竹', '千甲', '新莊', '竹中']
    assert {k: n for k, n in hops.items() if n > 1} == dict.fromkeys(zip(shared, shared[1:]), 2)
    return hops


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links = Counter()
        self.scripts = []
        self.html = read(path)
        self.feed(self.html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a' and attrs.get('href'):
            self.links[attrs['href']] += 1
        if tag == 'script' and attrs.get('src'):
            self.scripts.append(Path(urlsplit(attrs['src']).path).name)


def check_pages(rows):
    for prefix in ('', 'en/', 'ja/'):
        directory = Page(prefix + 'taiwan/index.html')
        for url in ('pingxi/', 'hualien/?extended=1'):
            assert directory.links['/' + prefix + url], (prefix, url)
            route = url.split('/')[0]
            page = Page(prefix + route + '/index.html')
            assert re.search(rf'''\bFORCE_ROUTE\s*=\s*['"]{route}['"]''', page.html), (prefix, route)
        for row in rows:
            key = row['id']
            path = prefix + 'taiwan/' + key.lower() + '/'
            assert directory.links['/' + path] == 1, (path, 'missing or duplicate entry')
            page = Page(path + 'index.html')
            for token, value in (('FORCE_ROUTE', 'pingxi'), ('FORCE_TRIP', key)):
                assert re.search(rf'''\b{token}\s*=\s*['"]{re.escape(value)}['"]''', page.html), path
            for script in ('island-data.js', 'island-trips.js', 'tra-sections.js'):
                if script == 'tra-sections.js' and not row.get('network'):
                    continue
                assert page.scripts.count(script) == 1, (path, script)
                assert page.scripts.index(script) < page.scripts.index('data.js'), (path, script)


def main():
    net = json.loads(read('live/net.json'))
    lines = json.loads(read('tools/live_lines.json'))['lines']
    trace = trace_railway(net)
    stages = javascript_data('js/island-data.js', 'ISLAND_DATA')
    detail = javascript_data('js/tra-sections.js', 'TRA_SECTIONS')
    # Match tuple-valued source fields to their JSON array representation.
    original = list(records())
    source = json.loads(json.dumps({r['id']: r for r in original}))
    assert len(source) == len(original) and set(source) == {r['id'] for r in stages}
    assert len(stages) == len({r['id'].lower() for r in stages}) == len(source)
    assert set(detail) == {r['id'] for r in stages if r.get('network')}
    rows = [r for r in stages if r['base'] == 'pingxi']
    for row in rows:
        key = row['id']
        if key in detail:
            assert not row.keys() & detail[key].keys(), (key, 'duplicate payload')
            row.update(detail[key])
            for field in ('source', 'note'):
                row[field] = source[key][field]
        for field, value in source[key].items():
            assert row.get(field) == value, (key, field, 'rebuild pages')
        check_geometry(row, trace)
    hops = check_lines(rows, lines, net['st']['tra'], trace)
    check_pages(rows)
    print(f'TRA: {len(lines)} lines, {sum(hops.values())} hops ({len(hops)} unique), '
          f'{len(rows)} trip pages per language + Pingxi and extended Hualien, geometry OK')


if __name__ == '__main__':
    main()
