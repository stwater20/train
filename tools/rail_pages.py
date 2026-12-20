"""Static railway reference pages. The status page also works without MapLibre."""
from pathlib import Path
from html import escape as esc
import json

REV = '2026122031'
SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/></svg>'

def page(root,site,brand,path,label,title,description,body,kind,image='/og/live.jpg',schema=None):
    url=site+path
    crumbs=[('台灣鐵道','/')]
    if path.startswith('/trains/') and path!='/trains/':
        crumbs.append(('列車圖鑑','/trains/'))
    crumbs.append((label,path))
    graph=[{'@type':'BreadcrumbList','itemListElement':[
        {'@type':'ListItem','position':i,'name':n,'item':site+u} for i,(n,u) in enumerate(crumbs,1)]},
        {'@type':'WebPage','url':url,'name':title,'description':description,'image':site+image,'inLanguage':'zh-Hant','isPartOf':{'@id':site+'/#website'}}]
    if schema: graph.append(schema)
    ld=json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False)
    nav=''
    for slug,name in [('live','即時地圖'),('status','營運狀態'),('trains','列車圖鑑'),('museum','歷史館')]:
        current=' aria-current="page"' if path.startswith('/'+slug+'/') else ''
        nav+=f'<a href="/{slug}/"{current}>{name}</a>'
    html=f'''<!doctype html>
<html lang="zh-Hant"><head>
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
<link rel="stylesheet" href="/css/rail-pages.css?v={REV}">
<link rel="stylesheet" href="/css/{kind}.css?v={REV}">
<script defer src="/js/rail-share.js?v={REV}"></script>
<script defer src="/js/{kind}.js?v={REV}"></script>
</head><body class="{kind}">
<header class="mast"><div>
<a class="logo" href="/" aria-label="回台灣鐵道首頁"><img alt="" width="34" height="34" src="/icons/icon.svg">台灣鐵道</a>
<nav aria-label="網站導覽">{nav}</nav>
<button type="button" id="sharePage" aria-label="分享連結">{SHARE}分享</button></div></header>
<main>{body}</main>
<footer class="tail"><div><a href="/">台灣鐵道首頁</a><a href="/live/">開啟即時地圖</a>{brand('guide','zh')}</div></footer>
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
    <section id="rail"><h2>營運公告與誤點</h2>
      <p class="helper">臺鐵另列出誤點 3 分鐘以上的車次。高鐵依全線公告，北捷另有各線進站資訊。</p>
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
    <section class="method"><details><summary>資料如何判讀？</summary>
      <p>營運狀況來自交通部 <a href="https://tdx.transportdata.tw/">TDX</a> 通阻公告。營運正常時，個別列車仍可能誤點。北捷看板筆數為各站及方向的到站預報，同一列車可能有多筆。</p>
      <p>網站每半小時檢查首頁、地圖和鐵道路網能否讀取。查車時，系統每 10 至 30 分鐘保留一筆各來源的查詢結果，最多保留 90 天。成功比率只計算有樣本的時段。灰色表示沒有足夠資料。</p>
      <p>重新整理只讀取已收集的摘要。展開項目後可單獨查詢該來源。時間為台灣時間，出發前請留意車站廣播與官方資訊。</p></details>
      <p>官方資訊　<a href="https://www.railway.gov.tw/">臺鐵</a>　<a href="https://www.thsrc.com.tw/">高鐵</a>　<a href="https://www.metro.taipei/">台北捷運</a></p>
    </section>'''
    return page(root,site,brand,'/status/','營運與服務狀態','台鐵誤點、高鐵與北捷營運狀態｜台灣鐵道服務看板',
       '查看臺鐵誤點車次、台灣高鐵及台北捷運的營運公告，分辨行車異常與即時資料延遲。另可查閱網站、列車地圖和時刻表的服務檢查歷史。',body,'rail-status')
