"""Model shelf metadata. Lengths describe the simulator's formations in js/data.js."""

from japan_stock import DRIVES, ROUTES
from rail_collection import BY_KEY as TW_PROFILES


# The destination printed on the vehicle stays in the local script, even
# when a player chooses a different language for the controls.
_LINES = {
    'hualien': (1.067, '玉里'),
    'pingxi': (1.067, '菁桐'),
    'alishan': (0.762, '祝山'),
    'thsr': (1.435, '左營'),
    'airport': (1.435, '老街溪'),
    'tamsui': (1.435, '淡水'),
    'metro-br-BR01-BR24': (1.435, '南港展覽館'),
    'metro-bl-BL01-BL23': (1.435, '南港展覽館'),
    'metro-o-O01-O21': (1.435, '迴龍'),
    'metro-r-R22-R28': (1.435, '淡水'),
    'metro-y-Y07-Y20': (1.435, '新北產業園區'),
    'metro-v-V01-V11': (1.435, '崁頂'),
    'metro-k-K01-K09': (1.435, '十四張'),
    'metro-c-C8-C14': (1.435, '哈瑪星'),
    'enoden': (1.067, '藤沢'),
    'yamanote': (1.067, '上野・池袋方面'),
    'chuo': (1.067, '高尾'),
    'keiyo': (1.067, '蘇我'),
    'keikyu': (1.435, '浦賀'),
    'shinkansen': (1.435, '新大阪'),
}

# Game key, display code, route, cars, metres, paint accent, localized name.
_LOCAL = ('台鐵區間車', 'TRA Local', '台鉄区間車')
_HSR = ('高速電聯車', 'High-speed EMU', '高速電車')
_TW = (
    ('emu800', 'EMU800', 'hualien', 8, 164.3, '#164781', _LOCAL),
    ('emu500', 'EMU500', 'hualien', 4, 81.3, '#173b8b', _LOCAL),
    ('emu900', 'EMU900', 'hualien', 10, 205.5, '#609c27', _LOCAL),
    ('emu3000', 'EMU3000', 'hualien', 12, 245.7, '#384353',
     ('新自強號', 'New Tze-Chiang Express', '新自強号')),
    ('puyuma', 'TEMU2000', 'hualien', 8, 168.39, '#d62b47',
     ('普悠瑪號', 'Puyuma Express', '普悠瑪号')),
    ('taroko', 'TEMU1000', 'hualien', 8, 163.49, '#e67a1b',
     ('太魯閣號', 'Taroko Express', '太魯閣号')),
    ('chu', 'E200', 'hualien', 9, 177.05, '#e16b32',
     ('莒光號', 'Chu-Kuang Express', '莒光号')),
    ('ppush', 'E1000', 'hualien', 14, 276.6, '#ed7027',
     ('推拉式自強號', 'Push-pull Tze-Chiang', 'プッシュプル自強号')),
    ('dr1000', 'DR1000', 'pingxi', 4, 79.1, '#d86b26',
     ('平溪線柴油客車', 'Pingxi diesel railcar', '平渓線の気動車')),
    ('dl', 'DL-42', 'alishan', 4, 52, '#b92e26',
     ('阿里山林鐵柴油機車', 'Alishan diesel locomotive', '阿里山のディーゼル機関車')),
    ('sl31', 'SL-31', 'alishan', 4, 52, '#816036',
     ('阿里山林鐵蒸汽機車', 'Alishan Shay locomotive', '阿里山のシェイ式蒸気機関車')),
    ('hinoki', 'Hinoki', 'alishan', 4, 52, '#a46632',
     ('阿里山林鐵檜木客車', 'Alishan cypress coach', '阿里山のヒノキ客車')),
    ('t700', '700T', 'thsr', 12, 304, '#e16a13', _HSR),
    ('n700st', 'N700ST', 'thsr', 12, 304, '#eb6815', _HSR),
    ('c301', 'C301', 'tamsui', 6, 141, '#2358ac',
     ('淡水信義線初代電聯車', 'First-generation Tamsui EMU', '淡水信義線の初代電車')),
    ('c321', 'C321', 'metro-bl-BL01-BL23', 6, 141, '#2358ac',
     ('板南線電聯車', 'Bannan Line', '板南線電車')),
    ('c370', 'C370', 'metro-br-BR01-BR24', 4, 55.12, '#2257a3',
     ('文湖線中運量電聯車', 'Wenhu Line', '文湖線の中量電車')),
    ('c371', 'C371', 'metro-o-O01-O21', 6, 141, '#2358ac',
     ('北捷中和新蘆線', 'Zhonghe–Xinlu Line', '台北MRT中和新蘆線')),
    ('c381', 'C381', 'metro-r-R22-R28', 6, 141, '#1b68bb',
     ('北捷淡水信義線', 'Tamsui–Xinyi Line', '台北MRT淡水信義線')),
    ('medium', '117', 'metro-y-Y07-Y20', 4, 68.4, '#c19a11',
     ('環狀線中運量電聯車', 'Circular Line', '環状線の中量電車')),
    ('ap1000', 'AP1000', 'airport', 4, 82, '#2761b1',
     ('機場捷運普通車', 'Airport MRT commuter', '空港線普通車')),
    ('ap2000', 'AP2000', 'airport', 5, 102, '#943f93',
     ('機場捷運直達車', 'Airport MRT express', '空港線直達車')),
    ('danhai', '1101', 'metro-v-V01-V11', 5, 34.45, '#258cab',
     ('淡海輕軌', 'Danhai light rail', '淡海ライトレール')),
    ('ankeng', '2115', 'metro-k-K01-K09', 5, 34.45, '#a67a3e',
     ('安坑輕軌', 'Ankeng light rail', '安坑ライトレール')),
    ('urbos', 'CAF Urbos 3', 'metro-c-C8-C14', 5, 34.16, '#389744',
     ('高雄輕軌', 'Kaohsiung Light Rail', '高雄ライトレール')),
)

# Use the existing class ID for favorites, but the route-specific profile
# for the guide. Both E233 liveries belong to one class in the catalogue.
_JP = (
    ('e1000', '1000形', 'enoden', 4, 50.8, '#60764b'),
    ('e300', '300形', 'enoden', 4, 49.5, '#32654b'),
    ('e10', '10形', 'enoden', 4, 50.8, '#293a83'),
    ('e500', '500形', 'enoden', 4, 50.8, '#13615a'),
    ('e235', 'E235-0', 'yamanote', 11, 220, '#76ac29'),
    ('e233chuo', 'E233-0', 'chuo', 12, 240, '#ee5e18'),
    ('e233', 'E233-5000', 'keiyo', 10, 200, '#c21937'),
    ('k201', '201系', 'keiyo', 10, 200, '#2399be'),
    ('k205', '205系', 'keiyo', 10, 200, '#ac223c'),
    ('k209', '209-500', 'keiyo', 10, 200, '#bf1637'),
    ('kk1000', '新1000形', 'keikyu', 6, 108, '#bf1628'),
    ('kk2100', '2100形', 'keikyu', 8, 144, '#be2231'),
    ('kk600', '600形', 'keikyu', 8, 144, '#bf1628'),
    ('kk800', '800形', 'keikyu', 6, 108, '#b71d24'),
    ('n700s', 'N700S', 'shinkansen', 16, 404.7, '#154e88'),
)

# Visible details in the illustrated game models. See js/picture-train.js,
# js/taiwan-cabs.js, js/japan-cabs.js, js/n700st.js and art/rolling-stock/EXTERIORS.md.
_NOTES = {
    'emu800': (
        '順著藍色車頭下緣看，黃色弧線像一道微笑。四盞頭燈分成上下兩對。',
        'A yellow smile curves under the blue cab face. Look for two pairs of headlights, one above the other.',
        '青い前面の下に、笑顔のような黄色いカーブ。前照灯は上下に2灯ずつ並びます。'),
    'emu500': (
        '藍色車頭正中是貫通門，兩側各有三道白線往門邊折下。',
        'Three white stripes on either side of the blue cab turn down towards the central gangway door.',
        '青い前面の両側から白い線が3本ずつ伸び、中央の貫通扉の手前で下に折れます。'),
    'emu900': (
        '從側面沿著綠色腰帶往前看，到了黑色車頭，兩端就像笑起來的嘴角。',
        'Follow the green stripe to the black cab face, where it curls up at both ends like a smile.',
        '側面の緑の帯をたどると、黒い前面で口角を上げたようなカーブを描きます。'),
    'emu3000': (
        '深色面罩沿著白色車鼻向下收窄。轉到側面，細紅線下方是一扇扇圓角車窗。',
        'The dark surround tapers towards the white nose. Turn to the side to see individual round-cornered windows below a fine red stripe.',
        '白い先頭部に沿って黒い部分が下に向かって細くなります。側面には細い赤いラインの下に、角を丸めた窓が一つずつ並びます。'),
    'puyuma': (
        '前窗四周是一大片紅色，經過左右兩組燈具後，紅色一路收窄到車鼻。',
        'The broad red panel around the windscreen narrows as it passes between the two lamp clusters.',
        '前面窓の周りに広がる赤い塗り分けが、左右のライトの間を通って次第に細くなります。'),
    'taroko': (
        '白色車頭上有一道橘色弧線。轉到側面，留意它和深色窗帶的位置。',
        'An orange curve sweeps around the white nose. Turn the model to see how it sits below the dark window band.',
        '白い先頭部に沿ってオレンジの線が弧を描きます。横から黒い窓帯との位置関係を見てみましょう。'),
    'chu': (
        'E229 的象牙白飾帶在車頭收成 V 字。沿著平整的機車側面轉一圈，可以看到兩端各有一座駕駛室，車頂中段有斜面格柵。',
        'An ivory stripe forms a V on the nose of E229. Follow the smooth sides to find a cab at each end and a sloping grille on the roof.',
        'E229の前面にはアイボリーのV字帯。平らな側面に沿って回すと、両端の運転台や屋根の上の斜めの通風口が見えます。'),
    'ppush': (
        '沿著 E1035 側面的兩條紅線走到駕駛室旁，看它們如何在三角窗下方合成一條。車身上有兩個小方格柵，兩組大型通風箱則在車頂。',
        'Follow the twin red stripes on E1035 until they meet below the triangular cab window. Look for two small square grilles on the side and two large vent housings on the roof.',
        'E1035の側面の赤い2本の帯は、運転台の三角窓の下で1本に合流します。側面に小さな通風口が2つ、屋根には大きな通風箱が2つあります。'),
    'dr1000': (
        '黃色車頭中央有一扇窄門。兩盞圓燈高掛在前窗上方，橘線沿著銀色車側延伸。',
        'Two round lamps sit above the windows on either side of the yellow end door. An orange stripe runs down the ribbed silver sides.',
        '黄色い前面中央に細い貫通扉があり、左右の窓の上に丸いライトが並びます。銀色の側面にはオレンジの帯が走ります。'),
    'dl': (
        '短短的紅色車鼻上有一道米白色的弧線。越過駕駛室，長引擎罩兩側排滿了百葉窗。',
        'A cream stripe curves across the short red nose. Beyond the cab, rows of louvres line the long engine hood.',
        '短い赤いボンネットにクリーム色の帯が弧を描きます。運転室の後ろには長い機関室があり、側面に通風口が並びます。'),
    'sl31': (
        '從正面看，鍋爐偏向一側。轉到側面，找找三支直立的汽缸和沿車架延伸的傳動軸。',
        'Look head-on to see the offset boiler. Turn the engine to find three upright cylinders and a drive shaft running along the frame.',
        '正面から見るとボイラーが片側に寄っています。側面には縦に並ぶ3本のシリンダーと台枠に沿う伝動軸があります。'),
    'hinoki': (
        '紅色 DL-42 後方連著檜木客車。轉到側面看木板拼縫和一排九扇窗，夜間可以點亮客席。',
        'A red DL-42 hauls a cypress coach. Turn it sideways to see the timber joints and nine windows, then light up the seats at night.',
        '赤いDL-42の後ろにヒノキ客車を連結。横から板の継ぎ目と9枚の窓を眺め、夜は客室に明かりをともせます。'),
    't700': (
        '橘色腰帶一路繞到低低的鼻尖，駕駛窗就在鼻尖後上方。',
        'The orange stripe wraps around the low nose, with the windscreen set high behind it.',
        '低い鼻先をオレンジ色の帯がぐるりと囲み、その後ろの高い位置に運転台の窓があります。'),
    'n700st': (
        '從側面看，橘線與黑線在車門下方交錯，前端留下一大片白色。',
        'Look beneath the door where the orange and black stripes cross, leaving the long nose white.',
        '横から見ると、扉の下でオレンジと黒のラインが交差し、長い先頭部には白が広がります。'),
    'c301': (
        '前窗兩側向後折，藍帶橫過車頭。左右雨刷停在不同的角度，放大車頭就能看清楚。',
        'The outer windscreen panels fold back above a blue band. Zoom in to see how the two wipers rest at different angles.',
        '前面窓の両端が後ろに折れ、その下を青い帯が横切ります。拡大して左右のワイパーが止まる角度を見比べてください。'),
    'c321': (
        '和 C301 比一比，這款車的前窗較平。兩組圓燈嵌在橫向藍帶裡，貫通門下方有兩個深色鉸鏈。',
        'Compare the flatter front with the C301. The blue band holds two pairs of round lamps. Look for two dark hinges at the foot of the gangway door.',
        'C301よりも平らな前面です。青帯の中に左右2灯ずつの丸いライトがあり、貫通扉の下には黒いヒンジが2つあります。'),
    'c370': (
        '大面積前窗下方有四盞圓燈。開啟頭燈時，亮起的是靠近中央的兩顆小燈。',
        'Four round lamps sit below the wide windscreen. Switch on the headlights to see the two smaller inner lamps light up.',
        '大きな前面窓の下に丸いライトが4つ。前照灯を点けると、内側の小さな2灯が光ります。'),
    'medium': (
        '前窗上方和車側都是亮黃色。車號 117 藏在前窗一角，兩組圓燈下方各有一排橫向格柵。',
        'A yellow band wraps over the windscreen of car 117. Below each pair of round lamps is a grille with horizontal slats.',
        '前面窓の上から側面まで続く黄色い帯が目印です。窓の隅には車番117、左右の丸いライトの下には横長の通風口があります。'),
    'ap1000': (
        '藍線沿著車窗下緣延伸到車頭兩角。中央窄門上方的顯示器寫著「普通車」。',
        'A blue stripe runs below the windows and curves around the nose. The sign above the narrow front door reads 普通車 for the commuter service.',
        '窓下の青い帯が前面の両端まで回り込みます。中央の細い扉の上に「普通車」と表示されます。'),
    'ap2000': (
        '紫紅色腰帶和窗內一排排高椅背，是這款直達車的特徵。遊戲裡沿用普通車的停站。',
        'Look for a purple stripe and rows of high-backed seats. In the simulator this express train calls at the commuter stops.',
        '赤紫の帯と窓越しに見える背の高い座席が特徴です。ゲームでは普通車と同じ駅に停まります。'),
    'danhai': (
        '水藍色車側佈滿波紋。沿著低地板車門往後看，黑色風琴罩連接著短短的車廂。',
        'Ripples run across the blue body. Behind the low doors, dark accordion joints connect the short sections.',
        '水色の車体に波紋が広がります。低い乗降口の先には、短い車体をつなぐ黒い蛇腹があります。'),
    'ankeng': (
        '香檳金車身配上深色窗帶。前窗下方兩列小燈沿著燈罩向外揚起，門窗一路延伸到踏板旁。',
        'A dark window band contrasts with the champagne body. The lights sweep up at the outer corners and glass doors reach nearly to the step.',
        'シャンパンゴールドの車体に濃い窓帯が続きます。前面のライトは外側へ向かってつり上がり、扉の窓は足元まで伸びています。'),
    'urbos': (
        '珍珠綠和白色沿著車側延伸。轉到側面，數一數五節車廂之間的四道黑色風琴罩。',
        'Pearl green and white run along the sides. Turn the tram sideways and count the four black accordion joints between its five sections.',
        '車体を彩るパールグリーンと白。横から眺めて、5つの車体をつなぐ黒い蛇腹を4つ探してみましょう。'),
    'c371': (
        '車窗下方的藍帶橫過車頭，左右兩組燈都嵌在帶子裡。',
        'A straight blue band runs below the cab windows, with a pair of lamps set into each side.',
        '前面窓の下を青い帯がまっすぐ横切り、左右に2灯ずつライトが収まっています。'),
    'c381': (
        '車頭兩側的藍帶往中央收尖，燈罩也順著斜線延伸，像一對展開的翅膀。',
        'The blue bands taper towards the centre. Angled lamp covers complete the wing shape.',
        '左右の青い帯が中央に向かって細くなり、斜めのライトカバーと合わせて翼のように見えます。'),
    'e1000': (
        '米色車頭繞著兩道橄欖綠線，三片前窗彼此帶著一點夾角。',
        'Two olive-green stripes wrap around the cream front. The three panes of glass meet at slight angles.',
        'クリーム色の前面にオリーブ色の帯が2本。3枚の窓ガラスが少しずつ角度を変えて並びます。'),
    'e300': (
        '三片前窗下方掛著「藤沢－鎌倉」區間牌，兩邊的燈具上下排列。',
        'A Fujisawa–Kamakura board sits below the three front windows, flanked by vertical pairs of lamps.',
        '正面の3枚窓の下に「藤沢－鎌倉」の区間板。左右のライトは縦に並びます。'),
    'e10': (
        '深藍色車頭鑲著弧形金邊，中央一盞圓燈正好落在窗戶下方。',
        'Curved gold trim frames the dark blue front. A single round headlight sits below the windows.',
        '濃紺の正面を金色の曲線が縁取り、窓の下の中央に丸い前照灯が1灯あります。'),
    'e500': (
        '整片前窗泛著綠色，細細的金線沿著車頭延伸。尾燈的位置比頭燈低。',
        'A fine gold line runs along the green front. The outer tail lamps sit lower than the headlights.',
        '緑がかった大きな前面窓と細い金色の帯が目印。外側の尾灯は前照灯より低い位置にあります。'),
    'e235': (
        '前窗上下的黃綠色看似整片，靠近看就會發現黑綠相間的小方格。',
        'Look closely at the lime-green panels above and below the windscreen to see the pattern of tiny squares.',
        '前面窓の上下に広がる黄緑色の部分に近づくと、小さな四角の模様が見えてきます。'),
    'e233chuo': (
        '前窗下方正中央留白，橘色分在左右兩側，長方形頭燈則裝在車頂附近。',
        'Orange panels flank the white centre below the windscreen. The rectangular headlights sit near the roof.',
        '前面窓の下は中央が白く、左右がオレンジ色。屋根のすぐ下に四角い前照灯があります。'),
    'e233': (
        '和中央線的 E233 系比一比。京葉線這款正中央有紅帶，上方的頭燈是圓形。',
        'Compare it with the Chūō E233. This Keiyō version has a red band across the centre and round headlights up high.',
        '中央線のE233系と見比べてみましょう。京葉線の車両は正面中央に赤い帯が入り、上部の前照灯は丸形です。'),
    'k201': (
        '整個車身都是天藍色。從正面仔細看，左右兩片前窗的下緣並不一樣高。',
        'The sky-blue paint covers the entire body. Notice how the two front windows end at different heights.',
        '車体はスカイブルー一色。正面から見ると、左右の窓の下端に段差があります。'),
    'k205': (
        '紅色腰帶中嵌著四個圓燈，白燈在內側，紅色尾燈在外側。',
        'Four round lamps sit in the red stripe. The white headlights are on the inside and the red tail lamps on the outside.',
        '赤い帯の中に丸いライトが4灯。内側が白い前照灯、外側が赤い尾灯です。'),
    'k209': (
        '紅帶下方有一個橫長的黑色梯形燈箱，左右兩組燈都收在裡面。',
        'Both pairs of lamps sit in a wide black trapezoid just below the red band.',
        '赤い帯の下にある横長の黒い台形の中に、左右のライトが収まっています。'),
    'kk1000': (
        '前窗被直框分成好幾塊。沿著車身看回車頭，白色寬帶的兩端圓圓地收尾。',
        'Upright frames divide the front glass. The broad white band curves around the corners of the cab.',
        '前面窓を縦の柱が区切ります。太い白帯は運転台の角に沿って丸く回り込みます。'),
    'kk2100': (
        '大片前窗下方有兩個長條燈座。抬頭看，行先顯示器左邊的綠色小窗寫著「快特」。',
        'Look for the long lamp housings below the windscreen. The small green sign beside the destination reads 快特 for the limited express.',
        '大きな前面窓の下に横長のライトケースが2つ。上の行先表示の左側には緑色の「快特」表示があります。'),
    'kk600': (
        '正對車頭看，貫通門偏在左邊，右側留給寬大的駕駛窗。',
        'Face the train head-on. The gangway door sits to the left, leaving a wide cab window on the right.',
        '正面から見ると貫通扉が左に寄り、右側に大きな運転台の窓が広がります。'),
    'kk800': (
        '車頭中央沒有貫通門。抬頭看，兩個顯示窗中間夾著一盞圓燈。',
        'The front has no gangway door. A single round headlight sits between two destination panels.',
        '正面には貫通扉がありません。上部の表示器の間に丸い前照灯が1灯あります。'),
    'n700s': (
        '白色車身側面有兩道深藍線，轉到斜前方，可以看見車鼻兩側隆起的稜線。',
        'Two dark blue stripes run along the white body. A three-quarter view reveals the raised shoulders of the nose.',
        '白い車体に青い帯が2本。斜め前から見ると、先頭部の左右に張り出した稜線が見えます。'),
}


def stock(lang):
    """Return shelf entries with links ready to use in the requested edition."""
    index = ('zh', 'en', 'ja').index(lang)
    prefix = '' if lang == 'zh' else '/' + lang
    rows = []

    def add(key, code, line, cars, length, accent, name, country, identity, mapped, guide, play):
        gauge, dest = _LINES[line]
        if key == 'kk2100':
            dest = '三崎口'  # The fast service passing at Samezu in js/render3d.js.
        rows.append(dict(key=key, code=code, name=name, line=line, country=country,
                         id=identity, mapped=mapped, guide=guide, play=prefix + play,
                         accent=accent, note=_NOTES[key][index], cars=cars, length=length,
                         gauge=gauge, dest=dest))

    for key, code, line, cars, length, accent, names in _TW:
        slug = {'ppush': 'e1000', 'chu': 'chukuang', 't700': '700t'}.get(key, key)
        # Only classes with a Taiwan catalogue entry share its favourites.
        # Other vehicles link to a local route guide when available. The
        # three railcar albums are link-only, as in js/vehicle-sources.js.
        mapped = slug in TW_PROFILES
        if mapped:
            guide = prefix + '/trains/' + slug + '/'
        elif key in ('emu800', 'emu500', 'dr1000'):
            guide = 'https://commons.wikimedia.org/wiki/Category:TRA_' + code
        elif line == 'alishan':
            guide = prefix + '/taiwan/#sunrise'
        else:
            service = line.split('-')[1] if line.startswith('metro-') else {'airport':'a', 'tamsui':'r'}[line]
            guide = f'{prefix}/metro/{service}/'
        if line.startswith('metro-'):
            # A metro interval selects the stock by service.
            _, service, start, end = line.split('-')
            play = f'/metro/drive/?line={service}&start={start}&end={end}'
        else:
            play = f'/{line}/?train={slug}'
        add(key, code, line, cars, length, accent, names[index], 'tw', slug, mapped, guide, play)

    profiles = {(model, route): (pid, slug)
                for pid, variants in DRIVES.items() for slug, model, route in variants}
    for key, code, line, cars, length, accent in _JP:
        pid, slug = profiles[key, line]
        name = ROUTES[line][index]
        if line in ('keiyo', 'yamanote', 'chuo'):
            name = ('JR' if lang == 'ja' else 'JR ') + name
        if lang == 'en':
            code = code.replace('新', 'New ').rstrip('形系')
        add(key, code, line, cars, length, accent, name, 'jp', pid, True,
            f'{prefix}/trains/{slug}/', f'/{line}/?train={key}')

    assert len(rows) == len(_NOTES) == len({r['key'] for r in rows})
    return rows
