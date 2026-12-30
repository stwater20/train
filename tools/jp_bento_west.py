"""Western Japan ekiben. Stations identify a documented point of sale or pickup.

JR Kyushu prices and sales points follow its 17th Ekiben Grand Prix listings.
Only station sales are included. Do not substitute train-only preorder links.
"""

_AWAJI_SHOP = 'https://otorioki.awajiya.co.jp/?mode=sk'
_SHIN_KOBE = ('新神戶', 'Shin-Kobe', '新神戸')
_SHIN_KOBE_PICKUP = (
    '新神戶站 2 樓新幹線閘內，向淡路屋預留請提前至少 3 天，年末年初有限制。',
    'Awajiya, inside the Shinkansen gates on 2F. Reserve at least three days ahead. New Year restrictions apply.',
    '新神戸駅2階、新幹線改札内の淡路屋。取り置きは3日前まで。年末年始は制限あり。',
)
_HIMEJI = ('姬路', 'Himeji', '姫路')
_MANEKI = 'https://www.maneki-co.com/products/ekiben/'
_MANEKI_SHOP = 'https://www.maneki-co.com/reserve-ekiben/'
_HIMEJI_PICKUP = (
    '姬路站「まねきダイニング」便當櫃，至少提前 3 天預留可選早上 7 點取餐。',
    'Maneki Dining at Himeji Station. Reserve at least three days ahead for pickup from 7 am.',
    '姫路駅のまねきダイニング弁当売店。3日前までの申し込みで朝7時から取り置き可能。',
)
_MATSUE = ('松江', 'Matsue', '松江')
_ICHIMONJIYA = 'https://ichimonjiya.jp/product2'
_MATSUE_SHOP = 'https://ichimonjiya.jp/company'
_MATSUE_PICKUP = (
    'JR 松江站商場「シャミネ松江」內，找縁結び通り的一文字家便當櫃。',
    'Ichimonjiya on Enmusubi-dori in the Shamine shopping arcade at JR Matsue Station.',
    'JR松江駅のシャミネ松江、縁結び通りにある一文字家の駅弁売店へ。',
)
_TOTTORI = ('鳥取', 'Tottori', '鳥取')
_ABE_SHOP = 'https://www.abetori.co.jp/guide/'
_ABE_PICKUP = (
    '在アベ鳥取堂網站預訂，選 JR 鳥取站南口旁的南売店取餐。',
    'Preorder with Abe Tottorido and choose the South kiosk near the south exit of JR Tottori Station.',
    'アベ鳥取堂のサイトで注文し、JR鳥取駅南口近くの南売店で受け取り。',
)
_TAKAMATSU = ('高松', 'Takamatsu', '高松')
_TAKA_MENU = 'https://www.jr-shikoku.co.jp/jrs-station/kagawa/lunch_box/'
_TAKA_PICKUP = (
    '高松站的「高松駅弁当店」，可從 JR 四國站內商店頁查詢預約。',
    'Takamatsu Ekibento shop at Takamatsu Station. See the JR Shikoku listing for reservations.',
    '高松駅の高松駅弁当店。予約はJR四国ステーション開発の案内から。',
)
_IMABARI = ('今治', 'Imabari', '今治')
_FUTABA = 'https://www.futaba-b.com/%E3%83%9B%E3%83%BC%E3%83%A0/%E9%A7%85%E5%BC%81-%E5%90%84%E7%A8%AE%E3%81%8A%E5%BC%81%E5%BD%93-%E4%BB%95%E5%87%BA%E3%81%97/%E9%A7%85%E5%BC%81/'
_FUTABA_SHOP = 'https://www.futaba-b.com/%E3%83%9B%E3%83%BC%E3%83%A0/%E4%BB%8A%E6%B2%BB%E9%A7%85%E6%A7%8B%E5%86%85%E5%A3%B2%E5%BA%97-%E3%81%86%E3%81%A9%E3%82%93%E5%BA%97/'
_IMABARI_PICKUP = (
    '今治站內二葉販賣部有售各式駅弁，指定款請先向店家確認。',
    'Futaba kiosk at Imabari Station. Ask ahead if you want a particular box.',
    '今治駅構内の二葉売店。目当ての商品があれば事前にお店へ確認を。',
)
_JR_KYUSHU = 'https://www.jrkyushu.co.jp/train/ekiben/'

DATA = [
    dict(
        region='kansai', station=('京都', 'Kyoto', '京都'), name='近江牛　牛めし',
        maker='JR東海リテイリング・プラス', price=1580, kind='meat',
        desc=('滋賀近江牛以偏甜的關西壽喜燒口味烹煮，焦香醬油把牛脂的香氣帶進飯裡。',
              'Shiga’s Omi beef gets a sweet Kansai-style sukiyaki glaze and a toasted soy aroma.',
              '滋賀の近江牛を関西風の甘いすき焼き仕立てに。焦がし醤油が香る牛めし。'),
        source='https://www.jr-plus.co.jp/bento/001619/', shop='https://www.jr-plus.co.jp/bento/001619/',
        where=('京都站的 JR 東海零售櫃位現場購買。也在新大阪販售，京都站不接受預約。',
               'Buy at a JR Central Retailing Plus counter at Kyoto Station. Also sold at Shin-Osaka. No reservations at Kyoto.',
               '京都駅のJR東海リテイリング・プラス売店で購入。新大阪駅でも販売。京都駅は予約対象外。'),
    ),
    dict(
        region='kansai', station=('新大阪', 'Shin-Osaka', '新大阪'), name='点天餃子弁当',
        maker='JR東海リテイリング・プラス', price=1580, kind='mixed',
        desc=('大阪北新地「点天」的一口餃有煎、炸兩種，旁邊配麻婆茄子和唐揚雞。',
              'Tiny dumplings from Osaka’s Tenten come pan-fried and deep-fried, with mapo eggplant and karaage.',
              '北新地の点天のひとくち餃子を焼きと揚げで食べ比べ。麻婆なすと鶏の唐揚げも入る。'),
        source='https://www.jr-plus.co.jp/bento/001905/', shop='https://www.jr-plus.co.jp/bento/001905/',
        where=('新大阪站的 JR 東海零售櫃位約上午 10 點起販售，實際時間看配送狀況。',
               'JR Central Retailing Plus counters at Shin-Osaka Station from around 10 am, depending on delivery.',
               '新大阪駅のJR東海リテイリング・プラス売店で10時頃から。入荷により前後する。'),
    ),
    dict(
        region='kansai', station=_SHIN_KOBE, name='500系ひっぱりだこ飯',
        maker='淡路屋', price=1680, kind='seafood',
        desc=('山陽新幹線 500 系的塗裝繞上陶壺，包裝紙也印著列車。壺裡是淡路屋的招牌章魚飯。',
              'A ceramic octopus pot borrows the livery of the 500 Series Shinkansen. Look for the train on the wrapper, too.',
              '山陽新幹線500系の塗装を陶器の壺に映した、淡路屋のたこ飯。掛け紙にも500系の姿がある。'),
        source='https://otorioki.awajiya.co.jp/?pid=184220944', shop=_AWAJI_SHOP, where=_SHIN_KOBE_PICKUP,
    ),
    dict(
        region='kansai', station=_SHIN_KOBE, name='923形ドクターイエローひっぱりだこ飯',
        maker='淡路屋', price=1680, kind='seafood',
        desc=('檢測列車「黃色醫生」變成亮黃色章魚壺，連車側線條都留著。翻開列車與章魚的包裝紙就是章魚飯。',
              'The yellow pot echoes the side stripes of the 923 Doctor Yellow inspection train. Inside is Awajiya’s octopus rice.',
              '923形ドクターイエローの側面のラインまで描いた黄色い壺に、おなじみのたこ飯が入る。'),
        source='https://otorioki.awajiya.co.jp/?pid=185763558', shop=_AWAJI_SHOP, where=_SHIN_KOBE_PICKUP,
    ),
    dict(
        region='kansai', station=('神戶', 'Kobe', '神戸'), name='JR貨物コンテナ弁当 神戸のすきやき編',
        maker='淡路屋', price=1680, kind='meat',
        desc=('打開迷你 JR 貨物貨櫃，裡面裝著甜鹹壽喜燒。神戶口味是這個系列的第一款。',
              'Awajiya started its miniature JR freight container series with this box of sweet and savoury sukiyaki.',
              'JR貨物のコンテナをかたどった箱を開けると、甘辛いすき焼き。神戸編はこのシリーズの第1弾。'),
        source='https://www.awajiya.co.jp/bento/genre/teiban/', shop=_AWAJI_SHOP,
        where=('預留時選 JR 神戶站 1 樓淡路屋，至少提前 3 天申請，先核對可取日期。',
               'Choose the Awajiya counter on 1F at JR Kobe Station. Check pickup dates and reserve at least three days ahead.',
               'JR神戸駅1階の淡路屋を選択。受取可能日を確認し、3日前までに申し込み。'),
    ),
    dict(
        region='kansai', station=('西明石', 'Nishi-Akashi', '西明石'), name='ひっぱりだこ飯',
        maker='淡路屋', price=1480, kind='seafood',
        desc=('章魚、星鰻和時蔬藏在陶壺裡，壺口窄、肚子圓，靈感來自漁民捕章魚的蛸壺。',
              'Octopus, conger eel and seasonal vegetables fill a round ceramic pot modelled on a fishing trap.',
              '漁に使う蛸壺がヒントの器。口の細い陶器の中にたこ、穴子、季節の野菜が並ぶ。'),
        source='https://otorioki.awajiya.co.jp/?pid=184220920', shop=_AWAJI_SHOP,
        where=('選 JR 西明石站 2 樓新幹線閘口取餐。至少提前 3 天預留，年末年初有限制。',
               'Choose JR Nishi-Akashi’s Shinkansen gate on 2F. Reserve at least three days ahead. New Year restrictions apply.',
               'JR西明石駅2階の新幹線改札口で受取。取り置きは3日前まで。年末年始は制限あり。'),
    ),
    dict(
        region='kansai', station=_HIMEJI, name='但馬牛牛めし弁当',
        maker='まねき食品', price=1380, kind='meat',
        desc=('打開飯盒是煮得柔軟的但馬牛，甜鹹的壽喜燒醬汁正好配飯。',
              'Tender Tajima beef simmered in a sweet soy sukiyaki sauce covers the rice.',
              'しっとりと煮上げた但馬牛が主役。すき焼き風の甘辛いたれでご飯が進む。'),
        source=_MANEKI, shop=_MANEKI_SHOP, where=_HIMEJI_PICKUP,
    ),
    dict(
        region='kansai', station=_HIMEJI, name='おかめ弁当',
        maker='まねき食品', price=1300, kind='mixed',
        desc=('肉、蝦和章魚輪流入口。這盒便當借用「おかめ八目」的說法，點出配料有多豐富。',
              'Meat, shrimp and octopus share the box. Its name plays on a Japanese expression to suggest the many toppings.',
              '肉や海老、たこが一折に集まる。具の多さから「おかめ八目」にちなんだ名前が付いた。'),
        source=_MANEKI, shop=_MANEKI_SHOP, where=_HIMEJI_PICKUP,
    ),
    dict(
        region='chugoku', station=_TOTTORI, name='元祖 かに寿し',
        maker='アベ鳥取堂', price=1550, kind='sushi',
        desc=('八角盒仿照蟹殼形狀，蟹肉、蛋絲和醋飯層層疊起。鳥取這款散壽司從 1952 年就開賣了。',
              'This Tottori classic dates to 1952. An octagonal box shaped like a crab shell holds crab, egg ribbons and sushi rice.',
              '1952年に登場。かにの甲羅に見立てた八角形の箱に、酢飯を敷いてかにの身と錦糸玉子を重ねる。'),
        source='https://www.abetori.co.jp/item/194/', shop=_ABE_SHOP, where=_ABE_PICKUP,
    ),
    dict(
        region='chugoku', station=_TOTTORI, name='お好みかに寿し',
        maker='アベ鳥取堂', price=1950, kind='sushi',
        desc=('同一盒能嚐到螃蟹的三種吃法，從散壽司換到細卷，再試一貫握壽司。',
              'A crab tasting in three forms, with scattered sushi, slim rolls and individual pieces of nigiri.',
              '一折でかにを三通りに。ちらし寿しから細巻、にぎりへと食感が変わる。'),
        source='https://www.abetori.co.jp/item/501/', shop=_ABE_SHOP, where=_ABE_PICKUP,
    ),
    dict(
        region='chugoku', station=_MATSUE, name='蟹としじみのもぐり寿し',
        maker='一文字家', price=1610, kind='sushi',
        desc=('紅雪蟹搭配甘辛煮蜆。名字裡的「もぐり」藏著線索，翻開醋飯，裡面還有蜆。',
              'Red snow crab and simmered freshwater clams top the sushi. Dig into the rice to find more clams tucked inside.',
              '紅ズワイガニとしじみのしぐれ煮。名前の通り、酢飯の中にもしじみがもぐっている。'),
        source=_ICHIMONJIYA, shop=_MATSUE_SHOP, where=_MATSUE_PICKUP,
    ),
    dict(
        region='chugoku', station=_MATSUE, name='奥出雲味噌牛肉みそ玉丼',
        maker='一文字家', price=1550, kind='meat',
        desc=('島根牛以奧出雲味噌和地酒煨煮，劃開中間的半熟蛋，讓蛋黃慢慢拌進越光米飯。',
              'Shimane beef simmers in Okuizumo miso and local sake. Break the soft egg to coat the Koshihikari rice.',
              '奥出雲の味噌と地酒で炊いた島根牛。中央の卵を崩すと黄身が島根県産コシヒカリに絡む。'),
        source=_ICHIMONJIYA, shop=_MATSUE_SHOP, where=_MATSUE_PICKUP,
    ),
    dict(
        region='chugoku', station=('宮島口', 'Miyajimaguchi', '宮島口'), name='あなごめし弁当（並）',
        maker='あなごめしうえの', price=2700, kind='seafood',
        desc=('星鰻骨熬成高湯拿來炊飯，飯上再鋪慢火烤過的星鰻。這是店家的標準尺寸。',
              'Rice cooked in conger bone stock sits beneath slices of slow-grilled conger eel. This is the regular portion.',
              '穴子の骨から取っただしでご飯を炊き、じっくり焼いた穴子を重ねる。並が基本サイズ。'),
        source='https://www.anagomeshi.com/bento.html', shop='https://www.anagomeshi.com/',
        where=('從 JR 宮島口站出閘直走，穿過地下道找黃色招牌。預訂與現買都排同一列。',
               'Cross the underpass straight ahead of the JR station and look for Ueno’s yellow sign. Preorders join the same queue.',
               'JR宮島口駅から直進し、地下道を渡った先の黄色い看板が目印。予約分も当日購入と同じ列へ。'),
    ),
    dict(
        region='shikoku', station=_TAKAMATSU, name='あなご飯',
        maker='JR四国ステーション開発', price=1280, kind='seafood',
        desc=('先試刷醬烤香的星鰻，再吃細火煮軟的那一半。飯裡的小魚乾高湯也是讚岐烏龍麵的熟悉香氣。',
              'Grilled and simmered conger share rice flavoured with the dried sardine broth familiar from Sanuki udon.',
              'たれの香る焼き穴子と柔らかな煮穴子を一緒に。ご飯には讃岐うどんでおなじみのいりこだしを使う。'),
        source=_TAKA_MENU, shop=_TAKA_MENU, where=_TAKA_PICKUP,
    ),
    dict(
        region='shikoku', station=_TAKAMATSU, name='松山名物 醤油めし',
        maker='JR四国ステーション開発', price=980, kind='local',
        desc=('在高松也能買到松山老味道。鈴木弁当店監製的復刻醬油飯裡，少不了當地的松山炸豆皮。',
              'A Matsuyama favourite revived in Takamatsu under Suzuki Bento’s supervision, with local fried tofu in soy-seasoned rice.',
              '松山で親しまれた醤油めしを高松で。鈴木弁当店の監修で松山揚げも取り入れた復刻版。'),
        source=_TAKA_MENU, shop=_TAKA_MENU, where=_TAKA_PICKUP,
    ),
    dict(
        region='shikoku', station=_IMABARI, name='鯛めし弁当',
        maker='二葉', price=1296, kind='seafood',
        desc=('今治老店二葉的鯛魚飯有三種價位。這裡列基本款，想換另一款可以先問店家。',
              'Futaba makes three versions of its traditional Imabari sea bream rice. The price shown is for the basic box.',
              '今治の二葉が作る昔ながらの鯛めし。価格の異なる3種類があり、ここでは一番手頃な一折を紹介。'),
        source=_FUTABA, shop=_FUTABA_SHOP, where=_IMABARI_PICKUP,
    ),
    dict(
        region='shikoku', station=_IMABARI, name='瀬戸内しまなみ海道ちらしずし',
        maker='二葉', price=1836, kind='sushi',
        desc=('以串起今治和尾道的島波海道為名，散壽司就盛在像葫蘆一樣中間收窄的盒裡。',
              'Named for the Shimanami crossing between Imabari and Onomichi, this scattered sushi comes in a gourd-shaped box.',
              '今治と尾道を結ぶしまなみ海道の名を冠したちらしずし。くびれたひょうたん形の容器が目印。'),
        source=_FUTABA, shop=_FUTABA_SHOP, where=_IMABARI_PICKUP,
    ),
    dict(
        region='kyushu', station=('小倉', 'Kokura', '小倉'), name='まるごと辛子明太弁当',
        maker='かば田食品', price=1080, kind='seafood',
        desc=('先看飯上那張臉，再找找五官用了哪些配料。主角是一整條辛子明太子，魚卵一咬就迸開。',
              'A whole spicy mentaiko roe sac takes centre stage in a playful face made from the toppings.',
              'ふたを取ると顔が現れる遊び心のある盛り付け。主役は粒の弾ける辛子明太子が丸ごと1本。'),
        source=_JR_KYUSHU, shop=_JR_KYUSHU,
        where=('小倉站 VIERRA 的「おにぎり処かば田」。', 'Onigiri-dokoro Kabata at VIERRA Kokura.', '小倉駅のおにぎり処かば田VIERRA小倉店へ。'),
    ),
    dict(
        region='kyushu', station=('折尾', 'Orio', '折尾'), name='かしわめし(大)',
        maker='東筑軒', price=970, kind='meat',
        desc=('雞肉、蛋絲和海苔沿對角線排成三色。吃到下面，才發現米飯也吸飽了雞湯。',
              'Chicken, fine strips of egg and nori form diagonal bands over rice cooked in chicken broth.',
              '鶏肉、錦糸卵、海苔が斜めに並ぶ三色のかしわめし。下のご飯にも鶏のスープが染みている。'),
        source='https://tochikuken.co.jp/product/', shop='https://tochikuken.co.jp/store/',
        where=('JR 折尾站第 4、5 月台北口樓梯附近有立賣。週三、四公休，另有不定休，無法預留。',
               'Look for the vendor near the north stairs on platforms 4–5. Closed Wed, Thu and occasional other days. No holds.',
               'JR折尾駅4・5番ホーム北口階段付近の立売へ。水・木曜休み、ほかに不定休あり。取り置き不可。'),
    ),
    dict(
        region='kyushu', station=('博多', 'Hakata', '博多'), name='博多のおもてなし',
        maker='みかげ', price=1280, kind='local',
        desc=('雞肉炊飯和烤鮭明太子飯各吃一口，再試鯖魚與蘿蔔用米糠醬慢煮的福岡菜。',
              'Chicken rice and salmon-mentaiko rice come with a Fukuoka speciality, mackerel and daikon simmered in fermented rice bran.',
              'かしわめしと焼鮭明太ごはんに、福岡らしい鯖と大根のぬか炊きを合わせた一折。'),
        source=_JR_KYUSHU, shop=_JR_KYUSHU,
        where=('博多站的「駅弁当博多口」等店。', 'Look for the Ekibento Hakata-guchi shop at Hakata Station.', '博多駅の駅弁当博多口などで販売。'),
    ),
    dict(
        region='kyushu', station=('鳥栖', 'Tosu', '鳥栖'), name='長崎街道焼麦弁当',
        maker='中央軒', price=1380, kind='mixed',
        desc=('中央軒把 1913 年推出的雞肉飯，和 1956 年上市的燒賣，放在同一盒。招牌上的「焼麦」就是燒賣。',
              'Chuoken pairs its chicken rice from 1913 with the shumai dumplings it introduced in 1956. Look for 焼麦 on the wrapper.',
              '中央軒が1913年に売り出したかしわめしに、1956年生まれの焼麦（シャオマイ）を添えた鳥栖の名物。'),
        source='https://chuohken.com/bento/nagasaki-kaido-shaomai-bento/', shop=_JR_KYUSHU,
        where=('鳥栖、新鳥栖兩站的站內販賣部。', 'Kiosks inside Tosu and Shin-Tosu stations.', '鳥栖駅・新鳥栖駅の構内売店へ。'),
    ),
    dict(
        region='kyushu', station=('有田', 'Arita', '有田'), name='佐賀牛入り 有田焼カレー（小）',
        maker='有田テラス', price=2300, kind='local',
        desc=('佐賀牛、縣產米和起司藏在 28 種香料的焗烤咖哩裡。吃完別丟，這只小碗是有田燒。',
              'Baked curry combines Saga beef and local rice with cheese and 28 spices. Keep the small Arita porcelain bowl.',
              '佐賀牛と県産米を使い、28種類のスパイスとチーズをきかせた焼きカレー。食後は小さな有田焼の器が残る。'),
        source=_JR_KYUSHU, shop=_JR_KYUSHU,
        where=('有田站內的「有田銘品館」。', 'Arita Meihinkan inside Arita Station.', '有田駅構内の有田銘品館へ。'),
    ),
    dict(
        region='kyushu', station=('長崎', 'Nagasaki', '長崎'), name='坂本屋 角煮めし',
        maker='坂本屋', price=980, kind='meat',
        desc=('長崎料理旅館坂本屋把招牌角煮搬進車站，滷得入味的豬肉切塊配飯。',
              'Nagasaki’s long-established Sakamotoya inn serves its braised pork over rice in a travel box.',
              '長崎の料亭旅館、坂本屋の味を駅弁で。じっくり煮た豚の角煮をご飯と一緒に味わえる。'),
        source=_JR_KYUSHU, shop=_JR_KYUSHU,
        where=('長崎站的全家便利商店「JR長崎駅店」。', 'FamilyMart JR Nagasaki Station branch.', 'ファミリーマートJR長崎駅店へ。'),
    ),
    dict(
        region='kyushu', station=('大分', 'Oita', '大分'), name='おおいた和牛ステーキ弁当',
        maker='F＆Tホールディングス', price=1850, kind='meat',
        desc=('來自大分高原的和牛煎成牛排，用醬油為底的甜鹹醬汁襯托瘦肉的鮮味。',
              'Oita wagyu steak from the highlands comes with a sweet soy sauce that brings out the flavour of the lean meat.',
              '高原で育ったおおいた和牛をステーキに。甘辛い醤油だれが赤身のうまみを引き立てる。'),
        source=_JR_KYUSHU, shop=_JR_KYUSHU,
        where=('大分站「豊後湯布院牛 うまい庵」。', 'Bungo Yufuin-gyu Umaian at Oita Station.', '大分駅の豊後湯布院牛 うまい庵へ。'),
    ),
    dict(
        region='kyushu', station=('熊本', 'Kumamoto', '熊本'), name='栗めし',
        maker='人吉駅弁やまぐち', price=1380, kind='local',
        desc=('人吉來的栗子飯，日式高湯飯上鋪和栗和干瓢。配菜的芥末蓮藕讓栗子的甜味更明顯。',
              'Japanese chestnuts and seasoned gourd strips top this dashi rice from Hitoyoshi. Mustard lotus root cuts through the sweetness.',
              '人吉の栗めしは、だしご飯に和栗とかんぴょうをのせる。辛子蓮根を挟むと栗の甘さが際立つ。'),
        source=_JR_KYUSHU, shop=_JR_KYUSHU,
        where=('熊本站新幹線口的全家「銘品蔵熊本駅新幹線口店」，JR 九州也列出博多站。',
               'FamilyMart Meihingura at Kumamoto Station’s Shinkansen entrance. JR Kyushu also lists Hakata Station.',
               'ファミリーマート銘品蔵熊本駅新幹線口店へ。JR九州は博多駅での販売も案内。'),
    ),
    dict(
        region='kyushu', station=('鹿兒島中央', 'Kagoshima-Chuo', '鹿児島中央'), name='げんこつ黒豚角煮重',
        maker='松栄軒', price=1650, kind='meat',
        desc=('「げんこつ」指拳頭。鹿兒島黑豬的角煮就是這麼大一塊，幾乎把底下的飯蓋滿。',
              'Genkotsu means fist. The name hints at the size of the braised Kagoshima black pork sitting over the rice.',
              '名前の通り、げんこつほどの鹿児島黒豚の角煮がご飯を覆う。こってりした煮汁まで味わいたい。'),
        source=_JR_KYUSHU, shop=_JR_KYUSHU,
        where=('鹿兒島中央站的「鹿児島銘品蔵」等店。', 'Kagoshima Meihingura at Kagoshima-Chuo Station.', '鹿児島中央駅の鹿児島銘品蔵などで販売。'),
    ),
    dict(
        region='kyushu', station=('宮崎', 'Miyazaki', '宮崎'), name='上等椎茸めし',
        maker='宮崎駅弁当', price=1300, kind='local',
        desc=('宮崎縣產的厚香菇用店家代代添補的滷汁煮透，底下的高湯飯也帶著菇香。',
              'Thick local shiitake simmer in a braising sauce replenished since the shop opened, then go over dashi rice.',
              '創業時から継ぎ足してきた煮汁で肉厚な宮崎県産椎茸を煮含め、だしご飯に合わせた一折。'),
        source=_JR_KYUSHU, shop=_JR_KYUSHU,
        where=('宮崎站剪票口前。', 'In front of the ticket gate at Miyazaki Station.', '宮崎駅の改札口前で販売。'),
    ),
]
