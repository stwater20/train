"""Short, source-linked field guides. All text is available without client rendering."""
from html import escape
from pathlib import Path
from i18n import LANG, keep_ending, local, alternatives, compact, switch, write
from metro import brand
import cab_guide

TITLES = {
    'report': ('問題回報','Report an issue','不具合の報告'),
    'cab': ('駕駛設備圖解', 'Inside the cab', '運転台のしくみ'),
    'etiquette': ('台日乘車禮儀', 'Train etiquette in Taiwan and Japan', '台湾と日本の乗車マナー'),
    'careers': ('鐵路職務與職級', 'Railway jobs and ranks', '鉄道の仕事と職階'),
    'privacy': ('遊戲資料與隱私','Game data and privacy','ゲームデータとプライバシー'),
}
LEADS = {
    'privacy': ('查看駕駛日誌和地圖在瀏覽器保存的資料、備份範圍，以及定位或車站天氣與沿線降雨預報會用到的資訊。',
                'Learn what the simulator and live map save in your browser, what travels with a backup and how location and weather requests work.',
                '乗務日誌と地図がブラウザに保存するデータ、バックアップの対象、位置情報や駅の天気と沿線の降雨予報の扱いをご案内します。'),
    'report': ('哪一站出了問題？填好後先預覽，再前往 GitHub 確認送出。回報會公開，請勿貼上密碼、定位、備份檔或私人資料。','Which stop or page gave you trouble? Preview your report before opening GitHub. Issues are public. Keep passwords, location, backups and personal details private.','気になる駅や画面を教えてください。プレビュー後、GitHubで送信します。公開されるため、パスワード、位置情報、バックアップや個人情報は記載しないでください。'),
    'cab': ('看懂列車主控制器的 P、N、B 檔、ATP 速限和 BC 煞車缸壓力。操作 8 張互動圖解，在百公尺練習台用 B2 挑戰停車誤差一公尺內。','Select a number to explore eight parts of the cab. Read the instruments, change notches and practise a stop.','全景の番号から8つの機器を見てみましょう。計器を読み、ノッチを切り替え、練習台で停車に挑戦できます。'),
    'etiquette': ('台北捷運能喝水嗎？新幹線行李三邊剛好 160 公分要預約嗎？輸入行李尺寸與重量，比較台灣高鐵與日本新幹線規定，查閱通話與月台拍照禮儀。', 'Can you drink water on Taipei Metro? Does a suitcase need a reservation on the Shinkansen? Check the rules and advice for your train.', '台北の地下鉄で水は飲める？ 新幹線の大型荷物は予約が必要？ 鉄道会社ごとにルールとマナーを見てみましょう。'),
    'careers': ('司機員負責駕駛，列車長照顧車上旅客。一趟車有哪些人一起工作？從台灣與日本鐵路的實例看分工，再看看遊戲如何升級。', 'Who drives the train, looks after passengers and coordinates services? Explore jobs in Taiwan and Japan, then check your simulator rank.', '運転、車内での案内、運行の調整は誰の仕事？ 台湾と日本の鉄道を例に、現場の役割とゲーム内のランクを別々に紹介します。'),
}

def label(key, lang):
    return TITLES[key][list(LANG).index(lang)]

GUIDE_REV = '2027010413'


# These short worked examples are static so a train passenger can read them
# without the practice script, a live API, or access to a saved game.
SEARCH_TITLES = {
    'cab': ('列車駕駛台圖解｜ATP、煞車缸壓力與停車練習','Train cab controls, ATP and braking practice','運転台図解｜マスコン・ATP・ブレーキと停止練習'),
    'etiquette': ('台日乘車禮儀｜捷運飲食、高鐵與新幹線行李尺寸試算','Taiwan and Japan train etiquette and luggage calculator','台湾と日本の乗車マナー｜MRTの飲食と新幹線の荷物サイズ判定'),
    'careers': ('台鐵司機員和列車長有何不同？台日鐵路職務與職級','Railway jobs in Taiwan and Japan – drivers and conductors','台湾と日本の鉄道の仕事｜運転士・車掌・指令員の違い'),
}


def field_notes(key, t):
    if key == 'cab':
        # Match rail-guides.js. The desk uses B2 = 5.2 km/h per second.
        rows = [
            (t('為什麼關門了還不走？','Why am I still at the platform?','ドアを閉めたのに動かない？'),
             t('在練習台先看 DOOR，再看主控制器。關妥車門只會解除連鎖，停在 N 檔時沒有牽引力。按一次動力到 P1，看速度表開始走動。',
               'Check DOOR and then the handle. Closing the doors releases the interlock. At N the desk still applies no power. Select P1 and watch the speed rise.',
               '練習台でDOOR表示とマスコンを確認。閉扉で連動が解除されても、Nのままでは力行しません。P1にすると速度計の針が動き出します。'),
             '#cab-doors', t('看車門連鎖圖','Door interlock diagram','ドア連動の図へ')),
            (t('同樣用 B2，速度加倍要留多少距離？','What happens if I double my speed at B2?','同じB2で速度を2倍にすると？'),
             t('在這座練習台，從 20 km/h 切到 B2 約需 10.7 公尺才停下。從 40 km/h 開始則要 42.7 公尺，約為四倍。這是假設立刻施煞、等減速的練習數值，不適用於實車或遊戲正線。',
               'On this desk a stop at B2 takes about 10.7 m from 20 km/h and 42.7 m from 40 km/h, four times as far. These examples assume immediate, constant braking. They apply only to this exercise.',
               '練習台では20 km/hからB2で約10.7 m、40 km/hなら約42.7 mと、距離は約4倍です。瞬時に一定の減速度が得られる練習台だけの値で、本編や実車とは異なります。'),
             '#practice', t('試一次百公尺停車','Try the 100 m approach','100 mの停止練習へ')),
            (t('剛才還要 42.7 公尺，黃標怎麼往前跑了？','Why does the B2 marker move?','B2の目印が動くのはなぜ？'),
             t('百公尺練習從 40 km/h 開始。即使保持 N 檔，車速也會慢慢下降，黃標會依當下速度重算。等剩餘距離接近畫面的 B2 煞停距離再切到 B2。若越過白線，下次提早一點。','The 100 m drill starts at 40 km/h. Speed drops as you coast in N, so the marker updates. Try B2 when the remaining distance matches the B2 estimate. If you pass the line, brake a little earlier next time.','100 m手前で40 km/hから始まります。Nで惰行中も少しずつ減速するので、目印も動きます。残り距離がB2の予測値に近づいたらB2へ。白線を越えたら次は少し早めに。'),
             '#cab-emergency', t('對照 B2、B6 和 EB','Compare B2, B6 and EB','B2・B6・EBを比較'))]
        heading=t('練習台上，先讀哪個數字？','Reading the practice desk','練習台の数字の読み方')
    elif key == 'etiquette':
        rows = [
            (t('行李箱剛好 160 公分，要預約嗎？','Does a 160 cm suitcase need a reservation?','3辺の合計がちょうど160 cmなら？'),
             t('到東京搭東海道新幹線，普通行李箱外尺寸 76 × 50 × 34 公分，共 160 公分，重 20 公斤，不必為這件行李預約。把擴充層拉開多出 2 公分，合計 162 公分，就要訂附特大行李空間的座位。','On the Tokaido Shinkansen, a 20 kg suitcase measuring 76 × 50 × 34 cm totals 160 cm and needs no baggage reservation. Expand it by 2 cm and the total is 162 cm. You now need a seat with oversized baggage space.','東海道新幹線で、外寸76 × 50 × 34 cm、重さ20 kgのスーツケースなら合計160 cm。荷物の予約は不要です。拡張して2 cm増えると合計162 cmとなり、特大荷物スペース付き座席などの予約が必要です。'),
             '#topic-3', t('輸入自己的行李尺寸','Check my suitcase','自分の荷物を判定')),
            (t('兩件行李都通過試算，能一起搭台灣高鐵嗎？','Can two bags that pass separately go on THSR together?','台湾高鉄で2個とも判定を通れば大丈夫？'),
             t('還要合計重量。你帶一只 24 公斤的行李箱和一只 18 公斤的旅行袋，分開看都在上限內，合計卻有 42 公斤，超過每人 40 公斤的上限。上方試算一次只計一件。','Add their weights. A 24 kg suitcase and an 18 kg bag each fit the weight limit on their own. Together they weigh 42 kg, over the 40 kg per passenger allowance. The calculator checks one bag at a time.','重さを合計しましょう。24 kgのスーツケースと18 kgのバッグは単体なら重量の上限内ですが、合計42 kgで1人40 kgを超えます。判定ツールは1個ずつ計算します。'),
             'https://www.thsrc.com.tw/ArticleContent/2f73bfbb-d9bb-400e-b806-f6c5ba539368',t('台灣高鐵旅客須知','THSR passenger rules','台湾高鉄の利用案内')),
            (t('行李放哪裡才不會占用別人的空間？','Where can I put my suitcase?','ほかの人の邪魔にならない置き場所は？'),
             t('以東海道新幹線為例，三邊合計 160 公分以內的小件可放腳邊或上方行李架。車廂最後一排座位後方留給已預約的旅客，看起來空著也不要先占用。','On the Tokaido Shinkansen, smaller items up to 160 cm combined can go at your feet or on the overhead rack. Leave the space behind the last row for passengers who booked it, even when it looks empty.','東海道新幹線では3辺の合計が160 cm以内の小さな荷物は足元や荷棚へ。最後列の座席の後ろは予約した人のためのスペースです。空いて見えても置かないようにしましょう。'),
             'https://global.jr-central.co.jp/en/info/oversized-baggage/index.html',t('JR 東海行李圖解','JR Central luggage diagrams','JR東海の荷物案内'))]
        heading=t('帶著行李轉車，三個容易漏看的地方','Three luggage questions before you transfer','乗り換え前に確かめたい荷物の疑問')
    elif key == 'careers':
        rows = [
            (t('在品川站問路，日文要找誰？','Who can help me find my train at Shinagawa?','品川駅で乗り場を聞くなら？'),
             t('站內可以找駅係員（えきかかりいん）。想往東京站，先說目的地，再問月台。「東京駅に行きたいのですが、何番線ですか？」就是「我想去東京站，請問在第幾月台？」','Ask an 駅係員 (eki kakariin), a station staff member. Say “東京駅に行きたいのですが、何番線ですか？” to ask which platform to use for Tokyo Station.','駅構内の案内は駅係員の仕事です。「東京駅に行きたいのですが、何番線ですか？」と目的地を伝えてみましょう。台湾では駅の案内を担当する人を「站務員」と呼びます。'),
             '/japan/',t('查東京圈轉乘','Plan a Tokyo transfer','東京の乗り換えを検索')),
            (t('車掌是司機員嗎？','Is the conductor the driver?','車掌と運転士はどう違う？'),
             t('以 JR 東日本有車掌值乘的列車為例，車掌（しゃしょう）負責開關車門、廣播和巡視車廂。運転士（うんてんし）在駕駛室確認號誌與標誌，操控列車。模擬器讓玩家操作車門，是把兩人的部分工作合在一起。','On a JR East service with a conductor, the 車掌 (shashō) operates doors, makes announcements and checks the cars. The 運転士 (untenshi) observes signals and drives. The simulator lets you handle parts of both jobs.','JR東日本の車掌乗務列車では、車掌はドアの開閉、車内放送や巡回を担当します。運転士は信号や標識を確認して運転します。ゲームでは一人で両方の仕事の一部を体験できます。'),
             '/cab/#cab-doors',t('操作遊戲的車門連鎖','Try the door interlock','ゲームのドア連動を試す')),
            (t('一班車誤點，為什麼隔壁月台也要等？','Why might a second train have to wait?','隣の列車も遅れるのはなぜ？'),
             t('假設兩班車離站後會匯入同一股軌道，先後順序就會影響兩班車。遇到運轉變動，指令員（しれいいん）掌握多班列車的動態，和車站及乘務人員協調。想體驗這種取捨，可以到夜班調度室試排一次。','Imagine two services merging onto one track. Their order affects both trains. During disruptions, a 指令員 (shireiin) coordinates several trains with stations and crews. Try a simplified version in Night Dispatch.','2本の列車が同じ線路に合流すると、発車順が双方に影響します。ダイヤが乱れたときは指令員が複数の列車の状況を把握し、駅や乗務員と調整します。ゲームで順序を考えてみましょう。'),
             '/dispatch/',t('試玩夜班調度室','Play Night Dispatch','夜間指令室で遊ぶ'))]
        heading=t('從候車到發車，認識日本鐵路職稱','Japanese railway job titles on your trip','駅から車内へ、仕事の違いを知ろう')
    else:
        return ''
    notes = []
    for question, answer, url, link in rows:
        if url.startswith('/'):
            url=t('', '/en', '/ja')+url
        notes.append(f'<details><summary>{question}</summary><p>{answer}</p><a href="{url}">{link}</a></details>')
    return f'<section class="field-notes" id="examples"><h2>{heading}</h2>{"".join(notes)}</section>'



def guide_tabs(t, entries):
    links = ''.join(f'<a href="#{anchor}">{name}</a>' for anchor, name in entries)
    return f'<div class="guide-index" role="navigation" aria-label="{t("章節直達","Jump to section","目次")}">{links}</div>'


def luggage_panel(t):
    labels = [
        ('A', t('高', 'Height', '高さ'), 76),
        ('B', t('寬', 'Width', '幅'), 50),
        ('C', t('深', 'Depth', '奥行'), 34)]
    inputs = ''.join(f'<label><span>{a} · {name}</span><input type="number" min="0.1" step=".1" inputmode="decimal" value="{v}" required> cm</label>' for a,name,v in labels)
    return f"""<div class="luggage-lab" id="measure" hidden>
      <div class="bag-art"><svg viewBox="0 0 200 162" aria-hidden="true">
        <g stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none">
          <path d="M77 34V14l18-5 6 5v15" stroke-width="4"/>
          <path d="M47 113v8M72 129v8M134 109v8" stroke-width="8" stroke-linecap="round"/>
          <path d="M43 39l66-18 29 17v72l-66 21-29-17z" fill="#9cd3bd"/>
          <path d="M43 39l29 17v75l-29-17z" fill="#327565"/>
          <path d="M72 56l66-18v72l-66 21z" fill="#458f7b"/>
          <path d="M105 34l-11-6-27 7 11 7" stroke-width="6"/>
          <path d="M84 64v52m14-56v52m14-56v52m14-56v52" stroke="#266255" stroke-width="5" stroke-linecap="round"/>
          <path d="M43 70l29 17 66-18v13l-66 18-29-17z" fill="#ffb141"/>
          <path d="M92 72l11 4-1 12-11-4z" fill="#fff"/>
          <path d="M32 10v127m-5-127h10m-10 127h10M79 145l64-20m-66 15 4 10m60-30 4 10M116 10l33 19m-37-14 7-9m26 28 7-9"/>
        </g>
        <g font-size="15" font-weight="800" fill="currentColor"><text x="11" y="76">A</text><text x="112" y="153">B</text><text x="150" y="15">C</text></g>
      </svg><strong id="size-total"></strong><small>A + B + C</small></div>
      <div class="bag-controls">
        <h3>{t('行李箱要預約嗎？','Does my suitcase need a reservation?','この荷物は予約が必要？')}</h3>
        <p>{t('以一人只帶一只一般行李箱試算。請量外尺寸，包含輪子和把手。','Check one ordinary suitcase for one passenger. Measure the outside, including wheels and handles.','1人につき一般のスーツケース1個で試算。車輪と持ち手を含む外寸を入力してください。')}</p>
        <div class="bag-values">{inputs}
          <label><span>{t('重量','Weight','重さ')}</span><input type="number" min=".1" step=".1" inputmode="decimal" value="20" required> kg</label>
        </div>
        <div class="samples"><span>{t('試算範例','Examples','入力例')}</span>
          <button type="button" data-size="76,50,34,20">160 cm</button>
          <button type="button" data-size="82,53,35,24">170 cm</button>
          <button type="button" id="bag-clear">{t('清空','Clear','クリア')}</button>
        </div>
      </div>
      <div class="bag-results" role="status" aria-atomic="true">
        <div data-area="tw"><b>{t('台灣高鐵','Taiwan High Speed Rail','台湾高鉄')}</b><p id="bag-tw"></p></div>
        <div data-area="jp"><b>{t('東海道、山陽、九州、西九州新幹線','Tokaido, Sanyo, Kyushu & Nishi Kyushu Shinkansen','東海道・山陽・九州・西九州新幹線')}</b><p id="bag-jp"></p></div>
      </div>
    </div>"""


def job_panel(t):
    return f"""<section class="role-round" id="role-round" hidden>
      <div class="round-head"><h2>{t('這一班，誰來處理？','Who handles this?','この場面は誰の仕事？')}</h2><b id="round-no"></b></div>
      <p id="role-prompt" tabindex="-1"></p>
      <div id="role-answers"></div>
      <div class="round-check"><p role="status" id="role-feedback"></p>
      <button id="role-next" type="button" hidden>{t('下一題','Next','次の問題')}</button></div>
    </section>"""


def xp_panel(t):
    return f"""<div class="rank-preview" hidden>
      <div class="rank-line"><b id="driver-rank"></b><span id="driver-xp"></span></div>
      <progress max="1" value="0" aria-label="{t('目前職級進度','Progress in current rank','現在のランクの進捗')}"></progress>
      <p id="driver-gap"></p>
      <h3>{t('下一班能升級嗎？','Can the next run earn a promotion?','次の乗務で昇格できる？')}</h3>
      <div class="xp-settings">
        <label>{t('假設得分','Score','想定スコア')}<input id="xp-score" type="number" step="1" value="800" inputmode="numeric" required></label>
        <label>{t('難度','Difficulty','難易度')}<select id="xp-mode">
          <option value="1">{t('新手','Beginner','初心者')}</option>
          <option value="1.3">{t('專業','Pro','上級')}</option></select></label>
        <label>{t('新拿的任務星','New mission stars','新しく獲得する星')}<select id="xp-stars"><option>0</option><option>1</option><option>2</option><option>3</option></select></label>
      </div>
      <p role="status" id="xp-result"></p>
      <small>{t('從這台裝置讀取遊戲進度。試算不會改動紀錄。','Uses game progress on this device. Estimates do not affect your log.','この端末のゲーム記録から試算します。記録は変更されません。')}</small>
    </div>"""


def precision_panel(t):
    return f"""<div class="stop-trial" hidden>
      <div><b>{t('百公尺停準練習','100 m stopping drill','100 m 定位置停止練習')}</b>
      <p>{t('以 40 km/h 進站，先滑行，再試著用 B2 停在白線前後 1 公尺內。','Start at 40 km/h. Coast, then use B2 to stop within one metre of the white line.','時速40 kmで進入。惰行からB2に切り替え、白線の前後1 m以内に止めましょう。')}</p></div>
      <button id="trial-go" type="button">{t('開始進站','Start approach','進入開始')}</button>
      <div class="stop-rail" aria-hidden="true"><i></i><b></b></div>
      <div id="trial-metrics"><b id="trial-distance">100.0 m</b><span id="brake-range"></span></div>
      <p id="trial-result" role="status"></p>
    </div>"""


def guide_body(key, t, routes):
    def card(title, body, *sources):
        links = ''.join(f'<a href="{escape(url)}">{name}</a>' for name,url in sources)
        return f'<article><h3>{title}</h3><p>{keep_ending(body)}</p><div class="refs">{links}</div></article>'
    def pair(i, heading, left, right):
        attrs=f' id="topic-{i}"' if key in ('etiquette','careers') else ''
        addition=luggage_panel(t) if key=='etiquette' and i==3 else ''
        return f'<section{attrs}><h2><span>{i:02}</span>{heading}</h2>{addition}<div class="pair">{left}{right}</div></section>'

    if key == 'privacy':
        policy=t('https://sectools.tw/privacy-policy','https://sectools.tw/en/privacy-policy','https://sectools.tw/privacy-policy')
        return pair(1,t('駕駛日誌','Driver log','乗務日誌'),
          card(t('本機成績','Local records','端末の成績'),t(
            '職級、成就、紀念章與任務進度儲存在這個瀏覽器。每日勤務依台灣時間計算，保留最近 366 個完成日。個人停車榜按路線、長短程與難度各保留前十名，記錄日期、車型、平均停車誤差與舒適度。成績不會公開排名。瀏覽器也會記住看過的贊助邀請，顯示後 14 天、點過贊助連結後 90 天內不再提醒。',
            'This browser stores ranks, badges, stamps and missions. The log keeps the last 366 completed duty dates in Taiwan time. Each route variant and difficulty has a personal top ten with date, train type, mean stopping error and comfort. Your scores stay off public leaderboards. This browser remembers which support invitations you have seen and pauses reminders for 14 days after a view or 90 days after a click.',
            '職階、実績、スタンプ、ミッションの進行状況はこのブラウザに保存します。台湾時間で直近366日分の乗務達成日を保持します。個人の停止精度ランキングには区間と難易度別に上位10件の日付、車種、平均停止誤差、快適度が残り、外部には公開されません。ブラウザには表示済みの支援案内も記録し、表示後14日間、支援リンクを開いた後は90日間、新しい案内を控えます。')),
          card(t('回放與照片','Replays and photos','リプレイと写真'),t(
            '手動駕駛完成或暫停時自行儲存，會更新該路線最近一趟回放。內容包括模擬時間、列車位置、速度、檔位和停站狀態。攝影圖鑑的縮圖也留在本機。儲存空間不足時，新紀錄可能無法寫入。',
            'Finishing a manual run or saving while paused updates the latest replay for that route. It records simulation time, train position, speed, controls and stops. Photo thumbnails stay in this browser too. Low storage space may prevent new saves.',
            '手動運転の終了時や一時停止中の保存操作で、路線ごとの最新リプレイを更新します。ゲーム内の時刻、列車位置、速度、ノッチ、停車状況などを記録します。写真帳のサムネイルも端末に残ります。空き容量が少ないと保存できない場合があります。'))) + pair(2,t('即時地圖與天氣','Live map and weather','地図と天気'),
          card(t('我的位置','My location','現在地'),t(
            '按下定位並同意後，瀏覽器會取得一次座標。附近車站的距離在裝置上計算，定位點只留在本頁。移動地圖時，底圖服務會收到顯示範圍的圖磚請求。近期搜尋、釘選車站、收藏與班表快取會留在瀏覽器。誤點走勢只使用地圖收到的公開回報，保存最近 3 天、每天最多 4,000 筆，可在走勢圖清除。到站提醒只留在目前頁面。',
            'Using Locate with permission requests a single position. Nearby station distances are calculated on your device. The position stays in page memory. Map providers receive tile requests for the visible area. Searches, pinned stations, favourites and timetables stay in this browser. Delay charts use public reports received here, up to 4,000 per day for three days. Clear them in the chart. Reminders last only while the page is open.',
            '現在地ボタンを押して許可すると、位置を一度だけ取得します。最寄り駅までの距離は端末で計算し、現在地はページ内だけで保持します。地図提供元には表示範囲のタイルを要求します。検索履歴、保存した駅、お気に入り、時刻表はブラウザに残ります。遅延グラフ用の公開情報は直近3日間、1日最大4,000件を端末に保存し、グラフから削除できます。到着通知はこのページ内のみで有効です。')),
          card(t('車站天氣與沿線降雨預報','Station weather and rain forecasts','駅の天気と沿線の降雨予報'),t(
            '鐵道放映室會向 MET Norway 送出你選擇的車站座標和連線 IP，取得當地氣溫預報並在裝置上快取一小時，不會要求你的位置。在車站看板點選天氣時，MET Norway 會收到連線 IP 和車站的固定座標。預報只暫存在分頁記憶體。從即時地圖進入模擬器後，可自行勾選降雨預報，預設關閉。查詢時 MET Norway 會收到網路 IP 與沿線城市的固定座標。遊戲不會傳送你的定位、車次或行程時間。本機會快取該區雨勢結果至少一小時，查詢失敗則暫停重試 15 分鐘，依遊戲時段呈現天色。',
            'Railway Lo-fi sends the selected station coordinates and your IP address to MET Norway, caching the forecast locally for an hour. It never asks for your location. Opening a station forecast sends your IP and the station’s fixed coordinates to MET Norway. The forecast stays in tab memory. The rain forecast is off by default when entering the simulator from the live map. If enabled, MET Norway receives your IP and fixed coordinates for a city along the line. Your GPS position, train number and trip time are excluded. Rain results are cached locally for at least an hour. If the request fails, the simulator uses the time of day and skips new requests for 15 minutes.',
            '鉄道シアターは選んだ駅の座標と接続元IPをMET Norwayに送り、気温予報を端末に1時間保存します。現在地は取得しません。駅の天気を選ぶと、MET Norway にIPアドレスと駅の固定座標が伝わります。予報はタブのメモリ内で一時保存します。地図からシミュレーターに移る際、降雨予報は初期設定でオフです。選ぶとMET NorwayにIPアドレスと沿線都市の固定座標が伝わります。現在地、列車番号、乗車時刻は送信しません。結果は端末に最低1時間保存します。取得に失敗した場合はゲーム内の時間帯を反映し、15分間再取得を控えます。'),
            ('MET Norway','https://api.met.no/doc/TermsOfService'),('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'))) + pair(3,t('管理資料','Managing your data','データの管理'),
          card(t('備份與還原','Backups and restores','バックアップと復元'),t(
            '在「司機手帳」的備份分頁，可用密碼在本機加密下載進度，包含每日勤務完成日和停車榜。密碼與檔案不會上傳。還原前可預覽，確認後會取代進度。回放、縮圖、查車與天氣快取都不在備份內，還原也不會刪除它們。',
            'Use the Backup tab in your collection to encrypt and download progress, including completed duty dates and precision rankings. Passwords and files stay local. Confirming a restore replaces progress after preview. Replays, thumbnails, searches and weather caches are excluded and remain untouched.',
            'コレクションの保存タブから、達成日や停止精度ランキングを含む進行状況を端末上で暗号化して保存できます。ファイルとパスワードは送信しません。復元はプレビュー後の確認で進行状況を上書きします。リプレイ、サムネイル、検索履歴、予報のキャッシュは対象外で、復元後も残ります。')),
          card(t('清除與分享','Clearing and sharing','削除と共有'),t(
            '戰績票的網址包含該趟行車資料與新勳章，成就票僅包含你挑選的勳章。任何取得網址的人都能查看與轉傳，無法遠端收回。清除本站的瀏覽器資料會一併移除本機紀錄，請先下載要保留的進度與照片。從地圖開啟的模擬連結會帶入班次或路線、時間與推估區間。分享前請先確認網址。GitHub 問題回報會公開，請勿附上密碼或備份檔。首頁透過 Cloudflare Zaraz 分別統計查車捷徑和即時地圖卡片的顯示與點擊次數，事件不附車次或定位資料。其他服務請參閱主站政策。',
            'Run links contain that trip and its new badges. Badge links include only the badges you choose. Anyone with the link can view or forward it. Links cannot be revoked. Clear site data in your browser to remove local records. Download any progress and photos you want to keep first. Simulator links from the map include a service or line, time and estimated leg. Check the URL before sharing. GitHub issues are public. Keep passwords and backups private. On the homepage, Cloudflare Zaraz counts views and clicks for the train shortcut and the live map card separately. These events include no train number or GPS position. See the main policy for other services.',
            '乗務記録のURLにはその運転の情報と新しい実績が、実績のURLには選んだ実績だけが含まれます。URLを知る人は閲覧・転送できます。発行後の取り消しはできません。ブラウザのサイトデータを消去すると記録も消えます。残したい進行状況や写真は先に保存してください。地図から開くURLには列車番号または路線、時刻、推定区間が含まれるため、共有前にご確認ください。GitHubの報告は公開されます。パスワードやバックアップは添付しないでください。ホームでは、列車検索ボタンとリアルタイム地図カードの表示とクリックを Cloudflare Zaraz で個別に集計します。イベントに列車番号や現在地は含めません。その他のサービスは本サイトの方針をご覧ください。'),
            (t('SecTools.tw 隱私權政策','SecTools.tw privacy policy','SecTools.tw プライバシーポリシー'),policy))) + pair(4,t('通勤與鐵道任務','Commuting and rail missions','通勤と鉄道ミッション'),
          card(t('接人與通勤','Pickup and commute','お迎えと通勤'),t(
            '常用路線與到月台的時間保存在這個瀏覽器。接人連結包含日期、鐵路系統、車次與接人站。收到連結的人可以查看與轉傳當天的到站預估。誤點預估讀取全站共用的公開車次統計，查詢時無須上傳收藏。',
            'Saved routes and walking times stay in this browser. Pickup links include the date, operator, train and stop. Anyone with a link can view or forward that day’s estimate. Delay outlooks use shared public train statistics without uploading your favourites.',
            '保存した経路と移動時間はブラウザに残ります。お迎えリンクには日付、事業者、列車番号と駅が含まれ、受け取った人は当日の予想を閲覧・転送できます。遅延予測には全員共通の公開統計を利用し、お気に入りは送信しません。')),
          card(t('護照與挑戰','Passport and challenges','乗車手帳とチャレンジ'),t(
            '手動登記的乘車區間、車次、車種與日期、最近 366 個攝影任務完成日和單站挑戰最佳成績留在本機。挑戰起點與時間存在目前分頁。紀念照在裝置上產生，可自行下載。進入列車大亂鬥時，網址會帶入列車或路線代碼與起訖站。',
            'Ride details, dates, the last 366 photo mission dates and the best one-stop score stay on this device. Challenge starting details stay in this tab. Souvenir photos are created locally for download. Multiplayer links include the service or line and both endpoints.',
            '記録した乗車区間・列車番号・車種・日付、直近366回の撮影達成日、一駅運転の最高点は端末に保存します。開始位置と時刻はこのタブに保持します。記念写真は端末で作成してダウンロードできます。対戦ゲームへのリンクには列車または路線の番号と両端の駅が含まれます。')))
    if key == 'report':
        fields=[
            ('title',t('一句話說明問題','Issue title','タイトル'),t('例如：山手線在神田站晚到','Example — Late at Kanda on the Yamanote Line','例　山手線の神田駅で遅れる'),True),
            ('steps',t('如何重現','Steps to reproduce','再現手順'),t('車站、車型、天氣、難度和操作順序','Station, train, weather, difficulty and actions','駅・車種・天候・難易度と操作の順番'),True),
            ('actual',t('實際發生的狀況','What happened','実際の動作'),'',True),
            ('expected',t('預期結果','Expected result','期待した動作'),'',False),
            ('version',t('網站版本（選填）','Site version (optional)','サイトのバージョン（任意）'),'',False),
            ('device',t('裝置與瀏覽器','Device and browser','端末とブラウザ'),'iPhone · Safari',False),
            ('quality',t('畫面風格與光影設定','Graphics style and lighting','画面スタイルと光の設定'),'',False)]
        controls=''
        for name,text,hint,required in fields:
            if name == 'device':
                controls+=f'<p>{t("以下兩欄由這台裝置自動填入，送出前可以修改或清空。","You can edit or clear the two details filled in on this device before sharing.","この端末で自動入力された次の2項目は、送信前に変更または削除できます。")}</p>'
            tag='input' if name in ('title','version','device','quality') else 'textarea'
            controls+=f'<label><span>{text}</span><{tag} name="{name}" placeholder="{hint}" maxlength="{90 if tag=="input" else 600}" {"required" if required else ""}>'
            controls+=('</textarea>' if tag=='textarea' else '')+'</label>'
        groups=[('general',t('其他或建議','Other or suggestion','その他・要望')),('live',t('即時地圖','Live map','リアルタイム地図')),('metro',t('捷運','Metro','地下鉄')),('dispatch',t('夜班調度室','Dispatch','指令室')),('guide',t('鐵道指南','Rail guides','鉄道ガイド'))]
        opts=''.join(f'<option value="{k}">{n}</option>' for k,n in groups+[(k,route[2]) for k,route in routes.items()])
        repo='https://github.com/stwater20/train/issues'
        return f"""<section class="report"><form id="issue" autocomplete="off"><h2>{t('問題詳情','Issue details','報告内容')}</h2>
        <label><span>{t('路線或功能','Route or feature','路線・機能')}</span><select name="route">{opts}</select></label>{controls}
        <button class="depart" type="submit">{t('前往 GitHub 開 Issue','Open issue on GitHub','GitHub で Issue を作成')}</button><p role="status"></p></form>
        <aside><h2>{t('公開內容預覽','Public preview','公開内容の確認')}</h2><pre id="draft"></pre>
        <button id="copyIssue" type="button">{t('複製回報','Copy report','内容をコピー')}</button>
        <p>{t('需要 GitHub 帳號。可在 GitHub 補上截圖，確認後再送出。過長的內容請先複製再貼上。','Sign in to GitHub to submit. You can attach a screenshot there. For long reports, copy and paste the text.','送信にはGitHubアカウントが必要です。画像はGitHubで添付できます。長文はコピーして貼り付けてください。')}</p>
        <div class="refs"><a href="{repo}" rel="noreferrer">{t('查看現有問題','Browse issues','既存の報告を見る')}</a></div></aside></section>
        <script defer src="/js/feedback.js?v=2027010221"></script>"""
    if key == 'etiquette':
        jump=guide_tabs(t,[('examples',t('行李問答','Luggage tips','荷物の疑問')),('topic-1',t('飲食','Food & drink','飲食')),('topic-2',t('手機','Phones','携帯電話')),('topic-3',t('行李試算','Luggage check','荷物の判定')),('topic-4',t('月台','Platform','ホーム'))])
        picker=f"""<div class="country-filter" role="group" aria-label="{t('地區','Region','地域')}" hidden>
            <button data-area="all" aria-pressed="true">{t('台日比較','Compare','比較')}</button>
            <button data-area="tw" aria-pressed="false">{t('台灣','Taiwan','台湾')}</button>
            <button data-area="jp" aria-pressed="false">{t('日本','Japan','日本')}</button></div>"""
        return jump+picker+pair(1,t('在捷運上喝水','Water on the metro','地下鉄での水分補給'),
          card(t('台北捷運、桃捷 · 規定','Taipei & Taoyuan Metro · Rule','台北・桃園メトロ ｜ 規則'),
               t('進入禁止飲食區前先喝完水。台北捷運黃線內連喝水、嚼口香糖也禁止，若因身體不適需要協助，請找站務人員。機捷也有禁飲食區，請看現場標示。','Finish your drink before the no-food zone. Even water and gum are prohibited inside the yellow boundary on Taipei Metro. Ask staff if you feel unwell. Check the signs on Taoyuan Airport MRT too.','台北では黄色い線の内側は水やガムも禁止。体調が悪い場合は駅員に相談を。桃園空港線にも飲食禁止エリアがあるので表示を確認しましょう。'),
               ('台北捷運','https://www.metro.taipei/News_Content.aspx?n=30CCEFD2A45592BF&s=778D785AFF4C4044'),('桃園捷運','https://www.tymetro.com.tw/tymetro-new/tw/_pages/travel-guide/notice.html')),
          card(t('東京 Metro · 禮貌','Tokyo Metro · Courtesy','東京メトロ ｜ マナー'),
               t('東京 Metro 沒有全面禁止車內飲食，仍請留意氣味和周遭乘客。人多時先把餐點收好，等下車再吃。','Tokyo Metro has no blanket ban on eating and drinking. Consider smells and spills. Save a meal for after your ride if the train is crowded.','東京メトロでは車内の飲食を一律には禁止していません。においや食べこぼしに気を配り、混雑時は降りてから食べましょう。'),
               ('東京メトロ FAQ','https://ssl.tokyometro.jp/support/faq_answer?faqno=OpenFAQ-000176&lang=ja'))) + pair(2,t('手機響了怎麼辦','When the phone rings','着信があったら'),
          card(t('台鐵、高鐵 · 寧靜乘車','TRA & THSR · Quiet travel','台湾鉄路・台湾高鉄 ｜ 静かな車内'),
               t('手機調靜音，看影片戴耳機。台鐵建議輕聲接聽或到車廂間通道，台灣高鐵請旅客移到車廂玄關通話。','Silence alerts and use headphones. TRA suggests keeping calls quiet or moving between cars. On Taiwan High Speed Rail, take calls in the vestibule.','携帯はマナーモード、動画にはイヤホンを。台湾鉄路では小声か車両の連結部で、台湾高鉄ではデッキで通話しましょう。'),
               ('台鐵','https://tip.railway.gov.tw/tra-tip-web/tip/tip009/tip911/newsDtl?newsNo=8ae4cac3870fda0c0187178a46f006ed'),('台灣高鐵','https://www.thsrc.com.tw/ArticleContent/55b88034-386c-4044-82d1-ec4b5c665d6a')),
          card(t('東京 Metro · 優先席附近','Tokyo Metro · Priority seating','東京メトロ ｜ 優先席付近'),
               t('切成靜音，車內避免通話。優先席附近若人多到身體會碰觸，東京 Metro 請乘客關掉手機電源。','Use silent mode and avoid calls. Near priority seats, Tokyo Metro asks you to turn off your phone when people are packed close enough to touch.','車内ではマナーモードに設定し通話は控えましょう。優先席付近では体が触れ合うほどの混雑時に電源を切ってください。'),
               ('東京メトロ','https://www.tokyometro.jp/safety/attention/index.html'))) + pair(3,t('帶大型行李箱','Travelling with a suitcase','大きなスーツケース'),
          card(t('台灣高鐵 · 一般行李','THSR · Ordinary luggage','台湾高鉄 ｜ 一般の手荷物'),
               t('單件最長邊不超過 150 公分，長寬高合計不超過 220 公分。每位旅客攜帶的行李總重上限為 40 公斤。','Each piece must measure at most 150 cm on its longest side and 220 cm across all three dimensions combined. Total weight per person is limited to 40 kg.','1個につき最長辺150cm以内、3辺の合計220cm以内。1人あたりの合計重量は40kgまでです。'),
               ('台灣高鐵','https://www.thsrc.com.tw/ArticleContent/2f73bfbb-d9bb-400e-b806-f6c5ba539368')),
          card(t('東海道、山陽、九州、西九州新幹線 · 預約','Tokaido, Sanyo, Kyushu & Nishi Kyushu Shinkansen · Reservations','東海道・山陽・九州・西九州新幹線 ｜ 予約'),
               t('一般行李每人最多兩件，每件限重 30 公斤、最長邊 200 公分、三邊合計 250 公分。行李箱三邊合計超過 160 公分要先訂附特大行李空間的座位。嬰兒車等另有規定。','Up to two ordinary bags per person. Each can weigh up to 30 kg and measure up to 200 cm on the longest side and 250 cm in total. For a suitcase over 160 cm combined, reserve a seat with oversized baggage space. Strollers have separate rules.','通常の荷物は1人2個まで。1個につき30kg以内、最長辺200cm以内、3辺合計250cm以内です。3辺合計が160cmを超えるスーツケースは特大荷物スペース付き座席などを予約してください。ベビーカーなどは別扱いです。'),
               ('JR Central','https://global.jr-central.co.jp/en/info/oversized-baggage/index.html'),('JR東海','https://jr-central.co.jp/notice/detail/info_00136.html'))) + pair(4,t('月台與車門','On the platform','ホームと乗降口'),
          card(t('台北捷運 · 先下後上','Taipei Metro · Let people off first','台北メトロ ｜ 降車優先'),
               t('依月台排隊線候車，空出下車動線。看到有需要的人請主動讓座，別只從外表判斷。','Queue beside the doors and leave room to exit. Offer your seat when someone needs it. Some needs are invisible.','整列位置で待ち、降りる人の通り道を空けましょう。外見だけで判断せず、必要な人に席を譲りましょう。'),
               ('台北捷運','https://web.metro.taipei/QRCode/TaipeiMetroGuides/TaipeiMetroGuide_Chinese.pdf?t=20211009#page=1')),
          card(t('江之電 · 拍照位置','Enoden · Photos','江ノ電 ｜ 撮影場所'),
               t('拍攝列車時留在點字磚內側，不對列車或工作人員開閃光燈。到平交道取景也要讓出道路，別闖入軌道或住宅。','Stay behind the tactile strip and avoid flash towards trains and staff. Keep roads clear at crossings and stay off the tracks and private property.','点字ブロックの内側で撮影し、列車や係員へのフラッシュは控えましょう。踏切付近の道路をふさがず、線路や私有地に入らないでください。'),
               ('江ノ電','https://www.enoden.co.jp/train/faq/'),('鎌倉市','https://www.city.kamakura.kanagawa.jp/kankou/documents/manner.pdf#page=1')))

    if key == 'careers':
        tw = t('台鐵 115 年修訂甄試規範','TRA recruitment rules · 2026 revision','台湾鉄路の採用規程（2026年改訂）')
        table = ''.join(f'<li><strong>{i}</strong>{v}</li>' for i,v in enumerate([
            t('管理師','Administrator','管理師'),
            t('助理工程師、助理管理師、助理研究員','Assistant engineer, assistant administrator or assistant researcher','助理工程師・助理管理師・助理研究員'),
            t('技術員、事務員、司機員、站務員','Technician, clerk, driver or station staff','技術員・事務員・司機員・站務員'),
            t('助理技術員、助理事務員、助理站務員','Assistant technician, clerk or station staff','助理技術員・助理事務員・助理站務員'),
            t('服務員','Service staff','服務員')],7))
        jobs = pair(1,t('現實中的台灣鐵路','Taiwan · On the job','台湾の鉄道の現場'),
          card(tw,t('這是甄試規範列出的非主管職務，數字代表職階。各期實際招考的職缺和資格請查當期簡章。','These are non-managerial grades in TRA’s recruitment rules. Check each hiring notice for vacancies and eligibility.','数字は採用規程にある非管理職の職階です。実際の募集職種や応募条件は各回の募集要項で確認しましょう。')+f'<ul>{table}</ul>',
               ('台鐵 115','https://tip.railway.gov.tw/tra-tip-web/tip/file/828d7fe6-bf71-4c98-bfb0-4f616b0892aa#page=1')),
          card(t('台灣高鐵 · 列車長與駕駛','Taiwan High Speed Rail · On board','台湾高鉄 ｜ 車掌と運転士'),
               t('列車長在車上查驗車票、協助旅客，也負責行車安全相關工作。駕駛負責操控列車。兩個職務各有專業，不能從台鐵招考職階推算高鐵職級。','Conductors check tickets, assist passengers and handle safety duties. Drivers operate the train. THSR has its own roles, separate from TRA recruitment grades.','車掌は車内改札や乗客への対応、安全に関わる業務を担当し、運転士は列車を運転します。台湾鉄路の募集職階を台湾高鉄には適用できません。'),
               ('台灣高鐵','https://www.thsrc.com.tw/Corp/e5d9a893-ea05-4ff7-80e6-cc71c46d2fb4/assets/a66946f2-0270-4eb9-81e7-22d97a345703.pdf#page=168')))
        jobs += pair(2,t('現實中的日本鐵路','Japan · On the job','日本の鉄道の現場'),
          card(t('JR 東日本 · 車掌做什麼？','JR East · What does a conductor do?','JR東日本 ｜ 車掌の仕事'),
               t('在日本查列車長的工作，可以搜尋「車掌」。車掌負責車內廣播、旅客服務與乘降安全。運転士駕駛列車，駅係員協助站內旅客，指令員在班次受影響時協調運轉。','Look for 車掌 (conductor) for announcements, passenger service and safe boarding. 運転士 drive, 駅係員 assist at stations and 指令員 coordinate service during disruptions.','車掌は車内放送、案内や乗降時の安全確認を行います。運転士は列車を運転し、駅係員は駅で接客を担当。ダイヤが乱れた時は指令員が運転を調整します。'),
               ('JR東日本','https://recruit.jreast.co.jp/positions/train_staff/')),
          card(t('品川站 · 站內職稱的例子','Shinagawa · A historical example','品川駅 ｜ 駅の役職の例'),
               t('JR 東日本 2006 年的品川站資料列出駅長、副駅長、助役等職稱。這是當時單一車站的例子。日本各公司招募分類、訓練及晉升辦法各異，應查當期簡章。','A 2006 JR East profile of Shinagawa mentions stationmaster, deputy stationmaster and assistant stationmaster. Titles and career paths vary by company and period. Check current vacancies for requirements.','JR東日本の2006年の資料には品川駅の駅長、副駅長、助役が登場します。当時の一例です。職種や昇進の仕組みは会社によって異なるので、最新の募集要項を確認しましょう。'),
               ('品川 2006','https://www.jreast.co.jp/eco/pdf/pdf_2006/p32.pdf#page=1'),('JR東日本 FAQ','https://recruit.jreast.co.jp/faq/')))
        names = t(['見習司機員','司機員','資深司機員','主任司機員','傳奇司機員'],['Trainee','Driver','Senior driver','Chief driver','Legendary driver'],['見習い運転士','運転士','ベテラン運転士','主任運転士','伝説の運転士'])
        ranks=''.join(f'<li data-xp="{x}"><small>Lv. {i+1}</small><b>{n}</b>{x:,} XP</li>' for i,(n,x) in enumerate(zip(names,(0,1500,5000,12000,25000))))
        jump=guide_tabs(t,[('examples',t('職務日語','Job titles','職種の違い')),('role-round',t('職務測驗','Job quiz','仕事クイズ')),('topic-1',t('台灣','Taiwan','台湾')),('topic-2',t('日本','Japan','日本')),('ranks',t('遊戲升級試算','Rank calculator','ランク試算'))])
        return jump+job_panel(t)+field_notes(key,t)+jobs+f"""<section class="ranks" id="ranks"><h2><span>03</span>{t('遊戲限定 · 司機手帳','In the simulator · Driver log','ゲーム限定 ｜ 運転士手帳')}</h2>
        <p>{t('完成正式班次至少獲得 20 XP，專業模式以得分的 1.3 倍計算，每顆任務新星另加 60 XP。單站練習與觀光不計。下列稱號只用來記錄遊戲進度，與現實職等、證照無關。','Earn at least 20 XP per scored run. Pro multiplies the score by 1.3. Each new mission star adds 60 XP. Practice and sightseeing do not count. These titles have no professional or licensing status.','本運転は最低20 XP。上級は得点の1.3倍で計算し、ミッションの新しい星1つにつき60 XPを加算。練習と観光は対象外です。称号はゲームの進行専用で、実際の職階や免許とは無関係です。')}</p>{xp_panel(t)}<ol>{ranks}</ol></section>"""

    ticks = ''.join(f'<path d="M140 21v{13 if v%20==0 else 6}" transform="rotate({2*v-120} 140 140)"/>' for v in range(0,121,5))
    nums = ''.join(f'<text transform="rotate({2*v-120} 140 140) translate(140 52) rotate({120-2*v})">{v}</text>' for v in range(0,121,20))
    cab = f"""<section class="desk">
      {precision_panel(t)}
      <div class="meter" role="meter" aria-label="{t('車速','Speed','速度')} (km/h)" aria-valuemin="0" aria-valuemax="120" aria-valuenow="0">
      <svg viewBox="0 0 280 280" aria-hidden="true">
      <circle cx="140" cy="140" r="137" stroke="#0d1923" stroke-width="3" fill="url(#cab-metal)"/>
      <circle cx="140" cy="140" r="129" stroke="#415661" stroke-width="3" fill="#11222b"/>
      <path d="M140 15A125 125 0 0 1 248.25 202.5" fill="none" stroke="#de7951" stroke-width="4"/>
      <g stroke="#e5efef" stroke-width="2">{ticks}</g>
      <path id="needle" fill="#ffad45" d="M138 158l1-129h2l2 129Z" transform="rotate(-120 140 140)"/><circle cx="140" cy="140" r="10" fill="#8c999d"/>
      <g stroke="#11222b" stroke-width="3" paint-order="stroke">{nums}</g>
      <text x="140" y="199" id="speed">0</text><text x="140" y="220">km/h</text></svg></div>
      <div class="control"><div class="desk-status"><strong id="atp">ATP · 60 km/h</strong><span id="closed">DOOR</span><span id="bc">BC 0 kPa</span></div><div class="switches"><button id="door">{t('關門','Close doors','ドアを閉める')}</button><button id="restart">{t('重設','Reset','リセット')}</button></div>
      <label for="handle">{t('主控制器','Master controller','マスコン')} <output id="notch">N</output></label>
      <input type="range" min="-8" max="5" value="0" id="handle">
      <div class="switches"><button data-step="-1">{t('煞車','Brake','制動')} −</button><button data-step="0">N</button><button data-step="1">{t('動力','Power','力行')} +</button></div>
      <button type="button" id="eb">EB · {t('緊急煞車','Emergency brake','非常ブレーキ')}</button>
      <p id="readout" role="status"></p></div></section>"""
    return cab_guide.atlas(t)+cab+field_notes(key,t)+cab_guide.references(t)

def generate(root,site,route_text):
    urls=[]
    for lang in LANG:
        def t(*v):
            return v[list(LANG).index(lang)]
        home=local(lang,'/')
        for i,key in enumerate(('cab','etiquette','careers','report','privacy')):
            p=f'/{key}/'
            path=local(lang,p)
            url=site+path
            title=label(key,lang)
            search_title=t(*SEARCH_TITLES.get(key,TITLES[key]))
            desc=t(*LEADS[key])
            photo=site+'/art/cards/'+('shinkansen','yamanote','haneda','chuo','haneda')[i]+'.webp'
            intro=f'<img src="{photo[len(site):]}" width="500" height="250" alt="">'
            extra=''
            if key=='cab':
                photo=site+'/art/cab-guide.webp'
                intro=f'<a class="depart" href="#practice">{t("操作練習","Try the controls","運転体験")}</a>'
                extra=f'<link rel="stylesheet" href="/css/cab-guide.css?v={GUIDE_REV}">'
            if key in ('cab','etiquette','careers'):
                extra += f'<script defer src="/js/rail-guides.js?v={GUIDE_REV}"></script>'
            nav=''
            for k in TITLES:
                current=' aria-current="page"' if k==key else ''
                nav_label = {'cab':'Cab controls','etiquette':'Train etiquette','careers':'Rail careers','privacy':'Data and privacy','report':'Report issue'}.get(k, label(k,lang)) if lang=='en' else label(k,lang)
                nav+=f'<a href="{home}{k}/"{current}>{nav_label}</a>'
            graph=[{'@type':'Article','headline':title,'url':url,'inLanguage':LANG[lang],'description':desc,'image':photo}]
            if key in SEARCH_TITLES:
                graph.append({'@type':'BreadcrumbList','itemListElement':[
                    {'@type':'ListItem','position':1,'name':t('列車駕駛模擬器','Train Simulator','列車運転シミュレーター'),'item':site+home},
                    {'@type':'ListItem','position':2,'name':title,'item':url}]})
            schema=compact({'@context':'https://schema.org','@graph':graph})
            tags=alternatives(site,p)
            xhtml=tags.replace('<link','<xhtml:link').replace('>','/>')
            urls.append(f'\n  <url><loc>{url}</loc>{xhtml}</url>')
            heading=t('列車駕駛模擬器','Train Simulator','列車運転シミュレーター')
            write(Path(root)/path.strip('/')/'index.html',f"""<!DOCTYPE html>
<html lang="{LANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{search_title}｜{heading} | SecTools.tw</title>
<meta name="description" content="{desc}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">{tags}
<meta property="og:url" content="{url}"><meta property="og:title" content="{search_title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{photo}"><meta property="og:type" content="article"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg?v=2026122106"><link rel="stylesheet" href="/css/locale.css"><link rel="stylesheet" href="/css/rail-guides.css?v={GUIDE_REV}">{extra}
<script defer src="/js/locale.js"></script><script type="application/ld+json">{schema}</script></head>
<body data-guide="{key}"><header><a class="brand" href="{home}"><svg viewBox="0 0 64 60" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>{heading}</a>{switch(lang,p)}</header>
<nav>{nav}</nav>
<main><div class="intro"><div><b>RAIL GUIDE　/　0{i+1}</b><h1>{title}</h1><p>{desc}</p></div>{intro}</div>
{guide_body(key,t,route_text[lang])}
{field_notes(key,t) if key=="etiquette" else ""}
<a class="depart" href="{home}{'hualien/' if key=='cab' else ''}">{t('試駕花東線','Drive the Hualien line','花東線を運転') if key=='cab' else t('回到出發大廳','Return to the lobby','ロビーへ戻る')}</a></main>
<footer>{brand('guide',lang)}</footer></body></html>
""")
    return ''.join(urls)
