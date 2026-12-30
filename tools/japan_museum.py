"""A self-contained, trilingual exhibition for /museum/japan/."""
from html import escape

# Each stop keeps its references alongside the exhibit. PDF fragments open the
# relevant page in viewers that support it.
MLIT = 'https://www.mlit.go.jp/'
EAST = 'https://www.jreast.co.jp/'
HISTORY = MLIT + 'common/000227427.pdf#page='
TOKAIDO = 'https://recommend.jr-central.co.jp/gooddayexpress/history/'

# year, short label, title, story, caption, references
# The | in a heading marks a natural wrap point in narrow columns.
STOPS = [
    (1872, ('開業', 'Opening', '開業'),
     ('新橋到橫濱，|最初的 29 公里', 'The first 29 kilometres', '新橋から横浜へ、|最初の29キロ'),
     ('1872 年 10 月 14 日，新橋與橫濱之間舉行鐵路開業典禮。翻開明治初年的年表，卻會看到「九月十二日」。兩個日期指的是同一天，前者用陽曆，後者用當時日本通行的舊曆。今天日本在 10 月 14 日慶祝「鐵道之日」。',
      'Japan celebrated the opening of the railway from Shimbashi to Yokohama on 14 October 1872. A contemporary record might say the twelfth day of the ninth month. Both dates mark the same ceremony, one in the Gregorian calendar and one in the calendar Japan used at the time. Japan still marks Railway Day on 14 October.',
      '1872年10月14日、新橋と横浜を結ぶ鉄道の開業式が行われました。当時の記録にある日付は明治5年9月12日。これを太陽暦に直すと10月14日になります。今もこの日は「鉄道の日」として親しまれています。'),
     ('開業紀念票設計稿，日期採陽曆', 'An imagined commemorative ticket with the Gregorian date', '太陽暦の日付を入れた記念きっぷの創作図'),
     [(HISTORY+'1', ('國土交通省・鐵道年表', 'MLIT · Railway chronology', '国土交通省・鉄道主要年表')),
      (MLIT+'tetudo/tetudo_tk1_000004.html', ('鐵道之日', 'Railway Day', '鉄道の日'))]),
    (1902, ('江之電', 'Enoden', '江ノ電'),
     ('電車跟著街道轉彎', 'A railway that bends with the road', '道に合わせて曲がる江ノ電'),
     ('私鐵江之電從藤澤到江之島起步，1910 年全線通到鎌倉的小町。從江之島往鎌倉，在龍口寺前的路口，電車貼著舊公路的走向連轉兩個彎。這段 S 形軌道的曲線半徑只有 28 公尺。坐在車尾，轉彎時試著從側窗找找車頭。',
      'The privately operated Enoden opened between Fujisawa and Enoshima. By 1910 it reached Komachi in Kamakura. Near Ryūkōji Temple the tracks follow the old road through an S-bend with a radius of just 28 metres. From the rear of the train, look out the side window for the leading car as it rounds the bend.',
      '私鉄の江ノ電は藤沢から江ノ島までの区間で開業し、1910年に鎌倉の小町まで全通しました。江ノ島から鎌倉へ向かう途中、龍口寺前交差点では旧道に沿って半径28メートルのS字カーブを通ります。後ろの車両の窓から、カーブを進む先頭車を探してみてください。'),
     ('江之電沿海段', 'Enoden by the sea', '海沿いを走る江ノ電'),
     [('https://enoden.co.jp/fan/museum/facilities/', ('江之電博物館・鐵道設施', 'Enoden Museum · Track and structures', '江ノ電博物館・鉄道施設情報'))]),
    (1925, ('山手線', 'Yamanote', '山手線'),
     ('山手線終於繞成一圈', 'The last link in the Yamanote loop', '山手線が輪になった日'),
     ('1919 年從中野搭中央線，列車會經新宿、御茶之水到東京，再接上山手線，往品川方向繞行到上野。當時從東京到上野竟然得繞這麼遠！直到 1925 年，上野與東京間的高架線完工，山手線才開始環狀運轉。',
      'In 1919 a train from Nakano ran through Shinjuku and Ochanomizu to Tokyo, then joined the Yamanote Line. To reach Ueno it went the long way round via Shinagawa. In 1925 the elevated tracks between Ueno and Tokyo finally closed the gap, allowing trains to run a complete circuit.',
      '1919年、中野を出た中央線の電車は新宿、御茶ノ水を経て東京へ。そこから山手線に入り、品川方面へぐるりと回って上野まで走りました。1925年、上野と東京の間に高架線が完成し、山手線の環状運転が始まりました。'),
     ('今日的山手線', 'The Yamanote Line today', '現在の山手線'),
     [(EAST+'tokyomovinground/exhibition/yamafes/pdf/yamafes2025leaflet.pdf#page=1', ('JR 東日本・環狀運轉百年', 'JR East · A century of the loop', 'JR東日本・環状運転100周年'))]),
    (1949, ('國鐵', 'JNR', '国鉄'),
     ('國有化與國鐵，|隔了 43 年', 'Two dates for a national railway', '鉄道国有法から|国鉄発足までの43年'),
     ('1906 年《鐵道國有法》公布後，政府陸續買下 17 家主要私鐵。到了 1949 年 6 月 1 日，經營國營鐵路的責任才交給新成立的公共企業體「日本國有鐵道」，簡稱國鐵（JNR）。同年 9 月，東京與大阪之間恢復特急服務，車名叫「平和」，後來改稱「燕」。',
      'The Railway Nationalization Act of 1906 led the government to acquire 17 major private railways. It took another 43 years for Japanese National Railways (JNR) to take over the state railways as a public corporation on 1 June 1949. That September the Heiwa restored limited express service between Tokyo and Osaka. It was later renamed Tsubame, the swallow.',
      '1906年の鉄道国有法公布後、国は主要私鉄17社を買収しました。そこから43年後の1949年6月1日、国の鉄道事業を受け継ぐ公共企業体「日本国有鉄道」（国鉄）が発足。同じ年の9月には東京と大阪を結ぶ特急「へいわ」が復活し、のちに「つばめ」と名を変えました。'),
     ('東京與大阪間的特急列車名變遷，車牌為示意設計', 'Two names for the Tokyo–Osaka express, shown on imagined train plates', '東京と大阪を結んだ特急の愛称の変遷。愛称板はイメージです'),
     [(HISTORY+'3', ('國土交通省・國有化', 'MLIT · Nationalization', '国土交通省・鉄道国有法')),
      (HISTORY+'7', ('國鐵成立與特急復駛', 'JNR and the Heiwa', '国鉄発足と特急復活'))]),
    (1964, ('新幹線', 'Shinkansen', '新幹線'),
     ('往返東京和新大阪，|省下 100 分鐘', 'A round trip gets 100 minutes shorter', '東京と新大阪の往復で|100分の短縮'),
     ('東海道新幹線開業時，圓鼻的 0 系從東京跑到新大阪，最快要 4 小時。隔年單程縮短為 3 小時 10 分。搭最快的班次來回，旅客就多出 1 小時 40 分鐘，足夠在回程前慢慢吃一頓晚餐。',
      'When the Tokaido Shinkansen opened, the fastest trip from Tokyo to Shin-Osaka took four hours on a round-nosed Series 0. A year later it took three hours and ten minutes. On a return trip, those two savings of 50 minutes left time for a leisurely dinner before heading home.',
      '東海道新幹線の開業当時、丸い鼻の0系が東京と新大阪を最速4時間で結びました。翌年には片道3時間10分に。往復で浮いた1時間40分があれば、帰りの列車に乗る前にゆっくり夕食を楽しめます。'),
     ('東京至新大阪，歷年最快單程所需時間', 'Fastest one-way journey from Tokyo to Shin-Osaka', '東京から新大阪までの片道最短所要時間'),
     [(TOKAIDO, ('JR 東海・新幹線的歷程', 'JR Central · Shinkansen history', 'JR東海・新幹線の歩み'))]),
    (1987, ('JR', 'JR', 'JR'),
     ('車票上的 JR |是哪一家公司？', 'Which JR is on your ticket?', 'きっぷに書かれた|JRはどの会社？'),
     ('1987 年 4 月 1 日，國鐵分割民營化。客運按地區分給六家公司，貨運則由 JR 貨物接手。一趟從東京搭新幹線到新大阪的旅行，出發前搭的山手線屬於 JR 東日本，換乘的東海道新幹線由 JR 東海經營。',
      'On 1 April 1987 JNR was split up and privatized. Six regional companies took over passenger services, while JR Freight took over freight trains. If you ride the Yamanote Line to Tokyo Station and change to the Tokaido Shinkansen for Shin-Osaka, you switch from JR East to JR Central right there in the station.',
      '1987年4月1日、国鉄が分割民営化され、旅客輸送を地域別の6社が、貨物輸送をJR貨物が引き継ぎました。山手線で東京駅に着き、新大阪行きの東海道新幹線に乗り換えると、同じ東京駅の中でJR東日本からJR東海へと利用する会社が変わります。'),
     ('承接國鐵運輸業務的七家 JR 公司', 'The seven JR companies that took over train operations', '国鉄の輸送を引き継いだJRの7社'),
     [(MLIT+'hakusyo/transport/shouwa61/ind000202/001.html', ('運輸白皮書・國鐵改革', 'Transport white paper · JNR reform', '運輸白書・国鉄改革')),
      (MLIT+'hakusyo/transport/heisei10/index2014/1020141.html', ('JR 各公司', 'JR companies', 'JR各社'))]),
    (1998, ('羽田', 'Haneda', '羽田'),
     ('京急開往羽田，|為何先到第 3 航廈？', 'Why does Keikyu reach Terminal 3 first?', '京急で羽田へ。|なぜ第3ターミナルが先？'),
     ('1998 年 11 月 18 日，京急空港線延伸到羽田機場站，也就是今天的第 1・第 2 航廈站。原來的羽田站在同一天改名為天空橋。2010 年 10 月，兩站之間增設國際線航廈站，後來改稱第 3 航廈站。所以從京急蒲田往機場，過了天空橋就先到第 3 航廈。',
      'On 18 November 1998, Keikyu extended the Airport Line to Haneda Airport Station, now Terminals 1 & 2. The old Haneda station became Tenkūbashi that same day. In October 2010 a new station for the international terminal opened between them. Today it’s called Terminal 3, the first airport stop from Keikyu Kamata.',
      '1998年11月18日、京急空港線は羽田空港駅（現在の羽田空港第1・第2ターミナル駅）まで延伸し、同日、羽田駅は天空橋駅に改称されました。2010年10月、両駅の間に羽田空港国際線ターミナル駅が開業。これが現在の羽田空港第3ターミナル駅です。京急蒲田から向かうと第3ターミナルが先に来る理由がわかります。'),
     ('今日的京急空港線', 'Keikyu Airport Line today', '現在の京急空港線'),
     [('https://www.keikyu.co.jp/history/chronology07.html', ('京急集團年表', 'Keikyu chronology', '京急グループ年表')),
      ('https://www.keikyu.co.jp/ride/kakueki/KK15.html', ('京急・天空橋站', 'Keikyu · Tenkūbashi', '京急・天空橋駅'))]),
    (2001, ('Suica', 'Suica', 'Suica'),
     ('東京近郊 424 站，感應進站', 'A tap at 424 stations', '首都圏の424駅でタッチ'),
     ('2001 年 11 月 18 日，JR 東日本在東京近郊的 424 座車站推出 Suica。把卡片靠近讀卡機就能通過閘門。翻到當年的公告，還能看到一行今天讀來很有年代感的提醒，開辦時新幹線不能使用 Suica。',
      'On 18 November 2001 JR East launched Suica at 424 stations around Tokyo. Passengers could now tap a contactless card at the gate. One small line in the original announcement gives away the era. At launch, Suica could not be used on the Shinkansen.',
      '2001年11月18日、JR東日本は東京近郊の424駅でSuicaのサービスを始めました。カードを読み取り部にタッチするだけで改札を通れるようになりました。当時の発表を読み返すと、サービス開始時には新幹線で使えなかったこともわかります。'),
     ('非接觸式 IC 卡與感應區示意', 'Contactless fare card and reader, illustrated', '非接触ICカードと読み取り部のイメージ'),
     [(EAST+'press/2001_1/20010904/index.html', ('JR 東日本・Suica 啟用公告', 'JR East · Suica launch notice', 'JR東日本・Suica導入発表'))]),
    (2020, ('N700S', 'N700S', 'N700S'),
     ('停電時，|新幹線怎麼移動？', 'How can a train move in a blackout?', '停電したら|新幹線はどう動く？'),
     ('2020 年投入營運的 N700S 有一項從月台看不見的設計。遇上長時間停電，車載電池能供電給馬達，讓列車低速駛離隧道或橋梁，移到旅客比較容易疏散的地方。這套系統的本領，在慢速行駛時才顯現。',
      'The N700S entered service in 2020 with a feature you can hardly see from the platform. During a prolonged power outage, onboard batteries can feed the motors. The train can then move slowly out of a tunnel or off a bridge to a place where passengers can leave more easily.',
      '2020年に営業運転を始めたN700Sには、ホームからは見えにくい工夫があります。長時間の停電が起きたとき、車載バッテリーからモーターに電気を送って低速で走行できます。トンネルや橋を抜け、乗客が避難しやすい場所まで移動するための仕組みです。'),
     ('東海道新幹線', 'The Tokaido Shinkansen', '東海道新幹線'),
     [(TOKAIDO, ('JR 東海・N700S 開始營運', 'JR Central · N700S debut', 'JR東海・N700Sの営業開始')),
      ('https://jr-central.co.jp/news/release/_pdf/000036723.pdf#page=2', ('電池自走系統圖解', 'Battery propulsion diagram', 'バッテリー自走システムの図解'))])
]

# Original cover illustration. Reuse the coach, bridge arches, and woodcut
# texture without adding external requests or an animation loop.
COVER = '''<svg class="jm-cover" viewBox="0 0 660 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs>
<pattern id="jm-water" width="92" height="14" patternUnits="userSpaceOnUse"><path d="M4 4h40m10 0h5m-30 6h50" stroke="#80b7b6" stroke-width="2"/></pattern>
<pattern id="jm-span" width="112" height="78" patternUnits="userSpaceOnUse"><path fill="#102e3b" d="M0 0H112V78H102V60A46 46 0 0 0 10 60V78H0Z"/><path fill="none" stroke="#536564" stroke-width="4" d="M4 78V60A52 52 0 0 1 108 60V78"/></pattern>
<g id="jm-coach">
<rect y="178" x="2" width="120" height="42" rx="4" fill="#9c412c"/>
<path d="M0 180q0-7 10-7h104q10 0 10 7zM0 216h124v6H0zM-8 214H2v5H-8" fill="#102e3b"/>
<path d="M6 184h112v21H6z" fill="#f4d394"/>
<path d="M13 185v19m14-19v19m14-19v19m14-19v19m14-19v19m14-19v19m14-19v19m14-19v19" stroke="#183844" stroke-width="10"/>
<path d="M6 210h112" stroke="#ddab66" stroke-width="2"/>
<circle cx="18" cy="222" r="8"/><circle cx="106" cy="222" r="8"/>
</g></defs>
<path fill="#f7e4bc" d="M0 0H660V310H0Z"/><circle cx="440" cy="92" r="70" fill="#ca4a30"/>
<path fill="#f7e4bc" d="M325 60h105l-8 5H325zM344 68h67v2H344zM463 90h121v6H463zM490 85h70v2h-70z"/>
<path fill="#548487" d="M0 178Q160 140 292 52L310 55 321 52Q461 144 660 171V240H0Z"/>
<path fill="#fff6df" d="M203 105Q247 82 292 52L310 55 321 52Q359 76 398 95L350 81 371 99 328 76 341 94 313 76 305 103 296 80 250 114 265 91 228 106 254 83Z"/>
<path fill="#315b68" d="M0 150l75-23 43 11 35-5 49 17 32-5 73 19 36-17 52 1 44-19 34 4 51-26 58 12 78-25v92H0Z"/>
<path fill="#377985" d="M0 181H660V310H0Z"/><path fill="url(#jm-water)" d="M0 184H660V310H0Z"/>
<path fill="#f9efd8" d="M113 169q-8-19 11-27-2-17 20-17 14-25 42-14 13-20 48-13 19-13 43 1 30-1 45 7H218q-4 16-37 12-6 13-33 16-11 9-21 14l-5 21z"/>
<path fill="url(#jm-span)" d="M0 234H660V310H0Z"/>
<g fill="#102e3b"><use href="#jm-coach" x="237"/><use href="#jm-coach" x="369"/><use href="#jm-coach" x="501"/><use href="#jm-coach" x="633"/>
<path d="M92 220v-9h8v-26h10v-20h-4v-5h24v5h-5v20h13v-8q6-9 14 0v8h19v-17h-5v-5h59v5h-5v43h9v9z"/>
<path d="M178 171h14v17h-14zm19 0h14v17h-14z" fill="#e5b36a"/>
<circle cx="109" cy="221" r="9"/><circle cx="146" cy="216" r="14"/><circle cx="180" cy="216" r="14"/><circle cx="213" cy="221" r="9"/>
<path stroke="#f1bc71" stroke-width="3" d="M100 205h119m-78 11h42M111 190h58"/>
<path d="M0 230H660V236H0Z"/></g>
<path stroke="#9b503b" stroke-width="3" d="M0 230H660"/>
</svg>'''

ART = {1902:'enoden', 1925:'yamanote', 1998:'haneda', 2020:'shinkansen'}
MODELS = {
    1902: [('enoden300','300'), ('enoden1000','1000'), ('enoden10','10'), ('enoden500','500')],
    1925: [('e235','E235'), ('e233chuo','E233 · 中央線')],
    1964: [('japan/class-2571899','0系'), ('japan/class-15298','500系')],
    1987: [('e233keiyo','E233 · 京葉線')],
    1998: [('kk1000','1000')],
    2020: [('n700s','N700S')]
}


def exhibit(year, tr):
    """Render artwork or a labelled exhibit. The time chart is also text."""
    if year in ART:
        return f'<img src="/art/{ART[year]}.webp" loading="lazy" width="600" height="300" alt="">'
    if year == 1872:
        return '''<div class="jm-ticket" lang="ja">
          <span>新橋</span><b>29 km</b><span>横浜</span>
          <small>1872.10.14</small></div>'''
    if year == 1949:
        return '''<div class="jm-plates" lang="ja"><span>へいわ<small>HEIWA</small></span>
          <span>つばめ<small>TSUBAME</small></span></div>'''
    if year == 1964:
        rows = ''.join(f'<div><time>{y}</time><i style="width:{minutes / 240:.2%}"></i>'
                       f'<b>{minutes // 60} h {minutes % 60:02} min</b></div>'
                       for y, minutes in [(1964,240), (1965,190), (1992,150), (2020,141)])
        return f'<div class="jm-times">{rows}</div>'
    if year == 1987:
        areas = tr(('北海道 東日本 東海 西日本 四國 九州', 'Hokkaido East Central West Shikoku Kyushu',
                    '北海道 東日本 東海 西日本 四国 九州')).split()
        freight = tr(('JR 貨物', 'JR Freight', 'JR貨物'))
        labels = ''.join(f'<span>JR {area}</span>' for area in areas)
        return f'<div class="jm-regions">{labels}<b>{freight}</b></div>'
    if year == 2001:
        return '''<svg viewBox="0 0 320 150" aria-hidden="true">
          <path fill="#144452" d="M94 113l30-24h114l35 24v17H94z"/>
          <rect x="94" y="113" width="179" height="23" rx="6" fill="#15303d"/>
          <ellipse cx="181" cy="101" rx="37" ry="8" fill="#78dbdd"/>
          <ellipse cx="181" cy="100" rx="28" ry="5" fill="#faf9e6"/>
          <g stroke="#137066" fill="none" stroke-width="3" stroke-linecap="round">
            <path d="M156 86q24-10 48 0m-42-8q18-8 36 0m-28-8q10-5 20 0"/></g>
          <g transform="rotate(-16 118 55)">
            <rect x="32" y="10" width="141" height="74" rx="9" fill="#3b806d"/>
            <path d="M32 33H173" stroke="#dcebb3" stroke-width="8"/>
            <text x="49" y="70" font-family="Georgia,serif" font-size="21" fill="#fff">IC</text>
            <path d="M84 64h30m6 0h10m5 0h20" stroke="#b7e0c9" stroke-width="4"/>
          </g></svg>'''
    raise ValueError(year)


def render(lang):
    index = {'zh':0, 'en':1, 'ja':2}[lang]
    prefix = '' if lang == 'zh' else '/' + lang

    def tr(values):
        return values[index]

    heading = tr(('日本鐵道歷史館', 'Japan Railway History', '日本鉄道歴史館'))
    title = heading + tr(('｜從新橋到橫濱的第一段鐵路、國鐵與新幹線',
                          ' | From Shimbashi to the Shinkansen',
                          '｜新橋・横浜間の開業から国鉄、JR、新幹線まで'))
    description = tr(('從 1872 年新橋與橫濱間的開業典禮，到搭載電池的 N700S。透過九段故事與圖解，認識江之電、山手線、京急空港線、國鐵、東海道新幹線、JR 與 Suica 的歷史。',
                      'Explore nine moments in Japanese railway history, from the 1872 opening to the N700S, with Enoden, the Yamanote Line, Keikyu at Haneda, JNR, JR and Suica.',
                      '1872年の新橋・横浜間開業からN700Sまで。江ノ電の急カーブ、山手線の環状運転、京急空港線、国鉄とJR、東海道新幹線、Suicaの歴史を9つの物語と図解でたどります。'))
    intro = tr(('山手線為什麼要到 1925 年才繞成一圈？從明治時代的第一段鐵路，到會用電池行駛的新幹線，沿著年表讀九個故事。',
                'Why did the Yamanote loop take until 1925 to close? Follow nine stories from Japan’s first railway to the N700S.',
                '山手線が輪になったのは、なぜ1925年？ 明治の鉄道開業から新幹線まで、9つの物語をたどります。'))
    nav = tr(('選擇年代', 'Choose a year', '年代を選ぶ'))
    sources = tr(('資料來源', 'Sources', '出典'))
    game = tr(('遊戲插畫', 'Game illustration', 'ゲームイラスト'))
    models = tr(('相關車型', 'Related trains', '関連車両'))
    back = tr(('回到年表', 'Back to timeline', '年表に戻る'))
    drives = {
        1925: ('yamanote', ('試駕山手線', 'Drive the Yamanote Line', '山手線を運転')),
        1998: ('haneda', ('試駕京急空港線', 'Drive the Airport Line', '京急空港線を運転')),
        2020: ('shinkansen', ('試駕東海道新幹線', 'Drive the Tokaido Shinkansen', '東海道新幹線を運転')),
    }
    links, exhibits = [], []
    for year, label, name, story, caption, refs in STOPS:
        links.append(f'<a href="#year-{year}"><b>{year}</b><span>{tr(label)}</span></a>')
        citations = ''.join(f'<a href="{escape(url)}">{escape(tr(text))}{"&nbsp;(PDF)" if ".pdf" in url else ""}</a>'
                            for url, text in refs)
        figure = exhibit(year, tr)
        note = (game + ' · ' if year in ART else '') + tr(caption)
        related = ''
        if year in MODELS:
            train_links = []
            for slug, number in MODELS[year]:
                if year == 1902:
                    number = tr(('江之電 '+number+' 型', 'Enoden '+number, '江ノ電'+number+'形'))
                elif year == 1998:
                    number = tr(('京急新 1000 形（2002 年）', 'Keikyu New 1000 (2002)', '京急新1000形（2002年）'))
                elif lang == 'en':
                    number = number.replace('系',' Series').replace('中央線','Chuo').replace('京葉線','Keiyo')
                train_links.append(f'<a href="{prefix}/trains/{slug}/">{number}</a>')
            if year in drives:
                route, action = drives[year]
                train_links.append(f'<a href="{prefix}/{route}/">{tr(action)}</a>')
            related = f'<div class="jm-models"><b>{models}</b>{"".join(train_links)}</div>'
        headline = escape(tr(name))
        if '|' in headline:
            headline = ''.join(f'<span>{part}</span>' for part in headline.split('|'))
        exhibits.append(f'''<article id="year-{year}" class="jm-stop" aria-labelledby="name-{year}">
          <div class="jm-copy"><h2 id="name-{year}"><time datetime="{year}">{year}</time>{headline}</h2>
            <p>{escape(tr(story))}</p></div>
          <figure><div class="jm-frame">{figure}</div><figcaption>{escape(note)}</figcaption></figure>
          <div class="jm-notes">{related}
            <div class="jm-actions"><details class="jm-refs">
              <summary aria-label="{year} · {sources}">{sources}</summary>{citations}
            </details><a href="#years">{back}</a></div>
          </div>
        </article>''')
    more = tr(('繼續參觀', 'Continue exploring', '次の展示へ'))
    destinations = [('/trains/japan/', ('日本列車圖鑑', 'Japanese train guide', '日本の車両図鑑')),
                    ('/japan/', ('日本鐵道路線', 'Japan rail routes', '日本の鉄道路線')),
                    ('/museum/', ('台灣鐵道歷史館', 'Taiwan railway history', '台湾鉄道歴史館'))]
    onward = ''.join(f'<a href="{prefix}{path}">{tr(text)}</a>'
                     for path, text in destinations)
    body = f'''<header class="jm-hero">
      <div><div class="eyebrow">JAPAN　/　1872 — 2020</div>
      <h1>{heading}</h1><p>{intro}</p></div>{COVER}</header>
      <nav id="years" aria-label="{nav}">{"".join(links)}</nav>
      <div class="jm-gallery">{"".join(exhibits)}</div>
      <nav class="jm-next" aria-label="{more}"><b>{more}</b>{onward}</nav>'''
    return title, description, heading, body
