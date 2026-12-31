// Use the same items, reach and collisions for the stationary practice coach.
// A practice player has no socket and can never score on a public journey.
import { createShift, advanceShift, actShift } from './shift.mjs?v=2026123102';
import {carNumber,seatNumber} from './walk.mjs';

const $=id=>document.getElementById(id);
const label=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
const names={bento:'便當',case:'行李箱',extinguisher:'滅火器'};
const keys={x:'mainAction',z:'dropHeld',p:'pushCart',l:'lockCart',c:'brace',b:'emergency',j:'shove'};

export function mission({motion,train,owner,send,notice,sound,redraw,walk,pitch,stop,turn}){
  let recoveryAt=0,recoveryTimer;
  let selected=false,practice,actor,frame,source,messageAt,round,summary,latest,buttonAction;
  const report=$('brief');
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
    const s=current();
    const result=!!s?.finished;
    label('briefTitle',!s?'玩法說明':result?(s.delivered===s.called?'全數送達！':'列車到站'):(s.risk?'尖峰加單':'便當快送'));
    $('receipt').hidden=!s;
    $('how').hidden=result;
    if(s){
      label('total',s.score+' 分');
      label('totals','送達 '+s.delivered+' / '+s.called+'　急煞 '+s.brakes+'　跌倒 '+s.falls);
      const checks=$('checks');
      const rows=s.orders.map(o=>(o.done?'✓ ':'○ ')+carNumber(o.z)+' 車 '+seatNumber(o.id));
      if(checks.dataset.orders!==rows.join()){
        checks.dataset.orders=rows.join();
        checks.replaceChildren(...rows.map(text=>{
          const tag=document.createElement('span');
          tag.textContent=text;
          return tag;
        }));
      }
      const awards=$('awards');
      awards.replaceChildren();
      for(const a of s.awards){
        const row=document.createElement('div');row.className='row';
        const badge=document.createElement('b');badge.textContent=a.title;
        const name=document.createElement('span');name.textContent=a.name;
        row.append(badge,name);awards.append(row);
      }
    }
    $('again').hidden=!result||!!train()&&!owner();
    label('again',train()?'開回程，再送一趟':'再練一次');
    $('wait').hidden=!result||!train()||owner();
    label('backToGame',!train()?'繼續試玩':'回到列車');
  }
  function openReport(){
    stop();reportView();
    if(!report.open)report.showModal();
  }
  $('ticket').onclick=$('helpBtn').onclick=openReport;
  $('again').onclick=()=>{
    report.close();
    if(train())send({type:'return'});
    else action('restart');
  };
  $('closeBrief').onclick=$('backToGame').onclick=()=>report.close();
  $('mainAction').onclick=()=>{
    if(buttonAction==='report')return openReport();
    if(motion.self.mode!=='walk'){walk();return;}
    if(buttonAction?.[0]==='face'){
      turn(buttonAction[1]-motion.self.yaw);
      notice('朝前走 '+buttonAction[2]+' 公尺，靠近後再互動');
      return;
    }
    if(buttonAction)action(...buttonAction);
  };
  $('throwHeld').onclick=()=>action('throw');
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

  function update(){
    const trip=train(),s=current(),p=motion.self;
    const active=!!s&&!$('eye').hidden;
    $('mission').hidden=!active;
    $('brace').hidden=!s;
    document.body.classList.toggle('working',active);
    if(source!== (trip||practice)?.id || s?.round!==round){
      round=s?.round;source=(trip||practice)?.id;
      messageAt=summary=latest=0;
      if(report.open)report.close();
    }
    if(!s||!p)return;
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
    const cart=s.items[0],held=s.items.find(i=>i.held===p.id);
    const here=carNumber(p.z);
    label('coachNo',p.mode==='cab'?'駕駛室':here+' 車');
    for(const [i,car] of [...$('formation').children].entries()){
      const number=i+1;
      car.classList.toggle('here',p.mode!=='cab'&&here===number);
      car.classList.toggle('occupied',motion.others.some(o=>o.mode!=='cab'&&carNumber(o.z)===number));
    }
    const onFoot=p.mode==='walk',down=p.downUntil>performance.now();
    if(down&&p.downUntil!==recoveryAt){
      recoveryAt=p.downUntil;
      clearTimeout(recoveryTimer);
      recoveryTimer=setTimeout(()=>{recoveryAt=0;update();},p.downUntil-performance.now()+20);
    }
    const dist=o=>Math.hypot(o.x-p.x,o.z-p.z);
    const near=list=>list.sort((a,b)=>dist(a)-dist(b))[0];
    const loose=s.items.filter(o=>!o.held&&o!==cart);
    const meal=near(loose.filter(o=>o.kind==='bento'));
    const extinguisher=loose.find(o=>o.kind==='extinguisher');
    const order=near(s.orders.filter(o=>!o.done));
    const nearby=near(loose.filter(o=>dist(o)<=2));
    const goal=held?.kind==='bento'?order:
      held?.kind==='extinguisher'?s.smoke:s.smoke&&extinguisher?extinguisher:meal;
    const forward=goal=>(p.z-goal.z)*Math.cos(p.yaw)+(p.x-goal.x)*Math.sin(p.yaw);
    const heading=goal=>{
      const ahead=forward(goal);
      return (ahead<-.25?'身後':ahead>.25?'前方':'旁邊')+'\u00a0'+dist(goal).toFixed(1)+'\u202fm';
    };
    label('quota',(!trip?'試玩 · ':'')+s.delivered+' / '+s.called);
    label('points',s.score+' 分');
    const cooldown=Math.ceil((Math.max(s.brakeUntil,p.brakeUntil||0)-s.time)/1000);
    $('emergency').hidden=!trip||trip.arrived;
    $('emergency').disabled=!s.canResume&&(cooldown>0||trip?.speed<5);
    $('emergency').classList.toggle('resume',s.canResume);
    label('stopLabel',s.canResume?'復駛':cooldown>0?'急煞 '+cooldown+'s':'急煞');
    // The camera bar already provides '進車廂' and '起身'. Leave the
    // instruments and the view through the windscreen unobstructed.
    $('work').hidden=down||!onFoot;
    $('down').hidden=!down;
    $('brace').setAttribute('aria-pressed',String(!!p.braced));
    label('brace',p.braced?'放手':'扶穩');
    const canPush=onFoot&&!held&&dist(cart)<=2&&!s.finished;
    $('pushCart').hidden=$('lockCart').hidden=!canPush;
    label('lockCart',cart.locked?'解鎖':'鎖輪');
    $('shove').hidden=!onFoot||!!held||!motion.others.some(o=>o.mode==='walk'&&dist(o)<=1.8);
    $('throwHeld').hidden=!onFoot||!held;
    $('dropHeld').hidden=!onFoot||!held||(held.kind==='case'&&!s.finished);
    const set=(caption,...args)=>{label('mainAction',caption);buttonAction=args;};
    // Point down the aisle, not into the seat. Reuse the action key so the
    // player can get back to the cart without horizontal swipes on a phone.
    const faceAway=(target,reach)=>dist(target)>reach&&forward(target)<dist(target)*.45;
    const face=(title,target)=>set((forward(target)<dist(target)*.45?'轉向':'找')+title,
      'face',target.z>p.z?Math.PI:0,Math.max(1,Math.round(Math.abs(target.z-p.z))));
    const idle=s.more?'等下一批訂單':'全數送達，準備到站';
    let hint;
    if(s.finished&&!held){
      hint='本輪結算 · '+s.score+' 分';
      set('看成績');buttonAction='report';
    }else if(!onFoot){
      hint=s.smoke?'車廂冒煙了！':s.called>s.delivered?'還有 '+(s.called-s.delivered)+' 份便當':idle;
      set(p.mode==='sit'?'起身':'進車廂');
    }else if(held?.kind==='bento'&&order){
      hint=carNumber(order.z)+' 車 '+seatNumber(order.id)+' 座　'+heading(order);
      if(faceAway(order,1.35))face('座位',order);
      else set('送到 '+seatNumber(order.id),'deliver',order.id);
    }else if(held?.kind==='extinguisher'){
      hint=s.smoke?carNumber(s.smoke.z)+' 車冒煙　'+heading(s.smoke):s.called>s.delivered?'已滅火，放下滅火器送餐':'對準走道噴灑';
      if(s.smoke&&faceAway(s.smoke,3.2))face('濃煙',s.smoke);
      else set('噴灑','spray');
    }else if(held){
      hint='拿著'+names[held.kind];
      set('放下','drop');
    }else{
      const pick=goal&&(s.smoke||dist(goal)<=2)?goal:nearby||goal;
      hint=s.smoke?(extinguisher?carNumber(extinguisher.z)+' 車滅火器　'+heading(extinguisher):carNumber(s.smoke.z)+' 車冒煙　'+heading(s.smoke)):
        meal?(here===carNumber(meal.z)?'':carNumber(meal.z)+' 車')+'便當　'+heading(meal):order?'隊友正在送餐':idle;
      if(pick&&dist(pick)>2)face(names[pick.kind],pick);
      else if(pick)set('拿'+names[pick.kind],'take',pick.id);
      else set(p.braced?'放手':'扶穩','brace');
    }
    if(trip&&!s.finished&&s.smoke&&held?.kind!=='extinguisher'&&onFoot&&extinguisher&&!held)hint=carNumber(s.smoke.z)+' 車冒煙！'+hint;
    label('objective',hint);
    $('objective').classList.toggle('urgent',!!s.smoke&&!s.finished);
  }
  return {
    demo,action,hit,update,
    key(k){
      if(!current()||!Object.hasOwn(keys,k))return false;
      // A suitcase is put down with the main button.
      const el=$(k==='z'&&$('dropHeld').hidden&&buttonAction?.[0]==='drop'?'mainAction':keys[k]);
      if(!el.hidden)el.click();
      return true;
    },
    get risk(){return selected;}
  };
}
