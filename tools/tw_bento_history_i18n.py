"""English and Japanese editions of the railway bento stories."""

if __package__:
    from .tw_bento_history import HISTORY, LOCAL
else:
    from tw_bento_history import HISTORY, LOCAL


def _edition(rows, key, translations):
    """Keep each story paired with its original citation, even after reordering."""
    result = []
    for row in rows:
        label, title, body = translations[row[key]]
        result.append({key: label, "title": title, "body": body, "source": row["source"]})
    return result


EN_HISTORY = _edition(HISTORY, "year", {
    "1908–1914": (
        "1908–1914",
        "Ten and a half hours on the train. What’s for lunch?",
        "Taiwan’s Western Trunk Line opened in 1908. Even in 1914, a trip from Taipei to Kaohsiung took about "
        "ten and a half hours. Accounts from 1909 describe vendors selling mandarins and boiled duck eggs at "
        "stations. By 1914, travelers could read about boxed meals of Japanese or Taiwanese rice with side dishes.",
    ),
    "1956–1961": (
        "1956–1961",
        "The pork chop goes back in the pot",
        "Private contractors sold railway bentos during Japanese rule and in the early postwar years. "
        "Taiwan Railways later joined them. On April 11, 1956, Tao Delin introduced a Jiangsu and Zhejiang dish "
        "of fried pork chop with vegetable rice. In 1961, Lin Huochai began braising the chops after frying them. "
        "That extra step gave the railway’s pork chop bento its familiar flavor.",
    ),
    "1970 年代": (
        "1970s",
        "Please return the lunch box",
        "An aluminum lunch box at the National Museum of Taiwan History bears two warnings on either side of "
        "the railway emblem on its lid. The box belonged to the railway and was for official use only. Staff "
        "collected and washed the boxes for the next passengers. Washing took time, and some boxes went home "
        "with travelers. In 1979, Taiwan Railways switched to foam containers.",
    ),
    "2012": (
        "2012",
        "Why one winning recipe couldn’t please everyone",
        "Taiwan Railways held a contest to find its best braised pork chop. Xie Binghong from the Qidu kitchen "
        "won, and railway kitchens across Taiwan briefly adopted his recipe. Regulars noticed the change and "
        "asked for their old favorites back. The railway let each kitchen return to its own recipe, keeping "
        "regional variations on the menu.",
    ),
    "2015–2016": (
        "2015–2016",
        "A bento with your ticket",
        "Taiwan Railways invited vendors from Taiwan and abroad to its first railway bento festival at the "
        "2015 Taiwan Culinary Exhibition. In May 2016, it began testing online meal orders alongside ticket "
        "reservations. Passengers could have lunch delivered to their seats, and kitchens knew in advance "
        "how many meals to prepare.",
    ),
    "2021": (
        "2021",
        "A bento just for the Tengyun Cabin",
        "On the new EMU3000 Tze-Chiang Express, passengers in the business-class Tengyun Cabin could choose "
        "their refreshments in advance. The five options that year included ice cream, pastries, crackers "
        "and a special Taiwan Railways bento. Attendants brought the bento to passengers’ seats. Station "
        "counters didn’t sell it.",
    ),
})

JA_HISTORY = _edition(HISTORY, "year", {
    "1908–1914": (
        "1908〜1914年",
        "10時間半の汽車旅、昼食はどこで？",
        "1908年に台湾の縦貫線が全通してから6年後の1914年も、台北から高雄までは片道およそ10時間半。"
        "1909年の記録には、駅でみかんやゆでたアヒルの卵を売り歩く様子が登場します。"
        "1914年には、日本米か台湾米で炊いたご飯におかずを添えた駅弁の記述も見られます。",
    ),
    "1956–1961": (
        "1956〜1961年",
        "揚げた排骨を、もう一度鍋へ",
        "日本統治時代から戦後しばらくまで、駅弁の販売は民間業者が請け負い、のちに台湾鉄路（台鉄）も加わりました。"
        "1956年4月11日、陶徳麟が江蘇・浙江風の菜飯に揚げた排骨を添えた弁当を発売。"
        "1961年に林火柴が揚げた豚肉をさらに煮込むようになり、おなじみの台鉄の排骨弁当が生まれました。",
    ),
    "1970 年代": (
        "1970年代",
        "食べ終えたら弁当箱は返却を",
        "国立台湾歴史博物館には、台鉄のアルミ製弁当箱が残っています。ふたの局章の両脇には「鐵路公物」「請勿私用」の文字。"
        "鉄道の備品なので、食後は回収し、洗って次の乗客に使っていました。"
        "洗う手間がかかり、持ち帰る人も多かったため、台鉄は1979年に発泡スチロールの容器に切り替えました。",
    ),
    "2012": (
        "2012年",
        "優勝した排骨の味が全土に定着しなかった理由",
        "台鉄が各地の料理人を集めて開いた排骨の味比べで、七堵の弁当調理場の謝秉宏が優勝しました。"
        "台鉄は一時、各地の厨房で七堵のレシピを採用しましたが、味の変化に気づいた常連客から元に戻してほしいとの声が。"
        "各厨房が以前の作り方に戻り、同じ排骨弁当にも土地ごとの味が残りました。",
    ),
    "2015–2016": (
        "2015〜2016年",
        "乗車券と一緒にお弁当も予約",
        "2015年、台鉄は「台湾美食展」に国内外の業者を招き、第1回鉄道弁当フェスティバルを開催しました。"
        "翌年5月には、インターネットで乗車券を予約する際に弁当も注文できるサービスを試験的に開始。"
        "乗客は座席で弁当を受け取れ、厨房では必要な食数をあらかじめ把握できるようになりました。",
    ),
    "2021": (
        "2021年",
        "新自強号のビジネスクラス限定弁当",
        "台鉄は新自強号（EMU3000型）のビジネスクラス「騰雲座艙」で、乗車前に軽食を選べるサービスを始めました。"
        "当時の選択肢は5種類。アイスクリームや焼き菓子、クラッカーに加え、この車両専用の台鉄弁当もありました。"
        "係員が座席まで届ける弁当で、駅の売店では買えませんでした。",
    ),
})

EN_LOCAL = _edition(LOCAL, "place", {
    "基隆七堵": (
        "Qidu, Keelung",
        "Charcoal-grilled fish cake from the Qidu kitchen",
        "Taiwan Railways’ own kitchens make local specialties, too. The September 2022 issue of its quarterly "
        "magazine featured Qidu’s Tengyun Cabin bento. Alongside the pork chop was a Keelung favorite, "
        "charcoal-grilled chikuwa fish cake. The kitchen mixed three colors of quinoa into the rice. "
        "In Taichung’s version, the pork chop came with spotted mackerel.",
    ),
    "新北福隆": (
        "Fulong, New Taipei",
        "One station, many Fulong bentos",
        "In the days when the railway sold its own bentos and let private vendors sell on the platform, "
        "a local style took shape in Fulong. Several shops near the station serve it, and the first is hard "
        "to trace. A typical box has two slices of braised pork over rice, with sausage, pressed tofu, "
        "a braised egg and pickled mustard greens. Each shop prepares the sides a little differently.",
    ),
    "臺東池上": (
        "Chishang, Taitung",
        "From the platform to a local museum",
        "The Chishang bento museum traces one shop’s history to 1939, when it sold boxed meals to passengers "
        "on the Hualien–Taitung line. The shop took the name Wu-Tau Chishang in 1999 and later worked with "
        "the township and local residents to open the museum. Exhibits recreate the platform trade and show "
        "how the shop selects rice, cooks it and pairs it with side dishes.",
    ),
    "臺東關山": (
        "Guanshan, Taitung",
        "Guanshan rice by the station",
        "Guanshan lies between the Central and Coastal mountain ranges. Rice became the town’s main crop "
        "after the Guanshan irrigation canal opened in 1960. In 2017, Taiwan’s agricultural travel site "
        "featured Yuanchang Guanshan Bento across from the station. The shop served locally grown No. 139 "
        "rice with greens, pickled cucumber and eggs braised in its own kitchen.",
    ),
    "嘉義奮起湖": (
        "Fenqihu, Chiayi",
        "Lunch during a stop for coal and water",
        "Steam engines on the Alishan Forest Railway stopped at Fenqihu for coal and water. Vendors walked "
        "along the carriages selling food to passengers. By the 1960s, trains in both directions reached the "
        "village around noon. Local families began making boxed lunches to meet them, timing their cooking "
        "to the mountain railway’s schedule.",
    ),
})

JA_LOCAL = _edition(LOCAL, "place", {
    "基隆七堵": (
        "基隆市・七堵",
        "台鉄の厨房から、炭火焼きのちくわを一品",
        "台鉄直営の鉄道レストランにもご当地メニューがあります。台鉄の季刊誌『靚道』2022年9月号によると、"
        "七堵の厨房が「騰雲座艙」向けに作った排骨弁当には、基隆名物の炭火焼きちくわ「吉古拉」が入り、ご飯には3色のキヌアが。"
        "同じ号で紹介された台中の弁当は、排骨にゴマサバを添えていました。",
    ),
    "新北福隆": (
        "新北市・福隆",
        "駅前の店ごとに違う福隆弁当",
        "かつて鉄路局は自前の弁当を売る一方、民間の売り子にもホームでの販売を認めていました。"
        "福隆駅の周りには福隆弁当を掲げる店が何軒もあり、どの店が元祖かを確かめるのは困難です。"
        "白いご飯に豚の角煮を二切れ。脇を固める腸詰めや干し豆腐、煮卵、高菜漬けにも店ごとの味があります。",
    ),
    "臺東池上": (
        "台東県・池上",
        "ホームで売った「飯包」を伝える資料館",
        "池上飯包文化故事館によると、1939年にはすでに池上の業者がホームで花東線の乗客に弁当を売っていました。"
        "この老舗は1999年に「悟饕池上飯包」と改名し、のちに地元の役場や住民と協力して資料館を開設。"
        "館内では当時の立ち売りの様子を再現し、米の選び方や炊き方、おかずの組み合わせも紹介しています。",
    ),
    "臺東關山": (
        "台東県・関山",
        "駅前の弁当で味わう関山米",
        "中央山脈と海岸山脈に挟まれた関山では、1960年に農業用水路「関山大圳」が開通し、米が主要な農産物になりました。"
        "農業観光サイト「農業易遊網」が2017年に紹介したのが、駅前の「源昌關山便當」です。"
        "地元で育てた139号米に、青菜やキュウリの漬物、自家製の煮卵を添えていました。",
    ),
    "嘉義奮起湖": (
        "嘉義県・奮起湖",
        "蒸気機関車の給水時間が、山里の昼食時",
        "奮起湖は阿里山森林鉄道の中継駅です。蒸気機関車が水と石炭を補給する間、売り子が車両の外を歩いて乗客に食べ物を売っていました。"
        "1960年代には山を上る列車も下る列車も昼前後に到着したため、地元の人たちが時刻表に合わせて弁当を作り、売るようになりました。",
    ),
})
