"""Static entry points for the optional traffic layers. No map or feed is loaded here."""
import json
from html import escape
from pathlib import Path

AREAS = dict(Twin='雙北市', Taipei='台北市', NewTaipei='新北市', Keelung='基隆市', Taoyuan='桃園市',
             Hsinchu='新竹市', HsinchuCounty='新竹縣', MiaoliCounty='苗栗縣', Taichung='台中市',
             ChanghuaCounty='彰化縣', NantouCounty='南投縣', YunlinCounty='雲林縣', Chiayi='嘉義市',
             ChiayiCounty='嘉義縣', Tainan='台南市', Kaohsiung='高雄市', PingtungCounty='屏東縣',
             YilanCounty='宜蘭縣', HualienCounty='花蓮縣', TaitungCounty='台東縣', PenghuCounty='澎湖縣',
             KinmenCounty='金門縣', LienchiangCounty='連江縣', InterCity='公路客運（全台）')

LINKS = '<a href="/live/bus/">公車即時位置</a> · <a href="/live/freeway/">國道路況</a>'


def options(values):
    return ''.join(f'<option value="{escape(k)}">{escape(v)}</option>' for k, v in values.items())


def guide(root, site, brand, bus):
    layer = 'bus' if bus else 'freeway'
    path = f'/live/{layer}/'
    url = site + path
    if bus:
        name = '公車即時位置查詢'
        title = name + '｜雙北、各縣市公車與公路客運地圖'
        desc = '選擇縣市、輸入公車路線，查看車輛最近一次定位、行駛方向與回報時間。也可以切換公路客運，和臺鐵、高鐵、捷運一起看。'
        note = '公車位置以最近一次定位為準，未提供到站倒數。'
        label, hint = '公車路線', '例如 652、紅5、忠孝幹線'
        fields = f'<label>營運地區<select name="area">{options(AREAS)}</select></label>'
        routes = json.loads((Path(root)/'live/bus-routes.json').read_text())
        examples = {r[0]:r for region in routes.values() for r in region.values() if r[0] in ('652','紅5','忠孝幹線','藍38','858','639')}
        links = ''.join(f'<button name="pick" value="{escape(line)}"><strong>{escape(line)}</strong>'
                        f'<span>{escape(a)} <i>往返</i> {escape(b)}</span></button>'
                        for line,a,b in sorted(examples.values()))
        intro = '雙北公車路線'
        direction = '選一條路線看目前回報位置的公車。兩端站名用來辨認方向，實際停靠站依營運單位公告。'
        details = """<h2>怎麼找到要搭的那一班？</h2>
<p>同一路線常有兩個方向。以紅5為例，在劍潭要上山就找往陽明山的車。點選一輛公車，核對行駛方向、車牌和定位時間。地圖縮得比較小時，數字代表附近有幾輛公車，點一下就能放大。</p>
<h2>找不到公車時</h2><p>先清除路線名稱，確認有沒有選對營運地區。跨縣市的班車也可以改選「公路客運」。車輛超過三分鐘沒有定位就會隱藏，地圖上沒有車不代表已經收班。</p>
<p>雙北資料來自<a href="https://data.taipei/">臺北市資料大平臺</a>與新北市公車動態系統，其他縣市及公路客運來自<a href="https://tdx.transportdata.tw/">交通部 TDX</a>。各地區回報範圍和頻率不同。</p>"""
    else:
        name = '高速公路即時路況'
        title = name + '｜國道車速、行車方向與交流道查詢'
        desc = '選國道、方向或輸入交流道，查看路段平均車速與壅塞程度。查國道 1 號、3 號或 5 號等路線，也能比較相鄰路段的車流。'
        note = '路段顏色表示車流狀況，實際速限以現場標誌為準。'
        label, hint = '交流道或路段', '例如 汐止、頭城、竹北'
        roads = list(dict.fromkeys(v[0] for v in json.loads((Path(root)/'live/freeways.json').read_text()).values()))
        fields = f'<label>道路<select name="road"><option value="">全部道路</option>{options(dict(zip(roads,roads)))}</select></label>'
        fields += '<label>行車方向<select name="dir"><option value="">雙向</option><option value="NW">北上／西向</option><option value="SE">南下／東向</option></select></label>'
        intro = '常用國道路段'
        direction = '點選國道查看雙向車速。想只看單一方向，可以在圖層中再篩選。'
        links = ''.join(f'<button name="pick" value="國道{num}號"><strong>國道{num}號</strong><span>{area}</span></button>'
                        for num,area in [('1','基隆、汐止、五股'),('2','桃園機場、大園'),('3','南港、土城、三鶯'),('5','石碇、頭城、宜蘭'),('6','草屯、埔里'),('10','仁武、旗山')])
        details = """<h2>國道顏色怎麼看？</h2>
<p>綠色代表順暢。黃色和橘色代表車速開始下降，紅色與深紅色代表壅塞程度較高。點選線段可以核對起訖點、方向、公里時速與更新時間。</p>
<h2>從台北往宜蘭，該查哪一段？</h2>
<p>選「國道5號」和「南下／東向」，輸入「頭城」，就能比較坪林交控到頭城、頭城到宜蘭兩段的車速。回程換成「北上／西向」，同一條路的另一側可能完全不同。</p>
<p>路況來自<a href="https://tisvcloud.freeway.gov.tw/">交通部高速公路局</a>。超過五分鐘未更新的資料會隱藏。缺少對應地圖線條的路段仍可在清單查車速。</p>"""
    crumbs = [('台灣鐵道','/'),('列車即時動態','/live/'),(name,path)]
    image = f'{site}/og/live-{layer}.jpg'
    ld = {'@context':'https://schema.org','@graph':[
        {'@type':'WebPage','url':url,'name':title,'description':desc,'inLanguage':'zh-Hant',
         'image':image,'isPartOf':{'@id':site+'/#website'}},
        {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':s,'item':site+u}
                                                    for i,(s,u) in enumerate(crumbs)]}]}
    body = f'''<!doctype html>
<html lang="zh-Hant"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">
<meta property="og:site_name" content="台灣鐵道"><meta property="og:type" content="website">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:locale" content="zh_TW"><meta property="og:url" content="{url}">
<meta property="og:image" content="{image}"><meta property="og:image:alt" content="{name}地圖操作示意">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{image}">
<link rel="icon" href="/icons/icon.svg"><link rel="stylesheet" href="/css/traffic-guide.css?v=2027010413">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script>
</head><body class="{layer}">
<header><a href="/"><img src="/icons/icon.svg" alt="" width="32" height="32">台灣鐵道</a><a href="/live/">列車即時地圖</a></header>
<main>
<section class="hero"><div><nav><a href="/live/">列車即時動態</a> / 交通圖層</nav><h1>{name}</h1><p>{desc}</p>
<form role="search" method="get" action="/live/">
<input type="hidden" name="layer" value="{layer}">
{fields}<label class="query">{label}<input type="search" maxlength="50" autocomplete="off" name="find" placeholder="{hint}"></label>
<button type="submit">在地圖上查看</button></form><small>{note}</small></div>
<figure><img src="/og/live-{layer}.jpg" width="1280" height="720" alt="{name}地圖操作示意"><figcaption>操作畫面擷取，請開啟地圖查看最新資料。</figcaption></figure></section>
<section><h2>{intro}</h2><p>{direction}</p><form class="shortcuts" action="/live/" method="get">
<input type="hidden" name="layer" value="{layer}">{links}</form></section>
<article>{details}</article></main>
<footer><a href="/live/">列車即時動態</a>{LINKS.replace(" · ","")}<a href="/metro/">捷運導覽</a>{brand('live')}</footer>
</body></html>
'''
    target = Path(root)/path.strip('/')/'index.html'
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(body)
    return path
