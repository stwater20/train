"""Real railway meals and separate, editorial game pairings (zh-Hant, en, ja).

The URL on each entry is the operator's dish page. The station field identifies
a retailer or a catering division, never live stock. Tags describe a highlight,
not every ingredient. Dietary restrictions require checking with the operator.

Taiwan Railway's branch menus (the dish pages share a single navigation bar):
Taipei      https://www.railway.gov.tw/tra-tip-web/tip/tip004/tip421/restCode?RestNo=A110
Taichung    https://www.railway.gov.tw/tra-tip-web/tip/tip004/tip421/restCode?RestNo=A210
Kaohsiung   https://www.railway.gov.tw/tra-tip-web/tip/tip004/tip421/restCode?RestNo=A310
Hualien     https://www.railway.gov.tw/tra-tip-web/tip/tip004/tip421/restCode?RestNo=A610
Taitung     https://www.railway.gov.tw/tra-tip-web/tip/tip004/tip421/restCode?RestNo=A710

Japanese store directories and booking notices:
https://kiyoken.com/shop/keikyu_yokokai.html
https://www.ofunaken.co.jp/
https://www.gransta.jp/mall/gransta_tokyo/ekibenyamatsuri/
https://foods.jr-cross.co.jp/matsuri/information/
"""

_TRA = 'https://www.railway.gov.tw/tra-tip-web/tip/tip004/tip421/dishes/'
_MATSURI = ('東京站・駅弁屋 祭', 'Tokyo Station · Ekibenya Matsuri', '東京駅・駅弁屋 祭')

MENU = [
    dict(
        id='taipei-pork-chop', price=100, plate=0, region='tw', tag='pork', route='/pingxi/',
        url=_TRA + '37',
        name=('懷舊排骨菜飯', 'Pork chop with seasoned rice', '懐かしの排骨と炊き込みご飯'),
        station=('臺鐵・臺北餐旅分處（臺北）', 'Taiwan Railway · Taipei catering', '台湾鉄路・台北餐旅分処（台北）'),
        flavor=(
            '先把排骨稍微掀起來，底下的飯才是亮點。蝦米和油蔥酥一路香到盒底，臺灣豬排則拍鬆、醃漬，炸過再滷。',
            'Lift the chop for the real treat. Dried shrimp and crispy shallots perfume the rice beneath a tenderised, marinated Taiwanese pork chop, fried and then braised.',
            '排骨を少し持ち上げると、干しエビと揚げエシャロットの香りがふわり。台湾産豚肉はたたいて下味をつけ、揚げてから煮込みます。'),
        tip=(
            '午、晚餐都有限量。想預訂這款，臺北分處請旅客提前兩天訂。',
            'Lunch and dinner quantities are limited. The Taipei branch asks for two days’ notice for advance orders.',
            '昼・夕とも数量限定。台北分処では、予約する場合は食事日の2日前に注文するよう案内しています。'),
        ride=(
            '這盒我想配老街。遊戲從三貂嶺開，過了隧道和鐵橋，試試看能不能慢慢把車帶進十分老街。',
            'This one calls for an old shopping street. Start at Sandiaoling in the game, cross the iron bridges and ease your train between the shops at Shifen.',
            'この味には昔ながらの商店街が似合いそう。ゲームでは三貂嶺からトンネルと鉄橋を抜け、十分老街にそっと列車を滑り込ませてね。'),
        line=('平溪線', 'Pingxi Line', '平渓線'),
    ),
    dict(
        id='hualien-chilli-chicken', price=150, plate=1, region='tw', tag='chicken', route='/hualien/',
        url=_TRA + '1685',
        name=('剝皮辣椒雞便當', 'Chicken with peeled chillies', '剥皮辣椒と鶏肉の駅弁'),
        station=('臺鐵・花蓮餐旅分處（花蓮）', 'Taiwan Railway · Hualien catering', '台湾鉄路・花蓮餐旅分処（花蓮）'),
        flavor=(
            '剝皮辣椒和雞肉配白飯，旁邊有菇類、青花菜和玉子燒。藏在配菜裡的梅漬蘿蔔球，正好替舌尖換個味道。',
            'Peeled chillies and chicken share a box with rice, mushrooms, broccoli and rolled omelette. Look for the little balls of radish pickled with plum.',
            '皮をむいた唐辛子と鶏肉に白いご飯。きのこやブロッコリー、卵焼きの隣には、ころんと丸い大根の梅漬けも。'),
        tip=(
            '先挑一小片辣椒和雞肉一起吃，嚐過辣度再決定要配多少飯。梅漬蘿蔔留在中途吃。',
            'Try a sliver of chilli with the chicken to gauge the heat, then add rice to taste. Save the tart radish for halfway through.',
            'まずは唐辛子をひとかけ、鶏肉と一緒に。辛さに合わせてご飯の量を加減し、途中で梅漬けをつまんでみて。'),
        ride=(
            '在花蓮發車，我最愛吉安過後的窗景。選乘客座位，等市街退到身後，看看志學一帶的田和遠山。',
            'On the Hualien run I always take a window seat past Ji’an. Watch the town fall away and the fields around Zhixue stretch out towards the mountains.',
            '花蓮発なら、私のお気に入りは吉安を出た先。乗客視点で、街並みが志学の田畑と遠くの山に変わるところを眺めよう。'),
        line=('花東線', 'Hualien–Taitung Line', '花東線'),
    ),
    dict(
        id='taichung-kabayaki', price=160, plate=2, region='tw', tag='fish', route='/pingxi/?trip=chengzhui',
        url=_TRA + '4039',
        name=('蒲燒鰻魚便當', 'Glazed eel bento', 'うなぎの蒲焼弁当'),
        station=('臺鐵・臺中餐旅分處', 'Taiwan Railway · Taichung catering', '台湾鉄路・台中餐旅分処'),
        flavor=(
            '蒲燒鰻魚底下是臺灣米飯。胡蘿蔔和蛋絲一起炒，清甜的口感配上醬香，旁邊還有當季蔬菜。',
            'Glazed eel sits on Taiwanese rice. Strips of egg stir-fried with carrot add a gentle sweetness alongside seasonal greens.',
            'たれの香るうなぎの蒲焼を台湾産米にのせた一箱。にんじんと炒めた細切り卵のほのかな甘み、旬の青菜も楽しめます。'),
        tip=(
            '依午、晚餐出餐時間限量現售。先從鰻魚邊緣夾一口配飯，留意細刺。',
            'Sold in limited batches at lunch and dinner. Try a corner of eel with the rice and watch for fine bones.',
            '昼と夕方の出来上がりに合わせて店頭で数量限定販売。端からご飯と一緒に、小骨に気をつけてどうぞ。'),
        ride=(
            '想在臺中跑一趟短的嗎？遊戲裡從成功接到追分只隔一站，剛加完速就得想著哪裡該收動力了。',
            'Fancy a quick Taichung drive? Chenggong to Zhuifen is just one stop in the game. You’ll be picking your coasting point almost as soon as you accelerate.',
            '台中でちょっと運転してみる？ ゲームの成功から追分まではひと駅。加速したらもう、どこで力行をやめるか考える頃だよ。'),
        line=('成追線', 'Chengzhui Line', '成追線'),
    ),
    dict(
        id='hualien-vegan', price=100, plate=3, region='tw', tag='veg', route='/pingxi/?trip=chishang',
        url=_TRA + '18',
        name=('素食便當（全素・圓盒）', 'Round vegan bento', '丸い精進弁当（全素）'),
        station=('臺鐵・花蓮餐旅分處（花蓮）', 'Taiwan Railway · Hualien catering', '台湾鉄路・花蓮餐旅分処（花蓮）'),
        flavor=(
            '同一盒裡可以比較豆干和豆包吸滷汁的差別。杏鮑菇有嚼勁，還有玉米、滷花生和兩樣時蔬。',
            'Compare the bite of pressed tofu with the soft folds of braised tofu skin. King oyster mushrooms, corn, simmered peanuts and two seasonal vegetables round out the box.',
            '煮汁を吸った豆干と、ふんわり重なる豆皮を食べ比べ。歯ごたえのあるエリンギに、とうもろこし、煮落花生、旬の野菜が二品入ります。'),
        tip=(
            '臺鐵標示為全素，含花生和大豆。先嘗玉米的甜，再把豆包攤開，裹一小口飯。',
            'Taiwan Railway marks this as vegan and lists peanuts and soy. Start with sweet corn, then wrap a little rice in a fold of tofu skin.',
            '台湾鉄路の表示は「全素」で、落花生と大豆を含みます。まずはとうもろこしを一口。次は豆皮を広げてご飯を包んでみて。'),
        ride=(
            '這是花蓮分處的菜單，我替它挑了臺東的稻田。遊戲從池上往關山，到了海端，記得左右兩邊的山都看一眼。',
            'For this Hualien dish I picked the rice fields of Taitung. Ride from Chishang to Guanshan in the game and look out both sides at Haiduan for the two mountain ranges.',
            '花蓮の献立に合わせたのは台東の田園風景。ゲームで池上から関山へ向かう途中、海端では左右の窓から両側の山並みを見てね。'),
        line=('花東縱谷', 'East Rift Valley', '花東縦谷'),
    ),
    dict(
        id='tainan-feast', price=199, plate=4, region='tw', tag='mix', route='/pingxi/?trip=shalun',
        url=_TRA + '4040',
        name=('府城歡慶豐味便當', 'Tainan feast bento', '古都・台南のごちそう弁当'),
        station=('臺鐵・高雄餐旅分處', 'Taiwan Railway · Kaohsiung catering', '台湾鉄路・高雄餐旅分処'),
        flavor=(
            '從府城蝦捲到香菇虱目魚丸，把幾樣臺南小吃放進飯盒。還有臺灣豬排、香腸，最後再咬一口梅嶺脆梅。',
            'Tainan favourites share the box. Try the shrimp roll and mushroom-studded milkfish ball alongside Taiwanese pork chop and sausage, with crisp Meiling plum to finish.',
            '台南名物のエビ巻きと、しいたけ入りのサバヒー団子を一箱に。台湾産の排骨とソーセージに、梅嶺のカリッとした梅も添えられます。'),
        tip=(
            '高雄分處午餐限量，電話預訂請在前一天辦理。蝦捲也含豬油，挑選時別漏看。',
            'The Kaohsiung branch lists limited lunches and asks for phone orders the day before. The shrimp roll also contains pork fat.',
            '高雄分処の昼食限定品。電話予約は前日までに。エビ巻きにも豚脂が使われています。'),
        ride=(
            '菜名裡的府城讓我想到臺南。遊戲從中洲往沙崙，先找田野裡的校園，再看高鐵站什麼時候出現在前方。',
            'The name takes me straight to Tainan. On the game’s Zhongzhou–Shalun run, spot the campus among the fields before the high-speed rail station comes into view.',
            '「府城」と聞けば台南だね。ゲームでは中洲から沙崙へ。田んぼの中に大学を見つけたら、次は高鉄の駅が見えてくるよ。'),
        line=('沙崙線', 'Shalun Line', '沙崙線'),
    ),
    dict(
        id='fengshan-two-eels', price=299, plate=5, region='tw', tag='fish', route='/thsr/',
        url=_TRA + '4120',
        name=('鰻意雙饗便當', 'Eel two ways', 'うなぎの蒲焼・白焼き弁当'),
        station=('高雄・鳳山便當體驗店限定', 'Kaohsiung · Fengshan Bento Experience Store only', '高雄・鳳山弁当体験店限定'),
        flavor=(
            '紅藜飯上可以一次吃到白燒和蒲燒兩種鰻魚。中間穿插一口花枝蝦排，蛋絲則和飯一起入口。',
            'Plain-grilled and glazed eel meet on rice flecked with red quinoa. A cuttlefish and shrimp patty and fine strips of egg add contrast.',
            '紅藜入りのご飯で、うなぎの白焼きと蒲焼を食べ比べ。イカとエビのカツや細切りの卵も入っています。'),
        tip=(
            '鳳山便當體驗店午餐限量，電話預訂請提前一天。先吃白燒再嚐蒲燒，比較容易分辨魚香和醬香。',
            'Limited lunches at the Fengshan Bento Experience Store. Phone a day ahead to order. Taste the plain eel first to appreciate the difference the glaze makes.',
            '鳳山弁当体験店の昼食限定で、電話注文は前日まで。白焼きから蒲焼の順に食べると、身の香りとたれの違いがよく分かります。'),
        ride=(
            '買便當在鳳山，遊戲的高鐵則停左營。試試南下全程吧！我最期待的是衝過嘉南平原後，穩穩停進最後一站。',
            'The shop is in Fengshan. Our high-speed run ends at Zuoying. I’d drive all the way south for the challenge of a smooth final stop after racing across the Chianan Plain.',
            'お店は鳳山、ゲームの台湾高鉄の終点は左営。南港から通しで走ってみよう！ 嘉南平原を駆けた後の、最後のぴたり停車が腕の見せ所だよ。'),
        line=('台灣高鐵', 'Taiwan High Speed Rail', '台湾高鉄'),
    ),
    dict(
        id='taitung-kue-a-bah', price=115, plate=6, region='tw', tag='mix', route='/pingxi/?trip=south',
        url=_TRA + '4180',
        name=('kue-á-bah 瓜仔肉便當', 'Kue-á-bah pork and pickle bento', '瓜仔肉弁当（クエアバッ）'),
        station=('臺鐵・花蓮餐旅分處（臺東）', 'Taiwan Railway · Taitung kitchen, Hualien division', '台湾鉄路・花蓮餐旅分処（台東）'),
        flavor=(
            '瓜仔肉的鹹香很下飯，還能輪流搭配炸旗魚、虱目魚丸和滷蛋。盒裡的洛神蜜餞，給這趟臺東小旅行留了點酸甜。',
            'Pork with pickled cucumber seasons the rice, with fried billfish, a milkfish ball and a braised egg on the side. Candied roselle adds a tart, sweet finish.',
            '漬けきゅうりと豚肉の瓜仔肉がご飯にぴったり。揚げたカジキ、サバヒー団子、煮卵の後には、甘酸っぱいローゼルの砂糖漬けも。'),
        tip=(
            '先挖一匙瓜仔肉拌半邊飯，另半邊配炸魚。這樣吃到最後，還能嚐到兩種主菜各自的味道。',
            'Mix the pork into just half the rice. Keep the rest plain for the fried fish so you can compare the two right to the last bite.',
            '瓜仔肉を混ぜ込むのはご飯の半分だけ。残りはカジキと一緒に食べると、二つの味を最後まで楽しめます。'),
        ride=(
            '有旗魚，當然要看海！遊戲選金崙到太麻里，往北開，坐右邊。這段我會把鏡頭留給太平洋。',
            'Billfish calls for an ocean view! Take the northbound game run from Jinlun to Taimali. I’d pick a seat on the right and keep the camera on the Pacific.',
            'カジキとくれば海だね！ ゲームでは金崙から太麻里へ北上。私なら右の座席を選んで、ずっと太平洋にカメラを向けておくよ。'),
        line=('南迴線', 'South Link Line', '南廻線'),
    ),
    dict(
        id='yokohama-shiumai', price=1180, plate=7, region='jp', tag='mix', route='/keikyu/',
        url='https://kiyoken.com/products/obento/shiben.html',
        name=('崎陽軒燒賣便當', 'Kiyoken Shiumai Bento', '崎陽軒 シウマイ弁当'),
        station=('京急橫濱站・中央驗票口內崎陽軒', 'Keikyu Yokohama · Kiyoken inside the central gates', '崎陽軒・京急横浜駅中央改札内店'),
        flavor=(
            '橫濱名物燒賣整整五顆，配上俵形飯糰。醃烤鮪魚、筍煮和唐揚雞各有一角，還留了位置給杏桃。',
            'Five of Yokohama’s signature dumplings sit beside little bundles of rice. Marinated grilled tuna, simmered bamboo shoots and fried chicken each have a place, as does an apricot.',
            '横浜名物のシウマイが五つ、隣には俵形のご飯。鮪の漬け焼き、筍煮、鶏の唐揚げの間に、あんずもひとつ。'),
        tip=(
            '在中央驗票口內的店先問當天是否有貨。第一顆燒賣先原味吃，第二顆配甜筍，杏桃你會留到最後嗎？',
            'Ask the shop inside the central gates about today’s stock. Try one dumpling on its own, then another with the sweet bamboo shoots. Would you save the apricot for last?',
            '中央改札内のお店でその日の入荷を確認してみて。最初の一つはそのまま、次は甘い筍と一緒に。あんずは最後に取っておく派？'),
        ride=(
            '去橫濱找這一盒，先在遊戲練京急北段。從品川開到立會川，我最喜歡在鮫洲等快特從旁邊衝過去。',
            'Before your Yokohama trip, try the northern end of Keikyu in the game. My favourite part of Shinagawa to Tachiaigawa is waiting at Samezu as the rapid limited express rushes by.',
            '横浜へ買いに行く前に、ゲームで京急の品川から立会川まで練習しよう。私のお楽しみは、鮫洲で快特が追い越していく瞬間！'),
        line=('京急本線', 'Keikyu Main Line', '京急本線'),
    ),
    dict(
        id='tokyo-chicken', price=1000, plate=8, region='jp', tag='chicken', route='/shinkansen/',
        url='https://foods.jr-cross.co.jp/matsuri/ekiben/detail/590.html',
        name=('東京炸雞便當', 'Tokyo Chicken Bento', 'チキン弁当'),
        station=_MATSURI,
        flavor=(
            '1964 年就登場的組合。日式唐揚雞配番茄風味飯，飯裡的酸甜剛好接住炸雞外皮的鹹香。',
            'A pairing dating to 1964. The sweet, tangy tomato rice is a foil for the savoury crust of Japanese fried chicken.',
            '1964年生まれの組み合わせ。鶏の唐揚げの香ばしい衣に、トマト風味のライスのほどよい酸味と甘みが合います。'),
        tip=(
            '東京站「駅弁屋 祭」在驗票口內一樓中央通道，這家店不接受預約或留貨。可用日文品名「チキン弁当」詢問。',
            'Look for Ekibenya Matsuri on the first-floor central passage inside the gates. This shop takes no reservations or holds. Ask for “chikin bentō”.',
            '東京駅の改札内、1階中央通路の「駅弁屋 祭」で入荷を確認してみて。この店舗では予約・取り置きは受け付けていません。'),
        ride=(
            '它和東海道新幹線同年出道！遊戲裡換你開 N700S，東京到品川只有一站，先看清每段限速再推動力。',
            'It made its debut the year the Tokaido Shinkansen opened! Take the N700S from Tokyo to Shinagawa in the game. It’s just one stop, so check each speed limit before applying power.',
            '東海道新幹線と同い年の駅弁だよ！ ゲームではN700Sで東京から品川までひと駅。区間ごとの速度制限を確かめてから加速しよう。'),
        line=('東海道新幹線', 'Tokaido Shinkansen', '東海道新幹線'),
    ),
    dict(
        id='kamakura-aji', price=1500, plate=9, region='jp', tag='fish', route='/enoden/',
        url='https://www.ofunaken.co.jp/menu/detail/558.html',
        name=('大船軒傳承竹筴魚押壽司', 'Ofunaken pressed horse mackerel sushi', '大船軒 伝承鯵の押寿し'),
        station=('JR 鎌倉站・大船軒鎌倉店', 'JR Kamakura · Ofunaken', 'JR鎌倉駅・大船軒 鎌倉店'),
        flavor=(
            '小竹筴魚沿魚身剖半，用調和醋醃過，再和飯壓在一起。這款保留了大正二年開賣時一貫放上半尾魚的模樣。',
            'Each piece carries half a small horse mackerel, cured in seasoned vinegar and pressed onto rice. The shop has kept this shape since 1913.',
            '小鯵の半身を合わせ酢で締め、ご飯と一緒にぎゅっと押した一品。大正2年の発売当時の姿を伝えています。'),
        tip=(
            '大船軒的鎌倉店在 JR 站一、二號月台靠大船那端。想吃這款，記得問「伝承」，和另一款鯵魚押壽司區分。',
            'The shop is at the Ofuna end of JR platforms 1 and 2. Ask for “Denshō” to distinguish this version from the other pressed mackerel sushi.',
            '鎌倉店はJRの1・2番線ホーム、大船寄り。もう一つの鯵の押寿しと区別するには「伝承」と伝えてね。'),
        ride=(
            '找店要去 JR 鎌倉，遊戲的江之電則從稻村崎出發。選左邊窗位，讓七里濱的海一路陪你到鎌倉高校前。',
            'The shop is at JR Kamakura. Our Enoden run starts at Inamuragasaki. Pick a seat on the left for the sea off Shichirigahama on the way to Kamakurakokomae.',
            'お店はJR鎌倉駅、ゲームの江ノ電は稲村ヶ崎発だよ。江ノ島方面に向かって左側の席から、七里ヶ浜の海を鎌倉高校前まで眺めよう。'),
        line=('江之電', 'Enoden', '江ノ電'),
    ),
    dict(
        id='tokyo-fukagawa', price=1280, plate=10, region='jp', tag='fish', route='/keiyo/',
        url='https://foods.jr-cross.co.jp/matsuri/ekiben/detail/599.html',
        name=('東京深川蛤蜊飯', 'Fukagawa clam rice', '深川めし'),
        station=_MATSURI,
        flavor=(
            '蛤蜊的鮮味煮進茶飯，飯上又鋪了用江戶甜味噌和薑煮的蛤蜊。旁邊的炒煮牛蒡讓每一口多了點脆勁。',
            'Clam broth flavours the rice. On top, more clams simmered with sweet Edo miso and ginger meet the earthy crunch of burdock root.',
            'あさりのうま味がしみた茶飯の上に、江戸甘味噌と生姜で煮たあさりをもう一度。炒り煮のごぼうが香りと歯ごたえを添えます。'),
        tip=(
            '先撥開上面的蛤蜊，單吃一口飯。第二口再拌進味噌蛤蜊，試試同一種食材能有幾層味道。',
            'Part the topping and taste a spoonful of rice first. Add a miso-glazed clam to the next bite to see how much flavour that one ingredient brings.',
            '具を少しよけて、まず茶飯だけをひと口。次はあさりの深川煮と一緒に味わうと、同じ貝の風味の違いを楽しめます。'),
        ride=(
            '便當在東京站找，遊戲把起點放在新木場。上了京葉線高架，跟我一起找葛西臨海公園那座大摩天輪吧！',
            'Look for the bento at Tokyo Station. In the game, we start at Shin-Kiba. See who can spot the giant Ferris wheel at Kasai Rinkai Park first from the elevated Keiyo tracks!',
            '駅弁を探すのは東京駅。ゲームの京葉線は新木場からだよ。高架を走りながら、葛西臨海公園の大観覧車を一緒に探そう！'),
        line=('JR 京葉線', 'JR Keiyo Line', 'JR京葉線'),
    ),
    dict(
        id='yokokawa-kamameshi', price=1500, plate=11, region='jp', tag='chicken', route='/chuo/',
        url='https://www.oginoya.co.jp/bento/kamameshi/',
        name=('荻野屋「峠之釜飯」', 'Oginoya Toge no Kamameshi', '荻野屋 峠の釜めし'),
        station=('群馬・橫川站荻野屋賣店', 'Gunma · Oginoya at Yokokawa Station', '群馬県・荻野屋 横川駅売店'),
        flavor=(
            '益子燒小陶釜盛著高湯煮的越光米，雞肉、筍、香菇和鵪鶉蛋鋪在上面。九樣配料裡還有栗子與杏桃。',
            'A Mashiko pottery pot holds Koshihikari rice cooked in stock. Chicken, bamboo shoots, shiitake, quail egg, chestnut and apricot are among the nine toppings.',
            '益子焼の小さな土釜に、だしで炊いたコシヒカリ。鶏肉や筍、しいたけ、うずらの卵に、栗やあんずも加わる九つの具が並びます。'),
        tip=(
            '想收藏陶釜，買之前先確認容器，另有紙漿模塑版。從釜邊挖一口飯，慢慢配著九種食材吃。',
            'If you want a ceramic keepsake, check the container before buying. A moulded pulp version also exists. Start with rice at the rim and work your way around the toppings.',
            '器を持ち帰りたいなら、パルプモールド版もあるので購入前に確認を。釜の縁からご飯をすくって、具を一つずつ合わせてみて。'),
        ride=(
            '橫川不在遊戲裡，換個玩法吧！荻野屋也列有新宿高島屋據點，我就挑東京到新宿這段，沿著外濠把列車開到終點。',
            'Yokokawa is outside the game. Oginoya also lists Shinjuku Takashimaya, so I’d drive from Tokyo to Shinjuku and follow the old outer moat on the way.',
            '横川はゲームの区間外。そこで荻野屋の販売先にある新宿高島屋にちなんで、東京から新宿まで外濠沿いを走ってみよう！'),
        line=('JR 中央線快速', 'JR Chuo Rapid', 'JR中央線快速'),
    ),
]
