"""Passenger equipment on local trains. Order sizes refer to original purchases."""
from urllib.parse import quote

TRANSLATIONS = {'en': {}, 'ja': {}}


def _t(zh, en, ja):
    TRANSLATIONS['en'][zh] = en
    TRANSLATIONS['ja'][zh] = ja
    return zh


SOURCES = {
    'keelung900': [_t('中央社｜基隆首航紀錄', 'CNA · Inauguration in Keelung', '中央社・基隆での出発式'),
                   'https://www.cna.com.tw/news/firstnews/202104010290.aspx'],
    'trsc800': [_t('台灣車輛｜微笑號的尺寸與設備', 'TRSC · EMU800 dimensions and equipment', '台湾車輛・EMU800形の寸法と設備'),
                'https://www.trsc.com.tw/train/tran-58acf70656aec'],
    'trsc848': [_t('台灣車輛｜增購車的塗裝', 'TRSC · Livery on the follow-up order', '台湾車輛・増備車の塗装'),
                'https://www.trsc.com.tw/train/tran-58acfb48c3f76'],
    'drive500': [_t('運安會｜EMU500 編組與動力傳動圖', 'TTSB · EMU500 formation and drive train', '運輸安全調査委員会・EMU500形の編成と駆動装置'),
                 'https://www.ttsb.gov.tw/media/5832/' + quote('0428臺鐵第4206次車新馬站重大鐵道事故調查報告') + '.pdf#page=23'],
    'dsc1001': [_t('交通部｜從支線客車到「進化 1001 號」', 'MOTC · A branch car becomes the Evolution 1001', '交通部・支線の気動車から「進化1001号」へ'),
                'https://168.motc.gov.tw/theme/news/post/1906121101042'],
}

PROFILES = {
    'emu900': {
        'facts': [
            (_t('基隆首航', 'Inauguration', '基隆での出発式'), '2021.04.01'),
            (_t('採購數量', 'Order', '発注数'), _t('52 列', '52 sets', '52編成')),
            (_t('固定編組', 'Per set', '編成両数'), _t('每列 10 輛', '10 cars', '10両')),
        ],
        'sections': [
            (_t('從花蓮港上岸，到基隆首航', 'From Hualien Harbor to Keelung', '花蓮港で陸揚げ、基隆で出発式'),
             _t('2020 年 10 月 24 日，花蓮港迎來首批 20 輛 EMU900，剛好能排成兩列。隔年四月，臺鐵在基隆辦了首航典禮。前一代 EMU800 採八輛編組，這次臺鐵向韓國現代樂鐵採購的 520 輛車，每十輛組成一列。站在月台上數一數，綠色笑臉後面比黃色笑臉多了兩節車廂。',
                'The first 20 cars arrived at Hualien Harbor on 24 October 2020, enough for two complete trains. TRA held the inaugural ceremony in Keelung the following April. Hyundai Rotem of South Korea built 520 cars for the order, in fixed sets of ten. Watch the two generations pass a platform and you can count two more cars behind the green smile than behind the yellow smile of an EMU800.',
                '2020年10月24日、最初の20両が花蓮港で引き渡されました。ちょうど2編成分です。翌年4月には基隆で出発式が開かれました。台鉄が韓国の現代ロテムに発注した520両は10両固定編成。ホームで数えると、緑の笑顔の後ろには黄色い笑顔のEMU800形より2両多く車両が続きます。')),
            (_t('車門上方少了一排吊環', 'Why the straps stop at the doors', 'ドアの前でつり革が途切れる理由'),
             _t('走進車門，抬頭找找吊環。門口正上方刻意留空，往車廂裡走幾步，就能握到分成三路的立柱。幾個人可以同時扶著，也把等著下車的人和準備站上一段路的人分開。再看座椅，面朝車頭或車尾的椅背加高了，還多了頭枕。換到部分車廂的中段，兩排座位卻轉了九十度，把走道讓給站著的乘客。',
                'Step aboard and look up. The designers left the doorway clear of hanging straps. A few steps inside, a three-way pole gives several people a handhold and encourages riders to move away from the doors. Seats facing along the train have taller backs and headrests. In the middle of certain cars the seats turn through 90 degrees, leaving a wider aisle for standees.',
                '乗り込んで上を見てみましょう。ドアの真上にはあえてつり革を付けず、少し奥に数人でつかめる三つ又のポールを立てて、乗客を車内へ誘導します。進行方向やその逆を向いた座席には高い背もたれとヘッドレストが付きます。一部の車両の中央では座席の向きが90度変わり、立つ人のための広い通路が現れます。')),
        ],
        'sources': 'keelung900 smile layout',
    },
    'emu800': {
        'facts': [
            (_t('首批訂單', 'First order', '当初の発注'), _t('296 輛', '296 cars', '296両')),
            (_t('追加訂單', 'Follow-up', '追加発注'), _t('48 輛', '48 cars', '48両')),
            (_t('營運最高速', 'Service limit', '営業最高速度'), '130 km/h'),
        ],
        'sections': [
            (_t('黃色和藍色對調，哪一批先來？', 'Which smile came first?', '黄色と青、先に登場したのは？'),
             _t('台灣車輛與日本車輛合作製造的 EMU800，前後兩批共 344 輛。先交車的 296 輛以藍底托住一道黃色弧線，後來增購的六列車把兩個色塊對調，車頭大半成了黃色。若遇上車號尾數是 888 的那輛，就能在這批增購車上同時找到兩個記號，車外的藍色笑臉和車內的長椅。',
                'TRSC and Nippon Sharyo worked together on the 344 cars. The first 296 carried a yellow curve against a blue nose. The next six trains reversed the colours, giving the cab a broad yellow face. Spot a car numbered 888 and you can check two clues to that second order at once, the blue smile outside and the benches inside.',
                '台湾車輛と日本車輌が共同で製造した計344両のうち、最初の296両は青地に黄色の曲線を描きました。増備された6編成では配色が逆になり、前面は黄色が主体です。車番の末尾が888の車両に出会ったら、外の青い笑顔と車内のロングシートという増備車の二つの特徴を確かめてみましょう。')),
            (_t('首尾為什麼各長了 1.3 公尺？', 'An extra 1.3 metres at each end', '両端の車両が1.3メートル長い訳'),
             _t('從車頭往後找，第一扇窄門是乘務員專用門。設計團隊把駕駛室前後拉長，留出工作空間。按車廠的量法，從連結器罩起算，先頭車長 21.6 公尺，中間車兩端連結面相距 20.3 公尺。回到旅客用的車門，腳下也有變化，配合月台高度取消了門階，入口和優先席旁用不同顏色的止滑地板標示。',
                'The first narrow door behind the nose is for the crew. A longer cab gives them more working room. TRSC measures the end car at 21.6 metres from its coupler cover, against 20.3 metres between coupling faces on an intermediate car. At the passenger doors the entrance steps disappeared to match platform height. Contrasting non-slip flooring marks the doorway and priority seats.',
                '先頭から最初の細い扉は乗務員用です。運転室の奥行きを広げて作業空間を確保しました。メーカーの寸法表では先頭車は連結器カバーから21.6メートル、中間車は連結面間で20.3メートル。客用扉ではホームの高さに合わせてステップを廃止し、出入口と優先席には色の異なる滑りにくい床材を敷きました。')),
        ],
        'sources': 'trsc800 trsc848',
    },
    'emu500': {
        'facts': [
            (_t('投入營運', 'In service', '営業開始'), _t('1995 年', '1995', '1995年')),
            (_t('原購數量', 'Ordered', '発注数'), _t('86 組', '86 sets', '86編成')),
            (_t('每組馬達車', 'Motor cars', '電動車'), _t('2 輛', '2 per set', '各編成2両')),
        ],
        'sections': [
            (_t('車號裡藏著四輛車的分工', 'Four jobs written on the train', '車番の英字から分かる4両の役割'),
             _t('先找車號開頭的英文字母。四輛車的兩端分別寫著 EMC 和 EM，兩輛都有駕駛室，也都裝了牽引馬達。夾在中間的 EP 是電源車，車頂上方有一具伸向電車線的集電弓。另一輛 ET 是沒有牽引馬達的拖車。所以下次看見車頂升起的弓形架子，記得把視線移向兩端，帶動車輪的馬達就在那裡。',
                'Read the letters before the car numbers. The two end cars, EMC and EM, each have a cab and traction motors. Between them is the EP power car, with a pantograph reaching up to the overhead wire. The other middle car, ET, is an unpowered trailer. Once you have spotted where the electricity enters the train, look towards the two ends to find the motors that turn the wheels.',
                '車番の前の英字を探してみましょう。両端のEMCとEMにはそれぞれ運転台と主電動機があります。間に挟まれた電源車EPの屋根には架線に伸びるパンタグラフがあり、もう1両のETは動力のない付随車です。屋根の上で電気を取り込む場所が分かったら、両端に目を移してみましょう。車輪を回すモーターはそこにあります。')),
            (_t('馬達怎麼懸在輪軸旁？', 'How the motor rides on the axle', '車軸と台車で支えるモーター'),
             _t('把轉向架上的輪對想成一根車軸和左右兩個車輪。EMU500 的馬達一端透過軸承掛在車軸上，另一端伸出一個像鼻子的支點，隔著橡膠彈簧靠在轉向架框上。馬達轉動時，齒輪箱把力量傳給車軸，兩個車輪跟著一起轉。翻到運安會報告的動力圖，能從三個角度認出這個支點。',
                'A wheelset consists of two wheels on one axle. On the EMU500 one end of the motor hangs from that axle on bearings. A projecting nose at the other end rests on rubber springs on the bogie frame. The motor turns the axle through gears and both wheels rotate together. The drive illustrations in the TTSB report show the nose support from different angles.',
                '輪軸は1本の車軸と左右の車輪からなります。EMU500形のモーターは片側を軸受で車軸に掛け、反対側の鼻のような突起をゴムばねを介して台車枠で支えます。モーターが回転すると歯車を通じて車軸に力が伝わり、両輪が一緒に回ります。運輸安全調査委員会の報告書にはこの支持部を別の角度から写した写真があります。')),
        ],
        'sources': 'drive500',
    },
    'dr1000': {
        'facts': [
            (_t('日本製原型車', 'Built in Japan', '日本製の試作車'), _t('原型 2 輛', '2 prototypes', '2両')),
            (_t('在臺組裝', 'Taiwan assembly', '台湾で組立'), _t('34 輛', '34 cars', '34両')),
            (_t('交車車號', 'Car series', '納入時の番号'), '1001–1036'),
        ],
        'sections': [
            (_t('支線的車廂，連外框也縮了一圈', 'Built to fit a smaller outline', '支線に合わせた小さな車体'),
             _t('支線換車時，工程師先得決定車子能做多大。鐵路上的「車輛界限」規定車身可以占用的空間，DR1000 採用較小的界限，長、寬、高都比一般幹線客車小。日本車輛造了兩輛原型車，另 34 輛與唐榮鐵工廠合作在臺組裝。早期車裡還有能向後斜躺的絨布椅，後來其中 34 輛換成了長椅。',
                'How much room can a branch-line car occupy? A railway sets a maximum outline called a loading gauge. The DR1000 was built to a smaller one, making it shorter, narrower and lower than an ordinary main-line coach. Nippon Sharyo built two prototypes in Japan and worked with Tang Eng to assemble 34 cars in Taiwan. The first interiors had upholstered reclining seats. Later, 34 cars received benches.',
                '支線用の車体はどこまで大きくできるでしょうか。鉄道には車体が収まるべき「車両限界」があります。DR1000形は小さい限界に合わせ、長さ、幅、高さとも幹線の一般客車より小ぶりです。日本車輌が試作車2両を製造し、残る34両は唐栄鉄工廠と台湾で組み立てました。当初の布張りリクライニングシートは、後に34両でロングシートに変わりました。')),
            (_t('末號車 1036 為何變成了 1001？', 'How car 1036 became 1001', '最終番号の1036が1001に？'),
             _t('這批車最後一個號碼是 DRC1036。臺北機廠把它改成行政專車，裝進會議桌、投影機和視訊設備。2000 年 10 月改造完成時，它的新身分是 DSC1001。到了 2014 年，這間會議室又有了新任務，改作淨空檢查車，替花東線電氣化工程確認沿線設施有沒有侵入列車通過的空間。',
                'The last number in the batch was DRC1036. Taipei Railway Workshop fitted it with a conference table, projector and video link for official trips. When the work finished in October 2000 it emerged as DSC1001. In 2014 this rolling meeting room took on a new job as a clearance inspection car, checking that structures along the newly electrified Hualien–Taitung line left room for passing trains.',
                '最後の車番はDRC1036。台北機廠は会議机やプロジェクター、テレビ会議設備を載せ、公務用の専用車に改造しました。2000年10月に完成したときの車番はDSC1001。2014年にはこの走る会議室が建築限界の検測車となり、花東線の電化工事で沿線の設備が列車の通る空間に入り込んでいないか調べました。')),
        ],
        'sources': 'dsc1001',
    },
}
