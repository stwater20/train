"""Visible examples for the three journey planners. Reuse their routes, fares and URLs."""
from html import escape

SHEET = '<link rel="stylesheet" href="/css/route-choices.css?v=2026123101">'
PICKER = '<script defer src="/js/route-picker.js?v=2026123101"></script>'


def translator(lang):
    return lambda zh, en, ja: {'zh': zh, 'en': en, 'ja': ja}[lang]


def choices(heading, rows, note='', wrap=''):
    sections = []
    for label, tip, links in rows:
        actions = ''.join(f'<a href="{escape(url)}">{escape(text)}</a>' for url, text in links)
        sections.append(f'<div><h3>{escape(label)}</h3><p>{escape(tip)}</p><div class="choice-links">{actions}</div></div>')
    return (f'<section class="route-choices {wrap}"><h2>{escape(heading)}</h2>'
            + (f'<p>{escape(note)}</p>' if note else '')
            + '<div class="choice-list">' + ''.join(sections) + '</div></section>')


def japan_choices(lang, url, lines, trips):
    t = translator(lang)
    def trip(origin, dest, label):
        assert (origin, dest) in trips
        return url(origin, dest), label
    return choices(t('東京轉乘怎麼選？先看航廈和目的地', 'Tokyo connections by terminal and destination', '東京の乗り換えをターミナルと目的地で選ぶ'), [
        (t('羽田機場到東京站', 'Haneda to Tokyo Station', '羽田空港から東京駅へ'),
         t('從第 3 航廈搭東京單軌電車到濱松町，再轉 JR 山手線往東京。單軌電車三座航廈各有一站，回程請先看好機票上的航廈。', 'Ride the Tokyo Monorail from Terminal 3 to Hamamatsucho and change to the JR Yamanote Line for Tokyo. On the way back, each terminal has its own monorail stop.', '第3ターミナルから東京モノレールで浜松町へ。JR山手線に乗り換えて東京駅に向かいます。帰りは各ターミナルに別々の駅があるので、先に航空券を確認しましょう。'),
         [trip('羽田空港第3ターミナル', '東京', t('羽田 T3 到東京', 'T3 to Tokyo', '第3ターミナル発')),
          (lines['monorail']['source'], t('單軌電車時刻表', 'Monorail timetables', 'モノレール時刻表'))]),
        (t('成田機場到新宿或上野', 'Narita to Shinjuku or Ueno', '成田空港から新宿・上野へ'),
         t('帶行李去新宿，找開往新宿的成田特快 N’EX。目的地是 JR 上野站，可以搭 Skyliner 到日暮里換山手線。若約在京成上野站見，搭到終點即可。', 'With luggage for Shinjuku, look for a Shinjuku-bound Narita Express. For JR Ueno, change from the Skyliner to the Yamanote Line at Nippori. Meeting at Keisei Ueno? Stay aboard to the terminus.', '荷物が多ければ新宿方面の成田エクスプレスが便利です。JR上野駅へはスカイライナーを日暮里で降りて山手線に乗り換えます。京成上野駅での待ち合わせなら終点まで乗車しましょう。'),
         [trip('成田空港', '新宿', t('第 1 航廈到新宿', 'T1 to Shinjuku', '第1から新宿')),
          trip('空港第2ビル', '上野', t('第 2、3 航廈到 JR 上野', 'T2/3 to JR Ueno', '第2・3からJR上野')),
          (lines['nex']['source'], 'N’EX'), (lines['skyliner']['source'], 'Skyliner')]),
        (t('鎌倉或江之島先下車？', 'Kamakura or Enoshima first?', '鎌倉と江ノ島、先に行くなら？'),
         t('東京站搭橫須賀線可先逛鎌倉，接著換江之電。想先到江之島，就搭東海道線到藤澤再轉江之電，從另一頭沿海岸走。', 'For Kamakura first, take the Yokosuka Line from Tokyo, then change to the Enoden. For Enoshima first, start on the Tokaido Line and join the Enoden at Fujisawa instead.', '鎌倉を先に歩くなら東京駅から横須賀線で鎌倉へ。江ノ島へ先に行くなら東海道線で藤沢まで行き、反対側から江ノ電に乗ります。'),
         [trip('東京', '鎌倉', t('東京到鎌倉', 'Tokyo to Kamakura', '東京から鎌倉')),
          trip('東京', '江ノ島', t('藤澤轉車', 'Via Fujisawa', '藤沢経由')),
          (lines['enoden']['source'], t('江之電各站時刻', 'Enoden timetables', '江ノ電時刻表'))])
    ])


def metro_choices(lang='zh'):
    from metro import slug, station_path
    from metro_fares import fare, minutes, trip
    t = translator(lang)
    def show(a, b):
        return f'/metro/?from={slug(a)}&to={slug(b)}'
    airport = '台北車站'
    price = fare(airport, '新北投')[0]
    duration = minutes(trip(airport, '新北投')['sec'])
    return choices(t('從台北車站出發，哪一站換車？', 'Where to change from Taipei Main Station', '台北駅からの乗り換え早見表'), [
        (t('桃園機場兩座航廈', 'Taoyuan Airport terminals', '桃園空港のターミナル'),
         t('從台鐵、高鐵或市區捷運下車，先沿機場捷運指標步行到 A1。第一航廈是 A12，第二航廈是 A13。機捷路線圖顯示站序，請另外查直達車停靠站與發車時間。', 'Allow walking time from TRA, THSR or Taipei Metro to Airport MRT A1. Get off at A12 for Terminal 1 or A13 for Terminal 2. The map shows the line in order. Check express stops and times with the operator.', '台鉄・高鉄・台北MRTから空港線のA1駅までの徒歩時間を見込みましょう。第1ターミナルはA12、第2はA13です。路線図は駅順です。直達車の停車駅と時刻は公式案内で確認してください。'),
         [(show(airport, '機場第一航廈'), t('第一航廈 A12', 'T1 · A12', '第1 · A12')),
          (show(airport, '機場第二航廈'), t('第二航廈 A13', 'T2 · A13', '第2 · A13')),
          ('https://www.tymetro.com.tw/tymetro-new/tw/_pages/travel-guide/A1', t('A1 官方時刻表', 'A1 timetable', 'A1時刻表'))]),
        (t('北投和新北投差一站', 'Beitou or Xinbeitou?', '北投と新北投の違い'),
         t(f'去溫泉區，先搭紅線到北投 R22，再轉支線到新北投 R22A。單程全票 {price} 元，約 {duration} 分鐘，含轉乘步行，另留候車時間。', f'Take the Red Line to Beitou R22, then the branch to Xinbeitou R22A for the hot springs. NT${price} and about {duration} minutes, including the walk to change trains. Allow extra time for waiting.', f'温泉街へは紅線の北投 R22 で支線に乗り換え、新北投 R22A へ。片道{price}台湾ドル、乗り換えの徒歩を含め約{duration}分。待ち時間は別です。'),
         [(show(airport, '新北投'), t('看轉乘方向', 'Route to Xinbeitou', '新北投への経路')),
          (f'/metro/fare/{slug(airport)}-{slug("新北投")}/', t('停靠站與票價', 'Fare and stops', '運賃と停車駅'))]),
        (t('淡水老街或漁人碼頭', 'Tamsui or Fisherman’s Wharf?', '淡水老街と漁人碼頭'),
         t('走老街可搭紅線到淡水。想搭輕軌看漁人碼頭，要提早一站在紅樹林下車，轉搭往淡水漁人碼頭的藍海線。輕軌段另計票價。', 'Stay on the Red Line to Tamsui for the old street. For the wharf by light rail, get off one stop earlier at Hongshulin. Take the Blue Coast Line toward Fisherman’s Wharf and budget separately for light rail.', '老街なら紅線の淡水駅へ。ライトレールで漁人碼頭へ行くなら、一つ手前の紅樹林駅で淡水漁人碼頭行きの藍海線に乗り換えます。運賃は別に確認しましょう。'),
         [(show(airport, '淡水'), t('到淡水', 'Tamsui', '淡水へ')),
          (show(airport, '淡水漁人碼頭'), t('到漁人碼頭', 'Wharf', '漁人碼頭へ')),
          (station_path('紅樹林'), t('紅樹林站', 'Hongshulin', '紅樹林駅'))])
    ], wrap='wrap')


def route_picker(od, lang='zh', cities=None):
    """Use only routes with timetable pages. The full directory works without JS."""
    t = translator(lang)
    cities = cities or {k: v['name'] for k, v in od['nodes'].items()}
    origins = {key.split('-')[0] for key in od['pairs']}
    options = ''.join(f'<option value="{key}">{escape(name)}</option>' for key, name in cities.items() if key in origins)
    return f'''<div id="od-picker" hidden>
      <label>{t('出發地', 'From', '出発地')}<select id="od-from">{options}</select></label>
      <button type="button" id="od-swap" aria-label="{t('交換起訖站','Reverse journey','出発地と目的地を入れ替え')}">⇄</button>
      <label>{t('目的地','To','目的地')}<select id="od-to"></select></label>
      <a id="od-view">{t('查時刻與票價','Times and fares','時刻と運賃')}</a>
    </div>'''


def rail_choices(od, lang='zh'):
    from live_route import summary, rt_path
    t = translator(lang)
    items = []
    for key, title, tip in [
        ('taipei-kaohsiung', t('台北到高雄', 'Taipei to Kaohsiung', '台北から高雄'),
         t('高鐵抵達左營，台鐵抵達高雄。若約在高雄車站碰面，搭高鐵還要加上轉乘時間。', 'THSR arrives at Zuoying, TRA at Kaohsiung. Allow time to transfer if meeting at Kaohsiung Station.', '高鉄は左営駅、台鉄は高雄駅に着きます。高雄駅で待ち合わせる場合、高鉄なら乗り換え時間も見込みましょう。')),
        ('taipei-taichung', t('台北到台中', 'Taipei to Taichung', '台北から台中'),
         t('高鐵台中站在烏日。去市區台中車站，可步行到台鐵新烏日站再搭區間車。', 'THSR Taichung is in Wuri. Walk to TRA Xinwuri for local trains to downtown Taichung Station.', '高鉄台中駅は烏日にあります。市街地の台中駅へ行くなら台鉄の新烏日駅まで歩き、区間車に乗り換えます。')),
        ('taipei-hualien', t('台北到花蓮', 'Taipei to Hualien', '台北から花蓮'),
         t('往花蓮查台鐵。先確認班次的行駛日，再比較抵達時間。晚一點出發的車也可能先到。', 'Take TRA to Hualien. Check operating days, then compare arrival times. A later departure can arrive earlier.', '花蓮へは台鉄を利用します。運転日を確認したら、到着時刻も比較しましょう。後発の列車が先着することもあります。'))
    ]:
        if key not in od['pairs']:
            continue
        route = summary(od, key)
        prices = []
        h, r = route.get('thsr', {}), route.get('tra', {})
        if h.get('fare', {}).get('std'):
            prices.append(t('高鐵標準車廂', 'THSR standard', '高鉄普通車') + f' NT${h["fare"]["std"]:,}')
        if r.get('mainfare') and r['main'] == '自強號':
            prices.append(t('台鐵自強號', 'TRA Tze-Chiang', '台鉄自強号') + f' NT${r["mainfare"][0]:,}')
        links = [(rt_path(key), t('去程班次', 'Outbound', '行き'))]
        reverse = '-'.join(reversed(key.split('-')))
        if reverse in od['pairs']:
            links.append((rt_path(reverse), t('回程班次', 'Return', '帰り')))
        items.append((title, tip + (' ' + ' · '.join(prices) if prices else ''), links))
    return choices(t('到站後還要轉車嗎？','Do you need a connection?', '到着後の乗り換えは必要？'), items,
                   t('以下為單程全票參考價，未含市區接駁。點選去程或回程查看各車次的行駛日。', 'Sample adult one-way fares exclude onward connections. Choose a direction to check operating days.', '片道の大人運賃の目安です。市内交通費は別途必要です。行き・帰りを選んで運転日を確認できます。'))
