"""Fullscreen railway clock, generated for all three languages."""
from pathlib import Path
from metro import brand
from i18n import LANG, alternatives, compact, local, switch, write

PATH = '/lofi/'
REV = '2027010121'


def page(lang, site):
    def t(zh, en, ja):
        return dict(zh=zh,en=en,ja=ja)[lang]

    def icon(path, cls=''):
        return f'<svg class="{cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="{path}"/></svg>'

    name = t('鐵道放映室','Railway Lo-fi','鉄道シアター')
    full = t('全螢幕','Full screen','全画面')
    awake = t('保持螢幕開啟','Keep screen awake','画面をスリープさせない')
    pause = t('暫停動畫','Pause animation','アニメーションを一時停止')
    desc = t('在海灣暮色、夏日縱谷和雪夜山城之間切換，陪列車走一段路。全螢幕動態桌鐘顯示台日車站時間與氣溫預報，搭配站內 Lo-fi，或選自己的 YouTube 影片。',
             'Follow the train past a sunset bay, summer fields or a snowy mountain town. A full-screen clock with station time and temperature forecasts, mellow lo-fi music or your own YouTube pick.',
             '夕暮れの海辺、夏の田園、雪の山里を走る列車と過ごす時間。台湾と日本の駅の現地時刻と気温予報を表示し、ローファイや好きな YouTube 動画を楽しめる全画面時計です。')
    title = name + t('｜列車動態時鐘與 Lo-fi',' · An animated train clock','｜列車とローファイ時計') + ' | SecTools.tw'
    canon = site + local(lang, PATH)
    data = compact({'@context':'https://schema.org','@graph':[{'@type':'WebPage','image':site+'/art/lofi/coast.jpg','name':name,'url':canon,'description':desc,'inLanguage':LANG[lang]}]})
    return f'''<!doctype html>
<html lang="{LANG[lang]}" data-lang="{lang}"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#091538">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canon}">{alternatives(site, PATH)}
<meta property="og:type" content="website"><meta property="og:title" content="{title}">
<meta property="og:url" content="{canon}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{site}/art/lofi/coast.jpg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{site}/art/lofi/coast.jpg">
<link rel="icon" href="/icons/icon.svg">
<link rel="stylesheet" href="/css/lofi.css?v={REV}">
<script type="application/ld+json">{data}</script>
<script defer src="/js/locale.js"></script>
<script defer src="/js/rail-fx.js?v=2027010121"></script>
<script type="module" src="/js/lofi.js?v={REV}"></script>
</head><body>
<main>
<div id="land" aria-hidden="true"><img id="backdrop" alt="">
<canvas id="tide"></canvas><canvas id="rail3d"></canvas><div id="coach"><img alt=""></div><canvas id="near"></canvas></div>
<header class="ui">
<a class="home" href="{local(lang,'/')}" aria-label="{t('回出發大廳','Back to lobby','出発ロビーへ')}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg#train"/></svg><h1>{name}</h1></a>
<label class="choice scenes">
{icon('M2 19l7-12 4 7 3-5 6 10ZM14 5a2 2 0 1 1 4 0 2 2 0 1 1-4 0')}
<span id="viewName">{t('海灣暮色','Dusk Bay','夕暮れの海辺')}</span>{icon('m6 9 6 6 6-6','down')}
<select id="theme" aria-label="{t('切換風景','Choose scenery','風景を選ぶ')}">
<option value="bay">{t('海灣暮色','Dusk Bay','夕暮れの海辺')}</option>
<option value="valley">{t('夏日縱谷','Summer Valley','夏の田園')}</option>
<option value="snow">{t('雪夜山城','Snowy Village','雪の山里')}</option>
</select></label>
{switch(lang,PATH)}
<button id="screen" title="{full}" aria-label="{full}" aria-pressed="false">{icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5','playIcon')}{icon('M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5','pauseIcon')}</button>
</header>
<section class="clock">
<div id="date"></div><button id="watch" type="button" aria-expanded="false" aria-controls="nightTicket" title="{t('午夜班次','Midnight service','真夜中の列車')}"><time id="time">--:--</time></button>
<div class="forecast">
<label class="choice">{icon('M12 21C-7 5 13-3 18 6q5 6-6 15Zm3-11a3 3 0 1 1-6 0 3 3 0 1 1 6 0')}
<span id="station">{t('花蓮','Hualien','花蓮')}</span>{icon('m6 9 6 6 6-6','down')}
<select id="city" aria-label="{t('車站當地時間和氣溫預報','Station time and forecast','駅の時刻と気温予報')}">
<option value="hualien">{t('花蓮','Hualien','花蓮')}</option>
<option value="taipei">{t('台北','Taipei','台北')}</option>
<option value="kaohsiung">{t('高雄','Kaohsiung','高雄')}</option>
<option value="tokyo">{t('東京','Tokyo','東京')}</option>
<option value="kamakura">{t('鎌倉','Kamakura','鎌倉')}</option>
</select></label>
<span id="temp">—</span>
</div>
<a id="nightTicket" href="{local(lang,'/zero/')}" hidden>00:00 <b>{t('零號月台','Platform Zero','0 番線')}</b> ∞</a>
</section>
<section id="ytBox" hidden>
<div><strong>YouTube</strong><a id="ytOpen" target="_blank" rel="noopener noreferrer" hidden>{t('另開影片','Open video','動画を開く')}</a>
<button id="ytClose" aria-label="{t('關閉影片','Close player','閉じる')}">{icon('m6 6 12 12M18 6 6 18')}</button></div>
<div id="ytFrame" hidden></div>
<form id="ytForm"><input id="ytURL" type="text" autocomplete="off" inputmode="url" placeholder="{t('貼上 YouTube 連結','Paste a YouTube link','YouTube の URL を貼り付け')}" aria-label="YouTube URL"><button>{t('播放','Play','再生')}</button></form>
</section>
<p id="sceneryMsg" role="status"></p>
<p id="musicMsg" role="status"></p>
<footer>
<div class="ui toolbar">
<button id="play" aria-label="{t('播放','Play','再生')}" aria-pressed="false">{icon('M7 4v16l13-8z','playIcon')}{icon('M8 5v14m8-14v14','pauseIcon')}</button>
<label class="choice track"><small>LO-FI　/　YouTube</small><strong id="song">{t('站前午後','Station Lo-fi','駅前の午後')}</strong> {icon('m6 9 6 6 6-6','down')}
<select id="mix" aria-label="{t('選擇音樂','Choose music','音楽を選ぶ')}"><option value="city">{t('站前午後','Station Lo-fi','駅前の午後')}</option><option value="hills">{t('越過山稜','Over the Ridge','山稜を越えて')}</option><option value="coast">{t('海線末班','Coastal Night','海辺の終電')}</option><option value="youtube">YouTube</option></select></label>
<label id="volumeRow">{icon('M11 4 5 9H2v6h3l6 5zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12')}<input type="range" id="volume" min="0" max="100" value="42" aria-label="{t('音量','Volume','音量')}"></label>
<div class="right">
<label class="choice angles" hidden>
{icon('M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 10l6-4v12l-6-4')}
<span id="angleName">{t('自動運鏡','Auto camera','おまかせ')}</span>{icon('m6 9 6 6 6-6','down')}
<select id="camera" aria-label="{t('切換鏡位','Choose camera','カメラを選ぶ')}">
<option value="auto">{t('自動運鏡','Auto camera','おまかせ')}</option>
<option value="front">{t('車頭跟拍','Leading cab','先頭車')}</option>
<option value="rear">{t('車尾追景','Rear view','最後尾')}</option>
<option value="high">{t('高空俯瞰','From above','俯瞰')}</option>
<option value="wide">{t('沿線遠景','Panorama','沿線の風景')}</option>
</select></label>
<button id="awake" title="{awake}" aria-label="{awake}" aria-pressed="false" hidden>{icon('M5 3h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm7 14v4m-4 0h8M9 10h6m-3-3v6')}</button>
<button id="motion" aria-label="{pause}" title="{pause}" aria-pressed="false">{icon('M8 5v14m8-14v14','playIcon')}{icon('M7 5v14l12-7z','pauseIcon')}<span>{t('動畫','Scene','風景')}</span></button>
</div></div>
<div class="credits"><a class="ui" href="{local(lang,'/privacy/')}">{t('隱私權','Privacy','プライバシー')}</a>
<a href="https://www.met.no/" target="_blank" rel="noopener noreferrer">{t('氣溫預報','Forecast','気温予報')} · MET Norway</a>
<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
{brand('guide',lang)}</div>
</footer>
</main></body></html>
'''


def generate(root, site):
    links = alternatives(site,PATH).replace('<link ', '<xhtml:link ').replace('">','"/>')
    urls = ''
    for lang in LANG:
        loc = local(lang, PATH)
        write(Path(root)/loc.strip('/')/'index.html',page(lang,site))
        urls += f'\n  <url><loc>{site+loc}</loc><lastmod>2026-12-30</lastmod>{links}</url>'
    return urls


if __name__ == '__main__':
    generate(Path(__file__).resolve().parents[1], 'https://train.sectools.tw')
