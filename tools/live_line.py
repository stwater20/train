"""線路頁（/live/line/pingxi/）：依大家慣用的線名整理時刻表、首末班、停靠站與轉乘。
資料是 tools/live_lines.json（tools/build_live_lines.py 產生）。繁中、英文、日文共用 content()，rail_i18n 呼叫同一份。

TDX 的「東部幹線」是八堵到臺東、「南迴線」從屏東起算，和一般說法不同，所以在 LINES 裡用起訖站重新切段。
"""
import json
from html import escape
from pathlib import Path

from live_page import render, st_path
from live_route import daytxt, dur, hm, rt_path

# seg   : 這條線的車站，[(TDX 路線代碼, 起站, 迄站)]，依序接起來
# own   : 只有這條線才有的區段（起站, 迄站）。車停過其中一站才算這條線的車，避免和共用車站的其他路線混在一起
# both  : 這些站都要停才算（只有兩站的聯絡線用）
# cols  : 時刻表的欄位。空的就列出整條線；pre 是前面多加的車站
# od    : 重點區間，列出首末班、最快與票價
# back  : 回程方向的站名（沒寫就用時刻表第一欄的車站）
# all   : True 列出所有列車；False 只列對號列車（班次太多的幹線）
LINES = [
    dict(slug='pingxi', back='瑞芳', group='branch', name=('平溪線', 'Pingxi Line', '平渓線'), seg=[('PX', '三貂嶺', '菁桐')], own=('大華', '菁桐'),
         pre=['八堵', '瑞芳', '猴硐'], od=[('瑞芳', '十分'), ('瑞芳', '菁桐'), ('八堵', '十分')], all=True, game='/pingxi/',
         text=('平溪線從三貂嶺沿著基隆河谷上行，經過十分老街、平溪天燈街道到菁桐，全線單線。這條鐵路原本是為了運煤而建。從台北過來，先搭到瑞芳，再換平溪線的列車。',
               'The Pingxi Line climbs the Keelung River valley from Sandiaoling to Shifen Old Street, Pingxi and Jingtong on a single track first built to carry coal. From Taipei, ride to Ruifang and change to a Pingxi Line train.',
               '平渓線は三貂嶺から基隆川の谷をさかのぼり、十分老街やランタンで知られる平渓を通って菁桐まで走る単線の路線です。もとは石炭を運ぶために造られました。台北からは瑞芳で乗り換えます。')),
    dict(slug='shenao', back='瑞芳', group='branch', name=('深澳線', 'Shen’ao Line', '深澳線'), seg=[('SA', '瑞芳', '八斗子')], own=('海科館', '八斗子'),
         pre=['菁桐', '十分'], od=[('瑞芳', '八斗子'), ('瑞芳', '海科館'), ('十分', '八斗子')], all=True, game='',
         text=('深澳線從瑞芳到海邊的八斗子，只有三站。海科館站走路可到國立海洋科技博物館，八斗子站的月台就看得到海。部分列車和平溪線直通，從十分可以不換車坐到八斗子。',
               'The Shen’ao Line runs three stops from Ruifang to the coast at Badouzi. Haikeguan Station serves the National Museum of Marine Science and Technology, and the Badouzi platform looks out to sea. Some trains run through from the Pingxi Line, so you can ride from Shifen without changing.',
               '深澳線は瑞芳から海辺の八斗子まで3駅の短い路線です。海科館駅は国立海洋科技博物館の最寄りで、八斗子駅ではホームから海が見えます。平渓線と直通する列車もあり、十分から乗り換えなしで行けます。')),
    dict(slug='neiwan', group='branch', name=('內灣線', 'Neiwan Line', '内湾線'), seg=[('NW', '北新竹', '內灣')], own=('上員', '內灣'),
         pre=['新竹'], od=[('竹中', '內灣'), ('新竹', '竹東'), ('竹東', '內灣')], all=True, game='',
         text=('內灣線從新竹往山裡走，經過竹東、合興到內灣老街。要從高鐵新竹站過來，先搭六家線到竹中，再換往內灣的列車。',
               'The Neiwan Line heads inland from Hsinchu through Zhudong and Hexing to Neiwan Old Street. From THSR Hsinchu Station, take the Liujia Line to Zhuzhong and change for Neiwan.',
               '内湾線は新竹から竹東、合興を経て内湾老街のある内湾へ向かう路線です。高鉄新竹駅からは六家線で竹中へ行き、内湾方面の列車に乗り換えます。')),
    dict(slug='liujia', group='branch', name=('六家線', 'Liujia Line', '六家線'), seg=[('NW', '北新竹', '竹中'), ('LJ', '竹中', '六家')], own=('六家', '六家'),
         pre=['新竹'], od=[('新竹', '六家'), ('竹中', '六家')], all=True, game='',
         text=('六家線把新竹市區和高鐵新竹站連起來，六家站就在高鐵站旁邊。從新竹、北新竹上車，經過千甲、新莊、竹中到六家。',
               'The Liujia Line links central Hsinchu with THSR Hsinchu Station. Liujia Station stands right next to the high-speed station, with trains running via North Hsinchu, Qianjia, Xinzhuang and Zhuzhong.',
               '六家線は新竹市街と高鉄新竹駅を結びます。六家駅は高鉄の駅のすぐ隣です。列車は新竹、北新竹から千甲、新荘、竹中を通って六家へ向かいます。')),
    dict(slug='jiji', back='二水', group='branch', name=('集集線', 'Jiji Line', '集集線'), seg=[('JJ', '二水', '車埕')], own=('源泉', '車埕'),
         pre=['彰化', '員林', '田中'], od=[('二水', '集集'), ('二水', '車埕'), ('彰化', '集集')], all=True, game='',
         text=('集集線從二水沿著濁水溪進到南投，經過綠色隧道旁的濁水、龍泉，再到集集、水里和車埕。多數列車從二水發車，從台中或彰化過來通常在二水換車。',
               'The Jiji Line follows the Zhuoshui River from Ershui into Nantou, past Zhuoshui and Longquan to Jiji, Shuili and Checheng. Most trains start at Ershui, so change there when coming from Taichung or Changhua.',
               '集集線は二水から濁水渓に沿って南投へ入り、濁水、龍泉を通って集集、水里、車埕まで走ります。多くの列車は二水発です。台中や彰化からは二水で乗り換えるのが一般的です。')),
    dict(slug='shalun', group='branch', name=('沙崙線', 'Shalun Line', '沙崙線'), seg=[('SH', '中洲', '沙崙')], own=('長榮大學', '沙崙'),
         pre=['臺南', '保安', '仁德'], od=[('臺南', '沙崙'), ('中洲', '沙崙')], all=True, game='',
         text=('沙崙線往返台南市區和高鐵台南站，沙崙站和高鐵站相連。高鐵台南站離市中心有一段距離，要到台南火車站搭這條線最直接。',
               'The Shalun Line shuttles between central Tainan and THSR Tainan Station, which connects directly to Shalun Station. The high-speed station is well outside the city, so this is the simplest way to reach Tainan Station.',
               '沙崙線は台南市街と高鉄台南駅を結ぶ路線で、沙崙駅は高鉄の駅とつながっています。高鉄台南駅は市の中心から離れているため、台南駅へはこの路線が便利です。')),
    dict(slug='chengzhui', group='branch', name=('成追線', 'Chengzhui Line', '成追線'), seg=[('CZ', '成功', '追分')], both=True,
         cols=['臺中', '新烏日', '成功', '追分', '沙鹿', '清水', '大甲'], od=[('臺中', '沙鹿'), ('臺中', '大甲'), ('新烏日', '沙鹿')], all=True, game='',
         text=('成追線只有成功和追分兩站，把山線和海線接在一起，讓列車從台中直接開往沙鹿、大甲，不用繞到彰化。「追分成功」車票因為站名吉利，常被當成考試的祝福。',
               'The Chengzhui Line joins just two stations, Chenggong and Zhuifen, but links the Mountain and Coast lines so trains can run directly from Taichung to Shalu and Dajia without going via Changhua. Tickets from Zhuifen to Chenggong are a popular exam-luck gift because the names read as “chase points, succeed”.',
               '成追線は成功と追分の2駅だけですが、山線と海線をつなぎ、彰化を回らずに台中から沙鹿、大甲へ直通できます。追分から成功への切符は「点を追って成功する」と読めるため、合格祈願のお守りとして人気です。')),
    dict(slug='north', group='west', name=('縱貫線北段', 'Northern West Coast Line', '縦貫線（北部）'), seg=[('WL', '基隆', '竹南')], own=('基隆', '竹南'),
         cols=['基隆', '七堵', '汐止', '南港', '松山', '臺北', '板橋', '樹林', '桃園', '中壢', '楊梅', '湖口', '新竹', '竹南'],
         od=[('基隆', '臺北'), ('臺北', '桃園'), ('臺北', '新竹')], all=False, game='',
         text=('縱貫線北段從基隆經過台北、桃園、新竹到竹南，是全台班次最密的台鐵路段。通勤多半搭區間車，往中南部和東部的對號列車也走這一段。',
               'The northern section of the West Coast Line runs from Keelung through Taipei, Taoyuan and Hsinchu to Zhunan. It is the busiest stretch of the TRA network, shared by commuter locals and reserved expresses to the south and east.',
               '縦貫線の北部は基隆から台北、桃園、新竹を経て竹南まで。台鉄で最も列車が多い区間で、通勤の区間車のほか、中南部や東部へ向かう指定席列車も走ります。')),
    dict(slug='mountain', group='west', name=('山線（台中線）', 'Mountain Line (Taichung Line)', '山線（台中線）'), seg=[('WL', '竹南', '彰化')], own=('造橋', '成功'),
         cols=['臺北', '新竹', '竹南', '苗栗', '三義', '后里', '豐原', '臺中', '新烏日', '彰化'],
         od=[('苗栗', '臺中'), ('豐原', '臺中'), ('臺中', '彰化')], all=False, game='',
         text=('山線在竹南和海線分開，經過苗栗、三義、豐原、台中，到彰化再會合。要去台中市區搭山線，新烏日站可以轉乘高鐵台中站。',
               'The Mountain Line splits from the Coast Line at Zhunan, runs through Miaoli, Sanyi, Fengyuan and Taichung, and meets it again at Changhua. Use it for central Taichung. Xinwuri Station connects with THSR Taichung.',
               '山線は竹南で海線と分かれ、苗栗、三義、豊原、台中を通って彰化で再び合流します。台中市街へはこちらを利用します。新烏日駅は高鉄台中駅との乗換駅です。')),
    dict(slug='coast', group='west', name=('海線', 'Coast Line', '海線（海岸線）'), seg=[('WL-C', '竹南', '彰化')], own=('談文', '追分'),
         cols=['臺北', '新竹', '竹南', '後龍', '白沙屯', '通霄', '苑裡', '大甲', '清水', '沙鹿', '追分', '彰化'],
         od=[('臺北', '大甲'), ('新竹', '沙鹿'), ('沙鹿', '彰化')], all=False, game='',
         text=('海線從竹南沿著海岸走，經過後龍、白沙屯、通霄、大甲、沙鹿到彰化。去白沙屯拱天宮、大甲鎮瀾宮搭這條線。談文、大山、新埔、日南、追分還保留日治時期的木造車站。',
               'The Coast Line follows the shore from Zhunan through Houlong, Baishatun, Tongxiao, Dajia and Shalu to Changhua. It serves the Baishatun and Dajia Mazu temples and still has five wooden stations from the Japanese era: Tanwen, Dashan, Xinpu, Rinan and Zhuifen.',
               '海線は竹南から海岸に沿って後龍、白沙屯、通霄、大甲、沙鹿を通り彰化へ向かいます。白沙屯や大甲の媽祖廟へはこの路線が便利です。談文、大山、新埔、日南、追分には日本時代の木造駅舎が残っています。')),
    dict(slug='south', group='west', name=('縱貫線南段', 'Southern West Coast Line', '縦貫線（南部）'), seg=[('WL', '彰化', '高雄')], own=('花壇', '高雄'),
         cols=['臺中', '彰化', '員林', '田中', '斗六', '斗南', '民雄', '嘉義', '新營', '善化', '臺南', '岡山', '新左營', '高雄'],
         od=[('彰化', '嘉義'), ('嘉義', '臺南'), ('臺南', '高雄')], all=False, game='',
         text=('縱貫線南段從彰化往南，經過斗六、嘉義、台南到高雄。在嘉義可以換阿里山林鐵，在新左營可以換高鐵左營站。',
               'The southern section of the West Coast Line runs from Changhua through Douliu, Chiayi and Tainan to Kaohsiung. Change at Chiayi for the Alishan Forest Railway and at Xinzuoying for THSR Zuoying.',
               '縦貫線の南部は彰化から斗六、嘉義、台南を経て高雄まで。嘉義で阿里山林業鉄路、新左営で高鉄左営駅に乗り換えられます。')),
    dict(slug='pingtung', group='west', name=('屏東線', 'Pingtung Line', '屏東線'), seg=[('WL', '高雄', '屏東'), ('SL', '屏東', '枋寮')], own=('民族', '枋寮'),
         cols=['新左營', '高雄', '鳳山', '九曲堂', '屏東', '潮州', '南州', '林邊', '枋寮'],
         od=[('高雄', '屏東'), ('高雄', '潮州'), ('高雄', '枋寮')], all=False, game='',
         text=('屏東線從高雄經過鳳山、屏東、潮州到枋寮，再往前接南迴線到台東。區間車大多開到潮州，往枋寮的班次比較少，出發前先看末班車。',
               'The Pingtung Line runs from Kaohsiung through Fengshan, Pingtung and Chaozhou to Fangliao, where it meets the South Link Line to Taitung. Most locals end at Chaozhou, so check the last train if you are going on to Fangliao.',
               '屏東線は高雄から鳳山、屏東、潮州を経て枋寮まで走り、その先は南廻線で台東へ続きます。区間車の多くは潮州止まりです。枋寮まで行く場合は終電を確認してください。')),
    dict(slug='yilan', group='east', name=('宜蘭線', 'Yilan Line', '宜蘭線'), seg=[('EL', '八堵', '蘇澳新'), ('SU', '蘇澳新', '蘇澳')], own=('暖暖', '蘇澳'),
         cols=['臺北', '松山', '八堵', '瑞芳', '福隆', '頭城', '礁溪', '宜蘭', '羅東', '蘇澳新', '蘇澳'],
         od=[('臺北', '瑞芳'), ('臺北', '礁溪'), ('臺北', '羅東')], all=False, game='',
         text=('宜蘭線從八堵經過瑞芳、福隆、礁溪、宜蘭、羅東到蘇澳。石城到外澳這段貼著太平洋，天氣好時看得到龜山島。去九份在瑞芳下車，泡溫泉在礁溪下車。',
               'The Yilan Line runs from Badu through Ruifang, Fulong, Jiaoxi, Yilan and Luodong to Su’ao. Between Shicheng and Wai’ao it hugs the Pacific, with views of Guishan Island on clear days. Get off at Ruifang for Jiufen and at Jiaoxi for hot springs.',
               '宜蘭線は八堵から瑞芳、福隆、礁渓、宜蘭、羅東を経て蘇澳まで走ります。石城から外澳までは太平洋沿いで、晴れた日には亀山島が見えます。九份へは瑞芳、温泉へは礁渓で下車します。')),
    dict(slug='north-link', group='east', name=('北迴線', 'North Link Line', '北廻線'), seg=[('EL', '蘇澳新', '花蓮')], own=('永樂', '花蓮'),
         cols=['臺北', '宜蘭', '羅東', '蘇澳新', '東澳', '南澳', '和平', '崇德', '新城', '北埔', '花蓮'],
         od=[('臺北', '花蓮'), ('羅東', '花蓮'), ('蘇澳新', '花蓮')], all=True, game='',
         text=('北迴線從蘇澳新穿過一連串隧道到花蓮，沿途是中央山脈東側的斷崖和海岸。去太魯閣在新城站下車，出站後換客運或接駁車。',
               'The North Link Line tunnels its way from Su’aoxin to Hualien beneath the cliffs where the Central Mountain Range meets the Pacific. For Taroko, get off at Xincheng and continue by bus or shuttle.',
               '北廻線は蘇澳新から長いトンネルをいくつも抜けて花蓮へ向かいます。中央山脈が太平洋に落ち込む断崖沿いの路線です。太魯閣へは新城駅で降り、バスなどに乗り換えます。')),
    dict(slug='hualien-taitung', back='花蓮', group='east', name=('花東線（台東線）', 'Hualien–Taitung Line', '花東線（台東線）'), seg=[('EL', '花蓮', '臺東')], own=('吉安', '山里'),
         cols=['臺北', '花蓮', '鳳林', '光復', '瑞穗', '玉里', '富里', '池上', '關山', '鹿野', '臺東'],
         od=[('花蓮', '臺東'), ('花蓮', '玉里'), ('臺東', '池上')], all=True, game='/hualien/',
         text=('花東線走在中央山脈和海岸山脈之間的縱谷，經過瑞穗、玉里、池上、關山到台東。稻田最有名的是池上到關山這一帶。區間車班次不多，下車前先看好回程。',
               'The Hualien–Taitung Line runs down the East Rift Valley between two mountain ranges, through Ruisui, Yuli, Chishang and Guanshan to Taitung. The rice fields around Chishang and Guanshan are its best-known view. Local trains are infrequent, so check your return before getting off.',
               '花東線は中央山脈と海岸山脈にはさまれた花東縦谷を走り、瑞穂、玉里、池上、関山を経て台東へ向かいます。池上から関山にかけての田園風景が有名です。区間車は本数が少ないため、降りる前に帰りの列車を確認してください。')),
    dict(slug='south-link', back='高雄', group='east', name=('南迴線', 'South Link Line', '南廻線'), seg=[('SL', '枋寮', '臺東')], own=('加祿', '康樂'),
         cols=['新左營', '高雄', '屏東', '潮州', '枋寮', '加祿', '內獅', '枋山', '大武', '瀧溪', '金崙', '太麻里', '知本', '康樂', '臺東'],
         od=[('高雄', '臺東'), ('枋寮', '臺東'), ('高雄', '知本')], all=True, game='',
         text=('南迴線從枋寮翻過中央山脈南端到台東，先看台灣海峽，穿過長隧道後換成太平洋。金崙、太麻里、知本都在這條線上。班次不多，多數是對號列車，最好先訂票。',
               'The South Link Line crosses the southern end of the Central Mountain Range from Fangliao to Taitung. You see the Taiwan Strait first, then the Pacific after the long tunnels. Jinlun, Taimali and Zhiben are all on this line. Trains are few and mostly reserved, so book ahead.',
               '南廻線は枋寮から中央山脈の南端を越えて台東へ向かいます。前半は台湾海峡、長いトンネルを抜けると太平洋が見えます。金崙、太麻里、知本もこの沿線です。本数が少なく指定席列車が中心なので、早めの予約がおすすめです。')),
]
BY_SLUG = {l['slug']: l for l in LINES}
GROUPS = [('branch', ('支線', 'Branch lines', '支線')), ('west', ('西部幹線', 'West coast', '西部幹線')), ('east', ('東部與南迴', 'East coast and South Link', '東部・南廻'))]
TYPE = {'1': ('太魯閣', 'Taroko', '太魯閣'), '2': ('普悠瑪', 'Puyuma', '普悠瑪'), '3': ('自強', 'Tze-Chiang', '自強'), '11': ('自強', 'Tze-Chiang', '自強'),
        '4': ('莒光', 'Chu-Kuang', '莒光'), '5': ('復興', 'Fu-Hsing', '復興'), '6': ('區間', 'Local', '区間'), '10': ('區間快', 'Fast Local', '区間快'), '7': ('普快', 'Ordinary', '普通')}
RESERVED = ('1', '2', '3', '11', '4', '5')
INDEX = '/live/line/'
I = {'zh': 0, 'en': 1, 'ja': 2}


def load_lines(root):
    f = Path(root) / 'tools' / 'live_lines.json'
    return json.loads(f.read_text(encoding='utf-8')) if f.exists() else None


def ln_path(slug):
    return f'{INDEX}{slug}/'


def lines_of(data, sid):
    """這一站在哪幾條線上"""
    return [l for l in LINES if data and any(s == sid for s, _ in data['lines'][l['slug']]['st'])]


def area(line, coords):
    """地圖網址：剛好框住整條線"""
    pts = [coords[s][3:5] for s, _ in line['st'] if s in coords]
    lon, lat = [p[0] for p in pts], [p[1] for p in pts]
    return '#area-' + ','.join(f'{v:.3f}' for v in (min(lon), min(lat), max(lon), max(lat)))


def duration(sec, lang):
    if lang == 'zh':
        return dur(sec)
    h, m = divmod(round(sec / 60), 60)
    if lang == 'en':
        return ' '.join(x for x in (f'{h} h' if h else '', f'{m} min' if m or not h else '') if x)
    return (f'{h}時間' if h else '') + (f'{m}分' if m or not h else '')


def content(data, stations, od, coords, slug, lang='zh'):
    """回傳 (title, desc, h1, article, 地圖網址, 常見問題)"""
    def tr(*x):
        return x[I[lang]]

    L, D = BY_SLUG[slug], data['lines'][slug]
    name = L['name'][I[lang]]
    tra = stations['tra']

    def sn(sid):
        v = tra[sid]
        return v['en'] if lang == 'en' else v['name'].replace('臺', '台')

    def sl(sid):
        return f'<a href="{st_path("tra", tra[sid])}">{escape(sn(sid))}</a>'

    ids = [s for s, _ in D['st']]
    towards = (sn(D['cols'][-1]), sn(next(s for s in D['cols'] if tra[s]['name'] == L.get('back', tra[D['cols'][0]]['name']))))
    a, b = ids[0], ids[-1]
    km = D['st'][-1][1]
    arrow = tr('到', ' to ', '〜')

    # 重點區間：首末班、最快、票價
    fares = {}
    node = {v['tra'][1]: k for k, v in od['nodes'].items() if v['tra']}
    cards, faq = [], []
    for o in D['od']:
        x, y = o['a'], o['b']
        rows = []
        for (p, q), z in (((x, y), o['go']), ((y, x), o['back'])):
            if not z:
                continue
            fast = z['fast']
            note = '' if fast[3] == '1111111' else tr(f'（{daytxt(fast[3])}行駛）', f' ({daytxt(fast[3], lang)})', f'（{daytxt(fast[3], lang)}運転）')
            rows.append((sn(p) + ' → ' + sn(q),
                         tr(f'首班 <b>{hm(z["first"])}</b>・末班 <b>{hm(z["last"])}</b><br>平日直達 {z["n"]} 班・最快 {duration(fast[1] - fast[0], lang)}{note}',
                            f'First <b>{hm(z["first"])}</b> · Last <b>{hm(z["last"])}</b><br>{z["n"]} direct trains on weekdays · fastest {duration(fast[1] - fast[0], lang)}{note}',
                            f'始発 <b>{hm(z["first"])}</b>・終電 <b>{hm(z["last"])}</b><br>平日の直通 {z["n"]} 本・最速 {duration(fast[1] - fast[0], lang)}{note}')))
        key = f'{node.get(x)}-{node.get(y)}'
        if key in od['pairs'] and 'tra' in od['pairs'][key]:
            rows.append((tr('票價與完整班次', 'Fares and full timetable', '運賃と全列車'),
                         f'<a href="{rt_path(key)}">{escape(sn(x))} → {escape(sn(y))}</a> · <a href="{rt_path(node[y] + "-" + node[x])}">{escape(sn(y))} → {escape(sn(x))}</a>'))
        cards.append('<dl class="stinfo">' + ''.join(f'<div><dt>{escape(k)}</dt><dd>{v}</dd></div>' for k, v in rows) + '</dl>')

    # 車站：畫成一條線
    stops = ''.join(f'<li><a href="{st_path("tra", tra[s])}">{escape(sn(s))}</a><small>{k:g} km</small></li>' for s, k in D['st'])

    # 時刻表：每列一班車
    names = [f'<th scope="col">{escape(sn(s))}</th>' for s in D['cols']]
    tables = []
    for d in ('0', '1'):
        T = D['trains'][d]
        if not T:
            continue
        cols = D['cols'] if d == '0' else D['cols'][::-1]
        heads = names if d == '0' else names[::-1]
        body = []
        for no, ty, days, times in T:
            t = times if d == '0' else times[::-1]
            day = '' if days == '1111111' else f'<small>{daytxt(days, lang)}</small>'
            body.append(f'<tr><th scope="row"><a href="/live/#tra-{no}">{TYPE.get(ty, ("",) * 3)[I[lang]]} {no}</a>{day}</th>'
                        + ''.join(f'<td>{hm(v)}</td>' if v is not None else '<td class="skip">–</td>' for v in t) + '</tr>')
        wk = D['n'][d]
        to = towards[int(d)]
        way = tr(f'往{to}方向', f'Towards {to}', f'{to}方面')
        cnt = tr(f'平日 {wk[0]} 班、週六 {wk[1]} 班、週日 {wk[2]} 班', f'{wk[0]} trains on weekdays, {wk[1]} on Saturdays, {wk[2]} on Sundays',
                 f'平日 {wk[0]} 本、土曜 {wk[1]} 本、日曜 {wk[2]} 本')
        tables.append(f'<h3>{escape(way)}</h3><p class="bnote">{cnt}</p><div class="ttwrap"><table class="tt lt"><thead><tr><th scope="col">{tr("車次", "Train", "列車")}</th>'
                      f'{"".join(heads)}</tr></thead><tbody>{"".join(body)}</tbody></table></div>')
    kind = (tr('時刻表', 'Timetable', '時刻表') if D['all'] else tr('對號列車時刻表', 'Reserved express timetable', '指定席列車の時刻表'))
    note = tr('中途站是開車時間，列車的終點站是到達時間。車次下方沒有註記就是每天行駛。',
              'Times are departures, or arrivals at the last stop of a train. Trains run daily unless days are shown under the number.',
              '途中駅は発車時刻、列車の終着駅は到着時刻です。列車番号の下に記載がなければ毎日運転します。')
    if not D['all']:
        note += tr('這條線的區間車很密，請點上面的車站看班次，或在地圖查兩站之間的車。',
                   ' Local trains are too frequent to list here. Pick a station above, or search between two stations on the map.',
                   '区間車は本数が多いため省略しています。上の駅名から発車案内を見るか、地図で2駅間を検索してください。')

    ver = data['v']
    first = D['od'][0]
    go = first['go'] or first['back']
    fa, fb = (first['a'], first['b']) if first['go'] else (first['b'], first['a'])
    title = tr(f'{name}時刻表｜{sn(fa)}到{sn(fb)}首班 {hm(go["first"])}、末班 {hm(go["last"])}｜{len(ids)} 站與列車動態',
               f'{name} timetable: {sn(fa)} to {sn(fb)}, first {hm(go["first"])}, last {hm(go["last"])}',
               f'{name}の時刻表｜{sn(fa)}から{sn(fb)}は始発{hm(go["first"])}・終電{hm(go["last"])}')
    desc = tr(f'{name}：{sn(a)}到{sn(b)}，{km:g} 公里、{len(ids)} 站。查各站時刻、首末班車與停靠站。{sn(fa)}到{sn(fb)}平日直達 {go["n"]} 班，最快 {duration(go["fast"][1] - go["fast"][0], lang)}。可在地圖上看列車現在到哪、有沒有誤點。',
              f'{name} train times from {sn(a)} to {sn(b)}: {len(ids)} stations over {km:g} km. {sn(fa)} to {sn(fb)} has {go["n"]} direct trains on weekdays, fastest {duration(go["fast"][1] - go["fast"][0], lang)}. Follow trains and delays on the live map.',
              f'{name}は{sn(a)}〜{sn(b)}、{km:g}km・{len(ids)}駅。各駅の時刻表、始発・終電、停車駅を掲載。{sn(fa)}から{sn(fb)}は平日直通{go["n"]}本、最速{duration(go["fast"][1] - go["fast"][0], lang)}。列車の位置と遅れは地図で確認できます。')

    def span(z, p, q):
        return tr(f'{sn(p)}往{sn(q)}首班 {hm(z["first"])}、末班 {hm(z["last"])}', f'{sn(p)} to {sn(q)}: first {hm(z["first"])}, last {hm(z["last"])}',
                  f'{sn(p)}から{sn(q)}は始発{hm(z["first"])}、終電{hm(z["last"])}')
    both = [span(z, p, q) for o in D['od'] for p, q, z in ((o['a'], o['b'], o['go']), (o['b'], o['a'], o['back'])) if z]
    faq.append((tr(f'{name}首班車、末班車是幾點？', f'When are the first and last trains on the {name}?', f'{name}の始発と終電は何時ですか？'),
                tr('；', '; ', '。').join(both) + tr('。以上是平日的直達車，週末與連假以當天時刻表為準。', '. These are direct weekday trains. Check the day’s timetable for weekends and holidays.', '。平日の直通列車の時刻です。週末や連休は当日の時刻表をご確認ください。')))
    n0, n1 = D['n']['0'], D['n']['1']
    faq.append((tr(f'{name}一天有幾班車？', f'How many trains run on the {name} each day?', f'{name}は1日に何本ありますか？'),
                tr(f'{"" if D["all"] else "對號列車"}平日往{towards[0]}方向 {n0[0]} 班、往{towards[1]}方向 {n1[0]} 班；週日分別是 {n0[2]} 班和 {n1[2]} 班。' + ('' if D['all'] else '區間車另計，班次更密。'),
                   f'On weekdays there are {n0[0]} {"" if D["all"] else "reserved "}trains towards {towards[0]} and {n1[0]} towards {towards[1]}. On Sundays there are {n0[2]} and {n1[2]}.' + ('' if D['all'] else ' Local trains run more often and are not included.'),
                   f'平日は{"" if D["all"] else "指定席列車が"}{towards[0]}方面{n0[0]}本、{towards[1]}方面{n1[0]}本、日曜はそれぞれ{n0[2]}本と{n1[2]}本です。' + ('' if D['all'] else '区間車はこれとは別に多数運転しています。'))))
    faq.append((tr(f'{name}現在有誤點嗎？', f'Is the {name} delayed right now?', f'{name}は遅れていますか？'),
                tr(f'按「在地圖看這條線」，就能看到{name}正在行駛的列車。台鐵有回報時會顯示誤點分鐘，點一班車就能追蹤。',
                   f'Open the {name} on the map to see the trains running now. Delays appear when TRA reports them. Select a train to follow it.',
                   f'地図で{name}を開くと走行中の列車が表示されます。台鉄から情報があれば遅延時間も出ます。列車を選ぶと追跡できます。')))

    rel = [k for k in od['pairs'] if 'tra' in od['pairs'][k] and all(od['nodes'][n]['tra'][1] in ids for n in k.split('-'))][:40]
    routes = ''.join(f'<a href="{rt_path(k)}">{escape(" → ".join(sn(od["nodes"][n]["tra"][1]) for n in k.split("-")))}</a>' for k in rel)
    others = ''.join(f'<a href="{ln_path(l["slug"])}">{escape(l["name"][I[lang]])}</a>' for l in LINES if l['slug'] != slug)
    game = f'<p><a href="{L["game"]}">{tr("自己開一趟" + name.split("（")[0], "Drive the " + name + " yourself", name.split("（")[0] + "を運転してみる")}</a> · {tr("免費的 3D 駕駛模擬，打開就能玩", "free 3D driving simulator in your browser", "ブラウザで遊べる無料の3D運転シミュレーター")}</p>' if L['game'] else ''
    article = '\n  '.join(x for x in [
        f'<p>{escape(L["text"][I[lang]])}</p>', game,
        f'<h2>{tr("首末班車與行車時間", "First and last trains", "始発・終電と所要時間")}</h2>' + ''.join(cards),
        f'<h2>{tr("停靠站", "Stations", "停車駅")}</h2><p class="bnote">{escape(sn(a))}{arrow}{escape(sn(b))} · {km:g} km · {tr(f"{len(ids)} 站", f"{len(ids)} stations", f"{len(ids)}駅")}</p><ol class="lnst">{stops}</ol>',
        f'<h2>{escape(name)}{" " if lang == "en" else ""}{kind.lower() if lang == "en" else kind}</h2><p class="bnote">{note}</p>' + ''.join(tables),
        f'<p class="bnote">{tr(f"依台鐵 {ver} 公布的定期時刻表整理，連假加開與臨時停駛以當天公告為準。", f"Based on the regular TRA timetable of {ver}. Holiday extras and cancellations are not included.", f"台鉄の{ver}版定期ダイヤに基づきます。連休の増発や運休は当日の案内をご確認ください。")}</p>',
        f'<h2>{tr("常見問題", "Questions", "よくある質問")}</h2><dl class="faq">' + ''.join(f'<dt>{escape(q)}</dt><dd>{escape(t)}</dd>' for q, t in faq) + '</dl>',
        f'<h2>{tr("沿線路線與票價", "Trips along this line", "沿線の経路と運賃")}</h2><p class="stlinks">{routes}</p>' if routes else '',
        f'<h2>{tr("其他路線", "Other lines", "ほかの路線")}</h2><p class="stlinks">{others}</p>',
    ] if x)
    return title, desc, name, article, area(D, coords), faq


def index_content(data, stations, lang='zh'):
    def tr(*x):
        return x[I[lang]]

    def sn(sid):
        v = stations['tra'][sid]
        return v['en'] if lang == 'en' else v['name'].replace('臺', '台')
    title = tr('台鐵各線時刻表｜平溪線、集集線、內灣線、南迴線首末班與停靠站', 'Taiwan Railway lines: timetables, stations and first and last trains', '台鉄の路線一覧｜平渓線・集集線・南廻線などの時刻表と停車駅')
    desc = tr(f'{len(LINES)} 條台鐵路線的時刻表、首末班車、停靠站與里程，包含平溪線、深澳線、內灣線、集集線等支線，以及山線、海線、宜蘭線、花東線和南迴線。每條線都能在地圖上看列車位置。',
              f'Timetables, first and last trains, stations and distances for {len(LINES)} Taiwan Railway lines, from the Pingxi and Jiji branches to the Mountain, Coast, Hualien–Taitung and South Link lines, each with a live map.',
              f'台鉄{len(LINES)}路線の時刻表、始発・終電、停車駅と距離。平渓線や集集線などの支線から、山線、海線、宜蘭線、花東線、南廻線まで、列車の位置も地図で確認できます。')
    out = [f'<p>{escape(desc)}</p>']
    for g, names in GROUPS:
        out.append(f'<h2>{names[I[lang]]}</h2><ul class="lnidx">' + ''.join(
            f'<li><a href="{ln_path(l["slug"])}">{escape(l["name"][I[lang]])}</a><small>{escape(sn(st[0][0]))} – {escape(sn(st[-1][0]))} · {st[-1][1]:g} km · {tr(f"{len(st)} 站", f"{len(st)} stations", f"{len(st)}駅")}</small></li>'
            for l in LINES if l['group'] == g for st in [data['lines'][l['slug']]['st']]) + '</ul>')
    return title, desc, tr('台鐵各線時刻表', 'Taiwan Railway lines', '台鉄の路線一覧'), '\n  '.join(out)


def links_block(lang='zh'):
    """地圖頁、路線總覽共用的線路連結"""
    title = ('依路線看時刻表', 'Timetables by line', '路線別の時刻表')[I[lang]]
    return (f'<h2>{title}</h2><p class="stlinks">' + ''.join(f'<a href="{ln_path(l["slug"])}">{escape(l["name"][I[lang]])}</a>' for l in LINES)
            + f'<a href="{INDEX}">{("全部路線", "All lines", "全路線")[I[lang]]} →</a></p>')


def station_links(data, sid, lang='zh'):
    ls = lines_of(data, sid)
    title = ('經過這一站的路線時刻表', 'Line timetables', 'この駅を通る路線の時刻表')[I[lang]]
    return f'<h2>{title}</h2><p class="stlinks">' + ''.join(f'<a href="{ln_path(l["slug"])}">{escape(l["name"][I[lang]])}</a>' for l in ls) + '</p>' if ls else ''


def pages(root, site, brand, data, stations, od, coords):
    out = []
    foot = (f'<p><a href="/live/">全台列車即時動態</a> · <a href="{INDEX}">台鐵各線</a> · <a href="/live/route/">路線票價</a> · <a href="/">火車駕駛模擬器</a>'
            f' · <a href="https://sectools.tw/support" rel="noopener">支持本站</a> · {brand("live")}</p>')

    def crumbs(*tail):
        items = [('火車駕駛模擬器', '/'), ('列車即時動態', '/live/'), ('台鐵各線', INDEX), *tail]
        return {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i, 'name': n, 'item': site + u} for i, (n, u) in enumerate(items, 1)]}

    title, desc, h1, article = index_content(data, stations)
    out.append(render(root, site, brand, INDEX, title, desc, h1, {'@context': 'https://schema.org', '@graph': [crumbs()]}, article + foot))
    for l in LINES:
        path = ln_path(l['slug'])
        title, desc, h1, article, box, faq = content(data, stations, od, coords, l['slug'])
        ld = {'@context': 'https://schema.org', '@graph': [crumbs((h1, path)), {'@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': t}} for q, t in faq]}]}
        out.append(render(root, site, brand, path, title, desc, h1, ld, article + foot, line=box))
    return out
