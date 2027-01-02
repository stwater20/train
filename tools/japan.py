"""Japan network atlas, generated alongside the existing simulator editions."""
from html import escape
import json
from pathlib import Path
from i18n import LANG, local, alternatives, compact, switch, write
from japan_data import STATIONS, LINES, DRIVES, TRIPS, WALKS, GUIDED
from metro import brand
from route_choices import SHEET, japan_choices

REV='2026122904'
MAP_REV='2026123081'
MLIT='https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html'
INDEX='/japan/'
def sid(name):
    return STATIONS[name]['id']

def path(a=None,b=None):
    if b: return INDEX+f'route/{sid(a)}-to-{sid(b)}/'
    if a in LINES: return INDEX+f'line/{a}/'
    return INDEX+f'station/{sid(a)}/' if a else INDEX

def entries():
    yield None,None
    for a in [*LINES,*STATIONS]: yield a,None
    yield from TRIPS

def paths():
    return [path(*args) for args in entries()]

def generate(root,site):
    root=Path(root)
    data=json.loads((Path(__file__).parent/'data/japan-map.json').read_text())
    assert set(data['positions'])==set(STATIONS) and len({sid(k) for k in STATIONS})==len(STATIONS)
    stations={sid(n):dict(names=v['names'],codes=v['codes'],xy=data['positions'][n]) for n,v in STATIONS.items()}
    lines={}
    for key,v in LINES.items():
        assert len(v['stops'])==len(data['paths'][key])+1
        lines[key]=dict(v,stops=list(map(sid,v['stops'])),track=data['paths'][key])
    network=dict(stations=stations,lines=lines,land=data['land'],walks=[list(map(sid,w)) for w in WALKS],
                 trips=[list(map(sid,t)) for t in TRIPS],drives={k:list(map(sid,v)) for k,v in DRIVES.items()})
    write(root/'japan/network.json',compact(network)+'\n')
    tracks={k:cab_track(k,data) for k in CAB_MARKS}
    # Optional inner-loop through service. Keep the short working intact.
    tracks['komagome']=cab_track('yamanote',data,CAB_MARKS['yamanote']+[6300,7100,8700])
    write(root/'js/tokyo-track.js','/* Track bearings adapted from MLIT N02-25, CC BY 4.0. See tools/japan.py and /japan/ */\nconst TOKYO_TRACK='+compact(tracks)+';\n')
    items=[]
    for a,b in entries():
        loc=path(a,b)
        tags=alternatives(site,loc).replace('<link','<xhtml:link').replace('>','/>')
        for lang in LANG:
            p=local(lang,loc)
            items.append(f'\n  <url><loc>{site+p}</loc>{tags}</url>')
            write(root/p.strip('/')/'index.html',page(site,lang,a,b))
    return ''.join(items)

def page(site,lang,a,b):
    idx=list(LANG).index(lang)
    def tr(*words): return words[idx]
    def name(k): return (LINES.get(k) or STATIONS[k])['names'][idx]
    def url(*args): return local(lang,path(*args))
    def station(n): return f'<a href="{url(n)}">{name(n)}</a>'
    def badge(k,n=None):
        v=LINES[k]
        code=STATIONS[n]['codes'][k] if n else v['badge']
        if k=='shinkansen':code='新幹線' if idx!=1 else 'HSR'
        return f'<i class="code" style="--line:{v["color"]}">{code}</i>'
    def line_link(k,n=None):
        return f'<a class="line" href="{url(k)}">{badge(k,n)}{name(k)}</a>'
    def journey(x,y): return name(x)+' → '+name(y)
    def ride(k):
        x,y=DRIVES[k]
        return f'<a class="ride" href="{local(lang,"/"+k+"/")}">{badge(k)}<span><b>{name(k)}</b><small>{journey(x,y)}</small></span><em>3D</em></a>'
    def stoplist(k):
        result=[]
        for n in LINES[k]['stops']:
            transfers=''.join(f'<a href="{url(l)}" aria-label="{name(l)}">{badge(l)}</a>' for l in STATIONS[n]['codes'] if l!=k)
            result.append(f'<li>{badge(k,n)}{station(n)}<span>{transfers}</span></li>')
        return '<ol class="stops" style="--line:'+LINES[k]['color']+'">' + ''.join(result)+'</ol>'
    def official(k):
        return f'<a class="official" href="{LINES[k]["source"]}" target="_blank" rel="noopener">{tr("查官方路線資訊","Operator information","公式の路線案内")}</a>'
    def near(k):
        seq=LINES[k]['stops']
        around=[]
        for i,n in enumerate(seq):
            if n==a: around+=seq[max(0,i-1):i]+seq[i+1:i+2]
        return f'<section class="neighbor">{line_link(k,a)}<div>{tr("鄰站","Adjacent","隣の駅")}　{"　·　".join(map(station,around))}</div></section>'
    def trip(x,y):
        return f'<a href="{url(x,y)}">{journey(x,y)}</a>'
    home=url()
    loc=path(a,b)
    canon=site+local(lang,loc)
    jp=tr('日本鐵道','Japan Rail Map','日本の鉄道路線図')
    area=tr('東京圈與東海道新幹線','Greater Tokyo & Tokaido Shinkansen','首都圏と東海道新幹線')
    service=tr('條路線與列車服務','lines & services','路線・列車')
    c=tr('站','stations','駅')
    counts=f'{len(LINES)} {service}　{len(STATIONS)} {c}'
    drives=tr('3D 駕駛','3D driving','3D運転')
    legend=tr('路線一覽','All lines','路線一覧')
    transfer=tr('轉乘查詢','Find a route','乗換案内')
    maplabel=tr('鐵道路網圖','Rail map','路線図')
    main=''; line=''; start=end=''; focus=''
    color='#0b6257'
    if b:
        start,end=a,b
        h1=journey(a,b)
        title=h1+' · '+tr('日本鐵路搭車路線與轉乘','Train route and connections','電車の経路と乗り換え')
        desc=tr(f'從{name(a)}搭電車到{name(b)}，查看沿途停靠站、轉乘路線和步行連接，並比較一般列車與特急。',f'Plan the train trip from {name(a)} to {name(b)}. See stops, interchange stations, walking links and service notes.',f'{name(a)}から{name(b)}までの電車の乗り換え、停車駅、徒歩連絡と利用できる路線を地図で確認できます。')
        # A static suggested itinerary keeps the key transfers usable with scripting off.
        via=GUIDED[a,b]
        start_point=a
        for key,stop in via:
            end_point=stop or b
            assert {start_point,end_point} <= set(LINES[key]['stops'])
            main+=line_link(key,start_point)+f'<p>{station(start_point)} → {station(end_point)}</p>'
            main+=f'<p>{LINES[key]["notes"][idx]}</p>'
            start_point=end_point
        assert start_point==b
        for n in [a,b]:
            main+=f'<h2>{station(n)}</h2>'+''.join(line_link(k,n) for k in STATIONS[n]['codes'])
        for k,pair in DRIVES.items():
            if (a,b)==pair: main=ride(k)+main
    elif a in LINES:
        line=a
        v=LINES[a]; color=v['color']; seq=v['stops']
        h1=name(a)
        title=h1+' · '+tr('路線圖、停靠站與轉乘','Route map, stations and transfers','路線図・停車駅・乗り換え')
        desc=f'{h1} · {len(set(seq))} {c} · '+v['notes'][idx]
        main=(ride(a) if a in DRIVES else '')+f'<p>{v["notes"][idx]}</p>{official(a)}<h2>{tr("停靠站","Stops","停車駅")}　{len(set(seq))} {c}</h2>'+stoplist(a)
    elif a:
        start=focus=a
        h1=name(a)+tr('站',' Station','駅')
        title=h1+' · '+tr('路線圖、鄰站與轉乘','Lines, adjacent stops and transfers','路線・隣の駅・乗り換え')
        serve=list(STATIONS[a]['codes'])
        names=tr('、',', ','・').join(name(k) for k in serve)
        desc=tr(f'查詢日本{h1}的車站編號、鄰站與轉乘路線。本站收錄{names}。',f'Explore {h1} in Japan. View station codes, adjacent stops and routes on {names}.',f'{h1}の駅番号、隣の駅、乗り換えと路線図。掲載路線は{names}です。')
        walks=[y if x==a else x for x,y in WALKS if a in (x,y)]
        main=f'<h2>{tr("經過本站","Lines here","この駅の路線")}</h2>'+''.join(near(k) for k in serve)
        if walks: main+='<h2>'+tr('步行轉乘','Walk to','徒歩連絡')+'</h2><div class="chips">'+''.join(station(n) for n in walks)+'</div>'
        for k in serve:
            if k in DRIVES:
                s=LINES[k]['stops']
                u,v=sorted(s.index(n) for n in DRIVES[k])
                if a in s[u:v+1]: main+=ride(k)
    else:
        h1=tr('日本鐵道路網','Japan by rail','日本の鉄道路線図')
        title=tr('日本鐵道路網圖｜東京地鐵、JR、羽田與成田機場轉乘','Japan rail map | Tokyo subway, JR, Haneda and Narita','日本の鉄道路線図｜東京の地下鉄・JR・羽田と成田の乗換案内')
        desc=tr('查東京地鐵、JR、私鐵和東海道新幹線。從羽田到東京、成田到新宿或上野，以及鎌倉、江之島的轉乘路線，附航廈、轉車站與官方時刻表。','Search Tokyo metro, JR and Shinkansen stops. Compare Haneda and Narita transfers, check terminal stations and plan day trips to Kamakura and Enoshima.','首都圏のJR・地下鉄・私鉄・東海道新幹線を駅名や駅番号で検索。羽田・成田空港から都内への乗り換えや、鎌倉・江ノ島への経路を確認できます。')
        main=f'<h2>{tr("熱門搭法","Popular journeys","よく調べる経路")}</h2><div class="chips">' + ''.join(trip(*TRIPS[i]) for i in (0,4,5,7))+'</div>'
        main+=f'<h2>{drives}</h2>'+ride('yamanote')+ride('chuo')
    title+='｜SecTools.tw'
    place=tr('車站名或編號','Station or code','駅名・駅番号')
    def field(k,label,n):
        return f'<label class="field"><span>{label}</span><input id="{k}" placeholder="{place}" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="{k}-list" aria-autocomplete="list" value="{name(n) if n else ""}"><span class="choices" id="{k}-list" role="listbox" hidden></span></label>'
    photo=site+f'/og/{lang}-japan.jpg'
    kind='TrainStation' if focus else 'WebPage'
    graph={'@context':'https://schema.org','@graph':[{'@type':kind,'name':h1,'url':canon,'description':desc,'image':photo},
        {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'item':p,'name':label} for i,(p,label) in enumerate([(site+home,jp)]+([(canon,h1)] if a else []))]}]}
    if not a:
        graph['@graph'].append({'@type':'ItemList','name':tr('搭車路線','Journey guides','区間別の案内'),
            'itemListElement':[{'@type':'ListItem','position':i,'name':journey(x,y),'url':site+url(x,y)}
                               for i,(x,y) in enumerate(TRIPS,1)]})
    sub=area if not a else (STATIONS[a]['names'][2 if idx==1 else 1] if focus else transfer if b else jp)
    large=tr('放大地圖','Expand map','地図を拡大')
    return f'''<!doctype html>
<html lang="{LANG[lang]}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canon}">{alternatives(site,loc)}
<meta property="og:type" content="website"><meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{canon}"><meta property="og:image" content="{photo}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#f9f8f2">
<script type="application/ld+json">{compact(graph)}</script>
<link rel="icon" href="/icons/icon.svg">
<link rel="stylesheet" href="/css/locale.css?v={REV}"><link rel="stylesheet" href="/css/japan.css?v=2027010413">{SHEET if not a else ""}
<script defer src="/js/locale.js?v={REV}"></script><script defer src="/js/rail-share.js?v={REV}"></script>
<link rel="stylesheet" href="/css/route-shelf.css?v={REV}">
<script defer src="/js/route-shelf.js?v={REV}"></script><script defer src="/js/japan.js?v={MAP_REV}"></script>
</head>
<body style="--accent:{color}" data-focus="{sid(focus) if focus else ''}" data-line="{line}" data-from="{sid(start) if start else ''}" data-to="{sid(end) if end else ''}">
<header><a class="logo" href="{local(lang,'/')}" aria-label="{tr('首頁','Home','ホーム')}"><img width="36" height="36" src="/icons/icon.svg" alt=""></a>
<a class="brand" href="{home}">{jp}</a>
<nav><a href="{home}">{maplabel}</a><a href="#lines">{legend}</a><a href="#drive">{drives}</a></nav>
{switch(lang,loc)}<button id="share">{tr('分享','Share','共有')}</button></header>
<main>
<article class="atlas">
<section class="plan">
<small>{sub}</small><h1>{h1}</h1>
{'' if a else '<p class="count">'+counts+'</p>'}
<form id="planner">
<div class="fields">{field('from',tr('起點','From','出発'),start)}{field('to',tr('終點','To','到着'),end)}
<button type="button" id="swap" aria-label="{tr('交換起訖','Swap endpoints','出発と到着を入れ替え')}"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 17V3L2 7M14 3v14l4-4"/></svg></button></div>
<div class="query"><select id="priority" aria-label="{tr('路線偏好','Route preference','経路の条件')}">
<option value="changes">{tr('少轉乘','Fewer transfers','乗換が少ない')}</option><option value="stops">{tr('少停站','Fewer stops','停車駅が少ない')}</option>
<option value="local">{tr('排除加價列車','No supplements','有料特急を除く')}</option></select>
<button id="find">{transfer}</button></div>
<p id="error" role="alert" hidden></p>
</form></section>
<section class="carto" aria-label="{maplabel}">
<canvas id="map" aria-label="{maplabel}" tabindex="0"></canvas>
<div id="load"><div class="arriving"><img src="/icons/rail-loader.svg" width="72" height="24" alt=""></div>
<span role="status">{tr('正在載入日本鐵道路網','Loading the Japan rail map','日本の路線図を読み込み中')}</span>
<a href="">{tr('重新載入','Reload','再読み込み')}</a></div>
<div class="map-select"><select id="filter" aria-label="{legend}"><option value="">{tr("全部路線","All lines","すべての路線")}</option>{''.join(f'<option value="{k}">{name(k)}</option>' for k in LINES)}</select></div>
<button id="expand" aria-label="{large}" title="{large}"><svg width="21" height="21" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 9V3H9M13 3H19V9M19 13V19H13M9 19H3V13"/></svg></button>
<div class="zoom"><button id="plus" aria-label="{tr('放大','Zoom in','拡大')}">+</button><button id="minus" aria-label="{tr('縮小','Zoom out','縮小')}">−</button><button id="fit">{tr('重設','Fit','全体')}</button></div>
<div id="pin" hidden></div><div id="caption" hidden></div>
<div class="attribution"><a href="{MLIT}">MLIT N02</a> · Natural Earth</div>
</section>
<aside><div id="results" aria-live="polite"></div><div id="context">{main}</div></aside>
</article>
<p class="note">{tr('這是選錄路網。轉乘依站序計算，未含即時班次、票價和轉車時間。各列車停靠站與直通運轉請以營運單位為準。','Selected routes only. Connections use stop order and exclude timetables, fares and transfer times. Check operator information for through trains and stopping patterns.','掲載路線の駅順から経路を検索します。時刻・運賃・乗換時間は含みません。停車駅や直通運転は各社の案内でご確認ください。')}</p>
{japan_choices(lang,url,LINES,TRIPS) if not a else ""}<section class="band" id="drive"><h2>{drives}</h2><div class="drives">{''.join(ride(k) for k in DRIVES)}</div></section>
<section class="band"><h2>{tr('認識日本列車','Explore Japanese trains','日本の鉄道を知る')}</h2><div class="chips"><a href="{local(lang,'/japan/guide/')}">{tr('列車種別與車內廣播','Train types & announcements','列車種別と車内放送')}</a><a href="{local(lang,'/trains/japan/')}">{tr('日本列車圖鑑','Japanese train guide','日本の車両図鑑')}</a><a href="{local(lang,'/museum/japan/')}">{tr('日本鐵道歷史館','Japan railway history','日本鉄道歴史館')}</a></div></section>
<section class="band" id="lines"><h2>{legend}</h2><div class="lines">{''.join(line_link(k) for k in LINES)}</div></section>
<section class="band"><h2>{tr("搭車路線","Journey guides","区間別の案内")}</h2><div class="chips">{''.join(trip(*t) for t in TRIPS)}</div></section>
</main>
<footer><a href="{home}">{jp}</a> · <a href="{local(lang,'/live/')}">{tr('台灣即時地圖','Taiwan live map','台湾の運行マップ')}</a> · {brand("guide",lang)}
<p>{tr('路線與車站位置改繪自','Adapted from','路線・駅位置は次の資料を加工して作成')} <a href="{MLIT}">国土数値情報「鉄道」2025 · 国土交通省</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) · <a href="https://www.naturalearthdata.com/">Natural Earth</a></p></footer>
</body></html>
'''


# Match the simulator's 10 m sampling interval. Retain the shapes between
# stations but smooth out joins between tracks and interchanges in N02.
CAB_MARKS={'yamanote':[0,1300,2000,3000,3600,4700,5800],
           'chuo':[0,1300,2600,6600,10300]}

def cab_stops(key):
    return LINES[key]['stops'][:len(CAB_MARKS[key])]

def cab_track(key,data,marks=None):
    from math import atan2,dist,pi
    from bisect import bisect
    marks=marks or CAB_MARKS[key]
    stops=LINES[key]['stops'][:len(marks)]
    points=[]
    rows=[]
    for i,n in enumerate(stops):
        rows.append([*STATIONS[n]['names'],STATIONS[n]['codes'][key],marks[i]])
        if i==0: continue
        start,end=marks[i-1:i+1]
        a=data['positions'][stops[i-1]]
        b=data['positions'][n]
        vertices=[a]+[p for p in data['paths'][key][i-1] if min(dist(p,a),dist(p,b))>55]+[b]
        distance=[0]
        for p,q in zip(vertices,vertices[1:]):
            distance.append(distance[-1]+dist(p,q))
        for mark in range(start,end,10):
            at=distance[-1]*(mark-start)/(end-start)
            j=bisect(distance,at)-1
            f=(at-distance[j])/(distance[j+1]-distance[j])
            points.append(tuple(p+(q-p)*f for p,q in zip(vertices[j],vertices[j+1])))
    points.append(b)
    angles=[]
    for i in range(len(points)):
        a=points[max(0,i-7)]
        b=points[min(len(points)-1,i+7)]
        theta=atan2(b[0]-a[0],a[1]-b[1])
        if angles:theta=angles[-1]+(theta-angles[-1]+pi)%(2*pi)-pi
        angles.append(theta)
    for _ in range(3):
        angles=[sum(angles[max(0,i-5):i+6])/len(angles[max(0,i-5):i+6]) for i in range(len(angles))]
    return {'bearing':[round((angle-angles[0])*1000) for angle in angles],'rows':rows}
