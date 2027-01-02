"""台灣列車的車史、實車構造與車廂觀察。保留各年代資料原有的統計範圍。"""

TRANSLATIONS = {'en': {}, 'ja': {}}


def _t(zh, en, ja):
    TRANSLATIONS['en'][zh] = en
    TRANSLATIONS['ja'][zh] = ja
    return zh


_TRA = 'https://www.trc.com.tw/tra-tip-web/tip/file/'
_TRACTION = _TRA + '60f8c07d-9b70-49eb-8987-d52ea3493388#page='
_METRO = 'https://www.metro.taipei/News_Content.aspx?n=30CCEFD2A45592BF&s='
SOURCES = {
    'htName': [
        _t('臺鐵｜光華號公開命名', 'TRA · Naming the Kuang-Hua', '台鉄｜光華号の愛称公募'),
        _TRA + '0f536c54-affe-4aa6-b13c-f3b764a18356#page=15'],
    'htEast': [
        _t('臺鐵｜DR2700 轉往北迴線', 'TRA · The DR2700 moves to the North Link', '台鉄｜北廻線へのDR2700転属'),
        _TRA + 'e90150be-2093-4a89-ae93-afa34da7d7ed#page=42'],
    'htEmu': [
        _t('交通博物館｜EMU100 車隊與連掛', 'Transport Museum · The EMU100 fleet and coupled sets',
           '交通博物館｜EMU100の両数と併結運転'),
        'https://transport-museum.nat.gov.tw/railway/home.jsp?class_serno=201512090022&dataserno=201602050125&id=82&mcustomize=cultural_relic_view.jsp'],
    'htCodes': [
        _t('臺鐵｜動力車編號與車輛分工', 'TRA · Vehicle codes and functions', '台鉄｜車両記号と各車の役割'),
        _TRACTION + '137'],
    'htSteam': [
        _t('臺鐵｜CK124 紀念銅牌記載的復駛過程', 'TRA · CK124’s return to steam on a commemorative medal',
           '台鉄｜記念メダルに見るCK124の復活'),
        'https://www.trc.com.tw/tra-tip-web/tip/tip005/tip511/detail/0999021400039'],
    'htJiji': [
        _t('交通部｜2011 年集集線重聯運轉', 'MOTC · Double-heading on the Jiji Line in 2011',
           '交通部｜2011年の集集線の重連運転'),
        'https://www.motc.gov.tw/uploaddowndoc?file=yearbook%2F100%2F100YB14%2F100YB1402.pdf&filedisplay=100YB1402.pdf&flag=doc#page=30'],
    'htBlue': [
        _t('臺鐵｜從南迴普快到藍皮解憂號', 'TRA · From South Link local to Breezy Blue', '台鉄｜南廻線の普快車から藍皮解憂号へ'),
        _TRA + 'dd0f7a08-0607-4b4f-8ce7-96c3b1798d53#page=10'],
    'htR100': [
        _t('臺鐵｜R100 型柴電機車規格', 'TRA · R100 locomotive specifications', '台鉄｜R100形機関車の諸元'),
        _TRA + 'e90150be-2093-4a89-ae93-afa34da7d7ed#page=40'],
    'htAxles': [
        _t('臺鐵｜車輪排列與動軸', 'TRA · Wheel arrangements and powered axles', '台鉄｜軸配置と動軸'),
        _TRACTION + '138'],
    'htMetroFleet': [
        _t('台北捷運｜2017 年各型列車統計', 'Taipei Metro · Fleet data for 2017', '台北MRT｜2017年の形式別車両統計'),
        'https://www-ws.gov.taipei/Download.ashx?icon=.pdf&n=MjAxNyBBbm51YWwgUmVwb3J0LnBkZg%3D%3D&u=LzAwMS9VcGxvYWQvNDA1L2NrZmlsZS8wZmZlODg0MC1jNTQ0LTRkZjEtODhjMS1jZDFjNjVhMmI3NDQucGRm#page=130'],
    'htThrough': [
        _t('台北捷運｜文湖線通車與舊車改裝', 'Taipei Metro · Retrofitting trains for the Wenhu Line',
           '台北MRT｜文湖線開業に伴う既存車両の改造'),
        'https://data.taipei/api/frontstage/tpeod/dataset/resource.download?rid=a8131447-7fad-4f60-bfae-b1e63ac8e3da#page=3'],
    'htTrial': [
        _t('台北捷運｜馬特拉三列試辦車', 'Taipei Metro · The three Matra trial trains', '台北MRT｜マトラ車3編成での試行'),
        _METRO + '86F98235BC105C44&sms=72544237BBE4C5F6'],
    'htRefit': [
        _t('台北捷運｜文湖線客艙改裝方案', 'Taipei Metro · Wenhu Line interior changes', '台北MRT｜文湖線の車内改修計画'),
        _METRO + '231CA45123BAF2AB&sms=72544237BBE4C5F6'],
    'htTest': [
        _t('台北捷運｜371 型驗收與試運轉', 'Taipei Metro · Acceptance tests and trial runs for the 371',
           '台北MRT｜371形の受け入れ検査と試運転'),
        'https://www-ws.gov.taipei/001/Upload/405/attachment/7592/910191135524.pdf#page=141'],
    'htKawasaki': [
        _t('川崎重工｜信義、松山線首列車出廠', 'Kawasaki · First train for the Xinyi and Songshan lines',
           '川崎重工｜信義線・松山線向けの初編成が完成'),
        'https://www.khi.co.jp/pressrelease/detail/c3100420-1.html'],
    'htTrsc': [
        _t('台灣車輛｜381 型車號與車廂配置', 'Taiwan Rolling Stock · 381 numbers and interior layouts',
           '台湾車輌｜381形の車両番号と車内配置'),
        'https://www.trsc.com.tw/train/tran-58acf37b4bd8a'],
}


_SERVICE = _t('最高營運速度', 'Top service speed', '営業最高速度')
_FLEET = _t('車隊總數', 'Fleet size', '総車両数')

PROFILES = {
    'dr2700': {
        'facts': [
            (_SERVICE, _t('110 km/h', '110 km/h', '110 km/h')),
            (_t('動力車座位', 'Per motor car', '動力車の座席'), _t('60 席', '60 seats', '60席')),
            (_t('拖車座位', 'Per trailer', '付随車の座席'), _t('64 席', '64 seats', '64席')),
        ],
        'sections': [
            (_t('1,915 封信，選出「光華」', 'A name chosen from 1,915 letters', '1,915通の手紙から生まれた「光華」'),
             _t('1966 年 3 月，臺鐵花了半個月為新車徵名，連金門、澎湖都有人寄信來。1,915 封信裡共有 872 個不同的名字，最後剩下十個交給局長林則彬挑選。8 月 10 日，觀眾在電視上等到了「光華號」三個字。1980 年，這批西部快車轉往剛通車的北迴線，後來又接手普通車。',
                'In March 1966, a fortnight’s call for names brought TRA 1,915 letters, some from Kinmen and Penghu. The 872 different suggestions were whittled down to ten for director Lin Tse-pin to choose from. The result, Kuang-Hua, was announced on television on 10 August. In 1980 the western express cars moved to the newly opened North Link. They later worked ordinary services.',
                '1966年3月、台鉄が半月にわたって愛称を募ると、金門や澎湖からも手紙が届きました。1,915通に寄せられた872案のうち、最終候補は10案。林則彬局長が選んだ「光華号」の名は8月10日にテレビで発表されました。西部幹線の花形だった車両は1980年に開通した北廻線に移り、のちには普通列車にも使われました。')),
            (_t('美國的原型，臺灣的軌距', 'An American design for Taiwan’s gauge', '米国の設計を台湾の線路に合わせる'),
             _t('找一張美國巴德公司 RDC 柴油客車的照片，車側的波紋看起來是不是很眼熟？東急車輛取得巴德授權，把原本跑在 1,435 毫米軌道上的設計縮小，配合臺鐵的 1,067 毫米軌距。車頭和客室參照日本柴油客車的尺寸，車底用的則是美國康明斯引擎。',
                'Look up a photograph of an American Budd RDC railcar and the ribbed sides may look familiar. Under licence from Budd, Tokyu scaled down the design from 1,435 mm gauge to fit Taiwan’s 1,067 mm track. The cab and passenger compartment took their dimensions from Japanese railcars. An American Cummins engine sat under the floor.',
                '米国バッド社の気動車RDCの写真を見ると、側面の波板に見覚えがあるかもしれません。東急車輛は同社の許諾を受け、軌間1,435ミリ用の車両を台鉄の1,067ミリに合わせて小型化。前頭部と客室の寸法は日本の気動車にならい、床下には米国カミンズ製のエンジンを積みました。')),
        ],
        'sources': 'htName htEast silverCars silverBody',
    },
    'emu100': {
        'facts': [
            (_t('引進總數', 'Cars acquired', '導入両数'), _t('65 輛', '65 cars', '65両')),
            (_t('每組牽引馬達', 'Motors per set', '1編成の主電動機'), _t('4 具', '4 motors', '4基')),
            (_t('動輪直徑', 'Driving wheel diameter', '動輪直径'), _t('860 mm', '860 mm', '860 mm')),
        ],
        'sections': [
            (_t('一班自強號最長能接到十五輛', 'Up to fifteen cars on one departure', '最大15両で走った自強号'),
             _t('臺鐵當年一共買了十三組 EMU100。調度時，一組可以單獨跑，客流量大時最多能把三組連起來，開出十五輛的長列車。每一組兩端都有駕駛室，所以坐在中間那一組的乘客，前後都隔著兩個相對的駕駛室。抵達終點，司機員換到另一頭就能開回去。',
                'TRA bought thirteen EMU100 sets. A single set could run alone, or up to three could run together as a fifteen-car train. Each set had a cab at both ends. Passengers in the middle set of a full-length train had a pair of facing cabs at each end of their set. At the terminus the driver could change ends for the return trip.',
                '台鉄が導入したEMU100は全部で13編成。1編成でも走れますが、混雑時には最大3編成をつないで15両の列車を仕立てることができました。各編成の両端に運転台があるので、真ん中の編成の前後では運転台同士が向かい合います。終点では運転士が反対側の先頭に移れば折り返せました。')),
            (_t('集電弓和馬達分住兩輛車', 'The pantograph and motors ride in different cars', 'パンタグラフとモーターは別の車両に'),
             _t('從有集電弓的那端往後讀，車身代號依序是 EP、EM、ET、ET、ED。第一輛 EP 把電從架空線引進來，車上有主變壓器和整流器。真正推動整組車的四具牽引馬達全裝在第二輛 EM。再往後是兩輛普通拖車，末端的 ED 則是有駕駛室的拖車。',
                'Start at the end with the pantograph. The codes read EP, EM, ET, ET and ED. The EP car collects power from the overhead wire and carries the main transformer and rectifier. All four traction motors are in the next car, the EM. Two unpowered ET trailers follow. The ED at the far end is a trailer with a driving cab.',
                'パンタグラフのある側から順に、車体の記号はEP、EM、ET、ET、EDです。先頭のEPは架線から電気を取り込み、主変圧器と整流器を積んでいます。編成を走らせる4基の主電動機はすべて次のEMにあります。その後ろに付随車ETが2両続き、最後尾のEDは運転台のある制御車です。')),
        ],
        'sources': 'htEmu earlyEmus htCodes',
    },
    'ck124': {
        'facts': [
            (_t('所屬型式', 'Locomotive class', '形式'), _t('CK120 型', 'CK120', 'CK120形')),
            (_t('動輪軸數', 'Driving axles', '動軸数'), _t('3 軸', '3 axles', '3軸')),
            (_t('締結姊妹車', 'Sister agreement', '姉妹機提携'), _t('2012 年 3 月', 'March 2012', '2012年3月')),
        ],
        'sections': [
            (_t('從北廠生火到南迴載客', 'From a workshop firebox to the South Link', '台北機廠での火入れから南廻線へ'),
             _t('2001 年 3 月 28 日，臺北機廠為 CK124 舉行生火儀式。五月和六月密集試車後，11 月 17 日它掛上「SL 南迴號」的名號，第一次載著旅客走南迴線。十年後集集線復駛，CK124 又和 CK101 一前一後連在一起，兩輛蒸汽機車合力拉同一列車，鐵路上稱作「重聯」。',
                'On 28 March 2001, staff at Taipei Railway Workshop lit CK124’s fire in a ceremony. Trial runs followed in May and June. On 17 November the engine hauled passengers over the South Link for the first time, on the SL South Link special. Ten years later, when the Jiji Line reopened, CK124 and CK101 worked together at the head of one train, a practice called double-heading.',
                '2001年3月28日、台北機廠でCK124の火入れ式が行われました。5月と6月に試運転を重ね、11月17日には「SL南廻号」として初めて南廻線で乗客を運びました。10年後、集集線の運転再開に合わせてCK124とCK101が縦に並びました。蒸気機関車2両で同じ列車を引く「重連運転」です。')),
            (_t('從 CK 兩個字母讀出車輪與煤水櫃', 'What the letters CK tell you', 'CKの2文字から読み取れる構造'),
             _t('把目光從號碼牌移到機車側面。臺鐵用字母 C 表示有三根動軸，所以從同一側就能數到三個大動輪，輪子之間還有連桿相接。K 代表煤水櫃式，機車自己帶著燃煤和鍋爐要用的水。對照車號裡帶 T 的 CT273，後者還得在駕駛室後面連上一輛煤水車。',
                'Move from the number plate to a side view. In TRA’s code, C means three driving axles. Count the three big driving wheels on the near side and look for the rod that links them. K identifies a tank engine, carrying coal and boiler water on the engine itself. Compare the T in CT273, which has a separate tender behind the cab.',
                '番号板から機関車の側面に目を移しましょう。台鉄の記号でCは動軸が3本あることを示します。片側から大きな動輪が三つと、それらをつなぐ連結棒が見えます。Kは石炭とボイラー用の水を機関車本体に積むタンク式の印です。Tの付くCT273では、運転室の後ろに別の炭水車を連結します。')),
        ],
        'sources': 'htSteam htJiji htCodes steamSisters',
    },
    'r100': {
        'facts': [
            (_t('機車全長', 'Locomotive length', '機関車全長'), _t('15.8 m', '15.8 m', '15.8 m')),
            (_t('機車總重', 'Locomotive weight', '機関車重量'), _t('78 公噸', '78 t', '78トン')),
            (_t('最高車速', 'Top speed', '最高速度'), _t('100 km/h', '100 km/h', '100 km/h')),
        ],
        'sections': [
            (_t('南迴線上的兩種藍', 'Two shades of blue on the South Link', '南廻線を彩る二つの青'),
             _t('翻看南迴普快車的老照片，孔雀藍客車前面常是一輛橘色機車。2020 年南迴線完成電氣化，普快車告別了日常班表。2021 年 10 月 23 日，客車以「藍皮解憂號」重新出發，車身改回更早期、接近天藍的「浪漫藍」。這時再看 R101 和第一輛客車相接的地方，就能看清深淺兩種藍。',
                'Old South Link photographs often show an orange locomotive leading peacock-blue coaches. The ordinary service left the timetable when the line was electrified in 2020. On 23 October 2021 the coaches returned as the Breezy Blue in an earlier, sky-blue shade called Romantic Blue. Look at the coupling between R101 and the first coach to see the two blues side by side.',
                '南廻線の普快車の古い写真には、孔雀の羽のような青い客車を引くオレンジ色の機関車がよく写っています。2020年の電化で定期運転を終え、2021年10月23日に観光列車「藍皮解憂号」として再出発。客車はさらに昔の空色に近い「浪漫藍」に戻りました。R101と最初の客車の連結部で、青の濃淡を比べてみましょう。')),
            (_t('六根車軸，哪四根出力？', 'Which four of the six axles provide traction?', '6本の車軸で駆動するのはどの4本？'),
             _t('R100 的車輪配置寫作 A1A–A1A，中間的橫線把前後兩具轉向架分開。每具轉向架有三根車軸，兩個 A 各代表一根有馬達的動軸，夾在中間的 1 是跟著轉的惰軸。從車頭一路往後數，第二、第五根車軸分擔著機車的重量，另外四根還要負責把車往前推。',
                'The R100 wheel arrangement reads A1A–A1A. The dash separates the two bogies. Each has three axles. Each A stands for a powered axle, while the 1 between them is an unpowered carrying axle. Counting from the front, axles two and five carry part of the locomotive’s weight. The other four carry weight and provide traction.',
                'R100の軸配置はA1A–A1Aと書き、中央の横線で前後の台車を分けます。台車には車軸が3本ずつあり、二つのAはそれぞれモーターで駆動する動軸、間の1は動力のない車軸です。前から数えて2番目と5番目は機関車の重さを支え、ほかの4本は重さを支えながら列車を動かします。')),
        ],
        'sources': 'htBlue htR100 htAxles',
    },
    'val256': {
        'facts': [
            (_t('馬特拉車隊', 'Matra fleet', 'マトラ車の両数'), _t('102 輛', '102 cars', '102両')),
            (_t('最小曲線半徑', 'Minimum curve radius', '最小曲線半径'), _t('33 m', '33 m', '33 m')),
            (_t('最大坡度', 'Maximum gradient', '最急勾配'), _t('6%', '6%', '6%')),
        ],
        'sections': [
            (_t('木柵線的車，怎麼開進內湖？', 'How Muzha trains reached Neihu', '木柵線の車両が内湖へ乗り入れるまで'),
             _t('2009 年 7 月 4 日，內湖段通車，原本 10.5 公里的木柵線延伸成 25.2 公里的文湖線。當天擔綱的是新買的龐巴迪 370 型。老馬特拉列車已經跑了十三年，車上的控制系統讀不懂新線的號誌。為了讓旅客能一路坐到底，整批車進廠換裝控制與機電設備，才得以和新車共用路線。',
                'On 4 July 2009 the Neihu extension turned the 10.5 km Muzha Line into the 25.2 km Wenhu Line. New Bombardier 370s handled the opening. The Matra trains had been running for thirteen years, but their controls could not read the new signalling system. The entire fleet went into the workshop for new control and electrical equipment so it could share the route and carry passengers through without a change.',
                '2009年7月4日の内湖区間開業で、全長10.5キロの木柵線は25.2キロの文湖線になりました。開業時に走ったのは新しいボンバルディア製370形。13年間走ってきたマトラ車は、新区間の信号システムに対応していませんでした。乗り換えなしで直通できるよう全車が工場に入り、制御装置などを交換して新車と同じ線路を走れるようになりました。')),
            (_t('先從中間兩節車廂試起', 'A trial in the middle two cars', 'まず中間の2両で試す'),
             _t('2023 年 6 月，北捷挑了三列 VAL256 做實驗，保留頭尾兩節的座位，拆掉第二、三節中央的座椅和行李架。隔年四月推行全車隊改裝時，方案有了變化。車門邊的雙人座和部分立柱讓出空間，車窗旁多了扶手，頭頂也多了拉環。北捷估算每列車能從約 400 人增加到約 420 人。',
                'In June 2023 Taipei Metro tested a layout on three VAL256 trains. The end cars kept their seats, while cars two and three lost the seats and luggage racks in the centre. The fleet programme that began in April 2024 took a different approach. Pairs of seats by the doors and some poles made way for more space, with new rails by the windows and straps overhead. The operator estimated a rise from about 400 to 420 riders per train.',
                '2023年6月、台北MRTはVAL256の3編成で、両端の車両はそのままに、2・3両目の中央の座席と荷物棚を撤去しました。翌年4月に始まった全車への改修では内容を見直し、ドア脇の2人掛け座席や一部のポールを外して、窓際の手すりとつり革を増設。乗車できる人数は1編成あたり約400人から約420人になると試算されました。')),
        ],
        'sources': 'htMetroFleet htThrough htTrial htRefit',
    },
    'c371': {
        'facts': [
            (_FLEET, _t('321 輛', '321 cars', '321両')),
            (_t('支線短編組', 'Branch sets', '支線用の短編成'), _t('3 列', '3 trains', '3編成')),
            (_t('最高設計速度', 'Design speed', '設計最高速度'), _t('90 km/h', '90 km/h', '90 km/h')),
        ],
        'sections': [
            (_t('北捷年報怎麼算出半列車？', 'Why the fleet count ends in a half', '年報の「0.5編成」とは？'),
             _t('翻到北捷 2017 年報的車隊表，371 型那一欄寫著「53.5 列」。把小數點拆開來看，當時有 52 列六輛編組，另有三列只有三輛，從 2006 年 7 月 22 日起在新北投和小碧潭兩條支線載客。三列短車合計九輛，換算成六輛一列的長度，正好是一列半。',
                'The 2017 Taipei Metro annual report lists 53.5 trains of type 371. The fleet had 52 six-car trains and three shorter sets of three cars each. The short trains entered service on the Xinbeitou and Xiaobitan branches on 22 July 2006. Together their nine cars added up to one and a half six-car trains in the accounts.',
                '台北MRTの2017年の年報には、371形が「53.5編成」とあります。内訳は6両編成が52本と3両編成が3本。短い編成は2006年7月22日から新北投と小碧潭の両支線で営業運転を始めました。3両編成3本で計9両。6両編成に換算すると、ちょうど1.5本分になるわけです。')),
            (_t('末班車後面還有一班空車', 'An empty train behind the last service', '終電の後を走る試運転列車'),
             _t('371 型新車送到北投機廠後，先在廠內檢查。光是各種車門就有八項功能要驗證，還要上測試軌，聽車廂間的走道有沒有異響。通過後才輪到正線試跑，先連續兩晚跟在末班車後面，再選五天的離峰時段穿插在載客列車之間。這兩個階段都不載客。',
                'When a new 371 arrived at Beitou Depot, crews checked eight door functions alone. On the test track they listened for unusual noises from the gangways. Only then could the train move to the main line. It followed the last service for two nights, then ran between passenger trains off peak for five days. It carried no passengers in either trial.',
                '北投車両基地に届いた371形は、ドア関係だけで8項目の動作確認を受けました。試験線では車両間の通路から異音がしないかも確かめます。合格すると、まず2晩続けて終電の後を走り、続く5日間は混雑の少ない時間帯に営業列車の間を縫って本線を試運転。どちらも乗客を乗せずに走りました。')),
        ],
        'sources': 'htMetroFleet htTest',
    },
    'c381': {
        'facts': [
            (_FLEET, _t('144 輛', '144 cars', '144両')),
            (_t('每具馬達額定輸出', 'Rated power per motor', '主電動機の定格出力'), _t('175 kW', '175 kW', '175 kW')),
            (_SERVICE, _t('80 km/h', '80 km/h', '80 km/h')),
        ],
        'sections': [
            (_t('從車號讀出台日兩地的分工', 'Which cars were built in Taiwan?', '車両番号から分かる日台の分担'),
             _t('2010 年，川崎重工完成信義線、松山線新車的第一列。最初的訂單有 138 輛，當中 96 輛由台灣車輛參與生產，三輛一組，組號從 515 到 546，在 2012 年 1 月完工。接著來的 547、548 是追加的一列六輛車，隔年八月完工。把這筆增購算進去，就對得上北捷年報裡的 24 列。',
                'Kawasaki completed the first train for the Xinyi and Songshan lines in 2010. Taiwan Rolling Stock helped build 96 cars in the original order of 138. Its batch of three-car units, numbered 515 to 546, was finished in January 2012. Numbers 547 and 548 formed one more six-car train, completed in August 2013. That extra order brings the total to the 24 trains in Taipei Metro’s annual report.',
                '2010年、川崎重工が信義線・松山線向けの最初の編成を完成させました。当初の発注は138両。そのうち3両単位で515〜546の番号を持つ96両の製造には台湾車輌が参加し、2012年1月に完成しました。続く547・548は増備された6両編成1本で、翌年8月に完成。これを足すと台北MRTの年報にある24編成になります。')),
            (_t('從先頭車走到中間車', 'A walk from the cab to the middle cars', '先頭車から中間車へ歩くと'),
             _t('按出廠時的配置，靠近駕駛室的先頭車，座椅沿著兩側車壁排列。走進中間車，車端依舊是長椅，中央卻多了朝著行車方向或背向行車方向的座位。抬頭看，車廂中段的天花板離地板 2.06 公尺，比兩端高出 6 公分。每輛車單側四處出入口，每扇門都由兩片門板向左右滑開。',
                'In the original layout, seats in the cab cars ran along the walls. The middle cars kept those benches at the ends but mixed in forward- and rear-facing seats in the centre. Look up there and the ceiling is 2.06 m above the floor, 6 cm higher than at the ends. Each side has four doorways, with two leaves sliding apart at each one.',
                '製造時の配置では、先頭車は側面に沿って座席が並ぶロングシートです。中間車に移ると、車端部はロングシートのまま、中央部には進行方向やその逆を向く座席もあります。見上げると中央部の天井は床から2.06メートルで、車端部より6センチ高くなっています。乗降口は各車片側4か所で、いずれも左右に開く両開き扉です。')),
        ],
        'sources': 'htKawasaki htTrsc htMetroFleet',
    },
}
