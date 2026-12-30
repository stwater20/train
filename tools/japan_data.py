"""Tokyo service patterns. Keep public service names separate from MLIT's infrastructure lines.
A repeated terminus closes only the Yamanote loop. Stop codes belong to each service.
"""
import re
import unicodedata

JR = 'https://www.jreast.co.jp/map/'
METRO = 'https://www.tokyometro.jp/station/'
KK = 'https://www.keikyu.co.jp/ride/kakueki/'
TOEI = 'https://www.kotsu.metro.tokyo.jp/subway/timetable/'
LINES = {}
STATIONS = {}
DRIVES = {
    'yamanote': ('東京','日暮里'), 'chuo': ('東京','新宿'), 'enoden': ('稲村ヶ崎','江ノ島'),
    'keiyo': ('新木場','市川塩浜'), 'keikyu': ('品川','立会川'),
    'haneda': ('京急蒲田','羽田空港第1・第2ターミナル'), 'shinkansen': ('東京','品川'),
}
# Japanese, English and (where needed) Traditional Chinese station names.
def register(data):
    for item in data.split():
        ja,en,*zh=item.split('/')
        assert ja not in STATIONS,ja
        slug=re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',en.lower()).encode('ascii','ignore').decode()).strip('-')
        STATIONS[ja]={'id':slug,'names':[zh[0] if zh else ja,en.replace('_',' '),ja],'codes':{}}

def line(key,color,badge,labels,stops,notes,source=JR,start=1,codes=None):
    seq=stops.split()
    for i,name in enumerate(seq):
        code=codes.split()[i] if codes else badge+f'{start+i:02d}'
        STATIONS[name]['codes'].setdefault(key,code)
    LINES[key]=dict(color='#'+color,badge=badge,names=labels,stops=seq,notes=notes,source=source)

register("""
東京/Tokyo 神田/Kanda 秋葉原/Akihabara 御徒町/Okachimachi 上野/Ueno 鶯谷/Uguisudani 日暮里/Nippori 西日暮里/Nishi-Nippori 田端/Tabata 駒込/Komagome 巣鴨/Sugamo/巢鴨 大塚/Otsuka 池袋/Ikebukuro 目白/Mejiro 高田馬場/Takadanobaba 新大久保/Shin-Okubo 新宿/Shinjuku 代々木/Yoyogi/代代木 原宿/Harajuku 渋谷/Shibuya/澀谷 恵比寿/Ebisu/惠比壽 目黒/Meguro/目黑 五反田/Gotanda 大崎/Osaki 品川/Shinagawa 高輪ゲートウェイ/Takanawa_Gateway/高輪Gateway 田町/Tamachi 浜松町/Hamamatsucho/濱松町 新橋/Shimbashi 有楽町/Yurakucho/有樂町
御茶ノ水/Ochanomizu/御茶之水 四ツ谷/Yotsuya/四谷 中野/Nakano 高円寺/Koenji/高圓寺 阿佐ヶ谷/Asagaya/阿佐谷 荻窪/Ogikubo 西荻窪/Nishi-Ogikubo 吉祥寺/Kichijoji 三鷹/Mitaka 武蔵境/Musashi-Sakai/武藏境 東小金井/Higashi-Koganei 武蔵小金井/Musashi-Koganei/武藏小金井 国分寺/Kokubunji/國分寺 西国分寺/Nishi-Kokubunji/西國分寺 国立/Kunitachi/國立 立川/Tachikawa 日野/Hino 豊田/Toyoda/豐田 八王子/Hachioji 西八王子/Nishi-Hachioji 高尾/Takao
大久保/Okubo 東中野/Higashi-Nakano 千駄ヶ谷/Sendagaya/千駄谷 信濃町/Shinanomachi 市ヶ谷/Ichigaya/市谷 飯田橋/Iidabashi 水道橋/Suidobashi 浅草橋/Asakusabashi/淺草橋 両国/Ryogoku/兩國 錦糸町/Kinshicho 亀戸/Kameido/龜戶 平井/Hirai 新小岩/Shin-Koiwa 小岩/Koiwa 市川/Ichikawa 本八幡/Motoyawata 下総中山/Shimosa-Nakayama/下總中山 西船橋/Nishi-Funabashi 船橋/Funabashi 東船橋/Higashi-Funabashi 津田沼/Tsudanuma 幕張本郷/Makuhari-Hongo/幕張本鄉 幕張/Makuhari 新検見川/Shin-Kemigawa/新檢見川 稲毛/Inage/稻毛 西千葉/Nishi-Chiba 千葉/Chiba
八丁堀/Hatchobori 越中島/Etchujima 潮見/Shiomi 新木場/Shin-Kiba 葛西臨海公園/Kasai-Rinkai-Koen 舞浜/Maihama/舞濱 新浦安/Shin-Urayasu 市川塩浜/Ichikawa-Shiohama/市川鹽濱 二俣新町/Futamata-Shimmachi 南船橋/Minami-Funabashi 新習志野/Shin-Narashino 幕張豊砂/Makuhari-Toyosuna/幕張豐砂 海浜幕張/Kaihin-Makuhari/海濱幕張 検見川浜/Kemigawahama/檢見川濱 稲毛海岸/Inagekaigan/稻毛海岸 千葉みなと/Chibaminato/千葉港 蘇我/Soga
川崎/Kawasaki 横浜/Yokohama/橫濱 戸塚/Totsuka/戶塚 大船/Ofuna 藤沢/Fujisawa/藤澤 辻堂/Tsujido 茅ヶ崎/Chigasaki/茅崎 平塚/Hiratsuka 大磯/Oiso 二宮/Ninomiya 国府津/Kozu/國府津 鴨宮/Kamonomiya 小田原/Odawara 早川/Hayakawa 根府川/Nebukawa 真鶴/Manazuru 湯河原/Yugawara 熱海/Atami
西大井/Nishi-Oi 武蔵小杉/Musashi-Kosugi/武藏小杉 新川崎/Shin-Kawasaki 保土ヶ谷/Hodogaya/保土谷 東戸塚/Higashi-Totsuka/東戶塚 北鎌倉/Kita-Kamakura 鎌倉/Kamakura 逗子/Zushi 東逗子/Higashi-Zushi 田浦/Taura 横須賀/Yokosuka/橫須賀 衣笠/Kinugasa 久里浜/Kurihama/久里濱
新横浜/Shin-Yokohama/新橫濱 三島/Mishima 新富士/Shin-Fuji 静岡/Shizuoka/靜岡 掛川/Kakegawa 浜松/Hamamatsu/濱松 豊橋/Toyohashi/豐橋 三河安城/Mikawa-Anjo 名古屋/Nagoya 岐阜羽島/Gifu-Hashima 米原/Maibara 京都/Kyoto 新大阪/Shin-Osaka
石上/Ishigami 柳小路/Yanagikoji 鵠沼/Kugenuma 湘南海岸公園/Shonan-Kaigan-Koen 江ノ島/Enoshima/江之島 腰越/Koshigoe 鎌倉高校前/Kamakurakokomae 七里ヶ浜/Shichirigahama/七里濱 稲村ヶ崎/Inamuragasaki/稻村崎 極楽寺/Gokurakuji/極樂寺 長谷/Hase 由比ヶ浜/Yuigahama/由比濱 和田塚/Wadazuka
""")
line('yamanote','659626','JY',('JR 山手線','JR Yamanote Line','JR山手線'),
     '東京 神田 秋葉原 御徒町 上野 鶯谷 日暮里 西日暮里 田端 駒込 巣鴨 大塚 池袋 目白 高田馬場 新大久保 新宿 代々木 原宿 渋谷 恵比寿 目黒 五反田 大崎 品川 高輪ゲートウェイ 田町 浜松町 新橋 有楽町 東京',
     ('從東京往上野搭內環，往品川搭外環。到日暮里可轉京成電鐵前往成田機場。','From Tokyo, take the inner loop for Ueno or the outer loop for Shinagawa. Change at Nippori for Narita Airport.','東京から上野へは内回り、品川へは外回り。日暮里では成田空港方面の京成線に乗り換えられます。'))
line('chuo','da5719','JC',('JR 中央線快速','JR Chuo Rapid','JR中央線快速'),
     '東京 神田 御茶ノ水 四ツ谷 新宿 中野 高円寺 阿佐ヶ谷 荻窪 西荻窪 吉祥寺 三鷹 武蔵境 東小金井 武蔵小金井 国分寺 西国分寺 国立 立川 日野 豊田 八王子 西八王子 高尾',
     ('列出平日快速停靠站。週末及假日的快速跳過高圓寺、阿佐谷和西荻窪，這三站請改搭黃色各站停車。','Weekday Rapid stops are shown. On weekends and holidays use the yellow local for Koenji, Asagaya and Nishi-Ogikubo.','平日の快速停車駅です。土休日の快速は高円寺・阿佐ケ谷・西荻窪を通過します。黄色の各駅停車をご利用ください。'))
line('sobu','bd9100','JB',('JR 中央・總武線各站停車','JR Chuo–Sobu Local','JR中央・総武線各駅停車'),
     '三鷹 吉祥寺 西荻窪 荻窪 阿佐ヶ谷 高円寺 中野 東中野 大久保 新宿 代々木 千駄ヶ谷 信濃町 四ツ谷 市ヶ谷 飯田橋 水道橋 御茶ノ水 秋葉原 浅草橋 両国 錦糸町 亀戸 平井 新小岩 小岩 市川 本八幡 下総中山 西船橋 船橋 東船橋 津田沼 幕張本郷 幕張 新検見川 稲毛 西千葉 千葉',
     ('黃色列車穿越新宿與秋葉原，前往東京站可在御茶之水轉中央線快速。','Yellow trains link Shinjuku and Akihabara. Change at Ochanomizu for Tokyo Station.','新宿と秋葉原を結ぶ黄色の電車。東京駅へは御茶ノ水で中央線快速に乗り換えます。'))
line('keiyo','ab2247','JE',('JR 京葉線','JR Keiyo Line','JR京葉線'),
     '東京 八丁堀 越中島 潮見 新木場 葛西臨海公園 舞浜 新浦安 市川塩浜 二俣新町 南船橋 新習志野 幕張豊砂 海浜幕張 検見川浜 稲毛海岸 千葉みなと 蘇我',
     ('東京站的京葉線月台離其他 JR 月台較遠，轉車記得預留步行時間。前往舞濱可搭往蘇我的普通車。','Allow extra walking time for the Keiyo platforms at Tokyo. A local for Soga stops at Maihama.','東京駅では京葉線ホームまでの移動に余裕を。舞浜へは蘇我方面の各駅停車が利用できます。'))
line('tokaido','ae6600','JT',('JR 東海道線','JR Tokaido Line','JR東海道線'),
     '東京 新橋 品川 川崎 横浜 戸塚 大船 藤沢 辻堂 茅ヶ崎 平塚 大磯 二宮 国府津 鴨宮 小田原 早川 根府川 真鶴 湯河原 熱海',
     ('這是一般鐵路，前往江之島可在藤澤轉江之電。小田原和熱海也有新幹線月台。','Change at Fujisawa for the Enoden to Enoshima. Odawara and Atami also have Shinkansen platforms.','江ノ島へは藤沢で江ノ電に乗り換え。小田原と熱海では新幹線にも接続します。'))
line('yokosuka','196bb0','JO',('JR 橫須賀線','JR Yokosuka Line','JR横須賀線'),
     '久里浜 衣笠 横須賀 田浦 東逗子 逗子 鎌倉 北鎌倉 大船 戸塚 東戸塚 保土ヶ谷 横浜 新川崎 武蔵小杉 西大井 品川 新橋 東京',
     ('東京站從地下月台發車。到鎌倉請搭往逗子或久里濱方向的列車，在鎌倉可轉江之電。','Use the underground platforms at Tokyo. Trains for Zushi or Kurihama serve Kamakura and its Enoden connection.','東京駅の地下ホームから逗子・久里浜方面へ。鎌倉で江ノ電に乗り換えられます。'))
line('shonan','bb5229','JS',('湘南新宿線・逗子至池袋','Shonan-Shinjuku · Zushi–Ikebukuro','湘南新宿ライン・逗子〜池袋'),
     '逗子 鎌倉 北鎌倉 大船 戸塚 東戸塚 保土ヶ谷 横浜 新川崎 武蔵小杉 西大井 大崎 恵比寿 渋谷 新宿 池袋',
     ('收錄橫須賀線直通的普通車路段。從新宿去鎌倉請認明往逗子方向，大船終點的車需再轉乘。','Shown for local trains via the Yokosuka Line. For Kamakura from Shinjuku choose a Zushi train. Change if your train terminates at Ofuna.','横須賀線直通の普通列車の区間です。新宿から鎌倉へは逗子行きを利用し、大船止まりの場合は乗り換えてください。'),start=6)
line('shinkansen','2056a2','東海',('東海道新幹線','Tokaido Shinkansen','東海道新幹線'),
     '東京 品川 新横浜 小田原 熱海 三島 新富士 静岡 掛川 浜松 豊橋 三河安城 名古屋 岐阜羽島 米原 京都 新大阪',
     ('回聲號各站停靠。希望號停東京、品川、新橫濱、名古屋、京都與新大阪。另需新幹線特急券。','Kodama serves all stations. Nozomi calls at Tokyo, Shinagawa, Shin-Yokohama, Nagoya, Kyoto and Shin-Osaka. A Shinkansen supplement applies.','こだまは各駅停車。のぞみは東京・品川・新横浜・名古屋・京都・新大阪に停車します。新幹線特急券が必要です。'),
     'https://travel.jr-central.co.jp/plan/tokushu/shinkansen/station/',codes=' '.join(['新幹線']*17))
line('enoden','14785f','EN',('江之電','Enoden','江ノ電'),
     '藤沢 石上 柳小路 鵠沼 湘南海岸公園 江ノ島 腰越 鎌倉高校前 七里ヶ浜 稲村ヶ崎 極楽寺 長谷 由比ヶ浜 和田塚 鎌倉',
     ('從鎌倉往藤澤，坐左側看海。經過鎌倉高校前後，電車會駛入腰越的街道。','Sit on the left towards Fujisawa for the sea. Beyond Kamakurakokomae the tram joins the street at Koshigoe.','鎌倉から藤沢方面へは左手が海側。鎌倉高校前を過ぎると、腰越の街を走る併用軌道に入ります。'),
     'https://www.enoden.co.jp/train/station/')

register("""
泉岳寺/Sengakuji 北品川/Kita-Shinagawa 新馬場/Shimbamba 青物横丁/Aomono-Yokocho/青物橫丁 鮫洲/Samezu 立会川/Tachiaigawa/立會川 大森海岸/Omorikaigan 平和島/Heiwajima 大森町/Omorimachi 梅屋敷/Umeyashiki 京急蒲田/Keikyu_Kamata 雑色/Zoshiki/雜色 六郷土手/Rokugodote/六鄉土手 京急川崎/Keikyu_Kawasaki 八丁畷/Hatchonawate 鶴見市場/Tsurumi-Ichiba 京急鶴見/Keikyu_Tsurumi 花月総持寺/Kagetsu-Sojiji/花月總持寺 生麦/Namamugi/生麥 京急新子安/Keikyu_Shin-Koyasu 子安/Koyasu 神奈川新町/Kanagawa-Shimmachi 京急東神奈川/Keikyu_Higashi-Kanagawa 神奈川/Kanagawa
糀谷/Kojiya 大鳥居/Otorii 穴守稲荷/Anamori-Inari/穴守稻荷 天空橋/Tenkubashi 羽田空港第3ターミナル/Haneda_Airport_T3/羽田機場第3航廈 羽田空港第1・第2ターミナル/Haneda_Airport_T1-T2/羽田機場第1・第2航廈
天王洲アイル/Tennozu_Isle/天王洲島 大井競馬場前/Oi_Keibajo_Mae 流通センター/Ryutsu_Center/流通中心 昭和島/Showajima 整備場/Seibijo 新整備場/Shin-Seibijo 羽田空港第1ターミナル/Haneda_Airport_T1/羽田機場第1航廈 羽田空港第2ターミナル/Haneda_Airport_T2/羽田機場第2航廈
成田空港/Narita_Airport_T1/成田機場第1航廈 空港第2ビル/Narita_Airport_T2-T3/成田機場第2・第3航廈 京成上野/Keisei_Ueno
東雲/Shinonome 国際展示場/Kokusai-Tenjijo/國際展示場 東京テレポート/Tokyo_Teleport/東京電訊 品川シーサイド/Shinagawa_Seaside/品川海濱 大井町/Oimachi
代官山/Daikanyama 中目黒/Naka-Meguro/中目黑 祐天寺/Yutenji 学芸大学/Gakugei-Daigaku/學藝大學 都立大学/Toritsu-Daigaku/都立大學 自由が丘/Jiyugaoka/自由之丘 田園調布/Denen-Chofu 多摩川/Tamagawa 新丸子/Shin-Maruko 元住吉/Motosumiyoshi 日吉/Hiyoshi 綱島/Tsunashima 大倉山/Okurayama 菊名/Kikuna 妙蓮寺/Myorenji 白楽/Hakuraku/白樂 東白楽/Higashi-Hakuraku/東白樂 反町/Tammachi 新綱島/Shin-Tsunashima
""")
line('keikyu','c33032','KK',('京急本線・泉岳寺至橫濱','Keikyu Main Line · Sengakuji–Yokohama','京急本線・泉岳寺〜横浜'),
     '泉岳寺 品川 北品川 新馬場 青物横丁 鮫洲 立会川 大森海岸 平和島 大森町 梅屋敷 京急蒲田 雑色 六郷土手 京急川崎 八丁畷 鶴見市場 京急鶴見 花月総持寺 生麦 京急新子安 子安 神奈川新町 京急東神奈川 神奈川 横浜',
     ('從品川到北品川或鮫洲，請搭「普通」。遊戲裡的 2100 形可體驗各站停車，實際搭車請看停車站。前往羽田請確認列車是否直通空港線。',
      'Use a Local from Shinagawa for Kita-Shinagawa or Samezu. The 2100 series makes local stops in the game. Check actual stops and look for a through train to the Airport Line for Haneda.',
      '品川から北品川や鮫洲へは「普通」を利用します。ゲームでは2100形でも各駅に停車できます。実際の停車駅や羽田空港への直通運転は案内表示でご確認ください。'),
     KK,codes='A07 '+' '.join(f'KK{i:02d}' for i in [*range(1,12),18,19,20,*range(27,38)]))
line('haneda','cd3342','KK',('京急空港線','Keikyu Airport Line','京急空港線'),
     '京急蒲田 糀谷 大鳥居 穴守稲荷 天空橋 羽田空港第3ターミナル 羽田空港第1・第2ターミナル',
     ('羽田第 3 航廈先到，第 1、2 航廈共用終點站。快車可能跳過中途小站。','Terminal 3 comes first. Terminals 1 and 2 share the last Keikyu stop. Express services may skip intermediate stations.','空港方面は第3ターミナルが先です。第1・第2ターミナルは同じ駅で下車します。種別により通過駅があります。'),KK,start=11)
line('monorail','17688e','MO',('東京單軌電車','Tokyo Monorail','東京モノレール'),
     '浜松町 天王洲アイル 大井競馬場前 流通センター 昭和島 整備場 天空橋 羽田空港第3ターミナル 新整備場 羽田空港第1ターミナル 羽田空港第2ターミナル',
     ('濱松町與 JR 之間需換月台。羽田三座航廈各有一站，從市區出發依序是第 3、1、2 航廈。','Transfer from JR at Hamamatsucho. Each terminal has its own stop, in the order T3, T1, T2 from the city.','浜松町でJRから乗り換えます。空港では第3・第1・第2ターミナルの順に停車します。'),
     'https://www.tokyo-monorail.co.jp/guidance/')
line('nex','a22431','NEX',('成田特快・新宿方向','Narita Express · Shinjuku','成田エクスプレス・新宿方面'),
     '成田空港 空港第2ビル 東京 品川 渋谷 新宿',
     ('列出新宿方向主要停靠站。全車指定席，部分班次另停其他站。請確認車廂的目的地。','Main stops of the Shinjuku service. All seats are reserved. Check the destination on your car and individual stopping pattern.','新宿方面の主な停車駅です。全車指定席。列車により途中の停車駅が異なります。号車の行先をご確認ください。'),
     'https://www.jreast.co.jp/multi/en/nex/',codes='NEX NEX NEX NEX NEX NEX')
line('skyliner','23418c','KS',('京成 Skyliner','Keisei Skyliner','京成スカイライナー'),
     '京成上野 日暮里 空港第2ビル 成田空港',
     ('列出主要停靠站，部分列車另停青砥及新鎌谷。需購買指定席特急券，轉 JR 可在日暮里下車。','Core stops only. Some trains also call at Aoto and Shin-Kamagaya. A reserved-seat ticket is required. Change for JR at Nippori.','主な停車駅です。一部列車は青砥・新鎌ヶ谷にも停車。乗車券のほかにライナー券が必要です。JRへの乗り換えは日暮里が便利です。'),
     'https://www.keisei.co.jp/keisei/tetudou/skyliner/us/traffic/skyliner_1126.php',codes='KS01 KS02 KS41 KS42')
line('rinkai','196c90','R',('臨海線','Rinkai Line','りんかい線'),
     '新木場 東雲 国際展示場 東京テレポート 天王洲アイル 品川シーサイド 大井町 大崎',
     ('去台場可在東京電訊站下車。新木場可以轉京葉線或有樂町線。','Tokyo Teleport serves Odaiba. Shin-Kiba connects with the Keiyo and Yurakucho lines.','お台場へは東京テレポートへ。新木場では京葉線と有楽町線に接続します。'),
     'https://www.twr.co.jp/route/tabid/102/Default.aspx')
line('toyoko','b92a47','TY',('東急東橫線','Tokyu Toyoko Line','東急東横線'),
     '渋谷 代官山 中目黒 祐天寺 学芸大学 都立大学 自由が丘 田園調布 多摩川 新丸子 武蔵小杉 元住吉 日吉 綱島 大倉山 菊名 妙蓮寺 白楽 東白楽 反町 横浜',
     ('從澀谷經自由之丘前往橫濱。在日吉分往新橫濱，搭車時要看清目的地。','From Shibuya via Jiyugaoka to Yokohama. Check the destination as some services branch off at Hiyoshi for Shin-Yokohama.','渋谷から自由が丘経由で横浜へ。日吉から新横浜方面に入る列車もあるので行先を確認してください。'),
     'https://www.tokyu.co.jp/railway/ty/')
line('shin-yokohama','76558a','SH',('東急新橫濱線','Tokyu Shin-Yokohama Line','東急新横浜線'),
     '新横浜 新綱島 日吉',
     ('在新橫濱可轉東海道新幹線。部分列車從日吉直通東橫線。','Change at Shin-Yokohama for the Tokaido Shinkansen. Some trains continue onto the Toyoko Line.','新横浜で東海道新幹線に乗り換えられます。日吉から東横線に直通する列車もあります。'),
     'https://www.tokyu.co.jp/railway/sh/',codes='SH01 SH02 SH03')

register("""
表参道/Omote-Sando/表參道 外苑前/Gaiemmae 青山一丁目/Aoyama-Itchome 赤坂見附/Akasaka-Mitsuke 溜池山王/Tameike-Sanno 虎ノ門/Toranomon/虎之門 銀座/Ginza 京橋/Kyobashi 日本橋/Nihombashi 三越前/Mitsukoshimae 末広町/Suehirocho/末廣町 上野広小路/Ueno-Hirokoji/上野廣小路 稲荷町/Inaricho/稻荷町 田原町/Tawaramachi 浅草/Asakusa/淺草
南阿佐ヶ谷/Minami-Asagaya/南阿佐谷 新高円寺/Shin-Koenji/新高圓寺 東高円寺/Higashi-Koenji/東高圓寺 新中野/Shin-Nakano 中野坂上/Nakano-Sakaue 西新宿/Nishi-Shinjuku 新宿三丁目/Shinjuku-Sanchome 新宿御苑前/Shinjuku-Gyoemmae 四谷三丁目/Yotsuya-Sanchome 国会議事堂前/Kokkai-Gijidomae/國會議事堂前 霞ヶ関/Kasumigaseki/霞關 大手町/Otemachi 淡路町/Awajicho 本郷三丁目/Hongo-Sanchome/本鄉三丁目 後楽園/Korakuen/後樂園 茗荷谷/Myogadani 新大塚/Shin-Otsuka 方南町/Honancho 中野富士見町/Nakano-Fujimicho 中野新橋/Nakano-Shimbashi
広尾/Hiro-o/廣尾 六本木/Roppongi 神谷町/Kamiyacho 虎ノ門ヒルズ/Toranomon_Hills/虎之門之丘 日比谷/Hibiya 東銀座/Higashi-Ginza 築地/Tsukiji 茅場町/Kayabacho 人形町/Ningyocho 小伝馬町/Kodemmacho/小傳馬町 仲御徒町/Naka-Okachimachi 入谷/Iriya 三ノ輪/Minowa/三之輪 南千住/Minami-Senju 北千住/Kita-Senju
落合/Ochiai 早稲田/Waseda/早稻田 神楽坂/Kagurazaka/神樂坂 九段下/Kudanshita 竹橋/Takebashi 門前仲町/Monzen-Nakacho 木場/Kiba 東陽町/Toyocho 南砂町/Minami-Sunamachi 西葛西/Nishi-Kasai 葛西/Kasai 浦安/Urayasu 南行徳/Minami-Gyotoku/南行德 行徳/Gyotoku/行德 妙典/Myoden 原木中山/Baraki-Nakayama
代々木上原/Yoyogi-Uehara/代代木上原 代々木公園/Yoyogi-Koen/代代木公園 明治神宮前/Meiji-Jingumae 乃木坂/Nogizaka 赤坂/Akasaka 二重橋前/Nijubashimae 新御茶ノ水/Shin-Ochanomizu/新御茶之水 湯島/Yushima 根津/Nezu 千駄木/Sendagi 町屋/Machiya 綾瀬/Ayase/綾瀨 北綾瀬/Kita-Ayase/北綾瀨
和光市/Wakoshi 地下鉄成増/Chikatetsu-Narimasu/地下鐵成增 地下鉄赤塚/Chikatetsu-Akatsuka/地下鐵赤塚 平和台/Heiwadai 氷川台/Hikawadai/冰川台 小竹向原/Kotake-Mukaihara 千川/Senkawa 要町/Kanamecho 東池袋/Higashi-Ikebukuro 護国寺/Gokokuji/護國寺 江戸川橋/Edogawabashi/江戶川橋 麹町/Kojimachi/麴町 永田町/Nagatacho 桜田門/Sakuradamon/櫻田門 銀座一丁目/Ginza-Itchome 新富町/Shintomicho 月島/Tsukishima 豊洲/Toyosu/豐洲 辰巳/Tatsumi
半蔵門/Hanzomon/半藏門 神保町/Jimbocho 水天宮前/Suitengumae 清澄白河/Kiyosumi-Shirakawa 住吉/Sumiyoshi 押上/Oshiage
白金台/Shirokanedai 白金高輪/Shirokane-Takanawa 麻布十番/Azabu-Juban 六本木一丁目/Roppongi-Itchome 東大前/Todaimae 本駒込/Hon-Komagome 西ヶ原/Nishigahara/西原 王子/Oji 王子神谷/Oji-Kamiya 志茂/Shimo 赤羽岩淵/Akabane-Iwabuchi
雑司が谷/Zoshigaya/雜司谷 西早稲田/Nishi-Waseda/西早稻田 東新宿/Higashi-Shinjuku 北参道/Kita-Sando/北參道
西馬込/Nishi-Magome 馬込/Magome 中延/Nakanobu 戸越/Togoshi/戶越 高輪台/Takanawadai 三田/Mita 大門/Daimon 宝町/Takaracho/寶町 東日本橋/Higashi-Nihombashi 蔵前/Kuramae/藏前 本所吾妻橋/Honjo-Azumabashi
芝公園/Shibakoen 御成門/Onarimon 内幸町/Uchisaiwaicho/內幸町 春日/Kasuga 白山/Hakusan 千石/Sengoku 西巣鴨/Nishi-Sugamo/西巢鴨 新板橋/Shin-Itabashi 板橋区役所前/Itabashikuyakushomae/板橋區役所前 板橋本町/Itabashihoncho 本蓮沼/Motohasunuma 志村坂上/Shimura-Sakaue 志村三丁目/Shimura-Sanchome 蓮根/Hasune 西台/Nishidai 高島平/Takashimadaira 新高島平/Shin-Takashimadaira 西高島平/Nishi-Takashimadaira
曙橋/Akebonobashi 小川町/Ogawamachi 岩本町/Iwamotocho 馬喰横山/Bakuro-Yokoyama/馬喰橫山 浜町/Hamacho/濱町 森下/Morishita 菊川/Kikukawa 西大島/Nishi-Ojima 大島/Ojima 東大島/Higashi-Ojima 船堀/Funabori 一之江/Ichinoe 瑞江/Mizue 篠崎/Shinozaki
都庁前/Tochomae/都廳前 新宿西口/Shinjuku-Nishiguchi 若松河田/Wakamatsu-Kawada 牛込柳町/Ushigome-Yanagicho 牛込神楽坂/Ushigome-Kagurazaka/牛込神樂坂 上野御徒町/Ueno-Okachimachi 新御徒町/Shin-Okachimachi 勝どき/Kachidoki/勝鬨 築地市場/Tsukijishijo 汐留/Shiodome 赤羽橋/Akabanebashi 国立競技場/Kokuritsu-Kyogijo/國立競技場 西新宿五丁目/Nishi-Shinjuku-Gochome 中井/Nakai 落合南長崎/Ochiai-Minami-Nagasaki 新江古田/Shin-Egota 練馬/Nerima 豊島園/Toshimaen/豐島園 練馬春日町/Nerima-Kasugacho 光が丘/Hikarigaoka/光丘
""")

line('ginza','e48a00','G',('銀座線','Ginza Line','銀座線'),
     '渋谷 表参道 外苑前 青山一丁目 赤坂見附 溜池山王 虎ノ門 新橋 銀座 京橋 日本橋 三越前 神田 末広町 上野広小路 上野 稲荷町 田原町 浅草',
     ('從澀谷到淺草可一路直達，途中可在上野轉乘 JR。','A direct ride from Shibuya to Asakusa, with a JR connection at Ueno.','渋谷から浅草へ乗り換えなし。上野ではJRに接続します。'),METRO)
line('marunouchi','dd243d','M',('丸之內線','Marunouchi Line','丸ノ内線'),
     '荻窪 南阿佐ヶ谷 新高円寺 東高円寺 新中野 中野坂上 西新宿 新宿 新宿三丁目 新宿御苑前 四谷三丁目 四ツ谷 赤坂見附 国会議事堂前 霞ヶ関 銀座 東京 大手町 淡路町 御茶ノ水 本郷三丁目 後楽園 茗荷谷 新大塚 池袋',
     ('東京站可直達銀座和新宿。往西搭乘時留意列車是開往荻窪或方南町。','Tokyo Station has direct trains to Ginza and Shinjuku. Westbound trains can be bound for Ogikubo or Honancho.','東京駅から銀座・新宿へ直通。西行きは荻窪行きと方南町行きがあります。'),METRO)
line('honancho','bb2334','Mb',('丸之內線方南町支線','Marunouchi Branch','丸ノ内線方南町支線'),
     '方南町 中野富士見町 中野新橋 中野坂上',
     ('在中野坂上接丸之內線，部分班次可直達新宿。','Connect to the main line at Nakano-Sakaue. Some trains run through to Shinjuku.','中野坂上で本線に接続します。新宿まで直通する列車もあります。'),METRO,codes='Mb03 Mb04 Mb05 M06')
line('hibiya','758393','H',('日比谷線','Hibiya Line','日比谷線'),
     '中目黒 恵比寿 広尾 六本木 神谷町 虎ノ門ヒルズ 霞ヶ関 日比谷 銀座 東銀座 築地 八丁堀 茅場町 人形町 小伝馬町 秋葉原 仲御徒町 上野 入谷 三ノ輪 南千住 北千住',
     ('從六本木到築地不必換車，在八丁堀可轉京葉線前往舞濱。','Ride directly from Roppongi to Tsukiji. Change at Hatchobori for the Keiyo Line to Maihama.','六本木から築地へ直通。八丁堀で舞浜方面の京葉線に乗り換えられます。'),METRO)
line('tozai','008eb8','T',('東西線','Tozai Line','東西線'),
     '中野 落合 高田馬場 早稲田 神楽坂 飯田橋 九段下 竹橋 大手町 日本橋 茅場町 門前仲町 木場 東陽町 南砂町 西葛西 葛西 浦安 南行徳 行徳 妙典 原木中山 西船橋',
     ('經大手町和日本橋往千葉方向，東陽町以東請確認快速列車的停靠站。','Via Otemachi and Nihombashi towards Chiba. Check Rapid stops east of Toyocho.','大手町・日本橋経由で千葉方面へ。東陽町から先は快速の停車駅をご確認ください。'),METRO)
line('chiyoda','00856c','C',('千代田線','Chiyoda Line','千代田線'),
     '代々木上原 代々木公園 明治神宮前 表参道 乃木坂 赤坂 国会議事堂前 霞ヶ関 日比谷 二重橋前 大手町 新御茶ノ水 湯島 根津 千駄木 西日暮里 町屋 北千住 綾瀬 北綾瀬',
     ('從表參道到大手町不必轉車。往北綾瀨的旅客請確認終點站。','Ride directly from Omote-Sando to Otemachi. Check the destination when heading to Kita-Ayase.','表参道から大手町へ直通。北綾瀬方面へは終着駅を確認してください。'),METRO)
line('yurakucho','a38947','Y',('有樂町線','Yurakucho Line','有楽町線'),
     '和光市 地下鉄成増 地下鉄赤塚 平和台 氷川台 小竹向原 千川 要町 池袋 東池袋 護国寺 江戸川橋 飯田橋 市ヶ谷 麹町 永田町 桜田門 有楽町 銀座一丁目 新富町 月島 豊洲 辰巳 新木場',
     ('從池袋到豐洲，在新木場可轉臨海線或 JR 京葉線。','From Ikebukuro through Toyosu. Change at Shin-Kiba for the Rinkai or JR Keiyo Line.','池袋から豊洲を経由し、新木場でりんかい線とJR京葉線に接続します。'),METRO)
line('hanzomon','855db2','Z',('半藏門線','Hanzomon Line','半蔵門線'),
     '渋谷 表参道 青山一丁目 永田町 半蔵門 九段下 神保町 大手町 三越前 水天宮前 清澄白河 住吉 錦糸町 押上',
     ('從澀谷直達押上，前往晴空塔可在此下車。','Take a direct train from Shibuya to Oshiage for Tokyo Skytree.','渋谷から東京スカイツリーの最寄り駅、押上まで直通します。'),METRO)
line('namboku','128077','N',('南北線','Namboku Line','南北線'),
     '目黒 白金台 白金高輪 麻布十番 六本木一丁目 溜池山王 永田町 四ツ谷 市ヶ谷 飯田橋 後楽園 東大前 本駒込 駒込 西ヶ原 王子 王子神谷 志茂 赤羽岩淵',
     ('從目黑往後樂園，白金高輪以南和都營三田線共用軌道。','From Meguro towards Korakuen. The tracks south of Shirokane-Takanawa are shared with the Mita Line.','目黒から後楽園方面へ。目黒〜白金高輪は三田線と線路を共用します。'),METRO)
line('fukutoshin','995938','F',('副都心線','Fukutoshin Line','副都心線'),
     '和光市 地下鉄成増 地下鉄赤塚 平和台 氷川台 小竹向原 千川 要町 池袋 雑司が谷 西早稲田 東新宿 新宿三丁目 北参道 明治神宮前 渋谷',
     ('串連池袋、新宿三丁目與澀谷，急行會通過部分車站。','Connects Ikebukuro, Shinjuku-Sanchome and Shibuya. Express trains skip some stops.','池袋・新宿三丁目・渋谷を結びます。急行は一部の駅を通過します。'),METRO)

line('asakusa','cf4c68','A',('都營淺草線','Toei Asakusa Line','都営浅草線'),
     '西馬込 馬込 中延 戸越 五反田 高輪台 泉岳寺 三田 大門 新橋 東銀座 宝町 日本橋 人形町 東日本橋 浅草橋 蔵前 浅草 本所吾妻橋 押上',
     ('部分班次經泉岳寺直通京急，前往羽田請確認車頭的目的地。','Some trains continue onto Keikyu at Sengakuji. Check the destination before boarding for Haneda.','泉岳寺から京急線に入る列車があります。羽田空港へは乗車前に行先をご確認ください。'),TOEI)
line('mita','1e70b4','I',('都營三田線','Toei Mita Line','都営三田線'),
     '目黒 白金台 白金高輪 三田 芝公園 御成門 内幸町 日比谷 大手町 神保町 水道橋 春日 白山 千石 巣鴨 西巣鴨 新板橋 板橋区役所前 板橋本町 本蓮沼 志村坂上 志村三丁目 蓮根 西台 高島平 新高島平 西高島平',
     ('日比谷和大手町之間可搭三田線。在巢鴨能轉乘山手線。','Ride between Hibiya and Otemachi. Change at Sugamo for the Yamanote Line.','日比谷と大手町を結び、巣鴨で山手線に接続します。'),TOEI)
line('shinjuku','64942a','S',('都營新宿線','Toei Shinjuku Line','都営新宿線'),
     '新宿 新宿三丁目 曙橋 市ヶ谷 九段下 神保町 小川町 岩本町 馬喰横山 浜町 森下 菊川 住吉 西大島 大島 東大島 船堀 一之江 瑞江 篠崎 本八幡',
     ('從新宿橫貫東京東部，在本八幡可轉 JR 總武線各站停車。','Cross eastern Tokyo from Shinjuku and connect to the JR Sobu local at Motoyawata.','新宿から東京東部を横断し、本八幡でJR総武線各駅停車に接続します。'),TOEI)
line('oedo','aa2364','E',('都營大江戶線','Toei Oedo Line','都営大江戸線'),
     '都庁前 新宿西口 東新宿 若松河田 牛込柳町 牛込神楽坂 飯田橋 春日 本郷三丁目 上野御徒町 新御徒町 蔵前 両国 森下 清澄白河 門前仲町 月島 勝どき 築地市場 汐留 大門 赤羽橋 麻布十番 六本木 青山一丁目 国立競技場 代々木 新宿 都庁前 西新宿五丁目 中野坂上 東中野 中井 落合南長崎 新江古田 練馬 豊島園 練馬春日町 光が丘',
     ('大江戶線不繞圈行駛。在都廳前留意往飯田橋、六本木或光丘的月台，部分方向需轉車。','Trains do not run in a continuous circle. At Tochomae check the signs for Iidabashi, Roppongi and Hikarigaoka. A change may be needed.','環状運転ではありません。都庁前で飯田橋・六本木・光が丘方面のホームをご確認ください。乗り換えが必要な場合があります。'),TOEI,
     codes='E28 '+' '.join(f'E{i:02d}' for i in range(1,39)))

WALKS = [('上野','京成上野'),('有楽町','日比谷'),('浜松町','大門'),
         ('御茶ノ水','新御茶ノ水'),('明治神宮前','原宿'),('東京','大手町'),
         ('御徒町','上野御徒町'),('上野広小路','上野御徒町'),('仲御徒町','上野御徒町'),
         ('上野広小路','御徒町'),('御徒町','仲御徒町'),('上野広小路','仲御徒町'),
         ('新宿','新宿西口'),('赤坂見附','永田町'),('国会議事堂前','溜池山王'),
         ('後楽園','春日'),('馬喰横山','東日本橋'),('秋葉原','岩本町'),('淡路町','小川町'),
         ('小川町','新御茶ノ水'),('淡路町','新御茶ノ水'),('銀座','銀座一丁目'),('築地','新富町'),
         ('羽田空港第1ターミナル','羽田空港第1・第2ターミナル'),('羽田空港第2ターミナル','羽田空港第1・第2ターミナル')]
# Default journeys for the shareable guides. Intermediate names mark changes of train.
GUIDED = {
    ('東京','鎌倉'):[('yokosuka',None)],
    ('東京','舞浜'):[('keiyo',None)],
    ('新宿','鎌倉'):[('shonan',None)],
    ('渋谷','横浜'):[('shonan',None)],
    ('羽田空港第3ターミナル','東京'):[('monorail','浜松町'),('yamanote',None)],
    ('成田空港','新宿'):[('nex',None)],
    ('空港第2ビル','上野'):[('skyliner','日暮里'),('yamanote',None)],
    ('新宿','浅草'):[('chuo','神田'),('ginza',None)],
    ('東京','京都'):[('shinkansen',None)],
    ('東京','新大阪'):[('shinkansen',None)],
    ('鎌倉','江ノ島'):[('enoden',None)],
    ('東京','江ノ島'):[('tokaido','藤沢'),('enoden',None)],
    ('東京','日暮里'):[('yamanote',None)],
    ('東京','新宿'):[('chuo',None)],
    ('京急蒲田','羽田空港第1・第2ターミナル'):[('haneda',None)],
    ('品川','立会川'):[('keikyu',None)],
    ('新木場','市川塩浜'):[('keiyo',None)],
    ('東京','品川'):[('tokaido',None)],
    ('稲村ヶ崎','江ノ島'):[('enoden',None)],
}
TRIPS=list(GUIDED)
