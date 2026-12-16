"""Static, crawlable metro guide. The same ordered services feed the simulator."""
import json
import re
from html import escape
from pathlib import Path
from urllib.parse import urlencode

from metro_data import STATIONS, LINES, NOTES, WALK

VERSION = '2026121607'
CREDIT = {'zh':'網站策劃 陳勝舢', 'en':'Website planning by Sheng-Shan Chen', 'ja':'サイト企画 Sheng-Shan Chen'}
GUIDE = {'zh':'北北基捷運・桃園機捷全線導覽', 'en':'Metro guide & simulator (中文)', 'ja':'台北・新北・基隆・桃園の路線案内（中文）'}
BY_NAME = {n:[] for n in NOTES}
for key, line in LINES.items():
    for code in line['codes']:
        BY_NAME[STATIONS[code]].append((key, code))
ON_FOOT = {STATIONS[a]:STATIONS[b] for pair in WALK for a,b in (pair,pair[::-1])}


def slug(name):
    return BY_NAME[name][0][1].lower().replace('/','-')


def station_path(name):
    return f'/metro/station/{slug(name)}/'


def station_title(name):
    return name if name.endswith('車站') else name+'站'


def pill(key, label=None):
    line = LINES[key]
    code = label or line['badge']
    return f'<b class="badge" style="--route:{line["color"]}">{code}</b>'


def line_link(key, code=None):
    line = LINES[key]
    status = '（規劃中）' if line['planned'] else ''
    return f'<a class="line-link" href="/metro/{key}/">{pill(key, code)}{line["name"]}{status}</a>'


def drive(key, start, end):
    return '/metro/drive/?'+escape(urlencode(dict(line=key, start=start, end=end)))


def terminals(line):
    return STATIONS[line['codes'][0]]+' → '+'／'.join(STATIONS[s[-1]] for s in line['services'])


def chooser(key):
    line = LINES[key]
    rows = ''
    for service in line['services']:
        start, end = service[0], service[-1]
        options = ''.join(f'<option value="{code}">{code} {STATIONS[code]}</option>' for code in service)
        dest = options.replace(f'value="{end}"', f'value="{end}" selected')
        rows += f'''<form action="/metro/drive/" class="choose">
        <input type="hidden" name="line" value="{key}">
        <label>起點<select name="start">{options}</select></label>
        <button type="button" class="swap" aria-label="對調起點與終點" title="對調起點與終點">⇄</button>
        <label>終點<select name="end">{dest}</select></label>
        <button class="action">{'規劃路段模擬試駕' if line['planned'] else '前往駕駛室'} →</button></form>'''
    return f'''<aside class="panel" id="ride"><h2>選擇行駛區間</h2>{rows}
      <p>可自行駕駛或切換乘客視角。距離、場景與時刻經遊戲縮編。</p></aside>'''


def sources(keys):
    links = dict.fromkeys(LINES[k]['source'] for k in keys)
    return '<p class="sources">路網資料　'+'　'.join(f'<a href="{url}">{name} ↗</a>' for name,url in links)+'</p>'


def lookup():
    return '''<div class="lookup" hidden><label for="lookup">找車站或路線</label>
    <input id="lookup" type="search" autocomplete="off" placeholder="試試中山、A12 或紅線" aria-controls="results">
    <div id="results" hidden></div></div>'''


def hub():
    rows = ''
    for key, line in LINES.items():
        tag = '規劃中' if line['planned'] else line['alias']
        rows += f'''<a class="board" href="/metro/{key}/">{pill(key)}
        <span><strong>{line['name']}</strong><small>{tag}</small><em>{terminals(line)}</em></span>
        <span>{len(line['codes'])} 站　›</span></a>'''
    return f'''<section class="hero"><div class="wrap"><div class="kicker">METRO GUIDE　 /　 北北基桃</div>
      <h1>北北基捷運<br>與桃園機場捷運</h1>
      <p>查沿線車站、看轉乘，也可以自己開一段。</p>{lookup()}</div></section>
      <div class="wrap"><div class="headrow"><h2>路線一覽</h2><span>點選路線查看站序與轉乘</span></div>
      <div class="boards">{rows}</div>
      <aside class="note">基隆捷運第一階段尚未通車，僅提供規劃資料與模擬試駕。實際班次、票價與營運異動請查閱各營運單位公告。</aside>
      {sources(LINES)}</div>'''


def track_row(key, code):
    name = STATIONS[code]
    links = ''.join(line_link(k) for k,c in BY_NAME[name] if k != key)
    if name in ON_FOOT:
        other = ON_FOOT[name]
        links += f'<a class="walk" href="{station_path(other)}">步行至{other} ↗</a>'
    return f'''<li><a class="stop" href="{station_path(name)}"><small>{code}</small>{name}</a>
          <span class="links">{links}</span></li>'''


def line_page(key):
    line = LINES[key]
    tracks = ''
    services = line['services']
    common = 0
    if len(services)>1:
        for a,b in zip(*services):
            if a != b:
                break
            common += 1
        tracks = '<h3>共線區間</h3><ol>'+''.join(track_row(key,c) for c in services[0][:common])+'</ol>'
    for service in services:
        if common:
            tracks += f'<h3>從{STATIONS[service[common-1]]}往{STATIONS[service[-1]]}</h3>'
        tracks += '<ol>'+''.join(track_row(key,c) for c in service[common:])+'</ol>'
    classic = {'a':('airport','長庚醫院 → 機場第一航廈'), 'r':('tamsui','北投 → 淡水')}.get(key)
    extra = f'<p><a class="more" href="/{classic[0]}/">經典景觀版　{classic[1]} ↗</a></p>' if classic else ''
    return f'''<div class="wrap split" style="--route:{line['color']}"><article>
      <div class="heading">{pill(key)}<div><div class="kicker">{line['source'][0]}　/　{line['alias']}</div>
      <h1>{line['name']}</h1></div></div><h2>{terminals(line)}</h2>
      <p class="intro">{line['intro']}</p><p class="note">{line['tip']}</p>{extra}</article>
      {chooser(key)}
      <section class="track"><div class="headrow"><h2>{'規劃站序' if line['planned'] else '沿線車站與轉乘'}</h2>
      <span>共 {len(line['codes'])} 站</span></div>{tracks}{sources([key])}</section></div>'''


def directions(key, code):
    line = LINES[key]
    links = {}
    for service in line['services']:
        if code not in service:
            continue
        i = service.index(code)
        for path in (service[i:],service[:i+1][::-1]):
            if len(path)<2:
                continue
            near, end = STATIONS[path[1]], STATIONS[path[-1]]
            text = '模擬試駕' if line['planned'] else '從本站開車'
            links[end] = f'''<div class="direction"><div><strong>往{end}</strong>
             <small>下一站　<a href="{station_path(near)}">{near} ›</a>　 ·　距終點 {len(path)-1} 站</small></div>
             <a class="start" href="{drive(key,code,path[-1])}">{text} →</a></div>'''
    status = '<span class="warning">尚未通車</span>' if line['planned'] else ''
    return f'''<section class="directions"><h2>{line_link(key,code)}{status}</h2>
      {''.join(links.values())}<p>{line['tip']}</p></section>'''


def station_page(name):
    pairs = BY_NAME[name]
    planned = all(LINES[k]['planned'] for k,c in pairs)
    badges = {c:k for k,c in reversed(pairs) if LINES[k]['planned']==planned}
    badge = ''.join(pill(badges[c],c) for c in reversed(badges))
    walk = ''
    if name in ON_FOOT:
        other = ON_FOOT[name]
        walk = f'<a class="more" href="{station_path(other)}">步行轉乘　{station_title(other)} ↗</a>'
    heading = '規劃站點・尚未通車' if planned else '車站指南'
    planner = '' if planned else f'''<form id="planner" data-origin="{name}" hidden>
        <label for="destination">從{name}出發</label>
        <input type="search" required id="destination" placeholder="輸入目的地站名或站碼" list="destinations" autocomplete="off">
        <datalist id="destinations"></datalist>
        <button class="action">查轉乘路線</button><div id="itinerary" aria-live="polite"></div></form>'''
    return f'''<div class="wrap split"><article><div class="kicker">{heading}　/　STATION GUIDE</div>
      <div class="heading"><h1>{station_title(name)}</h1>{badge}</div>
      <p class="intro">{NOTES[name]}</p>{walk}</article>
      <aside class="panel">{planner}{lookup()}
      <a class="more" href="/metro/">全部捷運路線 →</a></aside>
      <div class="stops">{''.join(directions(k,c) for k,c in pairs)}
      <p>模擬遊戲採用縮短的站距與示意場景。實際行程請以官方資訊為準。</p>
      {sources(k for k,c in pairs)}</div></div>'''


def build_metro(root, site, src):
    root = Path(root)
    paths = []

    def write(path, html):
        target = root / path.strip('/') / 'index.html'
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_text(html,encoding='utf-8')

    def page(path, title, desc, body, crumbs, schema):
        paths.append(path)
        crumbs = [('火車駕駛模擬','/'),('捷運導覽','/metro/')]+crumbs
        nav = ' / '.join(f'<a href="{url}">{label}</a>' for label,url in crumbs[:-1])
        if path=='/metro/':
            nav = '<a href="/">回出發大廳</a>'
        trail = {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,
                     'name':label,'item':site+url} for i,(label,url) in enumerate(crumbs)]}
        data = json.dumps({'@context':'https://schema.org','@graph':[trail,{**schema,'url':site+path,'description':desc}]},ensure_ascii=False)
        title = escape(title+'｜火車駕駛模擬')
        desc = escape(desc)
        write(path,f'''<!doctype html>
<html lang="zh-Hant"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{site}{path}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:url" content="{site}{path}"><meta property="og:type" content="website">
<meta property="og:image" content="{site}/og.jpg"><meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0b1016">
<link rel="icon" href="/icons/icon.svg"><link rel="stylesheet" href="/css/metro.css?v={VERSION}">
<script type="application/ld+json">{data}</script>
<script defer src="/js/metro-network.js?v={VERSION}"></script><script defer src="/js/metro-guide.js?v={VERSION}"></script>
</head><body class="guide">
<header><nav class="wrap"><a href="/metro/" class="brand"><img src="/icons/icon.svg" width="38" height="38" alt="">捷運導覽</a>
<div>{nav}</div></nav></header>
<main>{body}</main>
<footer class="wrap"><a href="/">火車駕駛模擬</a><a href="/metro/">捷運導覽</a><span>{CREDIT['zh']}</span></footer>
</body></html>
''')

    page('/metro/','台北捷運、新北捷運、桃園機捷與基隆捷運路線指南',
         '查詢北北基捷運、淡海與安坑輕軌、桃園機場捷運的站序與轉乘。從任一站出發體驗 3D 模擬駕駛，另收錄基隆捷運規劃站點。',
         hub(),[],{'@type':'CollectionPage','name':'北北基捷運與桃園機場捷運'})
    for key,line in LINES.items():
        path = f'/metro/{key}/'
        heading = line['name']+'（'+line['alias']+'）'
        if line['source'][0] in ['台北捷運','新北捷運']:
            heading = line['source'][0]+heading
        detail = '規劃站點與模擬試駕' if line['planned'] else '停靠站、轉乘與模擬駕駛'
        items = [{'@type':'ListItem','position':i+1,'name':c+' '+STATIONS[c],'url':site+station_path(STATIONS[c])}
                 for i,c in enumerate(line['codes'])]
        page(path,heading+' '+detail,terminals(line)+'。'+line['intro'],line_page(key),[(line['name'],path)],
             {'@type':'ItemList','name':heading,'itemListElement':items})
    for name, pairs in BY_NAME.items():
        path = station_path(name)
        active = [(k,c) for k,c in pairs if not LINES[k]['planned']]
        title = station_title(name)
        lines = '、'.join(LINES[k]['name'] for k,c in active or pairs)
        codes = ' / '.join(dict.fromkeys(c for k,c in active or pairs))
        heading = title+' '+codes+'｜'+lines+('行車方向與轉乘' if active else '規劃站點（尚未通車）')
        k = pairs[0][0]
        page(path,heading,heading+'。'+NOTES[name],station_page(name),[(LINES[k]['name'],f'/metro/{k}/'),(title,path)],
             {'@type':'SubwayStation' if active else 'WebPage','name':title if active else heading,'identifier':codes})

    # Only the guide and metro game load this index. Ignore arbitrary query strings in search engines.
    network = dict(lines={k:{field:line[field] for field in ['name','badge','color','alias','services','tunnel','planned']}
                   for k,line in LINES.items()},stops={c:[name,slug(name)] for c,name in STATIONS.items()},notes=NOTES,walk=WALK)
    (root/'js/metro-network.js').write_text('// Generated by tools/build_pages.py\nconst METRO = '+
             json.dumps(network,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    driver = re.sub(r'<!--SEO-->.*?<!--/SEO-->', '<title>捷運模擬駕駛｜火車駕駛模擬</title>\n<meta name="robots" content="noindex,follow">',src,flags=re.S)
    driver = re.sub(r'<!--ABOUT-->.*?<!--/ABOUT-->', f'<p class="foot"><a href="/metro/">捷運導覽</a> · {CREDIT["zh"]}</p>',driver,flags=re.S)
    driver = driver.replace('</head>',f'<link rel="stylesheet" href="/css/metro.css?v={VERSION}">\n</head>')
    driver = driver.replace('<!--FORCE-->',f'''
<script src="/js/metro-network.js?v={VERSION}"></script>
<script src="/js/metro-run.js?v={VERSION}"></script>
<script src="/js/metro-scene.js?v={VERSION}"></script>''')
    write('/metro/drive/',driver.replace('src="js/','src="/js/').replace('href="css/','href="/css/'))
    assert len(paths)==len(set(paths))
    return paths
