"""Static, crawlable metro guide. The same ordered services feed the simulator."""
import json
import re
from html import escape
from pathlib import Path
from urllib.parse import urlencode

from metro_data import STATIONS, LINES, NOTES, WALK

VERSION = '2026121608'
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


ART = (Path(__file__).resolve().parents[1]/'art/metro.svg').read_text(encoding='utf-8')
GLYPHS = {
    'search':'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5.5 5.5',
    'arrow':'M3 12h18m-7-7 7 7-7 7',
    'chevron':'M9 5l7 7-7 7',
    'swap':'M7 20V4L3 8m14-4v16l4-4',
    'map':'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
    'train':'M5 15V6q0-3 3-3h8q3 0 3 3v9q0 3-3 3H8q-3 0-3-3Zm0-4h14M9 18l-3 3m9-3 3 3M9 14h.1m5.9 0h.1M12 4v7',
    'route':'M6 18h11a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h11M6 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM22 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    'info':'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 11v5m0-9v.2',
    'walk':'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM4 12l3-4 5-1 4 5h4M12 7l-2 7 5 3 1 5m-7-6-4 6',
}


def icon(name):
    return f'<svg aria-hidden="true" class="ico i-{name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="{GLYPHS[name]}"/></svg>'


def chooser(key):
    line = LINES[key]
    rows,tabs = '', ''
    for i,service in enumerate(line['services']):
        start, end = service[0], service[-1]
        if len(line['services'])>1:
            tabs += f'<button type="button" data-service="{i}" aria-pressed="{str(i==0).lower()}">{STATIONS[end]}端</button>'
        options = ''.join(f'<option value="{code}">{code}　{STATIONS[code]}</option>' for code in service)
        dest = options.replace(f'value="{end}"', f'value="{end}" selected')
        rows += f'''<form action="/metro/drive/" class="choose">
        <input type="hidden" name="line" value="{key}">
        <div class="ports">
          <label><span>起點</span><select name="start">{options}</select>{icon('chevron')}</label>
          <button type="button" class="swap" aria-label="對調起點與終點" title="對調起點與終點">{icon('swap')}</button>
          <label><span>終點</span><select name="end">{dest}</select>{icon('chevron')}</label>
        </div>
        <div class="fare"><output>行駛 {len(service)-1} 站</output><span>駕駛・乘客視角</span></div>
        <button class="action">{'規劃路段模擬試駕' if line['planned'] else '前往駕駛室'}{icon('arrow')}</button></form>'''
    return f'''<aside class="panel" id="ride"><h2>{icon('train')}選擇駕駛區間</h2>
      <div class="branches" hidden>{tabs}</div>{rows}
      <p>場景、站距與行車時間為遊戲設定。</p></aside>'''


def sources(keys):
    links = dict.fromkeys(LINES[k]['source'] for k in keys)
    return '<p class="sources">路網資料　'+'　'.join(f'<a href="{url}">{name} ↗</a>' for name,url in links)+'</p>'


def lookup():
    return f'''<div class="lookup" hidden><label>{icon('search')}
    <input id="lookup" type="search" aria-label="搜尋站名、站碼或路線" autocomplete="off" placeholder="站名、站碼或路線" aria-controls="results">
    <kbd>/</kbd></label><div id="results" hidden></div></div>'''


def hub():
    rows = ''
    operators = {'全部':'全部','台北捷運':'台北捷運','新北捷運':'新北捷運','桃園捷運':'桃園機捷','基隆市政府':'基隆捷運'}
    filters = ''.join(f'<button data-group="{op}" aria-pressed="{str(op=="全部").lower()}">{label}</button>' for op,label in operators.items())
    for key,line in LINES.items():
        tag = '規劃中' if line['planned'] else line['alias']
        rows += f'''<a class="board" data-operator="{line['source'][0]}" href="/metro/{key}/">{pill(key)}
        <span><strong>{line['name']}</strong><small>{tag}</small><em>{terminals(line)}</em></span>
        <span>{len(line['codes'])} 站 {icon('chevron')}</span></a>'''
    return f'''<section class="hero">
      <div class="scene">{ART}</div>
      <div class="wrap"><div class="kicker"><i></i> METRO GUIDE</div>
      <h1>北北基捷運<br>與桃園機場捷運</h1>
      <p>找車站、查轉乘，或選一段路自己開。</p>{lookup()}
      <div class="quick">常用車站<a href="{station_path('台北車站')}">台北車站</a>
      <a href="{station_path('板橋')}">板橋</a><a href="{station_path('機場第一航廈')}">機場第一航廈</a></div></div></section>
      <div class="wrap"><div class="headrow"><h2>路線一覽</h2><nav class="filters" hidden>{filters}</nav></div>
      <div class="boards">{rows}</div>
      <aside class="note">{icon('info')}<span>基隆捷運第一階段尚未通車，僅提供規劃資料與模擬試駕。實際班次、票價與營運異動請查閱各營運單位公告。</span></aside>
      {sources(LINES)}</div>'''


def track_row(key,code):
    name=STATIONS[code]
    links=''.join(line_link(k) for k,c in BY_NAME[name] if k!=key)
    if name in ON_FOOT:
        other=ON_FOOT[name]
        links+=f'<a class="walk" href="{station_path(other)}">{icon("walk")}{other}</a>'
    return f'''<li><a class="stop" href="{station_path(name)}#{key}"><small>{code}</small>{name}</a>
          <span class="links">{links}</span>{icon('chevron')}</li>'''


def line_page(key):
    line=LINES[key]
    tracks=''
    services=line['services']
    common=0
    if len(services)>1:
        for a,b in zip(*services):
            if a!=b:
                break
            common+=1
        tracks='<h3>共線區間</h3><ol>'+''.join(track_row(key,c) for c in services[0][:common])+'</ol>'
    for service in services:
        if common:
            tracks+=f'<h3>從{STATIONS[service[common-1]]}往{STATIONS[service[-1]]}</h3>'
        tracks+='<ol>'+''.join(track_row(key,c) for c in service[common:])+'</ol>'
    classic={'a':('airport','長庚醫院 → 機場第一航廈'),'r':('tamsui','北投 → 淡水')}.get(key)
    extra=f'<a class="more" href="/{classic[0]}/">經典景觀版　{classic[1]} ↗</a>' if classic else ''
    return f'''<div style="--route:{line['color']}"><section class="line-hero">
      <div class="scene">{ART}</div>
      <div class="wrap"><div class="kicker">{line['source'][0]}　/　{line['alias']}</div>
      <div class="heading">{pill(key)}<h1>{line['name']}</h1></div>
      <div class="terminals">{terminals(line)}</div>
      <div class="jump"><a href="#stations">{icon('route')} 全線 {len(line['codes'])} 站</a>
      <a href="#ride">{icon('train')} 區間駕駛</a></div></div></section>
      <div class="wrap split"><article>
      <p class="intro">{line['intro']}</p><div class="note">{icon('info')}<span>{line['tip']}</span></div>{extra}</article>
      {chooser(key)}
      <section class="track" id="stations"><div class="headrow"><h2>{'規劃站序' if line['planned'] else '沿線車站'}</h2>
      <small>選擇站名查看轉乘與周邊</small></div>{tracks}{sources([key])}</section></div></div>'''


def directions(key,code):
    line=LINES[key]
    links={}
    for service in line['services']:
        if code not in service:
            continue
        i=service.index(code)
        for path in (service[i:],service[:i+1][::-1]):
            if len(path)<2:
                continue
            near,end=STATIONS[path[1]],STATIONS[path[-1]]
            text='試駕' if line['planned'] else '開這段'
            links[end]=f'''<div class="direction"><div><strong>往{end}</strong>
             <small>下一站　<a href="{station_path(near)}#{key}">{near}</a>　·　距終點 {len(path)-1} 站</small></div>
             <a class="start" href="{drive(key,code,path[-1])}">{icon('train')}{text}</a></div>'''
    status='（規劃中）' if line['planned'] else ''
    return f'''<section class="directions" id="line-{key}" style="--route:{line['color']}">
      <div class="headrow"><h2>{pill(key)}{line['name']}{status}</h2>
      <a href="/metro/{key}/">全線站序 {icon('chevron')}</a></div>
      {''.join(links.values())}<div class="note">{icon('info')}<span>{line['tip']}</span></div></section>'''


def neighbor(key,code,step):
    near={}
    for service in LINES[key]['services']:
        if code not in service:
            continue
        i=service.index(code)+step
        if 0<=i<len(service):
            c=service[i]
            near[c]=STATIONS[c]
    return ''.join(f'<a href="{station_path(n)}#{key}"><small>{c}</small><b>{n}</b></a>' for c,n in near.items())


def station_page(name):
    pairs=BY_NAME[name]
    planned=all(LINES[k]['planned'] for k,c in pairs)
    walk=''
    if name in ON_FOOT:
        other=ON_FOOT[name]
        walk=f'<a class="walk" href="{station_path(other)}">{icon("walk")}步行至{station_title(other)}{icon("chevron")}</a>'
    tabs,neighbors='',''
    for i,(k,code) in enumerate(pairs):
        line=LINES[k]
        status='（規劃中）' if line['planned'] else ''
        short={'a':'機捷','sb':'規劃中','r':'紅線','bl':'藍線','br':'棕線'}.get(k,line['name'])
        tabs+=f'''<a data-line="{k}" href="#line-{k}" style="--route:{line['color']}" aria-current="{str(i==0).lower()}">{pill(k,code)}<span class="long">{line['name']}{status}</span><span class="short">{short}</span></a>'''
        neighbors+=f'''<div class="adjacent" data-near="{k}"{(' hidden' if i else '')}>
          <div>{neighbor(k,code,-1)}</div><div>{neighbor(k,code,1)}</div></div>'''
    planner='' if planned else f'''<aside class="panel" hidden><form id="planner" data-origin="{name}">
        <h2>{icon('route')}查轉乘路線</h2><div class="ports">
        <div class="fixed"><span>起點</span><strong>{name}</strong></div>
        <label><span>終點</span><input type="search" required id="destination" placeholder="輸入站名或站碼" list="destinations" autocomplete="off"></label></div>
        <datalist id="destinations"></datalist>
        <button class="action">查詢搭法{icon('arrow')}</button><div id="itinerary" aria-live="polite"></div></form></aside>'''
    key,code=pairs[0]
    return f'''<section class="station-sign" style="--route:{LINES[key]['color']}"><div class="wrap">
      <nav class="line-tabs" aria-label="切換路線">{tabs}</nav>
      <div class="station-face"><h1>{station_title(name)}</h1>{neighbors}</div>
      </div><div class="sign-rail"></div></section>
      <div class="wrap split station-layout"><article><p class="intro">{NOTES[name]}</p>{walk}</article>{planner}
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
        nav = lookup() if path!='/metro/' else '<a class="back" href="/">回出發大廳 '+icon('arrow')+'</a>'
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
<header><nav class="wrap"><a href="/" class="brand">{icon('train')}<span>火車駕駛模擬</span></a>
<a class="section-name" href="/metro/">捷運導覽</a>{nav}</nav></header>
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
    driver = driver.replace('<body>',f'<body>\n<template id="metro-scene">{ART}</template>')
    write('/metro/drive/',driver.replace('src="js/','src="/js/').replace('href="css/','href="/css/'))
    assert len(paths)==len(set(paths))
    return paths
