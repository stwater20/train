"""Check the generated site without a browser or a network connection."""
import json
import re
from html import unescape
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from xml.etree import ElementTree

from metro import BY_NAME, CREDIT, LINES, station_path
from build_pages import ROOT, SITE, PATHS, ROUTE_KEYS, page_path


def main():
    root = Path(ROOT)
    pages = {page_path(lang,key):lang for lang in PATHS for key in [None]+ROUTE_KEYS}
    guide = {'/metro/'} | {f'/metro/{key}/' for key in LINES} | {station_path(name) for name in BY_NAME}
    pages.update(dict.fromkeys(guide,'zh'))
    sitemap = ElementTree.parse(root/'sitemap.xml')
    urls = [loc.text for loc in sitemap.findall('{*}url/{*}loc')]
    assert len(urls)==len(pages) and set(urls)=={SITE+path for path in pages}
    titles, descriptions, links = set(), set(), {}
    drives = 0
    for path,lang in pages.items():
        html = (root/path.strip('/')/'index.html').read_text(encoding='utf-8')
        assert CREDIT[lang] in html and f'rel="canonical" href="{SITE}{path}"' in html, path
        assert html.count('<h1')==1 and 'noindex' not in html, path
        title = re.search(r'<title>(.+?)</title>',html).group(1)
        desc = re.search(r'<meta name="description" content="(.+?)">',html).group(1)
        assert title not in titles and desc not in descriptions, path
        titles.add(title)
        descriptions.add(desc)
        schema = re.search(r'<script type="application/ld\+json">(.+?)</script>',html).group(1)
        assert json.loads(schema)['@graph'], path
        links[path] = set()
        for link in re.findall(r'<a [^>]*href="(/[^"]*)"',html):
            url = urlparse(unescape(link))
            if url.path=='/metro/drive/':
                params = parse_qs(url.query)
                line = LINES[params['line'][0]]
                a,b = params['start'][0],params['end'][0]
                assert a!=b and any(a in s and b in s for s in line['services']), link
                drives+=1
            elif url.path.endswith('/'):
                assert url.path in pages, link
                links[path].add(url.path)
    seen=set()
    todo={'/'}
    while todo:
        path=todo.pop()
        seen.add(path)
        todo.update(links[path]-seen)
    assert guide <= seen, guide-seen
    driver=(root/'metro/drive/index.html').read_text(encoding='utf-8')
    assert 'noindex,follow' in driver and CREDIT['zh'] in driver
    print(f'{len(pages)} unique pages, {len(guide)} linked metro guides, {drives} valid station departures')


if __name__=='__main__':
    main()
