"""Metro place names, line guides and fare text. Keep the same network and prices."""
from metro import BY_NAME, STATIONS, LINES, NOTES, SPOTS, station_title, station_path, slug, terminals, bounds
from metro_fares import pairs, trip, minutes, fare, DATA as FARES
from i18n import DATA, json, read, render, re, compact, write
from functools import lru_cache
from metro_discover import translations
from route_choices import metro_choices

def english(root):
    network=json.loads((root/'live/net.json').read_text())['st']['trtc']
    names={n:network[c][1] for c,n in STATIONS.items() if c in network}
    for key,values in {
         'y':'Shisizhang|Xiulang Bridge|Jingping|Zhonghe|Qiaohe|Zhongyuan|Banxin|Xinpu Minsheng|Xingfu|New Taipei Industrial Park',
         'v':'Ganzhenlin|Danjin Denggong|Tamkang University|Danjin Beixin|Xinshi 1st Rd.|Tamsui District Office|Binhai Yishan|Binhai Shalun|Danhai New Town|Kanding|Taipei University of Marine Technology|Shalun|Tamsui Fisherman’s Wharf',
         'k':'Shuangcheng|Meigui Zhongguocheng|Taipei Xiaocheng|Cardinal Tien Hospital Ankang|Jinwen University of Science and Technology|Ankang|Sunshine Sports Park|Xinhe Elementary School',
         # https://www.krtc.com.tw/eng/KLRT/guide_map
         'c':('Lizihnei|Kaisyuan Rueitian|Cianjhen Star|Kaisyuan Jhonghua|Dream Mall|Commerce and Trade Park|Software Technology Park|'
              'Kaohsiung Exhibition Center|Cruise Terminal|Glory Pier|Love Pier|Dayi Pier-2|Penglai Pier-2|Hamasen|Shoushan Park|'
              'Wenwu Temple|Gushan District Office|Gushan|Makadao|TRA Museum of Fine Arts|Neiwei Arts Center|Kaohsiung Museum of Fine Arts|'
              'Kaohsiung Municipal United Hospital|Longhua Elementary School|Heart of Love River|Sinshang Elementary School|Dashun Minzu|'
              'Wanzihnei|Kaohsiung Industrial High School|Shu-Te Home-Economics & Commercial High School|Science and Technology Museum|'
              'St. Joseph Hospital|Kaisyuan Park|Department of Health|Wucyuan Elementary School|Kaisyuan Wuchang|Kaisyuan Ersheng|LRT Depot'),
         'lb':'Mazutian|Changshoushan|Hengxi|Longpu|Sanxia|National Taipei University|Yingge Station|Yingge Ceramics Old Street|Guohua|Yongji Park|Yingtao Fude',
         'a':'Xinzhuang Fuduxin|Taishan|Taishan Guihe|National Taiwan Sport University|Chang Gung Memorial Hospital|Linkou|Shanbi|Kengkou|Airport Terminal 1|Airport Terminal 2|Airport Hotel|Dayuan|Hengshan|Linghang|HSR Taoyuan|Taoyuan Sports Park|Xingnan|Huanbei|Laojie River',
         'sb':'Nanyang Bridge|Zhangshuwan|Xike|Xizhi District Office|Baochangkeng 2|Baochangkeng 1|Wudu|Baifu|Liudu|Qidu|Badu'
    }.items():
        missing=[STATIONS[c] for c in LINES[key]['codes'] if STATIONS[c] not in names]
        assert len(missing)==len(values.split('|')), missing
        names.update(zip(missing,values.split('|')))
    assert set(names)==set(BY_NAME) and len(set(names.values()))==len(names)
    return names

class Metro:
    def __init__(self,root,lang,common):
        self.en=lang=='en'
        en=self.en
        self.names=names=english(root) if en else {n:n.removesuffix('車站')+'駅' if n.endswith('車站') else n for n in BY_NAME}
        t={**common,**read('metro-ui',lang),**translations(lang)}
        self.ui=t
        labels=read('metro-highlights',lang)
        assert set(labels)=={slug(n) for n in SPOTS}
        local_notes=read('metro-notes',lang)
        assert set(local_notes)==set(LINES['c']['codes'])
        self.pages={}
        self.pages['/metro/']=('Taipei Metro map, fares and Kaohsiung Light Rail','Find Taipei Metro fares, travel times and last trains, or plan a trip to Taoyuan Airport. Explore all 38 stops on Kaohsiung Light Rail and drive the loop in either direction.') if en else ('台北MRTの路線図・運賃と高雄ライトレール','台北MRTの運賃・所要時間・終電や、桃園空港への乗り換えを検索。高雄ライトレールは全38駅を掲載し、時計回りでも反時計回りでも一周運転できます。')
        net=json.loads((root/'js/metro-network.js').read_text().split('const METRO = ')[1].rstrip(';\n'))
        net.update(notes={},spots={},aliases={})
        for row in (DATA/'metro-lines.txt').read_text().splitlines():
            if row.startswith('#'): continue
            k,*info=row.split('|')
            name,alias,intro,tip=info[:4] if en else info[4:]
            line=LINES[k]
            net['lines'][k].update(name=name,alias=alias)
            for field,v in zip(('name','alias','intro','tip'),[name,alias,intro,tip]): t[line[field]]=v
            t.setdefault(terminals(line),self.stops(terminals(line)))
            self.pages[f'/metro/{k}/']=(name+' stations, highlights and transfers' if en else name+'の駅一覧・見どころ・乗り換え',intro+(' ' if en else '')+tip)
        aliases=english(root)
        for c,(n,s) in net['stops'].items():
            net['stops'][c][0]=names[n]
            net['aliases'][names[n]]=n if en else aliases[n]
        for n,name in names.items():
            connections=BY_NAME[n]
            active=[(k,c) for k,c in connections if not LINES[k]['planned']]
            codes=' / '.join(dict.fromkeys(c for k,c in active or connections))
            lines=' / '.join(dict.fromkeys(t[LINES[k]['name']] for k,c in active or connections))
            station=(name if name.endswith('Station') else name+' Station') if en else n.removesuffix('車站')+'駅'
            t[n]=name
            if station_title(n)!=n: t[station_title(n)]=station
            if active:
                spot=SPOTS[n]
                label=labels[slug(n)]
                t[spot['title']]=label
                if spot['place'] and spot['place'] not in names: t[spot['place']]=label
                net['spots'][name]=dict(spot,title=label,place=label)
                if codes in local_notes:
                    note=local_notes[codes]
                else:
                    note=(f'At {name}, follow signs for {lines} ({codes}). ' if en else f'{station}で{lines}（{codes}）の案内をご確認ください。')
                    if len(set(k for k,c in active))>1:
                        note+=('Check the platform direction when changing lines.' if en else '乗り換えの際はホームの行き先表示をご確認ください。')
                    else:
                        note+=('Use the map below to plan the walk from the station.' if en else '駅からの道順は下の地図で確認できます。')
                desc=(label+'. ' if en else label+'。')+note
            else:
                note=desc=f'{name} ({codes}) is a planned Keelung Metro station. It is not open to passengers. The station name and number may change.' if en else f'{station}（{codes}）は基隆MRTの計画駅です。未開業で、駅名や駅番号は変更される場合があります。'
            net['notes'][name]=t[NOTES[n]]=note
            ends=[f'{names[STATIONS[e]]} {last}' for k,c in active for e,first,last in bounds(k,c)]
            if ends: desc=('Last trains: '+', '.join(ends)+'. ' if en else '終電：'+'、'.join(e.replace(' ','方面 ') for e in ends)+'。')+desc
            self.pages[station_path(n)]=(f'{station} ({codes}) – {lines}'+((' · last trains' if en else '・始発と終電') if ends else '' if active else ' · planned' if en else '・未開業'),desc)
            for k,c in connections: t[c+'　'+station_title(n)]=c+'　'+station
            t['步行至'+station_title(n)]=f'Walk to {station}' if en else station+'まで徒歩'
            t[f'從{station_title(n)}到淡水信義線各站的票價與時間']=f'Red Line fares and journey times from {name}' if en else station+'発の淡水信義線運賃と所要時間'
        self.pages['/metro/fare/']=('Taipei Metro Red Line fare table and travel times','Compare single and concession fares and travel times between 29 stations on the Tamsui–Xinyi Line and Xinbeitou Branch.') if en else ('台北MRT淡水信義線の運賃表・所要時間','淡水信義線と新北投支線の全29駅について、普通運賃・優待運賃・所要時間と乗り換えを確認できます。')
        for a,b in pairs():
            x,y=names[a],names[b]
            m=minutes(trip(a,b)['sec'])
            full,disc,km=fare(a,b)
            self.pages[f'/metro/fare/{slug(a)}-{slug(b)}/']=(f'{x} to {y} by metro – NT${full}, {m} min',f'{x} to {y} is {km:g} km by Taipei Metro. A single ride costs NT${full}, or NT${disc} with an eligible concession. See the stops and direction for the {m}-minute trip.') if en else (f'{x}から{y}までのMRT運賃は{full}台湾ドル・約{m}分',f'{x}から{y}までは{km:g}km。台北MRTの片道普通運賃は{full}台湾ドル、優待運賃は{disc}台湾ドル。乗車方向と約{m}分の経路を駅ごとに紹介します。')
            for u,v in ((a,b),(b,a)): t[u+'到'+v]=names[u]+(' → ' if en else 'から')+names[v]
        for s,label in zip(FARES['sources'],['fares','run and dwell times','transfer times'] if en else ['運賃','走行・停車時間','乗り換え時間']): t[s['name']]=label
        write(root/'js'/lang/'metro-network.js','// Generated by tools/metro_i18n.py\nconst METRO = '+compact(net)+';\n')
        write(root/'js'/lang/'metro-labels.js','window.railLabels='+compact({**common,**read('metro-ui',lang),**read('gate',lang)})+';\n')

    def stops(self,s):
        return re.sub('|'.join(map(re.escape,sorted(self.names,key=len,reverse=True))),lambda m:self.names[m[0]],s).replace(' 至 ',' → ').replace('／',' / ').replace('、',' / ')

    @lru_cache(None)
    def translate(self,s):
        en=self.en
        if s in self.ui: return self.ui[s]
        if '　' in s and s.split('　')[0] in STATIONS:
            code=s.split('　')[0]
            return code+'　'+self.names[STATIONS[code]]
        if s.startswith('在地圖上看'): return 'Open in Google Maps' if en else 'Google マップで見る'
        if s.startswith('從') and '的捷運距離' in s:
            km,f,d=re.search(r'距離 ([\d.]+) 公里，單程票 (\d+) 元，.*?為 (\d+) 元',s).groups()
            return f'This {km} km ride costs NT${f} each way. Eligible senior, disability, companion and Taipei or New Taipei child cards pay NT${d}.' if en else f'距離は{km}kmで、片道{f}台湾ドルです。対象の敬老・障害者・同伴者カードや台北市・新北市の児童割引は{d}台湾ドルです。逆方向も同額です。'
        if s.startswith(('首班 ','末班 ')): return ({'首':'First ','末':'Last '} if en else {'首':'始発 ','末':'終電 '})[s[0]]+s[3:]
        if s.startswith('（') and '更新），跨年夜' in s:
            return f' (updated {s[1:11]}). Check official notices for New Year’s Eve and other extended service.' if en else f'（{s[1:11]}更新）。大晦日などの延長運転は公式のお知らせをご確認ください。'
        if s.startswith('），'):
            return f'), updated {s[2:12]}. Check Taipei Metro for changes.' if en else f'）、{s[2:12]}更新。最新の案内は台北MRTでご確認ください。'
        if s.startswith('約 '): return ('≈ '+s[2:].replace(' 分',' min')) if en else s.replace(' ','')
        if s.endswith(' 元'): return 'NT$'+s[:-2] if en else s[:-2]+'元'
        if s.endswith(' 站'):
            n=re.search(r'\d+',s)[0]
            return (' · ' if s.startswith('·') else '')+(n+(' stop' if n=='1' else ' stops') if en else n+'駅')
        if s.startswith('北投站轉乘步行'):
            n=re.search(r'\d+',s)[0]
            return f'Includes a {n}-minute walk at Beitou. Waiting time is extra.' if en else f'北投での乗り換え徒歩約{n}分を含みます。待ち時間は別です。'
        if s.startswith('在遊戲裡'): return ('Drive ' if en else '運転体験　')+self.stops(s.split('：')[-1])
        if s.startswith('經典景觀版'): return ('Scenic drive · ' if en else '景観コース　')+self.stops(s[6:])
        if '方向・坐' in s:
            dest,count,to,m=re.fullmatch(r'往(.+)方向・坐 (\d+) 站到(.+)・約 (\d+) 分鐘',s).groups()
            return f'Toward {self.stops(dest)} · {count} stop{"s" if count!="1" else ""} to {self.ui[to]} · {m} min' if en else f'{dest}方面・{self.ui[to]}まで{count}駅・約{m}分'
        if s.startswith('在') and ('搭' in s or '轉乘' in s):
            start,line=re.split('搭|轉乘',s[1:])
            return f'{self.ui[start]} · '+('Change to ' if '轉乘' in s else 'Board the ')+self.ui[line] if en else self.ui[start]+'で'+self.ui[line]+('に乗り換え' if '轉乘' in s else 'に乗車')
        if s.startswith('往'): return ('To '+self.names[s[1:]]) if en else s[1:]+'方面'
        if s.startswith('從') and '出發' in s:
            a=s[1:].split('出發')[0]
            return 'From '+self.names[a] if en else a+'発'
        if s.startswith('從') and '往' in s: return self.stops(s[1:].replace('往',' → '))
        if s.endswith('端'): return self.names[s[:-1]] if en else s[:-1]+'方面'
        if s.endswith('（規劃中）'): return self.ui[s[:-5]]+' '+self.ui['（規劃中）']
        if '　/　' in s: return ' / '.join(self.ui[k] for k in s.split('　/　'))
        return s

    def page(self,path,body):
        if path=='/metro/':
            before, examples, after=body.partition(metro_choices())
            assert examples
            return (*self.pages[path],render(before,self.translate)+metro_choices('en' if self.en else 'ja')+render(after,self.translate))
        return (*self.pages[path],render(body,self.translate))
