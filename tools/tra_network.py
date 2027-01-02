"""Join new sections to the existing journeys without changing old IDs or seeds."""
import tra_east
import tra_south
import tra_west

# Keep fragment ids separate from existing stop cards (#south, #coast) and
# the long-established #north link to the North Link Line.
LINES = {
    'north': ('western', '縱貫線北段', 'Western Line North', '縦貫線北段'),
    'mountain': ('mountain', '山線', 'Mountain Line', '山線'),
    'coast': ('seaside', '海線', 'Coast Line', '海岸線'),
    'south': ('western-south', '縱貫線南段', 'Western Line South', '縦貫線南段'),
    'pingtung': ('pingtung', '屏東線', 'Pingtung Line', '屏東線'),
    'south-link': ('south-link', '南迴線', 'South Link', '南廻線'),
    'hualien-taitung': ('valley', '花東線', 'Hualien–Taitung Line', '花東線'),
    'jiji': ('tra', '集集線', 'Jiji Line', '集集線'),
    'neiwan': ('tra', '內灣線', 'Neiwan Line', '内湾線'),
}
NOTE = ('站距採台鐵營業里程，彎道參考路網圖。高程、配線、橋隧位置、編組、停站與限速為遊戲設定，與實際營運有別。',
        'Distances use TRA mileage and curves follow a simplified rail map. Elevation, tracks, structures, trains, stops and limits are simulated.',
        '駅間は台鉄の営業キロ、カーブは路線図を参考にしています。標高・配線・橋やトンネルの位置・編成・停車駅・制限速度はゲーム用の設定です。')


def connect(lines, stops, existing):
    rows = []
    for module in (tra_west, tra_south, tra_east):
        for r in module.sections(lines, stops):
            chain, *name = LINES[r['line']]
            r.update(kind=r['id'], base='pingxi', group='tra', network=True,
                     intercity=chain!='tra', name=name, note=NOTE, chain=chain)
            rows.append(r)
    # An existing stretch can lie in the middle of a new sequence.
    for line in LINES:
        stages = sorted((r for r in existing+rows if r.get('line')==line),
                        key=lambda r:r['stations'][0][2])
        chain = LINES[line][0]
        for i,r in enumerate(stages):
            r.update(chain=chain, stage=i+1)
            if i:
                stages[i-1]['next'] = r['id']
        actual = [stages[0]['stations'][0]]+[s for r in stages for s in r['stations'][1:]]
        expected = [(stops[c][0],round(km*1000)) for c,km in lines[line]['st']]
        # The existing /hualien/?extended=1 route covers the first five legs.
        assert [(s[0],s[2]) for s in actual]==expected[5 if chain=='valley' else 0:], line
    return rows


def groups(t):
    texts = [
        ('從基隆港出發，穿過臺北地下段，到竹南選山線或海線。','From the port at Keelung through the Taipei tunnels to the junction at Zhunan.','基隆港から台北の地下区間を経て、山線と海岸線が分かれる竹南へ。'),
        ('經苗栗丘陵、三義隧道和臺中市區高架，往彰化。','Take the inland route via Miaoli, Sanyi Tunnel and the Taichung viaduct.','苗栗の丘陵と三義トンネルを越え、台中の高架から彰化へ。'),
        ('走靠海的另一邊，沿白沙屯、新埔、通霄南下。','Follow the coast south via Baishatun, Xinpu and Tongxiao.','海沿いを白沙屯、新埔、通霄と南下します。'),
        ('從濁水溪一路向南，走過嘉南平原，再進高雄地下段。','Cross the Zhuoshui River, the Chianan Plain and the tunnels into Kaohsiung.','濁水渓から嘉南平野を南下して高雄の地下区間へ。'),
        ('從高雄往東跨高屏溪，經潮州，南下枋寮。','Turn east across the Gaoping River, then south via Chaozhou.','高雄から高屏渓を渡り、潮州を経て枋寮へ。'),
        ('枋山過後是中央山脈的長隧道。出山往北，右側就是太平洋。','Head through the Central Range beyond Fangshan, then turn north beside the Pacific.','枋山の先で中央山脈を貫き、太平洋を右手に北上します。'),
        ('首段從花蓮延伸到豐田。換班後繼續，經玉里、池上、關山抵達臺東。','Choose the extended Hualien run to Fengtian, then follow the valley via Yuli, Chishang and Guanshan.','花蓮から豊田までは延長運転を選択。豊田から玉里、池上、関山を経て台東へ。'),
    ]
    ends = [('基隆','竹南','Keelung','Zhunan'),('竹南','彰化','Zhunan','Changhua'),
            ('竹南','彰化','Zhunan','Changhua'),('彰化','高雄','Changhua','Kaohsiung'),
            ('高雄','枋寮','Kaohsiung','Fangliao'),('枋寮','臺東','Fangliao','Taitung'),
            ('花蓮','臺東','Hualien','Taitung')]
    for (key,*names),text,(a,b,c,d) in zip(LINES.values(),texts,ends):
        name=t(*names)
        yield key,(name, name+' <span>'+t(a+'到'+b,c+' – '+d,a+'〜'+b)+'</span>',t(*text))
