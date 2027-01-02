"""In-game views in display order, with short labels for the three-position filmstrips."""

SCENES = {
    'model': (
        ('/art/arcade/n-gauge-1.jpg', 'engine', '花谷站', 'Hana Valley', '花谷駅'),
        ('/og/n-gauge.jpg', 'sun', '紅色桁橋', 'Truss bridge', 'トラス橋'),
        ('/art/arcade/n-gauge-3.jpg', 'sun', '駕駛席', 'Cab view', '運転席'),
    ),
    'roam': (
        ('/art/arcade/roam-1.jpg', 'leaves', '池上月台', 'Chishang', '池上駅'),
        ('/art/arcade/roam-2.jpg', 'sun', '關山戳章台', 'Stamp desk', '関山駅の印'),
        ('/art/arcade/roam-3.jpg', 'window', '車廂走道', 'On board', '車内'),
    ),
    'track': (
        ('/art/arcade/track-1.jpg', 'puff', '壽豐溪橋', 'River crossing', '川を渡る'),
        ('/art/arcade/track-2.jpg', 'tide', '江之島', 'Enoshima', '江の島'),
        ('/art/arcade/track-3.jpg', 'lantern', '嵐山暮色', 'Arashiyama', '夕暮れの嵐山'),
    ),
    'dispatch': (
        ('/art/arcade/dispatch-1.webp', 'beacon', '港灣燈塔', 'Lighthouse', '港の灯台'),
        ('/art/arcade/dispatch-2.webp', 'snow', '雪夜小鎮', 'Snowfall', '雪の町'),
        ('/art/arcade/dispatch-3.webp', 'pulse', '水都夜景', 'Canal lights', '水の都'),
    ),
    'lofi': (
        ('/art/lofi/coast.jpg', 'sunset', '海線日落', 'Sunset coast', '夕暮れの海'),
        ('/art/lofi/winter.jpg', 'snow', '雪山極光', 'Aurora', '雪山とオーロラ'),
        ('/art/lofi/summer.jpg', 'leaves', '夏日稻田', 'Rice fields', '夏の田園'),
    ),
    'zero': (
        ('/art/arcade/zero-1.webp', 'aurora', '花東極光', 'Aurora', '極光'),
        ('/art/arcade/zero-2.webp', 'sonic', '突破音障', 'Sonic boom', '音速突破'),
        ('/art/arcade/zero-3.webp', 'sky', '湘南上空', 'Flyby', '湘南の空'),
    ),
    'bento': (
        ('/art/arcade/bento-2.jpg', 'steam', '古早味排骨', 'Pork chop', 'パイコー'),
        ('/art/arcade/bento-1.jpg', 'steam', '鹽烤鮭魚', 'Salmon', '焼き鮭'),
        ('/art/arcade/bento-3.jpg', 'steam', '炸雙蝦', 'Fried shrimp', 'エビフライ'),
    ),
    'models': (
        ('/art/arcade/models-1.jpg', 'lamp', 'EMU800', 'EMU800', 'EMU800'),
        ('/art/arcade/models-2.jpg', 'sun', '江之電', 'Enoden', '江ノ電'),
        ('/art/arcade/models-3.jpg', 'window', 'N700ST', 'N700ST', 'N700ST'),
    ),
    'stamps': (
        ('/art/arcade/stamps-1.webp', 'pin', '彰化出發', 'Changhua', '彰化を出発'),
        ('/art/arcade/stamps-2.webp', 'stamp', '蓋紀念章', 'Stamping', '押印'),
        ('/art/arcade/stamps-3.webp', 'album', '集章冊', 'Album', 'スタンプ帳'),
    ),
}

# Showing a second angle in the banner keeps the first row of cards distinct.
FEATURES = {'all': ('model', 1), 'together': ('roam', 0),
            'challenge': ('track', 2), 'slow': ('lofi', 1)}
