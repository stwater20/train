"""/live/ 台灣列車即時動態地圖的頁面（地圖本體在 js/live.js，路網在 live/net.json）"""
import json
from html import escape
from pathlib import Path

VERSION = '2026122003'
TITLE = '台鐵列車動態地圖｜臺鐵、高鐵、捷運列車即時位置與誤點查詢'
DESC = ('在台灣地圖上即時看臺鐵、高鐵、台北捷運列車跑到哪：每班車的下一站、預計到站時間與誤點分鐘。'
        '查車站動態看接下來每班車，點列車就能追蹤，深夜也能回放任何時段。資料來自交通部 TDX。')
FAQ = [
    ('怎麼查台鐵列車現在跑到哪？', '在上方輸入車次（例如 408），或直接點地圖上的列車，就會顯示下一站、預計到站時間與誤點分鐘，地圖會跟著列車移動；按「追蹤視角」會貼近列車一路跟著開。'),
    ('怎麼看某個車站接下來有哪些車？', '輸入車站名稱（例如 臺北、新竹）或點地圖上的車站，會列出接下來 4 小時每班車的開車時間、誤點和目前位置，可以篩對號、區間與順行、逆行。'),
    ('高鐵和捷運的位置怎麼算的？', '臺鐵依當天時刻表加上即時誤點推算，每 30 秒更新；高鐵沒有提供逐班即時位置，依時刻表推算；台北捷運由各站的進站倒數往回推算。'),
    ('為什麼深夜地圖上沒有車？', '臺鐵末班車大約凌晨 1 點前到站，首班車約 4 點半後發車，捷運也已收班。可以拖曳下方時間軸，依時刻表回放任何時段，或按「從首班車開始看」快轉。'),
    ('資料從哪裡來？', '列車時刻、即時誤點、捷運進站倒數、軌道形狀與車站位置都來自交通部 TDX 運輸資料流通服務；底圖來自 OpenFreeMap 與 OpenStreetMap。'),
]


def live_page(root, site, brand):
    path = '/live/'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': '火車駕駛模擬', 'item': site + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': '列車即時動態', 'item': site + path}]},
        {'@type': 'WebApplication', 'name': '台灣列車即時動態地圖', 'url': site + path, 'description': DESC,
         'applicationCategory': 'TravelApplication', 'operatingSystem': 'Any', 'inLanguage': 'zh-Hant',
         'isAccessibleForFree': True, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'TWD'},
         'publisher': {'@id': 'https://sectools.tw/#org'}},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ]}]}
    faq = ''.join(f'<dt>{escape(q)}</dt><dd>{escape(a)}</dd>' for q, a in FAQ)
    net = (Path(root) / 'live' / 'net.json')
    netv = json.loads(net.read_text(encoding='utf-8')).get('v', '') if net.exists() else ''
    html = f'''<!doctype html>
<html lang="zh-Hant" data-net="{netv}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{escape(TITLE)}</title>
<meta name="description" content="{escape(DESC)}">
<link rel="canonical" href="{site}{path}">
<meta property="og:title" content="{escape(TITLE)}"><meta property="og:description" content="{escape(DESC)}">
<meta property="og:url" content="{site}{path}"><meta property="og:type" content="website">
<meta property="og:image" content="{site}/og.jpg"><meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0b1016">
<script>try{{var t=localStorage.getItem('live-theme')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.dataset.theme=t;if(t==='light')document.querySelector('meta[name=theme-color]').content='#ffffff'}}catch(e){{}}</script>
<link rel="icon" href="/icons/icon.svg">
<link rel="preconnect" href="https://rail-api.sectools.tw" crossorigin>
<link rel="preconnect" href="https://tiles.openfreemap.org" crossorigin>
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css">
<link rel="stylesheet" href="/css/live.css?v={VERSION}">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script defer src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<script defer src="/js/live.js?v={VERSION}"></script>
</head><body class="live">
<header class="bar">
  <a class="home" href="/" aria-label="回火車駕駛模擬首頁"><img src="/icons/icon.svg" alt="" width="28" height="28"></a>
  <h1>台灣列車即時動態</h1>
  <form id="find" role="search"><input id="q" enterkeyhint="search" placeholder="車站或車次，例如 臺北、408" aria-label="輸入車站或車次"><button>找車</button></form>
  <button id="theme" type="button" aria-label="切換淺色／深色模式" title="切換淺色／深色模式">◐</button>
  <a class="kofi" href="https://ko-fi.com/stwater20" target="_blank" rel="noopener noreferrer" title="在 Ko-fi 贊助"><b aria-hidden="true">☕</b><span>贊助</span></a>
</header>
<main>
  <div id="map" aria-label="台灣鐵道路網與即時列車位置"></div>
  <canvas id="trains" aria-hidden="true"></canvas>
  <div id="loading" class="loading">正在鋪設全台軌道…</div>
  <p id="alerts" class="alerts" hidden></p>
  <p id="note" class="note" hidden></p>
  <aside class="side">
    <dl class="stats">
      <div><dt>臺鐵行駛中</dt><dd id="sTra">—</dd></div>
      <div><dt>誤點 3 分+</dt><dd id="sLate">—</dd></div>
      <div><dt>高鐵</dt><dd id="sThsr">—</dd></div>
      <div><dt>北捷</dt><dd id="sTrtc">—</dd></div>
    </dl>
    <div class="toggles">
      <label><input type="checkbox" id="t-tra" checked>臺鐵</label>
      <label><input type="checkbox" id="t-thsr" checked>高鐵</label>
      <label><input type="checkbox" id="t-trtc" checked>台北捷運</label>
    </div>
    <ul class="legend">
      <li><i style="--c:#d33b3b"></i>太魯閣・普悠瑪</li><li><i style="--c:#e0603a"></i>自強</li><li><i style="--c:#f0a030"></i>莒光</li>
      <li><i style="--c:#4f8fe6"></i>區間</li><li><i style="--c:#3fb6c9"></i>區間快</li><li><i style="--c:#ff9a3c"></i>高鐵</li>
      <li><b class="ring"></b>外圈：誤點 3–9 分（橘）、10 分以上（紅）；虛線＝尚無即時資料</li>
    </ul>
    <p id="recent" class="recent" hidden></p>
    <button id="randomF" class="random">隨機跟一班車</button>
    <small id="updated">讀取中</small>
  </aside>
  <div class="zoom">
    <button id="zin" aria-label="放大">＋</button><button id="zout" aria-label="縮小">－</button>
    <button id="zfit" aria-label="看全台">全台</button><button id="ztpe" aria-label="看台北">台北</button>
  </div>
  <div class="timebar" role="group" aria-label="時間">
    <button id="tLive" class="on">● 即時</button>
    <input type="range" id="tSlider" min="0" max="86340" step="60" aria-label="拖曳看其他時段的列車（依時刻表）">
    <output id="tClock">--:--</output>
    <div class="speed"><button data-x="1">1×</button><button data-x="10">10×</button><button data-x="60">60×</button></div>
  </div>
  <div id="empty" class="empty" hidden>
    <h2 id="eTitle">現在是深夜收班時段</h2><p id="eText"></p>
    <div><button id="eFirst">從首班車開始看（快轉）</button><button id="ePeak">看早上 7:30 尖峰</button></div>
    <small>也可以拖曳下方時間軸，依時刻表看任何時段的列車。</small>
  </div>
  <section id="board" class="follow board" hidden aria-live="polite">
    <div class="fhead"><h2 id="bTitle"></h2><button id="bClose" aria-label="關閉車站動態">×</button></div>
    <div class="seg" data-g="kind"><button data-v="all" class="on">全部</button><button data-v="res">對號</button><button data-v="local">區間</button></div>
    <div class="seg" data-g="dir"><button data-v="all" class="on">全部方向</button><button data-v="0">順行</button><button data-v="1">逆行</button></div>
    <ol id="bList" class="blist"></ol>
    <small class="bnote">點一班車就會在地圖上追蹤它。時間後面黃色的是加上誤點的預計時間。</small>
  </section>
  <section id="follow" class="follow" hidden aria-live="polite">
    <div class="fhead"><h2 id="fTitle"></h2><button id="fClose" aria-label="取消追蹤">×</button></div>
    <p id="fNext" class="fnext"></p><p id="fDelay"></p>
    <ol id="fStops" class="fstops"></ol>
    <div class="fact"><button id="fCam">追蹤視角</button><button id="fShare">分享這班車</button><a id="fPlay" href="/hualien/" hidden>在遊戲裡開這一段</a></div>
  </section>
</main>
<footer class="about">
  <h2>即時看全台火車跑到哪</h2>
  <p>地圖上的三角形是正在行駛的列車，尖端是行進方向。臺鐵列車依「當天時刻表 + 即時誤點」推算位置，每 30 秒更新；高鐵沒有提供逐班即時位置，依時刻表推算；台北捷運由各站的進站倒數往回推算。點一下列車可以看下一站、預計到站時間和整班車的停靠站，地圖會跟著它走；按「追蹤視角」鏡頭會貼近列車、地圖跟著轉，讓列車一路朝上往前開。搜尋車站（或點地圖上的車站）會列出接下來 4 小時每班車的開車時間、誤點和現在跑到哪，可以篩對號、區間與順逆行，點一班車就在地圖上追蹤。深夜收班或想看尖峰時段，可以拖曳下方時間軸，依當天時刻表回放任何時段，也能 10 倍、60 倍快轉看全台列車跑來跑去（回放不含捷運）。</p>
  <p>位置是推算值，實際以車站廣播與營運單位公告為準。資料來源：交通部 <a href="https://tdx.transportdata.tw/" rel="noopener">TDX 運輸資料流通服務</a>；軌道形狀與車站位置同樣來自 TDX；底圖 <a href="https://openfreemap.org/" rel="noopener">OpenFreeMap</a> © OpenMapTiles，地圖資料 © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a> 貢獻者。</p>
  <h2>常見問題</h2>
  <dl class="faq">{faq}</dl>
  <p class="support"><a class="kf" href="https://ko-fi.com/stwater20" target="_blank" rel="noopener noreferrer">Ko-fi 贊助</a><a class="bmc" href="https://buymeacoffee.com/stwater20" target="_blank" rel="noopener noreferrer">請我喝杯咖啡</a></p>
  <p><a href="/">火車駕駛模擬</a> · <a href="/metro/">捷運導覽</a> · <a href="/metro/fare/">淡水信義線票價表</a> · {brand('live')}</p>
</footer>
</body></html>
'''
    out = Path(root) / 'live' / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding='utf-8')
    return path
