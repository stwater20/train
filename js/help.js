/* help.js — 三語共用駕駛說明，中文版由 game.js 組裝 */
'use strict';

// The manual and tutorial share the same on-track landmark in every locale.
const traLimitTip=L('車頭進入下一段時，依駕駛台顯示的新限速行駛。','When the front enters a new section, follow the speed limit shown in the cab.','先頭が次の区間に入ったら、運転台に表示される制限速度に従います。');
const traSpeedMarker=L('白底黑字的速限牌','white speed board','白地に黒い数字の速度標識');
const releaseMarker=ROUTE.japan||ROUTE.jpSign
  ? L('上下黑、左右白的四個三角形','black triangles above and below, white on both sides','上下が黒、左右が白の三角模様')
  : L('黑色斜線牌','black diagonal stripe','黒い斜線の標識');
const traPlateHelp=ROUTE.key==='hualien' ? L(
  '看到上下兩面速限牌時，普悠瑪號和太魯閣號看上方紅框牌，其他車種看下方白牌。',
  ' Where two boards are stacked, Puyuma and Taroko use the red-rimmed upper board. Other trains use the white board below.',
  '上下に並ぶ場合、普悠瑪号と太魯閣号は上段の赤枠、ほかの列車は下段の白い標識に従います。'
) : '';
// These sections are shared by all three manuals. Only describe hardware
// present on the selected route. The operating rules below are game rules.
function manualSection(heading,items,ordered=false){
  const list=ordered?'ol':'ul';
  return '<section><h3>'+heading+'</h3><'+list+'>'+items.filter(Boolean).map(t=>'<li>'+t+'</li>').join('')+'</'+list+'></section>';
}
const manualStart=manualSection(L('先看這一班','Before you set off','運転を始める前に'),[
  L('以下是一般駕駛的遊戲規則。時刻、號誌與防護動作都經過簡化，零號列車另有規則。',
    'These are simplified rules for normal driving. Timetables, signals and protection are simulated. Train Zero has its own rules.',
    '通常運転向けのゲーム内ルールです。ダイヤ、信号、保安装置の動作は簡略化しています。零号列車には別のルールがあります。'),
  ROUTE.mrt
    ? L('捷運關妥車門後即可起步，先確認車內速限。','On the metro, check the cab limit and depart once the doors close.','地下鉄ではドアが閉まったら車内の制限速度を確認して発車できます。')
    : TRA_LINE
    ? L('花蓮站看月台末端的開車燈，其他停靠站等車長哨音。出現提示時按 <kbd>C</kbd> 或點提示喚呼「出發 All Right！」。',
        'At Hualien, wait for the departure lamp at the platform end. Elsewhere, wait for the conductor’s whistle. Press <kbd>C</kbd> or tap the callout when prompted.',
        '花蓮駅ではホーム端の発車合図灯、ほかの駅では車掌の笛を確認します。表示が出たら <kbd>C</kbd> またはタップで「出発 All Right！」と喚呼します。')
    : L('關門後先等發車提示，再推動力。出現指差喚呼提示時，按 <kbd>C</kbd> 或點提示。',
        'After the doors close, wait for the departure cue before applying power. Press <kbd>C</kbd> or tap a point-and-call prompt to respond.',
        '閉扉後は発車合図を待ってから力行します。指差喚呼の表示が出たら <kbd>C</kbd> またはタップで応答します。'),
  L('留意車內廣播和字幕。語音可在設定調整，實際可用語音依裝置而異。',
    'Watch the captions for onboard announcements. Voice options in Settings depend on your device.',
    '車内放送は字幕でも確認できます。設定で選べる音声は端末によって異なります。')
]);
const manualController=L(
  '<li><b>P1–P5</b> 逐段加力，接近速限時回 N 滑行。下坡即使在 N 檔也可能加速。</li><li><b>B1–B8</b> 數字越大煞車越強，制動力需要時間建立。<b>EB</b> 用於緊急停車。</li>',
  '<li><b>P1–P5</b> apply increasing power. Return to N to coast near the limit. Speed can still rise downhill in N.</li><li><b>B1–B8</b> apply progressively stronger braking. Allow time for the brakes to build up. Use <b>EB</b> for an emergency stop.</li>',
  '<li><b>P1–P5</b> は数字が大きいほど強く加速します。制限速度に近づいたら N で惰行。下りでは N でも加速することがあります。</li><li><b>B1–B8</b> は数字が大きいほど強いブレーキです。効くまでの時間を見込んで操作し、緊急時は <b>EB</b> を使います。</li>');
const manualStops=manualSection(L('進站停車','Stopping at a station','駅での停車'),[
  L('看「距停車位置」和月台方向。煞車距離隨車型、速度、坡度與天氣改變，換車後可先用單站練習試煞。',
    'Check the distance to the stop mark and the platform side. Braking distance depends on the train, speed, gradient and weather. Try an approach in Practice when switching trains.',
    '停止位置までの距離とホームの方向を確認します。制動距離は車両、速度、勾配、天候で変わります。車両を替えたら停車練習で感覚をつかみましょう。'),
  L('最後幾公尺用 B1–B2 微調，讓誤差接近 0。若距停車點仍超過 15 m，請低速往前移。越過停車點逾 15 m，會判定過站。',
    'Use B1–B2 to bring the error close to zero. Creep forward if more than 15 m short. Going more than 15 m past the mark counts as a missed stop.',
    '最後は B1–B2 で誤差を 0 に近づけます。15 m を超えて手前なら少し前進し、目標を 15 m より先まで過ぎると通過扱いになります。'),
  L('完全停穩後按 <kbd>空白鍵</kbd> 開門。尖峰載客任務要選對月台側。旅客上下車後會自動關門。',
    'Stop fully and press <kbd>Space</kbd> to open the doors. In Rush hour, select the platform side. The doors close automatically after boarding.',
    '完全に停車してから <kbd>Space</kbd> で開扉します。ラッシュ輸送ではホーム側を選択します。乗降が終わると自動で閉まります。')
],true);

const manualSpeed=[];
if(CAB_SIGNAL){
  manualSpeed.push(L('依駕駛台的 <b>','Follow the <b>','運転台の <b>')+PROTECTION+
    L('</b> 速限行駛。提早減速，等顯示提高後再加速。','</b> limit in the cab. Brake ahead of reductions and accelerate only once the display changes.','</b> 表示に従います。早めに減速し、表示が上がってから加速します。'));
}else if(TRA_LINE){
  manualSpeed.push(L('','The ','')+'<b>'+traSpeedMarker+'</b>'+L('標示下一段限速。',' shows the limit for the next section.','は次の区間の制限速度です。')+traPlateHelp,
    L('車頭進入下一段時速限立即更新，施工慢行結束也看下一面數字牌。降速要提前煞車，提速等「目前限速」提高。遇到限制重疊時取較低值。',
      'The limit changes as the front enters the next section, including at the end of track work. Brake in advance and wait for the cab limit to rise before accelerating. The lowest applicable limit wins.',
      '工事区間の終点を含め、先頭が次の区間に入ると制限速度が切り替わります。手前で減速し、表示が上がってから加速します。複数の制限があれば低い方を守ります。'));
}else{
  manualSpeed.push(L('數字牌標示限速，車頭到達前就要完成減速。解除標的特徵是<b>',
    'Brake to the posted speed before the front reaches the board. Look for <b>',
    '数字の標識までに減速します。解除標識は<b>')+releaseMarker+L('</b>。','</b> on the end board.','</b>が目印です。'),
    L('一般地面限速要等車尾出清。相鄰區間可能直接銜接下一面數字牌，限制重疊時依較低速限行駛。',
      'Ordinary trackside restrictions end when the rear clears. A new speed board can replace the end board at a shared boundary. Observe the lower limit if restrictions overlap.',
      '通常の速度制限は最後尾が抜けるまで続きます。区間が連続すると次の速度標識が解除標識に代わる場合があります。制限が重なれば低い方に従います。'));
  if(JP_WAYSIDE){
    if(ROUTE.key==='keikyu')manualSpeed.push(L(
      '京急本線彎道的黑底白字「6」「8」代表編組輛數。以 6 輛車為例，車頭到「6」時車尾就已出清，不用再等一個車長。仍要確認目前限速已提高。',
      'On Keikyū Main Line curves, white 6 and 8 on black identify train lengths. When the front reaches your car count, the rear is already clear. Do not wait another train length. Check the cab limit before accelerating.',
      '京急本線の曲線で黒地に白い「6」「8」は編成両数です。先頭が自分の両数の標識に達した時点で最後尾は通過済みです。さらに列車長分を待つ必要はありません。加速前に制限速度を確認します。'));
    if(['keiyo','chuo'].includes(ROUTE.key))manualSpeed.push(L(
      '京葉線與中央線速限數字下的小字是限制區間長度，單位為公尺。',
      'On the Keiyō and Chūō lines, the small number below the speed is the length of the restriction in metres.',
      '京葉線と中央線では、制限速度の下の小さな数字は制限区間の長さ（m）です。'));
    manualSpeed.push(L(
      '施工慢行先看黑白預告標下的速度，黃圓標前降到指定速度，綠圓標表示區間終點。等車尾通過，再確認駕駛台速限。',
      'For track work, read the speed below the black and white advance board. Slow to that speed by the yellow disc. The green disc marks the end. Wait for the rear to pass and recheck the cab limit.',
      '工事による徐行では白黒の予告信号の下にある速度を読み、黄色の円形信号までに減速します。緑色の円形信号が終点です。最後尾の通過後に制限速度を確認します。'));
  }
}
manualSpeed.push(L(
  '「目前限速」是現在要遵守的速度。「前方」顯示即將遇到的變化。超速觸發自動煞車後，車速降到比目前限速低至少 1 km/h 才會解除。',
  'Follow the current limit. The “Ahead” display previews upcoming changes. Automatic overspeed braking releases once your speed is at least 1 km/h below the current limit.',
  '現在の制限速度を守り、「前方」で次の変化を確認します。速度超過による自動ブレーキは、現在の制限速度を 1 km/h 以上下回ると解除されます。'));
const manualLimits=manualSection(L('速限','Speed limits','速度制限'),manualSpeed);

const manualSignals=BLOCKS.length&&!CAB_SIGNAL?manualSection(L('閉塞號誌','Block signals','閉そく信号'),[
  L('綠燈可依速限行駛。黃燈前減到 45 km/h 以下並維持到該閉塞區間結束。紅燈前停車，等燈號改變。',
    'Green permits running within the limit. Slow to 45 km/h or less by a yellow signal and hold it through the block. Stop before red and wait for the signal to change.',
    '青は制限速度内で進行。黄は信号機までに 45 km/h 以下に減速し、その閉そく区間の終わりまで守ります。赤は手前で止まり、現示が変わるのを待ちます。'),
  ROUTE.lead&&L('花東線以前車車尾判斷閉塞是否出清。綠、黃、紅燈的喚呼依序為「閉塞 All Right」、「閉塞注意」、「閉塞險阻」。',
    'On the Hualien line, the leading train’s rear must clear the block. Follow the point-and-call prompt for each aspect.',
    '花東線では先行列車の最後尾で閉そく区間の開通を判定します。信号に合わせて指差喚呼しましょう。')
]):'';
const routeTip={
  keikyu:L('鮫洲停車時有快特待避。2100 形起步的音階聲重現早期變頻器，800 形則是 2019 年退役的歷史車型。',
    'Wait at Samezu while a fast limited express overtakes. The 2100 recreates the scale of its original inverter. The historic 800 retired in 2019.',
    '鮫洲では快特を待避します。2100形の発車音は登場時のインバータの音階を再現しています。800形は2019年に引退した車両です。'),
  keiyo:L('新木場到市川鹽濱的遊戲區間沿東京灣行駛，靠站前注意月台方向。',
    'The game follows Tokyo Bay from Shin-Kiba to Ichikawashiohama. Check the platform side before stopping.',
    '新木場から市川塩浜まで東京湾沿いを走ります。停車前にホームの方向を確認しましょう。'),
  enoden:L('腰越往江之島的路面併用區間限速 25 km/h，江之島站前再降至 15 km/h。',
    'The shared street section from Koshigoe towards Enoshima is limited to 25 km/h. Slow to 15 km/h before Enoshima.',
    '腰越から江ノ島方面の併用軌道は 25 km/h、江ノ島駅手前では 15 km/h に減速します。'),
  tamsui:!ROUTE.metro&&L('北投往淡水為第三軌供電路段，遊戲採手動駕駛。','The Beitou–Tamsui section uses third-rail power. The game lets you drive manually.','北投から淡水は第三軌条方式。ゲームでは手動運転です。'),
  alishan:L('林鐵軌距 762 mm。遊戲採一輛機車牽引三輛客車。上坡滑行時減速較快，下坡請提早煞車。',
    'This 762 mm gauge railway uses one locomotive and three coaches in the game. Expect to lose speed quickly coasting uphill and brake earlier downhill.',
    '軌間 762 mm の森林鉄道です。ゲームでは機関車1両が客車3両を牽引します。上りは惰行で減速しやすく、下りでは早めにブレーキをかけましょう。')
}[ROUTE.key];
const manualConditions=manualSection(L('沿線與天氣','Along the route','沿線と天候'),[
  routeTip,
  ROUTE.key==='alishan'&&(!ROUTE.journey||ROUTE.journey.id==='sunrise')&&L(
    '祝山線有 3.6 km 縮短版和 6.25 km 全程版。兩版都為練習加停對高岳，實際觀日列車的停站請查林鐵公告。',
    'Both the 3.6 km short course and the 6.25 km Zhushan run add a practice stop at Duigaoyue. Check the operator’s notice for actual sunrise stops.',
    '祝山線は短縮版 3.6 km と全区間版 6.25 km があります。どちらも練習用に対高岳で停車します。実際のご来光列車の停車駅は林鉄の案内でご確認ください。'),
  CROSSINGS.length&&L('遇到平交道，經過鳴笛標後、抵達平交道前按 <kbd>H</kbd>，一般計分行程通過時加 10 分。',
    'Press <kbd>H</kbd> after the whistle board and before a level crossing to earn 10 points when you cross on a scored run.',
    '踏切では警笛標識を過ぎてから踏切までに <kbd>H</kbd> を押すと、通常の採点走行で通過時に10点加算されます。'),
  L('坡度以千分率表示，+8‰ 表示水平前進 1,000 m 上升 8 m。雨天煞車力最多降低 15%。專業模式下，濕滑時低速使用 P4、P5 可能空轉。',
    'A +8‰ grade rises 8 m per 1,000 m horizontally. Rain can reduce braking by up to 15%. In Pro, P4 or P5 at low speed on wet rails can cause wheel slip.',
    '+8‰ は水平距離 1,000 m で 8 m 上る勾配です。雨天時は制動力が最大 15% 低下します。上級では濡れたレール上で低速時に P4、P5 を使うと空転することがあります。')
]);

const manualScoring=(()=>{
  const modes=[DIFFS.easy,DIFFS.pro];
  const rows=[
    [L('停車誤差尺','Stop gauge','停止誤差ゲージ'),d=>d.gauge+' m'],
    [L('超速逾 1 km/h，每秒','More than 1 km/h over, per second','超過幅が 1 km/h を超えると毎秒'),d=>'−'+2*d.penK],
    [L('自動煞車門檻','Automatic braking','自動制動の条件'),d=>L('超速逾 ','More than ','超過幅が ')+d.atp+' km/h'+L('',' over',' 超')],
    [PROTECTION+L(' 介入',' intervention',' 作動'),d=>'−'+30*d.penK],
    [L('手動 EB，車速逾 7.2 km/h','Manual EB above 7.2 km/h','7.2 km/h 超で手動 EB'),d=>'−'+10*d.penK],
    [L('過站','Missed stop','通過'),d=>'−'+60*d.penK]
  ];
  if(BLOCKS.length&&!CAB_SIGNAL)rows.push([L('闖紅燈','Passing red','停止信号冒進'),d=>'−'+150*d.penK]);
  const table='<div class="tbl"><table><thead><tr><th>'+L('計分項目','Scoring','採点項目')+'</th>'+
    modes.map(d=>'<th>'+d.name+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(([label,value])=>'<tr><td>'+label+'</td>'+modes.map(d=>'<td>'+value(d)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  return '<section><h3>'+L('難度與計分','Difficulty and scoring','難易度と採点')+'</h3><p>'+
    L('新手時刻較寬鬆，有減速提示和預計停車位置，不會空轉。專業採較緊的模擬時刻表。',
      'Beginner allows extra time and provides braking cues and a predicted stop without wheel slip. Pro uses a tighter simulated timetable.',
      '初心者は余裕のあるダイヤで減速案内と停止予測があり、空転しません。上級では余裕の少ない模擬ダイヤで運転します。')+'</p>'+table+'<p>'+
    L('停車誤差在 0.5、1、3、8、15 m 內依序得 100、80、55、25、5 分。開門時判定準點分，晚 5 秒以內得 40 分，之後每秒少 1.5 分，四捨五入、最低 0 分。專業模式早到超過 20 秒只得 20 分。',
      'Stop within 0.5, 1, 3, 8 or 15 m for 100, 80, 55, 25 or 5 points respectively. Opening the doors up to 5 seconds late earns 40 timing points. Each extra second costs 1.5 timing points, rounded to a whole score with a floor of zero. In Pro, arriving more than 20 seconds early earns only 20 timing points.',
      '停止誤差 0.5、1、3、8、15 m 以内で順に100、80、55、25、5点です。開扉時の遅れが5秒以内なら定時点は40点。以降は毎秒1.5点ずつ減り、四捨五入で最低0点です。上級では20秒を超える早着は20点になります。')+'</p></section>';
})();

const HELP_EN=`<div class="helphead"><div><p class="eyebrow">Driver's handbook</p><h2>How to drive</h2></div><button class="btn" id="ovClose" type="button" aria-label="Close the handbook">Close</button></div>
<div class="help">
${manualStart}
<section><h3>Master controller</h3>
  <div class="chips"><i class="p">P5</i><i class="p">P4</i><i class="p">P3</i><i class="p">P2</i><i class="p">P1</i><i class="n">N</i><i class="b">B1</i><i class="b">B2</i><i class="b">…</i><i class="b">B8</i><i class="e">EB</i></div>
  <ul>${manualController}</ul></section>
<section><h3>Controls</h3>
  <div class="tbl"><table><thead><tr><th>Action</th><th>Keyboard</th><th>Touch</th></tr></thead><tbody>
    <tr><td>One notch toward power</td><td><kbd>W</kbd> or <kbd>↑</kbd></td><td>▲ Power</td></tr>
    <tr><td>One notch toward brake (up to B8)</td><td><kbd>S</kbd> or <kbd>↓</kbd></td><td>▼ Brake</td></tr>
    <tr><td>Back to neutral</td><td><kbd>N</kbd></td><td>Neutral</td></tr>
    <tr><td>Emergency brake</td><td><kbd>E</kbd></td><td>Emergency</td></tr>
    <tr><td>Open doors once stopped</td><td><kbd>Space</kbd></td><td>Doors</td></tr>
    <tr><td>Horn</td><td><kbd>H</kbd></td><td>Horn</td></tr>
    <tr><td>Pause</td><td><kbd>P</kbd></td><td>Pause</td></tr>
    <tr><td>Classic / immersive layout (large windows)</td><td><kbd>I</kbd></td><td>—</td></tr>
    <tr><td>Open this handbook</td><td><kbd>?</kbd></td><td>Help</td></tr>
  </tbody></table></div>
  <p>You can also tap a notch on the controller, e.g. tap <b>B4</b> to jump straight to B4.</p></section>
${manualStops}
${manualLimits}
${manualSignals}
${manualConditions}
${manualScoring}
<section><h3>Unlocks and stamps</h3>
  <ul>
    <li><b>Trains</b>: some trains need to be unlocked. An A or better on the Hualien line unlocks the EMU900, the sunrise achievement unlocks steam loco SL-31, and finishing the Enoden in Pro mode unlocks the Type 300.</li>
    <li><b>Station stamps</b>: stop within 3 m to collect that station’s stamp; finishing a route stamps the starting station.</li>
  </ul></section>
<button class="btn door big" id="ovGo" type="button">Back to driving</button>
</div>`;

const HELP_JA=`<div class="helphead"><div><p class="eyebrow">運転士ハンドブック</p><h2>操作説明</h2></div><button class="btn" id="ovClose" type="button" aria-label="操作説明を閉じる">閉じる</button></div>
<div class="help">
${manualStart}
<section><h3>マスコン</h3>
  <div class="chips"><i class="p">P5</i><i class="p">P4</i><i class="p">P3</i><i class="p">P2</i><i class="p">P1</i><i class="n">N</i><i class="b">B1</i><i class="b">B2</i><i class="b">…</i><i class="b">B8</i><i class="e">EB</i></div>
  <ul>${manualController}</ul></section>
<section><h3>操作キー</h3>
  <div class="tbl"><table><thead><tr><th>操作</th><th>キーボード</th><th>タッチ</th></tr></thead><tbody>
    <tr><td>力行側へ1段</td><td><kbd>W</kbd> / <kbd>↑</kbd></td><td>▲ 力行</td></tr>
    <tr><td>ブレーキ側へ1段（B8まで）</td><td><kbd>S</kbd> / <kbd>↓</kbd></td><td>▼ ブレーキ</td></tr>
    <tr><td>中立に戻す</td><td><kbd>N</kbd></td><td>N に戻す</td></tr>
    <tr><td>非常ブレーキ</td><td><kbd>E</kbd></td><td>非常ブレーキ</td></tr>
    <tr><td>停車後にドアを開ける</td><td><kbd>Space</kbd></td><td>ドア</td></tr>
    <tr><td>警笛</td><td><kbd>H</kbd></td><td>警笛</td></tr>
    <tr><td>一時停止</td><td><kbd>P</kbd></td><td>一時停止</td></tr>
    <tr><td>標準／没入型の画面切替（大画面のみ）</td><td><kbd>I</kbd></td><td>—</td></tr>
    <tr><td>この説明を開く</td><td><kbd>?</kbd></td><td>操作説明</td></tr>
  </tbody></table></div>
  <p>マスコンの段を直接タップしても切り替えられます（例：<b>B4</b> をタップ）。</p></section>
${manualStops}
${manualLimits}
${manualSignals}
${manualConditions}
${manualScoring}
<section><h3>車両の解放と駅スタンプ</h3>
  <ul>
    <li><b>車両</b>：一部の車両は実績で解除できます。花東線で A 以上の評価なら EMU900、「祝山のご来光」で蒸気機関車 SL-31、上級モードで江ノ電を完走すると 300形。</li>
    <li><b>駅スタンプ</b>：停止誤差 3 m 以内でその駅のスタンプを獲得。完走すると始発駅のスタンプも押せます。</li>
  </ul></section>
<button class="btn door big" id="ovGo" type="button">運転に戻る</button>
</div>`;
