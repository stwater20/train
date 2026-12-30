"""Verified Wikimedia Commons photographs and official menu links for western Japan."""

from urllib.parse import quote


PHOTOS = {
    'ひっぱりだこ飯': ('Hippari-dako_meshi_by_veroyama_in_Kobe_Meriken_Park,_Hyogo.jpg', 'veroyama', 2007, 'by/2.0'),
    'あなごめし弁当（並）': ('あなごめし（宮島口駅）.jpg', 'くろふね', 2015, 'by-sa/4.0'),
    '鯛めし弁当': ('鯛めし（今治駅）20220111-P1300537.jpg', 'くろふね', 2022, 'by/4.0'),
    # Tochikuken's large bento is square. The smaller size has an oblong box.
    'かしわめし(大)': ('Tochikuken_kashiwameshi003.jpg', '舌先現象になります', 2019, 'by/4.0'),
    '長崎街道焼麦弁当': ('長崎街道焼麦弁当（鳥栖駅）20240113-P1037118.jpg', 'くろふね', 2024, 'by/4.0'),
    '栗めし': ('Kurimeshi.jpg', 'Naru-W', 2005, 'by-sa/3.0'),
    '上等椎茸めし': ('上等椎茸めし20201121-P1130777.jpg', 'くろふね', 2020, 'by/4.0'),
}


def _item(url, name, section=''):
    """Link to the photographed item within a menu, retaining a fallback section."""
    return f'{url}#{section}:~:text={quote(name)}'


_MANEKI = 'https://www.maneki-co.com/products/ekiben/'
_ICHIMONJIYA = 'https://ichimonjiya.jp/product2'
_SHIKOKU = 'https://www.jr-shikoku.co.jp/jrs-station/kagawa/lunch_box/'
_FUTABA = 'https://www.futaba-b.com/' + quote('ホーム/駅弁-各種お弁当-仕出し/駅弁/')
_KYUSHU = 'https://www.jrkyushu.co.jp/train/ekiben/'

OFFICIAL = {
    'JR貨物コンテナ弁当 神戸のすきやき編': _item('https://www.awajiya.co.jp/bento/genre/teiban/', '神戸のすきやき編'),
    '但馬牛牛めし弁当': _item(_MANEKI, '但馬牛牛めし弁当'),
    'おかめ弁当': _item(_MANEKI, 'おかめ弁当'),
    '蟹としじみのもぐり寿し': _item(_ICHIMONJIYA, '蟹としじみのもぐり寿し'),
    '奥出雲味噌牛肉みそ玉丼': _item(_ICHIMONJIYA, '奥出雲味噌牛肉みそ玉丼'),
    'あなご飯': _item(_SHIKOKU, 'あなご飯'),
    '松山名物 醤油めし': _item(_SHIKOKU, '醤油めし'),
    '鯛めし弁当': _FUTABA + '#cc-m-12035081912',
    '瀬戸内しまなみ海道ちらしずし': _FUTABA + '#cc-m-12035137212',
    'まるごと辛子明太弁当': _item(_KYUSHU, 'まるごと辛子明太弁当', 'sec_fukuoka'),
    'かしわめし(大)': _item('https://tochikuken.co.jp/product/', 'かしわめし(大)', 'content2'),
    '博多のおもてなし': _item(_KYUSHU, '博多のおもてなし', 'sec_fukuoka'),
    '佐賀牛入り 有田焼カレー（小）': _item(_KYUSHU, '有田焼カレー（小）', 'sec_saga'),
    '坂本屋 角煮めし': _item(_KYUSHU, '坂本屋 角煮めし', 'sec_nagasaki'),
    'おおいた和牛ステーキ弁当': _item(_KYUSHU, 'ステーキ弁当', 'sec_oita'),
    '栗めし': _item(_KYUSHU, '栗めし', 'sec_kumamoto'),
    'げんこつ黒豚角煮重': _item(_KYUSHU, 'げんこつ黒豚角煮重', 'sec_kagoshima'),
    '上等椎茸めし': _item(_KYUSHU, '上等椎茸めし', 'sec_miyazaki'),
}
