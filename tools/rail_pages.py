"""Static railway reference pages. The status page also works without MapLibre."""
from pathlib import Path
from html import escape as esc
from live_page import timetable_attr, link_live_schema
import json

REV = '2026122905'
COLLECTION_REV = '2026123176'
SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/></svg>'

def countries(section,lang='zh',jp=False):
    prefix='' if lang=='zh' else '/'+lang
    label,tw,japan={'zh':('選擇地區','台灣','日本'),'en':('Region','Taiwan','Japan'),'ja':('地域','台湾','日本')}[lang]
    base=f'{prefix}/{section}/'
    current=' aria-current="page"'
    return (f'<div class="rail-countries" role="navigation" aria-label="{label}">'
            f'<a href="{base}"{"" if jp else current}>{tw}</a>'
            f'<a href="{base}japan/"{current if jp else ""}>{japan}</a></div>')


def page(root,site,brand,path,label,title,description,body,kind,image='/og/live.jpg',schema=None):
    collection = kind in ('rail-fleet','rail-museum')
    style_rev = COLLECTION_REV if collection else REV
    page_rev = '2027010413' if collection or kind=='rail-delays' else style_rev
    regions = countries(path.split('/')[1]) if collection else ''
    extras = '<a href="/delays/">誤點榜</a><a href="/status/">營運狀態</a>' if collection else ''
    url=site+path
    crumbs=[('台灣鐵道','/')]
    if path.startswith('/trains/') and path!='/trains/':
        crumbs.append(('列車圖鑑','/trains/'))
    crumbs.append((label,path))
    graph=[{'@type':'BreadcrumbList','itemListElement':[
        {'@type':'ListItem','position':i,'name':n,'item':site+u} for i,(n,u) in enumerate(crumbs,1)]},
        {'@type':'WebPage','url':url,'name':title,'description':description,'image':site+image,'inLanguage':'zh-Hant','isPartOf':{'@id':site+'/#website'}}]
    if schema: graph.append(schema)
    if kind == 'rail-delays':
        link_live_schema(graph, site, path, 'zh')
    ld=json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False)
    nav=''
    for slug,name in [('live','即時地圖'),('delays','誤點榜'),('status','營運狀態'),('trains','列車圖鑑'),('museum','歷史館')]:
        current=' aria-current="page"' if path.startswith('/'+slug+'/') else ''
        secondary=' class="other-section"' if collection and slug not in ('trains','museum') else ''
        nav+=f'<a href="/{slug}/"{secondary}{current}>{name}</a>'
    script_rev={'rail-delays':'2027010301','rail-status':'2027010202'}.get(kind,REV)
    if collection: script_rev=page_rev
    if kind=='rail-status': page_rev=script_rev
    data_js=f'<script defer src="/js/rail-data.js?v={script_rev}"></script>' if kind=='rail-delays' else ''
    html=f'''<!doctype html>
<html lang="zh-Hant"{timetable_attr(root) if kind=='rail-delays' else ''}><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#f8f8f5">
<link rel="canonical" href="{url}"><link rel="icon" href="/icons/icon.svg">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{url}"><meta property="og:site_name" content="台灣鐵道">
<meta property="og:type" content="website"><meta property="og:locale" content="zh_TW">
<meta property="og:image" content="{site+image}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{ld}</script>
<link rel="stylesheet" href="/css/rail-share.css?v={REV}">
<link rel="stylesheet" href="/css/rail-pages.css?v={style_rev}">
<link rel="stylesheet" href="/css/{kind}.css?v={page_rev}">
<script defer src="/js/rail-share.js?v={REV}"></script>{data_js}
<script defer src="/js/{kind}.js?v={script_rev}"></script>
</head><body class="{kind}">
<header class="mast{" collection-mast" if collection else ""}"><div>
<a class="logo" href="/" aria-label="回台灣鐵道首頁"><img alt="" width="34" height="34" src="/icons/icon.svg">台灣鐵道</a>
<nav aria-label="網站導覽">{nav}</nav>{regions}
<button type="button" id="sharePage" aria-label="分享連結">{SHARE}分享</button></div></header>
<main>{body}</main>
<footer class="tail"><div><a href="/">台灣鐵道首頁</a><a href="/live/">開啟即時地圖</a>{extras}{brand('guide','zh')}</div></footer>
</body></html>
'''
    output=Path(root)/path.lstrip('/')/'index.html'
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(html,encoding='utf-8')
    return path

def status(root,site,brand):
    body='''<section class="intro">
      <div class="eyebrow">TAIWAN RAILWAY STATUS</div>
      <h1>營運與服務狀態</h1>
      <div class="clock"><span id="at" role="status">正在讀取最近紀錄…</span><button id="refresh" type="button"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M17 9a7 7 0 1 0-1 5M12 9h5V4"/></svg>重新整理</button></div>
    </section>
    <p id="warning" hidden role="status"></p>
    <nav class="parts" aria-label="選擇看板">
      <a href="#rail">列車營運</a><a href="#services">網站服務</a><a href="#history">歷史紀錄</a>
    </nav>
    <div id="overview" aria-live="polite"><noscript>開啟 JavaScript 即可查看營運看板。也可以直接查詢下方各營運單位網站。</noscript></div>
    <section id="rail">
      <div class="rail-heading"><h2>營運公告與誤點</h2><a href="/delays/">誤點榜</a></div>
      <div class="helper" id="updateGuide">
        <p><strong>摘要每 5 分鐘更新</strong>。待確認時可點「立即查公告」。</p>
        <p>只顯示臺鐵近 5 分鐘誤點、北捷近 3 分鐘預報。</p>
        <p><strong>待確認</strong>表示公告滿 60 分鐘未查，或查詢失敗。</p>
      </div>
      <div class="box" id="operators"></div>
    </section>
    <section id="services" hidden><h2>網站與資料服務</h2>
      <p class="helper">色條代表當日的檢查結果。點選日期可查看樣本數與異常原因。</p>
      <div id="components" class="box"></div>
    </section>
    <section id="history" hidden>
      <div class="period"><h2>歷史紀錄</h2><select aria-label="顯示天數" id="range"><option value="7">近 7 天</option><option value="30" selected>近 30 天</option><option value="90">近 90 天</option></select></div>
      <p class="helper">按台灣日期查看當天的公告、臺鐵誤點與服務檢查。</p>
      <div id="timeline" class="box"></div>
    </section>
    <section class="method" id="answers"><h2>今天能照原訂時間搭車嗎？</h2>
      <details><summary>沒有營運異常公告，為什麼我的車仍然晚到？</summary>
        <p>公告說明路線受影響的情形，晚點分鐘來自個別車次回報。兩者的更新時間也可能不同。先看車票上的車次，再查這班車最後回報的位置與時間。</p>
        <p><a href="/delays/">按車次查台鐵誤點</a></p></details>
      <details><summary>誤點回報中斷，代表火車停駛嗎？</summary>
        <p>回報中斷只表示本站暫時收不到最新資料，無法據此判斷停駛或準點。先比對營運公告與資料時間。若只有網站或時刻表異常，請直接查營運單位的公告和現場看板。</p>
        <p><a href="#services">查看各來源最後檢查時間</a></p></details>
      <details><summary>高鐵地圖上的車已經到了，為什麼月台還沒有車？</summary>
        <p>本站用時刻表推算高鐵位置，看板顯示全線公告，兩者都無法確認單一列車已進站。轉乘時間很短時，請以高鐵站的到站資訊與廣播為準。</p>
        <p><a href="/live/thsr/">查高鐵表訂班次</a></p></details>
      <details><summary>資料如何判讀？</summary>
      <p>營運狀況來自交通部 <a href="https://tdx.transportdata.tw/">TDX</a> 通阻公告。營運正常時，個別列車仍可能誤點。北捷看板筆數為各站及方向的到站預報，同一列車可能有多筆。</p>
      <p>網站每半小時檢查首頁、地圖和鐵道路網能否讀取。查車時，系統每 10 至 30 分鐘保留一筆各來源的查詢結果，最多保留 90 天。成功比率只計算有樣本的時段。灰色表示沒有足夠資料。</p>
      <p>重新整理只讀取已收集的摘要。展開項目後可單獨查詢該來源。時間為台灣時間，出發前請留意車站廣播與官方資訊。</p></details>
      <p>官方資訊　<a href="https://www.railway.gov.tw/">臺鐵</a>　<a href="https://www.thsrc.com.tw/">高鐵</a>　<a href="https://www.metro.taipei/">台北捷運</a></p>
    </section>'''
    return page(root,site,brand,'/status/','營運與服務狀態','台鐵停駛與誤點怎麼查？高鐵、台北捷運營運公告與資料狀態',
       '查看臺鐵誤點車次、台灣高鐵及台北捷運的營運公告，分辨行車異常與即時資料延遲。另可查閱網站、列車地圖和時刻表的服務檢查歷史。',body,'rail-status')

def delays(root,site,brand):
    # 車站名稱隨靜態頁提供。榜單沿用地圖時刻表，不用下載地圖與路網。
    stops=json.loads((Path(root)/'tools/live_stations.json').read_text(encoding='utf-8'))['tra']
    names=json.dumps({i:r['name'] for i,r in stops.items()},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    body='''<header class="headline">
      <div><div class="eyebrow">TAIWAN RAILWAY　/　LIVE</div>
      <h1>台鐵誤點排行榜</h1>
      <p class="source">臺鐵車次動態由交通部 TDX 提供，約每分鐘更新。</p></div>
      <aside class="ticket"><small>臺灣時間</small><span id="boardTime" role="status">正在讀取車次…</span></aside>
    </header>
    <div class="numbers" aria-label="即時誤點統計">
      <div>有回報<output id="reported">—</output></div>
      <div>晚 3 分以上<output id="over3">—</output></div>
      <div>晚 10 分以上<output id="over10">—</output></div>
      <div>最久誤點<output id="longest">—</output></div>
    </div>
    <p id="boardAlert" hidden role="status"></p>
    <section class="board" aria-label="臺鐵車次查詢">
      <div class="inputs">
        <label class="filter"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="m12.5 12.5 6 6"/></svg><input id="findDelay" type="search" autocomplete="off" maxlength="30" aria-label="搜尋車次、車種或停靠站" placeholder="車次、車種或停靠站"></label>
        <div class="filters" role="group" aria-label="誤點分鐘">
          <button data-min="1" aria-pressed="true">全部誤點</button>
          <button data-min="3" aria-pressed="false">3 分+</button>
          <button data-min="10" aria-pressed="false">10 分+</button>
          <button data-min="30" aria-pressed="false">30 分+</button>
          <button data-min="saved" aria-pressed="false">收藏</button>
        </div>
      </div>
      <div class="arrival-stops" id="arrivalStops" hidden data-original></div>
      <div class="board-head"><h2 id="resultCount" aria-live="polite">誤點車次</h2><a href="/live/#delays">在地圖看榜單</a></div>
      <p id="boardEmpty" class="empty" role="status">等待最新回報…</p>
      <ol id="delayList" aria-label="車次排名"></ol>
      <noscript>排行榜需要 JavaScript。可到<a href="https://www.railway.gov.tw/">臺鐵官網</a>查詢列車動態。</noscript>
    </section>
    <p id="saveNote" role="status"></p>
    <section class="explain"><h2>火車誤點幾分鐘？</h2>
      <p>輸入車次可以查詢準點與晚點的列車。輸入站名，像「台北」或「花蓮」，可以找出停靠這一站的誤點車次，並對照表訂和預估時間。按車次會開啟<a href="/live/">列車即時動態地圖</a>。收藏只存在這台裝置的瀏覽器。</p>
      <h3>在車站等車，哪班會先到？</h3>
      <p>從「查到站時間」選車站，會依預估到站時間排序，正在停靠的列車排在前面，已離站的略過。起站顯示發車時間。選「含準點」可一起看有回報的準點車次，這份清單不含尚未回報的班次。</p>
      <p>查不到車次？到<a href="/live/tra/">台鐵即時動態</a>選站查時刻表，例如<a href="/live/tra/taipei/">臺北車站</a>或<a href="/live/tra/hualien/">花蓮車站</a>。沒有誤點回報不代表準點。</p>
      <h3>名次和抵達時間怎麼看？</h3>
      <p>依臺鐵最新回報的誤點分鐘排序，時間相同就並列。名次為全台排名，篩選後保留原名次。資料超過 5 分鐘、沒有回報分鐘的車次不列入。高鐵與捷運請見<a href="/status/">營運狀態</a>。</p>
      <p>預估時間以今日時刻表加上目前誤點分鐘計算，沿途可能追回時間或繼續延誤。到站後請以現場看板與廣播為準。資料來自<a href="https://data.gov.tw/dataset/161161">交通部 TDX 臺鐵列車即時位置動態</a>。</p>
      <p><a href="/live/route/">查下一班車和票價</a>　<a href="/live/#refund">誤點退費說明</a>　<a href="/status/#services">資料更新狀態</a></p>
    </section>
    <script type="application/json" id="stationNames">'''+names+'''</script>'''
    return page(root,site,brand,'/delays/','誤點排行榜','台鐵誤點查詢｜即時誤點排行榜與各站預估到站時間',
      '輸入台鐵車次查火車晚幾分鐘，或選車站查看哪班車先到。比較表訂與預估到站時間，依誤點分鐘查看全台排名。只列出最近 5 分鐘有回報的列車。',body,'rail-delays')
