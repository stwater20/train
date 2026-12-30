"""Interactive, localized preview for the two Window Seat LINE sticker sets."""
from html import escape
from pathlib import Path

from i18n import LANG, alternatives, compact, local, switch, write
from metro import brand

PATH = '/stickers/'
REV = '20261230c'
SHOP = 'https://line.me/S/shop/sticker/author/6892363'
# Caption on the actual image, followed by the other person's message in each locale.
DAILY = [
    ('好喔', '六點在車站碰面？', 'Meet at the station at six?', '6時に駅でどう？'),
    ('謝謝啦', '順手幫你買了杯拿鐵。', 'I got you a latte, too.', 'ラテ、買っておいたよ。'),
    ('收到！', '改在北二門集合喔。', 'Change of plans. North Gate 2!', '集合場所、北2番出口に変わったよ。'),
    ('很不錯捏', '你看，我拍到火車過橋了！', 'Look! I caught the train crossing the bridge!', '見て！橋を渡る電車が撮れたよ！'),
    ('早安', '醒了嗎？今天要去看火車耶。', 'You up? Train spotting today!', '起きた？ 今日は電車を見に行くよ。'),
    ('吃飯囉', '肚子好餓，幾點開飯？', 'I’m starving. When do we eat?', 'お腹すいた。ごはんまだ？'),
    ('辛苦了', '總算把最後一份報告交出去了。', 'Finally handed in my last report.', 'やっと最後のレポートを出したよ。'),
    ('晚安', '明天要早起，先去睡了。', 'Early start tomorrow. Off to bed!', '明日は早いから先に寝るね。'),
    ('出發囉', '人都到齊了，走吧！', 'Everyone’s here. Let’s go!', 'みんなそろったよ。行こう！'),
    ('在路上', '出門了沒？', 'On your way?', 'もう家を出た？'),
    ('等我一下', '要進去點餐了喔！', 'We’re going in to order!', '先に入って注文するね！'),
    ('慢慢來', '剛錯過一班車，會晚十分鐘。', 'Just missed the train. Ten minutes late!', '一本乗り遅れた。10分遅れる！'),
    ('我到了', '到車站跟我說，我去接你。', 'Let me know when you’re at the station.', '駅に着いたら教えて。迎えに行くよ。'),
    ('幫你留位', '我去買便當，想坐靠窗那邊！', 'I’ll grab lunch. Can I have the window seat?', 'お弁当買ってくる。窓ぎわがいいな！'),
    ('路上小心', '我先騎車回去啦。', 'Heading home on my scooter.', '先にバイクで帰るね。'),
    ('到家了', '平安到家了嗎？', 'Did you get home safe?', '無事に帰れた？'),
    ('哈哈哈', '我在車上找手機，結果正拿著它跟你聊天。', 'I was looking for my phone while texting you.', 'スマホ探してたのに、そのスマホで今これ打ってる。'),
    ('蛤', '我們好像搭到反方向了。', 'I think we’re going the wrong way.', 'これ、逆方向の電車かも。'),
    ('拍謝啦', '你傳到家族群了啦！', 'That went to the family chat!', '送った先、家族のグループだよ！'),
    ('沒電了', '再逛一站好不好？', 'One more stop?', 'もう一駅だけ行かない？'),
    ('加油！', '等等就換我面試了。', 'My interview is up next.', 'もうすぐ面接だよ。'),
    ('下班啦', '可以去吃晚餐了嗎？', 'Ready to go get dinner?', 'そろそろ晩ごはん行けそう？'),
    ('抱一個', '今天有點不順，想找你聊聊。', 'Rough day. Can we talk?', '今日はついてなかったな。少し話せる？'),
    ('愛你', '你愛吃的那顆滷蛋，留給你了。', 'I saved you your favorite soy-braised egg.', '大好きな煮卵、取っておいたよ。'),
]
WORK = [
    ('收到，謝謝', '新版班表寄到您信箱了。', 'I emailed you the new shift schedule.', '新しいシフト表をメールで送りました。'),
    ('沒問題', '下午的會議改到三點，可以嗎？', 'Can we move the meeting to three?', '会議を午後3時に変更できますか？'),
    ('謝謝您', '我協調好了，週五可以換班。', 'I arranged the shift swap for Friday.', '金曜のシフト交代、調整できました。'),
    ('辛苦了', '末班車進站，今天平安收班。', 'Last train in. Everyone’s back safe.', '終電が到着。今日も無事に終わりました。'),
    ('確認中', '可以再核對一次出席名單嗎？', 'Could you double-check the guest list?', '出席者のリストをもう一度確認できますか？'),
    ('馬上處理', '麻煩更新一下會議室的預約。', 'Could you update the room booking?', '会議室の予約変更をお願いできますか？'),
    ('稍後回覆', '等您有空，再幫我看一下這份提案。', 'Please review the proposal when you have time.', 'お手すきのときに企画書をご覧ください。'),
    ('已完成', '今天的交接紀錄更新了嗎？', 'Is today’s handover log up to date?', '本日の引き継ぎ記録は更新済みですか？'),
    ('麻煩您了', '我來聯絡明天的講師。', 'I’ll contact tomorrow’s speaker.', '明日の講師には私から連絡します。'),
    ('方便通話嗎？', '有幾個細節，打字可能說不清楚。', 'A few details might be hard to explain by text.', '細かいところは文章だと伝えにくそうです。'),
    ('不好意思', '剛才的信好像少了附件。', 'The attachment seems to be missing.', '先ほどのメール、添付がないようです。'),
    ('請多指教', '歡迎加入我們的小組！', 'Welcome to the team!', 'チームへようこそ！'),
    ('早安', '各位早，今天也請多多指教。', 'Morning, team! Good to see you all.', 'おはようございます。今日もよろしくお願いします。'),
    ('一起加油', '明天就是最後一場簡報了！', 'Tomorrow’s our last presentation!', '明日はいよいよ最後の発表です！'),
    ('恭喜您', '好消息，我通過資格考了！', 'Good news. I passed the certification exam!', '資格試験に合格しました！'),
    ('明天見', '今天先到這裡，明早九點集合。', 'Let’s wrap up. We meet at nine tomorrow.', '今日はここまで。明日は朝9時に集合です。'),
]


def header(lang,path,t,link,url,title,desc,alternates,image,ld,extras):
    return f"""<!doctype html>
<html lang="{LANG[lang]}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} | SecTools.tw</title>
<meta name="theme-color" content="#102a41"><meta name="description" content="{desc}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{alternates}
<meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{image}">
<link rel="icon" href="/icons/icon.svg"><link rel="stylesheet" href="/css/locale.css">
<link rel="stylesheet" href="/css/stickers.css?v={REV}">
{extras}<script defer src="/js/locale.js"></script>
<script defer src="/js/sticker-motion.js?v={REV}"></script>
<script type="application/ld+json">{ld}</script>
</head><body>
<header><div class="rail"><a href="{link('/')}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg#train"/></svg>{t('火車駕駛模擬器','Train Simulator','列車運転シミュレーター')}</a>
{switch(lang,path)}
<button hidden id="share" type="button" data-copy="{t('連結已複製','Link copied','コピーしました')}" data-fallback="{t('複製這個連結','Copy this link','リンクをコピー')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/></svg><span aria-live="polite">{t('分享','Share','共有')}</span></button></div></header>
"""


def foot(lang,link,t):
    return f"""<footer><div class="rail"><a href="{link('/')}">{t('回出發大廳','Back to departures','出発ロビーに戻る')}</a><small>© 2026 Tanji’s Home</small>{brand('guide', lang)}</div></footer>
</body></html>"""


def motion(t):
    return f"""<button hidden type="button" class="motion" data-stop="{t('暫停插畫','Pause illustration','イラストを一時停止')}" data-start="{t('播放插畫','Animate illustration','イラストを再生')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="stop" d="M6 4h4v16H6zm8 0h4v16h-4z"/><path class="go" d="M6 3l14 9-14 9Z"/></svg></button>"""


def generate(root, site):
    urls = []
    alternates = alternatives(site, PATH)
    hreflangs = alternates.replace('<link ', '<xhtml:link ').replace('">', '"/>')
    for lang in LANG:
        idx = list(LANG).index(lang)

        def t(*words):
            return words[idx]

        def link(path):
            return local(lang, path)

        name = t('靠窗的約定', 'A Window Seat for You', '窓ぎわの約束')
        title = t('靠窗的約定｜小車長的日常與職場 LINE 貼圖', 'A Window Seat for You | Conductor LINE stickers', '窓ぎわの約束｜車掌の日常とお仕事のLINEスタンプ')
        desc = t('「慢慢來，靠窗的位子幫你留了。」試試小車長的 24 張日常貼圖和列車長的 16 張職場問候，看看每張繁體中文 LINE 貼圖放進對話的樣子。',
                 'Try 40 Traditional Chinese LINE stickers in sample conversations. Meet the little conductor who saves you a seat and her on-duty counterpart.',
                 '「ゆっくりでいいよ。窓ぎわの席を取っておくね」ちび車掌の日常24個とお仕事の16個。台湾の繁体字中国語のLINEスタンプを会話で試せます。')
        sets = [
            ('daily', 'd', DAILY, 14, t('Q 版小車長的日常', 'Chibi Conductor', 'ちび車掌の日常'),
             t('和朋友聊天', 'Friends', '友だちと'), t('朋友', 'Friend', '友だち')),
            ('work', 'w', WORK, 1, t('列車長的職場問候', 'On Duty', '車掌のお仕事ことば'),
             t('和同事聊天', 'Work', '仕事仲間と'), t('同事', 'Colleague', '同僚')),
        ]
        nav, panels = [], []
        for key, prefix, rows, initial, label, scenario, speaker in sets:
            count = len(rows)
            qty = t(f'{count} 張', f'{count} stickers', f'{count}個')
            nav.append(f'<a href="#{key}"><span>{label}</span> <small>{qty}</small></a>')
            buttons = []
            for i, (caption, *lines) in enumerate(rows, 1):
                src = f'/art/stickers/{prefix}{i:02}.webp'
                assert (Path(root)/src[1:]).is_file(), src
                text = f'{i:02} · {caption}'
                buttons.append(f'<button type="button" aria-label="{text}" data-message="{escape(t(*lines))}" aria-pressed="{str(i == initial).lower()}">'
                               f'<img width="240" height="208" src="{src}" alt="{caption}" lang="zh-Hant" loading="lazy"></button>')
            caption, *lines = rows[initial-1]
            panels.append(f"""
<section class="album {key}" id="{key}" aria-label="{label}">
  <div class="chat">
    {motion(t)}
    <div class="scene" aria-live="polite" aria-atomic="true">
      <canvas data-art="valley" aria-hidden="true"></canvas>
      <span class="sender">{speaker}</span>
      <p>{escape(t(*lines))}</p>
      <img width="240" height="208" alt="{caption}" lang="zh-Hant" src="/art/stickers/{prefix}{initial:02}.webp">
    </div>
    <div class="flip">
      <button type="button" data-step="-1" aria-label="{t('上一張','Previous sticker','前のスタンプ')}">←</button>
      <span>{scenario}　<b>{initial:02}</b> / {count}</span>
      <button type="button" data-step="1" aria-label="{t('下一張','Next sticker','次のスタンプ')}">→</button>
    </div>
    <a class="take" href="{link('/')}?sticker={prefix}{initial:02}">{t('帶這張進遊戲','Use in game','ゲームに持っていく')} <span aria-hidden="true">→</span></a>
  </div>
  <div class="sheet">
    <h2>{label} · {qty}</h2>
    <div class="grid">{''.join(buttons)}</div>
  </div>
</section>""")
        url = site + link(PATH)
        image = site + '/og/stickers.jpg'
        ld = compact({'@context': 'https://schema.org', '@graph': [
            {'@type': 'CollectionPage', 'name': title, 'description': desc, 'inLanguage': LANG[lang],
             'image': image, 'url': url, 'isPartOf': {'@type': 'WebSite', 'url': site+link('/')}}]})
        h1 = f'<img src="/art/stickers/promise.svg" width="530" height="119" alt="{name}">' if lang == 'zh' else name
        extras = f'<script defer src="/js/stickers.js?v={REV}"></script><script defer src="/js/sticker-valley.js?v={REV}"></script>'
        write(Path(root)/link(PATH).strip('/')/'index.html', f"""{header(lang,PATH,t,link,url,title,desc,alternates,image,ld,extras)}
<main>
<section class="hero">
<canvas data-art="sky" aria-hidden="true"></canvas>
<img class="land" src="/thanks/conductor.webp" width="1672" height="941" fetchpriority="high" alt="">
<div class="rail">
  {motion(t)}
  <div class="intro">
    <div class="kicker">{t('LINE 貼圖','LINE STICKERS','LINE スタンプ')}　·　{t('繁體中文','Traditional Chinese','繁体字中国語')}</div>
    <h1>{h1}</h1>
    <p>{t('慢慢來，<span>靠窗的位子幫你留了。</span>','Take your time. I saved you the window seat.','ゆっくりでいいよ。窓ぎわの席を取っておくね。')}</p>
    <div class="actions"><a class="try" href="#preview">{t('試貼看看','Try a sticker','会話で試す')}<span aria-hidden="true">↓</span></a>
    <a class="film" href="{link('/stickers/teaser/')}"><span aria-hidden="true">▶</span> {t('看預告','Teaser','予告編')}</a></div>
  </div>
  <img class="guest" src="/art/stickers/d06.webp" width="240" height="208" alt="{t('小車長端著熱騰騰的排骨便當招呼大家吃飯','The little conductor brings a warm bento.','お弁当を手に、ちび車掌がごはんに誘います。')}">
</div></section>
<div class="rail" id="preview">
<nav class="sets" aria-label="{t('選擇貼圖','Sticker sets','スタンプを選ぶ')}">{''.join(nav)}</nav>
<p class="hint">{t('點一張貼圖，看看怎麼回。','Pick a sticker to see it in a chat.','スタンプを選んで会話を見てみよう。')}</p>
{''.join(panels)}
<p class="camera-tip">{t('把喜歡的貼圖帶進遊戲。駕駛時點相機或按 K，就能和沿途風景一起拍。','Take a sticker into the game. Tap the camera or press K while driving to add it to your photo.','お気に入りをゲームに持っていこう。運転中にカメラか K キーで、風景にスタンプを添えられます。')}</p>
<div class="shop">
 <div><strong>{name}</strong><p>{t('兩套分開販售。上架後，請在「碳吉的家」找《靠窗的約定》。','Each set will appear in Tanji’s Home when it goes on sale.','2セットは別売りです。発売後は「碳吉的家」のページに並びます。')}</p></div>
 <a href="{SHOP}" target="_blank" rel="noopener noreferrer">{t('逛 LINE 貼圖小舖','View creator on LINE','LINEで作者を見る')} <span aria-hidden="true">↗</span></a>
</div>
<section class="source">
 <h2>{t('為什麼是靠窗？','Why the window seat?','なぜ窓ぎわ？')}</h2>
 <p>{t('有個朋友想去日本當列車長。我在寫給他的信裡，先預約了一張靠窗的車票。後來，幫大家挑便當的小車長也來了。這次，換她幫你留位子。','A friend dreams of working as a conductor in Japan. In a letter to him, I called dibs on a window seat. Now the little conductor from our bento guide is saving one for you.','日本で車掌になるのが夢だという友人に、手紙で窓ぎわの席を予約しました。今度は駅弁図鑑のちび車掌が、あなたの席を取っておきます。')}</p>
 <div><a href="{link('/thanks/')}">{t('讀那封信','Read the letter','手紙を読む')} →</a><a href="{link('/bento/')}">{t('跟小車長挑便當','Choose a bento','駅弁を選ぶ')} →</a></div>
</section>
</div></main>
{foot(lang,link,t)}
""")
        urls.append(f'\n  <url><loc>{url}</loc>{hreflangs}</url>')
        urls.append(teaser(root, site, lang, t, link, name, h1))
    return ''.join(urls)


def teaser(root, site, lang, t, link, name, h1):
    path = PATH + 'teaser/'
    url = site + link(path)
    title = t('靠窗的約定｜LINE 貼圖預告・下班後，車站見', 'A Window Seat for You | LINE sticker teaser', '窓ぎわの約束｜LINEスタンプ予告編')
    desc = t('你幫我留位，便當我來買。跟著小車長從辦公室聊到海邊，搶先看《靠窗的約定》LINE 貼圖，還能帶進駕駛室，和沿途風景一起拍照。',
             'A window seat and two bentos. Watch the conductor’s after-work story, try 40 Traditional Chinese LINE stickers and take your favorite into the train simulator.',
             '窓ぎわの席と二つのお弁当。仕事帰りの短い物語と、車掌のLINEスタンプ全40個を先行公開。運転ゲームの記念写真にも使えます。')
    image = site + '/og/sticker-teaser.jpg'
    alternates = alternatives(site, path)
    hreflangs = alternates.replace('<link ', '<xhtml:link ').replace('">', '"/>')
    ld = compact({'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', 'name': title, 'description': desc, 'inLanguage': LANG[lang],
         'image': image, 'url': url, 'isPartOf': {'@type': 'WebSite', 'url': site+link('/')}}]})
    extras = f'<link rel="stylesheet" href="/css/sticker-teaser.css?v={REV}"><script defer src="/js/sticker-teaser.js?v={REV}"></script>'
    friend = t('朋友','Friend','友だち')
    me = t('我','Me','自分')
    frames = [
        ('17:59', t('同事','Colleague','同僚'), t('今天先到這裡，明早九點見。','Let’s wrap up. See you at nine tomorrow.','今日はここまで。明日は9時ね。'), me,'w16', t('明天見','See you tomorrow','また明日')),
        ('18:00', friend, t('下班沒？我在車站了！','Off work yet? I’m at the station!','仕事終わった？ もう駅にいるよ！'), me,'d22', t('下班啦','I’m off work!','仕事終わったよ！')),
        ('18:08', me, t('我去買便當，靠窗那邊還有位子嗎？','I’ll grab us dinner. Any window seats left?','お弁当買ってくるね。窓ぎわ、空いてる？'), friend,'d14', t('幫你留位','I saved you a seat','席、取っておくね')),
        ('18:15', friend, t('看到你了！買了什麼？','There you are! What did you get?','あ、いた！ 何買ったの？'), me,'d06', t('吃飯囉','Time to eat!','ごはんだよ！')),
    ]
    scenes = ''.join(f"""<div class="exchange" hidden>
        <div class="timestamp"><time>{time}</time>　{sender}</div>
        <p>{text}</p>
        <div class="reply"><span>{who}</span><img src="/art/stickers/{sticker}.webp" width="240" height="208" alt="{reply}"></div>
        </div>""" for time,sender,text,who,sticker,reply in frames)
    tickets = []
    for key, count, label, line, sticker, caption in [
        ('daily',24,t('小車長的日常','Off duty','ちび車掌の日常'),t('下班了，朋友群組見。','Clock out. Catch up with friends.','仕事の後は、友だちと。'),'d14','幫你留位'),
        ('work',16,t('列車長的職場問候','On duty','車掌のお仕事ことば'),t('一句辛苦了，替今天收尾。','A thank-you at the end of a shift.','一日の終わりに、お疲れさま。'),'w04','辛苦了'),
    ]:
        tickets.append(f"""<a class="ticket {key}" href="{link(PATH)}#{key}">
        <img src="/art/stickers/{sticker}.webp" width="240" height="208" lang="zh-Hant" alt="{caption}">
        <div><small>{count} {t('張','STICKERS','個')}</small><h2>{label}</h2><p>{line}</p></div>
        <span>{t('試貼','Try','試す')} <b aria-hidden="true">→</b></span></a>""")
    write(Path(root)/link(path).strip('/')/'index.html', f"""{header(lang,path,t,link,url,title,desc,alternates,image,ld,extras)}
<main>
<section class="coast" aria-label="{title}">
  <div class="seaside">
    <img src="/art/stickers/coast.webp" width="1838" height="856" alt="{t('夕陽映著海面，小車長從靠海的車窗揮手。','The little conductor waves from the seaside train at sunset.','海に夕日が輝き、ちび車掌が車窓から手を振っています。')}" fetchpriority="high">
    <canvas data-art="coast" aria-hidden="true"></canvas>
    {motion(t)}
  </div>
  <div class="rail">
    <div class="cover">
      <div class="kicker">{t('LINE 貼圖預告','LINE STICKER TEASER','LINE スタンプ予告編')}</div>
      <h1>{h1}</h1>
      <p>{t('你幫我留位，便當我來買。','You save me a seat. I’ll bring dinner.','席はお願いね。お弁当は私が買うよ。')}</p>
      <div class="actions">
        <button hidden type="button" id="start" data-replay="{t('再看一次','Replay','もう一度')}"><span aria-hidden="true">▶</span> <b>{t('播放預告','Play story','予告を見る')}</b></button>
        <a href="{link(PATH)}#daily">{t('試貼 40 張','Try all 40','全40個を試す')} <span aria-hidden="true">→</span></a>
      </div>
    </div>
    <div class="story" hidden>
      <div class="reel" aria-live="polite" aria-atomic="true">{scenes}</div>
      <div class="transport">
        <button id="prev" type="button" aria-label="{t('上一幕','Previous','前へ')}">←</button>
        <button id="play" type="button" data-play="{t('播放','Play','再生')}" data-pause="{t('暫停','Pause','一時停止')}"></button>
        <button id="next" type="button" aria-label="{t('下一幕','Next','次へ')}">→</button>
        <span id="page"></span>
        <button id="end" type="button">{t('結束','Close','閉じる')}</button>
      </div>
    </div>
  </div>
</section>
<div class="rail">
  <div class="tickets">{''.join(tickets)}</div>
  <section class="souvenir">
    <svg viewBox="0 0 34 30" width="39" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h7l3-5h10l3 5h7v19H2Z"/><circle cx="17" cy="17" r="6"/><path d="M26 12h3"/></svg>
    <div><h2>{t('跟小車長拍張沿途紀念照','A souvenir from the cab','ちび車掌と記念撮影')}</h2>
      <p>{t('駕駛時點相機或按 K，挑一張貼圖，和窗外的風景一起存下來。','Tap the camera or press K while driving. Pick a sticker and save a photo of the view.','運転中にカメラか K キーを押し、スタンプを選んで車窓の景色と一緒に保存しよう。')}</p></div>
    <a href="{link('/')}?sticker=d09">{t('帶「出發囉」進遊戲','Drive with “Let’s go!”','「出発！」で運転する')} →</a>
  </section>
  <div class="shop">
    <div><strong>{name}</strong><p>{t('兩套繁體中文貼圖分開販售。上架後，在「碳吉的家」就能找到。','Two Traditional Chinese sets, sold separately. Find them at Tanji’s Home after release.','繁体字中国語の2セットは別売りです。発売後は「碳吉的家」に並びます。')}</p></div>
    <a href="{SHOP}" target="_blank" rel="noopener noreferrer">{t('逛 LINE 貼圖小舖','View creator on LINE','LINEで作者を見る')} ↗</a>
  </div>
</div>
</main>
{foot(lang,link,t)}
""")
    return f'\n  <url><loc>{url}</loc>{hreflangs}</url>'
