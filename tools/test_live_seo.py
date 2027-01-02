"""Offline checks for search landings, station metadata and sitemap parity."""
import json
import re
from html import unescape
from pathlib import Path
from xml.etree import ElementTree

from live_page import LIVE_CONTENT_DATE, LIVE_RELATED, load_stations, st_path

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://train.sectools.tw'


def check():
    data = load_stations(ROOT)
    stations = {st_path(k, v): sid for k in ('tra', 'thsr') for sid, v in data[k].items()}
    dates = {e.findtext('{*}loc'): e.findtext('{*}lastmod')
             for e in ElementTree.parse(ROOT / 'sitemap.xml').getroot()}
    count = 0
    for prefix in ('', '/en', '/ja'):
        titles, summaries = set(), set()
        for path in [*LIVE_RELATED, *stations]:
            url = SITE + prefix + path
            page = (ROOT / (prefix + path)[1:] / 'index.html').read_text(encoding='utf-8')
            title = unescape(re.search(r'<title>(.*?)</title>', page)[1])
            desc = unescape(re.search(r'<meta name="description" content="([^"]+)"', page)[1])
            assert title not in titles and desc not in summaries, url
            titles.add(title)
            summaries.add(desc)
            assert f'rel="canonical" href="{url}"' in page, url
            graph = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', page)[1])['@graph']
            nodes = {n['@type']: n for n in graph}
            assert len(graph) == len(nodes), url
            web, crumbs = nodes['WebPage'], nodes['BreadcrumbList']
            assert web['name'] == title and web['description'] == desc and web['url'] == url, url
            assert web['breadcrumb']['@id'] == crumbs['@id'], url
            steps = crumbs['itemListElement']
            assert steps[-1]['item'] == url
            for number, step in enumerate(steps, 1):
                assert step['position'] == number and step['item'] in dates, step
            if path in stations:
                place = nodes['TrainStation']
                assert len(steps) == 4 and place['identifier'] == stations[path], url
                assert place['url'] == url and web['mainEntity']['@id'] == place['@id'], url
                assert data['v'] in desc and dates[url] == max(LIVE_CONTENT_DATE, data['v']), url
                assert 'data-nosnippet data-original hidden' in page, url
            else:
                assert dates[url] == LIVE_CONTENT_DATE, url
                for link in web['relatedLink']:
                    assert link in dates and f'href="{link[len(SITE):]}"' in page, (url, link)
                if path in ('/live/', '/delays/'):
                    assert web['mainEntity']['@id'] == nodes['WebApplication']['@id'], url
                if path == '/live/':
                    assert 'class="openingCopy" data-nosnippet' in page, url
            count += 1
    print(f'{count} Live and station pages passed metadata, schema, links and date checks')


if __name__ == '__main__':
    check()
