"""Build a crawlable trilingual Japanese railway library and a small, local search index."""
from collections import defaultdict
from html import escape as esc
from pathlib import Path
from urllib.parse import quote
import re
from i18n import LANG, keep_ending, local, alternatives, compact, switch, write
from rail_pages import countries, SHARE, COLLECTION_REV as REV
from metro import brand
from japan_stock import read, DRIVES, NAMES, ROUTES, ALIASES, KINDS, SHELVES, shelf
import japan_museum

INDEX='/trains/japan/'
MUSEUM='/museum/japan/'
def feature_path(key):
    return '/trains/'+key+'/' if not key.isdigit() else INDEX+'class-'+key+'/'

def paths():
    return [INDEX,MUSEUM]+[INDEX+key+'/' for key in SHELVES]+[
        feature_path(k) for k in [*read('train_features'),*read('train_specials')]]

def registry():
    stock=read('stock')
    articles={**read('train_features'),**read('train_specials')}
    photos={**read('index_photos'),**read('train_photos')}
    details=defaultdict(list)
    groups={k:[] for k in SHELVES}
    for key,record in articles.items():
        pid=key if key.isdigit() else next(k for k,v in DRIVES.items() if any(f==key for f,t,l in v))
        record['id']=pid
        if not key.isdigit(): record['name']=NAMES[key]
        details[pid].append(key)
        if key not in photos: photos[key]=photos[pid]
        if pid not in photos or key in ('e233chuo','e235'): photos[pid]=photos[key]
    for pid,(title,en,kind,*spec) in stock.items():
        group=shelf(title,kind)
        if group=='trams' and kind=='電車': stock[pid][2]='路面電車'
        if group=='metro' and kind=='電車': stock[pid][2]='地下鉄'
        groups[group].append(pid)
    assert set(details)<=stock.keys() and all(groups.values())
    def order(pid):
        name=stock[pid][0]
        return (pid not in details,pid not in photos,re.sub(r'\d+',lambda m:m[0].zfill(8),name))
    for rows in groups.values(): rows.sort(key=order)
    return stock,articles,photos,details,groups

def generate(root,site):
    root=Path(root)
    stock,articles,photos,details,groups=registry()
    notes=read('shelves')
    assert set(notes)==set(groups)
    for p in photos.values():
        assert (root/p['src'].lstrip('/')).is_file(),p
    urls=[]
    for lang in LANG:
        edition=Library(site,lang,stock,articles,photos,details,groups,notes)
        for path in paths():
            html=re.sub(r'[ \t]+\n','\n',edition.page(path))
            dest=local(lang,path)
            write(root/dest.strip('/')/'index.html',html)
            links=alternatives(site,path).replace('<link ','<xhtml:link ').replace('">','"/>')
            images=''
            if path==INDEX:
                images=''.join(f'<image:image><image:loc>{site}{photos[k]["src"]}</image:loc></image:image>' for k in articles)
            elif path!=MUSEUM:
                section=path.rstrip('/').split('/')[-1]
                ids=groups.get(section,[section.removeprefix('class-')])
                images=''.join(f'<image:image><image:loc>{site}{photos[k]["src"]}</image:loc></image:image>' for k in ids if k in photos)
            urls.append(f'\n  <url><loc>{site}{dest}</loc>{links}{images}</url>')
    # One shared index, fetched only when a visitor uses search or comparison.
    entries=[]
    for g,pids in groups.items():
        for pid in pids:
            title,en,kind,built,first,speed,gauge,builders,_=stock[pid]
            aliases=' '.join(v for k,v in ALIASES.items() if title.startswith(k))
            profiles=[(feature_path(k),articles[k]['name']) for k in details.get(pid,())]
            if pid in DRIVES:
                aliases+=' '+' '.join(' '.join(ROUTES[r]) for _,_,r in DRIVES[pid])
            photo=[photos[pid][k] for k in ('src','author','source','license','license_url','title')] if pid in photos else None
            entries.append([pid,g,title,en,kind,built,first,speed,gauge,aliases,profiles,photo,pid in DRIVES,builders])
    write(root/'trains/japan/stock.json',compact(entries)+'\n')
    return ''.join(urls)

class Library:
    def __init__(self,site,lang,stock,articles,photos,details,groups,notes):
        self.site,self.lang,self.i=site,lang,list(LANG).index(lang)
        self.stock,self.articles,self.photos,self.details,self.groups,self.notes=stock,articles,photos,details,groups,notes
        self.titles={k:n[self.i] for k,n in SHELVES.items()}
        self.kinds={k:n[self.i] for k,n in KINDS.items()}
        self.library=self.tr('日本列車圖鑑','Japanese train guide','日本の車両図鑑')
        self.museum=self.tr('日本鐵道歷史館','Japan railway history','日本鉄道歴史館')
        self.profile_order=['15298','16513','e235','44992','4486838','enoden300','1694384','3721262','1739337','119845','2571899','n700s']
        self.profile_order+=[k for k in self.articles if k not in self.profile_order]
        self.labels=[self.tr('製造起年','Built from','製造開始'),self.tr('開始營運','In service from','運用開始'),self.tr('營運最高速','Top service speed','最高運転速度'),self.tr('軌距','Gauge','軌間')]

    def tr(self,*words): return words[self.i]
    def url(self,path): return local(self.lang,path)
    def loc(self,pid): return INDEX+shelf(self.stock[pid][0],self.stock[pid][2])+'/#v'+pid
    def icon(self,key,alt,lazy=True):
        p=self.photos[key]
        size=f' width="{p["width"]}" height="{p["height"]}"' if 'width' in p else ''
        return f'<img{size} src="{esc(p["src"])}" alt="{esc(alt)}" style="object-position:50% {int(p["y"])}%" decoding="async"'+(' loading="lazy"' if lazy else ' fetchpriority="high"')+'>'

    def credit(self,key):
        p=self.photos[key]
        label=self.tr('縮放並轉為 WebP','Resized and converted to WebP','縮小・WebP 変換')
        by=self.tr('攝影','Photo','撮影')
        return (f'<details class="photo-rights" data-original><summary><span>{by} {esc(p["author"])} · <span class="terms-name">{esc(p["license"])}</span></span></summary>'
                f'<div><a href="{esc(p["source"])}">{esc(p["title"])}</a> · Wikimedia Commons<br>'
                f'<a rel="license" href="{esc(p["license_url"])}">{esc(p["license"])}</a> · {label}</div></details>')

    def source(self,pid):
        return f'https://ja.wikipedia.org/?curid={pid}'
    def form(self,current=''):
        tr=self.tr
        opt=''.join(f'<option value="{k}"{" selected" if current==k else ""}>{v}</option>' for k,v in self.titles.items())
        kinds=''.join(f'<option value="{k}">{v}</option>' for k,v in self.kinds.items())
        hint=tr('搜尋車型、車名、公司或製造商','Search trains or builders','形式・愛称・会社名・メーカーで検索')
        example=tr('車型、車名或公司','Find a train','形式・愛称・会社名')
        periods=[('past',tr('1949 以前','Before 1950','1949年以前'))]+[(y,tr(f'{y} 年代',f'{y}s',f'{y}年代')) for y in range(1950,2030,10)]
        era=''.join(f'<option value="{v}">{label}</option>' for v,label in periods)
        return f'''<form class="library-search" id="finder" role="search" hidden>
          <label><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" id="stockQuery" placeholder="{example}" aria-label="{hint}" autocomplete="off" maxlength="90"></label>
          <button type="button" id="filterToggle" aria-expanded="false" aria-controls="filterPanel">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M3 7h4m6 0h8M3 17h8m6 0h4"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/></svg>
            {tr('篩選','Filters','絞り込み')}<span hidden></span></button>
          <div id="filterPanel" hidden>
          <select id="shelf" aria-label="{tr('分類','Collection','分類')}"><option value="">{tr('全部分類','All collections','全分類')}</option>{opt}</select>
          <select id="kind" aria-label="{tr('車種','Type','車種')}"><option value="">{tr('全部車種','All types','全車種')}</option>{kinds}</select>
          <select id="era" aria-label="{tr('製造年代','Decade built','製造年代')}"><option value="">{tr('製造年代','Decade built','製造年代')}</option>{era}</select>
          <div><button type="button" id="pictures" aria-pressed="false">{tr('有實車照','With photos','写真あり')}</button>
          <button type="button" id="playable" aria-pressed="false">{tr('遊戲可駕駛','In simulator','運転できる車両')}</button>
          <button type="reset">{tr('重設','Reset','リセット')}</button></div></div>
        </form><section id="matches" hidden><h2 tabindex="-1" aria-live="polite"></h2><div></div>
        <button type="button" class="more">{tr('顯示更多','Show more','もっと見る')}</button></section>'''

    def card(self,key):
        item=self.articles[key]
        name=item['name'][self.i]
        return f'''<figure><a class="profile-card" href="{self.url(feature_path(key))}">
          <div>{self.icon(key,name)}</div><span><small>{item['year']}　/　{self.titles[shelf(self.stock[item['id']][0],self.stock[item['id']][2])]}</small>
          <strong>{esc(name)}</strong>{esc(item['spot'][self.i])}</span></a>
          <figcaption>{self.credit(key)}</figcaption></figure>'''

    def spotting(self):
        tr=self.tr
        pairs=[
            ('kk1000','kk2100','haneda',1998,
             tr('京急空港線，從車門認車','Keikyu · Count the doors','京急空港線でドアを数える'),
             tr('站在月台看一節車廂。京急新 1000 形每側有三扇客門，2100 形只有兩扇，門間是一整排車窗。',
                'Count the doors on one side of a single car. A Keikyu New 1000 has three. A 2100 has two, with a long row of windows between them.',
                'ホームから1両の片側を見ると、新1000形は3扉、2100形は2扉。2100形はドアの間に窓がずらりと並びます。'),
             tr('比較兩款京急列車','Compare both trains','2形式を比較'),
             tr('羽田的站名變遷','Haneda station names','羽田の駅名の変遷'),
             tr('試駕京急空港線','Drive to Haneda','京急空港線を運転')),
            ('e235','e233chuo','yamanote',1925,
             tr('JR 東京站，找出山手線','JR Tokyo · Spot the Yamanote Line','東京駅で山手線を探す'),
             tr('山手線 E235 系整扇車門都是黃綠色。看看中央線快速 E233 系，橘色帶沿著車身橫向延伸。',
                'Look for the lime-green doors of a Yamanote E235. On a Chūō Rapid E233, an orange stripe runs the length of the car.',
                '山手線のE235系はドア全体が黄緑色。中央線快速のE233系は、車体の側面をオレンジ色の帯が横に走ります。'),
             tr('比較 E235 和 E233','Compare E235 and E233','E235系とE233系を比較'),
             tr('山手線如何成環','How the loop closed','山手線が輪になるまで'),
             tr('試駕山手線','Drive the Yamanote Line','山手線を運転')),
        ]
        cards=[]
        for first,second,line,year,heading,text,compare,history,drive in pairs:
            a,b=self.articles[first]['id'],self.articles[second]['id']
            cards.append(f'''<details class="spotting-{line}"><summary>{heading}</summary>
                <p>{text}</p><div><a href="#compare-{a}-{b}">{compare}</a>
                <a href="{self.url(MUSEUM)}#year-{year}">{history}</a>
                <a href="{self.url('/'+line+'/')}">{drive}</a></div></details>''')
        return '<div class="spotting">'+''.join(cards)+'</div>'

    def directory(self):
        num=len(self.stock)
        count=sum(k in self.photos for k in self.stock)
        tr=self.tr
        title=tr('日本列車圖鑑｜新幹線、JR、私鐵、地下鐵與國鐵車型查詢','Japanese train guide – Shinkansen, JR, private rail & subways','日本の車両図鑑｜新幹線・JR・私鉄・地下鉄・国鉄の形式検索')
        desc=tr(f'查詢日本鐵路 {num:,} 筆車型與系列。從新幹線、山手線 E235 系、京急新 1000 形、江之電到國鐵蒸汽機車，按車名和車種找實車照片、製造年、軌距與營運速度，並排比較。',
                f'Browse {num:,} Japanese train records from steam to Shinkansen. Compare the Keikyu New 1000 and 2100, or drive a Yamanote E235.',
                f'日本の鉄道車両を{num:,}件収録。山手線E235系や京急新1000形などを形式や愛称で検索し、製造年や軌間、最高運転速度を比較できます。')
        caption=self.articles['1694384']['name'][self.i]
        categories=''.join(f'<a href="{self.url(INDEX+g+"/")}">{label}<small>{len(self.groups[g])}</small></a>' for g,label in self.titles.items())
        story=tr('從蒸汽機車到磁浮列車，查照片、比規格，找出你在日本搭過的那班車。','Find a train by name and compare designs from the steam era to maglev.','蒸気機関車からリニアまで。形式や愛称で探し、時代を超えて車両の違いを見比べます。')
        metrics=[(num,tr('車型索引','Records','形式索引')),(count,tr('附實車照','Photo entries','写真付き')),(len(self.articles),tr('精選專文','Features','特集'))]
        body=f'''<header class="library-cover"><div>
          <h1>{self.library}</h1><p>{story}</p>
          <div class="rail-game"><a href="{self.url('/trains/models/')}?train=e300">{tr('列車模型館','Model railway','鉄道模型館')}</a></div>
          <dl>{''.join(f'<div><dt>{k}</dt><dd>{n:,}</dd></div>' for n,k in metrics)}</dl>
          </div>
          <figure><a href="{self.url(feature_path("1694384"))}">{self.icon('1694384',caption,False)}<strong>{caption}</strong></a>
          <figcaption>{self.credit('1694384')}</figcaption></figure></header>
          {self.form()}<div id="browse">{self.spotting()}<section id="features"><header><h2>{tr('精選車型','Featured trains','車両特集')}</h2><a href="#shelves">{tr('全部分類','Collections','分類一覧')}</a></header>
          <div class="portraits">{''.join(map(self.card,self.profile_order[:6]))}</div></section>
          <section id="shelves"><h2>{tr('依鐵道公司與車種瀏覽','Browse by railway and type','鉄道会社・車種から探す')}</h2><div class="stacks">{categories}</div></section>
          <section><h2>{tr('更多列車故事','More train stories','もっと詳しく')}</h2><div class="portraits">{''.join(map(self.card,self.profile_order[6:]))}</div></section></div>'''
        items=[(n,INDEX+g+'/') for g,n in self.titles.items()]
        return title,desc,self.library,body,'/art/shinkansen.webp',items

    def row(self,pid):
        ja,en,kind,built,first,speed,gauge,builders,file=self.stock[pid]
        tr=self.tr
        names=f'<b lang="ja">{esc(ja)}</b>'
        if en: names+=f'<span lang="en">{esc(en)}</span>'
        cards=''.join(f'<a href="{self.url(feature_path(k))}">{esc(self.articles[k]["name"][self.i])}</a>' for k in self.details.get(pid,()))
        img=''
        if pid in self.photos:
            img=f'<figure><a href="{esc(self.photos[pid]["source"])}">{self.icon(pid,ja)}</a><figcaption>{self.credit(pid)}</figcaption></figure>'
        elif file and pid not in ('592558','887612'):
            href='https://ja.wikipedia.org/wiki/File:'+quote(file,safe='')
            cards+=f'<a href="{href}">{tr("查看原圖頁","Image source","画像ページ")}</a>'
        fields=''.join(f'<div><dt>{label}</dt><dd>{v}{u}</dd></div>' for label,v,u in zip(self.labels,[built,first,speed,gauge],['','',' km/h',' mm']) if v)
        return f'''<article id="v{pid}" class="record{' illustrated' if img else ''}">{img}<div>
          <small>{self.kinds[kind]}</small><h3><a href="#v{pid}">{names}</a></h3>
          {f'<dl>{fields}</dl>' if fields else ''}
          {f'<small class="builder">{tr("製造","Built by","製造")}　{esc("、".join(builders))}</small>' if builders else ''}
          <div class="record-links">{cards}<a href="{self.source(pid)}">{tr("日文資料","Reference (JA)","出典")}</a>
          <button hidden data-compare="{pid}">{tr("比較","Compare","比較")}</button></div></div></article>'''

    def section(self,g):
        tr=self.tr
        rows=self.groups[g]
        h=self.titles[g]
        intro=self.notes.get(g)
        names=' · '.join(self.stock[pid][1 if self.lang=='en' and self.stock[pid][1] else 0] for pid in rows[:3])
        title=h+tr('車型與實車照片｜日本列車圖鑑',' rolling stock | Japanese train guide','の車両一覧・写真｜日本の車両図鑑')
        desc=tr(f'日本列車圖鑑收錄 {len(rows)} 筆{h}資料，包含 {names}。查車型、照片來源、製造年與規格。',f'Explore {len(rows)} records in the {h} collection, including {names}. Check sources and compare specifications.',f'{h}の車両を{len(rows)}件収録。{names}などの形式・資料と写真を調べられます。')
        note=''
        if intro:
            text,url=intro['source']
            note=f'<p>{esc(intro["intro"][self.i])} <a href="{esc(url)}">{esc(text)}</a></p>'
        body=f'''<header class="directory-head"><a href="{self.url(INDEX)}#shelves">{self.library}</a><h1>{h} <small>{len(rows)}</small></h1>{note}</header>
          {self.form(g)}<div id="browse" class="records">{''.join(map(self.row,rows))}</div>'''
        image=self.illustration(g)
        return title,desc,h,body,image,[(self.stock[k][0],self.loc(k)) for k in rows]

    def illustration(self,group,key=''):
        # Keep third-party photos and their captions together on the page.
        route={'shinkansen':'shinkansen','keikyu':'keikyu','jr-east':'yamanote',
               'enoden':'enoden'}.get(group,'chuo')
        if key in ('k201','k205','k209','e233keiyo'): route='keiyo'
        if key=='e233chuo': route='chuo'
        return f'/art/{route}.webp'

    def feature(self,key):
        tr=self.tr
        item=self.articles[key]
        pid=item['id']
        ja,en,kind,*_=self.stock[pid]
        group=shelf(ja,kind)
        name,spot,story,look,formation=[item[k][self.i] for k in ('name','spot','story','look','formation')]
        title=name+tr('｜實車照片、編組與辨識重點',' | Photos, formations and spotting guide','｜写真・編成と見分け方')
        desc=tr(f'{name}的特色是{spot}。{formation}。{story.split("。")[0]}。',
                f'{name} · {spot}. {formation}. {story.split(". ")[0]}.',f'{name}の特徴は{spot}。{formation}。{story.split("。")[0]}。')
        drives=''
        for f,k,line in DRIVES.get(pid,()):
            if key==f:
                drives+=f'<a href="{self.url("/"+line+"/")}?train={k}">{tr("前往駕駛","Drive","運転する")} · {ROUTES[line][self.i]}</a>'
        if drives:
            drives=f'<div class="rail-game">{drives}</div><small>'+tr('部分車型需要解鎖，遊戲中的編組與性能為模擬設定。','Some trains require unlocking. Formations and performance in the simulator may differ.','一部の車両は解除が必要です。ゲームの編成・性能はシミュレーション用の設定です。')+'</small>'
        sources=''.join(f'<li><a href="{esc(url)}">{esc(text)}</a></li>' for text,url in item['sources'])
        related=[k for k in self.profile_order if k!=key and shelf(self.stock[self.articles[k]["id"]][0],self.stock[self.articles[k]["id"]][2])==group]
        related+=[k for k in self.profile_order if k!=key and k not in related]
        year=tr('京葉線登場','Keiyō debut','京葉線登場') if key in ('k201','k205','k209') else tr('登場年份','Debut','登場年')
        body=f'''<nav class="series-nav"><a href="{self.url(INDEX)}">{self.library}</a> / <a href="{self.url(INDEX+group+"/")}">{self.titles[group]}</a></nav>
          <article class="profile"><header><h1>{esc(name)}</h1>
          <p>{esc(spot)}</p></header><figure><a href="{esc(self.photos[key]['source'])}">{self.icon(key,name,False)}</a>
          <figcaption>{self.credit(key)}</figcaption></figure>
          <aside><dl><div><dt>{tr('車種','Type','車種')}</dt><dd>{self.kinds[kind]}</dd></div><div><dt>{year}</dt><dd>{item['year']}</dd></div>
          <div><dt>{tr('實車編組','Formation','編成')}</dt><dd>{esc(formation)}</dd></div></dl>
          <a href="{self.url(self.loc(pid))}">{tr('看系列資料與比較','Series data and comparison','系列のデータと比較')}</a>
          {drives}</aside></article>
          <div class="reading"><section><p>{keep_ending(esc(story))}</p><h2>{tr('看車小訣竅','What to look for','観察のポイント')}</h2>
          <p>{keep_ending(esc(look))}</p></section><section><h2>{tr('參考資料','References','参考資料')}</h2><ul>{sources}</ul></section></div>
          <h2>{tr('接著看','Explore more','こちらもおすすめ')}</h2><div class="portraits">{''.join(map(self.card,related[:3]))}</div>'''
        return title,desc,name,body,self.illustration(group,key),[]

    def page(self,path):
        tr=self.tr
        museum=path==MUSEUM
        hub=path==INDEX
        key=path.rstrip('/').split('/')[-1]
        article=not (museum or hub or key in SHELVES)
        if museum:
            title,desc,h,body=japan_museum.render(self.lang)
            image='/art/enoden.webp'
            items=[(f'{year} {tr(*label)}',MUSEUM+'#year-'+str(year)) for year,label,*_ in japan_museum.STOPS]
        elif hub: title,desc,h,body,image,items=self.directory()
        elif article: title,desc,h,body,image,items=self.feature(key.removeprefix('class-'))
        else: title,desc,h,body,image,items=self.section(key)
        kind='japan-museum' if museum else 'japan-fleet'
        hlang=LANG[self.lang]
        url=self.site+self.url(path)
        site_name=tr('列車駕駛模擬器','Train Simulator','電車運転シミュレーター')
        crumbs=[(site_name,'/')]
        if not museum and not hub: crumbs.append((self.library,INDEX))
        crumbs.append((h,path))
        graph=[{'@type':'BreadcrumbList','itemListElement':[
            {'@type':'ListItem','position':i,'name':n,'item':self.site+self.url(u)} for i,(n,u) in enumerate(crumbs,1)]},
            {'@type':'WebPage' if museum or article else 'CollectionPage','url':url,'name':title,
             'description':desc,'inLanguage':hlang,'image':self.site+image}]
        if items:
            graph[1]['mainEntity']={'@type':'ItemList','numberOfItems':len(items),'itemListElement':[
                {'@type':'ListItem','position':i,'name':n,'url':self.site+self.url(p)} for i,(n,p) in enumerate(items,1)]}
        nav=[('/japan/',tr('日本路網','Japan map','路線図')),(INDEX,tr('列車圖鑑','Trains','車両図鑑')),
             (MUSEUM,tr('歷史館','History','歴史館')),('/live/',tr('台灣即時','Taiwan live','台湾の運行'))]
        menu=''
        for p,n in nav:
            secondary=' class="other-section"' if p not in (MUSEUM,INDEX) else ''
            current=' aria-current="page"' if p==(MUSEUM if museum else INDEX) else ''
            menu+=f'<a href="{self.url(p)}"{secondary}{current}>{n}</a>'
        extras=''.join(f'<a href="{self.url(p)}">{n}</a>' for p,n in nav if p not in (MUSEUM,INDEX))
        shared='rail-museum' if museum else 'rail-fleet'
        script=f'<script defer src="/js/{shared}.js?v={REV}"></script>'
        if not museum and not article:
            script+=f'<script defer src="/js/japan-fleet.js?v={REV}"></script>'
            msg=tr('依日文維基百科車型條目整理，同一條目合併的系列計一筆。收錄現役、退役及試驗車，名稱沿用日文原稱。僅列可辨識的單一規格，空白表示資料不足或各批次差異。製造、營運年份與速度請以原始資料及各公司公告為準。',
                   'One record per Japanese Wikipedia class article, including active, retired and experimental trains. Original Japanese names are preserved. Missing or ambiguous figures are omitted. Dates and speeds may vary by batch or line. Check the linked sources.',
                   '日本語版ウィキペディアの形式記事単位で集計。現役・引退・試験車両を含みます。複数の仕様がある場合や資料が不明な項目は省略。製造年・運用開始・速度は各記事と公式資料もご確認ください。')
            body+=f'''<aside class="method">{msg} <a href="https://ja.wikipedia.org/wiki/Category:日本の鉄道車両">日本語版Wikipedia</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></aside>
            <div id="tray" hidden></div><dialog id="comparison" aria-labelledby="comparisonTitle"></dialog>'''
        title+=' | SecTools.tw'
        locale=('zh_TW','en_US','ja_JP')[self.i]
        return f'''<!doctype html>
<html lang="{hlang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{alternatives(self.site,path)}<link rel="icon" href="/icons/icon.svg">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}"><meta property="og:type" content="{'article' if article else 'website'}"><meta property="og:locale" content="{locale}">
<meta property="og:image" content="{self.site+image}"><meta property="og:image:alt" content="{esc(h)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{self.site+image}">
<script type="application/ld+json">{compact({"@context":"https://schema.org","@graph":graph})}</script>
<link rel="stylesheet" href="/css/rail-pages.css?v={REV}"><link rel="stylesheet" href="/css/locale.css?v={REV}">
<link rel="stylesheet" href="/css/rail-share.css?v={REV}"><link rel="stylesheet" href="/css/{kind}.css?v={REV}">
<script defer src="/js/locale.js?v={REV}"></script><script defer src="/js/rail-share.js?v={REV}"></script>{script}
</head><body class="{kind}">
<header class="mast collection-mast"><div><a class="logo" href="{self.url('/')}"><img alt="" width="34" height="34" src="/icons/icon.svg">{tr('台日鐵道','Railways','日台鉄道')}</a>
<nav aria-label="{tr('網站導覽','Navigation','ナビゲーション')}">{menu}</nav>{countries('museum' if museum else 'trains',self.lang,True)}{switch(self.lang,path)}
<button type="button" id="sharePage" aria-label="{tr('分享連結','Share link','リンクを共有')}">{SHARE}{tr('分享','Share','共有')}</button></div></header>
<main>{body}</main>
<footer class="tail"><div><a href="{self.url('/')}">{site_name}</a><a href="{self.url(INDEX)}">{self.library}</a>
<a href="{self.url(MUSEUM)}">{self.museum}</a>{extras}{brand('guide',self.lang)}</div></footer>
</body></html>
'''
