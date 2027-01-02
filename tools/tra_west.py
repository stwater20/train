"""Southbound stages on the northern trunk and the two routes via Miaoli.

Station mileages are TRA commercial distances. Elevations, views and the
positions of structures are approximations for the simulator. Distances in
the scenery tables are measured from the first station of each stage.
"""

# TRA tunnel inventory, pp. 42–44, 92, 151, 156. Use the active alignments,
# not the disused Qiding, Guogang or old Mountain Line tunnels.
_TUNNELS = 'https://www.railway.gov.tw/tra-tip-web/tip/file/f941ae3d-d26b-4085-92dc-9c78e8be37ee'
_TAICHUNG = 'https://www.rb.gov.tw/zh-TW/main/main_28/20250505_152338/20251104_135345/20250505_155220/'
_COAST = 'https://www.rb.gov.tw/zh-TW/main/main_28/20250505_152320/20251104_133924/20251119_125916/'


def sections(lines, stops):
    def stage(key, line, names, heights, scenery, shot, source, desc, cue, *, tunnels=(), single=()):
        # Keep a shared boundary station in both stages. Check the full stop
        # sequence so a timetable update cannot silently displace the scenery.
        route = lines[line]['st']
        labels = [stops[code][0] for code, _ in route]
        names = names.split()
        start = labels.index(names[0])
        end = start + len(names)
        assert labels[start:end] == names and len(heights) == len(names), key
        rows = []
        for (code, km), height in zip(route[start:end], heights):
            zh, en = stops[code][:2]
            rows.append((zh, 'Zhongli' if en == 'Zhongli_Taoyuan' else en, round(km * 1000), height))
        # Each boundary starts a new zone. The last runs to the end of the line.
        bounds = [p for p, _ in scenery] + [rows[-1][2] - rows[0][2]]
        assert bounds[0] == 0 and all(a < b for a, b in zip(bounds, bounds[1:])), key
        zones = [[a, b, kind] for (a, kind), b in zip(scenery, bounds[1:])]
        item = dict(id=key, line=line, stations=rows, desc=desc, cue=cue, source=source,
                    double=not single, electric=True, tunnels=list(tunnels), zones=zones, shot=shot)
        if single:
            item['single'] = single
        return item

    # Northern trunk. The first 431 m of the rebuilt Keelung approach are
    # semi-underground. The Taipei tunnel continues across the Banqiao cut.
    yield stage(
        'keelung', 'north', '基隆 三坑 八堵 七堵', (2, 10, 19, 22),
        [(0, 'underground'), (431, 'city'), (1850, 'hill'), (3165, 'river'),
         (3282, 'town'), (4500, 'hill'), (5250, 'town'), (5800, 'industrial')],
        [3220, 'L'], 'https://www.rb.gov.tw/public/upimgs/A00/10707020402.pdf#page=130',
        ('列車從基隆半地下月台爬回街面，三坑過後穿越竹仔嶺，跨過基隆河就到八堵。',
         'Climb out of Keelung’s sunken platforms. Beyond Sankeng, the tracks pierce the ridge and cross the Keelung River into Badu.',
         '基隆の半地下ホームから地上へ。三坑の先で竹仔嶺をくぐり、基隆河を渡ると八堵です。'),
        ('出隧道後看左窗，過橋前先收動力，八堵月台就在對岸。',
         'Look left as daylight returns. Ease off before the bridge for the stop on the far bank.',
         'トンネルを出たら左の車窓へ。橋の手前で力行をやめ、対岸の八堵に備えます。'),
        tunnels=[[2400, 2956]])

    yield stage(
        'xizhi', 'north', '七堵 百福 五堵 汐止 汐科', (22, 17, 21, 20, 18),
        [(0, 'industrial'), (560, 'hill'), (1240, 'industrial'), (2140, 'town'),
         (3350, 'hill'), (4660, 'industrial'), (5110, 'viaduct')],
        [6690, 'R'], 'https://www.xizhi.ntpc.gov.tw/home.jsp?id=8118a50d7404306b',
        ('離開七堵的大片站場，穿過兩道短隧道。到了五堵，軌道已在汐止的街道上方。',
         'Two short tunnels break up the run from Qidu’s rail yards. By Wudu you are riding above the streets of Xizhi.',
         '七堵の広い構内を離れ、短いトンネルを二つ抜けます。五堵からは汐止の街を見下ろす高架区間です。'),
        ('五堵、汐止、汐科三站只隔一公里多，試著少用一段動力，留長一點滑行距離。',
         'The last two hops are just over a kilometre each. Try a lower power notch and a longer coast.',
         '五堵からの二駅間はどちらも約1キロ。力行を一段控え、惰行を長めに取ってみましょう。'),
        tunnels=[[737, 882], [4110, 4545]])

    yield stage(
        'nangang', 'north', '汐科 南港 松山 臺北 萬華 板橋', (18, -4, -6, -7, -7, -6),
        [(0, 'viaduct'), (890, 'city'), (1620, 'underground')],
        [610, 'R'], _TUNNELS + '#page=40',
        ('從汐科高架一路下坡，南港之前進入地下。過臺北、萬華，再從新店溪河床下方穿往板橋。',
         'Descend from the viaduct at Xike and go underground before Nangang. Beyond Taipei and Wanhua the line dives under the Xindian River to Banqiao.',
         '汐科の高架を下り、南港の手前で地下へ。台北と万華を経て、新店渓の下をくぐり板橋へ向かいます。'),
        ('松山到臺北有 6.4 公里，下一段卻只剩 2.8 公里。出站先看剩餘距離再加速。',
         'Songshan to Taipei is 6.4 km, but the next leg is only 2.8 km. Check the distance before applying power.',
         '松山から台北までは6.4キロ、その次は2.8キロ。発車のたびに残り距離を確かめましょう。'))

    yield stage(
        'shanjia', 'north', '板橋 浮洲 樹林 南樹林 山佳 鶯歌', (-6, 16, 21, 27, 36, 54),
        [(0, 'underground'), (1480, 'city'), (2774, 'river'), (3577, 'city'),
         (5340, 'industrial'), (8050, 'hill'), (9570, 'town'), (10310, 'hill'), (12600, 'town')],
        [3090, 'L'], _TUNNELS + '#page=42',
        ('板橋出發，重見天光後先停浮洲。跨大漢溪穿過樹林市區，窗外的廠房逐漸換成山佳的山坡。',
         'Daylight returns before Fuzhou. Cross the Dahan River into Shulin, where industrial blocks gradually give way to the slopes of Shanjia.',
         '板橋を出て地上に戻り、まず浮洲に停車。大漢渓を渡って樹林を抜けると、工場街から山佳の丘陵へ景色が変わります。'),
        ('從浮洲開出不久便上橋，左側是大漢溪上游。山佳前還有一座只有 155 公尺的短隧道。',
         'Look upstream to the left just after Fuzhou. Watch for a tiny 155 m tunnel on the approach to Shanjia.',
         '浮洲を出てすぐの橋では左が大漢渓の上流。山佳の手前にはわずか155メートルのトンネルもあります。'),
        tunnels=[[8729, 8884]])

    yield stage(
        'fengming', 'north', '鶯歌 鳳鳴 桃園 內壢 中壢', (54, 90, 103, 126, 139),
        [(0, 'town'), (1120, 'hill'), (3640, 'town'), (5620, 'industrial'),
         (7290, 'city'), (10100, 'industrial'), (13500, 'town'), (14700, 'industrial'), (16150, 'city')],
        [2620, 'L'], 'https://www.rb.gov.tw/zh-TW/main/main_188/news/main_347/artsinfo_4803/',
        ('從鶯歌沿山腳轉向鳳鳴，爬上桃園台地。過了桃園，廠房和住宅沿著鐵路一路排到中壢。',
         'Climb from Yingge past the foothills of Fengming onto the Taoyuan plateau. Factories and housing line the tracks all the way to Zhongli.',
         '鶯歌から山すそを回って鳳鳴を通り、桃園台地に上ります。桃園の先は中壢まで工場と住宅が交互に並びます。'),
        ('試著在鶯歌出站後維持同一檔，觀察爬坡時速度的變化，再調整動力。',
         'Hold one power notch out of Yingge and watch how the climb affects your speed before adjusting.',
         '鶯歌発車後は同じノッチを保ち、上り坂で速度がどう変わるか見てから調整しましょう。'))

    yield stage(
        'fugang', 'north', '中壢 平鎮 埔心 楊梅 富岡', (139, 146, 162, 150, 109),
        [(0, 'city'), (2450, 'town'), (4110, 'industrial'), (5320, 'town'), (7150, 'hill'),
         (8820, 'town'), (10900, 'orchard'), (12880, 'field'), (15640, 'town')],
        [13520, 'R'], 'https://www.rb.gov.tw/zh-TW/main/main_188/news/main_347/20261003_125446/',
        ('中壢和平鎮的街區緊挨著月台。從楊梅往西，樓房逐漸退去，富岡的田野才整片展開。',
         'City blocks press close to the platforms at Zhongli and Pingzhen. West of Yangmei, buildings thin out and the fields around Fugang open up.',
         '中壢と平鎮ではホームのすぐそばまで市街地が迫ります。楊梅から西へ進むと建物が減り、富岡の田園が広がります。'),
        ('第一站平鎮只有 1.5 公里。把長一點的滑行留給楊梅至富岡的下坡。',
         'Pingzhen is only 1.5 km away. Save the long coast for the descent from Yangmei to Fugang.',
         '最初の平鎮まではわずか1.5キロ。楊梅から富岡への下り坂では長めの惰行を試せます。'))

    yield stage(
        'hukou', 'north', '富岡 新富 北湖 湖口', (109, 105, 102, 96),
        [(0, 'town'), (580, 'field'), (1180, 'industrial'), (2810, 'town'),
         (3660, 'field'), (4650, 'town')],
        [2250, 'R'], 'https://www.railway.gov.tw/tra-tip-web/tip/file/d735a4d9-5935-4aa0-a8e8-9b320f2658be#page=51',
        ('從富岡出發，短短 1.7 公里就到車輛基地旁的新富。再往南跨進新竹縣，接著停北湖和湖口。',
         'Look closely at the signs for Fugang and Xinfu. Xinfu serves the train depot, then the line enters Hsinchu County for Beihu and Hukou.',
         '富岡の次は、車両基地に隣接する新富。県境を越えて新竹県に入り、北湖、湖口と停まります。'),
        ('這一段全長 5.7 公里就停三次，試著每站都用同一段常用煞車平穩停妥。',
         'Three stops in just 5.7 km. Try making each one with a single steady service brake setting.',
         '5.7キロの間に三回停車。同じ強さの常用ブレーキで各駅にぴたりと止めてみましょう。'))

    # Bridge lengths from TRA, 鐵路橋梁型式與結構之演變, pp. 65–69.
    # Commercial station distances and older bridge chainages differ,
    # especially between Sanyi and Changhua.
    bridges = 'https://www.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9'
    yield stage(
        'zhubei', 'north', '湖口 新豐 竹北 北新竹 新竹', (96, 42, 29, 18, 16),
        [(0, 'town'), (920, 'hill'), (3120, 'industrial'), (4900, 'town'),
         (6890, 'field'), (8696, 'river'), (9424, 'field'), (9950, 'city'),
         (12976, 'river'), (13712, 'city'), (14960, 'industrial'), (15880, 'city')],
        [13340, 'L'], bridges + '#page=69',
        ('由湖口下坡到新豐，過鳳山溪進入竹北。再過一座七百多公尺的頭前溪橋，對岸就是新竹市。',
         'Descend from Hukou to Xinfeng and cross the Fengshan River into Zhubei. A second long bridge carries you across the Touqian River into Hsinchu City.',
         '湖口から新豊へ下り、鳳山渓を渡って竹北へ。さらに700メートルを超える頭前渓橋を渡ると新竹市です。'),
        ('頭前溪橋上往左望向上游。北新竹到新竹只隔 1.4 公里，最後一段別急著加速。',
         'Look upstream to the left on the Touqian bridge. Leave North Hsinchu gently for the final 1.4 km.',
         '頭前渓橋の左手が上流です。北新竹から新竹までは1.4キロなので、最後はゆっくり加速しましょう。'))

    yield stage(
        'qiding', 'north', '新竹 三姓橋 香山 崎頂 竹南', (16, 10, 8, 24, 16),
        [(0, 'city'), (1247, 'river'), (1325, 'town'), (2740, 'industrial'),
         (4440, 'town'), (5560, 'field'), (7150, 'town'), (8880, 'field'),
         (10400, 'coast'), (13560, 'hill'), (15340, 'field'), (17260, 'town')],
        [12200, 'R'], _TUNNELS + '#page=156',
        ('穿過新竹南郊，香山以南的田地漸漸貼近海岸。崎頂舊隧道已停用，列車走的是山丘旁的露天雙線。',
         'South of Xiangshan, fields reach the coast. The twin heritage tunnels at Qiding are out of service, so the train stays in daylight beside the hills.',
         '香山を過ぎると海辺に田畑が広がります。崎頂の二つの旧トンネルはすでに引退し、現在は丘の脇を複線で進みます。'),
        ('從香山往崎頂選右窗看海，進入丘陵前把海岸和近處的電桿一起拍進去。',
         'Choose the right window after Xiangshan. Frame the shoreline between the passing catenary poles before the hills close in.',
         '香山から崎頂へは右側の窓がおすすめ。丘に入る前に、架線柱の間から海岸を撮ってみましょう。'))

    # Mountain Line. The two paths out of Zhunan share the first river
    # crossing. Both end with the same approach after the Dadu River.
    yield stage(
        'miaoli', 'mountain', '竹南 造橋 豐富 苗栗', (16, 27, 35, 52),
        [(0, 'town'), (1520, 'field'), (2367, 'river'), (2800, 'field'),
         (4450, 'town'), (6070, 'hill'), (9070, 'field'), (10560, 'town'),
         (12025, 'field'), (12689, 'river'), (13144, 'town'), (14290, 'city')],
        [12910, 'R'], 'https://tcmb.culture.tw/zh-tw/detail?id=332088&indexCode=Culture_Place',
        ('過中港溪後，山線轉向內陸。造橋以南鑽過丘陵，到了可轉乘高鐵的豐富，再跨後龍溪進苗栗。',
         'Head inland beyond the Zhonggang River. A tunnel south of Zaoqiao leads to the high-speed rail interchange at Fengfu, then a bridge crosses the Houlong River into Miaoli.',
         '中港渓を渡って内陸へ。造橋の南で丘をくぐり、高鉄に乗り換えられる豊富を経て、後龍渓を渡り苗栗へ入ります。'),
        ('從豐富開出後看右窗，記住後龍溪的河谷。海線也會過同一條溪，位置更靠近出海口。',
         'Look right beyond Fengfu. Compare this valley with the same river’s lower reaches on the Coast Line.',
         '豊富を出たら右手の谷に注目。海岸線でも、もっと河口に近いところで同じ後龍渓を渡ります。'),
        tunnels=[[7793, 8440]])

    yield stage(
        'tongluo', 'mountain', '苗栗 南勢 銅鑼 三義', (52, 111, 156, 261),
        [(0, 'city'), (1330, 'viaduct'), (2426, 'hill'), (4097, 'river'),
         (4357, 'hill'), (5820, 'town'), (7230, 'hill'), (9060, 'field'),
         (10000, 'town'), (11600, 'orchard'), (14010, 'hill'), (17120, 'town')],
        [12800, 'R'], _TUNNELS + '#page=44',
        ('苗栗市區在身後降低。先後穿過苗南、銅鑼兩座隧道，最後沿著丘陵間的果園爬向三義。',
         'Leave the rooftops of Miaoli below you. The Miaonan and Tongluo tunnels give way to hillside orchards on the climb to Sanyi.',
         '苗栗の街を背に、苗南、銅鑼の順にトンネルを抜けます。最後は丘陵の果樹園を眺めながら三義へ上ります。'),
        ('銅鑼到三義有 7.4 公里，留意上坡收動力後掉速的幅度，別太早開始長距離滑行。',
         'On the 7.4 km climb from Tongluo, watch how quickly speed falls when you cut power. Avoid coasting too early.',
         '銅鑼から三義まで7.4キロの上りです。力行をやめたときの速度の落ち方を見て、惰行を始める時機を決めましょう。'),
        tunnels=[[2733, 3715], [7486, 7816]])

    yield stage(
        'sanyi', 'mountain', '三義 泰安 后里 豐原', (261, 236, 221, 224),
        [(0, 'town'), (535, 'hill'), (8256, 'river'), (9046, 'hill'),
         (9710, 'river'), (10769, 'viaduct'), (12030, 'hill'), (12960, 'town'),
         (14350, 'field'), (15620, 'hill'), (17089, 'river'), (17891, 'field'), (18300, 'viaduct')],
        [10230, 'R'], _TUNNELS + '#page=92',
        ('新山線不繞勝興。穿越約 7.35 公里的三義隧道，出洞就上鯉魚潭橋；再跨大安溪，停靠高架的泰安站。',
         'The new Mountain Line bypasses Shengxing. From the 7.35 km Sanyi Tunnel, roll straight onto Liyutan Bridge, then cross the Daan River into elevated Tai’an.',
         '新山線は勝興を経由しません。約7.35キロの三義トンネルを出るとすぐ鯉魚潭橋。さらに大安渓を渡って高架の泰安に停まります。'),
        ('大安溪南岸就是泰安，過橋前先看停車距離。后里之後還會跨過另一條大河，那是大甲溪。',
         'Check your stopping distance before crossing the Daan. Tai’an is on the far bank. The next big river, beyond Houli, is the Dajia.',
         '大安渓の対岸が泰安です。橋の手前で停車位置までの距離を確認しましょう。后里の先で渡る大きな川は大甲渓です。'),
        tunnels=[[902, 8256], [9273, 9533], [12566, 13083], [16217, 16672]])

    # Railway Bureau project limits: 1.9 km north of Fengyuan through
    # 1.4 km south of Daqing. The elevated tracks continue between stages.
    yield stage(
        'tanzi', 'mountain', '豐原 栗林 潭子 頭家厝 松竹', (224, 201, 178, 157, 140),
        [(0, 'viaduct')], [3920, 'L'], _TAICHUNG,
        ('從豐原沿高架一路向南，栗林、潭子、頭家厝依次掠過窗前，終點松竹可以轉乘台中捷運綠線。',
         'Stay above the streets from Fengyuan through Lilin, Tanzi and Toujiacuo. At Songzhu the line meets Taichung’s MRT Green Line.',
         '豊原から高架で南下し、栗林、潭子、頭家厝の順に停車。松竹で台中メトロ緑線に乗り換えられます。'),
        ('四段站距從 2.6 公里逐次縮到 1.7 公里，試著每次出站都提早一點收動力。',
         'The four hops shrink from 2.6 km to 1.7 km. Try cutting power a little earlier on each departure.',
         '駅間は2.6キロから1.7キロまで次第に短くなります。発車するたびに少しずつ早く力行をやめてみましょう。'))

    yield stage(
        'taichung', 'mountain', '松竹 太原 精武 臺中 五權', (140, 122, 105, 89, 76),
        [(0, 'viaduct')], [4660, 'R'], _TAICHUNG,
        ('沿高架從市區北端進入台中舊城，太原、精武過後抵達臺中站。下一站五權已在車站西南方。',
         'Follow the viaduct from northern Taichung into the old centre via Taiyuan and Jingwu. After Taichung Station the line swings southwest to Wuquan.',
         '台中北部から太原、精武を経て高架で旧市街へ。台中駅を発車すると線路は南西の五権へ向かいます。'),
        ('精武出站後換到右窗看市區。想挑戰停準，先留意臺中到五權比前面三段都長。',
         'Try the right window after Jingwu for the city view. The run from Taichung to Wuquan is longer than any of the first three.',
         '精武を出たら右側の車窓から市街を眺めましょう。台中から五権までは、ここまでの三つの駅間より少し長めです。'))

    yield stage(
        'wuri', 'mountain', '五權 大慶 烏日 新烏日 成功 彰化', (76, 61, 39, 35, 31, 16),
        [(0, 'viaduct'), (3500, 'city'), (4270, 'town'), (5650, 'city'),
         (6810, 'field'), (7920, 'town'), (9020, 'field'), (11240, 'river'),
         (12042, 'field'), (13100, 'industrial'), (14500, 'city')],
        [11630, 'L'], bridges + '#page=67',
        ('過大慶後離開高架。烏日和新烏日只隔 900 公尺，接著經成功跨越大肚溪，與海線一同進入彰化。',
         'Return to ground level beyond Daqing. Wuri and Xinwuri are just 900 m apart. After Chenggong cross the Dadu River to join the Coast Line into Changhua.',
         '大慶の先で地上に下ります。烏日から新烏日まではわずか900メートル。成功を過ぎて大肚渓を渡り、海岸線と合流して彰化へ。'),
        ('烏日出站後輕推動力就好。到成功再換成左側視角，拍下大肚溪上游。',
         'Use a light touch on power out of Wuri. At Chenggong switch to a left-hand view for the Dadu River upstream.',
         '烏日の発車は控えめな力行で。成功を出たら左側の視点に切り替え、大肚渓の上流を眺めてみましょう。'))

    # Coast Line: mark only the intervening single-track stretches. Xinpu
    # through Tongxiao to Yuanli is the existing standalone 'coast' stage.
    yield stage(
        'houlong', 'coast', '竹南 談文 大山 後龍', (16, 12, 11, 10),
        [(0, 'town'), (1520, 'field'), (2367, 'river'), (2800, 'field'), (4120, 'town'),
         (5330, 'hill'), (7480, 'field'), (8630, 'hill'), (9980, 'field'), (10860, 'town'),
         (11840, 'field'), (13480, 'river'), (13616, 'field'), (14300, 'town')],
        [8150, 'R'], _COAST,
        ('和山線一樣先跨中港溪，接著往西轉。談文與大山之間的單線穿過田野，鐵道還沒貼到海邊。',
         'Cross the Zhonggang River as on the Mountain Line, then turn west. The single track between Tanwen and Dashan runs through fields well inland.',
         '山線と同じく中港渓を渡り、西へ。談文から大山までの単線区間は、まだ海から離れた田畑の中を走ります。'),
        ('在談文出站和大山進站時各看一次車窗，找找旁邊那股軌道從哪裡消失、又在哪裡出現。',
         'Watch the neighbouring track as you leave Tanwen and enter Dashan. Where does it disappear and reappear?',
         '談文の発車時と大山の到着時に窓の外へ。隣の線路がどこで途切れ、どこで戻るか探してみましょう。'),
        single=[[4880, 10980]])

    yield stage(
        'baishatun', 'coast', '後龍 龍港 白沙屯 新埔', (10, 8, 9, 0),
        [(0, 'town'), (945, 'river'), (1517, 'field'), (3150, 'town'),
         (3970, 'field'), (4572, 'estuary'), (4692, 'coast'), (7880, 'hill'),
         (9026, 'coast'), (10650, 'town'), (12300, 'coast'), (14320, 'town')],
        [6680, 'R'], 'https://tip.railway.gov.tw/tra-tip-web/tip/file/24b27e13-6961-4881-b828-0076a7262cba#page=15',
        ('先過後龍溪，再從龍港跨過西湖溪。軌道繞著好望角的山腳貼近海岸，經白沙屯前往新埔。',
         'Cross the Houlong River, then the Xihu River beyond Longgang. The line hugs the shore below Cape of Good Hope on the way to Baishatun and Xinpu.',
         '後龍渓に続き、龍港の先で西湖渓を渡ります。好望角の丘を回り、海沿いを白沙屯、新埔へ進みます。'),
        ('過龍港後到右窗等海面出現。想比較兩邊景色，換到左窗就能看山坡。',
         'Pick the right window after Longgang and wait for the sea to open up. Switch to the left to compare the hillside.',
         '龍港を出たら右の窓から海が開ける瞬間を待ちましょう。左の窓に切り替えると丘の斜面が見えます。'),
        single=[[12030, 14530]])

    yield stage(
        'dajia', 'coast', '苑裡 日南 大甲 臺中港 清水', (0, 28, 41, 22, 32),
        [(0, 'town'), (1460, 'field'), (4710, 'town'), (5390, 'field'), (7130, 'town'),
         (8150, 'field'), (8738, 'river'), (9699, 'field'), (11040, 'town'),
         (13500, 'hill'), (14830, 'field'), (15884, 'river'), (17136, 'industrial'),
         (18500, 'field'), (20100, 'hill'), (21907, 'river'), (22151, 'town')],
        [16510, 'L'], 'https://www.iot.gov.tw/uploads/asset/data/661961e8367376304acd4ce9/B1100170.pdf#page=43',
        ('日南和大甲之間過大安溪，大甲以南再過大甲溪。臺中港站就在南岸的內陸，通往碼頭的是另一條貨運支線。',
         'Cross the Daan River between Rinan and Dajia, then the Dajia River south of town. Taichung Port Station is inland. A separate freight branch serves the docks.',
         '日南と大甲の間で大安渓を、大甲の南で大甲渓を渡ります。台中港駅は内陸にあり、埠頭へは貨物支線が延びています。'),
        ('兩座大橋，哪一座比較長？大甲出站後的第二座全長約 1.25 公里，過橋後就要準備停車。',
         'Which crossing is longer? The second bridge, after Dajia, runs for about 1.25 km. Be ready to stop just beyond it.',
         '二つの橋のどちらが長いでしょう。大甲を出た後の二本目は約1.25キロ。渡り終えるころには停車に備えましょう。'),
        tunnels=[[14299, 14379]], single=[[8050, 12000]])

    yield stage(
        'dadu', 'coast', '清水 沙鹿 龍井 大肚 追分 彰化', (32, 43, 32, 25, 22, 16),
        [(0, 'town'), (1100, 'hill'), (2310, 'city'), (4380, 'industrial'),
         (5930, 'field'), (7180, 'town'), (8550, 'industrial'), (10020, 'hill'),
         (11710, 'town'), (13800, 'field'), (16860, 'town'), (18370, 'field'),
         (20640, 'river'), (21442, 'field'), (22500, 'industrial'), (23900, 'city')],
        [21040, 'R'], bridges + '#page=67',
        ('從沙鹿沿大肚山西麓南下，走過龍井、大肚到追分的單線。跨過大肚溪，海線和山線在彰化站前會合。',
         'Follow the western foot of the Dadu Hills through Longjing and Dadu to Zhuifen on single track. Beyond the Dadu River the two lines converge before Changhua.',
         '沙鹿から大肚山の西麓に沿い、龍井、大肚を経て追分まで単線を南下。大肚渓を渡ると彰化の手前で山線と合流します。'),
        ('試著和從五權出發的山線比一比。這次看右窗，順著大肚溪往下游看。',
         'Compare this crossing with the run from Wuquan on the Mountain Line. This time, look downstream through the right window.',
         '五権発の山線と見比べてみましょう。今度は右手の窓から、大肚渓の下流を眺めます。'),
        single=[[380, 17450]])
