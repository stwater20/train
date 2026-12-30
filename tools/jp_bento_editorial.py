"""Photographs, sources and translated field notes for the Japan guide."""
from html import escape
from urllib.parse import quote

# file, credit, year, CC identifier, size of local copy, caption
MEDIA = {
    'kama':('Tōge_no_Kamameshi.jpg','Conveyor belt sushi',2008,'by/2.0',1024,768,
        ('橫川的「峠の釜めし」','Tōge no Kamameshi from Yokokawa','横川の「峠の釜めし」')),
    'matsuri':('駅弁屋_祭.jpg','電車(新幹線)でゴー！',2024,'zero/1.0',1240,930,
        ('東京站「駅弁屋 祭」入口','Ekibenya Matsuri at Tokyo Station','東京駅「駅弁屋 祭」の入口')),
    'shumai':('Kiyoken_Shumai_Bento_2017-08.jpg','Qurren',2017,'by-sa/3.0',1240,932,
        ('崎陽軒的燒賣便當','Kiyoken’s Shiumai Bento','崎陽軒のシウマイ弁当')),
    'beef':('Beef_Domannaka.jpg','Miyuki Meinaka',2023,'by-sa/4.0',1240,835,
        ('米澤新杵屋的「牛肉どまん中」','Beef Domannaka from Shinkineya in Yonezawa','米沢の新杵屋「牛肉どまん中」')),
    'asahikawa':('Ekiben.jpg','shirokazan',2008,'by/2.0',1240,930,
        ('在旭川站買到的海鮮便當','A seafood bento bought at Asahikawa Station','旭川駅で買った海鮮駅弁')),
    'omi':('Omi_Beef_Rice_&_Matsusaka_Beef_Hamburg_Steak_Bento.jpg','Miyuki Meinaka',2022,'by-sa/4.0',1240,717,
        ('草津站的近江牛飯與松阪牛漢堡排便當','Omi beef and Matsusaka beef hamburger steak from Kusatsu','草津駅の近江牛めしと松阪牛焦がしハンバーグ弁当')),
}

def credit(key):
    name,author,year,license_id,w,h,labels=MEDIA[key]
    source='https://commons.wikimedia.org/wiki/File:'+quote(name)
    if license_id=='zero/1.0':
        return source,'CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/'
    return source,'CC '+license_id.upper().replace('/',' '),'https://creativecommons.org/licenses/'+license_id+'/'


def photo(key,i,hero=False):
    name,author,year,_,w,h,labels=MEDIA[key]
    source,license_title,url=credit(key)
    flag='fetchpriority="high"' if hero else 'loading="lazy"'
    return f'''<figure class="photo-{key}"><img {flag} width="{w}" height="{h}" src="/art/jp-bento/{key}.webp" alt="{labels[i]}">
<figcaption>{labels[i]} · {year}　<a href="{source}" target="_blank" rel="noopener">{escape(author)}</a> · <a href="{url}" target="_blank" rel="license noopener">{license_title}</a></figcaption></figure>'''


def credits_markdown():
    rows=['# 日本駅弁專站照片', '', '來源為 Wikimedia Commons。照片等比例縮小並轉成 WebP，網站可能依畫面裁切。各圖片副本依原圖授權散布。', '']
    for key,(name,author,year,_,w,h,labels) in MEDIA.items():
        source,license_title,url=credit(key)
        rows.append(f'- [{labels[0]}]({key}.webp)（{year}） · {author} · [{name}]({source}) · [{license_title}]({url})')
    return '\n'.join(rows)+'\n'


TOKAIDO = (
    ('kanto',('東京','Tokyo','東京')),('kanto',('品川','Shinagawa','品川')),
    ('kanto',('新橫濱','Shin-Yokohama','新横浜')),('chubu',('名古屋','Nagoya','名古屋')),
    ('kansai',('京都','Kyoto','京都')),('kansai',('新大阪','Shin-Osaka','新大阪')),
)
JR_PLUS='https://www.jr-plus.co.jp/bento/'
JR_EAST='https://www.jreast.co.jp/ekiben-ajinojin/about-ekiben/'
MARKET='https://market.jr-central.co.jp/shop/r/re-tokyo/'
MATSURI='https://www.gransta.jp/mall/gransta_tokyo/ekibenyamatsuri/'
RESERVATIONS='https://foods.jr-cross.co.jp/matsuri/information/'
EVENT='https://www.ekiben.or.jp/main/2025/09/24/20250924_news.pdf#page=1'


def corridor(number,name,price,kind,*desc):
    source=JR_PLUS+number+'/'
    return dict(region='kanto',station=TOKAIDO[0][1],also=TOKAIDO[1:],name=name,price=price,kind=kind,
                maker='JR東海リテイリング・プラス',desc=desc,source=source,shop=source,
                where=('東海道新幹線沿線六站有售，部分櫃位或時段沒有供應。',
                       'Listed at six Tokaido Shinkansen stations. Availability varies by counter and hour.',
                       '東海道新幹線沿線の6駅で販売。店舗・時間帯によっては取り扱いがありません。'))


MULTI=[
    corridor('001014','東海道新幹線弁当',1300,'local',
        '一盒沿著東海道吃。從東京的深川飯，到靜岡的黑魚板、名古屋味噌豬排，再吃一口大阪風燉牛筋。',
        'Travel the Tokaido in a single box, from Tokyo’s Fukagawa rice and Shizuoka fish cake to Nagoya miso cutlet and Osaka-style stewed beef tendon.',
        '東京の深川めしに静岡の黒はんぺん、名古屋のみそかつ、大阪をイメージした牛すじ煮込み。東海道を順にたどれる一折。'),
    corridor('000412','おむすび弁当',700,'mixed',
        '兩種飯糰旁擺著烤魚、肉丸、玉子燒與小香腸。趕早班車、只想吃一點時可以找這盒。',
        'Two rice balls with grilled fish, a meatball, omelette and sausage make a compact breakfast for an early train.',
        'おむすび2種類に焼魚、肉団子、玉子焼、ウインナーを添えた小さな一箱。朝の列車で軽く食べたいときに。'),
    corridor('000422','特製幕之内御膳',1600,'mixed',
        '三排菜色各有一個地方的味道。上排有關東風厚蛋燒，中排是鰻魚飯和味噌豬排，下排有山椒小魚飯與湯葉。',
        'Three rows evoke three regions. Look for Kanto-style omelette, eel rice and miso pork from central Japan, then Kansai-style tofu skin and rice with tiny fish and sansho.',
        '上段は関東風の厚焼き玉子、中段は鰻ご飯と味噌カツ、下段はちりめん山椒ご飯と湯葉。三つの地方を一度に味わえます。'),
]

BUY=[
    ('東京',('先找中央通路','Find the central passage','中央通路へ'),
     ('東京站的「駅弁屋 祭」在驗票閘門內的中央通路，想在一間店挑各地名物，可以先找這個招牌。從站外進來，請先確認自己的票能不能進到這一區。',
      'Ekibenya Matsuri sells regional boxes in Tokyo Station’s central passage, inside the gates. Check ticket access before heading there from outside the station.',
      '各地の駅弁が並ぶ「駅弁屋 祭」は東京駅の改札内、中央通路にあります。改札外から向かう場合は入場方法を先に確認しましょう。'),MATSURI),
    ('駅弁屋 祭',('想留一盒，要問對櫃檯','Hoping to set one aside?','取り置きの相談先'),
     ('「祭」不接受預約或保留餐盒。想知道東京站內哪一間店可以代留，店方提供的詢問電話是 03-3213-4353，受理時間為日本時間 9:00 至 19:00。',
      'Matsuri does not take reservations or hold boxes. To ask which other Tokyo Station stores do, call 03-3213-4353 between 09:00 and 19:00 Japan time.',
      '「祭」では予約や取り置きはできません。東京駅構内で対応できる店は、専用窓口 03-3213-4353（9時〜19時）で相談できます。'),RESERVATIONS),
    ('JR東海',('提早訂，在指定店取餐','Preorder for pickup','事前予約と店頭受取'),
     ('「駅弁予約とっておき」可選東京、名古屋或新大阪等指定取餐地。網路訂購須在取餐日四天前辦理，京都站不受理這項預約。到站後要到指定賣店取餐。',
      'JR Central Market’s reservation service includes Tokyo, Nagoya and Shin-Osaka. Order online at least four days before pickup and collect at the specified shop. Kyoto Station does not take these reservations.',
      '「駅弁予約とっておき」では東京・名古屋・新大阪などの受取場所を選べます。ウェブ予約は受取希望日の4日前まで。京都駅では予約を受け付けていません。指定の売店で受け取ります。'),JR_PLUS+'001014/'),
    ('新大阪',('留意新大阪站改裝公告','Check for shop changes','新大阪駅の改装に注意'),
     ('新大阪站在來線閘門內的「旅弁当 駅弁にぎわい」集合各地名物。商場正在分階段改裝，出發前先查看樓層圖和閉店公告，別只憑舊遊記找櫃位。',
      'Look for Tabibento Ekiben Nigiwai inside the conventional line gates at Shin-Osaka. Check the current floor map and renovation notices for shop changes.',
      '新大阪駅の在来線改札内にある「旅弁当 駅弁にぎわい」には各地の駅弁が並びます。改装に伴う店舗の変更はフロアマップとお知らせでご確認ください。'),'https://shinosaka.ekimaru.com/floor'),
]
PHRASES=[
    ('この駅弁は、どこで買えますか。','Kono ekiben wa doko de kaemasu ka?',('這款便當在哪裡買？','Where can I buy this bento?','売り場を探すとき')),
    ('まだありますか。','Mada arimasu ka?',('還有嗎？','Do you have any left?','在庫を尋ねるとき')),
    ('一つください。','Hitotsu kudasai.',('請給我一個。','One, please.','一つ注文するとき')),
    ('予約した駅弁を受け取りに来ました。','Yoyaku shita ekiben o uketori ni kimashita.',('我來領預訂的便當。','I’m here to pick up my reservation.','予約品を受け取るとき')),
]

STORIES=[
    ('1885',('竹皮包的兩顆飯糰','Two rice balls in bamboo','竹の皮に包んだおにぎり'),
     ('誰先賣駅弁，有好幾種說法。流傳最廣的版本回到 1885 年的宇都宮站。竹皮裡包著兩顆梅干飯糰和兩片醃蘿蔔，旅客花五錢就能把午飯帶上火車。',
      'There are several origin stories. A well-known account describes a five-sen lunch at Utsunomiya in 1885. Two rice balls filled with pickled plum and two slices of pickled radish came wrapped in bamboo sheath.',
      '駅弁の起源には諸説あります。よく知られるのは1885年の宇都宮駅の話。梅干し入りのおにぎり二つとたくあん二切れを竹の皮に包み、五銭で売ったと伝わります。'),JR_EAST),
    ('1889',('姬路站把飯菜疊成兩層','Two tiers at Himeji','姫路駅の二段重ね'),
     ('1889 年，姬路站出現兩層的幕之內便當。後來，鯛魚飯、香魚壽司、星鰻飯也登上月台。從那時起，打開盒蓋就能看出自己旅行到了哪裡。',
      'In 1889 Himeji Station offered a two-tier makunouchi meal. Later, local specialities such as sea bream rice, sweetfish sushi and conger eel rice began to tell travellers where they were.',
      '1889年、姫路駅で二段重ねの幕の内弁当が登場。その後は鯛めしや鮎ずし、あなごめしも並び、ふたを開ければ土地の味に出会えるようになりました。'),JR_EAST),
    ('1954',('橫濱的五顆燒賣','Yokohama’s five dumplings','横浜のシウマイ五つ'),
     ('崎陽軒在 1954 年推出「シウマイ弁当」。現在打開一盒，五顆燒賣靠在一起，另一邊是撒著黑芝麻的俵形白飯。你會先吃筍煮，還是把那顆杏桃留到最後？',
      'Kiyoken introduced its Shiumai Bento in 1954. Today five dumplings sit beside rice shaped into little bales. Try the simmered bamboo shoots first and save the apricot for last.',
      '1954年に登場した崎陽軒のシウマイ弁当。今の一折には五つのシウマイと黒ごまを振った俵型ごはん。筍煮から食べますか。あんずは最後まで取っておきますか。'),'https://kiyoken.com/products/obento/shiben.html'),
    ('1958',('從橫川月台帶走一口小鍋','A little pot from Yokokawa','横川駅から小さな釜を'),
     ('1958 年 2 月，荻野屋在橫川站開賣「峠の釜めし」。旅客口耳相傳，雜誌也跟著報導。翻看荻野屋留下的包裝紙，連當年一鍋賣多少錢都能讀到。',
      'Oginoya launched Tōge no Kamameshi at Yokokawa Station in February 1958. Word of mouth and a magazine feature spread the news. The maker’s archive of paper wrappers even records what the meal used to cost.',
      '1958年2月、荻野屋が横川駅で峠の釜めしを発売。旅人の口コミや雑誌の紹介で評判が広まりました。荻野屋が残した掛け紙には、当時の値段まで記されています。'),'https://www.oginoya.co.jp/tougenokamameshi/history/'),
    ('2025',('把老包裝帶回車站','Old wrappers, back on the platform','復刻駅弁で昔の旅へ'),
     ('2025 年，日本鐵道構內營業中央會以駅弁 140 週年為題，募集各地復刻便當。活動已結束，當時的清單還留著包裝與故事，可以和今天的菜單對照。',
      'For the 140th anniversary in 2025, Japan’s station vendors brought back historic lunches. The campaign has ended, but its catalogue lets you compare older versions with today’s boxes.',
      '2025年、日本鉄道構内営業中央会は駅弁140周年の復刻企画を実施。販売期間は終了しましたが、当時の資料で昔の装いや献立を今と見比べられます。'),EVENT),
]
