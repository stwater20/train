"""Static, translated player-facing history. Only published entries belong here."""
from datetime import date
from html import escape
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from i18n import LANG, SUPPORT_SCRIPT, alternatives, compact, local, switch, write
from metro import brand

PATH = '/updates/'
REV = '2027010301'
TITLE = ('更新紀錄', 'Release notes', '更新履歴')
REPO = 'https://github.com/stwater20/train/releases/tag/'
ART = '/art/hualien.webp'
LEVELS = {
    'major': ('改版', 'Major release', '大型アップデート'),
    'minor': ('功能更新', 'Feature update', '機能追加'),
    'patch': ('修訂', 'Patch', '修正'),
}
AREAS = {
    'drive': ('列車駕駛', 'Driving', '列車運転'),
    'game': ('鐵道遊戲', 'Games', '鉄道ゲーム'),
    'live': ('即時地圖', 'Live map', '運行マップ'),
    'guide': ('鐵道導覽', 'Rail guides', '鉄道ガイド'),
    'site': ('網站功能', 'Website', 'サイト機能'),
    'fix': ('問題修正', 'Bug fixes', '不具合の修正'),
    'community': ('採納玩家建議', 'Player suggestions', 'プレイヤーの声から'),
}
GO = {
    '/hualien/': ('試開花東線', 'Drive the Hualien Line', '花東線を運転'),
    '/live/play/': ('進入模型桌', 'Model railway', '鉄道模型で遊ぶ'),
    '/n-gauge/': ('玩 N 規鐵道', 'Play N Gauge Railway', 'Nゲージ鉄道で遊ぶ'),
    '/bento/': ('找鐵路便當', 'Browse railway bento', '駅弁を探す'),
    '/bento/make/': ('自己配便當', 'Make a bento', '駅弁を作る'),
    '/stamps/': ('去集章', 'Collect stamps', 'スタンプを集める'),
    '/report/': ('回報問題', 'Report an issue', '不具合を報告'),
    '/live/': ('開啟地圖', 'Open map', '地図を見る'),
    '/status/': ('查看營運狀態', 'Check service status', '運行状況を見る'),
    '/': ('回出發大廳', 'Go to the lobby', '出発ロビーへ'),
}


def translated(value, lang):
    if isinstance(value, str):
        return value
    return value.get(lang) or value.get('zh') or value.get('en') or value.get('ja') or ''


def action(root, item, lang, n):
    """Only offer existing local destinations. Keep queries and in-page anchors."""
    href = translated(item.get('url') or '', lang)
    if not href or not href.startswith('/') or href.startswith('//') or '\\' in href:
        return ''
    target = urlsplit(href)
    path = target.path
    if '..' in path.split('/') or not path.endswith('/'):
        return ''
    # The model railway is intentionally shared by all three editions.
    if path != '/live/play/':
        href = local(lang, href)
    if path != PATH and not (root / urlsplit(href).path.strip('/') / 'index.html').is_file():
        return ''
    label = GO.get(path, ('前往查看', 'Explore', '詳しく見る'))[n]
    if path == '/' and target.query.startswith('badges='):
        label = ('打開成就冊', 'Open badge album', '実績帳を開く')[n]
    language = ''
    if path == '/live/play/' and lang != 'zh':
        language = ' hreflang="zh-Hant"'
        label += ('', ' (Chinese)', '（中国語）')[n]
    return f' <a class="go" href="{escape(href)}"{language}>{label}</a>'


def article(root, release, lang, n, latest):
    version = release['version']
    if not re.fullmatch(r'v[0-9]+\.[0-9]+\.[0-9]+', version):
        raise ValueError(f'Invalid release number {version!r}')
    day = date.fromisoformat(release['date'])
    title = escape(translated(release.get('title') or '', lang)) or version
    level = LEVELS[release['level']][n]
    groups = {}
    for item in release['items']:
        area = AREAS.get(item.get('area'), AREAS['site'])[n]
        text = escape(translated(item['text'], lang))
        groups.setdefault(area, []).append(f'<li>{text}{action(root, item, lang, n)}</li>')
    notes = ''.join(f'<section><h3>{area}</h3><ul>{"".join(items)}</ul></section>'
                    for area, items in groups.items())
    new = ('最近更新', 'Latest entry', '最新の記録')[n]
    flag = f'<strong>{new}</strong>' if latest else ''
    source = (f'<a class="source" href="{REPO}{version}">GitHub Release <span>{version}</span></a>'
              if release.get('githubRelease') is True else '')
    support = ''
    if latest:
        question = ('喜歡這次更新嗎？', 'Enjoying this update?', '今回のアップデートはいかがでしたか？')[n]
        label = ('小額贊助，支持後續開發', 'Support future updates', '少額の寄付で開発を応援する')[n]
        support = f"""<div data-support-invite="updates" hidden><span>{question}</span>
<a href="{local(lang, '/support/')}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 8h13v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM16 9h2a3.5 3.5 0 1 1 0 7h-2.8M7 5V2m5 3V2"/></svg>{label}</a></div>"""
    return f"""<article id="{version}" tabindex="-1">
<div class="marker"><a href="#{version}">{version}</a>{flag}</div>
<h2>{title}</h2>
<div class="meta"><time datetime="{day}">{day:%Y.%m.%d}</time><span>{level}</span></div>
{notes}
{source}{support}
</article>"""


def generate(root, site):
    root = Path(root)
    releases = json.loads((root / 'releases.json').read_text(encoding='utf8'))['releases']
    latest = releases[0]['version']
    updated = releases[0]['date']
    tags = alternatives(site, PATH)
    xhtml = tags.replace('<link', '<xhtml:link').replace('>', '/>')
    urls = []
    for n, lang in enumerate(LANG):
        def t(*values):
            return values[n]

        home = local(lang, '/')
        url = site + local(lang, PATH)
        name = t('列車駕駛模擬器', 'Train Simulator', '列車運転シミュレーター')
        title = TITLE[n]
        seo = f'{name} · {title}'
        desc = t('查看列車駕駛模擬器各版本的新路線、場景改動、功能與修正。從更新紀錄直接試開，或滑動比較台日鐵道的遊戲實拍。',
                 'Explore new routes, scenery, features and fixes in Train Simulator. Try a route from the release notes or compare in-game views across Taiwan and Japan.',
                 '列車運転シミュレーターの新路線、風景の変化、機能追加や修正をバージョンごとに紹介。気になる区間を運転したり、台日各地のゲーム画面を見比べたりできます。')
        articles = ''.join(article(root, r, lang, n, i == 0) for i, r in enumerate(releases))
        schema = compact({'@context': 'https://schema.org', '@graph': [
            {'@type': 'CollectionPage', 'url': url, 'name': seo, 'description': desc,
             'inLanguage': LANG[lang], 'dateModified': updated, 'image': site + ART,
             'mainEntity': {'@type': 'ItemList', 'itemListElement': [
                 {'@type': 'ListItem', 'position': i, 'url': url + '#' + r['version'],
                  'name': r['version'] + ' ' + translated(r.get('title') or '', lang)}
                 for i, r in enumerate(releases, 1)]}},
            {'@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': name, 'item': site + home},
                {'@type': 'ListItem', 'position': 2, 'name': title, 'item': url}]}]})
        urls.append(f'\n  <url><loc>{url}</loc><lastmod>{updated}</lastmod>{xhtml}</url>')
        write(root / local(lang, PATH).strip('/') / 'index.html', f"""<!doctype html>
<html lang="{LANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{seo} | SecTools.tw</title>
<meta name="description" content="{desc}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{tags}
<meta property="og:url" content="{url}"><meta property="og:title" content="{seo}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{site + ART}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg?v=2026122106"><link rel="stylesheet" href="/css/locale.css">
<script>(()=>{{let mode;try{{mode=localStorage.getItem('theme')||localStorage.getItem('live-theme')}}catch{{}}document.documentElement.dataset.theme=mode||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}})()</script>
<link rel="stylesheet" href="/css/release-page.css?v={REV}"><script defer src="/js/locale.js"></script><script defer src="/js/release-page.js?v={REV}"></script>
{SUPPORT_SCRIPT}
<script type="application/ld+json">{schema}</script></head><body>
<header><a href="{home}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{name}</a>
<button type="button" hidden aria-label="{t('深色模式','Dark mode','ダークモード')}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z"/></svg></button>
{switch(lang,PATH)}</header>
<main>
<div class="cover">
<img alt="" width="2172" height="724" fetchpriority="high" src="{ART}">
<div><span lang="en">RAIL JOURNAL</span><h1>{title}</h1>
<a href="#{latest}">{t('最近更新', 'Latest entry', '最新の記録')} <b>{updated}</b></a></div>
</div>
<div class="columns">
<div class="timeline">{articles}</div>
<aside>
<a class="feature" href="{local(lang,'/updates/scenery/')}">
<img src="/art/scenery/cover.jpg" loading="lazy" width="1100" height="660" alt="">
<span>{t('美術特輯','Scenery feature','風景特集')}</span>
<b>{t('車窗外的新風景','A new view from the train','車窓に広がる新しい景色')}</b>
{t('滑動比較台日沿線的遊戲實拍。','Slide between before and after shots from Taiwan and Japan.','台湾と日本の車窓をスライドで見比べよう。')}
</a>
<a class="feedback" href="{local(lang,'/report/')}">{t('回報問題與建議','Report an issue or suggest a change','不具合の報告・ご意見')}</a>
</aside>
</div>
</main>
<footer><a href="{home}">{t('回出發大廳','Back to the lobby','出発ロビーへ戻る')}</a>{brand('guide',lang)}</footer>
</body></html>""")
    return ''.join(urls)
