"""台灣鐵道歷史館增補年表。各展籤的三語文字與史料放在一起。"""

TRANSLATIONS = {'en': {}, 'ja': {}}


def _text(zh, en, ja):
    TRANSLATIONS['en'][zh] = en
    TRANSLATIONS['ja'][zh] = ja
    return zh


_TRA = 'https://www.railway.gov.tw/tra-tip-web/tip/file/'
_TUNNELS = _TRA + 'f941ae3d-d26b-4085-92dc-9c78e8be37ee#page='
_POWER = _TRA + '0f536c54-affe-4aa6-b13c-f3b764a18356#page='

SOURCES = {
    'histOldStation': [
        _text('臺鐵｜初代臺北車站', 'TRA · The first Taipei Station', '台鉄｜初代台北駅'),
        _TRA + 'ef87452a-34df-4808-97c0-c74b05b969a6#page=18'],
    'histShay': [
        _text('林業保育署｜Shay 蒸汽機車', 'Forestry and Nature Conservation Agency · Shay locomotives',
              '林業保育署｜シェイ式蒸気機関車'),
        'https://www.forest.gov.tw/0000014/0063200'],
    'histSugar': [
        _text('台糖｜橋仔頭的甘蔗鐵道', 'Taiwan Sugar · Cane trains at Qiaotou', '台糖｜橋仔頭のサトウキビ鉄道'),
        'https://www.taisugar.com.tw/chinese/Attractions_detail.aspx?n=10048&p=27&s=31'],
    'histMill': [
        _text('台糖｜五分車修理室', 'Taiwan Sugar · The locomotive workshop', '台糖｜五分車の修理工場'),
        'https://www.taisugar.com.tw/Chinese/Attractions_detail.aspx?n=10048&s=82'],
    'histAlishan': [
        _text('阿里山林鐵及文資處｜林鐵大事紀', 'Alishan Forest Railway · Milestones', '阿里山林業鉄路｜年表'),
        'https://afrch.forest.gov.tw/railway'],
    'histYilan': [
        _text('臺鐵｜宜蘭線的隧道', 'TRA · Tunnels on the Yilan Line', '台鉄｜宜蘭線のトンネル'),
        _TUNNELS + '47'],
    'histCaoling': [
        _text('東北角管理處｜舊草嶺自行車隧道', 'Northeast Coast National Scenic Area · Old Caoling Tunnel',
              '東北角管理処｜旧草嶺自転車トンネル'),
        'https://www.necoast-nsa.gov.tw/Attraction-Content.aspx?a=197'],
    'histTaitung': [
        _text('臺鐵｜臺東線的興建與拓寬', 'TRA · Building and regauging the Taitung Line', '台鉄｜台東線の建設と改軌'),
        _TUNNELS + '45'],
    'histPingxi': [
        _text('臺鐵｜平溪線與六座隧道', 'TRA · Six tunnels on the Pingxi Line', '台鉄｜平渓線の六つのトンネル'),
        _TUNNELS + '60'],
    'histConversion': [
        _text('臺鐵｜汽油客車改裝工程', 'TRA · Converting petrol railcars', '台鉄｜ガソリンカーの改造'),
        _POWER + '5'],
    'histKenan': [
        _text('臺鐵｜克難號與飛快車', 'TRA · The Ke-Nan and Fei-Kuai trains', '台鉄｜克難号と飛快車'),
        _POWER + '9'],
    'histBento': [
        _text('國史館臺灣文獻館｜鐵路便當的百年變化', 'Taiwan Historica · A century of railway bento',
              '国史館台湾文献館｜台湾の駅弁の百年'),
        'https://www.th.gov.tw/Epaper_Content/240/10049/'],
    'histBridges': [
        _text('臺鐵｜東線拓寬時的橋梁工程', 'TRA · Rebuilding bridges for a wider gauge', '台鉄｜東部幹線の改軌と橋の補強'),
        _TRA + '1a29a443-f64f-476b-8bd4-f488afd063e9#page=45'],
    'histTaipei': [
        _text('臺鐵｜第四代臺北車站', 'TRA · The fourth Taipei Station', '台鉄｜四代目の台北駅'),
        _TRA + 'ef87452a-34df-4808-97c0-c74b05b969a6#page=24'],
    'histMuzha': [
        _text('台北捷運｜動物園站與木柵線', 'Taipei Metro · Taipei Zoo and the Muzha Line', '台北MRT｜動物園駅と木柵線'),
        'https://web.metro.taipei/c/stationstory/019/019.html'],
    'histTamsui': [
        _text('台北捷運｜淡水站的前身', 'Taipei Metro · The two Tamsui stations', '台北MRT｜淡水駅の前身'),
        'https://web.metro.taipei/c/stationstory/071/071.html'],
    'histEasyCard': [
        _text('悠遊卡公司｜2000 至 2008 年大事紀', 'EasyCard · Milestones from 2000 to 2008', '悠遊カード社｜2000〜2008年の沿革'),
        'https://www.easycard.com.tw/_upload/files/Easy_CSR2016report_1017_web_single.pdf#page=40'],
    'histKaohsiung': [
        _text('高雄捷運｜紅橘線通車十五週年', 'Kaohsiung Metro · 15 years of the Red and Orange lines',
              '高雄MRT｜紅線・橘線開業15周年'),
        'https://www.krtc.com.tw/Information/news_more?id=1b8bdb412efe4f489271bd368efdd22d'],
    'histFormosa': [
        _text('高雄捷運｜美麗島站月台配置', 'Kaohsiung Metro · Formosa Boulevard platforms', '高雄MRT｜美麗島駅のホーム配置'),
        'https://www.krtc.com.tw/Guide/station_info?id=6d709285233f48249ff3668e5851e6a0'],
    'histDelivery': [
        _text('交通部｜EMU800 交車與營運日期', 'MOTC · EMU800 delivery and service dates', '交通部｜EMU800の納入と営業開始'),
        'https://www.motc.gov.tw/ch/app/yearbook/doc?detailNo=2&id=21&module=directory&serno=6089&type=s&year=102#page=2'],
    'histSmile': [
        _text('臺鐵｜EMU800 首批原型車設計', 'TRA · The first two EMU800 sets', '台鉄｜EMU800の試作編成のデザイン'),
        'https://www.motc.gov.tw/uploaddowndoc?file=news%2F201307300858150.pdf&filedisplay=201307300858150.pdf&flag=doc#page=1'],
    'histAirport': [
        _text('桃園捷運｜機捷通車一百天', 'Taoyuan Metro · The first 100 days', '桃園MRT｜空港線の開業から100日間'),
        'https://www.tymetro.com.tw/tymetro-new/tw/_pages/news/show-244-69.html'],
    'histCheckIn': [
        _text('桃園捷運｜市區預辦登機與行李運送', 'Taoyuan Metro · In-town check-in and baggage handling',
              '桃園MRT｜市内チェックインと手荷物輸送'),
        'https://www.tymetro.com.tw/tymetro-new/tw/_pages/checkin/process.html'],
    'histNewTrains': [
        _text('國家運輸安全調查委員會｜2021 年臺鐵新車上線', 'Taiwan Transportation Safety Board · TRA trains introduced in 2021',
              '国家運輸安全調査委員会｜2021年に登場した台鉄の車両'),
        'https://www.ttsb.gov.tw/media/5693/%E5%8F%B0%E7%81%A3%E9%90%B5%E9%81%93%E5%AE%89%E5%85%A8%E7%B5%B1%E8%A8%88_2012-2021_final.pdf?mediaDL=true#page=11'],
}

# 與 rail_collection.CHAPTERS 共用欄位，史料鍵可沿用全站來源。
CHAPTERS = [
    ('1907',
     _text('牛拉的甘蔗車換上了機車頭', 'When locomotives took over from oxen', '牛が引いたサトウキビの貨車'),
     _text('橋仔頭的蔗田裡，最早拉著車斗沿鐵軌走的是牛。1907 年，糖廠用上了五分車的機車頭。每到採收季，小火車就穿梭在田間，把一車車甘蔗送去榨汁。今天從高雄捷運橋頭糖廠站的 3 號出口出來，還能找到觀光五分車的月台。',
           'In the cane fields of Qiaotou, oxen once pulled wagons along the rails. In 1907 the sugar mill put locomotives to work. Each harvest, little trains shuttled loads of cane to the mill for crushing. Look outside Exit 3 at Ciaotou Sugar Refinery on the Kaohsiung Metro for the heritage railway platform.',
           '橋仔頭のサトウキビ畑で、レールの上の貨車を引いていたのは牛でした。1907年、製糖工場が小さな機関車を導入。収穫期には「五分車」と呼ばれる列車が畑を行き来し、搾汁する工場までサトウキビを運びました。今も高雄MRT橋頭糖廠駅の3番出口を出ると、観光用の五分車の乗り場があります。'),
     '', 'histSugar histMill'),
    ('1912',
     _text('七節車廂載著檜木下山', 'Seven wagons of cypress on Alishan', 'ヒノキを積んだ7両が阿里山を下る'),
     _text('1912 年 12 月，阿里山林鐵從嘉義通到二萬平，全長 66.6 公里。試車時，七節車廂載著檜木，走過獨立山一圈圈的螺旋線。鐵軌繞遠路，火車就能用較緩的坡度爬升。到 1920 年，這條運材鐵路才正式開辦客運。',
           'In December 1912 the Alishan Forest Railway reached Erwanping, 66.6 km from Chiayi. A test train carrying cypress in seven wagons wound around the spirals at Dulishan. The extra distance let the track climb at a gentler gradient. Regular passenger service began in 1920.',
           '1912年12月、嘉義から二万平まで66.6キロの阿里山林業鉄道が開通しました。試運転ではヒノキを積んだ7両の列車が独立山のループ線を通りました。山をぐるぐると回って距離を稼ぎ、勾配を緩くする工夫です。この木材輸送の鉄道が旅客営業を始めたのは1920年でした。'),
     '', 'histAlishan histShay'),
    ('1924',
     _text('穿過草嶺，宜蘭線接通了', 'Through Caoling to Yilan', '草嶺を抜けて宜蘭線が全通'),
     _text('宜蘭線從南北兩端往中間修。1919 年，南邊的火車已經從蘇澳開到礁溪，北邊也能從基隆搭到瑞芳。直到 1924 年 12 月才全線通車。如今騎單車穿過福隆和石城之間的舊草嶺隧道，還能聽見隔壁新隧道傳來的火車聲。',
           'Crews built the Yilan Line from both ends. By 1919 trains ran from Su’ao to Jiaoxi in the south and from Keelung to Ruifang in the north. The gap closed in December 1924. Cycle through the old Caoling Tunnel between Fulong and Shicheng today and you can hear trains rumbling through the new tunnel next door.',
           '宜蘭線の工事は南北の両端から進みました。1919年には南は蘇澳から礁渓、北は基隆から瑞芳まで列車が走り、1924年12月に全線が開通しました。福隆と石城の間にある旧草嶺トンネルを自転車で走ると、隣の新しいトンネルを走る列車の音が聞こえてきます。'),
     '', 'histYilan histCaoling'),
    ('1926',
     _text('花蓮和臺東，在縱谷裡接上了', 'Hualien and Taitung meet in the valley', '花蓮と台東を結ぶ谷間の鉄道'),
     _text('從花蓮往南鋪的鐵路，先修到今天的玉里。臺東往北也有一段鐵路，後來由政府買下，接著補齊中間的路段。1926 年 3 月，玉里舉行了全線通車典禮。這條長 171.8 公里的鐵路，兩條鋼軌內側只相距 762 毫米。',
           'The railway south from Hualien first reached what is now Yuli. The government bought a line running north from Taitung and filled the gap between the two. Yuli hosted the opening ceremony in March 1926. The route stretched 171.8 km, with just 762 mm between the inside edges of the rails.',
           '花蓮から南へ延びる線路は、まず現在の玉里まで達しました。台東から北へ向かう私鉄を政府が買い取り、間に残った区間をつなぎました。1926年3月、玉里で全線開通の式典が開かれました。全長171.8キロのこの路線で、レールの内側の間隔はわずか762ミリでした。'),
     '', 'histTaitung'),
    ('1929',
     _text('運煤的平溪線也載客了', 'The Pingxi coal line opens to passengers', '石炭を運ぶ平渓線が旅客営業を開始'),
     _text('從三貂嶺搭到菁桐，沿途會穿過六座隧道，名字就從一號排到六號。這條支線在 1921 年完工，原本由礦業公司出資，專門運煤。1929 年總督府鐵道部買下路線，整修後開辦客運。後來煤礦陸續關閉，居民爭取留下了鐵路。',
           'There are six tunnels between Sandiaoling and Jingtong, named simply One through Six. A mining company built the line in 1921 to haul coal. The colonial railway department bought it in 1929 and opened it to passengers after repairs. As the mines closed, residents campaigned to keep the trains running.',
           '三貂嶺から菁桐まで、列車は一号から六号まで番号の付いた六つのトンネルをくぐります。1921年に鉱山会社が石炭輸送のために建設した路線です。1929年に台湾総督府鉄道部が買い取り、改修して旅客営業を始めました。やがて炭鉱が次々と閉山すると、地元の人たちが路線の存続に力を尽くしました。'),
     '', 'histPingxi'),
    ('1953',
     _text('克難號換了引擎', 'A new engine for the Ke-Nan', 'エンジンを積み替えた克難号'),
     _text('1953 年，臺鐵把日治時期留下的舊汽油客車重新整修，換上柴油引擎。這批車以「克難號」的名字行駛在宜蘭線上。從臺北出發，一樣穿過山區，一樣沿著海岸到蘇澳，改裝後的柴油客車比蒸汽火車快了將近一小時。',
           'In 1953 Taiwan Railways refurbished petrol railcars left from the Japanese era and fitted them with diesel engines. Running as the Ke-Nan on the Yilan Line, they followed the same route through the hills and along the coast, yet took almost an hour less than a steam train to get from Taipei to Su’ao.',
           '1953年、台鉄は日本統治時代のガソリンカーを整備し、ディーゼルエンジンに載せ替えました。改造した車両は「克難号」として宜蘭線を走りました。同じ山を越え、同じ海岸に沿って走っても、台北から蘇澳までの所要時間は蒸気機関車が引く列車より1時間近く短くなりました。'),
     '', 'histConversion histKenan'),
    ('1956',
     _text('排骨便當，先有炸的才有滷的', 'How the railway pork chop changed', '台鉄弁当の排骨、最初は揚げるだけ'),
     _text('早在 1914 年，臺灣的車站就有便當可買。如今大家熟悉的那塊排骨，卻晚了四十多年才登場。1956 年 4 月 11 日，臺鐵推出江浙口味的炸排骨菜飯。1961 年，為了穩定便當的品質，廚房又多做了一道工序，把炸好的排骨放回鍋裡滷。',
           'Passengers could buy boxed meals at stations in Taiwan as early as 1914. The familiar pork chop came more than four decades later. On 11 April 1956 Taiwan Railways introduced a fried chop with vegetable rice in the style of Jiangsu and Zhejiang. In 1961 the cooks added a step to keep the quality consistent. After frying, the chops went back into the pot to braise.',
           '台湾では1914年にはすでに駅弁が売られていました。おなじみの排骨が登場したのは、それから40年以上後のこと。1956年4月11日、台鉄は江蘇・浙江風の揚げた豚肉と菜飯の弁当を売り出しました。1961年には品質を安定させるため、揚げた肉をさらに鍋で煮込むようになりました。'),
     '', 'histBento'),
    ('1982',
     _text('多了 305 毫米，少換一次車', 'An extra 305 mm saves a change of train', 'レールの間隔を305ミリ広げて乗り換えを解消'),
     _text('北迴線剛通車時，從臺北南下的旅客曾得在吉安提著行李，換上往臺東的窄軌列車。1982 年，花東線的軌距從 762 毫米拓寬為 1,067 毫米，和北迴線一致。為了讓列車能直通，工程人員還得更換部分橋梁的鋼梁、補強橋墩。',
           'In the early days of the North Link, passengers from Taipei had to carry their luggage across to a narrow-gauge train at Ji’an to continue to Taitung. In 1982 the gauge south of Hualien widened from 762 to 1,067 mm to match the North Link. Getting trains through also meant replacing steel girders and reinforcing piers on some bridges.',
           '北廻線の開通当初、台北から台東へ向かう乗客は吉安駅で荷物を持って幅の狭い線路の列車に乗り換えました。1982年、花東線の軌間を762ミリから北廻線と同じ1,067ミリに拡大。列車が直通できるよう、一部の橋では鋼製の桁を架け替え、橋脚も補強しました。'),
     '', 'histTaitung histBridges'),
    ('1989',
     _text('臺北車站的月台搬到地下', 'Taipei’s platforms go underground', '台北駅のホームが地下へ'),
     _text('站在臺北車站大廳中央，往上看是挑高的天井，往下走才能搭火車。1989 年 9 月 2 日啟用的第四代臺北車站，蓋在舊站和東側的扇形機車庫之間。這是臺灣第一座配合鐵路地下化啟用的車站，後來捷運和高鐵也接進了這片地下空間。',
           'Stand in the middle of Taipei Station and look up into the tall atrium. To catch a train, head downstairs. The fourth station opened on 2 September 1989 between its predecessor and the roundhouse to the east. Taiwan’s first underground mainline station later gained connections to the metro and high-speed rail.',
           '台北駅のホール中央で見上げると、大きな吹き抜けが広がります。列車に乗るには階下へ。1989年9月2日に開業した四代目の台北駅は、旧駅とその東にあった扇形機関庫の間に建ちました。台湾で初めて鉄道の地下化に伴って開業した駅で、後にMRTや台湾高鉄とも地下でつながりました。'),
     '', 'histTaipei'),
    ('1997',
     _text('相隔一年的兩個 3 月 28 日', 'Two openings on 28 March, a year apart', '一年違いの二つの3月28日'),
     _text('1996 年 3 月 28 日，台北捷運木柵線通車，馬特拉 VAL256 無人駕駛列車載著旅客去動物園。整整一年後，捷運淡水線從中山通到淡水。走出淡水站，腳下就是臺鐵淡水站的舊址。上一代的淡水線列車已在 1988 年停駛。',
           'On 28 March 1996, driverless Matra VAL256 trains began carrying visitors to Taipei Zoo on the new Muzha Line. Exactly a year later, the metro opened its Tamsui Line from Zhongshan to Tamsui. Step outside Tamsui Station and you are on the site of the old railway station, where trains stopped running in 1988.',
           '1996年3月28日、台北MRT木柵線が開業し、マトラ製の無人運転車両VAL256が乗客を動物園へ運び始めました。ちょうど1年後、MRT淡水線の中山から淡水までが開通。淡水駅を出たところは、1988年に運行を終えた台鉄淡水線の終着駅があった場所です。'),
     'val256', 'histMuzha histTamsui matra'),
    ('2002',
     _text('一張悠遊卡，從捷運搭到火車', 'One card for the metro, bus and train', 'MRTからバス、そして台鉄へ広がった悠遊カード'),
     _text('2002 年 6 月，台北捷運全線啟用悠遊卡。隔年 11 月，從公車轉捷運、從捷運轉公車，兩個方向都有了轉乘優惠。再過幾年，這張卡也能搭火車了。2008 年 6 月，臺鐵在基隆到中壢之間的 19 個車站試辦悠遊卡乘車。',
           'EasyCard went into service across Taipei Metro in June 2002. In November 2003, riders began getting a discount for transfers between bus and metro in either direction. The card reached the railway in June 2008, when TRA began a trial at 19 stations between Keelung and Zhongli.',
           '2002年6月、台北MRTの全線で悠遊カードが使えるようになりました。翌年11月にはバスからMRTへ、MRTからバスへと、どちらの方向でも乗り継ぎ割引が始まりました。2008年6月には台鉄も基隆から中壢までの19駅で試験導入しました。'),
     '', 'histEasyCard'),
    ('2008',
     _text('美麗島，一座車站兩個編號', 'Two station codes for Formosa Boulevard', '美麗島駅に二つの駅番号'),
     _text('在高雄捷運的路網圖上找 R10 和 O5，兩個編號都指向美麗島。2008 年 3 月 9 日，紅線先通車，9 月 14 日橘線加入，兩條路線在這裡交會。轉車時留意腳下的月台，會發現一條線的月台夾在兩股軌道中間，另一條線的月台則分居軌道兩側。',
           'Find R10 and O5 on the Kaohsiung Metro map. Both mark Formosa Boulevard. The Red Line opened on 9 March 2008, followed by the Orange Line on 14 September. Where they cross, notice the change in platform layout. One line has a single island between the tracks, the other a platform on each side.',
           '高雄MRTの路線図でR10とO5を探してみてください。どちらも美麗島駅です。2008年3月9日に紅線、9月14日に橘線が開業し、ここで交わりました。乗り換えるときはホームにもご注目。片方は2本の線路に挟まれた島式、もう片方は線路の両側にホームがある相対式です。'),
     '', 'histKaohsiung histFormosa'),
    ('2013',
     _text('第一批「微笑號」交車', 'The first EMU800 trains arrive with a smile', '黄色い笑顔のEMU800が到着'),
     _text('2013 年 8 月 27 日，臺鐵接收第一批 EMU800。交車清單上的 16 輛，正好組成兩列八輛編組的通勤電聯車。沿著不鏽鋼車身上的藍黃線條往前看，黃色在車頭彎成一個笑容。經過測試和驗證，這批新車在 2014 年 1 月 2 日投入營運。',
           'On 27 August 2013, TRA took delivery of its first EMU800s. The 16 cars on the delivery list made up two eight-car commuter trains. Follow the blue and yellow stripes along the stainless steel body and the yellow curves into a smile at the front. After testing and certification, the trains entered service on 2 January 2014.',
           '2013年8月27日、台鉄に最初のEMU800が納入されました。納入された16両は、通勤電車の8両編成2本分。ステンレスの車体を走る青と黄色の帯をたどると、先頭で黄色の帯がにっこりと笑っています。試験と認証を経て、2014年1月2日に営業運転を始めました。'),
     'emu800', 'histDelivery histSmile'),
    ('2017',
     _text('行李可以比人早一步到機場', 'A suitcase can catch an earlier train', 'スーツケースがひと足先に空港へ'),
     _text('桃園機場捷運在 2017 年 3 月 2 日正式通車。搭乘部分航班的旅客，在 A1 臺北車站就能辦理登機，把行李交給櫃檯。行李先搭直達車到機場第二航廈分揀，旅客可以晚一點再出發。通車頭一百天，光是臺北車站就收了將近 4 萬 7 千件託運行李。',
           'The Taoyuan Airport MRT opened on 2 March 2017. Travellers on eligible flights could check in at Taipei Main Station (A1). Their bags could take an express train to Terminal 2 for sorting while they stayed in town a little longer. In the first 100 days, the station accepted nearly 47,000 bags.',
           '2017年3月2日、桃園空港MRTが開業しました。対象便の旅客は台北駅（A1）でチェックインし、荷物を預けられます。荷物は直達車で空港の第2ターミナルへ運ばれて仕分けされ、旅客は少し後から出発することもできます。開業から100日間で台北駅が預かった荷物は約4万7千個に上りました。'),
     '', 'histAirport histCheckIn'),
    ('2021',
     _text('同年登場的兩款新車，通勤十輛、城際十二輛', 'Ten cars in April, twelve in December', '4月は10両、12月は12両'),
     _text('4 月 6 日，十輛一列的 EMU900 開始定期載客。12 月 29 日，十二輛一列的 EMU3000 也加入了自強號的行列。想在月台分辨這一年的兩款新車，可以先看車頭的綠色弧線，再找白色車身上的細紅線。前者為通勤而來，後者載著旅客跑長途。',
           'The ten-car EMU900 began regular commuter service on 6 April. On 29 December the twelve-car EMU3000 joined the Tze-Chiang express fleet. From the platform, look for the green curve across the cab of the commuter train, then the fine red line along the white body of its long-distance counterpart.',
           '4月6日に10両編成の通勤電車EMU900が定期運転を開始。12月29日には12両編成のEMU3000が自強号の仲間入りをしました。ホームからこの年の新顔を見分けるなら、先頭の緑の曲線が通勤用の目印。白い車体に細い赤い線が走るのが長距離用です。'),
     'emu900', 'histNewTrains e900d emu2'),
]
