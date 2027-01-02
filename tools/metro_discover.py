"""Short local walks for the static metro guide. All destinations come from
metro_data and metro_spots. Use services rather than line.codes for forks."""
from html import escape

from metro_data import LINES, STATIONS
from metro_spots import SPOTS


# Highlights in station order. Not every pair is on the same branch.
WALKS = {
    'c': ('C11 C14 C21',
          '在真愛碼頭看愛河流進高雄港，搭順行列車穿過駁二，到哈瑪星找舊鐵軌。再往北，過了內惟藝術中心，樹冠在車窗外連成一片。',
          'Watch the Love River meet the harbour at Love Pier. Ride clockwise through Pier-2 to the old tracks at Hamasen. Farther north, look for the canopy beyond Neiwei Arts Center.',
          '真愛碼頭で愛河が高雄港に注ぐ景色を眺めたら、時計回りで駁二を通り、哈瑪星の旧線路へ。さらに北の内惟芸術センターを過ぎると、車窓に緑のトンネルが広がります。'),
    'br': ('BR02 BR18 BR20',
           '從高架看水岸，再下車走近水邊。木柵有景美溪，文德和大湖公園則各有一座湖，兩站中間只隔著內湖站。',
           'Follow the water from the elevated line. Muzha overlooks the Jingmei River. Wende and Dahu Park each have a lake, with only Neihu Station between them.',
           '高架から水辺を眺めたら、降りて散策。木柵には景美渓、文徳と大湖公園にはそれぞれ湖があります。二つの湖の間は内湖駅を挟んで2駅です。'),
    'r': ('R06 R15 R25',
          '看建築可以從大安森林公園的下沉庭園開始，再搭到劍潭看像龍舟的站體。想把行程接到淡水河邊，往北還有關渡。',
          'Start with the sunken garden at Daan Park, then look up at Jiantan’s dragon-boat silhouette. Continue north to Guandu for a walk by the Tamsui River.',
          '建築を楽しむなら、大安森林公園のサンクンガーデンから龍舟を思わせる剣潭駅へ。さらに北へ向かうと、関渡で淡水河沿いを歩けます。'),
    'r22a': ('R22 R22A',
             '這一站的車程，適合接一段沿溪散步。在新北投先找公園裡的圖書館，再順著溪流往溫泉博物館和地熱谷走。',
             'Pair the one-stop ride with a walk upstream from Xinbeitou. Find the library in the park, then follow the creek toward the Hot Spring Museum and Thermal Valley.',
             'ひと駅乗ったら、新北投から川沿いを散歩。公園の図書館を起点に、北投温泉博物館や地熱谷へと上流に向かいます。'),
    'g': ('G01 G13 G19',
          '從新店的碧潭吊橋到松山的饒河街夜市，兩個終點各有去處。想在中途走一段老城區，就在北門下車看城門和老郵局。',
          'Bookend the day with Bitan Suspension Bridge at Xindian and Raohe Night Market at Songshan. For old Taipei in between, stop at Beimen for the city gate and post office.',
          '両端の新店には碧潭吊橋、松山には饒河街夜市。途中で台北の旧市街を歩くなら、北門で降りて城門と郵便局を訪ねてみてください。'),
    'g03a': ('G03 G03A',
             '同樣想看新店溪，搭到小碧潭可以走往陽光橋。若想走碧潭吊橋，從七張選往新店的主線。',
             'For Sunshine Bridge over the Xindian River, take the branch to Xiaobitan. For Bitan Suspension Bridge, stay on the main line toward Xindian at Qizhang.',
             '新店渓の陽光橋へは小碧潭行きの支線で。碧潭吊橋に行くなら、七張で新店行きの本線を選びます。'),
    'o': ('O12 O18 O54',
          '大橋頭一帶可以散步逛迪化街。過河前先看列車終點，逛新莊廟街搭往迴龍的車，想看蘆洲機廠一帶就選蘆洲方向。',
          'Explore Dihua Street from Daqiaotou. Before crossing the river, choose Huilong for Xinzhuang’s temple street or Luzhou for the depot area at the terminus.',
          '大橋頭から迪化街を散歩。川を渡る前に、新荘の廟街へは迴龍行き、蘆洲の車両基地周辺へは蘆洲行きを選びます。'),
    'bl': ('BL10 BL11 BL17',
           '龍山寺與西門只差一站，從剝皮寮的街屋逛到西門紅樓。再往東搭到國父紀念館，可以把松菸的老廠房也排進行程。',
           'Longshan Temple and Ximen are one stop apart. Visit the old shop houses of Bopiliao and the Red House, then head east to Sun Yat-Sen Memorial Hall for the old Songshan factory buildings.',
           '龍山寺と西門の間はひと駅。剝皮寮の町家と西門紅楼を見たら、東へ進んで国父紀念館で降り、松山文創園区の旧工場へ。'),
    'y': ('Y08 Y09 Y16',
          '十四張的老屋和板橋的車站特區，記錄了不同年代的新北。從十四張搭往板橋，下一站秀朗橋還能接上新店溪岸。',
          'Compare the old houses at Shisizhang with the modern station district at Banqiao. One stop from Shisizhang toward Banqiao, Xiulang Bridge leads to the Xindian River.',
          '十四張の古い家並みと板橋の新しい駅前を見比べる旅。十四張から板橋方面へひと駅の秀朗橋では、新店渓の岸辺へ出られます。'),
    'v': ('V01 V09 V26',
          '想在河口看夕陽，從紅樹林搭往淡水漁人碼頭的車。經過濱海沙崙後兩條路線分開，開往崁頂的車就不經情人橋了。',
          'For sunset at the river mouth, board a Fisherman’s Wharf train at Hongshulin. The routes split after Binhai Shalun. Kanding trains do not go to Lover’s Bridge.',
          '河口の夕日を目指すなら、紅樹林から淡水漁人碼頭行きへ。濱海沙崙の先で分岐し、崁頂行きは情人橋まで行きません。'),
    'k': ('K01 K07 K09',
          '從雙城的山坡社區一路往河邊走。想在草地野餐就選陽光運動公園站，想從車上看列車過新店溪，就再往十四張搭。',
          'Ride downhill from Shuangcheng. Get off at Sunshine Sports Park for a picnic on the grass, or stay on to Shisizhang to cross the Xindian River by tram.',
          '双城の丘から川の方へ。芝生でピクニックをするなら陽光運動公園駅へ。車窓から新店渓を渡る景色を楽しむなら、そのまま十四張まで乗ります。'),
    'lb': ('LB06 LB08 LB09',
           '三峽老街看牌樓，到了鶯歌換看陶器。鶯歌車站和陶瓷老街是相鄰兩站，想逛尖山埔路可選後者。',
           'Look for decorated façades in Sanxia and pottery in Yingge. Yingge Station and Yingge Ceramics Old Street are adjacent stops. Choose the latter for Jianshanpu Road.',
           '三峡老街で飾りのある建物を見たら、鶯歌で陶器を探してみましょう。鶯歌車站と陶瓷老街は隣同士。尖山埔路へは後者が便利です。'),
    'a': ('A11 A12 A22',
          '搭普通車可以把沿線的畫連起來看。坑口的農村彩繪和第一航廈的公共藝術只差一站，繼續往中壢還可到老街溪散步。',
          'Take a local train for an art trip. Kengkou’s village murals and the public art at Terminal 1 are just one stop apart. Continue toward Zhongli for a walk by the Laojie River.',
          '普通車でアート巡り。坑口の集落の壁画と第1ターミナルのパブリックアートはひと駅の距離です。中壢方面へ乗り続けると老街渓を散歩できます。'),
    'sb': ('SB13/SB34 SB18 SB22',
           '這段捷運仍在規劃。看路線圖時，留意樟樹灣的雙站碼、五堵與台鐵同名但站位不同，以及八堵的鐵路分岔。',
           'This metro is still being planned. Look for the two codes at Zhangshuwan, the separate TRA and proposed metro sites at Wudu, and the railway junction at Badu.',
           'このMRTは計画段階です。樟樹湾の二つの駅番号、同名の台鉄駅とは位置が異なる五堵、鉄道が分岐する八堵に注目してください。'),
}

PLANNED = {
    'SB13/SB34': ('與汐東捷運的規劃交會點', 'Proposed junction with the Xidong Line', '汐東線との接続予定地'),
    'SB18': ('區分捷運與台鐵的五堵站', 'Two sites with the name Wudu', '二つの五堵駅の位置'),
    'SB22': ('台鐵往基隆與宜蘭的分岔點', 'Rail junction for Keelung and Yilan', '基隆方面と宜蘭方面の分岐点'),
}

# In a fare lookup show one relevant detail about the actual section.
RED = {
    'R22A': ('新北投支線的終點接近公園入口，往上游走可以依次探訪圖書館、溫泉博物館和地熱谷。',
             'At the end of the Xinbeitou Branch, walk upstream from the park to the library, Hot Spring Museum and Thermal Valley.',
             '新北投支線の終点から公園に入り、川をさかのぼると図書館、温泉博物館、地熱谷と続きます。'),
    'R25': ('關渡一帶的兩條路線各有風景。往西看關渡宮和河濱自行車道，往南則是關渡自然公園。',
            'Choose your walk at Guandu. Head west for the temple and riverside cycle path, or south toward Guandu Nature Park.',
            '関渡から西へ向かうと関渡宮と川沿いの自転車道、南へ向かうと関渡自然公園です。'),
    'R22': ('北投站是主線與新北投支線的交會點。想看機廠軌道，留意主線往復興崗的一段。',
            'The main line meets the Xinbeitou Branch at Beitou. For a glimpse of the depot tracks, look out on the main line toward Fuxinggang.',
            '北投は本線と新北投支線の接続駅。車両基地の線路を見るなら本線の復興崗方面に注目です。'),
    'R15': ('經過劍潭時抬頭看看龍舟造型的站體。想逛士林夜市，從這裡往基河路走。',
            'Look up at Jiantan’s dragon-boat roof. For Shilin Night Market, walk toward Jihe Road from here.',
            '剣潭では龍舟を思わせる駅舎を見上げてみましょう。士林夜市へはここから基河路の方へ。'),
    'R14': ('民權西路和圓山之間是地下與高架的交界。圓山站旁的花博公園可以一路散步到美術館一帶。',
            'The tracks emerge between Minquan West Road and Yuanshan. From Yuanshan, walk through Expo Park toward the fine arts museum.',
            '民権西路と圓山の間で地下から高架に変わります。圓山駅からは花博公園を抜けて美術館の方へ歩けます。'),
    'R10': ('想在台北車站附近看老鐵道建築，可以沿地下街往北門方向走，探訪臺博館鐵道部園區。',
            'For historic railway architecture, follow Taipei City Mall from Taipei Main Station toward Beimen and the National Taiwan Museum’s Railway Department Park.',
            '台北駅で鉄道建築を見たいときは、台北地下街を北門方面へ進み、国立台湾博物館の鉄道部園区へ。'),
    'R06': ('大安森林公園的散步可以從站內開始。先看下沉庭園裡的自然光，出站再找林蔭步道和生態池。',
            'Start your park walk inside Daan Park Station. Look for daylight in the sunken garden, then follow shaded paths to the pond outside.',
            '大安森林公園の散歩は駅の中から。サンクンガーデンに差し込む光を眺め、地上の木陰の道から池へ。'),
}

HUB = ('搭捷運走讀台北，從景美溪的高架列車看到劍潭的龍舟站體，或坐到新北的漁人碼頭等夕陽。點進車站看周邊景點和下一段搭法。',
       'Watch the elevated trains by the Jingmei River, look for the dragon-boat roof at Jiantan or ride to Fisherman’s Wharf for sunset. Open a station for local sights and onward rides.',
       '景美渓を走る高架列車、剣潭の龍舟のような駅舎、漁人碼頭の夕日。駅名を選ぶと、周辺の見どころと次の乗り方を確認できます。')
FEATURED = ('特色車站','Station highlights','沿線の注目駅')
MORE = ('同線特色站','More stops nearby','沿線の見どころ')
PLANS = ('規劃路線看點','Proposed route highlights','計画路線の見どころ')
NEAR = ('搭同一條線，還能去哪裡','More stops on the same line','同じ路線で次の散歩へ')
FAR = ('這段路上的特色車站','Highlights on this ride','この区間の見どころ')
FALLBACK = ('出發前或到站後想多逛一會兒，可以從這兩站的周邊景點開始。',
            'Have time before departure or after arrival? Explore the neighbourhoods at either end of this ride.',
            '出発前や到着後に少し時間があれば、両端の駅の周辺を歩いてみましょう。')
START = ('出發站周邊','At the start','出発駅の周辺')
END = ('目的站周邊','At the destination','到着駅の周辺')
STOP = ('途中一站','On the way','途中の駅')
LOCAL = ('機捷依普通車站序計算。','Airport MRT counts follow local trains.','空港MRTの駅数は普通車を基準としています。')
UNOPEN = ('以下為規劃站點，尚未通車。','These proposed stations are not open.','以下は計画駅で、まだ開業していません。')


def translations(lang):
    labels = [FEATURED, MORE, PLANS, NEAR, FAR, START, END, STOP, LOCAL, UNOPEN, HUB, FALLBACK,
              *PLANNED.values(), *RED.values(), *(item[1:] for item in WALKS.values())]
    return {row[0]: row[1 if lang=='en' else 2] for row in labels}


def same_line(pairs):
    """One stop per direction, preferring curated places within a few stops.
    Keep fork destinations on a real service passing through the origin."""
    available = []
    for k, code in pairs:
        if LINES[k]['planned']:
            continue
        ranked = []
        featured = WALKS[k][0].split()
        for service in LINES[k]['services']:
            if code not in service:
                continue
            i = service.index(code)
            for sign in (1, -1):
                choices = service[i+1:] if sign > 0 else service[:i][::-1]
                if LINES[k]['loop']:
                    choices = [service[(i+sign*d)%len(service)] for d in range(1,7)]
                if not choices:
                    continue
                # Distance, in stops, is measured along this service.
                picks = sorted(enumerate(choices[:6], 1),
                               key=lambda p: (p[1] not in featured, abs(p[0]-2)))
                for order, (distance, target) in enumerate(picks[:2]):
                    direction = ('順行' if sign > 0 else '逆行') if LINES[k]['loop'] else '往'+STATIONS[choices[-1]]
                    ranked.append((order, target not in featured, distance, target, direction))
        unique = {}
        for _, _, stops, target, direction in sorted(ranked):
            unique.setdefault(target, (target, f'<span>{direction}</span><span>{stops} 站</span>'))
        available.append(list(unique.values()))
    # Give each of the lines at a transfer station a turn.
    return [group[i] for i in range(3) for group in available if len(group)>i][:3]


class Discover:
    def __init__(self, path, pill):
        self.path = path
        self.pill = pill
        self.lines = {}
        for key, line in LINES.items():
            for code in line['codes']:
                self.lines.setdefault(code, key)
        self.red = {STATIONS[c]: c for k in ('r','r22a') for c in LINES[k]['codes']}

    def card(self, code, detail=''):
        name, k = STATIONS[code], self.lines[code]
        if code in PLANNED:
            art, label = 'rail', PLANNED[code][0]
        else:
            spot = SPOTS[name]
            art, label = spot['art'], spot['title']
        return f'''<a href="{self.path(name)}#{k}" class="walk-stop" data-stop="{code}">
          <img src="/art/stops/{art}.svg" width="320" height="240" loading="lazy" alt="">
          <div><strong>{self.pill(k,code)}<span>{escape(name)}</span></strong>
          <span>{escape(label)}</span>{f'<small>{detail}</small>' if detail else ''}</div></a>'''

    def group(self, title, rows, intro=''):
        return f'''<section id="discover" class="railwalk"><h2>{title[0]}</h2>
          {f'<p>{intro}</p>' if intro else ''}<div class="walk-list">{''.join(self.card(*row) for row in rows)}</div></section>'''

    def line(self, key):
        codes, intro, *_ = WALKS[key]
        return self.group(PLANS if LINES[key]['planned'] else FEATURED,
                          [(code,'') for code in codes.split()], intro)

    def station(self, pairs):
        rows = same_line(pairs)
        if not rows:
            codes = WALKS['sb'][0].split()
            return self.group(PLANS, [(c,'') for c in codes if c!=pairs[0][1]], UNOPEN[0])
        local = any(k=='a' for k,_ in pairs)
        return self.group(NEAR, rows, LOCAL[0] if local else '')

    def fare(self, trip):
        codes = list(dict.fromkeys(self.red[n] for leg in trip['legs'] for n in leg['path']))
        mid = codes[1:-1]
        featured = [c for c in mid if c in RED]
        pick = min(featured or mid, key=lambda c: abs(codes.index(c)-(len(codes)-1)/2)) if mid else None
        topic = next((c for c in (pick, codes[-1], codes[0]) if c in RED), None)
        rows = [(codes[0], START[0])]
        if pick:
            rows.append((pick, STOP[0]))
        rows.append((codes[-1], END[0]))
        return self.group(FAR, rows, RED.get(topic, FALLBACK)[0])
