// Prediction and server reconciliation share the same seat and wall constraints.
import { cabinLayout, canSit, spawnAt, standAt, stepWalk } from './walk.mjs';

const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
export function createMotion(send){
  let sys,online,me,sequence,yaw,accumulated,unconfirmed,turning,dirty,sentAt;
  const remotes=new Map();
  function reset(system,person,connected){
    sys=system;
    online=connected;
    me={...person};
    sequence=person.seq||0;
    yaw=person.yaw;
    unconfirmed=[];
    accumulated=0;sentAt=-Infinity;
    turning=dirty=false;
    remotes.clear();
  }
  function accept(p,now){
    if(p.id!==me.id){
      const other=remotes.get(p.id);
      if(!other)remotes.set(p.id,{...p});
      else {
        if((other.seq||0)>(p.seq||0))return;
        Object.assign(other,p);
      }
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
    if(p.mode==='walk'){
      for(const input of unconfirmed)Object.assign(me,stepWalk(sys,me,input,input.dt));
      if(accumulated>0)Object.assign(me,stepWalk(sys,me,last,accumulated));
      me.yaw=yaw;
    }
    return changed;
  }
  function snapshot(people,now){
    const keep=new Set(people.map(p=>p.id));
    for(const id of remotes.keys())if(!keep.has(id))remotes.delete(id);
    let changed=false;
    for(const p of people)if(accept(p,now))changed=true;
    return changed;
  }
  function emote(id,gesture,now){
    const p=me.id===id?me:remotes.get(id);
    if(!p)return;
    p.gesture=gesture;p.gestureAt=now;
    p.until=now+({jump:620,dance:3800,throw:670,kick:610}[gesture]||1700);
  }
  let last={forward:0,right:0,run:false,yaw:0};
  function flush(now=performance.now()){
    if(!dirty||me.mode!=='walk')return;
    sentAt=now;
    const input={...last,yaw,dt:Math.min(.2,Math.max(.001,accumulated)),seq:++sequence,type:'move'};
    accumulated=0;dirty=false;
    if(!online)return;
    if(unconfirmed.length>=40)unconfirmed.shift();
    unconfirmed.push(input);
    send(input);
  }
  function rotate(amount){
    if(me.mode!=='walk')return;
    me.yaw=yaw=wrap(yaw+amount);turning=true;
  }
  function advance(input,dt,now){
    if(me.mode!=='walk')return;
    if(input.turn)rotate(input.turn*dt*2.32);
    const {forward,right,run}=input;
    if(forward||right||turning){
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
    if(mode===me.mode&&mode!=='sit')return;
    flush();
    if(online){send({type:'place',mode,seat:id});return;}
    const chair=cabinLayout(sys).seats.find(s=>s.id===id);
    if(mode==='sit'&&(!chair||!canSit(sys,me,chair)))return;
    const pose=mode==='sit'?chair:me.mode==='sit'?standAt(sys,me.seat):spawnAt(sys,0);
    accept({...me,mode,seat:mode==='sit'?id:null,x:pose.x,z:pose.z,yaw:pose.yaw},0);
  }
  function nearby(side){
    const taken=new Set([...remotes.values()].map(p=>p.seat));
    const dist=s=>Math.hypot(s.x-me.x,s.z-me.z)+(side&&!s.window?1:0);
    return cabinLayout(sys).seats.filter(s=>(!side||s.side===side)&&!taken.has(s.id)&&canSit(sys,me,s))
      .sort((a,b)=>dist(a)-dist(b))[0];
  }
  return {reset,advance,emote,rotate,flush,snapshot,accept,change,nearby,
    get self(){return me;},get others(){return [...remotes.values()];}};
}
