"""Build Taiwan Rail Stamp Journey and the game link in the home lobby."""
import json
from html import escape
from pathlib import Path

from i18n import LANG, NATIVE, alternatives, local
from metro import brand
import stamp_guides


PATH = '/stamps/'
ART = '/stamps/photos/7350.webp'
VERSION = '2027010203'
NAME = {'zh': '台灣鐵道集章旅', 'en': 'Taiwan Rail Stamp Journey', 'ja': '台湾鉄道スタンプ旅'}
HOME = {'zh': '回首頁', 'en': 'Back to home', 'ja': 'ホームに戻る'}
COPY = {
    'zh': ('火車集章小遊戲', '搭上線上列車，走訪台鐵環島路線的 16 座車站。從新竹的鐘樓到福隆的便當，看實景照片、答對在地小問答，蓋下原創紀念章，保存自己的集章冊。',
           '搭火車環島答題，集齊 16 枚紀念章。', '出發', '請啟用 JavaScript 後遊玩。'),
    'en': ('Station quiz game', 'Visit 16 stations on a virtual train trip around Taiwan. Answer questions about local landmarks, collect original stamps and save your stamp book.',
           'Answer questions and collect 16 stamps.', 'Play', 'Please enable JavaScript to play.'),
    'ja': ('駅めぐりクイズ', 'オンラインで台湾鉄道の16駅をめぐるスタンプラリー。各地の名所にまつわるクイズに答えて、オリジナルスタンプを集めよう。スタンプ帳は保存できます。',
           'クイズに答えて全16駅のスタンプを集めよう。', '出発', 'JavaScript を有効にしてください。'),
}


def entry(lang):
    _, _, note, action, _ = COPY[lang]
    return f'''<a class="stamps-entry" href="{local(lang, PATH)}">
        <img src="/stamps/train.svg" width="288" height="288" alt="" loading="lazy" decoding="async">
        <span><strong>{NAME[lang]}</strong><small>{note}</small></span>
        <b>{action} <span aria-hidden="true">→</span></b></a>'''


def generate(root, site):
    body = (Path(root) / 'stamps/body.html').read_text(encoding='utf8')
    links = alternatives(site, PATH)
    stops = stamp_guides.stations(root)
    urls = ''
    for lang, code in LANG.items():
        label, info, _, _, noscript = COPY[lang]
        url = site + local(lang, PATH)
        title = escape(NAME[lang] + (' | ' if lang == 'en' else '｜') + label + ' | SecTools.tw')
        schema = json.dumps({'@context': 'https://schema.org', '@graph': [{
            '@type': 'VideoGame', 'name': NAME[lang], 'url': url, 'description': info,
            'inLanguage': code, 'image': site + ART, 'gamePlatform': 'Web browser',
            'isAccessibleForFree': True,
            'author': [{'@type': 'Person', 'name': n} for n in ('陳勝舢', '蔡宗霖')]
        }]}, ensure_ascii=False)
        options = ''.join(f'<option value="{local(key, PATH)}" lang="{LANG[key]}"'
                          + (' selected' if key == lang else '') + f'>{name}</option>'
                          for key, name in NATIVE.items())
        content = (body.replace('@@TITLE@@', NAME[lang]).replace('@@HOME@@', local(lang, '/'))
                   .replace('@@HOME_LABEL@@', HOME[lang])
                   .replace('@@CREDIT@@', brand('guide', lang)).replace('@@LANGUAGES@@', options))
        html = f'''<!doctype html>
<html lang="{code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{info}">
<link rel="canonical" href="{url}">{links}
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:title" content="{title}"><meta property="og:description" content="{info}">
<meta property="og:url" content="{url}"><meta property="og:type" content="website">
<meta property="og:image" content="{site}{ART}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg">
<link rel="preload" href="/stamps/coast.svg" as="image">
<link rel="stylesheet" href="/stamps/game.css?v={VERSION}">
<script type="application/ld+json">{schema}</script>
<script defer src="/stamps/photos/credits.js?v={VERSION}"></script>
<script defer src="/stamps/journey.js?v={VERSION}"></script>
<script defer src="/stamps/lessons.js?v={VERSION}"></script>
<script defer src="/stamps/seals.js?v={VERSION}"></script>
<script defer src="/stamps/map.js?v={VERSION}"></script>
<script defer src="/stamps/souvenir.js?v={VERSION}"></script>
<script defer src="/stamps/game.js?v={VERSION}"></script>
</head>
<body>
{content}<noscript>{noscript}</noscript>
{stamp_guides.directory(stops, lang)}
</body>
</html>
'''
        directory = Path(root) / local(lang, PATH).strip('/')
        directory.mkdir(parents=True, exist_ok=True)
        (directory / 'index.html').write_text(html, encoding='utf8')
        urls += stamp_guides.sitemap_entry(site, PATH, lang)
    return urls + stamp_guides.generate(root, site, NAME, VERSION, stops)
