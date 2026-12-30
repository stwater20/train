/* tour.js — 觀光模式：自動駕駛、沿線景點解說、左右看風景、2 倍速，不計分 */
'use strict';

/* 第五欄可指定電影模式的取景里程與鏡位。第一欄仍用於觀光解說及玩家已收藏的照片。 */
const nihonbashiView=[765,'L',L('日本橋川與竜閑櫻橋','Ryukan Sakura Bridge','日本橋川と竜閑さくら橋'),
  L('穿過首都高速下方時，往左看日本橋川上的白色步道橋。','Look left under the expressway for the white footbridge over the Nihonbashi River.','首都高の下をくぐると、左手に日本橋川を渡る白い歩道橋が見えます。'),
  {at:748,mode:2}];
const TOUR_POI={
  hualien:[
    [200,'R',L('中央山脈','Central Mountain Range','中央山脈'),L('右手邊是台灣的屋脊，3,000 公尺以上的高山連綿不斷。','On your right is the spine of Taiwan, peak after peak over 3,000 m.','右手は台湾の背骨。3,000 m 級の山々が連なります。')],
    [3780,'R',L('吉安鄉','Ji’an','吉安郷'),L('吉安車站西北方的慶修院，留有日治時期的木造佛堂。','Qingxiu Temple lies northwest of Ji’an Station.','吉安駅の北西には、日本統治時代の木造仏堂が残る慶修院があります。')],
    [7400,'L',L('海岸山脈','Coastal Mountain Range','海岸山脈'),L('左邊較低的山脈另一側就是太平洋，花東縱谷就夾在兩座山脈之間。','Beyond the lower range on your left lies the Pacific; the East Rift Valley runs between the two ranges.','左の低い山並みの向こうは太平洋。花東縦谷は二つの山脈に挟まれています。')],
    [9620,'F',L('木瓜溪','Mugua River','木瓜渓'),L('從吉安往志學，列車跨過木瓜溪的寬闊河床。','The line crosses the wide Mugua riverbed on the way to Zhixue.','吉安から志学に向かう途中、木瓜渓の広い河原を渡ります。')],
    [12750,'L',L('東華大學方向','Towards Dong Hwa University','東華大学方面'),L('東華大學在志學站東側，從車站還要往東走一段路。','The university campus is east of Zhixue Station.','東華大学のキャンパスは志学駅から東に進んだ所にあります。')],
    [16200,'R',L('鯉魚潭方向','Towards Liyu Lake','鯉魚潭方面'),L('壽豐往西是鯉魚潭，花蓮最大的內陸湖。','West of Shoufeng is Liyu Lake, Hualien’s largest inland lake.','寿豊の西には花蓮最大の湖、鯉魚潭があります。')],
  ],
  pingxi:[
    [780,'R',L('三貂嶺瀑布群','Sandiaoling waterfalls','三貂嶺の滝めぐり'),L('步道從這附近上山，沿線有合谷、摩天和枇杷洞三座瀑布。','The trail climbs from near here past the Hegu, Motian and Pipa Cave falls.','この付近から合谷・摩天・枇杷洞の三つの滝を巡る遊歩道が延びています。')],
    [2300,'F',L('隧道與鐵橋','Tunnel and bridge','トンネルと鉄橋'),L('列車過橋後馬上鑽進隧道。這一段彎道最急，圖資量到的半徑約 81 公尺。','The line crosses a bridge straight into a tunnel. The tightest bend here measures about 81 m in radius on the map data.','橋を渡るとすぐトンネル。この先が最も急なカーブで、地図データ上の半径は約81 mです。')],
    [4740,'R',L('十分瀑布','Shifen Waterfall','十分瀑布'),L('基隆河在右側岩層落下，形成寬闊的簾幕式瀑布。','On the right the Keelung River drops over a rock ledge in a broad curtain.','右手では基隆河が岩棚を越え、幅広いカーテン状の滝になっています。')],
    [4920,'L',L('觀瀑吊橋','Guanpu Suspension Bridge','観瀑吊橋'),L('看左邊，吊橋和我們的鐵橋並排跨過河谷。','On the left, the footbridge crosses the valley alongside our train.','左側には鉄橋と並んで谷を渡る吊り橋が見えます。')],
    [5010,'R',L('眼鏡洞瀑布','Yanjing Cave Waterfall','眼鏡洞瀑布'),L('瀑布後方有兩個並排的岩洞，看起來像一副眼鏡。','Two hollows side by side behind the falls look like a pair of glasses.','滝の裏に並ぶ二つのくぼみが眼鏡のように見えます。')],
    [5870,'F',L('十分老街','Shifen Old Street','十分老街'),L('鐵軌從兩排店家中間穿過。遊客常在這裡放天燈，列車進站前要慢行並鳴笛。','The track runs between two rows of shops where visitors release sky lanterns. Trains slow down and sound the horn.','線路は商店の間を通り抜けます。天灯を上げる観光客が多く、列車は警笛を鳴らして徐行します。')],
    [6270,'L',L('靜安吊橋','Jing’an Suspension Bridge','静安吊橋'),L('十分車站旁的人行吊橋，早年用來運煤。','This footbridge beside Shifen Station once carried coal.','十分駅のそばの歩行者用吊橋。かつては石炭を運んでいました。')],
    [9980,'L',L('嶺腳瀑布','Lingjiao Waterfall','嶺脚瀑布'),L('溪水在嶺腳站附近從岩壁落下，下方有一座深潭。','The stream falls over a cliff near Lingjiao Station into a deep pool.','嶺脚駅の近くで渓流が岩壁を落ち、深い滝つぼをつくっています。')],
    [11290,'F',L('三坑溪橋','Sankeng Creek Bridge','三坑渓橋'),L('鐵橋從平溪老街上方跨過，橋下就是通往老街的路。','The bridge passes above Pingxi Old Street and the lane that leads into it.','鉄橋は平渓老街の上をまたぎ、下には老街へ続く道が通っています。')],
    [12850,'R',L('石底大斜坑','Shidi inclined shaft','石底大斜坑'),L('菁桐站上方留有石底煤礦的坑口和選煤場遺跡。平溪線當初就是為了運煤而建。','Above Jingtong Station are the remains of the Shidi mine and its coal-washing plant. The line was built to carry this coal.','菁桐駅の上には石底炭鉱の坑口や選炭場の跡が残ります。平渓線は石炭輸送のために建設されました。')],
  ],
  alishan:[
    [300,'R',L('檜木森林','Cypress forest','ヒノキの森'),L('阿里山的紅檜、扁柏林，日治時期就是靠這條鐵路運下山。','Alishan’s red cypress and hinoki forests were once hauled down the mountain by this railway.','阿里山のベニヒとヒノキ。かつてはこの鉄道で山から運ばれました。')],
    [700,'L',L('沼平','Zhaoping','沼平'),L('列車經過沼平，接著沿山坡往對高岳爬升。','The train passes Zhaoping before climbing to Duigaoyue.','沼平を通過し、山腹を対高岳へと登ります。')],
    [1500,'R',L('急彎與陡坡','Sharp curves and steep grades','急カーブと急勾配'),L('762 mm 窄軌，最陡 62‰，彎道時輪緣會發出尖叫聲。','762 mm narrow gauge with grades up to 62‰ — listen for the flanges squealing on the curves.','762 mm の狭軌、最急 62‰。カーブではフランジがきしみます。')],
    [2500,'L',L('對高岳','Duigaoyue','対高岳'),L('從對高岳繼續爬坡，下一站就是祝山。','The climb continues to the next stop, Zhushan.','対高岳を出ると、次は終点の祝山です。')],
    [3100,'F',L('玉山','Yushan (Jade Mountain)','玉山'),L('在祝山看日出，天氣晴朗時還能遠眺玉山群峰。','On clear mornings the Yushan peaks are visible from the Zhushan sunrise lookout.','晴れた朝は祝山の展望台から玉山の峰々を望めます。')],
    [3500,'F',L('祝山觀日平台','Zhushan sunrise viewpoint','祝山の展望台'),L('全台海拔最高的車站，清晨在這裡看雲海日出。','Taiwan’s highest station — watch the sun rise over a sea of clouds.','台湾最高所の駅。早朝は雲海のご来光が見られます。')],
  ],
  enoden:[
    [580,'L',L('相模灣','Sagami Bay','相模湾'),L('左手邊一整片都是相模灣，常看到衝浪的人。','Sagami Bay fills the view on your left, often dotted with surfers.','左手一面に相模湾。サーファーの姿もよく見られます。')],
    [1500,'F',L('江之島與富士山','Enoshima and Mt Fuji','江の島と富士山'),L('天氣好時，前方左邊是江之島、右邊遠方是富士山。','On a clear day, Enoshima is ahead on the left and Mt Fuji far off to the right.','晴れていれば前方左に江の島、右の遠くに富士山。')],
    [1594,'R',L('峰之原信號場','Minegahara passing loop','峰ヶ原信号場'),L('單線在這段海岸分成兩股，往鎌倉的電車在山側交會。','The single track splits by the beach. Look inland for the Kamakura train.','海沿いの単線が二つに分かれ、山側の線路で鎌倉行きとすれ違います。')],
    [1880,'F',L('鎌倉高校前平交道','Kamakura-Kōkōmae crossing','鎌倉高校前の踏切'),L('《灌籃高手》片頭裡的平交道，總是有人在這裡拍照。','The crossing from the opening of “Slam Dunk” — there are always people taking photos.','「SLAM DUNK」のオープニングの踏切。いつも撮影する人がいます。')],
    [2400,'L',L('國道 134 號','Route 134','国道134号'),L('江之電緊貼著沿海的 134 號國道，另一邊就是海灘。','The Enoden hugs coastal Route 134, with the beach on the other side.','江ノ電は海沿いの国道134号に寄り添って走ります。')],
    [2980,'R',L('腰越的短月台','Koshigoe’s short platform','腰越の短いホーム'),L('月台只容得下三輛車，往藤澤的四輛編成在此只開前面三輛的車門。','The platform fits three cars. On four-car trains for Fujisawa, the rear car stays closed.','ホームは3両分です。藤沢行きの4両編成では最後尾のドアが開きません。')],
    [3150,'F',L('腰越的路面區間','Street running at Koshigoe','腰越の併用軌道'),L('電車和汽車共用道路，兩邊就是商店和住家。','The train shares the street with cars, between shops and houses.','電車と車が道路を共用。両側は商店や民家です。')],
  ],
  tamsui:[
    [600,'R',L('大屯山','Mt Datun','大屯山'),L('右手邊是陽明山國家公園的大屯山群。','On your right are the Datun peaks of Yangmingshan National Park.','右手は陽明山国家公園の大屯山群。')],
    [2300,'L',L('關渡宮與關渡平原','Guandu Temple and plain','関渡宮と関渡平原'),L('河邊的關渡宮是北台灣歷史悠久的媽祖廟，旁邊是關渡自然公園濕地。','Guandu Temple by the river is one of northern Taiwan’s oldest Mazu temples, beside the Guandu Nature Park wetlands.','川沿いの関渡宮は北台湾屈指の古い媽祖廟。隣は関渡自然公園の湿地です。')],
    [3090,'L',L('關渡大橋','Guandu Bridge','関渡大橋'),L('左邊紅色的拱橋橫跨淡水河。','The red arch bridge on your left spans the Tamsui River.','左手の赤いアーチ橋が淡水河をまたぎます。')],
    [3600,'L',L('觀音山','Mt Guanyin','観音山'),L('河對岸的觀音山，遠看像側躺的觀音。','Across the river, Mt Guanyin is said to look like Guanyin lying on her side.','対岸の観音山は、横たわる観音様に見えると言われます。')],
    [4400,'L',L('紅樹林','Mangroves','マングローブ'),L('淡水河口的水筆仔紅樹林自然保留區。','The Kandelia mangrove reserve at the mouth of the Tamsui River.','淡水河口のマングローブ自然保留区。')],
  ],
  airport:[
    [260,'L',L('林口長庚醫院','Linkou Chang Gung Hospital','林口長庚病院'),L('林口台地上最大的醫學中心，直達車也會停這站。','The largest medical centre on the Linkou plateau — express trains stop here too.','林口台地最大の医療センター。直達車も停車します。')],
    [600,'R',L('國道一號','National Freeway 1','国道1号'),L('右手邊並行的是中山高速公路。','Running alongside on your right is the Sun Yat-sen Freeway.','右手に並走するのは中山高速道路。')],
    [1170,'R',L('三井 OUTLET PARK 林口','Mitsui Outlet Park Linkou','三井アウトレットパーク林口'),L('林口站旁的大型購物中心。','A big shopping centre right by Linkou station.','林口駅すぐ横の大型ショッピングモール。')],
    [1900,'F',L('林口台地下坡','Down the Linkou plateau','林口台地の下り坂'),L('從台地一路往下，最陡約 40‰；天氣好時左前方看得到桃園平原。','The line drops off the plateau at up to 40‰; on a clear day the Taoyuan plain opens up ahead left.','台地から一気に下ります（最急約 40‰）。晴れた日は左前方に桃園平野。')],
    [3300,'L',L('桃園的埤塘','Taoyuan’s ponds','桃園のため池'),L('平原上一塊塊的水面是灌溉用的埤塘，桃園因此被稱為「千塘之鄉」。','The patches of water across the plain are irrigation ponds — Taoyuan is the “land of a thousand ponds”.','平野に点在する水面は灌漑用のため池。桃園は「千の溜め池の郷」と呼ばれます。')],
    [4330,'L',L('桃園國際機場','Taoyuan International Airport','桃園国際空港'),L('即將進入機場地下段，留意窗外進場的飛機。','Look for arriving planes before the track descends into the airport tunnel.','空港の地下区間に入る前に、着陸する飛行機を探してみましょう。')],
    [4580,'F',L('進入地下','Going underground','地下へ'),L('列車鑽進隧道，第一航廈站就在航廈正下方。','The train dives into the tunnel — Terminal 1 station is right under the terminal.','トンネルに入ります。第一ターミナル駅はターミナルの真下です。')],
  ],
  yamanote:[
    nihonbashiView,
    [1560,'L',L('秋葉原電器街','Akihabara','秋葉原電気街'),L('左手招牌漸漸密集，前面是總武線的跨線橋。','Look left for the Electric Town signs and ahead for the Sobu crossing.','左手に電気街の看板、正面に総武線の高架が見えます。')],
    [3070,'L',L('阿美橫丁','Ameyoko','アメ横'),L('御徒町往上野的左側，先留意屋頂上的紅色招牌，再看玻璃帷幕裡的街景。','Look left for the red rooftop sign, then the streets reflected in the glass.','上野に向かって左手、屋上の赤い看板の先に街並みを映すガラス張りのビルが見えます。'),{at:3120,mode:1}],
    [4080,'L',L('上野公園','Ueno Park','上野公園'),L('車窗外的商店街換成了上野的綠蔭。','The shops give way to the tree canopy of Ueno.','商店街を抜けると、上野の森が顔を出します。')]
  ],
  chuo:[
    nihonbashiView,
    [1850,'F',L('神田彎道','Kanda curve','神田のカーブ'),L('快速在這裡轉往西邊，離開山手線。','The Rapid swings west away from the Yamanote tracks.','ここで山手線から離れ、西へ向かいます。')],
    [2610,'R',L('御茶之水','Ochanomizu','御茶ノ水'),L('右側水面是神田川。','The Kanda River runs beside the right-hand windows.','右手の水面は神田川です。')],
    [5320,'R',L('市谷外濠釣魚池','Ichigaya fishing ponds','市ヶ谷の釣り堀'),L('往四谷的路上，右側是江戶城外濠。水面上排著一列列釣魚棧道。','On the right, narrow fishing platforms stretch across the outer moat of Edo Castle.','四ツ谷に向かう右手、江戸城の外濠に釣り堀の桟橋が並びます。'),{at:5484,mode:3}],
    [9580,'F',L('新宿','Shinjuku','新宿'),L('路線轉向北方，高樓從前方浮現。','The rails turn north into the Shinjuku skyline.','線路は北へ向きを変え、新宿のビル街が近づきます。')]
  ],
  keiyo:[
    [965,'R',L('荒川','Arakawa River','荒川'),L('跨越荒川河口，右邊就是東京灣。','Crossing the mouth of the Arakawa, with Tokyo Bay on your right.','荒川の河口を渡ります。右手は東京湾。')],
    [1600,'R',L('葛西臨海公園摩天輪','Kasai Rinkai Park Ferris wheel','葛西臨海公園の大観覧車'),L('日本最大級的摩天輪之一，晚上會點燈。','One of Japan’s biggest Ferris wheels, lit up at night.','日本最大級の観覧車。夜はライトアップされます。')],
    [2440,'F',L('舊江戶川','Old Edo River','旧江戸川'),L('過了舊江戶川就進入千葉縣浦安市。','Across the Old Edo River you enter Urayasu in Chiba.','旧江戸川を渡ると千葉県浦安市。')],
    [2800,'R',L('舞濱的度假區','The Maihama resort','舞浜のリゾート'),L('舞濱一帶是主題樂園與度假飯店。','Maihama is home to theme parks and resort hotels.','舞浜一帯はテーマパークとリゾートホテル。')],
    [4200,'R',L('新浦安雙塔','Shin-Urayasu twin towers','新浦安のツインタワー'),L('從右窗看新浦安站旁的雙塔，陽台在外牆排成白色方格。','Look right for the white balcony grids on the twin towers beside Shin-Urayasu Station.','右手の新浦安駅前には、白いバルコニーが格子状に並ぶ二棟のタワーが見えます。'),{at:4132,mode:3}],
  ],
  haneda:[
    [480,'F',L('蒲田高架','Kamata viaduct','蒲田の高架'),L('列車離開本線，沿高架轉向糀谷。','The airport branch curves toward Kōjiya.','本線から分かれ、高架を糀谷へと進みます。')],
    [1840,'F',L('大鳥居','Ōtorii','大鳥居'),L('大鳥居站位在地下，過站後會再回到地面。','The line resurfaces beyond underground Ōtorii.','地下の大鳥居駅を出ると、再び地上へ。')],
    [2580,'L',L('穴守稻荷站前鳥居','Anamori-inari torii','穴守稲荷駅前の鳥居'),L('離開穴守稻荷站，從左窗找找平交道旁商店街的紅色鳥居。','As we leave Anamori-inari, look left for the red gate over the shopping street by the crossing.','穴守稲荷駅を出てすぐ、左手の踏切の先に商店街の赤い鳥居が見えます。'),{at:2629,mode:2}],
    [3410,'F',L('天空橋','Tenkūbashi','天空橋'),L('在這裡可以轉乘東京單軌電車。','Change here for the Tokyo Monorail.','東京モノレールへの乗換駅です。')],
    [4650,'F',L('羽田機場','Haneda Airport','羽田空港'),L('先停第三航廈，再到第一、第二航廈共用的終點站。','Terminal 3 comes first. Terminals 1 and 2 share the final stop.','第3ターミナルの次は、第1・第2ターミナルです。')],
  ],
  thsr:[
    [140,'L',L('台北地下段','Beneath Taipei','台北地下区間'),L('穿過台北盆地，南港、台北和板橋都在地下。','Nangang, Taipei and Banqiao are all underground.','南港、台北、板橋は地下駅です。')],
    [38800,'R',L('桃園台地','Taoyuan Plateau','桃園台地'),L('在農田之間找找反光的埤塘。','Look for ponds between fields.','田畑に点在するため池を探しましょう。')],
    [98000,'L',L('苗栗丘陵','Miaoli Hills','苗栗の丘陵'),L('西部平原在這一帶收窄，路線穿過丘陵。','The coastal plain narrows as we pass through the hills.','平野が狭まり丘陵地帯を抜けます。')],
    [219000,'R',L('雲林虎尾','Huwei, Yunlin','雲林・虎尾'),L('沿著高架向南，窗外是田埂分隔的田地。','Look across the patchwork of fields from the viaduct.','高架の下には田園が広がります。')],
    [272000,'L',L('嘉南平原','Chianan Plain','嘉南平原'),L('高鐵沿嘉南平原南下，遠處是山麓。','The tracks run south across the plain with hills in the distance.','遠くに山並みを眺めながら平野を南下します。')],
    [344000,'R',L('高雄左營','Zuoying, Kaohsiung','高雄・左営'),L('左營是這趟旅程的終點。','Our journey ends at Zuoying.','まもなく終点の左営です。')]
  ],
  shinkansen:[
    [840,'F',L('有樂町','Yūrakuchō','有楽町'),L('新幹線駛過有樂町一帶，這裡只有在來線停靠。','Local trains serve Yūrakuchō as we pass through.','在来線が停車する有楽町付近を通過します。')],
    [3120,'F',L('濱松町','Hamamatsuchō','浜松町'),L('濱松町是東京單軌電車前往羽田機場的起點。','The Tokyo Monorail departs here for Haneda.','羽田空港へ向かう東京モノレールの始発駅です。')],
    [5960,'R',L('高輪 Gateway 站','Takanawa Gateway Station','高輪ゲートウェイ駅'),L('快到品川了。右側玻璃車站的白色屋頂，看起來像一層層摺紙。','Approaching Shinagawa, look right for a glass station with a white roof folded like origami.','品川の手前、右手に見えるガラス張りの駅には折り紙のような白い屋根がかかっています。'),{at:5740,mode:3}],
  ],
  keikyu:[
    [300,'R',L('八ツ山橋','Yatsuyama Bridge','八ツ山橋'),L('鋼樑橋下是 JR 的一大片軌道，也是東海道的起點附近。','Beneath the steel bridge lies a sea of JR tracks, near the start of the old Tōkaidō.','鉄橋の下は JR の線路群。旧東海道の起点近くです。')],
    [650,'L',L('品川宿','Shinagawa-juku','品川宿'),L('東海道第一個宿場，北品川一帶還留著老街的氣氛。','The first post town on the Tōkaidō — Kita-shinagawa still has an old-street feel.','東海道の最初の宿場。北品川には今も旧街道の雰囲気が残ります。')],
    [1170,'R',L('品川神社','Shinagawa Shrine','品川神社'),L('新馬場旁的神社，有石造鳥居和長長的石階。','A shrine by Shimbamba with a stone torii and a long flight of steps.','新馬場のそばの神社。石の鳥居と長い石段があります。')],
    [1440,'L',L('目黑川鎮守橋','Chinju Bridge','目黒川の鎮守橋'),L('新馬場出站後，往左看目黑川上那座紅色小橋。','Just past Shimbamba, look left for a small red bridge over the Meguro River.','新馬場を出たら、左手の目黒川に架かる赤い橋を探してみてください。'),{at:1433,mode:2}],
    [2800,'L',L('鮫洲的待避','Overtake at Samezu','鮫洲の待避'),L('普通車在這裡等紅色快特從旁邊呼嘯而過。','Locals wait here while red limited expresses roar past.','普通列車はここで赤い快特の通過を待ちます。')],
    [3530,'R',L('濱川砲台遺址','Hamagawa Battery','浜川砲台跡'),L('幕末為了防禦黑船而建的砲台，現在有大砲複製品。','A battery built to face Perry’s Black Ships, now with a replica cannon.','黒船に備えて築かれた砲台。大砲のレプリカがあります。')],
  ],
};

if(ROUTE.extended){
  if(ROUTE.key==='hualien')TOUR_POI.hualien.push([18800,'R',L('豐田田野','Fengtian fields','豊田の田園'),L('壽豐以南，田野一路延伸到豐田站。','South of Shoufeng, the fields stretch towards Fengtian.','寿豊から豊田まで田園が広がります。')]);
  else TOUR_POI.yamanote.push([6940,'R',L('田端站場','Tabata rail yard','田端の車両基地'),L('山手線在田端轉向駒込。','The line turns toward Komagome at Tabata.','田端から駒込方面へカーブします。')]);
}
if(ROUTE.journey){
  const t=ROUTE.journey;
  TOUR_POI[ROUTE.key]=t.chain==='yilan'||t.chain==='north'?yilanViews(t.id):[[Math.min(350,END*.21),ROUTE.coast?'R':'F',ROUTE.name,L(...t.desc)]];
}
if(ROUTE.metro) TOUR_POI[ROUTE.key]=STATIONS.slice(1).map(st=>[st.pos,'F',st.code+' '+st.name,st.note]);
let tourSpeed=1, tourSeen={}, tourCapEl=null, tourBar=null;
function tourUI(){
  if(tourBar) return;
  tourCapEl=document.createElement('div'); tourCapEl.className='tourcap'; tourCapEl.hidden=true; document.querySelector('.stage').appendChild(tourCapEl);
  tourBar=document.createElement('div'); tourBar.className='tourbar'; tourBar.hidden=true;
  tourBar.innerHTML=`<button type="button" class="btn" data-yaw="-1">${L('看左邊','Left','左')}</button><button type="button" class="btn" data-yaw="0">${L('前方','Ahead','前')}</button><button type="button" class="btn" data-yaw="1">${L('看右邊','Right','右')}</button>
    <button type="button" class="btn" data-yaw="2" hidden>${seatLabel}</button>
    ${sitButton('yaw')}
    <button type="button" class="btn" id="tourSpd" title="${L('觀光倍速','Tour speed','再生速度')}">1×</button><button type="button" class="btn" id="tourExit">${L('結束觀光','End tour','観光をやめる')}</button>`;
  document.querySelector('.route').after(tourBar);
  tourBar.querySelectorAll('[data-yaw]').forEach(b=>b.addEventListener('click',()=>tourLook(+b.dataset.yaw)));
  tourBar.querySelector('#tourSpd').addEventListener('click',()=>{ tourSpeed=tourSpeed===1?2:tourSpeed===2?4:1; tourBar.querySelector('#tourSpd').textContent=tourSpeed+'×'; });
  tourBar.querySelector('#tourExit').addEventListener('click',()=>{ tourStop(); S=fresh(); renderLever(); setPlaying(false); showOverlay('title'); });
}
function tourLook(d){
  if(S.passenger){ selectSeat(d); return; }
  R3x.yawT=d*1.15;
  tourBar?.querySelectorAll('[data-yaw]').forEach(b=>{
    const active=+b.dataset.yaw===d;
    b.classList.toggle('on',active);
    b.setAttribute('aria-pressed',active);
  });
}

function startTour(ride=false,film=false){
  tourSpeed=1; tourSeen={};
  return startGame(false,{mode:'tour',ride,film});
}
function tourBegin(ride){
  tourUI(); document.body.classList.add('tour'); tourBar.hidden=false; tourLook(0);
  tourBar.querySelector('#tourSpd').textContent='1×';
  if(ride) setPassenger(true);
  toast(ride?L('拖曳看四周，點「換座」坐到另一側','Drag to look around. Tap Swap to switch sides.','ドラッグで見回し、「席替え」で反対側へ。'):
    L('自動駕駛中，可切換左右視角','Driving automatically. Look left or right to enjoy the view.','自動運転中。左右の景色もご覧ください。'));
  if(typeof unlockAch==='function') unlockAch('tourist');
}
function tourStop(){ scenic.end(); document.body.classList.remove('tour'); if(tourBar) tourBar.hidden=true; if(tourCapEl) tourCapEl.hidden=true; R3x.yawT=0; }

/* 自動駕駛：照速限跑，提早煞車，準確停在停車位置 */
function tourDrive(){
  if(!S.tour || S.phase!=='run' || S.paused) return;
  const st=STATIONS[S.next], d=st?st.pos-S.pos:1e9, lim=currentLimit()/3.6;
  let vt=lim-1.2;
  for(const Lm of LIMITS){ if(Lm.s>S.pos){ const dd=Lm.s-S.pos; vt=Math.min(vt,Math.sqrt(Math.max(0,(Lm.v/3.6-1.2))**2+2*0.5*Math.max(0,dd-25))); } }
  const sg=S.sig;
  if(sg.aspect==='R'||sg.aspect==='Y'){
    const target=sg.aspect==='R'?0:45/3.6-1.2;
    const brake=Math.min(.48,brakingAt(TRAIN,8,rainLevel())*.46);
    vt=Math.min(vt,Math.sqrt(target*target+2*brake*Math.max(0,sg.pos-S.pos-25)));
  }
  // 進站時用剩餘距離推算目標車速，按坡度、車型及雨天制動力換算檔位。
  const decel=Math.min(.52,brakingAt(TRAIN,8,rainLevel())*.46);
  // Use the time available on the valley line. Reserve the final braking
  // distance, and coast between stations instead of arriving minutes early.
  const behindLocal=S.lead&&S.next===ROUTE.lead.stop&&S.pos<st.pos-400;
  if(TRA_LINE&&st&&!S.liveLink&&!behindLocal&&d>24){
    let time=st.arr-S.t-1.5,left=d;
    const pace=()=>{
      const spare=time*time-2*left/decel;
      return time>0&&left>0&&spare>0?Math.max(3,2*left/(time+Math.sqrt(spare))):Infinity;
    };
    let even=pace();
    // 前方慢行區另外計時，其餘路段才平均分配，進站前有長慢行時不會晚點。
    for(const z of [...activeLimits()].sort((x,y)=>x.v-y.v)){
      const slow=z.v/3.6-1.2,span=Math.min(st.pos,limitEnd(z))-Math.max(S.pos,z.s);
      if(slow>=even)break;
      if(span<=0)continue;
      left-=span;time-=span/slow;
      // A slower section ahead cannot lower the required cruising speed.
      // Close to back-to-back restrictions the reduced distance can fall
      // inside the braking reserve and yield a spurious crawl, then a surge.
      even=Math.max(even,pace());
    }
    vt=Math.min(vt,even);
  }
  const approach=Math.sqrt(2*decel*Math.max(0,d));
  const stopping=approach<=vt;
  vt=Math.min(vt,approach);
  let n;
  if(S.doors || !S.depOK) n=-4;
  else if(d<.45 || (sg.aspect==='R' && sg.pos-S.pos<=25)) n=-4;
  else if(S.t<(S.autoNext||0)) n=S.notch;
  else {
    S.autoNext=S.t+.2;
    const slope=9.81*trainGrade(S.pos)/1000;
    const force=slope+1.1*(vt-S.v)-(stopping?decel:0);
    const power=tractionAt(TRAIN,S.v);
    const brake=brakingAt(TRAIN,1,ENV.rain);
    n=force>0?Math.min(5,Math.round(5*force/power)):Math.max(-8,Math.round(force/brake));
  }
  if(S.notch!==n){ S.notch=n; renderLever(); }
  if(st && !S.doors && S.v<0.01 && d<=1.5 && d>=-15 && S.depOK) action();
}
/* 景點解說 */
function tourTickPOI(){
  if(!S.tour||S.film||S.phase!=='run'||S.paused) return;
  if(tourCapEl&&!tourCapEl.hidden&&S.t>=tourCapEnd)tourCapEl.hidden=true;
  if(S.doors)return;
  (TOUR_POI[ROUTE.key]||[]).forEach((p,i)=>{
    if(tourSeen[i])return;
    // Let short views past the departure end of a platform wait for the
    // correct leg. Give the passenger a few seconds to turn to the window.
    const at=p[4]?.at??p[0],lead=p[4]?clamp(S.v*4,28,140):260;
    if(p[4]&&at>=STATIONS[S.next]?.pos)return;
    if(S.pos>at-lead&&S.pos<at+80){tourSeen[i]=true;tourCaption(p);}
  });
}
let tourCapEnd=0;
function tourCaption([s,side,name,desc]){
  const arrow=ROUTE.metro?(ROUTE.planned?L('規劃站點','Planned station','計画駅'):L('下一站','Next stop','次の駅')):side==='L'?L('◀ 左手邊','◀ On your left','◀ 左手'):side==='R'?L('右手邊 ▶','On your right ▶','右手 ▶'):L('▲ 前方','▲ Ahead','▲ 前方');
  tourCapEl.innerHTML=`<small>${arrow}</small><b>${name}</b><span>${desc}</span>`; tourCapEl.hidden=false; tourCapEl.classList.remove('in'); void tourCapEl.offsetWidth; tourCapEl.classList.add('in');
  if(side!=='F'){
    const turn=document.createElement('button');
    turn.type='button'; turn.textContent=arrow;
    turn.onclick=()=>{tourLook(side==='L'?-1:1);tourCapEl.hidden=true;};
    tourCapEl.querySelector('small').replaceChildren(turn);
  }
  // The simulation clock stops during pause and help, just like the train.
  tourCapEnd=S.t+9*Math.sqrt(tourSpeed);
  S.tourSeenN=(S.tourSeenN||0)+1;
}
/* 結束畫面 */
function tourEnd(){
  const done=load('cabTours',{}); if(!S.excerpt){done[recordRoute]=Date.now(); save('cabTours',done);}
  if(ROUTE_KEYS.every(k=>done[k]) && typeof unlockAch==='function') unlockAch('tourall');
  if(S.film&&scenic.advance?.())return;
  // tourStop and setPlaying clear the view flags before the end card is built.
  const film=!!S.film,ride=!!S.passenger;
  const from=S.filmOrigin||stName(STATIONS[0]),to=stName(STATIONS[STATIONS.length-1]);
  tourStop(); setPlaying(false); S.phase='end'; S.doors=false;
  ov.hidden=false; curOv='tourend'; ov.classList.remove('is-title'); document.body.classList.remove('menu');
  const seen=S.tourSeenN||0, all=(TOUR_POI[ROUTE.key]||[]).length;
  const heading=film?L('放映結束','End of screening','上映終了'):L('觀光行程結束','Sightseeing trip complete','観光ルート終了');
  const again=film?L('從頭重播','Replay film','最初から再生'):L('再坐一次','Ride again','もう一度乗る');
  ovCard.className='card';
  ovCard.innerHTML=`<p class="eyebrow">${heading}</p><h2>${ROUTE.name}</h2>
    <p>${film||!all?from+' — '+to:L(`從${from}到${to}，一路看了 ${seen}/${all} 個景點。`,`From ${from} to ${to}, you saw ${seen} of ${all} sights.`,`${from}から${to}まで、${all} か所中 ${seen} か所の名所を見ました。`)}</p>
    <p class="sub">${L('想自己開開看？換成一般模式挑戰停車準度與時刻表吧。','Want to drive yourself? Switch to normal mode and take on the stopping and timetable challenge.','自分で運転したくなったら、通常モードで停止位置と時刻表に挑戦しよう。')}</p>
    ${ROUTE.journey?tripContinuation():''}
    ${typeof rideRealHTML==='function'?rideRealHTML():''}
    <div class="btnrow"><button class="btn big" id="tourAgain" type="button">${again}</button><button class="btn door big" id="ovGo" type="button">${L('換我來開','Drive it myself','自分で運転')}</button></div>
    <button class="btn" id="ovTitle" type="button">${L('回標題畫面','Back to title','タイトルへ')}</button>
    ${supportHTML()}
    ${typeof ghPromoHTML==='function'?ghPromoHTML('tour'):''}
    ${typeof promoHTML==='function'?promoHTML(true):''}
    ${typeof adHTML==='function'?adHTML('tour'):''}`;
  paintStars();
  if(typeof adFill==='function') setTimeout(adFill,400);
  document.getElementById('tourAgain').onclick=()=>startTour(ride,film);
  window.zhushan?.arrive();
  document.getElementById('ovGo').onclick=()=>startGame();
  document.getElementById('ovTitle').onclick=()=>{ S=fresh(); renderLever(); setPlaying(false); showOverlay('title'); };
}
if(typeof ACHS!=='undefined') ACHS.push(
  {id:'tourist', icon:'🌄', name:L('觀光客','Sightseer','観光客'), desc:L('第一次搭觀光列車','Take your first sightseeing trip','初めての観光モード')},
  {id:'tourall', icon:'🧳', name:L('鐵道旅人','Rail traveller','鉄道旅人'), desc:L('每條路線都坐完一趟觀光列車','Take the sightseeing trip on every line','全路線で観光モードを完走'), prog:()=>{ const d=load('cabTours',{}); return [ROUTE_KEYS.filter(k=>d[k]).length, ROUTE_KEYS.length]; }},
);
