"""Localised bento workshop. The IDs form part of share URLs; keep them stable."""
from html import escape
from pathlib import Path

from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand
from bento_seo import breadcrumbs

PATH = '/bento/make/'
VERSION = '2027010205'
MENU = {
    'box': [
        ('wood', '懷舊木盒', 'Cedar box', '木の弁当箱'),
        ('steel', '復古鐵盒', 'Round tin', '丸いアルミ弁当箱'),
        ('red', '朱紅八角盒', 'Vermilion octagon', '朱の八角重'),
        ('green', '松綠橢圓盒', 'Pine green oval', '松葉色の小判型')],
    'rice': [
        ('white', '芝麻白飯', 'Sesame rice', 'ごま塩ごはん'),
        ('purple', '紫米飯', 'Purple rice', '黒米ごはん'),
        ('fried', '黃金蛋炒飯', 'Egg fried rice', '卵チャーハン'),
        ('sticky', '香菇油飯', 'Mushroom sticky rice', 'しいたけおこわ')],
    'main': [
        ('pork', '古早味排骨', 'Pork chop', '台湾風排骨'),
        ('chicken', '照燒雞腿', 'Teriyaki chicken', '鶏の照り焼き'),
        ('salmon', '鹽烤鮭魚', 'Grilled salmon', '鮭の塩焼き'),
        ('prawns', '酥炸雙蝦', 'Fried prawns', '海老フライ'),
        ('eel', '蒲燒鰻魚', 'Grilled eel', 'うなぎ蒲焼'),
        ('tofu', '醬燒豆腐', 'Glazed tofu', '豆腐の照り焼き')],
    'side': [
        ('egg', '滷蛋', 'Soy egg', '煮卵'),
        ('broccoli', '花椰菜', 'Broccoli', 'ブロッコリー'),
        ('omelet', '玉子燒', 'Rolled egg', '卵焼き'),
        ('greens', '青江菜', 'Bok choy', 'チンゲン菜'),
        ('shiitake', '滷香菇', 'Shiitake', 'しいたけ煮'),
        ('corn', '甜玉米', 'Sweet corn', 'コーン'),
        ('pickle', '醃蘿蔔', 'Radish pickles', '大根の漬物'),
        ('sausage', '台式香腸', 'Sausage', '台湾ソーセージ'),
        ('curd', '滷豆干', 'Dried tofu', '豆干の煮物')]
}

ICONS = {
    'back':'M20 12H4m6-6-6 6 6 6',
    'random':'M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-3M14 9q2-3 5-3h2m-3-3 3 3-3 3',
    'undo':'M3 10h10a7 7 0 0 1 7 7v2M8 5l-5 5 5 5',
    'restart':'M3 4v6h6M3 10a9 9 0 1 1 2 8',
    'up':'M12 20V4m-6 6 6-6 6 6',
    'share':'M12 15V3m-5 5 5-5 5 5M5 11H3v10h18V11h-2',
    'close':'M5 5l14 14M19 5 5 19',
    'download':'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    'next':'M4 12h16m-6-6 6 6-6 6'
}


def icon(name):
    return f'<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="{ICONS[name]}"/></svg>'


EXAMPLES = (
    ('wood', 'white', 'pork', 'greens', 'egg', 'curd'),
    ('steel', 'sticky', 'chicken', 'broccoli', 'egg', 'pickle'),
    ('red', 'purple', 'salmon', 'omelet', 'shiitake', 'greens'),
)


def examples(t, url):
    labels = {key: t(*names) for rows in MENU.values() for key, *names in rows}
    choices = []
    for recipe in EXAMPLES:
        box, rice, main, *sides = recipe
        title = labels[main] + t('便當', ' bento', '弁当')
        foods = t('、<wbr>', ', ', '、<wbr>').join(labels[k] for k in (rice, *sides))
        alt = t(f'{labels[box]}裡的{title}', f'{title} in a {labels[box].lower()}',
                f'{labels[box]}に詰めた{title}')
        link = url(PATH + '#v1.' + '.'.join(recipe))
        choices.append(f'''<a class="example-bento" href="{link}">
<img src="/art/bento-maker/{main}.webp" width="600" height="407" loading="lazy" decoding="async" alt="{alt}">
<div><h3>{title}</h3><p>{foods}</p><span>{t('用這盒換菜','Remix this bento','この駅弁をアレンジ')} →</span></div></a>''')
    return f'''<section class="examples" aria-labelledby="examples-title">
<h2 id="examples-title">{t('三種鐵路便當配法','Three bento ideas to try','駅弁の盛り付け例')}</h2>
<p>{t('挑一盒當起點，換掉不愛吃的菜。想找回剛才做的便當，按「復原」就好。','Start with a sample and swap any dish. Choose Undo to bring back the bento you were making.','好きな一箱を選んで、おかずを入れ替えましょう。「戻す」で直前のお弁当に戻れます。')}</p>
<div class="example-list">{''.join(choices)}</div></section>
<section class="maker-notes"><h2>{t('怎麼玩便當小遊戲？','How to play','駅弁作りの遊び方')}</h2>
<div><h3>{t('從空盒開始','Start with an empty box','空の弁当箱から')}</h3>
<p>{t('選好便當盒，先鋪飯，再放一道主菜。配菜最多三樣，點第四樣會換掉最早放的那一道。再點一次選好的菜就能取下。','Pick a box, spread the rice and add a main. Tap a side again to remove it. Once you have three, a fourth replaces the first.','弁当箱を選び、ごはんを敷いて主菜をのせます。おかずは3品まで。4品目を選ぶと最初の1品と入れ替わります。選んだおかずはもう一度押すと外せます。')}</p></div>
<div><h3>{t('把同一盒傳給朋友','Share a bento with a friend','友だちに送るには')}</h3>
<p class="share-help">{t('選好主菜就能按「分享我的便當」。下載圖片可以留一張鐵道明信片，複製連結則能讓朋友接著換菜。朋友改好再分享，原連結仍會保留你的配法。','After choosing a main, select Share my bento. Save a postcard or copy the link so a friend can swap dishes. Your original link keeps your choices.','主菜を選んだら「駅弁をシェア」を押します。絵はがきを保存したり、リンクを送って友だちにおかずを選び直してもらったりできます。元のリンクの中身は変わりません。')}</p></div>
<div><h3>{t('想在車站買便當？','Buying lunch at the station?','駅でお弁当を買うなら')}</h3>
<p>{t('上面是遊戲配方。出發前可以查','These are game creations. Before you travel, check','上の3品はゲームの作例です。旅行の前に')}
<a href="{url('/taiwan-bento/')}">{t('台鐵便當門市與取餐時間','Taiwan Railway pickup locations and hours','台湾の売り場と受取時間')}</a>{t('，或按車站找',' or look up','や')}
<a href="{url('/japan-bento/stations/')}">{t('日本駅弁販售地點','Japanese ekiben by station','日本の駅別の売り場')}</a>{t('。','.','をご確認ください。')}</p></div></section>'''


def page(lang, site):
    idx = list(LANG).index(lang)
    def t(*items):
        return items[idx]

    def url(path):
        return escape(local(lang, path))

    heading = t('自己做鐵路便當', 'Make a railway bento', '自分だけの駅弁作り')
    title = t('自己做鐵路便當｜免費線上便當小遊戲，選菜、裝盒、分享', 'Railway Bento Maker | Free online lunch box game', '自分だけの駅弁作り｜無料のお弁当ゲーム')
    desc = t('從空盒開始做排骨、雞腿或鮭魚便當。挑盒型、鋪飯、選主菜和最多三樣配菜，下載鐵道明信片，或把配方連結傳給朋友一起換菜。',
             'Pack a pork chop, chicken or salmon bento in your browser. Choose rice and up to three sides, save a railway postcard or send friends a link to remix your lunch.',
             '空の弁当箱にごはんを敷いて、排骨や照り焼きチキン、鮭におかずを3品まで。完成した駅弁は絵はがきに保存でき、友だちにリンクを送ってアレンジも楽しめます。')
    canonical = site + local(lang, PATH)
    image = site + '/art/bento-maker/poster.jpg'
    data = compact({'@context':'https://schema.org', '@graph':[
        {'@type':'WebApplication','applicationCategory':'GameApplication','operatingSystem':'Any','isAccessibleForFree':True,
         'screenshot':[site+'/art/bento-maker/'+r[2]+'.webp' for r in EXAMPLES],
         'image':image,'name':heading,'url':canonical,'description':desc,'inLanguage':LANG[lang]}]})
    tabs = []
    groups = []
    names = [t('便當盒','Box','弁当箱'), t('主食','Rice','ごはん'), t('主菜','Main','主菜'), t('配菜','Sides','おかず')]
    hints = [t('選一只便當盒','Choose a box','弁当箱を選ぶ'),
             t('鋪上喜歡的飯','Pick your rice','ごはんを選ぶ'),
             t('選一道主菜','Choose a main','主菜を選ぶ'),
             t('點選增減，第四樣會換掉第一樣','Tap to add or remove. A fourth replaces the first.','再タップで外せます。4品目は最初の1品と交代')]
    for i, (group, rows) in enumerate(MENU.items()):
        tabs.append(f'<button data-tab="{group}" aria-controls="pick-{group}" aria-pressed="{str(i==0).lower()}">{names[i]}</button>')
        choices = ''.join(f'<button data-id="{key}" aria-pressed="false"><canvas width="300" height="186" aria-hidden="true"></canvas><span>{t(*labels)}</span></button>'
                          for key, *labels in rows)
        badge = '<span id="slots"></span>' if group=='side' else ''
        hidden = ' hidden' if i else ''
        groups.append(f'<section id="pick-{group}" data-group="{group}"{hidden}><h2>{hints[i]}{badge}</h2><div class="choices">{choices}</div></section>')
    return f'''<!doctype html>
<html lang="{LANG[lang]}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} | SecTools.tw</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canonical}">{alternatives(site, PATH)}
<meta property="og:type" content="website"><meta property="og:title" content="{title}">
<meta property="og:url" content="{canonical}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{image}">
<meta property="og:image:alt" content="{t('木盒排骨便當和海岸列車插畫','A pork chop bento and a coastal train','木箱の排骨弁当と海沿いを走る列車')}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{image}">
<link rel="icon" href="/art/tw-bento/box.svg">
<link rel="stylesheet" href="/css/locale.css?v=2026122101"><link rel="stylesheet" href="/css/bento-maker.css?v={VERSION}">
<script defer src="/js/locale.js"></script><script type="module" src="/js/bento-maker.js?v={VERSION}"></script>
<script type="application/ld+json">{data}</script>{breadcrumbs(lang,site,PATH)}</head>
<body>
<header><a href="{url('/bento/')}">{icon('back')} {t('鐵路便當圖鑑','Railway bento guide','駅弁図鑑')}</a>{switch(lang,PATH)}</header>
<main>
<div class="banner"><div class="headline"><div class="mast">RAILWAY BENTO</div><h1>{heading}</h1>
<p>{t('選一盒好味道，帶上車。','Pack a lunch for the journey.','好きな味を詰めて、列車の旅へ。')}</p></div></div>
<div class="workshop">
<section class="preview" tabindex="-1" aria-label="{t('我的便當','My bento','私の駅弁')}">
<div class="board"><canvas id="tray" width="1200" height="814" role="img"></canvas><p id="loading" role="status">{t('正在備菜…','Preparing ingredients…','仕込み中…')}</p></div>
<div class="label"><div class="ticket" aria-live="polite"><h2 id="name"></h2><p id="summary"></p></div>
<button id="undo" disabled>{icon('undo')}{t('復原','Undo','戻す')}</button></div>
</section>
<div class="pantry">
<div class="tabs" role="group" aria-label="{t('選擇種類','Categories','種類を選ぶ')}">{''.join(tabs)}</div>
{''.join(groups)}
<div class="steps"><button id="random" disabled>{icon('random')}{t('隨機搭配','Surprise me','おまかせ')}</button>
<button id="view-meal" hidden>{icon('up')}{t('看便當','View bento','全体を見る')}</button>
<button id="next" disabled><span></span>{icon('next')}</button></div>
</div>
<div class="finish"><button id="restart" disabled>{icon('restart')}{t('重做一盒','Start over','作り直す')}</button>
<button class="primary" id="share" disabled>{icon('share')}{t('分享我的便當','Share my bento','駅弁をシェア')}</button></div>
</div>
<noscript>{t('請開啟 JavaScript 來製作便當。','Enable JavaScript to make a bento.','JavaScriptを有効にしてください。')}</noscript>
{examples(t,url)}
</main>
<dialog aria-labelledby="share-title"><div class="sheet"><div class="cap"><h2 id="share-title">{t('我的鐵道明信片','My railway postcard','私の駅弁絵はがき')}</h2><button id="close" aria-label="{t('關閉','Close','閉じる')}" autofocus>{icon('close')}</button></div>
<canvas id="card" width="1200" height="1200" role="img"></canvas>
<label for="link">{t('朋友打開連結，就能看見這一盒，也能換菜。','Friends can open this link and remix your bento.','リンクを開くと同じ駅弁が表示され、おかずも変更できます。')}</label>
<div class="url"><input type="text" readonly id="link" dir="ltr"><button id="copy">{t('複製連結','Copy link','リンクをコピー')}</button></div>
<div class="actions"><a download="railway-bento.png" id="download">{icon('download')}{t('下載圖片','Save image','画像を保存')}</a>
<button class="primary" id="send" hidden>{icon('share')}{t('分享連結','Share link','リンクを送る')}</button></div>
<p id="message" role="status"></p></div></dialog>
<footer><a href="{url('/')}">{t('回出發大廳','Back to lobby','ロビーに戻る')}</a><a href="{url('/taiwan-bento/menu/')}">{t('台鐵便當菜單','Taiwan menu','台湾の駅弁')}</a><a href="{url('/japan-bento/')}">{t('日本駅弁圖鑑','Japan ekiben','日本の駅弁')}</a>{brand('guide',lang)}</footer>
</body></html>
'''


def generate(root, site):
    links = alternatives(site, PATH).replace('<link ', '<xhtml:link ').replace('">','"/>')
    urls = ''
    for lang in LANG:
        loc = local(lang, PATH)
        write(Path(root)/loc.strip('/')/'index.html', page(lang,site))
        urls += f'\n  <url><loc>{site+loc}</loc><lastmod>2027-01-02</lastmod>{links}</url>'
    return urls
