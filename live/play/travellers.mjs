import * as T from 'three';
import { createAvatar } from './avatars.mjs';
import { disposeTree } from './corridor.mjs';
import { cabinLayout, canSit, seatEye } from './walk.mjs';

// One local eye. Only other occupants have visible bodies in this view.
export function peopleInCoach(parent,sys){
  const live=new Map(),chairs=cabinLayout(sys).seats;
  const floors=new T.Vector3(),direction=new T.Vector3(),worldToCoach=new T.Matrix4();
  let current;
  function update(t,visible,dt,now){
    current=t.self;
    let animating=false;
    const seen=new Set();
    for(const p of t.others||[]){
      if(p.id===current?.id||p.mode==='cab')continue;
      seen.add(p.id);
      let entry=live.get(p.id);
      if(!entry){
        const avatar=createAvatar(p);
        avatar.group.name='rider-'+p.id;
        parent.add(avatar.group);
        entry={...avatar,x:p.x,z:p.z,yaw:p.yaw,mode:p.mode};
        live.set(p.id,entry);
      }
      const a=entry;
      // Smooth the gaps between packets without interpolating through a seat.
      const snap=p.mode!==a.mode||!visible||Math.hypot(p.x-a.x,p.z-a.z)>2;
      const k=snap?1:1-Math.exp(-dt*17);
      const dist=Math.hypot(p.x-a.x,p.z-a.z),angle=p.yaw-a.yaw;
      const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
      const moving=!snap&&dist>.014;
      a.x+=(p.x-a.x)*k;a.z+=(p.z-a.z)*k;a.yaw+=turn*k;
      a.mode=p.mode;
      a.group.position.set(a.x,0,a.z);
      a.group.rotation.y=a.yaw;
      const gap=current?Math.hypot(a.x-current.x,a.z-current.z):6;
      a.group.visible=visible&&gap>.29;
      if(a.label)a.label.visible=gap>.7&&gap<9;
      if(!a.group.visible)continue;
      const gesture=now<p.until?p.gesture:null;
      const active=a.update({moving,speed:moving?Math.min(3.4,dist*k/dt):0,
        seated:p.mode==='sit',gesture},dt,now);
      if(active||gesture||dist>.002||Math.abs(turn)>.002)animating=true;
    }
    for(const [id,a] of live)if(!seen.has(id)){
      disposeTree(a.group);live.delete(id);
    }
    return animating;
  }
  function pose(self,now){
    if(self.mode==='sit')return seatEye(sys,self.seat);
    const moving=Math.min(1,Math.max(0,((self.walkUntil||0)-now)/125));
    const active=now<self.until;
    const jump=active&&self.gesture==='jump'?Math.sin((now-self.gestureAt)*Math.PI/620)*.3:0;
    const dance=active&&self.gesture==='dance'?Math.sin((now-self.gestureAt)*.009):0;
    return {x:self.x,y:1.49+moving*.024*Math.sin(self.stride||0)+jump+dance*.037,
      z:self.z,yaw:self.yaw,pitch:-.132,roll:dance*.038,fov:74};
  }
  // A short ray in coach coordinates selects the actual row and seat that
  // was clicked. Reach is rechecked by the server when reserving the seat.
  function chairAt(ray){
    if(current?.mode!=='walk')return;
    worldToCoach.copy(parent.matrixWorld).invert();
    floors.copy(ray.origin).applyMatrix4(worldToCoach);
    direction.copy(ray.direction).transformDirection(worldToCoach);
    if(direction.y>-.12)return;
    let nearest=Infinity,chair;
    for(const s of chairs){
      if(!canSit(sys,current,s))continue;
      const dist=(.50-floors.y)/direction.y;
      const dx=floors.x+direction.x*dist-s.x,dz=floors.z+direction.z*dist-s.z;
      if(Math.abs(dx)<.264&&Math.abs(dz)<.38&&dist<nearest){nearest=dist;chair=s;}
    }
    return chair&&{action:'sit',itemId:chair.id,title:'坐下 · '+chair.label,distance:nearest};
  }
  return {update,pose,chairAt};
}
