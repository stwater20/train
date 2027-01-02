"""/live/ 台灣列車即時動態地圖的頁面（地圖本體在 js/live.js，路網在 live/net.json）"""
import json
import re
from functools import lru_cache
from html import escape
from pathlib import Path
from urllib.parse import urlencode
from live_guides import AREAS, LINKS, guide

VERSION = '2026122605'
MAP_VERSION = '2026122801'
TRACKER_VERSION = '2027010101'
LIVE_UI_VERSION = '2027010201'
STATION_VERSION = '2027010301'
LIVE_CONTENT_DATE = '2027-01-02'
MAP_NAME = '火車即時動態地圖'
TITLE = f'{MAP_NAME}｜查列車位置、台鐵誤點與高鐵班次 | SecTools.tw'
DESC = ('火車到哪了？輸入車次或站名，在地圖上追蹤台灣鐵路即時動態，查台鐵誤點、預估到站時間和台北捷運進站倒數。'
        '高鐵位置依時刻表推算。')
OPERATORS = {'/live/tra/': 'tra', '/live/thsr/': 'thsr'}
OPERATOR_NAMES = {
    'tra': ('台鐵即時動態', 'Taiwan Railway (TRA) train tracker', '台鉄の運行情報'),
    'thsr': ('高鐵即時動態', 'Taiwan High Speed Rail (THSR) train tracker', '台湾高鉄の運行情報'),
}

# These links are also available in the visible, localised navigation and guide text.
LIVE_RELATED = {
    '/live/': ('/live/tra/', '/live/thsr/', '/delays/', '/live/route/'),
    '/live/tra/': ('/live/', '/delays/', '/live/route/', '/status/'),
    '/live/thsr/': ('/live/', '/live/route/', '/status/', '/live/tra/'),
    '/delays/': ('/live/', '/live/tra/', '/status/', '/live/route/'),
}


def link_live_schema(graph, site, path, lang):
    """Use the same page identities in the map, directories and arrival board."""
    if path not in LIVE_RELATED:
        return
    prefix = site + ('' if lang == 'zh' else '/' + lang)
    index = {'zh': 0, 'en': 1, 'ja': 2}[lang]
    page = next(node for node in graph if node['@type'] == 'WebPage')
    crumbs = next(node for node in graph if node['@type'] == 'BreadcrumbList')
    url = page['url']
    crumbs['@id'] = url + '#breadcrumb'
    page.update({'@id': url + '#page', 'breadcrumb': {'@id': crumbs['@id']},
                 'relatedLink': [prefix + other for other in LIVE_RELATED[path]]})
    labels = crumbs['itemListElement']
    map_name = (MAP_NAME, 'Taiwan live trains', '台湾の列車マップ')[index]
    if path in OPERATORS:
        if len(labels) == 2:
            labels.insert(1, {'@type': 'ListItem', 'name': map_name, 'item': prefix + '/live/', 'position': 2})
        labels[-1].update(name=OPERATOR_NAMES[OPERATORS[path]][index], position=3)
        return
    name = map_name if path == '/live/' else ('台鐵誤點排行榜', 'TRA delay rankings', '台鉄の遅延ランキング')[index]
    labels[-1]['name'] = name
    page['mainEntity'] = {'@id': url + '#app'}
    graph.append({'@type': 'WebApplication', '@id': url + '#app', 'name': name, 'url': url,
                  'description': page['description'], 'inLanguage': page['inLanguage'],
                  'applicationCategory': 'TravelApplication', 'operatingSystem': 'Any',
                  'isAccessibleForFree': True, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'TWD'},
                  'publisher': {'@id': 'https://sectools.tw/#org'}})


def icon(path, size=20):
    return (f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" fill="none" stroke="currentColor" stroke-width="1.9" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{path}</svg>')


TABS = [
    ('info', '概況', '<path d="M4 20V11m5.3 9V5m5.4 15v-6M20 20V8"/>'),
    ('trip', '查路線', '<circle cx="6" cy="18.5" r="2.4"/><circle cx="18" cy="5.5" r="2.4"/><path d="M8.6 18.5H15a3.3 3.3 0 0 0 0-6.6H9a3.2 3.2 0 0 1 0-6.4h6.4"/>'),
    ('late', '誤點榜', '<circle cx="12" cy="13" r="8"/><path d="M12 8.6V13l2.8 1.9M9.5 2.5h5"/>'),
    ('refund', '退費', '<path d="M4 7.5h16v3.2a2 2 0 0 0 0 3.9v2.9H4v-2.9a2 2 0 0 0 0-3.9zM10 7.5v10"/>'),
]
FAQ = [
    ('台鐵今天哪些車次誤點？', '打開「誤點榜」看目前延誤的臺鐵列車，點車次就能在地圖上追蹤。完整排行榜可查停靠站和收藏車次。時刻表回放不套用即時誤點。'),
    ('如何查台北捷運進站時間？', '在地圖搜尋站名或站碼，例如「南港軟體園區」或「BR23」。選取北捷站後會開啟捷運圖層，顯示各方向的進站資訊。點「釘選」後，下次搜尋時會優先列出這座車站。'),
    ('如何設定火車到站提醒？', '選取一班行駛中的台鐵或高鐵列車，點停靠站旁的鈴鐺，選擇下車站和提前多久提醒。請保持網頁開啟，提醒依時刻表與可用的誤點資料估算，搭車請留意車內廣播。'),
    ('怎麼找離我最近的車站？', '按「我的位置」並允許這次定位，地圖會標出你的位置，依直線距離列出附近的臺鐵、高鐵和台北捷運站。點臺鐵或高鐵站能直接查班次。也可以不開定位，直接搜尋站名。'),
    ('怎麼查台鐵列車現在跑到哪？', '在上方輸入車次（例如 408），或直接點地圖上的列車，就會顯示下一站、預計到站時間與誤點分鐘，地圖會跟著列車移動；按「追蹤視角」會貼近列車一路跟著開。'),
    ('怎麼看某個車站接下來有哪些車？', '輸入車站名稱（例如 臺北、新竹）或點地圖上的車站，會列出接下來 4 小時每班車的開車時間、誤點和目前位置，可以篩對號、區間與順行、逆行。'),
    ('高鐵和捷運的位置怎麼算的？', '臺鐵依當天時刻表加上即時誤點推算，約每分鐘更新。高鐵沒有提供逐班即時位置，依時刻表推算。在「圖層」勾選北捷或按「台北」，就能依各站的進站倒數推算捷運位置。'),
    ('為什麼深夜地圖上沒有車？', '臺鐵末班車大約凌晨 1 點前到站，首班車約 4 點半後發車，捷運也已收班。可以拖曳下方時間軸，依時刻表回放任何時段，或按「從首班車開始看」快轉。'),
    ('臺鐵誤點可以退費嗎？', '可以。還沒上車時誤點超過 10 分鐘可免手續費退票；已搭乘且原因歸責臺鐵、延誤 45 分鐘以上，指定車次對號票可全額退費或換一張同等級車票；不可歸責臺鐵的延誤要 120 分鐘以上。地圖的「退費」分頁有整理與官方條文連結。'),
    ('高鐵延誤怎麼退費？', '抵達目的地比時刻表晚 30 分鐘以上未滿 60 分鐘退還實收票價 50%，60 分鐘以上全額退還；天然災害造成的速限延誤不適用。'),
    ('可以查兩站之間要多久、多少錢嗎？', '可以。在「查路線」輸入出發和抵達車站，會列出接下來的臺鐵與高鐵班次、行車時間、票價與即時誤點，並附上臺鐵與高鐵訂票連結。'),
    ('地圖上方的燈號是什麼意思？', '綠燈代表即時資料正常更新；黃燈代表資料延遲或捷運資料暫停；紅燈代表有資料無法取得。本站的 TDX 免費額度用完時，地圖會標示受影響的服務。有今天的時刻表時仍可推算位置，沒有班表時就無法顯示該系統的班次。點一下燈號可以看說明。'),
    ('可以一起看公車和國道路況嗎？', '按「圖層」分別開啟公車位置或高速公路路況。選擇地區後可以搜尋公車路線、車牌，國道可依方向與交流道篩選。公車顯示最近定位，國道分色表示路段車速。兩者預設關閉，回放和電影視角期間暫停更新。'),
    ('資料從哪裡來？', '列車時刻、即時誤點、捷運進站倒數、軌道形狀與車站位置來自交通部 TDX。公車資料來自雙北公車動態系統與 TDX，國道路況來自高速公路局。底圖來自 OpenFreeMap 與 OpenStreetMap。'),
    ('台北到高雄火車多少錢、要多久？', '每條熱門路線都有自己的頁面，例如「台北到高雄火車」會並列高鐵與台鐵的票價、最快與一般行車時間、首末班和直達時刻表；其他兩站可以用左側「查路線」查接下來的班次與票價。'),
    ('可以看 3D 地形嗎？', '可以。按右下角的「3D」會打開真實地形與山體陰影並把地圖傾斜，看得到中央山脈，列車沿著山谷、海岸跑；網址加上 ?3d=1 可以直接分享 3D 畫面。'),
    ('電影視角怎麼看？', '按「電影視角」跟著一班列車看沿線地圖，也能先搜尋車次再進入。開啟 DJ 模式時，自動鏡位會跟著音樂重拍切換。按「節拍運鏡」可改成固定的跟車、側拍或俯瞰。按「離開」就會回到原本的地圖。'),
    ('可以邊聽音樂邊追蹤列車嗎？', '可以。按「配樂」選擇原創曲或貼上 YouTube 影片網址。開啟「DJ 模式」後，追蹤視角和電影的自動鏡位會在重拍切鏡。原聲依錄音強弱和節拍運鏡，YouTube 依播放進度和拍速推算，可連點「跟拍」校正。關閉「列車跟拍」就能只聽歌。'),
]


@lru_cache(maxsize=1)
def non_passenger_stops(root):
    # 與車站頁沿用同一份停靠資料，排除號誌站與虛擬站。
    f = Path(root) / 'tools' / 'live_stations.json'
    if not f.exists():
        return ''
    tra = json.loads(f.read_text(encoding='utf-8'))['tra']
    return ','.join(sid for sid, v in tra.items() if not v['n'])


def timetable_attr(root):
    file = Path(root) / 'live' / 'timetable.json'
    if not file.exists():
        return ''
    return ' data-timetable="' + escape(json.loads(file.read_text(encoding='utf-8'))['date']) + '"'


@lru_cache(maxsize=1)
def net_version(root):
    net = Path(root) / 'live' / 'net.json'
    return json.loads(net.read_text(encoding='utf-8')).get('v', '') if net.exists() else ''


def guide_body(h1, article, st='', trip='', lang='zh', operator='', line=''):
    """先提供靜態資料。使用者查詢班次或開啟地圖才需要即時資料。"""
    def label(zh, en, ja):
        return {'zh': zh, 'en': en, 'ja': ja}[lang]
    if operator:
        link = ''
        section = label('台灣鐵路即時動態', 'Taiwan train status', '台湾の列車運行情報')
        action = label('開啟全台地圖', 'Open train map', '列車マップを開く')
    elif st:
        link = '#st-' + st
        section = label('台鐵時刻表' if st.startswith('tra-') else '高鐵時刻表', 'Station timetable', '駅時刻表')
        action = label('在地圖看班次', 'View on map', '地図で確認')
    elif trip:
        a, b = trip.split('|')
        link = '?' + urlencode({'from': a, 'to': b})
        section = label('直達班次與票價', 'Direct trains and fares', '直通列車と運賃')
        action = label('查今天的班次', 'Today’s trains', '本日の列車を検索')
    elif line:
        link = line
        section = label('台鐵路線', 'Railway line', '台鉄の路線')
        action = label('在地圖看這條線', 'See this line on the map', '地図でこの路線を見る')
    else:
        link = '#trip'
        section = label('路線指南', 'Route guide', '路線案内')
        action = label('在地圖查路線', 'Plan a trip', '地図で経路を検索')
    station = ''
    if st:
        station = f'''<div id="stationDepartures" data-station="{escape(st)}" data-nosnippet data-original hidden>
      <button type="button" aria-controls="stationResults">{label('查下一班車','Next departures','次の発車を調べる')}</button>
      <div id="stationResults" role="status" aria-live="polite" aria-atomic="true"></div>
    </div></div>'''
    return f'''<body class="live rail-guide">
<header class="guide-nav">
  <a href="/" class="rail-home"><img src="/icons/icon.svg" width="34" height="34" alt="">{label('台灣鐵道','Taiwan Rail','台湾鉄道')}</a>
  <button type="button" id="sharePage">{label('分享','Share','共有')}</button>
</header>
<main class="about">
  {'<div class="station-head">' if st else ''}<div class="guide-heading">
    <div><span>{section}</span><h1>{escape(h1)}</h1></div>
    <a href="/live/{escape(link)}" id="viewLive"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true" width="21" height="21"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/></svg>{action}</a>
  </div>{station}
  {article}
</main>
</body></html>
'''


def render(root, site, brand, path, title, desc, h1, ld, about, st='', trip='', line=''):
    netv = net_version(root) if st or path == '/live/' else ''
    image = site + '/og/live.jpg'
    ld['@graph'].append({'@type':'WebPage','@id':site+path+'#page','url':site+path,'name':title,
                         'description':desc,'inLanguage':'zh-Hant','image':image,'isPartOf':{'@id':site+'/#website'}})
    link_live_schema(ld['@graph'], site, path, 'zh')
    if st:
        station_schema(ld['@graph'], site, path, 'zh', h1)
    html = f'''<!doctype html>
<html lang="zh-Hant" data-net="{netv}"{timetable_attr(root) if st or path == '/live/' else ''}><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{site}{path}">
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{site}{path}"><meta property="og:type" content="website">
<meta property="og:site_name" content="台灣鐵道"><meta property="og:locale" content="zh_TW">
<meta property="og:image" content="{image}"><meta property="og:image:alt" content="台灣鐵道列車動態地圖的電影視角">
<meta name="twitter:image" content="{image}"><meta name="twitter:title" content="{escape(title)}">
<meta name="twitter:description" content="{escape(desc)}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0c1016">
<script>try{{var t=localStorage.getItem('theme')||localStorage.getItem('live-theme')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.dataset.theme=t;if(t==='light')document.querySelector('meta[name=theme-color]').content='#f2efe8'}}catch(e){{}}</script>
<link rel="icon" href="/icons/icon.svg">
<link rel="stylesheet" href="/css/rail-share.css?v={VERSION}">
<link rel="stylesheet" href="/css/live.css?v={LIVE_UI_VERSION if path == '/live/' else MAP_VERSION if path in OPERATORS else VERSION}">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script defer src="/js/rail-share.js?v={VERSION}"></script>
'''
    out = Path(root) / path.strip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    if path != '/live/':
        if st:
            html += f'''<link rel="stylesheet" href="/css/station-departures.css?v={STATION_VERSION}">
<script defer src="/js/station-departures.js?v={STATION_VERSION}"></script>
'''
        if path == '/live/route/':
            from route_choices import SHEET, PICKER
            html += SHEET + PICKER
        if path in OPERATORS:
            html += f'<script defer src="/js/live-operator.js?v={MAP_VERSION}"></script>'
        html += '</head>' + guide_body(h1, about, st, trip, operator=OPERATORS.get(path), line=line)
        out.write_text(html, encoding='utf-8')
        return path
    html += f'''
<link rel="preconnect" href="https://rail-api.sectools.tw" crossorigin>
<link rel="preconnect" href="https://tiles.openfreemap.org" crossorigin>
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" media="print" onload="this.media='all'">
<link rel="stylesheet" href="/css/live-film.css?v={LIVE_UI_VERSION}">
<link rel="stylesheet" href="/css/live-traffic.css?v={MAP_VERSION}">
<link rel="stylesheet" href="/css/live-shell.css?v={LIVE_UI_VERSION}">
<script defer src="/js/rail-data.js?v={STATION_VERSION}"></script>
<script defer src="/js/live-music.js?v={VERSION}"></script>
<script defer src="/js/live-film.js?v={LIVE_UI_VERSION}"></script>
<script defer src="/js/live-opening.js?v={LIVE_UI_VERSION}"></script>
<script defer src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<script defer src="/js/live-photos.js?v={MAP_VERSION}"></script>
<script type="application/json" id="busAreas">{json.dumps(AREAS, ensure_ascii=False)}</script>
<script defer src="/js/live-traffic.js?v={VERSION}"></script>
<script defer src="/js/live-location.js?v={VERSION}"></script>
<link rel="stylesheet" href="/css/live-weather.css?v={MAP_VERSION}">
<link rel="stylesheet" href="/css/live-timeline.css?v={MAP_VERSION}">
<link rel="stylesheet" href="/css/live-reminder.css?v={MAP_VERSION}">
<link rel="stylesheet" href="/css/live-health.css?v={LIVE_UI_VERSION}">
<link rel="stylesheet" href="/css/live-follow.css?v={LIVE_UI_VERSION}">
<link rel="stylesheet" href="/css/live-trends.css?v={MAP_VERSION}">
<script defer src="/js/live-weather.js?v={MAP_VERSION}"></script>
<script defer src="/js/live-timeline.js?v={TRACKER_VERSION}"></script>
<script defer src="/js/live-reminder.js?v={LIVE_UI_VERSION}"></script>
<script defer src="/js/live-trends.js?v={MAP_VERSION}"></script>
<link rel="stylesheet" href="/css/live-desk.css?v={TRACKER_VERSION}">
<link rel="stylesheet" href="/css/live-commute.css?v={LIVE_UI_VERSION}">
<link rel="stylesheet" href="/css/live-adventure.css?v={TRACKER_VERSION}">
<script defer src="/js/live-desk.js?v={LIVE_UI_VERSION}"></script>
<script defer src="/js/live-commute.js?v={LIVE_UI_VERSION}"></script>
<script defer src="/js/live-adventure.js?v={TRACKER_VERSION}"></script>
<script defer src="/js/live.js?v={STATION_VERSION}"></script>
</head><body class="live">
{Path(__file__).with_name('live_opening.html').read_text(encoding='utf-8')}
<header class="bar">
  <a class="rail-home" href="/" aria-label="回火車駕駛模擬器首頁"><img src="/icons/icon.svg" width="32" height="32" alt=""></a>
  <h1>{escape(h1)}</h1>
  <button id="feed" class="feed wait" type="button" hidden><i aria-hidden="true"></i><span>連線中</span></button>
  <form id="find" role="search" autocomplete="off">
    <input id="q" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="matches" enterkeyhint="search" placeholder="搜尋車站或車次" aria-label="輸入車站或車次">
    <button>查詢</button>
    <div id="matches" role="listbox" aria-label="車站與車次" hidden></div>
  </form>
  <button id="theme" type="button" aria-label="切換淺色／深色模式" title="切換淺色／深色模式"></button>
  <div class="tmenu"><button id="toolsBtn" class="pill" aria-label="工具" title="工具" type="button" aria-expanded="false" aria-controls="toolsPanel"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg><span>工具</span></button>
  <div id="toolsPanel" class="tpanel" hidden>
    <div id="quick" class="quick" role="group" aria-label="設定"></div>
    <div id="railTools" data-original>
      <button id="openDepartures" type="button" aria-haspopup="dialog"></button>
      <button id="openDisruptions" type="button" aria-pressed="false"></button>
    </div>
    <div class="map-options" data-original><button type="button" id="mapOnly"></button><button type="button" id="eco" aria-pressed="false"></button></div>
    <div class="rail-menu"><a href="/live/tra/">台鐵即時動態</a><a href="/live/thsr/">高鐵即時動態</a><a href="/status/">營運狀態</a><button id="mapShare" type="button">分享地圖</button></div>
    <details id="playTools">
      <summary data-original>視聽與遊戲</summary>
      <div class="play-grid">
        <button id="filmStart" type="button">{icon('<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4z"/>',18)}<span>電影視角</span></button>
        <button id="musicBtn" type="button" aria-expanded="false" aria-controls="music" title="原創配樂與 YouTube"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M9 17.5V6.2a1 1 0 0 1 .76-.97l9-2.2A1 1 0 0 1 20 4v11.5a3 3 0 1 1-2-2.83V8.3l-7 1.7v7.5a3 3 0 1 1-2-2.83z"/></svg><span>配樂</span></button>
        <button type="button" id="replayOpening" hidden aria-haspopup="dialog" title="重播台灣鐵道開場" aria-label="重播台灣鐵道開場"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5v5h5M3 10a9 9 0 1 1 1 7"/><path d="M10 8.4v7.2l5.8-3.6Z" stroke-width="1" fill="currentColor"/></svg><span>片頭</span></button>
        <button id="startLapse" type="button" aria-haspopup="dialog" data-original></button>
        <button id="liveAdventure" type="button" aria-haspopup="dialog" data-original></button>
        <a class="tgame" href="/"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M6 3h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 10h16M8 21l2-4m6 4-2-4M8 13.5h.01M16 13.5h.01"/></svg><span>火車駕駛模擬器</span></a>
        <a href="/trains/">{icon('<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',18)}<span>列車圖鑑</span></a>
        <a href="/museum/">{icon('<path d="M3 9h18L12 3 3 9Zm0 12h18M6 12v6m6-6v6m6-6v6"/>',18)}<span>鐵道歷史館</span></a>
      </div>
    </details>
  </div></div>
  <a class="pill sponsor" href="https://sectools.tw/support" target="_blank" rel="noopener" title="贊助 SecTools.tw，支持這個網站"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg><span>贊助</span></a>
</header>
<main>
  <div id="map" aria-label="台灣鐵道路網與即時列車位置"></div>
  <canvas id="trains" aria-hidden="true"></canvas>
  <div id="mapActions" data-skip="{non_passenger_stops(root)}" role="group" aria-label="地圖操作"></div>
{Path(__file__).with_name('live_loading.html').read_text(encoding='utf-8')}
  <button id="mapRestore" hidden type="button" data-original></button>
  <p id="alerts" class="alerts" role="status" hidden></p>
  <p id="note" class="note" hidden></p>
  <aside class="side" id="side">
    <nav class="tabs" role="tablist" aria-label="功能">
      {''.join(f'<button role="tab" type="button" data-tab="{k}" aria-selected="{str(k == "info").lower()}"{" class=on" if k == "info" else ""}>{icon(d, 21)}<span>{name}</span></button>' for k, name, d in TABS)}
    </nav>
    <button type="button" id="fold" aria-expanded="true" aria-label="收合面板"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 15l7-7 7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.2"/></svg></button>
    <section class="pane" data-pane="info">
      <div id="quotaInfo"></div>
      <section id="savedRuns" aria-labelledby="savedHeading" data-original hidden></section>
      <div id="pinnedStations" hidden></div>
      <button id="departPreview" type="button" data-original hidden></button>
      <div id="recent" class="picks" role="group" aria-label="最近查過" hidden></div>
      <div id="hubs" class="picks" role="group" aria-label="常用車站" hidden></div>
      <div class="stats" role="group" aria-label="地圖上的列車">
        <label class="sys tra"><input type="checkbox" id="t-tra" checked><i aria-hidden="true"></i><span><b>臺鐵</b><small>時刻表加即時誤點</small></span><strong id="sTra">—</strong></label>
        <label class="sys thsr"><input type="checkbox" id="t-thsr" checked><i aria-hidden="true"></i><span><b>高鐵</b><small>依時刻表推算</small></span><strong id="sThsr">—</strong></label>
        <label class="sys trtc"><input type="checkbox" id="t-trtc" autocomplete="off"><i aria-hidden="true"></i><span><b>台北捷運</b><small>依進站倒數推算</small></span><strong id="sTrtc">—</strong></label>
      </div>
      <button id="openLate" class="late-card" type="button" aria-label="查看台鐵誤點排行榜">
        <span><b>誤點 3 分以上</b><strong id="sLate">—</strong></span>
        <span class="mix" id="lateMix" aria-hidden="true" hidden><i></i><i></i><i></i></span>
        <small id="lateText">看完整誤點榜</small>
      </button>
      <div class="update-row"><small id="updated">讀取中</small><a href="/status/">營運與服務狀態</a><a href="#about">使用說明</a></div>
      <details id="overviewMore"><summary data-original>圖例與更多</summary>
        <button id="randomF" class="random" type="button">隨機跟一班車</button>
        <details class="key" open><summary>圖例</summary>
          <ul class="legend">
            <li><i style="--c:#d33b3b"></i>太魯閣・普悠瑪</li><li><i style="--c:#e0603a"></i>自強</li><li><i style="--c:#f0a030"></i>莒光</li>
            <li><i style="--c:#4f8fe6"></i>區間</li><li><i style="--c:#3fb6c9"></i>區間快</li><li><i style="--c:#ff9a3c"></i>高鐵</li>
            <li><b class="ring"></b>誤點 3–9 分</li><li><b class="ring hard"></b>10 分以上</li><li><b class="ring none"></b>無回報</li>
          </ul>
        </details>
        <div class="promo">
          <a class="pgame" href="/"><b>自己開一班車</b><small>3D 駕駛模擬器</small></a>
          <a class="pst" href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>SecTools.tw</b><small>免費實用小工具</small></a>
        </div>
      </details>
    </section>
    <section class="pane" data-pane="trip" hidden>
      <form id="trip" class="trip" autocomplete="off">
        <div class="od"><label>出發<input id="tFrom" list="stList" placeholder="例如 臺北" required></label>
        <button type="button" id="tSwap" aria-label="交換起訖站">⇄</button>
        <label>抵達<input id="tTo" list="stList" placeholder="例如 新竹" required></label></div>
        <div class="when"><label>出發時間<input id="tWhen" type="time"></label><button>查詢</button></div>
      </form>
      <datalist id="stList"></datalist>
      <div id="tripOut" class="tripout"><p class="hint">輸入兩個車站，列出接下來的臺鐵和高鐵班次、要多久、多少錢，點一班就能在地圖上追蹤，也能直接去訂票。</p><div class="picks" id="tripPicks" role="group" aria-label="常查路線"></div></div>
    </section>
    <section class="pane" data-pane="late" hidden>
      <div class="rank-head"><h2>台鐵誤點排行榜</h2><a href="/delays/" id="fullRank">完整榜單</a></div>
      <div class="rank-chips" role="group" aria-label="誤點篩選">
        <button data-min="1" aria-pressed="true">全部</button><button data-min="3" aria-pressed="false">3 分以上</button><button data-min="10" aria-pressed="false">10 分以上</button><button data-min="saved" aria-pressed="false">收藏</button>
      </div>
      <div id="lateOut" class="lateout"><p class="hint">讀取即時誤點中…</p></div>
      <div class="rank-foot"><span>僅列地圖上可追蹤的臺鐵車次</span><button id="shareLate" type="button">分享榜單</button></div>
    </section>
    <section class="pane refund" data-pane="refund" hidden>
      <h3>臺鐵誤點怎麼退費</h3>
      <ol>
        <li><b>還沒上車</b>：列車誤點超過 10 分鐘（或開車時間未定），在起程站決定不搭，可憑票在一年內退票，免手續費。</li>
        <li><b>已經搭了、原因在臺鐵</b>（例如車輛或設備故障）：延誤 <b>45 分鐘</b>以上，指定車次的對號票可選<b>全額退費</b>，或免費換一張同起訖、同等級的車票；電子票證免扣這趟車資，定期票延長一天。</li>
        <li><b>原因不在臺鐵</b>（颱風、地震、外力闖入軌道等）：延誤 <b>120 分鐘</b>以上才有賠償。</li>
        <li><b>誤點害你沒接上下一班臺鐵</b>：乘車當天可把後段車票全額退票；但表定本來就接不上、或轉乘站班距不到 20 分鐘的不適用。</li>
      </ol>
      <p class="how"><b>怎麼申請</b>：留好車票（電子票證看乘車紀錄），到車站售票窗口辦理，可以先跟站務人員要「誤點證明」。一年內都能辦。</p>
      <h3>高鐵延誤怎麼退費</h3>
      <ol>
        <li>抵達目的地比時刻表晚 <b>30 分鐘以上、未滿 60 分鐘</b>：退還實收票價 <b>50%</b>。</li>
        <li>晚 <b>60 分鐘以上</b>：退還實收票價<b>全額</b>。以「抵達」時間判斷。</li>
        <li>颱風、強風豪雨等天然災害造成的速限延誤不適用。</li>
      </ol>
      <p class="src">以上整理自官方條文，實際以公告為準：<a href="https://www.railway.gov.tw/tra-tip-web/tip/file/27d363bb-3e28-4f81-bf8f-7792d545492a" rel="noopener" target="_blank">臺鐵旅客列車晚點賠償規約</a>、<a href="https://www.railway.gov.tw/tra-tip-web/tip/file/54b5ca9c-6ca8-44bb-950a-cf58ac762e9f" rel="noopener" target="_blank">晚點賠償基準表</a>、<a href="https://www.railway.gov.tw/tra-tip-web/tip/file/61f5001f-3ab9-417a-a0de-b54244f57809" rel="noopener" target="_blank">臺鐵旅客運送契約</a>（2025 年 4 月備查版）、<a href="https://www.thsrc.com.tw/" rel="noopener" target="_blank">高鐵官網旅客須知</a>。</p>
    </section>
  </aside>
  <div class="zoom">
    <button id="zin" aria-label="放大">＋</button><button id="zout" aria-label="縮小">－</button>
    <button id="z3d" aria-label="切換 3D 地形" aria-pressed="false" title="3D 地形：看山脈起伏，列車沿著山谷海岸跑">3D</button><button id="zfit" aria-label="看全台">全台</button><button id="ztpe" aria-label="看台北">台北</button>
  </div>
  <div class="timebar" role="group" aria-label="時間">
    <button id="tLive" type="button">連線中</button>
    <div class="rail"><svg id="tFlow" viewBox="0 0 144 20" preserveAspectRatio="none" aria-hidden="true"><path/></svg><input type="range" id="tSlider" min="0" max="86340" step="60" aria-label="拖曳看其他時段的列車（依時刻表）"></div>
    <output id="tClock">--:--</output>
    <button id="tMore" type="button" aria-expanded="false" aria-label="展開時間軸">{icon('<path d="M6 14.5l6-6 6 6"/>', 18)}</button>
    <div class="speed"><button data-x="1">1×</button><button data-x="10">10×</button><button data-x="60">60×</button></div>
  </div>
  <div id="empty" class="empty" hidden>
    <h2 id="eTitle">現在是深夜收班時段</h2><p id="eText"></p>
    <div><button id="eFirst">從首班車開始看（快轉）</button><button id="ePeak">看早上 7:30 尖峰</button></div>
    <small>也可以拖曳下方時間軸，依時刻表看任何時段的列車。</small>
  </div>
  <section id="board" class="follow board" hidden aria-labelledby="bTitle">
    <button type="button" class="grip" aria-label="調整面板高度" aria-expanded="false"></button>
    <div class="fhead"><h2 id="bTitle"></h2><button id="bSwap" type="button" hidden></button><button id="bShare" aria-label="分享車站" title="分享車站"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/></svg></button><button id="bClose" aria-label="關閉車站動態">×</button></div>
    <div id="stationTools" data-original>
      <button type="button" id="pinStation" aria-pressed="false"><svg width="15" height="17" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M2 16V3q0-1 1-1h10q1 0 1 1v13l-6-4z"/></svg><span></span></button>
      <div id="nearbyLines"></div>
    </div>
    <div class="segs"><div class="seg" data-g="kind"><button data-v="all" class="on">全部</button><button data-v="res">對號</button><button data-v="local">區間</button></div><div class="seg" data-g="dir"><button data-v="all" class="on">全部方向</button><button data-v="0">順行</button><button data-v="1">逆行</button></div></div>
    <label id="connectionTime" hidden data-original><span></span><select id="connectionGap"></select></label>
    <div class="bsummary"><span id="bSource"></span><button type="button" id="bLive" hidden>回到即時</button><span id="bCount"></span></div>
    <ol id="bList" class="blist"></ol>
    <small class="bnote">選擇班次可追蹤列車。劃線時間為原定時刻。</small>
  </section>
  <section id="music" class="music glass" hidden aria-label="配樂">
    <div class="mhead"><i id="mDot" class="mdot"></i><b>配樂</b>
      <span class="mbpm"><button id="mSlower" type="button" aria-label="BPM 減 1">−</button><output id="mBpm">120</output><small>BPM</small><button id="mFaster" type="button" aria-label="BPM 加 1">＋</button></span>
      <button id="mMin" type="button" aria-label="縮小／展開配樂視窗" title="縮小／展開">▾</button><button id="mClose" type="button" aria-label="關閉配樂">×</button></div>
    <div id="mVideo" class="mvideo"><p>貼上 YouTube 網址後追蹤列車，車燈就會隨節拍變化。</p></div>
    <form id="mForm" class="mform"><input id="mUrl" type="text" inputmode="url" autocomplete="off" placeholder="貼上 YouTube 影片網址" aria-label="YouTube 影片網址"><button type="submit">播放</button></form>
    <div class="mfoot"><button id="mTap" type="button" title="跟著音樂的拍子連點 3 下，對準節奏">跟拍</button><button id="mDemo" type="button">Midnight Drift</button><small id="mState" role="status"></small></div>
  </section>
  <section id="follow" class="follow" hidden aria-labelledby="fTitle">
    <button type="button" class="grip" aria-label="調整面板高度" aria-expanded="false"></button>
    <button type="button" id="backBoard" hidden></button>
    <div class="fhead"><h2 id="fTitle"></h2><button id="fSave" type="button" aria-pressed="false" hidden>收藏</button><button id="fClose" aria-label="取消追蹤">×</button></div>
    <div class="focusCard">
      <button type="button" id="photoButton" hidden aria-haspopup="dialog" aria-controls="photoDialog">
        <img id="fPhoto" alt=""><span id="photoLabel"></span><small id="photoHint"></small>
        <b class="photo-rights" aria-hidden="true">授權資訊</b>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="white" stroke-width="2" d="M4 10V4H10M14 4H20V10M4 14V20H10M20 14V20H14"/></svg>
      </button>
      <div class="focusInfo"><p id="fNext" class="fnext" aria-live="polite"></p><p id="fDelay"></p></div>
    </div>
    <div id="stageTrack" hidden data-original>
      <button type="button"></button>
      <i aria-hidden="true"><svg width="33" height="16" viewBox="0 0 33 16"><path fill="currentColor" stroke="var(--bg)" stroke-width="1.2" d="M2 2h19c4 0 9 5 10 9 0 2-1 2-3 2H2z"/><path fill="white" d="M4 5h4v3H4zm6 0h4v3h-4zm6 0h4v3h-4zm6 0h3l3 3h-6z"/><path d="M4 14h5m11 0h5" stroke="var(--ink)" stroke-width="2"/></svg></i>
      <button type="button"></button>
    </div>
    <button id="fRefund" class="frefund" hidden>誤點 45 分以上，可能可以退費 →</button>
    <ol id="fStops" class="fstops"></ol>
    <details id="followMore">
      <summary data-original>分享與更多</summary>
      <div class="more-actions"><button type="button" id="fShare">分享這班車</button></div>
      <div class="map-sim" id="mapSim" hidden>
        <small id="mapSimInfo"></small>
        <div id="mapSimModes" hidden><a id="fPlay" data-mode="drive">駕駛</a><a data-mode="ride">搭乘</a><a data-mode="film">電影</a></div>
      </div>
    </details>
    <div class="fact"><button id="fCam">追蹤視角</button></div>
  </section>
</main>
<dialog id="photoDialog" aria-labelledby="photoTitle">
  <figure>
    <button type="button" id="photoClose" aria-label="關閉照片">×</button>
    <img id="fullPhoto" alt="">
    <figcaption><strong id="photoTitle"></strong>
      <p>這是實車資料照，當班列車的實際編組可能不同。</p>
      <a id="photoGuide" href="/trains/">查看列車圖鑑</a>
      <small><cite id="photoWork" translate="no" data-original></cite>
        攝影 <a id="photoBy" translate="no" data-original target="_blank" rel="noopener"></a> · Wikimedia Commons
        <span class="photo-terms"><a id="photoLicense" target="_blank" rel="license noopener"></a><span>已縮放並轉為 WebP</span></span>
      </small>
    </figcaption>
  </figure>
</dialog>
{about}
</body></html>
'''
    out.write_text(html, encoding='utf-8')
    return path


def main_page(root, site, brand, stations, routes=''):
    path = '/live/'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': '火車駕駛模擬器', 'item': site + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': MAP_NAME, 'item': site + path}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ]}]}
    faq = ''.join(f'<dt>{escape(q)}</dt><dd>{escape(a)}</dd>' for q, a in FAQ)
    about = f'''<footer class="about">
  <h2 id="about">台灣鐵路即時動態｜火車到哪了？</h2>
  <p>輸入車次，例如「408」，點選列車就能看到下一站和預估到站時間。只知道車站名稱？從<a href="/live/tra/">台鐵即時動態</a>或<a href="/live/thsr/">高鐵即時動態</a>選站，點「班次」查看接下來 4 小時的發車時間。</p>
  <p>想知道哪班車先到站？在<a href="/delays/">台鐵誤點排行榜</a>選站，對照表訂與預估到站時間。只列出近期有回報的車次，沒有回報不代表準點。若多班車同時延誤，可查看<a href="/status/">營運公告與資料更新狀態</a>。</p>
  <p>前往車站接人，可以先查<a href="/live/tra/taipei/">臺北車站的臺鐵班次</a>或<a href="/live/thsr/taipei/">高鐵台北站時刻表</a>。如果只知道起訖站，可以從<a href="/live/route/">台鐵與高鐵路線票價、時刻表</a>找直達車。</p>
  <h2>從出門到接人</h2>
  <p>在「查路線」展開「智慧通勤」，分別設定走到臺鐵和高鐵月台的時間，找出預計最早到達的直達車。儲存路線後，「概況」會在下午 3 點切換回程，也能手動反向。追蹤列車後，點停靠站可選轉乘目的地，或按「接人模式」分享當天的到站倒數。</p>
  <p>在「工具」開啟大字看板或誤點地圖。地圖上的數字是該站回報的最長誤點分鐘，色線標出列車可能行經的區間。從「誤點榜」查看特定車次近 30 天的紀錄，有 3 天以上樣本才會顯示歷史誤點率。</p>
  <h2>一分鐘看全天班次</h2>
  <p>「工具」的全日縮時會播放已開啟的臺鐵和高鐵班表，直到末班車抵達。進入「鐵道任務」可以挑戰單站準點停車、拍攝指定車種，或在護照手動登記搭過的路線。選好列車後，也可以帶著該班車的起訖站進入列車大亂鬥。</p>
  <p>地圖上的箭頭是正在行駛的列車，尖端是行進方向；拉近會看到依車種塗裝畫出的整列車。臺鐵列車依「當天時刻表 + 即時誤點」推算位置，約每分鐘更新；高鐵沒有提供逐班即時位置，依時刻表推算；台北捷運由各站的進站倒數往回推算。點一下列車可以看下一站、預計到站時間和整班車的停靠站，地圖會跟著它走；按「追蹤視角」鏡頭會貼近列車、地圖跟著轉，讓列車一路朝上往前開。搜尋車站（或點地圖上的車站）會列出接下來 4 小時每班車的開車時間、誤點和現在跑到哪，可以篩對號、區間與順逆行，點一班車就在地圖上追蹤。深夜收班或想看尖峰時段，可以拖曳下方時間軸，依當天時刻表回放任何時段，也能 10 倍、60 倍快轉看全台列車跑來跑去（回放不含捷運）。</p>
  <p>位置是推算值，實際以車站廣播與營運單位公告為準。資料來源：交通部 <a href="https://tdx.transportdata.tw/" rel="noopener">TDX 運輸資料流通服務</a>；軌道形狀與車站位置同樣來自 TDX；底圖 <a href="https://openfreemap.org/" rel="noopener">OpenFreeMap</a> © OpenMapTiles，地圖資料 © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a> 貢獻者。</p>
  <h2>接駁公車與國道路況</h2>
  <p>搭公車到車站，先<a href="/live/bus/">按縣市與路線查公車即時位置</a>。開車接人，可以<a href="/live/freeway/">查國道交流道之間的路況與車速</a>。地圖預設只顯示鐵路，兩個圖層都能獨立開關。</p>
  <h2>常見問題</h2>
  <dl class="faq">{faq}</dl>
  {routes}
  {station_index(stations)}

  <p><a href="/">火車駕駛模擬器</a> · <a href="/metro/">捷運導覽</a> · <a href="/metro/fare/">淡水信義線票價表</a> · <a href="https://sectools.tw/support" rel="noopener">小額贊助</a> · <a href="https://sectools.tw/privacy-policy">隱私權政策</a> · {brand('live')}</p>
</footer>'''
    return render(root, site, brand, path, TITLE, DESC, MAP_NAME, ld, about)


# ---------- 車站列車動態頁（/live/tra/<站>/、/live/thsr/<站>/） ----------
CITY_ORDER = ['基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣',
              '嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '臺東縣', '花蓮縣', '宜蘭縣']
CITY_EN = dict(zip(CITY_ORDER, (
    'Keelung', 'Taipei', 'New Taipei', 'Taoyuan', 'Hsinchu City', 'Hsinchu County',
    'Miaoli', 'Taichung', 'Changhua', 'Nantou', 'Yunlin', 'Chiayi City', 'Chiayi County',
    'Tainan', 'Kaohsiung', 'Pingtung', 'Taitung', 'Hualien', 'Yilan')))


def load_stations(root):
    f = Path(root) / 'tools' / 'live_stations.json'
    if not f.exists():
        return None
    d = json.loads(f.read_text(encoding='utf-8'))
    for key in ('tra', 'thsr'):
        d[key] = {sid: v for sid, v in d[key].items() if v['n'] > 0}   # 號誌站、虛擬站不出頁
    return d


def st_path(key, v):
    return f'/live/{key}/{v["slug"]}/'


def st_title(key, v):
    return f'高鐵{v["name"]}站' if key == 'thsr' else f'{v["name"]}車站'


def operator_content(key, stations, lang='zh'):
    """Static station directory with progressive enhancement, no feed requests."""
    index = {'zh': 0, 'en': 1, 'ja': 2}[lang]

    def tr(zh, en, ja):
        return (zh, en, ja)[index]

    tra = key == 'tra'
    heading = OPERATOR_NAMES[key][index]
    if tra:
        title = tr('台鐵即時動態｜車次查詢、火車誤點與預估到站時間',
                   'Taiwan Railway (TRA) train tracker – delays and arrivals', '台鉄の運行情報｜列車番号で遅延と到着予想を検索')
        desc = tr('輸入台鐵車次，查自強號、區間車等列車的停靠站、誤點分鐘與預估到站時間。也可以選站看接下來 4 小時的發車時刻。',
                  'Enter a TRA train number to see stops, reported delays and estimated arrivals. Choose a station to check departures in the next four hours.',
                  '台鉄の列車番号から停車駅や遅れ、到着予想を確認できます。駅を選ぶと、今後4時間の発車時刻がわかります。')
        note = tr('地圖用時刻表和台鐵的誤點回報估算位置。沒有回報時只依時刻表推算，無法據此判斷列車是否準點。',
                  'The map estimates positions using timetables and TRA delay reports. A schedule without a report does not confirm that the train is on time.',
                  '地図上の位置は時刻表と台鉄の遅延情報から推定します。報告がないときは時刻表のみを使うため、定時運行かどうかはわかりません。')
        tools = ('/delays/', tr('台鐵誤點排行榜', 'TRA delay rankings', '台鉄の遅延ランキング'))
        example = '408'
    else:
        title = tr('高鐵即時動態｜各站時刻表、車次查詢與停靠站',
                   'Taiwan High Speed Rail (THSR) timetables and train tracker', '台湾高鉄の時刻表と運行情報｜列車番号で停車駅を確認')
        desc = tr('輸入台灣高鐵車次查沿途停靠站，或從南港到左營任選一站，查看接下來 4 小時的班次。列車位置依時刻表推算。',
                  'Look up THSR stops by train number or choose a station from Nangang to Zuoying for the next four hours of departures. Positions follow the timetable.',
                  '台湾高鉄の列車番号で停車駅を検索できます。南港から左営までの各駅で今後4時間の発車時刻を確認できます。列車の位置は時刻表からの推定です。')
        note = tr('同一方向的高鐵班次可能停靠不同車站。選好車次後請核對沿途停靠站。地圖未反映臨時延誤，請以高鐵營運公告和車站廣播為準。',
                  'Stopping patterns vary. Check the stops for your train before boarding. The map does not reflect unexpected delays. Follow THSR alerts and station announcements.',
                  '同じ方面でも列車によって停車駅が異なります。乗車前に停車駅をご確認ください。急な遅れは地図に反映されないため、運行情報と駅の放送をご確認ください。')
        tools = ('/live/#trip', tr('高鐵票價與停靠站', 'Compare THSR trips', '高鉄の経路と運賃'))
        example = '0108'
    companion = 'thsr' if tra else 'tra'
    actions = [tools, ('/status/', tr('營運公告', 'Service alerts', '運行のお知らせ')),
               ('/live/route/', tr('路線與票價', 'Routes and fares', '経路と運賃')),
               (f'/live/{companion}/', OPERATOR_NAMES[companion][index])]
    nav = ''.join(f'<a href="{url}">{label}</a>' for url, label in actions)
    # TRA groups by city. THSR stays in the north-to-south order of the source.
    groups = {}
    board = tr('班次', 'Board', '発車案内')
    for sid, v in stations[key].items():
        area = v['city'] if tra else ''
        city = CITY_EN.get(v['city'], '')
        label = tr(v['name'], v['en'], v['name'].replace('臺', '台'))
        alt = v['name'] if lang == 'en' else v['en']
        terms = escape('|'.join((v['name'], v['en'], v['slug'], v['city'], city)))
        groups.setdefault(area, []).append(
            f'<li data-terms="{terms}"><a href="{st_path(key, v)}">{escape(label)}<small>{escape(alt)}</small></a>'
            f'<a href="/live/#st-{key}-{sid}" aria-label="{escape(label)} {board}">{board}</a></li>')
    listing = []
    for city in sorted(groups, key=lambda c: CITY_ORDER.index(c) if c in CITY_ORDER else 99):
        name = tr(city, CITY_EN.get(city, city), city.replace('臺', '台'))
        subtitle = f'<h3>{escape(name)}</h3>' if name else ''
        listing.append(f'<div class="op-area">{subtitle}<ul>{"".join(groups[city])}</ul></div>')
    train = tr('輸入車次', 'Train number', '列車番号')
    search = tr('查車站', 'Find a station', '駅を探す')
    placeholder = tr('站名、縣市或英文名', 'Station or city', '駅名・県市名・英語表記')
    invalid = tr('請輸入有效的數字車次', 'Enter a valid train number', '正しい列車番号を数字で入力してください')
    count = tr('符合站數', 'Matching stations', '該当する駅の数')
    body = f'''<section class="op-index" data-system="{key}">
      <p>{escape(desc)}</p>
      <form class="op-lookup" action="/live/" hidden>
        <label for="op-number">{train}</label>
        <input id="op-number" inputmode="numeric" enterkeyhint="go" autocomplete="off" required
               data-invalid="{invalid}" placeholder="{example}" maxlength="8">
        <button type="submit">{tr('在地圖追蹤', 'Track on map', '地図で追跡')}</button>
      </form>
      <p class="op-note">{note}</p>
      <nav aria-label="{tr('相關服務', 'Related services', '関連サービス')}">{nav}</nav>
      <h2>{search}</h2>
      <div class="op-filter" hidden>
        <input id="op-filter" type="search" placeholder="{placeholder}" aria-label="{placeholder}" aria-controls="op-results">
        <span role="status">{count} <b>{len(stations[key])}</b></span>
      </div>
      <p>{tr('點站名查下一班車、首末班與相鄰車站，點「班次」開啟地圖看板。',
             'Choose a station for the next train, first and last departures, or nearby stops. Select Board to open the map.',
             '駅名を選ぶと次の列車や始発・終電、隣の駅を確認できます。「発車案内」で地図の発車時刻表を開けます。')}</p>
      <p id="op-empty" hidden>{tr('找不到車站，請縮短站名或改用縣市搜尋。', 'No stations found. Try a shorter name or a city.', '該当する駅がありません。駅名の一部や県市名でも検索できます。')}</p>
      <div id="op-results">{"".join(listing)}</div>
    </section>'''
    return title + ' | SecTools.tw', desc, heading, body


def operator_page(root, site, brand, stations, key):
    path = f'/live/{key}/'
    title, desc, heading, article = operator_content(key, stations)
    crumbs = [('台灣鐵道', '/'), (MAP_NAME, '/live/'), (heading, path)]
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i, 'name': name, 'item': site+url}
            for i, (name, url) in enumerate(crumbs, 1)]}]}
    article += f'<p><a href="/live/">{MAP_NAME}</a> · <a href="/">回首頁</a> · {brand("live")}</p>'
    return render(root, site, brand, path, title, desc, heading, ld, article)


def station_index(stations):
    if not stations:
        return ''
    groups = {}
    for sid, v in stations['tra'].items():
        groups.setdefault(v['city'] or '其他', []).append(v)
    out = ['<h2>全台車站列車動態</h2><p>點車站查首末班與接下來的班次。台鐵有回報時顯示誤點，高鐵位置則依時刻表估算。</p>']
    hs = ''.join(f'<a href="{st_path("thsr", v)}">{escape(v["name"])}</a>' for v in stations['thsr'].values())
    out.append(f'<h3>高鐵</h3><p class="stlinks">{hs}</p>')
    for city in sorted(groups, key=lambda c: CITY_ORDER.index(c) if c in CITY_ORDER else 99):
        links = ''.join(f'<a href="{st_path("tra", v)}">{escape(v["name"])}</a>' for v in groups[city])
        out.append(f'<h3>{escape(city)}・臺鐵</h3><p class="stlinks">{links}</p>')
    return '\n  '.join(out)


def station_schema(graph, site, path, lang, name):
    """Link the visible station to its canonical page and localised directory."""
    prefix = site + ('' if lang == 'zh' else '/' + lang)
    page = next(n for n in graph if n['@type'] == 'WebPage')
    place = next(n for n in graph if n['@type'] == 'TrainStation')
    crumbs = next(n for n in graph if n['@type'] == 'BreadcrumbList')
    key = path.split('/')[2]
    url = prefix + path
    index = ('zh', 'en', 'ja').index(lang)
    place.update({'@id': url + '#station', 'url': url, 'name': name})
    crumbs['@id'] = url + '#breadcrumb'
    steps = [(crumbs['itemListElement'][0]['name'], '/'),
             ((MAP_NAME, 'Taiwan live trains', '台湾の列車マップ')[index], '/live/'),
             (OPERATOR_NAMES[key][index], f'/live/{key}/'), (name, path)]
    crumbs['itemListElement'] = [
        {'@type': 'ListItem', 'position': i, 'name': label, 'item': prefix + target}
        for i, (label, target) in enumerate(steps, 1)]
    page.update({'@id': url + '#page', 'mainEntity': {'@id': place['@id']},
                 'breadcrumb': {'@id': crumbs['@id']}})


def station_time(value, lang='zh'):
    # The reference service day extends past midnight.
    if value >= '04:00':
        return value
    return {'zh': '次日 ' + value, 'en': value + ' (next day)', 'ja': '翌日' + value}[lang]


def station_tools(key, name, lang='zh'):
    i = ('zh','en','ja').index(lang)
    if key == 'tra':
        dest = '/delays/#' + urlencode({'q':name, 'order':'arrival'})
        action = ('看本站到站順序與誤點', 'Arrivals and delays here', 'この駅の到着順・遅延情報')[i]
    else:
        dest = '/status/'
        action = ('查看高鐵營運公告', 'THSR service notices', '台湾高鉄の運行情報')[i]
    return (f'<p><a href="{escape(dest)}">{action}</a> · '
            f'<a href="/live/{key}/">{OPERATOR_NAMES[key][i]}</a></p>')


def station_page(root, site, brand, stations, key, sid, coords, routes='', lines=''):
    v = stations[key][sid]
    name, full = v['name'], st_title(key, v)
    path = st_path(key, v)
    sysname = '高鐵' if key == 'thsr' else '臺鐵'
    types = '、'.join(f'{t} {n} 班' for t, n in v['types'][:5])
    def fmt(rows):
        return '、'.join(station_time(t) + (f' {ty}' if key == 'tra' else '') + f' 往{h}'
                        for t, ty, h in sorted(rows, key=lambda row: (row[0] < '04:00', row[0])))
    first, last = fmt(v['first']), fmt(v['last'])
    addr = re.sub(r'^\d+\s*', '', v['addr'] or '')
    title = (f'{full}時刻表｜下一班高鐵、首末班車與目的地' if key == 'thsr'
             else f'{full}台鐵時刻表｜查下一班車、誤點與首末班車')
    detail = ('查台鐵下一班車的發車時間、目的地和誤點回報，或依預估到站時間接人。' if key == 'tra'
              else '查下一班高鐵的車次、發車時間和目的地。列車位置依時刻表推算。')
    sample = stations['v']
    desc = (f'{full}（{v["city"]}）{detail}'
            f'參考 {sample} 時刻表，本站發車 {v["n"]} 班。查看各方向的首末班車和鄰近車站。')
    nbs = []
    for line, ids in v['lines']:
        names = [f'<a href="{st_path(key, stations[key][i])}">{escape(st_title(key, stations[key][i]))}</a>' for i in ids if i in stations[key]]
        if names:
            nbs.append(f'<li><b>{escape(line)}</b>{"".join(names)}</li>')
    same = [w for i, w in stations[key].items() if i != sid and w['city'] == v['city']] if key == 'tra' else []
    same_html = ''.join(f'<a href="{st_path(key, w)}">{escape(w["name"])}</a>' for w in same)
    other = None   # 同名的高鐵站／臺鐵站互相連結
    for i, w in stations['thsr' if key == 'tra' else 'tra'].items():
        if w['name'].replace('臺','台') == name.replace('臺','台'):
            other = ('thsr' if key == 'tra' else 'tra', w)
            break
    faq = [
        (f'{full}現在有誤點嗎？', ('按「查下一班車」可看台鐵誤點回報。沒有回報時只能確認表訂時間。' if key == 'tra'
                                 else '本站顯示高鐵表訂發車時間，延誤請看高鐵營運公告。')),
        (f'{full}首班車、末班車是幾點？', (f'以 {sample} 時刻表為例，首班車為{first}。末班車為{last}。實際班次以當天公告為準。' if first else '以當天時刻表為準。')),
        (f'{full}一天有幾班車？', f'{sample} 從{full}發車共 {v["n"]} 班' + (f'，其中{types}。' if key == 'tra' else '。')),
        (f'從{full}出發要多久、多少錢？', f'在地圖的「查路線」輸入{name}和目的地，會列出接下來的臺鐵與高鐵班次、行車時間和票價，也能直接連到訂票網站。'),
        ('列車誤點可以退費嗎？', '可以。臺鐵已搭乘且歸責臺鐵、延誤 45 分鐘以上可全額退費；高鐵晚 30 分鐘以上退一半、60 分鐘以上全額退。地圖的「退費」分頁有完整說明與官方條文。'),
    ]
    lon, lat = coords.get(key, {}).get(sid, [None, None, None, None, None])[3:5]
    place = {'@type': 'TrainStation', 'name': full, 'alternateName': v['en'] + (' HSR Station' if key == 'thsr' else ' Station'),
             'address': addr, 'identifier': sid, 'url': site + path}
    if lon:
        place['geo'] = {'@type': 'GeoCoordinates', 'latitude': lat, 'longitude': lon}
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': '火車駕駛模擬器', 'item': site + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': '列車即時動態', 'item': site + '/live/'},
            {'@type': 'ListItem', 'position': 3, 'name': OPERATOR_NAMES[key][0], 'item': site + f'/live/{key}/'},
            {'@type': 'ListItem', 'position': 4, 'name': full + '列車動態', 'item': site + path}]},
        place,
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}]}
    rows = [('所在', escape(addr) if addr.startswith(v['city'][:2]) else f'{escape(v["city"])}・{escape(addr)}'), ('路線', escape('、'.join(l for l, _ in v['lines']) or sysname)),
            ('發車班次', f'{v["n"]} 班' + (f'（{escape(types)}）' if key == 'tra' else ''))]
    if first:
        rows += [('首班車', escape(first)), ('末班車', escape(last))]
    info = ''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in rows)
    about = f'''{station_tools(key, name)}
  <h2>{escape(full)}首末班車</h2>
  <p class="bnote">以下為 {sample} 的參考時刻表。其他日期請查當天班次，以車站公告為準。</p>
  <dl class="stinfo">{info}</dl>
  {f'<h2>相鄰車站</h2><ul class="nb">{"".join(nbs)}</ul>' if nbs else ''}
  {lines}
  {f'<p>同站名的{"高鐵" if other[0] == "thsr" else "臺鐵"}車站：<a href="{st_path(*other)}">{escape(st_title(*other))}列車動態</a></p>' if other else ''}
  {f'<h2>{escape(v["city"])}的臺鐵車站</h2><p class="stlinks">{same_html}</p>' if same_html else ''}
  {routes}
  <h2>常見問題</h2>
  <dl class="faq">{''.join(f'<dt>{escape(q)}</dt><dd>{escape(a)}</dd>' for q, a in faq)}</dl>

  <p><a href="/live/">全台列車即時動態</a> · {LINKS} · <a href="/metro/">捷運導覽</a> · <a href="/">火車駕駛模擬器</a> · <a href="https://sectools.tw/support" rel="noopener">支持本站</a> · {brand('live')}</p>
'''
    return render(root, site, brand, path, title, desc, full, ld, about, st=f'{key}-{sid}')


def live_page(root, site, brand):
    """產生 /live/ 與所有車站頁，回傳網址清單"""
    import live_route as lr   # 路線頁、線路頁（放在函式裡匯入，避免循環匯入）
    import live_line as ll
    stations = load_stations(root)
    od = lr.load_od(root)
    lines = ll.load_lines(root)
    paths = [main_page(root, site, brand, stations, ll.links_block() + lr.popular(od))]
    paths.extend(guide(root,site,brand,bus) for bus in (True,False))
    if stations:
        net = Path(root) / 'live' / 'net.json'
        coords = json.loads(net.read_text(encoding='utf-8'))['st'] if net.exists() else {}
        for key in ('tra', 'thsr'):
            paths.append(operator_page(root, site, brand, stations, key))
            for sid in stations[key]:
                paths.append(station_page(root, site, brand, stations, key, sid, coords, lr.routes_from(od, key, sid),
                                          ll.station_links(lines, sid) if key == 'tra' else ''))
        paths.extend(ll.pages(root, site, brand, lines, stations, od, coords['tra']))
    if od:
        paths.append(lr.route_index(root, site, brand, od))
        for key in od['pairs']:
            paths.append(lr.route_page(root, site, brand, od, stations, key))
        prune(root, 'live/route', od['pairs'])
    return paths


def prune(root, base, keep):
    """班表更新後沒有直達車的路線，三種語言的舊頁面一起移除"""
    for lang in ('', 'en', 'ja'):
        folder = Path(root) / lang / base
        for d in folder.iterdir() if folder.is_dir() else ():
            if d.is_dir() and d.name not in keep:
                (d / 'index.html').unlink(missing_ok=True)
                d.rmdir()
