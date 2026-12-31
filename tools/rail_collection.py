"""列車實景圖鑑與鐵道史展覽。圖說及資料來源隨靜態頁面一起輸出。"""
from pathlib import Path
from html import escape as esc
import re
import json
from rail_pages import page

SOURCES=json.loads(Path(__file__).with_name('data').joinpath('rail_sources.json').read_text(encoding='utf-8'))
SYSTEMS={'tra':'臺鐵','thsr':'台灣高鐵','trtc':'台北捷運'}
# 依圖庫鍵對照，照片沿用地圖原本的來源與授權。
FLEET=[
 ('emu3000','tra','EMU3000','新自強號','城際電聯車',12,'#a23b27','鶯歌彎道上的白色車頭',
  '這是 2021 年 8 月在鶯歌站北側試運轉的 EMU3000。順著彎道看，深色駕駛窗包住白色車頭，兩側車窗連成長帶。這張照片拍在正式營運前，塗裝與後來上線的列車略有不同。',
  '同樣跑長途，為什麼列車有長有短？','EMU3000 一列有 12 輛，比 8 輛一組的太魯閣和普悠瑪多了 4 輛。這讓同一班次能提供更多座位，旅客在月台上也得留意自己的車廂停在哪一端。列車在 2021 年底投入服務，另設騰雲座艙。',
  '把這列試運轉的 EMU3000 和普悠瑪放在一起看。兩列車都是白色車身，普悠瑪的車頭多了一道寬紅弧。','emu emu2','puyuma'),
 ('700t','thsr','700T','台灣高鐵','高速電聯車',12,'#bc5016','橘色腰帶和長長的鼻尖',
  '看車窗下方那條橘帶，一路往前接到低低的鼻尖。700T 的駕駛窗在鼻尖後上方，從月台側面最容易看清車頭的長度。',
  '進出隧道時，車頭在做什麼？','列車高速進入隧道，前方的空氣受到擠壓。由細到寬的車頭能讓空氣逐步往兩側流動。700T 的最高營運速度為每小時 300 公里，一列有 12 節車廂。',
  '700T 和 N700ST 都是 12 輛一列。看看車側的橘色線條，哪一款的橘線一路延伸到鼻尖？','hs seats start','n700st'),
 ('puyuma','tra','TEMU2000','普悠瑪號','傾斜式電聯車',8,'#b22336','白底上一道寬紅弧',
  '先看車頭。普悠瑪用大面積的紅色包住前端，再把弧線帶回白色車身。這道弧和太魯閣的橘色線條，是兩款車最容易辨認的差別。',
  '車體為什麼會傾斜？','在彎道上，讓車體往彎道內側傾斜，可以減輕乘客感受到的側向力。這一列的 8 輛車中有 4 輛動力車，另外 4 輛沒有牽引馬達。列車的推進工作由多輛車一起分擔。',
  '找一張從側面拍的照片，沿著紅色圖案往後看，再試著找出每一節車的接縫。','puy','taroko'),
 ('taroko','tra','TEMU1000','太魯閣號','傾斜式電聯車',8,'#b45122','白色車頭上的橘色線條',
  '太魯閣號的白色車身配上深色窗帶和橘色線條。從正面看，留意駕駛窗下方的色帶如何繞向車側。',
  '一條多彎的路，怎麼坐得更舒服？','2007 年 5 月，臺鐵第一款傾斜式列車以太魯閣號的名字投入營運。輪對仍沿著鋼軌前進，轉向架上方的車體則可以向彎道內側傾斜。旅客坐在車內，感受到的是過彎時身體較少往外偏。',
  '和普悠瑪相同，太魯閣號也是 8 輛一列。分辨兩款車時，車頭的配色比數車廂更有用。','tar emu','puyuma'),
 ('emu900','tra','EMU900','通勤電聯車','通勤電聯車',10,'#267451','月台邊的一彎綠色微笑',
  '銀色車殼的前端是一大片黑色玻璃，綠色腰帶在車頭向上彎，像一個笑容。沿著月台看過去，車門有規律地排在車側。',
  '多停幾站，設計要跟著改嗎？','通勤列車一路有人上車、下車。寬敞的車門區讓人能先往車廂內移動，也讓要下車的人有路可走。EMU900 採用 10 輛編組，通勤尖峰時能一次接走更多乘客。',
  '試著把同樣長度的車側分成幾段，數一數通勤列車和城際列車各有幾個出入口。','e900 e900d','emu3000'),
 ('e1000','tra','E1000','推拉式自強號','電力機車推拉列車',0,'#ac5821','兩端都有一輛機車',
  '月台上先經過一輛橘色機車，中間是一長排有乘客窗的車廂，車尾又出現一輛機車。這就是大家常說的 PP 自強號。',
  '到了終點，誰來拉車？','臺鐵在 1996 年引進 E1000。推拉式列車把電力機車放在兩端，駕駛換到另一頭就能反向出發，省下把一輛機車從車頭移到車尾的過程。PP 來自英文 Push-Pull。',
  '仔細看機車側面的通風格柵。和後面客車一排排的玻璃窗相比，哪裡放機器、哪裡坐人，一眼就能分出來。','tar','chukuang'),
 ('dr3100','tra','DR3100','柴油自強號','柴油聯車',3,'#8c5121','車頂上少了一支集電弓',
  '看著橘色車頭往上找，這列車不必升起集電弓。它帶著自己的柴油引擎，在沒有架空電車線的地方也能前進。',
  '三輛車如何分工？','DR3100 的基本單位是三輛。兩端是帶駕駛室的動力車，中間的電源車負責車廂裡的照明和空調。需要更多座位時，可以把幾組接起來行駛。這種編組曾讓自強號跑進還沒電氣化的路段。',
  '遇上兩組連掛，列車中間也會看到相對的駕駛室。圖中的三輛代表一個基本單位。','diesel','e1000'),
 ('chukuang','tra','莒光號','機車牽引客車','對號客車列車',0,'#a54d17','在一排大窗裡看風景',
  '一格一格的大車窗，橘色塗裝，再往前看還有一輛機車。莒光號是列車的服務名稱，長年來有不同型式的客車與機車搭配。',
  '1970 年的旅客，為什麼記得這扇窗？','第一代莒光號在 1970 年登場，車廂有冷氣、寬大的密閉窗和能調整的座椅。把窗關起來，乘客可以在涼爽的車廂裡看田野和聚落一格一格退到身後。',
  '分開觀察車頭和客車。照片只是一種搭配，車頭的機車型號不等於後面整列車的名稱。','ck','e1000'),
 ('val256','trtc','VAL256','文湖線馬特拉','中運量捷運電聯車',4,'#936137','高架彎道上的短車廂',
  '文湖線上，一列車從大樓之間轉進車站。馬特拉列車的車廂短，四節組成一列。月台長度和高運量捷運站也不一樣。',
  '坐在車頭能看見什麼？','文湖線採自動駕駛。站在前方的車窗邊，乘客能直接看見導軌和前面的彎道。列車由兩對車廂組成，每對各有兩節，與六節一列的高運量列車差異很明顯。',
  '看完馬特拉，再去比較高運量車輛的頭尾。相同的是車頭都有窗，窗後的空間卻有不同用途。','val matra capacity','c381'),
 ('c371','trtc','C371','高運量捷運列車','高運量捷運電聯車',6,'#265b9d','銀色車廂與藍色腰帶',
  '一排銀色車門，藍色橫帶沿車窗下方延伸。看起來很熟悉的台北捷運，車頭和車側其實有好幾個世代。',
  '六節列車怎麼組在一起？','台北捷運高運量列車常以三輛為一組，兩組合成一列。從月台中段看，第三節和第四節相接的地方正好就在兩組車的交界。',
  '搭車時記下車廂編號，再對照車頭燈和窗框的輪廓。只看腰帶顏色很難分辨 C371 和 C381。','metro capacity','c381'),
 ('c381','trtc','C381','高運量捷運列車','高運量捷運電聯車',6,'#285a79','先找車頭的深色窗框',
  '高運量列車進站，先看駕駛窗，再看左右燈組的輪廓。把 C381 和 C371 的車頭並排，會比從車側的大面積銀色車身好認。',
  '車型和路線為什麼不能畫上等號？','路線顏色用來辨認行駛方向和轉乘站，車型編號則用來辨認車輛設計。C381 和 C371 都屬高運量列車，採六輛編組。要辨認遇到的車，還得回到實車上的編號與外觀。',
  '把車頭照片放大，看看深色窗框在兩側收尾的位置，再比較另一款車的燈具。','metro capacity','c371'),
 ('n700st','thsr','N700ST','台灣高鐵','高速電聯車',12,'#b94d15','橘線和黑線在哪裡交會？',
  '沿著車窗下方的兩條色帶往車頭看。橘線和黑線在車門下方交錯，前方留出一整片白色。再往前，扁平的車鼻兩側各有一組車燈。',
  '坐進標準車廂，抬頭會看到什麼？','先看座位上方的雙層行李架，再看車廂端部的彩色資訊螢幕。接近車站時，車內燈光也會提醒乘客準備下車。灰色和青色的座椅旁設有充電插座。',
  'N700ST 以日本 N700S 為基礎，採 12 輛編組。列車已完成時速 300 公里的測試，台灣高鐵預計於 2027 年投入營運。想和 700T 比一比，先看橘線有沒有繞過鼻尖。','stDesign stDelivery stTest','700t'),
]
BY_KEY={r[0]:r for r in FLEET}
# Reuse the model shelf's exact simulator URLs, including stock aliases and
# metro intervals. A similar vehicle on the same line is not a match.
def drive_card(model,code):
    if not model:
        return ''
    key=model['key']
    if model['line']=='hualien':
        title='體驗花東線駕駛'
        art=f'/art/depot/{key}.webp?v=2026122911'
        width,height=352,184
    else:
        title={'t700':'試駕台灣高鐵','n700st':'試駕台灣高鐵',
               'c371':'試駕中和新蘆線','c381':'試駕淡水信義線'}[key]
        art=f'/art/models/{key}.webp'
        width,height=960,540
    return f'''<a class="fleet-drive" href="{esc(model['play'])}">
      <span><small>{code}</small><strong>{title}</strong></span>
      <img src="{art}" width="{width}" height="{height}" loading="lazy" alt=""></a>'''

def refs(keys):
    return ''.join(f'<a href="{esc(SOURCES[k][1])}" target="_blank" rel="noopener">{SOURCES[k][0]}</a>' for k in keys.split())

def photos(root):
    src=(Path(root)/'js/live-photos.js').read_text(encoding='utf-8')
    pairs=re.findall(r'^  "([a-z0-9]+)": (\{.+\}),?$',src,re.M)
    return {k:json.loads(d) for k,d in pairs}

def formation(k,n):
    return '3 輛一組' if k=='dr3100' else f'{n} 輛' if n else '兩端各一輛機車' if k=='e1000' else '依班次調整'

def img(key,photo,lazy=True):
    code,label=BY_KEY[key][2:4]
    load='loading="lazy"' if lazy else 'fetchpriority="high"'
    if photo.get('illustration'):
        return f'<img src="{photo["illustration"]}" alt="{code} 列車插畫" {load} style="object-position:80% center">'
    return f'<img src="{photo["src"]}" alt="{code} {label}實車" {load} style="object-position:50% {photo["y"]}%">'

def credit(p):
    if p.get('illustration'):
        return f'<span class="photo-credit">遊戲插畫 · SecTools.tw　<a href="{p["source"]}" target="_blank" rel="noopener">看高鐵官方實車照片</a></span>'
    license=p["cc"].replace('/',' ').upper()
    source=esc(p.get('commonsTitle',p['title']))
    return f'''<span class="photo-credit"><cite translate="no" data-original>{esc(p["title"])}</cite>
      攝影 <a href="{esc(p["source"])}" title="Wikimedia Commons · {source}" translate="no" data-original target="_blank" rel="noopener">{esc(p["author"])}</a>
      <span class="photo-terms"><a rel="license noopener" target="_blank" href="https://creativecommons.org/licenses/{p["cc"]}/">CC {license}</a><span>已縮放並轉為 WebP</span></span></span>'''

def card(key,p,lazy=True):
    k,sys,code,label,kind,n,col,title,*_=BY_KEY[key]
    return f'''<article class="vehicle" data-key="{k}" data-system="{sys}" style="--livery:{col}">
      <a href="/trains/{k}/"><div class="frame">{img(k,p,lazy)}<span>{SYSTEMS[sys]}</span></div>
      <h3>{code}<small>{label}</small></h3><p>{title}</p></a>
      {credit(p)}</article>'''

def compare(lookup):
    options=''.join(f'<option value="{k}">{r[2]}</option>' for k,r in BY_KEY.items())
    choices=''
    for i,k in enumerate(lookup):
        selected=options.replace(f'<option value="{k}"',f'<option selected value="{k}"')
        choices+=f'<label>{"左" if i==0 else "右"}側車種<select aria-label="第{i+1}款列車">{selected}</select></label>'
    return f'''<section id="compare"><div class="eyebrow">SIDE BY SIDE</div><h2>兩列車，放在一起看</h2><div class="choices">{choices}</div><div id="pair" aria-live="polite"></div><button type="button" class="share-here" id="sendPair">分享比較結果</button></section>'''

def recognise():
    # Keep the direct links usable with the catalogue's existing comparison hashes.
    examples = [
        ('taroko','puyuma','普悠瑪和太魯閣都是八輛，怎麼認？',
         '沿著駕駛窗往下看。太魯閣號的白色車頭有橘色細帶，普悠瑪號的紅色弧線則占了大半個車頭。'),
        ('emu3000','e1000','同樣叫自強號，動力放在哪裡？',
         '先找有沒有獨立的機車。E1000 的兩端各有一輛機車，中間才是客車。EMU3000 是電聯車，牽引設備分布在編組中。'),
        ('700t','n700st','台灣高鐵兩代車頭，橘線在哪裡收尾？',
         '700T 的橘色腰帶一路繞到鼻尖。對照 N700ST 的遊戲插畫，兩條色帶在側門下方交會，前端留白。'),
    ]
    items=''.join(f'<div><h3>{question}</h3><p>{answer}</p><a href="#compare-{a}-{b}">{BY_KEY[a][2]} × {BY_KEY[b][2]}</a></div>'
                  for a,b,question,answer in examples)
    return f'<section id="spotting" class="spotting"><h2>月台上，先看哪裡？</h2><div>{items}</div></section>'


# The links describe present-day simulator views, not reconstructed historic runs.
EXHIBIT_STOPS = {
    '1980': ('山壁之間的海有多近？在今天的北迴線模擬場景，從和平開往崇德，過和仁後留意左窗。大清水與小清水兩座溪橋，讓海面在兩段隧道之間露出來。',
             '/pingxi/?trip=northChongde', '看清水斷崖的兩座溪橋'),
    '1991': ('完工和通車隔了一年，電氣化又是更晚的事。翻到 2020 年的路網圖，看看同一段鐵路為什麼會被標亮兩次。',
             '#map-2020', '對照 2020 年電氣化路網'),
    '2014': ('沿著今天的木瓜溪橋找答案。試駕花蓮到豐田，從駕駛窗上緣找出一條跟著軌道轉彎的電車線，再回到 2014 年的地圖看看它通到哪裡。',
             '/hualien/?extended=1', '沿著電車線開到豐田'),
    '2020': ('把地圖上的橘線放回海岸。從金崙往太麻里開，右窗可以看見太平洋，駕駛席正前方則能看到沿線的電車線支柱。',
             '/pingxi/?trip=south', '試駕南迴線金崙到太麻里'),
}


def collection(root,site,brand):
    # model_stock resolves its guide URLs against BY_KEY at import time.
    from model_stock import stock
    playable={m['id']:m for m in stock('zh') if m['country']=='tw' and m['mapped']}
    pictures=photos(root)
    # Keep the simulator illustration out of the live train photo catalogue.
    pictures['n700st']={'illustration':'/art/n700st.webp','source':SOURCES['stDesign'][1]}
    assert set(BY_KEY)<=set(pictures)
    paths=[]
    cards=''.join(card(k,pictures[k],i>1) for i,k in enumerate(BY_KEY))
    filters=''.join(f'<button data-group="{k}" aria-pressed="false">{v}</button>' for k,v in SYSTEMS.items())
    templates=''
    for k,row in BY_KEY.items():
        system,code,label,kind,n=row[1:6]
        display = SYSTEMS[system] if SYSTEMS[system]==label else f'{SYSTEMS[system]} · {label}'
        templates+=f'''<template id="spec-{k}"><div><a href="/trains/{k}/">{img(k,pictures[k])}<b>{code}</b></a>
        <div>{display}</div><div>{kind}</div><div>{formation(k,n)}</div><div>{row[7]}</div>{credit(pictures[k])}</div></template>'''
    body=f'''<section class="collection-top"><div><div class="eyebrow">ROLLING STOCK　/　01—{len(BY_KEY)}</div>
      <h1>台灣列車圖鑑</h1><p>從一張車頭照，認出你搭的那班車。</p>
      <div style="display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap"><a href="/trains/models/" class="ink-btn">列車模型館</a>
      <a href="#spotting">看車頭認車型</a><a href="#compare">比較兩款列車</a></div></div>
      <figure><a href="/trains/700t/">{img('700t',pictures['700t'],False)}<span>700T　台灣高鐵</span></a><figcaption>{credit(pictures['700t'])}</figcaption></figure>
    </section>
    <section id="fleet"><h2>列車檔案</h2><div class="filters"><div role="group" aria-label="篩選營運單位"><button data-group="all" aria-pressed="true">全部</button>{filters}</div>
      <input type="search" id="filter" aria-label="搜尋列車" placeholder="車型、暱稱或車種"></div>
      <p id="total" role="status"></p><div class="catalog">{cards}</div></section>
    {recognise()}
    {compare(['emu3000','700t'])}{templates}
    <a class="exhibit" href="/museum/">鐵道歷史館　從第一段鐵路，看見環島路網</a>'''
    schema={'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i,'name':r[2]+' '+r[3],'url':site+'/trains/'+r[0]+'/'} for i,r in enumerate(FLEET,1)]}
    paths.append(page(root,site,brand,'/trains/','台灣列車圖鑑','台灣列車圖鑑｜台鐵自強號、普悠瑪、太魯閣與高鐵 700T、N700ST 比較',
      '用照片與插畫辨認台鐵 EMU3000、普悠瑪、太魯閣、台灣高鐵 700T、N700ST 和北捷列車。並排比較車頭、動力方式與常見編組，認識不同世代的台灣列車。',body,'rail-fleet','/art/thsr.webp',schema))
    for index,row in enumerate(FLEET,1):
        k,sys,code,label,kind,n,col,title,intro,question,story,tip,keys,other=row
        desc=formation(k,n)
        sibling=BY_KEY[other][2]
        diagram=''
        if n:
            cars=''.join('<span></span>' for _ in range(n))
            diagram=f'<div class="cars" aria-hidden="true">{cars}</div>'
        elif k=='e1000':
            diagram='<div class="cars locos" aria-hidden="true"><span></span><em>中間客車</em><span></span></div>'
        route='/live/#taipei' if sys=='trtc' else '/live/thsr/taipei/' if sys=='thsr' else '/live/tra/taipei/'
        action='看台北捷運地圖' if sys=='trtc' else '查台北站班次'
        art=pictures[k].get('illustration')
        # Shared previews can be detached from the on-page credit. Use our illustrations.
        image=art or '/art/'+{'tra':'hualien','thsr':'thsr','trtc':'tamsui'}[sys]+'.webp'
        media='插畫' if art else '照片'
        note='實車照片供辨識參考，當日用車以現場為準。'
        if k=='n700st':
            note='遊戲的駕駛台參考 N700S 與台灣高鐵模擬機。儀表配置和加減速性能為推估。'
        # Avoid implying a scheduled N700ST service on the current departures board.
        live_link='' if k=='n700st' else f'<a href="{route}">{action}</a>'
        try_train=drive_card(playable.get(k),code)
        if k=='emu900':
            try_train+='<p>花東線取得 A 或 S 評價後，就能解鎖 EMU900。</p>'
        body=f'''<article class="record" style="--livery:{col}">
          <a class="crumb" href="/trains/">列車圖鑑</a>　/　{SYSTEMS[sys]}
          <div class="spec-title"><h1>{code}<small>{label}</small></h1><span>NO. {index:02}</span></div>
          <figure class="real"><a href="{esc(art or pictures[k]['source'])}" aria-label="開啟{code}完整{media}">{img(k,pictures[k],False)}</a>
          <figcaption>{credit(pictures[k])}</figcaption></figure>
          <div class="sheet"><div class="story"><h2>{title}</h2><p>{intro}</p>
          <h2>{question}</h2><p>{story}</p><aside><b>認車筆記</b><p>{tip}</p></aside>
          <div class="refs"><h3>延伸閱讀</h3>{refs(keys)}</div></div>
          <aside class="specs">{try_train}<div class="eyebrow">TECHNICAL NOTES</div><h2>車輛小檔案</h2>
          <dl><div><dt>營運單位</dt><dd>{SYSTEMS[sys]}</dd></div><div><dt>車種</dt><dd>{kind}</dd></div><div><dt>編組</dt><dd>{desc}</dd></div></dl>{diagram}
          <a class="ink-btn" href="/trains/#compare-{k}-{other}">與 {sibling} 比較</a>{live_link}
          <p>{note}</p></aside></div>
          <div class="next"><a href="/trains/">回到圖鑑</a><a href="/trains/{other}/">接著看　{sibling}</a></div>
        </article>'''
        heading=f'{code} {label}｜{SYSTEMS[sys]}實車照片、編組與辨識重點'
        description=f'{SYSTEMS[sys]} {code} {label}的實車圖鑑。{intro}了解{kind}的特色，對照 {sibling} 的車頭與編組。'
        if sys=='thsr':
            heading=f'台灣高鐵 {code}｜車頭設計、12 輛編組與模擬試駕'
            description=f'{intro}對照 {sibling} 的車頭與編組，在台灣高鐵模擬器試駕 {code}，從南港開到左營。'
        elif k in playable:
            if sys=='trtc':
                section='南勢角到迴龍' if k=='c371' else '北投到淡水'
                description+=f'在台北捷運模擬器試駕 {code}，從{section}。'
            elif k=='emu900':
                description+='在花東線模擬駕駛取得 A 或 S 評價，解鎖 EMU900。'
            else:
                description+=f'在花東線模擬器試駕 {code}，從花蓮開到壽豐。'
        paths.append(page(root,site,brand,f'/trains/{k}/',code+' '+label,heading,description,body,'rail-fleet',image))
    return paths

# 年份、標題、內文、對應列車或展覽、資料來源。
CHAPTERS=[
('1887','從基隆港到臺北城',
 '如果要把一批貨從基隆港送進臺北城，你會選哪條路？清代臺灣巡撫劉銘傳著手興建鐵路，1887 年臺北與基隆之間開工，1891 年通車。到 1893 年，鐵軌已從基隆一路接到新竹。乘火車往西走，第一次有了這麼長一段連續的路。','','qing lines'),
('1908','一張車票，走完西部縱貫線',
 '日治時期，鐵道部改築北部舊線，再從南北兩端鋪設縱貫鐵路。1908 年，基隆和高雄之間的鐵軌終於連上。沿途的車站既接送旅客，也讓貨物能在內陸城鎮與港口之間轉運。','','lines'),
('1922','為什麼竹南往南有兩條路？',
 '原有的山線走苗栗、臺中，部分路段坡度陡，重載列車爬坡格外費力。1922 年，坡度較和緩的海線通車，從竹南沿海岸南下，最後也通往彰化。今天買票看到「經山線」和「經海線」，讀到的就是這段工程史。','','coast coastWhy'),
('1935','列車也有自己的工場',
 '一輛車跑過千百公里，輪軸、機件和車體都得有人照料。1935 年啟用的臺北鐵道工場，就是後來的臺北機廠。想像一輛車拆開後，零件分頭檢修，再一起回到軌道上。旅客不常看到的這一段工作，支撐著每天的班次。','','factory'),
('1948','車票上出現了「臺灣鐵路管理局」',
 '戰後，1945 年成立的臺灣鐵路管理委員會接手鐵路事務。1948 年改制為臺灣鐵路管理局。這個名稱陪伴幾代人，一直到 2024 年公司成立。家裡若留有舊車票，翻過來看看是哪個單位發行的。','','corp'),
('1966','銀白色光華號，北高不到五小時',
 '列車要跑得快，先得解決動力從哪裡來。1966 年登場的光華號使用 DR2700 柴油客車，自帶引擎，臺北到高雄最快只要 4 小時 40 分鐘。後來，柴聯車也讓自強號能駛進還沒有電車線的東部和南部。','dr3100','limited diesel'),
('1970','車窗關了，風景卻更寬了',
 '1970 年登場的莒光號，把冷氣、能調整的絨布座椅和寬大的密閉車窗放進同一節客車。若要找一個地方想像當年的長途旅行，試著從一個靠窗座位開始。車外是島嶼的風景，車內則有一顆呼叫服務人員的按鈴。','chukuang','ck'),
('1979','基隆到高雄，電車線接通',
 '1978 年，英國製的 EMU100 以自強號之名開始載客。隔年西部幹線全線電氣化，電力由變電設備送進架空線，再經車頂的集電弓進入列車。沿著今天的西部幹線看，那一排排架線的支柱就是這種改變留下的風景。','','limited archive'),
('1980','鑿穿山海之間的北迴線',
 '在地圖上，蘇澳與花蓮很近，實際上卻隔著山壁和海。1980 年，北迴線從蘇澳新站接到花蓮，北部和東部鐵路有了直接相連的通道。這一段路穿過許多隧道，車窗一亮，太平洋又回到眼前。','','east'),
('1991','環島鐵路，最後一段接上了',
 '從枋寮向南，再向東穿過中央山脈，列車抵達臺東，接上花東線。南迴線在 1991 年完工，1992 年正式通車。到這時，西部、北迴、花東和南迴的鋼軌，終於能在台灣本島繞成一圈。','','east south'),
('1996','到站後，換個方向就能走',
 'E1000 推拉式列車兩端各有一輛電力機車。火車進入終點站後，司機員換到另一端的駕駛室，就能帶著原來的客車反向出發。觀察自強號的尾端，開始和看車頭一樣有趣。','e1000','tar'),
('2007','西部有高鐵，東部有傾斜式列車',
 '1 月，台灣高鐵在板橋與左營之間試營運，3 月向北延伸到臺北。5 月，臺鐵的太魯閣號開始載客。前者在專用的高速鐵路上行駛，後者用會傾斜的車體，改善旅客在既有彎道路線上的乘坐感受。','700t','start tar'),
('2014','電車沿花東縱谷向南',
 '花蓮到臺東之間的鐵路完成電氣化，普悠瑪號也能一路駛到臺東。想一想，列車早已能經由南迴線環島，為什麼電聯車還不能繞一圈？答案藏在軌道上方，那時仍有一段沒有電車線。','puyuma','eastpower'),
('2020','補上最後一段電車線',
 '12 月 20 日，南迴鐵路電氣化通車。從 1991 年鋼軌接通到全島幹線都有電力，前後相隔近三十年。現在，電聯車也能沿著環島幹線走完全程。','','loop'),
('2024','新的公司，熟悉的臺鐵',
 '2024 年 1 月 1 日，臺灣鐵路管理局轉型為國營臺灣鐵路股份有限公司。回到今天的月台，銀綠色的通勤電聯車進站，另一側是白色的新自強號。從基隆港旁那段鐵路開始的故事，還在下一張車票上繼續。','emu3000','corp e900d emu2'),
]

def historic_map():
    # 路段示意，不作當年營運範圍或地理比例的推定。
    changes=[
      ('1893','北部第一段幹線','基隆經臺北到新竹，港口和城鎮第一次由長程鐵路相連。','M283 31 229 45 162 89'),
      ('1908','縱貫線通車','從新竹繼續南下，經山線到彰化，再通往高雄。','M162 89 146 121 157 155 131 196 92 215 68 255 58 302 73 341'),
      ('1922','沿海多了一個選擇','海線由竹南沿西岸南下，和山線在彰化一帶會合。','M146 121 113 143 92 188 92 215'),
      ('1980','北迴線接上花蓮','新通車的北迴線穿過蘇澳與花蓮之間的山地。細線標示相接的既有幹線。','M285 109 276 158 248 192'),
      ('1991','南迴線完工','枋寮到臺東之間，補上環島鐵路最後一段。隔年正式通車。','M110 393 135 399 165 372 181 334'),
      ('2014','花東鐵路電氣化','花蓮往南到臺東的路段架起電車線，東部幹線開始有電聯車直達。','M248 192 225 240 218 278 181 334'),
      ('2020','環島幹線完成電氣化','南迴線完成電氣化，電聯車也可以沿著幹線繞島一周。','M110 393 135 399 165 372 181 334'),
    ]
    rails=''.join(f'<path data-step="{i}" d="{d}"/>' for i,(*_,d) in enumerate(changes))
    labels=''
    for x,y,side,name,s in [(283,31,1,'基隆',0),(229,45,-1,'臺北',0),(162,89,-1,'新竹',0),(146,121,-1,'竹南',1),(131,196,1,'臺中',1),(92,215,-1,'彰化',1),(73,341,-1,'高雄',1),(285,109,1,'蘇澳新',3),(248,192,1,'花蓮',3),(110,393,-1,'枋寮',4),(181,334,1,'臺東',3)]:
        labels+=f'<g data-stop="{s}"><circle cx="{x}" cy="{y}" r="5"/><text x="{x+12*side}" y="{y+5}" text-anchor="{"start" if side==1 else "end"}">{name}</text></g>'
    choices=''.join(f'<option value="{i}">{y}　{title}</option>' for i,(y,title,_,_) in enumerate(changes))
    captions=''.join(f'<div data-caption="{i}" id="map-{y}"><span>{y}</span><h3>{title}</h3><p>{intro}</p></div>' for i,(y,title,intro,_) in enumerate(changes))
    return f'''<section class="map-exhibit" aria-label="互動路網示意圖">
    <svg id="island" viewBox="0 0 360 480" aria-labelledby="mapname" role="img">
      <title id="mapname">台灣主要幹線建設示意圖</title>
      <path class="land" d="M23 304 37 261 44 210 75 171 92 127 121 94 136 60 193 30 216 23 238 8 260 22 305 29 327 48 305 68 303 96 311 114 294 142 271 209 248 250 225 292 205 325 154 390 148 431 131 463 119 429 106 409 86 387 62 363 42 346Z"/>
      <path class="spine" d="M130 387 146 296 128 251 186 193 183 146 243 73 291 49 247 158 197 277Z"/>
      <g class="routes">
       <path data-connect="3" d="M229 45 245 61 285 79 285 109M248 192 225 240 218 278 181 334"/>
       <path data-connect="4" d="M73 341 101 356 110 393"/>
       {rails}
      </g>{labels}
    </svg>
    <div class="control"><div class="eyebrow">INTERACTIVE MAP</div><h2>鐵路怎麼繞成一圈？</h2>
    <div id="mapText" aria-live="polite">{captions}</div>
    <div class="step"><button id="prevEra" aria-label="上一個年代">上一步</button><select id="era" aria-label="選擇路網年代">{choices}</select><button id="nextEra" aria-label="下一個年代">下一步</button></div>
    <p class="fine">橘線標出本期路段。圖上僅選錄主要工程，線形與站距經簡化。</p><button class="share-here" type="button" id="sendEra">分享這個年代</button></div>
    </section>'''

def museum(root,site,brand):
    eras=[(0,'起點與縱貫線'),(4,'動力的變化'),(8,'環島鐵路'),(11,'高速與電氣化')]
    jumps=''.join(f'<a href="#year-{CHAPTERS[i][0]}">{CHAPTERS[i][0]}　{name}</a>' for i,name in eras)
    stories=''
    for i,(year,title,story,key,sources) in enumerate(CHAPTERS):
        link=f'<a href="/trains/{key}/">看實車　{BY_KEY[key][2]} {BY_KEY[key][3]}</a>' if key else ''
        if year=='1966':
            link=('<a href="https://www.railway.gov.tw/tra-tip-web/tip/file/0f536c54-affe-4aa6-b13c-f3b764a18356#page=8">臺鐵史料　DR2700 光華號（PDF）</a>'
                  '<a href="/trains/dr3100/">後來的柴聯車　DR3100 自強號</a>')
        if year=='2007': link+='<a href="/trains/taroko/">看實車　太魯閣號</a>'
        if year=='1935': link+='<a href="https://www.nrm.gov.tw/" rel="noopener">走訪國家鐵道博物館</a>'
        tour=''
        if year in EXHIBIT_STOPS:
            note,href,action=EXHIBIT_STOPS[year]
            tour=f'<p>{note}</p>'
            link+=f'<a href="{href}">{action}</a>'
            if year=='2014':
                link+='<a href="#map-2014">2014 年路網圖</a>'
        stories+=f'''<article id="year-{year}"><div class="year"><a href="#year-{year}">{year}</a></div>
          <div class="label"><h3>{title}</h3><p>{story}</p>{tour}
          <div class="related">{link}</div><details><summary>史料出處</summary>{refs(sources)}</details></div>
          </article>'''
    body=f'''<section class="poster"><div><div class="eyebrow">TAIWAN　/　1887 — 2024</div>
      <h1>台灣鐵道<br>歷史館</h1><p>臺鐵線上展　・　從基隆到環島</p>
      <a class="ticket" href="#exhibition">進入展覽 <span>第 01 月台</span></a></div>
      <img src="/art/museum.svg" alt="蒸汽機車牽著客車經過拱橋，遠處是落日與山巒的原創示意插畫" width="1000" height="490">
      </section>
      <div id="exhibition"><h2>一座島，兩次環島</h2><p>第一次，鋼軌接通。第二次，頭頂的電車線也接通了。兩件事之間，隔了將近三十年。</p></div>
      {historic_map()}
      <section class="stories"><div class="eyebrow">PERMANENT EXHIBITION　/　01</div><h2>臺鐵的十五個時刻</h2>
      <nav aria-label="跳到展覽年代">{jumps}</nav>
      {stories}</section>
      <section class="finish"><h2>下一站，回到月台</h2><p>在車頭找出不同年代的設計，或在即時地圖上沿著今天的鐵路走一趟。</p>
      <div><a href="/trains/">列車圖鑑</a><a href="/live/">即時地圖</a><a href="#exhibition">回到展覽起點</a></div></section>'''
    return page(root,site,brand,'/museum/','鐵道歷史館','台灣鐵道歷史館｜1887 年到臺鐵公司化，從基隆到環島',
        '台鐵何時能環島？從 1887 年開工、北迴與南迴線通車到 2020 年環島電氣化，沿著互動路網看十五段鐵道史，再到模擬器看清水斷崖和花東縱谷。',body,'rail-museum','/art/hualien.webp')
