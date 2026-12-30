"""臺鐵便當食材與購買提醒，以官方商品頁識別各地同名商品。"""

_BASE = "https://www.railway.gov.tw/tra-tip-web/tip/tip004/tip421/dishes/"
_TAIPEI = ("Limited at lunch and dinner. Reserve two days ahead, offline only.",
           "昼夕数量限定。予約は2日前まで、ネット注文不可。")
_TWO = ("Limited in shops at lunch and dinner. Reserve two days ahead.",
        "売店で昼夕数量限定。予約は2日前まで。")
_CENTRAL = ("On board at lunch and dinner. No online orders on the product page.",
            "車内で昼夕に販売。商品ページでの注文はできません。")
_LUNCH = ("Limited lunch service. Call one day ahead to reserve.",
          "昼のみ数量限定。電話予約は前日まで。")
_DINNER = ("Limited dinner service. Call one day ahead to reserve.",
           "夕食のみ数量限定。電話予約は前日まで。")
_BOTH = ("Limited at lunch and dinner. Call one day ahead to reserve.",
         "昼夕数量限定。電話予約は前日まで。")
_ONLINE = ("Order on the product page.", "商品ページから注文できます。")
_TRAIN = ("On board. No online orders on the product page.",
          "車内販売。商品ページでの注文はできません。")


def _meal(en, ja, note=None):
    if note:
        return f"{en} {note[0]}", ja + note[1]
    return en, ja


FOOD = {
    # 臺北
    _BASE + "4179": _meal(
        "Hoki fillet with milkfish balls and Taiwanese rice. Watch for bones.",
        "ホキの切り身にサバヒーのつみれと台湾米。小骨にご注意ください。", _TAIPEI),
    _BASE + "4121": _meal(
        "Braised pork chop, tender tofu skin with red quinoa, vegetables and multigrain rice.",
        "豚の排骨に、赤キヌア入りのやわらかい湯葉、彩り野菜と五穀ご飯。", _TAIPEI),
    _BASE + "35": _meal(
        "Chicken leg with egg and white rice in a round box.",
        "丸い紙箱に鶏もも肉、卵と白ご飯。", _TAIPEI),
    _BASE + "37": _meal(
        "Fried then braised pork chop over rice cooked with dried shrimp and fried shallots.",
        "揚げてから煮込んだ排骨と、干しエビと揚げエシャロットの炊き込みご飯。", _TAIPEI),
    _BASE + "1084": _meal(
        "Taiwanese pork belly with egg and rice.",
        "台湾産豚バラ肉の煮込みに卵と白ご飯。", _TAIPEI),
    _BASE + "1185": _meal(
        "Taiwanese pork chop, tofu skin and egg on rice.",
        "台湾産豚肉の排骨、湯葉、卵と白ご飯。", _TWO),
    _BASE + "1285": _meal(
        "Braised soy patty with rice. Ovo-vegetarian, made on a shared line.",
        "大豆ミートの煮込みとご飯。卵を使うベジタリアン向け。専用の製造ラインではありません。", _TAIPEI),
    _BASE + "1565": _meal(
        "Boneless chicken thigh simmered with ginger, scallion and rice wine, finished with scallion oil.",
        "骨を外した鶏もも肉をしょうが、ねぎ、米酒で煮て、ねぎ油で仕上げます。", _TAIPEI),
    _BASE + "1566": _meal(
        "Multigrain rice with peppers and edamame, king oyster mushrooms and baby corn. Shared production line.",
        "彩りピーマンと枝豆入りの五穀ご飯に、エリンギとヤングコーン。専用の製造ラインではありません。", _TAIPEI),
    _BASE + "1985": _meal(
        "Taiwanese pork chop with tofu skin, egg and rice. On board. Reserve two days ahead. No online orders on the product page.",
        "台湾産豚肉の排骨に湯葉、卵とご飯。車内販売。予約は2日前まで。商品ページでの注文はできません。"),
    _BASE + "1986": _meal(
        "Rice, tofu skin and sides. Shared line. Limited on board and in shops at lunch and dinner. Reserve two days ahead, offline only.",
        "湯葉とご飯に副菜。共通の製造ラインを使用。車内・売店で昼夕数量限定。予約は2日前まで、ネット注文不可。"),
    _BASE + "3919": _meal(
        "Glazed chicken pieces with tofu skin, egg and rice.",
        "鶏肉のたれ焼きに湯葉、卵と白ご飯。", _TAIPEI),

    # 七堵
    _BASE + "1345": _meal(
        "Pork chop, tofu skin, egg and pickles. Limited in shops at lunch and dinner. Reserve three days ahead.",
        "排骨、湯葉、卵と漬物。売店で昼夕数量限定。予約は3日前まで。"),
    _BASE + "1906": _meal(
        "Braised pork chop with egg, soy products and pickles. Contains fish. Limited on board at lunch and dinner. Reserve three days ahead, offline only.",
        "豚の排骨、卵、大豆製品と漬物。魚を含みます。車内で昼夕数量限定。予約は3日前まで、ネット注文不可。"),
    _BASE + "1907": _meal(
        "Rice and tofu skin. Listed as vegan, made on a shared line.",
        "白ご飯と湯葉。全素表記で、製造ラインは他の弁当と共通です。", _TRAIN),
    _BASE + "2065": _meal(
        "Chicken leg, egg, soy products and seasonal vegetables. Limited in shops at lunch and dinner. No online orders.",
        "鶏もも肉、卵、大豆製品と旬の野菜。売店で昼夕数量限定。ネット注文不可。"),
    _BASE + "2285": _meal(
        "Braised soy patty with Taiwanese rice. Ovo-vegetarian.",
        "大豆ミートの煮込みと台湾米。卵を使うベジタリアン向け。", _ONLINE),
    _BASE + "2286": _meal(
        "Purple rice with Job’s tears and chickpeas, tofu skin and shiitake. Limited in shops at dinner only. Reserve five days ahead, offline only.",
        "紫米にハトムギ、ひよこ豆、湯葉としいたけ。売店で夕食のみ数量限定。予約は5日前まで、ネット注文不可。"),

    # 臺中
    _BASE + "1987": _meal(
        "Pork chop with braised egg, tofu skin, vegetables and fried sides or fish cakes.",
        "排骨、煮卵、湯葉、野菜に、揚げ物または魚の練り物。", _CENTRAL),
    _BASE + "1988": _meal(
        "Vegetarian calamari-style rings, tofu skin, seasonal vegetables and rice.",
        "植物性のイカ風リングに湯葉、旬の野菜とご飯。", _CENTRAL),
    _BASE + "2365": _meal(
        "Chicken leg, braised egg and vegetables with fried sides or fish cakes. Limited at lunch and dinner. Reserve one day ahead, offline only.",
        "鶏もも肉と煮卵、野菜に、揚げ物または魚の練り物。昼夕数量限定。予約は前日まで、ネット注文不可。"),
    _BASE + "1465": _meal(
        "Pork chop, tofu skin, egg and greens with fried sides or fish cakes. Limited at lunch and dinner. Reserve one day ahead.",
        "排骨、湯葉、煮卵と野菜に、揚げ物または魚の練り物。昼夕数量限定。予約は前日まで。"),
    _BASE + "2045": _meal(
        "Vegan meal with tofu skin, mock calamari rings and greens. In shops at lunch and dinner. Reserve one day ahead.",
        "湯葉、精進イカ風リング、旬の野菜の全素弁当。昼夕に売店で販売。予約は前日まで。"),
    _BASE + "4039": _meal(
        "Glazed eel with carrot and shredded egg. Watch for fine bones. Limited in shops at lunch and dinner, no online orders.",
        "うなぎの蒲焼きににんじん入りの錦糸卵。小骨にご注意ください。売店で昼夕数量限定、ネット注文不可。"),

    # 高雄
    _BASE + "1965": _meal(
        "Pork chop, braised egg, fish cake and lemon chicken. Limited on board at lunch and dinner. Call one day ahead to reserve.",
        "排骨、煮卵、さつま揚げとレモン風味の鶏肉。車内で昼夕数量限定。電話予約は前日まで。"),
    _BASE + "4120": _meal(
        "Glazed and plain grilled eel with red quinoa rice and a cuttlefish and shrimp patty. Limited lunch at the Fengshan bento experience shop only. Call one day ahead to reserve.",
        "うなぎの蒲焼きと白焼きに赤キヌアご飯、イカとエビのカツ。鳳山の弁当体験店で昼のみ数量限定。電話予約は前日まで。"),
    _BASE + "4040": _meal(
        "Pork chop, Tainan shrimp roll, sausage and milkfish balls with a crisp pickled plum.",
        "排骨、台南のエビ巻き、ソーセージ、サバヒーのつみれと梅嶺のカリカリ梅。", _LUNCH),
    _BASE + "2005": _meal(
        "Vegetarian fish-style cutlet, yam roll and vegetable tofu. On board only, unavailable at station counters. Call one day ahead to reserve.",
        "精進魚風カツ、山芋巻きと野菜入り豆腐。車内限定で駅売店にはありません。電話予約は前日まで。"),
    _BASE + "4119": _meal(
        "Glazed and plain grilled eel with shredded egg. Limited lunch at Kaohsiung East, Xinzuoying, HSR Zuoying, Tainan New Station and Pingtung. Call one day ahead to reserve.",
        "うなぎの蒲焼きと白焼きに錦糸卵。高雄東側、新左営、左営高鉄、台南新駅、屏東で昼のみ数量限定。電話予約は前日まで。"),
    _BASE + "1527": _meal(
        "Pork chop and fish fillet with braised egg and cuttlefish roll.",
        "豚の排骨と魚の切り身に、煮卵とイカ巻き。", _BOTH),
    _BASE + "4059": _meal(
        "Pork chop over shallot and lard rice with braised egg and fish cakes.",
        "揚げエシャロットとラードのご飯に、排骨、煮卵と魚の練り物。", _DINNER),
    _BASE + "2185": _meal(
        "Braised chicken leg and capelin with egg and red quinoa rice.",
        "煮込んだ鶏もも肉とカラフトシシャモに、煮卵と赤キヌアご飯。", _DINNER),
    _BASE + "2325": _meal(
        "Five-grain rice with an ovo-vegetarian patty, taro ball and bamboo shoots.",
        "五穀ご飯に、卵を使った精進肉風パティ、タロイモ団子とたけのこ。", _BOTH),
    _BASE + "3839": _meal(
        "Vegan mushroom patty, yam roll and vegetable tofu with rice.",
        "きのこのカツ、山芋巻きと野菜入り豆腐の全素弁当。", _LUNCH),

    # 花蓮
    _BASE + "71": _meal(
        "A round box with pork chop, egg, dried tofu, fish cake and red pickled ginger.",
        "丸い箱に排骨、煮卵、干し豆腐、魚の練り物と紅しょうが。", _ONLINE),
    _BASE + "9": _meal(
        "Contains salted pork and fish cake, with egg, greens, dried tofu and kumquat.",
        "塩漬け豚肉と魚の練り物が入ります。煮卵、青菜、干し豆腐とキンカン添え。", _ONLINE),
    _BASE + "1686": _meal(
        "Three-cup chicken with basil, egg, dried tofu, greens and pickled ginger.",
        "台湾バジル香る鶏肉の三杯煮に、煮卵、干し豆腐、青菜と紅しょうが。", _ONLINE),
    _BASE + "18": _meal(
        "Vegan round box with king oyster mushrooms, tofu skin, peanuts, corn and vegetables.",
        "エリンギ、湯葉、ピーナッツ、とうもろこしと野菜の全素丸弁当。", _ONLINE),
    _BASE + "1385": _meal(
        "Roast chicken leg with egg, fish balls, dried tofu and corn.",
        "鶏もも肉のロースト、煮卵、魚のつみれ、干し豆腐ととうもろこし。", _ONLINE),
    _BASE + "1386": _meal(
        "Basil chicken and salted pork with shrimp fritters, broccoli and corn.",
        "バジル風味の鶏肉と塩漬け豚肉に、エビの揚げ物、ブロッコリーととうもろこし。", _ONLINE),
    _BASE + "3639": _meal(
        "Fried tofu, peanuts, radish, wood ear mushrooms, burdock and corn.",
        "油揚げ、ピーナッツ、大根、きくらげ、ごぼうととうもろこし。", _ONLINE),
    _BASE + "3619": _meal(
        "Glazed Taiwanese tilapia with egg, fish balls and broccoli. Watch for bones. Limited daily supply. Reserve three days ahead.",
        "台湾ティラピアの蒲焼き、煮卵、魚のつみれとブロッコリー。小骨にご注意ください。毎日数量限定、予約は3日前まで。"),
    _BASE + "1685": _meal(
        "Chicken with pickled peeled chilies, mushrooms, rolled omelet and plum-pickled radish.",
        "台湾の漬け唐辛子「剝皮辣椒」と鶏肉に、きのこ、卵焼きと梅漬け大根。", _ONLINE),
    _BASE + "1946": _meal(
        "Pork chop, egg, fish cake, greens and red pickled ginger.",
        "排骨、煮卵、魚の練り物、青菜と紅しょうが。", _TRAIN),
    _BASE + "1945": _meal(
        "Tofu skin, dried tofu, king oyster mushrooms, peanuts and corn.",
        "湯葉、干し豆腐、エリンギ、ピーナッツととうもろこし。", _TRAIN),

    # 臺東
    _BASE + "46": _meal(
        "Braised pork chop, fried billfish, milkfish and water chestnut balls, tofu and roselle.",
        "煮込み排骨、カジキのフライ、サバヒーとヒシの実のつみれ、豆腐とローゼル。", _ONLINE),
    _BASE + "1365": _meal(
        "Roast chicken leg with fried billfish, fish balls and roselle. No online orders. Check local availability.",
        "鶏もも肉のロースト、カジキのフライ、魚のつみれとローゼル。ネット注文不可。取扱店にご確認ください。"),
    _BASE + "1366": _meal(
        "Braised tofu and tofu skin with roast pumpkin, edamame, peanuts and shiitake.",
        "煮豆腐と湯葉に、焼きかぼちゃ、枝豆、ピーナッツとしいたけ。", _ONLINE),
    _BASE + "1825": _meal(
        "Salted pork and basa fish with bonito flakes from Chenggong, sweet potato and roselle ginger.",
        "塩漬け豚肉とバサの切り身に、成功産のかつお節、さつまいもとローゼル漬けしょうが。", _ONLINE),
    _BASE + "1925": _meal(
        "Braised pork chop, fried billfish, tofu, milkfish and water chestnut balls, and roselle.",
        "煮込み排骨、カジキのフライ、豆腐、サバヒーとヒシの実のつみれ、ローゼル。", _TRAIN),
    _BASE + "1926": _meal(
        "Tofu skin, braised tofu, roast pumpkin, shiitake, edamame and peanuts.",
        "湯葉、煮豆腐、焼きかぼちゃ、しいたけ、枝豆とピーナッツ。", _TRAIN),
    _BASE + "3879": _meal(
        "Braised pork shank and fried fish with cuttlefish balls and ginger pickled in dragon fruit. No online orders. Check local availability.",
        "豚すね肉の煮込みと魚のフライ、イカ団子にドラゴンフルーツ漬けしょうが。ネット注文不可。取扱店にご確認ください。"),
    _BASE + "4180": _meal(
        "Minced pork with pickled cucumber, fried billfish, egg, milkfish balls and preserved roselle.",
        "きゅうりの漬物入り豚そぼろ、カジキのフライ、煮卵、サバヒーのつみれとローゼルの砂糖漬け。", _ONLINE),
}
