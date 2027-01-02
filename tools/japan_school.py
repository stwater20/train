"""A bilingual reading exercise on each of the three Japan guide editions."""
from html import escape
from pathlib import Path

from i18n import LANG, alternatives, compact, local, switch, write
from japan_data import LINES, STATIONS
from metro import brand

PATH = '/japan/guide/'
REV = '2026122905'
KQ = 'https://norikae.keikyu.co.jp/transit/norikae/T7?'
JR = 'https://timetables.jreast.co.jp/'
# Examples, not timetable data. Each bit refers to a station in the displayed
# section. There are two Rapid columns because JR changes stops on holidays.
SECTIONS = {
    'chuo': {
        'label': ('JR 中央線', 'JR Chūō', 'JR中央線'),
        'stations': LINES['chuo']['stops'][5:12], 'pick': '高円寺',
        'patterns': [
            ('各停', ('各站停車', 'Local', '各駅停車'), '1111111', 'yellow'),
            ('快速', ('平日', 'Weekday', '平日'), '1111111', 'orange'),
            ('快速', ('土休日', 'Sat/Sun¹', '土休日'), '1001011', 'orange'),
            ('中央特快', ('中央特快', 'Special', '中央特快'), '1000001', 'blue')],
        'notes': ('週六、週日與假日，「快速」通過高圓寺、阿佐谷、西荻窪。想在這三站下車，可以搭黃色的中央・總武線各站停車。',
                  '¹ On Saturdays, Sundays and public holidays, Rapid trains skip Kōenji, Asagaya and Nishi-Ogikubo. Take a yellow Chūō–Sōbu Local for these stops.',
                  '土曜・日曜・祝日の快速は、高円寺・阿佐ケ谷・西荻窪を通過します。この3駅へは黄色い中央・総武線各駅停車をご利用ください。'),
        'tip': ('「中央特快」從中野直達三鷹。要去吉祥寺，就算是假日，選快速也會停。',
                'The Chūō Special Rapid runs straight from Nakano to Mitaka. For Kichijōji, a Rapid stops there even on holidays.',
                '中央特快は中野の次が三鷹です。吉祥寺には土休日でも快速が停まります。'),
        'refs': [('各停', JR+'2701/train/175/175031.html'), ('快速・平日', JR+'2701/train/155/155491.html'),
                 ('快速・土休日', JR+'2701/train/155/159831.html'), ('中央特快', JR+'2701/train/160/160031.html')]
    },
    'keikyu': {
        'label': ('京急本線', 'Keikyū Main', '京急本線'),
        'stations': LINES['keikyu']['stops'][1:12], 'pick': '立会川',
        'patterns': [
            ('普通', ('普通', 'Local', '普通'), '11111111111', 'gray'),
            ('急行', ('急行', 'Express', '急行'), '10010101001', 'blue'),
            ('特急', ('特急', 'Tokkyū', '特急'), '10010001001', 'red'),
            ('快特', ('快特', 'Kaitoku', '快特'), '10000000001', 'green')],
        'notes': ('從品川出發，急行在青物橫丁之後停立會川，特急下一站卻是平和島。一個字的差別，就可能坐過站。',
                  'After Aomono-Yokochō, the Express calls at Tachiaigawa. The Tokkyū goes straight to Heiwajima. Watch the Japanese service label when you board.',
                  '青物横丁を出た急行は立会川に停まります。特急の次の停車駅は平和島。似た表示でも停車駅が変わります。'),
        'tip': ('這裡的快特從品川直達京急蒲田。接著要去羽田，還要確認列車目的地。',
                'The Kaitoku shown here runs non-stop to Keikyū Kamata. Check the destination as well if you need Haneda Airport.',
                'ここでの快特は品川から京急蒲田まで直通です。羽田空港へ向かうときは、行き先も確認しましょう。'),
        'refs': [('普通', KQ+'d=2&date=&dw=0&sf=2990&slCode=250-8&tm=853&tx=820100-3061-834'),
                 ('急行', KQ+'d=1&date=&dw=0&sf=2049&slCode=253-0&tm=716&tx=840100-2507-726H'),
                 ('特急', KQ+'d=2&dw=0&sf=2236&slCode=250-1&tm=1002&tx=820100-2573-900T'),
                 ('快特', KQ+'d=2&date=&dw=0&sf=2236&slCode=250-1&tm=0750&tx=820100-2529-722A')]
    },
    'haneda': {
        'label': ('羽田機場', 'Haneda', '羽田空港'),
        'stations': ['品川', *LINES['haneda']['stops']], 'pick': '京急蒲田',
        'patterns': [
            ('急行', ('急行', 'Express', '急行'), '11111111', 'blue'),
            ('快特', ('快特', 'Kaitoku', '快特'), '11000011', 'green'),
            ('エアポート快特', ('機場快特', 'Airport Kaitoku', 'エアポート快特'), '10000011', 'pink')],
        'notes': ('只列品川及京急空港線各站，省略品川和京急蒲田之間的車站。急行進入空港線後各站停車，快特從京急蒲田直達第 3 航廈。',
                  'Only Shinagawa and stations on the Airport Line are shown. The Express stops at every station on the airport branch. The Kaitoku skips from Keikyū Kamata to Terminal 3.',
                  '品川と空港線の駅を抜粋しました。急行は空港線内で各駅に停車。快特は京急蒲田の次が羽田空港第3ターミナルです。'),
        'tip': ('反方向也要小心。從第 3 航廈搭「エアポート快特」，下一站就是品川，途中無法在京急蒲田轉車。',
                'Heading into town, the Airport Kaitoku runs directly from Terminal 3 to Shinagawa. You cannot change at Keikyū Kamata on that train.',
                '都心方面のエアポート快特は第3ターミナルを出ると、次は品川です。京急蒲田での乗り換えはできません。'),
        'refs': [('急行', KQ+'d=1&date=&dw=0&sf=2049&slCode=253-0&tm=716&tx=840100-2507-726H'),
                 ('快特', KQ+'d=2&date=&dw=0&sf=2236&slCode=250-1&tm=0750&tx=820100-2529-722A'),
                 ('エアポート快特', KQ+'d=1&dw=0&sf=2236&slCode=250-1&tm=1159&tx=820110-3349-1129T')]
    }
}


def generate(root, site):
    tags = alternatives(site, PATH).replace('<link', '<xhtml:link').replace('>', '/>')
    urls = []
    for lang in LANG:
        path = local(lang, PATH)
        write(Path(root)/path.strip('/')/'index.html', page(site, lang))
        urls.append(f'\n  <url><loc>{site+path}</loc>{tags}</url>')
    return ''.join(urls)


def page(site, lang):
    idx = list(LANG).index(lang)

    def tr(zh, en, ja):
        return (zh, en, ja)[idx]

    def href(path):
        return local(lang, path)

    def link(name, url):
        return f'<a href="{escape(url)}">{escape(name)}</a>'

    title = tr('日本列車種別與車內廣播', 'Japanese train types & announcements', '列車種別と車内放送')
    meta = tr('日本列車種別怎麼看？比較 JR 中央線普通、快速、中央特快與京急特急、快特的停靠站，讀懂往羽田機場的日文車內廣播，附假名與練習。',
              'Compare local, Rapid and Special Rapid stops on the JR Chūō Line with Keikyū trains to Haneda. Read onboard announcements with kana and try six questions.',
              '中央線の快速と中央特快、京急の特急・快特・エアポート快特を停車駅で比較。車内放送の例文と読み方、全6問の練習問題を収録。')
    network = tr('日本鐵道路網', 'Japan rail map', '日本の鉄道路線図')
    head = tr('停站比較', 'Stops', '停車駅')
    announcements = tr('車內廣播', 'Announcements', '車内放送')
    quiz = tr('搭車練習', 'Quiz', '練習問題')
    stopping = tr('停靠', 'Stops', '停車')
    through = tr('通過', 'Passes', '通過')
    url = site + href(PATH)
    schema = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'LearningResource', 'name': title, 'description': meta, 'url': url,
         'inLanguage': LANG[lang], 'learningResourceType': 'interactive exercise', 'isAccessibleForFree': True},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': network, 'item': site+href('/japan/')},
            {'@type': 'ListItem', 'position': 2, 'name': title, 'item': url}]}]}

    def tables():
        out = []
        for key, item in SECTIONS.items():
            header, rows = [], []
            for name, labels, mask, hue in item['patterns']:
                assert len(mask) == len(item['stations'])
                label = tr(*labels)
                sub = f'<small>{escape(label)}</small>' if label != name else ''
                header.append(f'<th class="{hue}" scope="col"><b lang="ja">{name}</b>{sub}</th>')
            for i, station in enumerate(item['stations']):
                label = STATIONS[station]['names'][idx].replace('阿佐ヶ谷', '阿佐ケ谷')
                selected = station == item['pick']
                cells, services = [], []
                for name, labels, mask, hue in item['patterns']:
                    on = mask[i] == '1'
                    if on:
                        short = tr(*labels)
                        services.append(name + ('（'+short+'）' if short != name else ''))
                    state = stopping if on else through
                    dot = 'stop' if on else 'pass'
                    cells.append(f'<td class="{hue}"><i class="{dot}"></i><span class="sr">{state}</span></td>')
                code = STATIONS[station]['codes']['keikyu' if station == '品川' else key]
                served = ' · '.join(services)
                rows.append(f'<tr><th scope="row"><button data-station="{label}" data-served="{served}" aria-pressed="{str(selected).lower()}"><small>{code}</small>{label}</button></th>{"".join(cells)}</tr>')
            line = tr(*item['label'])
            refs = ' · '.join(link(n, r) for n, r in item['refs'])
            out.append(f"""
<article class="route" id="section-{key}">
  <div class="diagram">
    <div class="answer" aria-live="polite" aria-atomic="true">
      <small>{tr('停靠這一站的列車','Calls here','この駅に停まる列車')}</small><h3></h3><p></p>
    </div>
    <div class="comparison">
      <table aria-label="{line}"><thead><tr><th scope="col">{tr('選擇車站','Station','駅を選択')}</th>{''.join(header)}</tr></thead>
      <tbody>{''.join(rows)}</tbody></table>
      <p class="keys"><i class="stop"></i>{stopping}<i class="pass"></i>{through}</p>
    </div>
  </div>
  <aside>
    <h3>{line}</h3><p>{tr(*item['notes'])}</p><p>{tr(*item['tip'])}</p>
    <div class="links">{link(tr('路線圖','Line map','路線図'), href('/japan/line/'+key+'/'))}
      {link(tr('進入駕駛室','Try the simulator','運転してみる'), href('/'+key+'/'))}</div>
    <p class="refs">{tr('官方班次範例','Operator examples','公式の列車例')}<br>{refs}</p>
  </aside>
</article>""")
        return ''.join(out)

    terms = [
        ('普通・各駅停車', 'ふつう・かくえきていしゃ',
         tr('看見「各停」就是各站停車的簡寫。京急本線的普通車會停鮫洲，若在品川搭到急行，列車就會直接開過去。',
            '各停 is short for a local service. For Samezu from Shinagawa, take a Keikyū Local. An Express skips it.',
            '「各停」は各駅停車の略です。品川から鮫洲へ行くときは京急の普通に乗りましょう。急行は鮫洲を通過します。')),
        ('快速・特別快速', 'かいそく・とくべつかいそく',
         tr('特快常指特別快速。東京站的中央線時刻表還會區分中央特快、青梅特快等名稱。看見「特快」先找目的地，再查停靠站。',
            'Tokkai is short for Special Rapid. At Tokyo, look for the full service name, such as Chūō Special Rapid or Ōme Special Rapid, and check both the destination and stops.',
            '「特快」は特別快速の略称です。東京駅の中央線では中央特快や青梅特快などの表示があります。行き先と停車駅を合わせて確認しましょう。')),
        ('急行・特急・快特', 'きゅうこう・とっきゅう・かいとく',
         tr('京急的「快特」讀作 かいとく，字序和 JR 的「特快」相反。在品川往京急蒲田這段，快特比特急少停青物橫丁、平和島。',
            'On Keikyū, 快特 reads kaitoku. The two characters are reversed in JR’s 特快, tokkai. Between Shinagawa and Keikyū Kamata, a Kaitoku skips Aomono-Yokochō and Heiwajima, where the Tokkyū stops.',
            '京急の「快特」とJRの「特快」は文字の順番も読み方も違います。品川から京急蒲田までの快特は、特急が停まる青物横丁と平和島を通過します。')),
        ('新快速', 'しんかいそく',
         tr('在關西的 JR 京都線等路線可以看到新快速。普通車自由席只需乘車券，選搭部分班次的指定席 A Seat 則需另購座位票。',
            'Look for the Special Rapid marked 新快速 on JR West’s Kyoto Line. The basic fare covers ordinary non-reserved seats. The optional reserved A-Seat on selected trains costs extra.',
            'JR西日本の京都線などで見かける種別です。普通車自由席は乗車券で利用できます。一部列車の有料座席「Aシート」は別途指定席券が必要です。')),
        ('超快速', 'ちょうかいそく',
         tr('北越急行曾開行「超快速スノーラビット」。定期運行於 2023 年 3 月 17 日結束，後來也有旅行團活動列車。這個名稱只適用於特定服務，日本各地沒有統一的「超快速」等級。',
            'Hokuetsu Express used this label for its Snow Rabbit. Regular service ended on 17 March 2023, with special excursions held later. There is no nationwide Super Rapid tier.',
            '北越急行の「超快速スノーラビット」は2023年3月17日に定期運転を終了し、その後はツアーでも運転されました。「超快速」という全国共通の区分はありません。'))]
    def dictionary():
        return ''.join(f'<div><dt><b lang="ja">{name}</b><small lang="ja">{kana}</small></dt><dd>{desc}</dd></div>'
                       for name, kana, desc in terms)

    phrases = [
        (tr('列車種別與終點','Service and destination','種別と行き先'),
         'この電車は、羽田空港行きの急行です。',
         'このでんしゃは、はねだくうこうゆきの きゅうこうです。',
         tr('這班是開往羽田機場的急行。','This is an Express bound for Haneda Airport.','「行き」の前が目的地です。'),
         '〜行き',tr('前面接目的地','bound for','目的地を表す')),
        (tr('跳過哪些站','Skipped stops','通過駅'),
         '中野を出ますと、三鷹まで停まりません。',
         'なかのを でますと、みたかまで とまりません。',
         tr('離開中野後，下一個停靠站是三鷹。','After Nakano, the train runs non-stop to Mitaka.','中野の次の停車駅は三鷹です。'),
         '〜まで停まりません',tr('直到該站才停','non-stop until','途中の駅を通過')),
        (tr('轉乘','Transfers','乗り換え'),
         '次は、京急蒲田です。横浜方面へは、こちらでお乗り換えください。',
         'つぎは、けいきゅうかまたです。よこはまほうめんへは、こちらで おのりかえください。',
         tr('下一站是京急蒲田，往橫濱方向的旅客請在此轉乘。','Next is Keikyū Kamata. Change here for trains toward Yokohama.','横浜方面へ行く人に、次の駅で乗り換えるよう案内しています。'),
         '〜方面',tr('往該方向，未必是終點','toward, not necessarily the terminus','行き先の方向')),
        (tr('開門側','Door side','ドアの位置'),
         'まもなく、終点です。お出口は、進行方向の右側です。',
         'まもなく、しゅうてんです。おでぐちは、しんこうほうこうの みぎがわです。',
         tr('即將抵達終點站，車門將在行進方向的右側開啟。','We are approaching the last stop. Doors will open on the right in the direction of travel.','列車が進む向きに体を向けると、右手のドアが開きます。'),
         '右側・左側',tr('右側、左側','right, left','みぎがわ・ひだりがわ'))]

    def examples():
        return ''.join(f"""
  <article class="phrase"><h3><span>0{i}</span>{name}</h3>
    <p class="jp" lang="ja">{example}</p><p class="reading" lang="ja">{reading}</p>
    <p>{meaning}</p><p class="vocab"><b lang="ja">{term}</b> {tip}</p></article>"""
                       for i, (name,example,reading,meaning,term,tip) in enumerate(phrases, 1))

    questions = [
        (tr('星期六從中野到高圓寺，這三班要選哪一班？','It’s Saturday. Which train stops at Kōenji after Nakano?','土曜日に中野から高円寺へ。どれに乗りますか？'),
         ['中央特快', '中央・総武線 各駅停車', '快速'], 1,
         tr('週六的快速通過高圓寺，黃色的各站停車有停。','The Rapid skips Kōenji on Saturdays. The yellow Local calls there.','土曜の快速は高円寺を通過します。黄色の各駅停車なら停まります。')),
        (tr('從品川出發，哪一班會停立會川？','Which of these Keikyū trains calls at Tachiaigawa?','品川から立会川に停まるのはどれ？'),
         ['急行','快特','特急'], 0,
         tr('急行停立會川，特急和快特都通過。普通車也可以搭。','The Express stops there, as does the Local. Tokkyū and Kaitoku both pass through.','急行と普通が停車します。特急と快特は通過します。')),
        (tr('羽田機場第 3 航廈搭「エアポート快特」進市區，下一站在哪裡？','On an Airport Kaitoku heading into town from Terminal 3, what is the next stop?','第3ターミナルから都心方面のエアポート快特に乗車。次の停車駅は？'),
         ['天空橋','京急蒲田','品川'], 2,
         tr('這班機場快特通過京急蒲田。','The Airport Kaitoku skips Keikyū Kamata.','エアポート快特は京急蒲田を通過します。')),
        ('「中野を出ますと、三鷹まで停まりません。」'+tr('中野之後停哪裡？',' Which station follows Nakano?',' 次の停車駅は？'),
         ['荻窪','三鷹','吉祥寺'], 1,
         tr('「まで停まりません」表示中途都不停。','まで停まりません means there are no stops before the named station.','三鷹までの途中駅には停車しません。')),
        ('「羽田空港行きの急行です。」'+tr('哪一個詞是列車種別？',' Which term describes the service?',' 種別を示す言葉は？'),
         ['羽田空港','行き','急行'], 2,
         tr('羽田機場是目的地，急行是列車種別。','Haneda Airport is the destination. 急行 means Express.','羽田空港は行き先で、急行が列車種別です。')),
        (tr('哪一個是北越急行曾經用過的種別名稱？','Which label did Hokuetsu Express use for the Snow Rabbit?','北越急行のスノーラビットで使われた種別は？'),
         ['超快速','新快速','中央特快'], 0,
         tr('「超快速スノーラビット」的定期班次在 2023 年結束。','The regular Super Rapid Snow Rabbit service ended in 2023.','超快速スノーラビットの定期運転は2023年に終了しました。'))]
    quiz_data = dict(questions=questions, correct=tr('答對了','Correct','正解'),
                     solution=tr('答案是','Answer','正解は'), next=tr('下一題','Next','次の問題'),
                     restart=tr('再練一次','Try again','もう一度'),
                     finish=tr('看結果','See results','結果を見る'),
                     done=tr('練習完成','Practice complete','練習終了'),
                     review=tr('複習停站表','Review the stops','停車駅を見直す'))

    section_names = ''.join(f'<button type="button" data-show="{k}" aria-controls="section-{k}" aria-pressed="{str(i==0).lower()}">{tr(*item["label"])}</button>'
                            for i, (k,item) in enumerate(SECTIONS.items()))
    return f"""<!doctype html>
<html lang="{LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{escape(title)}｜JR・京急｜SecTools.tw</title>
<meta name="description" content="{escape(meta)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{alternatives(site,PATH)}
<meta property="og:type" content="article"><meta property="og:url" content="{url}">
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(meta)}">
<meta property="og:image" content="{site}/og/{lang}-chuo.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#fbfaf5"><link rel="icon" href="/icons/icon.svg">
<script type="application/ld+json">{compact(schema)}</script>
<link rel="stylesheet" href="/css/locale.css?v={REV}"><link rel="stylesheet" href="/css/japan-school.css?v=2027010413">
<script defer src="/js/locale.js?v={REV}"></script><script defer src="/js/japan-school.js?v={REV}"></script>
</head>
<body>
<header><div><a href="{href('/')}" aria-label="{tr('遊戲首頁','Game home','ホーム')}"><img width="36" height="36" src="/icons/icon.svg" alt=""></a>
<a class="brand" href="{href('/japan/')}">{network}</a>
{switch(lang,PATH)}</div></header>
<main>
<section class="hero"><div>
<small>JR <i></i> KEIKYU</small>
<h1>{escape(title)}</h1>
<p>{tr('星期六想在高圓寺下車，能搭中央線快速嗎？選一站，比較哪些車會停，再讀一段日文廣播。','Will the Rapid stop at Kōenji on Saturday? Pick a station, compare services and learn what to listen for on board.','土曜日の快速は高円寺に停まる？ 駅を選んで停車する列車を比べ、車内放送を読み解いてみましょう。')}</p>
</div></section>
<nav aria-label="{tr('頁面目錄','On this page','目次')}">{link(head,'#stops')}{link(tr('種別用語','Train types','種別の意味'),'#types')}{link(announcements,'#announcements')}{link(quiz,'#quiz')}</nav>
<section id="stops">
<div class="heading"><small>01</small><h2>{head}</h2></div>
<p class="intro">{tr('點選站名，查看在這一站停靠的列車。表格取自實際班次，未列出所有種別，搭車前請再查當天時刻表。',
'Select a station to see which trains call there. These examples cover selected services. Check the operator’s timetable for your travel date.',
'駅名を選ぶと、その駅に停まる列車を確認できます。実際の列車から一部の種別を抜粋しています。乗車日の時刻表もご確認ください。')}</p>
<div class="choices" role="group" aria-label="{tr('選擇路線','Choose a line','路線を選択')}" hidden>{section_names}</div>
{tables()}
</section>
<section id="types">
<div class="heading"><small>02</small><h2>{tr('特快、快特、特急，怎麼分？','Tokkai, Kaitoku or Tokkyū?','特快・快特・特急の違い')}</h2></div>
<dl>{dictionary()}</dl>
<div class="fares"><h3>{tr('還要再買一張票嗎？','Do I need an extra ticket?','追加のきっぷが必要？')}</h3>
<p>{tr('搭 JR 普通或快速的普通車自由席，乘車券就夠了。一般 JR 在來線特急還要特急券。京急要另外留意指定座席，例如部分快特的 Wing Seat 要加買 Wing Ticket。',
'An ordinary non-reserved seat on a JR Local or Rapid needs only the basic fare. A JR conventional Limited Express generally needs a limited express ticket as well. On Keikyū, look for reserved seating such as the Wing Seat on selected Kaitoku trains. That seat requires a Wing Ticket.',
'JRの普通・快速の普通車自由席なら乗車券だけで利用できます。JRの在来線特急は原則として別に特急券も必要です。京急では、一部の快特にあるウィング・シートを利用する場合、別途Wing Ticketが必要です。')}</p>
<p class="refs">{link('JR東日本','https://www.jreast.co.jp/kippu/03.html')} · {link('JR西日本 Aシート','https://www.jr-odekake.net/railroad/service/suwaloca/')} · {link('京急 Wing','https://kquick.keikyu.co.jp/pc/guide')}</p></div>
<p class="refs">{tr('種別資料','Further reading','種別の資料')}　{link('JR 東京駅',JR+'timetable/list1039.html')} · {link('京急','https://www.keikyu.co.jp/ride/kakueki/')} · {link('北越急行 スノーラビット PDF','https://www.hokuhoku.co.jp/press/20240701.pdf#page=3')}</p>
</section>
<section id="announcements">
<div class="heading"><small>03</small><h2>{announcements}</h2>
<button id="kana" type="button" hidden aria-pressed="true">{tr('假名','Kana','読み方')}</button></div>
<p class="intro">{tr('以下是為練習寫的廣播例句。實際用語、開門側與轉乘資訊請以當班列車為準。','These are original practice sentences. Follow the announcements on your train for actual door and transfer information.','学習用に作成した例文です。実際の言い回しやドアの位置、お乗り換えは当日の案内に従ってください。')}</p>
<div class="phrases">{examples()}</div>
</section>
<section id="quiz">
<div class="heading"><small>04</small><h2>{quiz}</h2></div>
<script type="application/json" id="questions">{compact(quiz_data)}</script>
<div id="practice" hidden><div class="progress"><b id="step"></b><progress aria-label="{quiz}" max="6" value="0"></progress></div>
<h3 id="prompt" tabindex="-1"></h3><div id="options"></div>
<div id="feedback" role="status" aria-live="polite"></div><button type="button" id="next" hidden></button></div>
<noscript>{''.join(f'<details><summary>{q}</summary><p>{opts[correct]}　{why}</p></details>' for q,opts,correct,why in questions)}</noscript>
</section>
<section class="drive">
<h2>{tr('選一段路，換你開車','Take the controls','運転してみよう')}</h2>
<p>{tr('從這裡選線發車，跟著日文字幕練習聽廣播。停站與時刻採遊戲設定。','Choose a line to practise with Japanese subtitles. Stops and schedules are simulated.','路線を選び、ふりがな付きの字幕で車内放送を聞いてみましょう。時刻表と停車駅はゲーム用です。')}</p>
<div>{''.join(f'<a href="{href("/"+k+"/")}?pa=1"><img loading="lazy" src="/art/thumbs/{k}.webp" alt="">{LINES[k]["names"][idx].split("・")[0].split(" · ")[0]}</a>' for k in SECTIONS)}</div>
</section>
</main>
<footer>{link(network,href('/japan/'))}{link(tr('日本列車圖鑑','Japanese train guide','日本の車両図鑑'),href('/trains/japan/'))}{brand('guide',lang)}</footer>
</body></html>
"""
