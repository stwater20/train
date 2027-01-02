"""A stand-alone visitor guide. Static pages retain the full directory without JS."""
from pathlib import Path
from html import escape as esc
from urllib.parse import quote
from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand
from bento_rides import pairing, ticket, VERSION as REV
from tw_bento_stores import STORES, BRANCHES, SUSPENDED, ORDER_METHODS, CHECKED
from tw_bento_store_i18n import STATIONS, STORES_I18N
from tw_bento_dishes import DISHES
import bento_photos as photos
import bento_seo
from tw_bento_food_i18n import FOOD
from tw_bento_history import HISTORY, LOCAL
from tw_bento_history_i18n import EN_HISTORY, JA_HISTORY, EN_LOCAL, JA_LOCAL
from stamp_food import MEALS, STORY_LINKS

BASE='/taiwan-bento/'
CSS_VERSION='2027010201'
SECTIONS={'':('找門市','Shops','売り場'), 'menu/':('六地菜單','Menus','メニュー'),
          'order/':('怎麼訂','Ordering','注文方法'), 'stories/':('便當故事','Stories','駅弁物語')}
EDITION={'zh':0,'en':1,'ja':2}
REGIONS={'北':('北部','North','北部'),'中':('中部','Central','中部'),'南':('南部','South','南部'),'東':('東部','East','東部')}
BRANCH_NAMES={b['source']:b['station'] for b in BRANCHES}
MEDIA={
 'pork':('TRA_Pork_Ribs_Rice_Bento_(Taichung)_02.JPG','Abasaa','2014','Public domain','https://commons.wikimedia.org/wiki/File:TRA_Pork_Ribs_Rice_Bento_(Taichung)_02.JPG#Licensing',('臺中製作的臺鐵排骨便當','Taiwan Railway pork chop bento from Taichung','台中で調製された台鉄の排骨弁当')),
 'taipei':('TRA_Taipei_Railways_Restaurant_pork_ribs_rice_box_20120826.jpg','ayustety','2012','CC BY-SA 2.0','https://creativecommons.org/licenses/by-sa/2.0/',('車上打開的臺北排骨便當','A Taipei pork chop bento on a train','車内で開いた台北の排骨弁当')),
 'cart':('TR_Bento_food_cart_and_Entrance_South_3,_TR_Taipei_Station_20240101.jpg','玄史生','2024','CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/',('臺北車站南三門旁的便當餐車','A lunch cart at Taipei Station, South 3','台北駅南3番口の駅弁ワゴン')),
 'stall':('TRA_Shulin_Station_platform_lunch_box_shop_20110930.jpg',r'Foxy Who \(^∀^)/','2011','CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/',('樹林站月台的車頭造型便當舖','Train-shaped bento kiosk at Shulin Station','樹林駅の電車をかたどった弁当売り場')),
 'forest':('Fenchihu_Station_Ekiben09.jpg','駿瑜 陳','2007','CC BY 2.0','https://creativecommons.org/licenses/by/2.0/',('奮起湖的圓盒鐵路便當','A round bento in Fenqihu','奮起湖の丸い駅弁'))
}


def outside(url,text,cls=''):
    rel='license noopener noreferrer' if cls=='license' else 'noopener noreferrer'
    return f'<a class="{cls}" target="_blank" rel="{rel}" href="{esc(url)}">{esc(text)}</a>'


def edition(lang, site, section):
    idx=EDITION[lang]
    def t(*v): return v[idx]
    def path(p=''): return local(lang, BASE+p)
    def station(key): return STATIONS[key] if lang=='en' else key

    def hours(s):
        if lang=='zh': return s
        for cn,en,ja in [('週末及國定假日不外送','No delivery on weekends or public holidays','土日祝は配達なし'),
                         ('週日公休','Closed Sun','日曜休み'),('週六公休','Closed Sat','土曜休み'),
                         ('週一至週五','Mon–Fri','月〜金'),('下午取餐請先電洽','Call for afternoon pickup','午後は要電話確認'),
                         ('不定期公休','Irregular closing days','不定休'),('每日','Daily','毎日'),('電話','Phone','電話'),
                         ('暫停販售','Sales suspended','販売休止中'),('、',' / ','、'),('，',', ','、')]:
            s=s.replace(cn,t(cn,en,ja))
        return s

    def photo(key,hero=False):
        loading='fetchpriority="high"' if hero else 'loading="lazy"'
        filename,author,year,license_name,license_url,caption=MEDIA[key]
        original=outside('https://commons.wikimedia.org/wiki/File:'+quote(filename,safe='(),'),author)
        license_link=outside(license_url,license_name,'license')
        return f'''<figure><img {loading} src="/art/tw-bento/{key}.webp" width="1216" height="912" alt="{t(*caption)}">
<figcaption>{t(*caption)} · {year}　{original} · {license_link}</figcaption></figure>'''

    def options(choices):
        return ''.join(f'<option value="{esc(k)}">{esc(v)}</option>' for k,v in choices)

    def filters(menu=False):
        hint=t('找品名或食材','Dish or ingredient','品名・食材を検索') if menu else t('輸入車站、地區或位置','Station, city or address','駅名・地名で検索')
        title=t('所有供餐地','All kitchens','全調製地') if menu else t('全台門市','All areas','全エリア')
        areas=[(k,station(k)) for k in BRANCH_NAMES.values()] if menu else [(k,t(*v)) for k,v in REGIONS.items()]
        price=f"""<select id="price" aria-label="{t('預算','Budget','予算')}"><option value="">{t('所有價格','Any price','全価格')}</option>
<option value="100">≤ NT$100</option><option value="120">≤ NT$120</option><option value="150">≤ NT$150</option></select>""" if menu else ''
        return f'''<form hidden class="finder" role="search">
<label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="q" aria-label="{hint}" placeholder="{hint}" maxlength="80"></label>
<select id="area" aria-label="{title}"><option value="">{title}</option>{options(areas)}</select>{price}
<button type="reset" id="clear">{t('重設','Reset','リセット')}</button></form>
<div class="results"><span role="status"><b id="count">{len(DISHES if menu else STORES)}</b> {t('筆餐點','menu items','品目') if menu else t('個取餐點','pickup points','受取場所')}</span>
<a class="refine" href="#{('dishes' if menu else 'shops')}">{t('調整篩選','Edit filters','条件変更')}</a><span>{t('資料核對','Checked','確認日')} {CHECKED.replace('-','.')}</span></div>
{pairing(lang,'tw')}
<p hidden id="empty">{t('沒有符合的資料。試試其他關鍵字，或重設條件。','No matches. Try another keyword or reset the filters.','該当する項目がありません。条件を変更してください。')}</p>'''

    def contact(s):
        number=s['phone']
        tel=f'<a class="phone" href="tel:+886{number[1:].replace("-","")}">{number}</a>' if number else ''
        if not number:
            office=next(i+1 for i,b in enumerate(BRANCHES) if b['source']==s['source'])
            tel=f'<a class="phone" href="{path("order/")}#office-{office}">{t("查供餐處電話","Kitchen phone","調製地の電話番号")}</a>'
        return f'<span class="hours">{esc(hours(s["hours"]))}</span>{tel}'

    def shop(s,index,branch=False):
        name=s['name']
        key=s['station']
        where=t(s['location'],*STORES_I18N[name])
        region=s['region']
        more=t('官方取餐資訊','Official listing','受取情報')
        marker=station(key) if branch else t(*REGIONS[region])+' · '+station(key)
        block='office' if branch else 'store'
        label=t('聯絡時段','Phone hours','問合せ時間') if branch else t('取餐時段','Pickup hours','受取時間')
        search=esc(' '.join([key,STATIONS[key],s['location'],name,*STORES_I18N[name]]))
        link=path('menu/')+'?area='+quote(BRANCH_NAMES[s['source']])+'#dishes'
        stamp = ''
        if not branch and key in MEALS and MEALS[key][0] == key:
            guide = local(lang, '/stamps/'+STATIONS[key].lower()+'/')
            stamp = f'<a href="{guide}">{t("車站導覽與集章","Station & stamp","駅ガイドとスタンプ")}</a>'
        return f'''<article class="{block}" id="{block}-{index}" data-area="{region}" data-stations="{esc(key)}" data-words="{search}">
<div class="place"><small>{marker}</small><h3>{esc(name)}</h3><p>{esc(where)}</p></div>
<div class="pickup"><small>{label}</small>{contact(s)}</div>
<div class="links">{outside(s['source'],more,'official')}<a href="{link}">{station(BRANCH_NAMES[s['source']])} · {t('供餐菜單','Kitchen menu','調製地の献立')}</a>{stamp}</div></article>'''

    def dish(d):
        key=d['branch']
        name=d['name']
        num=d['source'].rsplit('/',1)[1]
        office=next(i for i,b in enumerate(BRANCHES,1) if b['station']==key)
        note=esc(d['note'])
        text=t(d['food'],*FOOD[d['source']])
        note=f'<p class="remarks">{note}</p>' if lang=='zh' and note else ''
        search=esc(' '.join([name,d['food'],*FOOD[d['source']],key,STATIONS[key],d['note']]))
        return f'''<article class="dish" id="dish-{num}" data-price="{d['price']}" data-area="{key}" data-stations="{esc(key)}" data-words="{search}">
{photos.TAIWAN[d['source']].figure(t)}<div class="food"><small>{station(key)}</small><h3>{esc(name)}</h3><p>{esc(text)}</p>{note}</div>
<div class="cost"><strong>NT${d['price']}</strong>{outside(d['source'],t('看官方圖文','Official menu','公式メニュー'),'official')}<a href="{path('order/')}#office-{office}">{t('供餐處電話','Kitchen phone','調製地の電話')}</a></div></article>'''

    def directory():
        listed=''.join(shop(s,i) for i,s in enumerate(STORES,1))
        closed=''.join(f'<li>{esc(x["name"])} · {outside(x["source"],t("臺鐵公告","Official listing","公式情報"))}</li>' for x in SUSPENDED)
        return f'''<section class="directory" id="shops"><h2>{t('在哪裡買便當？','Find a pickup point','どこで買える？')}</h2>
<p>{t('時段依臺鐵取餐資訊整理。部分門市共用電話，便當可能提早售完。供餐菜單涵蓋同一廚房的品項，請向門市確認當日供應。','Pickup hours are from Taiwan Railway. Some stores share a phone line. A kitchen may serve several shops. Check the day’s selection before travelling.','台鉄が掲載する受取時間です。電話番号が共通の店舗もあります。献立は調製地ごとの一覧です。各店の取扱いは当日ご確認ください。')}</p>
{filters()}{listed}
<aside class="notice"><h3>{t('暫停販售','Sales suspended','販売休止中')}</h3><ul>{closed}</ul>
<p>{t('鳳山店與鳳山便當體驗店是兩個不同據點。體驗店列在上方取餐清單。','The Fengshan Bento Experience Store is a separate location. See the pickup list above.','鳳山店と鳳山弁当体験店は別の店舗です。体験店は上の一覧をご覧ください。')}</p></aside></section>'''

    def kitchen_prices():
        cards=[]
        for key in BRANCH_NAMES.values():
            prices=[dish['price'] for dish in DISHES if dish['branch']==key]
            low,high=min(prices),max(prices)
            span=f'NT${low}–{high}' if low!=high else f'NT${low}'
            link=path('menu/')+'?area='+quote(key)+'#dishes'
            count=t(f'{len(prices)} 筆',f'{len(prices)} items',f'{len(prices)} 品')
            cards.append(f'<li><a href="{link}"><b>{station(key)}</b><span>{count}</span><strong>{span}</strong></a></li>')
        west=path()+'?q='+quote('臺北 西3門')+'#shops'
        onboard=path('menu/')+'?area='+quote('高雄')+'&amp;q='+quote('素食 列車供應')+'#dishes'
        pickup=t(f'<a href="{west}">臺北站西 3 門</a>有兩個取餐點。臺鐵便當舖 1 號店由臺北供餐，台北夢工場則由七堵供餐。',
                 f'At <a href="{west}">Taipei Station’s West Gate 3</a>, the Taipei kitchen supplies Bento Shop No. 1. The Qidu kitchen supplies 台北夢工場.',
                 f'<a href="{west}">台北駅の西3門</a>には受取場所が2か所。臺鐵便當舖1號店は台北、台北夢工場は七堵で調製した弁当を扱います。')
        train=t(f'高雄供餐的<a href="{onboard}">列車限定素食便當</a>在車站販賣臺買不到。想在車上取餐，請先查可加購的車次。',
                f'The <a href="{onboard}">onboard vegetarian bento from Kaohsiung</a> is sold only on trains. Check that your train offers meal orders before booking.',
                f'高雄で調製する<a href="{onboard}">車内限定の素食弁当</a>は駅の売店では買えません。予約時に対象列車を確認しましょう。')
        return f'''<section class="price-guide" id="prices">
<div class="price-title"><h2>{t('六地價位速查','Prices by kitchen','調製地別の価格帯')}</h2>
<time datetime="{CHECKED}">{t('資料核對','Checked','確認日')} {CHECKED.replace('-','.')}</time></div>
<p>{t('點製作地看菜單。七堵由臺北餐旅分處負責，臺東由花蓮餐旅分處負責。價位包含門市及列車餐盒，各站供貨不同，這裡沒有即時庫存。',
      'Choose a kitchen to see its menu. The Taipei division runs the Qidu kitchen, and the Hualien division runs Taitung. Prices include shop and onboard listings. Stock varies by station and is not tracked live.',
      '調製地を選ぶとメニューが開きます。七堵は台北餐旅分処、台東は花蓮餐旅分処の管轄です。価格帯には店頭販売と車内販売を含みます。各駅の在庫はリアルタイムでは確認できません。')}</p>
<ul class="kitchen-prices">{''.join(cards)}</ul>
<div class="pickup-notes"><p><b>{t('在車站取餐','Station pickup','駅で受け取る')}</b>{pickup}</p>
<p><b>{t('在列車取餐','On the train','車内で受け取る')}</b>{train} <a href="{path('order/')}#how">{t('查看訂餐方式','How to order','注文方法を見る')}</a></p></div></section>'''

    def menus():
        return f'''{kitchen_prices()}<section class="directory" id="dishes"><h2>{t('找一盒想吃的','Choose a bento','好きな駅弁を探す')}</h2>
<p>{t('同名便當在不同地方製作，配菜和供應方式可能不同。價格為官方網頁標示的新臺幣售價。照片取自國營臺灣鐵路股份有限公司，點圖可放大。實際菜色以出餐為準。有飲食限制，請直接核對商品頁及包裝。','The same name can mean different sides or sales channels. Prices are listed in Taiwan dollars. Tap a Taiwan Railway Corporation photo to enlarge. Contents may vary. Check labels for dietary needs.','同じ名前でも調製地によりおかずや販売方法が異なります。価格は公式サイトの台湾ドル表記です。写真提供元は台湾鉄路会社です。写真をタップすると拡大できます。実際の内容は商品表示をご確認ください。')}</p>
{filters(True)}<div class="meal-list tw-menu">{''.join(dish(d) for d in DISHES)}</div></section>'''

    def ordering():
        steps=[
            (t('到站自取','Station pickup','駅で受け取る'),t(ORDER_METHODS[0]['text'],'Choose the date and pickup option, then a kitchen, shop and collection time. The booking page shows what you can order.','受取日と「自取」を選び、調製地・店舗・受取時間を指定します。選択できる商品と数量は注文画面で確認できます。'),t('前往臺鐵訂餐','Order from Taiwan Railway','台鉄で注文')),
            (t('訂票時加購','Order with a rail ticket','乗車券と一緒に'),t(ORDER_METHODS[2]['text'],'On eligible trains your journey must cover the full delivery section. Add up to one box per ticket after booking and before payment, by 17:00 the day before departure. Bring the ticket and any meal voucher issued.','指定列車で配達区間をすべて含む乗車が対象です。予約後、支払い前に前日17時まで、乗車券1枚につき1個まで追加可能。乗車券と発行された引換券をお持ちください。'),t('查看列車訂餐規定','On-board order rules','車内受取の規定')),
            (t('團體外送','Group delivery','団体の配達'),t(ORDER_METHODS[1]['text'],'For NT$2,000 or more, ask about free delivery within 3 km of the six kitchen stations. Contact the office on a working weekday at least a day ahead to confirm timing and capacity.','調製駅から3km以内で合計2,000台湾ドル以上なら、無料配達を相談できます。前日までの平日営業日に連絡し、時間や人員の都合をご確認ください。'),t('外送範圍與條件','Delivery details','配達条件'))]
        cards=''.join(f'<article><small>0{i+1}</small><h2>{title}</h2><p>{body}</p>{outside(ORDER_METHODS[k]["source"],label)}</article>' for i,(k,(title,body,label)) in enumerate(zip([0,2,1],steps)))
        return f'''<section class="methods" id="how">{cards}</section>{ticket(lang,'pingxi',True)}
<section class="directory"><h2>{t('六處供餐聯絡電話','Contact the kitchens','調製地の連絡先')}</h2>
<p>{t('先告訴對方日期、時間和數量，再確認取餐地點。下列地址是聯絡處，取餐請依訂單。','Give the date, time and quantity first. These are office addresses. Collect your order at the location on your confirmation.','日付、時間、数量を伝えてから受取場所をご確認ください。以下の住所は連絡先です。受取場所は予約内容に従ってください。')}</p>
{''.join(shop(s,i,True) for i,s in enumerate(BRANCHES,1))}</section>'''

    def stories():
        source=t('閱讀原始資料','Read source','出典を読む')
        def story(row,k):
            trips={'臺東池上':'chishang','嘉義奮起湖':'fenqihu'}
            ride=next((trips.get(place['place']) for place in LOCAL if place['source']==row['source']),None)
            link=ticket(lang,ride) if ride else ''
            anchor = stamp = ''
            if row['source'] in STORY_LINKS:
                town, slug, sid = STORY_LINKS[row['source']]
                anchor = f' id="{slug}"'
                guide = local(lang, '/stamps/'+slug+'/')
                play = local(lang, '/stamps/')+'?start='+sid
                stamp = f' · <a href="{guide}">{t(town+"車站導覽",slug.title()+" Station",town+"駅ガイド")}</a> · <a href="{play}">{t("線上集章","Collect a stamp","スタンプを集める")}</a>'
            return f'<article{anchor}><small>{esc(row[k])}</small><div><h3>{esc(row["title"])}</h3><p>{esc(row["body"])}</p>{outside(row["source"],source)}{stamp}{link}</div></article>'
        return f'''<section id="past" class="chapter"><div><h2>{t('列車上的一餐','Lunch on the train','列車の中の食事')}</h2>{photo('taipei')}</div><div>{''.join(story(s,'year') for s in t(HISTORY,EN_HISTORY,JA_HISTORY))}</div></section>
<section class="chapter" id="local"><div><h2>{t('跟著車站認味道','Tastes along the line','駅ごとの味')}</h2>{photo('forest')}</div><div>{''.join(story(s,'place') for s in t(LOCAL,EN_LOCAL,JA_LOCAL))}</div></section>'''


    home=t('台灣鐵路便當','Taiwan Railway Bento','台湾の駅弁')
    shops=t('找取餐點','Find a shop','売り場を探す')
    food=t('查菜單與價格','View menus','メニューと価格')
    buy=t('怎麼訂便當','How to order','注文方法')
    if section=='':
        image='taipei'
        heading=home
        title=t('台灣鐵路便當｜台鐵便當門市、取餐時間與電話','Taiwan Railway Bento | Station shops and pickup times','台湾の駅弁｜台鉄弁当の売り場・受取時間・電話番号')
        count=len(STORES)
        stations=len(set(s['station'] for s in STORES))
        lead=t(f'從哪一站出發？查台鐵便當的櫃檯位置、取餐時段與電話，收錄 {stations} 座車站、{count} 個取餐點。',
               f'Find a bento before you board. Look up directions, pickup hours and phone numbers for {count} shops across {stations} stations.',
               f'台湾の駅弁を旅のお供に。{stations} 駅、{count} か所の台鉄弁当の売り場と受取時間、電話番号を調べられます。')
        actions=[('#shops',shops),(path('menu/'),food)]
        content=directory()
    elif section=='menu/':
        image='pork'
        heading=t('台鐵便當菜單','Taiwan Railway bento menus','台鉄弁当のメニュー')
        title=t('台鐵便當菜單與價格｜臺北、七堵、臺中、高雄、花蓮、臺東','Taiwan Railway bento menus, ingredients and prices','台鉄弁当の種類・中身と価格｜台湾各地のメニュー')
        lead=t(f'臺北、七堵、臺中、高雄、花蓮和臺東的便當各賣多少錢？比較六地的 {len(DISHES)} 筆餐點，按預算、菜名或食材找一盒帶上車。', f'Compare prices and ingredients across {len(DISHES)} listings from six Taiwan Railway kitchens. Check which bentos are sold at stations or served on trains.',f'台鉄の六つの調製地から、{len(DISHES)} 件の献立を予算や食材で検索。駅の売店で買えるものと車内販売の違いも確認できます。')
        actions=[('#dishes',t('挑便當','Browse dishes','駅弁を選ぶ')),(path('order/'),buy)]
        content=menus()
    elif section=='order/':
        image='cart'
        heading=buy
        title=t('台鐵便當怎麼訂？門市自取、訂票加購與團體外送','How to order Taiwan Railway bento | Pickup, ticket orders and delivery','台鉄弁当の注文方法｜受け取り・乗車券と同時予約・団体配達')
        lead=t('趕車前到店取餐，或是上車後等便當送到座位？先看台鐵三種訂餐方式、預訂期限和各地聯絡電話。','Pick up your lunch before boarding, order with a ticket or arrange a group delivery. Check deadlines and contact a kitchen directly.','乗車前に駅で受け取る？ それとも車内で待つ？ 三つの注文方法と予約の締切、調製地の連絡先をまとめました。')
        actions=[('#how',t('比較訂餐方式','Compare options','注文方法を比較')),(path()+'#shops',shops)]
        content=ordering()
    else:
        image='stall'
        heading=t('鐵路便當的故事','Bento on the rails','駅弁の鉄道史')
        title=t('台灣鐵路便當的故事｜台鐵滷排骨、福隆、池上到奮起湖','The story of Taiwan’s railway lunches | Fulong, Chishang and Fenqihu','台湾駅弁の歴史｜福隆・池上・奮起湖と台鉄の排骨弁当')
        lead=t('從月台上叫賣的白煮鴨蛋，到列車上那盒先炸再滷的排骨飯。翻開老報刊與館藏，讀台灣鐵路便當的百年故事。','From duck eggs on the platform to fried and braised pork chops on the train, discover a century of railway food through archives and museum collections.','ホームのゆでアヒル卵から、揚げて煮込んだ排骨弁当まで。昔の記録や博物館の収蔵品をたどり、台湾駅弁の百年を読み解きます。')
        actions=[('#past',t('讀便當史','Read the history','歴史を読む')),('#local',t('看地方風味','Regional stories','ご当地の味'))]
        content=stories()

    def nav_link(key,label):
        current=' aria-current="page"' if key==section else ''
        return f'<a href="{path(key)}"{current}>{t(*label)}</a>'
    nav=''.join(nav_link(k,v) for k,v in SECTIONS.items())
    buttons=''.join(f'<a href="{url}">{label}</a>' for url,label in actions)
    canon=site+path(section)
    src=f'{site}/art/tw-bento/{image}.webp'
    graph=compact({'@context':'https://schema.org','@graph':[{'@type':'CollectionPage' if section in ('','menu/') else 'WebPage',
        'name':title,'description':lead,'image':src,'url':canon,'inLanguage':LANG[lang]}]})
    caption=t('本站依臺鐵公開資料獨立整理。訂餐請前往臺鐵官網，品項與價格以販售現場為準。','An independent guide based on Taiwan Railway listings. Place orders on the official website. Confirm availability and prices with the shop.','台鉄の公開情報をもとに編集した非公式ガイドです。注文は台鉄公式サイトへ。販売状況と価格は店頭でご確認ください。')
    credits=t('紀實照片來自 Wikimedia Commons，已縮小轉為 WebP，版面可能裁切。攝影者和授權見圖說，照片記錄拍攝當年的餐點與店景。','Photos from Wikimedia Commons, resized to WebP and cropped for display. See captions for authors, dates and licenses. Dishes and shops may have changed.','写真は Wikimedia Commons より。縮小して WebP に変換し、画面に合わせてトリミングしています。撮影者・撮影年・ライセンスは各写真の下に記載。内容は撮影当時のものです。')
    return f'''<!doctype html>
<html lang="{LANG[lang]}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} | SecTools.tw</title>
<meta name="description" content="{lead}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canon}">{alternatives(site,BASE+section)}
<meta property="og:type" content="website"><meta property="og:title" content="{title}">
<meta property="og:url" content="{canon}"><meta property="og:description" content="{lead}">
<meta property="og:image" content="{src}"><meta property="og:image:alt" content="{t(*MEDIA[image][-1])}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{src}">
<link rel="icon" href="/art/tw-bento/box.svg"><link rel="stylesheet" href="/css/locale.css?v=2026122101">
<link rel="stylesheet" href="/css/tw-bento.css?v={CSS_VERSION}">
{photos.assets(REV) if section=='menu/' else ''}<script defer src="/js/locale.js"></script><script defer src="/js/tw-bento.js?v={REV}"></script>
<script type="application/ld+json">{graph}</script>{bento_seo.breadcrumbs(lang,site,BASE+section)}
</head><body id="top"><header><div class="wrap">
<a class="identity" href="{path()}"><img width="44" height="44" alt="" src="/art/tw-bento/box.svg">{home}</a>
<nav>{nav}</nav>{switch(lang,BASE+section)}</div></header>
<main class="wrap"><div class="cover"><div class="intro">
<small><i></i> TAIWAN　/　RAILWAY BENTO</small><h1>{heading}</h1>
<p>{lead}</p><div class="actions">{buttons}</div></div>{photo(image,True)}</div>
{content}
<div class="return"><a href="#top">{t('回到頁首','Back to top','先頭に戻る')}</a></div></main>
<footer><div class="wrap"><p>{caption}</p><p>{credits}</p>
<div><a href="{local(lang,'/japan-bento/')}">{t('日本鐵路便當','Japan’s ekiben','日本の駅弁')}</a>
<a href="{local(lang,'/bento/')}">{t('小車長的台日便當圖鑑','Illustrated bento guide','車掌の駅弁図鑑')}</a>
<a href="{local(lang,'/bento/make/')}">{t('自己做鐵路便當','Make a railway bento','自分だけの駅弁を作る')}</a>
<a href="{local(lang,'/privacy/')}">{t('隱私權政策','Privacy','プライバシー')}</a>{brand('guide',lang)}</div>
</div></footer></body></html>'''


def generate(root,site):
    urls=''
    for key in SECTIONS:
        base=BASE+key
        links=alternatives(site,base).replace('<link ', '<xhtml:link ').replace('">','"/>')
        for lang in LANG:
            loc=local(lang,base)
            write(Path(root)/loc.strip('/')/'index.html',edition(lang,site,key))
            urls += f'\n  <url><loc>{site+loc}</loc><lastmod>2027-01-02</lastmod>{links}</url>'
    return urls


if __name__=='__main__':
    generate(Path(__file__).resolve().parents[1], 'https://train.sectools.tw')
