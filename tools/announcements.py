"""Listening room. Keep the transcripts and route links readable without JS."""
from html import escape
from pathlib import Path
from announcement_lessons import LESSONS
from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand

REV = '2026123181'
PATH = '/announcements/'
CODES = dict(hualien='TW 01', alishan='TW 02', tamsui='TW 03', airport='TW 04',
             thsr='TW 05', pingxi='TW 06', enoden='JP 01', keiyo='JP 02', haneda='JP 03',
             shinkansen='JP 04', keikyu='JP 05', yamanote='JP 06', chuo='JP 07')

KINDS = {
    'departure': ('發車', 'Departure', '発車'),
    'next': ('下一站', 'Next stop', '次の駅'),
    'arrival': ('到站', 'Arrival', '到着'),
    'transfer': ('轉乘', 'Transfer', '乗り換え'),
    'pass': ('待避', 'Passing', '通過待ち'),
    'handover': ('交班字幕', 'Handover', '交代の字幕'),
}
ERRORS = {
    'unsupported': ('此瀏覽器不支援朗讀，仍可閱讀逐字稿與翻譯。', 'Speech is unavailable in this browser. You can still read the scripts and translations.', 'このブラウザは読み上げに対応していません。放送文と対訳はそのまま読めます。'),
    'no-voice': ('找不到對應語音。請在裝置的語音設定中加入台灣華語或日語，再重新開啟本頁。', 'Voice missing. Add a Taiwanese Mandarin or Japanese voice in your device settings, then reload.', '端末に台湾中国語または日本語の音声を追加して、ページを開き直してください。'),
    'blocked': ('瀏覽器阻擋了語音。請允許本站播放音訊，再點播放。', 'Allow audio for this site and press play again.', 'このサイトの音声再生を許可して、もう一度再生してください。'),
    'failed': ('無法朗讀這一句。請檢查裝置的語音設定，或改用其他瀏覽器。', 'Unable to speak this line. Check your system voices or try another browser.', '読み上げできません。端末の音声設定を確認するか、他のブラウザでお試しください。'),
}

def icon(name):
    paths = {
        'sound':'M3 9h4l6-5v16l-6-5H3zM16 8a6 6 0 0 1 0 8m3-11a10.5 10.5 0 0 1 0 14',
        'prev':'M5 5v14M19 5 8 12l11 7z', 'next':'M19 5v14M5 5l11 7-11 7z',
        'play':'M6 4v16l13-8Z', 'pause':'M7 5h2v14H7zM15 5h2v14h-2z',
        'train':'M5 15V6c0-4 14-4 14 0v9q0 3-3 3H8q-3 0-3-3ZM5 11h14M9 14.5h.1m5.8 0h.1M9 18l-3 3m9-3 3 3M9 6h6',
        'book':'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    }
    return f'<svg class="{name}" viewBox="0 0 24 24" aria-hidden="true"><path d="{paths[name]}"/></svg>'

def transcript(item, i, route_name):
    key, kind = item['route'], item['kind']
    title, note = escape(item['title'][i]), escape(item['tip'][i])
    play = ('播放這一句', 'Play sentence', 'この文を再生')[i]
    rows = []
    for j, line in enumerate(item['lines'], 1):
        lang = line['lang']
        reading = f'<span class="reading" lang="ja">{escape(line["reading"])}</span>' if line['reading'] else ''
        translations = ''.join(f'<span class="gloss" lang="{code}">{escape(value)}</span>'
                               for code, value in zip(LANG.values(), line['translation'])
                               if not lang.startswith(code[:2]))
        rows.append(f'''<li><span class="num" aria-hidden="true">{j:02}</span>
<div><strong lang="{lang}">{escape(line['text'])}</strong>{reading}{translations}</div>
<button class="listen" type="button" aria-label="{play} {j}">{icon('sound')}</button></li>''')
    return f'''<article data-route="{key}" data-kind="{kind}" data-label="{KINDS[kind][i]}">
<h3><span>{route_name} · </span>{title}</h3><ol>{''.join(rows)}</ol>
<aside><h4>{icon('book')}{('聽懂這一段','Listening tip','聞き取りのコツ')[i]}</h4><p>{note}</p></aside></article>'''

def generate(root, site, route_text):
    tags = alternatives(site, PATH)
    xhtml = tags.replace('<link','<xhtml:link').replace('>','/>')
    urls = []
    for i, lang in enumerate(LANG):
        def t(*words):
            return words[i]
        home = local(lang, '/')
        path = local(lang, PATH)
        url = site + path
        urls.append(f'\n  <url><loc>{url}</loc>{xhtml}</url>')
        brand_name = t('列車駕駛模擬器', 'Train Simulator', '電車運転シミュレーター')
        heading = t('車上廣播', 'Onboard announcements', '車内放送')
        title = t('台灣與日本車上廣播教學｜台鐵、高鐵、捷運與日本電車逐字稿',
                  'Taiwan and Japan train announcements | Listen and read along',
                  '台湾と日本の車内放送｜原文・読み方・対訳で聞き取り練習')
        desc = t('從台鐵花東線、台灣高鐵到江之電，逐句聽懂發車、到站與轉乘廣播。附遊戲逐字稿、日文假名、中英日對照及變速語音，聽完可以直接試開。',
                 'Practise Mandarin and Japanese with train announcements from the simulator. Replay individual lines at your own pace with kana, translations and listening tips.',
                 '台湾鉄道、台湾高鉄、江ノ電などの発車・到着・乗り換え案内をゲームの原文で練習。かなと中国語・英語の対訳を見ながら、一文ずつ速度を変えて聞けます。')
        art = site + '/art/hualien.webp'
        schema = compact({'@context':'https://schema.org','@graph':[
            {'@type':'LearningResource','name':title,'url':url,'description':desc,'inLanguage':LANG[lang],
             'image':art,'learningResourceType':t('聽力練習','Listening exercise','聞き取り練習'),'isAccessibleForFree':True},
            {'@type':'BreadcrumbList','itemListElement':[
                {'@type':'ListItem','position':1,'name':brand_name,'item':site+home},
                {'@type':'ListItem','position':2,'name':heading,'item':url}]}]})
        names = {k:escape(route_text[lang][k][2]) for k in CODES}
        options, cards = '', ''
        for region, name in [('TW', t('台灣','Taiwan','台湾')), ('JP', t('日本','Japan','日本'))]:
            options += f'<optgroup label="{name}">'
            for key, code in CODES.items():
                if not code.startswith(region):
                    continue
                options += f'<option value="{key}" data-code="{code}">{names[key]}</option>'
                cards += f'<a href="{path}?line={key}" data-line="{key}"><img src="/art/thumbs/{key}.webp?v=2026123172" width="120" height="78" loading="lazy" alt=""><span>{names[key]}</span></a>'
            options += '</optgroup>'
        articles = '\n'.join(transcript(row, i, names[row['route']]) for row in LESSONS)
        labels = {k:v[i] for k,v in ERRORS.items()}
        labels.update(play=t('整段播放','Play all','通して聞く'), pause=t('暫停','Pause','一時停止'), resume=t('繼續','Resume','再開'),
                      drive=t('試開{line}','Drive · {line}','{line}を運転'), zh=t('國語','Mandarin','中国語'), ja=t('日語','Japanese','日本語'))
        bars = ''.join(f'<i style="--h:{h}px;--d:-{n*137}ms"></i>' for n,h in enumerate([6,11,18,11,26,34,18,9,24,15,9,5]))
        count = len(LESSONS)
        instructions = t('跟著逐字稿練習，點喇叭就能逐句重聽。','Choose a scene and follow the transcript. Tap a speaker to replay one sentence.','スピーカーを押すと一文ずつ聞き直せます。')
        write(Path(root)/path.strip('/')/'index.html',f'''<!doctype html>
<html lang="{LANG[lang]}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} | SecTools.tw</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{tags}
<meta property="og:url" content="{url}"><meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}"><meta property="og:image" content="{art}">
<meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg?v=2026122106">
<link rel="stylesheet" href="/css/locale.css"><link rel="stylesheet" href="/css/announcements.css?v={REV}">
<script type="application/ld+json">{schema}</script>
<script type="application/json" id="labels">{compact(labels)}</script>
<script defer src="/js/locale.js"></script><script defer src="/js/announcement-audio.js?v={REV}"></script><script defer src="/js/announcements.js?v={REV}"></script></head>
<body><header><div class="wrap"><a class="brand" href="{home}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{brand_name}</a>{switch(lang,PATH)}</div></header>
<main class="wrap">
<div class="intro"><div><h1>{heading}<span class="bars" aria-hidden="true">{bars}</span></h1><p>{instructions}</p></div>
<label class="route">{icon('train')}<span>{t('選擇路線','Route','路線選択')}</span><select id="line">{options}</select></label></div>
<div class="studio">
<section class="player" aria-label="{t('廣播播放','Playback','音声再生')}">
<div class="art"><img id="poster" alt="" decoding="async" fetchpriority="high"><div class="caption">
<div class="meta"><span id="code"></span><span id="name"></span></div>
<h2 id="title"></h2></div></div>
<div class="deck">
<div id="lessons" role="group" aria-label="{t('廣播情境','Scenes','場面')}"></div>
<div class="controls"><div class="transport">
<button id="prev" aria-label="{t('上一段','Previous scene','前の場面')}">{icon('prev')}</button>
<button id="play">{icon('play')}{icon('pause')}<span>{labels['play']}</span></button>
<button id="next" aria-label="{t('下一段','Next scene','次の場面')}">{icon('next')}</button></div>
<select id="rate" aria-label="{t('朗讀速度','Speed','読み上げ速度')}"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option></select>
</div><p role="status" id="message"></p></div>
</section>
<section class="book">
<div class="tools"><h2>{t('逐字稿','Transcript','放送文')}</h2>
<label id="readingLabel"><input id="reading" type="checkbox" checked>{t('假名','Kana','かな')}</label>
<select id="translation" aria-label="{t('選擇對照語言','Translation','対訳を選択')}">
<option value="zh-Hant">{t('中文對照','Chinese','中国語訳')}</option>
<option value="en">{t('英文對照','English','英語訳')}</option><option value="ja">{t('日文對照','Japanese','日本語訳')}</option>
<option value="">{t('只看原文','Original only','原文のみ')}</option></select></div>
<div id="scripts">{articles}</div>
<div class="drive"><a id="drive" href="{home}hualien/">{icon('train')}<span></span></a></div>
</section></div>
<p class="notice">{t('逐字稿取自遊戲，由裝置合成語音朗讀。這裡的內容僅供練習，與實際車上廣播可能不同。','Scripts from the game, read by your device’s speech synthesizer. No official railway recordings are used.','ゲーム内の放送文を端末の合成音声で読み上げます。鉄道会社による実際の録音ではありません。')}</p>
<section class="more"><h2>{t('換條路線聽聽','Explore more lines','ほかの路線を聞く')}</h2><span>{t(f'台日 {len(CODES)} 線 · {count} 個情境',f'{len(CODES)} lines · {count} scenes',f'台日{len(CODES)}路線・{count}場面')}</span></section>
<nav class="shelf" aria-label="{t('廣播路線','Choose a line','路線一覧')}">{cards}</nav>
</main>
<footer class="wrap"><a href="{home}">{t('出發大廳','Departures','出発ロビー')}</a><a href="{home}japan/guide/">{t('日本電車教學','Japan rail guide','日本の電車ガイド')}</a>{brand('guide',lang)}</footer>
</body></html>
''')
    return ''.join(urls)
