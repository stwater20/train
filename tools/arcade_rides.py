"""Game previews and first-run instructions in Traditional Chinese, English and Japanese."""

RIDE_COPY = {
    'model': dict(
        tag=('模型造景', 'Model railway', '鉄道模型'),
        intro=(
            '先坐進駕駛室，繞著模型桌跑一圈。看好窗外哪段空地適合蓋車站，再邀朋友一起鋪條支線。',
            'Take a lap from the cab. Pick a spot for a station as the scenery rolls by, then invite a friend to lay a branch line.',
            'まずは運転台からレイアウトを一周。車窓から駅を置く場所を見つけたら、友だちと一緒に支線を延ばしてみよう。',
        ),
        steps=[
            (
                ('挑一列車', 'Choose a train', '車両を選ぶ'),
                (
                    '車頭的金色號碼代表你開的車。駕駛座有人時，點「車庫」另選一列。空車可按「接手駕駛」。',
                    'Look for the gold number on the front of your train. Take an empty cab with 接手駕駛 or choose a train in 車庫.',
                    '自分の列車は先頭の金色の番号が目印。空車なら「接手駕駛」、先客がいたら「車庫」で別の車両を選ぼう。',
                ),
            ),
            (
                ('試跑一圈', 'Take a lap', '試運転に出る'),
                (
                    '按「發車」起步，點時速表叫出調速旋鈕。切到「駕駛室」，拖曳畫面就能看兩側風景。',
                    'Tap 發車 to start and the speedometer to adjust your speed. Switch to 駕駛室 and drag to look out the side windows.',
                    '「發車」で出発。速度計をタップすると調速つまみが出る。「駕駛室」に切り替え、ドラッグで左右の車窓を眺めよう。',
                ),
            ),
            (
                ('延伸軌道', 'Extend the line', '線路を延ばす'),
                (
                    '按「鋪軌」，找橘色圓圈標出的軌道末端。點下一格自動接軌，再用「造景」布置沿線。',
                    'Tap 鋪軌 and find an orange ring at a loose end. Tap the next tile to extend the track, then add scenery with 造景.',
                    '「鋪軌」でオレンジ色の輪が付いた線路の端を探そう。隣のマスを押して延ばし、「造景」で沿線を飾れる。',
                ),
            ),
        ],
        tip=(
            '想讓列車自己停靠？在車站旁的直軌裝上感應器，列車經過時就會停留 4 秒。',
            'For an automatic station stop, place a sensor on a straight section of track by the platform. Trains will wait there for four seconds.',
            '駅のそばの直線区間にセンサーを置くと、列車がそこで自動的に4秒間停車する。',
        ),
    ),
    'roam': dict(
        tag=('多人捉迷藏', 'Multiplayer hide-and-seek', 'みんなでかくれんぼ'),
        intro=(
            '池上月台上，那個走走停停的人是你朋友嗎？混進旅客裡，試著在對方認出你之前先找到他。',
            'Is that your friend pacing the platform at Chishang? Blend in with the crowd and try to spot them before they spot you.',
            '池上駅のホームで立ち止まったあの人、もしかして友だち？ 乗客に紛れて、相手に気づかれる前に見つけよう。',
        ),
        steps=[
            (
                ('約在同一站', 'Meet at a station', '駅で待ち合わせ'),
                (
                    '選池上或關山，按「走進」進站。打開「找真人 · 偽裝」，點「邀朋友一起找」分享連結。',
                    'Choose Chishang or Guanshan and tap 走進 to enter. Open 找真人 · 偽裝 and tap 邀朋友一起找 to share the station link.',
                    '池上か関山を選び、「走進」で駅へ。「找真人 · 偽裝」から「邀朋友一起找」を押し、駅のリンクを友だちに送ろう。',
                ),
            ),
            (
                ('混進人群', 'Blend in', '人混みに紛れる'),
                (
                    '點附近的旅客，選「模仿這身穿搭」。再用「模仿 NPC 散步」，讓角色自己走走停停。',
                    'Tap a passenger and choose 模仿這身穿搭 to copy their outfit. Use 模仿 NPC 散步 to walk and pause like the crowd.',
                    '近くの乗客をタップし、「模仿這身穿搭」で服装をまねよう。「模仿 NPC 散步」なら歩いたり止まったりする動きも自動に。',
                ),
            ),
            (
                ('認出朋友', 'Make a guess', '友だちを見破る'),
                (
                    '靠近可疑的旅客，點他再選「我猜是真人」。猜中得 1 分，猜錯要等 5 秒才能再猜。',
                    'Get close to a passenger, tap them and choose 我猜是真人. A hit earns one point. A miss means a five-second wait.',
                    '気になる乗客に近づいてタップし、「我猜是真人」を選ぼう。当たれば1点。外すと次の挑戦まで5秒待つ。',
                ),
            ),
        ],
        tip=(
            '同一位玩家每分鐘只能讓你得分一次。認出朋友後，不妨上車選「觀察司機」，看看誰在開車。',
            'You can score off the same player only once a minute. Board a train and select 觀察司機 to check who’s driving.',
            '同じ相手から得点できるのは1分に1回。友だちを見つけたら乗車して、「觀察司機」で運転士にも注目しよう。',
        ),
    ),
    'track': dict(
        tag=('鋪軌解謎', 'Track puzzle', '線路パズル'),
        intro=(
            '山城裡的月台都有人等車。手上只剩幾段鐵軌和幾座橋，怎麼繞過山林，把大家準時送到終點？',
            'Passengers are waiting in the hills. With a limited supply of track and bridges, can you get everyone to the terminus on time?',
            '山あいの駅で乗客が列車を待っている。限られた線路と橋で森を抜け、時間内にみんなを終点まで運べるかな？',
        ),
        steps=[
            (
                ('從車頭鋪軌', 'Start at the train', '列車から線路を敷く'),
                (
                    '從紅色火車往外拖曳，或點上下左右的相鄰格。鋪錯了，點已鋪的那一格就能退回。',
                    'Drag from the red train or tap a tile above, below or beside it. Tap any rail you laid to trim the route back to that tile.',
                    '赤い列車からドラッグするか、上下左右のマスをタップ。敷き直すときは戻りたいマスの線路をタップしよう。',
                ),
            ),
            (
                ('繞到月台', 'Plan your pickups', '駅を経由する'),
                (
                    '月台數字是等車人數。先接上足夠的月台，再通往方格旗。每跨一格水面會用掉一座橋。',
                    'Platform numbers show how many riders are waiting. Pick up enough before the flag. Each water tile uses one bridge.',
                    '駅の数字は待っている人数。目標人数を乗せられるように駅を経由して旗へ。水上は1マスにつき橋が1つ必要。',
                ),
            ),
            (
                ('發車拚三星', 'Go for three stars', '三つ星に挑戦'),
                (
                    '比較預計用時和時限，再按「發車」。點星星查看三星時限，載齊所有乘客並趕上才算三星。',
                    'Tap the stars to check the three-star time. Compare your estimate, then tap Depart. Bring everyone in by that time for all three stars.',
                    '星をタップして三つ星の制限時間を確認。予想時間と見比べて「発車」を押し、全員を乗せて間に合えば三つ星。',
                ),
            ),
        ],
        tip=(
            '鋪軌時不計時。兩條路一樣長時，挑彎道和橋少的那條，列車通常會更早到站。',
            'The clock starts at departure. If two routes are the same length, the one with fewer bends and bridges is usually faster.',
            '時計が動くのは発車してから。同じ長さのルートなら、カーブや橋が少ない方が早く着きやすい。',
        ),
    ),
    'dispatch': dict(
        tag=('節奏調度', 'Rhythm dispatch', 'リズム運行指令'),
        intro=(
            '港口的燈亮了，第一班車正駛向岔路。從港都到雪原，六個夜班等你跟著節拍，把列車送進正確的車站。',
            'The harbour lights come on as the first train approaches the junction. Route trains to the beat across six shifts, from the docks to the snowfields.',
            '港に灯がともり、最初の列車が分岐に近づく。港町から雪原まで、六つの夜勤で拍に合わせて列車を目的の駅に導こう。',
        ),
        steps=[
            (
                ('先看車頭', 'Check the destination', '先頭の文字を見る'),
                (
                    '選「緩行」開始調度。看車頭的字母，找出相同字母的終點站。發亮的軌道就是目前走向。',
                    'Start with Local. Match the letter on the front of the train to a station. The lit rails show where the switches lead.',
                    'まずは「各停」で指令開始。先頭の文字と同じ駅を探そう。光っている線路が今の進路だ。',
                ),
            ),
            (
                ('選對岔路', 'Choose a branch', '分岐を切り替える'),
                (
                    '點 1 選上下線。上線用 2 選 A 或 B，下線用 3 選 C 或 D。也能按數字鍵。',
                    'Tap 1 for the upper or lower branch. Use 2 to pick A or B above, and 3 for C or D below. Number keys work too.',
                    'ポイント1で上下を選ぶ。上は2でA・B、下は3でC・Dを切り替える。キーボードの数字キーでも操作できる。',
                ),
            ),
            (
                ('踩拍進站', 'Catch the beat', '拍に合わせる'),
                (
                    '趁車頭抵達前踩拍切換道岔，抵達正確車站可多得 30 分。連續送對還有額外加分。',
                    'Switch on the beat before the train reaches the junction. A correct arrival earns 30 bonus points if you timed it right. Keep the streak going.',
                    '列車が来る前に拍に合わせて切り替えよう。正しい駅に着けばリズムボーナスが30点。連続で成功するとさらに加点。',
                ),
            ),
        ],
        tip=(
            '幾班車擠在一起時，按「暫停發車」先把路上的車送完。要讓整個畫面停下來，按「暫停」或 P。',
            'Tap Hold to stop new departures while trains already on the map keep moving. To freeze the whole shift, tap Pause or press P.',
            '混み合ったら「発車待ち」で次の発車を保留し、走行中の列車を先に通そう。全体を止めるなら一時停止かPキー。',
        ),
    ),
    'zero': dict(
        tag=('極速挑戰', 'Speed challenge', '限界速度に挑戦'),
        intro=(
            '從花蓮一路衝向豐田，沿途各站直接通過。突破音速後，留意前窗，說不定會遇上流星雨或極光。',
            'Race from Hualien to Fengtian without stopping. Once you break the sound barrier, watch the sky for a meteor shower or the northern lights.',
            '花蓮から豊田まで、途中駅をすべて通過する特別列車。音速を超えたら前方の空に注目。流星群やオーロラに出会えるかも。',
        ),
        steps=[
            (
                ('選速度倍率', 'Pick a multiplier', '倍率を選ぶ'),
                (
                    '第一趟可選 ×10、×25 或 ×50。想挑戰更高倍率，先選 ×50，再按「發車」。',
                    'Start at ×10, ×25 or ×50. To unlock higher speeds, choose ×50 and tap Depart.',
                    '最初は×10、×25、×50から選べる。さらに上を目指すなら×50を選んで「発車」を押そう。',
                ),
            ),
            (
                ('推到 P5', 'Power up to P5', 'P5に入れる'),
                (
                    '點「超頻」或按空白鍵，直接切到 P5 加速。想多看一眼窗外，再按一次就能回 N 檔滑行。',
                    'Tap Boost or press Space to go straight to P5. For a longer look out the window, press again to coast in neutral.',
                    '「ブースト」かスペースキーで一気にP5へ。景色をゆっくり眺めたいときはもう一度押し、Nで惰行しよう。',
                ),
            ),
            (
                ('解鎖下一檔', 'Unlock more speed', '次の倍率を解放'),
                (
                    '×50 完賽後，改用 ×100 衝到極速並跑完全程，解鎖 ×500 和 ×1,000。',
                    'Finish at ×50 to unlock ×100. Reach top speed at ×100 and finish the run to unlock ×500 and ×1,000.',
                    '×50で完走すると×100が解放される。次は×100で最高速度を出して完走し、×500と×1,000を解放しよう。',
                ),
            ),
        ],
        tip=(
            '出發前勾選「無盡模式」，過了豐田就以原來的速度接回花蓮。至少跑完一圈，再從暫停選單結算。',
            'Choose Endless mode to loop back to Hualien at full momentum. Complete at least one lap, then pause to end your run.',
            '発車前に「エンドレス」を選ぶと、豊田を越えても速度を保ったまま花蓮へ。一周以上走ってから一時停止して精算しよう。',
        ),
    ),
}
