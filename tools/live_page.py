"""/live/ 台灣列車即時動態地圖的頁面（地圖本體在 js/live.js，路網在 live/net.json）"""
import json
from html import escape
from pathlib import Path

VERSION = '2026122006'
TITLE = '台鐵列車動態地圖｜臺鐵、高鐵、捷運列車即時位置與誤點查詢'
DESC = ('在台灣地圖上即時看臺鐵、高鐵、台北捷運列車跑到哪：每班車的下一站、預計到站時間與誤點分鐘。'
        '查車站動態看接下來每班車，點列車就能追蹤，深夜也能回放任何時段。資料來自交通部 TDX。')
FAQ = [
    ('怎麼查台鐵列車現在跑到哪？', '在上方輸入車次（例如 408），或直接點地圖上的列車，就會顯示下一站、預計到站時間與誤點分鐘，地圖會跟著列車移動；按「追蹤視角」會貼近列車一路跟著開。'),
    ('怎麼看某個車站接下來有哪些車？', '輸入車站名稱（例如 臺北、新竹）或點地圖上的車站，會列出接下來 4 小時每班車的開車時間、誤點和目前位置，可以篩對號、區間與順行、逆行。'),
    ('高鐵和捷運的位置怎麼算的？', '臺鐵依當天時刻表加上即時誤點推算，每 30 秒更新；高鐵沒有提供逐班即時位置，依時刻表推算；台北捷運由各站的進站倒數往回推算。'),
    ('為什麼深夜地圖上沒有車？', '臺鐵末班車大約凌晨 1 點前到站，首班車約 4 點半後發車，捷運也已收班。可以拖曳下方時間軸，依時刻表回放任何時段，或按「從首班車開始看」快轉。'),
    ('臺鐵誤點可以退費嗎？', '可以。還沒上車時誤點超過 10 分鐘可免手續費退票；已搭乘且原因歸責臺鐵、延誤 45 分鐘以上，指定車次對號票可全額退費或換一張同等級車票；不可歸責臺鐵的延誤要 120 分鐘以上。地圖的「退費」分頁有整理與官方條文連結。'),
    ('高鐵延誤怎麼退費？', '抵達目的地比時刻表晚 30 分鐘以上未滿 60 分鐘退還實收票價 50%，60 分鐘以上全額退還；天然災害造成的速限延誤不適用。'),
    ('可以查兩站之間要多久、多少錢嗎？', '可以。在「查路線」輸入出發和抵達車站，會列出接下來的臺鐵與高鐵班次、行車時間、票價與即時誤點，並附上臺鐵與高鐵訂票連結。'),
    ('右上角的燈號是什麼意思？', '綠燈代表即時資料正常更新；黃燈代表資料延遲或捷運資料暫停；紅燈代表即時資料暫時讀不到（例如公共運輸資料服務的呼叫次數達到上限），這時臺鐵列車會先依時刻表推算位置，恢復後自動更新，不需要重新整理。點一下燈號可以看說明。'),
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
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0c1016">
<script>try{{var t=localStorage.getItem('theme')||localStorage.getItem('live-theme')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.dataset.theme=t;if(t==='light')document.querySelector('meta[name=theme-color]').content='#f2efe8'}}catch(e){{}}</script>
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
  <h1>台灣列車即時動態</h1>
  <button id="feed" class="feed wait" type="button" hidden><i aria-hidden="true"></i><span>連線中</span></button>
  <form id="find" role="search"><input id="q" enterkeyhint="search" placeholder="車站或車次，例如 臺北、408" aria-label="輸入車站或車次"><button>找車</button></form>
  <button id="theme" type="button" aria-label="切換淺色／深色模式" title="切換淺色／深色模式">◐</button>
  <nav class="xlinks"><a class="xgame" href="/" title="3D 火車駕駛模擬：花東線、阿里山、捷運、江之電"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M6 3h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 10h16M8 21l2-4m6 4-2-4M8 13.5h.01M16 13.5h.01"/></svg>開火車</a><a class="xst" href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener">SecTools.tw</a></nav>
  <a class="kofi" href="https://ko-fi.com/stwater20" target="_blank" rel="noopener noreferrer" title="在 Ko-fi 贊助"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg><span>贊助</span></a>
</header>
<main>
  <div id="map" aria-label="台灣鐵道路網與即時列車位置"></div>
  <canvas id="trains" aria-hidden="true"></canvas>
  <div id="loading" class="loading">正在鋪設全台軌道…</div>
  <p id="alerts" class="alerts" hidden></p>
  <p id="note" class="note" hidden></p>
  <aside class="side" id="side">
    <nav class="tabs" role="tablist" aria-label="功能">
      <button role="tab" data-tab="info" class="on">概況</button><button role="tab" data-tab="trip">查路線</button><button role="tab" data-tab="late">誤點榜</button><button role="tab" data-tab="refund">退費</button>
    </nav>
    <section class="pane" data-pane="info">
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
        <li><b class="ring"></b>外框：誤點 3–9 分（橘）、10 分以上（紅）；虛線＝尚無即時資料</li>
      </ul>
      <p id="recent" class="recent" hidden></p>
      <button id="randomF" class="random">隨機跟一班車</button>
      <small id="updated">讀取中</small>
      <div class="promo">
        <a class="pgame" href="/"><b>自己開一班車</b><small>3D 火車駕駛模擬：花東線、阿里山小火車、台北捷運、機場捷運、江之電</small></a>
        <a class="pst" href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>SecTools.tw</b><small>更多免費實用小工具，都在 SecTools.tw</small></a>
      </div>
    </section>
    <section class="pane" data-pane="trip" hidden>
      <form id="trip" class="trip" autocomplete="off">
        <div class="od"><label>出發<input id="tFrom" list="stList" placeholder="例如 臺北" required></label>
        <button type="button" id="tSwap" aria-label="交換起訖站">⇅</button>
        <label>抵達<input id="tTo" list="stList" placeholder="例如 新竹" required></label></div>
        <div class="when"><label>時間<input id="tWhen" type="time"></label><button>查詢</button></div>
      </form>
      <datalist id="stList"></datalist>
      <div id="tripOut" class="tripout"><p class="hint">輸入兩個車站，列出接下來的臺鐵和高鐵班次、要多久、多少錢，點一班就能在地圖上追蹤，也能直接去訂票。</p></div>
    </section>
    <section class="pane" data-pane="late" hidden>
      <div id="lateOut" class="lateout"><p class="hint">讀取即時誤點中…</p></div>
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
    <p id="fNext" class="fnext"></p><p id="fDelay"></p><button id="fRefund" class="frefund" hidden>誤點 45 分以上，可能可以退費 →</button>
    <ol id="fStops" class="fstops"></ol>
    <div class="fact"><button id="fCam">追蹤視角</button><button id="fShare">分享這班車</button><a id="fPlay" href="/hualien/" hidden>在遊戲裡開這一段</a></div>
  </section>
</main>
<footer class="about">
  <h2>即時看全台火車跑到哪</h2>
  <p>地圖上一顆顆小膠囊是正在行駛的列車，亮燈的一端是車頭；拉近會看到依車種塗裝畫出的整列車。臺鐵列車依「當天時刻表 + 即時誤點」推算位置，每 30 秒更新；高鐵沒有提供逐班即時位置，依時刻表推算；台北捷運由各站的進站倒數往回推算。點一下列車可以看下一站、預計到站時間和整班車的停靠站，地圖會跟著它走；按「追蹤視角」鏡頭會貼近列車、地圖跟著轉，讓列車一路朝上往前開。搜尋車站（或點地圖上的車站）會列出接下來 4 小時每班車的開車時間、誤點和現在跑到哪，可以篩對號、區間與順逆行，點一班車就在地圖上追蹤。深夜收班或想看尖峰時段，可以拖曳下方時間軸，依當天時刻表回放任何時段，也能 10 倍、60 倍快轉看全台列車跑來跑去（回放不含捷運）。</p>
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
