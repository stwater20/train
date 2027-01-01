"""Standalone, localized Forest Rails entry points and alternates."""
import json
from html import escape
from pathlib import Path
from metro import brand

EDITIONS = [
    ('zh-Hant', '', '森町鐵道', '鋪軌接客小遊戲', '在四季山城親手鋪設鐵軌與橋梁，規劃彎道、接上乘客，在限時內開到終點。16 關免費鐵道解謎，支援手機與電腦。', '回首頁', '正在載入地圖資料', '請啟用 JavaScript 後遊玩。'),
    ('en', '/en', 'Forest Rails', 'A railway puzzle game', 'Lay tracks and bridges, collect passengers and reach the terminus on time. Play 16 railway puzzles in four miniature landscapes on mobile or desktop.', 'Home', 'Loading map data', 'Please enable JavaScript to play.'),
    ('ja', '/ja', '森町鉄道', '線路をつなぐ鉄道パズル', '四季の町に線路と橋を敷き、お客さんを乗せて制限時間内に終点へ。スマホでもパソコンでも遊べる全16ステージの無料鉄道パズル。', 'ホームへ', '地図データを読み込み中', 'JavaScript を有効にしてください。'),
]


RECOVERY = {
    'zh-Hant': ('地圖載入失敗，請檢查網路連線。', '重新載入'),
    'en': ('Could not load the map. Check your connection.', 'Reload'),
    'ja': ('地図を読み込めません。通信環境をご確認ください。', '再読み込み'),
}

def generate(root, site):
    urls = ''
    alternatives = [(e[0], site + e[1] + '/track/') for e in EDITIONS] + [('x-default', site + '/track/')]
    links = ''.join(f'<link rel="alternate" hreflang="{hl}" href="{url}">' for hl, url in alternatives)
    options = ''.join(f'<option value="{e[1]}/track/" lang="{e[0]}">{label}</option>'
                      for e, label in zip(EDITIONS, ('繁中', 'English', '日本語')))
    for code, prefix, name, sub, info, home, loading, noscript in EDITIONS:
        failed, retry = RECOVERY[code]
        url = site + prefix + '/track/'
        title = escape(name + '｜' + sub + ' | SecTools.tw')
        path = Path(root) / prefix.strip('/') / 'track'
        path.mkdir(exist_ok=True, parents=True)
        schema = json.dumps({'@context':'https://schema.org','@graph':[{
            '@type':'VideoGame','name':name,'url':url,'description':info,'inLanguage':code,
            'image':site+'/og/track.jpg','genre':'Puzzle','gamePlatform':'Web browser',
            'isAccessibleForFree':True,
            'author':[{'@type':'Person','name':n} for n in ('陳勝舢','蔡宗霖')]
        }]}, ensure_ascii=False)
        html = f'''<!doctype html>
<html lang="{code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{info}">
<meta name="theme-color" content="#153e39">
<link rel="canonical" href="{url}">{links}
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:title" content="{title}"><meta property="og:description" content="{info}">
<meta property="og:url" content="{url}"><meta property="og:type" content="website">
<meta property="og:image" content="{site}/og/track.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg"><link rel="stylesheet" href="/track/game.css?v=2026123006">
<link rel="stylesheet" href="/track/scenery.css?v=2026123006">
<link rel="stylesheet" href="/track/music.css?v=2026123006">
<script type="application/ld+json">{schema}</script>
</head>
<body>
<header>
<a class="brand" href="{prefix}/" aria-label="{home}"><img src="/icons/icon.svg" width="38" height="38" alt=""><h1>{name}</h1></a>
<nav inert><button id="levels"></button><button id="music" aria-expanded="false" aria-controls="musicPanel" hidden></button><button id="sound"></button><button id="help"></button>
<select id="language" aria-label="Language">{options.replace('lang="'+code+'"','lang="'+code+'" selected')}</select></nav>
<section id="musicPanel" hidden></section>
</header>
<main>
<div id="loading" data-phase="read"><div class="arrival"><img src="/icons/rail-loader.svg" width="96" height="32" alt=""></div>
<strong id="destination">{name}</strong><span id="step" role="status" data-failed="{failed}">{loading}</span>
<div class="stops" aria-hidden="true"><i></i><i></i><i></i></div>
<a id="reload" href="" hidden>{retry}</a><noscript>{noscript}</noscript></div>
<div id="view" inert><div id="scene"></div><div id="markers"></div>
<div id="tools"><button id="undo"></button><button id="redo"></button><button id="clear"></button><button id="hint"></button></div>
<div id="toast" role="status" hidden></div></div>
<section id="ticket" inert aria-labelledby="title">
<div class="heading"><div><small id="chapter"></small><h2 id="title"></h2></div><button id="stars"></button></div>
<div id="stats"></div>
<div id="time"><div><b id="clock"></b><span id="timeLabel"></span></div><div class="meter"><i></i></div></div>
<p id="guide" role="status"></p>
<div class="actions"><button id="speed"></button><button id="go" class="primary"></button></div>
<footer>{brand("guide",code.split('-')[0])}<span>FOREST RAILS</span></footer>
</section>
</main>
<dialog id="modal" aria-labelledby="modalTitle"></dialog>
<noscript>{info}</noscript>
<script>
// A failed main script cannot render its own retry action.
const mapLoad = (() => {{
  const panel = document.getElementById('loading'), step = document.getElementById('step');
  const reload = document.getElementById('reload');
  const slow = setTimeout(() => {{ reload.hidden=false; }}, 8000);
  function fail() {{
    clearTimeout(slow);
    panel.dataset.phase='error';
    step.textContent=step.dataset.failed;
    reload.hidden=false;
  }}
  window.addEventListener('error', e => {{
    if(e.target instanceof HTMLScriptElement && e.target.hasAttribute('data-required')) fail();
  }}, true);
  return {{ fail, ready() {{clearTimeout(slow); panel.hidden=true; reload.hidden=true;}} }};
}})();
</script>
<script defer src="/js/rail-fx.js?v=2027010121"></script>
<script defer src="/track/vendor/three.r149.min.js"></script>
<script defer data-required src="/track/rules.js?v=2"></script>
<script defer src="/track/land.js?v=2027010121"></script>
<script defer src="/track/rail.js?v=2027010121"></script><script defer data-required src="/track/scene.js?v=2027010121"></script>
<script defer src="/track/zoom.js?v=2026123006"></script>
<script defer src="/track/music.js?v=2026123006"></script>
<script defer data-required src="/track/game.js?v=2027010121"></script>
</body></html>
'''
        (path / 'index.html').write_text(html, encoding='utf8')
        urls += f'\n  <url><loc>{url}</loc><lastmod>2026-12-30</lastmod>' + links.replace('<link ', '<xhtml:link ').replace('">','"/>') + '</url>'
    return urls
