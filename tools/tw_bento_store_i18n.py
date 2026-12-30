"""英文與日文找店提示，搭配 tw_bento_stores 的中文門市招牌顯示。"""

STATIONS = {
    '基隆': 'Keelung',
    '七堵': 'Qidu',
    '汐止': 'Xizhi',
    '南港': 'Nangang',
    '松山': 'Songshan',
    '臺北': 'Taipei',
    '板橋': 'Banqiao',
    '樹林': 'Shulin',
    '桃園': 'Taoyuan',
    '中壢': 'Zhongli',
    '新竹': 'Hsinchu',
    '臺中': 'Taichung',
    '高鐵臺中': 'THSR Taichung',
    '彰化': 'Changhua',
    '嘉義': 'Chiayi',
    '臺南': 'Tainan',
    '高鐵臺南': 'THSR Tainan',
    '新左營': 'Xinzuoying',
    '高鐵左營': 'THSR Zuoying',
    '高雄': 'Kaohsiung',
    '鳳山': 'Fengshan',
    '屏東': 'Pingtung',
    '羅東': 'Luodong',
    '花蓮': 'Hualien',
    '臺東': 'Taitung',
}

STORES_I18N = {
    # 訂餐聯絡處
    '臺北餐旅分處（臺北）': (
        'Taipei Catering Division · Taipei, 3 Beiping W. Rd., Zhongzheng District',
        '台北餐旅分処・台北｜台北市中正区北平西路3号'),
    '臺北餐旅分處（七堵）': (
        'Taipei Catering Division · Qidu, 2F, 2 Dongxin St., Qidu District, Keelung',
        '台北餐旅分処・七堵｜基隆市七堵区東新街2号2階'),
    '臺中餐旅分處': (
        'Taichung Catering Division · 1 Taiwan Blvd., Sec. 1, Central District, Taichung',
        '台中餐旅分処｜台中市中区台湾大道一段1号'),
    '高雄餐旅分處': (
        'Kaohsiung Catering Division · 318 Jianguo 2nd Rd., Sanmin District, Kaohsiung',
        '高雄餐旅分処｜高雄市三民区建国二路318号'),
    '花蓮餐旅分處（花蓮）': (
        'Hualien Catering Division · Hualien, 110 Guolian 1st Rd., Hualien City',
        '花蓮餐旅分処・花蓮｜花蓮市国聯一路110号'),
    '花蓮餐旅分處（臺東）': (
        'Hualien Catering Division · Taitung, 602 Lane 101, Yanwan Rd., Taitung City',
        '花蓮餐旅分処・台東｜台東市岩湾路101巷602号'),

    # 北部
    '台鐵便當本舖基隆店': (
        'Railway Bento Keelung · South concourse, beside the ticket gates',
        '台鉄弁当本舗 基隆店｜南駅舎のコンコース、改札横'),
    '台鐵便當本舖七堵店': (
        'Railway Bento Qidu · Inside the station beside 7-Eleven',
        '台鉄弁当本舗 七堵店｜駅構内のセブンイレブン横'),
    '台鐵便當本舖汐止台': (
        'Railway Bento Xizhi · 2F, by the ticket gates',
        '台鉄弁当本舗 汐止売り場｜2階改札前'),
    '南港夢工場': (
        'Nangang Dream Workshop · B2, next to Starbucks',
        '南港夢工場｜地下2階、スターバックス横'),
    '松山夢工場': (
        'Songshan Dream Workshop · Opposite the information desk, beside Shun Cheng Bakery',
        '松山夢工場｜案内所の正面、順成蛋糕の隣'),
    '臺鐵便當舖 1 號店': (
        'Railway Bento No. 1 · 1F, West Exit 3',
        '台鉄弁当 1号店｜1階、西3門'),
    '臺鐵便當本舖 2 號店': (
        'Railway Bento No. 2 · B1, near the THSR ticket counters and Breeze souvenir shops',
        '台鉄弁当本舗 2号店｜地下1階、高鉄のきっぷ売り場と微風のお土産売り場の近く'),
    '臺鐵便當本舖 3 號店': (
        'Railway Bento No. 3 · B1, beside the northeast Taiwan Railway exit gates',
        '台鉄弁当本舗 3号店｜地下1階、台鉄の北東側出口改札横'),
    '臺鐵便當本舖 4 號店': (
        'Railway Bento No. 4 · B3, beside the Taiwan Railway gates in the transfer concourse',
        '台鉄弁当本舗 4号店｜地下3階、乗り換えエリアの台鉄改札横'),
    '臺鐵便當本舖 5 號店': (
        'Railway Bento No. 5 · B1, near the northwest Taiwan Railway exit gates',
        '台鉄弁当本舗 5号店｜地下1階、台鉄の北西側出口改札付近'),
    '台北夢工場': (
        'Taipei Dream Workshop · West Exit 3',
        '台北夢工場｜西3門'),
    '臺鐵便當本舖板橋店': (
        'Railway Bento Banqiao · B1, beside the Taiwan Railway gates',
        '台鉄弁当本舗 板橋店｜地下1階、台鉄改札横'),
    '台鐵便當本舖樹林店': (
        'Railway Bento Shulin · 3F, opposite the ticket gates, beside FamilyMart',
        '台鉄弁当本舗 樹林店｜3階改札の向かい、ファミリーマート横'),
    '臺鐵便當本舖桃園店': (
        'Railway Bento Taoyuan · 2F, beside the Taiwan Railway ticket counters',
        '台鉄弁当本舗 桃園店｜2階、台鉄のきっぷ売り場横'),
    '臺鐵便當本舖中壢台': (
        'Railway Bento Zhongli · 2F, beside the Taiwan Railway gates',
        '台鉄弁当本舗 中壢売り場｜2階、台鉄改札横'),
    '新竹店 1 號': (
        'Hsinchu No. 1 · Hsinchu Station on Taiwan Railway',
        '新竹1号店｜台鉄新竹駅'),

    # 中部
    '台中店 1 號': (
        'Taichung No. 1 · 2F, Taiwan Railway Taichung Station',
        '台中1号店｜台鉄台中駅2階'),
    '台中高鐵店': (
        'THSR Taichung shop · Main concourse, Exit 1A',
        '高鉄台中店｜駅コンコース、1A出入口'),
    '彰化店 1 號': (
        'Changhua No. 1 · Changhua Station on Taiwan Railway',
        '彰化1号店｜台鉄彰化駅'),

    # 南部
    '嘉義店': (
        'Chiayi shop · Station concourse, 528 Zhongshan Rd.',
        '嘉義店｜中山路528号、駅コンコース'),
    '台南店': (
        'Tainan shop · Inside the Platform 1 ticket gates, 4 Beimen Rd., Sec. 2',
        '台南店｜北門路二段4号、1番ホーム改札内'),
    '台南高鐵店': (
        'THSR Tainan shop · 2F, high-speed rail station, 100 Guiren Blvd.',
        '高鉄台南店｜帰仁大道100号、高鉄駅2階'),
    '新左營店': (
        'Xinzuoying shop · 2F, beside the Taiwan Railway gates at 1 Zhanqian N. Rd.',
        '新左営店｜站前北路1号、台鉄2階改札横'),
    '左營高鐵店': (
        'THSR Zuoying shop · 2F, high-speed rail station, 1 Zhanqian N. Rd.',
        '高鉄左営店｜站前北路1号、高鉄駅2階'),
    '高雄東側店': (
        'Kaohsiung East shop · B1, East Exit 6',
        '高雄東側店｜地下1階、東6門'),
    '鳳山便當體驗店': (
        'Fengshan Bento Experience Store · Bento Experience Center, 222 Caojin Rd.',
        '鳳山弁当体験店｜曹謹路222号、弁当体験館'),
    '屏東店 1 號': (
        'Pingtung No. 1 · 1F concourse, 62 Gongyong Rd.',
        '屏東1号店｜公勇路62号、1階コンコース'),

    # 東部
    '台鐵便當本舖羅東店': (
        'Railway Bento Luodong · 2F, diagonally opposite the ticket counters',
        '台鉄弁当本舗 羅東店｜2階、きっぷ売り場の斜め向かい'),
    '花蓮台鐵夢工場': (
        'Hualien Railway Dream Workshop · Diagonally opposite the ticket counters',
        '花蓮台鉄夢工場｜きっぷ売り場の斜め向かい'),
    '臺東車站': (
        'Taitung Station · Directly opposite the ticket counters',
        '台東駅売り場｜きっぷ売り場の正面'),

    # 暫停販售
    '高雄西側店': (
        'Kaohsiung West shop · B1, West Exit 1',
        '高雄西側店｜地下1階、西1門'),
    '鳳山店': (
        'Fengshan shop · Beside the 1F concourse, 137 Caogong Rd.',
        '鳳山店｜曹公路137号、1階コンコース横'),
}
