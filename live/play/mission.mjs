// Use the same items, reach and collisions for the stationary practice coach.
// A practice player has no socket and can never score on a public journey.
import { createShift, advanceShift, actShift } from './shift.mjs?v=2027010105';
import {carNumber,seatNumber} from './walk.mjs';
import {tagReach} from './party.mjs';

const $=id=>document.getElementById(id);
const label=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
const names={bento:'便當',case:'行李箱',extinguisher:'滅火器'};
const keys={x:'mainAction',z:'dropHeld',p:'pushCart',l:'lockCart',c:'brace',b:'emergency',j:'shove',q:'passHeld'};
const modes={rush:'末班車大作戰',versus:'便當爭奪戰',survival:'車廂生存戰',hide:'列車捉迷藏'};
const team=n=>n===0?'橘隊':'藍隊';
const clock=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
const seconds=ms=>Math.max(0,Math.ceil(ms/1000));
const paths={
  star:'M12 2l3.1 6.4 7 1-5 4.9 1.1 7L12 18l-6.2 3.3 1.1-7-5-4.9 7-1Z',
  heart:'M12 21 3.9 13A6 6 0 0 1 12 4.6 6 6 0 0 1 20.1 13Z',
  turn:'M8 4 3 9l5 5M3 9h12a6 6 0 0 1 0 12h-3',
  take:'M3 9h18v9q0 2-2 2H5q-2 0-2-2ZM3 13h18M10 13v3h4v-3M6 3l12 3M7 6l11-4',
  deliver:'M13 4h8v8m0-8L11 14M10 5H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-4',
  brace:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6',
  throw:'M2 10 22 2l-8 20-4-8-8-4ZM10 14 22 2',
  pass:'M3 7h17l-4-4m4 4-4 4m5 6H4l4-4m-4 4 4 4',
  drop:'M12 3v12l-5-5m5 5 5-5M3 16v5h18v-5',
  spray:'M5 8h6v13H5ZM8 8V4h4M15 4l5-2m-5 5h6m-6 3 5 2',
  tag:'M9 11V5a1.5 1.5 0 0 0-3 0v10M9 6V3a1.5 1.5 0 0 1 3 0v8m0-6a1.5 1.5 0 0 1 3 0v6m0-4a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-12 5l-4-6q-1-3 2-2l2 2',
  report:'M6 3h12v7a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-4 0h8',
  more:'M5 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0m8 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m8 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
};
// Icon paths and markup are local constants. All text from the room is inserted as text.
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg>';
function actionLabel(id,name,caption){
  const el=$(id);
  if(el.dataset.icon!==name){
    el.dataset.icon=name;
    el.innerHTML=icon(name)+'<span></span>';
  }
  if(el.lastChild.textContent!==caption)el.lastChild.textContent=caption;
}
function badges(id,kind,n){
  const el=$(id);
  if(el.dataset.kind!==kind){el.innerHTML=icon(kind).repeat(3);el.dataset.kind=kind;}
  el.setAttribute('aria-label',kind==='star'?n+' 星':'剩餘 '+n+' 顆心');
  for(let i=0;i<3;i++)el.children[i].classList.toggle('lit',i<n);
}
function setupHud(){
  $('ticket').insertAdjacentHTML('beforeend',
    '<span id="roundClock" hidden><strong id="roundTime"></strong><span id="roundPhase"></span></span>'+
    '<span id="roundBadges" class="badges" role="img" hidden></span><span id="timeBar" hidden></span>');
  $('mission').insertAdjacentHTML('beforeend',
    '<div id="countIn" role="status" hidden><b id="countDigit"></b><span id="countGoal"></span></div>');
  $('work').insertAdjacentHTML('beforeend',
    '<button id="passHeld" title="傳給隊友（Q）" hidden></button>'+
    '<button id="moreActions" aria-label="更多動作" aria-expanded="false" aria-controls="actionTray">'+icon('more')+'</button>'+
    '<div id="actionTray" role="group" aria-label="更多動作" hidden></div>');
  $('actionTray').append($('dropHeld'),$('pushCart'),$('lockCart'),$('shove'));
  $('receipt').insertAdjacentHTML('afterbegin','<div id="medals" class="badges" role="img" hidden></div>');
  $('how').insertAdjacentHTML('beforebegin','<div id="roundHow" hidden></div>');
  $('backToGame').insertAdjacentHTML('afterend','<button id="leaveRound" hidden>下車</button>');
  actionLabel('throwHeld','throw','丟出');
  actionLabel('passHeld','pass','傳餐');
  const tray=$('actionTray');
  const toggle=open=>{
    tray.hidden=!open;
    $('moreActions').setAttribute('aria-expanded',String(open));
  };
  $('moreActions').onclick=()=>toggle(tray.hidden);
  tray.addEventListener('click',()=>toggle(false));
  document.addEventListener('pointerdown',e=>{
    if(!tray.hidden&&!tray.contains(e.target)&&!$('moreActions').contains(e.target))toggle(false);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false);});
  // Reuse the original buttons and handlers. Free exploration still owns #steps.
  let enabled=false,side;
  const steps=[...$('steps').children];
  return {
    enable(active){
      if(enabled===active)return;
      enabled=active;
      toggle(false);
      side=null;
      if(active){
        tray.append(...steps);
        actionLabel('turn','turn','轉身');
      }else{
        $('steps').append(...steps);
        $('turn').hidden=false;
        $('turn').textContent='轉身';
        delete $('turn').dataset.icon;
      }
    },
    secondary(button){
      if(side===button)return;
      side=button;
      for(const id of ['brace','jump','throwHeld','passHeld','turn']){
        $(id).classList.toggle('secondary',id===button);
        (id===button?$('work'):tray).append($(id));
      }
    },
    close:()=>toggle(false)
  };
}

export function mission({motion,train,owner,send,notice,sound,redraw,walk,pitch,stop,turn}){
  let recoveryAt=0,recoveryTimer;
  let selected=false,practice,actor,frame,source,messageAt,round,summary,latest,buttonAction;
  const hud=setupHud(),report=$('brief');
  let reportKey='',tickTimer,stamp,received;
  const crew=()=>[actor];
  const current=()=>train()?.shift || (!train()&&practice?.shift);

  function demo(t){
    cancelAnimationFrame(frame);frame=0;
    practice=t;
    source=null;
    practice.shift=null;
    actor={id:'local',name:'你',pose:motion.self};
    createShift(t,performance.now(),selected,true);
    // Practice is untimed. No emergency arrives while the route is being chosen.
    practice.shift.nextSmoke=Infinity;
  }
  function animate(now){
    frame=0;
    if(train()||!practice)return;
    advanceShift(practice,crew(),now);
    redraw();
    if(practice.shift.active)frame=requestAnimationFrame(animate);
  }

  function action(action,itemId,target){
    const s=current();
    if(!s)return;
    motion.flush();
    const msg={type:'shift',action,itemId,target};
    if(action==='throw')msg.pitch=pitch();
    if(train()){send(msg);return;}
    const now=performance.now();
    advanceShift(practice,crew(),now);
    const error=actShift(practice,crew(),actor,msg,now);
    if(error){notice(error);return;}
    practice.shift.nextSmoke=Infinity;
    // Practice timestamps are already relative to performance.now().
    motion.accept({...actor.pose},now,now);
    if(!frame)frame=requestAnimationFrame(animate);
  }

  function hit(id){
    if(['lock','deliver','spray'].includes(id))return action(id);
    if(id==='cart')return action('push');
    action('take',id);
  }
  function reportView(){
    const trip=train(),s=current(),id=motion.self.id;
    const result=!!s?.finished,party=!!modes[s?.mode];
    const crew=trip?[{id:trip.driver,name:trip.name,away:trip.away},...trip.riders]:[];
    const present=crew.filter(m=>!m.away),votes=s?.votes||[],voted=votes.includes(id);
    const ready=present.filter(m=>votes.includes(m.id)).length;
    $('again').hidden=!result||!!trip&&!owner()&&!party;
    $('again').disabled=!!(party&&voted);
    label('again',party?(voted?'已投票，等大家準備好':'再玩一局'):trip?'開回程，再送一趟':'再練一次');
    $('wait').hidden=!result||!trip||(!party&&owner())||(party&&present.length<2);
    label('wait',party?'重賽 '+ready+' / '+present.length+' 人同意，全員同意就出發':'等車主開回程，或下車換一班。');
    label('backToGame',!trip?'繼續試玩':'回到列車');
    $('leaveRound').hidden=!result||!trip;

    // A vote should not rebuild the standings or move keyboard focus.
    const key=JSON.stringify([s?.mode,result,s?.score,s?.delivered,s?.orders,s?.roster,crew]);
    if(key===reportKey)return;
    reportKey=key;
    const mode=s?.mode,me=s?.roster?.find(r=>r.id===id);
    const role=me?.seeker?'鬼':'躲藏者';
    const name=pid=>pid===id?'你':crew.find(m=>m.id===pid)?.name||'乘客';
    const won=mode==='versus'?s.winner===me?.team:mode==='hide'?s.winner===(me?.seeker?0:1):
      mode==='survival'?!me?.out&&me?.hp>0&&me.hp===s.stars:s?.won;
    let title=!s?'玩法說明':result?(s.delivered===s.called?'全數送達！':'列車到站'):(s.risk?'尖峰加單':'便當快送');
    let total=s?.score+' 分',totals=s?'送達 '+s.delivered+' / '+s.called+'　急煞 '+s.brakes+'　跌倒 '+s.falls:'';
    let instructions=[];
    if(party){
      title=modes[mode];
      if(mode==='rush'){
        if(result)title=won?'末班車任務完成！':'還差 '+(s.goal-s.delivered)+' 份過關';
        totals='送達 '+s.delivered+' 份 · 接力 '+s.relays+' 次';
        instructions=['全車合作，90 秒內送達 6 份便當過關。送達 6、8、10 份可分別拿到一、二、三星。'];
      }
      if(mode==='versus'){
        if(result)title=s.winner==null?'平手！':team(s.winner)+'獲勝！';
        total=s.teams[0]+' 比 '+s.teams[1];
        totals='你的隊伍 · '+team(me?.team);
        instructions=['你在'+team(me?.team)+'，90 秒內和隊友一起搶分。橘隊在左，藍隊在右，時間到時高分的隊伍獲勝。'];
      }
      if(mode==='rush'||mode==='versus')instructions.push(
        '拿一份便當，沿走道跑到指定座位送餐。每份 100 分，瞄準座位丟進去再加 30 分。最後 20 秒的新急單分數加倍。',
        '靠近隊友 4 公尺內按「傳餐」，或請隊友先「扶穩」再丟給他。接力送達多拿 50 分。冒煙時拿滅火器噴灑，滅火也有 50 分。');
      if(mode==='survival'){
        if(result)title=won?(s.winner?'生存戰冠軍！':'並列生存戰冠軍！'):'生存戰結束';
        total='剩餘 '+(me?.hp??3)+' 顆心';
        totals=s.winner?'贏家 · '+name(s.winner):'存活 '+s.roster.filter(r=>!r.out).length+' 人';
        instructions=['每人有三顆心，被撞到會失去一顆心。成為最後一名倖存者，或撐過 60 秒且剩餘心數最多就能獲勝。',
          '留意紅色車廂。一般衝擊前 3 秒可停下按「扶穩」，移動就會鬆手。強烈衝擊提早 8 秒預告，只能跑去別節車廂！'];
      }
      if(mode==='hide'){
        if(result)title=s.winner==null?'本局結束':s.winner===0?'全員落網！':'躲藏者獲勝！';
        total='你是'+role;
        totals='還有 '+s.roster.filter(r=>!r.seeker&&!r.out).length+' 人躲藏';
        instructions=['前 10 秒讓大家躲起來，接著鬼就會出發。60 秒內抓到所有人，鬼就贏了。',
          me?.seeker?'靠近同車廂的對手按「抓人」。一般距離 1.9 公尺，蹲藏者要更靠近，距離 1.1 公尺。':'停下按「蹲藏」，鬼要接近 2 公尺內才看見你。移動就會現身，被抓到後進入旁觀。'];
      }
      instructions.push('左下搖桿推到底跑步，拖曳畫面轉頭。按「⋯」展開其他動作。鍵盤用 WASD 移動、Shift 跑、X 互動、R 轉身。');
    }
    label('briefTitle',title);
    report.classList.toggle('celebrate',result&&(party?won:s.delivered===s.called));
    report.classList.toggle('roundResult',result);
    $('receipt').hidden=!s;
    $('how').hidden=result||party;
    $('roundHow').hidden=result||!party;
    $('roundHow').replaceChildren(...instructions.map(t=>{const p=document.createElement('p');p.textContent=t;return p;}));
    if(!s)return;
    label('total',total);
    label('totals',totals);
    $('medals').hidden=!result||!party;
    if(party&&result)badges('medals','star',mode==='rush'?s.stars:mode==='survival'?me?.hp:won?3:s.winner==null?1:0);
    const rows=party&&result?[]:s.orders.map(o=>(o.done?'✓ ':o.urgent?'急 ':'○ ')+carNumber(o.z)+' 車 '+seatNumber(o.id));
    $('checks').hidden=!rows.length;
    $('checks').replaceChildren(...rows.map(text=>{
      const tag=document.createElement('span');tag.textContent=text;return tag;
    }));
    const awards=$('awards');
    awards.replaceChildren();
    function row(title,value){
      const div=document.createElement('div');div.className='row';
      const badge=document.createElement('b');badge.textContent=title;
      const span=document.createElement('span');span.textContent=value;
      div.append(badge,span);awards.append(div);
    }
    if(result&&party&&s.roster.length>1)for(const r of [...s.roster].sort((a,b)=>b.score-a.score)){
      const stat=mode==='survival'?r.hp+' 顆心':mode==='hide'?r.seeker?'鬼':r.out?'被抓到':'安全':r.score+' 分';
      row((mode==='versus'?team(r.team)+' · ':'')+name(r.id),stat);
    }
    for(const a of s.awards)row(a.title,a.name);
  }
  function openReport(){
    stop();hud.close();reportView();
    if(!report.open){report.showModal();report.scrollTop=0;}
  }
  $('ticket').onclick=$('helpBtn').onclick=openReport;
  $('again').onclick=()=>{
    if(!current()?.mode)report.close();
    if(train())send({type:'return'});
    else action('restart');
  };
  $('leaveRound').onclick=()=>{report.close();$('leave').click();};
  $('closeBrief').onclick=$('backToGame').onclick=()=>report.close();
  $('mainAction').onclick=()=>{
    const [act,itemId,target]=buttonAction||[];
    if(act==='report')return openReport();
    if(motion.self.mode!=='walk'){walk();return;}
    if(act==='turn')return $('turn').click();
    if(act==='face'){
      turn(itemId-motion.self.yaw);
      notice('朝前走 '+target+' 公尺，靠近後再互動');
      return;
    }
    if(act)action(...buttonAction);
  };
  $('throwHeld').onclick=()=>action('throw');
  $('passHeld').onclick=()=>action('pass');
  $('dropHeld').onclick=()=>action('drop');
  $('emergency').onclick=()=>action(current()?.canResume?'resume':'brake');
  for(const b of document.querySelectorAll('[data-task]'))b.onclick=()=>action(b.dataset.task);
  for(const b of document.querySelectorAll('[data-risk]'))b.onclick=()=>{
    selected=b.dataset.risk==='1';
    for(const v of document.querySelectorAll('[data-risk]'))v.setAttribute('aria-pressed',String(v===b));
    if(!train()&&practice){
      actor.pose.carry='';actor.pose.braced=false;
      demo(practice);redraw();
    }
  };

  // Keep the clock ticking between room updates. Only the server starts or ends play.
  function scoreboard(s,trip,me,now){
    const party=!!modes[s.mode],hide=s.mode==='hide',survival=s.mode==='survival';
    const remaining=seconds(s.endsAt-Math.max(now,s.start)),count=seconds(s.start-now);
    const group=s.roster||[],alive=group.filter(r=>!r.seeker&&!r.out).length;
    const ready=party&&(s.waiting||count>0)&&!s.finished;
    const goal={rush:'90 秒送達 '+s.goal+' 份',versus:team(me?.team)+' · 90 秒搶高分',
      survival:'避開衝擊，撐過 60 秒',hide:me?.seeker?'你是鬼，10 秒後出發':'先躲好，別被鬼抓到'}[s.mode];
    $('mission').classList.toggle('timed',party);
    $('roundClock').hidden=$('timeBar').hidden=!party;
    $('roundBadges').hidden=s.mode!=='rush'&&!survival;
    $('countIn').hidden=!ready;
    $('ticket').classList.toggle('lastCall',party&&!s.waiting&&!s.finished&&remaining<=10);
    if(ready){
      label('countDigit',s.waiting?'等候玩家':String(count));
      label('countGoal',s.waiting?'還需要一位玩家上車':goal);
    }
    let quota=(!trip?'試玩 · ':'')+s.delivered+' / '+s.called,points=s.score+' 分';
    if(party){
      label('roundTime',s.waiting?'--:--':clock(remaining));
      label('roundPhase',s.finished?'已結束':s.waiting?'候車中':hide?(now<s.tagAt?'躲藏中':'追捕中'):
        s.phase===3&&!survival?'雙倍急單':'第 '+s.phase+' 波');
      const pct=Math.min(100,Math.max(0,Math.round((s.endsAt-now)*100/Math.max(1,s.endsAt-s.start))));
      $('timeBar').style.width=(s.waiting?100:pct)+'%';
      if(s.mode==='rush'){
        const next=[0,2,4].map(n=>s.goal+n).find(n=>s.delivered<n);
        quota='送達 '+s.delivered+(next?' / '+next:' 份');
        badges('roundBadges','star',[0,2,4].filter(n=>s.delivered>=s.goal+n).length);
      }else if(s.mode==='versus'){
        quota=s.teams[0]+' 比 '+s.teams[1];
        points='你在'+team(me?.team);
      }else if(hide){
        quota=me?.seeker?'你是鬼':me?.out?'旁觀中':'躲藏者';
        points='剩 '+alive+' 人';
      }else if(survival){
        quota=me?.out?'旁觀中':'生存戰';
        points='存活 '+alive+' 人';
        badges('roundBadges','heart',me?.hp??3);
      }
    }
    if(s.mode==='versus'){
      if(!$('teamA'))$('quota').innerHTML='<span id="teamA" class="orange"></span> 比 <span id="teamB" class="blue"></span>';
      label('teamA',String(s.teams[0]));
      label('teamB',String(s.teams[1]));
    }else label('quota',quota);
    label('points',points);
    $('ticket').setAttribute('aria-label','玩法與成績，'+quota+'，'+points+(party?'，'+$('roundTime').textContent:''));
    label('keys',hide?'WASD 移動　Shift 跑　R 轉身　X '+(me?.seeker?'抓人':'蹲藏'):survival?'WASD 移動　Shift 跑　C 扶穩　J 推人':
      party?'WASD 走動　X 拿取或送餐　Q 傳餐　F 丟出　C 扶穩':'WASD 走動　拖曳轉頭　X 拿取或送餐　F 丟出　C 扶穩');
    return ready;
  }
  function update(){
    const trip=train(),s=current(),p=motion.self;
    const active=!!s&&!trip?.gather&&!$('eye').hidden;
    $('mission').hidden=!active;
    hud.enable(active);
    $('brace').hidden=!s;
    document.body.classList.toggle('working',active);
    if(source!== (trip||practice)?.id || s?.round!==round){
      round=s?.round;source=(trip||practice)?.id;
      messageAt=summary=latest=0;
      reportKey='';stamp=null;hud.close();
      if(report.open)report.close();
    }
    clearTimeout(tickTimer);
    if(!s||!p||trip?.gather)return;
    const party=!!modes[s.mode],survival=s.mode==='survival',hide=s.mode==='hide';
    const me=s.roster?.find(r=>r.id===p.id);
    if(s.noticeAt>messageAt){
      messageAt=s.noticeAt;
      if(s.notice && s.time-s.noticeAt<2000 && !s.finished)notice(s.notice);
    }
    if(p.effectAt>latest){latest=p.effectAt;sound(p.effect);}
    if(s.finished&&!summary){
      summary=1;
      sound('finished');openReport();
    }else if(report.open)reportView();
    if(!active)return;
    if(stamp!==s.time){stamp=s.time;received=performance.now();}
    const now=s.time+(party&&!s.finished?performance.now()-received:0);
    if(party&&!s.finished&&!s.waiting)tickTimer=setTimeout(update,250);
    const ready=scoreboard(s,trip,me,now);
    const cart=s.items.find(i=>i.kind==='cart'),held=s.items.find(i=>i.held===p.id);
    const others=motion.others,here=carNumber(p.z);
    const impact=seconds(s.nextImpact-now);
    const warning=survival&&!ready&&!s.finished&&impact>0&&impact<=(s.forceMove?8:3);
    label('coachNo',p.mode==='cab'?'駕駛室':here+' 車');
    for(const [i,car] of [...$('formation').children].entries()){
      const number=i+1;
      car.classList.toggle('here',p.mode!=='cab'&&here===number);
      car.classList.toggle('danger',warning&&s.impactCar===number);
      car.classList.toggle('occupied',!hide&&others.some(o=>o.mode!=='cab'&&carNumber(o.z)===number));
    }
    const onFoot=p.mode==='walk',down=p.downUntil>performance.now();
    if(down&&p.downUntil!==recoveryAt){
      recoveryAt=p.downUntil;
      clearTimeout(recoveryTimer);
      recoveryTimer=setTimeout(()=>{recoveryAt=0;update();},p.downUntil-performance.now()+20);
    }
    const dist=o=>Math.hypot(o.x-p.x,o.z-p.z);
    const near=list=>list.sort((a,b)=>dist(a)-dist(b))[0];
    const loose=s.items.filter(o=>!o.held&&!o.order&&o!==cart);
    const meal=near(loose.filter(o=>o.kind==='bento'));
    const extinguisher=loose.find(o=>o.kind==='extinguisher');
    const order=held?.order?s.orders.find(o=>!o.done&&o.id===held.order):near(s.orders.filter(o=>!o.done));
    const nearby=near(loose.filter(o=>dist(o)<=2));
    const goal=held?.kind==='bento'?order:
      held?.kind==='extinguisher'?s.smoke:s.smoke&&extinguisher?extinguisher:meal;
    const forward=goal=>(p.z-goal.z)*Math.cos(p.yaw)+(p.x-goal.x)*Math.sin(p.yaw);
    const heading=goal=>{
      const ahead=forward(goal);
      return (ahead<-.25?'身後':ahead>.25?'前方':'旁邊')+'\u00a0'+dist(goal).toFixed(1)+'\u202fm';
    };
    const cooldown=seconds(Math.max(s.brakeUntil,p.brakeUntil||0)-s.time);
    $('emergency').hidden=party||!trip||trip.arrived;
    $('emergency').disabled=!s.canResume&&(cooldown>0||trip?.speed<5);
    $('emergency').classList.toggle('resume',s.canResume);
    label('stopLabel',s.canResume?'復駛':cooldown>0?'急煞 '+cooldown+'s':'急煞');
    const hiding=hide&&now<s.tagAt;
    $('work').hidden=down||!onFoot||ready||!s.finished&&(me?.out||hiding&&me?.seeker);
    if($('work').hidden)hud.close();
    $('down').hidden=!down;
    $('brace').hidden=hide||survival;
    $('brace').setAttribute('aria-pressed',String(!!p.braced));
    actionLabel('brace','brace',p.braced?'鬆手':'扶穩');
    const canPush=!!cart&&onFoot&&!held&&dist(cart)<=2&&!s.finished&&!survival&&!hide;
    $('pushCart').hidden=$('lockCart').hidden=!canPush;
    label('lockCart',cart?.locked?'解鎖':'鎖輪');
    const standing=others.filter(o=>o.mode==='walk'&&!o.out&&!(o.downUntil>performance.now()));
    const teammates=party?standing.filter(o=>s.roster.some(r=>r.id===o.id&&(s.mode==='rush'||r.team===me?.team))):[];
    const pass=held?.kind==='bento'&&teammates.some(o=>!o.carry&&dist(o)<=4);
    const catchable=!held&&!hide&&!survival&&teammates.some(o=>o.carry==='bento'&&dist(o)<=8);
    $('shove').hidden=hide||!onFoot||!!held||!standing.some(o=>dist(o)<=1.8);
    $('passHeld').hidden=!pass;
    $('throwHeld').hidden=!onFoot||!held;
    $('dropHeld').hidden=!onFoot||!held||(held.kind==='case'&&!s.finished);
    $('moreActions').hidden=party&&s.finished;
    $('mainAction').disabled=false;
    let side=pass?'passHeld':held?'throwHeld':'brace';
    const set=(caption,...args)=>{
      const act=args[0];
      actionLabel('mainAction',act==='face'?'turn':act||'turn',caption);
      buttonAction=args;
    };
    const faceAway=(target,reach)=>dist(target)>reach&&forward(target)<dist(target)*.45;
    const face=(title,target)=>set((forward(target)<dist(target)*.45?'轉向':'找')+title,
      'face',target.z>p.z?Math.PI:0,Math.max(1,Math.round(Math.abs(target.z-p.z))));
    const idle=s.more?'等下一批訂單':'全數送達，準備到站';
    let hint,urgent=!!s.smoke;
    if(s.finished&&(party||!held)){
      hint=party?'本局結束 · 查看成績再玩一局':'本輪結算 · '+s.score+' 分';
      set('看成績','report');
      if(party)side=null;
    }else if(!onFoot){
      hint=s.smoke?'車廂冒煙了！':s.called>s.delivered?'還有 '+(s.called-s.delivered)+' 份便當':idle;
      set(p.mode==='sit'?'起身':'進車廂');
    }else if(ready){
      hint=modes[s.mode];
    }else if(me?.out){
      hint=hide?'被抓到了！旁觀中':'體力耗盡，旁觀中';
    }else if(survival){
      side='turn';
      urgent=warning&&here===s.impactCar&&!p.braced;
      hint=warning?s.impactCar+' 車'+(s.forceMove?'強震':'衝擊')+' '+impact+' 秒 · '+
        (here!==s.impactCar?'目前安全':s.forceMove?'快換車廂！':p.braced?'已扶穩':'快扶穩！'):
        '衝擊前 3 秒可扶穩';
      if(warning&&s.forceMove){
        set('轉身','turn');side='jump';
      }else{
        set(p.braced?'鬆手':'扶穩','brace');
        $('mainAction').disabled=!warning;
      }
    }else if(hide){
      side='turn';
      const taggable=standing.some(o=>carNumber(o.z)===here&&dist(o)<=tagReach(o));
      const seeker=standing.find(o=>o.seeker);
      urgent=!me?.seeker&&!hiding&&seeker&&carNumber(seeker.z)===here;
      hint=hiding?(me?.seeker?'等待大家躲好':p.braced?'已蹲藏':'快躲好')+' · '+seconds(s.tagAt-now)+' 秒後開抓':
        me?.seeker?(taggable?'抓得到！快按抓人':standing.some(o=>o.braced)?'有動靜！靠近 1.1 m 抓人':'靠近到 1.9 m 內抓人'):
        p.braced?(urgent?'鬼來了，當心被發現！':'已蹲藏 · 移動就會現身'):urgent?'鬼在這節車廂！快跑':'按蹲藏，縮小被發現的範圍';
      if(me?.seeker)set('抓人','tag');
      else set(p.braced?'起身':'蹲藏','brace');
    }else if(held?.kind==='bento'&&order){
      hint=(order.urgent?'急單 · ':held.relay?'接力 · ':'')+carNumber(order.z)+' 車 '+seatNumber(order.id)+' 座　'+heading(order);
      urgent||=!!order.urgent;
      if(faceAway(order,1.35)||party&&dist(order)>1.35)face('座位',order);
      else set('送到 '+seatNumber(order.id),'deliver',order.id);
    }else if(held?.kind==='extinguisher'){
      hint=s.smoke?carNumber(s.smoke.z)+' 車冒煙　'+heading(s.smoke):s.called>s.delivered?'已滅火，放下滅火器送餐':'對準走道噴灑';
      if(s.smoke&&faceAway(s.smoke,3.2))face('濃煙',s.smoke);
      else if(!s.smoke&&s.called>s.delivered)set('放下','drop');
      else set('噴灑','spray');
    }else if(held){
      hint='拿著'+names[held.kind];
      set('放下','drop');
    }else{
      const pick=goal&&(party||s.smoke||dist(goal)<=2)?goal:nearby||goal;
      hint=s.smoke?(extinguisher?carNumber(extinguisher.z)+' 車滅火器　'+heading(extinguisher):carNumber(s.smoke.z)+' 車冒煙　'+heading(s.smoke)):
        meal?(here===carNumber(meal.z)?'':carNumber(meal.z)+' 車')+'便當　'+heading(meal):order?'隊友正在送餐':idle;
      if(party&&!s.smoke&&meal&&dist(meal)<=2)hint='便當在手邊，按「拿便當」';
      if(catchable&&!s.smoke)hint=p.braced?'已扶穩 · 等隊友丟來便當':'按「扶穩」接隊友丟來的便當';
      if(pick&&dist(pick)>2)face(names[pick.kind],pick);
      else if(pick)set('拿'+names[pick.kind],'take',pick.id);
      else {set(p.braced?'鬆手':'扶穩','brace');side='turn';}
    }
    if(trip&&!s.finished&&s.smoke&&onFoot&&extinguisher&&!held)hint=carNumber(s.smoke.z)+' 車冒煙！'+hint;
    hud.secondary(side);
    // When the main button already turns the player, avoid a duplicate in the tray.
    $('turn').hidden=buttonAction?.[0]==='turn';
    $('mainAction').classList.toggle('braced',buttonAction?.[0]==='brace'&&!!p.braced);
    label('objective',hint);
    $('objective').classList.toggle('urgent',!!urgent&&!s.finished);
  }
  return {
    demo,action,hit,update,
    key(k){
      if(!current()||!Object.hasOwn(keys,k))return false;
      // A suitcase is put down with the main button.
      const el=$(k==='z'&&$('dropHeld').hidden&&buttonAction?.[0]==='drop'?'mainAction':keys[k]);
      if(k==='c'&&buttonAction?.[0]==='brace'&&!$('work').hidden)$('mainAction').click();
      else if(!el.hidden&&(k==='b'||!$('work').hidden))el.click();
      return true;
    },
    get risk(){return selected;}
  };
}
