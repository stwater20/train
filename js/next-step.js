/* next-step.js — 下一步：開車時永遠只有一顆黃色按鈕，寫著現在該做什麼、為什麼，點下去就會做。
   黃色代表輪到你動手；深色代表照這樣等著就好。對應的把手或按鈕會同時圈起來，用鍵盤的人也知道要按哪裡。
   新手難度預設開啟，專業難度預設關閉，可在「設定」改。教學、觀光、零號列車與回放不顯示。 */
'use strict';

let nextPref=load('cabNext',null); // null：跟著難度走
const nextOn=()=>nextPref??DIFF.guide;
const nextUsable=()=>S.phase==='run' && nextOn() && !S.tut && !S.tour && !S.express && !S.replay && !!S.job;

const NX_ICONS={
  power:'<path d="M12 19V5M5.500 11.500 12 5l6.500 6.500"/>',
  brake:'<path d="M12 5v14M5.500 12.500 12 19l6.500-6.500"/>',
  coast:'<path d="M7 18V6l10 12V6"/>',
  door:'<path d="M4 4h16v16H4zM12 4v16M9.500 11v3M14.500 11v3"/>',
  horn:'<path d="M4 10v4h3l7 4V6l-7 4zM17.500 9a4.500 4.500 0 0 1 0 6"/>',
  call:'<path d="M4 11h11a2 2 0 0 1 0 4M4 11v8h8a3 3 0 0 0 3-3v-1M8 11V8a2 2 0 0 1 4 0l9 .5"/>',
  eb:'<path d="M12 4v10M12 18.500v.5"/>',
  wait:'<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>',
  hold:'<path d="m5.500 12.500 4.500 4.500 8.500-10"/>',
};
const NX_KEYS={power:'W',brake:'S',ease:'W',coast:'N',door:LANG==='zh'?'空白鍵':'Space',horn:'H',call:'C',eb:'E'};
const NX_CONTROLS={power:'bUp',brake:'bDown',ease:'bUp',coast:'bN',door:'bDoor',horn:'bHorn',call:'bCall',eb:'bEB'};

/* ---------- 判斷 ---------- */
let nxMode='cruise'; // cruise 巡航｜power 加速｜brake 減速｜drag 下坡帶煞車
const nxDist=d=>d>=1000?(d/1000).toFixed(1)+' km':d>=100?Math.round(d/10)*10+' m':Math.max(0,Math.round(d))+' m';
// Share the approach cue with the high-speed practice display. The display
// must not call nextAdvice() itself, as that changes the driver's aid state.
const nxServiceDecel=b1=>Math.min(.5,b1*4);
const nxBrakeLag=()=>S.eff<0?.25:1.1;
const nxBrakeStart=.9;

/* 前方要停或要減速的地方。d 是剩餘距離（公尺），v 是到那裡時的車速（公尺／秒）。 */
function nxTargets(){
  const p=S.pos, st=STATIONS[S.next], sg=S.sig, lim=currentLimit(), hold=S.incident, out=[];
  if(st) out.push({why:'stop',d:st.pos-p,v:0});
  for(const z of activeLimits()) if(z.s>p && z.v<lim) out.push({why:'limit',d:z.s-p-6,at:z.s-p,v:z.v/3.6-.3,kmh:z.v});
  if(sg.aspect==='R' && sg.pos>p) out.push({why:'red',d:sg.pos-p-30,at:sg.pos-p,v:0});
  if(sg.aspect==='Y' && sg.pos>p && lim>45) out.push({why:'yellow',d:sg.pos-p-15,at:sg.pos-p,v:45/3.6-.5,kmh:45});
  if(hold?.event===2 && !hold.done && !hold.failed && !hold.until) out.push({why:'hold',d:(hold.start+hold.end)/2-p,v:0});
  return out;
}
function nxWhy(t){
  const d=nxDist(t.at??t.d), st=stName(STATIONS[S.next]||STATIONS.at(-1));
  if(t.why==='stop') return t.d<60?L('對準停車標，慢慢停','Ease up to the stop board','停止位置に合わせてゆっくり'):L(`${st}還有 ${d}`,`${st} in ${d}`,`${st}まで ${d}`);
  if(t.why==='limit') return L(`前方 ${d} 限速 ${t.kmh}`,`Limit ${t.kmh} in ${d}`,`${d} 先 制限 ${t.kmh}`);
  if(t.why==='yellow') return L(`黃燈，${d} 內減到 45`,`Yellow signal, 45 km/h in ${d}`,`注意信号、${d} で 45 km/h へ`);
  if(t.why==='red') return L('紅燈，停在號誌前','Red signal, stop before it','停止信号、手前で停車');
  if(t.why==='hold') return L('在指定區間停下來','Stop inside the holding zone','指定区間内で停車');
  return L(`超速了，這裡限速 ${currentLimit()}`,`Too fast, the limit is ${currentLimit()}`,`速度超過、制限 ${currentLimit()}`);
}
const nxQuiet=(i,t,s)=>({k:'quiet',i,t,s});

/* 回傳現在該做的一件事：k 動作、n 目標檔位、t 主文字、s 原因 */
function nextAdvice(){
  const v=S.v, kmh=v*3.6, lim=currentLimit(), st=STATIONS[S.next], d=st?st.pos-S.pos:1e9, obs=S.obs?.state, held=S.incident;
  if(S.doors) return nxQuiet('door',L('旅客上下車','Boarding','乗降中'),L(Math.ceil(S.dwell)+' 秒後關門','Doors close in '+Math.ceil(S.dwell)+' s',Math.ceil(S.dwell)+' 秒後にドア閉'));
  if(obs==='active' && v>.01){
    const why=L('平交道上有車！','A car is on the crossing!','踏切に車が！');
    return S.notch===-9?nxQuiet('hold',L('保持緊急煞車','Hold the emergency brake','非常ブレーキを保持'),why):{k:'eb',n:-9,t:L('緊急煞車','Emergency brake','非常ブレーキ'),s:why};
  }
  if(obs==='active' || obs==='stopped') return nxQuiet('wait',L('先別動','Stay put','そのまま待機'),L('等平交道淨空','Waiting for the crossing to clear','踏切の支障解除待ち'));
  if(S.spad || (S.sig.aspect==='R' && v<.01 && S.sig.pos-S.pos<60)) return nxQuiet('wait',L('等號誌開放','Wait for the signal','信号の開通待ち'),L('前車還沒離開','The train ahead has not cleared','先行列車がまだいます'));
  if((S.atpOver || S.atpSig) && S.notch<=0) return nxQuiet('wait',L('正在自動煞車','Braking for you','自動ブレーキ中'),L('降到限速以下就會放開','It releases below the limit','制限速度以下で解除'));
  if(held && held.until && !held.done && v<.01 && !readyForDoors()) return nxQuiet('wait',L('等行控放行','Wait for dispatch','指令の許可待ち'),L('還有 ','','あと ')+Math.max(0,Math.ceil(held.until-S.t))+L(' 秒',' s left',' 秒'));

  // 煞車時按坡度換算實際減速度；尚未煞車時多留一秒的反應距離。
  const control=TRAIN.master, maxPower=control?control.power.length-1:5, maxBrake=control?.brake||8;
  const slope=9.81*trainGrade(S.pos)/1000, b1=brakingAt(TRAIN,1,rainLevel()), full=nxServiceDecel(b1);
  const lag=nxBrakeLag(), targets=nxTargets();
  let need=null;
  for(const t of targets) if(v>t.v){
    let a=(v*v-t.v*t.v)/(2*Math.max(.4,t.d-v*lag));
    if(t.v) a=Math.min(a,.3+(v-t.v)*.4); // 只快一點點，輕輕帶就好
    if(!need || a>need.a) need={...t,a};
  }
  if(kmh>lim+.6 && (!need || need.a<.3)) need={why:'over',a:Math.max(.3,b1*2),v:lim/3.6-.4,d:0};
  // 最後幾公尺一定煞到停。還遠的時候煞太多，就先放開滑行，等需要的減速度回升再煞。
  const coastDown=Math.max(0,slope+resistanceAt(v)); // 上坡放開動力就會自己慢下來
  const final=need && need.v===0 && need.d<Math.max(6,v*4) && v>.01;
  const braking=need && (final || (need.a>=full*nxBrakeStart && need.a>coastDown) || (need.why==='over' && S.notch<=0) || (nxMode==='brake' && need.a>Math.max(full*.55,coastDown) && v>.01));

  // 目標車速：不超過限速，也不超過前方目標還能從容煞住的速度。
  const vlim=lim/3.6-Math.min(.6,.15+lim*.009);
  let vc=vlim;
  for(const t of targets) vc=Math.min(vc,Math.sqrt(t.v*t.v+2*full*.55*Math.max(0,t.d-v*1.5)));
  // 加速時要替玩家留反應時間：看一下再過幾秒會多快，前方要減速時看遠一點。
  const gain=S.notch>0?Math.max(0,tractionAt(TRAIN,v)*(control?.power[S.notch]??S.notch/5)-slope-resistanceAt(v)):0, soon=v+gain*(vc<vlim-.3?2.5:.8);
  // 還踩著動力又快要夠快時，先收動力，喚呼和鳴笛等一下再做。
  const letGo=S.notch>0 && (v>vc+.15 || (nxMode==='power' && soon>=vc-.35));

  if(S.cue && !letGo && !(braking && need.a>full*.6)) return {k:'call',t:callText(S.cue.c),s:L('指差喚呼','Point and call','指差喚呼')+' +'+S.cue.c.pts};
  if(st && readyForDoors() && d<=5){ nxMode='cruise'; return {k:'door',t:L('開門','Open the doors','ドアを開ける'),s:Math.abs(d)<=1?L('停得很準！','Right on the mark!','ぴったり停車！'):L('差 ','Off by ','誤差 ')+Math.abs(d).toFixed(1)+' m'}; }
  if(!S.depOK && v<1) return nxQuiet('wait',usesDispatchLamp()?L('等開車燈亮','Wait for the lamp','合図灯を待つ'):TRA_LINE?L('等車長吹哨','Wait for the whistle','笛を待つ'):L('等發車信號','Wait for the signal','合図を待つ'),L('還不能出發','Not clear to depart yet','まだ発車できません'));
  if(!S.practice && !letGo && !(braking && need.a>full*1.4)){
    const i=CROSSINGS.findIndex((c,k)=>S.pos>=WHISTLES[k]-10 && S.pos<c-3 && !S.crossDone[k] && S.hornPos<WHISTLES[k]-50);
    if(i>=0) return {k:'horn',t:L('鳴笛','Sound the horn','警笛を鳴らす'),s:L('平交道還有 ','Crossing in ','踏切まで ')+nxDist(CROSSINGS[i]-S.pos)};
  }

  if(braking){
    nxMode='brake';
    const s=nxWhy(need), have=-S.notch*b1+slope;
    const n=clamp(Math.round((need.a*1.06-slope)/b1),final?2:1,Math.min(7,maxBrake));
    if(S.notch<0 && S.notch>-9 && (n===-S.notch || (have>need.a*.84 && have<need.a*1.4) || (final && need.d<1.5)))
      return nxQuiet('hold',L('保持 '+nLabel(S.notch),'Hold '+nLabel(S.notch),nLabel(S.notch)+' を保持'),s);
    return -n>S.notch && S.notch<0 ? {k:'ease',n:-n,t:L('放鬆到 '+nLabel(-n),'Ease to '+nLabel(-n),nLabel(-n)+' へ緩める'),s}
      : {k:'brake',n:-n,t:L('煞車拉到 '+nLabel(-n),'Brake to '+nLabel(-n),'ブレーキ '+nLabel(-n)),s};
  }
  if(nxMode==='brake') nxMode='cruise';

  // climb 是撐住速度要的動力檔（陡坡才需要），fall 是下坡滑行時每秒增加的車速。
  const drag=resistanceAt(Math.max(v,1)), fall=-slope-drag;
  const ratio=slope>.2?slope/tractionAt(TRAIN,v):0;
  const climb=control?metroControls.position(ratio,control):5*ratio;
  const keep=clamp(Math.round(climb-.1),0,maxPower-1);
  const near=nxNext(targets);

  if(v<vc*(keep?.8:.86) && vc-soon>.5) nxMode='power';
  else if(nxMode==='power' && soon>=vc-.35) nxMode='cruise';
  if(nxMode==='power'){
    const slow=vc<4 && lim>18, n=slow?clamp(Math.ceil(climb+.4),1,maxPower):clamp(Math.ceil(climb+.6),4,maxPower);
    const s=slow&&d<60?L(`離停車標還有 ${nxDist(d)}`,`${nxDist(d)} to the stop board`,`停止位置まで ${nxDist(d)}`):L(`加速到 ${Math.round(vc*3.6)} km/h`,`Up to ${Math.round(vc*3.6)} km/h`,`${Math.round(vc*3.6)} km/h まで加速`);
    if(S.notch>=(slow||climb?n:n-1)) return nxQuiet('power',L('加速中','Accelerating','加速中'),s);
    return {k:'power',n,t:L('動力推到 '+nLabel(n),'Power to '+nLabel(n),'力行 '+nLabel(n)),s};
  }
  if(fall>.035){ // 下坡：接近限速時輕輕帶住，慢下來再放開
    const n=clamp(Math.ceil(fall/b1+.2),1,Math.min(6,maxBrake));
    if(v>=vlim-.25 && S.notch>-n){ nxMode='drag'; return {k:'brake',n:-n,t:L('煞車拉到 '+nLabel(-n),'Brake to '+nLabel(-n),'ブレーキ '+nLabel(-n)),s:L('下坡會越來越快','The downhill keeps adding speed','下り坂で加速します')}; }
    if(nxMode==='drag' && S.notch<0 && v>vc*.9) return nxQuiet('hold',L('保持 '+nLabel(S.notch),'Hold '+nLabel(S.notch),nLabel(S.notch)+' を保持'),L('下坡，帶著煞車走','Holding speed downhill','下り坂の抑速'));
  }
  if(nxMode==='drag') nxMode='cruise';
  if(v<=.3){
    const n=clamp(Math.ceil(climb+.4),1,maxPower);
    return {k:'power',n,t:L('動力推到 '+nLabel(n),'Power to '+nLabel(n),'力行 '+nLabel(n)),s:L(`離停車標還有 ${nxDist(d)}`,`${nxDist(d)} to the stop board`,`停止位置まで ${nxDist(d)}`)};
  }
  if(keep){
    const s=L('上坡，撐住速度','Hold speed uphill','上り坂で速度を維持');
    const fast=v>vc+.15, early=vc<vlim-.3; // early：前方要減速，先放開動力讓坡度幫忙
    if(S.notch===keep && !fast) return nxQuiet('hold',L('保持 '+nLabel(keep),'Hold '+nLabel(keep),nLabel(keep)+' を保持'),s);
    const back=fast&&early?0:S.notch===keep?keep-1:keep;
    if(S.notch===0 && fast) return nxQuiet('hold',L('滑行中','Coasting','惰行中'),near);
    return S.notch>back?{k:'coast',n:back,t:back?L('收到 '+nLabel(back),'Back to '+nLabel(back),nLabel(back)+' へ戻す'):L('回 N 檔','Back to N','N へ戻す'),s:fast&&early?near:fast?L('速度夠了','Fast enough','十分な速度です'):s}:{k:'power',n:keep,t:L('動力推到 '+nLabel(keep),'Power to '+nLabel(keep),'力行 '+nLabel(keep)),s};
  }
  if(S.notch!==0) return {k:'coast',n:0,t:L('回 N 檔滑行','Coast in N','N で惰行'),s:S.notch>0?L('速度夠了','Fast enough','十分な速度です'):L('放開煞車','Release the brake','ブレーキを緩める')};
  return nxQuiet('hold',L('滑行中','Coasting','惰行中'),near);
}
/* 沒事做的時候，告訴玩家接下來會遇到什麼 */
function nxNext(targets){
  const t=targets.filter(x=>x.d>0).sort((a,b)=>a.d-b.d)[0];
  return t?nxWhy(t.why==='stop'?{...t,d:Math.max(60,t.d)}:t):L('前方淨空','Line clear','前方異常なし');
}

/* ---------- 畫面 ---------- */
const nxEl=document.createElement('div');
nxEl.className='nx'; nxEl.id='nextStep'; nxEl.hidden=true;
nxEl.innerHTML=`<p class="nx-intro" hidden><span>${L('照著黃色按鈕做，就能開到下一站。','Follow the yellow button to reach the next station.','黄色いボタンのとおりに進めば、次の駅に着きます。')}</span><button type="button">${L('看完整教學','Full tutorial','チュートリアル')}</button></p>
  <button type="button" class="nx-go"><i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"></svg></i><span><b></b><small></small></span><kbd></kbd></button>`;
document.querySelector('.stage').appendChild(nxEl);
const nxGo=nxEl.querySelector('.nx-go'), nxIntro=nxEl.querySelector('.nx-intro');
const nxPart={icon:nxGo.querySelector('svg'),t:nxGo.querySelector('b'),s:nxGo.querySelector('small'),key:nxGo.querySelector('kbd')};
let nxNow=null, nxMarked=[];
const nxText=(el,text)=>{ if(el.textContent!==text) el.textContent=text; };

function nxMark(a){
  const quiet=a.k==='quiet';
  const list=quiet?[]:[document.getElementById(NX_CONTROLS[a.k]),a.n!=null&&leverEl.querySelector(`[data-n="${a.n}"]`)].filter(Boolean);
  if(list.length===nxMarked.length && list.every((e,i)=>e===nxMarked[i])) return;
  nxMarked.forEach(e=>e.classList.remove('nx-hi'));
  list.forEach(e=>e.classList.add('nx-hi'));
  nxMarked=list;
}
function nextTick(){
  const show=nextUsable();
  if(nxEl.hidden===show){ nxEl.hidden=!show; document.body.classList.toggle('nx-on',show); }
  if(!show){ if(nxNow){ nxNow=null; nxMark({k:'quiet'}); document.body.classList.remove('nx-call'); } nxMode='cruise'; return; }
  if(S.paused) return;
  const a=nextAdvice(), quiet=a.k==='quiet', icon=quiet?a.i:a.k==='ease'?'power':a.k;
  if(!nxNow || nxNow.k!==a.k || nxNow.icon!==icon){
    nxEl.dataset.k=a.k; nxPart.icon.innerHTML=NX_ICONS[icon];
    nxGo.setAttribute('aria-disabled',quiet);
    nxText(nxPart.key,NX_KEYS[a.k]||''); nxPart.key.hidden=quiet;
    document.body.classList.toggle('nx-call',a.k==='call');
  }
  nxText(nxPart.t,a.t); nxText(nxPart.s,a.s);
  nxNow={...a,icon}; nxMark(a);
  if(nxIntro.hidden===!!S.first) nxIntro.hidden=!S.first;
  if(S.first && S.doors){ S.first=false; tutMarkDone(); }
}
function nextDo(){
  const a=nxNow; if(!a || S.paused || S.phase!=='run' || a.k==='quiet') return;
  if(a.k==='door') action();
  else if(a.k==='horn') horn();
  else if(a.k==='call') driveCall();
  else setNotch(a.n);
  nextTick();
}
nxGo.addEventListener('click',e=>{ nextDo(); e.currentTarget.blur(); });
nxIntro.querySelector('button').addEventListener('click',()=>{ S.first=false; startTutorial(); });

/* 「設定」裡的選項 */
function nextPickHTML(){
  return `<div class="pickrow"><span class="lab">${L('駕駛提示','Driving help','運転サポート')}</span><div class="toggles"><label class="toggle"><input type="checkbox" id="nextTog"${nextOn()?' checked':''}> ${L('顯示「下一步」按鈕','Show the next-step button','「次の操作」ボタンを表示')}</label></div></div>`;
}
function bindNextPick(){
  const t=document.getElementById('nextTog'); if(t) t.onchange=()=>{ nextPref=t.checked; save('cabNext',nextPref); };
}
