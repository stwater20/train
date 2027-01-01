// Prediction and server reconciliation share the same seat and wall constraints.
import { trainSeats, resolveSeat, canSit, standAt, stepWalk } from './walk.mjs';

const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
const onFoot = p => p.mode==='walk' || p.mode==='station';

// Convert the server's clock to the same monotonic timeline as requestAnimationFrame.
// Stamp a new action only once. Later snapshots must not restart a fall or an
// arm movement, even when individual websocket packets are delayed.
function equipment(person,p,now,serverTime){
  const offset=now-serverTime;
  if(p.fallAt!=null && p.fallAt!==person.fallStamp){
    person.fallStamp=p.fallAt;
    person.downAt=p.fallAt+offset;
    person.downUntil=p.fallUntil+offset;
    if(person.downUntil>now){
      person.until=person.walkUntil=0;
      person.gesture=null;
    }
  }
  if(p.effectAt!=null && p.effectAt!==person.effectStamp){
    person.effectStamp=p.effectAt;
    person.actionAt=p.effectAt+offset;
  }
}

const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
// Fall and get-up share a clock for the camera and every joint. Short hits
// compress both movements, keeping the end exactly on the server's deadline.
export function bodyMotion(p,now){
  const down=p.mode==='walk'&&now<p.downUntil;
  const duration=down?p.downUntil-p.downAt:0;
  const age=down?Math.max(0,now-p.downAt):0;
  const hit=Math.min(315,duration*.4);
  const rise=Math.min(475,duration*.47);
  const settle=down?ease(age/hit):0;
  const rising=down?ease((p.downUntil-now)/rise):0;
  const action=p.effect&&now<p.actionAt+({spray:970,push:750,throw:600}[p.effect]||560)
    && !down?p.effect:null;
  const actionAge=action?Math.max(0,now-p.actionAt):0;
  return {
    down,age,fall:settle*rising,dir:p.fallDir===1?1:-1,
    impact:down&&age>hit?Math.exp((hit-age)/93)*Math.sin((age-hit)*.032)*rising:0,
    braced:!down&&p.mode==='walk'&&!!p.braced,
    carry:!down&&p.mode==='walk'?p.carry:null,
    action,actionAge
  };
}

const inFlight=15; // 1.5 seconds of walking without an answer

export function createMotion(send){
  let sys,online,me,sequence,yaw,accumulated,unconfirmed,turning,dirty,sentAt,stalledAt;
  const remotes=new Map();
  function reset(system,person,connected){
    sys=system;
    online=connected;
    me={...person};
    sequence=person.seq||0;
    yaw=person.yaw;
    unconfirmed=[];
    accumulated=stalledAt=0;sentAt=-Infinity;
    turning=dirty=false;
    remotes.clear();
  }
  function accept(p,now=performance.now(),serverTime=Date.now()){
    if(p.id!==me.id){
      const other=remotes.get(p.id);
      if((other?.seq||0)>(p.seq||0))return false;
      const remote=other||{};
      Object.assign(remote,p,{away:!!p.away});
      equipment(remote,p,now,serverTime);
      if(!other)remotes.set(p.id,remote);
      return false;
    }
    const changed=me.mode!==p.mode||me.seat!==p.seat;
    if(changed){
      unconfirmed=[];accumulated=0;dirty=false;
      yaw=p.yaw;
    }
    if(!changed&&p.seq<me.seq)return false;
    sequence=Math.max(sequence,p.seq||0);
    unconfirmed=unconfirmed.filter(input=>input.seq>p.seq);
    // Reapply only input that was still in flight when the server replied.
    Object.assign(me,p);
    equipment(me,p,now,serverTime);
    if(me.frozen||now<me.downUntil){
      // The server has knocked us out of our stride. Inputs already on the
      // wire from before the hit must not drag us upright or past the cart.
      accumulated=0;unconfirmed=[];dirty=turning=false;
      yaw=p.yaw;
      return changed;
    }
    if(onFoot(p)){
      for(const input of unconfirmed)Object.assign(me,stepWalk(sys,me,input,input.dt));
      if(accumulated>0)Object.assign(me,stepWalk(sys,me,last,accumulated));
      if(unconfirmed.some(i=>i.forward||i.right)||accumulated>0&&(last.forward||last.right))me.braced=false;
      me.yaw=yaw;
    }
    return changed;
  }
  function snapshot(people,now=performance.now(),serverTime=Date.now()){
    const keep=new Set(people.map(p=>p.id));
    for(const id of remotes.keys())if(!keep.has(id))remotes.delete(id);
    let changed=false;
    for(const p of people)if(accept(p,now,serverTime))changed=true;
    return changed;
  }
  function emote(id,gesture,now){
    const p=me.id===id?me:remotes.get(id);
    if(!p)return;
    p.gesture=gesture;p.gestureAt=now;
    p.until=now+({jump:620,dance:3800,throw:670,kick:610}[gesture]||1700);
  }
  let last={forward:0,right:0,run:false,yaw:0};
  // In a dead spot the browser queues every step and sends them all at once
  // on recovery. Wait here instead of walking on and being pulled back.
  function stalled(now){
    if(!online||unconfirmed.length<inFlight){stalledAt=0;return false;}
    stalledAt||=now;
    if(now-stalledAt<8000)return true;
    unconfirmed=[];stalledAt=0;
    return false;
  }
  // Steps sent on a lost connection will never be answered.
  function resync(){
    unconfirmed=[];accumulated=stalledAt=0;dirty=turning=false;
  }
  function flush(now=performance.now()){
    if(!dirty||me.frozen||!onFoot(me)||stalled(now))return;
    sentAt=now;
    const input={...last,yaw,dt:Math.min(.2,Math.max(.001,accumulated)),seq:++sequence,type:'move'};
    accumulated=0;dirty=false;
    if(!online)return;
    unconfirmed.push(input);
    send(input);
  }
  function rotate(amount){
    if(me.frozen||!onFoot(me))return;
    me.yaw=yaw=wrap(yaw+amount);turning=true;
  }
  function advance(input,dt,now){
    if(me.frozen||!onFoot(me))return;
    if(now<me.downUntil){turning=false;return;}
    if(input.turn)rotate(input.turn*dt*2.32);
    if(stalled(now))return;
    const {forward,right,run}=input;
    if(forward||right||turning){
      if(forward||right)me.braced=false;
      last={forward,right,run,yaw};
      dirty=true;
      const next=stepWalk(sys,me,last,dt);
      if(Math.hypot(next.x-me.x,next.z-me.z)>.0001){
        me.stride=(me.stride||0)+dt*(run?13:9);
        me.walkUntil=now+125;
      }
      Object.assign(me,next);
      accumulated+=dt;
    }
    if(now-sentAt>=99)flush(now);
    turning=false;
  }
  function change(mode,id){
    if(me.mode==='station'||mode==='station')return;
    if(mode===me.mode&&mode!=='sit')return;
    flush();
    if(online){send({type:'place',mode,seat:id});return;}
    const chair=resolveSeat(sys,id);
    if(mode==='sit'&&(!chair||!canSit(sys,me,chair)))return;
    const pose=mode==='sit'?chair:me.mode==='sit'?standAt(sys,me.seat):me;
    accept({...me,mode,seat:mode==='sit'?id:null,x:pose.x,z:pose.z,yaw:pose.yaw},0);
  }
  function nearby(side){
    if(me.mode==='station')return;
    const taken=new Set([...remotes.values()].map(p=>p.seat));
    const dist=s=>Math.hypot(s.x-me.x,s.z-me.z)+(s.window?0:1.2);
    return trainSeats(sys).filter(s=>(!side||s.side===side)&&!taken.has(s.id)&&canSit(sys,me,s))
      .sort((a,b)=>dist(a)-dist(b))[0];
  }
  return {reset,resync,advance,emote,rotate,flush,snapshot,accept,change,nearby,
    get self(){return me;},get others(){return [...remotes.values()];}};
}
