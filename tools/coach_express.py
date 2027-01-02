"""Intercity fleet profiles. Quantities identify a particular order, car or test."""

from urllib.parse import quote


TRANSLATIONS = {'en': {}, 'ja': {}}


def _t(zh, en, ja):
    TRANSLATIONS['en'][zh] = en
    TRANSLATIONS['ja'][zh] = ja
    return zh


_TRA = 'https://www.trc.com.tw/tra-tip-web/tip/file/'
_THSR = 'https://www.thsrc.com.tw/ArticleContent/'
_MUSEUM = 'https://transport-museum.nat.gov.tw/'
SOURCES = {
    'exSpecs': [_t('鐵道局｜城際列車與高鐵規格', 'Railway Bureau · Intercity and high-speed trains',
                   '鉄道局・都市間列車と高速鉄道の諸元'),
                'https://www.rb.gov.tw/zh-TW/main/main_71/main_80/main_87/main_89/'],
    'exOrder': [_t('日立｜城際列車採購案', 'Hitachi · Intercity train contract', '日立・都市間特急車両の受注'),
                'https://www.hitachi.com/en/press/articles/2019/01/0115a/'],
    'exDesign': [_t('日立｜EMU3000 設計團隊訪談', 'Hitachi · Meet the EMU3000 designers', '日立・EMU3000のデザイナーに聞く'),
                 'https://www.hitachi.com/rd/research/design/product/taiwan_tra/index.html'],
    'exPuyuma': [_t('臺鐵｜普悠瑪號的命名與增購', 'TRA · Naming and expanding the Puyuma fleet',
                    '台鉄・普悠瑪号の命名と増備'),
                 _TRA + 'a4dafeb2-0362-45a3-aca1-a88b5900fd8b#page=3'],
    'exAir': [_t('臺鐵｜普悠瑪號傾斜裝置原理', 'TRA · Puyuma tilt control', '台鉄・普悠瑪号の車体傾斜装置'),
              _TRA + 'd2a8e89f-1ab8-4355-9f5f-bf04c0a4f9af#page=60'],
    'exTaroko': [_t('日立｜太魯閣號的增購與規格', 'Hitachi · Taroko order and specifications',
                    '日立・太魯閣号の追加受注と車両諸元'),
                 'https://www.hitachi.co.jp/New/cnews/month/2015/01/0109.html'],
    'exCable': [_t('交通博物館｜E1000 型的控制跳線', 'Transport Museum · E1000 control cables',
                   '交通博物館・E1000形の制御用ジャンパ線'),
                _MUSEUM + 'railway/home.jsp?class_serno=&dataserno=201602050124&id=12&mcustomize=cultural_relic_view.jsp'],
    'exCoaches': [_t('運安會｜推拉式列車的機車與客車編號', 'TTSB · Locomotive and coach numbers on a push-pull train',
                     '運輸安全調査委員会・プッシュプル列車の機関車と客車の番号'),
                  'https://www.ttsb.gov.tw/media/4752/'
                  + quote('1231臺鐵第118次車新興巷平交道重大鐵道事故調查報告.pdf') + '#page=32'],
    'exBikes': [_t('交通博物館｜SP32800 型客車的三個身分', 'Transport Museum · Three lives of the SP32800',
                   '交通博物館・SP32800形客車の三つの役割'),
                _MUSEUM + 'railway/home.jsp?class_serno=&dataserno=201608010006&id=79&mcustomize=cultural_relic_view.jsp'],
    'exRoof': [_t('交通博物館｜屋頂冷氣型莒光號', 'Transport Museum · Roof-mounted air conditioning',
                  '交通博物館・屋根上に冷房を載せた莒光号'),
               _MUSEUM + 'museum/home.jsp?class_serno=&dataserno=201608010010&id=58&mcustomize=cultural_relic_view.jsp'],
    'exHualien': [_t('臺鐵｜花蓮機廠的試車紀錄', 'TRA · Test runs in the Hualien Workshop records',
                     '台鉄・花蓮機廠の試運転記録'),
                  _TRA + '0ef1c596-5e86-410f-b3c2-f669e542a7a5#page=29'],
    'exDoors': [_t('臺鐵｜北迴線的 DR3100', 'TRA · The DR3100 on the North Link', '台鉄・北廻線のDR3100'),
                _TRA + 'e90150be-2093-4a89-ae93-afa34da7d7ed#page=44'],
    'exSeatPlan': [_t('鐵道局｜花東線規劃報告的座位圖', 'Railway Bureau · Seating plans in the Hualien–Taitung study',
                      '鉄道局・花東線計画報告書の座席配置図'),
                   'https://www.rb.gov.tw/public/files/artsinfo/1622511915-m0.pdf#page=22'],
    'ex700': [_t('台灣高鐵｜700T 出廠、試車與通車', 'Taiwan High Speed Rail · 700T milestones',
                 '台湾高鉄・700Tの完成から営業開始まで'),
              'https://www.thsrc.com.tw/corp/6f1fd8e0-9e5a-4670-871c-a08c408bb1a0'],
    'exStep': [_t('台灣高鐵｜N700ST 首次正線測試', 'Taiwan High Speed Rail · First N700ST mainline test',
                  '台湾高鉄・N700STの初の本線試験'),
               _THSR + '69301a4b-e742-4695-b719-823f9f3342dc'],
    'exAccess': [_t('台灣高鐵｜N700ST 增購的車內設備', 'Taiwan High Speed Rail · Additional N700ST amenities',
                    '台湾高鉄・N700STで追加された車内設備'),
                 _THSR + '20368a4a-14c7-4bc5-9981-202690b7a7e0'],
}

_SERVICE = _t('最高營運速度', 'Top service speed', '営業最高速度')
_TILT = _t('最大傾斜角', 'Maximum tilt', '最大傾斜角')
_SPEED_130 = _t('130 km/h', '130 km/h', '130 km/h')

PROFILES = {
    'emu3000': {
        'facts': [
            (_t('日立接單', 'Order placed', '受注時期'), _t('2019 年 1 月', 'Jan 2019', '2019年1月')),
            (_t('原訂購數量', 'Original order', '当初の発注数'), _t('50 列', '50 sets', '50編成')),
            (_SERVICE, _SPEED_130),
        ],
        'sections': [
            (_t('六百輛新車，誰來畫第一筆？', 'Who shaped the order for 600 cars?', '600両のデザインを決めた人たち'),
             _t('2019 年 1 月，日立接下臺鐵 600 輛城際電聯車的訂單，這是十年購車汰換計畫的一部分。臺鐵首次請外部設計專家一起參與車輛開發。日立設計師走訪臺灣的博物館，從作品中看見留白如何襯托色彩，後來也把這個想法帶進車廂。',
                'In January 2019 Hitachi won an order for 600 intercity cars under TRA’s ten-year fleet renewal plan. TRA brought in outside design experts for the first time. Visiting museums in Taiwan, a Hitachi designer noticed how artists used empty space to set off colour. The idea made its way into the train.',
                '2019年1月、台鉄の10年にわたる車両更新計画の一環として、日立が都市間特急車両600両を受注しました。台鉄は初めて外部のデザイン専門家を迎えました。台湾の博物館を巡った日立のデザイナーは、作品の余白が色を引き立てることに気づき、その発想を車内に生かしました。')),
            (_t('五種顏色藏在座椅側面', 'Five colours at the edge of a seat', '座席の脇に隠れた5色'),
             _t('走進一片灰白的客艙，先找椅側的小標籤。設計團隊替五種點綴色各自取了名字，分散用在座椅標籤和車身細節。再抬頭看旅客資訊螢幕，設計師把過去常用的明體換成筆畫粗細較一致的黑體，也減少同一畫面上的顏色，讓站名更容易辨讀。',
                'Look for the little tags on the sides of the seats in this grey and white cabin. The designers named five accent colours and used them on the tags and exterior details. For the information screens, they replaced the familiar Ming-style lettering with more even strokes and cut back on colour to make station names easier to read.',
                '白とグレーの客室で、座席の脇にある小さなタグを探してみましょう。デザイナーは差し色の5色にそれぞれ名前をつけ、タグや車体の一部に使いました。案内表示では従来よく使われた明朝体を線の太さがそろったゴシック体に変更。画面の色数も絞り、駅名を読みやすくしました。')),
        ],
        'sources': 'exOrder exDesign exSpecs',
    },
    'puyuma': {
        'facts': [
            (_t('首批採購', 'Initial order', '初回発注'), _t('17 列', '17 sets', '17編成')),
            (_t('開始載客', 'Service began', '営業開始'), _t('2013 年 2 月', 'Feb 2013', '2013年2月')),
            (_TILT, _t('2°', '2°', '2°')),
        ],
        'sections': [
            (_t('先有臺東的名字，後有直達的車', 'Named for Taitung before it reached the city', '台東に列車より先に届いた名前'),
             _t('民眾票選出的「普悠瑪」，也是臺東市南王部落的名字。這款日本車輛製造的電聯車在 2013 年 2 月開始載客，起初跑的是宜蘭線和北迴線。直到 2014 年 7 月，花蓮以南接通電車線，旅客才終於能坐著以部落命名的列車，一路抵達臺東。',
                'The public voted to name the train Puyuma, also the name of the Nanwang community in Taitung City. The Nippon Sharyo trains entered service in February 2013 on the Yilan and North Link lines. Only in July 2014, once the wires extended south from Hualien, could passengers ride the train all the way to its namesake’s home city.',
                '公募投票で選ばれた「普悠瑪」は、台東市の南王集落の名前でもあります。日本車輌製造が手がけた電車は2013年2月に宜蘭線と北廻線で営業を開始。花蓮以南の電化を経て2014年7月、ようやく名前の由来となった集落のある台東まで乗り通せるようになりました。')),
            (_t('左右各差幾公分，就能傾斜', 'A few centimetres of travel on each side', '左右の高さを数センチずつ調整'),
             _t('普悠瑪號用空氣彈簧支撐車體。控制器把預存的彎道資料和沿線感應子送來的位置相互比對，算出這個彎需要的角度。接著一側彈簧充氣，另一側排氣，兩側各自向上或向下最多移動 35 毫米。坐在窗邊感受到的傾斜，就來自這一點高度差。',
                'Air springs support the Puyuma’s body. A controller matches stored curve data with position signals from trackside beacons to work out how far to tilt. One side fills with air while the other lets air out. Each side can move up or down by as much as 35 mm. That small height difference produces the lean you feel by the window.',
                '普悠瑪号の車体を支えるのは空気ばねです。制御装置は記憶した曲線データと地上子から受け取る位置情報を照合し、必要な角度を計算します。片側のばねに空気を送り、もう片側から空気を抜くと、それぞれ最大35ミリ上下します。この高低差が窓際で感じる傾きを生みます。')),
        ],
        'sources': 'exPuyuma exAir',
    },
    'taroko': {
        'facts': [
            (_t('設計最高速度', 'Design speed', '設計最高速度'), _t('150 km/h', '150 km/h', '150 km/h')),
            (_SERVICE, _SPEED_130),
            (_TILT, _t('5°', '5°', '5°')),
        ],
        'sections': [
            (_t('從斗六繞過東北角到壽豐', 'From Douliu to Shoufeng around the north', '斗六から北回りで寿豊へ'),
             _t('用花蓮的峽谷命名，太魯閣號的足跡卻跨過了東西兩岸。日立在 2006、2007 年各交付 24 輛，合計六列。翻開 2015 年追加兩列的公告，當時列出的營運範圍長達 443 公里，從雲林斗六經臺北，繞過東北角的連串彎道，一直延伸到花蓮壽豐。',
                'Named for a gorge in Hualien, the Taroko worked on both coasts. Hitachi delivered 24 cars in 2006 and another 24 in 2007, enough for six sets. Its 2015 announcement of two more sets described a 443 km operating range from Douliu in Yunlin through Taipei, around the bends of the northeast coast and on to Shoufeng in Hualien.',
                '花蓮の峡谷にちなんだ太魯閣号は、西海岸でも活躍しました。日立は2006年と2007年に各24両、計6編成を納入。2編成を追加受注した2015年の発表によると、当時の運行範囲は雲林の斗六から台北を経て、北東岸のカーブを抜け花蓮の寿豊に至る443キロに及びました。')),
            (_t('車輪上方還有一組滾柱', 'A second set of rollers above the wheels', '車輪の上でも回るころ'),
             _t('太魯閣號的轉向架上有滑槽，槽裡的滾柱讓車體能像鐘擺一樣擺動。進彎時，電腦控制的振子裝置會依彎道的急緩調整傾斜角，最大可達五度。搭普悠瑪號也會感到車身傾斜，車底下的做法卻不同，它靠改變左右空氣彈簧的高度來完成這個動作。',
                'Rollers run in guides on the Taroko’s bogies, allowing the body to swing like a pendulum. A computer adjusts the tilt to the sharpness of each curve, up to five degrees. You can feel a similar lean on a Puyuma. Under the floor, that train achieves it by varying the height of the air springs on either side.',
                '太魯閣号では台車のガイドに沿ってころが転がり、車体が振り子のように動きます。制御付き振り子装置がカーブのきつさに応じて角度を最大5度まで調整します。普悠瑪号でも同じように傾きを感じますが、床下では左右の空気ばねの高さを変えて車体を傾けています。')),
        ],
        'sources': 'exTaroko exSpecs',
    },
    'e1000': {
        'facts': [
            (_t('採購機車', 'Locomotives ordered', '機関車の発注数'), _t('64 輛', '64 units', '64両')),
            (_t('單輛機車重量', 'Per locomotive', '機関車1両の重さ'), _t('60 公噸', '60 t', '60トン')),
            (_SERVICE, _SPEED_130),
        ],
        'sections': [
            (_t('南非的機車接上韓國的客車', 'South African and Korean designs meet', '南アフリカと韓国の設計が出会う'),
             _t('翻開第 118 次自強號的一份編組紀錄，最前方是南非 UCW 設計的 E1020 號機車。它後面緊跟著 PPP2516，再往後是 PPT1183 和 PPT1135，三輛都是韓國現代精工設計的客車。從 64 輛機車和 381 輛客車裡，光看車號就能認出當天出勤的車輛。',
                'A formation record for Tze-Chiang service 118 lists E1020, designed by South Africa’s UCW, at the front. Behind it came PPP2516, PPT1183 and PPT1135, three coaches designed by Hyundai Precision of South Korea. Their individual numbers identify just four vehicles in a fleet of 64 locomotives and 381 coaches.',
                '自強号第118列車の編成記録を見ると、先頭は南アフリカのUCWが設計した機関車E1020。その後ろに続くPPP2516、PPT1183、PPT1135はいずれも韓国の現代精工が設計した客車です。機関車64両と客車381両の中から、番号を手がかりにその日の車両を特定できます。')),
            (_t('最後一輛機車怎麼收到指令？', 'How does the rear locomotive get the message?', '最後尾まで指令を伝えるには？'),
             _t('想像司機員在車頭調整出力。指令沿著一條有 74 芯的控制跳線，從機車傳入第一輛客車，再經過一節節客車間的接頭，送達車尾。後端的機車依同一個指令出力。中間的客車即使沒有牽引馬達，仍要讓這條控制線一路接通。',
                'When the driver adjusts power, the command passes through a 74-core jumper cable from the locomotive into the first coach. It travels through the connections between coaches all the way to the rear locomotive, which responds to the same command. Even a coach without traction motors has to carry that control circuit through.',
                '運転士が出力を変えると、指令は74芯の制御用ジャンパ線を通って機関車から最初の客車へ。客車と客車の接続部を順に通り、最後尾の機関車も同じ指令を受けて出力を変えます。主電動機のない中間の客車にも、制御回路をつなぐ役目があります。')),
        ],
        'sources': 'exCoaches exCable exSpecs',
    },
    'chukuang': {
        'facts': [
            (_t('SP32800 出廠', 'SP32800 built', 'SP32800の製造年'), _t('1967 年', '1967', '1967年')),
            (_t('改為莒光號', 'Converted for Chu-Kuang', '莒光号への改造数'), _t('19 輛', '19 cars', '19両')),
            (_t('單車版車架', 'Racks per bike coach', '自転車対応車のラック'), _t('每車 14 組', '14 racks', '1両14台分')),
        ],
        'sections': [
            (_t('一節客車的三份工作', 'Three jobs for one coach', '1両の客車が担った三つの仕事'),
             _t('1967 年臺北機廠打造 20 輛 SP32800 型觀光號客車。1978 年，其中一輛改成總統花車，另外 19 輛保留原車號，換上木色內裝，成了每車 52 席的莒光號。到了 2009 年，臺鐵又挑出五輛，各拆掉 22 個座位、裝上 14 組車架，讓旅客帶著自行車一起旅行。',
                'Taipei Railway Workshop built 20 SP32800 coaches for the Sightseeing Express in 1967. In 1978 one became a presidential car. The other 19 kept their numbers and gained wood-tone interiors and 52 seats each for Chu-Kuang service. In 2009 TRA chose five of those coaches, replacing 22 seats in each with 14 bicycle racks.',
                '1967年、台北機廠は観光号用にSP32800形客車を20両製造しました。1978年に1両が総統専用車となり、残る19両は車号を変えず、木目調の内装に52席を備えた莒光号用客車へ。2009年にはこのうち5両からそれぞれ22席を撤去し、自転車14台分のラックを設けました。')),
            (_t('冷氣移上屋頂，多了一個出入口', 'Moving the air conditioner freed up a doorway', '冷房を屋根に移して乗降口を増設'),
             _t('早期的 SP32800 一端有折疊門，另一端留給冷氣機和盥洗室。1986 年初投入服務的 16 輛唐榮新車把冷氣機搬到車頂，空出的位置正好再裝一組折疊門。這批車裡還有兩輛 FPK11300，特別加大車門，方便使用輪椅的旅客上下車。',
                'Early SP32800s had folding doors at one end, with air conditioning and washrooms at the other. On 16 new Tang Eng coaches introduced in early 1986, roof-mounted air conditioners freed up space for a second set of folding doors. Two of those cars, the FPK11300s, had enlarged doorways for wheelchair users.',
                '初期のSP32800形では片端に折り戸があり、反対側には冷房装置と洗面所がありました。1986年初めに登場した唐栄製の新車16両は冷房装置を屋根に移し、空いた場所にも折り戸を設置。そのうちFPK11300形の2両には、車いすで乗り降りしやすい大型の扉を設けました。')),
        ],
        'sources': 'exBikes exRoof',
    },
    'dr3100': {
        'facts': [
            (_t('原型車抵臺', 'Prototype arrival', '試作車の台湾到着'), _t('1998 年 3 月', 'Mar 1998', '1998年3月')),
            (_t('採購組數', 'Sets ordered', '発注編成数'), _t('10 組', '10 sets', '10編成')),
            (_t('規劃圖每組座位', 'Seats per planned set', '計画図の1編成の座席数'), _t('140 席', '140 seats', '140席')),
        ],
        'sections': [
            (_t('自強號和支線小車同一天抵臺', 'An express and two branch cars arrive together', '特急と支線の気動車が同じ日に台湾へ'),
             _t('花蓮機廠的紀錄裡，1998 年 3 月 4 日有兩款新車一起抵臺。一款是臺鐵向日本車輛訂購的十組 DR3100 柴聯車中的第一組，另一款是兩輛支線用的 DR1000 原型車。到了 4 月 21 日，日本車輛和唐榮已經在臺灣組裝完成第一組 DR3100，準備展開試車。',
                'Hualien Workshop recorded two newcomers on 4 March 1998. The first of ten DR3100 sets ordered from Nippon Sharyo arrived alongside two prototype DR1000 branch-line cars. By 21 April, Nippon Sharyo and Tang Eng had finished assembling the first locally built DR3100 set in Taiwan and were preparing it for trials.',
                '花蓮機廠の記録によると、1998年3月4日に2種類の新車が台湾に到着しました。日本車輌製造に発注したDR3100系10編成の第1編成と、支線用DR1000形の試作車2両です。4月21日には日本車輌と唐栄が台湾で初めて組み立てたDR3100系の1編成が完成し、試運転の準備に入りました。')),
            (_t('走到中間，座位多了八席', 'Eight more seats in the middle', '中間車は座席が8席多い'),
             _t('翻開花東線規劃報告裡的座位圖，兩端各有 44 席，中間那節有 52 席。跟上一代 DR3000 的圖比一比，中間少了四席，兩端卻各多四席，整組從 136 席增加到 140 席。旅客從月台上車、再穿過車廂交界去找座位，兩處遇到的都是自動門。',
                'The Hualien–Taitung planning study shows 44 seats at either end and 52 in the middle. Compared with the earlier DR3000 plan, the centre car lost four seats but each end car gained four. The total went from 136 to 140. Passengers encountered automatic doors both on boarding and when passing between cars to find their seats.',
                '花東線の計画報告書の座席図では両端が各44席、中間車が52席。先代のDR3000系と比べると中間車は4席減り、両端は各4席増え、編成全体では136席から140席になりました。ホームから乗り込むときも、座席を探して隣の車両に移るときも、通るのは自動ドアです。')),
        ],
        'sources': 'exHualien exSeatPlan exDoors',
    },
    '700t': {
        'facts': [
            (_t('列車全長', 'Train length', '編成全長'), _t('304 公尺', '304 m', '304メートル')),
            (_t('空車重量', 'Empty train weight', '編成の空車重量'), _t('503 公噸', '503 t', '503トン')),
            (_t('動力車數', 'Powered cars', '電動車の数'), _t('9 輛', '9 cars', '9両')),
        ],
        'sections': [
            (_t('從神戶亮相到每天 38 班', 'From a Kobe unveiling to 38 trains a day', '神戸での公開から1日38本の運転へ'),
             _t('2004 年 1 月，700T 在日本神戶的川崎工廠亮相。隔年 10 月，高鐵列車在試車時跑到時速 315 公里。翻到 2007 年的營運紀錄，1 月板橋到左營每天開出 38 班，3 月列車開進臺北站，每天增至 50 班。旅客還得等到 11 月，才能買自由座車票上車。',
                'Kawasaki unveiled the 700T in Kobe in January 2004. A test train reached 315 km/h in October 2005. Passenger service began in January 2007 with 38 trains a day between Banqiao and Zuoying. In March the line reached Taipei and the count rose to 50. Passengers had to wait until November for unreserved seating.',
                '2004年1月、神戸の川崎重工の工場で700Tが公開されました。翌年10月には試運転で時速315キロを記録。2007年1月に板橋と左営を結ぶ1日38本で開業し、3月に台北まで延びると50本に増えました。自由席の切符が登場したのはその年の11月です。')),
            (_t('把 9M3T 讀成一列車', 'Reading the code 9M3T', '9M3Tを読み解く'),
             _t('車輛規格表上的 M 代表有牽引馬達的動力車，T 則是拖車。700T 寫成 9M3T，表示有九輛車一起出力，另外三輛跟著走。整列車空車就重達 503 公噸，最高加速度換成容易理解的數字，就是在加速最快的時候，每過一秒，時速能增加兩公里。',
                'In a formation code, M stands for a motor car and T for a trailer. The 700T’s 9M3T means nine cars contribute power and three roll with them. The empty train weighs 503 tonnes. At its highest rate of acceleration, the speed of that entire train rises by two kilometres per hour every second.',
                '編成表のMは主電動機を積む電動車、Tは付随車です。700Tの9M3Tは9両の電動車が力を合わせ、3両の付随車と走るという意味です。空車でも編成全体で503トン。加速度が最大のときには、この重さの列車が1秒ごとに時速2キロずつ速度を上げます。')),
        ],
        'sources': 'ex700 exSpecs',
    },
    'n700st': {
        'facts': [
            (_t('首列抵臺', 'First set arrived', '第1編成の台湾到着'), _t('2026 年 8 月', 'Aug 2026', '2026年8月')),
            (_t('首列測試項目', 'First-set checks', '第1編成の試験項目'), _t('69 項', '69 tests', '69項目')),
            (_t('輪椅空間', 'Wheelchair spaces', '車いすスペース'), _t('6 席', '6 spaces', '6席')),
        ],
        'sections': [
            (_t('三個星期一，三次提速', 'Three Mondays, three speed targets', '3週続けて月曜日に速度を上げる'),
             _t('首列 N700ST 在 2026 年 8 月 15 日抵臺。11 月 16 日第一次上正線，先後以時速 40、70、120 公里試跑，才升到 170 公里。隔週一跑到 230 公里，30 日凌晨再於左營到嘉義間升至 300 公里。工程人員藉此確認列車、電車線、軌道與號誌能在高速下配合運作。',
                'The first N700ST arrived on 15 August 2026. On 16 November, its first mainline run stepped through 40, 70 and 120 km/h before reaching 170. The next Monday it reached 230. Before dawn on the 30th it hit 300 between Zuoying and Chiayi, testing how the train, overhead wires, track and signals worked together at high speed.',
                'N700STの第1編成は2026年8月15日に台湾入り。11月16日の初の本線試験では時速40、70、120キロと段階を踏んで170キロに到達しました。翌週の月曜日は230キロ、30日未明には左営と嘉義の間で300キロに達し、高速走行時に車両、架線、軌道、信号が連携するかを確かめました。')),
            (_t('兩節車廂之間，聲音小一點', 'A quieter passage between cars', '車両をつなぐ通路を静かに'),
             _t('台灣高鐵與日立東芝聯盟討論近兩年，追加了幾項旅客看得見、也聽得見的改變。車間通道加上包覆裝置來降低噪音，車廂採用主動減震系統。輪椅席從 700T 的四席增加到六席，配有固定裝置。帶著寶寶旅行的家長，則能在哺乳室裡找到洗手台和嬰兒座椅。',
                'After nearly two years of discussions, Taiwan High Speed Rail and the Hitachi Toshiba consortium added several features. Gangway covers reduce noise and active dampers limit vibration. Wheelchair spaces increased from four on the 700T to six, with securement devices. Parents also have a washbasin and a baby seat in the nursing room.',
                '台湾高鉄と日立・東芝の企業連合は約2年にわたり協議し、設備を追加しました。車両間の通路を覆って騒音を抑え、車内の揺れを抑えるアクティブダンパーを採用。車いすスペースは700Tの4席から6席へ増やし、固定装置も設けました。授乳室には洗面台とベビーシートが加わりました。')),
        ],
        'sources': 'exStep stTest exAccess',
    },
}
