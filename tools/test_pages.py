"""Check the generated site without a browser or a network connection."""
import json
import re
from html import unescape
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from xml.etree import ElementTree

import arcade
import japan
import stamp_guides
import japan_collection
import photo_credits
import play_entry
import stickers
from metro import BY_NAME, brand, LINES, station_path, slug
from metro_fares import pairs, fare, trip, minutes, DATA as TRTC
from metro_spots import SPOTS
from build_pages import ROOT, SITE, PATHS, ROUTE_KEYS, page_path, taiwan_trips, trip_pages
from live_page import load_stations, st_path
from rail_collection import BY_KEY
from live_route import load_od, rt_path
from live_line import INDEX as LINE_INDEX, LINES as RAIL_LINES, load_lines, ln_path


def check_zh_sitemaps(root, primary, groups):
    ns = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
    expected = {}
    for entry in primary.getroot():
        url = entry.findtext(ns+'loc')
        if url == entry.find('{*}link[@hreflang="zh-Hant"]').get('href'):
            expected[url] = entry.findtext(ns+'lastmod')
    groups['main'] = {url[len(SITE):] for url in expected} - set().union(*groups.values())
    index = ElementTree.parse(root/'sitemap-zh.xml').getroot()
    assert index.tag == ns+'sitemapindex'
    locations = [item.findtext(ns+'loc') for item in index.findall(ns+'sitemap')]
    assert sorted(locations) == sorted(f'{SITE}/sitemap-zh-{key}.xml' for key in groups)
    found = {}
    for key, paths in groups.items():
        doc = ElementTree.parse(root/f'sitemap-zh-{key}.xml').getroot()
        assert doc.tag == ns+'urlset'
        urls = set()
        for entry in doc:
            url = entry.findtext(ns+'loc')
            assert entry.tag == ns+'url' and url in expected and url not in found, (key, url)
            fields = [ns+'loc'] + ([ns+'lastmod'] if expected[url] else [])
            assert [child.tag for child in entry] == fields, url
            found[url] = entry.findtext(ns+'lastmod')
            urls.add(url)
        assert urls == {SITE+path for path in paths}, key
    assert found == expected


def main():
    root = Path(ROOT)
    credits={p['src']:p for group in photo_credits.inventory(root) for p in group}
    assert (root/photo_credits.DIRECTORY/'CREDITS.md').read_text()==photo_credits.render(root)
    credited={lang:set() for lang in PATHS}
    pages = {page_path(lang,key):lang for lang in PATHS for key in [None]+ROUTE_KEYS}
    trips = {page_path('zh',trip_pages.slug(t)):t for t in taiwan_trips.records()}
    assert len(trips) == 77
    pages.update({page_path(lang, trip_pages.slug(t)):lang for t in trips.values() for lang in PATHS})
    guide = {'/metro/'} | {f'/metro/{key}/' for key in LINES} | {station_path(name) for name in BY_NAME}
    fares = {'/metro/fare/'} | {f'/metro/fare/{slug(a)}-{slug(b)}/' for a,b in pairs()}
    guide |= fares
    pages.update(dict.fromkeys(guide,'zh'))
    pages.update(dict.fromkeys(arcade.paths(), 'zh'))
    pages['/dispatch/']='zh'
    pages['/about/']='zh'
    pages['/announcements/']='zh'
    pages['/lofi/']='zh'
    pages['/zero/']='zh'
    pages['/bento/']='zh'
    pages['/bento/make/']='zh'
    pages.update(dict.fromkeys(('/japan-bento/', '/japan-bento/stations/', '/japan-bento/guide/', '/japan-bento/stories/'),'zh'))
    pages.update(dict.fromkeys(('/taiwan-bento/', '/taiwan-bento/menu/', '/taiwan-bento/order/', '/taiwan-bento/stories/'),'zh'))
    pages['/track/']='zh'
    pages['/n-gauge/']='zh'
    pages['/stamps/']='zh'
    field_guides = {stamp_guides.path(s):s for s in stamp_guides.stations(root)}
    assert len(field_guides) == 16
    pages.update(dict.fromkeys(field_guides, 'zh'))
    pages['/status/']='zh'
    pages['/delays/']='zh'
    pages['/museum/']='zh'
    pages['/trains/']='zh'
    pages['/trains/models/']='zh'
    pages.update({f'/trains/{key}/':'zh' for key in BY_KEY})
    pages.update(dict.fromkeys(japan_collection.paths(), 'zh'))
    pages.update(dict.fromkeys(('/live/', '/live/tra/', '/live/thsr/'), 'zh'))
    pages['/live/bus/']='zh'
    pages['/live/freeway/']='zh'
    stations = load_stations(ROOT)
    live_st = {st_path(k, v) for k in ('tra', 'thsr') for v in stations[k].values()}
    pages.update(dict.fromkeys(live_st, 'zh'))
    od = load_od(ROOT)
    live_rt = {'/live/route/'} | {rt_path(k) for k in od['pairs']}
    pages.update(dict.fromkeys(live_rt, 'zh'))
    for base in ('', 'en', 'ja'):   # 停掉的路線不能留下孤兒頁
        assert {d.name for d in (root/base/'live/route').iterdir() if d.is_dir()} == set(od['pairs']), base
    live_ln = {LINE_INDEX} | {ln_path(l['slug']) for l in RAIL_LINES}
    pages.update(dict.fromkeys(live_ln, 'zh'))
    pages['/thanks/']='zh'
    pages['/stickers/']='zh'
    pages['/stickers/teaser/']='zh'
    # Never offer a different sticker in the cab than the one picked in the preview.
    picker=(root/'js/photo-stickers.js').read_text()
    for prefix,album in [('d',stickers.DAILY),('w',stickers.WORK)]:
        labels=' '.join(row[0] for row in album)
        assert f"{prefix}:'{labels}'" in picker, prefix
    pages.update(dict.fromkeys(('/cab/','/careers/','/etiquette/','/report/','/privacy/','/greetings/','/updates/','/updates/scenery/','/taiwan/'),'zh'))
    pages.update(dict.fromkeys(japan.paths(), "zh"))
    pages["/japan/guide/"]="zh"
    localized=[p for p in pages if p not in trips and p.startswith(('/games/','/japan/','/metro/','/live/','/delays/','/status/','/trains/','/museum/','/lofi/','/zero/','/bento/','/taiwan-bento/','/japan-bento/','/about/','/announcements/','/track/','/stamps/','/dispatch/','/thanks/','/stickers/','/cab/','/careers/','/etiquette/','/report/','/privacy/','/greetings/','/updates/','/updates/scenery/','/taiwan/'))]
    pages['/support/']='zh'
    localized.extend(['/n-gauge/', '/support/'])
    editions={'zh-Hant':'','en':'/en','ja':'/ja','x-default':''}
    for lang in ('en','ja'):
        pages.update({f'/{lang}'+path:lang for path in localized})
    pages['/live/play/']='zh'
    def page_editions(path):
        return {'zh-Hant':'','x-default':''} if path=='/live/play/' else editions
    sitemap = ElementTree.parse(root/'sitemap.xml')
    urls = [loc.text for loc in sitemap.findall('{*}url/{*}loc')]
    assert len(urls)==len(pages) and set(urls)=={SITE+path for path in pages}
    check_zh_sitemaps(root, sitemap, {
        'metro': guide, 'japan': set(japan.paths()) | {'/japan/guide/'}, 'routes': live_rt,
        'live': live_st | live_ln | {'/live/', '/live/tra/', '/live/thsr/', '/live/bus/', '/live/freeway/', '/live/play/'},
    })
    for node in sitemap.findall('{*}url'):
        url=node.find('{*}loc').text
        key=re.sub('^/(en|ja)/','/',url[len(SITE):])
        assert {n.get('hreflang'):n.get('href') for n in node.findall('{*}link')}=={hl:SITE+prefix+key for hl,prefix in page_editions(key).items()},url
    titles, descriptions, links = set(), set(), {}
    drives = 0
    for path,lang in pages.items():
        html = (root/path.strip('/')/'index.html').read_text(encoding='utf-8')
        key=re.sub('^/(en|ja)/','/',path)
        assert f'<html lang="{("zh-Hant" if lang=="zh" else lang)}"' in html,path
        if key == '/':
            assert html.count(play_entry.ASSETS)==html.count(play_entry.home(lang))==1,path
            assert 'href="/live/play/"' not in html,path
            assert html.count(f'href="{path}n-gauge/" hreflang="{"zh-Hant" if lang=="zh" else lang}"')==1,path
            assert html.count('href="/live/play/#roam" hreflang="zh-Hant"')==1,path
            for art in ('n-gauge', 'roam'):
                assert (root/'art/lobby'/f'{art}.jpg').is_file(), (path,art)
        if key == '/n-gauge/':
            assert '<canvas id="ngFilm"' in html and '<article id="guide">' in html,path
            assert html.count('data-ng="model"')==html.count('data-ng="precision"')==2,path
            assert '9 mm' in html and '12 × 40' in html,path
            graph=json.loads(re.search(r'<script type="application/ld\+json">(.+?)</script>',html).group(1))['@graph']
            game=next(item for item in graph if item['@type']=='VideoGame')
            assert game['url']==SITE+path and game['inLanguage']=='zh-Hant',path
            faq=next(item for item in graph if item['@type']=='FAQPage')
            assert len(faq['mainEntity'])==html.count('<details>')>=4,path
            for item in faq['mainEntity']:
                assert item['name'] in unescape(html.split('<article')[1]),path
                assert item['acceptedAnswer']['text'] in unescape(html.split('<article')[1]),path
        if key.startswith('/games/'):
            assert html.count('class="launch"') == (9 if key=='/games/' else 1), path
            assert 'data-site-version' in html
        if key == '/live/':
            assert html.count('href="/live/play/" hreflang="zh-Hant"')==1,path
            assert html.count(play_entry.ASSETS)==html.count(play_entry.entry(lang))==1,path
        if key == '/support/':
            target = {'zh':'/support','en':'/en/support','ja':'/support/ja'}[lang]
            assert f'href="https://sectools.tw{target}"' in html, path
        if key in ('/updates/', '/support/', '/delays/', '/status/') or '/support"' in html or 'js/career.js?' in html:
            assert html.count('js/support-invite.js?') == 1, path
        for hl,prefix in page_editions(key).items():
            assert f'hreflang="{hl}" href="{SITE}{prefix}{key}"' in html, (path,hl)
        credit = brand("metro", key.strip("/")) if key in guide else brand("live") if key.startswith("/live/") else brand("guide", lang)
        assert credit in html and f'rel="canonical" href="{SITE}{path}"' in html, path
        if key in trips:
            row = trips[key]
            assert f'window.FORCE_TRIP="{row["id"]}"' in html and '<!--TRIPLINKS-->' not in html, path
            assert f'window.FORCE_ROUTE="{row["base"]}"' in html, path
            assert f'/art/taiwan/{row["id"]}.webp' in html.split('</head>',1)[0], path
        if key in trips or key in {page_path('zh',k) for k in [None]+ROUTE_KEYS}:
            assert ' | SecTools.tw</title>' in html, path
            assert html.index('js/photo-stickers.js?') < html.index('js/share.js?') and 'css/photo-stickers.css?' in html, path
            assert f'href="{page_path(lang)}privacy/"' in html, path
            assert '/privacy-policy"' in html and '/support"' in html, path
            graph = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))
            if key in trips:
                stops = next(node for node in graph['@graph'] if node['@type']=='ItemList')
                assert [s['name'] for s in stops['itemListElement']] == [s[int(lang=='en')] for s in row['stations']], path
            game = next(node for node in graph['@graph'] if node['@type']=='VideoGame')
            assert {p['name'] for p in game['author']} == {'陳勝舢','蔡宗霖'},path
        if key in ('/stickers/', '/stickers/teaser/'):
            assert not re.search(r'href="/(?:(?:en|ja)/)?thanks/"',html), path
            assert 'https://line.me/S/shop/sticker/author/6892363' in html, path
            assert not re.search(r'上架後|貼圖預告|予告編|発売後|after release|STICKER TEASER', html), path
            locale = 'zh-Hant' if lang == 'zh' else lang
            for pack, product in [('daily', 39162952), ('work', 39162945)]:
                block = 'album' if key == '/stickers/' else 'ticket'
                item = html.split(f'class="{block} {pack}"', 1)[1].split(f'class="{block} ', 1)[0]
                url = f'https://store.line.me/stickershop/product/{product}/{locale}'
                assert item.count(f'href="{url}"') == html.count(f'href="{url}"') == 1, (path, pack)
        if key=='/stickers/teaser/':
            assert '/thanks/conductor.webp' in html and '/og/window-sets.jpg' in html, path
            replies=re.findall(r'<img class="reply" src="/art/stickers/([dw][0-9]{2})\.webp"',html)
            assert len(set(replies))==4 and sorted(r[0] for r in replies)==list('ddww'),path
            assert 'js/sticker-window.js' in html and 'data-art="window"' in html, path
            shots=re.findall(r'data-shot="(\w+)"',html)
            assert sorted(shots)==sorted(re.findall(r'data-scene="(\w+)"',html)) and len(shots)==4, path
            for anchor in ('#daily','#work'):
                assert f'href="{path.removesuffix("teaser/")}{anchor}"' in html, path
        if key=='/stickers/':
            assert html.count('data-art="valley"') == 2 and 'js/sticker-motion.js' in html, path
            for pack, size in [('d',24), ('w',16)]:
                images=re.findall(f'<img [^>]*src="/art/stickers/({pack}[0-9][0-9].webp)" [^>]*loading="lazy"',html)
                assert images==[f'{pack}{i:02}.webp' for i in range(1,size+1)], path
                assert all((root/'art/stickers'/image).is_file() for image in images)
            assert html.count('data-message="')==40 and html.count('aria-pressed="true"')==2
        if key=='/privacy/':
            assert 'MET Norway' in html and 'privacy-policy"' in html and '366' in html and '15' in html, path
        if key in localized:
            for code,prefix in list(editions.items())[:3]:
                if key in field_guides:
                    assert f'href="{prefix+key}" lang="{code}" hreflang="{code}"' in html,path
                else:
                    assert f'value="{prefix+key}" lang="{code}"' in html,path
            if key in field_guides:
                stop = field_guides[key]
                identifier = stop['id']
                assert f'/stamps/?start={identifier}"' in html and f'viewStaInfo/{identifier}"' in html, path
                assert f'<h1>{stamp_guides.station(stop,lang)}</h1>' in html and stop['source'] in unescape(html)
                assert stop['story'][('zh','en','ja').index(lang)] in unescape(html.split('<article>')[1]), path
                assert f'/stamps/photos/{identifier}.webp' in html and 'rel="license"' in html, path
            if lang!='zh':
                for url in re.findall('<(?:a|form) [^>]*(?:action|href)="(/[^"]*)"',html):
                    if key in field_guides and url in {prefix+key for prefix in editions.values()}:
                        continue  # Station language switches are ordinary links without JavaScript.
                    if urlparse(url).path.endswith('/'):
                        if key.startswith('/games/') and url == '/live/play/#roam':
                            assert f'href="{url}" hreflang="zh-Hant"' in html, path
                            continue
                        assert url.startswith('/'+lang+'/') or (key,url) in {('/live/','/live/play/'),('/updates/','/live/play/#model')},(path,url)
        assert html.count('<h1')==1 and 'noindex' not in html, path
        assert html.count('rel="canonical"') == 1 and 'max-image-preview:large' in html, path
        assert f'property="og:url" content="{SITE}{path}"' in html and 'name="twitter:card"' in html, path
        preview = re.search(r'<meta property="og:image" content="(.+?)">',html)[1]
        assert preview.startswith(SITE+'/') and (root / preview[len(SITE)+1:]).is_file(), (path,preview)
        assert '/art/rolling-stock/' not in html.split('</head>',1)[0], ('uncaptioned preview',path)
        # Check the credit next to each use, including related cards and comparison templates.
        photos=re.split(r'<img\b[^>]*\bsrc="(/art/rolling-stock/[^"]+)"[^>]*>',html)
        for src,body in zip(photos[1::2],photos[2::2]):
            record=credits[src]
            credit=unescape(body.split('</figure>',1)[0])
            for field in ('title','author','source','license','license_url'):
                assert record[field] in credit,(path,src,field)
            assert 'WebP' in credit and 'rel="license' in credit,(path,src)
            credited[lang].add(src)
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
            if url.path.endswith('/metro/drive/'):
                params = parse_qs(url.query)
                line = LINES[params['line'][0]]
                a,b = params['start'][0],params['end'][0]
                assert (line['loop'] or a!=b) and any(a in s and b in s for s in line['services']), link
                if 'dir' in params:
                    assert line['loop'] and params['dir'][0] in ('cw','ccw'), link
                drives+=1
            elif url.path.endswith('/'):
                assert url.path in pages, link
                links[path].add(url.path)
    assert all(files==set(credits) for files in credited.values())
    seen=set()
    todo={'/'}
    while todo:
        path=todo.pop()
        seen.add(path)
        todo.update(links[path]-seen)
    assert '/dispatch/' in seen and '/thanks/' in seen and '/live/' in seen
    assert guide <= seen, guide-seen
    assert set(pages) == seen, sorted(set(pages)-seen)[:10]
    # Every search result must resolve to a public, localized record even without JavaScript.
    rows=json.loads((root/'trains/japan/stock.json').read_text())
    assert len(rows)==len({row[0] for row in rows})==len(japan_collection.read('stock'))
    for lang in PATHS:
        prefix=page_path(lang)
        live_map=(root/f'{prefix[1:]}live/index.html').read_text()
        assert 'href="#about"' in live_map and live_map.count('id="about"')==1, (lang,'live help')
        for group in japan_collection.SHELVES:
            section=(root/f'{prefix[1:]}trains/japan/{group}/index.html').read_text()
            ids=re.findall(r'<article id="v(\d+)"',section)
            assert ids==[r[0] for r in rows if r[1]==group], (lang,group)
        for r in rows:
            for link,_ in r[10]:
                assert prefix+link[1:] in pages
            if r[11]:
                assert (root/r[11][0][1:]).is_file()
                meta=credits[r[11][0]]
                assert r[11]==[meta[k] for k in ('src','author','source','license','license_url','title')]
    for live_section,term in [('','火車即時動態'),('tra/','台鐵即時動態'),('thsr/','高鐵即時動態')]:
        body=(root/f'live/{live_section}index.html').read_text()
        heading=re.search('<h1>(.*?)</h1>',body)[1]
        title=re.search('<title>(.*?)</title>',body)[1]
        assert heading.startswith(term) and title.startswith(heading+'｜'), live_section
        assert f'property="og:title" content="{title}"' in body and f'name="twitter:title" content="{title}"' in body
        graph=json.loads(re.search(r'<script type="application/ld\+json">(.+?)</script>',body)[1])['@graph']
        assert next(node for node in graph if node['@type']=='WebPage')['name']==title
        assert next(node for node in graph if node['@type']=='BreadcrumbList')['itemListElement'][-1]['name']==heading
        if live_section:
            assert 'rail-api.sectools.tw' not in body and '/js/live.js?' not in body
        else:
            assert next(node for node in graph if node['@type']=='WebApplication')['name']==heading
            assert '鐵路即時動態' in re.search('<meta name="description" content="(.+?)">',body)[1]
            assert all(f'<a href="/live/{k}/">{label}即時動態</a>' in body for k,label in [('tra','台鐵'),('thsr','高鐵')])
    # 線路頁：每班車、每個車站都要在三種語言的頁面上，按鈕對準那條線
    for l in RAIL_LINES:
        d = load_lines(ROOT)['lines'][l['slug']]
        for base in ('', 'en', 'ja'):
            body = (root/base/ln_path(l['slug'])[1:]/'index.html').read_text(encoding='utf-8')
            assert body.count('<th scope="row">') == sum(map(len, d['trains'].values())) > 0, (base, l['slug'])
            assert re.search('<ol class="lnst">(.*?)</ol>', body)[1].count('<li>') == len(d['st']), (base, l['slug'])
            assert re.search(r'/live/#area-1[12]\d\.\d+,2\d\.\d+,1[12]\d\.\d+,2\d\.\d+" id="viewLive"', body), (base, l['slug'])
            assert '高雄市' not in body and 'None' not in body, (base, l['slug'])
    active = {n for n, pairs in BY_NAME.items() if any(not LINES[k]['planned'] for k,c in pairs)}
    assert set(SPOTS)==active, set(SPOTS)^active
    for name in BY_NAME:
        path = station_path(name)
        html = (root/path.strip('/')/'index.html').read_text(encoding='utf-8')
        if name not in active:
            assert '本站特色' not in html and '規劃站點' in html, path
            continue
        spot = SPOTS[name]
        image = f"/art/stops/{spot['art']}.svg"
        assert image in html and (root/image[1:]).exists(), path
        assert f"<h2>{spot['title']}</h2>" in html, path
        target = re.search(r'href="(https://www.google.com/maps/search/[^"]+)"',html)
        assert target and (spot['place'] or name) in parse_qs(urlparse(unescape(target[1])).query)['query'][0], path
        # 首末班車：有官方時刻的方向全部列出來，沒有的路線寫明去哪裡查
        for key,code in BY_NAME[name]:
            part=html.split(f'id="line-{key}"')[1].split('</section>')[0]
            want=[t for e in {s[i] for s in LINES[key]['services'] if code in s for i in (0,-1)} for t in [TRTC['ends'].get(f'{code}|{e}')] if t]
            assert sorted(re.findall(r'<span>首班 (.*?)</span><b>末班 (.*?)</b>',part))==sorted(map(tuple,want)), (path,key)
            assert want or LINES[key]['planned'] or '首末班車時間請查<a href="http' in part, (path,key)
    # 票價頁：標題的金額與時間要和官方資料算出來的一致
    for a,b in pairs():
        html=(root/f'metro/fare/{slug(a)}-{slug(b)}/index.html').read_text(encoding='utf-8')
        assert f'<title>{a}到{b}捷運票價{fare(a,b)[0]}元、約{minutes(trip(a,b)["sec"])}分鐘' in html, (a,b)
    assert fare('昆陽','亞東醫院')[:2]==[45,18]
    driver=(root/'metro/drive/index.html').read_text(encoding='utf-8')
    assert 'noindex,follow' in driver and brand('metro-drive') in driver
    print(f'{len(pages)} unique pages, {len(guide)} linked metro guides, {drives} valid station departures')


if __name__=='__main__':
    main()
