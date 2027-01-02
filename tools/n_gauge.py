"""Localized opening and instructions for the N gauge model railway."""
from html import escape
from pathlib import Path
from urllib.parse import urljoin

from i18n import LANG, NATIVE, REV, alternatives, compact, local, write
from metro import brand

PATH = '/n-gauge/'
ART = '/og/n-gauge.jpg'
VERSION = '2027010503'
NAMES = {'zh': 'N 規鐵道', 'en': 'N Gauge Railway', 'ja': 'Nゲージ鉄道'}
COPY = {
    'zh': {
        'title': '線上鐵道模型遊戲，和朋友鋪軌、開火車',
        'alt': '紅白色的 N 規模型列車駛過溪上的紅色鋼橋',
        'description': '在手機或電腦上玩 N 規鐵道模型。和朋友一起鋪軌、布置風景，從車庫放上自己的列車，切到駕駛室看風景。也能用 9 mm 軌距的精密工作台設計環線、試車。',
        'intro': '和朋友一起鋪軌，開自己的列車。',
        'buttons': ('回首頁', '開啟聲音', '關閉聲音', '重播', '開始遊戲', '精密鋪軌', '選擇玩法', '切換語言'),
        'guide': '開出你的第一班車',
        'lead': '第一次玩，先在現有的軌道上跑一圈，再決定下一站要蓋在哪裡。',
        'steps': [
            ('編一列自己的車', '停穩後打開「車庫」，點「改這列」，從單輛機車到 12 輛長列車都能混搭。要分開跑兩列，可先在車庫預覽並加鋪第二環線，再按「自動放車」。'),
            ('進駕駛室', '切到「駕駛室」，點右邊綠色手柄加速，左邊紅色手柄煞車。滑動看窗外，雙指放大遠景，輕點前窗回正。回到跟拍，四輛以上可按「看全列」。'),
            ('接到下一站', '回到「鋪軌」，找標著橙色圓圈的軌端。點橙圈延長線路，轉彎就點「選軌型」。找不到缺口時，按「檢查」放大定位。'),
        ],
        'precision': ('用毫米規劃一圈鐵道', '精密鋪軌採用 9 mm 軌距，提供 17 種直軌、彎軌和道岔。按「配軌」，用公分輸入桌面尺寸與留白，預覽環線、核對缺件。套用後就能試車，從「零件單」可下載目前桌面的 SVG 配軌圖。'),
        'faq': '常見問題',
        'answers': [
            ('怎麼和朋友在同一張桌上開車？', '在「模型室」建立私人模型室，把邀請連結傳給朋友。大家共用同一片風景，各自從車庫放車。拿到連結的人都能加入和修改，請只分享給一起玩的朋友。'),
            ('離開後，鋪好的鐵軌還在嗎？', '公開桌最後一人離開就會清空。私人模型室會自動保存軌道、造景和共用車，記得收藏網址。私人車在你離開時會收回車庫。'),
            ('鋪到桌邊，還能延長嗎？', '打開「模型室」選「擴建桌面」，查看綠色預覽再確認。公開桌和私人模型室都能一次增加 4 排，最多擴到 12 × 40 格。'),
            ('精密鋪軌的圖樣會和朋友同步嗎？', '精密工作台在這台裝置的瀏覽器裡自動保存。想讓朋友試跑，可以複製圖樣給對方載入。要一起即時修改，請回到多人模型桌。'),
        ],
        'noscript': '請啟用 JavaScript 後開始遊戲。',
    },
    'en': {
        'title': 'Build a model railway and drive trains online',
        'alt': 'A red and white N gauge train crosses a red truss bridge over a stream.',
        'description': 'Build an N gauge layout with friends, add scenery and drive from the cab on a phone or computer. Plan a 9 mm track circuit and test it on the precision workbench.',
        'intro': 'Lay track with friends and drive your own train.',
        'buttons': ('Home', 'Sound on', 'Sound off', 'Replay', 'Play', 'Precision track', 'Choose a mode', 'Language'),
        'guide': 'Drive your first train',
        'lead': 'Try a lap on the existing track. The controls are in Traditional Chinese. Look for these labels as you play.',
        'steps': [
            ('Build your train', 'Stop and open the garage (車庫). Tap 改這列 to change the train you drive, from a single engine to 12 vehicles including the engine. To add a separate train, leave enough clear track and select 自動放車.'),
            ('Ride in the cab', 'Tap 發車 to set off, then 駕駛室 to enter the cab. Drag to look around or pinch to zoom. Tap the front window to face forward again.'),
            ('Extend the line', 'In track mode (鋪軌), find an orange ring at the end of a rail. Tap the next square to extend the line, or choose 選軌型 for a curve. Tap 檢查 to locate gaps or repair a missing piece.'),
        ],
        'precision': ('Plan a layout in millimetres', 'The 9 mm workbench has 17 track pieces. Tap 配軌 and enter your table dimensions in centimetres. Preview a loop, check your stock, then download the plan and parts list as an SVG. Apply the loop and tap 試車 for a test run.'),
        'faq': 'Common questions',
        'answers': [
            ('How do we drive together?', 'Open 模型室, create a private room and send the invitation link to friends. Everyone can place a train from their own garage. Anyone with the link can join and edit the layout, so share it only with your group.'),
            ('What happens when I leave?', 'The public table clears when the last player leaves. A private room saves tracks, scenery and shared trains automatically. Bookmark its link to return. Your private train goes back to your garage when you leave.'),
            ('Can I build past the edge?', 'In 模型室, choose 擴建桌面 and check the green preview before confirming. Both public and private tables can grow by four rows at a time, up to 12 × 40 squares.'),
            ('Can friends edit my precision layout?', 'The precision workbench saves in your browser on this device. Send friends a copy of the plan to import and try. Use the multiplayer table to build together in real time.'),
        ],
        'noscript': 'Enable JavaScript to play.',
    },
    'ja': {
        'title': '線路をつないで運転できるオンライン鉄道模型ゲーム',
        'alt': '小川に架かる赤いトラス橋を渡る、赤と白のNゲージ車両',
        'description': 'スマホやパソコンで遊べるNゲージの鉄道模型。友達と線路を敷いて街を作り、自分の列車の運転台から景色を楽しめます。軌間9 mmの作業台では、ミリ単位でレイアウトを設計して試運転もできます。',
        'intro': '友達と線路をつないで、自分の列車を走らせよう。',
        'buttons': ('ホームへ', '音を出す', '消音', 'もう一度見る', 'ゲーム開始', '精密な線路設計', '遊び方を選ぶ', '言語を切り替える'),
        'guide': '最初の列車を走らせよう',
        'lead': 'まずは今ある線路を一周してみましょう。操作画面は中国語（繁体字）です。ボタンに表示される名前を順に紹介します。',
        'steps': [
            ('列車を編成する', '停車して「車庫」を開き、「改這列」を押すと、機関車単機から最長12両まで編成を変えられます。もう一本走らせるには、空き線路を確保してから「自動放車」を押します。'),
            ('運転台に乗る', '「發車」で出発し、「駕駛室」で運転台に切り替えます。ドラッグで周りを見渡し、ピンチで拡大。前面窓をタップすると正面に戻ります。'),
            ('次の駅まで線路を延ばす', '「鋪軌」に戻り、オレンジの輪が付いた線路の端を探します。隣のマスをタップして延ばし、曲がるときは「選軌型」を選びます。途切れた箇所は「檢查」で探せます。'),
        ],
        'precision': ('ミリ単位で線路を設計', '軌間9 mmの作業台では17種類の線路を使えます。「配軌」で机の幅と奥行き、端の余白を cm で入力し、周回線と不足部品を確認できます。図面と部品表を SVG で保存したり、線路を敷いて「試車」で試運転したりできます。'),
        'faq': 'よくある質問',
        'answers': [
            ('友達と一緒に運転するには？', '「模型室」でプライベートルームを作り、友達に招待リンクを送ります。それぞれの車庫から列車を出せます。リンクを知っている人は誰でも参加して編集できるので、一緒に遊ぶ相手だけに送りましょう。'),
            ('退出しても線路は残りますか？', '公開テーブルは最後の一人が退出するとリセットされます。プライベートルームでは線路や風景、共有車両が自動保存されます。戻れるようにURLをブックマークしておきましょう。自分専用の列車は退出時に車庫に戻ります。'),
            ('テーブルの端まで来たら広げられますか？', '「模型室」で「擴建桌面」を選び、緑色のプレビューを確認してから確定します。公開・非公開ともに一度に4列ずつ、最大12 × 40マスまで広げられます。'),
            ('精密な線路設計も友達と共有できますか？', '設計図はこの端末のブラウザに自動保存されます。図面をコピーして友達に送ると、相手も読み込んで試運転できます。同時に編集するにはマルチプレイのテーブルを使ってください。'),
        ],
        'noscript': '遊ぶにはJavaScriptを有効にしてください。',
    },
}


def schema(lang, url, image):
    text = COPY[lang]
    return compact({'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', 'url': url, 'name': NAMES[lang], 'inLanguage': LANG[lang],
         'mainEntity': {'@id': url + '#game'}, 'hasPart': {'@id': url + '#faq'}},
        {'@type': 'VideoGame', '@id': url + '#game', 'name': NAMES[lang], 'url': url,
         'description': text['description'], 'image': image, 'inLanguage': 'zh-Hant',
         'genre': 'Simulation', 'gamePlatform': 'Web browser', 'isAccessibleForFree': True,
         'playMode': ['https://schema.org/SinglePlayer', 'https://schema.org/MultiPlayer'],
         'screenshot': [urljoin(url, '/art/n-gauge/' + key + '.jpg')
                        for key in ('cab', 'collection', 'precision', 'yard', 'dcc', 'expo')]},
        {'@type': 'FAQPage', '@id': url + '#faq', 'inLanguage': LANG[lang],
         'mainEntity': [{'@type': 'Question', 'name': question,
                         'acceptedAnswer': {'@type': 'Answer', 'text': answer}}
                        for question, answer in text['answers']]},
    ]})


def generate(root, site):
    pages = []
    links = alternatives(site, PATH)
    alternate_xml = links.replace('<link ', '<xhtml:link ').replace('">', '"/>')
    image = site + ART
    for lang, code in LANG.items():
        text = COPY[lang]
        name = NAMES[lang]
        title = escape(name + (' | ' if lang == 'en' else '｜') + text['title'] + ' | SecTools.tw')
        description = escape(text['description'])
        home, sound_on, sound_off, replay, play, precision, guide, language = text['buttons']
        home_path, path = local(lang, '/'), local(lang, PATH)
        url = site + path
        options = ''.join(f'<option value="{local(key, PATH)}" lang="{LANG[key]}"'
                          + (' selected' if key == lang else '') + f'>{label}</option>'
                          for key, label in NATIVE.items())
        steps = ''.join(f'<li><h3>{escape(label)}</h3><p>{escape(note)}</p></li>'
                        for label, note in text['steps'])
        answers = ''.join(f'<details><summary>{escape(question)}</summary><p>{escape(answer)}</p></details>'
                          for question, answer in text['answers'])
        yard_title, yard_copy, yard_button = {
            'zh': ('把貨車送到糧倉', '進入禾風調車場，低速推近穀車，連掛後把車拉出道岔。切換到 B 線，推到綠框內停妥，再解聯交車。', '挑戰調車工作單'),
            'en': ('Deliver a wagon to the grain depot', 'Couple to the grain wagon at low speed. Pull it clear of the points, switch to track B, then stop inside the green zone and uncouple.', 'Try a shunting job'),
            'ja': ('貨車を穀物倉庫へ', '低速で穀物車に連結し、ポイントを抜けるまで引き出します。B 線に切り替え、緑の枠内に止めて切り離しましょう。', '入換に挑戦')
        }[lang]
        expo_name, expo_info, expo_entry = {
            'zh':('鐵道模型展', '從晨霧中的溪橋到傍晚的燈街，坐進車內看沿線風景，或拍一張明信片。也可以從模型桌選單展出自己的作品。','參觀模型展'),
            'en':('Model railway exhibition', 'Visit three working layouts, ride in the cab or take a souvenir postcard. You can exhibit your own layout from the table menu.', 'Visit exhibition'),
            'ja':('鉄道模型展', '朝霧の橋から灯りの街へ。運転台で景色を楽しんだり、絵はがきを撮ったりできます。自分の作品も模型卓のメニューから出展できます。', '模型展を見る')
        }[lang]
        cab, boxes, dcc = {
            'zh': [
                ('從駕駛室出發', '坐上公開桌的列車，看鋼橋和月台從窗邊掠過。有朋友在開車時，你可以同乘，或從車庫放上自己的車。', '進入駕駛室'),
                ('開箱與試車', '選一盒喜歡的列車，把車頭和車廂逐節放上試車台。轉動直流電源旋鈕，試試起步、煞車和換向。', '打開收藏車盒'),
                ('同一條線，兩班列車', '用 DCC 數位控制分別操作兩列車的速度、燈光和鳴笛。設定停站時間，觀察列車如何在八個閉塞區間輪流通行。', '開啟 DCC 控制室')],
            'en': [
                ('Ride up front', 'Watch bridges and platforms pass from a cab on the public table. Ride along with another driver or add your own train from the garage.', 'Enter the cab'),
                ('Unbox a train', 'Set the cars on the test track one by one. Use the DC power pack to get rolling, brake and change direction.', 'Open a train set'),
                ('Two trains on one line', 'Set speeds, lights and horns separately with Digital Command Control. Choose a station dwell time and watch two trains share eight blocks.', 'Try DCC control')],
            'ja': [
                ('運転台からの眺め', '公開テーブルの列車に乗って、鉄橋やホームを車窓から眺めましょう。誰かが運転中なら、そのまま同乗するか、車庫から自分の列車を出せます。', '運転台に乗る'),
                ('車両セットを開封', 'お気に入りの車両を一両ずつ試運転台に並べます。直流パワーパックのつまみを回して、発車やブレーキ、方向転換を試しましょう。', '車両セットを開く'),
                ('一本の線路に二つの列車', 'DCC で速度やライト、警笛を別々に操作。停車時間を決めて、二つの列車が八つの閉そく区間を走る様子を眺められます。', 'DCC で運転する')]
        }[lang]
        modes = [('cab', cab), ('collection', boxes), ('precision', (*text['precision'], precision)),
                 ('yard', (yard_title, yard_copy, yard_button)), ('dcc', dcc),
                 ('expo', (expo_name, expo_info, expo_entry))]
        cards = ''.join(
            '<section class="ngMode">'
            f'<img src="/art/n-gauge/{key}.jpg" width="720" height="360" loading="lazy" decoding="async" alt="">'
            f'<h3>{escape(label)}</h3><p>{escape(info)}</p>'
            f'<button type="button" data-ng="{key}">{escape(action)}</button></section>'
            for key, (label, info, action) in modes)
        html = f'''<!doctype html>
<html lang="{code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{links}
<meta property="og:type" content="website">
<meta property="og:site_name" content="SecTools.tw">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{text['alt']}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{image}">
<meta name="twitter:image:alt" content="{text['alt']}">
<link rel="icon" href="/icons/icon.svg">
<link rel="stylesheet" href="/live/play/model-expo.css?v=2027010407">
<link rel="stylesheet" href="/css/n-gauge.css?v={VERSION}">
<script type="application/ld+json">{schema(lang, url, image)}</script>
<script type="importmap">{{"imports":{{"three":"/live/play/vendor/three-0.160.0.module.min.js"}}}}</script>
<script defer src="/js/locale.js?v={REV}"></script>
<script type="module" src="/js/n-gauge.mjs?v={VERSION}"></script>
</head>
<body>
<main>
  <div id="ngOpening">
    <canvas id="ngFilm" aria-hidden="true"></canvas>
    <div class="ngTop">
      <a class="ngBrand" href="{home_path}" aria-label="{home}"><img src="/icons/icon.svg" width="30" height="30" alt="">SecTools.tw</a>
      <button id="ngAudio" aria-pressed="false" data-on="{sound_off}" data-off="{sound_on}">
        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 7v4M6 4v10M10 2v14M14 6v6"/></svg><span>{sound_on}</span>
      </button>
      <button id="ngReplay" aria-label="{replay}">
        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 3v5h5M2 8a7 7 0 1 1 1 5"/></svg><span>{replay}</span>
      </button>
    </div>
    <div class="ngCopy">
      <div class="ngKicker">N GAUGE · 9 MM</div>
      <h1>{name}</h1>
      <p>{text['intro']}</p>
      <div class="ngActions"><button data-ng="model">{play}</button><button data-ng="precision">{precision}</button></div>
    </div>
    <button class="ngMore" aria-controls="guide">{guide}<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m3 6 6 6 6-6"/></svg></button>
  </div>
  <article id="guide">
    <h2>{guide}</h2>
    <div class="ngModes">{cards}</div>
    <header><h2>{text['guide']}</h2><p>{text['lead']}</p></header>
    <ol class="ngSteps">{steps}</ol>
    <section class="ngFAQ" id="faq"><h2>{text['faq']}</h2>{answers}</section>
    <div class="ngActions"><button data-ng="model">{play}</button></div>
  </article>
</main>
<footer class="ngFooter">
  <a href="{home_path}">{home}</a>
  <label class="rail-lang"><select id="ngLanguage" aria-label="{language}">{options}</select></label>
  {brand('guide', lang)}
</footer>
<noscript>{text['noscript']}</noscript>
</body>
</html>
'''
        write(Path(root) / path.strip('/') / 'index.html', html)
        pages.append(f'\n  <url><loc>{url}</loc>{alternate_xml}<image:image><image:loc>{image}</image:loc></image:image></url>')
    return ''.join(pages)
