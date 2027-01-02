"""Wikimedia Commons photographs for individual Taiwan train profiles.

Each local WebP keeps the full frame, scaled to 960 px wide. Dates refer to
the photographs so a particular interior is not implied for every service.
"""

from urllib.parse import quote


TRANSLATIONS = {'en': {}, 'ja': {}}

_LICENSES = {
    'TRA': ('政府網站資料開放宣告', 'https://www.trc.com.tw/tra-tip-web/adr/about-public-info-7'),
    'KCG': ('政府網站資料開放宣告', 'https://www.kcg.gov.tw/cp.aspx?n=4933DB35000610C4'),
    'CC0': ('CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'),
}
TRANSLATIONS['en']['政府網站資料開放宣告'] = 'Government Open Information Notice'
TRANSLATIONS['ja']['政府網站資料開放宣告'] = '政府サイトのデータ利用規約'


def _photo(name, height, title, author, license_id, zh, en, ja):
    if license_id in _LICENSES:
        license_name, license_url = _LICENSES[license_id]
    else:
        license_name = 'CC ' + license_id.upper().replace('/', ' ')
        license_url = f'https://creativecommons.org/licenses/{license_id}/'
    TRANSLATIONS['en'][zh] = en
    TRANSLATIONS['ja'][zh] = ja
    return {
        'src': f'/art/rail-interiors/{name}.webp', 'width': 960, 'height': height,
        'title': title, 'author': author, 'caption': zh,
        'source': 'https://commons.wikimedia.org/wiki/File:' + quote(title.replace(' ', '_')),
        'license': license_name, 'license_url': license_url,
    }


PHOTOS = {
    'emu900': [
        _photo('emu900-aisle', 640, 'Taiwan Railways EMU900 interior Februrary 2026 4.jpg', '4300streetcar', 'by/4.0',
               '2026 年 2 月，第 10 車。從粉紅色雙人座往車廂盡頭看，下一扇窗下沒有椅子，牆邊多了幾根直立的金屬架。猜猜這一段空間留給誰？',
               'Car 10, February 2026. Look past the pink seats towards the end of the car. Under the next window, upright metal rails take the place of a bench. Who is this space for?',
               '2026年2月の10号車。ピンクの2人掛けの先、隣の窓の下には座席がなく、壁に縦長の金具が並んでいます。何のためのスペースでしょうか。'),
        _photo('emu900-bike', 686, '臺鐵EMU900型直立式自行車架.jpg', '臺灣鐵路管理局', 'TRA',
               '臺鐵 2020 年公布的自行車架示範照。前輪掛到接近吊環的高度，後輪靠近地板。從側面看，原本橫跨一整扇窗的車身，轉個方向就能靠牆停放。',
               'A 2020 TRA demonstration of the bicycle rack. The front wheel hangs near the hand straps, with the rear wheel close to the floor. Standing the bicycle upright saves space along the window.',
               '台鉄が2020年に公開した自転車ラックの使用例。前輪はつり革近くの高さ、後輪は床のすぐ上にあります。自転車を縦に掛けると、窓に沿って必要な幅がぐっと狭くなります。'),
        _photo('emu900-door', 686, '臺鐵EMU900型車門與廁所.jpg', '臺灣鐵路管理局', 'TRA',
               '2020 年的車廂照片。右邊是不鏽鋼雙扇車門，正前方是無障礙廁所。從黃色門檻標線一路到廁所的弧形門口，地板上看不到擋路的立柱。',
               'In this 2020 view, the double doors are on the right and the accessible toilet is straight ahead. The floor between the yellow threshold and the curved entrance is clear of grab poles.',
               '2020年撮影。右手にステンレスの両開き扉、正面に多機能トイレがあります。床の黄色い線からトイレの丸みを帯びた入口まで、通り道に縦の手すりがありません。'),
    ],
    'emu800': [
        _photo('emu800', 640, 'TRA-EMU800(ED803)-2014-01-05 001.JPG', 'Ltdccba', 'by-sa/3.0',
               '2014 年 1 月的 ED803。紫色座椅前方的黃色地板，和上方同色的三角吊環互相呼應。沿著走道往車廂深處看，隔板另一側還有一排藍色座位。',
               'ED803 in January 2014. The yellow strip in front of the purple seats matches the triangular straps overhead. Look past the partition to find blue seats farther down the car.',
               '2014年1月のED803。紫の座席の前にある黄色い床と、頭上の三角形のつり革が同じ色です。通路の奥を見ると、仕切りの向こうには青い座席が並びます。'),
        _photo('emu800-cab', 640, 'TRA-EMU800(ED803)Chauffeur Room 2014-01-02 005.JPG', 'Ltdccba', 'by-sa/3.0',
               '同一輛 ED803 的駕駛室，攝於 2014 年 1 月。從駕駛座後方看出去，前窗外是月台和遠處的幾點紅燈，窗下亮著幾面大小不一的螢幕。',
               'Behind the driver’s seat in the same ED803, January 2014. Beyond the windscreen are the platform and a few distant red lights. Screens of several sizes glow below the glass.',
               '同じED803の運転室。2014年1月撮影。運転席の後ろから見ると、前面窓の向こうにはホームと遠くの赤い光が見え、窓の下には大小の画面が光っています。'),
    ],
    'emu500': [
        _photo('emu500-aisle', 720, 'Train interior of TRA EMU500 2014-11-09 03.jpg', 'Chi-Hung Lin', 'by/2.0',
               '2014 年的長椅。沿著兩扇窗下的深色椅墊往上看，行李架、吊環和座位都順著車身排成長列，中間的走道留給站立的旅客。',
               'A bench in 2014. Look above the dark cushions under the two windows. Luggage rack, hand straps and bench all run lengthwise, leaving the middle of the car free for standing passengers.',
               '2014年のロングシート。2枚の窓の下に続く濃い色の座席から目を上げると、荷棚もつり革も車体に沿って並び、中央に立つスペースが広く残っています。'),
        _photo('emu500', 639, 'Interior of a TRA EMU500 train at Hsinchu Station 01.jpg', 'Tbatb', 'by-sa/4.0',
               '2021 年 1 月，新竹站。透過一側車門看向對面，兩扇門合起來，黃色警示帶剛好連成一線。兩旁彎曲的扶手把長椅和門口隔開。',
               'Hsinchu, January 2021. Look through one doorway at the doors opposite. The yellow warning strips meet when the doors close. Curved rails separate the benches from the entrance.',
               '2021年1月、新竹駅。片側の扉から向かいを見ると、閉じた扉の黄色い注意帯が一直線につながっています。両側の曲がった手すりが座席と乗降口を仕切ります。'),
    ],
    'dr1000': [
        _photo('dr1000', 720, 'TRA DR1000 interior on Pingsi Line 20081207.jpg', 'kwan kwan', 'by/2.0',
               '2008 年 12 月，平溪線。窗邊長椅到了車廂中段突然中斷，走道穿過一道圓拱。對照 DR2700 的車內照片，兩款柴油客車都看得到這道弧線。',
               'Pingxi Line, December 2008. The window seats break off at a circular arch halfway along the car. Compare the DR2700 interior and look for the same curve in both diesel railcars.',
               '2008年12月、平渓線。窓に沿ったロングシートが車内の途中で途切れ、通路は丸いアーチをくぐります。DR2700の車内写真にもよく似た曲線が見えます。'),
        _photo('dr1000-cab', 720, "Driver's cab of a TRA DR1000.jpg", 'Chi-Hung Lin', 'by/2.0',
               '2014 年 5 月的駕駛室。從司機員肩後看，兩只白底圓錶排在正前方，旁邊的螢幕朝座位斜放。右手邊就是分隔駕駛室和客室的門。',
               'In the cab, May 2014. From behind the driver, two round white dials are visible straight ahead. The screen beside them angles towards the seat, just inside the door to the passenger area.',
               '2014年5月の運転室。運転士の肩越しに、白い丸形の計器が2つ見えます。隣の画面は座席の方を向き、そのすぐ右に客室との仕切り扉があります。'),
    ],
    'emu3000': [
        _photo('emu3000-eight', 720, 'Car 8, TRA EMU3000 interior 20211229.jpg', 'Kazehayashi', 'by-sa/4.0',
               '2021 年 12 月 29 日的第 8 車。走道兩側每排各有兩席，枕巾下緣繡著小小的臺鐵標誌。從這個角度可以一路看到車廂另一端的門。',
               'Car 8 on 29 December 2021. Two seats flank each side of the aisle. Look for the tiny TRA emblem on the lower edge of each headrest cover, then follow the aisle to the far door.',
               '2021年12月29日の8号車。通路の両側に2席ずつ並び、枕カバーの下端に小さな台鉄のマークが見えます。ここから反対側の扉まで見通せます。'),
        _photo('emu3000-biz', 640, '臺鐵EMU3000商務車廂內裝.jpg', '臺灣鐵路管理局', 'TRA',
               '2021 年 11 月，臺鐵公開的騰雲座艙。照片左側仍是雙人座，右側換成單人座。靠右窗的乘客不用越過鄰座就能走到走道。',
               'TRA’s November 2021 view of the business-class cabin. There are two seats on the left and one on the right. Passengers by the right window have direct aisle access.',
               '台鉄が2021年11月に公開したビジネスクラス「騰雲座艙」。写真左は2人掛け、右は1人掛けです。右の窓側なら隣の人の前を通らずに通路に出られます。'),
        _photo('emu3000', 640, 'Taiwan Railway EMU3000 interior April 2026.jpg', '4300streetcar', 'by/4.0',
               '2026 年 4 月，從一般車廂座位後方看。摺桌收進灰色椅背，底下留著置物網，靠走道的椅背頂端還有一個突起的小握把。',
               'Standard class from behind the seats, April 2026. Each tray folds into the grey seat back above a mesh pocket. Look for the small raised handhold on the aisle side.',
               '2026年4月、一般車の座席を後ろから。灰色の背もたれに折り畳みテーブルが収まり、その下に網ポケット、通路側の上端には小さな取っ手があります。'),
    ],
    '700t': [
        _photo('700t', 720, 'THSR 700T Ordinary Car interior 20131117.jpg', 'Solomon203', 'by-sa/3.0',
               '2013 年 11 月的標準車廂。從這一端看，左邊兩席、右邊三席，走道偏向左側。兩條藍色飾帶沿著行李架伸向車廂盡頭。',
               'Standard class, November 2013. From this end, there are two seats on the left and three on the right. Notice how the aisle sits left of centre beneath the blue-edged luggage racks.',
               '2013年11月の普通車。この向きから見ると左に2席、右に3席で、通路は中央よりやや左です。荷棚の青いラインが奥の扉まで続きます。'),
        _photo('700t-biz', 638, 'THSR 700T Biz Car interior at Taipei Station 20230610.jpg', 'Solomon203', 'by-sa/4.0',
               '2023 年 6 月，臺北站的商務車廂。酒紅色座位改為左右各兩席，通道回到正中央。抬頭看，行李架上方的燈也排成兩列。',
               'Business class at Taipei Station, June 2023. Two burgundy seats on either side bring the aisle back to the middle. Two rows of round lights follow the luggage racks overhead.',
               '2023年6月、台北駅のビジネス車両。えんじ色の座席が左右2席ずつになり、通路が中央に来ます。荷棚の上には丸い照明が2列に並びます。'),
    ],
    'puyuma': [
        _photo('puyuma', 640, 'Train interior of TRA TEMU2000 "Puyuma" Express 2015-07-11.jpg', 'Chi-Hung Lin', 'by-sa/2.0',
               '2015 年 7 月的普悠瑪。最近兩排座位的朝向不同，正面露出紅色座布，背面則看得到摺桌與書報架。再抬頭找找車廂端門上方的螢幕。',
               'Puyuma, July 2015. The nearest two rows face different ways. One shows red upholstery, the other folding tables and magazine holders. A screen hangs over the door at the far end.',
               '2015年7月の普悠瑪号。手前の2列は向きが違うので、赤い表地と背面の折り畳みテーブルや雑誌入れが一度に見えます。奥の扉の上には画面があります。'),
    ],
    'taroko': [
        _photo('taroko', 637, '2010-05-01 interior of TRA TEMU1000 Taroko Express train.jpg', 'Yusuke Kawasaki', 'by/2.0',
               '2010 年 5 月的太魯閣號。看通道兩旁的黑色橢圓握把，位置正好在白色枕巾旁。窗戶上方的行李架一路敞開，坐著也能看見行李。',
               'Taroko, May 2010. Black oval handholds line the aisle beside the white headrest covers. The open racks keep bags above the windows in view from the seats.',
               '2010年5月の太魯閣号。通路の両側、白い枕カバーのすぐ横に黒い楕円形の取っ手が並びます。窓上の荷棚は開放式で、座席からも荷物が見えます。'),
    ],
    'e1000': [
        _photo('e1000', 720, 'TRA E1000 passenger car inside.jpg', 'Solomon203', 'by/3.0',
               '2010 年 4 月，兩輛 E1000 機車之間的一節客車。藍色座椅套著印有圖案的淺色枕巾，左側玻璃映出整排座位，像是窗外還有另一節車廂。',
               'A coach between two E1000 locomotives, April 2010. Pale printed covers top the blue seats. Their reflections in the windows on the left look like another coach alongside.',
               '2010年4月、2両のE1000形機関車に挟まれた客車。青い座席には絵柄入りの淡い色の枕カバーが掛かっています。左の窓に座席が映り込み、隣にも客車があるように見えます。'),
    ],
    'chukuang': [
        _photo('chukuang', 720, 'TRA Chu-Kuang FPK interior 20130616.jpg', 'Kazehayashi', 'by-sa/3.0',
               '2013 年 6 月，莒光號的 FPK 客車。黃色枕巾襯著藍綠色花紋，兩扇大窗之間束起窗簾。窗邊上方的行李架由一根根金屬管排成。',
               'An FPK coach on a Chu-Kuang Express, June 2013. Yellow headrest covers contrast with patterned blue-green seats. Curtains are tied between the large windows, beneath racks made of parallel metal tubes.',
               '2013年6月、莒光号のFPK形客車。青緑の柄の座席に黄色い枕カバーが映えます。大きな窓の間にはカーテンが束ねられ、上には金属のパイプを並べた荷棚があります。'),
    ],
    'dr3100': [
        _photo('dr3100', 720, 'TRA DR3159 interior at Taitung Station 20201024.jpg', 'Kazehayashi', 'by-sa/4.0',
               '2020 年 10 月，停在臺東站的 DR3159。編組中間這節電源車也載客。紅色座位沿著中央走道排成兩列，枕巾上還印著列車駛過山野的圖案。',
               'DR3159 at Taitung Station in October 2020. This middle car supplies power and also carries passengers. Red seats line the aisle, each with a train crossing the hills on its headrest cover.',
               '2020年10月、台東駅に停車中のDR3159。編成の中央に入る電源車にも客席があります。通路を挟んだ赤い座席の枕カバーには、山あいを走る列車が描かれています。'),
    ],
    'dr2700': [
        _photo('dr2700', 640, 'TRA DR2700 interior.jpg', 'jaymyang', 'by-sa/3.0',
               '2010 年 8 月的 DR2700。從綠色椅背往上看，天花板中央排著一列電風扇。穿過圓弧形的「月洞門」，另一頭還有一段座席。',
               'DR2700, August 2010. Above the green seat backs, a row of fans runs down the centre of the ceiling. More seats lie beyond the circular arch known as the “moon gate”.',
               '2010年8月のDR2700。緑の背もたれから見上げると、天井の中央に扇風機が一列に並びます。「月洞門」と呼ばれる丸いアーチの向こうにも座席が続きます。'),
    ],
    'emu100': [
        _photo('emu100', 720, 'TRA EMU100 ET102 inside.jpg', 'Rsa', 'by-sa/3.0',
               '2014 年 1 月，初代自強號的 ET102。白色枕巾搭配亮藍色座椅，兩旁行李架上方的天花板向內彎，燈具順著車廂中央排成兩列。',
               'Inside ET102 of the first Tze-Chiang Express generation, January 2014. White headrest covers top bright blue seats. The ceiling curves inwards above the racks towards two rows of lights.',
               '2014年1月、初代自強号のET102。鮮やかな青い座席に白い枕カバーが掛かっています。荷棚の上で天井が内側にカーブし、中央には2列の照明が並びます。'),
    ],
    'val256': [
        _photo('val256-front', 720, 'VAL256-Interior-Front.JPG', 'mailer_diablo', 'by-sa/3.0',
               '2008 年 3 月，當時的木柵線。找找前窗右上方的小銘牌，上面寫著 MATRA 和 VAL。站在這裡就能隔著玻璃看見前方的導軌。',
               'March 2008, when this was the Muzha Line. Look for the small MATRA and VAL plate above the right corner of the front window. The guideway is visible through the glass.',
               '2008年3月、当時の木柵線。前面窓の右上にMATRAとVALの文字が入った小さな銘板があります。窓越しに前方の案内軌条が見えます。'),
        _photo('val256', 443, 'VAL256 interior.jpg', 'Gameswill2008', 'CC0',
               '2025 年 7 月。從中間往車端看，黃色座椅橫著排，車門口的扶手則從地板斜向天花板。右邊敞開的門外就是月台。',
               'July 2025. Looking towards the end of the car, yellow seats run across the cabin. Grab poles beside the doors slope up towards the ceiling. The platform is visible through the open door on the right.',
               '2025年7月。車端に向かって見ると、黄色の座席は横並びで、扉脇の手すりは床から天井へ斜めに伸びています。右手の開いた扉の先はホームです。'),
    ],
    'c371': [
        _photo('c371', 640, 'Taipei MRT C371 interior March 2026 2.jpg', '4300streetcar', 'by/4.0',
               '2026 年 3 月，C371 的車廂交界。往左上方找「3454」，那是這節車的編號。再把視線移到腳下，黑色防滑板跨過兩車之間的接縫。',
               'A C371 gangway in March 2026. Look for car number 3454 at the upper left. Below, a dark tread plate bridges the gap between the cars.',
               '2026年3月、C371の連結部。左上の「3454」がこの車両の番号です。足元には車両の継ぎ目をまたぐ黒い滑り止め付きの渡り板が見えます。'),
        _photo('c371-seats', 640, 'Taipei MRT C371 interior March 2026 5.jpg', '4300streetcar', 'by/4.0',
               '同月拍到的車門。座椅旁的透明隔板比椅背高出一截，扶手沿著隔板向上延伸，到了頂端才轉彎。門口地板的兩支箭頭分別指向兩側。',
               'A doorway photographed the same month. Clear partitions rise above the seat backs, with curved handrails following their edges. The two arrows on the yellow strip point out to either side.',
               '同じ月に撮影した乗降口。座席の背より高い透明な仕切りに沿って、手すりが曲線を描きます。足元の黄色い帯には左右を向いた矢印があります。'),
    ],
    'c381': [
        _photo('c381', 640, 'Interior of C381 1536 20151101.jpg', 'Asacyan', 'by-sa/4.0',
               '2015 年 11 月，C381 的 1536 號車廂。從天花板垂下的白色吊環排成長列，走道中間的立柱到了握手的高度，就向兩旁分出弧形握桿。',
               'C381 car 1536, November 2015. Rows of white hand straps line the ceiling. At hand height, the centre poles branch into curved grips on either side.',
               '2015年11月、C381の1536号車。天井から白いつり革がずらりと下がっています。通路中央のポールは手が届く高さで左右に分かれ、弧を描く握り棒になっています。'),
    ],
    'ck124': [
        _photo('ck124', 720, 'TRA CK124 steam locomotive at Taichung Station.jpg', 'Cheng-en Cheng', 'by-sa/2.0',
               '2007 年 6 月，臺中站。從車頭上方的圓燈往下看，紅底金字的 CK124 號牌、煙箱門上的金色手輪和下方的連結器排在同一條直線上。',
               'Taichung Station, June 2007. Start at the round headlamp and look down. The red CK124 number plate, the gold handwheel on the smokebox door and the coupler line up down the front.',
               '2007年6月、台中駅。丸い前照灯から下へ目を移すと、赤地に金文字のCK124の番号板、煙室扉の金色のハンドル、連結器が縦に並びます。'),
    ],
    'r100': [
        _photo('r100', 642, 'TRA R125 in MuDan Station.jpg', 'SElefant', 'by-sa/3.0',
               '2007 年 7 月，牡丹站的 R125。白色大 V 字上方有兩片前窗，車號在頭燈左右各寫一次。沿著彎月台往後看，才能看見機車後面的一節節客車。',
               'R125 at Mudan Station, July 2007. Above the white V are two windscreens, with the engine number repeated on either side of the headlamps. Follow the platform curve to see the coaches behind.',
               '2007年7月、牡丹駅のR125。白いV字の上には2枚の前面窓があり、前照灯の左右に車番が1つずつあります。ホームのカーブを目で追うと後ろの客車が見えてきます。'),
    ],
    'n700st': [
        _photo('n700st-unload', 640, '20260815臺灣高鐵N700ST型電聯車於高雄港吊掛下船作業.jpg', '高雄市政府', 'KCG',
               '2026 年 8 月 15 日，高雄港。N700ST 先頭車吊離船艙，紅色吊架沿著車頂伸展。從這個角度看，白色車鼻比吊架還往前多伸出一截。',
               'Kaohsiung Port, 15 August 2026. A red lifting frame runs along the roof of an N700ST end car as it is hoisted from the ship. From this angle the white nose projects beyond the frame.',
               '2026年8月15日、高雄港。船から吊り上げられるN700STの先頭車。屋根に沿って赤い吊り枠が伸び、この角度からは白いノーズが枠の先まで突き出して見えます。'),
        _photo('n700st', 640, '臺灣高鐵N700ST型電聯車於高雄港 20260815.jpg', '高雄市政府', 'KCG',
               '同一天，先頭車已放上多軸運輸車。從側面可以看清橘色帶在前門下方斜斜收尾，前窗往前到鼻尖之間留著一大片白色。',
               'The leading car on a multi-axle transporter the same day. In profile, the orange stripe tapers below the front door, leaving a long stretch of white between the windscreen and the tip of the nose.',
               '同日、多軸の運搬車に載った先頭車。横から見るとオレンジの帯は前方の扉の下で斜めに消え、運転台の窓からノーズの先までは白い車体が続きます。'),
    ],
}
