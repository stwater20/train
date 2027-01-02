"""Three-language, independently indexable illustrated guides to special services."""
from html import escape
from pathlib import Path

from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand
import bento_photos as photos
from bento_rides import VERSION as BENTO_REV
from bento_seo import breadcrumbs

REV = '2026123006'
GUIDE_REV = '2027010206'


def page(lang, site, key):
    index = list(LANG).index(lang)
    def t(*items):
        return items[index]

    def url(path):
        return escape(local(lang, path))

    path = f'/{key}/'
    canon = site+local(lang,path)
    meal = key=='bento'
    rev = GUIDE_REV if meal else REV
    title = t('鐵路便當圖鑑｜台鐵便當與日本駅弁的價格、車站與買法','Taiwan railway bento and Japanese ekiben | Prices and stations','台湾と日本の駅弁図鑑｜価格・販売駅・買い方') if meal else t('零號列車｜無盡模式與萬倍超頻攻略','Train Zero | Endless mode and the last train','零号列車｜エンドレス運転と最終列車への道')
    desc = t('帶 NT$100 能買哪一款台鐵便當？東京站的炸雞便當和深川飯差多少？按預算挑菜單，查門市與取餐方式，再到小遊戲自己配一盒。',
             'Compare Taiwan Railway lunch boxes and Japanese ekiben by budget. Find station shops, plan pickup, try a train route or make a virtual bento.',
             '台湾で100元、東京駅で1,000円なら何が買える？予算別に駅弁を探し、売り場や受け取り方を確認。好きなおかずで駅弁作りも楽しめます。') if meal else t('搭上零號列車，從花東線突破音速，解鎖七種倍率、隱藏空域與萬倍電影片尾。在無盡模式保留速度繞行，隨時結算並分享里程。','Drive Train Zero through the sound barrier. Explore seven speed settings, hidden encounters, the final credits and endless laps.','零号列車で音速を超えよう。7段階の倍率、空の隠しイベント、終幕の解放条件とエンドレス運転をゲーム画面で紹介。')
    image = f'/art/guide/{key}.webp'
    schema = {'@type':'CollectionPage' if meal else 'WebPage','image':site+image,'name':title,'url':canon,'description':desc,'inLanguage':LANG[lang]}
    if meal:
        from bento_menu import MENU
        schema['mainEntity'] = {'@type':'ItemList','numberOfItems':len(MENU),'itemListElement':[
            {'@type':'ListItem', 'position':i, 'name':t(*m['name']), 'url':canon+'#'+m['id']}
            for i,m in enumerate(MENU,1)]}
    data = compact({'@context':'https://schema.org','@graph':[schema]})
    inner = bento(t,url) if meal else zero(t,url)
    other = '/zero/' if meal else '/bento/'
    label = t('零號列車','Train Zero','零号列車') if meal else t('鐵路便當','Railway bento','駅弁図鑑')
    return f'''<!doctype html>
<html lang="{LANG[lang]}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} | SecTools.tw</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canon}">{alternatives(site,path)}
<meta property="og:type" content="website"><meta property="og:title" content="{title}">
<meta property="og:url" content="{canon}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{site+image}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{site+image}">
<link rel="icon" href="/icons/icon.svg"><link rel="stylesheet" href="/css/locale.css?v=2026122101">
<link rel="stylesheet" href="/css/rail-stories.css?v={rev}">{photos.assets(BENTO_REV) if meal else ''}
<script defer src="/js/locale.js"></script><script defer src="/js/rail-stories.js?v={rev}"></script>
<script type="application/ld+json">{data}</script>{breadcrumbs(lang,site,path) if meal else ''}
</head><body class="{key}">
<header><a href="{url('/')}"><img width="36" height="36" alt="" src="/icons/icon.svg">{t('列車駕駛模擬器','Train Simulator','鉄道運転シミュレーター')}</a>{switch(lang,path)}</header>
<main>{inner}</main>
<footer><a href="{url('/')}">{t('回出發大廳','Back to lobby','ロビーに戻る')}</a><a id="other" href="{url(other)}">{label}</a><a href="{url('/about/')}">{t('遊戲介紹','Game guide','ゲーム紹介')}</a>
<a href="{url('/thanks/')}">{t('特別致謝','Thanks','謝辞')}</a>{brand('guide',lang)}</footer></body></html>
'''


def zero(t,url):
    departure=url('/hualien/?zero=1')
    endless=url('/hualien/?zero=1&endless=1')
    shots = [
        ('wave',t('音爆','Sonic boom','音速突破'),t('時速超過 1,234.8 公里，留意車窗外擴散的凝結雲。','Watch for a ring of vapour at 1,234.8 km/h.','時速1,234.8 kmを超えると、窓の外に白い輪が広がります。')),
        ('meteor',t('流星雨','Starfall','流星群'),t('流星在前方劃過，等到出站，票面會多一枚紀念章。','Meteors cross the windshield and leave a stamp on your ticket.','流星が窓を横切ると、記念券にスタンプが残ります。')),
        ('aurora',t('極光之夜','Northern lights','オーロラ'),t('遠方的天色漸暗，淡綠色的光幕在架空線上方起伏。','A green curtain ripples above the wires as the sky darkens.','空が暗くなり、架線の上で淡い緑の光が揺れます。')),
        ('jet',t('空域交會','Air crossing','空の回廊'),t('如果看見飛機從車窗前掠過，暫停或結算就能拿到另一趟旅行的登機證。','If a plane crosses your path, pause or finish to collect a boarding pass for another journey.','飛行機とすれ違ったら、一時停止かリザルトで次の旅の搭乗券を受け取れます。'))]
    gallery=''.join(f'<figure><img loading="lazy" src="/art/guide/{key}.webp" alt="{name}"><figcaption><b>{name}</b>{text}</figcaption></figure>' for key,name,text in shots)
    levels=[
        ('10 · 25 · 50',t('首班車','First ride','初乗務'),t('這三檔一開始就能開。選 ×50，跑完全線，下一趟就能開 ×100。','Start at any of these speeds. Complete a line at ×50 to open ×100.','最初はこの3段階。×50で完走すると×100が開放されます。')),
        ('100',t('極限突破','Limit break','限界突破'),t('把主控制器保持在 P5，達到極速並完賽，解鎖 ×500 和 ×1,000。','Hold P5 to reach top speed and finish. This opens ×500 and ×1,000.','P5を保ち、最高速度を出して完走すると×500と×1,000が開放されます。')),
        ('500 · 1,000',t('星際快車','Starbound','銀河急行'),t('高速區間會放慢景物流動。以 ×1,000 衝到極速並完賽，領取最終列車的車票。','The scenery slows for these speeds. Reach the limit at ×1,000 and finish to earn the last ticket.','景色がスローに変わります。×1,000で最高速度を出して完走し、最後の切符を手に入れましょう。')),
        ('10,000',t('最終列車','Last train','最終列車'),t('維持 P5 直達電影片尾。想多看一會兒夜空，出發前先勾選無盡模式。','Hold P5 through to the credits. For a longer night ride, choose Endless before leaving.','P5を保つとエンドロールへ。もっと星空を眺めたいなら、出発前にエンドレスを選択。'))]
    table=''.join(f'<li><em>×{num}</em><b>{name}</b><p>{txt}</p></li>' for num,name,txt in levels)
    return f'''<section class="universe">
<img class="cover" src="/art/guide/zero.webp" fetchpriority="high" alt="{t('夜班女列車長遞出零號車票，身後是雲海上的列車','A conductor offers a midnight ticket above the clouds','雲海の夜行列車の前で切符を差し出す車掌')}">
<i class="comet"></i><i class="beam"></i>
<div class="welcome"><button class="serial" id="stamp" aria-pressed="false">NO. 00 &nbsp; / &nbsp; NIGHT EXPRESS</button>
<h1>{t('零號列車','Train Zero','零号列車')}</h1>
<p>{t('「這張票沒有寫到站時間。你想開到哪裡？」','“There’s no arrival time on this ticket. How far do you want to go?”','「この切符には、到着時刻がないんです。どこまで走りましょうか？」')}</p>
<a class="buy" href="{departure}">{t('搭上零號列車','Board Train Zero','零号列車に乗る')}</a><a class="ghost" href="#how">{t('看玩法','How to drive','遊び方')}</a>
</div></section>
<section class="chapter" id="how"><div class="lead"><small>01 &nbsp; / &nbsp; P5</small>
<h2>{t('把控制器推到底','Full power','マスコンを全開に')}</h2>
<p>{t('先從花蓮出發。選好倍率，按「發車」，再點「超頻」或按空白鍵切到 P5。途中不必停站，想放慢腳步就再按一次，切回 N 檔滑行。','Start from Hualien. Choose a multiplier and depart. Tap Boost or press Space for P5. Skip every stop, then press again to coast in neutral.','花蓮から出発。倍率を選んで発車し、ブーストかスペースキーでP5へ。途中駅は通過。もう一度押すとNで惰行します。')}</p>
<p>{t('這是一趟遊戲裡的特別班次。只計零號成就，不影響正式成績或職級。','Only Train Zero badges count on this fictional service. Scores and career progress stay separate.','ゲーム限定の特別列車です。専用実績のみが対象で、通常の成績や職位には影響しません。')}</p></div>
<ol class="tiers">{table}</ol></section>
<section class="skybook"><small>02 &nbsp; / &nbsp; MACH 1</small><h2>{t('音速之後，看窗外','Beyond the sound barrier','音速を超えたら、窓の外へ')}</h2>
<p>{t('花東線遊戲實拍。每趟遇到的景色都可能不同，點選下方車票切換畫面。','In-game views from the Hualien Line. Choose a ticket below to preview an encounter.','花東線のゲーム画面です。下の切符を選ぶと、旅の途中に出会える景色を確認できます。')}</p>
<div class="windows">{gallery}</div><div class="choices"></div>
<p class="fine">© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · {t('可在發車前關閉特效，也支援系統減少動態設定。','Turn FX off before departure or use reduced motion on your device.','発車前に演出をオフにできます。端末の視差効果を減らす設定にも対応。')}</p></section>
<section class="forever"><div><small>03 &nbsp; / &nbsp; ∞</small><h2>{t('終點站，再出發','One more lap','終着駅からもう一周')}</h2>
<p>{t('開啟無盡模式，過了豐田就接回花蓮。車速和里程接著累積，至少跑完一圈才算完賽。想收班時按「暫停」再選「結束旅程」，就能分享紀念票。','In Endless, roll through Fengtian back to Hualien without losing speed or distance. Complete at least one lap to qualify. Pause, then choose Finish run to share your ticket.','エンドレスでは豊田を過ぎると花蓮へ。速度と累計距離を保ち、1周以上で完走扱いです。一時停止から「運転を終了」を選ぶと記念券をシェアできます。')}</p>
<a class="buy" href="{endless}">{t('開啟無盡模式','Try Endless','エンドレスへ')}</a></div></section>'''


def budgets(t, url, picks, tw, jp):
    """Use the same price limits as the two menu filters. Never count an unpriced dish."""
    def price_links(rows, path, unit, limits):
        links = []
        for limit in limits:
            count = sum(d['price'] is not None and d['price'] <= limit for d in rows)
            price = f'{unit}{limit:,}'
            cap = t(f'{price} 以內', f'Up to {price}', f'{price}以下')
            total = t(f'{count} 筆', f'{count} listings', f'{count}件')
            links.append(f'<a href="{url(path)}?price={limit}#dishes"><b>{cap}</b><span>{total} →</span></a>')
        return '<div class="caps">' + ''.join(links) + '</div>'

    selected = {m['id']:m for m in picks}
    pork, chicken, clams = (selected[k] for k in ('taipei-pork-chop','tokyo-chicken','tokyo-fukagawa'))
    price = 'NT$' + str(pork['price'])
    chicken_price, clam_price = (f"{dish['price']:,}" for dish in (chicken, clams))
    diff = clams['price'] - chicken['price']
    return f'''<details class="budgets">
<summary><b>{t('按預算找鐵路便當','Find a bento by budget','予算で駅弁を探す')}</b>
<span>{t('台幣、日圓分開查','NT$ and ¥','台湾元・日本円')}</span></summary>
<div class="budget-body" id="budget">
<section><h2>{t('台鐵便當多少錢？','Taiwan Railway prices','台湾鉄道弁当の価格')}</h2>
<p>{t(f'臺北分處的懷舊排骨菜飯標價 {price}，菜飯用蝦米和油蔥酥提香。想在出發前買一盒，先查車站門市，再核對供餐分處。',
      f'Taipei’s {price} pork chop bento comes with rice seasoned with dried shrimp and fried shallots. Check the station counter and which kitchen supplies it.',
      f'台北調製の懐旧排骨菜飯は{price}。干しエビと揚げエシャロットが香るごはんです。利用する駅の売り場と調製元を確かめましょう。')}</p>
{price_links(tw,'/taiwan-bento/menu/','NT$',(100,120,150))}
<div class="budget-links"><a href="{url('/taiwan-bento/menu/#prices')}">{t('比較六地菜單','Six kitchens','6か所のメニュー')}</a>
<a href="{url('/taiwan-bento/#shops')}">{t('找車站門市','Station shops','駅の売り場')}</a>
<a href="{url('/taiwan-bento/order/')}">{t('台鐵便當怎麼訂','How to order','注文方法')}</a></div></section>
<section><h2>{t('東京站的駅弁怎麼挑？','What to buy at Tokyo Station','東京駅で選ぶなら？')}</h2>
<p>{t(f'「駅弁屋 祭」的炸雞便當配番茄飯，售價 ¥{chicken_price}。用蛤蜊高湯煮飯的深川めし售價 ¥{clam_price}，兩款差 ¥{diff}。下方預算涵蓋全日本收錄品項。',
      f'At Ekibenya Matsuri, fried chicken with tomato rice costs ¥{chicken_price}. Fukagawa-meshi with clam rice is ¥{clam_price}, a difference of ¥{diff}. The budgets below cover all of Japan.',
      f'「駅弁屋 祭」で唐揚げとトマト風味のごはんが入ったチキン弁当は{chicken_price}円。あさりの旨みを楽しめる深川めしは{clam_price}円で、差額は{diff}円です。下の予算別一覧は全国が対象です。')}</p>
{price_links(jp,'/japan-bento/','¥',(1000,1500,2000))}
<div class="budget-links"><a href="{url('/japan-bento/guide/#prices')}">{t('比較六站價位','Six station guides','6駅の価格帯')}</a>
<a href="{url('/japan-bento/stations/')}">{t('按車站找駅弁','Browse by station','駅から探す')}</a>
<a href="{url('/japan-bento/guide/#buy')}">{t('取餐與預訂','Pickup and reservations','受取・予約')}</a></div></section></div>
<p class="fine">{t('按兩地完整菜單的標價累計，未標價品項不列入。同名便當可能分開計算，實際價格與供應請向店家確認。','Counts include all priced listings at or below each limit. Names can repeat across kitchens. Check current price and availability with the seller.','各金額以下の掲載件数です。価格不明の品は除き、同じ名前でも調製元ごとに数えます。価格と在庫は店頭でご確認ください。')}</p></details>'''


def bento(t,url):
    from bento_menu import MENU
    from jp_bento import DISHES as jp_dishes
    from tw_bento_dishes import DISHES as tw_dishes
    from tw_bento_stores import BRANCHES, STORES
    from urllib.parse import urlsplit, parse_qs, urlencode

    tags={'pork':('排骨','Pork chop','排骨'),'chicken':('雞肉','Chicken','鶏肉'),'fish':('海鮮','Seafood','魚介'),'veg':('蔬食','Vegetables','野菜'),'mix':('綜合','Assorted','詰め合わせ')}
    countries={'tw':('台灣','Taiwan','台湾'),'jp':('日本','Japan','日本')}
    assert len({m['id'] for m in MENU})==len(MENU)
    tags_select=''.join(f'<option value="{key}">{t(*label)}</option>' for key,label in tags.items())
    guides = [
        ('/taiwan-bento/menu/#dishes',t('台灣菜單','Taiwan menu','台湾の駅弁'),len(tw_dishes),t(' 筆',' entries',' 品')),
        ('/japan-bento/#dishes',t('日本駅弁','Japan menu','日本の駅弁'),len(jp_dishes),t(' 款',' bentos',' 品')),
        ('/taiwan-bento/#shops',t('台灣門市','Taiwan shops','台湾の売り場'),len(STORES),t(' 個取餐點',' locations',' か所')),
    ]
    directories=''.join(f'<a class="realdirectory" href="{url(path)}">{label}<span>{count}{unit}</span></a>' for path,label,count,unit in guides)
    more=''.join(f'<a href="{url(path)}">{label}</a>' for path,label,_,_ in guides)

    def contact(m):
        # Match by product URL. A Taiwan catering division is not a retail outlet.
        if m['region']=='jp':
            meal=next(d for d in jp_dishes if d['source']==m['url'])
            # Other bentos can mention this one in their descriptions (e.g. 深川めし).
            query=urlencode({'station':meal['station'][2],'kind':meal['kind'],'q':meal['name']})
            return '/japan-bento/?'+query+'#dishes',t('查看販售地點','Where to buy','売り場を見る')
        if m['id']=='fengshan-two-eels':
            store=next(i for i,s in enumerate(STORES,1) if s['name']=='鳳山便當體驗店')
            return f'/taiwan-bento/#store-{store}',t('鳳山門市資訊','Fengshan shop','鳳山店の情報')
        meal=next(d for d in tw_dishes if d['source']==m['url'])
        office=next(i for i,b in enumerate(BRANCHES,1) if b['station']==meal['branch'])
        return f'/taiwan-bento/order/#office-{office}',t('查供餐處電話','Kitchen contact','調製地の連絡先')

    rows=[]
    for n,m in enumerate(MENU,1):
        name,station,flavor,tip,ride,line=(escape(t(*m[field])) for field in ('name','station','flavor','tip','ride','line'))
        route=urlsplit(m['route'])
        trip=parse_qs(route.query).get('trip',[None])[0]
        art='taiwan/'+trip if trip else 'thumbs/'+route.path.strip('/')
        assert (Path(__file__).parents[1]/'art'/(art+'.webp')).is_file(),art
        region=m['region']
        price=('NT$' if region=='tw' else '¥')+f"{m['price']:,}"
        food=photos.guide_photo(m).figure(t)
        detail='' if trip else f' srcset="/art/{route.path.strip("/")}.webp 2x"'
        original=m['name'][2 if region=='jp' else 0]
        subtitle=f'<span lang="{"ja" if region=="jp" else "zh-Hant"}">{escape(original)}</span>' if original!=name else ''
        path,action=contact(m)
        # Index the actual line name, not incidental locations in the game story.
        words=escape('|'.join([*m['name'],*m['station'],*m['line'],*countries[region],*tags[m['tag']],t(*m['flavor']),price]))
        rows.append(f'''<article id="{m['id']}" data-region="{region}" data-tag="{m['tag']}" data-words="{words}" aria-labelledby="{m['id']}-title">
<div class="recipe"><div class="from"><span>{region.upper()} &nbsp;{n:02d}</span> {station}</div>
<div class="dish-title"><div><h2 id="{m['id']}-title">{name}</h2>{subtitle}</div><strong>{price}</strong></div>
{food}<p>{flavor}</p>
<p class="tip"><b>{t('小提醒','Tip','ひとこと')}</b>{tip}</p>
<div class="food-links"><a class="contact" href="{url(path)}">{action}</a>
<a class="source" target="_blank" rel="noopener noreferrer" href="{escape(m['url'])}">{t('看官方餐點資訊','Official menu','公式の詳細を見る')}</a></div></div>
<div class="pair"><a href="{url(m['route'])}"><img alt="" loading="lazy" src="/art/{art}.webp"{detail} width="240" height="148">
<span>{t('試開','Drive','運転する')} · {line}</span></a>
<p><b>{t('小車長選線','Conductor’s pick','車掌のおすすめ')}</b>{ride}</p></div></article>''')
    hello=t('挑一盒便當，我來配一段風景。','Pick a bento. I’ll find a view to go with it.','お弁当に合う車窓を選ぶよ。')
    return f'''<section class="table">
<img class="cover" src="/art/guide/bento.webp" width="1672" height="941" fetchpriority="high" alt="{t('車窗邊的排骨便當和日式燒賣便當插畫','Illustration of two railway lunches by a train window','車窓と排骨弁当、シウマイ弁当のイラスト')}">
<div class="plate"><small>TAIWAN &nbsp; × &nbsp; JAPAN</small>
<h1>{t('鐵路便當圖鑑','Railway bento','日台の駅弁図鑑')}</h1>
<p>{t('從一盒飯，挑一段想去的路。','A lunch box, a window seat, a new route.','お弁当から、次の旅を選ぼう。')}</p>
<a class="make-bento" href="{url('/bento/make/')}">
<svg aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"><rect x="3" y="8" width="22" height="16" rx="4"/><path d="M3 4h22M14 8v16M14 16h11"/><circle cx="8.5" cy="16" r="2"/></svg>
{t('自己做鐵路便當','Make a bento','自分で駅弁を作る')}<span aria-hidden="true">→</span></a></div>
</section>
{budgets(t,url,MENU,tw_dishes,jp_dishes)}
<div class="menu"><aside><div class="host"><button type="button" id="chef" aria-label="{t('小車長的私房推薦','Ask the conductor','車掌に聞く')}">
<img width="194" height="190" src="/art/guide/conductor.webp" alt=""></button>
<p id="chat" role="status">{hello}</p></div>
<button type="button" class="pick" id="pick">{t('小車長幫我選','Pick for me','車掌におまかせ')}</button>
<nav class="realguides" aria-label="{t('完整菜單與門市','Full menus and shops','メニュー・売り場一覧')}">{directories}</nav>
</aside><section id="picks" class="catalogue" aria-label="{t('鐵路便當精選','Featured bentos','おすすめの駅弁')}">
<div class="filters">
<div class="regions"><button data-place="all" aria-pressed="true">{t('全部','All','すべて')}</button><button data-place="tw" aria-pressed="false">{t('台灣','Taiwan','台湾')}</button><button data-place="jp" aria-pressed="false">{t('日本','Japan','日本')}</button></div>
<select id="tag" aria-label="{t('依主菜挑選','Filter by main dish','主菜で選ぶ')}"><option value="all">{t('所有主菜','All dishes','主菜すべて')}</option>{tags_select}</select>
<input id="search" type="search" maxlength="80" autocomplete="off" aria-label="{t('搜尋精選便當、車站與路線','Search featured bentos, stations or lines','おすすめの駅弁・駅・路線を検索')}" placeholder="{t('搜尋精選便當、車站或路線','Dish, station or line','おすすめを駅弁・駅・路線で検索')}">
</div>
<div class="counter"><span role="status">{t('精選便當','Featured bentos','おすすめの駅弁')}　<b id="count">{len(MENU)}</b> / {len(MENU)}</span><button id="reset" hidden>{t('清除篩選','Clear filters','条件をクリア')}</button></div>
<div hidden id="empty"><p>{t('精選裡找不到，試試完整菜單或門市。','No matches in our picks. Try a full menu or shop directory.','おすすめに該当なし。メニューや売り場一覧もご覧ください。')}</p><div>{more}</div></div>
{''.join(rows)}</section></div>
<section class="traveltip"><h2>{t('出發前，記得這三件事','Before you set off','出発前に')}</h2>
<p class="fine">{t('照片為拍攝時的菜色，價格參考官方菜單。餐旅分處是製作單位，實際售價與供貨請向門市確認。路線為遊戲搭配。','Photos and prices are for reference. Catering divisions identify kitchens. Confirm price and stock with the seller. Routes are game suggestions.','写真は撮影当時の内容で、価格は参考情報です。餐旅分処は調製元です。店頭価格や在庫は各社にご確認ください。おすすめ路線はゲーム内のものです。')}</p>
<p>{t('先看餐點頁的供應方式。有些餐盒要預訂，別把發車前最後幾分鐘留給取餐。','Check the ordering instructions for your box. Some need advance orders. Leave time for pickup before departure.','予約が必要な商品もあります。注文方法を調べ、受け取りには余裕を持って。')}</p>
<p>{t('主菜篩選只看招牌食材，一盒飯也可能同時有肉和海鮮。忌口或有過敏需求，請核對當天餐盒標示並向店家確認。','Filters show the main ingredient. A meal can contain meat and seafood together. Check the label and ask the seller about allergens.','分類は主な食材によるものです。肉と魚介が同じ弁当に入ることもあります。アレルギーや食事制限は表示と販売店で確認してください。')}</p>
<p>{t('搭車時先看車內飲食規定。遇到擁擠的通勤列車，找個合適的地方坐下來吃，吃完把包材帶走。','Check the rules on your train. On a crowded commuter route, save your meal for a suitable spot and take the packaging away.','車内のルールを確認しましょう。混雑した通勤電車では降りてからゆっくり食べ、空き箱は持ち帰りましょう。')}</p>
<a href="{url('/etiquette/')}">{t('台日乘車禮儀','Train etiquette in Taiwan and Japan','日台の乗車マナー')}</a>
<a href="{url('/stickers/')}">{t('小車長的 LINE 貼圖','Conductor LINE stickers','車掌のLINEスタンプ')}</a></section>'''


def generate(root,site):
    urls = ''
    for key in ('zero','bento'):
        path=f'/{key}/'
        links=alternatives(site,path).replace('<link ', '<xhtml:link ').replace('">','"/>')
        for lang in LANG:
            loc=local(lang,path)
            write(Path(root)/loc.strip('/')/'index.html',page(lang,site,key))
            date = '2027-01-02' if key=='bento' else '2026-12-30'
            urls += f'\n  <url><loc>{site+loc}</loc><lastmod>{date}</lastmod>{links}</url>'
    return urls


if __name__ == '__main__':
    generate(Path(__file__).resolve().parents[1], 'https://train.sectools.tw')
