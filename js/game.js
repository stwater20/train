/* game.js — 遊戲狀態、列車物理、ATP、號誌、進站計分、操作與畫面切換 */
'use strict';

/* ---------- state ---------- */
// Three-aspect block working. The occupied interval spans the full leading
// consist. Its nose can enter a new block before its tail clears the last one.
function newTraffic(){
  if(!ROUTE.lead) return null;
  const {stop,dwell}=ROUTE.lead;
  return {front:STATIONS[stop].pos, length:TRAINS.hualien[0].length, v:0, dwell};
}
function blockAspect(i,lead=S.lead){
  if(!lead) return 'G';
  const block=BLOCKS[i], rear=lead.front-lead.length;
  if(lead.front<block.pos) return 'G';
  if(rear<block.end) return 'R';
  return rear<(BLOCKS[i+1]?.end??block.end+1000)?'Y':'G';
}
function signalAhead(p,lead){
  const i=BLOCKS.findIndex(b=>b.pos>p);
  if(i<0) return {pos:Infinity,aspect:null};
  return {...BLOCKS[i],aspect:blockAspect(i,lead)};
}
function advanceTraffic(dt){
  const lead=S.lead;
  if(lead && S.pos>=ROUTE.lead.releaseAfter){
    // This run meets a delayed local at Pinghe. Once dispatched it accelerates
    // independently. Only its physical rear position can release a block.
    if(lead.dwell>0) lead.dwell-=dt;
    else if(lead.front<END+2000){
      lead.v=Math.min(26,lead.v+tractionAt(TRAINS.hualien[0],lead.v)*dt);
      lead.front+=lead.v*dt;
    }
  }
  // Retain a stop indication after an overrun until the entire protected
  // block is clear. Never offer a green for the next block during recovery.
  if(S.spad) return;
  const next=signalAhead(S.pos,lead);
  if(next.pos===S.sig.pos && S.sig.aspect==='R' && next.aspect==='Y'){
    S.warnedSignal=next.pos;
    toast(L('前車已出清，黃燈注意，限速 45 km/h','Block clear. Yellow ahead, 45 km/h.','前方開通。注意現示、制限 45 km/h。'),'good');
  }
  S.sig=next;
}
const GRADE_A=.72,tripPoints=stationCount=>(stationCount-1)*140;
function fresh(){
  const lead=newTraffic();
  return {phase:'title', paused:false, t:0, pos:0, v:0, acc:0, curF:0, notch:-8, eff:-8,
    next:1, doors:false, dwell:0, score:0, log:[], pens:{over:0,atp:0,spad:0,eb:0,miss:0}, bonus:0,
    overT:0, overOn:false, atpOver:false, atpSig:false, spad:false,
    lead, sig:signalAhead(0,lead), yellowUntil:-1, hornPos:-9999, crossDone:[], boarded:{}, tut:false, coachHold:false};
}
let S = fresh();

/* ---------- messages ---------- */
/* 評價用語（內部用中文，顯示時翻譯） */
const WORDS={'完美':['Perfect','パーフェクト'],'優秀':['Excellent','優秀'],'良好':['Good','良好'],'普通':['Fair','普通'],'勉強':['Rough','ギリギリ'],'早到':['Early','早着'],'準點':['On time','定時'],'延誤':['Late','遅延']};
const trWord=w=> WORDS[w] ? L(w,WORDS[w][0],WORDS[w][1]) : w;
const toastEl=document.getElementById('toast'); let toastTimer=0;
function toast(msg, kind){ toastEl.textContent=msg; toastEl.className='toast'+(kind?' '+kind:''); toastEl.removeAttribute('data-off'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>toastEl.setAttribute('data-off',''), 2800); }
function penal(p,key,msg){ if(S.tour) return; p=Math.round(p*DIFF.penK); S.score-=p; S.pens[key]=(S.pens[key]||0)+p; toast(msg+' −'+p,'bad'); }

/* ---------- simulation ---------- */
// In cab-signalled gameplay, speed codes change at the section boundary.
const limitEnd=zone=>zone.e+(CAB_SIGNAL?0:TRAIN_LEN);
const inSpeedZone=(zone,p)=>p>=zone.s && p<limitEnd(zone);
function currentLimit(p=S.pos){
  if(S.express)return LINE_MAX*S.multiplier;
  let lim=LINE_MAX;
  for(const L of activeLimits()) if(inSpeedZone(L,p)) lim=Math.min(lim,L.v);
  if(S.yellowUntil>0 && p<S.yellowUntil) lim=Math.min(lim,45);
  return lim;
}
function traWarningActive(){
  const {aspect,pos}=S.sig;
  return S.spad || S.atpSig || S.atpOver || S.pos<S.yellowUntil ||
    ((aspect==='Y'||aspect==='R') && pos-S.pos<760) ||
    S.obs?.state==='active' || S.obs?.state==='stopped';
}
// Only a physical clearance that raises the effective limit merits a call.
// A caution ending on its own is a signal change, not a speed-board release.
function updateTraRelease(prev,oldLimit){
  const r=S.release;
  if(r && (S.t>=r.until || S.pos<r.end || currentLimit()!==r.limit)) S.release=null;
  if(traWarningActive()){
    S.release=null;
    return;
  }
  const zone=activeLimits().find(z=>z.v===oldLimit && inSpeedZone(z,prev) && S.pos>=limitEnd(z));
  if(!zone)return;
  const limit=currentLimit();
  if(limit<=oldLimit)return;
  const end=limitEnd(zone);
  S.release={end,limit,until:S.t+5,temporary:!!zone.work || S.incident?.limit===zone};
}
// Shared by the cab display and the compact phone readout. Round up so the
// counter can never show zero while the last car is still in the zone.
function traLimitNotice(limit){
  if(!TRA_LINE || S.tour || traWarningActive())return '';
  const r=S.release;
  if(r && r.limit===limit && S.pos>=r.end && S.t<r.until)
    return r.temporary?L('慢行解除','Order lifted','徐行解除'):L('速限解除','Limit lifted','制限解除');
  const z=activeLimits().find(z=>z.v===limit && inSpeedZone(z,S.pos));
  if(!z)return '';
  if(S.pos>=z.e)return L('車尾 ','Rear ','最後尾 ')+Math.ceil(limitEnd(z)-S.pos)+' m';
  if(z.e-S.pos>160)return '';
  const label=z.work || z.s===0 ? L('綠牌','Board','緑標') : L('區間末','End','終端');
  return label+' '+Math.ceil(z.e-S.pos)+' m';
}
// Flat-track rates are net values. Apply rolling resistance only while coasting.
function tractionAt(t,v,mass=1){
  return t.acc*Math.min(1,t.vb/Math.max(v,.01))/mass;
}
function brakingAt(t,n,rain){
  return (n===9?t.eb:t.svc*n/8)*(1-.15*Number(rain||0));
}
function resistanceAt(v){
  if(THSR)return v>.01 ? .01+.00014*v+.000010*v*v : 0;
  return v>.01 ? .015+.0005*v+.00009*v*v:0;
}
// Positive grade assists braking. Leave time for the brake to build up.
function brakeDistance(n,to=0){
  if(S.v<=to)return 0;
  const net=brakingAt(TRAIN,n,rainLevel())+9.81*trainGrade(S.pos)/1000;
  return S.v*.65+(S.v*S.v-to*to)/(2*Math.max(.1,net));
}
function step(dt){
  if(S.express)return zeroTrain.step(dt);
  S.t+=dt;
  if(ENV.rain)S.ranInRain=true;
  if(BLOCKS.length) advanceTraffic(dt);
  const prev=S.pos, sg=S.sig, dSig=sg.pos-prev;
  if(sg.aspect==='Y' && S.warnedSignal!==sg.pos && dSig<Math.max(720,brakeDistance(4,45/3.6)+100)){
    S.warnedSignal=sg.pos;
    toast(L('前方黃燈，請在通過號誌前減至 45 km/h','Yellow ahead. Slow to 45 km/h before the signal.','前方は注意。信号機までに 45 km/h 以下に減速。'));
  }
  if(S.incident && !S.incident.limit)runBook.incident(dt);
  const lim=currentLimit(), kmh=S.v*3.6;
  let forced=0;
  if(S.spad){
    forced=-9;
    if(S.v<.01 && (!S.lead || S.lead.front-S.lead.length>=S.redEnd)){
      S.spad=false;
      S.sig=signalAhead(S.pos,S.lead);
      S.yellowUntil=S.redEnd;
      toast(L('前車已出清，請以 45 km/h 以下起步','Block cleared. Proceed at up to 45 km/h.','前方開通。45 km/h 以下で発車。'));
    }
  }
  else{
    if(!S.atpOver && kmh>lim+DIFF.atp){ S.atpOver=true; penal(30,'atp',L('ATP 介入：超過限速','ATP braking: overspeed','ATP作動：速度超過')); }
    if(S.atpOver){ if(kmh<=lim-1){ S.atpOver=false; toast(L('ATP 解除，恢復手動','ATP released, manual control restored','ATP解除、手動に復帰')); } else forced=-8; }
    if(sg.aspect==='R' && dSig>0 && dSig<700){

      if(!S.atpSig && S.v>.6 && brakeDistance(9)>=dSig-10){ S.atpSig=true; penal(30,'atp',L('ATP 介入：前方紅燈','ATP braking: red signal ahead','ATP作動：前方停止信号')); }
    }
    if(S.atpSig){
      if(S.v<.01){
        S.atpSig=false;S.notch=-8;renderLever();
      }else if(sg.aspect!=='R') S.atpSig=false;
      else forced=-9;
    }
  }
  if(kmh>lim+1){ if(!S.overOn){ S.overOn=true; if(!S.atpOver) toast(L('超過限速 ','Over the limit of ','制限速度超過 ')+lim+' km/h','bad'); } S.overT+=dt; while(S.overT>=1){ S.overT-=1; if(S.tour) continue; const q=2*DIFF.penK; S.score-=q; S.pens.over+=q; } }
  else S.overOn=false;

  let n=S.notch;
  if(forced){ n = S.notch<forced ? S.notch : forced; }
  if(S.doors && n>=0) n=-4;
  S.eff=n;
  let target; S.slip=false;
  if(n>0){ const mass=S.job?.mode==='peak'?1+.17*S.job.load/S.job.capacity:1; target=tractionAt(TRAIN,S.v,mass)*n/5;
    // 雨天軌面濕滑：低速大檔位容易空轉
    if(rainLevel()>.5 && DIFF.slip && n>=4 && S.v<12){
      S.slip = Math.sin(S.t*5.3)+Math.sin(S.t*2.1)>0.6;
      // 山線保留爬坡牽引力，滿載時仍能從 62‰ 的坡段起步。
      target*=ROUTE.key==='alishan'?(S.slip ? .85 : .96):(S.slip ? .55 : .8);
    } }
  else if(n===0) target=0;
  else target=-brakingAt(TRAIN,-n,rainLevel());
  S.curF += (target-S.curF)*Math.min(1, dt/(target<S.curF?0.45:0.7));
  const res = n===0 ? resistanceAt(S.v) : 0;
  S.grade=trainGrade(S.pos);
  const gravity = 9.81*S.grade/1000;
  // 靜止時只要有煞車就不會溜動
  const held = S.v<0.01 && S.curF<=0.02 && (n<0 || gravity>0);
  let a = held ? 0 : S.curF-res-gravity;
  if(held) S.v=0;
  S.v+=a*dt; if(S.v<0){ S.v=0; }
  if(S.v===0 && a<0) a=0;
  S.acc=a; S.pos+=S.v*dt;

  if(prev<sg.pos && S.pos>=sg.pos){
    S.yellowUntil=sg.aspect==='Y'?sg.end:-1;
    if(sg.aspect==='R'){
      S.spad=true;
      S.atpSig=false;
      S.redEnd=sg.end;
      S.notch=-8;
      renderLever();
      penal(150,'spad',L('冒進號誌！緊急停車','Passed a red signal! Emergency stop','信号冒進！非常停止'));
    }
    if(!S.spad) S.sig=signalAhead(S.pos,S.lead);
  }
  if(!S.practice&&!S.tour) CROSSINGS.forEach((c,i)=>{
    if(prev<c && S.pos>=c && !S.crossDone[i]){
      S.crossDone[i]=true;
      if(S.hornPos>=WHISTLES[i]-50 && S.hornPos<=c){ S.horns=(S.horns||0)+1; S.score+=10; S.bonus+=10; toast(L('平交道前鳴笛確認 +10','Horn before the crossing +10','踏切前で警笛 +10'),'good'); }
      else { const w=(ROUTE.japan||ROUTE.jpSign)?'笛':'鳴'; toast(L('通過平交道：下次記得在「'+w+'」標附近鳴笛','Level crossing passed: sound the horn after the 「'+w+'」 board next time','踏切通過：次は「'+w+'」標識の後で警笛を')); }
    }
  });

  serviceStep(prev);
  if(S.incident?.limit)runBook.incident(dt);
  if(TRA_LINE && !S.practice && !S.tour) updateTraRelease(prev,lim);
  if(typeof driveStep==='function'){ driveStep(dt,prev); if(S.phase!=='run') return; }
  // 新手模式：前方有較低速限、該開始減速時提醒一次
  const cueToast=DIFF.guide && !S.tour && S.phase==='run' && !(typeof nextUsable==='function'&&nextUsable()); // 有「下一步」按鈕時不再跳同樣的提示
  if(cueToast){ const lim=currentLimit(); const Lm=activeLimits().find(x=>x.s>S.pos && x.v<lim && x.s-S.pos<(THSR?10000:1200)); S.limCue=S.limCue||{};
    if(Lm && !S.limCue[Lm.s]){ const vL=Lm.v/3.6, d=Lm.s-S.pos; if(S.v>vL+0.6 && d < brakeDistance(4,vL)+40){ S.limCue[Lm.s]=true; toast(L('🔰 前方限速 '+Lm.v+'，現在開始減速','🔰 Limit '+Lm.v+' ahead — start slowing down','🔰 この先 制限 '+Lm.v+'、減速を開始'),'good'); } } }
  // 新手模式：該開始煞車時提醒一次
  if(cueToast && !S.doors){ const st=STATIONS[S.next]; if(st && S.cueAt!==S.next){ const d=st.pos-S.pos, need=brakeDistance(4)+25;
    if(S.v>3 && d>0 && d<need+20 && S.notch>=0){ S.cueAt=S.next; toast(L('🔰 現在開始煞車：拉到 B4 左右','🔰 Start braking now: about B4','🔰 ブレーキ開始：B4 くらいへ'),'good'); } } }
  if(S.doors){
    S.dwell-=dt;
    if(S.dwell<=0){
      S.doors=false; doorSound(false);
      if(S.next>=STATIONS.length-1){ endGame(); return; }
      S.next++;
      driveDoorsClosed();
      if(!ROUTE.mrt) toast(L('車門關閉，','Doors closed. ','ドア閉。')+departureWait());
      else toast(L('車門關閉，可以發車','Doors closed, ready to depart','ドア閉、発車できます'),'good');
      extrasDepart();
    }
  } else {
    const st=STATIONS[S.next];
    if(st && S.pos-st.pos>15){
      const mp=Math.round(60*DIFF.penK); S.score-=mp; S.pens.miss+=mp;
      S.log.push({name:st.name, miss:true, pp:0, tp:0, total:-mp});
      if(S.practice){endPractice();return;}
      S.job.brakeAt=null;
      toast(L('過站！未停靠 ','Overran! Missed ','通過！停車せず ')+stName(st)+' −'+mp,'bad');
      if(S.next>=STATIONS.length-1){ endGame(); return; }
      S.next++; extrasDepart();
    }
  }
}

/* ---------- player actions ---------- */
function setNotch(n){
  if(S.phase!=='run' || S.paused) return;
  n=clamp(n,-9,5);
  if(n>0 && (S.spad || (S.sig.aspect==='R' && S.v<.01 && S.sig.pos-S.pos<30))){
    toast(L('等待前車出清','Wait for the block to clear','先行列車の通過待ち'));
    return;
  }
  if(n>0 && S.doors){ toast(L('車門開啟中，無法加速','Doors are open, cannot power','ドア開扉中は力行できません')); return; }
  if(n>0 && S.notch<=0 && typeof driveCanPower==='function' && !driveCanPower()) return;
  if(!S.express && n===-9 && S.notch!==-9 && S.v>2){ penal(10,'eb',L('使用緊急煞車','Emergency brake used','非常ブレーキ使用')); const sg=document.querySelector('.stage'); sg.classList.remove('shake'); void sg.offsetWidth; sg.classList.add('shake'); }
  if(S.express)zeroTrain.handleNotch(n);
  S.notch=n; renderLever();
}
function action(side=0){
  if(S.phase==='title'){ startGame(); return; }
  if(S.phase!=='run' || S.paused) return;
  if(S.express)return zeroTrain.boost();
  if(S.doors){ toast(L('旅客上下車中…','Passengers boarding…','乗降中…')); return; }
  const st=STATIONS[S.next]; if(!st) return;
  const err=S.pos-st.pos;
  if(err>15) return;
  if(err<-15){ toast(err>-400 ? L('距停車位置還有 ','Stop mark is still ','停止位置まであと ')+(-err).toFixed(1)+' m'+L('',' ahead','') : L('還沒到 '+stName(st)+' 站','Not at '+stName(st)+' yet',stName(st)+'駅はまだです')); return; }
  if(S.v>0.01){ toast(L('列車尚未停妥','Train is not stopped yet','まだ停車していません')); return; }
  if(!confirmPlatform(side)) return;
  const ae=Math.abs(err); let pp, rank;
  if(ae<=0.5){pp=100;rank='完美';} else if(ae<=1){pp=80;rank='優秀';} else if(ae<=3){pp=55;rank='良好';} else if(ae<=8){pp=25;rank='普通';} else {pp=5;rank='勉強';}
  const late=S.t-st.arr; let tp, trank;
  if(late<-20 && !DIFF.guide){tp=20;trank='早到';} /* 新手模式早到也算準點 */ else if(late<=5){tp=40;trank='準點';} else {tp=Math.max(0,Math.round(40-(late-5)*1.5));trank='延誤';}
  S.score+=pp+tp;
  S.log.push({name:st.name, err, rank, pp, late, trank, tp, total:pp+tp});
  if(S.practice){endPractice();return;}
  if(typeof driveDoorsOpen==='function') driveDoorsOpen();
  S.doors=true; doorSound(true); S.dwell = S.next>=STATIONS.length-1 ? 3 : st.overtake ? 16 : 7.5; S.boarded[S.next]=S.t;
  // Regulate early running at intermediate stops. Include the buzzer in the
  // measured leg, not the dwell. Late trains can still recover at the next stop.
  if(timedRoute&&!DIFF.guide&&S.next<STATIONS.length-1){
    S.dwell=Math.max(S.dwell,Math.min(32,st.dep-S.t));
  }
  serviceStop();
  if(S.notch>=0) S.notch=-4;
  renderLever(); extrasStop(st,err);
  if(S.tour){} else if(typeof stopFX==='function') stopFX(rank,pp,trank,tp,err);
  else toast(stName(st)+L('｜誤差 ',' | error ','｜誤差 ')+fmtErr(err)+'・'+trWord(rank)+' +'+pp+'｜'+trWord(trank)+' +'+tp,'good');
}
let actx=null;
function horn(){
  if(S.phase==='run') S.hornPos=S.pos;
  if(!S.express && typeof eggHorn==='function') eggHorn();
  if(!sfxOn) return;
  if(TRAIN.sound==='steam'){ whistle(); return; }
  try{
    actx=actx||new (window.AudioContext||window.webkitAudioContext)();
    // 雙音空氣喇叭：兩個音一起響、開頭音高稍微往下壓，再加一點顫音
    const t=actx.currentTime, g=actx.createGain(), lp=actx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2200; lp.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.12,t+0.06); g.gain.setValueAtTime(0.12,t+0.8); g.gain.linearRampToValueAtTime(0,t+1.0);
    const vib=actx.createOscillator(), vd=actx.createGain(); vib.frequency.value=5.5; vd.gain.value=2.5; vib.connect(vd); vib.start(t); vib.stop(t+1.05);
    [[349,'sawtooth',0.6],[440,'sawtooth',0.5],[349,'triangle',0.8],[440,'triangle',0.7]].forEach(([fr,ty,a])=>{ const o=actx.createOscillator(), og=actx.createGain(); og.gain.value=a*0.5; o.type=ty;
      o.frequency.setValueAtTime(fr*0.94,t); o.frequency.linearRampToValueAtTime(fr,t+0.08); vd.connect(o.frequency); o.connect(og); og.connect(lp); o.start(t); o.stop(t+1.05); });
  }catch(e){}
}
/* 蒸汽汽笛：三個音加上氣流聲 */
function whistle(){
  try{
    actx=actx||new (window.AudioContext||window.webkitAudioContext)();
    const t=actx.currentTime, g=actx.createGain(); g.connect(actx.destination);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.09,t+0.12); g.gain.setValueAtTime(0.09,t+1.1); g.gain.linearRampToValueAtTime(0,t+1.45);
    [440,554,659].forEach(fr=>{ const o=actx.createOscillator(); o.type='triangle'; o.frequency.setValueAtTime(fr*0.97,t); o.frequency.linearRampToValueAtTime(fr,t+0.15); o.connect(g); o.start(t); o.stop(t+1.5); });
  }catch(e){}
}
function togglePause(){
  if(S.film){scenic.pause();return;}
  if(S.phase!=='run') return;
  if(curOv==='help'){ closeHelp(); return; }
  S.paused=!S.paused;
  if(S.express)zeroTrain.pauseMusic(S.paused);
  if(S.paused) showOverlay('pause'); else hideOverlay();
}
async function startGame(tut=false,options={}){
  if(loadingCab) return;
  unlockSpeech();
  if(!R3 && !(await prepareCab())) return;
  tutStop();
  // 新手模式第一次開這條路線：由「下一步」按鈕帶著開。關掉按鈕的人才自動進入逐頁教學。
  const first=!ROUTE.metro && tut!==true && DIFF.guide && !tutSeen() && !options.mode;
  if(first && !(typeof nextOn==='function'&&nextOn())) tut=true;
  S=fresh(); S.phase='run'; S.tut=tut===true; S.first=first && !S.tut; S.tour=options.mode==='tour';
  S.express=options.mode==='express';
  if(S.express){ S.multiplier=zeroTrain.powerFor(options.multiplier); S.endless=options.endless===true; }
  S.liveLink=!!options.liveLink; S.excerpt=S.liveLink;
  hideOverlay(); beginService(options); if(ENV.key==='showers')applyEnv(); renderLever(); setPlaying(true);
  extrasStart(); if(typeof driveStart==='function') driveStart(); if(typeof eggStart==='function') eggStart();
  runBook.start(options);
  if(S.express)zeroTrain.start(options.endless);
  else if(S.incident)toast(runBook.names[S.incident.event]);
  else if(S.tour){ tourBegin(options.ride); if(options.film)scenic.begin(); }
  else if(S.practice) toast(stName(STATIONS[S.next])+' · '+L('停穩後按開門','Open doors after stopping','停車後にドア開'));
  else if(jobText[S.job.mode]) toast(jobText[S.job.mode]);
  else if(S.tut) tutStart();
  else if(!S.depOK) toast(stName(STATIONS[0])+' · '+departureWait());
  else toast(fmtClock(BASE_CLOCK)+' '+L(STATIONS[0].name+'發車。把主控制器推到動力檔（W / ↑）','Departing '+stName(STATIONS[0])+'. Push the master controller into power (W / ↑)',stName(STATIONS[0])+'発車。マスコンを力行へ（W / ↑）'));
  window.zhushan?.depart();
}
const startTutorial=()=>startGame(true);
/* 駕駛中把視角與控制器切回畫面頂端。 */
function setPlaying(on){
  setPassenger(false); document.body.classList.toggle('playing',on);
  zeroTrain.display(on && S.express);
  if(on){ window.scrollTo(0,0); fitStopNames(); }
  else {
    $('tripStrip').hidden=$('doorChoice').hidden=true;
    cueClear(); toastEl.setAttribute('data-off',''); factEl.hidden=annEl.hidden=true;
    if(R3?.workSigns) R3.workSigns.visible=false;
  }
}
function endGame(){ if(S.liveLink)return finishLiveLink(); if(S.tour){ tutStop(); tourEnd(); return; } tutStop(); setPlaying(false); S.phase='end'; S.doors=false; if(typeof driveEnd==='function') driveEnd(); finishService(); runBook.finish(); showOverlay('end'); }

/* ---------- overlay ---------- */
const ov=document.getElementById('ov'), ovCard=document.getElementById('ovCard');
let curOv=null, helpReturn=null;
function hideOverlay(){ ov.hidden=true; curOv=null; document.body.classList.remove('menu'); }
function openHelp(){
  if(curOv==='practiceEnd'||curOv==='tourend'||curOv==='expressEnd') return;
  if(S.express && S.phase==='run'){ if(!S.paused)togglePause(); return; }
  if(curOv==='title'&&!ROUTE.metro){ openLobbyDialog('help'); return; }
  if(curOv==='help') return;
  if(S.phase==='run'){ helpReturn = S.paused ? 'pause' : 'run'; S.paused=true; }
  else helpReturn=S.phase;
  showOverlay('help');
}
function closeHelp(){
  if(helpReturn==='run'){ S.paused=false; hideOverlay(); }
  else showOverlay(helpReturn||'title');
}
const HELP_ZH=`<div class="helphead"><div><p class="eyebrow">區間車司機手冊</p><h2>操作說明</h2></div><button class="btn" id="ovClose" type="button" aria-label="關閉操作說明">關閉</button></div>
<div class="help">
<section><h3>難度、車種與紀念章</h3>
  <ul>
    <li><b>🔰 新手</b>：時刻表寬鬆、扣分減半、不會空轉。該煞車時會提醒，誤差尺上的綠色三角形是預計停車位置。開車時照著黃色的「下一步」按鈕做就能開完，可在「設定」關掉。完整教學在「駕駛指南 → 新手教學」。</li>
    <li><b>🎯 專業</b>：實際時刻表、扣分加重，ATP 超速 3 km/h 就介入，停車誤差尺只在最後 20 m 出現。</li>
    <li><b>車種</b>：每條路線都有一輛靠成就解鎖的車——花東線 A 評價解鎖 EMU900、祝山看日出解鎖蒸汽機車 SL-31、專業模式開完江之電解鎖 300 形。</li>
    <li><b>車站紀念章</b>：停車誤差 3 m 內就能蓋到那一站的紀念章，開完全程會蓋起點站的章。</li>
  </ul></section>
<section><h3>車內廣播</h3>
  <p>發車後會有歡迎廣播，快到站時提醒下車與開門方向，誤點時會致歉。臺鐵與林鐵播國語和英語，江之電播日語和英語；畫面下方會同步顯示字幕。📻 是行車調度的無線電，只出字幕。</p></section>
<section><h3>主控制器</h3>
  <div class="chips"><i class="p">P5</i><i class="p">P4</i><i class="p">P3</i><i class="p">P2</i><i class="p">P1</i><i class="n">N</i><i class="b">B1</i><i class="b">B2</i><i class="b">…</i><i class="b">B8</i><i class="e">EB</i></div>
  <ul>
    <li><b>P1–P5 動力檔</b>：數字越大加速越快。起步用 P5，接近限速時退回 N 滑行。</li>
    <li><b>N 中立</b>：不加速也不煞車，列車會靠慣性慢慢減速。</li>
    <li><b>B1–B8 煞車檔</b>：數字越大煞得越猛。煞車大約有半秒的反應時間，要提早拉。</li>
    <li><b>EB 緊急煞車</b>：最強的煞車。列車行駛中使用會扣 10 分，只在來不及時用。</li>
  </ul></section>
<section><h3>按鍵</h3>
  <div class="tbl"><table><thead><tr><th>動作</th><th>鍵盤</th><th>觸控</th></tr></thead><tbody>
    <tr><td>往動力推一格</td><td><kbd>W</kbd> 或 <kbd>↑</kbd></td><td>▲ 動力</td></tr>
    <tr><td>往煞車拉一格（最多到 B8）</td><td><kbd>S</kbd> 或 <kbd>↓</kbd></td><td>▼ 煞車</td></tr>
    <tr><td>直接回中立</td><td><kbd>N</kbd></td><td>回 N 檔</td></tr>
    <tr><td>緊急煞車</td><td><kbd>E</kbd></td><td>緊急煞車</td></tr>
    <tr><td>停妥後開門</td><td><kbd>空白鍵</kbd></td><td>開門</td></tr>
    <tr><td>鳴笛</td><td><kbd>H</kbd></td><td>鳴笛</td></tr>
    <tr><td>暫停</td><td><kbd>P</kbd></td><td>暫停</td></tr>
    <tr><td>切換原版／沉浸式版面（電腦大視窗）</td><td><kbd>I</kbd></td><td>—</td></tr>
    <tr><td>打開這份說明</td><td><kbd>?</kbd></td><td>操作說明</td></tr>
  </tbody></table></div>
  <p>也可以直接點主控制器上的檔位，例如點 <b>B4</b> 就直接切到 B4。</p></section>
<section><h3>進站停車</h3>
  <ol>
    <li>看「距停車位置」的數字，月台在列車左側。</li>
    <li>估好煞車距離再開始煞：從 90 km/h 用 B8 大約要 300 m，用 B4 大約要 600 m。</li>
    <li>剩 80 m 時下方會出現「停車誤差」量尺，黃色三角形是車頭位置，藍線是停車位置標。</li>
    <li>最後幾公尺改用 B1–B2 微調，讓車頭停在月台上藍色「${CARS()}」標前面。</li>
    <li>完全停住後按 <kbd>空白鍵</kbd> 開門，旅客上下車後自動關門，就能再出發。</li>
  </ol>
  <p>停車誤差在 0.5 m 內 <b>+100</b>，1 m 內 +80，3 m 內 +55，8 m 內 +25，15 m 內 +5。衝過停車位置 15 m 以上算<b>過站，−60</b>。停太前面（還差 15 m 以上）則不能開門，要再慢慢往前移。</p></section>
<section><h3>速限</h3>
  <ul>
    ${speedHelp}
    <li>超速 1 km/h 以上，每秒扣 2 分。超速 5 km/h 以上，<b>ATP 會強制煞車並扣 30 分</b>，降到限速以下才會交還控制。</li>
  </ul></section>
<section><h3>號誌</h3>
  <ul>
    <li><b>綠燈</b>：正常行駛。</li>
    <li><b>黃燈</b>：注意運轉，通過前減至 45 km/h，維持到下一架號誌，再依燈號行駛。</li>
    <li><b>紅燈</b>：前方有列車，必須在號誌前停車等待，燈號會轉黃。衝太快時 ATP 會緊急煞車並扣 30 分，闖過紅燈扣 150 分。</li>
  </ul>
  <p>花東線的閉塞號誌依前車位置顯示。前車車尾出清後，紅燈轉黃，下一區間也出清後才轉綠。綠、黃、紅燈依序喚呼「閉塞 All Right」、「閉塞注意」、「閉塞險阻」。號誌位置與編號為遊戲設定。</p><p>花蓮站等左前方月台末端的開車燈亮起，其他站等車長哨音。按 <kbd>C</kbd> 或點提示喚呼「出發 All Right！」。</p></section>
<section><h3>京急本線</h3>
  <ul>
    <li>品川往立會川。品川是高架車站，出站後是急彎（限速 45 km/h），接著下到地面經過北品川的平交道，再爬上高架。</li>
    <li>鮫洲只停普通車：停車時會等一班紅色的快特從左邊超車過去。解鎖 2100 形「唱歌的電車」，起步時變頻器會唱出音階。</li>
  </ul></section>
<section><h3>JR 京葉線</h3>
  <ul>
    <li>新木場往市川鹽濱，高架雙線、沿著東京灣。列車其實開往蘇我，你的班在市川鹽濱換手。</li>
    <li>10 輛編成、長 200 m，最高 100 km/h；E233 系加速快，進站要提早煞車。右邊是海和葛西臨海公園的摩天輪。</li>
  </ul></section>
<section><h3>台北捷運淡水信義線</h3>
  <ul>
    <li>北投往淡水，雙線區間、第三軌供電，沒有架空線和平交道。實際上平常是自動駕駛，這裡是讓你練習的手動駕駛模式。</li>
    <li>列車 6 節、長 141 m，月台也很長；最高 80 km/h，淡水站前限速 35 km/h。對向列車會從右邊開過。</li>
  </ul></section>
<section><h3>江之電</h3>
  <ul>
    <li>江之電從稻村崎往江之島，左手邊是相模灣。站距短、平交道多，平交道前的「笛」標就是鳴笛標。</li>
    <li>腰越到江之島是<b>路面併用軌道</b>，電車和汽車共用道路，限速 25 km/h；進江之島站前的急彎限速 15 km/h。</li>
    <li>月台很短，只比列車長一點，停車位置要抓準。</li>
  </ul></section>
<section><h3>阿里山小火車</h3>
  <ul>
    <li>762 mm 窄軌、柴油機車，全線上坡，最陡 62‰。線路最高 30 km/h，急彎限速 15–20 km/h。</li>
    <li>上坡放 N 會很快停下來，進站可以晚一點再煞車；停在半路上要用 P3 以上才爬得動。</li>
    <li>急彎時會聽到車輪與鋼軌摩擦的尖銳聲，這是登山鐵道的特色。</li>
  </ul></section>
<section><h3>坡度</h3>
  <ul>
    <li>右側路旁的<b>坡度標</b>寫著千分比（‰），例如 8‰ 代表每走 1000 m 升高 8 m。「前方」也會提醒坡度變化。</li>
    <li><b>上坡</b>加速變慢、滑行會很快掉速；<b>下坡</b>放 N 也會越跑越快，進站要提早煞車。</li>
  </ul></section>
<section><h3>天氣與時段</h3>
  <ul>
    <li>標題畫面可以選晴天、黃昏、夜間或雨天。夜間要靠頭燈看前方號誌與標誌。</li>
    <li><b>雨天軌面濕滑</b>：煞車力約少 15%，低速時用 P4–P5 容易<b>空轉</b>（儀表會亮「空轉」），起步改用 P2–P3 比較順。</li>
  </ul></section>
<section><h3>準點</h3>
  <p>每一站都有預定到達時刻，顯示在「預定到達」。晚 5 秒以內算準點 <b>+40</b>，之後每晚 1 秒少 1.5 分；提早 20 秒以上到站只有 +20。</p></section>
<section><h3>平交道</h3>
  <p>平交道前 300 m 有寫著「鳴」的鳴笛標。過了鳴笛標、到平交道之前按 <kbd>H</kbd> 鳴笛，通過時 <b>+10</b>。</p></section>
<section><h3>儀表怎麼看</h3>
  <ul>
    <li><b>下一站 / 距停車位置</b>：下一個要停的站，以及車頭距離停車位置標還有多遠。</li>
    <li><b>目前限速</b>：現在要遵守的速度；速度表上紅色的區段就是超速範圍。</li>
    <li><b>號誌 / 前方</b>：前方號誌的燈色，以及接下來會遇到的限速、平交道和距離。</li>
    <li><b>主控制器</b>：括號裡的「實際」檔位表示 ATP 正在代替你煞車。</li>
    <li><b>加減速度</b>：藍色往右是在加速，紅色往左是在減速。</li>
  </ul></section>
<button class="btn door big" id="ovGo" type="button">回到駕駛</button>
</div>`;
const nameOf = zh => { const st=STATIONS.find(x=>x.name===zh); return st?stName(st):zh; };
function langPickHTML(){
  return `<div class="langpick" role="radiogroup" aria-label="Language">${Object.entries(LANGS).map(([k,v])=>`<button type="button" role="radio" aria-checked="${k===LANG}" class="langbtn${k===LANG?' on':''}" data-lang="${k}" lang="${k==='zh'?'zh-Hant':k}">${v}</button>`).join('')}</div>`;
}
function showOverlay(kind){
  ov.hidden=false;
  curOv=kind;
  ov.classList.toggle('is-title',kind==='title'); document.body.classList.toggle('menu',kind==='title');
  if(kind==='help'){
    ovCard.className='card wide'; ovCard.innerHTML=drivingManual();
    document.getElementById('ovGo').textContent = helpReturn==='run'||helpReturn==='pause' ? L('回到駕駛','Back to driving','運転に戻る') : L('回上一頁','Back','戻る');
    document.getElementById('ovGo').addEventListener('click',closeHelp);
    document.getElementById('ovClose').addEventListener('click',closeHelp);
    ov.scrollTop=0;
  } else if(kind==='title'){
    showLobby();
    return;
  } else if(kind==='pause' && S.express){
    zeroTrain.pause();
  } else if(kind==='pause'){
    ovCard.className='card';
    const heading=S.tour?L('觀光暫停','Tour paused','観光を一時停止'):L('列車暫停','Train paused','列車停止中');
    const resume=S.tour?L('繼續旅程','Resume tour','観光を再開'):L('繼續駕駛','Resume','運転再開');
    const detail=S.tour&&STATIONS[S.next]?stName(STATIONS[S.next-1])+' — '+stName(STATIONS[S.next])+' · '+tourSpeed+'×':
      L('時刻表也一起停住了。','The timetable is paused too.','時刻表も止まっています。');
    ovCard.innerHTML=`<p class="eyebrow">${S.tour?ROUTE.name:L('暫停中','Paused','一時停止中')}</p><h2>${heading}</h2><p>${detail}</p><div class="btnrow"><button class="btn big" id="ovHelp" type="button">${L('操作說明','How to drive','操作説明')}</button><button class="btn door big" id="ovGo" type="button">${resume}</button></div>`;
    ovCard.querySelector('h2').insertAdjacentHTML('afterend',serviceSummary());
    runBook.pause(ovCard);
    window.jpPA?.pause(ovCard);
    if(S.practice){
      ovCard.insertAdjacentHTML('beforeend',`<button class="btn" id="resetPractice">${L('重新練習','Restart approach','練習をやり直す')}</button>`);
      $('resetPractice').onclick=()=>startGame(false,{mode:'practice',stop:S.next,trial:S.job.trial});
    }
    ovCard.insertAdjacentHTML('beforeend',`<button class="btn" id="ovTitle" type="button">${L('結束本班，回首頁','End run and return home','運転を終了してホームに戻る')}</button>`);
    document.getElementById('ovTitle').onclick=()=>{
      tutStop();
      if(S.tour) tourStop();
      location.assign(lobbyURL(LANG));
    };
    document.getElementById('ovGo').addEventListener('click',togglePause);
    document.getElementById('ovHelp').addEventListener('click',openHelp);
  } else {
    ovCard.className='card';
    const max=tripPoints(STATIONS.length);
    const sc=S.score, g = sc>=max*0.86?'S':sc>=max*GRADE_A?'A':sc>=max*0.54?'B':sc>=max*0.32?'C':'D';
    const rows=S.log.map(r=> r.miss
      ? `<tr><td>${nameOf(r.name)}</td><td class="num">${L('過站','Overran','通過')}</td><td>—</td><td>—</td><td class="num">${r.total}</td></tr>`
      : `<tr><td>${nameOf(r.name)}</td><td class="num">${fmtErr(r.err)}</td><td>${trWord(r.rank)}</td><td>${trWord(r.trank)} ${r.late>0?'+':'−'}${fmtDur(r.late)}</td><td class="num">+${r.total}</td></tr>`).join('');
    const P=S.pens, info=S.endInfo||(S.endInfo=extrasEnd(g));
    ovCard.innerHTML=`<p class="eyebrow">${L('本班次結束 · 抵達','Run complete · arrived at ','運行終了 · 到着 ')}${stName(STATIONS[STATIONS.length-1])} ${fmtClock(BASE_CLOCK+S.t)}</p>
      <div class="grade"><b>${g}</b><span>${Math.round(sc)} ${L('分','pts','点')}</span></div>${typeof challengeResultHTML==='function'?challengeResultHTML(sc):''}
      ${serviceSummary()}
      <div class="tbl"><table><thead><tr><th>${L('站名','Station','駅')}</th><th class="num">${L('停車誤差','Stop error','停止誤差')}</th><th>${L('停車評價','Stop','停止評価')}</th><th>${L('時刻','Time','時刻')}</th><th class="num">${L('得分','Points','得点')}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="pen"><span>${L('超速','Overspeed','速度超過')} <b>−${P.over}</b></span><span>${L('ATP 介入','ATP','ATP作動')} <b>−${P.atp}</b></span><span>${L('冒進號誌','Red signal','信号冒進')} <b>−${P.spad}</b></span><span>${L('緊急煞車','Emergency brake','非常ブレーキ')} <b>−${P.eb}</b></span><span>${L('加分（鳴笛・喚呼・舒適度）','Bonuses (horn, calls, comfort)','加点（警笛・喚呼・乗り心地）')} <b>+${S.bonus}</b></span>${P.side?`<span>${L('月台方向','Door side','開扉方向')} <b>−${P.side}</b></span>`:''}${S.pens.dep?`<span>${L('未等發車信號','Early departure','合図前の発車')} <b>−${S.pens.dep}</b></span>`:''}${S.pens.obs?`<span>${L('平交道事故','Crossing accident','踏切事故')} <b>−${S.pens.obs}</b></span>`:''}</div>${typeof driveEndHTML==='function'?driveEndHTML():''}
      <p>${L(`滿分約 ${max} 分（每站停車 100 + 準點 40），另有平交道鳴笛加分。`,`A perfect run is about ${max} points (100 for the stop + 40 for timing at each station), plus horn bonuses.`,`満点は約 ${max} 点（各駅 停止 100 ＋ 定時 40）、ほかに踏切警笛のボーナス。`)}</p>
      ${ROUTE.journey?tripContinuation():''}
      ${runBook.summary()}
      ${endExtrasHTML(info,g)}
      <div class="btnrow"><button class="btn big sharebig" id="ovShare" type="button">📣 ${L('分享・挑戰朋友','Share & challenge','シェアして挑戦')}</button><button class="btn door big" id="ovGo" type="button">${L('再開一班','Drive again','もう一度運転')}</button></div>
      ${supportHTML()}
      ${typeof sharePanelHTML==='function'?sharePanelHTML(g):''}
      <button class="btn" id="ovTitle" type="button">${homeLabel}</button>
      ${typeof adHTML==='function'?adHTML('end'):''}`;
    document.getElementById('ovGo').addEventListener('click',()=>startGame(false,S.incident?{mode:"regular",incident:S.incident.event,day:S.day}:jobText[S.job?.mode]?{mode:S.job.mode}:{}));
    document.getElementById('ovTitle').addEventListener('click',()=>location.assign(lobbyURL(LANG)));
    if($('watchRun'))$('watchRun').onclick=runBook.replay;
    window.zhushan?.arrive();
    bindEndExtras(g); paintStars(); if(typeof adFill==='function') setTimeout(adFill,400);
    if(typeof endFX==='function') endFX(g,Math.round(sc));
  }
  const b=document.getElementById('ovGo'); if(b) setTimeout(()=>{ try{b.focus({preventScroll:true});}catch(e){} },30);
}

/* ---------- controls ---------- */
const NOTCHES=[5,4,3,2,1,0,-1,-2,-3,-4,-5,-6,-7,-8,-9];
const leverEl=document.getElementById('lever');
NOTCHES.forEach(n=>{
  const b=document.createElement('button'); b.type='button';
  b.className='notch '+(n===-9?'eb':n>0?'p':n<0?'b':'n'); b.textContent=nLabel(n); b.dataset.n=n;
  b.setAttribute('aria-label',L('主控制器 ','Master controller ','マスコン ')+nLabel(n));
  b.addEventListener('click',()=>setNotch(n)); leverEl.appendChild(b);
});
function renderLever(){
  leverEl.querySelectorAll('.notch').forEach(b=>{ const n=+b.dataset.n; b.classList.toggle('on',n===S.notch); b.setAttribute('aria-pressed',n===S.notch); b.classList.toggle('forced', S.phase==='run' && n===S.eff && S.eff!==S.notch); });
}
const notchUp=()=>setNotch(S.notch===-9?-8:S.notch+1);
const notchDown=()=>setNotch(S.notch===-9?-9:Math.max(-8,S.notch-1));
document.getElementById('bUp').addEventListener('click',notchUp);
document.getElementById('bDown').addEventListener('click',notchDown);
document.getElementById('bDoor').addEventListener('click',()=>action());
document.getElementById('bEB').addEventListener('click',()=>setNotch(-9));
document.getElementById('bHorn').addEventListener('click',horn);
{ const bc=document.getElementById('bCall'); if(bc) bc.addEventListener('click',()=>{ if(S.express)zeroTrain.toggleFX(); else if(typeof driveCall==='function') driveCall(); }); }
document.getElementById('bPause').addEventListener('click',togglePause);
document.getElementById('bPause2').addEventListener('click',togglePause);
document.getElementById('bN').addEventListener('click',()=>setNotch(0));
document.getElementById('bHelp').addEventListener('click',openHelp);
const keyControls={w:'bUp',arrowup:'bUp',s:'bDown',arrowdown:'bDown',e:'bEB',n:'bN',' ':'bDoor',enter:'bDoor',h:'bHorn',c:'bCall'};
// Tab users can activate the focused control. A mouse click on a cab button
// must leave Space and Enter available as the door shortcut.
let cabKeyboardNav=false;
window.addEventListener('pointerdown',()=>{cabKeyboardNav=false;},true);
window.addEventListener('keyup',e=>{
  const control=keyControls[e.key.toLowerCase()];
  if(control) $(control).classList.remove('held');
});
window.addEventListener('blur',()=>document.querySelectorAll('.controls .held').forEach(b=>b.classList.remove('held')));
window.addEventListener('keydown',e=>{
  if($('photoModal')){
    if(e.key==='Escape'){ e.preventDefault(); $('pmClose').click(); }
    return;
  }
  if(e.metaKey||e.ctrlKey||e.altKey || loadingCab || S.viewingSunrise || document.querySelector('.lobby dialog[open]')) return;
  const k=e.key.toLowerCase();
  if(k==='tab')cabKeyboardNav=true;
  if(e.repeat&&['p','escape','?','f1'].includes(k)){e.preventDefault();return;}
  if(k==='?'||e.key==='F1'){ e.preventDefault(); if(curOv==='help') closeHelp(); else openHelp(); return; }
  if(curOv==='help'){ if(k==='escape'){ e.preventDefault(); closeHelp(); } return; }
  if(S.phase!=='run'){
    if(k==='enter' && curOv==='title' && document.activeElement===document.body){ e.preventDefault(); startGame(); }
    return;
  }
  if(S.coachHold && !S.paused){ if(k===' '||k==='enter'){ e.preventDefault(); if(!e.repeat) tutContinue(); } return; }
  if(k==='p'||k==='escape'){ e.preventDefault(); togglePause(); return; }
  if(S.paused) return;
  if(e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  if(cabKeyboardNav&&(k===' '||k==='enter')&&e.target.closest?.('button,a')){
    if(e.repeat)e.preventDefault();
    return;
  }
  if(k==='v' && !e.repeat){ e.preventDefault(); setPassenger(!S.passenger); return; }
  if(S.passenger && ['a','arrowleft','d','arrowright','f'].includes(k)){
    e.preventDefault(); selectSeat(k==='f'?0:k==='a'||k==='arrowleft'?-1:1); return;
  }
  if(S.tour){ if(k==='arrowleft'||k==='a'){ e.preventDefault(); tourLook(-1); } else if(k==='arrowright'||k==='d'){ e.preventDefault(); tourLook(1); } else if(k==='arrowup'||k==='w'||k==='arrowdown'||k==='s'){ e.preventDefault(); tourLook(0); } return; }
  if((k==='j'||k==='l') && S.job?.mode==='peak' && readyForDoors()){
    e.preventDefault(); if(!e.repeat) action(k==='j'?-1:1); return;
  }
  const control=keyControls[k];
  if(control && !e.repeat) $(control).classList.add('held');
  if(k==='arrowup'||k==='w'){ e.preventDefault(); if(!e.repeat) notchUp(); }
  else if(k==='arrowdown'||k==='s'){ e.preventDefault(); if(!e.repeat) notchDown(); }
  else if(k==='e'){ e.preventDefault(); setNotch(-9); }
  else if(k==='n'){ e.preventDefault(); setNotch(0); }
  else if(k===' '||k==='enter'){ e.preventDefault(); if(!e.repeat) action(); }
  else if(k==='h'){ e.preventDefault(); if(!e.repeat) horn(); }
  else if(k==='c'){ e.preventDefault(); if(!e.repeat) $('bCall').click(); }
});

/* ---------- route strip ---------- */
const routeEl=document.getElementById('route');
const stnEls=STATIONS.map((st,i)=>{ const d=document.createElement('div'); d.className='stn'; d.style.left=(st.pos/END*100)+'%'; d.title=stName(st); d.innerHTML='<i></i><span>'+stName(st)+'</span>'; routeEl.appendChild(d); return d; });

// 短站距或較長的外語站名會相撞。保留所有站點，優先顯示下一站及兩端站名。
function fitStopNames(){
  if(!document.body.classList.contains('playing')) return;
  const {left,width}=routeEl.getBoundingClientRect();
  const names=stnEls.map(d=>d.lastElementChild);
  const widths=names.map(n=>n.offsetWidth);
  const occupied=[];
  for(const i of new Set([S.next,0,names.length-1,...names.keys()])){
    const w=widths[i];
    if(!w) continue;
    const center=left+width*STATIONS[i].pos/END;
    const x=clamp(center-w/2,8,innerWidth-w-8);
    const fits=occupied.every(([a,b])=>x+w+5<=a||x>=b+5);
    names[i].style.visibility=fits?'visible':'hidden';
    names[i].style.left=(x+w/2-center)+'px';
    if(fits) occupied.push([x,x+w]);
  }
}
new ResizeObserver(fitStopNames).observe(routeEl);
if(document.fonts) document.fonts.addEventListener('loadingdone',fitStopNames);
