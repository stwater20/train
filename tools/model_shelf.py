"""Static multilingual model gallery. A single canvas handles all the car types."""
from html import escape as h
from pathlib import Path
from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand
from model_stock import stock

PATH = '/trains/models/'
REV = '2026122920'
STAGE_REV = '2026123001'
ICONS = {
    'prev':'M14 5l-7 7 7 7', 'next':'M10 5l7 7-7 7',
    'moon':'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
    'plus':'M5 12h14M12 5v14','minus':'M5 12h14',
    'home':'M3 10a9 9 0 1 1 2 8M3 4v6h6',
    'spin':'M8 8C5 8 2 10 2 12c0 3 5 5 10 5s10-2 10-5c0-2-2-3-5-4M9 5l3 3-3 3',
    'save':'M6 3h12v18l-6-4-6 4Z',
    'cab':'M8 3h8q4 0 4 4v8q0 3-3 3H7q-3 0-3-3V7q0-4 4-4Zm-4 8h16M8 15h.1m7.8 0h.1M8 18l-3 3m11-3 3 3',
    'share':'M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2',
    'search':'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    'check':'M4 12l5 5L20 6',
}
def icon(name):
    return f'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="{ICONS[name]}"/></svg>'

def edition(site,lang):
    i=list(LANG).index(lang)
    def t(*words): return words[i]
    prefix=local(lang,'')
    url=site+prefix+PATH
    models=stock(lang)
    assert models and len(models)==len({row['key'] for row in models})
    name=t('列車模型館','Model railway','鉄道模型館')
    title=name+t('｜台灣與日本 3D 列車圖鑑',' | Taiwan & Japan in 3D','｜台湾と日本の3D車両図鑑')+' | SecTools.tw'
    desc=t('轉動台鐵、高鐵、捷運、江之電與新幹線的 3D 列車模型，放大看車頭與塗裝，切換日夜燈光。收藏喜歡的車，接著到模擬器親自駕駛。',
        'Rotate models from Taiwan and Japan. Inspect cab details, switch from daylight to night, save favourites and visit the driving simulator.',
        '台湾鉄道・台湾高鉄・地下鉄・江ノ電・新幹線の3D模型を回して、先頭部や塗装を見比べましょう。昼夜の切り替え、お気に入り登録、運転体験に対応。')
    preview=site+'/og/models.jpg'
    schema={'@context':'https://schema.org','@graph':[{'@type':'CollectionPage','name':name,'description':desc,
        'inLanguage':LANG[lang],'url':url,'image':preview,'mainEntity':{'@type':'ItemList',
        'itemListElement':[{'@type':'ListItem','position':j+1,'name':r['code']+' '+r['name'],'url':url+'?train='+r['key']} for j,r in enumerate(models)]}}]}
    def button(key,label,visible=False,toggle=False):
        pressed=' aria-pressed="false"' if toggle else ''
        span=f'<span>{label}</span>' if visible else ''
        return f'<button type="button" id="{key}" title="{label}" aria-label="{label}"{pressed}>{icon(key)}{span}</button>'
    tabs=[('all',t('全部','All','すべて')),('tw',t('台灣','Taiwan','台湾')),('jp',t('日本','Japan','日本')),('saved',t('收藏','Saved','お気に入り'))]
    filters=''.join(f'<button type="button" data-filter="{key}" aria-pressed="{str(key=="all").lower()}">{label}<small></small></button>' for key,label in tabs)
    cards=''
    for j,m in enumerate(models):
        code,label,key=map(h,(m['code'],m['name'],m['key']))
        cards+=f'''<a class="model" href="?train={key}" data-key="{key}" style="--paint:{m["accent"]}">
          <div class="mini"><img src="/art/models/{key}.webp?v={REV}" width="960" height="540" loading="{'eager' if j<5 else 'lazy'}" alt=""><small>{j+1:02}</small>{icon('save')}</div>
          <strong>{code}</strong><span>{label}</span></a>'''
    scripts=['track/vendor/three.r149.min','js/taiwan-cabs','js/japan-cabs','js/picture-train','js/model-car','js/model-stage','js/model-shelf']
    script_rev={'js/picture-train':'2026122923','js/model-car':'2026122923','js/model-stage':STAGE_REV,'js/model-shelf':STAGE_REV}
    src=''.join(f'<script defer src="/{x}.js?v={script_rev.get(x,REV)}"></script>' for x in scripts)
    search=t('搜尋車型、路線','Find a train or line','車両・路線を検索')
    html=f'''<!doctype html>
<html lang="{LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{alternatives(site,PATH)}
<link rel="icon" href="/icons/icon.svg"><meta name="theme-color" content="#f6f4ef">
<meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{preview}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{compact(schema)}</script>
<link rel="stylesheet" href="/css/model-shelf.css?v={STAGE_REV}">
{src}
</head>
<body>
<header><div class="wrap mast"><a href="{prefix}/" class="logo" aria-label="{t('回首頁','Home','ホーム')}"><img src="/icons/icon.svg" width="38" height="38" alt=""></a>
<h1>{name}</h1><nav><a href="{prefix}/trains/">{t('台灣圖鑑','Taiwan guide','台湾の図鑑')}</a>
<a href="{prefix}/trains/japan/">{t('日本圖鑑','Japan guide','日本の図鑑')}</a></nav>{switch(lang,PATH)}</div></header>
<main class="wrap">
<section id="viewer" aria-labelledby="code">
  <div id="scene" aria-busy="true">
    <canvas id="land" aria-hidden="true"></canvas>
    <img id="still" src="/art/models/{models[0]['key']}.webp?v={REV}" alt="" width="960" height="540" fetchpriority="high">
    <canvas id="display" tabindex="0" aria-label="{t('拖曳或按方向鍵旋轉模型，按加減鍵縮放','Drag or use arrow keys to rotate. Use plus and minus to zoom.','ドラッグまたは矢印キーで回転、プラス・マイナスキーで拡大縮小')}"></canvas>
    <div class="strip"><span id="serial"></span>
      <div class="btns">{button('cab',t('看車頭','Front','正面'),True,True)}{button("moon",t('夜間','Night','夜間'),False,True)}{button('spin',t('自動旋轉','Auto rotate','自動回転'),False,True)}</div>
    </div>
    <div class="bottom">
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
  <article>
    <div class="top"><span id="country"></span><div class="arrows">{button('prev',t('上一款','Previous train','前へ'))}{button('next',t('下一款','Next train','次へ'))}</div></div>
    <div id="identity" aria-live="polite" aria-atomic="true"><h2 id="code">{h(models[0]['code'])}</h2><h3 id="label">{h(models[0]['name'])}</h3></div>
    <p id="note">{h(models[0]['note'])}</p>
    <div class="actions">{button('save',t('收藏','Save','お気に入り'),True,True)}{button('share',t('分享','Share','共有'),True)}</div>
    <div class="journey"><a id="play" href="{models[0]['play']}">{t('前往駕駛','Open simulator','運転してみる')}</a>
    <a id="guide" href="{models[0]['guide']}" rel="noopener" target="_blank">{t('看實車照片','Real photos','実車の写真')}</a></div>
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
<footer class="wrap"><p>{t('展示遊戲中的先頭車模型，外觀與比例經過簡化。收藏保存在這台裝置的瀏覽器。','The models show leading cars from the game with simplified proportions. Favourites are saved in this browser.','ゲームの先頭車を展示しています。外観や寸法は一部簡略化し、お気に入りはこのブラウザに保存します。')}</p>
{brand('guide',lang)}</footer>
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
