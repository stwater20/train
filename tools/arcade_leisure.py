"""Short introductions and first-play guides for the four quieter railway activities."""

LEISURE_COPY = {
    'lofi': dict(
        tag=('音樂風景', 'Music & scenery', '音楽と車窓'),
        intro=(
            '暮色漸濃，列車沿著海灣開過。放一首〈海線末班〉，讓這趟旅程陪你讀書，或陪你發一會兒呆。',
            'Watch a train follow the bay at dusk. Put on “Coastal Night” while you study, or just sit back and watch the scenery go by.',
            '夕暮れの海辺を列車が走り抜けます。「海辺の終電」を流して、読書のお供に。たまには何もせず、ぼんやり眺めるのもおすすめです。',
        ),
        steps=[
            (('挑一段風景', 'Pick a scene', '風景を選ぶ'), (
                '從海灣、縱谷和雪山挑一景。想多看一點周圍的風景，試試把鏡位切到「沿線遠景」。',
                'Choose the bay, valley or snowy village. For a wider view of the railway, switch from Auto camera to Panorama.',
                '海辺、田園、雪の山里から好きな風景を選びます。周りの景色も楽しむなら、カメラを「沿線の風景」に切り替えてみましょう。',
            )),
            (('對一下時鐘', 'Set the clock', '駅を選ぶ'), (
                '點時鐘旁的站名，從花蓮換到東京，看看兩地的時刻和預報氣溫差多少。',
                'Tap the station name by the clock. Switch from Hualien to Tokyo to compare local times and temperature forecasts.',
                '時計のそばの駅名をタップ。花蓮から東京に切り替えて、現地時刻と予想気温を比べてみましょう。',
            )),
            (('放首歌吧', 'Put on music', '音楽を流す'), (
                '選一首內建配樂，按播放就會循環。也可以選 YouTube，貼上喜歡的影片連結。',
                'Pick a track and press Play to hear it on repeat. Or choose YouTube and paste a video link.',
                '好きな曲を選んで再生すると、繰り返し流れます。YouTubeを選んで動画のリンクを貼ることもできます。',
            )),
        ],
        tip=(
            '試著點一下時鐘上的數字。前往「零號月台」的車票藏在那裡，不必等到午夜。',
            'Tap the digits on the clock to find a ticket to Platform Zero. No need to wait until midnight.',
            '時計の数字をタップすると、隠れていた「0 番線」のきっぷが現れます。真夜中まで待たなくても大丈夫です。',
        ),
    ),
    'bento': dict(
        tag=('便當手作', 'Bento making', '駅弁作り'),
        intro=(
            '木盒裡鋪上芝麻白飯，排骨旁邊留一格給滷蛋。把你最想帶上火車的那一盒，做成明信片寄給朋友。',
            'Fill a cedar box with sesame rice, tuck a soy egg beside the pork chop and send a friend a postcard of your perfect train lunch.',
            '木の弁当箱にごま塩ごはんを敷いて、排骨の隣には煮卵をひとつ。旅に持っていきたい駅弁を絵はがきにして、友だちに送りましょう。',
        ),
        steps=[
            (('先選便當盒', 'Choose a box', '箱を選ぶ'), (
                '選好盒子再鋪飯。想快一點開動，點下方三種便當配法的其中一盒，直接換菜。',
                'Choose a box and a rice base. For a head start, pick one of the three sample bentos below and swap ingredients.',
                '弁当箱を選んでごはんを敷きます。手早く作るなら、下の盛り付け例から一箱選んで、中身を入れ替えてみましょう。',
            )),
            (('搭配三樣小菜', 'Add the sides', 'おかずを詰める'), (
                '放一道主菜，配菜最多三樣。再點一次就能取下，選第四樣會換掉最早放的那一道。',
                'Choose one main and up to three sides. Tap a side again to remove it. A fourth side replaces the first.',
                '主菜は一つ、おかずは三品まで。もう一度押すと外せます。四品目を選ぶと、最初に入れた一品と入れ替わります。',
            )),
            (('寄張明信片', 'Send a postcard', '絵はがきを送る'), (
                '選好主菜就能按「分享我的便當」。下載明信片留念，或複製連結讓朋友接著換菜。',
                'Once you have a main, tap Share my bento. Download the postcard or copy the link so a friend can try a different combination.',
                '主菜を選んだら「駅弁をシェア」へ。絵はがきを保存したり、リンクを送って友だちに続きを作ってもらったりできます。',
            )),
        ],
        tip=(
            '裝好再換盒子，菜色會保留。試試把同一份鮭魚飯從朱紅八角盒換到松綠橢圓盒，看看哪盒更上相。',
            'Changing the box keeps your ingredients. Try the same salmon lunch in the red octagon and the green oval. Which makes the better postcard?',
            '弁当箱を替えても中身はそのまま。鮭の塩焼きを朱の八角重と松葉色の小判型に詰めて、写真映りを比べてみましょう。',
        ),
    ),
    'models': dict(
        tag=('模型鑑賞', 'Model showcase', '車両鑑賞'),
        intro=(
            '台鐵 EMU800 的微笑藏在哪裡？把車頭轉向自己，沿著那道黃色弧線往上看，再數數有幾盞頭燈。',
            'Can you spot the smile on Taiwan’s EMU800? Turn the cab toward you, follow the yellow curve and count the headlights.',
            '台湾のEMU800はどこが笑っているのでしょう。車両を正面に向けて、黄色いカーブを目でたどり、前照灯の数も数えてみましょう。',
        ),
        steps=[
            (('找一款列車', 'Find a train', '車両を探す'), (
                '在車種清單切換台灣或日本，也可以輸入車型代號搜尋。點選車輛，送上展示台。',
                'Filter the collection by Taiwan or Japan, or search by model code. Select a train to put it on the turntable.',
                '台湾と日本で絞り込むか、形式名で検索します。気になる車両を選ぶと、展示台に載ります。',
            )),
            (('繞著車身看', 'Look closer', '角度を変える'), (
                '在 3D 展示台拖曳旋轉模型，按「看側面」對齊車身，再用雙指放大車門和窗框。',
                'Drag to rotate the 3D model. Choose Side for a straight-on view, then pinch to zoom in on the doors and window frames.',
                '3D展示台でドラッグして回転させます。「側面」で真横に向けたら、指を広げてドアや窓枠を拡大してみましょう。',
            )),
            (('開進夜色裡', 'Run at night', '夜の走行を楽しむ'), (
                '切到「2.5D 風景館」，選「夜間」再按「行駛」。分別切換頭燈和車廂燈，看光落在哪裡。',
                'Open 2.5D scenery, choose Night and press Run. Toggle the headlights and interior lights separately to see what each illuminates.',
                '「2.5D ジオラマ」で「夜」を選び、「走行」を押します。前照灯と室内灯を別々に切り替えて、光が届く場所を見比べましょう。',
            )),
        ],
        tip=(
            '放大後拖曳會移動近景。想繼續轉車，按「看車頭」就會回到原來的倍率。',
            'Once you zoom in, dragging pans across the model. Choose Front to reset the zoom and rotate again.',
            '拡大中はドラッグで表示位置が動きます。もう一度回転させたいときは「正面」で元の倍率に戻せます。',
        ),
    ),
    'stamps': dict(
        tag=('環島集章', 'Stamp rally', 'スタンプラリー'),
        intro=(
            '彰化的火車頭怎麼轉身？猴硐的貓怎麼過橋？跟著車站實拍找線索，沿途在集章冊蓋下 16 枚遊戲原創章。',
            'How do locomotives turn at Changhua? How do cats cross the bridge at Houtong? Find clues in station photos and collect 16 original stamps.',
            '彰化の機関車はどうやって向きを変える？ 猴硐の猫はどうやって橋を渡る？ 駅の写真を手がかりに、ゲームオリジナルのスタンプを16個集めましょう。',
        ),
        steps=[
            (('點站名上車', 'Pick a stop', '出発駅を選ぶ'), (
                '從臺北出發，或點地圖上的站名搭車。抵達後放大站景，再讀一讀這站的故事。',
                'Start in Taipei or tap a station name on the map. When you arrive, enlarge the photo and read the station story.',
                '台北から出発するか、地図の駅名をタップ。着いたら写真を拡大して、駅にまつわる物語を読んでみましょう。',
            )),
            (('答對親手蓋', 'Press your stamp', '答えて押す'), (
                '按「挑戰蓋章」回答在地小考。答錯可以看提示再試，答對後記得親手把章蓋下去。',
                'Open Stamp challenge and answer the local quiz. If you miss, read the hint and try again. Once you get it right, press the stamp.',
                '「クイズに挑戦」でご当地クイズに答えます。間違えてもヒントを読んで再挑戦。正解したら自分でスタンプを押しましょう。',
            )),
            (('多拿一顆星', 'Earn a star', '星を集める'), (
                '蓋完章再挑戰進階題，答對就能拿一顆星。喜歡這站的風景，也能下載車站明信片。',
                'After stamping, try the bonus challenge to earn a star. You can also save a postcard of the station.',
                'スタンプを押したら応用クイズへ。正解すると星が一つもらえます。気に入った駅の絵はがきも保存できます。',
            )),
        ],
        tip=(
            '想先去下一站就先走吧。日後用同一個瀏覽器打開集章冊，點已蓋的章就能回去補星星。',
            'Ready for the next stop? Come back in the same browser and tap a stamp in your book to try that station’s bonus challenge later.',
            '先に次の駅へ進んでも大丈夫。同じブラウザでスタンプ帳を開き、押したスタンプをタップすれば、後から応用クイズに挑戦できます。',
        ),
    ),
}
