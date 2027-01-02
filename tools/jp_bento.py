"""Japan ekiben guide. Keep products distinct from locations and game suggestions."""
import bento_photos as photos
import bento_seo
from collections import defaultdict
from html import escape as e
from pathlib import Path
from urllib.parse import quote

from bento_rides import VERSION, pairing, ticket
from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand
from jp_bento_central import DATA as CENTRAL
from jp_bento_north import DATA as NORTH
from jp_bento_west import DATA as WEST
from jp_bento_editorial import BUY, PHRASES, STORIES, MARKET, MULTI, TOKAIDO, MEDIA, photo, credits_markdown

BASE='/japan-bento/'
CSS_VERSION='2027010201'
CHECKED='2026-12-30'
SECTIONS={'':('找便當','Menu','駅弁を探す'),'stations/':('找車站','Stations','駅から探す'),
          'guide/':('怎麼買','Buying tips','買い方'),'stories/':('駅弁故事','Stories','駅弁物語')}
REGIONS={
    'hokkaido':('北海道','Hokkaido','北海道'),'tohoku':('東北','Tohoku','東北'),
    'kanto':('關東','Kanto','関東'),'chubu':('中部','Chubu','中部'),
    'kansai':('近畿','Kansai','近畿'),'chugoku':('中國地方','Chugoku','中国地方'),
    'shikoku':('四國','Shikoku','四国'),'kyushu':('九州','Kyushu','九州')}
KINDS={'seafood':('海鮮','Seafood','海鮮'),'meat':('肉料理','Meat','肉料理'),'sushi':('壽司','Sushi','寿司'),
       'mixed':('綜合便當','Assorted','幕の内・その他'),'local':('地方風味','Regional','郷土の味'),
       'rail':('列車包裝','Train packaging','鉄道パッケージ')}
TRAINS=('北海道周遊おにぎり弁当','東北新幹線E5系はやぶさ弁当','500系ひっぱりだこ飯',
        '923形ドクターイエローひっぱりだこ飯','JR貨物コンテナ弁当 神戸のすきやき編')
# Other sales points explicitly listed in the sources and pickup notes in DATA.
EXTRA={
    '三八弁当':['新青森'], '平泉うにほたて重':['盛岡'], '山形牛牛めし弁当':['仙台','東京'],
    '山形日和 よくばり御膳':['山形','東京'], 'うにめし':['湯本','泉'],
    '品川貝づくし':['東京','新横浜','新大阪'], '峠の釜めし':['高崎'],
    '新潟産コシヒカリと海鮮のうまいもん寿司':['東京'], '高原野菜とカツの弁当':['小淵沢'],
    '元気甲斐':['甲府'], 'かにすし':['富山'], '近江牛　牛めし':['新大阪'],
    '長崎街道焼麦弁当':['新鳥栖'], '栗めし':['博多'],
}
STOPS={row['station'][2]:(row['region'],row['station']) for row in NORTH+CENTRAL+WEST}
STOPS.update({s[2]:(area,s) for area,s in TOKAIDO})
STOPS.update({'盛岡':('tohoku',('盛岡','Morioka','盛岡')), '湯本':('tohoku',('湯本','Yumoto','湯本')),
              '泉':('tohoku',('泉','Izumi','泉')), '新鳥栖':('kyushu',('新鳥栖','Shin-Tosu','新鳥栖'))})
DISHES=CENTRAL[:3]+MULTI+CENTRAL[3:]+NORTH+WEST
DIRECTORY=defaultdict(list)


def points(row):
    return [row['station'][2]]+[s[2] for _,s in row.get('also',())]+EXTRA.get(row['name'],[])


for dish in DISHES:
    for stop in points(dish):
        DIRECTORY[stop].append(dish)
assert set(STOPS)==set(DIRECTORY)
assert set(EXTRA).union(TRAINS)<={r['name'] for r in DISHES}


def outside(url,text):
    return f'<a class="official" href="{e(url)}" target="_blank" rel="noopener noreferrer">{text}</a>'


def page(site,lang,section):
    i=list(LANG).index(lang)
    def t(*texts): return texts[i]
    def path(key=''): return local(lang,BASE+key)
    def station(key): return STOPS[key][1][i]
    def region(k): return REGIONS[k][i]
    def sale(key): return path()+'?station='+quote(key)+'#dishes'
    def station_title(key):
        return station(key)+t('站','','駅')
    def options(items):
        return ''.join(f'<option value="{e(k)}">{v[i]}</option>' for k,v in items.items())
    def stop_names(keys):
        return [' '.join(STOPS[key][1]) for key in keys]
    def controls(menu):
        photos_only = ''
        if menu:
            label = t('只看站內實拍','On-site photos only','写真付きのみ')
            photos_only = f'<label class="photos-only" hidden><input type="checkbox" id="photos">{label}</label>'
        hint=t('品名、車站或食材','Bento, station or ingredient','商品名・駅名・食材') if menu else t('車站或便當名稱','Station or dish','駅名・商品名')
        area=t('所有地區','All regions','全エリア')
        selectors=''
        total=len(STOPS)
        unit=t('座車站','stations','駅')
        if menu:
            choices=''.join(f'<optgroup label="{region(k)}">'+''.join(
                f'<option data-region="{k}" value="{e(key)}">{station(key)}</option>' for key,(r,_) in STOPS.items() if r==k
            )+'</optgroup>' for k in REGIONS)
            limits=''.join(f'<option value="{n}">≤ ¥{n:,}</option>' for n in (1000,1500,2000))
            selectors=f'''<select id="station" aria-label="{t('購買車站','Station','購入駅')}"><option value="">{t('所有車站','All stations','全駅')}</option>{choices}</select>
<select id="kind" aria-label="{t('類別','Type','分類')}"><option value="">{t('所有類別','All types','全種類')}</option>{options(KINDS)}</select>
<select id="price" aria-label="{t('預算','Budget','予算')}"><option value="">{t('所有價格','Any price','全価格')}</option>{limits}</select>'''
            total=len(DISHES)
            unit=t('款便當','bentos','種類')
        return f'''<form hidden class="finder" role="search">
<label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="q" aria-label="{hint}" placeholder="{hint}" maxlength="80"></label>
<select id="area" aria-label="{area}"><option value="">{area}</option>{options(REGIONS)}</select>{selectors}
<button type="reset" id="clear">{t('重設','Reset','リセット')}</button></form>{photos_only}
<div class="results"><span role="status"><b id="count">{total}</b> {unit}</span><a class="refine" href="#{('dishes' if menu else 'shops')}">{t('調整篩選','Edit filters','条件変更')}</a><span>{t('資料核對','Checked','確認日')} {CHECKED.replace('-','.')}</span></div>
{pairing(lang,'jp')}<p hidden id="empty">{t('沒有符合的結果。移除預算上限，或重設條件再試一次。','No matches. Clear a filter or reset the search.','該当する項目はありません。条件を変えてみてください。') if menu else t('找不到這一站，請試試其他站名。','No matches. Try another station.','ほかの駅名でもお試しください。')}</p>'''

    def meal(d):
        stops=points(d)
        locations=' '.join(stops)
        areas=' '.join(STOPS[k][0] for k in stops)
        rail=d['name'] in TRAINS
        kind=d['kind']
        flags=kind+(' rail' if rail else '')
        words=e(' '.join([d['name'],d['maker'],*stop_names(stops),*d['desc'],*KINDS[kind],
                          *(KINDS['rail'] if rail else ())]))
        cost=f"¥{d['price']:,}" if d['price'] else t('洽店家','Ask shop','要確認')
        key=(d['name'],d['source'])
        pic=photos.JAPAN.get(key)
        archive=pic.figure(t) if pic else ''
        link_label=t('到官網看照片','View official photo','公式サイトで写真を見る')
        links=outside(photos.OFFICIAL[key],link_label)
        if d['shop']!=d['source']:links+=outside(d['shop'],t('查售點','Sales info','売り場情報'))
        place='、'.join(station(s) for s in stops) if lang!='en' else ', '.join(station(s) for s in stops)
        label=KINDS['rail' if rail else kind][i]
        return f'''<article class="dish" data-kind="{flags}" data-price="{d['price'] or ''}" data-area="{areas}" data-stations="{locations}" data-words="{words}">
{archive}<div class="dish-head"><small>{label}</small><strong>{cost}</strong></div>
<h3 lang="ja">{e(d['name'])}</h3><span class="maker">{e(d['maker'])}</span>
<p>{e(d['desc'][i])}</p><div class="outlets"><b>{e(place)}</b><p>{e(d['where'][i])}</p></div>
<div class="sources">{links}</div></article>'''

    def counter(key):
        rows=DIRECTORY[key]
        items=[d['name'] for d in rows]
        title=station_title(key)
        words=e(' '.join([*stop_names([key]),*REGIONS[STOPS[key][0]],*items,*(d['maker'] for d in rows)]))
        label=t(f'看 {len(rows)} 款',f'View {len(rows)}',f'{len(rows)} 種を見る')
        examples='、'.join(items[:3])+('…' if len(items)>3 else '')
        return f'''<article class="store" data-area="{STOPS[key][0]}" data-stations="{key}" data-words="{words}">
<small>{region(STOPS[key][0])}</small><h3>{title}</h3><p lang="ja">{e(examples)}</p>
<a class="see-list" href="{sale(key)}">{label}</a></article>'''

    def feature(heading,pic,body,ident):
        return f'<section class="chapter" id="{ident}"><div><h2>{heading}</h2>{photo(pic,i)}</div><div>{body}</div></section>'
    def item(k,title,desc,url):
        return f'<article><small>{k}</small><div><h3>{title[i]}</h3><p>{desc[i]}</p>{outside(url,t("查原始資料","View source","出典を見る"))}</div></article>'

    price_label=t('六站價位與購買提醒','Prices and buying tips at six stations','6駅の価格帯と購入のヒント')
    price_link=f'<a class="price-link" href="{path("guide/")}#prices">{price_label}</a>'

    def station_prices():
        # Select a useful example per stop. Price ranges include multi-station listings.
        examples=[
            ('札幌','やまべ鮭寿し'),
            ('東京','チキン弁当'),
            ('横浜','シウマイ弁当'),
            ('名古屋','でら厚いみそかつ弁当'),
            ('新大阪','点天餃子弁当'),
            ('新神戸','500系ひっぱりだこ飯'),
        ]
        rows=[]
        for key,name in examples:
            entries=DIRECTORY[key]
            example=next(d for d in entries if d['name']==name)
            prices=[d['price'] for d in entries if d['price'] is not None]
            low,high=min(prices),max(prices)
            span=f'¥{low:,}–{high:,}' if low!=high else f'¥{low:,}'
            n=len(entries)
            label=t(f'看{station_title(key)} {n} 款便當',f'View {n} {"bento" if n==1 else "bentos"} at {station(key)}',f'{station_title(key)}の{n}種類を見る')
            rows.append(f'''<li>
<h3>{station_title(key)} <span>{span}</span></h3>
<p class="sample"><b lang="ja">{e(name)}</b> <strong>¥{example['price']:,}</strong></p>
<p>{e(example['where'][i])}</p><a href="{sale(key)}">{label}</a></li>''')
        return f'''<section class="price-guide" id="prices">
<div class="price-title"><h2>{price_label}</h2>
<time datetime="{CHECKED}">{t('資料核對','Checked','確認日')} {CHECKED.replace('-','.')}</time></div>
<p>{t('各站價位按圖鑑內已標價的餐點計算。每站舉一款，說明去哪裡買、什麼時候要先預留。當天價格與庫存請向店家確認。',
      'Ranges cover the priced items in this guide. Each station has one example with tips on where or when to buy it. Check current prices and stock with the seller.',
      '価格帯は図鑑に掲載した価格確認済みの商品から集計しました。各駅の一品を例に、売り場や入荷・取り置きの条件を紹介します。当日の価格と在庫は売店でご確認ください。')}</p>
<ul class="station-prices">{''.join(rows)}</ul>
<p>{t('「改札内」是驗票後的區域，「改札外」在閘門外。轉車前，先確認車票能進入哪個區域。','Look for 改札内 (inside the gates) or 改札外 (outside). Check which area your ticket covers before planning your connection.','売り場が改札内か改札外か、きっぷで入れる場所かを確認して、乗り換えに余裕を持たせましょう。')}</p></section>'''

    def guide():
        rows=''.join(item(*x) for x in BUY)
        phrases=''.join(f'<article><h3 lang="ja">{s}</h3><span>{roman}</span><p>{translation[i]}</p></article>' for s,roman,translation in PHRASES)
        return f'''{station_prices()}{feature(t('先看閘門，再找櫃檯','Check the gates first','改札と売り場'),'omi',rows,'buy')}
<div class="reserve">{outside(MARKET,t('到 JR 東海預訂東京站取餐','Tokyo pickup at JR Central Market','東京駅受取を予約'))}
<a href="{sale('東京')}">{t('東京站的便當','Tokyo menu','東京駅の駅弁')}</a></div>
<section class="phrases"><h2>{t('買便當用得到的日文','Four phrases for the counter','売り場で使う表現')}</h2><div>{phrases}</div></section>
{ticket(lang,'shinkansen')}'''

    def history():
        timeline=''.join(item(*x) for x in STORIES)
        choices=[
            ('東京','yamanote',False,('東京站挑好便當，試開山手線經秋葉原、上野到日暮里。','After Tokyo Station, drive via Akihabara and Ueno to Nippori.','東京駅で駅弁を選び、秋葉原・上野を経て日暮里へ。')),
            ('横浜','keikyu',True,('京急橫濱站找崎陽軒。遊戲收錄京急本線北段，從品川開到立會川。','Look for Kiyoken at Keikyu Yokohama. The game covers the northern stretch from Shinagawa.','京急横浜駅で崎陽軒を探したら、ゲームでは本線北側の品川から立会川まで運転。')),
            ('鎌倉','enoden',True,('鎌倉的鯵魚押壽司配湘南海景，遊戲從稻村崎起步。','Pair Kamakura’s pressed horse mackerel sushi with a coastal drive from Inamuragasaki.','鎌倉の鯵の押し寿司に湘南の海。ゲームでは稲村ヶ崎から出発。')),
            ('新神戸','shinkansen',True,('找 500 系或黃色新幹線塗裝的章魚壺。遊戲體驗的是東京到品川這一段。','Look for railway-themed octopus rice at Shin-Kobe, then try the Tokyo–Shinagawa section in the game.','新神戸で新幹線をモチーフにしたひっぱりだこ飯を探し、ゲームでは東京から品川の区間を体験。'))]
        rides=''.join(f'<article><small><a href="{sale(s)}">{station_title(s)}</a></small><div><p>{body[i]}</p>{ticket(lang,key,extra)}</div></article>' for s,key,extra,body in choices)
        return feature(t('月台上的百年午餐','Lunch through the years','百年を超える駅弁の歩み'),'shumai',timeline,'past')+feature(t('挑便當，開列車','Pair a bento with a drive','駅弁と運転の旅'),'beef',rides,'rides')


    home=t('日本鐵路便當','Japan Ekiben','日本の駅弁')
    n,m=len(DISHES),len(STOPS)
    if section=='':
        image='asahikawa'
        title=t('日本鐵路便當圖鑑｜日本駅弁、販售車站與日圓價格','Japan ekiben guide | Railway bento prices and stations','日本の駅弁図鑑｜全国の駅弁・価格・販売駅')
        heading=t('日本駅弁圖鑑','Japan’s railway bentos','日本の駅弁図鑑')
        lead=t(f'從北海道森站的烏賊飯到新神戶的章魚壺，逛 {m} 座車站、挑 {n} 款便當，找一盒帶上車。',
               f'From stuffed squid in Mori to beef rice in Yonezawa and octopus pots in Shin-Kobe. Find your lunch among {n} ekiben at {m} stations.',
               f'森のいかめし、米沢の牛めし、新神戸のたこ壺。北海道から九州まで、{m} 駅・{n} 種類の駅弁から旅のお供を探そう。')
        links=[('#dishes',t('挑一盒駅弁','Find an ekiben','駅弁を探す')),(path('stories/')+'#rides',t('遊戲試駕','Drive a train','運転ゲーム'))]
        # Lead with viewable photographs and keep the original order within each group.
        menu=sorted(DISHES,key=lambda d:(d['name'], d['source']) not in photos.JAPAN)
        content=f'''<section id="dishes" class="directory"><h2>{t('哪一站，吃什麼？','What’s for lunch?','どの駅で何を食べる？')}</h2>
<p>{t('點圖放大，年份為拍攝時間，菜色可能已更動。未取得轉載授權的照片，請到官網查看。日圓價格供參考，部分餐點須預訂。設定預算後，只會顯示已標價的餐點。','Tap to enlarge dated photos. Contents may change. For photos without reuse permission, follow the official link. Prices in yen. A budget excludes unpriced items. Check pickup notes for advance booking or limited sales.','写真はタップで拡大できます。撮影当時の内容です。転載許諾のない写真は公式サイトでご覧ください。価格は事業者の掲載額です。予算の指定で価格未確認の商品は除かれます。予約や販売日の条件は各商品の案内をご確認ください。')} {price_link}</p>
{controls(True)}<div class="meal-list">{''.join(meal(d) for d in menu)}</div></section>'''
    elif section=='stations/':
        image='matsuri'
        title=t('日本駅弁在哪買？日本鐵路便當販售車站索引','Where to buy ekiben | Japan station directory','駅別に探す全国の駅弁売り場と取扱商品')
        heading=t('車站找便當','Browse by station','駅から探す')
        lead=t('有些名物得走出車站才買得到，有些在好幾站都遇得見。選擇上車的地點，看看哪裡能買、要不要預留。','Some sellers are outside the gates. Others offer the same box at several stations. Pick a station to see its menu and collection notes.','改札を出て駅前のお店へ。あるいは、次の乗換駅で同じ味に出会えることも。乗車駅を選んで売り場と予約の要否を確かめましょう。')
        links=[('#shops',t('找車站','Find a station','駅を探す')),(path('guide/'),t('購買攻略','Buying tips','買い方'))]
        cards=''.join(counter(k) for r in REGIONS for k,v in STOPS.items() if r==v[0])
        content=f'''<section class="directory" id="shops"><h2>{t('從北海道到九州','Hokkaido to Kyushu','北海道から九州まで')}</h2>
<p>{t('同一款可能在多站販售。點選車站看收錄的完整品項與業者資訊。','One box may appear at several stations. Select a station for the full list and shop information.','複数の駅で扱う商品もあります。各駅の一覧から売り場と販売元をご覧ください。')} {price_link}</p>
{controls(False)}<div class="station-list">{cards}</div></section>'''
    elif section=='guide/':
        image='beef'
        title=t('日本駅弁購買攻略｜東京、新大阪等六站價位、預訂與取餐日文','How to buy ekiben | Prices at six stations, reservations and Japanese phrases','駅弁の買い方｜東京・新大阪など6駅の価格帯、売り場と予約')
        heading=t('上車前買便當','Before boarding','乗る前に駅弁を')
        lead=t('東京站的炸雞便當可以預留嗎？新大阪的餃子便當幾點開賣？比較六站的價位，先看櫃檯位置和預訂方式，再安排轉車時間。','Can you reserve the chicken bento at Tokyo Station? When does the gyoza bento arrive at Shin-Osaka? Compare prices at six stations and plan your pickup.','東京駅のチキン弁当は取り置きできる？ 新大阪駅の餃子弁当は何時から？ 6駅の価格帯と売り場、予約の条件を比べて乗り換えの時間を決めましょう。')
        links=[('#prices',t('比較六站價位','Compare prices','6駅の価格帯')),('#buy',t('看取餐方式','Pickup options','受取方法'))]
        content=guide()
    else:
        image='kama'
        title=t('日本駅弁的故事｜宇都宮飯糰、橫濱燒賣與橫川釜飯','A history of Japan’s ekiben | Utsunomiya, Yokohama and Yokokawa','駅弁の歴史と鉄道の旅｜宇都宮・横浜・横川')
        heading=t('駅弁的故事','An ekiben history','駅弁の物語')
        lead=t('從竹皮包的飯糰，到裝在小鍋裡的釜飯。打開便當，看看一百多年前的旅客如何在車上吃一頓飯。','From rice balls in bamboo sheath to a meal in a little pot, unwrap over a century of Japanese railway lunches.','竹の皮に包まれたおにぎりから、小さな釜に入ったご飯まで。百年以上前の旅人が車内で食べた昼ごはんをたどります。')
        links=[('#past',t('讀駅弁史','Read the history','歴史を読む')),('#rides',t('挑路線試駕','Drive a route','運転ゲーム'))]
        content=history()
    canonical=site+path(section)
    src=site+'/art/jp-bento/'+image+'.webp'
    data=compact({'@context':'https://schema.org','@graph':[{
        '@type':'CollectionPage' if section in ('','stations/') else 'WebPage','name':title,'description':lead,
        'image':src,'inLanguage':LANG[lang],'url':canonical}]})
    def nav_item(key,label):
        state=' aria-current="page"' if key==section else ''
        return f'<a href="{path(key)}"{state}>{label[i]}</a>'
    nav=''.join(nav_item(k,v) for k,v in SECTIONS.items())
    buttons=''.join(f'<a href="{url}">{label}</a>' for url,label in links)
    note=t('獨立整理製造商、車站商店與鐵道公司的公開資訊，沒有即時庫存。品項、價格、過敏原與預約方式請向店家確認。','Independent guide to published maker, shop and railway information. Check current stock, prices, allergens and booking terms with the seller.','製造元・売店・鉄道会社の公開情報をもとに独自に編集しています。リアルタイムの在庫、価格、アレルギー表示、予約条件は販売元にご確認ください。')
    credits=t('紀實照片來自 Wikimedia Commons，轉為 WebP 並依畫面裁切，攝影者及授權見圖說。照片記錄當年樣貌。','Historical photographs from Wikimedia Commons, resized as WebP and cropped for display. Dates, authors and licenses are in the captions.','Wikimedia Commons の写真を縮小し、WebP に変換。画面に応じてトリミングしています。写真は撮影当時のものです。撮影者・利用条件は各写真の下に記載。')
    return f'''<!doctype html>
<html lang="{LANG[lang]}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} | SecTools.tw</title>
<meta name="description" content="{lead}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canonical}">{alternatives(site,BASE+section)}
<meta property="og:type" content="website"><meta property="og:title" content="{title}">
<meta property="og:url" content="{canonical}"><meta property="og:description" content="{lead}">
<meta property="og:image" content="{src}"><meta property="og:image:alt" content="{MEDIA[image][-1][i]}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{src}">
<link rel="icon" href="/art/tw-bento/box.svg"><link rel="stylesheet" href="/css/locale.css?v=2026122101">
<link rel="stylesheet" href="/css/tw-bento.css?v={CSS_VERSION}"><link rel="stylesheet" href="/css/jp-bento.css?v={CSS_VERSION}">
{photos.assets(VERSION) if not section else ''}<script defer src="/js/locale.js"></script><script defer src="/js/tw-bento.js?v={VERSION}"></script>
<script type="application/ld+json">{data}</script>{bento_seo.breadcrumbs(lang,site,BASE+section)}
</head><body id="top"><header><div class="wrap">
<a class="identity" href="{path()}"><img width="44" height="44" alt="" src="/art/tw-bento/box.svg">{home}</a>
<nav>{nav}</nav>{switch(lang,BASE+section)}</div></header>
<main class="wrap"><div class="cover"><div class="intro">
<small><i></i> JAPAN　/　EKIBEN</small><h1>{heading}</h1>
<p>{lead}</p><div class="actions">{buttons}</div></div>{photo(image,i,True)}</div>
{content}<div class="return"><a href="#top">{t('回到頁首','Back to top','先頭に戻る')}</a></div></main>
<footer><div class="wrap"><p>{note}</p><p>{credits}</p>
<div><a href="{local(lang,'/taiwan-bento/')}">{t('台灣鐵路便當','Taiwan Railway Bento','台湾の駅弁')}</a>
<a href="{local(lang,'/bento/')}">{t('小車長的台日便當圖鑑','Illustrated bento guide','車掌の駅弁図鑑')}</a>
<a href="{local(lang,'/bento/make/')}">{t('自己做鐵路便當','Make a railway bento','自分だけの駅弁を作る')}</a>
<a href="{local(lang,'/japan/')}">{t('日本鐵道路網','Japan rail map','日本の鉄道路線')}</a>
<a href="{local(lang,'/privacy/')}">{t('隱私權政策','Privacy','プライバシー')}</a>{brand('guide',lang)}</div>
</div></footer></body></html>'''


def generate(root,site):
    urls=''
    write(Path(root)/'art/jp-bento/CREDITS.md',credits_markdown())
    write(Path(root)/'art/bento-photos/CREDITS.md',photos.credits(root))
    for key in SECTIONS:
        base=BASE+key
        links=alternatives(site,base).replace('<link ', '<xhtml:link ').replace('">','"/>')
        for lang in LANG:
            loc=local(lang,base)
            write(Path(root)/loc.strip('/')/'index.html',page(site,lang,key))
            urls+=f'\n  <url><loc>{site+loc}</loc><lastmod>2027-01-02</lastmod>{links}</url>'
    return urls


if __name__=='__main__':
    generate(Path(__file__).resolve().parents[1], 'https://train.sectools.tw')
