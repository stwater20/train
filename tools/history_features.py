"""Three close readings for the Taiwan railway museum's interactive exhibits."""

from urllib.parse import quote


TRANSLATIONS = {'en': {}, 'ja': {}}


def _t(zh, en, ja):
    TRANSLATIONS['en'][zh] = en
    TRANSLATIONS['ja'][zh] = ja
    return zh


_TICKETS = 'https://tip.trc.com.tw/tra-tip-web/tip/file/1bdbac06-508d-4249-a400-7ca1d610381f#page='
_NMTH = 'https://collections.nmth.gov.tw/CollectionContent.aspx?a=132&rno='
_HUALIEN = 'https://hk.hl.gov.tw/News_Content.aspx?n=39458&sms=28561&s='
SOURCES = {
    'ftDepot': [_t('彰化市公所｜扇形車庫的擴建與設備', 'Changhua City · How the roundhouse grew',
                   '彰化市公所・扇形車庫の増築と設備'),
                'https://www.changhua.gov.tw/RowContent/61'],
    'ftListing': [_t('文化部｜國定古蹟彰化扇形車庫指定公告', 'Ministry of Culture · National monument designation',
                     '文化部・彰化扇形車庫の国定古跡指定'),
                  'https://gazette.nat.gov.tw/EG_FileManager/eguploadpub/eg028144/ch05/type3/gov46/num21/Eg.pdf#page=8'],
    'ftRepair': [_t('彰化扇形車庫調查研究與修復計畫｜戰損與修復', 'Changhua Roundhouse study · War damage and repairs',
                    '彰化扇形車庫の調査報告書・戦災と修復'),
                 'https://data.boch.gov.tw/upload/file/2021-01-17/ec92b673-087a-4bf4-b624-0c79b036c568/'
                 + quote('09-彰化縣縣定古蹟彰化扇形車庫 調查研究與修復計畫.pdf') + '#page=44'],
    'ftHalf': [_t('國立臺灣歷史博物館｜苑裡至後龍半價票', 'National Museum of Taiwan History · Yuanli–Houlong half-fare ticket',
                  '国立台湾歴史博物館・苑裡から後龍までの半額乗車券'),
               _NMTH + '2004.028.5647'],
    'ftCard': [_t('臺鐵《鑄票文創工場》｜硬票格式與編號', 'TRA · Card ticket layout and numbering',
                  '台鉄・硬券の様式と番号'),
               _TICKETS + '60'],
    'ftTally': [_t('臺鐵《鑄票文創工場》｜票櫃與每日結帳', 'TRA · Ticket racks and the daily tally',
                   '台鉄・乗車券箱と一日の精算'),
                _TICKETS + '74'],
    'ftTransfer': [_t('臺鐵《鑄票文創工場》｜吉安轉乘的異級票', 'TRA · Through tickets with a change at Ji’an',
                      '台鉄・吉安乗り換えの異級券'),
                   _TICKETS + '85'],
    'ftAfternoon': [_t('國立臺灣歷史博物館｜吉安至臺東光華特快車票', 'National Museum of Taiwan History · Ji’an–Taitung Kuang-Hua ticket',
                       '国立台湾歴史博物館・吉安から台東までの光華特快の切符'),
                    _NMTH + '2004.028.5605'],
    'ftWidening': [_t('臺鐵｜臺東線拓寬與隧道工程', 'TRA · Gauge widening and tunnels on the Taitung Line',
                      '台鉄・台東線の改軌とトンネル工事'),
                   'https://www.trc.com.tw/tra-tip-web/tip/file/f941ae3d-d26b-4085-92dc-9c78e8be37ee#page=45'],
    'ftFountain': [_t('花蓮縣政府｜花蓮舊站與石來運轉噴水池', 'Hualien County · The old station and its fountain',
                      '花蓮県政府・花蓮旧駅と石来運転噴水池'),
                   _HUALIEN + '175443'],
    'ftPark': [_t('花蓮縣政府｜花蓮鐵道文化園區', 'Hualien County · Hualien Railway Culture Park',
                  '花蓮県政府・花蓮鉄道文化園区'),
               _HUALIEN + '175434'],
}

FEATURES = {
    'roundhouse': {
        'title': _t('彰化的火車頭怎麼掉頭？', 'How do engines turn around in Changhua?', '彰化で機関車の向きを変えるには？'),
        'intro': _t('從彰化站沿扇步道走約十五分鐘，就能看到十二條軌道朝同一個圓心靠攏。先找出其中最短、會轉動的那一段。',
                    'A fifteen-minute walk from Changhua Station along the Fan Trail brings you to twelve tracks converging on one point. Look for the short section of track that turns.',
                    '彰化駅から扇歩道を歩いて約15分。12本の線路が一つの中心に向かって集まっています。まずはその先で回転する短い線路を探してみましょう。'),
        'sections': [
            (_t('轉半圈掉頭，轉一小格換股', 'Half a turn to reverse, a small turn to change tracks', '半回転で方向転換、少し回して隣の線へ'),
             _t('蒸汽機車倒著開不方便。把機車開上轉車台，連同腳下的鋼軌一起轉過 180 度，就能車頭朝前沿原路駛回。若要進庫保養，只要把台上的鋼軌轉到對準指定股道。這座早年靠人力、後來改用電力的轉車台能轉一整圈。十二股檢修線所在的扇面約占 99 度，從一股轉到隔壁，平均只差 8.25 度。',
                'Running backwards was awkward for a steam engine. On the turntable, the locomotive and the rails beneath it turn together through 180 degrees. The engine can then run back the way it came, chimney first. To reach a workshop bay, the table turns just far enough to line up the rails. Once moved by hand and later electrified, it can turn a full circle. The twelve repair tracks occupy a fan of about 99 degrees, averaging just 8.25 degrees from one track to the next.',
                '蒸気機関車は後ろ向きに走るのが苦手です。転車台に載せてレールごと180度回せば、煙突を先頭にして来た道を戻れます。整備に入るときは、目的の線路とレールがつながる位置まで回します。人力から電動に変わった転車台は1回転できます。検修線12本が並ぶ扇形は約99度。隣の線に移るには平均8.25度回すだけです。')),
            (_t('最早的六股在哪裡？', 'Where were the first six tracks?', '最初の6線はどこに？'),
             _t('1922 年 10 月海線通車時，車庫只有今天的第 3 至 8 股。隔年從一側添了第 1、2 股，1924 年再從另一側添第 9、10 股，直到 1933 年 3 月才有今天的十二股。從參觀區望向第 5、6 股之間，找一根上端分叉的 Y 字柱。這裡在二戰期間中彈，戰後才補強成這個形狀。車庫右前方的圓筒形水塔上，則留下了機槍掃射的彈痕。',
                'When the Coast Line opened in October 1922, the shed held only today’s tracks 3 to 8. Tracks 1 and 2 were added on one side the next year, then 9 and 10 on the other in 1924. All twelve were in place by March 1933. From the viewing area, look for a pillar that forks into a Y between tracks 5 and 6. It was reinforced after a wartime bomb strike. The cylindrical water tower to the right in front of the shed bears a different trace of the war, marks left by machine-gun fire.',
                '1922年10月の海岸線開通時にあったのは現在の3～8番線だけ。翌年に片側へ1・2番線、1924年に反対側へ9・10番線を増設し、1933年3月に12線がそろいました。見学場所から5・6番線の間を眺めると、上が二股に分かれたY字形の柱があります。第二次世界大戦の爆撃で被害を受け、戦後に補強した跡です。車庫の右手前に立つ円筒形の給水塔には機銃掃射の弾痕が残っています。')),
        ],
        'sources': 'ftDepot ftListing ftRepair',
    },
    'ticket': {
        'title': _t('苑裡到後龍，半票多少錢？', 'How much was half fare from Yuanli to Houlong?', '苑裡から後龍まで、半額でいくら？'),
        'intro': _t('國立臺灣歷史博物館收藏了一張重 0.9 公克的復興號硬票。短短 30 × 57 毫米的紙面上，兩個價錢、兩個孔缺，還有一個重複出現的號碼。',
                    'The National Museum of Taiwan History holds a Fuxing Express ticket weighing just 0.9 grams. Its 30 × 57 mm of card carry two prices, two cuts and one number printed twice.',
                    '国立台湾歴史博物館に残る復興号の硬券は重さわずか0.9グラム。縦57ミリ、横30ミリの厚紙に二つの値段、穴と切り込み、そして二度登場する番号があります。'),
        'sections': [
            (_t('一個圓孔，一個缺口', 'A round hole and a notch', '丸い穴と切り込み'),
             _t('從正面頂端的「87.1.14」讀起。民國 87 年就是 1998 年，這張票在 1 月 14 日搭當次車才有效。藍色底紋裡藏著局徽和臺灣島，紅字標出半價。下方原印的 18 元被「21」蓋過，實際票價是 21 元。左下的圓孔在製票時就打好了，方便穿線捆紮。靠右下的缺口才是進站剪票留下的。館藏實票還蓋有「作廢」章。',
                'Start with “87.1.14” at the top. Year 87 of the Republic of China calendar was 1998. The ticket was valid for the specified train on 14 January. Look for the railway emblem and Taiwan’s outline in blue, with the half-fare mark in red. The 21 stamped over 18 sets the actual fare at NT$21. The round hole at lower left was punched during printing so tickets could be strung together. The notch on the lower right edge was clipped at the gate. The museum piece also bears a cancellation stamp.',
                '表の上端にある「87.1.14」の87は民国87年、西暦1998年です。1月14日の指定列車に限り有効。青い地紋には鉄路局のマークと台湾の形があり、赤い縦書きで半額と示しています。18元の上に押された21元が実際の運賃です。左下の丸い穴は印刷時に束ねるひもを通すために開けたもの。右下の縁にある切り込みは改札のはさみの跡です。実物には無効を示す「作廢」の印もあります。')),
            (_t('102 是車次，1660 呢？', '102 is the train number. What is 1660?', '102は列車番号。では1660は？'),
             _t('翻到背面，中央的手蓋章告訴乘客，復興號第 102 次上午 10 點 27 分從苑裡開車。上下兩個 1660 則是站員結帳用的同一個流水號。硬票每一百張捆成一束，依票種排進木櫃。每天收班時，站員逐格記下末號。假設同一格昨天售到 1657，今天售到 1660，中間沒有跳號或作廢，兩數相減，就知道賣了三張。',
                'Turn it over. The hand stamp in the middle gives the departure from Yuanli, Fuxing Express 102 at 10.27 am. The two 1660s are the same serial number. Clerks unpacked bundles of a hundred tickets into separate slots in a wooden rack and recorded each type’s final number at the end of the day. Suppose the last ticket sold from a slot yesterday was 1657 and today’s was 1660. With no skipped or voided tickets, subtraction gives the day’s sales, three tickets.',
                '裏返すと、中央の手押し印から復興号第102列車が午前10時27分に苑裡を出たと分かります。上下の1660は精算に使う同じ通し番号です。駅員は100枚ずつの束をほどき、券種別に木製の乗車券箱へ入れ、毎日の終わりに各区画の最終番号を記録しました。ある区画で前日に1657番まで、この日に1660番まで売り、欠番や無効券がなければ、差し引き3枚がこの日の発売枚数です。')),
        ],
        'sources': 'ftHalf ftCard ftTally',
    },
    'gauge': {
        'title': _t('一張票，兩種軌距，在吉安換車', 'One ticket, two gauges and a change at Ji’an', '1枚の切符で二つの軌間を渡る吉安乗り換え'),
        'intro': _t('1980 年，花蓮市同時有兩座花蓮站。從臺北出發要去臺東，列車開進花蓮新站時先別提行李，還得再坐一站。',
                    'In 1980, Hualien had two stations bearing its name. Travelling from Taipei to Taitung, you could leave your bags on the rack when the train reached Hualien New Station. Your change was one stop farther south.',
                    '1980年、花蓮市には花蓮と名のつく駅が二つありました。台北から台東へ向かうなら、花蓮新駅で荷物を下ろすのはまだ早く、乗り換えはもう一駅先でした。'),
        'sections': [
            (_t('相差 305 毫米的兩條路', 'A difference of 305 millimetres', '305ミリの差で乗り換えに'),
             _t('1980 年 2 月 2 日起，北迴線的列車可以沿 1,067 毫米軌距的鐵路開到吉安，往南的臺東線卻還是 762 毫米。臺鐵發售「異級票」，把兩段不同等級的車程合在一張票上，旅客在吉安換車。另一張只買南段的實票，還留下當年的乘車細節。1981 年 10 月 13 日，吉安下午兩點開往臺東的第 7 次光華號，票背手寫著第 3 車 26 號。',
                'From 2 February 1980, North Link trains reached Ji’an on 1,067 mm gauge track. Southbound trains used the 762 mm Taitung Line. TRA sold through tickets combining two classes of service, with a change at Ji’an. A separate ticket for the southern leg preserves one passenger’s itinerary. On 13 October 1981, Kuang-Hua Express 7 was due out of Ji’an for Taitung at 2 pm. On the back someone wrote car 3, seat 26.',
                '1980年2月2日から、北廻線の列車は軌間1,067ミリの線路で吉安まで来られました。南へ続く台東線はまだ762ミリ。台鉄は等級の異なる二つの区間を1枚にした「異級票」を発売し、乗客は吉安で乗り換えました。南の区間だけを買った別の切符も残っています。1981年10月13日、吉安を午後2時に発つ台東行き光華号第7列車。裏には手書きで3号車26番とあります。')),
            (_t('舊站前的水池還在', 'The pool in front of the old station', '旧駅前の池をたどる'),
             _t('這段換車的日子持續到 1982 年 6 月 26 日。花東線拓寬後，花蓮舊站的業務移交新站，經田浦進市區的舊路也停用了。舊站房曾計畫保留作東線鐵道博物館，後來仍遭拆除。今天走到東大門夜市前的「石來運轉」噴水池，這裡就是旅客曾經圍坐候車的站前水池。附近鐵道文化園區還留有舊工務段、警務段的建築和加水塔。',
                'The change at Ji’an lasted through 26 June 1982. Once the gauge was widened, the new Hualien station took over the old station’s work and the line into town through Tianpu closed. Plans for an eastern railway museum fell through and the old station building was demolished. The fountain in front of Dongdamen Night Market occupies the pool where passengers once sat waiting. Nearby, the Railway Culture Park preserves buildings used by track crews and railway police, along with a water tower.',
                '吉安での乗り換えは1982年6月26日まで続きました。改軌後、花蓮旧駅の業務は新駅に移り、田浦経由で市街地に入る線路も廃止されました。旧駅舎を東部鉄道の博物館にする計画は実らず、建物は解体されました。東大門夜市前の「石來運轉」の噴水は、乗客が縁に腰掛けて列車を待った駅前の池を改修したもの。近くの鉄道文化園区には旧工務段、警務段の建物や給水塔が残ります。')),
        ],
        'sources': 'ftTransfer ftAfternoon ftWidening ftFountain ftPark',
    },
}
