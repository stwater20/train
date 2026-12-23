"""產生三語節慶賀圖頁 /greetings/。插畫在 art/greetings/，動畫在 js/greetings.js。"""
from pathlib import Path
from urllib.parse import quote

from i18n import LANG, local, alternatives, compact, switch, write
from metro import brand

PATH='/greetings/'
REV='2026122401'
TITLE=('節慶賀圖','Holiday cards','季節のグリーティングカード')
FAMILY={'zh':'Huninn','en':'Fredoka:wght@400','ja':'Zen+Maru+Gothic:wght@400'}


def label(lang):
    return TITLE[list(LANG).index(lang)]


def generate(root,site):
    urls=[]
    tags=alternatives(site,PATH)
    xhtml=tags.replace('<link','<xhtml:link').replace('>','/>')
    for lang in LANG:
        def t(*v):
            return v[list(LANG).index(lang)]
        path,home,title=local(lang,PATH),local(lang,'/'),label(lang)
        url,photo=site+path,site+'/og/greetings.jpg'
        name=t('列車駕駛模擬器','Train Simulator','列車運転シミュレーター')
        lead=t('挑一張，送給想一起搭車的人。','Pick a card for someone you’d share a ride with.','いっしょに列車に乗りたい人へ、一枚どうぞ。')
        desc=t('會動的火車節慶賀圖：雪夜的平溪老街、花東海岸的新年曙光、掛滿燈籠的羊年車站。選一張分享給朋友。',
               'Animated holiday cards with trains: a snowy night in Pingxi, New Year’s sunrise on Taiwan’s east coast and a lantern-lit station for the Year of the Goat.',
               '動く鉄道グリーティングカード。雪の平渓老街、台湾東海岸の初日の出、ランタンが揺れるひつじ年の駅から選んで送れます。')
        cards=[('xmas',t('聖誕節','Christmas','クリスマス')),
               ('newyear',t('新年','New Year','新年')),
               ('lunar',t('羊年春節','Year of the Goat','春節・ひつじ年'))]
        shelf=''.join(f'<a href="?card={key}" data-card="{key}"><img src="/art/greetings/{key}-thumb.webp" width="176" height="108" alt="">{word}</a>' for key,word in cards)
        letters=quote(''.join(sorted(set(title+''.join(word for _,word in cards)))))
        schema=compact({'@context':'https://schema.org','@graph':[{'@type':'CollectionPage','name':title,'url':url,'inLanguage':LANG[lang],'description':desc,'image':photo}]})
        urls.append(f'\n  <url><loc>{url}</loc>{xhtml}</url>')
        write(Path(root)/path.strip('/')/'index.html',f"""<!DOCTYPE html>
<html lang="{LANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0c1730">
<title>{title}｜{name} | SecTools.tw</title>
<meta name="description" content="{desc}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{tags}
<meta property="og:url" content="{url}"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{photo}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg?v=2026122106"><link rel="stylesheet" href="/css/locale.css"><link rel="stylesheet" href="/css/greetings.css?v={REV}">
<link rel="stylesheet" media="print" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family={FAMILY[lang]}&amp;text={letters}&amp;display=swap">
<script defer src="/js/locale.js"></script><script defer src="/js/greetings.js?v={REV}"></script><script type="application/ld+json">{schema}</script></head>
<body><header><a class="brand" href="{home}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{name}</a>{switch(lang,PATH)}</header>
<main>
<div class="title"><h1>{title}</h1><p>{lead}</p></div>
<div id="stage" role="img" aria-label="{title}"><noscript><img src="/art/greetings/xmas.webp" alt=""></noscript></div>
<nav class="cards" aria-label="{t('選擇賀圖','Choose a card','カードを選ぶ')}">{shelf}</nav>
<div class="tools" hidden><button type="button" id="share">{t('分享這張','Share this card','このカードを送る')}</button><button type="button" id="pause"></button><p id="shared" role="status"></p></div>
</main>
<footer><p>{t('插畫由 AI 模型 FLUX.2 klein 4B 產生，動畫由網頁即時繪製。','Artwork generated with the AI model FLUX.2 klein 4B, animated live in your browser.','イラストはAIモデル FLUX.2 klein 4B で生成し、動きはブラウザで描画しています。')}</p>
<p><a href="{home}">{t('回到出發大廳','Return to the lobby','ロビーへ戻る')}</a>　{brand('guide',lang)}</p></footer></body></html>
""")
    return ''.join(urls)
