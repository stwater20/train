"""Interactive cab atlas. Each entry supplies its map marker, drawing and selectable examples."""
from html import escape

import cab_art as art


def equipment(t):
    return [
        (art.controller, (19.2,71,'up'), t('主控制器','Master controller','マスコン'),
         t('同一支把手就能加速、惰行和煞車。觀察握把的位置，再看底座顯示的檔位。','This single handle controls both power and braking. Match the position of the grip to the notch at its base.','このハンドルで力行、惰行、ブレーキを切り替えます。握りの位置と根元のノッチ表示を見比べましょう。'),
         1, [
            ('B6',t('煞車。B1 到 B8，數字越大，減速越快。','Brake. Higher notches from B1 to B8 slow the train more quickly.','制動。B1からB8まで、数字が大きいほど強く減速します。')),
            ('N',t('惰行。停止輸出動力，列車靠慣性繼續前進。','Coast. Power is off and momentum carries the train forward.','惰行。電力を切り、列車は惰性で進みます。')),
            ('P3',t('動力。從 P1 到 P5，數字越大，加速越快。','Power. Higher notches from P1 to P5 give more acceleration.','力行。P1からP5まで、数字が大きいほど加速します。'))]),
        (art.speed, (33.5,63,'up'), t('速度表與 ATP','Speed & ATP','速度計とATP'),
         t('橘針是車速，右側是列車自動防護系統（ATP）的速限。這座練習台一超過 60 km/h 就會煞車。花東線遊戲的超速防護另依難度設定，新手超出速限逾 5 km/h、專業逾 3 km/h 才介入。',
           'The needle shows speed. The Automatic Train Protection (ATP) limit is on the right. This desk brakes above 60 km/h. In the Hualien simulation, overspeed braking starts more than 5 km/h over the limit in Beginner or 3 km/h in Pro.',
           '針は速度、右側は自動列車保護装置（ATP）の制限速度です。練習台では60 km/hを超えると制動します。花東線のゲームでは制限速度との差が初心者で5 km/h、上級で3 km/hを超えると速度超過の保護が働きます。'),
         0, [
            ('40 km/h',t('距離練習台的速限還有 20 km/h。','The train is 20 km/h below the practice limit.','練習台の制限速度まであと20 km/hです。')),
            ('60 km/h',t('剛好到達速限。再加速就會觸發防護。','At the limit. Further acceleration will trigger protection.','制限速度と同じです。さらに加速するとATPが作動します。')),
            ('65 km/h',t('超速。練習台的 ATP 亮紅燈並自動煞車。','Overspeed. The ATP lamp turns red and the practice desk applies the brakes.','速度超過。練習台のATPランプが赤く点灯し、自動でブレーキがかかります。'))]),
        (art.pressure, (44.5,62,'down'), t('煞車缸壓力','Brake pressure','ブレーキ圧力'),
         t('BC 是煞車缸，壓力以 kPa 顯示。圖中以踏面煞車為例，壓縮空氣推動活塞，讓煞車塊壓住車輪。','BC stands for brake cylinder. The gauge reads pressure in kPa. In this tread brake, compressed air moves a piston to press a shoe against the wheel.','BCはブレーキシリンダーで、圧力の単位はkPaです。図は踏面ブレーキの例。圧縮空気でピストンを動かし、制輪子を車輪に押し当てます。'),
         1, [
            ('N',t('鬆開煞車，煞車塊和車輪之間留有空隙。','Released. A gap opens between the shoe and wheel.','緩解。制輪子と車輪の間にすき間ができます。')),
            ('B2',t('輕煞。活塞推出，煞車塊貼上車輪。','Light braking. The piston moves out and the shoe touches the wheel.','弱いブレーキ。ピストンが伸び、制輪子が車輪に触れます。')),
            ('B6',t('重煞。煞車塊已接觸車輪，壓力繼續上升。','Stronger braking. The shoe stays in contact as pressure rises.','強いブレーキ。制輪子が接したまま圧力が上がります。'))]),
        (art.emergency, (90.1,51,'up'), t('緊急煞車','Emergency brake','非常ブレーキ'),
         t('從 40 km/h 開始，曲線降到零時讀取停車秒數。圖表和下方練習台都加快了減速，這些秒數不能用來估算實車或遊戲路線的煞停時間。駕駛遊戲中按 E 可用緊急煞車。','Read the stopping time from 40 km/h where each line reaches zero. The chart and desk use accelerated braking. These times do not apply to real trains or playable routes. In the driving game, E applies the emergency brake.','時速40 kmから速度がゼロになるまでの時間を読み取ります。図と練習台は減速を速めており、実車やゲーム本編の停止時間とは異なります。本編の非常ブレーキはEキーです。'),
         2, [
            ('B2',t('約 7.7 秒。曲線較平緩，減速時間長。','About 7.7 s. The gentler slope gives a longer stop.','約7.7秒。傾きが緩やかで停止まで時間がかかります。')),
            ('B6',t('約 2.6 秒。加重常用煞車，停車時間縮短。','About 2.6 s with a stronger service brake application.','約2.6秒。常用ブレーキを強めると短くなります。')),
            ('EB',t('約 1.5 秒。緊急煞車是練習台最強的制動。','About 1.5 s. This is the strongest brake on the practice desk.','約1.5秒。練習台で最も強いブレーキです。'))]),
        (art.doors, (66.0,61,'down'), t('車門連鎖','Door interlock','ドア連動'),
         t('螢幕用來查看列車狀態。切換車門，觀察右側的 DOOR 指示燈和動力能否啟用。','The monitor shows train status. Change the door position and check the DOOR lamp to see if power is available.','モニターで列車の状態を確認します。ドアを切り替えて、DOOR表示灯と力行の関係を見てみましょう。'),
         0, [
            (t('開門','Open','開扉'),t('車門開啟。練習台把控制器鎖在 N。','Doors open. The practice handle stays at N.','ドアが開き、練習台のハンドルはNに固定されます。')),
            (t('關門','Close','閉扉'),t('車門關妥，綠燈亮起。練習台可以送出動力。','Doors secured. The lamp turns green and power is available.','ドアが閉まり、緑の表示灯が点灯して力行できます。'))]),
        (art.radio, (6.1,58,'up'), t('列車無線電','Train radio','列車無線'),
         t('司機員用無線電和行控中心聯絡。切換發話的一方，看看訊息往哪裡傳。下面是虛構的通話範例。','The radio connects the driver and control centre. Switch speakers to follow the direction of a fictional exchange.','運転士と指令所を結ぶ無線です。架空の会話で、話す側を切り替えて通信の向きを確かめましょう。'),
         0, [
            (t('駕駛室發話','Transmit','運転室から'),t('司機員「本列車已抵達月台。」','Driver — “We have reached the platform.”','運転士「ホームに到着しました。」')),
            (t('行控回覆','Receive','指令所から'),t('行控中心「收到，前方列車已離站。」','Control — “Received. The train ahead has departed.”','指令所「了解。先行列車は出発しました。」'))]),
        (art.wiper, (13.1,19,'down'), t('擋風玻璃雨刷','Windscreen wiper','ワイパー'),
         t('雨刷臂繞著固定的轉軸擺動，橡膠刮片掃過扇形區域。選一個位置，看看哪些地方仍有雨滴。','The arm swings around a fixed pivot. Move it across the glass and see which areas the blade cannot reach.','固定された支点を中心にアームが動き、ゴムのブレードが扇形の範囲を拭きます。水滴が残るところを探してみましょう。'),
         0, [
            (t('起點','Start','開始'),t('雨滴落在玻璃上，刮片停在左側。','Rain falls on the glass. The blade rests on the left.','ガラスに雨粒が付き、ブレードは左側で止まっています。')),
            (t('中間','Middle','中央'),t('刮片經過正前方，左半邊的視野變清楚了。','Halfway across, the left side of the arc is clear.','中央まで動き、左半分の視界が開けます。')),
            (t('終點','End','終点'),t('刮片到了另一端，扇形外的雨滴還在。','At the far end, drops remain outside the arc.','反対側まで動いても、扇形の外には水滴が残ります。'))]),
        (art.signal, (63.5,22,'down'), t('閉塞號誌','Block signals','閉そく信号'),
         t('看看窗外。花東線遊戲中，前車的車尾離開一個區間，燈號才會改變。選擇燈色，比對前車位置和按 C 時的喚呼。','Look outside. In the Hualien simulation the signal changes as the rear of the train ahead clears each block. Match its position with the call made using C.','花東線のゲームでは先行列車の最後尾が区間を抜けると信号が変わります。灯色を選び、列車の位置とCキーの喚呼を確認しましょう。'),
         0, [
            (t('綠燈','Green','青'),t('「閉塞 All Right！」前方兩個區間都已淨空。','“Block clear, all right!” Both blocks ahead are clear.','「閉そく進行！」先の2区間は空いています。')),
            (t('黃燈','Yellow','黄'),t('「閉塞注意！」前車還在第二個區間。','“Block caution!” The train ahead occupies the second block.','「閉そく注意！」先行列車は第2区間にいます。')),
            (t('紅燈','Red','赤'),t('「閉塞險阻！」前車還在第一個區間。','“Block stop!” The train ahead occupies the first block.','「閉そく停止！」先行列車は第1区間にいます。'))])
    ]


def atlas(t):
    marks, links, plates = [], [], []
    back=t('回全景','Cab view','全景へ')
    for i,(draw,(x,y,side),title,description,first,choices) in enumerate(equipment(t),1):
        key='cab-'+draw.__name__
        label=f'{i:02} {title}'
        marks.append(f'<a class="marker {side}" href="#{key}" style="--x:{x}%;--y:{y}%" aria-label="{label}"><b>{i}</b></a>')
        links.append(f'<a href="#{key}"><b>{i:02}</b>{title}</a>')
        buttons=''.join(f'<button type="button" aria-pressed="{str(j==first).lower()}" data-note="{escape(note)}">{name}</button>'
                        for j,(name,note) in enumerate(choices))
        plates.append(f"""<article class="plate" id="{key}" tabindex="-1" data-state="{first}">
          <h3><span>{i:02}</span>{title}<a href="#cab-map">{back}</a></h3>
          <svg role="img" aria-label="{title}" viewBox="0 0 408 204" class="diagram">{draw(t)}</svg>
          <div class="cases" role="group" aria-label="{title}">{buttons}</div>
          <p class="result" role="status">{choices[first][1]}</p>
          <p>{description}</p>
        </article>""")
    practice=t('操作練習','Try the controls','運転体験')
    return f"""{art.materials()}
    <div id="cab-map">
      <div class="overview"><img src="/art/cab-guide.webp" width="1859" height="846" fetchpriority="high" alt="{t('從司機座位看出去的列車駕駛台與前方軌道','A driver’s view of the desk and tracks ahead','運転席から見た計器と前方の線路')}">
        {''.join(marks)}</div>
      <div class="map-links">{''.join(links)}</div>
    </div>
    <p class="caution">{t('圖中為遊戲示意，設備配置、數值與喚呼依車型和營運單位而異。','Illustrations are for the simulator. Equipment, readings and calls vary by train and operator.','ゲーム用の模式図です。機器の配置、数値、喚呼は車種や事業者により異なります。')}</p>
    <div class="cab-section"><h2>{t('設備怎麼運作？','How the equipment works','機器のしくみ')}</h2><a href="#practice">{practice}</a></div>
    <div class="plates">{''.join(plates)}</div>
    <div class="cab-section" id="practice"><h2>{practice}</h2><a href="#cab-map">{back}</a></div>
    <p>{t('先關門，用 P3 加速到 40 km/h，回 N 惰行，再切到 B2 煞停。試著停穩後回到 N，打開車門。練習時間已縮短，不計入遊戲成績。','Close the doors. Use P3 to reach 40 km/h, coast at N, then stop with B2. Return to N to open the doors. Time is compressed and the exercise is not scored.','ドアを閉め、P3で40 km/hまで加速。Nで惰行したらB2で停止し、Nに戻してドアを開けましょう。時間を短縮した練習で、ゲームの成績には影響しません。')}</p>"""


def references(t):
    return f"""<div class="refs cab-sources">
    <strong>{t('延伸閱讀','Further reading','参考資料')}</strong>
    <a href="https://www.railway.gov.tw/tra-tip-web/tip/file/4dc252c7-9e50-4b9c-b694-6064ac6dfe01#page=37">{t('臺鐵｜列車自動防護','TRA · ATP (PDF)','台湾鉄路 ｜ ATP')}</a>
    <a href="https://www.rtri.or.jp/rd/news/vehicle/vehicle_201610.html">{t('鐵道總研｜空氣煞車','RTRI · Air brakes','鉄道総研 ｜ 空気ブレーキ')}</a>
    <a href="https://www.jreast.co.jp/esio/our-works/project15.html">{t('JR 東日本｜列車無線電','JR East · Train radio','JR東日本 ｜ 列車無線')}</a>
    <a href="https://museum.jr-central.co.jp/materials/_pdf/job_01_a.pdf#page=3">{t('磁浮鐵道館｜司機員的工作','SCMAGLEV and Railway Park · Driving (PDF)','リニア・鉄道館 ｜ 運転士の仕事')}</a></div>"""
