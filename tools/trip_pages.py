"""Localized simulator pages for the journeys in taiwan_trips.records().

Station order and distances match islandRoute in js/island-trips.js. The
scenery and driving cues below describe this game, not passenger services.
"""
from functools import lru_cache
from html import escape

from i18n import local


def slug(row):
    return 'taiwan/' + row['id'].lower()


# See islandView, forestTunnels and the grade and speed sections of islandRoute.
# Each story pairs a landmark with something to try on this particular run.
_CUES = {
    'beimen': (
        '北門月台到木欄盡頭，留意兩股鋼軌怎麼靠攏。從嘉義到北門只有 1.6 公里，下一段到鹿麻產卻超過 9 公里，第二次開車才有時間慢慢看平原。',
        'Watch the tracks converge beyond the wooden railing at Beimen. The first stop is just 1.6 km from Chiayi. The next leg to Lumachan gives you over 9 km to enjoy the plain.',
        '北門の木柵の先で2本の線路が寄り添います。嘉義から北門までは1.6km。次の鹿麻產までは9km以上あり、平野の景色をゆっくり楽しめます。'),
    'dulishan': (
        '在樟腦寮停妥，先把視角換到前方。再開約半公里就進入第一座隧道，試著數數看，到獨立山以前會經過八座短隧道。',
        'Face forward at Zhangnaoliao. About half a kilometre after departure, the first of eight short tunnels appears. Count the flashes of bamboo between them on the climb to Dulishan.',
        '樟腦寮で前方に視点を向けましょう。発車して約500mで最初のトンネルへ。独立山までに短いトンネルが8本続き、合間に竹林が見えます。'),
    'jiaoliping': (
        '快到梨園寮時，先在右窗找彎道外緣。下一趟換成霧天，看看近處竹林和遠處山稜，哪一層先消失。',
        'Look right just before Liyuanliao and follow the outside of the curve. Repeat in mist and see how far you can trace the ridges behind the bamboo.',
        '梨園寮の手前で右の窓からカーブの外側を眺めます。次は霧を選び、竹林の先に山並みがどこまで見えるか比べてみましょう。'),
    'fenqihu': (
        '交力坪到水社寮之間有八座短隧道。最後一座出洞時先找木欄，距離水社寮還有約 1.8 公里，別把洞口當成車站。',
        'Eight short tunnels lie between Jiaoliping and Shuisheliao. Look for the wooden railing at the final exit. There is still about 1.8 km to the platform.',
        '交力坪から水社寮までに短いトンネルが8本あります。最後の出口で木柵を見つけても、水社寮まではまだ約1.8kmあります。'),
    'shizilu': (
        '從奮起湖開出約 1 公里，左窗正對茶坡。過了多林，兩站間的高度差從前一段的 113 公尺縮到 18 公尺，可以試著減少動力。',
        'Look left for the tea slopes a kilometre from Fenqihu. The two legs climb 113 m and 18 m respectively. Try using less power after Duolin.',
        '奮起湖を出て約1kmで左側に茶畑が広がります。多林までの標高差は113m、そこから十字路までは18m。後半は力行を弱めてみましょう。'),
    'erwanping': (
        '這一段沒有中途停靠。過第一座隧道後，在右窗找木欄下的深谷，再等下一座隧道遮住山景。',
        'There are no intermediate stops. After the first tunnel, look right over the railing into the valley before the next portal cuts off the view.',
        '途中の停車駅はありません。最初のトンネルを抜けたら、次の坑口に入るまでの間に右側の木柵の下に広がる谷を探しましょう。'),
    'summit': (
        '接近神木站，右側會多出一股沿彎道伸入站內的鋼軌。神木到阿里山只剩 1.66 公里，試著在上坡末段先收動力。',
        'A second track curves into Shenmu on the right. The last climb to Alishan is just 1.66 km. Try easing off the power before the top.',
        '神木の手前で右側にもう一本の線路が現れます。阿里山まで残り1.66km。上り坂が終わる少し前に力行を切ってみましょう。'),
    'zhaoping': (
        '阿里山開出約 780 公尺，從左窗看粉色花冠夾在常綠樹之間。看到這排花時，到沼平只剩約半公里。',
        'About 780 m out of Alishan, look left for pink blossoms among the evergreens. When the flowers appear there is only half a kilometre left to Zhaoping.',
        '阿里山を出て約780m、左側の常緑樹の間に桜色の花が並びます。ここから沼平まではあと約500mです。'),
    'shenmu': (
        '兩站高度相差 78 公尺。試一趟收掉動力看速度表，再換乘客視角，在神木站前的右窗找貼近軌道的巨大樹根。',
        'The train loses 78 m in elevation. Watch the speedometer as you coast, then try a passenger run to see the giant roots close to the right window before Shenmu.',
        '駅の標高差は78m。惰行中の速度計を観察した後、乗客視点でもう一度。神木の手前で右の窓に巨木の根元が迫ります。'),
    'sunrise': (
        '選黎明，從右窗看木欄外的山稜。這是 6.25 公里的遊戲行程，途中為練習加停對高岳。想快速試開，也有 3.6 公里的縮短版。',
        'Choose dawn and look right at the ridgeline beyond the railing. This 6.25 km game route adds a practice stop at Duigaoyue. A 3.6 km short course is also available.',
        '夜明けを選び、右の木柵の先に見える稜線を眺めます。6.25kmのゲームコースでは練習用に対高岳に停車。3.6kmの短縮版もあります。'),
    'mianyue': (
        '在沼平停車後，換到車頭看木橋接上山壁。遊戲在沼平與塔山之間安排兩座隧道，過了塔山到眠月還有一座。',
        'Switch to the front view at Zhaoping to see where the timber bridge meets the rock face. The game places two tunnels before Tashan and one more on the way to Mianyue.',
        '沼平で前方視点に切り替え、木橋が岩壁へ続く様子を眺めます。ゲームでは塔山までにトンネルが2本、塔山を過ぎて眠月までにもう1本あります。'),
    'shuishan': (
        '從沼平出發約 1 公里，讓鏡頭朝前。順著軌道兩旁的木板，找出運材棧橋和杉林交接的地方。',
        'Face forward about a kilometre out of Zhaoping. Follow the planks beside the rails to the point where the logging trestle meets the cedar grove.',
        '沼平を出て約1kmで前方を見ましょう。線路の両側に延びる板をたどると、運材橋の先に杉林が見えてきます。'),

    'shenao': (
        '海科館到八斗子只有 400 公尺。第二座隧道就在海科館出站後，先看剩餘距離，再用乘客視角重看出洞那一刻的海岸。',
        'Haikeguan and Badouzi are just 400 m apart. The second tunnel begins just after Haikeguan. Watch the distance to the stop, then ride again for the coastal view at the exit.',
        '海科館から八斗子まではわずか400m。発車直後に2本目のトンネルへ入ります。残り距離を確認し、次は乗客視点で出口からの海岸を眺めましょう。'),
    'neiwan': (
        '合興到富貴只有 1.4 公里，是這段最短的站距。富貴開車後換到右窗，快到內灣時順著溪水找吊橋。',
        'Hexing to Fugui is the shortest leg at 1.4 km. After Fugui, look right and follow the stream towards the suspension bridge on the way into Neiwan.',
        '合興から富貴は区間内で最短の1.4km。富貴を出たら右の窓に移り、内湾の手前で川沿いの吊り橋を探しましょう。'),
    'liujia': (
        '新莊到竹中只隔 1.3 公里，先練短站距停車。轉往六家後坐右側，從一根根高架橋墩的空隙看市區。',
        'Practise the 1.3 km hop from Xinzhuang to Zhuzhong. After the branch towards Liujia, look right for glimpses of town between the viaduct piers.',
        '新莊から竹中までは1.3km。短い駅間の停車を練習したら、六家へ向かう右の窓から高架の橋脚の間に街並みを探しましょう。'),
    'coast': (
        '新埔開出不到 1 公里，右邊越過海堤就能看見海。再開一次換到左側，對照同一處的田地和海岸。',
        'Within a kilometre of Xinpu the sea appears beyond the wall on the right. Repeat from the left window to compare the fields and shoreline at the same point.',
        '新埔を出て1kmも経たないうちに、右手の堤防の向こうに海が見えます。もう一度左側から同じ場所の田畑を眺めてみましょう。'),
    'chengzhui': (
        '左邊高架橋靠近軌道時，已經跑完約三分之一。試著記下第一次煞車時的剩餘距離，下一趟只調整這個位置。',
        'When the viaduct draws alongside on the left, you are about a third of the way there. Note your distance at first braking and change just that point on the next run.',
        '左の高架橋が線路に寄り添う頃には、すでに約3分の1を走っています。最初にブレーキをかけた残り距離を覚え、次はその位置だけ変えてみましょう。'),
    'jiji': (
        '到水里前有 7.4 公里，出站後到車埕只剩 2.2 公里。想看貯木池裡整排浮木，可以再坐左側靠窗座位。',
        'You have 7.4 km to Shuili but only 2.2 km from there to Checheng. Take a left window seat on a second run to spot rows of logs floating on the pond.',
        '水里までは7.4kmですが、そこから車埕までは2.2kmです。次は左側の窓から、貯木池に浮かぶ丸太の列を探しましょう。'),
    'shalun': (
        '在長榮大學停妥再開往沙崙。最後約 750 公尺換到右窗，看高架橋從農田另一端慢慢靠近。',
        'Stop at Chang Jung Christian University before heading to Shalun. With about 750 m left, look right across the fields for the approaching viaduct.',
        '長榮大學に停車してから沙崙へ。残り約750mで右の窓を眺めると、田畑の向こうから高架橋が近づいてきます。'),
    'south': (
        '這一段直達太麻里。金崙出發約 4.6 公里，先看右窗海堤怎麼順著海岸轉彎，再看另一側山腳下的田地。',
        'This run goes straight to Taimali. About 4.6 km out of Jinlun, follow the curve of the seawall on the right, then look across at the fields below the hills.',
        '太麻里まで途中停車はありません。金崙から約4.6kmで右の海岸に沿って曲がる堤防と、反対側の山裾の田畑を見比べましょう。'),
    'chishang': (
        '池上出發就坐左邊，約 640 公尺後找田埂間的天空倒影。到海端停妥再出發，往關山這一段比前一段長 800 公尺。',
        'Start on the left to catch reflections of the sky in the paddies about 640 m from Chishang. After Haiduan, the run to Guanshan is 800 m longer than the first leg.',
        '池上を出て約640m、左の田んぼに映る空を探します。海端に停車した後、関山までの駅間は前半より800m長くなります。'),

    'yilanWest': (
        '第一站暖暖距八堵僅 1.6 公里，過平交道就接近月台。下一次用乘客視角出發，從左邊找黃拱，過四腳亭再數隧道。',
        'Nuannuan is only 1.6 km from Badu. The platform follows the crossing. On a passenger run, look left for the yellow arch and count the tunnels beyond Sijiaoting.',
        '八堵から暖暖までは1.6km。踏切を過ぎるとすぐホームです。乗客視点では左の黄色いアーチを探し、四腳亭を過ぎたらトンネルを数えてみましょう。'),
    'yilanHills': (
        '三貂嶺開車後，這一段最長的隧道就在前方。穿出隧道到牡丹約剩 1 公里，接下來往雙溪的下坡更明顯。',
        'The longest tunnel of this stage starts just beyond Sandiaoling. Its exit leaves about a kilometre to Mudan. Watch for a steeper descent towards Shuangxi.',
        '三貂嶺の先にこの区間で最も長いトンネルがあります。出口から牡丹までは約1km。次の雙溪へ向かう下り坂はさらに急になります。'),
    'yilanCoast': (
        '過了石城，先找大里，再找大溪。兩個站名只差一個字。最後一段從外澳往頭城，記得先坐到左側看海。',
        'After Shicheng, look for Dali and then Daxi. Their Chinese names differ by just one character. Take a left window seat for the final stretch from Wai’ao to Toucheng.',
        '石城の次は大里、その次は大溪。駅名は一文字違いです。最後の外澳から頭城までは左側の窓で海を楽しみましょう。'),
    'yilanPlain': (
        '這段不進隧道，沿線平交道卻很密。從礁溪出發約 2 公里朝右看，試著沿著水圳找出田地的邊界。',
        'There are no tunnels here, but plenty of level crossings. About 2 km past Jiaoxi look right and trace the field boundaries along the irrigation channels.',
        'トンネルがない代わりに踏切が続きます。礁溪を出て約2kmで右側の水路をたどり、田畑の境目を探しましょう。'),
    'yilanLuodong': (
        '下高架後離二結就不遠了。二結到中里只有 1.2 公里，接著到羅東是 1.8 公里，適合連續練兩次短站距停車。',
        'Erjie comes soon after the viaduct descent. With only 1.2 km to Zhongli and another 1.8 km to Luodong, this is a pair of closely spaced stopping exercises.',
        '高架を下りるとまもなく二結です。中里までは1.2km、そこから羅東までは1.8km。短い駅間での停車を2回続けて練習できます。'),
    'yilanSuao': (
        '冬山月台上方的拱架像一座瓜棚。過了冬山，在新馬彎道只通過不停車。蘇澳新和蘇澳是兩站，這一關兩站都要停。',
        'Look up at the trellis-like arches over Dongshan. Pass the Xinma curve without stopping. Su’aoxin and Su’ao are two separate stops on this run.',
        '冬山のホームを覆う瓜棚のようなアーチが目印です。新馬は通過し、蘇澳新と蘇澳の両駅に停車します。'),
    'northNanao': (
        '永樂開車後，在隧道裡會先爬坡再下坡。過東澳又是長隧道，這回出洞後有連續彎道，留意遊戲速限降到 65 km/h 的位置。',
        'Beyond Yongle, the track climbs and then descends inside the tunnel. After Dong’ao, the next long tunnel opens onto a series of bends. Watch for the game’s 65 km/h limit.',
        '永樂を出るとトンネル内で上りから下りに変わります。東澳の先の長いトンネルを抜けると曲線が続きます。ゲームの制限速度が65km/hになる位置を確認しましょう。'),
    'northHeping': (
        '武塔到漢本相隔 12.9 公里，大半在新觀音隧道裡。後半段轉為下坡，出洞到漢本只剩約 1.1 公里，記得看速度表。',
        'Most of the 12.9 km between Wuta and Hanben is inside Xin Guanyin Tunnel. The second half slopes downhill and the exit is only about 1.1 km from Hanben. Watch your speed.',
        '武塔から漢本までの12.9kmの大半は新観音トンネルです。後半は下り坂で、出口から漢本までは約1.1km。速度計を確認しましょう。'),
    'northChongde': (
        '和仁出發約 5.5 公里，有一小段不到 200 公尺的露天路段夾在兩個洞口之間。坐左邊等光線變亮，就能抓住拍海的時機。',
        'About 5.5 km beyond Heren, less than 200 m of daylight separates two portals. Sit on the left and watch for the change of light to time a coastal photo.',
        '和仁から約5.5kmでトンネルとトンネルの間に200mに満たない明かり区間が現れます。左側の席で光が差す瞬間を待って海を撮りましょう。'),
    'northHualien': (
        '離開景美，經過一連串平交道才到北埔。北埔到花蓮是這一段最短的站距，最後進站前留意遊戲速限先降到 65，再降到 45 km/h。',
        'A string of crossings leads from Jingmei to Beipu. The shortest leg is the last one into Hualien. Watch the game limit step down to 65 and then 45 km/h.',
        '景美を出ると北埔まで踏切が続きます。最後の北埔から花蓮までが最短の駅間です。制限速度が65、45km/hと下がるゲーム内の表示を確認しましょう。'),
}


def _line(row, i):
    if row['group'] == 'main':
        return ('阿里山林業鐵路本線', 'Alishan Forest Railway', '阿里山森林鉄道本線')[i]
    if row['id'] == 'chishang':
        return ('台鐵花東線', 'Hualien–Taitung Line', '台鉄花東線')[i]
    if row['group'] in ('past', 'branch'):
        return ('阿里山', 'Alishan ', '阿里山')[i] + row['name'][i]
    return ('台鐵', '', '台鉄')[i] + row['name'][i]


def _segment(row, i):
    column = 1 if i == 1 else 0  # The game uses the local station names in Japanese.
    start, end = (row['stations'][k][column] for k in (0, -1))
    return (f'{start}到{end}', f'{start} to {end}', f'{start}から{end}へ')[i]


def _distance(row):
    return f"{(row['stations'][-1][2] - row['stations'][0][2])/1000:g}"


def metadata(row, lang):
    """Return plain text. The HTML/JSON renderer supplies escaping and branding."""
    i = ('zh', 'en', 'ja').index(lang)
    line, segment, km = _line(row, i), _segment(row, i), _distance(row)
    short = (f'{line}・{segment}', f'{line} · {segment}', f'{line}・{segment}')[i]
    story = row['desc'][i]
    if row['group'] == 'past':
        title = (f'{line}模擬器｜{segment}的歷史想像行程',
                 f'Historic {line} Simulator | {segment}',
                 f'{line} 運転シミュレーター｜{segment}、往時を想像して')[i]
        intro = (f'這是以舊林鐵為靈感的遊戲復刻。從{segment}約 {km} 公里，並非現行客運班次。',
                 f'Imagine a {km} km trip from {segment} in this 3D railway game. This historic service does not run today. ',
                 f'{segment}。かつての森林鉄道をイメージした約{km}kmのゲームで、現在の旅客列車ではありません。')[i]
    else:
        title = (f'{line}模擬器｜{segment}', f'{line} Simulator | {segment}',
                 f'{line} 運転シミュレーター｜{segment}')[i]
        intro = (f'從{segment}，在 3D 鐵道遊戲裡駕駛 {km} 公里。',
                 f'Drive {km} km from {segment} in this 3D train game. ',
                 f'{segment}。3D鉄道ゲームで{km}kmの区間を運転します。')[i]
    return title, intro + story, short


@lru_cache(maxsize=1)
def _network():
    # Import lazily so the journey directory can also import slug().
    from taiwan_trips import records
    trips = {r['id']: r for r in records()}
    previous = {r['next']: r for r in trips.values() if r.get('next')}
    return trips, previous


# Only links from records().next describe continuous service in the simulator.
# The others open a separate trip, sometimes in the opposite direction.
_RELATED = {
    'summit': 'sunrise', 'sunrise': 'summit', 'zhaoping': 'shenmu', 'shenmu': 'zhaoping',
    'mianyue': 'shuishan', 'shuishan': 'mianyue', 'shenao': 'yilanHills',
    'neiwan': 'liujia', 'liujia': 'neiwan', 'coast': 'chengzhui', 'chengzhui': 'coast',
    'jiji': 'shuishan', 'shalun': 'liujia', 'south': 'chishang', 'chishang': 'south',
    'yilanWest': 'shenao', 'yilanSuao': 'northNanao', 'northNanao': 'yilanSuao',
}


def _links(row, lang, i):
    trips, previous = _network()
    links = []

    def link(path, label):
        links.append(f'<a href="{escape(local(lang, path))}">{escape(label)}</a>')

    key = row['id']
    for target, prefix in (
        (previous.get(key), ('上一段', 'Previous', '前の区間')),
        (trips.get(row.get('next')), ('下一段', 'Next', '次の区間')),
        (trips.get(_RELATED.get(key)), ('另選行程', 'Another trip', '別のコース')),
    ):
        if target:
            link('/' + slug(target) + '/', prefix[i] + ' · ' + _segment(target, i))
    if key == 'sunrise':
        link('/alishan/', ('試開 3.6 公里祝山線', 'Short Zhushan course (3.6 km)', '祝山線の短縮版（3.6km）')[i])
    if key == 'linrong':
        link('/hualien/?extended=1', ('上一段 · 花蓮至豐田','Previous · Hualien to Fengtian','前の区間 · 花蓮から豊田')[i])
    if key == 'northHualien':
        link('/hualien/', ('從花蓮換開花東線', 'Drive the Hualien Line', '花蓮から花東線へ')[i])
    link('/taiwan/#' + row.get('chain', row['group']),
         ('回台灣鐵道旅行選路線', 'Browse Taiwan rail trips', '台湾の鉄道旅で路線を選ぶ')[i])
    if row.get('network'):
        ref=('路線參考資料','Route reference','参考資料')[i]
        links.append(f'<a href="{escape(row["source"])}" target="_blank" rel="noopener">{ref}</a>')
    return '　'.join(links)


def _notice(row, i):
    if row['group'] == 'past':
        return ('歷史想像行程的站序、里程和沿線景物都是遊戲設定，不能當作現行搭車或步行路線。',
                'The stops, distances and scenery are a historical interpretation for the game. They are not travel or walking directions.',
                '停車駅、距離、風景はゲーム用に構成しています。現在の乗車や徒歩の経路案内には使えません。')[i]
    if row.get('note') and row['id'] != 'yilanSuao':
        return row['note'][i]
    if row['base'] == 'alishan':
        return ('車站里程參考林鐵資料，彎道、坡度、停靠與時刻經遊戲簡化。',
                'Distances draw on forest railway mileage. Curves, grades, stops and times are simplified for play.',
                '駅間距離は森林鉄道の資料を参照し、カーブ、勾配、停車駅、時刻はゲーム用に調整しました。')[i]
    return ('站距參考台鐵營業里程，車種、地景、限速與時刻為遊戲設定。',
            'Distances follow TRA station mileage. Trains, scenery, speeds and times are simulated.',
            '駅間距離は台鉄の営業キロに基づき、車両、風景、速度制限、時刻はゲーム用の設定です。')[i]


def about(row, lang):
    i = ('zh', 'en', 'ja').index(lang)
    _, intro, short = metadata(row, lang)
    column = 1 if lang == 'en' else 0
    stations = ''.join(f'<li>{escape(st[column])}</li>' for st in row['stations'])
    heading = ('遊戲停靠站', 'Stops in this game', 'ゲームの停車駅')[i]
    tip = ('沿途看點與駕駛提示', 'What to look for on this run', '車窓の見どころと運転のヒント')[i]
    return f'''<section class="about">
    <h2>{escape(short)}</h2>
    <p>{escape(intro)}</p>
    <h3>{heading}</h3>
    <ol id="game-stops" class="about-stations">{stations}</ol>
    <aside class="route-note"><h2>{tip}</h2>
      <p>{escape((row.get('cue') or _CUES[row['id']])[i])}</p>
      <p>{escape(_notice(row, i))}</p>
      <p>{_links(row, lang, i)}</p>
    </aside>
    <!--TRIPLINKS-->
  </section>'''
