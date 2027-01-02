"""Static multilingual model gallery. A single canvas handles all the car types."""
from html import escape as h
from pathlib import Path
from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand
from model_stock import stock
from model_profiles import profile

PATH = '/trains/models/'
REV = '2026122920'
STAGE_REV = '2026123020'
TRAIN_REV = '2027010102'
MODEL_CAR_REV = '2027010450'
ICONS = {
    'prev':'M14 5l-7 7 7 7', 'next':'M10 5l7 7-7 7',
    'studio':'m12 2 9 5v10l-9 5-9-5V7Zm0 20V12M3 7l9 5 9-5M8 4.3l9 5v4',
    'hd':'M3 19V5h18v14zM4 16l5-6 4 5 3-3 5 6M16 8h.1',
    'battle':'M12 2l8.5 3v6q0 6-8.5 11Q3.5 17 3.5 11V5ZM12 6l1.2 3.8L17 11l-3.8 1.2L12 16l-1.2-3.8L7 11l3.8-1.2Z',
    'speed':'M3 18a10 10 0 1 1 18 0H3Zm9-5 5-5M5 12h1m6-7v1m6 6h1M14 15a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    'passengers':'M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM2 20v-1a7.5 6 0 0 1 15 0v1M16 5a3.5 3.5 0 0 1 0 6.7M18 14q4 1 4 6',
    'star':'M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4ZM4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    'sun':'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19',
    'softbox':'M4 9V5q0-2 2-2h12q2 0 2 2v4q0 2-2 2H6q-2 0-2-2ZM12 11v10m-6 0 6-6 6 6',
    'headlights':'M11 5c-10 0-10 14 0 14 3 0 3-14 0-14Zm5 3 5-2m-5 6 6-2m-6 6 6-2m-6 6 5-2',
    'interior':'M3 12l4-7h10l4 7ZM12 2v3m-2 8a2 2 0 1 0 4 0m-2 5v3m6-5 2 3M6 16l-2 3',
    'dusk':'M2 17h20M5 21h14M7 17a5 5 0 1 1 10 0M12 3v5M4 9l1.6 1.6M20 9l-1.6 1.6',
    'moon':'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
    'expand':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    'close':'M5 5l14 14M19 5 5 19',
    'capture':'M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Zm12 6a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z',
    'pause':'M8 5v14m8-14v14','run':'M6 4v16l13-8Z',
    'side':'M2 16h20l-2-8q-.3-1-2-1H2Zm1-5h17m-6-4v4m-6-4v4M5 19h2m9 0h2',
    'book':'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    'plus':'M5 12h14M12 5v14','minus':'M5 12h14',
    'home':'M3 10a9 9 0 1 1 2 8M3 4v6h6',
    'spin':'M8 8C5 8 2 10 2 12c0 3 5 5 10 5s10-2 10-5c0-2-2-3-5-4M9 5l3 3-3 3',
    'save':'M6 3h12v18l-6-4-6 4Z',
    'cab':'M8 3h8q4 0 4 4v8q0 3-3 3H7q-3 0-3-3V7q0-4 4-4Zm-4 8h16M8 15h.1m7.8 0h.1M8 18l-3 3m11-3 3 3',
    'share':'M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2',
    'search':'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    'check':'M4 12l5 5L20 6',
}

def poster_rev(key):
    if key == 'urbos':
        return MODEL_CAR_REV
    if key in ('chu', 'ppush'):
        return '2027010220'
    if key in ('puyuma', 'taroko', 'emu3000'):
        return '2027010219'
    return '2027010218' if key == 'emu800' else '2026123020'

def icon(name):
    name=name.removesuffix('Full')
    return f'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="{ICONS[name]}"/></svg>'

def edition(site,lang):
    i=list(LANG).index(lang)
    def t(*words): return words[i]
    prefix=local(lang,'')
    url=site+prefix+PATH
    models=stock(lang)
    assert models and len(models)==len({row['key'] for row in models})
    for model in models:
        model['profile'] = profile(model['key'], i)
        model['plate'] = f"/art/folio/{model['key']}.webp?v={STAGE_REV}"
    name=t('列車模型館','Model railway','鉄道模型館')
    title=name+t('｜3D 展示台、2.5D 風景館與戰鬥模式',' | 3D studio, 2.5D scenery and Battle mode','｜3D展示台・2.5Dジオラマ・戦闘モード')+' | SecTools.tw'
    desc=t('在 3D 展示台轉動台灣與日本的列車模型，到 2.5D 風景館拍下列車駛過海灣的瞬間。切換戰鬥模式，查看每款車的速度、載客量與專屬天賦。',
        'Explore trains from Taiwan and Japan in 3D, photograph them in 2.5D scenery and open Battle mode for profiles with real speeds, capacities and signature talents.',
        '台湾と日本の列車を3Dで観察し、2.5Dジオラマで走行風景を撮影。戦闘モードでは実車の速度や定員、車両ごとの固有の才能を楽しめます。')
    preview=site+'/og/models.jpg'
    schema={'@context':'https://schema.org','@graph':[{'@type':'CollectionPage','name':name,'description':desc,
        'inLanguage':LANG[lang],'url':url,'image':preview,'mainEntity':{'@type':'ItemList',
        'itemListElement':[{'@type':'ListItem','position':j+1,'name':r['code']+' '+r['name'],'url':url+'?train='+r['key']} for j,r in enumerate(models)]}}]}
    def button(key,label,visible=False,toggle=False):
        pressed=' aria-pressed="false"' if toggle else ''
        span=f'<span>{label}</span>' if visible else ''
        extra={'spin':('run','pause'),'expand':('close',)}.get(key,())
        return f'<button type="button" id="{key}" title="{label}" aria-label="{label}"{pressed}>{icon(key)}{"".join(map(icon,extra))}{span}</button>'
    tabs=[('all',t('全部','All','すべて')),('tw',t('台灣','Taiwan','台湾')),('jp',t('日本','Japan','日本')),('saved',t('收藏','Saved','お気に入り'))]
    filters=''.join(f'<button type="button" data-filter="{key}" aria-pressed="{str(key=="all").lower()}">{icon("save") if key=="saved" else ""}{label}<small></small></button>' for key,label in tabs)
    cards=''
    for j,m in enumerate(models):
        code,label,key=map(h,(m['code'],m['name'],m['key']))
        cards+=f'''<a class="model" href="?train={key}" data-key="{key}" style="--paint:{m["accent"]}">
          <div class="mini"><img src="/art/models/{key}.webp?v={poster_rev(key)}" width="960" height="540" loading="{'eager' if j<5 else 'lazy'}" alt=""><small>{j+1:02}</small>{icon('save')}</div>
          <strong>{code}</strong><span>{label}</span></a>'''
    scripts=['track/vendor/three.r149.min','js/taiwan-cabs','js/japan-cabs','js/picture-train','js/model-car','js/model-scenery','js/model-stage']
    revs={'track/vendor/three.r149.min':REV,'js/picture-train':MODEL_CAR_REV,'js/taiwan-cabs':MODEL_CAR_REV,
          'js/japan-cabs':TRAIN_REV,'js/model-car':MODEL_CAR_REV}
    src=[f'/{x}.js?v={revs.get(x, STAGE_REV)}' for x in scripts]
    search=t('搜尋車型、路線','Find a train or line','車両・路線を検索')
    powers = ''
    thresholds = ''
    for field, emblem, unit in [('speed', 'speed', 'km/h'), ('load', 'passengers', '<span id="loadUnit"></span>'),
                                ('detail', 'star', '')]:
        powers += f'''<div>
          <dt>{icon(emblem)}<span id="{field}Label"></span></dt>
          <dd><span><strong id="{field}"></strong> {unit}</span><b class="grade" id="{field}Grade"></b></dd>
        </div>'''
        thresholds += f'<tr id="{field}Cuts"><th scope="row"></th><td></td><td></td><td></td></tr>'
    html=f'''<!doctype html>
<html lang="{LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{alternatives(site,PATH)}
<link rel="icon" href="/icons/icon.svg"><meta name="theme-color" content="#112b40">
<meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{preview}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{compact(schema)}</script>
<link rel="stylesheet" href="/css/model-shelf.css?v={STAGE_REV}">
<link rel="stylesheet" href="/css/model-profile.css?v={STAGE_REV}">
<script>
// Direct profile links need only a poster. The two live halls and the
// offline poster renderer load these classic scripts in dependency order.
(() => {{
  let pending;
  window.loadModelRenderer = () => pending ??= Promise.all({compact(src)}.map(src => new Promise(done => {{
    const script = document.createElement('script');
    script.async = false;
    script.src = src;
    script.onload = () => done(true);
    script.onerror = () => done(false);
    document.head.append(script);
  }}))).then(results => results.every(Boolean));
  if (new URLSearchParams(location.search).get('view') !== 'battle') window.loadModelRenderer();
}})();
</script>
<script defer src="/js/model-shelf.js?v={MODEL_CAR_REV}"></script>
</head>
<body>
<header><div class="wrap mast"><a href="{prefix}/" class="logo" aria-label="{t('回首頁','Home','ホーム')}"><img src="/icons/icon.svg" width="38" height="38" alt=""></a>
<h1>{name}</h1>
<div id="halls" role="group" aria-label="{t('選擇展館','Exhibition','展示を選ぶ')}">
  <button type="button" id="studio" aria-pressed="true">{icon('studio')}{t('3D 展示台','3D studio','3D 展示台')}</button>
  <button type="button" id="hd" aria-pressed="false">{icon('hd')}{t('2.5D 風景館','2.5D scenery','2.5D ジオラマ')}</button>
  <button type="button" id="battle" aria-pressed="false">{icon('battle')}{t('戰鬥模式','Battle mode','戦闘モード')}</button>
</div>
<nav><a href="{prefix}/trains/">{t('台灣圖鑑','Taiwan guide','台湾の図鑑')}</a>
<a href="{prefix}/trains/japan/">{t('日本圖鑑','Japan guide','日本の図鑑')}</a></nav>{switch(lang,PATH)}</div></header>
<main class="wrap">
<section id="viewer" aria-labelledby="code">
  <div id="scene" aria-busy="true" data-hall="studio">
    <canvas id="land" aria-hidden="true"></canvas>
    <canvas id="weather" aria-hidden="true"></canvas>
    <img id="still" src="/art/models/{models[0]['key']}.webp?v={poster_rev(models[0]['key'])}" alt="" width="960" height="540" fetchpriority="high">
    <canvas id="display" tabindex="0" aria-label="{t('拖曳或按方向鍵旋轉模型，按加減鍵縮放','Drag or use arrow keys to rotate. Use plus and minus to zoom.','ドラッグまたは矢印キーで回転、プラス・マイナスキーで拡大縮小')}"></canvas>
    <canvas id="optics" aria-hidden="true"></canvas>
    <div class="strip">
      <div class="btns" id="times" role="group" aria-label="{t('光線與風景','Lighting and landscape','光と風景')}">{button('softbox',t('棚拍','Studio','撮影'),True,True)}{button('sun',t('晴天','Day','昼'),True,True)}{button('dusk',t('夕照','Dusk','夕方'),True,True)}{button('moon',t('夜間','Night','夜'),True,True)}</div>
      <div id="lights" class="btns" role="group" aria-label="{t('列車燈光','Train lights','車両の照明')}">{button('headlights',t('頭燈','Headlights','前照灯'),True,True)}{button('interior',t('車廂燈','Interior','室内灯'),True,True)}</div>
      <div class="btns">{button('capture',t('下載照片','Save photo','写真を保存'))}{button('expand',t('放大展示區','Expand viewer','大きく表示'))}</div>
    </div>
    <div class="cinema">{button('prevFull',t('上一款','Previous train','前へ'))}<strong id="caption"></strong>{button('nextFull',t('下一款','Next train','次へ'))}</div>
    <div class="bottom">
      <div class="btns" id="views">{button('cab',t('看車頭','Front','正面'),True,True)}{button('side',t('看側面','Side','側面'),True,True)}{button('spin',t('自動旋轉','Auto rotate','自動回転'),True,True)}</div>
      <span id="hint">{t('拖曳旋轉模型','Drag to rotate','ドラッグで回転')}</span>
      <button id="retryModel" onclick="location.reload()">{t('重新載入','Reload','再読み込み')}</button>
      <div class="btns">{button('minus',t('縮小','Zoom out','縮小'))}{button('plus',t('放大','Zoom in','拡大'))}{button('home',t('重設視角','Reset view','視点を戻す'))}</div>
    </div>
    <div id="building" role="status">{t('載入 3D 展示台','Loading the 3D viewer','3D 展示台を読み込み中')}</div>
    <script>
    // Deferred scripts can be delayed or blocked before the viewer can start.
    window.viewerWait = setTimeout(()=>{{
      const scene=document.getElementById('scene');
      if(scene.getAttribute('aria-busy')!=='true')return;
      scene.classList.add('still');
      scene.setAttribute('aria-busy','false');
      document.getElementById('hint').textContent='{t("靜態模型預覽","Static preview","静止画プレビュー")}';
    }},12000);
    </script>
  </div>
  <div id="legend" hidden>
    <div class="portrait">
      <div class="honour">
        <span id="role"></span>
        <strong id="epithet"></strong>
      </div>
      <img id="heroTrain" width="1440" height="720" alt="" fetchpriority="high">
    </div>
    <div class="gift">
      <svg class="seal" width="68" height="68" viewBox="0 0 80 80" aria-hidden="true" stroke="currentColor" fill="none">
        <path d="M40 1 49 6 60 6 65 15 74 20 74 31 79 40 74 49 74 60 65 65 60 74 49 74 40 79 31 74 20 74 15 65 6 60 6 49 1 40 6 31 6 20 15 15 20 6 31 6Z" fill="currentColor"/>
        <g stroke="#ffe4ac"><circle cx="40" cy="40" r="32" stroke-width="1.5"/><circle cx="40" cy="40" r="29" stroke-dasharray="1 3"/>
        <path d="M40 15 46 33 64 40 46 47 40 65 34 47 16 40 34 33Z M25 25 55 55 M55 25 25 55"/>
        <circle cx="40" cy="40" r="14"/><circle cx="40" cy="40" r="10" stroke-width="2"/>
        <path d="M40 16V64M16 40H64" stroke-width="2"/></g>
      </svg>
      <div><div class="gift-heading"><span>{t('專屬天賦','Signature talent','固有の才能')}</span><strong id="talent"></strong></div>
      <p id="talentText"></p></div>
    </div>
  </div>
  <article>
    <div class="top"><span id="country"></span><span id="serial"></span><div class="arrows">{button('prev',t('上一款','Previous train','前へ'))}{button('next',t('下一款','Next train','次へ'))}</div></div>
    <div id="identity" aria-live="polite" aria-atomic="true"><h2 id="code">{h(models[0]['code'])}</h2><h3 id="label">{h(models[0]['name'])}</h3></div>
    <p id="note">{h(models[0]['note'])}</p>
    <div id="abilities" hidden>
      <div class="rubric"><span>{t('能力評定','Parameters','能力評価')}</span><span>{t('等級','Rank','ランク')}</span></div>
      <dl class="powers">{powers}</dl>
      <div class="formation-title"><span>{t('遊戲編組','Simulator formation','ゲームの編成')}</span><span>{t('開往','To','行先')} <span id="routeEnd"></span></span></div>
      <dl class="consist">
        <div><dt>{t('車輛數','Vehicles','車両数')}</dt><dd id="cars"></dd></div>
        <div><dt>{t('全長','Length','全長')}</dt><dd id="trainLength"></dd></div>
        <div><dt id="gaugeLabel">{t('軌距','Gauge','軌間')}</dt><dd id="track"></dd></div>
      </dl>
    </div>
    <dl class="specs">
      <div><dt>{t('目的地','Destination','行先')}</dt><dd id="destination"></dd></div>
      <div><dt>{t('編組','Cars','編成')}</dt><dd id="formation"></dd></div>
      <div><dt>{t('軌距','Gauge','軌間')}</dt><dd id="gauge"></dd></div>
    </dl>
    <div class="actions">{button('save',t('收藏','Save','お気に入り'),True,True)}{button('share',t('分享','Share','共有'),True)}</div>
    <div class="journey"><a id="play" href="{models[0]['play']}">{t('前往駕駛','Drive train','運転する')}</a>
    <a id="guide" href="{models[0]['guide']}" rel="noopener" target="_blank">{icon('book')}<span>{t('看實車照片','Real photos','実車の写真')}</span></a></div>
    <details id="references" hidden>
      <summary>{t('評級門檻與資料來源','Rank thresholds and sources','ランク基準・出典')}</summary>
      <p>{t('達到表中數值即取得該級，低於 B 為 C。區間取上限，單位與上方相同。載客量依單車、兩輛或全列，以及座位或含站位的定員分別換算。','Each rank starts at the number shown in the units above. Below B is C. Ranges use the upper end. Capacity thresholds reflect seats or total passengers per car, pair or train.','表の数値以上で各ランクとなり、B未満はC。範囲は上限値を使い、単位は上記と同じです。座席数と立席込みの定員は、1両・2両・全編成ごとに評価します。')}</p>
      <table><thead><tr><th scope="col">{t('項目','Measure','項目')}</th><th scope="col">B</th><th scope="col">A</th><th scope="col">EX</th></tr></thead>
      <tbody>{thresholds}</tbody></table>
      <p>{t('評級、稱號與天賦為遊戲設定。實車數據依批次、改裝或路段而異。','Ranks, titles and talents are original to the game. Vehicle figures may vary by batch, refit or route.','ランク・二つ名・才能はゲーム独自の設定です。実車の数値は製造時期や改造、区間で異なります。')}</p>
      <p id="scopeNote"></p>
      <div id="sourceLinks"></div>
    </details>
  </article>
</section>
<section id="shelf" aria-label="{t('選擇模型','Choose a model','模型を選ぶ')}">
  <div class="finder"><div id="tabs" role="group" aria-label="{t('篩選車輛','Filter trains','絞り込み')}">{filters}</div>
  <label id="query">{icon('search')}<input type="search" id="search" placeholder="{search}" aria-label="{search}" autocomplete="off"></label></div>
  <div id="models">{cards}</div>
  <div id="empty" hidden><p></p><button type="button">{t('顯示全部','Show all trains','すべて表示')}</button></div>
</section>
<noscript>{t('請啟用 JavaScript 旋轉與切換車輛。','Enable JavaScript to rotate and switch trains.','回転や車両の切り替えには JavaScript が必要です。')}</noscript>
</main>
<footer class="wrap"><p>{t('模型由遊戲程式繪製，外觀與比例經過簡化。編組與軌距取自模擬器，展台依車型呈現先頭車、機車與客車或整列輕軌。<br>收藏保存在這台裝置的瀏覽器。','These simplified models are rendered by the game. The display shows a leading car, a locomotive with its coach or a complete tram. Formation and gauge come from the simulator. Favourites are saved in this browser.','ゲームで描画した模型は外観と寸法を一部簡略化しています。車両に応じて先頭車、客車を連結した機関車、または路面電車の全編成を展示します。編成と軌間はゲームの設定です。<br>お気に入りはこのブラウザに保存します。')}</p>
{brand('guide',lang)}</footer>
<dialog id="theatre" aria-label="{name}"></dialog>
<div id="notice" role="status"></div>
<script type="application/json" id="modelData">{compact(models)}</script>
</body></html>
'''
    return html

def generate(root,site):
    urls=''
    alternates=alternatives(site,PATH).replace('<link ','<xhtml:link ').replace('">','"/>')
    for lang in LANG:
        path=local(lang,PATH)
        write(Path(root)/path.strip('/')/'index.html', edition(site,lang))
        urls+=f'\n  <url><loc>{site}{path}</loc><lastmod>2026-12-29</lastmod>{alternates}</url>'
    return urls
