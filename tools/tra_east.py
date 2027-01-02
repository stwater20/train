"""East Rift Valley and two feeder lines. Chainage is in metres.
Heights and scenic boundaries are indicative, not a signalling plan.
Reference photos and engineering background (no third-party image assets):
https://sslife.tw/2018-ct273/
https://www.xinmedia.com/article/201777
https://east.taiwan.net.tw/pwa/zh-tw/attraction/1711/
https://www.ey.gov.tw/File/96FF49170F750F87#page=136
"""
VALLEY = 'hualien-taitung'
UPGRADE = 'https://www.rb.gov.tw/zh-TW/main/main_28/20250505_152320/20251104_133945/20250505_152601/'
SIGHTS = 'https://www.railway.gov.tw/tra-tip-web/tip/file/c3e0a0e0-61f3-402d-8196-3b93ab11071d#page=1'


def sections(lines, stops):
    def stage(key, first, heights, shot, zones, desc, cue, *, line=VALLEY,
              tunnels=(), single=(), source=UPGRADE, double=False):
        pairs = lines[line]['st'][first:first+len(heights)]
        stations = [(*stops[code][:2], round(km*1000), h)
                    for (code, km), h in zip(pairs, heights)]
        length = stations[-1][2] - stations[0][2]
        boundaries = [(int(token.split(':')[0]),token.split(':')[1]) for token in zones.split()]
        return dict(id=key, line=line, stations=stations, shot=shot, source=source,
                    desc=desc, cue=cue, double=double, electric=line==VALLEY,
                    tunnels=list(tunnels), single=list(single),
                    zones=[[a,b,k] for (a,k),(b,_) in zip(boundaries,boundaries[1:]+[(length,'')])])

    yield stage('linrong', 5, [44,49,64,87], [3070,'R'],
        '0:town 630:field 2340:river 3620:hill 5050:underground 6850:field 8080:town 8960:orchard 11860:town',
        ('豐田出站，越過花蓮溪的寬河床，列車鑽進溪口隧道。林榮新光的月台就在隧道裡，出洞才又見到南平的田野。',
         'After Fengtian, cross the wide bed of the Hualien River and enter Xikou Tunnel. Linrong Shin Kong station is inside. Daylight returns over the fields of Nanping.',
         '豊田を出ると、花蓮渓の広い河原を渡って渓口トンネルへ。途中に林栄新光の地下ホームがあり、地上に出ると南平の田園が広がります。'),
        ('別等到看見出口才煞車。進入隧道就看剩餘距離，留意林榮新光的停車標。',
         'Start checking the distance in the tunnel. Look for the stop marker at Linrong Shin Kong well before the exit.',
         '出口を待たず、トンネルに入ったら残りの距離を確認。林栄新光の停止位置を見落とさないように。'),
        single=[[8400,12600]])

    yield stage('wanrong', 8, [87,127,113], [3500,'L'],
        '0:town 810:orchard 2560:hill 3250:river 3930:field 4580:town 5530:field 6920:hill 9100:field 9810:town',
        ('從鳳林的街屋開往萬榮，兩側果園漸漸收窄。過了萬榮，路線往溪床下方鑽，出洞再進光復。',
         'Orchards close in beyond the houses of Fenglin. South of Wanrong the tracks dive beneath a stream before emerging near Guangfu.',
         '鳳林の町を離れると、両側から果樹園が迫ります。万栄の先で川底をトンネルで抜け、光復の町へ。'),
        ('兩站之間有上坡也有下坡，萬榮出站後先收動力，觀察速度表再補煞車。',
         'Watch the speedometer as the climb turns into a descent past Wanrong. Coast before applying the brake.',
         '万栄を過ぎると上りから下りへ。いったん惰行し、速度計を見ながらブレーキを調整します。'),
        tunnels=[[7080,8900]], single=[[0,4900]])

    yield stage('fuyuan', 10, [113,151,165,105], [5200,'R'],
        '0:town 840:field 3740:orchard 4930:field 7200:town 7930:field 9910:river 10350:town 11250:field 12510:hill 13600:orchard 15350:field 18120:river 18620:town',
        ('光復以南的田塊一路鋪到大富。過了富源，從坡頂順著縱谷往瑞穗滑行，進城前再過一條溪。',
         'South of Guangfu, long fields reach Dafu. Beyond Fuyuan, roll down the valley and across the water into Ruisui.',
         '光復から大富まで、長い田畑が続きます。富源の先は谷を下り、小さな川を渡って瑞穂の町へ。'),
        ('大富到富源只有 3.2 公里，下一段卻有 9.1 公里。最後一段下坡，留意惰行時速度還會增加。',
         'Dafu to Fuyuan is just 3.2 km. The next 9.1 km include a descent where the train can accelerate even while coasting.',
         '大富から富源までは3.2 km、次は9.1 km。下り坂では惰行中も加速するので速度に注意を。'))

    yield stage('wuhe', 13, [105,126,139], [17960,'L'],
        '0:town 940:river 1570:orchard 3080:hill 7460:field 8800:town 10050:field 12900:hill 14500:field 17600:river 18340:field 19300:town',
        ('瑞穗出發，短暫的河景後是舞鶴台地。從新自強隧道再回到陽光下，經三民，往玉里的田間前進。',
         'Leaving Ruisui, a glimpse of water gives way to the Wuhe plateau. Emerge from New Ziqiang Tunnel and run through Sanmin to Yuli.',
         '瑞穂を出ると川の向こうに舞鶴台地が迫ります。新自強トンネルから日差しの中に戻り、三民を経て玉里へ。'),
        ('兩個站間都接近十公里。試試在出洞前穩住速度，讓列車滑進三民的進站區。',
         'Both legs are around ten kilometres long. Settle the speed before leaving the tunnel and coast toward Sanmin.',
         'どちらの駅間も約10 km。トンネル内で速度を整え、三民の手前で惰行してみましょう。'),
        tunnels=[[4180,6847]], single=[[9400,20200]])

    yield stage('kecheng', 15, [139,177,222,252,265], [1218,'R'],
        '0:town 580:field 3240:river 4140:hill 5680:field 6480:town 7280:field 9600:river 10000:orchard 11900:field 12500:town 13200:field 16000:orchard 18400:town 19550:field 22000:hill 23100:field 25100:town',
        ('玉里出站不久，兩道紅色弧線從稻田裡升起，那是客城鐵橋。往東里、東竹和富里，田埂一路延伸到池上。',
         'Twin red arches rise above the paddies just outside Yuli at Kecheng Bridge. Follow the fields past Dongli, Dongzhu and Fuli to Chishang.',
         '玉里を出てまもなく田んぼに浮かぶ二つの赤いアーチが客城鉄橋。東里、東竹、富里を経て池上へ向かいます。'),
        ('用電影模式看車廂一節一節穿過紅拱，再回駕駛席。上坡時，把加速的餘裕留給東里。',
         'Watch the coaches pass through the red arches in Cinema mode. Back in the cab, allow time to climb toward Dongli.',
         '映画モードで客車が赤いアーチをくぐる様子を眺め、運転席へ。東里への上りは加速に時間がかかります。'),
        source=SIGHTS)

    yield stage('luye', 21, [236,213,208,163], [4820,'L'],
        '0:town 770:field 2180:viaduct 3150:field 6240:orchard 7130:town 7920:field 9620:town 10800:orchard 12140:river 12530:hill 13640:field 15100:town',
        ('離開關山的稻田後，果園和聚落輪流出現在窗邊。瑞和與瑞源相距很近，過了瑞源才是往鹿野的長下坡。',
         'Rice fields give way to orchards and small villages outside Guanshan. Ruihe and Ruiyuan are close together, before the descent to Luye.',
         '関山の水田を過ぎると果樹園と集落が交互に現れます。瑞和と瑞源はすぐ隣。瑞源の先は鹿野への下りです。'),
        ('瑞和到瑞源僅 2.7 公里。試著少用一段動力，提早惰行，讓進站煞車更平順。',
         'Only 2.7 km separate Ruihe and Ruiyuan. Use a lower power notch and coast early for a smoother stop.',
         '瑞和から瑞源まではわずか2.7 km。力行を一段抑えて、早めの惰行から滑らかに停車します。'),
        source=SIGHTS)

    yield stage('shanli', 24, [163,107,36], [2700,'R'],
        '0:town 720:orchard 1820:hill 2260:river 3230:hill 4700:field 5740:town 6600:field 7720:hill 12000:orchard 12900:town',
        ('出鹿野後，列車跨過鹿野溪。停靠山里，跟著軌道轉進山腹，穿過山里隧道抵達臺東市郊。',
         'Cross the Luye River and stop at Shanli. A curve into the hillside takes you through Shanli Tunnel to the outskirts of Taitung.',
         '鹿野渓を渡って山里に停車。山裾を曲がり、山里トンネルを抜けると台東の町が近づきます。'),
        ('山里出站後還有 8.2 公里。隧道內改看速度和距離，避免在下坡中不知不覺超速。',
         'There are 8.2 km left after Shanli. Use the distance and speed displays in the tunnel to manage the descent.',
         '山里から終点まで8.2 km。トンネルでは速度と距離の表示を頼りに、下りの速度を抑えます。'),
        tunnels=[[8050,11820]],single=[[0,6100]],source=SIGHTS)

    yield stage('zhuzhong', 0, [26,27,43,54,70,92,98], [8350,'L'],
        '0:city 810:viaduct 6920:town 7550:field 8840:hill 9830:orchard 11800:field 12900:town 14000:industrial 14750:town',
        ('從北新竹沿市區高架到竹中。六家線在這裡分岔，柴油列車繼續往上員、榮華和竹東。',
         'Ride the viaduct to Zhuzhong, where the Liujia branch splits away. Take the diesel train onward to Shangyuan, Ronghua and Zhudong.',
         '北新竹から高架を走り、六家線が分岐する竹中へ。気動車で上員、栄華を経て竹東まで進みます。'),
        ('前段連停三站。過了竹中，從高架回到地面，改看單線旁的月台和停車標。',
         'Make three short stops on the shared stretch. After Zhuzhong watch for the stop markers on the single-track section.',
         '共用区間では3駅に続けて停車。竹中の先、高架を下りたら単線の停止位置を確認しましょう。'),
        line='neiwan', single=[[6500,15200]],
        source='https://www.railway.gov.tw/tra-tip-web/tip/file/f38b5fd1-fc31-49c2-a445-16206c6e6d52#page=8')

    yield stage('ershui', 0, [90,103,157,184,234], [17810,'L'],
        '0:town 940:field 3620:orchard 5170:hill 7880:field 9590:town 11560:field 12800:orchard 14800:field 16100:hill 17000:orchard 19000:town',
        ('在二水離開西部幹線，沿濁水溪谷往山裡開。經源泉、濁水和龍泉，樹影愈來愈密，下一站就是集集。',
         'Leave the western main line at Ershui. Follow the Zhuoshui valley past Yuanquan, Zhuoshui and Longquan into the trees near Jiji.',
         '二水で西部幹線と別れ、濁水渓沿いに源泉、濁水、龍泉へ。木陰が濃くなったら次は集集です。'),
        ('柴油車爬坡需要時間。試著從濁水出站就穩住動力，聽引擎聲隨坡度改變。',
         'A diesel takes time to climb. Try holding a steady power notch out of Zhuoshui and listen as the gradient changes.',
         '気動車で坂を上るには時間がかかります。濁水を出たら力行を保ち、勾配による音の変化を聞いてみましょう。'),
        line='jiji',source='https://www.tad.gov.tw/m1.aspx?sNo=0027025')
