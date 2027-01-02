/* hud.js — 速度表與駕駛台儀表讀數 */
'use strict';

/* ---------- gauge ---------- */
const gcv=document.getElementById('gauge'), g=gcv.getContext('2d');
const gaugeMax=THSR?350:ROUTE.lineMax<=40?40:ROUTE.lineMax<=60?60:120;
const dialStart=Math.PI*.75, dialEnd=Math.PI*2.25;
const dialAngle=(v,max)=>dialStart+(dialEnd-dialStart)*clamp(v/max,0,1);
// Shared geometry for round speed and pressure gauges. A dark outline and
// a broad tip stay visible after the 3D cab has been scaled down on phones.
function drawInstrumentNeedle(c,x,y,angle,length,color,lightFace=false){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(length/100,length/100);
  c.lineJoin='round';c.lineWidth=2.6;
  c.strokeStyle=lightFace?'#fff6de':'#08141c';
  c.fillStyle=color;
  c.beginPath();c.moveTo(-21,-6);c.lineTo(88,-3.6);c.lineTo(100,0);
  c.lineTo(88,3.6);c.lineTo(-21,6);c.closePath();c.stroke();c.fill();
  c.fillStyle=lightFace?'#393834':'#dce5e7';
  c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.fill();
  c.fillStyle=lightFace?'#d6ccbc':'#172331';
  c.beginPath();c.arc(0,0,5.5,0,Math.PI*2);c.fill();
  c.restore();
}
// 共用的高速刻度留一段紅區，速度數字仍以實際 km/h 顯示。
function expressScale(limit){
  // Keep six to ten major divisions even on the final, seven-digit range.
  const major=[50,100,200,250,500,1000,2000,2500,5000,10000,20000,25000,50000,100000,200000,250000,500000]
    .find(tick=>limit/tick<9) || 1000000;
  return {major,max:(Math.floor(limit/major)+1)*major};
}

// 靜態錶面只需在尺寸或量程改變時重畫。
function paintDialFace(ctx,size,scale){
  const r=size/2, max=scale?.max??gaugeMax;
  const major=scale?.major??(THSR?50:max===40?5:10);
  const step=scale?major/5:max===40?1:5;
  const interval=scale?major:THSR?50:max===120?20:10;
  ctx.save();
  ctx.translate(r,r);
  ctx.scale(r/100,r/100);
  const rim=ctx.createLinearGradient(0,-100,0,100);
  ['#849398','#2f4049','#142029','#080d12','#576772'].forEach((c,i)=>rim.addColorStop(i/4,c));
  ctx.fillStyle=rim;ctx.beginPath();ctx.arc(0,0,100,0,7);ctx.fill();
  const dial=ctx.createRadialGradient(0,-27,4,0,0,97);
  dial.addColorStop(0,'#243540');dial.addColorStop(.88,'#0b141d');dial.addColorStop(1,'#05090c');
  ctx.fillStyle=dial;
  ctx.strokeStyle='#354653';
  ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(0,0,96,0,Math.PI*2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle='#465767'; ctx.lineWidth=4;
  ctx.beginPath(); ctx.arc(0,0,90,dialStart,dialEnd); ctx.stroke();
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.font='bold 11px Arial, sans-serif';
  for(let v=0;v<=max;v+=step){
    const angle=dialAngle(v,max), x=Math.cos(angle), y=Math.sin(angle), long=v%major===0;
    ctx.strokeStyle=long?'#f0f4f6':'#8ea4b4'; ctx.lineWidth=long?1.8:1;
    ctx.beginPath(); ctx.moveTo(x*86,y*86); ctx.lineTo(x*(long?75:81),y*(long?75:81)); ctx.stroke();
    if(v%interval===0){
      ctx.fillStyle='#d5dfe7'; ctx.fillText(scale?v/1000:v,x*61,y*61,34);
    }
  }
  if(scale)ctx.fillText('×1000',0,-27);
  ctx.fillStyle='#060e12';ctx.fillRect(-34,24,68,36);
  ctx.strokeStyle='#324550';ctx.strokeRect(-34,24,68,36);
  ctx.fillStyle='#aabcca'; ctx.font='11px Arial, sans-serif'; ctx.fillText('km/h',0,74);
  ctx.restore();
}
const dialFace=document.createElement('canvas');
let dialFaceMax;
function brakePressure(){return S.phase==='run'? Math.round(Math.max(0,-S.curF)/ROUTE.ebDecel*440) : 440;}
function drawGauge(lim){
  const width=gcv.clientWidth;
  if(!width) return;
  const size=Math.round(width*Math.min(2,window.devicePixelRatio||1));
  const scale=S.express?expressScale(lim):null, max=scale?.max??gaugeMax;
  if(dialFace.width!==size||dialFace.height!==size||dialFaceMax!==max){
    gcv.width=gcv.height=dialFace.width=dialFace.height=size;
    paintDialFace(dialFace.getContext('2d'),size,scale);
    dialFaceMax=max;
  }
  if(TRAIN.master&&!TRAIN.master.percent&&!S.express&&typeof paintTrtcGauge==='function'){
    paintTrtcGauge(g,size,TRAIN.key,Math.round(S.v*3.6),lim,S.atpOver||S.atpSig||S.spad||S.v*3.6>lim+1);
    return;
  }
  const kmh=S.v*3.6, a=dialAngle(kmh,max), limit=dialAngle(lim,max);
  const color=kmh>lim+1?'#ff765d':'#ffb23e';
  g.clearRect(0,0,size,size); g.drawImage(dialFace,0,0);
  g.save(); g.translate(size/2,size/2); g.scale(size/200,size/200);
  g.lineWidth=5;
  g.strokeStyle='#cf5042'; g.beginPath(); g.arc(0,0,90,limit,dialEnd); g.stroke();
  g.strokeStyle=color; g.beginPath(); g.arc(0,0,90,dialStart,a); g.stroke();
  g.fillStyle=color; g.textAlign='center'; g.textBaseline='middle';
  const speed=Math.round(kmh);
  g.font='bold '+(speed>=10000?21:speed>=1000?26:33)+'px "Share Tech Mono",monospace';
  g.fillText(speed,0,42,63);
  drawInstrumentNeedle(g,0,0,a,86,color);
  g.restore();
}

/* ---------- readouts ---------- */
const $=id=>document.getElementById(id);
const el={clock:$('clock'),score:$('score'),next:$('roNext'),nextEn:$('roNextEn'),nextLab:$('roNextLab'),dist:$('roDist'),distSub:$('roDistSub'),
  limit:$('roLimit'),limitSub:$('roLimitSub'),sig:$('roSig'),sigSub:$('roSigSub'),ahead:$('roAhead'),sched:$('roSched'),slack:$('roSlack'),
  err:$('roErr'),ptr:$('errPtr'),pred:$('predPtr'),door:$('pDoor'),atp:$('pAtp'),pn:$('pNotch'),acc:$('accFill'),done:$('routeDone'),mark:$('trainMark'),
  speed:$('roSpeed'),hSpd:$('hSpd'),hLim:$('hLim'),hDist:$('hDist'),hNext:$('hNext'),hNextLab:$('hNextLab'),hNotch:$('hNotch'),hEta:$('hEta'),hEtaLab:$('hEtaLab'),hSlack:$('hSlack'),hNL:$('hNL'),hNLv:$('hNLv'),hNLd:$('hNLd'),hErr:$('hErr'),hPred:$('hPred'),hErrBox:$('hErrBox'),hDistLab:$('hDistLab'),bDoor:$('bDoor'),bc:$('pBc'),grade:$('pGrade'),slip:$('pSlip')};
const SIGNAME={G:L('綠燈','Green','進行'),Y:L('黃燈','Yellow','注意'),R:L('紅燈','Red','停止')};
let lastHud=0, lastStop=-1, lastAhead='';
let gaugeVisible=true;
new ResizeObserver(([entry])=>{gaugeVisible=entry.contentRect.width>0;}).observe(gcv);
function hud(now){
  const lim=currentLimit();
  if(gaugeVisible)drawGauge(lim);
  if(now-lastHud<90) return; lastHud=now;
  if(typeof nextTick==='function') nextTick();
  if(S.express){if(S.phase==='run')zeroTrain.hud();return;}
  const note=traLimitNotice(lim);
  serviceHud(note);
  el.clock.textContent=fmtClock(BASE_CLOCK+S.t);
  const race=S.liveTrip?.race;
  if(race)liveRaceHud(race);
  else el.score.textContent=Math.round(S.score);
  const st=STATIONS[S.next];
  const dist=st ? st.pos-S.pos : 0;
  if(S.doors){ el.nextLab.textContent=L('停車中','Stopped at','停車中'); el.next.textContent=stName(st); el.nextEn.textContent=L('旅客上下車 · '+Math.ceil(S.dwell)+' 秒後關門','Boarding · doors close in '+Math.ceil(S.dwell)+' s','乗降中 · '+Math.ceil(S.dwell)+' 秒後にドア閉'); }
  else if(st){ el.nextLab.textContent=S.next===STATIONS.length-1?(ROUTE.continues?L('下一站（換手）','Next stop (crew change)','次は交代駅'):L('下一站（終點）','Next stop (terminus)','次は終点')):L('下一站','Next stop','次の駅'); el.next.textContent=stName(st); el.nextEn.textContent=LANG==='en'?st.name:st.en; }
  if(st){
    const txt = dist>=100 ? Math.round(dist)+' m' : dist>=-15 ? (dist>=0?'':'+')+Math.abs(dist).toFixed(1)+' m' : '—';
    el.dist.textContent=txt; el.dist.classList.toggle('warn',dist<0);
    el.distSub.textContent= dist<0 ? L('已超過停車位置','Past the stop mark','停止位置を超過') : dist<300 ? L('藍色「'+CARS()+'」停車位置標','Blue “'+CARS()+'” stop board','青い「'+CARS()+'」停止位置目標') : (STATIONS[S.next]&&STATIONS[S.next].plat==='I'?L('月台在右側（島式）','Platform on the right (island)','ホームは右側（島式）'):STATIONS[S.next]?.plat==='R'?platformName(STATIONS[S.next]):L('月台在左側','Platform on the left','ホームは左側'));
    el.hDist.textContent=txt;
    el.hDist.classList.toggle('warn',dist<0);
    el.hDistLab.textContent=dist < 0 ? L('超過停車點','Overshoot','行き過ぎ') : L('距停車點','To stop','停止位置');
    const err=-dist;
    if(dist<DIFF.gauge && dist>-30){ el.ptr.hidden=false; el.ptr.style.left=((clamp(err,-15,15)+15)/30*100)+'%'; el.err.textContent=fmtErr(err); el.err.classList.add('num'); }
    else { el.ptr.hidden=true; el.err.textContent=DIFF.gauge<80?L('最後 20 m 顯示','shown in the last 20 m','残り 20 m で表示'):L('接近時顯示','shown near the mark','接近時に表示'); el.err.classList.remove('num'); }
    // 新手模式：預計停車位置（綠色三角形）與煞車提示
    const pe = (DIFF.guide && !S.doors && S.v>0.3 && S.acc<-0.05) ? S.pos + S.v*S.v/(2*-S.acc) - st.pos : null;
    if(pe!=null && dist<300){ el.pred.hidden=false; el.pred.style.left=((clamp(pe,-15,15)+15)/30*100)+'%';
      if(dist>=80) el.distSub.textContent=L('預計停在 ','Predicted stop ','停止予測 ')+fmtErr(pe); }
    else el.pred.hidden=true;
    el.sched.textContent=fmtClock(BASE_CLOCK+(race?.target??st.arr));
    const slack=(race?.target??st.arr)-S.t;
    el.slack.textContent= slack>=0 ? L('尚有 ','Time left ','残り ')+fmtDur(slack) : L('已延誤 ','Late by ','遅れ ')+fmtDur(slack);
    el.slack.classList.toggle('warn',slack<0);
  }
  el.limit.textContent=lim; el.hLim.textContent=lim;
  let sub=CAB_SIGNAL?PROTECTION+' · km/h':'km/h'; const p=S.pos;
  if(TRA_LINE){
    if(note)sub=note;
    el.limitSub.classList.toggle('counting',!!note);
  }else if(!CAB_SIGNAL)for(const z of activeLimits()) if(p>=z.e && inSpeedZone(z,p) && z.v===lim){ sub=L('尾端通過還需 ','Rear clears in ','最後尾通過まで ')+Math.ceil(limitEnd(z)-p)+' m'; }
  if(S.yellowUntil>0 && p<S.yellowUntil && lim===45) sub=L('黃燈注意運轉','Yellow: caution','注意運転');
  el.limitSub.textContent=sub;
  el.limit.classList.toggle('warn',S.v*3.6>lim+1);
  const dSig=S.sig.pos-p;
  if(CAB_SIGNAL){
    el.sig.className='lamp '+(S.doors?'Y':'G');
    el.sig.lastChild.textContent=S.doors?L('開門','Open','開扉'):L('關妥','Closed','閉扉');
    el.sigSub.textContent=S.doors?L('動力鎖定','Power locked','力行不可'):L('動力允許','Power enabled','力行可');
  }else if(usesDispatchLamp() && !S.practice && !S.depPen && p<STATIONS[S.next-1].pos+18){
    el.sig.className='lamp'+(dispatchLit()?' G':'');
    el.sig.lastChild.textContent=L('開車燈','Dispatch','発車灯');
    el.sigSub.textContent=dispatchLit()?L('亮燈，可發車','Clear to depart','点灯・発車可'):L('等待亮燈','Wait for light','点灯待ち');
  }else if(S.sig.aspect){
    const n=S.sig.number;
    el.sig.className='lamp '+S.sig.aspect;
    el.sig.lastChild.textContent=SIGNAME[S.sig.aspect];
    el.sigSub.textContent=S.spad?L('等待出清','Block occupied','開通待ち'):L('閉塞 '+n,'Block '+n,'第'+n+'閉塞')+' · '+Math.ceil(dSig)+' m';
  }else{
    el.sig.className='lamp';
    el.sig.lastChild.textContent='—';
    el.sigSub.textContent=BLOCKS.length?L('已通過','Passed','通過済み'):L('前方無號誌','No signal ahead','前方に信号なし');
  }
  const items=[];
  if(TRA_LINE || JP_WAYSIDE || CAB_SIGNAL){
    const changes=new Set();
    for(const z of activeLimits()){
      if(z.s>p && z.s-p<900)changes.add(z.s);
      const clear=limitEnd(z);
      if(clear>p && clear-p<900 && clear<END)changes.add(clear);
    }
    for(const at of changes){
      const next=currentLimit(at);
      if(next===currentLimit(at-.01) || (TRA_LINE && next>lim && traWarningActive()))continue;
      items.push([at-p,L('限速 ','Limit ','制限 ')+next]);
    }
  }else for(const z of activeLimits()){
    const d=z.s-p;
    if(d>0 && d<900)items.push([d,L('限速 ','Limit ','制限 ')+z.v]);
  }
  if(dSig>0 && dSig<900) items.push([dSig,L('號誌 ','Signal ','信号 ')+SIGNAME[S.sig.aspect]]);
  CROSSINGS.forEach(c=>{ const d=c-p; if(d>0 && d<700) items.push([d,L('平交道','Level crossing','踏切')]); const dw=WHISTLES[CROSSINGS.indexOf(c)]-p; if(dw>0&&dw<500) items.push([dw,L('鳴笛標','Whistle board','汽笛標識')]); });
  GRADES.forEach((G,k)=>{
    const d=G.s-p;
    if(!k||d<=0||d>=900)return;
    const g=Math.round(G.g*10)/10;
    if(Math.round(GRADES[k-1].g*10)/10===g)return;
    items.push([d,g>0?L('上坡 ','Up ','上り ')+g+'‰':g<0?L('下坡 ','Down ','下り ')+(-g)+'‰':L('坡度變水平','Level track','平坦')]);
  });
  items.sort((a,b)=>a[0]-b[0]);
  const upcoming = items.length ? items.slice(0,2).map(([d,t])=>'<div>'+t+' · <span>'+Math.round(d)+' m</span></div>').join('') : '<div>'+L('線路淨空','Line clear','前方異常なし')+'</div>';
  if(lastAhead!==upcoming){el.ahead.innerHTML=upcoming;lastAhead=upcoming;}
  el.door.textContent=L('車門 ','Doors ','ドア ')+(S.doors?L('開','open','開'):L('關','closed','閉')); el.door.classList.toggle('on',S.doors);
  const atp=S.atpOver||S.atpSig||S.spad; el.atp.textContent=PROTECTION+(atp?L(' 介入',' active','作動'):L(' 正常',' normal','正常')); el.atp.classList.toggle('alert',atp);
  const bc=brakePressure(); el.bc.textContent='BC '+bc+' kPa'; el.bc.classList.toggle('on',bc>20);
  const gr=Math.round(gradeAt(p)*10)/10; el.grade.textContent=L('坡度 ','Grade ','勾配 ')+(gr>0?'+':'')+gr+'‰'+(['alishan','pingxi'].includes(ROUTE.key)?L(' · 海拔 ',' · alt. ',' · 標高 ')+altitude(p).toLocaleString()+' m':''); el.grade.classList.toggle('on',gr!==0);
  el.slip.hidden=!S.slip; el.slip.classList.toggle('alert',!!S.slip);
  el.pn.textContent=L('主控制器 ','Controller ','マスコン ')+nLabel(S.notch)+(S.eff!==S.notch && S.phase==='run' ? L('（實際 ',' (actual ','（実際 ')+nLabel(S.eff)+L('）',')','）'):'');
  const acc=clamp(S.acc,-TRAIN.eb,TRAIN.acc);
  if(acc>=0){ el.acc.style.left='60%'; el.acc.style.width=(acc/TRAIN.acc*40)+'%'; el.acc.style.background='var(--power)'; }
  else { el.acc.style.width=(-acc/TRAIN.eb*60)+'%'; el.acc.style.left=(60+acc/TRAIN.eb*60)+'%'; el.acc.style.background='var(--brake)'; }
  const frac=clamp(S.pos/END,0,1);
  el.done.style.width=(frac*100)+'%'; el.mark.style.left=(frac*100)+'%';
  stnEls.forEach((d,i)=>{ d.classList.toggle('done', i<S.next || (i===S.next && S.doors) || S.phase==='end'); d.classList.toggle('next', i===S.next && !S.doors && S.phase==='run'); });
  if(lastStop!==S.next){ fitStopNames(); lastStop=S.next; }
  for (const value of [el.hSpd, el.speed]) {
    value.textContent=Math.round(S.v*3.6);
    value.classList.toggle('warn',S.v*3.6>lim+1);
  }
  // 下一個（比現在低的）速限與距離
  let nl=activeLimits().filter(Lm=>Lm.s>p && Lm.s-p<1200 && Lm.v<lim).sort((a,b)=>a.s-b.s)[0];
  if(S.sig.aspect==='Y' && dSig<1200 && lim>45 && (!nl || S.sig.pos<nl.s)) nl={s:S.sig.pos,v:45};
  el.hNL.hidden=!nl; if(nl){ el.hNLv.textContent=nl.v; el.hNLd.textContent=Math.round(nl.s-p)+' m'; }
  // 手機版畫面上的小儀表：下一站、檔位、停車誤差
  if(st){ el.hEta.textContent=fmtClock(BASE_CLOCK+(race?.target??st.arr)).slice(0,5); el.hEtaLab.textContent=L('預定到達','Due','到着予定'); const sl=(race?.target??st.arr)-S.t;
    el.hSlack.textContent= sl>=0 ? L('尚有 ','in ','あと ')+fmtDur(sl) : L('延誤 ','late ','遅れ ')+fmtDur(sl); el.hSlack.classList.toggle('warn',sl<0); }
  if(st){ el.hNext.textContent=stName(st); el.hNextLab.textContent=S.doors?L('停車中','Stopped','停車中'):L('下一站','Next','次駅'); }
  el.hNotch.textContent=nLabel(S.eff); el.hNotch.className='hud-notch '+(S.eff>0?'p':S.eff<0?(S.eff===-9?'e':'b'):'n');
  el.hErr.hidden=el.ptr.hidden; el.hErr.style.left=el.ptr.style.left; el.hPred.hidden=el.pred.hidden; el.hPred.style.left=el.pred.style.left;
  const canOpen=!!st && readyForDoors();
  const waiting=!S.depOK && !S.doors && S.v<.01 && !ROUTE.mrt && !S.tour;
  const platform=st ? platformName(st) : '';
  el.hErrBox.classList.toggle('on',!S.doors && !canOpen && (!el.ptr.hidden || !el.pred.hidden));
  // Small screens hide the desktop signal card. Use the space beside the ETA
  // until the station stopping gauge takes over.
  const aspect=dispatchLit()?'G':(dSig<900 && (!st || st.pos>p+dSig))?S.sig.aspect:null;
  const signalInfo=S.spad?L('等待出清','Occupied','開通待ち'):dispatchLit()?L('開車燈亮','Lamp lit','合図灯点灯'):aspect?SIGNAME[aspect]+' '+Math.ceil(dSig)+' m':platform;
  el.hErrBox.toggleAttribute('data-wait',waiting || canOpen);
  el.hErrBox.dataset.aspect=(!S.doors && !waiting && !canOpen && aspect)||'';
  el.hErrBox.dataset.info=S.doors ? L('上下車中','Boarding','乗降中') :
    waiting ? (usesDispatchLamp()?L('等開車燈','Wait for lamp','点灯待ち'):L('等發車信號','Wait for signal','合図待ち')) :
    canOpen ? L('可開門','Open doors','開扉可') : signalInfo;
  el.bDoor.classList.toggle('ready',canOpen);
  el.bDoor.classList.toggle('boarding',S.doors);
  el.bDoor.firstChild.textContent = S.doors ? L('關門倒數 ','Closing in ','閉扉まで ')+Math.ceil(S.dwell)+' s' : L('開門','Doors','ドア開');
  if(S.doors){
    el.hEtaLab.textContent=L('關門倒數','Closing','閉扉まで');
    el.hEta.textContent=Math.ceil(S.dwell)+' s';
    el.hSlack.textContent=platformRight(st) ? L('右側月台','Right side','右ホーム') : L('左側月台','Left side','左ホーム');
    el.hSlack.classList.remove('warn');
  }
  renderLever();
}

