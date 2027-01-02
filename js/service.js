/* 行車任務、旅客上下車和單站練習。距離用公尺，時間用模擬秒。 */
'use strict';

const serviceLabels={
  duties:L('行車任務','Missions','運転ミッション'),
  practice:L('單站練習','Practice','停車練習'),
  peak:L('尖峰載客','Rush hour','ラッシュ輸送'),
  eco:L('節能滑行','Coasting','省エネ運転'),
  works:L('臨時慢行','Track work','臨時徐行'),
  comfort:L('舒適度','Comfort','快適度'),
  aboard:L('車上','On board','乗車中'),
  coast:L('滑行','Coast','惰行'),
  stops:L('停靠','Stops','停車'),
};
const jobKeys=['peak','eco','works'];
// 預先挑選避開月台、平交道的施工路段。捷運以車內速限指令為準。
const workZones=ROUTE.journey ? STATIONS.slice(1).map((st,i)=>{
  // Use the clear section before the crossing, even on single-stop branches.
  const from=STATIONS[i].pos, d=st.pos-from;
  return {s:Math.round(from+d*.37),e:Math.round(from+d*.48),v:ROUTE.electric?45:AL?15:25,work:true};
}).filter((_,i)=>i%3===0) : ROUTE.metro ? STATIONS.slice(1).filter((_,i)=>i%4===0).map(st=>({
  s:st.pos-320,e:st.pos-255,v:Math.min(40,LINE_MAX-15),work:true
})) : {
  // Keep the second entry clear of the whistle board at 1948 m.
  hualien:[[510,660,35],[2000,2170,40]],
  pingxi:[[3680,3840,30],[6900,7150,30]],
  alishan:[[860,1040,15],[2700,2830,15]],
  tamsui:[[460,580,35],[2810,3030,40]],
  airport:[[720,960,45],[3380,3640,50]],
  enoden:[[640,750,20],[1570,1720,20]],
  haneda:[[520,665,45],[3600,3810,40]],
  thsr:[[38800,39400,170],[104500,105050,150],[214500,215400,185],[293400,294000,155]],
  shinkansen:[[1680,1980,65],[4780,5020,70]],
  keikyu:[[1010,1130,35],[1670,1840,40]],
  yamanote:[[510,690,35],[3900,4160,40]],
  chuo:[[1720,1980,35],[7250,7480,55]],
  keiyo:[[880,1120,45],[3310,3540,50]],
}[ROUTE.key].map(([s,e,v])=>({s,e,v,work:true}));
const ecoPct=ROUTE.key==='alishan'?8:25;
const coastTarget=Math.round(END*ecoPct/100);
const stopCount=STATIONS.length-1;
const hsrApproach=THSR||ROUTE.key==='shinkansen'?createThsrApproach():null;
const serviceKey=mode=>[recordRoute,DIFF.key,mode].join('/');
function serviceRecords(){
  const records=load('cabDuties',{});
  for(const [key,r] of Object.entries(records)){
    if(!Number.isInteger(r?.stars)||r.stars<0||r.stars>3||!Number.isSafeInteger(r.score))delete records[key];
  }
  return records;
}
const activeLimits=()=>S.job?.limits||LIMITS;
const jobText={
  peak:L('載重會影響加速。停妥後依月台方向開門，每站第一次都要選對。','Extra weight changes acceleration. Choose the platform side correctly on your first try at every stop.','乗客の重さで加速が変わります。全駅で最初から正しい側のドアを開けましょう。'),
  eco:L(`加速後回 N 檔，累積滑行 ${coastTarget} m（全程 ${ecoPct}%）。`,`Coast in neutral for ${coastTarget} m (${ecoPct}% of the route).`,`加速したら N に戻し、合計 ${coastTarget} m（全線の ${ecoPct}%）を惰行。`),
  works:TRA_LINE?L('橙黃圓牌標示施工慢行。車頭通過下一面數字牌時，依駕駛台限速行駛。','The amber disc marks a work zone. When the front passes the next speed board, follow the cab limit.','橙色の丸い標識から工事徐行です。先頭が次の速度標識を通過したら、運転台の制限速度に従いましょう。'):
    JP_WAYSIDE?L('黑白預告標下方是慢行速度。從黃色圓牌開始慢行，等車尾通過綠色圓牌，再確認目前限速。','The advance board shows the work limit. Observe it from the yellow disc until the rear clears the green disc, then check the current limit.','白黒の予告標の下に徐行速度を表示。黄色の円板から最後尾が緑色の円板を通過するまで徐行し、その後の制限速度を確認します。'):
    ATC?L('施工區依車內 ATC 速限行車。','Follow cab ATC limits through work zones.','工事区間では車内のATCを確認。'):ROUTE.mrt?L('依車內 ATP 速限通過施工區，看到速限提高後再加速。','Follow the temporary ATP limit in the cab. Accelerate only when it rises.','工事区間では車内のATP制限速度に従い、表示が上がってから加速します。'):L('遵守兩段橘色臨時速限，車尾通過解除牌後才可加速。','Observe both orange limits until the rear of the train clears each end board.','オレンジ色の徐行区間が2か所。最後尾が解除標を通過するまで制限を守りましょう。'),
};
function jobStars(n){
  return `<span class="job-stars" aria-label="${n} / 3"><b>${'★'.repeat(n)}</b>${'☆'.repeat(3-n)}</span>`;
}
function dutiesHTML(){
  const records=serviceRecords();
  return `<p class="service-line">${LINE_NAME}　${DIFF.name}　${TRAIN.name}</p>
    <p>${L('全站停靠可得一星。完成指定任務、各站誤差都在 3 m 內，各再得一星。每顆新星可得 60 XP。','Stop at every station for one star. Earn another for the mission and one for stopping within 3 m at every station. Each new star earns 60 XP.','全駅停車で星1つ。ミッション達成と全駅誤差3 m以内でさらに各1つ。新しい星ごとに60 XP。')}</p>
    ${jobKeys.map(mode=>{
      const record=records[serviceKey(mode)];
      const zones=mode==='works'?workZones.map(z=>`${z.s}–${z.e} m · ${z.v} km/h`).join('　'):'';
      return `<button type="button" class="service-choice" data-duty="${mode}">
        <span><b>${serviceLabels[mode]} ${jobStars(record?.stars||0)}</b><small>${jobText[mode]}</small>
        ${zones?'<small>'+zones+'</small>':''}${record?'<small>'+L('最高分 ','Best ','最高点 ')+record.score+'</small>':''}</span>${liIcon('play')}</button>`;
    }).join('')}`;
}

// Three independent approaches share the player's chosen cab, weather and aids.
// Short routes repeat a station as the tolerance tightens. No career XP.
const trialTitle=L('停準三連挑戰','Three-stop challenge','停車精度チャレンジ');
const trialStages=[3,1,.5].map((target,i)=>({target,stop:1+Math.round((stopCount-1)*i/2)}));
function trialKey(){return [recordRoute+(ROUTE.extended?'+':''),TRAIN.key,DIFF.key,ENV.key].join('/');}
function trialBest(){
  const n=load('cabPracticeSeries',{})[trialKey()];
  return Number.isInteger(n)&&n>=0&&n<=3?n:null;
}
function trialCard(results){
  const best=trialBest();
  const label=best==null?L('三次進站','3 approaches','全3回'):L('最佳 ','Best ','ベスト ')+best+'/3';
  return `<span class="trial-print">
    <span class="trial-banner">
      ${ROUTE.metro||ROUTE.journey?`<span class="trial-code">${ROUTE.badge||LINE_NO}</span>`:`<img src="${cardPainting(ROUTE.key)}" width="88" height="57" alt="">`}
      <span><b>${trialTitle}</b><small>${LINE_NAME} · ${label}</small></span>
      ${results?jobStars(results.filter(r=>r.hit).length):ROUTE.metro?'':liIcon('play')}
    </span>
    <span class="trial-strip">${trialStages.map(({target,stop},i)=>{
      const result=results?.[i], stamp=result?(result.hit?'hit':'miss'):'';
      return `<span class="trial-stop ${stamp}" ${i===results?.length?'aria-current="step"':''}>
        <span>${stName(STATIONS[stop])}</span>
        <b>±${target} m</b>
        ${results?`<small>${!result?'—':result.miss?L('過站','Missed','通過'):(result.hit?'✓ ':'× ')+result.error}</small>`:''}
      </span>`;
    }).join('')}</span>
    ${results?'':`<span class="trial-note">${L('停穩後按開門，誤差在範圍內就得一星。練習不計入升級。','Stop and open the doors. Earn a star for each target met. Practice only, no XP.','停止後にドアを開け、許容範囲内なら星を獲得。練習のためXP対象外です。')}</span>`}
  </span>`;
}
function startTrial(results=[]){
  const stage=trialStages[results.length];
  startGame(false,{mode:'practice',stop:stage.stop,trial:results});
}
function trialStatus(results){
  return `${results.length+1}/3 · ±${trialStages[results.length].target} m`;
}
// Scale the ruler with the approach. The nose, not the centre of the icon,
// is at the reported stopping point. A skipped stop has no final position.
function stopPlot(r,target){
  if(r.miss)return '';
  const metres=Math.abs(r.err);
  const range=[1,2,5,10,20].find(v=>v>=Math.max(target*1.5,metres*1.25))||20;
  const x=(50+50*r.err/range).toFixed(3), width=100*target/range;
  const offset=metres>target&&Number(metres.toFixed(2))===target?'>'+target:metres.toFixed(2);
  const delta=metres<.005?L('正好停在標線','On the mark','停止位置ぴったり'):
    L(r.err<0?'還差 ':'超出 ',r.err<0?'Short by ':'Beyond by ',r.err<0?'手前 ':'超過 ')+offset+' m';
  return `<figure class="stop-plot" style="--nose:${x}%;--zone:${width}%">
    <figcaption><b>${stName(STATIONS[S.next])}</b><span>${delta}</span></figcaption>
    <div class="stop-track" aria-hidden="true">
      <span class="stop-zone"></span>
      <svg viewBox="0 0 64 24" width="64" height="24" fill="none">
        <path d="M1 18H60V21H1Z" fill="#182b3a"/><g fill="#7d91a2" stroke="#172735" stroke-width="2"><circle cx="12" cy="20" r="3"/><circle cx="47" cy="20" r="3"/></g>
        <path d="M0 2H46Q52 2 55 6L63 15V18H0" fill="#f5f5ec" stroke="#223948" stroke-width="1.5"/>
        <path d="M1 5H45Q49 5 52 8L56 12H1" fill="#285372"/>
        <path d="M12 4V13M23 4V13M35 4V13M43 4V13" stroke="#fff" stroke-width="2"/>
        <path d="M0 14H61L63 16H0" fill="#eda642"/>
      </svg>
      <span class="stop-zero"></span><span class="stop-nose"></span>
    </div>
    <div class="stop-scale" aria-hidden="true"><span>−${range} m</span><b>0</b><span>+${range} m</span></div>
  </figure>`;
}

function finishTrialStage(r,brake){
  const previous=S.job.trial, stage=trialStages[previous.length];
  const hit=!r.miss&&Math.abs(r.err)<=stage.target;
  // Show enough precision to distinguish a near miss at the threshold.
  const absolute=r.miss?0:Math.abs(r.err);
  const shown=!hit&&Number(absolute.toFixed(2))===stage.target?'>'+stage.target:
    (r.err<0?'−':'+')+absolute.toFixed(2);
  const error=r.miss?'':shown+' m';
  const results=[...previous,{hit,miss:!!r.miss,error}];
  const score=results.filter(r=>r.hit).length, next=trialStages[results.length];
  const best=trialBest(), improved=!next&&score>(best??-1);
  if(improved)save('cabPracticeSeries',{...load('cabPracticeSeries',{}),[trialKey()]:score});
  const advice=r.miss||(!hit&&r.err>0)?L('下次早一點煞車。','Brake a little earlier.','少し早めにブレーキを。'):
    !hit?L('快到停車標時，試著鬆一檔煞車。','Ease off a notch as you near the marker.','停止位置の手前でブレーキを一段緩めましょう。'):
    L('停得準！','On target!','目標達成！');
  const title=next?(r.miss?L('過站','Missed stop','通過'):hit?L('達成目標','On target','目標達成'):L('超出範圍','Outside target','範囲外'))+' · '+results.length+'/3':
    score===3?L('三次全中！','All three on target!','全3回クリア！'):L('挑戰完成','Challenge complete','チャレンジ終了')+' · '+score+'/3';
  ovCard.innerHTML=`<p class="eyebrow">${TRAIN.name} · ${ENV.name}</p>
    <h2>${title}</h2>
    ${trialCard(results)}
    ${stopPlot(r,stage.target)}
    <p>${improved&&best!==null&&score>0?L('個人新紀錄！','Personal best! ','自己ベスト！'):''}${advice}${brake==null?'':' '+L('首次煞車','First brake','制動開始')+' · '+Math.round(brake)+' m'}</p>
    <button class="btn door big" id="advanceTrial">${next?L('下一關','Continue','次へ')+' · '+stName(STATIONS[next.stop])+' ±'+next.target+' m':L('再次挑戰','Try again','もう一度')}</button>
    <button class="btn" id="ovTitle">${lobbyLabel.go}</button>`;
  $('advanceTrial').onclick=()=>startTrial(next?results:[]);
  $('ovTitle').onclick=()=>{S=fresh();showOverlay('title');};
  $('advanceTrial').focus({preventScroll:true});
}

const traBoardTip=L(
  '進站前看左側白底藍字的站名牌。「5 吉安」表示距吉安站月台尾 500 公尺，每隔 100 公尺倒數到 1。駕駛台顯示的是到停車位置的距離。',
  'Read the blue numbers on the white boards to your left. “5 吉安” means 500 m to the near end of the Ji’an platform. The numbers count down to 1 every 100 m. The cab shows the distance to the stopping mark.',
  '進入時は左側の白地に青字の駅名標に注目。「5 吉安」は吉安駅のホーム手前端まであと500 m。100 mごとに1まで数字が減ります。運転台には停止位置までの距離が表示されます。');
let practiceFromBoards=TRA_LINE;
function practiceHTML(){
  const best=load('cabPractice',{})||{};
  const distanceLabel=TRA_LINE?L('距停車點 ','To stop mark · ','停止位置まで '):'';
  return `<button type="button" class="trial-start">${trialCard()}</button>
    <p>${L('選一座車站，直接從進站前開始。停妥後按開門，查看煞車點、誤差和個人紀錄。練習不計入正式成績。','Choose a station to start on approach. Open the doors after stopping to review your braking point, error and best. Practice is scored separately.','駅を選ぶと手前から練習開始。停車後にドアを開けて、ブレーキ開始位置、誤差とベストを確認。通常の成績には含まれません。')}</p>
    ${TRA_LINE?`<label class="toggle"><input type="checkbox" id="practiceFromBoards"${practiceFromBoards?' checked':''}> ${L('從「5」號牌前開始練習','Start before the “5” board','「5」の標識の手前から練習する')}</label>`:''}
    ${STATIONS.slice(1).map((st,i)=>{
      const pb=best[practiceKey(i+1)];
      return `<button type="button" class="service-choice" data-practice="${i+1}"><span>
        <b>${stName(st)}</b><small>${distanceLabel}<span data-distance>${approachDistance(i+1)}</span> m · ${platformName(st)}
        ${Number.isFinite(pb)?' · '+L('最佳 ','Best ','ベスト ')+pb.toFixed(2)+' m':''}</small></span>${liIcon('play')}</button>`;
    }).join('')}`;
}
function bindServiceDialog(area,dialog){
  area.querySelector('.trial-start')?.addEventListener('click',()=>{dialog.close();startTrial();});
  const boards=area.querySelector('#practiceFromBoards');
  if(boards)boards.onchange=()=>{
    practiceFromBoards=boards.checked;
    area.querySelectorAll('[data-practice]').forEach(b=>{
      b.querySelector('[data-distance]').textContent=approachDistance(Number(b.dataset.practice));
    });
  };
  area.querySelectorAll('[data-duty],[data-practice]').forEach(b=>b.onclick=()=>{
    const mode=b.dataset.duty||'practice';
    dialog.close();
    startGame(false,{mode,stop:Number(b.dataset.practice)||1});
  });
}
function dutiesCollection(){
  const records=serviceRecords();
  const sum=prefix=>Object.entries(records).reduce((n,[key,x])=>n+(key.startsWith(prefix)?x.stars:0),0);
  return `<h3 class="sect">${serviceLabels.duties} · ${ROUTE_KEYS.reduce((total,k)=>total+sum(k+'/'),0)} / ${ROUTE_KEYS.length*18} ★</h3>
    <div class="job-book">${ROUTE_KEYS.map(key=>`<div><span>${LINES[key][3]}</span><b>${sum(key+'/')} / 18</b></div>`).join('')}</div>`;
}
function practiceKey(i){ return [recordRoute,TRAIN.key,DIFF.key,ENV.key,i].join('/'); }
function approachDistance(i){
  const st=STATIONS[i];
  const distance=practiceFromBoards?st.pos-traBoardPosition(st,5)+45:ROUTE.key==='alishan'?120:280;
  return Math.min(distance,Math.floor((st.pos-STATIONS[i-1].pos)*.6));
}
function platformName(st){return platformRight(st)?L('右側月台','Right platform','右側ホーム'):L('左側月台','Left platform','左側ホーム');}
function beginService(options){
  const mode=options.mode||'regular';
  buildSchedule(DIFF.timeK,TRAIN,ENV,mode);
  const passengerCars=TRAIN.key==='ap2000'?4:TRAIN.coaches||ROUTE.cars;
  const capacity=passengerCars*(ROUTE.mrt?150:ROUTE.key==='alishan'?42:100);
  S.job={mode,ride:options.ride,capacity,passengerCars,load:Math.round(capacity*(mode==='peak' ? .87 : .38)),coast:0,alighted:0,
    violations:[],wrong:[],confirmed:0,brakeAt:null,limits:S.express?[]:mode==='works'?[...LIMITS,...workZones].sort((a,b)=>a.s-b.s):LIMITS};
  S.practice=mode==='practice';
  if(S.practice){
    S.job.trial=options.trial;
    S.next=options.stop;
    const st=STATIONS[S.next];
    S.notch=S.eff=0;
    if(hsrApproach && options.approach){
      hsrApproach.begin(options.approach);
    }else{
      const d=approachDistance(S.next);
      S.pos=st.pos-d;
      const minLimit=LIMITS.reduce((v,l)=>limitEnd(l)>S.pos&&l.s<=st.pos?Math.min(v,l.v):v,LINE_MAX);
      S.v=Math.min(48,minLimit*.88)/3.6;
      S.t=Math.max(0,st.arr-d/S.v-S.v/1.1);
    }
    S.lead=null;
    S.sig=signalAhead(S.pos,null);
  }
  $('doorChoice').hidden=true;
  $('tripStrip').hidden=S.tour;
  if(R3?.speedSigns) R3.speedSigns.visible=mode!=='works';
  if(R3?.workSigns) R3.workSigns.visible=mode==='works';
  if(!CAB_SIGNAL && mode==='works' && !R3.workSigns) buildWorkSigns();
  if(!S.express)serviceHud();
}
function serviceStep(prev){
  const j=S.job;
  if(!j) return;
  if(S.v>.05 && S.eff===0) j.coast+=Math.max(0,S.pos-prev);
  if(S.v>.05 && S.eff<0 && j.brakeAt==null) j.brakeAt=STATIONS[S.next].pos-S.pos;
  if(j.approach)hsrApproach.step(prev);
  if(j.mode==='works'){
    workZones.forEach((z,i)=>{
      if(prev<z.s-400&&S.pos>=z.s-400) toast(L('前方施工，限速 ','Track work ahead · ','この先徐行 ')+z.v+' km/h');
      if(inSpeedZone(z,S.pos)&&S.v*3.6>z.v+1) j.violations[i]=true;
      if(!TRA_LINE && prev<limitEnd(z)&&S.pos>=limitEnd(z)) toast(CAB_SIGNAL?PROTECTION+' · '+currentLimit()+' km/h':L('車尾通過，慢行結束','Rear clear. Work zone ends.','最後尾通過、徐行解除')+' · '+currentLimit()+' km/h');
    });
  }
  if(!S.doors && j.mode==='peak' && !readyForDoors()) $('doorChoice').hidden=true;
}
function readyForDoors(){
  return S.v<=.01 && !S.doors && Math.abs(S.pos-STATIONS[S.next].pos)<=15;
}
// 只在確認月台方向後才開始計算停靠成績。按錯仍可更正。
function confirmPlatform(side){
  if(S.job?.mode!=='peak') return true;
  const prompt=$('doorChoice');
  if(side!==seatSide()){
    prompt.hidden=false;
    if(side && !S.job.wrong[S.next]){
      S.job.wrong[S.next]=true;
      penal(10,'side',L('月台在另一側','Wrong platform side','ホームは反対側です'));
    }
    return false;
  }
  prompt.hidden=true;
  if(!S.job.wrong[S.next]) S.job.confirmed++;
  return true;
}
function serviceStop(){
  const j=S.job, last=S.next===stopCount;
  const off=last?j.load:Math.round(j.load*(.18+.12*(S.next%3)));
  const waiting=last?0:Math.round(j.capacity*(j.mode==='peak' ? .36 : .21)*(1+.22*Math.sin(S.next*3.7)));
  const on=Math.min(waiting,j.capacity-j.load+off);
  if(j.mode==='peak') S.dwell=Math.max(S.dwell,Math.min(20,5+Math.ceil((off+on)/j.passengerCars/7)));
  j.exchange={off,on,from:j.load,duration:S.dwell};
  j.load+=on-off; j.alighted+=off;
  Object.assign(S.log.at(-1),{off,on,brakeAt:j.brakeAt});
  j.brakeAt=null;
}
function onboard(){
  const j=S.job;
  if(!j) return 0;
  const e=j.exchange;
  if(!e||!S.doors) return j.load;
  const k=clamp((e.duration-S.dwell-.55)/(e.duration-1),0,1);
  return e.from-Math.round(e.off*Math.min(1,k*2))+Math.round(e.on*Math.max(0,k*2-1));
}
function serviceProgress(){
  const j=S.job;
  switch(j.mode){
    case 'practice':return j.brakeAt==null?platformName(STATIONS[S.next]):L('起煞 ','Braking at ','制動開始 ')+Math.round(j.brakeAt)+' m';
    case 'peak':return (platformRight(STATIONS[S.next])?L('右門','Right','右扉'):L('左門','Left','左扉'))+' · '+j.confirmed+'/'+stopCount;
    case 'eco':return Math.floor(j.coast)+' / '+coastTarget+' m · '+nLabel(S.eff);
    case 'works':{
      const z=workZones.find(z=>S.pos<limitEnd(z));
      if(!z) return L('已通過','Passed','通過済み');
      return z.v+' km/h · '+(S.pos<z.s?Math.ceil(z.s-S.pos)+' m':L('剩 ','Left ','残り ')+Math.ceil(limitEnd(z)-S.pos)+' m');
    }
    default:return serviceLabels.stops+' '+S.log.filter(r=>!r.miss).length+'/'+stopCount;
  }
}
function serviceHud(note=''){
  const j=S.job;
  if(!j || S.tour || S.phase!=='run') return;
  if(j.approach)return hsrApproach.hud();
  const label=j.trial?trialStatus(j.trial):S.incident?runBook.names[S.incident.event]:serviceLabels[j.mode]||L('一般班次','Local','通常運転');
  const status=S.doors?'−'+j.exchange.off+' / +'+j.exchange.on+' · '+Math.ceil(S.dwell)+' s':S.incident?runBook.status():serviceProgress();
  const comfort=serviceLabels.comfort+' '+Math.round(S.comfort??100);
  const loadText=serviceLabels.aboard+' '+onboard();
  const strip=$('tripStrip');
  const content=label+'|'+status+'|'+comfort+'|'+loadText+'|'+note;
  if(strip.dataset.value!==content){
    strip.dataset.value=content;
    const limitNote=note?`<span class="limit-note counting">${note}</span>`:'';
    strip.innerHTML=`<b>${label}</b><span>${status}</span><span>${loadText}</span><span>${comfort}</span>${limitNote}${liIcon('right')}`;
  }
  strip.classList.toggle('active',j.mode==='eco'&&S.eff===0&&S.v>0);
}
function serviceGoals(){
  const j=S.job, served=S.log.filter(r=>!r.miss);
  const all=served.length===stopCount;
  const task=j.mode==='peak'?j.confirmed===stopCount:j.mode==='eco'?j.coast>=coastTarget:!j.violations.some(Boolean);
  return [all,all&&task,all&&served.every(r=>Math.abs(r.err)<=3)];
}
function finishService(){
  const j=S.job;
  if(!j || !jobKeys.includes(j.mode)||j.result) return;
  const key=serviceKey(j.mode), records=serviceRecords(), prev=records[key]||{score:-Infinity,stars:0};
  const goals=serviceGoals(), stars=goals.filter(Boolean).length;
  j.result={goals,stars,xp:60*Math.max(0,stars-prev.stars)};
  records[key]={score:Math.max(prev.score,Math.round(S.score)),stars:Math.max(prev.stars,stars)};
  save('cabDuties',records);
}
function serviceSummary(){
  const j=S.job;
  if(!j || S.tour) return '';
  if(j.approach)return hsrApproach.report();
  if(j.trial)return trialCard(j.trial);
  const result=j.result;
  const objective=jobText[j.mode];
  const goals=[L('全站停靠','All stops','全駅停車'),serviceLabels[j.mode],L('各站 ±3 m','All within 3 m','全駅 ±3 m')];
  return `<section class="trip-report">
    <b>${serviceLabels[j.mode]||LINE_NAME}${result?' '+jobStars(result.stars)+'　+'+result.xp+' XP':''}</b>
    ${result?`<div>${goals.map((g,i)=>`<span class="${result.goals[i]?'met':''}">${result.goals[i]?'✓':'–'} ${g}</span>`).join('')}</div>`:objective?'<small>'+objective+'</small>':''}
    <div><span>${L('送達','Delivered','降車')} <b>${j.alighted}</b></span><span>${serviceLabels.coast} <b>${Math.round(j.coast)} m</b></span>
    <span>${serviceLabels.comfort} <b>${Math.round(S.comfort)}</b></span></div>
  </section>`;
}
function endPractice(){
  S.phase='practiceEnd'; setPlaying(false); cueClear();
  ov.classList.remove('is-title'); ov.hidden=false; curOv='practiceEnd'; ovCard.className='card'; ov.scrollTop=0;
  const r=S.log.at(-1), i=S.next;
  if(S.job.approach)return hsrApproach.finish(r);
  const key=practiceKey(i);
  const book=load('cabPractice',{})||{}, prev=Number.isFinite(book[key])?book[key]:null;
  if(!r.miss && (prev==null||Math.abs(r.err)<prev)){ book[key]=Math.abs(r.err); save('cabPractice',book); }
  const msg=r.miss||r.err>1?L('下次早一點煞車，接近月台時留意剩餘距離。','Start braking earlier and watch the remaining distance.','次は早めにブレーキをかけて、残り距離を確認。'):
    r.err < -1?L('停得太早，接近停車標前試著放鬆一檔。','You stopped short. Ease off a notch near the marker.','手前で停止。目標に近づいたらブレーキを一段緩めましょう。'):
    L('停在一公尺內了，試著再縮小到半公尺。','Within one metre. Aim for half a metre on the next run.','誤差1 m以内です。次は50 cm以内を目指しましょう。');
  const brake=S.job.brakeAt;
  if(S.job.trial)return finishTrialStage(r,brake);
  ovCard.innerHTML=`<p class="eyebrow">${serviceLabels.practice} · ${stName(STATIONS[i])}</p>
    <h2>${r.miss?L('過站','Missed stop','通過'):trWord(r.rank)+'　'+fmtErr(r.err)}</h2>
    ${stopPlot(r,.5)}
    <p>${!r.miss&&Math.abs(r.err)<=.5?L('完美停靠！試著在下一站重現這次操作。','Perfect. Try matching this at another stop.','完璧です。次の駅でも挑戦しましょう。'):msg}</p>
    <div class="trip-report"><div><span>${L('首次煞車','First brake','制動開始')} <b>${brake==null?'—':Math.round(brake)+' m'}</b></span>
    <span>${L('最佳誤差','Best error','最小誤差')} <b>${!Number.isFinite(book[key])?'—':book[key].toFixed(2)+' m'}</b></span></div></div>
    <button class="btn door big" id="repeatPractice">${L('再練一次','Retry','もう一度')}</button>
    ${i<stopCount?`<button class="btn" id="nextPractice">${L('下一站','Next','次の駅')} · ${stName(STATIONS[i+1])}</button>`:''}
    <button class="btn" id="ovTitle">${lobbyLabel.go}</button>
    ${supportHTML()}`;
  $('repeatPractice').onclick=()=>startGame(false,{mode:'practice',stop:i});
  if($('nextPractice')) $('nextPractice').onclick=()=>startGame(false,{mode:'practice',stop:i+1});
  $('ovTitle').onclick=()=>{ S=fresh(); showOverlay('title'); };
  $('repeatPractice').focus({preventScroll:true});
}

function drivingManual(){
  const tips=L(
    ['從大廳選「乘客視角」，列車會自動行駛。手動駕駛時按 V 進入車廂，車速和停站仍由你控制。再按一次回駕駛室。',
     '在車廂裡左右拖曳看風景，或用 A、F、D 看左窗、走道、右窗。',
     '在大廳選「行車任務」挑戰星等。尖峰載客時，停妥後按開門選擇月台側，也可按 J 開左門、L 開右門。',
     '「單站練習」直接從進站前開始。停妥後按開門查看誤差，隨時可從暫停選單重練。'],
    ['Choose Passenger in the lobby for an automatic ride. Press V while driving to enter the carriage and again to return. You still control the speed and stops.',
     'Drag to look around, or press A, F or D to face the left window, aisle or right window.',
     'Choose Missions to earn stars. In Rush hour, stop and select the platform side with Doors. J opens the left doors and L the right.',
     'Practice starts on approach. Open the doors to check your stopping error. Pause to retry at any time.'],
    ['出発画面の「乗客視点」は自動運転です。手動運転中に V で車内と運転台を切り替えられます。速度調整と停車は引き続き自分で行います。',
     '左右にドラッグするか、A・F・D で左窓・通路・右窓を見ます。',
     '運転ミッションで星を集めましょう。ラッシュ輸送では停車後にホーム側を選択。J で左、L で右のドアを開けます。',
     '停車練習では駅の手前から開始。停車してドアを開けると誤差を確認できます。一時停止からやり直せます。']);
  if(TRA_LINE)tips.push(traBoardTip);
  const section='<section><h3>'+rideLabel+' · '+serviceLabels.duties+'</h3><ul>'+tips.map(t=>'<li>'+t+'</li>').join('')+'</ul></section>';
  const html=L(HELP_ZH,HELP_EN,HELP_JA).replace('<div class="help">',m=>m+section);
  return TRAIN.master?metroControls.manual(html):html;
}

function serviceUI(){
  $('tripStrip').title=L('暫停並查看班次','Pause and review run','一時停止して運行状況を確認');
  $('tripStrip').onclick=togglePause;
  $('doorChoice').innerHTML=`<b>${L('確認月台側','Select platform side','ホーム側を選択')}</b>
    <button id="doorLeft" type="button">${L('開左門','Left doors','左ドア')} <kbd>J</kbd></button>
    <button id="doorRight" type="button">${L('開右門','Right doors','右ドア')} <kbd>L</kbd></button>`;
  $('doorLeft').onclick=()=>action(-1);
  $('doorRight').onclick=()=>action(1);
}

// Temporary signals stay separate from permanent restrictions. In the
// simulation the advance board coincides with the 400 m work notification.
function jpWorkSigns(){
  const T=THREE, signs=new T.Group();
  const pole=new T.CylinderGeometry(.037,.045,2.85,10);
  const steel=new T.MeshStandardMaterial({color:0x737c7b,roughness:.76});
  const sign=new T.PlaneGeometry(.94,.94);
  const plate=new T.PlaneGeometry(.68,.51);
  function face(draw){
    const c=document.createElement('canvas'); c.width=c.height=256;
    draw(c.getContext('2d'));
    const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
    return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x808080,alphaTest:.5,roughness:.75});
  }
  const disc=color=>face(x=>{
    x.fillStyle='#fffef6';x.beginPath();x.arc(128,128,115,0,Math.PI*2);x.fill();
    x.fillStyle=color;x.beginPath();x.arc(128,128,94,0,Math.PI*2);x.fill();
  });
  const faces={
    advance:face(x=>{
      x.fillStyle='#fffef6';x.beginPath();
      x.moveTo(128,14);x.lineTo(254,232);x.lineTo(2,232);x.closePath();x.fill();
      x.fillStyle='#12191d';x.beginPath();
      x.moveTo(65,123);x.lineTo(191,123);x.lineTo(128,232);x.closePath();x.fill();
    }),
    start:disc('#ffd11a'),end:disc('#008f57')
  };
  function add(s,kind,number){
    if(s<0||s>=END)return;
    const g=new T.Group();
    g.name='jp-work-'+kind+'-'+s;g.userData.boundary=s;
    const post=new T.Mesh(pole,steel);post.position.y=1.425;
    const top=new T.Mesh(sign,faces[kind]);top.position.set(0,2.85,.052);g.add(post,top);
    if(number){
      const b=new T.Mesh(plate,number);b.position.set(0,2.1,.052);g.add(b);
    }
    place(g,s,-2.42,0);signs.add(g);
  }
  for(const z of workZones){
    const number=face(x=>{
      x.fillStyle='#fffef6';x.fillRect(0,0,256,256);
      x.fillStyle='#111619';x.textAlign='center';x.textBaseline='middle';
      x.font='bold 248px Arial, sans-serif';x.fillText(z.v,128,138,226);
    });
    add(z.s-400,'advance',number);
    add(z.s,'start',number);
    add(z.e,'end');
  }
  return signs;
}
// 施工標誌在停用任務後整組隱藏。
function buildWorkSigns(){
  if(TRA_LINE||JP_WAYSIDE){
    R3.workSigns=TRA_LINE?traSpeedSigns(workZones):jpWorkSigns();
    R3.scene.add(R3.workSigns);
    return;
  }
  const T=THREE, signs=new T.Group();
  const pole=new T.BoxGeometry(.08,2.45,.08);
  const dark=new T.MeshStandardMaterial({color:0x414748});
  const board=new T.PlaneGeometry(1.05,1.26);
  function addSign(s,label,limit){
    const group=new T.Group(), c=document.createElement('canvas');
    c.width=240;c.height=288;
    const x=c.getContext('2d');
    x.fillStyle='#161c1c';x.fillRect(0,0,240,288);
    x.fillStyle=limit?'#ffad30':'#e7ede7';x.fillRect(7,7,226,274);
    x.fillStyle='#1b2021';x.textAlign='center';
    x.font='bold 46px '+SHARE_FONT; x.fillText(label,120,68,205);
    x.font='900 143px Arial'; x.fillText(limit||'／',120,225,210);
    const tx=new T.CanvasTexture(c); tx.encoding=T.sRGBEncoding;
    const sign=new T.Mesh(board,new T.MeshBasicMaterial({map:tx,toneMapped:false}));
    const post=new T.Mesh(pole,dark); post.position.y=1.225; group.add(post);
    sign.position.set(0,2.45,.05); group.add(sign);
    place(group,s,-2.45,0,0); signs.add(group);
  }
  for(const z of workZones){
    addSign(z.s,L('慢行','SLOW','徐行'),z.v);
    addSign(z.e,L('解除','END','解除'));
  }
  R3.scene.add(signs); R3.workSigns=signs;
}
