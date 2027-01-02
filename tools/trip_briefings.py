"""Short driving exercises for the simulated journeys, in zh, en and ja.

Distances are measured from the previous stop or to the next stop. The
limits and gradients below belong to islandRoute in js/island-trips.js.
"""

TRIP_PRACTICE = {
    'beimen': (
        '北門到鹿麻產有 9.24 公里。出站限速解除後，試著把時速穩在 35 公里附近，連續一公里只調一次動力。',
        'You have 9.24 km from Beimen to Lumachan. Once the departure limit lifts, hold close to 35 km/h for a full kilometre with just one power adjustment.',
        '北門から鹿麻產までは9.24km。発車時の速度制限が終わったら、力行ノッチの調整を1回に抑え、1kmにわたって時速35km前後を保ってみましょう。'),
    'dulishan': (
        '樟腦寮到獨立山的上坡很陡。出站後先看速度表，記住列車開始加速時的動力檔位，爬到半途再試著退一檔，看看還能不能維持車速。',
        'On the steep climb out of Zhangnaoliao, note the power notch at which speed starts to rise. Halfway to Dulishan, drop one notch and see if you can hold your speed.',
        '樟腦寮を出たら、急な上りで速度が上がり始める力行ノッチを覚えましょう。独立山までの中間点で一段戻し、速度を保てるか試します。'),
    'jiaoliping': (
        '距離梨園寮和交力坪各剩 500 公尺時，分別記下車速。試著用相同的速度進入最後一段，比較兩站各滑行了多遠才需要煞車。',
        'Check your speed 500 m before both Liyuanliao and Jiaoliping. Try to match the two readings and see how far you can coast before braking at each station.',
        '梨園寮と交力坪のそれぞれ手前500mで速度を確認します。同じ速度から惰行を始めて、ブレーキをかけるまでに進めた距離を比べましょう。'),
    'fenqihu': (
        '水社寮開往奮起湖，先在上坡用低一檔的動力減速。接近終點時看著剩餘距離，挑戰在最後 225 公尺前降到時速 15 公里。',
        'On the climb from Shuisheliao to Fenqihu, ease back one power notch to shed speed. Watch the distance counter and aim for 15 km/h by the last 225 m.',
        '水社寮から奮起湖への上りで、力行を一段弱めて速度を落とします。残り距離を見ながら、最後の225mに入るまでに時速15kmまで減速してみましょう。'),
    'shizilu': (
        '多林到十字路的後半段，留意坡度顯示何時由上坡轉為下坡。換到 N 檔，觀察速度表，試著在時速 30 公里內滑行過彎。',
        'In the second half of the run from Duolin to Shizilu, watch for the grade to turn downhill. Select N and see if you can coast through a bend below 30 km/h.',
        '多林から十字路への後半、勾配表示が上りから下りに変わる所を探します。ノッチをNに戻し、時速30km以内でカーブを惰行してみましょう。'),
    'erwanping': (
        '十字路到二萬平要連爬 12.16 公里。距終點剩 6 公里和 3 公里時各看一次預定到達時間，估算照目前速度還來不來得及。',
        'The climb from Shizilu to Erwanping runs for 12.16 km. With 6 km and then 3 km left, compare the clock with your scheduled arrival. Will your current pace get you there in time?',
        '十字路から二万平まで12.16kmの上りです。残り6kmと3kmで時計と到着予定時刻を見比べ、今の速度で間に合うか予想してみましょう。'),
    'summit': (
        '在神木和阿里山各試一次輕煞停車。等車速降到步行速度，盯著停車誤差尺微調煞車，挑戰兩站都停在目標前後一公尺內。',
        'Practise a gentle stop at Shenmu and again at Alishan. At walking pace, use the stop gauge to fine-tune the brake. Aim to finish within one metre of both marks.',
        '神木と阿里山で、そっと止める練習です。歩く速さまで落としたら停止位置の目盛りを見てブレーキを調整し、両駅とも誤差1m以内を目指しましょう。'),
    'zhaoping': (
        '把到沼平的 1.3 公里當成起步練習。先守住出站的時速 18 公里限制，等儀表跳到 30 再加一檔，看看車速要多久才有變化。',
        'Use the 1.3 km to Zhaoping to practise starting. Stay within the 18 km/h departure limit. When the display changes to 30, add one notch and watch how long the train takes to respond.',
        '沼平までの1.3kmで発車を練習します。最初は時速18kmの制限を守り、表示が30に変わったら力行を一段上げて、速度が変わるまでの時間を測りましょう。'),
    'shenmu': (
        '往神木的下坡，試著從 B1 開始逐檔加重煞車。找出車速剛好不再往上爬的那一檔，坡度變陡時再看看同一檔夠不夠。',
        'On the descent to Shenmu, start at B1 and add one brake notch at a time. Find the first setting that stops the speed rising. Does it still work when the slope steepens?',
        '神木への下りで、B1から一段ずつブレーキを強めます。速度が上がらなくなるノッチを探し、坂が急になると同じ強さで足りるか確かめましょう。'),
    'sunrise': (
        '對高岳到祝山只剩 1.35 公里。試著把這一段的最高時速留在 25 公里以內，對照車上時鐘，看看能不能準點停進祝山。',
        'There are just 1.35 km from Duigaoyue to Zhushan. Give yourself a 25 km/h ceiling for this last leg and use the cab clock to see if you can still arrive on time.',
        '対高岳から祝山まではあと1.35km。この区間は自分で時速25kmを上限に決め、運転台の時計を見ながら定時到着に挑戦しましょう。'),
    'mianyue': (
        '塔山開往眠月的 3 公里比前一段平緩。試著在還剩 2 公里時短暫回到 N 檔，記住車速，再到剩 1 公里時重做一次，比較掉速快慢。',
        'The 3 km from Tashan to Mianyue is gentler than the previous leg. Try a short spell in N with 2 km left. Repeat with 1 km left and compare how quickly you lose speed.',
        '塔山から眠月への3kmは手前の区間より勾配が緩やかです。残り2kmと1kmで同じ時間だけNに戻し、速度の落ち方を比べましょう。'),
    'shuishan': (
        '從沼平開到水山只有一站，正好練最後十公尺。第一次停妥後記住誤差方向，第二次只微調最後一檔煞車，挑戰半公尺內的完美停車。',
        'The single stop from Zhaoping to Shuishan is ideal for practising the last ten metres. Note whether you stopped short or long. Change just the final brake notch on your next run and aim for a perfect stop within 0.5 m.',
        '沼平から水山までの一駅で最後の10mを練習します。手前に止まったか行き過ぎたかを覚え、次は最後のブレーキだけ調整して誤差50cm以内を狙いましょう。'),
    'shenao': (
        '瑞芳往海科館，第一座隧道出口正好接一段陡下坡。出洞先看速度表，再逐檔加煞車，試著把這段下坡的時速穩在 45 公里附近。',
        'The first tunnel out of Ruifang opens onto a steep descent towards Haikeguan. Check your speed at the exit, then add brake one notch at a time to hold about 45 km/h.',
        '瑞芳を出て最初のトンネルを抜けると、海科館へ向かう急な下りです。出口で速度を確かめ、ブレーキを一段ずつ強めて時速45km前後を保ちましょう。'),
    'neiwan': (
        '九讚頭到合興、富貴到內灣剛好都是 2.2 公里。試著用同樣的起步方式跑這兩段，看看終點前的慢行會讓你多花幾秒。',
        'Jiuzantou to Hexing and Fugui to Neiwan are both 2.2 km. Use the same start on both legs and time how many seconds the final speed restriction adds on the way to Neiwan.',
        '九讚頭から合興と、富貴から内湾はどちらも2.2km。同じ加速で発車して、終点手前の速度制限で何秒差がつくか時計で比べましょう。'),
    'liujia': (
        '從竹中到六家，試著用煞車缸壓力錶練習鬆煞車。接近停車點時退一檔，等 BC 讀值往下走，再決定要不要繼續放鬆。',
        'Use the approach to Liujia from Zhuzhong to practise releasing the brake. Ease off one notch near the stop mark and wait for the BC reading to fall before deciding whether to ease off again.',
        '竹中から六家へ向かい、ブレーキを緩める練習です。停止位置に近づいたら一段緩め、ブレーキシリンダーの圧力を示すBCの値が下がるのを待って次の操作を決めます。'),
    'coast': (
        '新埔到通霄和通霄到苑裡的站距相近，試著在各站前一公里記下車速。第二次進站時提早一點收動力，看看能不能少用一檔煞車。',
        'The runs into Tongxiao and Yuanli are similar in length. Note your speed a kilometre before each stop. Cut power a little earlier on the second approach and see if you can use one less brake notch.',
        '通霄と苑裡へ向かう二つの区間はほぼ同じ長さです。各駅の手前1kmで速度を記録し、二度目は少し早く力行を切ってブレーキを一段弱められるか試しましょう。'),
    'chengzhui': (
        '成功到追分只有 2.2 公里。給自己一次起步的限制，切到 N 檔後就不再補動力，看看能不能一口氣滑到進站煞車的位置。',
        'Try the 2.2 km from Chenggong to Zhuifen with a single burst of power. Once you select N, leave the power off and see if you can coast all the way to your braking point.',
        '成功から追分までの2.2kmで、力行は発車時の一度だけ。Nに戻したら再び加速せず、停車のためにブレーキをかける所まで惰行で届くか試しましょう。'),
    'jiji': (
        '集集出發後，等出站限制結束再把速度帶到每小時 45 公里。距水里約 3.7 公里時坡度會變，試著只用 N 檔和輕煞車守住速度。',
        'After the departure limit at Jiji ends, build up to 45 km/h. The grade changes about 3.7 km before Shuili. Try holding that speed with just neutral and light braking.',
        '集集の発車時の制限が終わったら時速45kmまで加速します。水里まで約3.7kmで勾配が変わったら、Nと軽いブレーキだけで速度を保ってみましょう。'),
    'shalun': (
        '長榮大學到沙崙有 3.1 公里。先看出站限速，再看終點前的 45 公里慢行，挑戰兩處都不超速，停車誤差也控制在三公尺內。',
        'On the 3.1 km from Chang Jung Christian University to Shalun, watch the departure limit and the final 45 km/h restriction. Stay within both and stop within three metres of the mark.',
        '長榮大學から沙崙までの3.1kmでは、発車時の制限と終点手前の時速45km制限に注目。両方の制限を守り、停止誤差3m以内に挑戦します。'),
    'south': (
        '金崙往太麻里，距終點剩 5.45 公里時正好走完一半。看一眼時鐘，試著替後半段的減速和停車多留一點時間，挑戰準點抵達。',
        'With 5.45 km left to Taimali, you are halfway from Jinlun. Check the clock and try to arrive on time by budgeting a few extra seconds for slowing and stopping in the second half.',
        '金崙から太麻里まで残り5.45kmでちょうど中間点です。時計を確認し、後半の減速と停車に少し余裕を残して定時到着を狙いましょう。'),
    'chishang': (
        '從池上開到海端，留意停車誤差前面的正負號。往關山時，上一站若停得太早就稍晚煞車，若停過頭就提早一點，看看能縮小多少誤差。',
        'Check the sign of your stop error at Haiduan after leaving Chishang. For Guanshan, brake a little later if you stopped short or earlier if you overshot. How much can you reduce the error?',
        '池上を出て海端に停車したら、停止誤差の符号を確認します。関山では手前に止まったなら少し遅く、行き過ぎたなら早めにブレーキをかけ、誤差を縮めましょう。'),
    'yilanWest': (
        '暖暖到四腳亭只有 2.3 公里，下一段到瑞芳卻有 5 公里。兩次出站都從低檔慢慢加速，試著只在較長的那一段用到最高動力檔。',
        'Nuannuan to Sijiaoting is 2.3 km, then Ruifang is another 5 km. Start both legs by building power gradually and save the top power notch for the longer run.',
        '暖暖から四腳亭までは2.3km、次の瑞芳までは5kmです。どちらも低いノッチから徐々に加速し、最大の力行ノッチを使うのは長い区間だけにしてみましょう。'),
    'yilanHills': (
        '從猴硐經三貂嶺、牡丹到雙溪，連續三站挑戰停車誤差三公尺內。每次開門前記住誤差最大的一站，下一趟專心修正那一站。',
        'From Houtong, try to stop within three metres of the mark at Sandiaoling, Mudan and Shuangxi in succession. Check each error before opening the doors and focus on the largest one next time.',
        '猴硐を出て三貂嶺、牡丹、雙溪の3駅連続で停止誤差3m以内に挑戦。ドアを開ける前に誤差を確認し、次の運転では最もずれた駅を重点的に練習しましょう。'),
    'yilanCoast': (
        '大里到大溪有 4.7 公里，大溪到龜山有 4.6 公里。把這兩段當成一組，第二段減少動力和煞車之間的切換，再比較兩次行車時間。',
        'Dali to Daxi is 4.7 km and Daxi to Guishan is 4.6 km. Time both runs. On the second, switch between power and braking less often and see what happens to your time.',
        '大里から大溪までは4.7km、大溪から龜山までは4.6km。後半は力行とブレーキの切り替えを減らして、二つの区間の所要時間を比べてみましょう。'),
    'yilanPlain': (
        '礁溪到四城是這段最長的站間。試著在行程中段選一公里，讓時速維持在 75 到 80 公里之間，留意坡度改變時要怎麼調整動力。',
        'Jiaoxi to Sicheng is the longest leg here. Pick a kilometre in the middle and keep your speed between 75 and 80 km/h. Notice how much power you need as the grade changes.',
        'この区間で最も駅間が長いのは礁溪から四城までです。中ほどの1kmを時速75〜80kmで走り、勾配が変わるときに必要な力行の強さを探りましょう。'),
    'yilanLuodong': (
        '宜蘭出站約 500 公尺就開始爬坡。先穩住動力檔位，觀察速度表，等坡度回到平地再退一檔，看看列車還會不會繼續加速。',
        'The climb begins about 500 m out of Yilan. Hold the power notch steady and watch the speedometer. Drop one notch when the line levels out and see if the train keeps accelerating.',
        '宜蘭を出て約500mで上りが始まります。力行ノッチを保って速度計を観察し、平坦になったところで一段戻しても加速が続くか確かめましょう。'),
    'yilanSuao': (
        '從冬山開往蘇澳新，在千分之十的下坡練習控速。先把時速壓在 75 公里內，試著在距蘇澳新剩 1.34 公里前平順減到 70。',
        'From Dongshan to Su’aoxin, practise speed control on the 10‰ descent. Stay below 75 km/h and ease down to 70 before the distance to Su’aoxin reaches 1.34 km.',
        '冬山から蘇澳新へ向かう10‰の下りで速度を調整します。時速75km以内を保ち、蘇澳新まで残り1.34kmになる前に滑らかに時速70kmまで落としましょう。'),
    'northNanao': (
        '永樂往東澳，在隧道內看著剩餘距離練減速。接近洞口就準備收動力，試著在距東澳還有 790 公尺前，把時速降到 65 公里。',
        'Use the distance counter inside the tunnel from Yongle to Dong’ao. Ease off before the exit and try to be down to 65 km/h by the time you have 790 m left to the stop.',
        '永樂から東澳へのトンネルで残り距離を頼りに減速します。出口の手前で力行を切り、東澳まで残り790mになる前に時速65kmまで落としてみましょう。'),
    'northHeping': (
        '漢本到和平的最後 750 公尺有兩段慢行。先降到時速 65 公里，再在剩 300 公尺前降到 45，試著一路煞到停妥都不用補動力。',
        'The final 750 m from Hanben into Heping have two speed steps. Reach 65 km/h first, then 45 by the last 300 m. Try to finish the stop without applying power again.',
        '漢本から和平への最後の750mでは制限速度が二段階で下がります。まず時速65km、残り300mまでに45kmに落とし、そのまま力行せずに停車してみましょう。'),
    'northChongde': (
        '過和仁後，把距崇德剩 3 公里當成檢查點。接下來的下坡會變陡，試著在進入時速 65 公里的慢行區前就穩住車速，避免急煞。',
        'After Heren, check your speed with 3 km left to Chongde. The descent ahead steepens. Try to settle at 65 km/h before the restriction begins so you can avoid braking sharply.',
        '和仁を出て崇徳まで残り3kmで速度を確認します。この先は下りが急になります。制限区間の手前で時速65kmに落ち着かせ、急なブレーキを避けましょう。'),
    'northHualien': (
        '新城到景美和崇德到新城都是 5.3 公里。試著在兩站前各剩 500 公尺時記下車速，到站後對照停車誤差，找出較好掌握的進站速度。',
        'Chongde to Xincheng and Xincheng to Jingmei are both 5.3 km. Note your speed 500 m before each station and compare your stop errors. Which approach speed felt easier to manage?',
        '崇徳から新城、新城から景美はどちらも5.3km。各駅の手前500mで速度を記録し、停止誤差を比べて、自分が止めやすい進入速度を探してみましょう。'),
}
