"""Game journeys. Distances are independent of the simulated running times and scenery."""
import json
import re
from pathlib import Path
from i18n import LANG, keep_ending, local, alternatives, compact, switch, write
from metro import brand
from tourist_alignment import trace_railway
from tourist_yilan import yilan_stages
from html import escape
import tra_network

PATH='/taiwan/'
VERSION='2026122903'
TITLE=('台灣鐵道旅行','Taiwan rail trips','台湾の鉄道旅')
FOREST='https://afrch.forest.gov.tw/0000275'
WATER='https://recreation.forest.gov.tw/trail/rt?tr_id=200'
# Published forest line chainages in metres. The historic outings use approximate distances.
CHIAYI=[
 ('嘉義','Chiayi',0,30),('北門','Beimen',1600,31),('鹿麻產','Lumachan',10840,82),
 ('竹崎','Zhuqi',14200,128),('樟腦寮','Zhangnaoliao',23300,543),('獨立山','Dulishan',27300,743),
 ('梨園寮','Liyuanliao',31400,904),('交力坪','Jiaoliping',34900,993),
 ('水社寮','Shuisheliao',40500,1186),('奮起湖','Fenqihu',45520,1403),
 ('多林','Duolin',50680,1516),('十字路','Shizilu',55000,1534),
 ('二萬平','Erwanping',67160,2000),('神木','Shenmu',69940,2138),('阿里山','Alishan',71600,2216)]
AL=CHIAYI[-1][:2]+(0,2216)
ZP=('沼平','Zhaoping',1300,2274)
MAIN=('林鐵本線','Forest Main Line','林鉄本線')
# Each outing is a self-contained stage. The last station is the first of the next stage.
MOUNTAIN=[
 ('beimen','plain',CHIAYI[:4],MAIN,('北門的木造車站送你出城，窗外換成嘉義平原的田埂。','Leave the timber station at Beimen for the fields of the Chiayi Plain.','北門の木造駅舎を後に、嘉義平原の田園を走ります。')),
 ('dulishan','bamboo',CHIAYI[3:6],MAIN,('竹崎過後一路爬升，從竹林間穿進獨立山的隧道群。','Climb out of Zhuqi through bamboo groves and the tunnels of Dulishan.','竹崎から竹林を抜け、独立山の連続トンネルへ。')),
 ('jiaoliping','grove',CHIAYI[5:8],MAIN,('沿山腰穿過梨園寮，從右窗望向交力坪下方的溪谷。','Pass Liyuanliao and look down into the valley on the right.','梨園寮を過ぎると、右の車窓に交力坪の谷が開けます。')),
 ('fenqihu','ravine',CHIAYI[7:10],MAIN,('交力坪出站後，光影在隧道口交替。抵達奮起湖前留意木造街屋。','Watch the light shift at tunnel mouths, then spot the wooden shops of Fenqihu.','トンネルの明暗を抜け、奮起湖の木造の店並みへ。')),
 ('shizilu','tea',CHIAYI[9:12],MAIN,('從奮起湖出發，隔著茶園看山稜，經多林到十字路。','Look beyond the tea terraces towards the ridges between Duolin and Shizilu.','多林から十字路へ、茶畑の向こうに山並みを望みます。')),
 ('erwanping','ridge',CHIAYI[11:13],MAIN,('越過屏遮那舊址所在的山區，二萬平的月台就在林間。','Climb past the former Pingzhena area to the wooded platform at Erwanping.','旧屏遮那駅の山域を越え、森の中の二万平へ。')),
 ('summit','cedar',CHIAYI[12:],MAIN,('在神木停靠後再爬最後一段坡，終點阿里山可換乘園區支線。','Call at Shenmu, then climb to Alishan and choose a park branch.','神木から最後の坂を登って阿里山へ。園内の支線に乗り換えられます。')),
 ('zhaoping','sakura',[AL,ZP],('沼平線','Zhaoping Line','沼平線'),('第一段短程試駕，跟著木欄和櫻花抵達沼平。','A short first drive past wooden railings and cherry trees.','木柵と桜を眺めて沼平へ。初めての運転に。')),
 ('shenmu','giant',[AL,('神木','Shenmu',1660,2138)],('神木線','Shenmu Line','神木線'),('一路下坡，進站前提早收動力，右側是巨木林。','Coast downhill and ease off early by the giant trees.','巨木を右に見ながら坂を下ります。早めに力行を切りましょう。')),
 ('sunrise','sun',[AL,('對高岳','Duigaoyue',4900,2405),('祝山','Zhushan',6250,2451)],('祝山線','Zhushan Line','祝山線'),('天亮前出發，經對高岳抵達祝山。可在發車前選黎明天色。','Choose dawn to climb via Duigaoyue to Zhushan at first light.','夜明けを選び、対高岳から祝山へ向かいます。')),
 ('mianyue','historic',[AL,ZP,('塔山','Tashan',6200,2310),('眠月','Mianyue',9200,2318)],('眠月線','Mianyue Line','眠月線'),('歷史想像行程，從沼平往塔山，沿山壁穿過木橋與隧道。','An imagined historic outing past Tashan, timber bridges and rock tunnels.','塔山の木橋やトンネルを巡る、かつての路線を想像した旅です。')),
 ('shuishan','logging',[('沼平','Zhaoping',0,2274),('水山','Shuishan',1600,2286)],('水山線','Shuishan Line','水山線'),('沿舊運材支線的保留段，尋找杉林裡的棧橋與木材堆。','Follow a preserved logging section past trestles and stacks of timber.','旧運材線の保存区間に、木橋と丸太の山が見えます。')),
]

TRA=[
 ('shenao','shenao','瑞芳','八斗子',('深澳線','Shen’ao Line','深澳線'),('瑞芳出發，穿過山谷和兩座隧道。海科館開車後，從左窗等八斗子的海。','Two tunnels from the hills to the coast. Look left after the tunnel beyond Haikeguan.','瑞芳から二つのトンネルを抜けて海へ。海科館の先で左の車窓に注目。')),
 ('neiwan','neiwan','竹東','內灣',('內灣線','Neiwan Line','内湾線'),('沿溪谷經合興和富貴，往內灣的老街去。','Follow the valley past Hexing and Fugui to Neiwan.','合興と富貴を経て、谷沿いに内湾の老街へ。')),
 ('liujia','liujia','北新竹','六家',('六家線','Liujia Line','六家線'),('穿過新竹市區，在竹中分岔，往高鐵新竹站旁的六家。','Cross Hsinchu and branch off at Zhuzhong for the HSR interchange.','新竹市街を横切り、竹中から新幹線の乗換駅・六家へ。')),
 ('coast','coast','新埔','苑裡',('海線','Coast Line','海岸線'),('一路向南，看右邊海岸與通霄的地景。','Head south through Tongxiao with the sea on your right.','右手に海を眺め、通霄を経て南下します。')),
 ('chengzhui','chengzhui','成功','追分',('成追線','Chengzhui Line','成追線'),('從山線接上海線，短短一站就要準備煞車。','Connect the Mountain and Coast lines in one short hop.','山線と海線を結ぶ一駅。発車したらすぐに停車準備です。')),
 ('jiji','jiji','集集','車埕',('集集線','Jiji Line','集集線'),('經水里進入山間，車埕站旁重現木材產業的景象。','Head through Shuili to the timber yards of Checheng.','水里を経て、木材の集積地だった車埕へ。')),
 ('shalun','shalun','中洲','沙崙',('沙崙線','Shalun Line','沙崙線'),('田野、校園和高鐵站，在兩個站間依序出現。','Pass fields and a university on the way to the HSR station.','田園と大学を抜け、台湾高鉄の乗換駅へ。')),
 ('south','south-link','金崙','太麻里',('南迴線','South Link','南廻線'),('往北開，讓太平洋一直留在右手邊。','Set off north with the Pacific on your right.','右手に太平洋を眺めながら北上します。')),
 ('chishang','hualien-taitung','池上','關山',('花東縱谷','East Rift Valley','花東縦谷'),('從池上稻田出發，越過海端，讓兩側山脈陪你到關山。','Cross rice fields and pass Haiduan between the mountain ranges.','池上の水田から海端を経て、山々に囲まれた関山へ。')),
]

def records():
    lines=json.loads(Path(__file__).with_name('live_lines.json').read_text())['lines']
    stops=json.loads((Path(__file__).parents[1]/'live/net.json').read_text())['st']['tra']
    existing=list(scenic_sections(lines,stops))
    network=tra_network.connect(lines,stops,existing)
    yield from existing
    yield from network


def scenic_sections(lines,stops):
    for i,(key,kind,stations,name,desc) in enumerate(MOUNTAIN):
        yield dict(id=key,kind=kind,base='alishan',name=name,desc=desc,stations=stations,
                   group='main' if i<7 else 'branch' if i<10 else 'past',
                   next=MOUNTAIN[i+1][0] if i<6 else None)
    for key,line,start,end,name,desc in TRA:
        rows=[(*stops[code][:2],round(km*1000),0) for code,km in lines[line]['st']]
        # Relative relief estimated from the 2009 field walk. Use TRA fare distances for stops.
        if key=='shenao':
            assert len(rows)==3
            rows=[(*r[:3],h) for r,h in zip(rows,(62,21,21))]
        a,b=([r[0] for r in rows].index(k) for k in (start,end))
        section=rows[a:b+1]
        if key=='south':
            section=[(*s[:3],h) for s,h in zip(section,(12,35))]
        yield dict(id=key,base='pingxi',group='tra',kind=key,name=name,desc=desc,
                   stations=section,line=line)
    yield from yilan_stages(lines,stops)
    # TRA commercial station distances. The two parallel tunnel routes
    # have separate surveys. The southbound approximation follows the old
    # bore lengths and shortens the Dong'ao approach for the points.
    # https://www.railway.gov.tw/tra-tip-web/tip/file/f941ae3d-d26b-4085-92dc-9c78e8be37ee#page=153
    rows=[(*stops[code][:2],round(km*1000),h)
          for (code,km),h in zip(lines['north-link']['st'][:4],(11,48,18,32))]
    assert [r[0] for r in rows]==['蘇澳新','永樂','東澳','南澳']
    yield dict(id='northNanao',base='pingxi',group='tra',chain='north',kind='northNanao',next='northHeping',
          name=('北迴線','North-Link Line','北廻線'),stations=rows,double=True,electric=True,
          desc=('在蘇澳新與宜蘭線分開，沿白米溪進永樂。穿過永春隧道，從東澳的溪谷再鑽入山中，出洞後轉向南澳。',
                'Leave the Yilan Line at Su’aoxin for the river and freight yards at Yongle. Between two long tunnels the tracks open onto the Dong’ao valley, then bend inland to Nan’ao.',
                '蘇澳新で宜蘭線と分かれ、白米渓を渡って永楽へ。永春トンネルを抜けると東澳の谷が広がり、再び山をくぐって南澳へ向かいます。'),
          note=('站距依台鐵營業里程。隧道採舊線長度為主，平行洞口、橋位、配線、坡度及速限依遊戲調整。',
                'Distances use TRA mileage. Tunnel lengths follow the original alignment where possible. Portals, bridges, tracks, grades and speeds are approximations.',
                '駅間は台鉄の営業キロに準拠。トンネルは旧線の長さを参考に、坑口・橋・配線・勾配・制限速度はゲーム用に調整しています。'),
          tunnels=[[2338,2537],[2585,2698],[3145,3351],[3480,3719],[5480,9501],[10424,10542],[11733,17019]],
          crossings=[],shot=[10250,'L'],coverVersion=2026123162,
          source='https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=22')

    # K18+900 to K39+900. Portal offsets from the TRA tunnel inventory,
    # page 153. Nan'ao crossing K19+282 is entry 220 on the TRA list.
    rows=[(*stops[code][:2],round(km*1000),h)
          for (code,km),h in zip(lines['north-link']['st'][3:7],(32,26,15,21))]
    assert [r[0] for r in rows]==['南澳','武塔','漢本','和平']
    yield dict(id='northHeping',base='pingxi',group='tra',chain='north',kind='northHeping',next='northChongde',
          name=('北迴線','North-Link Line','北廻線'),stations=rows,double=True,electric=True,
          desc=('從南澳的田邊出發，跨過兩道溪流。穿過十公里長的新觀音隧道，左窗外就是漢本的海岸。越過和平溪，在水泥廠旁進站。',
                'Cross the rivers of Nan’ao and enter the 10 km Xin Guanyin Tunnel. Look left for the Pacific at Hanben, then cross the Heping River to the cement works.',
                '南澳の田園から二つの川を渡り、全長約10 kmの新観音トンネルへ。漢本では左の車窓に太平洋が広がります。和平渓を渡ればセメント工場のある和平です。'),
          note=('站距、隧道與南澳平交道參考台鐵里程。地形、海岸距離、橋位、配線、坡度與限速為遊戲近似值。',
                'Station, tunnel and crossing distances follow TRA records. Terrain, shoreline, bridge positions, tracks, grades and speed limits are approximations.',
                '駅間距離・トンネル・南澳踏切は台鉄のキロ程を参照。地形・海岸までの距離・橋の位置・配線・勾配・制限速度はゲーム用に調整しています。'),
          tunnels=[[1583,3217],[5197,15504]],crossings=[382],shot=[15563,'L'],coverVersion=2026123163,
          source='https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=25')

    # TRA inventory pp.153–154. The original and new single bores have
    # separate portal chainages. Retain the surveyed lengths when rounding.
    rows=[(*stops[code][:2],round(km*1000),h)
          for (code,km),h in zip(lines['north-link']['st'][6:9],(21,18,19))]
    assert [r[0] for r in rows]==['和平','和仁','崇德']
    yield dict(id='northChongde',base='pingxi',group='tra',chain='north',kind='northChongde',next='northHualien',
          name=('北迴線','North-Link Line','北廻線'),stations=rows,double=True,electric=True,
          desc=('過了和仁，兩股軌道分頭鑽進山壁。把視線留給左窗，在大清水、小清水的橋上，太平洋只露面幾秒鐘。最後沿山腳駛入崇德。',
                'Past Heren the tracks enter separate tunnels. Keep an eye on the left window for a few seconds of Pacific blue at the two Qingshui bridges before Chongde.',
                '和仁を過ぎると上下線は別々のトンネルへ。大清水と小清水の橋で一瞬、左の車窓に太平洋が広がります。山裾に沿って崇徳に到着します。'),
          note=('站距依台鐵營業里程，洞口參考台鐵隧道表。橋位、海岸距離、配線、坡度和限速為遊戲近似值。',
                'Station distances and portals follow TRA records. Bridges, coastline, track layouts, grades and speeds are approximations.',
                '駅間は台鉄の営業キロ、坑口はトンネル台帳を参照。橋・海岸・配線・勾配・制限速度はゲーム用に調整しています。'),
          tunnels=[[3660,6755],[8588,10999],[11288,13394],[13557,16239]],
          parallelBores=[[3660,6755],[8445,10977],[11210,13420],[13560,16200]],
          crossings=[],shot=[13504,'L'],coverVersion=2026123165,
          source='https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=29')

    # Service distances are measured from Su'aoxin. Local offsets on the
    # bridges and at station throats are fitted to the simulated stop marks.
    rows=[(*stops[code][:2],round(km*1000),h)
          for (code,km),h in zip(lines['north-link']['st'][8:],(19,25,37,21,18))]
    assert [r[0] for r in rows]==['崇德','新城','景美','北埔','花蓮']
    yield dict(id='northHualien',base='pingxi',group='tra',chain='north',kind='northHualien',
          name=('北迴線','North-Link Line','北廻線'),stations=rows,double=True,electric=True,
          desc=('離開崇德，坐右側看立霧溪從山口流出。過了新城，兩股軌道漸漸分開，各走一座橋跨過三棧溪。沿著田野南下，穿過花蓮車站的白色樹冠。',
                'Take a right-hand seat for the mouth of the Liwu gorge. Beyond Xincheng the tracks part to cross the Sanzhan River on separate bridges. Fields give way to the white canopy of Hualien Station.',
                '崇徳を出て右の車窓に立霧渓の谷口。新城を過ぎると上下線が離れ、別々の橋で三棧渓を渡ります。田園を抜けると、花蓮駅の白い屋根が見えてきます。'),
          note=('站距依台鐵營業里程，橋長參照台鐵橋梁表。沿線地形、平交道位置、站場配線、坡度與限速經遊戲簡化。',
                'Station intervals and bridge lengths follow TRA records. Terrain, crossings, track layouts, gradients and speeds are approximations for the game.',
                '駅間は台鉄の営業キロ、橋長は橋梁台帳を参照。地形、踏切位置、配線、勾配、制限速度はゲーム用に調整しています。'),
          tunnels=[],crossings=[7111,8144,8609,11532,12071,13577,14889,15419,16511,16762,18392,20487],
          shot=[3178,'R'],coverVersion=2026123166,
          source='https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=31')

def write_data(root):
    rows=list(records())
    index={r['id']:r for r in rows}
    assert len(index)==len(rows)
    trace=trace_railway(json.loads((Path(root)/'live/net.json').read_text()))
    detail={}
    for row in rows:
        if row.get('chain')=='yilan' or row.get('network'):
            pairwise=zip(row['stations'],row['stations'][1:])
            row['headings']=[trace(a,b) for a,b in pairwise]
        if row.get('next'):
            assert row['stations'][-1][:3]==index[row['next']]['stations'][0][:3],row['id']
        assert all(a[2]<b[2] for a,b in zip(row['stations'],row['stations'][1:]))
        if row.get('network'):
            # The region picker needs names and stations on every page. Only
            # the playable TRA route needs detailed scenery and track samples.
            row.pop('note')
            row.pop('source')
            detail[row['id']]={k:row.pop(k) for k in
                ('headings','tunnels','zones','single','cue','desc') if k in row}
    write(Path(root)/'js/tra-sections.js','// Generated by tools/taiwan_trips.py\nconst TRA_SECTIONS='+compact(detail)+';\n')
    write(Path(root)/'js/island-data.js','// Generated by tools/taiwan_trips.py\nconst ISLAND_DATA='+compact(rows)+';\n')


def generate(root,site):
    from trip_pages import slug
    write_data(root)
    data=list(records())
    # The two older main simulator entries already have their own URLs.
    # Include their intermediate stops in the same search as the segments.
    lines=json.loads(Path(__file__).with_name('live_lines.json').read_text())['lines']
    stops=json.loads((Path(root)/'live/net.json').read_text())['st']['tra']
    direct={
        'valley':dict(id='hualien',path='hualien/?extended=1',name=tra_network.LINES['hualien-taitung'][1:],
            stations=[(*stops[c][:2],round(k*1000)) for c,k in lines['hualien-taitung']['st'][:6]],
            desc=('在花蓮接車，經吉安、志學和平和，駛過壽豐後繼續開到豐田。',
                  'Start at Hualien. Call at Ji’an, Zhixue and Pinghe, then continue past Shoufeng to Fengtian.',
                  '花蓮から吉安、志学、平和を経て、寿豊の先の豊田まで延長運転します。')),
        'tra':dict(id='pingxi',path='pingxi/',name=('平溪線','Pingxi Line','平渓線'),
            stations=[(*stops[c][:2],round(k*1000)) for c,k in lines['pingxi']['st']],
            desc=('開柴油客車溯基隆河而上，慢行穿過十分老街，再往平溪和菁桐。',
                  'Follow the Keelung River in a diesel railcar. Ease through Shifen Old Street on the way to Jingtong.',
                  '気動車で基隆河をさかのぼり、十分老街をゆっくり抜けて菁桐へ。'))}
    count=len(data)+len(direct)
    tags=alternatives(site,PATH)
    alternate=tags.replace('<link','<xhtml:link').replace('>','/>')
    urls=[]
    for n,lang in enumerate(LANG):
        def t(*strings):return strings[n]
        def station(st):return st[int(lang=='en')]
        url=site+local(lang,PATH)
        home=local(lang,'/')
        title=TITLE[n]
        name=t('列車駕駛模擬器','Train Simulator','列車運転シミュレーター')
        desc=t('從基隆往南開，在竹南選山線或海線。也能從枋寮穿越中央山脈、沿花東縱谷看稻田，或換搭阿里山林鐵。選一站出發，自己開車或坐窗邊看風景。',
               'Start at Keelung and choose the Mountain or Coast line at Zhunan. Cross the Central Range from Fangliao, follow the East Rift Valley or climb to Alishan. Drive or enjoy a window seat.',
               '基隆から南へ、竹南で山線と海岸線を選択。枋寮から中央山脈を越えて花東縦谷へ、または阿里山森林鉄道で山へ。運転席でも窓側の席でも楽しめます。')
        groups={
            'yilan':(t('宜蘭線','Yilan Line','宜蘭線'),t('八堵到蘇澳・93.5 公里','Badu to Su’ao · 93.5 km','八堵から蘇澳まで・93.5 km'),
              t('六段可接續駕駛，也能從任一段出發。打開電影模式的「沿線景點」，從猴硐整煤廠、外澳海岸，一路看到羅東林場、冬山站的瓜棚和蘇澳轉車台。',
                'Drive all six stages or pick a starting point. In Cinema mode, visit Houtong’s coal plant, Wai’ao Beach, the log pond at Luodong, Dongshan’s arches and the Su’ao turntable.',
                '全6区間を通しても、好きな区間からでも運転できます。映画モードで猴硐の選炭場から外澳海岸、羅東の貯木池、冬山のアーチ、蘇澳の転車台を巡ってみましょう。')),
            'north':(t('北迴線','North-Link Line','北廻線'),t('蘇澳新到花蓮・79.5 公里','Su’aoxin to Hualien · 79.5 km','蘇澳新から花蓮まで・79.5 km'),
              t('全線四段，在南澳、和平與崇德接續駕駛。從白米溪進山，到漢本看海。穿過清水斷崖後，跨過立霧溪、三棧溪與美崙溪，駛入花蓮市區。',
                'Drive four stages, changing at Nan’ao, Heping and Chongde. Follow the Baimi River into the hills, meet the coast at Hanben and cross the Qingshui Cliffs. Three rivers mark the final stretch to Hualien.',
                '南澳・和平・崇徳でつながる全4区間。白米渓から山に入り、漢本で海辺へ。清水断崖を抜け、立霧渓、三棧渓、美崙渓を渡って花蓮まで運転できます。')),
            'main':(t('林鐵本線','Forest Main Line','林鉄本線'),t('嘉義到阿里山・71.6 公里','Chiayi to Alishan · 71.6 km','嘉義から阿里山まで・71.6 km'),
              t('七段都能單獨出發。每段抵達後，點終點畫面的連結就能接著開下一段。','Start at any of seven stages. Follow the link at the end of each run to continue uphill.','全7区間、どこからでも出発できます。到着画面のリンクから次の区間へ。')),
            'branch':(t('園區支線','Park branches','園内支線'),t('從阿里山站出發','From Alishan Station','阿里山駅から出発'),
              t('想先開一小段，選沼平線。想看日出，選全長 6.25 公里的祝山線。','Try Zhaoping for a short ride or choose the 6.25 km Zhushan Line for sunrise.','気軽に乗るなら沼平線、ご来光なら全長6.25 kmの祝山線へ。')),
            'tra':(t('台鐵沿線','Taiwan Railway','台湾鉄路'),t('從北海岸到花東縱谷','From the north coast to the East Rift Valley','北海岸から花東縦谷へ'),
              t('選一段上車。山線、海線與支線各有不同的車窗風景。','Choose a section for a coastal, foothill or valley ride.','海沿い、山あい、田園。気になる車窓から選んでください。')),
            'past':(t('歷史路線','Historic lines','歴史路線'),t('想像昔日的林場列車','Logging lines of the past','かつての森林鉄道'),
              t('以下是遊戲復刻的歷史行程，現實中沒有這兩班客運列車。請依林鐵處公告安排行程。','These are fictional recreations of historic routes with no present-day passenger services. Consult the railway for travel information.','以下はゲームで再現した歴史上の路線です。現在の旅客列車はありません。旅行の際は林鉄の案内をご確認ください。'))}
        groups={**dict(tra_network.groups(t)),**groups}
        nav=''.join(f'<a href="#{k}">{label}</a>' for k,(label,*_) in groups.items())
        sections=[]
        for key,(label,heading,copy) in groups.items():
            cards=[]
            grouped=[v for v in data if v.get('chain',v['group'])==key]
            if key not in ('main','past','branch'):
                grouped.sort(key=lambda v: (v.get('line',''),v['stations'][0][2]))
            if key in direct:
                grouped.insert(0,direct[key])
            for i,r in enumerate(grouped):
                row=r['stations']
                distance=(row[-1][2]-row[0][2])/1000
                route_name=t(*r['name']) if key not in ('main','yilan','north') else f"{i+1:02}　{label}"
                endpoints=station(row[0])+' — '+station(row[-1])
                play=home+(r.get('path') or slug(r)+'/')
                image=f"/art/rides/film-{r['id']}.webp" if 'path' in r else f"/art/taiwan/{r['id']}.webp"
                native=' data-native' if 'path' in r else ''
                cover_version=f"?v={r['coverVersion']}" if r.get('coverVersion') else ''
                search=escape(' '.join([*r['name'],*(v for st in row for v in st[:2])]))
                cards.append(f"""<a class="segment"{native} data-stations="{search}" href="{play}" id="{r['id']}">
<img src="{image}{cover_version}" width="{880 if native else 1100}" height="{495 if native else 660}" alt="" loading="lazy">
<div><div class="kicker"><b>{route_name}</b><span>{distance:g} km</span></div>
<h3>{endpoints}</h3><p>{t(*r['desc'])}</p></div>
<span class="open">{t('選擇這段','Select trip','この区間を選ぶ')}</span></a>""")
            # Group short final phrases on mobile without forcing a desktop line break.
            if lang != 'en':
                copy = re.sub(r'(?<=[，、。])([^，、。]{4,13}。)$', r'<span class="cjk-end">\1</span>', copy)
            sections.append(f'<section id="{key}"><h2>{heading}</h2><p>{copy}</p><div class="routes">{"".join(cards)}</div></section>')
        image=site+'/art/taiwan/yilan.webp'
        schema=compact({'@context':'https://schema.org','@graph':[{'@type':'CollectionPage','name':title,'description':desc,'url':url,'image':image,'inLanguage':LANG[lang]}]})
        write(Path(root)/local(lang,PATH).strip('/')/'index.html',f"""<!doctype html>
<html lang="{LANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}｜{t('宜蘭線、阿里山森林鐵路與台鐵特色路線','Yilan Line and Alishan Forest Railway','宜蘭線と阿里山森林鉄道の風景')} | SecTools.tw</title>
<meta name="description" content="{desc}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{tags}
<meta property="og:url" content="{url}"><meta property="og:title" content="{title}"><meta property="og:image" content="{image}"><meta property="og:description" content="{desc}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg?v=2026122106"><link rel="stylesheet" href="/css/locale.css">
<link rel="stylesheet" href="/css/taiwan-trips.css?v=2027010338"><script defer src="/js/trip-directory.js?v=2027010338"></script><script defer src="/js/locale.js"></script>
<script type="application/ld+json">{schema}</script></head><body>
<header><a href="{home}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{name}</a>{switch(lang,PATH)}</header>
<main><div class="vista"><img src="/art/taiwan/yilan.webp" width="1100" height="660" alt="" fetchpriority="high">
<div><span>{t(f'台灣篇　／　{count} 段旅程',f'TAIWAN　/　{count} TRIPS',f'台湾編　／　{count}の旅')}</span>
<h1>{title}</h1><p>{desc}</p></div></div>
<form class="trip-filter" role="search" hidden><label for="tripQuery">{t('尋找車站或路線','Find a station or line','駅名・路線名で探す')}</label>
<input id="tripQuery" type="search" autocomplete="off" placeholder="{t('例如：玉里、海線','Yuli, Coast Line…','玉里、海岸線など')}"><output for="tripQuery" aria-live="polite"></output></form>
<nav>{nav}</nav>
{''.join(sections)}
<aside><h2>{t('關於這些旅程','About these trips','この旅について')}</h2>
<p>{keep_ending(t('畫面來自遊戲。宜蘭線、林鐵本線與園區支線依公開站距分段，彎道、隧道、折返、坡度、限速、發車時刻及列車編組經過簡化。台鐵頁面列出可玩的區間，實際班次請查營運單位。','All images are in-game views. The Yilan Line and forest routes use published station distances with simplified curves, tunnels, switchbacks, grades, speeds, schedules and rolling stock. The other trips cover selected sections. Check with the operator for actual services.','画像はゲーム画面です。宜蘭線、林鉄本線と園内支線は公開されている駅間距離を基に、曲線、トンネル、スイッチバック、勾配、制限速度、時刻、編成を簡略化しています。台湾鉄路は一部区間を収録。実際の運行は各社にご確認ください。'))}</p>
<a href="{FOREST}">{t('林鐵處路線圖','Forest Railway stations','林鉄路線図')}</a>
<a href="{WATER}">{t('水山線沿革','Shuishan history','水山線の歴史')}</a>
<a href="https://www.railway.gov.tw/">{t('台鐵官網','Taiwan Railway','台湾鉄路')}</a></aside></main>
<footer><a href="{home}">{name}</a>{brand('guide',lang)}</footer></body></html>""")
        urls.append(f'\n  <url><loc>{url}</loc><lastmod>2027-01-03</lastmod>{alternate}</url>')
    return ''.join(urls)
