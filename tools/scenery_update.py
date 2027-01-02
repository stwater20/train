"""Generate the illustrated update using captured game frames, with no live APIs."""
from pathlib import Path
from metro import brand
from i18n import LANG, local, alternatives, compact, switch, write

PATH = '/updates/scenery/'
REV = '2027010301'
DATE = '2026-12-29'
TITLE = ('車窗外的新風景', 'A new view from the train', '車窓に広がる新しい景色')

# image key, playable route, caption in each edition. The first ten pairs are
# from the previous round, with identical locations on the two sides.
PREVIOUS = [
    ('kasai','keiyo','京葉線・葛西臨海公園的摩天輪','Keiyō Line · Kasai Rinkai Park','京葉線・葛西臨海公園の観覧車'),
    ('shichiri','enoden','江之電・七里濱的帆船','Enoden · Sails off Shichirigahama','江ノ電・七里ヶ浜のヨット'),
    ('moat','chuo','中央線快速・外濠夜櫻','Chūō Rapid · Cherry trees along the moat','中央線快速・外濠の夜桜'),
    ('akiba','yamanote','山手線・入夜的秋葉原','Yamanote Line · Akihabara at night','山手線・夜の秋葉原'),
    ('kamata','haneda','京急空港線・蒲田高架','Airport Line · Above Kamata','京急空港線・蒲田の高架'),
    ('tower','shinkansen','東海道新幹線・東京鐵塔','Tōkaidō Shinkansen · Tokyo Tower','東海道新幹線・東京タワー'),
    ('yatsu','keikyu','京急本線・八ツ山橋上空','Keikyū Main Line · Above Yatsuyamabashi','京急本線・八ツ山橋の上空'),
    ('soundwall','thsr','台灣高鐵・高架隔音牆','Taiwan HSR · Sound barriers','台湾高鉄・高架の防音壁'),
    ('river','thsr','台灣高鐵・黃昏的河灘','Taiwan HSR · Riverbed at sunset','台湾高鉄・夕暮れの河原'),
    ('farm','thsr','台灣高鐵・平原上的燈火','Taiwan HSR · Lights across the plain','台湾高鉄・平野にともる灯り'),
]
LATEST = [
    ('guandu','tamsui','淡水線・黃昏的關渡大橋','Tamsui Line · Guandu Bridge at sunset','淡水線・夕暮れの関渡大橋'),
    ('apron','airport','桃園機捷・機場周邊','Airport MRT · Approaching the airport','桃園空港MRT・空港のそばで'),
    ('kanda','yamanote','山手線・東京往神田的空拍','Yamanote Line · Flying towards Kanda','山手線・神田へ向かう空撮'),
    ('shrine','keikyu','京急本線・品川神社的石階','Keikyū Main Line · Shinagawa Shrine','京急本線・品川神社の石段'),
    ('koshigoe','enoden','江之電・腰越商店街','Enoden · The shops of Koshigoe','江ノ電・腰越の商店街'),
    ('arakawa','keiyo','京葉線・跨過荒川','Keiyō Line · Across the Arakawa','京葉線・荒川を渡る'),
    ('zhaoping','alishan','阿里山林鐵・清晨的沼平站','Alishan Forest Railway · Dawn at Zhaoping','阿里山森林鉄路・朝の沼平駅'),
    ('shifen','pingxi','平溪線・十分老街的夜色','Pingxi Line · Shifen Old Street at night','平渓線・夜の十分老街'),
]


GALLERY = [
    ('kasai','京葉線・葛西臨海公園夜景','Keiyō Line · Kasai Rinkai Park at night','京葉線・葛西臨海公園の夜景'),
    ('sagami','江之電・相模灣與富士山','Enoden · Sagami Bay and Mt. Fuji','江ノ電・相模湾と富士山'),
    ('crossing','江之電・鎌倉高校前平交道','Enoden · Kamakurakōkōmae crossing','江ノ電・鎌倉高校前の踏切'),
    ('street','江之電・腰越的路面軌道','Enoden · Street running in Koshigoe','江ノ電・腰越の併用軌道'),
    ('kanda','山手線・神田站','Yamanote Line · Kanda Station','山手線・神田駅'),
    ('kitashinagawa','京急本線・北品川站','Keikyū Main Line · Kitashinagawa Station','京急本線・北品川駅'),
    ('chuo','中央線快速・沿岸燈影','Chūō Rapid · Reflections on the water','中央線快速・水辺の灯り'),
    ('tower','東海道新幹線・東京鐵塔','Tōkaidō Shinkansen · Tokyo Tower','東海道新幹線・東京タワー'),
    ('phone-keiyo','京葉線','Keiyō Line','京葉線'),
    ('phone-haneda','京急空港線','Keikyū Airport Line','京急空港線'),
    ('phone-keikyu','京急本線','Keikyū Main Line','京急本線'),
    ('phone-chuo','中央線快速','Chūō Rapid','中央線快速'),
    ('phone-thsr','台灣高鐵','Taiwan HSR','台湾高鉄'),
]


def generate(root,site):
    tags=alternatives(site,PATH)
    xhtml=tags.replace('<link','<xhtml:link').replace('>','/>')
    urls=[]
    for n,lang in enumerate(LANG):
        def t(*values):
            return values[n]

        home=local(lang,'/')
        url=site+local(lang,PATH)
        name=t('列車駕駛模擬器','Train Simulator','列車運転シミュレーター')
        title=TITLE[n]
        intro=t('這次換你坐捷運。坐在車門旁，抬頭看吊環，或隔著走道看對面的窗景。想去日本，試試搭江之電穿過腰越商店街。',
                'Take a seat on the Taipei Metro and look out across the aisle. Or head to Japan and ride the Enoden past the shopfronts of Koshigoe.',
                '台北のMRTに座って、通路の向こうの窓を眺めてみませんか。日本では、江ノ電の運転台から腰越の商店街を楽しめます。')
        desc=t('列車駕駛模擬器大更新。全線都有乘客座位視角，滑動比較台灣與日本共 22 組遊戲實景，從深澳線、關渡大橋到東京灣。',
               'Try a seat on any line and compare 22 pairs of in-game screenshots from Taiwan and Japan, from Guandu Bridge to Tokyo Bay.',
               '全路線で着席視点を体験。関渡大橋、十分老街、東京湾など、台湾と日本の車窓を22組のゲーム画面で見比べられます。')
        seo=t('捷運乘客座位視角與台日沿線風景大更新','Seated metro views and railway scenery in Taiwan and Japan','MRTの着席視点と台湾・日本の車窓アップデート')
        photo=site+'/art/scenery/cover.jpg'
        schema=compact({'@context':'https://schema.org','@graph':[{
            '@type':'Article','headline':seo,'url':url,'inLanguage':LANG[lang],
            'datePublished':DATE,'image':photo,'description':desc,
            'author':{'@type':'Organization','name':'SecTools.tw','url':'https://sectools.tw/'}}]})
        urls.append(f'\n  <url><loc>{url}</loc><lastmod>{DATE}</lastmod>{xhtml}</url>')
        before=t('更新前','Before','更新前')
        after=t('更新後','After','更新後')
        both=t('對照','Split','比較')
        play=t('試玩這條線','Try this line','この路線で遊ぶ')
        compare=t('拖曳分隔線，或點選下方按鈕切換整張畫面。','Drag the divider or choose a full view below.','境界線を動かすか、下のボタンで画面を切り替えられます。')
        def frames(items):
            shots=[]
            for key,*labels in items:
                src=f'/art/scenery/view-{key}.webp'
                w,h=(390,441 if key=='phone-chuo' else 844) if key.startswith('phone-') else (1100,660)
                shots.append(f'<a href="{src}"><img width="{w}" height="{h}" src="{src}" alt="" loading="lazy">{t(*labels)}</a>')
            return ''.join(shots)

        def album(key,items,heading,body):
            options=[]
            figures=[]
            for i,(image,route,*titles) in enumerate(items):
                caption=t(*titles)
                game=home+route+'/'
                if key=='shenao':
                    game+='?trip=shenao'
                loc=f'/art/scenery/{image}'
                w,h=(1060,291) if image in ('moat','akiba','kamata','tower') else (1280,800) if route=='thsr' else (1100,660)
                options.append(f'<option value="{image}">{i+1:02}　{caption}</option>')
                figures.append(f"""<figure id="{image}">
  <div class="pair">
    <img width="{w}" height="{h}" loading="lazy" decoding="async" src="{loc}-after.webp" alt="{caption} · {after}">
    <img width="{w}" height="{h}" loading="lazy" decoding="async" src="{loc}-before.webp" alt="{caption} · {before}">
    <div class="divider" aria-hidden="true"><span></span></div>
    <input aria-label="{caption} · {both}" type="range" min="0" max="100" value="50">
  </div>
  <figcaption><div class="controls">
    <button type="button" data-pos="100">{before}</button><button type="button" data-pos="50" aria-pressed="true">{both}</button><button type="button" data-pos="0">{after}</button>
  </div><a href="{game}">{play}</a></figcaption>
  <h3>{caption}</h3>
</figure>""")
            return f"""<section id="{key}" class="album">
<h2>{heading}</h2><p>{body}</p>
<div class="picker">
<button type="button" aria-label="{t('上一組','Previous pair','前の写真')}" data-step="-1"><i></i></button>
<select aria-label="{heading}">{''.join(options)}</select>
<button type="button" aria-label="{t('下一組','Next pair','次の写真')}" data-step="1"><i></i></button>
</div>
<div class="frames">{''.join(figures)}</div>
<small>{compare}</small>
</section>"""

        coast=album('shenao',[
            ('badouzi','pingxi','八斗子站・從山側看海灣','Badouzi · Over the bay','八斗子駅・山側から望む海'),
            ('shenao-bend','pingxi','出瑞芳・快速道路下的彎道','Ruifang · The curve below the expressway','瑞芳を出て高架道路の下へ'),
            ('shenao-tunnel','pingxi','深澳隧道・進洞前的林蔭','Shen’ao Tunnel · The wooded approach','深澳トンネル・木々の間から'),
            ('haikeguan','pingxi','海科館站・前方是第一號隧道','Haikeguan · Tunnel No. 1 ahead','海科館駅・前方に第1トンネル')],
            t('深澳線，出隧道才看見海','Shen’ao Line · The sea beyond the tunnel','深澳線、トンネルを抜けると海'),
            t('這四組是製作中的初稿與新版，截在同一里程。從瑞芳出發，經過兩處平交道和深澳隧道。海科館開車後選「看左邊」，穿過第一號隧道，等屋頂與樹梢讓出一片海。',
              'Four views at the same distances in an early draft and the finished scene. Pass two crossings and Shen’ao Tunnel. After Haikeguan, look left as the sea comes into view beyond Tunnel No. 1.',
              '制作途中の初稿と新版を同じキロ程で比較。瑞芳から二つの踏切と深澳トンネルを通り、海科館を出たら左の窓へ。第1トンネルを抜けると、家並みと木々の向こうに海が広がります。'))
        first=album('now',LATEST,t('第三輪的 8 處新風景','Eight stops on this update','今回の更新から8か所'),
            t('往淡水時往左看，紅色橋拱會從河面上方掠過。換到京急本線，從北品川出發，接近新馬場前留意右邊的石鳥居。',
              'Look left on the way to Tamsui for the red arches over the river. On the Keikyū Main Line, look right between Kita-shinagawa and Shimbamba for a stone torii.',
              '淡水に向かう列車の左には、川を渡る赤いアーチ。京急本線では北品川を出て新馬場に着く手前、右手に石の鳥居が見えます。'))
        second=album('previous',PREVIOUS,t('回看上一輪的 10 組對照','Ten comparisons from the previous update','前回の更新を10組の画面で振り返る'),
            t('同樣從京葉線右窗看出去，原先幾乎只看得見摩天輪的側邊。轉到黃昏，現在能看清整圈車廂。也可以選中央線看夜櫻，或坐高鐵看河灘與田間燈火。',
              'The right window on the Keiyō Line once showed the wheel almost edge-on. Now the whole ring comes into view. Compare the cherry trees on the Chūō Line or the evening lights along Taiwan High Speed Rail.',
              '京葉線の右窓からは、以前は観覧車がほぼ真横に見えていました。今は夕空に浮かぶ輪を見渡せます。中央線の夜桜や台湾高鉄の沿線にともる灯りも比べてみてください。'))
        write(Path(root)/local(lang,PATH).strip('/')/'index.html',f"""<!doctype html>
<html lang="{LANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{seo}｜{name} | SecTools.tw</title>
<meta name="description" content="{desc}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{tags}
<meta property="og:url" content="{url}"><meta property="og:title" content="{seo}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{photo}"><meta property="og:type" content="article"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg?v=2026122106"><link rel="stylesheet" href="/css/locale.css">
<link rel="stylesheet" href="/css/scenery-update.css?v={REV}"><script defer src="/js/locale.js"></script><script defer src="/js/scenery-update.js?v={REV}"></script>
<script type="application/ld+json">{schema}</script></head><body class="scenery-story">
<header><a href="{home}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{name}</a>{switch(lang,PATH)}</header>
<main>
<article>
<div class="cover">
<div><div class="issue"><time datetime="{DATE}">2026.12.29</time>　{t('遊戲更新','Game update','ゲーム更新')}</div>
<h1>{title}</h1><p>{intro}</p>
<nav><a href="#shenao">{t('深澳線 4 組','Shen’ao · 4 views','深澳線の4組')}</a><a href="#now">{t('本次 8 組對照','8 new comparisons','今回の8組')}</a><a href="#previous">{t('上一輪 10 組','10 earlier views','前回の10組')}</a><a href="#sit">{t('乘客座位','Take a seat','乗客の座席')}</a><a href="{home}about/">{t('遊戲實景','Game preview','ゲーム紹介')}</a></nav></div>
<img width="1100" height="660" fetchpriority="high" src="/art/scenery/cover.jpg" alt="{t('京葉線的夜間電影模式','Night cinema on the Keiyō Line','京葉線の夜景')}">
</div>
<div class="reading">
{coast}
{first}
<section id="sit">
<h2>{t('從捷運到新幹線，每條路線都能入座','Take a seat on any line, from the metro to the Shinkansen','MRTから新幹線まで、全路線で座席へ')}</h2>
<p>{t('選好搭乘區間，點「乘客視角」，列車會自動駕駛。拖曳畫面就能轉頭或抬頭。點「換座」換到另一邊，切到窗邊或車廂後，點「座位」就能坐回去。',
       'Choose a section and select Passenger view for an automatic ride. Drag to look around or up. Use Swap to move to the other side. After a window or aisle view, choose Sit to return.',
       '区間を選んで「乗客視点」を押すと、自動運転で出発します。画面をドラッグして見回したり、「席替え」で反対側に移ったりできます。窓や通路に切り替えた後は「着席」で戻れます。')}</p>
<picture><source width="390" height="844" media="(max-width:520px)" srcset="/art/scenery/mobile.webp"><img width="1090" height="660" loading="lazy" src="/art/scenery/bench.webp" alt="{t('松山新店線 C381 型的座位視角','Seated on the Songshan–Xindian Line C381','松山新店線C381型の着席視点')}"></picture>
<a class="ride" href="{home}metro/drive/?line=g&amp;start=G01&amp;end=G03">{t('搭捷運從新店到七張','Ride from Xindian to Qizhang','新店から七張まで乗る')}</a>
</section>
{second}
<details class="album-extra">
<summary>{t('上一輪相簿・沿線取景 8 張、手機直式 5 張','Previous gallery · 8 landscapes and 5 phone views','前回のアルバム・沿線の風景8枚とスマホ縦画面5枚')}</summary>
<p>{t('點圖可看大圖。','Select an image to see it full size.','画像を選ぶと大きく表示できます。')}</p>
<div>{frames(GALLERY[:8])}</div>
<div class="portraits">{frames(GALLERY[8:])}</div>
</details>
<aside><p>{t('圖片來自遊戲實際畫面。路線里程、建築位置和燈光經過取景調整，部分截圖為手機尺寸模擬。','These are in-game captures, including simulated phone screens. Distances, buildings and lighting are adapted for the game.','画像はゲーム画面です。スマートフォンの表示は一部ブラウザーで再現し、距離、建物の位置や照明はゲーム用に調整しています。')}</p>
<a href="{home}">{t('回到出發大廳','Back to the lobby','出発ロビーへ')}</a></aside>
</div>
</article></main><footer>{brand('guide',lang)}</footer></body></html>
""")
    return ''.join(urls)
