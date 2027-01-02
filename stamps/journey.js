// Station IDs and names from tools/live_stations.json. km is the distance to the next
// featured stop via the Coast Line, South Link and Eastern line (tools/live_lines.json).
// Strings are zh-Hant, en, ja. Shuffle choices for display, the first is the answer.
window.stampJourney = [
  {
    "id": "1000", "name": "臺北", "en": "Taipei", "km": 78.1,
    "line": ["縱貫線北段", "West Coast Line", "縦貫線北部"],
    "source": "https://tip.railway.gov.tw/tra-tip-web/tip/file/d58a343d-0838-4806-8d42-b568bff79032#page=4",
    "title": ["城市裡的宮殿", "A city palace", "街の中の宮殿"],
    "story": ["從站前廣場抬頭看，臺北車站的橘紅色大屋頂像一座宮殿。這裡每天有列車穿梭，為什麼看不見鐵軌？原來臺鐵和高鐵的月台都藏在地下！", "Look up from the plaza at Taipei Main Station. The sweeping roof looks like a palace roof. Where are the trains? Both the Taiwan Railway and high-speed rail platforms are underground!", "駅前広場から台北駅を見上げると、まるで宮殿のような大屋根。列車の姿が見えないのは、台鉄も高速鉄道もホームが地下にあるからです。"],
    "question": ["臺北車站的大屋頂像哪種建築？", "What does the roof of Taipei Main Station resemble?", "台北駅の大屋根は何に似ている？"],
    "choices": [["宮殿", "A palace", "宮殿"],
              ["燈塔", "A lighthouse", "灯台"],
              ["穀倉", "A granary", "穀倉"]]
  },
  {
    "id": "1210", "name": "新竹", "en": "Hsinchu", "km": 101.8,
    "line": ["縱貫線北段", "West Coast Line", "縦貫線北部"],
    "source": "https://romantichakka.hakka.gov.tw/zh-tw/attraction/Spot?a=928&id=2244",
    "title": ["戴頭盔的鐘樓", "A tower in a helmet", "かぶとをかぶった時計塔"],
    "story": ["新竹站這座老站房在 1913 年落成，鐘樓像戴著一頂頭盔。沿著斜屋頂找找探出頭的「老虎窗」，它們讓陽光和風一起進到站裡。", "Hsinchu’s 1913 station has a clock tower with a helmet-shaped roof. Look for little dormer windows poking out of the sloping roof. They let in sunlight and the city’s famous breeze.", "1913年に完成した新竹駅の時計塔は、かぶとをかぶったような形。斜めの屋根から顔を出す小窓が、駅に光と風を取り込みます。"],
    "question": ["新竹站屋頂的老虎窗有什麼用？", "What are the dormer windows for?", "新竹駅の屋根にある小窓の役割は？"],
    "choices": [["採光通風", "Light and air", "採光と通風"],
              ["懸掛站牌", "Hanging signs", "駅名標の設置"],
              ["收集雨水", "Collecting rain", "雨水の回収"]]
  },
  {
    "id": "2260", "name": "追分", "en": "Zhuifen", "km": 7.2,
    "line": ["海線", "Coast Line", "海岸線"],
    "source": "https://travel.taichung.gov.tw/zh-tw/attractions/intro/340",
    "title": ["一張祝福的車票", "A lucky ticket", "願いを込めた切符"],
    "story": ["海線上的追分站保留了老檜木站房。從這裡到成功站，兩個站名印在同一張車票上，就成了考生最愛的祝福「追分成功」！", "Look for the old cypress station at Zhuifen on the Coast Line. A ticket to Chenggong pairs the names to read “success in chasing points,” a wish for good exam results.", "海岸線の追分駅にはヒノキ造りの駅舎が残ります。成功駅までの切符に並ぶ「追分成功」は、点数アップを願う受験生のお守りです。"],
    "question": ["追分站的老站房用了哪種木材？", "Which wood was used to build Zhuifen Station?", "追分駅の駅舎に使われた木は？"],
    "choices": [["檜木", "Cypress", "ヒノキ"],
              ["相思木", "Acacia", "アカシア"],
              ["樟木", "Camphor", "クスノキ"]]
  },
  {
    "id": "3360", "name": "彰化", "en": "Changhua", "km": 80.9,
    "line": ["縱貫線南段", "West Coast Line", "縦貫線南部"],
    "source": "https://tourism.chcg.gov.tw/AttractionsContent.aspx?chk=e51a4fad-7be7-43fd-9a61-56939757426f&id=29&l=TW",
    "title": ["火車頭旅館", "Hotel for engines", "機関車の宿"],
    "story": ["彰化站旁有座 1922 年興建的扇形車庫。火車頭開上大轉盤，轉到對準自己的那一道鐵軌，就能進「房間」休息保養。", "Near Changhua Station, rails fan out into a roundhouse built in 1922. Imagine a locomotive rolling onto the turntable, spinning to line up with its track and checking into its own room for repairs.", "彰化駅のそばには1922年に建てられた扇形車庫があります。機関車は転車台に乗り、行きたい線路に向きを合わせて整備のための「部屋」に入ります。"],
    "question": ["火車頭靠什麼轉向，對準車庫？", "What turns the engine to face its bay?", "機関車の向きを変えるのは？"],
    "choices": [["轉盤", "A turntable", "転車台"],
              ["升降機", "A lift", "昇降機"],
              ["吊車", "A crane", "クレーン"]]
  },
  {
    "id": "4080", "name": "嘉義", "en": "Chiayi", "km": 61.4,
    "line": ["縱貫線南段", "West Coast Line", "縦貫線南部"],
    "source": "https://afrch.forest.gov.tw/0000081",
    "title": ["同一月台，兩種軌距", "Two track gauges", "二つの線路幅"],
    "story": ["嘉義站第一月台，一邊是臺鐵的 1,067 毫米軌距，一邊是阿里山林鐵的 762 毫米窄軌。想坐小火車上山，就往月台北側走。", "Two track gauges meet at Chiayi’s first platform. Taiwan Railway uses 1,067 mm and the Alishan Forest Railway just 762 mm. Look north along the platform for the mountain train.", "嘉義駅の第1ホームでは、台鉄の幅1,067ミリの線路と阿里山森林鉄道の幅762ミリの線路が並びます。山へ向かう列車はホームの北側から。"],
    "question": ["阿里山林鐵的軌距有多寬？", "How wide is the Alishan Forest Railway gauge?", "阿里山森林鉄道の線路幅は？"],
    "choices": [["762 毫米", "762 mm", "762 ミリ"],
              ["1,067 毫米", "1,067 mm", "1,067 ミリ"],
              ["1,435 毫米", "1,435 mm", "1,435 ミリ"]]
  },
  {
    "id": "4220", "name": "臺南", "en": "Tainan", "km": 46.7,
    "line": ["縱貫線南段", "West Coast Line", "縦貫線南部"],
    "source": "https://www.railway.gov.tw/tra-tip-web/tip/file/d8e7b68d-7972-4800-ab55-8824da118eca#page=62",
    "title": ["車站樓上的旅館", "The hotel upstairs", "駅の上のホテル"],
    "story": ["1936 年的臺南車站，一樓買票搭車，二樓就能住一晚。鐵道旅館早已歇業，老站房保留了下來。2026 年 10 月起，旅客改到新站的地下月台搭車。", "In 1936 you could buy a ticket downstairs at Tainan Station and stay at the hotel upstairs. The hotel closed long ago. The old station still stands, and trains have run underground since October 2026.", "1936年の台南駅では、1階で切符を買い、2階の鉄道ホテルに泊まることができました。ホテルはとうに閉館しましたが、旧駅舎は今も残り、2026年10月からは新駅の地下ホームで列車に乗ります。"],
    "question": ["臺南老站房的二樓，從前有什麼地方能讓旅客過夜？", "Where could travellers spend the night upstairs at the old station?", "台南の旧駅舎の2階で、旅人が泊まれた施設は？"],
    "choices": [["鐵道旅館", "Railway hotel", "鉄道ホテル"], ["站員宿舍", "Staff quarters", "駅員宿舎"], ["夜車候車室", "Night train waiting room", "夜行列車の待合室"]]
  },
  {
    "id": "4400", "name": "高雄", "en": "Kaohsiung", "km": 61.2,
    "line": ["屏東線", "Pingtung Line", "屏東線"],
    "source": "https://takao.kcg.gov.tw/article/3529",
    "title": ["車站裡的雲海", "A sky indoors", "駅の中の雲海"],
    "story": ["走進高雄站的下沉式廣場，抬頭看一朵朵白雲。這些雲是鋁板做的，天棚上還種了綠色植物，等於把一座花園放到旅客頭頂。", "Stand in the sunken plaza at Kaohsiung Station and look up. Those white clouds are made of aluminum. Above the canopy grows a garden over the heads of travelers.", "高雄駅の地下広場から見上げると、白い雲が浮かんでいます。その正体はアルミの板。大屋根の上には緑が広がり、旅人の頭上に庭園があるのです。"],
    "question": ["高雄站天花板上的白雲是什麼做的？", "What are the clouds on the ceiling made of?", "高雄駅の天井の白い雲は何でできている？"],
    "choices": [["鋁板", "Aluminum", "アルミ板"],
              ["棉花", "Cotton", "綿"],
              ["白瓷", "Porcelain", "白磁"]]
  },
  {
    "id": "5120", "name": "枋寮", "en": "Fangliao", "km": 74.8,
    "line": ["南迴線", "South Link", "南廻線"],
    "source": "https://www.taiwan.net.tw/m1.aspx?sNo=0042291&uid=106",
    "title": ["漁菓之鄉", "Fish and fruit", "魚と果物の町"],
    "story": ["枋寮站是屏東線的終點，也是南迴線的起點。找找大廳裡的蓮霧椅和廣場上躍出水面的雙魚，就知道這裡為什麼叫「漁菓之鄉」！", "The Pingtung Line ends at Fangliao, where the South Link Line begins. Look for wax apple seats in the hall and two leaping fish outside, a tribute to local farmers and fishers.", "屏東線の終点、枋寮駅は南廻線の起点でもあります。ロビーで果物のレンブをかたどった椅子を、広場で跳ねる2匹の魚のオブジェを探してみましょう。"],
    "question": ["枋寮站是哪條鐵路的起點？", "Which railway line starts at Fangliao?", "枋寮駅を起点とする路線は？"],
    "choices": [["南迴線", "South Link Line", "南廻線"],
              ["北迴線", "North Link Line", "北廻線"],
              ["屏東線", "Pingtung Line", "屏東線"]]
  },
  {
    "id": "5220", "name": "太麻里", "en": "Taimali", "km": 23.3,
    "line": ["南迴線", "South Link", "南廻線"],
    "source": "https://www.taiwan.net.tw/m1.aspx?id=A12-00495&sNo=0001016",
    "title": ["追一場日出", "Chasing dawn", "朝日を追って"],
    "story": ["從太麻里站前廣場望出去，曙光大道直指太平洋。千禧年元旦，人們在海邊開音樂會迎接日出，如今這裡是曙光園區。", "Shuguang Boulevard stretches toward the Pacific from Taimali Station. A seaside concert welcomed the first sunrise of 2000 at what is now Taimali Dawn Park.", "太麻里駅前からは曙光大道が太平洋へまっすぐ延びています。今の曙光園区では、2000年の初日の出を海辺のコンサートで迎えました。"],
    "question": ["千禧年元旦，海邊辦了什麼活動？", "What welcomed the first sunrise of 2000?", "2000年の初日の出を迎えた催しは？"],
    "choices": [["音樂會", "A concert", "コンサート"],
              ["帆船賽", "A regatta", "ヨットレース"],
              ["燈籠遊行", "A lantern parade", "ちょうちん行列"]]
  },
  {
    "id": "6000", "name": "臺東", "en": "Taitung", "km": 30.0,
    "line": ["花東線", "Taitung Line", "花東線"],
    "source": "https://ihc.cip.gov.tw/EJournal/EJournalCat/704",
    "title": ["挖土機挖出的三千年", "3,000 years beneath the station", "工事現場に眠る三千年"],
    "story": ["1980 年，臺東新站整地時，挖土機挖出了約三千年前的石板棺、玉器和陶器。考古隊趕到卑南遺址，和時間賽跑，記錄古人留下的線索。", "In 1980, an excavator clearing land for Taitung’s new station uncovered stone coffins, jade and pottery some 3,000 years old. Archaeologists raced to record the finds at the Peinan Site.", "1980年、台東の新駅の工事で、今から約3千年前の石の棺や玉器、土器が見つかりました。卑南遺跡に駆けつけた考古学者たちは、大急ぎで記録を取りました。"],
    "question": ["誰趕來記錄臺東新站工地出土的文物？", "Who rushed to record the finds at the station site?", "新駅の工事で出土した品を記録しに来たのは？"],
    "choices": [["考古學家", "Archaeologists", "考古学者"], ["古生物學家", "Paleontologists", "古生物学者"], ["地質學家", "Geologists", "地質学者"]]
  },
  {
    "id": "6050", "name": "關山", "en": "Guanshan", "km": 12.2,
    "line": ["臺東線", "Taitung Line", "台東線"],
    "source": "https://www.guanshan.gov.tw/tour/tour4",
    "title": ["會轉彎的屋頂", "A roof with a bend", "途中で折れる屋根"],
    "story": ["從關山站走約一百公尺，還有一座叫「里壠驛」的老車站。它的屋頂像北美洲的穀倉，從屋脊往下畫，斜線走到一半還會轉彎！", "About 100 metres from Guanshan Station stands its predecessor, Lilong. Trace its barn roof down from the peak. The slope changes halfway!", "関山駅から約100メートル先に旧駅舎「里壠駅」があります。北米の納屋に似た屋根を上からたどると、途中で傾きが変わります。"],
    "question": ["關山舊站的屋頂像什麼？", "What does the roof of old Guanshan Station resemble?", "関山の旧駅舎の屋根は何に似ている？"],
    "choices": [["穀倉", "A barn", "穀物の倉庫"], ["燈塔", "A lighthouse", "灯台"], ["涼亭的圓頂", "A domed pavilion", "丸屋根のあずまや"]]
  },
  {
    "id": "6070", "name": "池上", "en": "Chishang", "km": 108.7,
    "line": ["花東線", "Taitung Line", "花東線"],
    "source": "https://web.nstc.gov.tw/pstrain/2020/ikegami.html",
    "title": ["飯包的故鄉", "Home of the bento", "駅弁のふるさと"],
    "story": ["池上飯包從火車站飄香，連站房都像一座裝滿稻米的穀倉。買個飯包當旅伴，候車時再抬頭看看大廳裡的木造圓拱。", "Chishang’s famous bento was born at this station, which resembles a rice granary. Pick up a bento for the ride, then look up at the wooden arches in the hall.", "池上弁当が生まれた駅には、米を蓄える穀倉をかたどった駅舎があります。旅のお供に駅弁を買ったら、待合ホールの木のアーチを見上げてみてください。"],
    "question": ["池上站的外觀像哪種建築？", "What does Chishang Station look like?", "池上駅の駅舎は何がモチーフ？"],
    "choices": [["穀倉", "A granary", "穀倉"],
              ["茶廠", "A tea factory", "製茶工場"],
              ["糖廠", "A sugar mill", "製糖工場"]]
  },
  {
    "id": "7000", "name": "花蓮", "en": "Hualien", "km": 98.4,
    "line": ["北迴線", "North Link", "北廻線"],
    "source": "https://www.hlcc.gov.tw/upfile/20181004164706-121.pdf#page=1",
    "title": ["傘下看山", "Under the canopies", "大傘越しの山並み"],
    "story": ["花蓮站把候車空間延伸到廣場，十座迎賓大傘替旅人遮陽擋雨。天氣晴朗時，試著把傘緣和遠方的中央山脈一起拍進照片。", "Ten giant umbrellas shelter passengers waiting outside Hualien Station. On a clear day, try framing the Central Mountain Range between the edges of the canopies.", "花蓮駅では広場まで待合スペースが広がり、10本の大傘が旅人を日差しや雨から守ります。晴れたら傘の縁と中央山脈を一枚の写真に収めてみましょう。"],
    "question": ["花蓮站廣場有幾座迎賓大傘？", "How many giant umbrellas welcome travelers?", "花蓮駅の広場で旅人を迎える大傘は何本？"],
    "choices": [["十座", "Ten", "10本"],
              ["六座", "Six", "6本"],
              ["十二座", "Twelve", "12本"]]
  },
  {
    "id": "7190", "name": "宜蘭", "en": "Yilan", "km": 39.3,
    "line": ["宜蘭線", "Yilan Line", "宜蘭線"],
    "source": "https://travel.yilan.gov.tw/zh-tw/attraction/232/",
    "title": ["空中的列車", "A flying train", "空飛ぶ列車"],
    "story": ["宜蘭站對面的丟丟噹森林公園裡，抬頭就能找到懸在空中的綠色列車。再往車站南側走，昔日鐵路宿舍區變成了幾米廣場。", "Look up in the park opposite Yilan Station to find a green train suspended in midair. South of the station, Jimmy Square stands on the site of the former railway staff quarters.", "宜蘭駅の向かいにある丟丟噹森林公園で見上げると、緑の列車が宙に浮いています。駅の南にある鉄道宿舎の跡地は、今では幾米広場です。"],
    "question": ["幾米廣場以前是什麼地方？", "What used to stand at Jimmy Square?", "幾米広場の場所に以前あったのは？"],
    "choices": [["鐵路宿舍", "Railway housing", "鉄道宿舎"],
              ["機車庫", "An engine shed", "機関庫"],
              ["貨運月台", "A freight platform", "貨物ホーム"]]
  },
  {
    "id": "7290", "name": "福隆", "en": "Fulong", "km": 18.5,
    "line": ["宜蘭線", "Yilan Line", "宜蘭線"],
    "source": "https://fishery.ntpc.gov.tw/upload/ckfinder/files/29-05.pdf#page=7",
    "title": ["趁火車停靠，買一盒便當", "Lunch at a train stop", "停車中に買う駅弁"],
    "story": ["從前火車一停靠福隆，小販就在月台上叫賣便當。如今站前好幾家店都賣福隆便當，掀開盒蓋，白飯上常有滷肉、香腸和酸菜。", "When trains stopped at Fulong, vendors called out from the platform selling boxed lunches. Several shops outside the station still make Fulong bentos, often with braised pork, sausage and pickled greens over rice.", "かつて列車が福隆駅に着くと、ホームに駅弁の売り声が響きました。今も駅前の何軒ものお店で福隆弁当を売っています。ご飯の上に豚の煮込みやソーセージ、青菜の漬物がのるのが定番です。"],
    "question": ["早年火車停靠福隆時，小販在哪裡向車上旅客賣便當？", "Where did vendors stand to sell bentos to passengers when trains stopped at Fulong?", "昔、福隆駅で列車が止まると、売り子はどこから乗客に駅弁を売った？"],
    "choices": [["月台上", "On the platform", "ホーム"], ["售票窗口", "At the ticket window", "きっぷ売り場"], ["站前廣場", "In the station plaza", "駅前広場"]]
  },
  {
    "id": "7350", "name": "猴硐", "en": "Houtong", "km": 38.1,
    "line": ["宜蘭線", "Yilan Line", "宜蘭線"],
    "source": "https://newtaipei.travel/zh-tw/attractions/detail/112430",
    "title": ["貓橋探險", "Paws on the bridge", "猫橋の探検"],
    "story": ["從猴硐站走向貓村，會經過一座融入煤礦隧道意象的貓橋。沿著橋裡的貓腳印找找看，設計師還為四腳旅客留了專屬跳臺。", "The Cat Bridge from Houtong Station to Cat Village draws on local mining tunnels. Follow the paw prints inside to spot the jumping platforms built for four-legged travelers.", "猴硐駅から猫村へ続く猫橋は、地元の炭鉱の坑道をイメージした橋です。橋の中の足跡をたどって、猫専用のジャンプ台を探してみましょう。"],
    "question": ["貓橋特地為貓咪設計了什麼？", "What did the bridge designers add for cats?", "猫橋で猫のために作られたものは？"],
    "choices": [["跳臺", "Jumping platforms", "ジャンプ台"],
              ["飲水池", "Drinking pools", "水飲み場"],
              ["吊床", "Hammocks", "ハンモック"]]
  }
];
