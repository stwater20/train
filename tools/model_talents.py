"""Original epithets and signature abilities, grounded in each train's workings.
Each entry has (epithet, ability, explanation) in Traditional Chinese, English and Japanese.
"""

TALENTS = {
    'emu800': (
        ('藍弧的守望者', '八車結陣', '黃弧下藏著兩組四輛的動力單元。八輛連成一列，352 個座位之外，還能迎上早晨的站立人潮。'),
        ('Warden of the Blue Arc', 'Eight in Unison', 'Two four-car units work as one beneath the yellow smile. Beyond the 352 seats, there is room for the morning crowd to stand.'),
        ('青き弧の番人', '八両の陣', '黄色い笑顔の下で、4両ずつの2ユニットが息を合わせる。352の座席に加え、朝の立ち客も迎え入れる。')),
    'emu500': (
        ('銀鎧的先行者', '四車連環', '四輛自成一組，頭尾都有駕駛室。短編組能獨行，遇上尖峰，也能和另一組連掛出發。'),
        ('Pioneer in Silver', 'Linked Vanguards', 'A cab at either end lets four cars run alone. When the platforms fill, a second unit can couple on.'),
        ('銀鎧の先駆者', '四両連環', '両端に運転台を持つ4両が一組。単独で走り、混み合う時間にはもう一組と手を結ぶ。')),
    'emu900': (
        ('翠光的長蛇', '第六車的庇護', '綠帶一路穿過十輛車。走到第六車，八個輪椅席在列車中段開出一片寬闊空間。'),
        ('The Jade Serpent', 'Sanctuary in Car Six', 'A green band runs the length of ten cars. At its heart, car six opens out into a wide space with eight wheelchair places.'),
        ('翠光の大蛇', '六号車の守り', '緑の帯が10両を貫く。編成中央の6号車には、車いすのために8つの場所が設けられた。')),
    'emu3000': (
        ('白夜的遠征者', '十二節長歌', '十二輛串起 538 個座位。和八輛一列的傾斜式列車走上同一條東部幹線時，一班就能載走更多遠行的人。'),
        ('Voyager of the White Night', 'Twelve Movements', 'Twelve cars string together 538 seats. On the eastern trunk line, one departure carries more seated travellers than an eight-car tilting train.'),
        ('白夜の遠征者', '十二の楽章', '12両に538の座席を連ねる。東部幹線を行く一列車で、8両の振り子式列車より多くの旅人を座席に迎える。')),
    'puyuma': (
        ('緋翼的逐風者', '氣弦傾身', '入彎前，左右空氣彈簧分別充氣、排氣。車身向彎道內側傾去，旅客感到的側向推力也跟著減輕。'),
        ('Scarlet Windrider', 'Breath of the Bend', 'Air springs on opposite sides fill and vent as a curve approaches. The body leans inward, easing the sideways pull on passengers.'),
        ('緋翼の風追い', '空気の弦', '曲線に合わせて左右の空気ばねを給排気する。車体が内側に傾き、乗客にかかる横向きの力を和らげる。')),
    'taroko': (
        ('峽谷的白隼', '滾弧擺翼', '彎道來臨，轉向架上的滾柱沿弧形滑槽移動。車廂如鐘擺向內傾斜，讓乘客在連續彎道間坐得更穩。'),
        ('Falcon of the Gorge', 'Pendulum Wings', 'Rollers follow curved guides on the bogies. The body swings inward like a pendulum, steadying riders through one bend after another.'),
        ('峡谷の白隼', '振り子の翼', '台車のころが弧を描く案内面を転がり、車体が振り子のように内側へ傾く。続く曲線でも横揺れを和らげる。')),
    'chu': (
        ('橙甲的領航者', '一機引長陣', '牽引力集中在最前方的 E200。後方能換掛不同客車，光是 10500 系就有一般座車、客廳車和餐車。'),
        ('The Amber Marshal', 'A Single Standard', 'The E200 at the head supplies the traction. The coaches can change with the journey, from standard 10500 seats to a lounge or dining car.'),
        ('橙鎧の先導者', '一機の旗印', '先頭のE200が牽引を引き受ける。後ろに続く10500系列だけでも、一般座席車、サロンカー、食堂車を選べる。')),
    'ppush': (
        ('雙日的御者', '首尾共鳴', '兩端各有一輛 E1000，前拉後推，十二輛客車居中。到了終點，司機換端就能踏上歸途。'),
        ('Charioteer of Twin Suns', 'Twin Pulse', 'One E1000 pulls while another pushes twelve coaches between them. At the terminus the driver changes ends for the journey home.'),
        ('双陽の御者', '両端の共鳴', '12両の客車を挟み、先頭のE1000が引き、最後尾の一機が押す。終点では運転台を交代して帰路につく。')),
    'dr1000': (
        ('溪谷的獨行俠', '孤車成軍', '每一輛都自備行駛動力和空調電源。在沒有架空線的支線上，單車能獨行，也能隨人潮增掛同伴。'),
        ('Lone Ranger of the Valley', 'An Army of One', 'Each railcar powers its own wheels and air conditioning. It can cross an unwired branch alone or take companions when the crowds arrive.'),
        ('渓谷の一匹狼', '一両の軍勢', '走る動力も冷房の電源も一両ごとに備える。架線のない支線を単独で走り、人が増えれば仲間を連ねる。')),
    'dl': (
        ('雲嶺的赤牛', '折返攀峰', '在林鐵的之字形路段，列車一次次換向爬升。短短的紅色機車，能把客車一步步送上山腰。'),
        ('Red Bull of the Peaks', 'Switchback Ascent', 'The mountain railway doubles back on itself. With each change of direction, the compact red engine takes its coaches one step higher.'),
        ('雲嶺の赤牛', '折り返し登坂', '森林鉄道のスイッチバックで、列車は何度も進行方向を変える。小さな赤い機関車が客車を一段ずつ山へ運ぶ。')),
    'sl31': (
        ('霧森的鍛造師', '三缸齒輪陣', '三支直立汽缸推動側面的傳動軸，再由傘齒輪把力量送到輪軸。山路愈彎，愈能看見這套機構的身手。'),
        ('Smith of the Mistwood', 'Three-Cylinder Forge', 'Three upright cylinders drive a shaft down one side. Bevel gears carry its power to the axles as the trucks turn into tight mountain curves.'),
        ('霧の森の鍛冶師', '三気筒の歯車', '縦に並ぶ3本のシリンダーが側面の伝動軸を回す。山道の急カーブでも、かさ歯車を介して車軸へ力を伝える。')),
    'hinoki': (
        ('檜林的守香人', '木紋護甲', '一輛客車有 36 席、46 個站位。職人按色澤挑選檜木，讓防火塗料浸入木材，保留連續的天然紋理。'),
        ('Keeper of the Cypress', 'Grainbound Armour', 'Each coach has 36 seats and room for 46 standing passengers. Craftspeople match the timber by colour and soak fire retardant into the wood.'),
        ('檜の香の守り人', '木目の鎧', '客車1両に座席36人、立席46人。色合いの揃ったヒノキを選び、難燃塗料を染み込ませて美しい木目を残す。')),
    't700': (
        ('橙光的破風者', '斬風長鋒', '以時速 300 公里奔馳時，長鼻的輪廓從尖端漸次展開。衝進隧道的瞬間，前方空氣有了逐步讓路的時間。'),
        ('Lance of the Amber Dawn', 'Wind Cleaver', 'At 300 km/h, the nose widens gradually from its tip. As it enters a tunnel, that long taper gives the air ahead time to move aside.'),
        ('橙光の風切り', '風を裂く穂先', '時速300キロで駆ける車両の鼻先は、先端から徐々に幅を広げる。トンネルに飛び込む瞬間、空気を少しずつ押し分ける。')),
    'n700st': (
        ('曙光的繼承者', '斷電餘燼', '當架空線失去電力，備援電池仍能讓列車低速自走，帶著旅客緩緩駛離隧道或橋梁。'),
        ('Heir to the Dawn', 'The Last Ember', 'When the overhead supply fails, a reserve battery can move the train under its own power at low speed, clear of a tunnel or bridge.'),
        ('曙光の継承者', '残り火の走行', '架線の電力が途絶えても、蓄電池の力で低速自走できる。乗客を乗せたままトンネルや橋からゆっくり抜け出す。')),
    'c301': (
        ('淡水河的先鋒', '雙陣合流', '初代高運量列車以三輛為一組。兩組相連，六輛車一起把淡水河畔的晨間人潮帶進市區。'),
        ('Vanguard of the Tamsui', 'Twin Formation', 'Three cars make up one unit of this first-generation fleet. Two units join forces to carry the morning rush from the river into town.'),
        ('淡水河の先鋒', '双陣合流', '初代の大型電車は3両が一組。二組をつないだ6両が、淡水河沿いの朝の人波を街へ運び込む。')),
    'c321': (
        ('板南的藍盾', '縱橫列陣', '同一節車廂裡，長椅沿窗列隊，橫排座椅轉向行車方向。兩種排法在繁忙的板南線上共用一條走道。'),
        ('Blue Shield of Bannan', 'Crossed Ranks', 'Benches line the windows while rows of transverse seats face down the track. Both formations share the same aisle on the busy Bannan Line.'),
        ('板南の青盾', '縦横の陣', '窓に沿うロングシートと、線路の方向に向くクロスシート。二つの座席配置が、にぎわう板南線の車内で一つの通路を囲む。')),
    'c370': (
        ('高架的巡夜者', '無人之眼', '四輛膠輪車由行控中心統籌行駛。前方沒有固定駕駛室，第一排的旅客也能望見迎面而來的高架彎道。'),
        ('Sentinel of the Skyway', 'The Unmanned Eye', 'Central control guides four rubber-tyred cars. With no permanent cab in front, riders at the very end can see the elevated curves rush towards them.'),
        ('高架の夜警', '無人の眼', 'ゴムタイヤの4両を指令所が制御する。常設の運転室がない先頭から、高架のカーブが迫る様子を見渡せる。')),
    'c371': (
        ('雙岔的渡鴉', '分流之翼', '同一條中和新蘆線，在大橋頭以西伸出兩翼。看清車頭的目的地，這趟走的是迴龍，另一支則通往蘆洲。'),
        ('Raven of the Fork', 'Diverging Wings', 'West of Daqiaotou the line spreads two wings. The destination display tells the tale. This train heads for Huilong, the other branch for Luzhou.'),
        ('分岐の大鴉', '二つの翼', '中和新蘆線は大橋頭の西で翼を広げる。前面の行先表示に注目。この列車は迴龍へ、もう一つの枝は蘆洲へ続く。')),
    'c381': (
        ('雙潮的引路人', '弧形守陣', '車外有兩道藍色波紋，車內的扶手也彎出弧線。門邊的旅客能從不同方向伸手，穩住腳步。'),
        ('Guide of the Twin Tides', 'Arc Guard', 'Two blue waves run along the outside. Inside, curved handrails give standing passengers by the doors a grip from several directions.'),
        ('双潮の案内人', '弧の守り', '車外には青い帯が二筋。車内では手すりが弧を描き、扉近くに立つ人がさまざまな方向からつかまれる。')),
    'medium': (
        ('金環的守衛', '全軸驅動', '金色列車將動力分散到四輛車，每根車軸都有馬達出力。列車由系統自動駕駛，沿環狀線穿過城市。'),
        ('Guardian of the Golden Ring', 'Every Axle Awakes', 'Traction is spread across all four cars, with a motor at every axle. Automatic control guides the golden train around the city.'),
        ('金環の守衛', '全軸駆動', '4両に動力を分散し、すべての車軸にモーターを備える。金色の電車が自動運転で都市の環状線をたどる。')),
    'ap1000': (
        ('空港的藍帆', '行囊列隊', '四輛車的 188 個座位沿著側牆排開，中央留給站立的通勤族。每節車廂還有行李架，接住旅人的大行囊。'),
        ('Blue Sail of the Airfield', 'Passage for Travellers', 'The 188 seats face across the aisles of four cars, leaving the centre open for standing commuters. Racks in every car take travellers’ luggage.'),
        ('空港の青帆', '旅人の通り道', '4両の側壁に沿って188の座席を並べ、中央に立ち客の空間を確保。各車の荷物棚が旅人の大きな荷物を引き受ける。')),
    'ap2000': (
        ('紫翼的信使', '第五車密艙', '四輛旅客車各有 46 個座位。第五輛另闢行李艙，讓預辦登機的行李也能搭上通往航廈的列車。'),
        ('Violet Sky Courier', 'The Fifth Chamber', 'Four passenger cars offer 46 seats each. The fifth is a baggage car that takes checked luggage from the city to the airport.'),
        ('紫翼の使者', '第五の荷室', '客車4両に各46席。もう1両は専用の荷物車で、市内で預けた受託手荷物を空港へ送り届ける。')),
    'danhai': (
        ('潮汐的藍鷺', '離線滑翔', '有架空線時最高可達時速 70 公里。進入無架空線路段，列車改用車載儲能，這時的上限是時速 50 公里。'),
        ('Heron of the Tides', 'Glide Beyond the Wire', 'Under the wire the tram can reach 70 km/h. Where the wire ends it draws on stored energy, with a lower limit of 50 km/h.'),
        ('潮騒の青鷺', '架線を離れて', '架線のある区間では最高時速70キロ。架線が途切れると車載の蓄電装置に切り替わり、上限は時速50キロになる。')),
    'ankeng': (
        ('山城的金鹿', '五節平途', '低地板從第一節延伸到第五節。旅客推著輪椅或嬰兒車穿過車廂接縫，途中不必跨越階梯。'),
        ('Golden Stag of the Hills', 'Level Passage', 'A low floor runs through all five sections. A wheelchair or pushchair can cross the joints without meeting a single step.'),
        ('山里の金鹿', '五連の平路', '最初から最後まで5車体を低い床がつなぐ。車いすやベビーカーで連接部を越えても、途中に階段は現れない。')),
    'urbos': (
        ('港都的綠光', '停站快充', '乘客上下車的短短幾十秒，車上的超級電容就能補充電力。離站後，列車靠儲存的電力駛向下一站，港邊的天空也少了一道架空線。'),
        ('Green Light of the Harbor', 'A Charge at Every Stop', 'While passengers board, the tram tops up its supercapacitors. Stored energy carries it to the next stop, leaving the harbor skyline free of overhead wires.'),
        ('港町の緑の光', '停車中の急速充電', '乗客が乗り降りするわずかな間に、車上のスーパーキャパシタを充電。蓄えた電力で次の駅へ走るので、港の空には架線がありません。')),
    'e1000': (
        ('湘南的望海者', '借景之窗', '兩節相連的車廂開出大片車窗。沿著海岸行駛時，光線和相模灣的海景一起湧進 69 個座位之間。'),
        ('Lookout of Shōnan', 'Windows to the Sea', 'Wide windows open along the articulated pair. On the coast, sunlight and views of Sagami Bay pour in among its 69 seats.'),
        ('湘南の海見守', '海を借りる窓', '連接した2両に大きな窓を開いた。海沿いを行くと、69の座席に光と相模湾の景色が流れ込む。')),
    'e300': (
        ('木紋的時光客', '舊骨新生', '305 編成在舊木造電車的底架上換了車體與轉向架。即使後來裝上冷氣，腳下依舊是熟悉的木地板。'),
        ('Traveller in Timber', 'Second Life of Steel', 'Set 305 received new bodies and bogies on old wooden cars’ underframes. Even when air conditioning arrived, the wooden floor stayed underfoot.'),
        ('木目の時渡り', '古き骨の再生', '305編成は木造電車の台枠に新しい車体と台車を組み合わせた。冷房が加わったあとも、足元に木の床が残る。')),
    'e10': (
        ('星夜的旅人', '連結處的沙龍', '深色木紋隨車廂延伸，在兩節車的交接處留下相向而坐的角落。短短的海岸線，也有了夜行列車的氣氛。'),
        ('Voyager by Starlight', 'A Salon at the Joint', 'Dark woodgrain leads to seats facing one another beside the articulation. For a few stops along the coast, the little tram feels like a night express.'),
        ('星夜の旅人', '連接部のサロン', '深い木目をたどると、2車体のつなぎ目には向かい合わせの席がある。短い海辺の旅に夜行列車の趣が宿る。')),
    'e500': (
        ('海風的織電師', '變頻潮汐', '第二代 500 形率先把變頻控制帶進江之電。加速時，變流器隨著車速調節送往馬達的電壓和頻率。'),
        ('Weaver of the Sea Breeze', 'Shifting Current', 'The second 500 generation brought variable-frequency drives to Enoden. As it accelerates, the inverter varies the voltage and frequency reaching the motors.'),
        ('潮風の織り手', '周波の潮', '二代目500形は江ノ電で初めてVVVF制御を採用。加速に合わせてモーターへ送る電圧と周波数を変える。')),
    'e235': (
        ('環都的翠龍', '第十車的記憶', '多數山手線編組的第十車，來自上一代 E231 系的改造車。舊車披上新綠，繼續在十一輛的隊伍裡繞行東京。'),
        ('Jade Dragon of the Loop', 'Memory of Car Ten', 'In most Yamanote sets, car ten came from the previous E231 fleet. Clad in fresh green, it circles Tokyo once more in a train of eleven.'),
        ('環都の緑龍', '十号車の記憶', '山手線の多くの編成で、10号車は先代のE231系から改造された一両。新緑をまとい、11両の仲間と東京を巡り続ける。')),
    'e233chuo': (
        ('橙線的守誓者', '雙重守護', '主要電氣設備與列車保安設備設有備援。一套設備失效時，另一套能接手，讓列車有機會繼續前行。'),
        ('Oathkeeper in Orange', 'Second Sentinel', 'Key electrical and train protection systems have backups. When one fails, its twin can take over and give the train a chance to keep moving.'),
        ('橙の誓い手', '二重の守護', '主要な電気機器や保安装置を二重に備える。一方に不具合が起きても、もう一方に切り替えて走行を続けられる場合がある。')),
    'e233': (
        ('灣岸的赤刃', '六四分身', '部分十輛編組能在譽田站解開車鉤。六輛繼續沿外房線前進，另四輛轉往東金線，奔向成東。'),
        ('Crimson Blade of the Bay', 'Six and Four', 'Some ten-car sets can uncouple at Honda. Six cars continue on the Sotobō Line while four take the Tōgane Line towards Narutō.'),
        ('湾岸の赤刃', '六と四の分身', '一部の10両編成は誉田駅で連結を解くことができる。6両が外房線を進み、4両は東金線に入って成東へ向かう。')),
    'k201': (
        ('天青的渡海者', '末班接力', '京葉線最後四組藍色 201 系都能拆成兩段。它們守著分合運轉的班次，直到同樣能分身的後繼車到來。'),
        ('The Azure Ferryman', 'Last Relay', 'The last four blue 201 sets on the Keiyō Line could all divide. They held the split services until replacements with the same ability arrived.'),
        ('空色の渡し守', '最後の継走', '京葉線に最後まで残った青い201系4編成は、すべて分割が可能だった。後継の分割編成が来るまで、その運用を守り抜いた。')),
    'k205': (
        ('銀灣的假面', '童話之面', '京葉線新造車換上圓弧黑面板，得了「童話臉」的別名。為了駛過蘇我，這批車的最高速度也提高到時速 110 公里。'),
        ('Mask of the Silver Bay', 'Fairytale Visor', 'New Keiyō sets earned a fairytale nickname for their rounded black masks. Built for runs beyond Soga, they also gained a 110 km/h maximum.'),
        ('銀湾の仮面', 'メルヘンの顔', '京葉線向け新造車は丸みを帯びた黒い前面から「メルヘン顔」と呼ばれた。蘇我以遠への直通に備え、最高速度も時速110キロに高めた。')),
    'k209': (
        ('紅帶的流浪者', '第三十四號餘暉', '四組同伴從京濱東北線轉到京葉線。三組縮短轉往武藏野線，留下的ケヨ34 編成仍以十輛之姿守著東京灣。'),
        ('Wanderer in Red', 'Afterglow of Set 34', 'Four sets came from the Keihin-Tōhoku Line. Three were shortened for the Musashino Line. Set KeYo 34 stayed behind with all ten cars by Tokyo Bay.'),
        ('赤帯の旅人', '三十四番の残照', '京浜東北線から京葉線に渡った4編成。3本が短くなって武蔵野線へ移る中、ケヨ34編成は10両のまま東京湾に残った。')),
    'kk1000': (
        ('緋銀的鑄甲師', '換甲重鑄', '早期車用鋁合金打造，後來的批次換上不鏽鋼車身。紅白車頭之後，曾有整片銀色金屬映著沿線街景。'),
        ('Smith of Red and Silver', 'Reforged Hull', 'The first bodies were aluminium. Later batches took on stainless steel, with broad silver flanks reflecting the streets behind the familiar red and white face.'),
        ('緋銀の鎧鍛冶', '鎧の打ち直し', '初期の車体はアルミ合金。のちにステンレスへと変わり、赤と白の顔の後ろで銀色の側面が沿線の街並みを映した。')),
    'kk2100': (
        ('紅蓮的吟遊者', '起步詠唱', '早期的變頻器在加速時發出逐級攀升的音階。輪子剛轉，月台就聽得出是它出發了。換裝設備後，這段歌聲也成了回憶。'),
        ('The Crimson Minstrel', 'Overture in Motion', 'Early traction inverters sang a rising scale as the wheels began to turn. An equipment change has since silenced that unmistakable station call.'),
        ('紅蓮の吟遊詩人', '発車の詠唱', '初期のインバーターは加速に合わせて音階を奏でた。車輪が動き始めただけでわかる歌声は、機器更新とともに思い出になった。')),
    'kk600': (
        ('赤門的通行者', '越界直通', '為直通淺草線、京成線和北總線而生。每側三扇車門之間，部分橫排座椅後來換成長椅，為尖峰人潮騰出空間。'),
        ('Walker of the Red Gate', 'Across Boundaries', 'Built to run through to the Asakusa, Keisei and Hokusō lines. Benches later replaced rows between the three doors on each side, opening up room at rush hour.'),
        ('赤門の旅人', '境界を越えて', '浅草線、京成線、北総線への直通を見据えて誕生。片側3扉の間をクロスシートからロングシートに改め、ラッシュ時の空間を広げた。')),
    'kk800': (
        ('不倒的赤達摩', '回生之火', '煞車時，牽引馬達化身發電機，把動能變成電力送回電網。這款常跑各站停車的紅色電車在 2019 年退役。'),
        ('The Red Daruma', 'Rekindled Power', 'Under braking, the traction motors became generators and sent energy back into the overhead supply. This veteran of local stops retired in 2019.'),
        ('不屈の赤だるま', '回生の火', '減速すると主電動機が発電機となり、走る力を電気に変えて架線へ返す。各駅停車で活躍した赤い電車は2019年に引退した。')),
    'n700s': (
        ('白銀的御風者', '雙稜風切', '車鼻兩側的稜線在入隧道時削弱微氣壓波。折返之後，同一對稜線來到車尾，又能減輕末節車廂的晃動。'),
        ('Silver Windwarden', 'Twin Wind Blades', 'Ridges on either side of the nose soften pressure waves at tunnel entrances. On the return run those same ridges steady the rear car.'),
        ('白銀の風遣い', '双稜の風切り', '鼻先の両側にある稜線がトンネル突入時の微気圧波を和らげる。折り返して最後尾になると、今度は車体の揺れを抑える。')),
}
