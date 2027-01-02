"""Southbound Western and Pingtung lines, then east on the South Link.

Coordinates in this file are metres from each line's origin in live_lines.
Station heights and scene transitions are visual estimates. Engineering and
passenger chainages differ, so bridge positions are fitted between stops.
"""
# TRA bridge inventory and historical photos (Longitudinal and Pingtung).
_BRIDGES = 'https://www.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9#page=65'
_HISTORY = 'https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=81'
_YUANLIN = 'https://www.rb.gov.tw/zh-TW/CREO/CREO_55/CREO_58/20250507_111403/'
_TAINAN = 'https://www.rb.gov.tw/zh-TW/main/main_188/news/main_347/20261019_105610/'
_KAOHSIUNG = 'https://www.rb.gov.tw/zh-TW/main/main_28/20250505_152338/20251104_135332/20250505_153007/'
_PINGTUNG = 'https://www.rb.gov.tw/public/files/artsinfo/1526562054-0.pdf#page=22'
_CHAOFANG = 'https://www.rb.gov.tw/zh-TW/main/main_188/news/main_347/artsinfo_1383/'
# South Link: 1-24 to 1-26 show bridges. Track, alignment and tunnel tables
# in the same survey predate electrification and the Duoliang realignment.
_SOUTH = 'https://www.ey.gov.tw/File/80E5549A172F7ACC#page=43'
_TUNNELS = 'https://tip.railway.gov.tw/tra-tip-web/tip/file/f941ae3d-d26b-4085-92dc-9c78e8be37ee#page=154'
_DUOLIANG = 'https://www.rb.gov.tw/zh-TW/main/main_28/20250505_152320/20251104_134001/20250505_155256/'


def sections(lines, stops):
    heights = {
        'south': (16, 19, 23, 27, 30, 35, 40, 47, 51, 49, 47, 35, 28, 26, 25,
                  30, 30, 24, 21, 20, 19, 17, 16, 12, 13, 15, 14, 11, 10, 11,
                  2, 14, 16, 14, 12, 12, 11, 10, 15, 12, -6, -8, -10, -10, -10, -9),
        'pingtung': (-9, -9, -8, -7, -6, 12, 16, 20, 30, 28, 26, 25, 22, 19,
                     9, 8, 6, 12, 5, 6, 8),
        'south-link': (8, 16, 14, 49, 37, 26, 12, 35, 28, 50, 28),
    }
    routes = {}
    for key, hs in heights.items():
        chain = lines[key]['st']
        assert len(chain) == len(hs), key
        routes[key] = [(*stops[c][:2], round(km * 1000), h)
                       for (c, km), h in zip(chain, hs)]

    def stage(line, first, last, id, desc, cue, source, shot, runs,
              double=True, tunnels=(), single=()):
        # Each (end, landscape) pair continues exactly where the previous
        # one stopped. Keep absolute chainages here to compare with surveys.
        stations = routes[line][first:last + 1]
        origin, end = stations[0][2], stations[-1][2]
        zones = []
        start = origin
        for stop, kind in runs:
            assert start < stop <= end, (id, stop)
            zones.append([start - origin, stop - origin, kind])
            start = stop
        assert start == end, id
        def relative(spans):
            return [[s - origin, e - origin] for s, e in spans]
        record = dict(id=id, line=line, stations=stations, desc=desc, cue=cue,
                      source=source, electric=True, double=double,
                      zones=zones, tunnels=relative(tunnels), shot=[shot[0] - origin, shot[1]])
        if single:
            record['single'] = relative(single)
        return record

    yield stage('south', 0, 5, 'yuanlin',
        ('離開彰化的站場，花壇以南的田埂一路延伸到大村葡萄園。往員林的軌道逐漸抬高，屋頂從窗邊退到腳下。',
         'Beyond the yards at Changhua, fields give way to the vineyards of Dacun. The line climbs above the rooftops on the way into Yuanlin.',
         '彰化の構内を抜け、花壇の田畑から大村のブドウ畑へ。員林に近づくと線路が高架に上がり、家々の屋根が眼下に並びます。'),
        ('從左窗看八卦山一側的果園，過員林後再看高架如何降回平地。',
         'Look left towards the orchards on the Bagua side, then watch the line drop back to ground level after Yuanlin.',
         '左手の八卦山側に広がる果樹園を眺め、員林を過ぎて高架から地上へ降りるところに注目。'),
        _YUANLIN, (10500, 'L'),
        [(1750,'city'),(3580,'industrial'),(5840,'field'),(7400,'town'),(8900,'field'),
         (10900,'orchard'),(11800,'town'),(12150,'orchard'),(16400,'viaduct'),
         (17350,'city'),(18750,'town'),(20100,'field'),(21100,'orchard'),(21900,'town')])

    yield stage('south', 5, 10, 'zhuoshui',
        ('鐵路貼著八卦山南麓到二水，集集線在這裡分岔。越過濁水溪的寬闊河床，對岸便是雲林的林內。',
         'Follow the foot of the Bagua hills to Ershui, where the Jiji branch diverges. Across the broad bed of the Zhuoshui River lies Linnei in Yunlin.',
         '八卦山の裾を走り、集集線が分かれる二水へ。広い濁水渓の河原を渡ると、対岸は雲林県の林内です。'),
        ('二水開出後切到左窗。橋上可以順著河道往山裡看，過橋才收回駕駛視角。',
         'Take the left window after Ershui for the upstream view into the hills. Switch back to the cab on the far bank.',
         '二水を出たら左の窓へ。橋の上から上流の山並みを眺め、対岸に着いたら運転台に戻りましょう。'),
        _BRIDGES, (36900, 'L'),
        [(22600,'town'),(25100,'field'),(27000,'town'),(29000,'orchard'),(31200,'field'),
         (32900,'town'),(34900,'hill'),(36150,'field'),(37622,'river'),(39150,'hill'),
         (41000,'town'),(43000,'orchard'),(44250,'field'),(45600,'town'),
         (47700,'industrial'),(49700,'city')])

    yield stage('south', 10, 16, 'minxiong',
        ('斗六市街漸漸散開，田間的短橋一座接一座。過石龜後跨溪進入嘉義縣，民雄以南又見牛稠溪。',
         'Douliu thins out into farmland broken by short bridges. Beyond Shigui a stream marks the crossing into Chiayi County. The Niuchou River follows Minxiong.',
         '斗六の街並みが途切れ、田園に短い橋が続きます。石亀の先で川を渡って嘉義県に入り、民雄の南で牛稠渓を越えます。'),
        ('過民雄先看右窗的平原。從嘉北到嘉義只剩 2.6 公里，這一站試著提早收動力。',
         'Watch the plain to the right after Minxiong. Jiabei to Chiayi is just 2.6 km, so try coasting early on that last hop.',
         '民雄を過ぎたら右手の平野を眺めましょう。嘉北から嘉義まではわずか2.6キロ。最後の区間は早めに惰行へ。'),
        _BRIDGES, (74400, 'R'),
        [(51500,'city'),(53900,'industrial'),(55900,'field'),(57700,'town'),
         (57867,'river'),(58500,'town'),(60700,'field'),(61750,'town'),(63540,'field'),
         (63658,'river'),(64900,'field'),(66800,'town'),(68200,'field'),(68337,'river'),
         (70400,'field'),(72900,'town'),(75100,'field'),(76600,'industrial'),(77450,'field'),
         (77659,'river'),(79150,'town'),(80900,'city')])

    yield stage('south', 16, 20, 'houbi',
        ('從嘉義一路往西南，水上與南靖之間只隔一小段田野。八掌溪的另一頭，後壁的稻田把視野拉到很遠。',
         'Head southwest from Chiayi. A short stretch of fields separates Shuishang and Nanjing. Across the Bazhang River, the rice paddies of Houbi stretch to the horizon.',
         '嘉義から南西へ。水上と南靖の間の短い田園区間を抜け、八掌渓を渡ると後壁の水田が遠くまで広がります。'),
        ('南靖過後找八掌溪橋，過橋再換右窗，讓田埂從近處一條條滑過。',
         'Pick out the Bazhang bridge after Nanjing. Once across, try the right window for the passing rows of paddy banks.',
         '南靖から八掌渓の橋を探し、渡り終えたら右の窓へ。手前のあぜ道が次々に流れていきます。'),
        _BRIDGES, (98350, 'R'),
        [(82900,'city'),(84250,'industrial'),(86700,'field'),(88300,'town'),(89500,'field'),
         (90600,'town'),(92300,'field'),(92595,'river'),(95500,'field'),(96500,'town'),
         (101350,'field'),(102600,'industrial'),(103800,'city')])

    yield stage('south', 20, 25, 'zengwen',
        ('新營南邊先過急水溪，沿著柳營、林鳳營的農田往南。隆田與拔林相隔不遠，拔林之後的曾文溪橋才是長鏡頭。',
         'Cross the Jishui River south of Xinying and follow the fields past Liuying and Linfengying. The short hop from Longtian to Balin sets up a long view over the Zengwen River.',
         '新営の南で急水渓を越え、柳営と林鳳営の田園を南下。隆田から抜林までの短い駅間の先に、長い曽文渓橋が待っています。'),
        ('隆田出站到拔林只有 2.2 公里。停妥再出發，從左窗望向曾文溪上游。',
         'Allow for just 2.2 km between Longtian and Balin. After stopping at Balin, look left up the Zengwen River.',
         '隆田から抜林までは2.2キロ。抜林で停車を決めたら、次は左の車窓から曽文渓の上流を眺めてみましょう。'),
        _BRIDGES, (120550, 'L'),
        [(104850,'city'),(106090,'field'),(106405,'river'),(107800,'town'),(110400,'field'),
         (111550,'town'),(113700,'field'),(114700,'orchard'),(115650,'field'),(117300,'town'),
         (118300,'field'),(119100,'town'),(120200,'field'),(120912,'river'),(122300,'field'),(123300,'town')])

    yield stage('south', 25, 30, 'nanke',
        ('善化的農田過後，南科一帶的廠房沿線排開。跨過鹽水溪進入永康，過大橋站才從地面駛入臺南地下段。',
         'The fields of Shanhua give way to factories around Nanke. Cross the Yanshui River into Yongkang and pass Daqiao before descending beneath Tainan.',
         '善化の田畑を抜けると南科の工場が並びます。塩水渓を渡って永康へ。大橋を過ぎてから台南の地下区間に入ります。'),
        ('先從右窗看南科。大橋出發後換回前窗，留意進入地下時月台燈光和停車距離。',
         'Look right at Nanke. Switch to the cab after Daqiao and watch the platform lights and stopping distance underground.',
         '南科で右の車窓を楽しんだら、大橋発車後は前面展望へ。地下に入ったらホームの明かりと停車位置までの距離に注目。'),
        _TAINAN, (127350, 'R'),
        [(124200,'town'),(125600,'field'),(128850,'industrial'),(130200,'field'),(131900,'town'),
         (133700,'field'),(133916,'river'),(135200,'industrial'),(136700,'town'),(138100,'industrial'),
         (140450,'city'),(142300,'underground')])

    yield stage('south', 30, 35, 'baoan',
        ('從臺南的地下月台發車，重見日光後便接近保安。過仁德到中洲，沙崙線在這裡分出去，縱貫線則跨二仁溪往路竹。',
         'Start below Tainan and emerge into daylight near Bao’an. Beyond Rende, the Shalun branch leaves at Zhongzhou while the main line crosses the Erren River towards Luzhu.',
         '台南の地下ホームを出発し、地上に出るとまもなく保安。仁徳の先の中洲で沙崙線と分かれ、二仁渓を渡って路竹へ向かいます。'),
        ('保安到仁德只隔 1.4 公里，試著少加一段動力。中洲之後從右窗看二仁溪。',
         'Try one less power notch on the 1.4 km hop from Bao’an to Rende. Look right for the Erren River after Zhongzhou.',
         '保安から仁徳はわずか1.4キロ。力行を一段控えてみましょう。中洲の先では右手に二仁渓が見えます。'),
        _TAINAN, (155200, 'R'),
        [(147650,'underground'),(148600,'town'),(149300,'field'),(151900,'town'),(153250,'field'),
         (154300,'town'),(155070,'field'),(155320,'river'),(156150,'field'),(157250,'town'),
         (158500,'industrial'),(159700,'town')])

    yield stage('south', 35, 39, 'gangshan',
        ('路竹南邊，農田與廠房輪番出現。進了岡山，沿橋頭、楠梓往南，再轉向西南接近新左營的轉乘站場。',
         'Fields and factory sheds alternate south of Luzhu. Run through Gangshan, Qiaotou and Nanzi before swinging southwest towards the interchange at Xinzuoying.',
         '路竹の南で田畑と工場が交互に現れます。岡山、橋頭、楠梓を経て南西に向きを変えると、新左営の乗換駅が近づきます。'),
        ('路竹到岡山有 7.8 公里。到岡山後站距縮短，留意橋頭與楠梓的進站節奏。',
         'The first run is 7.8 km. After Gangshan, adapt your braking to the closer stops at Qiaotou and Nanzi.',
         '路竹から岡山は7.8キロ。岡山を過ぎると駅間が短くなるので、橋頭と楠梓でブレーキのタイミングを変えてみましょう。'),
        _BRIDGES, (163450, 'L'),
        [(160650,'town'),(162450,'industrial'),(164500,'field'),(165700,'industrial'),(166130,'field'),
         (166270,'river'),(168700,'city'),(169900,'field'),(171900,'town'),(173400,'industrial'),
         (176450,'city'),(178300,'town'),(180400,'city')])

    yield stage('south', 39, 45, 'neiwei',
        ('新左營還看得到天光，下一站左營已在地下。沿美術館、鼓山方向前進，鐵路轉向東，經三塊厝進高雄。',
         'Daylight at Xinzuoying, underground by Zuoying. Run past the Museum of Fine Arts and Gushan, then turn east through Sankuaicuo into Kaohsiung.',
         '新左営は地上、次の左営はもう地下。美術館と鼓山を経て東へ向きを変え、三塊厝を通って高雄に入ります。'),
        ('新左營與左營是兩站。三塊厝到高雄只有 900 公尺，最後一站試著平順起步、一次停準。',
         'Xinzuoying and Zuoying are separate stops. With only 900 m from Sankuaicuo to Kaohsiung, aim for one smooth start and stop.',
         '新左営と左営は別の駅です。三塊厝から高雄までは900メートル。穏やかに発車し、一度で停止位置を狙いましょう。'),
        _KAOHSIUNG, (180820, 'R'),
        [(181250,'city'),(189000,'underground')])

    yield stage('pingtung', 0, 4, 'zhengyi',
        ('高雄往東，從民族、科工館一路穿過市區地下。正義站前後的曲線，把下一座月台的燈光慢慢帶進視野。',
         'Head east beneath Kaohsiung through Minzu and the Science and Technology Museum. The curves near Zhengyi bring the next platform lights into view.',
         '高雄から東へ、民族、科工館と市街地の地下を走ります。正義の前後ではカーブの先に次のホームの明かりが浮かびます。'),
        ('試著連停四站。民族到科工館只有 1.1 公里，過了科工館，下一段才拉長到 1.8 公里。',
         'Try four precise stops. Minzu to the Science and Technology Museum is just 1.1 km. The next stretch to Zhengyi opens out to 1.8 km.',
         '連続する4駅で定位置停車に挑戦。民族から科工館は1.1キロ、その先の正義までは1.8キロに伸びます。'),
        _KAOHSIUNG, (3100, 'L'), [(5500,'underground')])

    yield stage('pingtung', 4, 8, 'gaoping',
        ('鳳山開出後回到地面，沿後庄、九曲堂往東。過高屏溪時，右邊是舊下淡水溪鐵橋所在的下游，對岸就是屏東平原。',
         'Emerge from underground after Fongshan and head east through Houzhuang and Jiuqutang. Across the Gaoping River lies the Pingtung Plain. The old iron bridge is on the downstream side, to the right.',
         '鳳山を出て地上に戻り、後庄と九曲堂を経て東へ。高屏渓の右手、下流側は旧鉄橋のある方角。対岸には屏東平野が広がります。'),
        ('九曲堂之後換右窗看寬闊的河床。六塊厝出站後只剩 2.3 公里就到屏東。',
         'Take the right window after Jiuqutang for the wide riverbed. Just 2.3 km separates Liukuaicuo from Pingtung.',
         '九曲堂を出たら右の車窓から広い河原を。六塊厝から屏東はあと2.3キロです。'),
        _HISTORY, (15800, 'R'),
        [(7090,'underground'),(8350,'city'),(9890,'town'),(11200,'industrial'),(12800,'field'),
         (14200,'town'),(15050,'field'),(16650,'river'),(18100,'field'),(19350,'town'),(20900,'viaduct')])

    yield stage('pingtung', 8, 13, 'zhutian',
        ('在屏東站轉向東南，沿高架線經歸來、麟洛與西勢。竹田一帶的田網從腳下掠過，再跨東港溪進潮州。',
         'Turn southeast at Pingtung and ride the viaducts through Guilai, Linluo and Xishi. The patchwork of fields at Zhutian gives way to the Donggang River on the approach to Chaozhou.',
         '屏東で南東に向きを変え、高架線で帰来、麟洛、西勢へ。竹田の田畑を見下ろし、東港渓を渡って潮州に入ります。'),
        ('從屏東到西勢，三段站距都不到 3 公里。西勢之後換左窗，望向平原東邊的山腳。',
         'Each of the first three hops is under 3 km. After Xishi, look left towards the foothills on the eastern edge of the plain.',
         '屏東から西勢までの3区間はいずれも3キロ未満。西勢を出たら左の窓から平野の東に連なる山裾を眺めましょう。'),
        _PINGTUNG, (30500, 'L'),
        [(22500,'viaduct'),(23000,'field'),(24600,'viaduct'),(25100,'orchard'),
         (26600,'viaduct'),(27500,'field'),(29100,'viaduct'),(30600,'field'),(33450,'viaduct'),
         (33700,'river'),(35900,'viaduct')])

    yield stage('pingtung', 13, 17, 'nanzhou',
        ('從潮州南端的站場回到平原，經崁頂到南州。軌道在南州分成兩線，穿過鎮安，爬上林邊的高架月台。',
         'Leave the Chaozhou yards for the plain at Kanding. A second track joins at Nanzhou. Run through Zhen’an before climbing to the elevated platforms at Linbian.',
         '潮州の構内を抜け、崁頂の平野へ。南州で複線になり、鎮安を経て林辺の高架ホームまで上がります。'),
        ('從駕駛席看南州前後的股道變化，到鎮安再轉向右窗看農田。',
         'Watch the tracks change around Nanzhou from the cab, then switch to the right window at Zhen’an for the fields.',
         '運転台から南州前後の線路の変化を見て、鎮安では右の窓から田畑を眺めましょう。'),
        _CHAOFANG, (45800, 'R'),
        [(36300,'viaduct'),(37500,'industrial'),(40100,'field'),(41500,'town'),(42600,'orchard'),
         (44000,'town'),(46400,'field'),(47500,'town'),(48750,'orchard'),(50100,'viaduct')],
        double=False, single=[(35900,43200)])

    yield stage('pingtung', 17, 20, 'jiadong',
        ('離開林邊的高架月台，跨過林邊溪後往東南。佳冬與東海之間一邊是聚落、一邊是果園，下一站便是南迴線起點枋寮。',
         'Leave the elevated platform at Linbian and cross the Linbian River. Villages alternate with orchards between Jiadong and Donghai. Fangliao marks the start of the South Link.',
         '林辺の高架ホームを離れ、林辺渓を渡って南東へ。佳冬から東海にかけて集落と果樹園が交互に現れ、次は南廻線の起点、枋寮です。'),
        ('開出林邊先看右邊的河面，過東海再切回駕駛席，留意進入枋寮站場的速度。',
         'Look right across the river as you leave Linbian. Return to the cab after Donghai to manage your approach to Fangliao.',
         '林辺を出たら右手の川面を眺め、東海を過ぎたら運転台へ。枋寮構内に入る速度に気を配りましょう。'),
        _CHAOFANG, (51100, 'R'),
        [(50850,'viaduct'),(51300,'river'),(51900,'viaduct'),(53400,'field'),(54600,'town'),
         (56300,'orchard'),(57750,'town'),(59200,'field'),(60200,'orchard'),(61200,'town')],
        double=False)

    # The Jiahe structure runs above ground. The shorter Neishi shelter and
    # the 152 m New Duoliang No. 1 differ from the original tunnel register.
    # https://www.travel-taiwan-rail.idv.tw/subject/datapage/TRA_railtunnel.htm
    yield stage('south-link', 0, 3, 'neishi',
        ('在枋寮接上南迴線。加祿與內獅間，平地上突然出現一段長廊，那是嘉和遮體。過內獅後，線路從果園爬向枋山。',
         'Join the South Link at Fangliao. The long covered way on level ground between Jialu and Neishi is the Jiahe shelter. Beyond Neishi the line climbs out of the orchards towards Fangshan.',
         '枋寮で南廻線へ。加禄と内獅の間、平地に突然現れる長い覆いが嘉和遮体です。内獅を過ぎると、果樹園を抜けて枋山へ上ります。'),
        ('內獅出站後選右窗，找山坡與海岸同時入鏡的地方。下一段鐵路就要轉進山谷了。',
         'Take the right window beyond Neishi for a glimpse of coast below the hillside. The next stage turns inland up the valley.',
         '内獅を出たら右の窓へ。斜面の下に海岸が見える瞬間を探しましょう。次の区間は谷の奥へ向かいます。'),
        _TUNNELS, (11280, 'R'),
        [(1100,'town'),(2700,'field'),(4730,'orchard'),(5840,'town'),(6720,'field'),
         (8040,'orchard'),(9370,'town'),(10300,'orchard'),(11750,'coast'),(13600,'hill')],
        double=False, tunnels=[(6802,7982),(11850,11995),(12664,12704),(12980,13065)])

    # Central signal box–Guzhuang is the double-track portion of this run.
    # The intermediate signal and crossing points are not passenger stops.
    yield stage('south-link', 3, 4, 'fangye',
        ('枋山到大武相隔 30.2 公里，中間沒有客運停靠站。沿枋山溪進入山區，越過枋野二號橋，穿過長達 8,070 公尺的中央隧道，最後在大武溪畔重見開闊的天空。',
         'No passenger stop breaks the 30.2 km run to Dawu. Follow the Fangshan valley over Fangye No. 2 Bridge and through the 8,070 m Central Tunnel. The sky finally opens up over the Dawu River.',
         '枋山から大武まで、旅客列車が停まる駅のない30.2キロ。枋山渓の谷から枋野二号橋を渡り、全長8,070メートルの中央トンネルへ。大武渓で再び空が広がります。'),
        ('枋野二號隧道一出，右窗就是溪谷。中央隧道前轉為雙線，過古莊又合回單線。',
         'Look right for the gorge as Fangye No. 2 Tunnel ends. The track doubles before Central Tunnel and returns to a single line at Guzhuang.',
         '枋野二号トンネルを出たら右手の谷へ。中央トンネル手前で複線になり、古荘で再び単線に戻ります。'),
        _SOUTH, (21800, 'R'),
        [(14300,'hill'),(14455,'viaduct'),(14610,'hill'),(14900,'viaduct'),(16520,'hill'),
         (16720,'viaduct'),(17380,'hill'),(17610,'viaduct'),(18070,'hill'),(18135,'river'),
         (21498,'hill'),(21645,'viaduct'),(21712,'hill'),(21904,'river'),(32038,'hill'),
         (32196,'river'),(38199,'hill'),(38259,'river'),(40120,'hill'),(40245,'viaduct'),
         (42932,'hill'),(43446,'river'),(43800,'town')],
        double=False, single=[(13600,23657),(40519,43800)],
        tunnels=[(13945,14245),(14917,15502),(15795,16483),(17170,17326),
                 (17729,17934),(18218,20027),(20777,21497),(22004,23364),
                 (23745,31815),(32243,32382),(32648,38131),(38548,38726),
                 (38828,39113),(39319,40009),(40329,40379),(40728,40881),
                 (41108,41478),(41948,42126),(42192,42393),(42523,42895)])

    yield stage('south-link', 4, 6, 'duoliang',
        ('從大武往北，大鳥隧道後的海面忽隱忽現。停靠瀧溪，再沿多良改線後的海岸側前進，穿出短隧道，越過金崙溪口。',
         'The Pacific comes and goes north of the Daniao Tunnel. Stop at Longxi, follow the realigned coastal track at Duoliang and emerge from a short tunnel before crossing the Jinlun estuary.',
         '大武から北へ。大鳥トンネルを抜けると海が見え隠れします。滝渓に停車し、多良の海側に移った線路へ。短いトンネルの先で金崙渓の河口を渡ります。'),
        ('瀧溪出發後選右窗。多良是沿線風景，下一個要停的客運站是金崙。',
         'Choose the right window after Longxi. Enjoy Duoliang from the moving train. Your next passenger stop is Jinlun.',
         '滝渓からは右の窓へ。多良は車内から楽しむ通過地点です。次の停車駅は金崙です。'),
        _DUOLIANG, (60920, 'R'),
        [(44000,'town'),(45200,'hill'),(45759,'coast'),(45951,'river'),(46146,'coast'),
         (49800,'hill'),(49892,'coast'),(50110,'river'),(50704,'hill'),(53010,'coast'),
         (53390,'viaduct'),(54965,'hill'),(55072,'coast'),(55350,'river'),(55800,'town'),
         (57718,'hill'),(60460,'coast'),(60615,'hill'),(61245,'coast'),(62870,'hill'),
         (62928,'coast'),(63494,'estuary'),(63900,'town')],
        double=False, tunnels=[(44018,45198),(46146,49800),(50230,50704),(52451,52525),
                               (53513,54965),(55808,57044),(57521,57718),(60463,60615),
                               (61248,61293),(61346,62869)])

    # The existing stage "south" covers 63.9–74.8 km (Jinlun–Taimali).
    yield stage('south-link', 7, 10, 'zhiben',
        ('太麻里北邊的海岸留在右手，穿過新吉隧道，沿華源往北。跨越知本溪後，海景換成臺東平原的田野，再經康樂抵達臺東。',
         'Keep the coast to your right north of Taimali. Pass through Xinji Tunnel and follow the shore at Huayuan. Beyond the Zhiben River the Taitung Plain takes over, with Kangle the last stop before Taitung.',
         '太麻里から海岸を右手に、新吉トンネルを抜けて華源を北上。知本渓を渡ると景色は台東平野の田畑に変わり、康楽を経て台東に到着します。'),
        ('新吉隧道出來先看右邊的海。過知本後換左窗，從利嘉溪橋望向山地。',
         'Look right for the sea after Xinji Tunnel. After Zhiben, move to the left window for the mountain view across the Lijia River.',
         '新吉トンネルの先は右に海。知本を過ぎたら左の窓に移り、利嘉渓の橋から山並みを眺めましょう。'),
        _SOUTH, (79800, 'R'),
        [(75200,'town'),(75382,'field'),(75703,'river'),(76900,'coast'),(77592,'hill'),
         (79860,'coast'),(80160,'viaduct'),(82400,'coast'),(84617,'field'),(85013,'river'),
         (85900,'field'),(87300,'town'),(88700,'orchard'),(90226,'field'),(90644,'river'),
         (92800,'field'),(94250,'town'),(95760,'field'),(95960,'river'),(97100,'field'),
         (98100,'town')],
        double=False, tunnels=[(77223,77591)])
