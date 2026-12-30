"""Yilan Line stages from Badu to Su’ao.

Station distances use TRA mileage. Terrain, gradients and station layouts
are approximations. Tunnels and crossings use metres from each stage's
departure. Parallel single-track bores share one mesh in the game.
https://tip.railway.gov.tw/tra-tip-web/tip/file/f941ae3d-d26b-4085-92dc-9c78e8be37ee#page=151
https://www.railway.gov.tw/tra-tip-web/adr/about-public-info-6?activePage=4&number=47
"""
YILAN=('宜蘭線','Yilan Line','宜蘭線')


def yilan_stages(lines,stops):
    rows=[(stops[code][0],stops[code][1].removesuffix('_Yilan'),round(km*1000)) for code,km in lines['yilan']['st']]
    names=[row[0] for row in rows]

    def stage(key,start,end,heights,desc,source,**opts):
        segment=rows[names.index(start):names.index(end)+1]
        assert len(segment)==len(heights),key
        return dict(id=key,kind=key,base='pingxi',group='rail',chain='yilan',
                    name=YILAN,desc=desc,source=source,electric=True,double=True,
                    stations=[(*row,h) for row,h in zip(segment,heights)],**opts)

    yield stage('yilanWest','八堵','瑞芳',[23,31,45,63],
          ('從暖暖月台往左找暖江橋的黃拱。過四腳亭，鐵路兩度跨越基隆河，穿過隧道抵達瑞芳。',
           'Look left at Nuannuan for the yellow arch of Nuanjiang Bridge. Cross the Keelung River twice beyond Sijiaoting.',
           '暖暖駅の左手には暖江橋の黄色いアーチ。四脚亭を過ぎると、基隆河を二度渡って瑞芳へ向かいます。'),
          'https://tip-tr4cdn.cdn.hinet.net/tra-tip-web/static/file/T-table1140508/mile.pdf#page=2',
          note=('四瑞隧道與橋梁參考臺鐵里程。深澳兩座單線隧道合併呈現，河谷地形、坡度及停靠為遊戲改編。',
                'The Sirui tunnels and bridges follow TRA mileage. The two Shenao tunnels share one bore in the game. Terrain, grades and stops are simulated.',
                '四瑞のトンネルと橋は台鉄のキロ程に基づきます。深澳の単線トンネル2本は1本にまとめ、地形と勾配、停車駅を調整しました。'),
          next='yilanHills', intercity=True, shot=[1515, 'L'],
          tunnels=[[4639, 5015], [5673, 5963], [7302, 7374]], crossings=[1396, 4043, 8583])
    yield stage('yilanHills','瑞芳','福隆',[63,101,107,92,41,18,13],
        ('過了猴硐的洗煤廠，鐵道鑽進山裡，沿雙溪河谷東行。到福隆來一份鐵路便當。',
         'Past the coal plant at Houtong, follow the Shuang river valley to Fulong for a railway bento.',
         '猴硐の選炭場を過ぎ、双渓の谷沿いを東へ。福隆に着いたら名物の駅弁を。'),
        'https://www.ruifang.ntpc.gov.tw/home.jsp?id=c575b7d69217fb91',next='yilanCoast',
        crossings=[432,1381],shot=[4330,'L'],tunnels=[[1730,1892],[2292,2683],[3703,4281],[7565,9641],
        [13155,13362],[14364,14484],[14866,15324],[15727,15994]])
    yield stage('yilanCoast','福隆','頭城',[13,19,16,12,14,8,6],
        ('穿出新草嶺隧道，從左窗迎接太平洋。外澳的沙灘前，龜山島從海上浮起。',
         'Look left after the New Caoling Tunnel. The Pacific opens up, with Turtle Island off Wai’ao Beach.',
         '新草嶺トンネルを抜けると左手に太平洋。外澳の砂浜の沖に亀山島が浮かびます。'),
        'https://www.necoast-nsa.gov.tw/Attraction-Content.aspx?a=277&l=1',coast=-1, next='yilanPlain',
        crossings=[12383],shot=[21030,'L'],tunnels=[[1345,1520],[1991,4271],[9392,9639],[11308,12009],
        [13668,14580],[15230,15480],[18488,18638],[19408,19722]])
    # TRA crossing inventory, pages 19-21, K56+918 to K70+847. The
    # published position of Dingpu Road No. 2, K58+779, falls on the
    # simulator's platform. Put it just before the platform instead.
    yield stage('yilanPlain','頭城','宜蘭',[6,5,9,6,9],
        ('從頭城往南，過頂埔的天橋，在礁溪停一會兒。出了溫泉街，田埂和水圳一路延伸到四城。過了宜蘭河，準備進站。',
         'Head south from Toucheng. Pass the Dingpu footbridge and stop at Jiaoxi. Beyond the hot springs, follow the rice fields to Sicheng and cross the river into Yilan.',
         '頭城を発ち、頂埔の跨線橋をくぐって温泉街の礁渓へ。水田と用水路を眺めながら四城を過ぎ、宜蘭河を渡れば宜蘭駅です。'),
        'https://www.railway.gov.tw/tra-tip-web/adr/about-public-info-6?activePage=20',
        note=('站距採台鐵營業里程。為配合遊戲月台，頂埔路第二平交道移至進站前。',
              'Station distances follow TRA mileage. The second Dingpu Road crossing is shifted to clear the platform.',
              '駅間距離は台鉄の営業キロに基づきます。頂埔路第二踏切はホームと重ならないよう手前に移しました。'),
        crossings=[318,725,1654,2008,2460,4127,4745,5057,6522,7165,7554,10124,10561,11218,11866,12783,14247],
        shot=[8390,'R'],next='yilanLuodong',tunnels=[])

    # Station K71+300 to K80+100. TRA crossing inventory pp.21–22:
    # 校舍路 K71+755, 五結中路 K77+194. 中興路 K78+476 per TRA annual report.
    # https://tip.railway.gov.tw/tra-tip-web/tip/file/6f5427dc-3c99-418d-bb99-b298b8dead23#page=80
    yield stage('yilanLuodong','宜蘭','羅東',[9,12,12,12],
        ('過校舍路平交道，列車爬上高架，田地漸漸落到腳下。跨過蘭陽溪，在二結和中里停靠，進羅東前往右看貯木池。',
         'Climb out of Yilan above the fields and cross the Lanyang River. Stop at Erjie and Zhongli, then look right for the log pond on the way into Luodong.',
         '宜蘭を出ると、高架の下に田園が広がります。蘭陽渓を渡って二結と中里に停車。羅東の手前では右手の貯木池にご注目。'),
        'https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=110',
        note=('站距依台鐵營業里程，高架坡度參考台鐵工程紀錄。站場配線、沿線建築和行車時刻為遊戲重現。',
              'Distances follow TRA station mileage and the viaduct grades draw on TRA engineering records. Track layouts, buildings and running times are simulated.',
              '駅間距離は台鉄の営業キロ、高架の勾配は工事記録を参考にしました。構内配線、建物、運転時刻はゲーム用に再構成しています。'),
        crossings=[455,5894,7176],shot=[4672,'R'],next='yilanSuao',tunnels=[])

    # Xinma is suspended. It is a passing landmark, not a timetable stop.
    # https://tip.railway.gov.tw/tra-tip-web/tip/tip00H/tipH41/viewStaInfo/7130
    # Crossings at K80+438, 80+669, 82+914, 90+849 and 92+778.
    # https://transit.yucts.com/tw/crossings
    yield stage('yilanSuao','羅東','蘇澳',[12,21,11,7],
        ('駛過冬山河的綠色鋼橋，從交錯的拱架下進入冬山站。過武荖坑溪和新馬彎道，在蘇澳新與北迴線分開，沿山腳開到蘇澳。',
         'Cross the green truss bridge and glide beneath the arches at Dongshan. Follow the Xinma curve and leave the North-Link Line at Su’aoxin for the terminus at Su’ao.',
         '冬山河の緑の鉄橋を渡り、アーチが連なる冬山駅へ。新馬のカーブを抜け、蘇澳新で北廻線と分かれ、山裾を終点の蘇澳まで走ります。'),
        'https://travel.dongshan.gov.tw/tourist_spot_view.asp?id=3',
        note=('站距採台鐵營業里程，新馬站暫停營運，本段通過不停。坡度、彎道、配線、速限與時刻是遊戲設定。',
              'Distances follow TRA mileage. Trains pass Xinma while service is suspended. Grades, curves, tracks, speeds and timings are simulated.',
              '駅間距離は台鉄の営業キロに基づき、休止中の新馬駅は通過します。勾配・曲線・配線・速度制限・時刻はゲーム用の設定です。'),
        crossings=[338,569,2814,10749,12678],shot=[4855,'L'],coverVersion=2026123152,tunnels=[])
