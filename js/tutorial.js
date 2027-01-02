/* tutorial.js — 新手教學：依目前路線，帶玩家從起點開到第一站。可以隨時跳過 */
'use strict';

const kmhNow=()=>S.v*3.6;
const distJian=()=>STATIONS[1].pos-S.pos;
/* 每一步：when() 成立才出現（出現時暫停時間並顯示說明），cond() 成立就進下一步 */
let TUT_STEPS=[];
function buildTut(){
  const s0=stName(STATIONS[0]), s1=stName(STATIONS[1]), sEnd=stName(STATIONS[STATIONS.length-1]);
  const L0=LIMITS.find(x=>x.s<=0), lim0=L0?L0.v:LINE_MAX, e0=L0?L0.e:0, coastAt=Math.max(10,lim0-5);
  const clearAt=L0?limitEnd(L0):0;
  const c1=CROSSINGS.find(c=>c<STATIONS[1].pos), w1=c1!=null?WHISTLES[CROSSINGS.indexOf(c1)]:0, w=(ROUTE.japan||ROUTE.jpSign)?'笛':'鳴';
  const AL=ROUTE.key==='alishan', JP=!!ROUTE.japan, keikyu=ROUTE.key==='keikyu';
  const gradeTip=AL||keikyu?L('上坡掉速時補動力，下坡即使回 N 也可能加速，要提早用煞車控速。',' Add power if speed falls on a climb. Brake early on descents, where the train can accelerate in neutral.','上りで速度が落ちたら力行し、下りでは惰行中も加速するので早めにブレーキで調整します。'):'';
  // Keep coaching through the long first restriction, especially where
  // coasting to the board would stall a forest train on the gradient.
  const holdHint=()=>{
    const speed=kmhNow(), limit=currentLimit();
    if(speed>=limit-2 && S.acc>0)return L('速度還在增加，輕拉煞車','Speed rising — brake gently','速度上昇中、軽くブレーキ');
    if(speed<limit*.63 && distJian()>200)return L('速度偏低，補動力後再滑行','Add power, then coast again','少し力行してから再び惰行');
    return L('守住限速，留意坡度','Hold the limit and watch the grade','制限速度と勾配を確認');
  };
  const steps=[
  {title:L('歡迎來到駕駛室','Welcome to the cab','運転台へようこそ'), hi:[],
   text:L(`這是新手教學，會帶你從<b>${s0}</b>開到下一站<b>${s1}</b>。每出現一個新提示，時間會先停住，看完按「繼續」再操作。不想看可以按右上角「跳過教學」。`,
          `This tutorial takes you from <b>${s0}</b> to the next station, <b>${s1}</b>. Each time a new tip appears, time stops; read it, then press “Continue”. You can skip it any time with “Skip tutorial”.`,
          `このチュートリアルでは<b>${s0}</b>から次の<b>${s1}</b>まで運転します。新しいヒントが出るたびに時間が止まるので、読んだら「続ける」を押してください。右上の「スキップ」でいつでも終了できます。`),
   cond:()=>true},
  {title:L('起步：推動力檔','Pull away: apply power','発車：力行'), hi:['#lever','#bUp'],
   text:L('按 <kbd>W</kbd> 或 <kbd>↑</kbd>（手機點「▲ 動力」）把主控制器從 B8 一格一格推到 <b>P3 以上</b>。推過 N 之後才會開始加速。',
          'Press <kbd>W</kbd> or <kbd>↑</kbd> (or tap “▲ Power”) to move the controller notch by notch from B8 to <b>P3 or higher</b>. The train only accelerates once you pass N.',
          '<kbd>W</kbd> か <kbd>↑</kbd>（スマホは「▲ 力行」）でマスコンを B8 から1段ずつ <b>P3 以上</b>へ。N を越えると加速し始めます。'),
   doing:()=>L('主控制器目前 '+nLabel(S.notch)+'，推到 P3 以上','Controller at '+nLabel(S.notch)+' — go to P3 or higher','マスコン '+nLabel(S.notch)+'、P3 以上へ'),
   cond:()=>S.notch>=3},
  {title:L('看限速，回中立滑行','Watch the limit, then coast','制限を見て惰行'), hi:['#roLimit','#hLim'], when:()=>kmhNow()>=lim0*0.5,
   text:L(`出站這段<b>限速 ${lim0} km/h</b>，看「目前限速」那格；速度表上紅色區段就是超速。快到 ${coastAt} km/h 時按 <kbd>N</kbd>（或「回 N 檔」）回中立，讓列車靠慣性滑行。${gradeTip}`,
          `Leaving the station the <b>limit is ${lim0} km/h</b> — see the “Speed limit” box; the red arc on the speedometer is overspeed. Near ${coastAt} km/h press <kbd>N</kbd> (or “Neutral”) and coast.${gradeTip}`,
          `駅を出てすぐは<b>制限 ${lim0} km/h</b>。「制限速度」欄を確認し、速度計の赤い範囲は超過域です。${coastAt} km/h 近くで <kbd>N</kbd>（「N に戻す」）を押して惰行します。${gradeTip}`),
   doing:()=>L('目前 '+Math.round(kmhNow())+' km/h，接近 '+coastAt+' 時按 N','Now '+Math.round(kmhNow())+' km/h — press N near '+coastAt,'現在 '+Math.round(kmhNow())+' km/h、'+coastAt+' 付近で N'),
   cond:()=>(S.notch===0 && kmhNow()>=lim0*0.35) || S.pos>=clearAt},
  ATC?{
    title:L('確認 '+PROTECTION+' 速限','Check the '+PROTECTION+' limit',PROTECTION+'速度を確認'),hi:['#roLimit','#hLim'],when:()=>S.pos>=e0-10,
    text:L('本線用車內 ATC 顯示限速。等數字提高再加速，進站前先預留煞車距離。','Follow the ATC indication in the cab. Wait for a higher code before accelerating.','車内のATC表示を確認し、制限速度が上がってから加速しましょう。'),
    doing:()=>L('查看車內限速','Read the cab speed limit','車内の制限速度を確認'),cond:()=>S.pos>=e0&&S.notch>0
  }:ROUTE.mrt?{
    title:L('看車內 ATP 速限','Watch the ATP limit','車内のATP制限速度'),hi:['#roLimit','#hLim'],when:()=>S.pos>=e0-10,
    text:L('以車內顯示的速限為準。數字提高後再推動力檔。停站時車門關妥就可以出發。','Use the speed shown in the cab. Add power once the limit rises. You can depart as soon as the doors close.','車内の制限速度が上がってから力行しましょう。停車後はドアが閉まれば発車できます。'),
    doing:()=>currentLimit()<=lim0?L('保持目前速度','Hold speed','速度を維持'):L('速限提高，可以加速','Limit raised — apply power','制限速度上昇、力行へ'),
    cond:()=>S.pos>=e0&&S.notch>0
  }:TRA_LINE?{
    title:L('看下一段速限','Read the next speed board','次の区間の制限速度'),hi:['#roLimit','#hLim'],when:()=>S.pos>=e0-35,
    text:L(`看左側的<b>${traSpeedMarker}</b>。車頭到達牌子前，速度要保持在 ${lim0} km/h 以下。車頭一到，確認「目前限速」提高再加速。`,
           `Look left for the <b>${traSpeedMarker}</b>. Stay at or below ${lim0} km/h until the front of the train reaches the board. Check that the cab limit has risen before applying power.`,
           `左側の<b>${traSpeedMarker}</b>に注目。先頭が標識に達するまで ${lim0} km/h 以下を守ります。運転台の制限速度が上がったら力行しましょう。`),
    doing:()=>S.pos<e0?L('車頭到達速限牌前，保持目前限速','Hold the limit until the front reaches the board','先頭が標識に達するまで制限速度を守る'):L('速限提高，可以加速','Limit raised — apply power','制限速度上昇、力行へ'),
    cond:()=>S.pos>=e0 && (currentLimit()<=lim0 || S.notch>0)
  }:keikyu?{
    title:L('認出自己的編組牌','Find your car count','編成両数を確認'),hi:['#roLimit','#hLim'],when:()=>S.pos>=e0-25,
    text:L(`下坡先守住 ${lim0} km/h。左側黑底白字的「6」「8」是輛數。車頭到「<b>${CARS()}</b>」時，車尾已經出彎。北品川快到了，準備煞車。`,
      `Keep to ${lim0} km/h downhill. The black 6 and 8 boards show car counts. Your rear clears when the cab reaches <b>${CARS()}</b>. Prepare to slow for Kita-shinagawa.`,
      `下り坂では ${lim0} km/h 以下を維持。左の黒地の「6」「8」は編成両数です。「<b>${CARS()}</b>」で最後尾が抜けます。北品川の停車に備えましょう。`),
    doing:holdHint,cond:()=>S.pos>=clearAt || distJian()<=200
  }:{title:L('解除標與車尾距離','Wait for the rear to clear','解除標識と最後尾'), hi:['#roLimit','#hLim'], when:()=>S.pos>=e0-20,
   text:L(`看左側的<b>${releaseMarker}</b>。這班車長 ${TRAIN_LEN} m，車頭通過後仍要守住 ${lim0} km/h。等<b>車尾</b>通過、限速提高，再推動力檔。`,
          `Look left for the <b>${releaseMarker}</b>. This train is ${TRAIN_LEN} m long. Hold ${lim0} km/h or less until the rear passes and the limit rises.`,
          `左側の<b>${releaseMarker}</b>に注目。列車の長さは ${TRAIN_LEN} m です。最後尾が通過して制限速度が上がるまで ${lim0} km/h 以下を守りましょう。`),
   doing:()=>S.pos<clearAt || currentLimit()<=lim0 ? holdHint() : L('速限提高，可以加速','Limit raised — apply power','制限速度上昇、力行へ'),
   cond:()=>distJian()<=200 || (S.pos>=clearAt && currentLimit()>lim0 && S.notch>0)},
  ];
  const firstLimitStep=steps.at(-1);
  // A crossing can come before the rear clears the first curve.
  if(c1!=null) steps.splice(w1<clearAt ? steps.length-1 : steps.length,0,
  {title:L('平交道：記得鳴笛','Level crossing: sound the horn','踏切：警笛を鳴らす'), hi:['#bHorn','#roAhead'], when:()=>S.pos>=w1-10,
   text:L(`前方有<b>平交道</b>。路旁寫著「${w}」的鳴笛標過了之後、到平交道之前，按 <kbd>H</kbd>（或「鳴笛」）提醒路人，通過時 +10 分。`,
          `A <b>level crossing</b> is ahead. After the whistle board marked 「${w}」 and before the crossing, press <kbd>H</kbd> (or “Horn”) to warn people. +10 when you pass.`,
          `前方に<b>踏切</b>があります。「${w}」の標識を過ぎてから踏切までに <kbd>H</kbd>（「警笛」）を押すと、通過時に +10 点。`),
   doing:()=>L('按 H 鳴笛（平交道還有 ','Press H (crossing in ','H で警笛（踏切まで ')+Math.max(0,Math.round(c1-S.pos))+L(' m）',' m)',' m）'),
   cond:()=>S.hornPos>=w1-50 || S.pos>c1});
  steps.push(
  {title:L('準備進站：開始煞車','Approaching: start braking','駅接近：ブレーキ開始'), hi:['#roDist','#bDown'],
   when:()=>distJian()<=Math.max(200, S.v*S.v/(2*0.45)+70),
   text:L(`${s1}站快到了！看「距停車位置」的數字。按 <kbd>S</kbd> 或 <kbd>↓</kbd> 把主控制器拉到<b>煞車檔 B3–B5</b>。煞車有半秒反應時間，寧可早一點煞。${DIFF.guide?'新手模式下，誤差尺上的<b>綠色三角形</b>是照現在煞車力道預計會停的位置。':''}`,
          `${s1} is coming up! Watch “Distance to stop”. Press <kbd>S</kbd> or <kbd>↓</kbd> to bring the controller to <b>B3–B5</b>. Brakes take half a second, so start early.${DIFF.guide?' In Beginner mode the <b>green triangle</b> on the gauge shows where you’ll stop at the current braking.':''}`,
          `${s1}駅が近づきました。「停止位置まで」を見ながら <kbd>S</kbd> か <kbd>↓</kbd> で<b>ブレーキ B3–B5</b> へ。効き始めまで0.5秒あるので早めに。${DIFF.guide?'初心者モードではゲージの<b>緑の三角</b>が、今のブレーキで止まる予測位置です。':''}`),
   doing:()=>L('距停車位置 ','Distance to stop ','停止位置まで ')+Math.round(distJian())+L(' m，拉到煞車檔',' m — apply the brake',' m、ブレーキを'),
   cond:()=>S.notch<0 || S.next>1},
  {title:L('微調：對準停車位置','Fine-tune: hit the mark','微調整：停止位置に合わせる'), hi:['.stopscale'], when:()=>distJian()<Math.min(80,DIFF.gauge) || S.next>1,
   text:L('下方的「停車誤差」量尺：<b>黃色三角形</b>是車頭，中間<b>藍線</b>是月台上藍色「'+CARS()+'」停車位置標。快停時改用 <b>B1–B2</b> 輕輕煞，停在藍線上分數最高，3 m 內還能蓋到車站紀念章。',
          'The stop-error gauge: the <b>yellow triangle</b> is the front of the train and the <b>blue line</b> is the blue “'+CARS()+'” board. Ease off to <b>B1–B2</b> as you stop; landing on the line scores highest, and within 3 m you collect the station stamp.',
          '停止誤差ゲージ：<b>黄色の三角</b>が先頭、<b>青い線</b>がホームの青い「'+CARS()+'」標識です。止まる直前は <b>B1–B2</b> に緩め、線の上で止まると高得点。3 m 以内なら駅スタンプももらえます。'),
   doing:()=>{ const d=distJian(); if(S.v<0.01 && d>15) return L('停太前面了，推 P1 慢慢往前，再拉煞車','Stopped short — creep forward on P1, then brake','手前すぎ。P1 で少し進んでからブレーキ'); return L('還有 ','',' あと ')+d.toFixed(1)+L(' m，慢慢煞停',' m to go — ease to a stop',' m、ゆっくり停車'); },
   cond:()=>(S.v<0.01 && Math.abs(distJian())<=15) || S.next>1},
  {title:L('停妥，開門！','Stopped — open the doors','停車、ドア開！'), hi:['#bDoor'],
   text:L('列車停穩了。按 <kbd>空白鍵</kbd>（或「開門」）讓旅客上下車，上下車結束後會自動關門。','The train has stopped. Press <kbd>Space</kbd> (or “Doors”) to let passengers on and off. The doors close by themselves after boarding.','停車しました。<kbd>Space</kbd>（「ドア開」）で乗降させます。乗降が終わると自動でドアが閉まります。'),
   doing:()=>L('按空白鍵開門','Press Space to open the doors','Space でドア開'),
   cond:()=>S.doors || S.next>1},
  {title:L('新手教學完成 🎉','Tutorial complete 🎉','チュートリアル完了 🎉'), hi:[],
   text: ROUTE.key==='shinkansen' ? L('抵達品川。這趟練習了看車內 ATC 限速和長編組的定點停車。','At Shinagawa you have practised cab ATC and precision stopping with a long train.','品川に到着。車内のATC表示と長編成の定位置停止を練習しました。')
        : ROUTE.key==='haneda' ? L('離開糀谷後注意下坡，進入機場後先停第三航廈，再到第一、第二航廈。','Watch the descent after Kōjiya. Serve Terminal 3 before Terminals 1 and 2.','糀谷から先は下り坂です。第3ターミナルの次が第1・第2ターミナルです。')
        : ROUTE.key==='keikyu' ? L(`接下來自己開到<b>${sEnd}</b>換手吧。北品川一帶是地面區間、平交道很多；鮫洲停車時會等快特從左邊超車。想複習隨時按 <kbd>?</kbd>。`,
                `Drive on to <b>${sEnd}</b>, where your shift hands over. Around Kita-shinagawa you run at street level over many level crossings, and at Samezu you wait while an express overtakes on the left. Press <kbd>?</kbd> any time for the handbook.`,
                `このまま<b>${sEnd}</b>まで運転して交代です。北品川付近は地上区間で踏切が多く、鮫洲では快特の通過待ちをします。<kbd>?</kbd> でいつでも操作説明を。`)
        : ROUTE.key==='airport' ? L(`接下來自己開到<b>${sEnd}</b>換手吧。林口台地往下是長下坡，放 N 也會加速，要提早拉煞車控速；最後一段進隧道限速 60。想複習隨時按 <kbd>?</kbd>。`,
                `Drive on to <b>${sEnd}</b>, where your shift hands over. The long descent off the Linkou plateau speeds you up even in N, so brake early to hold your speed; it's 60 km/h into the final tunnel. Press <kbd>?</kbd> any time to review.`,
                `このまま<b>${sEnd}</b>まで運転して交代です。林口台地からの長い下り坂は N でも加速するので、早めにブレーキで抑速を。最後のトンネルは 60 km/h。<kbd>?</kbd> でいつでも復習できます。`)
        : ROUTE.tokyoJR ? L('已到神田。下一段先看速限，留意停車標與月台長度。','You reached Kanda. Check your speed limit, platform length and stopping marker.','神田に到着しました。制限速度とホームの長さ、停止位置目標に注意しましょう。')
        : ROUTE.key==='keiyo' ? L(`接下來自己開到<b>${sEnd}</b>換手吧。高架雙線、對向列車會從右邊開過；E233 系加速快，記得提早煞車。想複習隨時按 <kbd>?</kbd>。`,
                `Drive on to <b>${sEnd}</b>, where your shift hands over. Elevated double track with oncoming trains on your right; the E233 accelerates hard, so brake early. Press <kbd>?</kbd> any time for the handbook.`,
                `このまま<b>${sEnd}</b>まで運転して交代です。高架複線で対向列車が右側を通過します。E233系は加速が良いので早めのブレーキを。<kbd>?</kbd> でいつでも操作説明を。`)
        : ROUTE.key==='tamsui' ? L(`接下來自己開到終點<b>${sEnd}</b>吧。這是雙線區間，對向列車會從右邊開過；捷運加速快，記得提早煞車，淡水站前限速 35 km/h。想複習隨時按 <kbd>?</kbd>。`,
                `Drive on to <b>${sEnd}</b>. This is double track, so oncoming trains pass on your right. The metro accelerates quickly — brake early, and it’s 35 km/h into Tamsui. Press <kbd>?</kbd> any time for the handbook.`,
                `このまま終点の<b>${sEnd}</b>へ。複線なので対向列車が右側を通過します。加速が良いので早めのブレーキを。淡水駅手前は 35 km/h。<kbd>?</kbd> でいつでも操作説明を。`)
        : ROUTE.journey ? L(`沿著${LINE_NAME}開到<b>${sEnd}</b>。${L(...ROUTE.journey.desc)}`,
                `Follow the ${LINE_NAME} to <b>${sEnd}</b>. ${L(...ROUTE.journey.desc)}`,
                `${LINE_NAME}を<b>${sEnd}</b>まで運転しましょう。${L(...ROUTE.journey.desc)}`)
        : ROUTE.key==='pingxi' ? L(`接下來自己開到終點<b>${sEnd}</b>吧。過大華後一路爬坡，彎道速限要守住。十分站前的鐵軌會穿過<b>老街</b>，限速 25 km/h，記得鳴笛。想複習隨時按 <kbd>?</kbd>。`,
                `Drive on to <b>${sEnd}</b>. The line climbs after Dahua, so watch the limits on the bends. Before Shifen the track runs through the <b>old street</b> at 25 km/h. Sound the horn. Press <kbd>?</kbd> any time for the handbook.`,
                `このまま終点の<b>${sEnd}</b>へ。大華を過ぎると上り坂が続くので、カーブの制限速度を守りましょう。十分駅の手前では線路が<b>老街</b>を通り抜けます。25 km/h で警笛を。<kbd>?</kbd> でいつでも操作説明を。`)
        : JP ? L(`接下來自己開到<b>${sEnd}</b>換手吧。腰越之後是<b>路面併用軌道</b>：電車和汽車共用道路，限速 25 km/h，進江之島前的急彎只有 15 km/h。想複習隨時按 <kbd>?</kbd>。`,
                `Drive on to <b>${sEnd}</b>, where your shift hands over. After Koshigoe comes <b>street running</b>: you share the road with cars at 25 km/h, and the sharp curve into Enoshima is 15 km/h. Press <kbd>?</kbd> any time for the handbook.`,
                `このまま<b>${sEnd}</b>まで運転して交代です。腰越の先は<b>併用軌道</b>で、車と道路を共有し 25 km/h、江ノ島手前の急カーブは 15 km/h です。<kbd>?</kbd> でいつでも操作説明を。`)
        : AL ? L(`接下來自己開到終點<b>${sEnd}</b>吧。全線都是上坡：停在半路要用 <b>P3 以上</b>才爬得動；急彎會聽到車輪摩擦的尖聲。想複習隨時按 <kbd>?</kbd>。`,
                `Drive on to <b>${sEnd}</b>. It’s uphill all the way: restarting on the slope needs <b>P3 or more</b>, and you’ll hear the wheels squeal on tight curves. Press <kbd>?</kbd> any time for the handbook.`,
                `このまま終点の<b>${sEnd}</b>へ。ずっと上り勾配なので、坂の途中から発車するには <b>P3 以上</b>が必要。急カーブではフランジのきしみ音がします。<kbd>?</kbd> でいつでも操作説明を。`)
        : L(`接下來自己開到<b>${sEnd}</b>換手吧。沿線<b>閉塞號誌</b>會隨前車移動。遇黃燈要先減至 45 km/h，紅燈前停車等候。想複習隨時按 <kbd>?</kbd> 看操作說明。`,
            `Drive on to <b>${sEnd}</b>, where your shift hands over. Watch the <b>block signals</b>. Slow to 45 km/h by yellow and stop short of red. Press <kbd>?</kbd> any time for the handbook.`,
            `このまま<b>${sEnd}</b>まで運転して交代です。沿線の<b>閉塞信号機</b>に注意。黄は 45 km/h 以下、赤は手前で停車。<kbd>?</kbd> でいつでも操作説明を開けます。`),
   cond:()=>true, last:true});
  if(AL||keikyu){
    firstLimitStep.waitHint=holdHint;
  }
  const lampStart=!!STATIONS[0].dispatchLamp;
  if(TRA_LINE) steps.splice(1,0,{
    title:lampStart?L('花蓮站開車燈','Hualien departure lamp','花蓮駅の発車合図灯'):L('等車長吹哨','Wait for the whistle','車掌の笛を待つ'),hi:['#roSig'],
    text:!lampStart?L('按「繼續」後，等車長吹哨。聽到哨音就按 <kbd>C</kbd> 或點喚呼提示，確認「出發 All Right！」再起步。',
      'After Continue, wait for the conductor’s whistle. Then press <kbd>C</kbd> or tap the call to confirm departure.',
      '「続ける」を押して車掌の笛を待ちます。笛が鳴ったら <kbd>C</kbd> または喚呼ボタンで確認し、発車します。'):L('看左前方月台末端的「開車」燈。按「繼續」後等它亮起，再按 <kbd>C</kbd> 或點喚呼提示，確認「出發 All Right！」。沿途其他站等車長吹哨。',
      'After Continue, wait for the lamp marked 開車 on the left platform. Press <kbd>C</kbd> or tap the call to confirm departure. At the other stops listen for the whistle.',
      '左前方、ホーム端の「開車」灯に注目。「続ける」を押し、点灯したら <kbd>C</kbd> または喚呼ボタンで確認。途中駅では車掌の笛を待ちます。'),
    doing:()=>S.depOK?L('按 C 或點喚呼提示','Press C or tap the call','C または喚呼ボタン'):departureWait(),
    cond:()=>S.depOK && !S.cue
  });
  if(TRAIN.master)for(const step of steps){
    if(step.text)step.text=metroControls.text(step.text);
    const doing=step.doing;
    if(doing)step.doing=()=>metroControls.text(doing());
  }
  return steps;
}

const T_={i:0, state:'off'}; // state: off | wait(等 when) | hold(說明卡) | doing
const coachEl=document.createElement('div');
coachEl.className='coach'; coachEl.hidden=true; coachEl.setAttribute('role','status');
document.querySelector('.stage').appendChild(coachEl);

function tutStart(){ TUT_STEPS=buildTut(); T_.i=0; T_.state='wait'; tutTick(); }
function tutStop(){
  T_.state='off'; S.coachHold=false; coachEl.hidden=true; tutHi([]);
}
function tutHi(list){
  document.querySelectorAll('.coach-hi').forEach(e=>e.classList.remove('coach-hi'));
  list.forEach(sel=>document.querySelectorAll(sel).forEach(e=>{ (e.closest('.ro')||e).classList.add('coach-hi'); }));
}
function tutShowHold(){
  const st=TUT_STEPS[T_.i];
  T_.state='hold'; S.coachHold=true; tutHi(st.hi);
  coachEl.hidden=false; coachEl.className='coach hold'; coachEl.dataset.msg='';
  coachEl.innerHTML=`<div class="coach-top"><span class="eyebrow">${L('新手教學','Tutorial','チュートリアル')} ${T_.i+1} / ${TUT_STEPS.length}</span>
    <button class="coach-skip" type="button" id="coachSkip">${L('跳過教學','Skip tutorial','スキップ')}</button></div>
    <h3>${st.title}</h3><p>${st.text}</p>
    <div class="coach-dots">${TUT_STEPS.map((_,k)=>`<i class="${k<T_.i?'d':k===T_.i?'c':''}"></i>`).join('')}</div>
    <button class="btn door" type="button" id="coachGo">${st.last?L('開始自由駕駛','Drive on','自由に運転'):L('繼續','Continue','続ける')}<kbd>Enter</kbd></button>`;
  document.getElementById('coachGo').addEventListener('click',tutContinue);
  document.getElementById('coachSkip').addEventListener('click',()=>{ tutStop(); tutMarkDone(); toast(L('已跳過新手教學','Tutorial skipped','チュートリアルをスキップしました')); });
  setTimeout(()=>{ try{ document.getElementById('coachGo').focus({preventScroll:true}); }catch(e){} },30);
}
function tutContinue(){
  if(T_.state!=='hold') return;
  const st=TUT_STEPS[T_.i];
  S.coachHold=false;
  if(st.last){ tutStop(); tutMarkDone(); if(typeof unlockAch==='function') unlockAch('grad'); return; }
  T_.state='doing'; coachEl.className='coach mini'; tutTick();
}
function tutTick(){
  if(T_.state==='off' || S.phase!=='run' || !S.tut) return;
  const st=TUT_STEPS[T_.i];
  if(T_.state==='wait'){
    if(!st.when || st.when()){tutShowHold();return;}
    if(!st.waitHint)return;
    const msg=st.waitHint();
    if(coachEl.hidden||coachEl.dataset.msg!==msg){
      coachEl.dataset.msg=msg;coachEl.hidden=false;coachEl.className='coach mini';coachEl.textContent=msg;
    }
    return;
  }
  if(T_.state==='hold') return;
  if(st.cond()){ T_.i++; T_.state='wait'; tutHi([]); coachEl.hidden=true; tutTick(); return; }
  if(S.cue?.key==='dep1'){ coachEl.hidden=true; return; }
  const msg=st.doing ? st.doing() : st.title;
  if(coachEl.dataset.msg!==msg){ coachEl.dataset.msg=msg; coachEl.hidden=false; coachEl.innerHTML=`<span class="eyebrow">${L('教學','Tutorial','チュートリアル')} ${T_.i+1}/${TUT_STEPS.length}</span><b>${msg}</b>`; }
}

/* 每條路線的教學看過（或跳過）一次之後，新手模式就不再自動開始 */
function tutMarkDone(){ if(TRA_LINE) S.tut=false; try{ localStorage.setItem('cabTut_'+ROUTE.key,'1'); }catch(e){} }
function tutSeen(){ try{ return localStorage.getItem('cabTut_'+ROUTE.key)==='1'; }catch(e){ return true; } }
