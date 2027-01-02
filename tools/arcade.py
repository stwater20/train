"""A lightweight, shareable entrance for each game. The games keep their original URLs."""
from html import escape
from pathlib import Path
import re
from arcade_scenes import SCENES, FEATURES
from arcade_rides import RIDE_COPY
from arcade_leisure import LEISURE_COPY
from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand

NAME = ('鐵道遊樂室', 'Railway Arcade', '鉄道の遊び場')
REV = '2027010411'
COPY = {**RIDE_COPY, **LEISURE_COPY}
# Internal ID, URL slug, game endpoint, titles, collection, nearby stops.
GAMES = {
    'model': ('n-gauge','/n-gauge/#model',
              ('N 規鐵道','N Gauge Railway','Nゲージ鉄道'),'together',('track','models','roam')),
    'roam': ('roam','/live/play/#roam',
             ('鐵道漫遊','Railway Roam','鉄道漫遊'),'together',('model','stamps','lofi')),
    'track': ('track','/track/',
              ('森町鐵道','Forest Rails','森町鉄道'),'challenge',('dispatch','model','bento')),
    'dispatch': ('dispatch','/dispatch/',
                 ('夜班調度室','Night Dispatch','夜の運行指令室'),'challenge',('zero','track','lofi')),
    'lofi': ('lofi','/lofi/',
             ('鐵道放映室','Railway Lo-fi','鉄道シアター'),'slow',('stamps','bento','roam')),
    'zero': ('zero','/hualien/?zero=1',
             ('零號列車','Train Zero','零号列車'),'challenge',('dispatch','roam','track')),
    'bento': ('bento','/bento/make/',
              ('鐵路便當','Railway Bento','鉄道弁当'),'slow',('stamps','lofi','track')),
    'models': ('models','/trains/models/',
               ('列車模型館','Model Train Gallery','鉄道模型館'),'slow',('model','zero','lofi')),
    'stamps': ('stamps','/stamps/',
               ('台灣鐵道集章旅','Taiwan Rail Stamp Journey','台湾鉄道スタンプ旅'),'slow',('bento','roam','models')),
}
GROUPS = {
    'all': ('全部','All','すべて'),
    'together': ('和朋友玩','Multiplayer','みんなで'),
    'challenge': ('挑戰關卡','Challenges','チャレンジ'),
    'slow': ('放鬆一下','Unwind','のんびり'),
}
EXTRAS = {
    'model': [('/n-gauge/#precision',('精密鋪軌','Precision','精密レール')),('/n-gauge/#yard',('禾風調車場','Yard puzzle','入換パズル')),('/n-gauge/',('模型開場','Opening','オープニング'))],
    'zero': [('/hualien/?zero=1&endless=1',('無盡模式','Endless mode','エンドレス')),('/zero/',('倍率攻略','Speed guide','倍率ガイド'))],
    'lofi': [('/lofi/?scene=snow',('從雪山開始','Start in the snow','雪山から始める'))],
    'stamps': [('/stamps/?start=3360',('從彰化出發','Start in Changhua','彰化から出発'))],
    'bento': [('/bento/',('看便當圖鑑','Bento guide','駅弁図鑑を見る'))],
    'models': [('/trains/models/?view=hd&light=moon',('月光下賞車','By moonlight','月明かりで見る'))],
}
LAUNCH = {
    'track': ('開始鋪軌','Lay track','線路を敷く'),
    'dispatch': ('開始調度','Start shift','勤務開始'),
    'zero': ('駕駛零號列車','Drive Train Zero','零号列車を運転'),
    'model': ('進入模型桌','Open model table','模型を走らせる'),
    'roam': ('前往月台','Go to the platform','ホームへ向かう'),
    'lofi': ('開始放映','Start watching','上映する'),
    'models': ('進入模型館','Open gallery','模型館へ'),
    'bento': ('自己做便當','Pack a bento','駅弁を作る'),
    'stamps': ('出發集章','Start collecting','スタンプを集める'),
}
ICONS = {
    'play': '<path d="M6 3.9a1 1 0 0 1 1.5-.9l13 8a1.1 1.1 0 0 1 0 2l-13 8A1 1 0 0 1 6 20Z" fill="currentColor" stroke="none"/>',
    'share': '<path d="M12 15V2m-4 4 4-4 4 4M6 10H3v11h18V10h-3"/>',
    'grid': '<path d="M3 3h7v7H3zm0 11h7v7H3zM14 3h7v7h-7zm0 11h7v7h-7z"/>',
    'hint': '<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zm1 4h4M9 9l3 3 3-3m-3 3v5"/>',
    'book': '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
    'zoom': '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
    'prev': '<path d="m15 5-7 7 7 7"/>',
    'next': '<path d="m9 5 7 7-7 7"/>',
    'close': '<path d="M5 5l14 14M19 5 5 19"/>',
}


def icon(key):
    return ('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" '
            'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'
            + ICONS[key] + '</svg>')


def path_for(key):
    return '/games/' + (GAMES[key][0]+'/' if key else '')


def paths():
    return [path_for(key) for key in [None, *GAMES]]


def page(lang, key, site):
    n = list(LANG).index(lang)
    def t(zh,en,ja): return (zh,en,ja)[n]
    def url(path): return local(lang,path)
    def entrance(k): return url(path_for(k))
    def game_url(k): return GAMES[k][1] if k=='roam' else url(GAMES[k][1])
    def number(k): return f'{list(GAMES).index(k)+1:02}'
    def title(k): return GAMES[k][2][n]
    def display_title(k):
        # Preserve the two phrases of long names on narrow cards.
        name = escape(title(k))
        if k == 'stamps' and lang != 'en':
            return name[:4] + '<wbr>' + name[4:]
        if k == 'dispatch' and lang == 'ja':
            return name.replace('指令室', '<wbr>指令室')
        return name

    def prose(text):
        # Do not split a short control name or a time interval between lines.
        unit = r'「[^」]{1,11}」|[0-9]+ ?[秒分]'
        if lang == 'zh':
            unit += r'|岔路|調度|月台|駕駛室|車廂|鐵軌|列車|模型桌|池上|鐵道|便當|明信片|極光|流星雨|車頭|車站|鋪軌|終點|滷蛋|彰化|猴硐|花蓮|豐田|火車頭|集章冊'
        if lang == 'ja':
            unit += r'|車窓|友だち|花蓮|豊田|池上|彰化|猴硐|列車|運転席|車両|線路|模型|駅弁|スタンプ|オーロラ'
        if lang == 'en':  # Some games still show Traditional Chinese controls.
            unit += r'|[\u4e00-\u9fff]+(?: · [\u4e00-\u9fff]+)?'
        return re.sub(unit, r'<span class="unit">\g<0></span>', escape(text))

    hall = NAME[n]
    home = t('列車駕駛模擬器','Train Simulator','電車運転シミュレーター')
    path = path_for(key)
    canonical = site + url(path)
    name = title(key) if key else hall
    if key:
        desc = COPY[key]['intro'][n]
        seo = name + '｜' + COPY[key]['tag'][n] + t('玩法與遊戲入口',' · How to play','の遊び方') + ' · ' + hall
        poster = SCENES[key][0][0]
    else:
        desc = t('一張模型桌、六個夜班、十六枚車站紀念章。從鋪軌解謎到多人鐵道漫遊，九款鐵道遊戲和體驗，打開瀏覽器就能玩。',
                 'Explore nine browser games and railway experiences. Build a layout with friends, dispatch night trains or collect station stamps around Taiwan.',
                 '友だちと広げる鉄道模型、夜の運行指令、台湾一周スタンプ旅。ブラウザですぐ遊べる九つの鉄道ゲームと体験を集めました。')
        seo = t('鐵道遊樂室｜九款免費火車遊戲與鐵道體驗','Railway Arcade | Nine free train games and activities','鉄道の遊び場｜無料の鉄道ゲームと体験9選')
        featured, shot = FEATURES['all']
        poster = SCENES[featured][shot][0]

    def start(k,small=False):
        label = (t('開始','Play','開始') if small else LAUNCH[k][n])
        chinese = ' hreflang="zh-Hant"' if k=='roam' else ''
        return (f'<a class="launch" href="{escape(game_url(k))}"{chinese} aria-label="{label} · {title(k)}">'
                f'{icon("play")}{label}</a>')

    def thumbnail(k):
        return f'<img alt="" loading="lazy" decoding="async" width="640" height="360" src="{SCENES[k][0][0]}">'

    def reel(k):
        label = t('遊戲畫面','Game screenshots','ゲーム画面')
        expand = t('放大遊戲畫面','Enlarge screenshot','ゲーム画面を拡大')
        failed = t('圖片讀取失敗，請點選縮圖重試。','Image unavailable. Select it again to retry.','読み込めません。もう一度画像を選んでください。')
        first = SCENES[k][0]
        options = ''.join(f'<a href="{src}" data-effect="{fx}" aria-current="{str(i==0).lower()}">'
                          f'<img src="{src}" alt="" fetchpriority="low" width="112" height="68"><span>{text[n]}</span></a>'
                          for i,(src,fx,*text) in enumerate(SCENES[k]))
        return f"""<div class="picture" role="group" aria-label="{label}">
  <a class="screen" href="{first[0]}" aria-label="{expand}">
    <img fetchpriority="high" alt="{first[n+2]}" src="{first[0]}" draggable="false">
    <span class="effect" data-fx="{first[1]}" aria-hidden="true"></span>
    <span class="expand">{icon('zoom')}</span>
  </a>
  <div class="frames">{options}</div>
  <div class="problem" role="status" data-failed="{failed}"></div>
  <dialog class="viewer" aria-label="{label}">
    <img alt="" draggable="false">
    <div><button data-delta="-1" aria-label="{t('上一張','Previous','前の画像')}">{icon('prev')}</button>
    <output aria-live="polite"></output>
    <button data-delta="1" aria-label="{t('下一張','Next','次の画像')}">{icon('next')}</button>
    <button class="close" autofocus aria-label="{t('關閉','Close','閉じる')}">{icon('close')}</button></div>
  </dialog>
</div>"""

    def feature(mode):
        k, i = FEATURES[mode]
        src, fx, *_ = SCENES[k][i]
        return (f'data-shot="{src}" data-fx="{fx}" data-link="{entrance(k)}" '
                f'data-title="{escape(title(k))}"')

    def card(k):
        code, _, _, category, _ = GAMES[k]
        tag = COPY[k]['tag'][n]
        if category=='together' and n:
            if k == 'roam':
                tag = t('', 'Hide-and-seek', 'かくれんぼ')
            tag += t('', ' (Chinese)', '（中国語版）')
        return f"""<article class="{code}" data-category="{category}">
<div class="photo">{thumbnail(k)}</div>
<div class="caption"><a class="cover" href="{entrance(k)}"><span>{tag}</span><h2>{display_title(k)}</h2></a>
{start(k,True)}</div></article>"""

    def plate(k):
        return f'<span class="plate" aria-hidden="true"><b>R</b>{number(k)}</span>'

    if key:
        row = COPY[key]
        extras = ''.join(f'<a href="{escape(url(link))}">{label[n]}</a>' for link,label in EXTRAS.get(key,()))
        if key in ('model','roam') and n:
            extras += '<span>'+t('', 'Traditional Chinese controls', 'ゲーム本編は繁体字中国語です')+'</span>'
        steps = ''.join(f'<li><h3>{escape(label[n])}</h3><p>{prose(note[n])}</p></li>' for label,note in row['steps'])
        related = ''.join(f'<a class="{GAMES[x][0]}" href="{entrance(x)}">{thumbnail(x)}<span>{display_title(x)}</span></a>'
                          for x in GAMES[key][4])
        body = f"""<section class="pass">
{reel(key)}
<div class="message">
  <div class="kind">{plate(key)}{row['tag'][n]}</div>
  <h1>{display_title(key)}</h1><p>{prose(desc)}</p>
  <div class="actions">{start(key)}
    <button hidden data-share aria-label="{t('分享遊戲首頁','Share game page','紹介ページを共有')}">{icon('share')}<span>{t('分享','Share','共有')}</span></button>
  </div>
  <div class="other">{extras}</div>
</div></section>
<section class="directions">
<h2>{icon('book')}{t('怎麼玩','How to play','遊び方')}</h2>
<ol class="steps">{steps}</ol>
<div class="tip">{icon('hint')}<p><strong>{t('小技巧','A tip','ヒント')}</strong> {prose(row['tip'][n])}</p></div>
</section>
<section class="next"><h2>{t('下一站','Up next','次の駅')}</h2><div>{related}</div></section>"""
        data = {'@type':'WebPage','mainEntity':{
            '@type':'VideoGame' if key not in ('models','lofi') else 'WebApplication',
            'name':name,'url':site+game_url(key),'isAccessibleForFree':True,
            'inLanguage':'zh-Hant' if key in ('model','roam') else LANG[lang],
            'image':site+poster,'description':desc}}
    else:
        buttons = ''.join(f'<button data-mode="{mode}" {feature(mode)} aria-pressed="{str(mode=="all").lower()}">{label[n]}</button>'
                          for mode,label in GROUPS.items())
        body = f"""<section class="arcade-banner">
<div class="scene" aria-hidden="true"><img fetchpriority="high" src="{poster}" alt="">
<span class="effect" data-fx="{SCENES[featured][shot][1]}"></span></div>
<a class="featured" href="{entrance(featured)}">{icon('play')}<span>{title(featured)}</span></a>
<div class="invitation"><h1>{hall}</h1><p>{t('今天想開車、鋪軌，還是坐在窗邊看海？','Drive a train, lay the tracks or watch the sea go by.','運転する？ 線路を敷く？ それとも車窓を楽しむ？')}</p></div></section>
<div class="filters" hidden role="group" aria-label="{t('依玩法挑選','Filter by activity','遊び方で選ぶ')}">{buttons}</div>
<div class="collection">{''.join(card(x) for x in GAMES)}</div>"""
        data = {'@type':'CollectionPage','mainEntity':{'@type':'ItemList','numberOfItems':len(GAMES),
                'itemListElement':[{'@type':'ListItem','position':i,'url':site+entrance(x),'name':title(x)}
                                   for i,x in enumerate(GAMES,1)]}}

    crumbs = [(home,url('/')),(hall,entrance(None))]
    if key:
        crumbs.append((name,url(path)))
    data.update({'url':canonical,'name':name,'inLanguage':LANG[lang],'description':desc,'image':site+poster})
    schema = compact({'@context':'https://schema.org','@graph':[data,{'@type':'BreadcrumbList','itemListElement':[
        {'@type':'ListItem','name':label,'position':i,'item':site+dest} for i,(label,dest) in enumerate(crumbs,1)]}]})
    back = f'<a class="all" href="{entrance(None)}">{icon("grid")}{hall}</a>' if key else ''
    about = t('關於遊戲','About','ゲーム紹介')
    studio = brand('guide',lang)
    credit = t(f'由 {studio} 設計與維護', f'Designed and maintained by {studio}', f'設計・運営 {studio}')
    return f"""<!doctype html>
<html lang="{LANG[lang]}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{escape(seo)} | SecTools.tw</title>
<meta name="description" content="{escape(desc)}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canonical}">{alternatives(site,path)}
<meta property="og:type" content="website"><meta property="og:title" content="{escape(seo)}">
<meta property="og:url" content="{canonical}"><meta property="og:description" content="{escape(desc)}">
<meta property="og:image" content="{site}{poster}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg"><link rel="stylesheet" href="/css/locale.css">
<link rel="stylesheet" href="/css/arcade.css?v={REV}">
<script>try{{document.documentElement.dataset.theme=localStorage.getItem('theme')||''}}catch{{}}</script>
<script defer src="/js/locale.js"></script><script defer src="/js/arcade.js?v={REV}"></script>
<script defer src="/js/site-version.js?v=2027010301"></script>
<script type="application/ld+json">{schema}</script></head>
<body class="{GAMES[key][0] if key else 'hub'}">
<header><nav><a class="brand" href="{url('/')}"><svg viewBox="0 0 64 60" width="37" height="36" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{home}</a>
{back}{switch(lang,path)}</nav></header>
<main>{body}</main>
<footer><a href="{url('/')}">{t('回出發大廳','Back to the lobby','出発ロビーへ')}</a><a href="{url('/about/')}">{about}</a>
<div>{credit} <a data-site-version href="https://github.com/stwater20/train/tags">{t('版本紀錄','Versions','バージョン')}</a></div></footer>
<div class="notice" role="status"></div>
<dialog class="share-link" aria-label="{t('分享連結','Share link','共有リンク')}"><button aria-label="{t('關閉','Close','閉じる')}">{icon('close')}</button>
<label>{t('複製連結','Copy link','リンクをコピー')}<input readonly type="url" value="{canonical}"></label></dialog>
</body></html>"""


def generate(root,site):
    urls = ''
    for key in [None,*GAMES]:
        path = path_for(key)
        alt = ''.join(f'<xhtml:link rel="alternate" hreflang="{code}" href="{site+href}"/>'
                      for code,href in [(LANG[l],local(l,path)) for l in LANG]+[('x-default',path)])
        for lang in LANG:
            current = local(lang,path)
            write(Path(root)/current.strip('/')/'index.html', page(lang,key,site))
            urls += f'\n  <url><loc>{site+current}</loc>{alt}</url>'
    return urls
