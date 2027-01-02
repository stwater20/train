"""台灣鐵道歷史館的館藏影像。索引是展覽年份，影像年代另記於圖說。"""

_LICENSES = {
    'Public Domain': 'https://creativecommons.org/publicdomain/mark/1.0/',
    'OGDL 1.0': 'https://data.gov.tw/license',
    'CC BY-SA 2.5': 'https://creativecommons.org/licenses/by-sa/2.5/',
    'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
}


def _exhibit(image, width, height, title, author, zh, en, ja,
             license_name='Public Domain', source=None):
    # For the two National Cultural Memory Bank images use the archive’s own
    # attribution, licence and permanent item URL. The other titles are Commons files.
    source = source or 'https://commons.wikimedia.org/wiki/File:' + title.replace(' ', '_')
    return {
        'src': f'/art/rail-history/{image}.webp', 'width': width, 'height': height,
        'title': title, 'author': author, 'source': source,
        'license': license_name, 'license_url': _LICENSES[license_name],
        'caption': zh, 'en': en, 'ja': ja,
    }


EXHIBITS = {
    '1887': _exhibit(
        'taipei', 960, 677, 'Taipei Station in 1890.jpg', '佚名《台北市沿革志》',
        '約 1890 年，第一代臺北車站西側。沿著水邊的小橋往右看，幾輛人力車停在坡下，坡頂可見鐵路車輛。當時的車站設在大稻埕南側，取名「臺北火車碼頭」。',
        'West of the first Taipei Station, around 1890. Rickshaws wait at the foot of the slope, with railway cars at the top. The station on the southern edge of Dadaocheng was known as the “Taipei Railway Wharf”.',
        '1890年頃の初代台北駅西側。坂の下に人力車が並び、坂の上に鉄道車両が見えます。大稲埕の南端にあった初代の駅は「台北火車碼頭」と呼ばれました。'),
    '1908': _exhibit(
        'keelung', 1182, 947, 'Keelung Station ceremony 1908.jpg', '佚名／台灣回憶探險團',
        '1908 年 10 月，基隆站慶祝縱貫鐵路全線通車。塔樓前掛起一串串旗幟，左邊的人群沿著通往大門的路排成一列。',
        'Keelung Station celebrates the opening of the entire Western Line in October 1908. Flags hang across the forecourt in front of the tower. On the left, onlookers line the approach to the entrance.',
        '1908年10月、縦貫鉄道の全通を祝う基隆駅。駅舎の塔の前には旗が連なり、左手には入口に続く道に沿って見物人が並んでいます。'),
    '1912': _exhibit(
        'alishan', 1100, 724, 'Alishan Railway 27 circa 1930s.jpg', '佚名／渡部慶之進《臺灣鐵道讀本》',
        '約 1930 年代的阿里山林鐵 27 號蒸汽機車。沿著車輪外側找出那根長軸。山路急彎多，這種 Shay 式機車的傳動軸有活動接頭，轉彎時仍能帶動車輪。',
        'Alishan Forest Railway locomotive No. 27, circa 1930s. Look for the long shaft running along the outside of the wheels. Flexible joints let this Shay locomotive keep driving the wheels around tight mountain curves.',
        '1930年代頃の阿里山林業鉄道の蒸気機関車27号。車輪の外側を通る長い軸に注目してください。シェイ式機関車は伝動軸の継ぎ手が曲がるので、山の急カーブでも車輪に動力を伝えられます。'),
    '1935': _exhibit(
        'workshop', 960, 742, 'View of Taipei Railway Workshop in 1930s.jpg', '臺灣總督府交通局',
        '1930 年代，從空中看新建的臺北鐵道工場。順著照片上方的軌道往下看，鐵軌像扇子一樣展開，通向一排排長屋頂下的作業場。',
        'The new Taipei Railway Workshop from the air in the 1930s. Follow the tracks down from the top of the photograph. They fan out towards the work bays under rows of long roofs.',
        '1930年代、新設の台北鉄道工場を上空から撮影。写真の上から線路をたどると、扇のように枝分かれして、細長い屋根がいくつも並ぶ作業場へと続いています。'),
    '1948': _exhibit(
        'map', 960, 1333, '1950 map of Taiwan railway.jpg', '臺灣鐵路管理局／內政部圖書館',
        '臺灣鐵路管理局出版的 1950 年路線圖。沿著東部的紅線走，花蓮到臺東自成一段。往北看蘇澳，往南看枋寮，兩端的空白正是日後北迴、南迴線要接上的地方。',
        'On this 1950 Taiwan Railway Administration map, the red line from Hualien to Taitung stands alone. Look north to Su’ao and south to Fangliao. The North and South Link lines would eventually close those two gaps.',
        '台湾鉄路管理局が刊行した1950年の路線図。東部の赤い線をたどると、花蓮から台東までが独立しています。北の蘇澳、南の枋寮との間に残る空白を、後に北廻線と南廻線が埋めました。'),
    '1979': _exhibit(
        'emu', 826, 520, '西部幹線鐵路電氣化通車', '台灣新生報／國史館 @ 國家文化記憶庫',
        '1979 年 7 月 1 日，西部幹線電氣化通車典禮當天的 EMU100 車廂。白色椅套後方，攝影記者擠滿走道。當天的自強號上午 8 點 40 分從臺北開出，中午 12 點 40 分抵達高雄。',
        'Inside an EMU100 on 1 July 1979, the day of the Western Line electrification ceremony. Behind the white headrest covers, photographers crowd the aisle. The Tze-Chiang Express left Taipei at 08:40 and reached Kaohsiung at 12:40.',
        '1979年7月1日、西部幹線の電化開通式当日のEMU100の車内。白い枕カバーの向こうでは、報道カメラマンが通路を埋めています。この日の自強号は8時40分に台北を発ち、12時40分に高雄に着きました。',
        'OGDL 1.0', 'https://tcmb.culture.tw/zh-tw/detail?id=684646&indexCode=Culture_Object'),
    '1982': _exhibit(
        'yuli', 1100, 741, '昔日光華號小姐與中外國旅客的合照', '花蓮縣文化局 @ 國家文化記憶庫',
        '1970 年代，花東線拓寬前的玉里站。兩位穿綠色制服的列車服務員和旅客在月台合照。身後這班光華號跑的是 762 毫米窄軌，和西部銀白色的光華號同名，車型卻不同。',
        'Yuli Station in the 1970s, before the gauge conversion. Two attendants in green pose with passengers. The train behind them ran on 762 mm track. It shared the name Kuang-Hua Express with the silver trains in the west, but used different rolling stock.',
        '改軌前の1970年代の玉里駅。緑の制服を着た乗務員が乗客と記念撮影をしています。背後の列車が走っていたのは軌間762ミリの線路。西部の銀色の列車と同じ光華号の名で、別の車両が走っていました。',
        'OGDL 1.0', 'https://tcmb.culture.tw/zh-tw/detail?id=510235&indexCode=Culture_Object'),
    '2007': _exhibit(
        'ticket', 960, 720, 'THSR one-way ticket front and back 20070110.jpg', 'vegafish / Solomon203',
        '2007 年 1 月 10 日，台灣高鐵試營運期間的單程票。正面印著第 417 車次，15:55 從新竹出發，16:20 抵達台中，全程 25 分鐘。下方那道黑色橫條是票背的磁條。',
        'A Taiwan High Speed Rail ticket from the trial service on 10 January 2007. The times printed for train 417 show a 25-minute ride from Hsinchu at 15:55 to Taichung at 16:20. Below, the back of the ticket shows its black magnetic stripe.',
        '台湾高鉄の試験営業中、2007年1月10日の片道切符。表には417列車、新竹15時55分発、台中16時20分着とあります。所要時間は25分。下に写る切符の裏面には黒い磁気ストライプが見えます。',
        'CC BY-SA 2.5'),
    '2020': _exhibit(
        'duoliang', 960, 640, 'South-Link Line Railway Electrification Project02.jpg', 'Eric Deng',
        '2018 年 8 月，臺東多良。紅色工作平台上方還露著鋼筋，這是南迴線改線工程的橋墩。舊多良一號隧道留給電車線的空間不足，電氣化時連鐵路走向也得改。',
        'Duoliang, Taitung, August 2018. Rebar still rises above the red work platform on a new bridge pier. Duoliang Tunnel No. 1 lacked clearance for overhead wires, so electrification meant rerouting this part of the South Link Line.',
        '2018年8月、台東県多良。南廻線の新しい橋脚では、赤い足場から鉄筋が突き出ています。旧多良第一トンネルには架線を張る空間が足りず、電化にあわせて線路を付け替えました。',
        'CC BY-SA 4.0'),
}

# A thumbnail is dated by the object itself. The dictionary key points to
# the related chapter, which can precede or follow the image by several years.
INDEX = {
    '1887': ('約 1890', '初代臺北站'),
    '1908': ('1908', '基隆站慶典'),
    '1912': ('1930 年代', '阿里山 27 號'),
    '1935': ('1930 年代', '俯瞰臺北機廠'),
    '1948': ('1950', '全臺鐵路圖'),
    '1979': ('1979', '自強號車廂'),
    '1982': ('1970 年代', '玉里站合影'),
    '2007': ('2007', '高鐵單程票'),
    '2020': ('2018', '多良的橋墩'),
}
assert EXHIBITS.keys()==INDEX.keys()

TRANSLATIONS = {
    lang: {item['caption']: item[lang] for item in EXHIBITS.values()}
    for lang in ('en', 'ja')
}
