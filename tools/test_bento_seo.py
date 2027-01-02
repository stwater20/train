"""Offline checks for the 30 generated bento guides and game pages."""
import json
from collections import Counter, defaultdict
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://' + (ROOT / 'CNAME').read_text().strip()
LANGS = {'zh-Hant': '', 'en': '/en', 'ja': '/ja'}
GAME = '/bento/make/'
PATHS = (
    '/bento/', GAME,
    '/taiwan-bento/', '/taiwan-bento/menu/', '/taiwan-bento/order/', '/taiwan-bento/stories/',
    '/japan-bento/', '/japan-bento/stations/', '/japan-bento/guide/', '/japan-bento/stories/',
)


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.tags = defaultdict(list)
        self.text = defaultdict(list)
        self.ids = set()
        self.options = defaultdict(set)
        self.group = self.capture = None
        self.feed(file.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tags[tag].append(a)
        if 'id' in a:
            self.ids.add(a['id'])
        if 'data-group' in a:
            self.group = a['data-group']
        if self.group and tag == 'button' and 'data-id' in a:
            self.options[self.group].add(a['data-id'])
        if tag in ('title', 'h1') or (tag == 'script' and a.get('type') == 'application/ld+json'):
            self.capture = tag
            self.text[tag].append('')

    def handle_data(self, data):
        if self.capture:
            self.text[self.capture][-1] += data

    def handle_endtag(self, tag):
        if tag == 'section':
            self.group = None
        if tag == self.capture:
            self.capture = None


@lru_cache(None)
def read(path):
    return Page(file_for(path))


def file_for(path):
    file = ROOT / unquote(path).lstrip('/')
    return file / 'index.html' if path.endswith('/') else file


def check_recipe(fragment, options, url):
    # Match the complete v1 format in js/bento-maker.js. A box-only draft is not a sample meal.
    parts = fragment.split('.')
    assert len(fragment) < 99 and 4 <= len(parts) <= 7 and parts[0] == 'v1', (url, fragment)
    for group, value in zip(('box', 'rice', 'main'), parts[1:4]):
        assert value in options[group], (url, fragment, group)
    sides = parts[4:]
    assert len(set(sides)) == len(sides) and set(sides) <= options['side'], (url, fragment)


def check_links(page, url, game):
    destinations, examples = set(), []
    for a in page.tags['a']:
        if 'href' not in a:  # Download links receive a blob URL when the card opens.
            continue
        assert a['href'], url
        link = urlsplit(urljoin(url, a['href']))
        if link.netloc != urlsplit(SITE).netloc:
            continue
        assert file_for(link.path).is_file(), (url, a['href'])
        destinations.add(link.path)
        if link.path == game and link.fragment.startswith('v1.'):
            check_recipe(link.fragment, read(game).options, url)
            examples.append(link.fragment)
        elif link.fragment:
            assert unquote(link.fragment) in read(link.path).ids, (url, a['href'])
    if url == SITE + game:
        assert len(set(examples)) >= 3, (url, examples)
    else:
        assert game in destinations, (url, 'missing local game link')


def check_images(page, url):
    sources = [m['content'] for m in page.tags['meta']
               if m.get('property') == 'og:image' or m.get('name') == 'twitter:image']
    assert sources, (url, 'missing preview image')
    for img in page.tags['img']:
        assert img.get('src') and img.get('alt') is not None, (url, img)
        if img.get('fetchpriority') == 'high':
            assert img['alt'].strip(), (url, img)
        sources.append(img['src'])
        if img.get('srcset'):
            sources.extend(entry.split()[0] for entry in img['srcset'].split(','))
    for src in sources:
        target = urlsplit(urljoin(url, src))
        assert src and target.netloc == urlsplit(SITE).netloc and file_for(target.path).is_file(), (url, src)


def main():
    sitemap = defaultdict(list)
    for node in ElementTree.parse(ROOT / 'sitemap.xml').getroot():
        sitemap[node.findtext('{*}loc')].append(node)
    zh = Counter(node.findtext('{*}loc') for node in ElementTree.parse(ROOT / 'sitemap-zh-main.xml').getroot())
    seen = {'title': {}, 'description': {}}
    for path in PATHS:
        alternates = {lang: SITE + prefix + path for lang, prefix in LANGS.items()}
        alternates['x-default'] = alternates['zh-Hant']
        for lang, prefix in LANGS.items():
            url = alternates[lang]
            page = read(prefix + path)
            assert page.tags['html'][0]['lang'] == lang, url
            assert len(page.text['h1']) == 1 and page.text['h1'][0].strip(), (url, 'h1')
            descriptions = [m['content'] for m in page.tags['meta'] if m.get('name') == 'description']
            for field, values in [('title', page.text['title']), ('description', descriptions)]:
                assert len(values) == 1 and values[0].strip(), (url, field)
                value = ' '.join(values[0].split())
                assert value not in seen[field], (field, url, seen[field].get(value))
                seen[field][value] = url

            assert [a['href'] for a in page.tags['link'] if a.get('rel') == 'canonical'] == [url], url
            assert len(sitemap[url]) == 1 and zh[url] == int(lang == 'zh-Hant'), (url, 'sitemap')
            for links in (page.tags['link'], sitemap[url][0].findall('{*}link')):
                pairs = [(a.get('hreflang'), a.get('href')) for a in links if a.get('rel') == 'alternate']
                assert len(pairs) == len(alternates) and dict(pairs) == alternates, (url, pairs)

            data = [json.loads(script) for script in page.text['script']]
            graph = [node for doc in data for node in doc.get('@graph', [doc])]
            crumbs = [node['itemListElement'] for node in graph if node.get('@type') == 'BreadcrumbList']
            assert len(crumbs) == 1 and crumbs[0] and crumbs[0][-1].get('item') == url, (url, crumbs)
            check_images(page, url)
            check_links(page, url, prefix + GAME)
    print(len(seen['title']), 'bento pages checked: metadata, sitemaps, breadcrumbs, links, images and recipes')


if __name__ == '__main__':
    main()
