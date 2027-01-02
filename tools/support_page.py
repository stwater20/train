"""A short thank-you from the simulator team, before the shared SecTools.tw page."""
from pathlib import Path

from i18n import LANG, SUPPORT_SCRIPT, alternatives, compact, local, switch, write
from metro import brand

PATH = '/support/'
ART = '/art/hualien.webp'
REV = '2027010202'
DESTINATIONS = {
    'zh': 'https://sectools.tw/support',
    'en': 'https://sectools.tw/en/support',
    'ja': 'https://sectools.tw/support/ja',
}


def generate(root, site):
    tags = alternatives(site, PATH)
    xhtml = tags.replace('<link ', '<xhtml:link ').replace('>', '/>')
    urls = []
    for n, lang in enumerate(LANG):
        def t(*values):
            return values[n]

        home = local(lang, '/')
        path = local(lang, PATH)
        url = site + path
        name = t('列車駕駛模擬器', 'Train Simulator', '列車運転シミュレーター')
        title = t('小額贊助', 'Support the simulator', '少額で応援')
        heading = t('謝謝你搭上這班車', 'Thanks for riding with us', 'ご乗車ありがとうございます')
        desc = t('小額贊助能幫助我們維護列車駕駛模擬器、開發新路線。遊戲免費開放，分享給朋友也是一份支持。',
                 'Help us maintain Train Simulator and build new routes. The game is free to play, and sharing it with friends helps too.',
                 '列車運転シミュレーターの運営と新路線の開発を応援できます。ゲームは無料です。お友だちへのご紹介も励みになります。')
        message = t('從花東縱谷的稻田到平溪線的老街，很高興能和你分享這些風景。你的贊助能幫我們維護網站、開發新路線。',
                    'From the rice fields of eastern Taiwan to the old streets along the Pingxi Line, we love sharing these views with you. Your donation helps us maintain the site and build new routes.',
                    '花東縦谷の田んぼや平渓線沿いの古い街並み。そんな車窓の風景を皆さんにお届けできてうれしいです。ご支援はサイトの運営や新路線の開発に役立ちます。')
        note = t('遊戲免費開放。分享給朋友，也是一份支持。', 'The game is free to play. Sharing it with friends helps too.',
                 'ゲームは無料です。お友だちへのご紹介も励みになります。')
        copy = t('複製遊戲連結', 'Copy game link', 'ゲームのリンクをコピー')
        copied = t('已複製遊戲連結', 'Game link copied', 'リンクをコピーしました')
        play = t('播放插畫動畫', 'Play animation', 'アニメーションを再生')
        pause = t('暫停插畫動畫', 'Pause animation', 'アニメーションを一時停止')
        schema = compact({'@context': 'https://schema.org', '@graph': [
            {'@type': 'WebPage', 'name': title, 'url': url, 'inLanguage': LANG[lang],
             'description': desc, 'image': site + ART,
             'isPartOf': {'@type': 'WebSite', 'name': name, 'url': site + home}},
            {'@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': name, 'item': site + home},
                {'@type': 'ListItem', 'position': 2, 'name': title, 'item': url}]}]})
        urls.append(f'\n  <url><loc>{url}</loc>{xhtml}</url>')
        write(Path(root) / path.strip('/') / 'index.html', f"""<!doctype html>
<html lang="{LANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · {name} | SecTools.tw</title>
<meta name="description" content="{desc}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{tags}
<meta property="og:url" content="{url}"><meta property="og:title" content="{title} · {name}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{site + ART}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg?v=2026122106"><link rel="stylesheet" href="/css/locale.css">
<script>(()=>{{let mode;try{{mode=localStorage.getItem('theme')||localStorage.getItem('live-theme')}}catch{{}}document.documentElement.dataset.theme=mode||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}})()</script>
<link rel="stylesheet" href="/css/support-page.css?v={REV}">
<script defer src="/js/locale.js"></script>{SUPPORT_SCRIPT}
<script defer src="/js/support-page.js?v={REV}"></script>
<script type="application/ld+json">{schema}</script></head><body>
<header>
<a href="{home}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{name}</a>
{switch(lang, PATH)}
</header>
<main>
<div class="scene">
<img class="valley" src="/art/lofi/valley.webp" width="1672" height="941" alt="{t('花東線列車駛過山腳下的稻田', 'A train passes rice fields in the East Rift Valley', '花東縦谷の田園を走る列車')}" fetchpriority="high">
<img class="balloon" src="/art/support-balloon.svg" alt="">
<div class="train"><img src="/art/lofi/green.webp" width="2172" height="724" alt=""></div>
<button type="button" id="motion" hidden data-play="{play}" data-pause="{pause}">
<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l14-8z"/><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>
</button>
</div>
<div class="ticket">
<div class="letter">
<p class="label">{title}</p>
<h1>{heading}</h1>
<p>{message}</p>
</div>
<div class="actions">
<a class="donate" href="{DESTINATIONS[lang]}">{t('前往 SecTools.tw 贊助', 'Donate on SecTools.tw', 'SecTools.tw で支援する')}
<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11"/></svg></a>
<p>{note}</p>
<button type="button" id="copy" hidden data-copied="{copied}">
<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/></svg>
<span role="status">{copy}</span></button>
<input type="text" readonly hidden aria-label="{copy}" value="{site + home}">
</div>
</div>
</main>
<footer>
<a href="{home}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4l7-7M4 12l7 7"/></svg>{t('回出發大廳', 'Back to the lobby', '出発ロビーへ戻る')}</a>
<a href="{local(lang, '/updates/')}">{t('更新紀錄', 'Release notes', '更新履歴')}</a>
{brand('guide', lang)}
</footer>
</body></html>""")
    return ''.join(urls)
