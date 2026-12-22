"""/live/ 台灣列車即時動態地圖的頁面（地圖本體在 js/live.js，路網在 live/net.json）"""
import json
import re
from functools import lru_cache
from html import escape
from pathlib import Path
from urllib.parse import urlencode
from live_guides import AREAS, LINKS, guide

VERSION = '2026122204'
MAP_VERSION = '2026122204'
TITLE = '台鐵即時動態地圖｜查火車位置、誤點與到站時間 | SecTools.tw'
DESC = ('火車到哪了？輸入台鐵車次或站名，查即時誤點、下一站與預計到站時間，收藏常搭班次。'
        '地圖也顯示高鐵時刻表推估位置與台北捷運進站動態，可切換電影視角跟車。')
FAQ = [
    ('台鐵今天哪些車次誤點？', '打開「誤點榜」看目前延誤的臺鐵列車，點車次就能在地圖上追蹤。完整排行榜可查停靠站和收藏車次。時刻表回放不套用即時誤點。'),
    ('怎麼找離我最近的車站？', '按「我的位置」並允許這次定位，地圖會標出你的位置，依直線距離列出附近的臺鐵、高鐵和台北捷運站。點臺鐵或高鐵站能直接查班次。也可以不開定位，直接搜尋站名。'),
    ('怎麼查台鐵列車現在跑到哪？', '在上方輸入車次（例如 408），或直接點地圖上的列車，就會顯示下一站、預計到站時間與誤點分鐘，地圖會跟著列車移動；按「追蹤視角」會貼近列車一路跟著開。'),
    ('怎麼看某個車站接下來有哪些車？', '輸入車站名稱（例如 臺北、新竹）或點地圖上的車站，會列出接下來 4 小時每班車的開車時間、誤點和目前位置，可以篩對號、區間與順行、逆行。'),
    ('高鐵和捷運的位置怎麼算的？', '臺鐵依當天時刻表加上即時誤點推算，約每分鐘更新。高鐵沒有提供逐班即時位置，依時刻表推算。在「圖層」勾選北捷或按「台北」，就能依各站的進站倒數推算捷運位置。'),
    ('為什麼深夜地圖上沒有車？', '臺鐵末班車大約凌晨 1 點前到站，首班車約 4 點半後發車，捷運也已收班。可以拖曳下方時間軸，依時刻表回放任何時段，或按「從首班車開始看」快轉。'),
    ('臺鐵誤點可以退費嗎？', '可以。還沒上車時誤點超過 10 分鐘可免手續費退票；已搭乘且原因歸責臺鐵、延誤 45 分鐘以上，指定車次對號票可全額退費或換一張同等級車票；不可歸責臺鐵的延誤要 120 分鐘以上。地圖的「退費」分頁有整理與官方條文連結。'),
    ('高鐵延誤怎麼退費？', '抵達目的地比時刻表晚 30 分鐘以上未滿 60 分鐘退還實收票價 50%，60 分鐘以上全額退還；天然災害造成的速限延誤不適用。'),
    ('可以查兩站之間要多久、多少錢嗎？', '可以。在「查路線」輸入出發和抵達車站，會列出接下來的臺鐵與高鐵班次、行車時間、票價與即時誤點，並附上臺鐵與高鐵訂票連結。'),
    ('右上角的燈號是什麼意思？', '綠燈代表即時資料正常更新；黃燈代表資料延遲或捷運資料暫停；紅燈代表即時資料暫時讀不到（例如公共運輸資料服務的呼叫次數達到上限），這時臺鐵列車會先依時刻表推算位置，恢復後自動更新，不需要重新整理。點一下燈號可以看說明。'),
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


def guide_body(h1, article, st='', trip='', lang='zh'):
    """車站及路線先提供可分享的靜態頁面。只有訪客打開地圖時才需要即時資料。"""
    def label(zh, en, ja):
        return {'zh': zh, 'en': en, 'ja': ja}[lang]
    if st:
        link = '#st-' + st
        section = label('車站指南', 'Station guide', '駅案内')
        action = label('看本站即時班次', 'Live departures', 'この駅の発車案内')
    elif trip:
        a, b = trip.split('|')
        link = '?' + urlencode({'from': a, 'to': b})
        section = label('直達班次與票價', 'Direct trains and fares', '直通列車と運賃')
        action = label('查今天的班次', 'Today’s trains', '本日の列車を検索')
    else:
        link = '#trip'
        section = label('路線指南', 'Route guide', '路線案内')
        action = label('在地圖查路線', 'Plan a trip', '地図で経路を検索')
    return f'''<body class="live rail-guide">
<header class="guide-nav">
  <a href="/" class="rail-home"><img src="/icons/icon.svg" width="34" height="34" alt="">{label('台灣鐵道','Taiwan Rail','台湾鉄道')}</a>
  <button type="button" id="sharePage">{label('分享','Share','共有')}</button>
</header>
<main class="about">
  <div class="guide-heading">
    <div><span>{section}</span><h1>{escape(h1)}</h1></div>
    <a href="/live/{escape(link)}" id="viewLive"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true" width="21" height="21"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/></svg>{action}</a>
  </div>
  {article}
</main>
</body></html>
'''


def render(root, site, brand, path, title, desc, h1, ld, about, st='', trip=''):
    net = Path(root) / 'live' / 'net.json'
    netv = json.loads(net.read_text(encoding='utf-8')).get('v', '') if path == '/live/' and net.exists() else ''
    image = site + '/og/live.jpg'
    ld['@graph'].append({'@type':'WebPage','@id':site+path+'#page','url':site+path,'name':title,
                         'description':desc,'inLanguage':'zh-Hant','image':image,'isPartOf':{'@id':site+'/#website'}})
    html = f'''<!doctype html>
<html lang="zh-Hant" data-net="{netv}"{timetable_attr(root) if path == '/live/' else ''}><head>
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
<link rel="stylesheet" href="/css/live.css?v={MAP_VERSION}">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script defer src="/js/rail-share.js?v={VERSION}"></script>
'''
    out = Path(root) / path.strip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    if path != '/live/':
        html += '</head>' + guide_body(h1, about, st, trip)
        out.write_text(html, encoding='utf-8')
        return path
    html += f'''
<link rel="preconnect" href="https://rail-api.sectools.tw" crossorigin>
<link rel="preconnect" href="https://tiles.openfreemap.org" crossorigin>
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css">
<link rel="stylesheet" href="/css/live-film.css?v={VERSION}">
<link rel="stylesheet" href="/css/live-traffic.css?v={VERSION}">
<script defer src="/js/rail-data.js?v={VERSION}"></script>
<script defer src="/js/live-music.js?v={VERSION}"></script>
<script defer src="/js/live-film.js?v={VERSION}"></script>
<script defer src="/js/live-opening.js?v={VERSION}"></script>
<script defer src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<script defer src="/js/live-photos.js?v={VERSION}"></script>
<script type="application/json" id="busAreas">{json.dumps(AREAS, ensure_ascii=False)}</script>
<script defer src="/js/live-traffic.js?v={VERSION}"></script>
<script defer src="/js/live-location.js?v={VERSION}"></script>
<script defer src="/js/live.js?v={MAP_VERSION}"></script>
</head><body class="live">
<header class="bar">
  <a class="rail-home" href="/" aria-label="回火車駕駛模擬器首頁"><img src="/icons/icon.svg" width="32" height="32" alt=""></a>
  <h1>{escape(h1)}</h1>
  <button id="feed" class="feed wait" type="button" hidden><i aria-hidden="true"></i><span>連線中</span></button>
  <form id="find" role="search" autocomplete="off">
    <input id="q" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="matches" enterkeyhint="search" placeholder="搜尋車站或車次" aria-label="輸入車站或車次">
    <button>查詢</button>
    <div id="matches" role="listbox" aria-label="車站與車次" hidden></div>
  </form>
  <button id="theme" type="button" aria-label="切換淺色／深色模式" title="切換淺色／深色模式">◐</button>
<button id="musicBtn" class="pill" type="button" aria-expanded="false" aria-controls="music" title="原創配樂與 YouTube"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M9 17.5V6.2a1 1 0 0 1 .76-.97l9-2.2A1 1 0 0 1 20 4v11.5a3 3 0 1 1-2-2.83V8.3l-7 1.7v7.5a3 3 0 1 1-2-2.83z"/></svg><span>配樂</span></button>
  <div class="tmenu"><button id="toolsBtn" class="pill" type="button" aria-expanded="false" aria-controls="toolsPanel"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg><span>工具</span></button>
  <div id="toolsPanel" class="tpanel" hidden>
    <a class="tgame" href="/"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M6 3h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 10h16M8 21l2-4m6 4-2-4M8 13.5h.01M16 13.5h.01"/></svg><span><b>火車駕駛模擬器</b><small>自己開一班車：花東線、阿里山、捷運、江之電</small></span></a>
    <div class="rail-menu"><a href="/status/">營運狀態</a><button id="mapShare" type="button">分享地圖</button><a href="/trains/">列車圖鑑</a><a href="/museum/">鐵道歷史館</a></div>
    <p class="thead">SecTools.tw 的其他小工具</p>
    <div class="tgrid"><a href="https://taiwan-holiday-countdown.sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>台灣連假倒數</b><small>下一個連假請哪幾天最划算</small></a><a href="https://typhoon.sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>颱風假機率計算器</b><small>估算明天各縣市放颱風假的機率</small></a><a href="https://taxi.sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>計程車跳表估算</b><small>下車轉計程車，先算車資</small></a><a href="https://tpe-trash-countdown.sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>台北垃圾車倒數</b><small>垃圾車幾點到、設提醒</small></a><a href="https://ntpc-trash-countdown.sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>新北垃圾車倒數</b><small>查住家附近的班表</small></a><a href="https://oil-price.sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>台灣油價預測</b><small>下週加油會漲還是跌</small></a><a href="https://airplane.sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>資安航空</b><small>從桃園起飛到東京、沖繩</small></a><a href="https://ship.sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>戰艦大和</b><small>駕船穿過暴風雨</small></a></div>
    <a class="tall" href="https://sectools.tw/tools?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener">看全部 80 多個工具 →</a>
  </div></div>
  <a class="pill sponsor" href="https://sectools.tw/support" target="_blank" rel="noopener" title="贊助 SecTools.tw，支持這個網站"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg><span>贊助</span></a>
</header>
<main>
  <div id="map" aria-label="台灣鐵道路網與即時列車位置"></div>
  <canvas id="trains" aria-hidden="true"></canvas>
  <div id="mapActions" data-skip="{non_passenger_stops(root)}" role="group" aria-label="地圖操作"></div>
  <div id="loading" class="loading">正在鋪設全台軌道…</div>
  <p id="alerts" class="alerts" hidden></p>
  <p id="note" class="note" hidden></p>
  <aside class="side" id="side">
    <nav class="tabs" role="tablist" aria-label="功能">
      <button role="tab" data-tab="info" class="on">概況</button><button role="tab" data-tab="trip">查路線</button><button role="tab" data-tab="late">誤點榜</button><button role="tab" data-tab="refund">退費</button>
    </nav>
    <button type="button" id="fold" aria-expanded="true" aria-label="收合面板"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 15l7-7 7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.2"/></svg></button>
    <section class="pane" data-pane="info">
      <dl class="stats">
        <div><dt>臺鐵行駛中</dt><dd id="sTra">—</dd></div>
        <div><dt><button id="openLate" type="button" aria-label="查看台鐵誤點排行榜">誤點 3 分+</button></dt><dd id="sLate">—</dd></div>
        <div><dt>高鐵</dt><dd id="sThsr">—</dd></div>
        <div><dt>北捷</dt><dd id="sTrtc">—</dd></div>
      </dl>
      <div class="toggles">
        <label><input type="checkbox" id="t-tra" checked>臺鐵</label>
        <label><input type="checkbox" id="t-thsr" checked>高鐵</label>
        <label><input type="checkbox" id="t-trtc" autocomplete="off">台北捷運</label>
      </div>
      <ul class="legend">
        <li><i style="--c:#d33b3b"></i>太魯閣・普悠瑪</li><li><i style="--c:#e0603a"></i>自強</li><li><i style="--c:#f0a030"></i>莒光</li>
        <li><i style="--c:#4f8fe6"></i>區間</li><li><i style="--c:#3fb6c9"></i>區間快</li><li><i style="--c:#ff9a3c"></i>高鐵</li>
        <li><b class="ring"></b>外圈：誤點 3–9 分（橘）、10 分以上（紅）；虛線＝尚無即時資料</li>
      </ul>
      <p id="recent" class="recent" hidden></p>
      <button id="randomF" class="random">隨機跟一班車</button>
      <div class="update-row"><small id="updated">讀取中</small><a href="/status/">營運與服務狀態</a></div>
      <div class="promo">
        <a class="pgame" href="/"><b>自己開一班車</b><small>3D 火車駕駛模擬器：花東線、阿里山小火車、台北捷運、機場捷運、江之電</small></a>
        <a class="pst" href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live" target="_blank" rel="noopener"><b>SecTools.tw</b><small>更多免費實用小工具，都在 SecTools.tw</small></a>
      </div>
    </section>
    <section class="pane" data-pane="trip" hidden>
      <form id="trip" class="trip" autocomplete="off">
        <div class="od"><label>出發<input id="tFrom" list="stList" placeholder="例如 臺北" required></label>
        <button type="button" id="tSwap" aria-label="交換起訖站">⇄</button>
        <label>抵達<input id="tTo" list="stList" placeholder="例如 新竹" required></label></div>
        <div class="when"><label>出發時間<input id="tWhen" type="time"></label><button>查詢</button></div>
      </form>
      <datalist id="stList"></datalist>
      <div id="tripOut" class="tripout"><p class="hint">輸入兩個車站，列出接下來的臺鐵和高鐵班次、要多久、多少錢，點一班就能在地圖上追蹤，也能直接去訂票。</p></div>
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
  <section id="board" class="follow board" hidden aria-labelledby="bTitle">
    <div class="fhead"><h2 id="bTitle"></h2><button id="bSwap" type="button" hidden></button><button id="bShare" aria-label="分享車站" title="分享車站"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/></svg></button><button id="bClose" aria-label="關閉車站動態">×</button></div>
    <div class="seg" data-g="kind"><button data-v="all" class="on">全部</button><button data-v="res">對號</button><button data-v="local">區間</button></div>
    <div class="seg" data-g="dir"><button data-v="all" class="on">全部方向</button><button data-v="0">順行</button><button data-v="1">逆行</button></div>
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
    <button type="button" id="backBoard" hidden></button>
    <div class="fhead"><h2 id="fTitle"></h2><button id="fSave" type="button" aria-pressed="false" hidden>收藏</button><button id="fClose" aria-label="取消追蹤">×</button></div>
    <div class="focusCard">
      <button type="button" id="photoButton" hidden aria-haspopup="dialog">
        <img id="fPhoto" alt=""><span id="photoLabel"></span><small id="photoHint"></small>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="white" stroke-width="2" d="M4 10V4H10M14 4H20V10M4 14V20H10M20 14V20H14"/></svg>
      </button>
      <div class="focusInfo"><p id="fNext" class="fnext" aria-live="polite"></p><p id="fDelay"></p></div>
    </div>
    <div id="stageTrack" hidden><span></span><i><b></b></i><span></span></div>
    <button id="fRefund" class="frefund" hidden>誤點 45 分以上，可能可以退費 →</button>
    <ol id="fStops" class="fstops"></ol>
    <div class="map-sim" id="mapSim" hidden>
      <small id="mapSimInfo"></small>
      <div id="mapSimModes" hidden><a id="fPlay" data-mode="drive">駕駛</a><a data-mode="ride">搭乘</a><a data-mode="film">電影</a></div>
    </div>
    <div class="fact"><button id="fCam">追蹤視角</button><button id="fShare">分享這班車</button></div>
  </section>
</main>
<dialog id="photoDialog" aria-labelledby="photoTitle">
  <figure>
    <button type="button" id="photoClose" aria-label="關閉照片">×</button>
    <img id="fullPhoto" alt="">
    <figcaption><strong id="photoTitle"></strong>
      <p>這是實車資料照，當班列車的實際編組可能不同。</p>
      <a id="photoGuide" href="/trains/">查看列車圖鑑</a>
      <small>攝影 <a id="photoBy" target="_blank" rel="noopener"></a> · Wikimedia Commons · <a id="photoLicense" target="_blank" rel="noopener"></a> · 已縮放轉成 WebP</small>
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
            {'@type': 'ListItem', 'position': 2, 'name': '列車即時動態', 'item': site + path}]},
        {'@type': 'WebApplication', 'name': '台灣列車即時動態地圖', 'url': site + path, 'description': DESC,
         'applicationCategory': 'TravelApplication', 'operatingSystem': 'Any', 'inLanguage': 'zh-Hant',
         'isAccessibleForFree': True, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'TWD'},
         'publisher': {'@id': 'https://sectools.tw/#org'}},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ]}]}
    faq = ''.join(f'<dt>{escape(q)}</dt><dd>{escape(a)}</dd>' for q, a in FAQ)
    about = f'''<footer class="about">
  <h2>火車到哪了？查台鐵即時位置和到站時間</h2>
  <p>輸入車次就能追蹤列車。想知道常搭的區間車或自強號今天晚幾分鐘，可以在<a href="/delays/">台鐵誤點排行榜</a>輸入站名，對照表訂與預估到站時間。若多班列車同時延誤，可查看<a href="/status/">營運公告與資料更新狀態</a>。</p>
  <p>前往車站接人，可以先查<a href="/live/tra/taipei/">臺北車站的臺鐵班次</a>或<a href="/live/thsr/taipei/">高鐵台北站時刻表</a>。如果只知道起訖站，可以從<a href="/live/route/">台鐵與高鐵路線票價、時刻表</a>找直達車。</p>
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
    return render(root, site, brand, path, TITLE, DESC, '台灣列車即時動態', ld, about)


# ---------- 車站列車動態頁（/live/tra/<站>/、/live/thsr/<站>/） ----------
CITY_ORDER = ['基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣',
              '嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '臺東縣', '花蓮縣', '宜蘭縣']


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


def station_index(stations):
    if not stations:
        return ''
    groups = {}
    for sid, v in stations['tra'].items():
        groups.setdefault(v['city'] or '其他', []).append(v)
    out = ['<h2>全台車站列車動態</h2><p>點車站看接下來每班車的開車時間、誤點與列車現在跑到哪。</p>']
    hs = ''.join(f'<a href="{st_path("thsr", v)}">{escape(v["name"])}</a>' for v in stations['thsr'].values())
    out.append(f'<h3>高鐵</h3><p class="stlinks">{hs}</p>')
    for city in sorted(groups, key=lambda c: CITY_ORDER.index(c) if c in CITY_ORDER else 99):
        links = ''.join(f'<a href="{st_path("tra", v)}">{escape(v["name"])}</a>' for v in groups[city])
        out.append(f'<h3>{escape(city)}・臺鐵</h3><p class="stlinks">{links}</p>')
    return '\n  '.join(out)


def station_page(root, site, brand, stations, key, sid, coords, routes=''):
    v = stations[key][sid]
    name, full = v['name'], st_title(key, v)
    path = st_path(key, v)
    sysname = '高鐵' if key == 'thsr' else '臺鐵'
    types = '、'.join(f'{t} {n} 班' for t, n in v['types'][:5])
    fmt = lambda rows: '、'.join(f'{t} {ty} 往{h}' if key == 'tra' else f'{t} 往{h}' for t, ty, h in rows)
    first, last = fmt(sorted(v['first'])), fmt(sorted(v['last']))
    addr = re.sub(r'^\d+\s*', '', v['addr'] or '')
    t0 = min(r[0] for r in v['first']) if v['first'] else ''
    t1 = max(r[0] for r in v['last']) if v['last'] else ''
    title = (f'{full}列車動態｜高鐵{name}站即時班次、時刻與延誤查詢' if key == 'thsr'
             else f'{full}列車動態｜臺鐵{name}站即時到離站、誤點與時刻')
    desc = (f'{full}（{sysname}，{v["city"]}）接下來每班車的開車時間、誤點與列車現在跑到哪。'
            f'一天約 {v["n"]} 班從這站出發' + (f'（{types}）' if key == 'tra' else '') +
            (f'，首班 {t0}、末班 {t1}' if t0 else '') + '，點列車就能在地圖上追蹤。')
    nbs = []
    for line, ids in v['lines']:
        names = [f'<a href="{st_path(key, stations[key][i])}">{escape(st_title(key, stations[key][i]))}</a>' for i in ids if i in stations[key]]
        if names:
            nbs.append(f'<li><b>{escape(line)}</b>{"".join(names)}</li>')
    same = [w for i, w in stations[key].items() if i != sid and w['city'] == v['city']] if key == 'tra' else []
    same_html = ''.join(f'<a href="{st_path(key, w)}">{escape(w["name"])}</a>' for w in same)
    other = None   # 同名的高鐵站／臺鐵站互相連結
    for i, w in stations['thsr' if key == 'tra' else 'tra'].items():
        if w['name'] == name or (key == 'thsr' and w['name'] in (name + '新', '新' + name)):
            other = ('thsr' if key == 'tra' else 'tra', w)
            break
    faq = [
        (f'{full}現在有誤點嗎？', f'按「看本站即時班次」可查{full}接下來 4 小時的列車。'
                                + ('臺鐵有回報時會列出誤點分鐘與預計時間。' if key == 'tra' else '高鐵依時刻表顯示，延誤以高鐵公告為準。')),
        (f'{full}首班車、末班車是幾點？', (f'依時刻表，首班車 {first}；末班車 {last}。平日與假日略有不同，以當天時刻表為準。' if first else '以當天時刻表為準。')),
        (f'{full}一天有幾班車？', f'一天約 {v["n"]} 班從{full}出發' + (f'，其中{types}。' if key == 'tra' else '。')),
        (f'從{full}出發要多久、多少錢？', f'在地圖的「查路線」輸入{name}和目的地，會列出接下來的臺鐵與高鐵班次、行車時間和票價，也能直接連到訂票網站。'),
        ('列車誤點可以退費嗎？', '可以。臺鐵已搭乘且歸責臺鐵、延誤 45 分鐘以上可全額退費；高鐵晚 30 分鐘以上退一半、60 分鐘以上全額退。地圖的「退費」分頁有完整說明與官方條文。'),
    ]
    lon, lat = coords.get(key, {}).get(sid, [None, None, None, None, None])[3:5]
    place = {'@type': 'TrainStation', 'name': full, 'alternateName': v['en'] + (' HSR Station' if key == 'thsr' else ' Station'),
             'address': addr, 'url': site + path}
    if lon:
        place['geo'] = {'@type': 'GeoCoordinates', 'latitude': lat, 'longitude': lon}
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': '火車駕駛模擬器', 'item': site + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': '列車即時動態', 'item': site + '/live/'},
            {'@type': 'ListItem', 'position': 3, 'name': full + '列車動態', 'item': site + path}]},
        place,
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}]}
    rows = [('所在', escape(addr) if addr.startswith(v['city'][:2]) else f'{escape(v["city"])}・{escape(addr)}'), ('路線', escape('、'.join(l for l, _ in v['lines']) or sysname)),
            ('一天班次', f'約 {v["n"]} 班' + (f'（{escape(types)}）' if key == 'tra' else ''))]
    if first:
        rows += [('首班車', escape(first)), ('末班車', escape(last))]
    info = ''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in rows)
    about = f'''<p>在地圖上查看{escape(full)}接下來 4 小時的列車，選一班車就能追蹤位置與預計到站時間。{'臺鐵有回報時會顯示誤點分鐘。' if key == 'tra' else '高鐵位置依時刻表推算。'}</p>
  <dl class="stinfo">{info}</dl>
  <p class="bnote">班次統計依 {stations['v']} 的時刻表，實際以當天時刻表與車站公告為準。</p>
  {f'<h2>相鄰車站</h2><ul class="nb">{"".join(nbs)}</ul>' if nbs else ''}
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
    import live_route as lr   # 路線頁（放在函式裡匯入，避免循環匯入）
    stations = load_stations(root)
    od = lr.load_od(root)
    paths = [main_page(root, site, brand, stations, lr.popular(od))]
    paths.extend(guide(root,site,brand,bus) for bus in (True,False))
    if stations:
        net = Path(root) / 'live' / 'net.json'
        coords = json.loads(net.read_text(encoding='utf-8'))['st'] if net.exists() else {}
        for key in ('tra', 'thsr'):
            for sid in stations[key]:
                paths.append(station_page(root, site, brand, stations, key, sid, coords, lr.routes_from(od, key, sid)))
    if od:
        paths.append(lr.route_index(root, site, brand, od))
        for key in od['pairs']:
            paths.append(lr.route_page(root, site, brand, od, stations, key))
    return paths
