"""Three Yilan Line stages from Badu to Toucheng.

Station distances use TRA mileage. Terrain, gradients and station layouts
are approximations. Tunnels and crossings use metres from each stage's
departure. Parallel single-track bores share one mesh in the game.
https://tip.railway.gov.tw/tra-tip-web/tip/file/f941ae3d-d26b-4085-92dc-9c78e8be37ee#page=151
https://www.railway.gov.tw/tra-tip-web/adr/about-public-info-6?activePage=4&number=47
"""
YILAN=('宜蘭線','Yilan Line','宜蘭線')


def yilan_stages(lines,stops):
    rows=[(*stops[code][:2],round(km*1000)) for code,km in lines['yilan']['st']]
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
        'https://www.necoast-nsa.gov.tw/Attraction-Content.aspx?a=277&l=1',coast=-1,
        crossings=[12383],shot=[21030,'L'],tunnels=[[1345,1520],[1991,4271],[9392,9639],[11308,12009],
        [13668,14580],[15230,15480],[18488,18638],[19408,19722]])
