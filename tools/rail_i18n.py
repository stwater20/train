"""Localised railway information, built from the same timetable as the Chinese edition."""
from i18n import compact,escape,read,write,render,json,re
from live_page import st_path,load_stations,guide_body,OPERATORS,OPERATOR_NAMES,operator_content
from live_page import station_time, station_tools
from live_route import rt_path,load_od,summary,hm,trip_endpoint,daytxt,TRA_BOOK,HSR_BOOK
from live_line import INDEX,LINES,content,index_content,links_block,ln_path,load_lines,station_links
from metro import brand

def catalogue_words(lang,base):
    """Keep static exhibit text out of the shared live map bundle."""
    import tw_fleet, tw_history, tw_exhibits
    import coach_local, coach_express, coach_heritage, coach_photos, history_features
    from rail_collection import FLEET, SYSTEMS, MAP_CHANGES
    from rail_notes import NOTES
    en=lang=='en'
    words={**base,**read('collection-static',lang),**tw_fleet.TRANSLATIONS[lang],
           **tw_history.TRANSLATIONS[lang],**tw_exhibits.TRANSLATIONS[lang]}
    for module in (coach_local,coach_express,coach_heritage,coach_photos,history_features):
        words.update(module.TRANSLATIONS[lang])
    words.update({note[2]:note[3 if en else 4] for note in NOTES.values()})
    for _,sys,code,label,kind,n,*_ in FLEET:
        system=SYSTEMS[sys]
        name=words.get(code,code)
        words[system+' · '+label]=words[system]+' · '+words[label]
        words.setdefault(f'{code} {label}實車',name+' '+words[label])
        words.setdefault(f'開啟{code}完整照片',f'Enlarge {name} photo' if en else f'{name}の写真を拡大')
        words.setdefault(f'看實車　{code} {label}',f'See the {name}' if en else f'{name}を見る')
        words.setdefault(f'與 {code} 比較',f'Compare with {name}' if en else f'{name}と比較')
        words.setdefault(f'接著看　{code}',f'Next · {name}' if en else f'次は{name}')
        words[f'{n} 輛一組']=f'{n}-car unit' if en else f'{n}両単位'
    for year,title,*_ in MAP_CHANGES:
        words.setdefault(year+'　'+title,year+'　'+words[title])
        words[f'{year} 年路網圖']=f'{year} rail map' if en else f'{year}年の路線図'
    return words

def a(url,text):
    return f'<a href="{url}">{escape(text)}</a>'

def links(items):
    return '<p class="stlinks">'+''.join(items)+'</p>'

def fields(rows):
    return '<dl class="stinfo">'+''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k,v in rows if v)+'</dl>'

class Rail:
    def __init__(self,root,lang,common):
        self.en=en=lang=='en'
        self.lang=lang
        self.st=st=load_stations(root)
        self.od=od=load_od(root)
        self.stops={st_path(k,v):(k,sid,v) for k in ('tra','thsr') for sid,v in st[k].items()}
        self.routes={rt_path(key):key for key in od['pairs']}
        self.lines=load_lines(root)
        self.coords=json.loads((root/'live/net.json').read_text())['st']['tra']
        self.line_paths={ln_path(l['slug']):l['slug'] for l in LINES}
        self.words=t={**common,**read('live-ui',lang),**read('rail-terms',lang)}
        for names in OPERATOR_NAMES.values():
            t[names[0]]=names[1 if en else 2]
        for topic in ['rail-dynamic','guides','collection']:
            t.update(read(topic,lang))
        from rail_collection import BASE_FLEET,SYSTEMS
        for _,sys,code,label,*_ in BASE_FLEET:
            system=SYSTEMS[sys]
            t[system+' · '+label]=t[system]+' · '+t[label]
        self.extra={**common,**read('extra',lang)}
        self.station={}
        for sys in ('tra','thsr'):
            for v in st[sys].values():
                for name in (v['name'].replace('臺','台'),v['name'].replace('台','臺')):
                    self.station[name]=v['en'] if en else name.replace('臺','台')
        self.cities={k:self.station[v['name']] for k,v in od['nodes'].items()}
        read_dynamic=read("rail-dynamic",lang)
        runtime={**{k:v for k,v in t.items() if len(k)<50 or k in read_dynamic},**self.station}
        for n,eng,*_ in json.loads((root/'live/net.json').read_text())['st']['trtc'].values():
            runtime.setdefault(n,eng if en else n)
        write(root/'js'/lang/'rail-labels.js','window.railLabels='+compact(runtime)+';\n')
        write(root/'js'/lang/'extra-labels.js','window.railLabels='+compact(self.extra)+';\n')
        self.catalogue=catalogue_words(lang,t)
        self.index={}
        for key in od['nodes']:
            self.index[key]=links(a(rt_path(k),self.cities[k.split('-')[1]]) for k in od['pairs'] if k.startswith(key+'-'))
        self.sections={
          '/live/':('Taiwan live train map – TRA delays and THSR trains | SecTools.tw','Find a train by number or station. See TRA delays, estimated arrivals, THSR positions based on timetables and Taipei Metro arrival countdowns.','台湾の列車位置マップ｜台鉄の遅延・台湾高鉄・台北MRT | SecTools.tw','駅名や列車番号から台鉄の遅れと到着予想、台湾高鉄の推定位置、台北MRTの到着までの時間を確認できます。'),
          '/live/route/':('Taiwan train routes, fares and timetables','Compare TRA and THSR direct trains, fares, first and last departures, travel times and actual boarding stations across Taiwan.','台湾鉄道の経路・運賃・時刻表','出発地から台鉄と台湾高鉄の直通列車を比較。運賃と所要時間、始発・最終、実際の乗車駅を確認できます。'),
          '/live/bus/':('Taiwan bus tracker and route search','Find recent bus positions by city and route and open the live transport map.','台湾のバス現在地・路線検索','台湾の市や県と路線名からバスの位置情報と進行方向を検索して地図で確認できます。'),
          '/live/freeway/':('Taiwan freeway traffic and speeds','View traffic conditions by freeway and direction, with speeds, time stamps and the traffic map.','台湾の高速道路・交通状況','台湾の国道を路線・方向別に確認。走行速度や更新時刻を地図と合わせて表示します。'),
          '/delays/':('Taiwan train delays – TRA arrival times by station','Look up a TRA train by number or see which train is due first at your station. Compare scheduled and estimated arrivals using reports from the last five minutes.','台鉄の遅延情報｜遅延ランキングと駅ごとの到着予想','台鉄の列車番号で遅れを調べたり、駅を選んで到着順を確認したりできます。直近5分以内に運行情報が届いた列車の予定時刻と到着予想を比較できます。'),
          '/status/':('Taiwan rail alerts and service status','Check TRA, THSR and Taipei Metro notices. Learn how service alerts differ from individual delays and missing reports, then check the data timeline.','台湾の鉄道運行情報とサービス稼働状況','台鉄・高鉄・台北MRTの運行情報を確認。路線の運転見合わせ、個別列車の遅れ、データ配信の中断の違いを解説します。'),
          '/trains/':('Taiwan train guide – TRA, high-speed rail and Taipei Metro','Compare photos, power, gauge and formations from steam engine CK124 to the first Tze-Chiang and the EMU800. Follow each train into the railway museum.','台湾の車両図鑑・台鉄、高鉄、MRT','蒸気機関車CK124、初代自強号、EMU800形から台湾高鉄や台北MRTまで。写真、動力、軌間、編成を見比べ、歴史館で背景をたどれます。'),
          '/museum/':('Taiwan railway history museum','Trace Taiwan’s railways from 1887 to 2024 through archive photographs, tickets and an interactive map. Explore the Alishan railway, the island loop and the metros.','台湾鉄道歴史館','1887年から2024年までの台湾鉄道史。古写真や切符、年代別の路線図で、阿里山林業鉄道や台湾一周の幹線、MRTの歩みをたどります。'),
          '/dispatch/':('Night Dispatch – a railway rhythm game','Dispatch trains across six railway challenges in a harbour, city, forest and snowy mountains. Time your switches to the music.','夜間指令室・鉄道リズムゲーム','港、街、森、雪原の6ステージで列車を正しい駅へ。リズムに合わせてポイントを切り替えよう。'),
          '/thanks/':('A salute to my friend Tsai Tsung-lin','An illustrated letter of thanks to my friend from Zuoying, who helped shape the simulator and dreams of becoming a conductor in Japan.','友人の蔡宗霖へ、感謝を込めて','左営で出会い、運転シミュレーターにたくさんの助言をくれた友人へ。日本で車掌を目指す彼に贈るイラスト付きの手紙。')}

    def l(self,en,ja):
        return en if self.en else ja

    def page(self,path,body):
        en=self.en
        if path in self.sections:
            info=self.sections[path]
            title,desc=info[:2] if en else info[2:]
        if path in self.stops or path in self.routes or path in OPERATORS or path in self.line_paths or path in ('/live/','/live/route/',INDEX):
            st=trip=line=''
            if path in OPERATORS:
                title,desc,h1,article=operator_content(OPERATORS[path],self.st,self.lang)
            elif path in self.stops:
                sys,sid,v=self.stops[path]
                title,desc,h1,article=self.station_page(sys,v)
                st=f'{sys}-{sid}'
            elif path in self.routes:
                title,desc,h1,article=self.route_page(self.routes[path])
                trip='|'.join(self.station[trip_endpoint(self.od['nodes'][k])] for k in self.routes[path].split('-'))
            elif path in self.line_paths:
                title,desc,h1,article,line,_=content(self.lines,self.st,self.od,self.coords,self.line_paths[path],self.lang)
            elif path==INDEX:
                title,desc,h1,article=index_content(self.lines,self.st,self.lang)
            elif path=='/live/route/':
                h1=self.l('Train routes','乗車経路')
                from route_choices import route_picker, rail_choices
                article=f'<p>{desc}</p>'+route_picker(self.od,self.lang,self.cities)+rail_choices(self.od,self.lang)+links_block(self.lang)
                article+=''.join(f'<h3>{self.l("From "+self.cities[k],self.cities[k]+"発")}</h3><div data-od-city="{k}">{p}</div>' for k,p in self.index.items())
            else:
                assert path=='/live/'
                h1=self.l('Taiwan live trains','台湾の列車マップ')
                article='<h2 id="about">'+self.l('How to find your train in Taiwan','台湾で乗る列車の調べ方')+'</h2>'
                article+=self.l(
                    '<p>Search by train number or station. At Taipei Main Station, choose <a href="/live/tra/taipei/">TRA trains</a> for local and express services or <a href="/live/thsr/taipei/">THSR trains</a> for high-speed services. The two operators have separate timetables.</p>',
                    '<p>駅名か列車番号で検索します。台北駅では在来線の区間車や自強号は<a href="/live/tra/taipei/">台鉄台北駅</a>、高速鉄道は<a href="/live/thsr/taipei/">高鉄台北駅</a>の時刻表をご覧ください。</p>')
                article+=self.l(
                    '<h3>Plan your commute</h3><p>In Trips, open Commute and set the time you need to reach each platform. Compare the earliest arrivals on direct services. Saved routes switch direction at 3 pm Taiwan time. When tracking a train, select a stop to find a connection or use Pickup to share the arrival countdown for that day.</p><p>Open Tools for a station display or the delay map. Numbers show the longest delay reported at each stop in minutes. Lines mark estimated segments. The TRA delay outlook uses at least three sampled days from the past 30 full days.</p><h3>See a day in one minute</h3><p>Use Tools to replay enabled TRA and THSR timetables through the last arrival. Rail missions include a one-stop driving challenge, a daily photo and a passport for logging rides. Select a train to bring its route into the multiplayer game in Chinese.</p>',
                    '<h3>通勤とお迎え</h3><p>「経路」で「通勤」を開き、各ホームまでの移動時間を設定すると、最も早く着く直通列車を比較できます。保存した経路は台湾時間の15時に帰りの方向に切り替わります。追跡中の列車の停車駅から乗り換えを検索したり、「お迎え」で当日の到着までの時間を共有したりできます。</p><p>「ツール」から発着ボードと遅延マップを開けます。数字は各駅の最大遅延分数、色付きの線は推定走行区間です。台鉄の遅延率は前日までの30日間のうち、3日以上の報告がある場合に表示します。</p><h3>一日の運行を1分で再生</h3><p>「ツール」では表示中の台鉄・高鉄のダイヤを終電の到着まで再生できます。「鉄道ミッション」で一駅の定時運転や撮影に挑戦し、乗車手帳に乗った区間を記録しましょう。列車を選ぶと、中国語の対戦ゲームに区間を引き継げます。</p>')
                article+=links(a(url,self.words[OPERATOR_NAMES[sys][0]]) for url,sys in OPERATORS.items())
                article+=links(a(url,self.sections[url][0 if en else 2]) for url in ['/delays/','/live/route/','/status/','/live/bus/','/live/freeway/','/trains/','/museum/'])
                article+=self.l('<h3>Where is my train?</h3><p>Enter a station name or a train number, such as 408. Pick a train to see its next stop and estimated arrival. Use Trips to compare fares and times between two stations.</p><h3>How accurate is the map?</h3><p>TRA reports are combined with the timetable to estimate positions between stops. Metro arrival boards and THSR schedules are not GPS tracks. Replay uses scheduled times without current delays.</p>','<h3>乗る列車は今どこ？</h3><p>駅名か列車番号（例 408）で検索し、列車を選ぶと次の停車駅や到着予想がわかります。「経路」で2駅間の運賃と時刻を比較できます。</p><h3>地図の精度について</h3><p>台鉄は時刻表と運行報告から駅間の位置を推定します。MRTの到着予報と高鉄の時刻表はGPS測位ではありません。再生時は現在の遅れを反映しません。</p>')
                article+=links_block(self.lang)
                for k in ('thsr','tra'):
                    article+='<h3>'+self.words['高鐵' if k=='thsr' else '臺鐵']+'</h3>'+links(a(st_path(k,v),self.station[v['name']]) for v in self.st[k].values())
            footer=' · '.join([a('/live/',self.words['即時地圖']),a('/live/route/',self.l('Train routes','経路一覧')),a('/metro/',self.words['捷運導覽']),a('/',self.words['火車駕駛模擬器']),brand('live')])
            if path=='/live/':
                host='https://sectools.tw/en' if en else 'https://sectools.tw'
                footer+=' · '+a(host+'/support',self.l('Donate','少額で応援'))+' · '+a(host+'/privacy-policy',self.l('Privacy policy','プライバシーポリシー'))
                shared=body.split('<footer class="about">')[0]
                labels = {**self.words, '片頭': self.l('Intro','冒頭映像')}
                start=render(re.sub('<h1>.*?</h1>','<h1>__HEADING__</h1>',shared),labels.get)
                body=start.replace('__HEADING__',escape(h1))+'<footer class="about">'+article+'<p>'+footer+'</p></footer>\n</body></html>\n'
            else:
                body=guide_body(h1,article+'<p>'+footer+'</p>',st,trip,self.lang,operator=OPERATORS.get(path),line=line)
        else:
            standalone=path in ('/dispatch/','/thanks/')
            if standalone:
                body=re.sub(r'(src=")(?=[\w-]+\.(?:webp|js))',r'\1'+path,body)
            if path.startswith('/trains/') and path!='/trains/':
                from rail_collection import BY_KEY
                key=path.split('/')[2]
                model=self.words.get(BY_KEY[key][2],BY_KEY[key][2])
                title=model+self.l(' – photos and specifications','の写真・車両データ')
                desc=self.l(f'Explore the {model} in Taiwan. See photographs, identifying details and technical specifications, then compare with other trains.',f'台湾の{model}を写真で紹介。外観の特徴、編成や性能を確認し、ほかの列車と比較できます。')
                if key=='700t':
                    title=self.l('THSR 700T – photos, formation and driving simulator','台湾高鉄700Tの写真・編成・運転体験')
                    desc=self.l('See the orange stripe on the 700T, compare its nose with the N700ST and drive the 12-car 700T from Nangang to Zuoying in the simulator.','700Tのオレンジの帯を写真で確認し、N700STの先頭形状と比較。シミュレーターで12両編成の700Tを南港から左営まで運転できます。')
                elif key=='n700st':
                    title=self.l('THSR N700ST – design, formation and driving simulator','台湾高鉄N700STの外観・編成・運転体験')
                    desc=self.l('Compare the N700ST and 700T noses, explore standard class and try the 12-car N700ST in the Taiwan high-speed rail simulator.','台湾高鉄のN700STと700Tの先頭形状を比較。普通車の設備を知り、12両編成のN700STをシミュレーターで運転できます。')
                elif key in ('c371','c381'):
                    segment=self.l('Nanshijiao to Huilong','南勢角から迴龍') if key=='c371' else self.l('Beitou to Tamsui','北投から淡水')
                    desc=self.l(f'Spot the {model} in Taipei Metro photos, compare cab details and drive from {segment} in the simulator.',f'台北MRTの{model}を写真で紹介。先頭車の特徴を見比べ、シミュレーターで{segment}まで運転できます。')
                elif key=='emu900':
                    desc=self.l('Identify the EMU900 by its curved green stripe, see the ten-car formation and learn how to unlock it in the Hualien line simulator.','緑のラインが目印のEMU900。10両編成の写真と、花東線の運転シミュレーターでの解放条件を紹介します。')
                elif key=='dr1000':
                    desc=self.l('Identify the DR1000 diesel railcar, compare it with the DR3100 and drive the Pingxi Line in the simulator.','DR1000形気動車の特徴をDR3100形と比較。シミュレーターで平渓線を運転できます。')
                elif key in ('emu3000','puyuma','taroko','chukuang','e1000','emu800','emu500'):
                    desc=self.l(f'See photos and identifying details of the {model}, compare formations and drive from Hualien to Shoufeng in the simulator.',f'{model}の写真を見て、外観や編成をほかの列車と比較。シミュレーターで花蓮から寿豊まで運転できます。')
            words=self.extra if standalone else self.words
            if path.startswith('/trains/') or path=='/museum/':
                words=self.catalogue
            if path=='/museum/':
                # Preserve the historical inscriptions on the facsimile in all editions.
                words={**words,'至':'至','元':'元'}
                # The general-purpose renderer preserves SVGs verbatim.
                def map_label(match):
                    text=match[2]
                    return match[1]+escape(self.station.get(text,words.get(text,text)))+match[3]
                body=re.sub(r'(<(?:title|text)\b[^>]*>)([^<]+)(</(?:title|text)>)',map_label,body)
            if path=='/delays/':
                words={**words,
                    '查不到車次？到':self.l('Can’t find your train? Choose a station on the ', '列車が見つからないときは、'),
                    '選站查時刻表，例如':self.l(' or check the timetable for ', 'から駅を選ぶか、'),
                    '臺北車站':self.l('Taipei Main Station', '台北駅'),
                    '或':self.l(' or ', 'や'),
                    '花蓮車站':self.l('Hualien Station', '花蓮駅'),
                    '。沒有誤點回報不代表準點。':self.l(
                        '. A missing report does not confirm that a train is on time.',
                        'の時刻表をご覧ください。報告がない場合、定刻運転かどうかはわかりません。')}
            if path=='/status/':
                words={**words,
                    '營運公告與誤點':self.l('Alerts and delays','運行情報と遅延'),
                    '摘要每 5 分鐘更新':self.l('Summary refreshes every 5 min','概要は5分ごとに更新'),
                    '。待確認時可點「立即查公告」。':self.l(
                        '. Tap “Check now” for unconfirmed notices.','。「確認中」の場合は「今すぐ確認」を押してください。'),
                    '只顯示臺鐵近 5 分鐘誤點、北捷近 3 分鐘預報。':self.l(
                        'TRA delays cover the last 5 min and Metro arrivals the last 3 min.',
                        '台鉄の遅延は直近5分、台北MRTの到着予測は直近3分の情報です。'),
                    '待確認':self.l('Unconfirmed','確認中'),
                    '表示公告滿 60 分鐘未查，或查詢失敗。':self.l(
                        ' means no notice check in 60 min or a failed check.',
                        'は運行情報が60分以上未確認か、取得に失敗した状態です。')}
            if path=='/trains/':
                # Keep the shelf's static label out of the shared live data bundle.
                words={**words,'列車模型館':self.l('Model railway','鉄道模型館')}
            body=render(body,words.get)
            body=body.replace('utm_content=zh"',f'utm_content={self.lang}"')
        return title,desc,body

    def station_page(self,k,v):
        L=self.l
        st=self.st[k]
        name=self.station[v['name']]
        system=self.words['高鐵' if k=='thsr' else '臺鐵']
        h1=system+' '+name+L(' Station','駅')
        title=h1+(L(' – train times, departures and delays','の時刻表・次の列車と遅延情報') if k=='tra' else
                  L(' – next departures and first and last trains','の時刻表・次の列車と始発・終電'))
        def trains(x):
            return ' / '.join(f'{station_time(time,self.lang)} {self.words[t]} → {self.station.get(dest,dest)}' for time,t,dest in v[x])
        lines=' / '.join(self.words[l] for l,ids in v['lines'])
        sample=self.st['v']
        desc=L(f'Check upcoming trains from {h1}',f'{h1}発の次の列車')+(
            L(' and reported delays.', 'と遅延情報を確認。') if k=='tra' else
            L(' and their destinations. Times follow the THSR timetable.', 'と行き先を高鉄の時刻表で確認。'))
        desc+=L(f' See first and last trains in the {sample} sample schedule ({v["n"]} departures).',
                f'{sample}の参考ダイヤ（発車{v["n"]}本）で始発・終電も確認できます。')
        nearby=[st[s] for _,ids in v['lines'] for s in ids if s in st]
        body=station_tools(k,v['name'],self.lang)
        body+='<h2>'+L('First and last trains', '始発・終電')+'</h2>'
        body+='<p class="bnote">'+L(f'Sample timetable for {sample}. Check today’s departures before travelling.',
                                    f'{sample}の参考ダイヤです。ご利用日の発車時刻をご確認ください。')+'</p>'
        body+=fields([(L('Station','駅名'),v['name']+' · '+v['en']),(L('Lines','路線'),lines),(L('Address','住所'),escape(v['addr'])),
             (L('First','始発'),trains('first')),(L('Last','最終'),trains('last')),
             (L('Services','列車種別'),' · '.join(self.words[t]+' × '+str(count) for t,count in v['types']))])
        if nearby: body+='<h3>'+L('Adjacent stations','隣の駅')+'</h3>'+links(a(st_path(k,n),self.station[n['name']]) for n in nearby)
        if k=='tra': body+=station_links(self.lines,next(sid for sid,s in st.items() if s is v),self.lang)
        for key,node in self.od['nodes'].items():
            if node.get(k) and node[k][0]==v['name']:
                body+='<h3>'+L('Routes from '+name,name+'発の経路')+'</h3>'+self.index[key]
        return title,desc,h1,body

    def route_page(self,key):
        L=self.l
        r=summary(self.od,key)
        x,y=self.cities[r['a']],self.cities[r['b']]
        h1=x+' → '+y
        lead=L(f'{x} to {y} by train – fares and timetable',f'{x}から{y}への列車・運賃と時刻表')
        cards=[]
        overview=[]
        prices=[]
        for sys in ('thsr','tra'):
            if not r.get(sys): continue
            z=r[sys]
            fast=z['fast']
            hsr=sys=='thsr'
            operator=self.words['高鐵' if hsr else '臺鐵']
            def endpoint(n):
                v=self.st[sys][r[n][sys][1]]
                return a(st_path(sys,v),self.station[v['name']])
            def duration(row):
                h,m=divmod(round((row[1]-row[0])/60),60)
                return ' '.join(x for x in ((f'{h} h' if h else ''),(f'{m} min' if m or not h else '')) if x) if self.en else (f'{h}時間' if h else '')+(f'{m}分' if m or not h else '')
            speed=duration(fast)
            cost=z['fare']['std'] if hsr else z['mainfare'][0] if z.get('mainfare') else None
            faretype=L('Standard','普通車') if hsr else self.words.get(z['main'],'')
            overview.append(f'{operator} {faretype} NT${cost} · '+L('fastest ','最速')+speed if cost else operator+' '+L('fastest ','最速')+speed)
            if cost: prices.append(L(f'{operator} NT${cost}, {speed}',f'{operator}{cost}元・最速{speed}'))
            note='' if len(fast)<6 or fast[5]=='1111111' else L(f' ({daytxt(fast[5],self.lang)})',f'（{daytxt(fast[5],self.lang)}運転）')
            fares=[]
            if hsr:
                for k,label in [('std',faretype),('free',L('Non-reserved','自由席')),('biz',L('Business','ビジネス')),('child',L('Child','子供'))]:
                    if z['fare'].get(k): fares.append(label+' NT$'+str(z['fare'][k]))
            else:
                for g,data in z['groups'].items():
                    if data.get('fare'): fares.append(self.words.get(g,g)+' NT$'+str(data['fare'][0]))
            info=fields([(L('Fare','運賃'),' · '.join(fares)),(L('Fastest','最速'),speed+note),(L('Departures','出発時刻'),hm(z['first'])+' – '+hm(z['last'])),(L('Weekday trains','平日の本数'),str(z['n']))])
            headers=L(['Dept.','Arr.','Duration','Train','Destination'],['発','着','所要時間','列車','行き先'])
            if self.od.get('general'): headers.append(L('Days','運転日'))
            head=''.join('<th>'+n+'</th>' for n in headers)
            rows=[]
            for row in z['rows']:
                dep,arr,t,num,dest=row[:5]
                values=[hm(dep),hm(arr),duration(row),(operator if hsr else self.words.get(self.od['types'].get(t),operator))+' '+num,self.station.get(dest,self.words.get(dest,dest))]
                if self.od.get('general'):
                    values.append(daytxt(row[5] if len(row)>5 else '',self.lang))
                rows.append('<tr>'+''.join('<td>'+escape(v)+'</td>' for v in values)+'</tr>')
            table='<div class="ttwrap"><table class="tt"><thead><tr>'+head+'</tr></thead><tbody>'+''.join(rows)+'</tbody></table></div>'
            book=render(HSR_BOOK if hsr else TRA_BOOK,self.words.get)
            cards.append(f'<section class="rcard"><h2>{operator} · {endpoint("A")} → {endpoint("B")}</h2>{info}<details><summary>'+L('Direct trains','直通列車の時刻表')+'</summary>'+table+'</details><p>'+book+'</p></section>')
        title=L(f'{x} to {y} train: ',f'{x}から{y}への列車｜')+L(' / ','、').join(prices) if prices else lead
        desc=lead+'. '+' / '.join(overview)+'.' if self.en else lead+'。'+'、'.join(overview)+'。'
        body='<p>'+L('Timetable reference date ','ダイヤの基準日　')+self.od['v']+L('. Service varies by day. Confirm times and prices with the operator before booking.','。曜日により運行が異なります。ご予約の際は公式サイトで時刻と運賃をご確認ください。')+'</p>'+''.join(cards)
        reverse=r['b']+'-'+r['a']
        if reverse in self.od['pairs']: body+=links([a(rt_path(reverse),L('Return trip','帰りの経路')+' · '+y+' → '+x)])
        return title,desc,h1,body+'<h3>'+L('More routes from '+x,x+'発のほかの経路')+'</h3>'+self.index[r['a']]
