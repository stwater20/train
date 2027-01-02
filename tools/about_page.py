"""Three localized simulator showcases. Build with python3 -B tools/about_page.py."""
from html import escape
from pathlib import Path

from i18n import LANG, SUPPORT_SCRIPT, alternatives, compact, local, switch, write
from metro import brand

PAGE = '/about/'
REV = '2027010303'


def tokyo_title(definitions):
    """Concentric skyline layers follow the train at different speeds."""
    skyline=[]
    for layer, (color, floor, count) in enumerate((('#bb777b',423,53),('#824e69',449,36),('#4f405f',526,27))):
        blocks=[]
        for i in range(count):
            x=i*1690//count-45
            width=1690//count+2
            away=min(1,abs(944-x)/370)
            h=34+(i*61+layer*53)%128+int(away*(80+35*layer))
            y=floor-h
            blocks.append(f'<path d="M{x} {floor}V{y}h{width}v{h}Z M{x+5} {y}v-9h{width//2}v9Z"/>')
            if i%4==2:
                blocks.append(f'<path d="M{x+8} {y}v-32m5 32v-18m-9-8h8" stroke="{color}" stroke-width="2"/>')
                blocks.append(f'<circle cx="{x+8}" cy="{y-33}" r="1.4" fill="#ffdda0"/>')
            if layer:
                blocks.append(f'<rect x="{x+3}" y="{y+7}" width="{width-8}" height="{h-10}" fill="url(#tokyo-tile)" opacity="{.3*layer}"/>')
                blocks.append(f'<path d="M{x} {y}h{width-3}v{h}" fill="none" stroke="#fec287" opacity=".6"/>')
        skyline.append(f'<g class="horizon-{layer}" fill="{color}">{"".join(blocks)}</g>')
    piers=''.join(f'<use href="#tokyo-arch" x="{k*458}"/>' for k in range(-1,4))
    wires=''.join(f'<use href="#tokyo-portal" x="{k*458}"/>' for k in range(-1,4))
    return f'''<svg class="rush" viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
{definitions}
<rect width="1440" height="585" fill="url(#tokyo-dusk)"/>
<circle cx="936" cy="275" r="277" fill="url(#tokyo-halo)"/>
<circle cx="936" cy="275" r="59" fill="#fff5bf"/>
<g class="haze-band" fill="#ffb998">
  <path d="M495 192l73-7 23-6 60 1 48-14 39 3 9 5 32 1 40 10 58 5Z M897 224l56-9 30 3 59-14 27 6 20 7 113 7Z M705 253l91-12 57 1 86 10Z"/>
  <path d="M872 143l125-7 51-10 59 2 72-24 43 10 23-3 77 19 85 5-116 12-74-6-56 7Z M340 116l116-22 51 2 66 21Z" opacity=".44"/>
  <path stroke="#ffe2a0" opacity=".8" stroke-width="3" d="M654 194h109m53-1h48m79 32h248M808 252h127M643 266h189m17 0h37M951 278h125"/>
</g>
<path d="M250 152h2m174-80h1m295 14h3m62 41h2m14-56h1m83-14h3m156 26h2m70-48h2m183 54h3" stroke="#ffe5a7" stroke-width="3"/>
<g class="terns" stroke="#382d4a" stroke-width="2.6" fill="none" stroke-linecap="round">
  <path d="M810 176q12-2 16 6 6-13 18-14m-94-24q8-1 13 5 3-9 12-9m10 25q5-2 8 3 3-7 10-7"/>
</g>
{skyline[0]}
<g transform="translate(1080 103)" fill="#633f5b" stroke="#623854">
  <path d="M0 0V80M-10 125l-19 173h57L9 125Z" stroke-width="3"/>
  <path stroke="#ffa370" d="M-8 128l-12 141M5 137l13 140M0 156v110"/>
  <path d="M-15 72h30l-6 12H-9ZM-6 53h12v50H-6Zm-18 47h48l-14 24h-21Z"/>
  <path d="M-9 85v15H9V85M-20 110h40" stroke-width="4"/>
  <path d="M-19 108h38M-10 78h20M-3 42h6" stroke="#ffba80" stroke-width="3"/>
  <circle cx="0" cy="4" r="3" fill="#ffc196" stroke="none"/>
</g>
{skyline[1]}{skyline[2]}
<path fill="#182343" d="M0 514h1440v46H0z"/>
<rect y="540" width="1440" height="280" fill="url(#tokyo-water)"/>
<g class="river-lights" fill="none" stroke-width="3" stroke-linecap="round">
  <path stroke="#ef9c85" stroke-dasharray="12 4 36 15 4 8 5 39 71 29" d="M-36 574h1530m-1501 7h1451M-71 611h1520M-52 653h1550M-20 693h1520M0 753h1460"/>
  <path stroke="#ffcd85" stroke-dasharray="2 5 22 14 5 8 11 3 68 35" d="M732 624h561M825 634h486M849 651h331M851 681h375M790 695h380M843 738h452"/>
</g>
<g transform="translate(0 550) skewY(-4)">
  <g class="arches">{piers}</g>
  <path d="M0 0h1440v27H0z" fill="#17243b"/>
  <path d="M0 3h1440M0 16h1440" stroke="#de866e" stroke-width="3"/>
  <path d="M0 9h1440" stroke="#9f706d" stroke-width="8" stroke-dasharray="2 9"/>
  <g class="electric">{wires}</g>
  <g class="flying">
    <use href="#tokyo-leading" x="-92"/>
    <use href="#tokyo-coach" x="606"/>
  </g>
  <path d="M0 0h1440" stroke="#ffc188" stroke-width="3"/>
</g>
<g class="parapet" stroke="#121b33" fill="none" stroke-width="11">
  <path d="M-60 784l1660-111m-1660 141 1660-111M-60 860l1660-111"/>
  <path d="M-60 837l1660-111" stroke-dasharray="8 113" stroke-width="115"/>
</g>
</svg>'''


def edition(lang, site):
    def t(zh, en, ja):
        return {'zh': zh, 'en': en, 'ja': ja}[lang]

    def url(path):
        return path if path.startswith("#") else local(lang, path)

    def links(items):
        return ''.join(f'<a href="{url(path)}">{label}</a>' for path, label in items)

    game = t('列車駕駛模擬器', 'Train Simulator', '電車運転シミュレーター')
    title = t('列車駕駛模擬器介紹｜台日路線遊戲實拍與美術演進',
              'Train Simulator in Taiwan and Japan | Gameplay and scenery',
              '電車運転シミュレーターの見どころ｜台湾と日本の車窓と風景の変遷') + ' | SecTools.tw'
    desc = t('從新幹線駕駛台到江之電的海景，翻看遊戲實拍，拖曳比較台日五組場景的美術變化。手機和電腦都能免費開車、搭乘或看電影模式。',
             'Sit in the Shinkansen cab, ride the Enoden coast and compare five before-and-after scenes. Drive, ride or watch in your browser, free on mobile and desktop.',
             '新幹線の運転台から江ノ電の海沿いまで。ゲーム画面を見ながら、台湾と日本の風景の変化を5組の画像で比較できます。スマホでもパソコンでも無料で遊べます。')
    canonical = site + url(PAGE)
    locale = LANG[lang]
    cover = '/art/about/yamanote-763-6-dusk.jpg'
    shots = [
        ('/art/about/shinkansen-depart.jpg', '/shinkansen/', 'N700S',
         t('新幹線駕駛台', 'Cab view', '新幹線の運転台'),
         t('東京站，等候發車', 'Tokyo Station, ready to depart', '東京駅、発車を待つ'),
         t('先看右下角的速限與煞車段位。想練習進站，在大廳選「單站練習」，試著把車頭停在指定位置。',
           'Check the speed limit and brake notch at the lower right. Try single-stop practice to learn where to begin braking.',
           '右下の制限速度とブレーキ段を確認。ひと駅だけの練習なら、ブレーキをかけ始める位置を何度も試せます。')),
        ('/art/scenery/shenao-bend-after.webp', '/pingxi/?trip=shenao', 'TW · TRA',
         t('深澳線', 'Shen’ao', '深澳線'),
         t('從瑞芳開進山林', 'Out of Ruifang, into the hills', '瑞芳から山あいへ'),
         t('列車沿著山壁轉彎，兩旁的枝葉收攏。留意枕木上忽明忽暗的樹影，彎道盡頭才會慢慢露出下一段軌道。',
           'Branches close in as the train rounds the hillside. Watch the shadows cross the sleepers and the next stretch of track emerge from the bend.',
           '山肌に沿って曲がると、木々の枝が線路の上にかぶさります。枕木に落ちる木陰の向こうに、カーブの先の線路が少しずつ見えてきます。')),
        ('/art/scenery/bench.webp', '/metro/', 'TW · MRT',
         t('捷運座位', 'Metro seat', 'MRTの座席'),
         t('往松山的藍色座椅', 'A seat on the way to Songshan', '松山行きの青い座席'),
         t('選「乘客視角」讓列車自動行駛。從車廂裡換個座位，看對面車門上方的吊環和下一站的月台。',
           'Let the train drive in passenger view. Change seats and look across the aisle as the next platform comes into view.',
           '乗客視点では列車が自動で走ります。席を移り、向かいのドアのつり革越しに次の駅のホームを眺めてみましょう。')),
        ('/art/scenery/shichiri-after.webp', '/enoden/', 'JP · ENODEN',
         t('江之電', 'Enoden', '江ノ電'),
         t('七里濱，左窗看海', 'Sea views from Shichirigahama', '七里ヶ浜、左の窓から海へ'),
         t('在電影模式選左窗。七里濱開往鎌倉高校前的路上，帆船會從樹影後面露出來。',
           'In cinema mode, choose the left window. Watch for sails between the trees on the way to Kamakurakōkōmae.',
           'シネマモードで左の窓を選択。七里ヶ浜から鎌倉高校前へ向かう途中、木々の間から白い帆が見えてきます。')),
        ('/art/about/yamanote-sotobori.jpg', '/yamanote/', 'JP · E235',
         t('山手線', 'Yamanote', '山手線'),
         t('站在竜閑櫻橋上等車', 'Trainspotting from Ryukan Sakura Bridge', '竜閑さくら橋から列車を待つ'),
         t('在電影模式的「設定」打開「沿線景點」，選「從竜閑櫻橋看列車過河」。列車駛過時，橋拱下還能看見日本橋川的水光。',
           'Open Scenic spots in cinema settings and select Trains from Ryukan Sakura Bridge. Look for reflections under the arch as the E235 rolls past.',
           'シネマモードの設定で「沿線の見どころ」から「竜閑さくら橋から見る列車」を選択。電車が通るアーチの下に日本橋川の水面が見えます。'))
    ]
    pairs = [
        ('/art/scenery/badouzi-{}.webp','/pingxi/?trip=shenao',
         t('深澳線・八斗子站', 'Shen’ao · Badouzi Station', '深澳線・八斗子駅'),
         t('原本筆直的岸邊，換成層層伸進海裡的岬角。把分隔線拉到左邊，能看到山側的林帶和遠方的島影。',
           'The straight shore gives way to a series of headlands. Drag left to see the trees on the hillside and an island offshore.',
           '一直線だった海岸に岬の重なりが生まれました。左に動かすと、山側の木立や沖の島影が見えます。')),
        ('/art/about/{}-shinkansen-2700-4-night.jpg','/shinkansen/',
         t('東海道新幹線・夜間車頭', 'Tokaido Shinkansen · After dark', '東海道新幹線・夜の先頭車'),
         t('同一段夜路，先看駕駛窗。新版把擋風玻璃、翼形頭燈與白色車鼻的明暗分開，轉折處多了一道柔光。',
           'Watch the windscreen. The new lighting separates the glass, wing-shaped lights and white nose, with a softer highlight along the curve.',
           '運転台の窓に注目。ガラスと翼のような前照灯、白い先頭部の明るさを描き分け、曲面に柔らかな光を加えました。')),
        ('/art/about/{}-haneda-725-7.jpg','/haneda/',
         t('京急空港線・蒲田高架', 'Keikyu Airport Line · Kamata', '京急空港線・蒲田の高架'),
         t('看列車右側的道路。車道線、路樹與廂型車讓人更容易看出高架橋和街道的距離。',
           'Look to the right of the tracks. Lane markings, street trees and delivery vans help convey the height of the viaduct.',
           '線路の右側へ。道路の白線、街路樹、配送車が加わり、高架と道路の高低差が伝わります。')),
        ('/art/about/{}-yamanote-760-7-night.jpg','/yamanote/',
         t('山手線・日本橋川夜景', 'Yamanote · Nihonbashi River', '山手線・日本橋川の夜景'),
         t('沿著第一節車廂看過去，綠色車門和車頭在夜裡更清楚了。高架下也能看見水面與車燈。',
           'Follow the leading car. The green doors and cab stand out under the bridge, with water and headlights visible below.',
           '先頭車に沿って見ると、夜でも緑のドアや車両前面がくっきり。高架の下には水面と車のライトが見えます。')),
        ('/art/scenery/shichiri-{}.webp','/enoden/',
         t('江之電・七里濱海岸', 'Enoden · Shichirigahama coast', '江ノ電・七里ヶ浜の海岸'),
         t('這次把視線放遠。海面上添了幾艘帆船，讓窗邊的樹、沿海公路和遠處的海有了前後距離。',
           'Look beyond the road. White sails give the distant sea a sense of depth as the trees pass the window.',
           '今度は遠くへ。海に浮かぶ白い帆を目印にすると、手前の木、海岸道路、遠くの海の奥行きが伝わります。')),
    ]
    thumb = gallery = ''
    sizes = ((1190, 808), (1100, 660), (1090, 660), (1100, 660), (1152, 672))
    for i,(photo,route,tag,label,heading,body) in enumerate(shots):
        w, h = sizes[i]
        thumb += f'<button type="button" aria-controls="view{i}"><img src="{photo}" width="148" height="86" loading="lazy" alt=""><span>{label}</span></button>'
        gallery += f'''<figure id="view{i}">
  <img src="{photo}" width="{w}" height="{h}" alt="{heading}" loading="lazy" decoding="async">
  <figcaption><div><small>{tag}</small><h3>{heading}</h3><p>{body}</p></div><a class="ride" href="{url(route)}">{t("試玩這條線","Try this line","この路線へ")}</a></figcaption>
</figure>'''
    prev, nxt = t('上一組','Previous pair','前の組'), t('下一組','Next pair','次の組')
    older, newer, compare = t('更新前','Before','更新前'), t('更新後','After','更新後'), t('對照','Compare','比較')
    options = frames = ''
    for i,(src,route,label,story) in enumerate(pairs,1):
        old,new = ('old','new') if src.endswith('jpg') else ('before','after')
        w,h = (1088,618) if src.endswith('jpg') else (1100,660)
        options += f'<option value="pair{i}">0{i}　{label}</option>'
        frames += f'''<figure id="pair{i}">
  <div class="pair">
    <img width="{w}" height="{h}" decoding="async" loading="lazy" src="{src.format(new)}" alt="{label} · {newer}">
    <img width="{w}" height="{h}" decoding="async" loading="lazy" src="{src.format(old)}" alt="{label} · {older}">
    <div class="divider" aria-hidden="true"><span></span></div>
    <span class="pair-status" hidden data-loading="{t('載入對照圖中…','Loading comparison…','画像を読み込み中…')}" data-failed="{t('圖片載入失敗','Image unavailable','画像を読み込めません')}"></span>
    <input type="range" min="0" max="100" value="50" aria-label="{label} · {compare}">
  </div>
  <figcaption><div class="controls">
    <button type="button" data-pos="100">{older}</button><button type="button" data-pos="50">{compare}</button><button type="button" data-pos="0">{newer}</button>
  </div><a href="{url(route)}">{t('試玩這條線','Try this line','この路線へ')}</a></figcaption>
  <h3>{label}</h3><p>{story}</p>
</figure>'''
    videos = ''
    for key,poster,caption in [
        ('uoe7EuVtslY','/art/scenery/view-phone-thsr.webp',t('試駕台灣高鐵與日本新幹線','Drive Taiwan HSR and Japan’s Shinkansen','台湾高鉄と日本の新幹線を運転')),
        ('Msi_5xJDEtM','/art/about/live-map.jpg',t('在即時地圖追蹤高鐵 0621 次','Follow THSR 0621 on the map','地図で高鉄0621列車を追跡'))]:
        direct = f'https://www.youtube.com/shorts/{key}'
        videos += f'''<figure>
  <div class="reel"><a href="{direct}" data-short="{key}" aria-label="{t('載入影片','Load video','動画を読み込む')} · {caption}">
    <img src="{poster}" loading="lazy" alt=""><span aria-hidden="true"></span>
  </a></div>
  <figcaption><h3>{caption}</h3><a href="{direct}" target="_blank" rel="noopener">{t('前往 YouTube','Open on YouTube','YouTube で見る')}</a></figcaption>
</figure>'''
    host = 'https://sectools.tw' + ('/en' if lang == 'en' else '')
    controls = [
        ('W', t('動力', 'Power', '力行'),
         t('先確認月台末端的開車燈。<span>依照發車提示，逐段推到 P&nbsp;檔。</span>',
           'Watch for the lamp at the end of the platform. Follow the departure prompt, then notch up to P.',
           'ホーム端の発車合図灯と画面の指示を確認し、P段へ一段ずつ進めます。')),
        ('N', t('回 N 檔', 'Neutral', 'N に戻す'),
         t('接近速限就回 N&nbsp;檔滑行。<span>下坡時，記得再看一眼速度表。</span>',
           'Coast in N as you approach the limit. Keep an eye on the speedometer on downhill grades.',
           '制限速度に近づいたらNに戻して惰行。下り坂では速度計にも気を配ります。')),
        ('S', t('煞車', 'Brake', 'ブレーキ'),
         t('留意停車距離，逐段煞車。<span>最後幾公尺用 B1、B2 微調。</span>',
           'Watch the distance to the stop. Brake in stages, then use B1 or B2 for the last few metres.',
           '停止位置までの距離を見ながら段階的にブレーキをかけ、最後の数メートルはB1・B2で微調整します。')),
        (t('空白鍵', 'Space', 'Space'), t('開門', 'Doors', 'ドア開'),
         t('抵達吉安，等車停穩再開門。<span>看看車頭離停車標還差幾公尺。</span>',
           'Stop fully at Ji’an before opening the doors. Check how close you came to the mark and try again.',
           '吉安駅で完全に停車してからドアを開けます。停止位置とのずれを確認して、次はもう少し近くへ。')),
    ]
    keymap = ''.join(f'<li><h4>{name}<kbd>{key}</kbd></h4><p>{body}</p></li>' for key,name,body in controls)
    choices = [
        ('/live/',t('即時列車地圖','Live train map','列車マップ'),
         t('輸入車站或車次，查看誤點與推估位置。台鐵、高鐵與北捷的資料來源不同，搭車前請核對營運單位公告。',
           'Search by station or train number for delays and estimated positions. Check the operator’s information before travelling.',
           '駅名や列車番号で遅延と推定位置を確認。乗車前は各社の案内もご確認ください。')),
        ('/track/',t('森町鐵道','Forest Rails','森町鉄道'),
         t('拖曳鋪軌、搭橋接客，再按發車。四季山城裡有 16 關等你解開。',
           'Lay track, bridge rivers and collect passengers across 16 puzzles. The clock starts when you depart.',
           '線路を引き、橋を架けて乗客を迎える全16ステージ。時計は発車から動きます。')),
        ('/dispatch/',t('夜班調度室','Night Dispatch','夜間指令室'),
         t('從港口到雪山，跟著節拍切換道岔，挑戰六個夜班。',
           'Switch points to the beat through six shifts, from the harbour to the snowy mountains.',
           '港から雪山まで、リズムに合わせて分岐を切り替え、6つの夜勤に挑戦。')),
        ('/trains/models/',t('列車模型館','Model railway','鉄道模型館'),
         t('在 3D 展示台細看車頭，或讓同一款列車在 2.5D 風景館裡行駛。兩館都能切換頭燈和車廂燈。',
           'Inspect the cab in the 3D studio or run the same train through a 2.5D landscape. Both galleries let you control the headlights and interior lights.',
           '3D展示台で先頭部を眺めたり、同じ車両を2.5Dジオラマで走らせたりできます。どちらでも前照灯と室内灯を切り替えられます。'))
    ]
    extra = ''.join(f'<a href="{url(href)}"><h3>{heading}</h3><p>{txt}</p></a>' for href,heading,txt in choices)
    more = links([
        ('/lofi/',t('鐵道放映室','Railway Lo-fi','鉄道シアター')),
        ('/taiwan/',t('台灣鐵道旅行','Taiwan routes','台湾の鉄道旅')),
        ('/metro/',t('捷運導覽','Metro guide','MRTガイド')),
        ('/japan/',t('日本鐵道路網','Japan rail map','日本の鉄道路線図')),
        ('/trains/',t('列車圖鑑','Train guide','車両図鑑')),
        ('/museum/',t('鐵道歷史館','Rail history','鉄道の歴史')),
        ('/cab/',t('駕駛設備','Cab controls','運転台')),
        ('/bento/',t('鐵路便當','Railway bento','駅弁図鑑')),
        ('/zero/',t('零號列車','Train Zero','零号列車'))
    ])
    schema = compact({'@context':'https://schema.org','@graph':[{
        '@type':'AboutPage','url':canonical,'name':title,'inLanguage':locale,'description':desc,
        'image':site+cover,'mainEntity':{'@type':'VideoGame','name':game,'url':site+url('/'),'isAccessibleForFree':True,
            'author':[{'@type':'Person','name':'陳勝舢','alternateName':'Sheng-Shan Chen'},
                      {'@type':'Person','name':'蔡宗霖'}]}
    }]})
    bridge = Path(__file__).with_name('about_bridge.svg').read_text(encoding='utf-8')
    shared=bridge[bridge.index('<defs>'):bridge.index('</defs>')+7]
    bridge=bridge.replace('  '+shared,'').replace(shared,'')
    pause = t('暫停插畫動畫','Pause animation','アニメーションを一時停止')
    play = t('播放插畫動畫','Play animation','アニメーションを再生')
    return f'''<!doctype html>
<html lang="{locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canonical}">{alternatives(site,PAGE)}
<meta property="og:type" content="website"><meta property="og:url" content="{canonical}">
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(desc)}">
<meta property="og:image" content="{site+cover}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#102738">
<link rel="icon" href="/icons/icon.svg">
<link rel="stylesheet" href="/css/locale.css">
<link rel="stylesheet" href="/css/scenery-update.css?v=2026122902">
<link rel="stylesheet" href="/css/about.css?v={REV}">
<script defer src="/js/locale.js"></script>
<script defer src="/js/scenery-update.js?v=2026122902"></script>
<script defer src="/js/about.js?v={REV}"></script>
<script defer src="/js/site-version.js?v=2027010301"></script>
{SUPPORT_SCRIPT}
<script type="application/ld+json">{schema}</script>
</head>
<body>
<div class="reading-progress" aria-hidden="true"></div>
<button id="motion" hidden data-pause="{pause}" data-play="{play}" aria-label="{pause}"></button>
<header><a href="{url('/')}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{game}</a>{switch(lang,PAGE)}</header>
<main>
<div class="lead sketch">
  <div class="motes" aria-hidden="true"></div>
  <div class="inner">
    <div class="intro">
      <div class="issue">{t('遊戲介紹　／　台灣・日本','GAME GUIDE　/　TAIWAN & JAPAN','ゲーム紹介　／　台湾・日本')}</div>
      <h1>{t('從駕駛席<br><strong>看台日鐵道</strong>','From the cab<br><strong>Taiwan &amp; Japan</strong>','運転席から見る<br><strong>台湾と日本の鉄道</strong>')}</h1>
      <p>{t('<span>東京站出發。</span><span>過了這座橋，</span><span>下一站就是神田。</span>','Leaving Tokyo Station. Across the bridge, the next stop is Kanda.','<span>東京駅を出発。</span><span>橋を渡れば、</span><span>次は神田です。</span>')}</p>
      <nav>{links([('/',t('開始駕駛','Drive','運転する')),('#practice',t('第一站','First stop','運転入門')),('#evolution',t('美術演進','Compare','新旧比較')),('#shorts',t('試玩影片','Shorts','プレイ動画'))])}</nav>
    </div>
    <figure>{tokyo_title(shared)}<figcaption>JR {t('山手線　東京 — 神田','Yamanote Line　Tokyo — Kanda','山手線　東京 — 神田')}</figcaption></figure>
  </div>
  <a class="read" href="#views">{t('往下看','Explore','続きを見る')}</a>
</div>
<div class="reading">
  <section id="views">
    <div class="chapter">01　/　ON BOARD</div>
    <h2>{t('今天，想坐在哪裡？','Where would you sit?','今日は、どの席に座りますか？')}</h2>
    <p>{t('從東京站的駕駛室望出去，兩條鋼軌筆直伸向前方。鬆開煞車、推上動力，月台的柱子一根根往後退。一路上要看號誌、守速限，進站時還得把車頭對準停車標。',
      'Two rails stretch ahead of the cab at Tokyo Station. Release the brakes, notch up the power and watch the platform pillars slip past. Read the signals, stay within the speed limit and stop at the marker.',
      '東京駅の運転台から、まっすぐに伸びる二本のレールが見えます。ブレーキを緩めて力行すると、ホームの柱が一本ずつ後ろへ。信号と制限速度を確かめながら、停止位置にぴたりと合わせます。')}</p>
    <p>{t('也有只想看海的時候。換到江之電的窗邊，或從橋上等一班山手線。乘客視角和電影模式會自動行駛。點選下方實拍，換個位置看看。',
      'Some days you just want to see the sea. Take a window seat on the Enoden or wait on a bridge for the Yamanote Line. Passenger and cinema modes drive for you. Pick a view below.',
      '海だけを見ていたい日は、江ノ電の窓際へ。橋の上から山手線を待つこともできます。乗客視点とシネマモードなら自動運転。下のゲーム画面から、お好きな席をどうぞ。')}</p>
    <div class="contact" role="group" aria-label="{t('切換場景','Choose a scene','場面を選ぶ')}">{thumb}</div>
    <div class="stills" aria-live="polite">{gallery}</div>
    <article id="practice" aria-labelledby="practice-title">
      <div class="trial">
        <div class="stub">{t('花東線　／　單站練習','Hualien Line　/　Practice','花東線　／　ひと駅の練習')}</div>
        <h3 id="practice-title">{t('第一站，吉安','Next stop, Ji’an','次は吉安駅')}</h3>
        <p>{t('從花蓮到吉安，只有 3.4&nbsp;公里。先別急著趕時間，試著讓車頭剛好停在停車標前。',
          'The departure lamp lights up. Ji’an is just 3.4&nbsp;km away. Take your time on this first run and see if you can bring the cab right up to the stop marker.',
          'ホームの端で発車合図灯が点きました。次の吉安駅まで、わずか3.4&nbsp;km。最初は時間を気にせず、停止位置目標にぴたりと合わせてみましょう。')}</p>
        <div class="segment sketch" aria-hidden="true">
          <b>{t('花蓮','Hualien','花蓮')}</b>
          <div><svg viewBox="0 0 106 28"><g fill="currentColor"><path d="M1 22V8q1-3 5-3h43l3 3v14Zm53 0V8l3-3h37q5 0 7 5l4 9-2 3ZM9 3h18V1H9zm54 0h18V1H63z"/><path d="M5 23h10v3H5zm33 0h10v3H38zm21 0h10v3H59zm31 0h10v3H90z"/></g><path d="M4 16v-6h7v6Zm91-6h3l3 6h-6Z" fill="#fff4ce"/><path stroke="#fff4ce" stroke-width="6" stroke-dasharray="6 3" d="M15 13h33m10 0h33"/><path stroke="#f2b94e" stroke-width="2" d="M1 19h51m2 0h50"/></svg></div>
          <b>{t('吉安','Ji’an','吉安')}</b>
        </div>
      </div>
      <div class="keymap">
        <p>{t('手機點畫面上的按鈕，電腦也能用鍵盤。','Tap the on-screen controls or use the keys below.','画面のボタンか、パソコンのキーで操作できます。')}</p>
        <ol>{keymap}</ol>
        <div class="trial-end">
          <p>{t('想一步步跟著開？進入花東線，在「駕駛指南」選「新手教學」。',
            'For a guided run, open the Hualien Line and choose Tutorial under Learn.',
            '手順に沿って練習するなら、花東線の「運転ガイド」から「入門ガイド」へ。')}</p>
          <a href="{url('/hualien/')}" class="ride">{t('試開花東線','Try the Hualien Line','花東線を運転')}</a>
        </div>
      </div>
    </article>
  </section>
</div>
<div class="crossing sketch">{bridge}</div>
<div class="paper">
  <section id="evolution" class="album reading">
    <div class="chapter">02　/　BEFORE &amp; AFTER</div>
    <h2>{t('那段海岸，後來變了樣','The changing coastline','あの海岸が変わるまで')}</h2>
    <p>{t('八斗子站旁的海，最早只有一條筆直的岸線。後來我們加上岬角和遠方的小島。再坐回車廂，往窗外一看，才感覺得到海有多遠。',
      'At first, the sea at Badouzi ended at a single straight shore. We added a series of headlands and a small island offshore. From the carriage window you could finally feel the distance.',
      '八斗子駅のそばの海は、最初は一直線の海岸でした。そこに岬を重ね、沖に小さな島を描きました。車窓から眺めたとき、ようやく海の奥行きが感じられたのです。')}</p>
    <p>{t('左右拖曳白線，比較海岸、車燈和街道的改變。選單裡有五組畫面，左側是早期版本，右側是更新後的遊戲實拍。',
      'Drag the white line to see how the coast, headlights and streets changed. Choose from five pairs, with the earlier build on the left and the update on the right.',
      '白い線を左右に動かすと、海岸や前照灯、街並みの変化が分かります。全5組のうち、左が旧版、右が更新後のゲーム画面です。')}</p>
    <div class="picker"><button aria-label="{prev}" data-step="-1"><i></i></button><select aria-label="{compare}">{options}</select><button aria-label="{nxt}" data-step="1"><i></i></button></div>
    <div class="frames" aria-live="polite">{frames}</div>
    <aside><a href="{url('/updates/scenery/')}">{t('翻閱前一期・台日 22 組風景對照','Previous issue · Compare 22 views','前号を読む・台湾と日本の風景22組')}</a>
    <small>{t('沿線地形與建物經過簡化。遊戲畫面不代表現場實景。','Routes and scenery are simplified for gameplay.','地形や建物はゲーム用に簡略化しています。')}</small></aside>
  </section>
</div>
<div class="reading">
  <section id="shorts">
    <div class="chapter">03　/　YOUTUBE SHORTS</div>
    <h2>{t('從駕駛台到即時地圖','From the cab to the map','運転台から列車マップへ')}</h2>
    <p>{t('第一支影片帶你試開台灣高鐵和日本新幹線。第二支換個角度，輸入 0621 次，看地圖怎麼跟著高鐵走。',
      'Try driving Taiwan HSR and Japan’s Shinkansen in the first short. In the second, follow train 0621 across Taiwan on the live map.',
      '1本目は台湾高鉄と日本の新幹線の運転。2本目は列車番号「0621」を入力して、地図上で台湾高鉄を追いかけます。')}</p>
    <p>{t('點封面才會連線到 YouTube 載入播放器。第二支封面取自時刻表回放。',
      'Select a cover to load the YouTube player. The second cover shows a timetable replay of the live map.',
      '表紙を押すと YouTube のプレーヤーを読み込みます。2本目の表紙は時刻表の再生画面です。')}</p>
    <div class="reels">{videos}</div>
    <div class="source">© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a></div>
  </section>
  <section id="explore">
    <div class="chapter">04　/　BEYOND THE CAB</div>
    <h2>{t('離開駕駛室，還能去哪？','Beyond the cab','運転席を離れたら')}</h2>
    <img src="/art/enoden.webp" width="1254" height="414" loading="lazy" alt="{t('江之電沿海行駛的插畫','Illustration of the Enoden by the sea','海沿いを走る江ノ電のイラスト')}">
    <p>{t('列車進站以後，換你站在道岔旁，決定下一班車往哪裡走。也可以和朋友一起，把心裡想了很久的路線鋪在模型桌上。',
      'Once the train pulls in, take charge of the points and decide where the next service goes. Or join a friend at the model railway table and lay the line you’ve always wanted to build.',
      '列車が着いたら、今度は分岐器を切り替えて次の列車の行き先を決める番です。仲間と模型のテーブルを囲んで、思い描いていた路線を敷くのもいいですね。')}</p>
    <a href="{url('/games/')}" class="ride">{t('走進鐵道遊樂室','Explore the games','鉄道の遊び場へ')}</a>
    <div class="extras">{extra}</div><div class="more">{more}</div>
  </section>
  <section class="last">
    <h2>{t('下一班，換你開。','Your turn to drive.','次は、あなたの番です。')}</h2>
    <p>{t('手機、電腦打開就能玩，免費免安裝。','Play free in your browser on mobile or desktop.','スマホでもパソコンでも、インストール不要で無料です。')}</p>
    <a class="ride" href="{url('/')}">{t('選一條路線','Choose a route','路線を選ぶ')}</a>
    <a class="letter" href="#credits">{t('認識作者與回報問題','Meet the creators and send feedback','作者紹介とお問い合わせ')}</a>
  </section>
</div>
<div class="paper">
  <section id="credits" class="reading" aria-labelledby="credits-title">
    <div class="postcard">
      <div class="portrait">
        <img loading="lazy" decoding="async" src="/thanks/conductor.webp" width="1672" height="941" alt="{t('晨光中的女列車長在月台敬禮','An illustrated conductor salutes in the morning light','朝日の中で敬礼する車掌のイラスト')}">
      </div>
      <div class="note">
        <div class="chapter">05　/　CREDITS</div>
        <h2 id="credits-title">{t('給一起搭車的你','To our fellow travellers','一緒に旅をするあなたへ')}</h2>
        <p>{t('謝謝你在這裡停一站。下一次開車，如果發現一面不對勁的號誌，或是想起哪一段窗景，希望你能告訴我們。',
          'Thank you for stopping here. If a signal looks out of place, or there’s a stretch of track you’d love to see from the cab, we’d love to hear from you.',
          '途中下車してくださって、ありがとうございます。気になる信号や、いつか運転席から見てみたい景色があれば、ぜひ教えてください。')}</p>
        <p class="byline">{t('<b>作者：陳勝舢、蔡宗霖</b>','<b>Created by <bdi>Sheng-Shan Chen</bdi> <bdi>and 蔡宗霖</bdi></b>','<b>作者　陳勝舢・蔡宗霖</b>')} <span>© 2026–2027</span></p>
        <div class="post-links">
          <a href="{url('/thanks/')}">{t('特別致謝・讀一封給未來列車長的信','Special thanks · A letter to a future conductor','特別な感謝を込めて・未来の車掌への手紙')}</a>
          <a href="https://www.twitch.tv/xiexiegoodboy" target="_blank" rel="noopener noreferrer">{t('到 Twitch 跟宗霖打聲招呼','Visit xiexiegoodboy on Twitch','Twitchで宗霖に会いに行く')}</a>
        </div>
      </div>
    </div>
    <div class="project">
      <div>
        <h3>{t('一起把鐵道做得更好','Help shape the railway','一緒に鉄道を育てる')}</h3>
        <p>{t('歡迎回報問題，或告訴我們你想開哪條線。也歡迎到 GitHub 給我們一顆星，謝謝！',
          'Report a bug or suggest a new line. If you enjoy the simulator, we’d appreciate a star on GitHub. Thank you!',
          '不具合のご報告や新しい路線のご提案をお待ちしています。気に入ったら、GitHubでスターを付けていただけるとうれしいです。')}</p>
        <div class="post-links">
          <a href="{url('/report/')}">{t('回報問題','Report an issue','不具合の報告')}</a>
          <a href="https://github.com/stwater20/train" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="{host}/support" target="_blank" rel="noopener noreferrer">{t('小額贊助','Donate','少額で応援')}</a>
        </div>
      </div>
      <div>
        <h3>{t('遊戲資料與隱私','Game data and privacy','ゲームデータとプライバシー')}</h3>
        <p>{t('遊戲進度、偏好與查車紀錄都存在瀏覽器裡。清除網站資料前，請先備份進度。在 GitHub 回報的問題會公開。',
          'Progress, preferences and recent searches are stored in this browser. Back up your progress before clearing site data. GitHub issues are public.',
          '進行状況、設定、検索履歴はこのブラウザに保存されます。サイトデータを消す前に進行状況をバックアップしてください。GitHubの報告内容は公開されます。')}</p>
        <div class="post-links">
          <a href="{url('/privacy/')}">{t('本機資料說明','Storage','端末のデータ')}</a>
          <a href="{host}/privacy-policy" target="_blank" rel="noopener noreferrer">{t('隱私權政策','Privacy','プライバシーポリシー')}</a>
          <a href="https://sectools.tw/tools" target="_blank" rel="noopener noreferrer">{t('更多工具','More tools','ツール一覧')}</a>
        </div>
      </div>
    </div>
  </section>
</div>
</main>
<footer>
  <a href="{url('/')}">{t('回出發大廳','Back to the lobby','出発ロビーへ')}</a>
  <a data-site-version href="https://github.com/stwater20/train/tags">{t('版本紀錄','Versions','バージョン履歴')}</a>
  <span>{t('由 ','Designed and maintained by ','設計・運営　')}{brand('guide',lang)}{t(' 設計與維護','','')}</span>
</footer>
</body></html>
'''


def generate(root, site):
    urls = ''
    refs = alternatives(site,PAGE).replace('<link ', '<xhtml:link ').replace('">','"/>')
    for lang in LANG:
        path = local(lang,PAGE)
        write(Path(root)/path.strip('/')/'index.html', edition(lang,site))
        urls += f'\n  <url><loc>{site+path}</loc><lastmod>2027-01-02</lastmod>{refs}</url>'
    return urls


if __name__ == '__main__':
    generate(Path(__file__).resolve().parents[1], 'https://train.sectools.tw')
