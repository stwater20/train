"""Static station field guides. The game, previews and guides share one set of facts."""
import json
import re
from html import escape
from pathlib import Path

from i18n import LANG, NATIVE, alternatives, compact, local, write
from metro import brand
import stamp_food

GUIDE_REVISION = '2027010413'
GUIDE_DATE = '2027-01-02'

# The station name and series title are added separately.
TOPICS = {
    '4220': ('老站二樓的鐵道旅館與新站地下月台', 'A railway hotel upstairs and platforms underground', '旧駅舎の鉄道ホテルと新駅の地下ホーム'),
    '6000': ('岩灣新站與卑南遺址的搶救考古', 'Rescue archaeology at the Peinan Site', '岩湾の新駅と卑南遺跡の発掘調査'),
    '6050': ('里壠驛的折線屋頂與關山便當', 'A barn roof and a railway bento', '里壠駅の腰折れ屋根と関山弁当'),
    '7290': ('福隆便當與舊草嶺自行車隧道', 'Station bentos and the Old Caoling Bike Tunnel', '福隆弁当と旧草嶺自転車トンネル'),
    '1000': ('宮殿式屋頂下的地下鐵路', 'Railways beneath a palace roof', '宮殿のような屋根と地下を走る列車'),
    '1210': ('百年鐘樓與斜屋頂上的老虎窗', 'A clock tower and its dormer windows', '百年の時計塔と屋根の小窓'),
    '2260': ('檜木站房與「追分成功」車票', 'A cypress station and a lucky ticket', 'ヒノキの駅舎と「追分成功」の切符'),
    '3360': ('扇形車庫的轉盤怎麼運作？', 'How the roundhouse turntable works', '扇形車庫の転車台の仕組み'),
    '4080': ('臺鐵與阿里山林鐵的軌距差多少？', 'Two track gauges at one platform', '台鉄と阿里山森林鉄道の線路幅'),
    '4400': ('下沉式廣場的雲朵天棚', 'A canopy of clouds over the sunken plaza', '地下広場に浮かぶ雲の天井'),
    '5120': ('屏東線與南迴線交會的漁菓之鄉', 'Where the Pingtung and South Link lines meet', '屏東線と南廻線が出会う町'),
    '5220': ('沿曙光大道望向太平洋', 'A view down Shuguang Boulevard to the Pacific', '曙光大道の先に広がる太平洋'),
    '6070': ('池上飯包與穀倉造型的站房', 'Rice, railway bento and a granary roof', '池上弁当と穀倉をかたどった駅舎'),
    '7000': ('站前廣場的十座迎賓大傘', 'Ten giant umbrellas in the station plaza', '広場で出迎える10本の大傘'),
    '7190': ('從鐵路宿舍走到幾米廣場', 'From railway housing to Jimmy Square', '鉄道宿舎から幾米広場へ'),
    '7350': ('貓橋與運煤橋的兩段故事', 'The Cat Bridge and the coal bridge', '猫橋と石炭運搬橋の物語'),
}
# Descriptive anchor text distinguishes local history from operator information.
SOURCES = {
    '4220': ('臺鐵・臺南火車站建築史 PDF', 'Taiwan Railway · Tainan Station history (PDF)', '台鉄・台南駅の建築史 PDF'),
    '6000': ('原民會・卑南遺址搶救考古', 'Council of Indigenous Peoples · The Peinan rescue dig', '原住民族委員会・卑南遺跡の緊急発掘調査'),
    '6050': ('關山鎮公所・舊火車站', 'Guanshan Township · Old station', '関山鎮公所・旧駅舎'),
    '7290': ('新北市漁業處・福隆便當 PDF', 'New Taipei Fisheries Office · Fulong bentos PDF', '新北市漁業処・福隆弁当 PDF'),
    '1000': ('臺鐵・臺北車站 PDF', 'Taiwan Railway · Taipei PDF', '台鉄・台北駅 PDF'),
    '1210': ('客委會・新竹驛', 'Hakka Affairs Council', '客家委員会・新竹駅'),
    '2260': ('臺中觀光旅遊網', 'Taichung Tourism', '台中観光旅行ネット'),
    '3360': ('彰化旅遊資訊網・扇形車庫', 'Changhua Tourism · Roundhouse', '彰化観光・扇形車庫'),
    '4080': ('林鐵處・嘉義車站', 'Alishan Forest Railway', '阿里山森林鉄道・嘉義駅'),
    '4400': ('高雄畫刊・車站新風貌', 'Kaohsiung City Magazine', '高雄画刊・新駅舎'),
    '5120': ('交通部觀光署・枋寮鄉', 'Tourism Administration · Fangliao', '観光署・枋寮郷'),
    '5220': ('交通部觀光署・曙光園區', 'Tourism Administration · Dawn Park', '観光署・曙光園区'),
    '6070': ('國科會・科普環島列車', 'Taiwan Science Train', '台湾科学列車'),
    '7000': ('花蓮縣文化局 PDF', 'Hualien Cultural Affairs PDF', '花蓮県文化局 PDF'),
    '7190': ('宜蘭勁好玩・幾米廣場', 'Yilan Tourism · Jimmy Square', '宜蘭観光・幾米広場'),
    '7350': ('新北市觀光旅遊網・猴硐貓橋', 'New Taipei Tourism · Cat Bridge', '新北市観光・猫橋'),
}
EXTRA = {
    '4220': ('臺南市政府・地下車站動線', 'Tainan City · Underground station guide', '台南市政府・地下駅の構内案内'),
    '6000': ('史前館・考古學的「考古」', 'National Museum of Prehistory · How archaeologists work', '国立台湾史前文化博物館・発掘調査の方法'),
    '6050': ('國家文化資產網・關山舊火車站', 'Bureau of Cultural Heritage · Old Guanshan Station', '文化資産局・関山旧駅舎'),
    '7290': ('東北角及宜蘭海岸國家風景區・舊草嶺自行車隧道', 'Northeast and Yilan Coast · Old Caoling Tunnel', '東北角・宜蘭海岸国家風景区・旧草嶺自転車トンネル'),
    '1000': ('國家檔案・鐵路地下化', 'National Archives · Underground rail', '国家档案・鉄道の地下化'),
    '2260': ('臺中市文化資產處・追分車站', 'Taichung Cultural Heritage', '台中市文化資産処'),
    '5220': ('臺東觀光旅遊網・千禧曙光', 'Taitung Tourism · Millennium Park', '台東観光・千禧曙光記念園区'),
    '6070': ('農業部・稻穀乾燥 PDF', 'Ministry of Agriculture · Drying rice PDF', '農業部・もみの乾燥 PDF'),
    '7000': ('澎湖縣文化局・太陽和影子', 'Penghu Cultural Affairs · Shadows', '澎湖県文化局・太陽と影'),
    '7190': ('臺鐵・宜蘭站周邊 PDF', 'Taiwan Railway · Yilan PDF', '台鉄・宜蘭駅周辺 PDF'),
    '7350': ('新北市觀光旅遊網・運煤橋', 'New Taipei Tourism · Coal bridge', '新北市観光・石炭運搬橋'),
}


def path(stop):
    return '/stamps/' + stop['en'].lower() + '/'


def read_data(root, file, key):
    # The assigned value is strict JSON. Never execute author-provided JavaScript.
    code = (Path(root) / 'stamps' / file).read_text(encoding='utf-8')
    return json.loads(code.split('window.' + key + ' = ', 1)[1].strip().removesuffix(';'))


def stations(root):
    return read_data(root, 'journey.js', 'stampJourney')


def station(s, lang):
    if lang == 'en':
        return s['en'] + ' Station'
    return s['name'] + ('車站' if lang == 'zh' else '駅')


def directory(stops, lang):
    n = len(stops)
    title = {'zh': f'{n} 站實景導覽與鐵路便當', 'en': f'{n} stations and their railway bentos', 'ja': f'{n}駅の見どころと駅弁'}[lang]
    links = ''.join(f'<li><a href="{local(lang, path(s))}"><span>{i:02}</span>{station(s, lang)}</a></li>'
                    for i, s in enumerate(stops, 1))
    return f'<section id="directory" aria-labelledby="directoryTitle"><h2 id="directoryTitle">{title}</h2><ol>{links}</ol></section>'


def sitemap_entry(site, route, lang):
    links = alternatives(site, route).replace('<link ', '<xhtml:link ').replace('">', '"/>')
    return f'\n  <url><loc>{site}{local(lang, route)}</loc><lastmod>{GUIDE_DATE}</lastmod>{links}</url>'


def rail_neighbors(key, lines):
    """Track order in the featured corridor, independent of game stop order."""
    # Travel via the coastal line through the two junctions. The connecting
    # lines to Chenggong are shown separately, not as a fourth stop in a row.
    edges = {}
    for line, data in lines.items():
        if line not in ('north', 'coast', 'south', 'pingtung', 'south-link',
                        'hualien-taitung', 'north-link', 'yilan'):
            continue
        track = data['st']
        for pos, (code, km) in enumerate(track):
            if code != key:
                continue
            for offset in (-1, 1):
                if 0 <= pos + offset < len(track):
                    neighbor, neighbor_km = track[pos + offset]
                    # Both the South Link and the Taitung Line terminate at Taitung.
                    direction = -offset if key == '6000' and line == 'hualien-taitung' else offset
                    edges[direction] = (neighbor, abs(km - neighbor_km))
    return edges[-1], edges[1]


def rail_strip(key, timetable, lang, records, lines):
    def t(zh, en, ja):
        return {'zh':zh, 'en':en, 'ja':ja}[lang]

    def stop(sid, current=False):
        info = records[sid]
        slug = local(lang, '/live/tra/' + info['slug'] + '/')
        label = escape(info['en'] if lang == 'en' else info['name'])
        return f'<a class="rail-stop{" here" if current else ""}" href="{slug}">{label}</a>'

    (left, before), (right, after) = rail_neighbors(key, lines)
    extra = ''
    if key in ('2260', '3360'):
        line = t('成追線', 'Chengzhui Line', '成追線') if key == '2260' else t('山線', 'Mountain Line', '山線')
        label = t('成功站', 'Chenggong', '成功駅')
        extra = f'<p class="junction">{line} · <a href="{local(lang, "/live/tra/chenggong/")}">{label}</a></p>'
    return f'''<section class="railway">
  <div class="rail-title"><h2>{t('鐵路相鄰站','Neighbouring stations','前後の駅')}</h2>
    <a href="{timetable}">{t('本站列車時刻','Station departures','発車時刻表')}</a></div>
  <div class="rail-diagram">
    {stop(left)}<span>{before:.1f} km</span>{stop(key, True)}<span>{after:.1f} km</span>{stop(right)}
  </div>
  {extra}<p class="rail-note">{t('按站名查看各站時刻。圖中為臺鐵路線里程差，各車次停靠站不同。','Select a station for departures. Distances follow the tracks. Stops vary by train.','駅名を押すと発車時刻を確認できます。距離は線路に沿った駅間距離です。停車駅は列車によって異なります。')}</p>
</section>'''


def generate(root, site, names, version, stops):
    lessons = read_data(root, 'lessons.js', 'railLessons')
    photos = read_data(root, 'photos/credits.js', 'railPhotos')
    stations_data = json.loads((Path(root)/'tools/live_stations.json').read_text())['tra']
    lines = json.loads((Path(root)/'tools/live_lines.json').read_text())['lines']
    directory = Path(root) / 'tools' / 'data'
    articles = json.loads((directory/'stamp_guides.json').read_text(encoding='utf8'))
    clues = json.loads((directory/'stamp_photo_notes.json').read_text(encoding='utf8'))
    scenes = json.loads((directory/'stamp_scenes.json').read_text(encoding='utf8'))
    assert set(articles) == set(clues) == set(scenes) == {s['id'] for s in stops}
    for key, pair in scenes.items():
        assert len(pair) == 2
        for pos, item in enumerate(pair, 1):
            assert item['source'].startswith('https://commons.wikimedia.org/wiki/File:')
            assert item['licenseUrl'].startswith('https://creativecommons.org/')
            assert len(item['caption']) == 3 and item['author']
            item['path'] = f'/stamps/photos/{key}-{pos}.webp'
            assert (Path(root)/item['path'][1:]).is_file()
    urls = ''
    for idx, (lang, code) in enumerate(LANG.items()):
        def t(*values):
            return values[idx]
        home = local(lang, '/stamps/')
        name = names[lang]
        for num, s in enumerate(stops):
            key = s['id']
            route = path(s)
            href = local(lang, route)
            url = site + href
            photo, lesson = photos[key], lessons[key]
            pair = scenes[key]
            def scene(item):
                w, h = item['size']
                desc = escape(item['caption'][idx])
                year = str(item['year'])
                if item['license'] == 'Public domain':
                    year = t('約 ', 'c. ', '約') + year
                by = '' if item['license'] in ('CC0','Public domain') else '© '
                return f'''<figure class="snapshot">
      <a class="zoom" href="{item['path']}" aria-label="{t('放大照片', 'Enlarge photo', '写真を拡大')} · {desc}">
        <img src="{item['path']}" width="{w}" height="{h}" alt="{desc}" loading="lazy" decoding="async">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M6.5 10h7M10 6.5v7"/></svg>
      </a>
      <figcaption><span>{desc}</span>
        {year} · {by}<a href="{escape(item['source'])}" title="{escape(item['title'])}">{escape(item['author'])}</a> · <a rel="license" href="{escape(item['licenseUrl'])}">{item['license']}</a> · WebP
      </figcaption>
    </figure>'''
            article, clue = articles[key], clues[key]
            x, y, zoom = clue['focus']
            width, height = clue['size']
            assert 0 <= x <= 100 and 0 <= y <= 100 and 1 < zoom <= 4
            assert len(article['walk']) == 3
            walk = ''.join(f'<li><h3>{escape(step["place"][idx])}</h3><p>{escape(step["note"][idx])}</p></li>'
                           for step in article['walk'])
            record = stations_data[key]
            assert record['slug'] == s['en'].lower() and record['name'] == s['name']
            addr = re.sub(r'^\d+', '', record['addr']).replace(' ', '')
            image = f'/stamps/photos/{key}.webp'
            label = station(s, lang)
            topic = TOPICS[key][idx]
            title = label + t('｜', ' – ', '｜') + topic + ' | ' + name
            story = s['story'][idx]
            places = [step['place'][idx] for step in article['walk']]
            description = t(f'{label}實景導覽。{story}散步看點有{"、".join(places)}，附鄰站里程、列車時刻和線上集章。',
                            f'{label} in photos — {topic[:1].lower() + topic[1:]}. Follow a three-stop walk, check train times and collect a virtual stamp.',
                            f'{label}の実景ガイド。{topic}。{"、".join(places)}の見どころと駅の歴史を紹介。隣駅までの距離や発車時刻も確認できます。')
            short = t(s['en'].upper(), s['name']+'車站', s['en'].upper())
            play = f'{home}?start={key}'
            timetable = local(lang, '/live/tra/' + record['slug'] + '/')
            official = 'https://www.trc.com.tw/tra-tip-web/tip/tip00H/tipH41/viewStaInfo/' + key
            def resource(link, caption):
                return f'<a href="{escape(link)}" target="_blank" rel="noopener noreferrer">{caption}</a>'
            links = resource(s['source'], SOURCES[key][idx])
            if lesson['source'] != s['source']:
                links += resource(lesson['source'], EXTRA[key][idx])
            linked = {official, s['source'], lesson['source']}
            for ref in article['refs']:
                if ref['url'] not in linked:
                    assert ref['url'].startswith('https://')
                    links += resource(ref['url'], escape(ref['title'][idx]))
                    linked.add(ref['url'])
            if clue.get('source') and clue['source'] not in linked:
                links += resource(clue['source'], escape(clue['caption'][idx]))
            # The guide stays readable offline. Keep the printed choices stable between visits.
            choices = ''.join(f'<li>{escape(lesson["options"][(i+num+1)%3][idx])}</li>' for i in range(3))
            editions = ''.join(f'<a href="{local(l, route)}" lang="{LANG[l]}" hreflang="{LANG[l]}"'
                               + (' aria-current="page"' if l == lang else '') + f'>{text}</a>'
                               for l, text in NATIVE.items())
            prev, nex = stops[num-1], stops[(num+1) % len(stops)]
            schema = compact({'@context': 'https://schema.org', '@graph': [
                {'@type':'WebPage', 'url':url, 'name':title, 'description':description, 'inLanguage':code,
                 'dateModified':GUIDE_DATE,
                 'image':[{'@type':'ImageObject','contentUrl':site+pic['path'],'name':pic['title'],
                           'creditText':pic['author'],'license':pic['licenseUrl'],
                           'caption':pic['caption'][idx],'isBasedOn':pic['source']} for pic in pair],
                 'about':{'@type':'TrainStation', 'name':label, 'address':addr, 'sameAs':official},
                 'primaryImageOfPage':{'@type':'ImageObject', 'contentUrl':site+image,
                     'name':photo['title'], 'creditText':photo['author'], 'license':photo['licenseUrl'],
                     'caption':lesson['alt'][idx], 'isBasedOn':photo['source']}},
                {'@type':'BreadcrumbList','itemListElement':[
                    {'@type':'ListItem','position':1,'name':name,'item':site+home},
                    {'@type':'ListItem','position':2,'name':label,'item':url}]}
            ]})
            html = f'''<!doctype html>
<html lang="{code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{url}">{alternatives(site, route)}
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="article"><meta property="og:url" content="{url}">
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(description)}">
<meta property="og:image" content="{site}{image}"><meta property="og:image:alt" content="{escape(lesson['alt'][idx])}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg"><link rel="stylesheet" href="/stamps/guide.css?v={GUIDE_REVISION}">
<script type="application/ld+json">{schema}</script>
<script defer src="/stamps/seals.js?v={version}"></script><script defer src="/stamps/guide.js?v={version}"></script>
</head>
<body>
<header><a class="brand" href="{home}"><img src="/stamps/train.svg" alt="" width="60" height="44">{name}</a>
<nav aria-label="{t('語言','Language','言語')}">{editions}</nav></header>
<main>
<article>
  <div class="heading">
    <div class="route"><b>{num+1:02}</b> / {len(stops)} <i></i> {s['line'][idx]}　{key}</div>
    <h1>{label}</h1><div class="roman">{short}</div>
    <div id="seal" data-index="{num}" aria-hidden="true"></div>
  </div>
  <figure style="--focus:{x}% {y}%;--zoom:{zoom}">
    <div class="frame"><img src="{image}" width="{width}" height="{height}" alt="{escape(lesson['alt'][idx])}" fetchpriority="high"></div>
    <figcaption>{str(photo['year'])+' · ' if photo.get('year') else ''}© <a href="{escape(photo['source'])}" title="{escape(photo['title'])}">{escape(photo['author'])}</a> · <a href="{escape(photo['licenseUrl'])}" rel="license">{photo['license']}</a> · WebP
      <details class="photo-clue"><summary>{escape(clue['question'][idx])}</summary>
        <p>{escape(clue['answer'][idx])}</p>
      </details>
    </figcaption>
  </figure>
  <div class="story">
    <h2>{topic}</h2><p>{escape(story)}</p>
    <aside><strong>{t('到站找一找','On your visit','駅で探そう')}</strong>{escape(lesson['look'][idx])}</aside>
    <div class="actions"><a class="play" href="{play}">{t('從這站開始集章', 'Play from this station', 'この駅から遊ぶ')}　→</a>
    <button hidden id="share" data-copied="{t('已複製連結','Link copied','コピーしました')}">{t('複製連結','Copy link','リンクをコピー')}</button></div>
    <input hidden id="shareURL" value="{url}" readonly aria-label="URL">
  </div>
</article>
<section class="history">
  <div class="kicker">{t('車站往事','Station history','駅の歴史')}</div>
  <h2>{escape(article['headline'][idx])}</h2>
  <div class="album">
    <p>{escape(article['history'][idx])}</p>{scene(pair[0])}
    <p>{escape(article['detail'][idx])}</p>{scene(pair[1])}
  </div>
</section>
<div class="field-notes">
  <section class="walk">
    <h2>{t('跟著車站散步','A walk around the station','駅からの散歩')}</h2>
    <ol>{walk}</ol>
  </section>
  {stamp_food.panel(s['name'],lang,idx)}
</div>
{rail_strip(key, timetable, lang, stations_data, lines)}
<div class="notes">
  <section><h2>{t('鐵道小學堂','Think it through','鉄道クイズ')}</h2>
    <p>{escape(lesson['task'][idx])}</p>
    <ol>{choices}</ol>
    <details><summary>{t('看解答與原理','Reveal the answer','答えと解説を見る')}</summary>
      <p><b>{escape(lesson['options'][0][idx])}</b>{escape(lesson['reason'][idx])}</p>
    </details>
  </section>
  <section><h2>{t('走訪車站','Plan a visit','駅を訪ねる')}</h2>
    <p lang="zh-Hant">{addr}</p>
    <div class="links">{resource(official, t('臺鐵官方站務資訊', 'Taiwan Railway station info', '台鉄公式・駅情報'))}</div>
    <h3>{t('資料與延伸閱讀','Sources and further reading','参考資料')}</h3>
    <div class="links">{links}</div>
  </section>
</div>
<nav class="tour" aria-label="{t('其他集章站','Other featured stations','ほかのスタンプ駅')}">
<a href="{local(lang,path(prev))}">← {station(prev,lang)}</a>
<a href="{home}#directory">{t(f'集章路線 {len(stops)} 站',f'{len(stops)} stamp stops',f'全{len(stops)}スタンプ駅')}</a>
<a href="{local(lang,path(nex))}">{station(nex,lang)} →</a>
</nav>
</main>
<dialog id="viewer" aria-label="{t('車站照片','Station photo','駅の写真')}"><button autofocus aria-label="{t('關閉','Close','閉じる')}">×</button><div></div></dialog>
<footer>{brand('guide', lang)}<span>{t('遊戲自製紀念章。站址與路線里程資料來自交通部','Unofficial game stamp. Station addresses and rail distances from Taiwan MOTC','ゲーム独自のスタンプです。所在地と路線距離の出典は台湾交通部')} <a href="https://tdx.transportdata.tw/">TDX</a> (2026) · <a href="https://data.gov.tw/license">{t('政府資料開放授權條款第 1 版','Open Government Data License 1.0','政府資料開放授権条項 第1版')}</a></span></footer>
</body>
</html>
'''
            write(Path(root) / href.strip('/') / 'index.html', html)
            urls += sitemap_entry(site, route, lang)
    return urls
