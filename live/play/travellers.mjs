import * as T from 'three';
import {crowdAt} from './crowd.mjs';
import { createAvatar } from './avatars.mjs?v=2027010112';
import { bodyMotion } from './motion.mjs?v=2027010112';
import { disposeTree } from './corridor.mjs';
import { trainSeats, canSit, seatEye } from './walk.mjs';

// The same bodies can be used by the carriage and the outdoor camera.
// Only a third-person camera requests its own body with t.showSelf.
// Fade contact shadows at the edge of the footprint, independent of light
// direction. Position each shadow in platform space so it stays on the floor.
function footprint(){
  const shadow=new T.Mesh(new T.PlaneGeometry(.93,.57),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){float a=1.-smoothstep(.07,.5,distance(v,vec2(.5)));gl_FragColor=vec4(.025,.047,.052,.42*a);}'
  }));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.031;
  return shadow;
}

export function peopleInCoach(parent,sys){
  const live=new Map(),chairs=trainSeats(sys);
  const floors=new T.Vector3(),direction=new T.Vector3(),worldToCoach=new T.Matrix4();
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let current,eye,eyeMoving=false;
  function update(t,visible,dt,now){
    current=t.self;
    const outside=current?.mode==='station';
    let animating=visible&&(current?.mode==='walk'||outside)&&eyeMoving;
    const seen=new Set();
    const incognito=!!(outside||t.explore);
    const people=t.showSelf&&current?[current,...(t.others||[])]:[...(t.others||[])];
    if(incognito&&visible){
      const clock=now+(t.clockOffset||0);
      const room=outside?{station:current.station||t.village}:{train:true,sys,people:[current,...people]};
      for(const p of crowdAt(room,clock)){
        if(p.until){p.until+=now-clock;p.gestureAt+=now-clock;}
        people.push(p);
      }
    }
    for(const p of people){
      const own=p.id===current?.id;
      if(own&&!t.showSelf||seen.has(p.id)||p.mode==='cab'||incognito&&p.away)continue;
      if((p.mode==='station')!==outside||outside&&p.station!==(current.station||t.village))continue;
      let entry=live.get(p.id);
      if(incognito){
        const gap=Math.hypot(p.x-current.x,p.z-current.z);
        if(!entry&&(!visible||gap>(outside?37:14)))continue;
        // Keep actors around while turning or walking between adjacent coaches.
        if(gap>(outside?44:21))continue;
      }
      seen.add(p.id);
      const look=[p.outfit,p.hat,p.bag,p.driver,p.name].join('/');
      if(entry&&entry.look!==look){
        disposeTree(entry.group);
        entry=null;
      }
      if(!entry){
        const avatar=createAvatar(incognito?{...p,incognito}:p);
        if(incognito){
          avatar.shadow=footprint();
          avatar.group.add(avatar.shadow);
        }
        avatar.group.name='rider-'+p.id;
        parent.add(avatar.group);
        entry={...avatar,look,x:p.x,y:p.y||0,z:p.z,yaw:p.yaw,mode:p.mode};
        live.set(p.id,entry);
      }
      const a=entry;
      // Smooth the gaps between packets without interpolating through a seat.
      const body=bodyMotion(p,now);
      const snap=own||p.walking!=null||p.mode!==a.mode||!visible||(!body.down&&Math.hypot(p.x-a.x,p.z-a.z)>2);
      const k=snap?1:1-Math.exp(-dt*(body.down?10:17));
      const dist=Math.hypot(p.x-a.x,p.z-a.z),angle=p.yaw-a.yaw;
      const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
      const moving=!body.down&&(p.walking??(own?dist>.001||now<p.walkUntil:!snap&&dist>.014));
      a.x+=(p.x-a.x)*k;a.y+=((p.y||0)-a.y)*k;a.z+=(p.z-a.z)*k;a.yaw+=turn*k;
      a.mode=p.mode;
      a.group.position.set(a.x,outside?a.y:0,a.z);
      a.group.rotation.y=a.yaw;
      const gap=current?Math.hypot(a.x-current.x,a.z-current.z):6;
      a.group.visible=visible&&(own||gap>(incognito?.59:.29))&&(!incognito||gap<(outside?36:13.6));
      if(a.shadow)a.shadow.visible=p.mode!=='sit'&&(Math.abs(a.y)<.03||a.y< -4.28);
      if(incognito){
        const tint=t.light==='night'?0x8797ba:t.light==='sunset'?0xffc28f:t.weather==='rain'?0xb3c3d1:0xfff6eb;
        a.mesh.material.color.setHex(tint);
        // A person seated in a coach has their hips on the cushion.
        if(p.mode==='sit')a.group.position.y-=.12;
      }
      if(a.label){
        const s=t.shift,r=s?.roster?.find(r=>r.id===p.id);
        const role=r?.out?'出局':s?.mode==='versus'?(r?.team?'藍隊':'橘隊'):
          s?.mode==='hide'?(r?.seeker?'鬼':'躲藏'):s?.mode==='rush'&&p.braced&&!p.carry?'接餐':'';
        a.label.setRole(role);
        a.label.visible=!own&&gap>.7&&gap<(outside?14:9);
      }
      if(!a.group.visible)continue;
      const gesture=!body.down&&now<p.until?p.gesture:null;
      const active=a.update({...body,moving,speed:moving?Math.min(3.4,dist*k/Math.max(dt,.001)):0,
        seated:p.mode==='sit',gesture},dt,now);
      if(active||gesture||dist>.002||Math.abs(turn)>.002)animating=true;
    }
    for(const [id,a] of live)if(!seen.has(id)){
      disposeTree(a.group);live.delete(id);
    }
    return animating;
  }
  function pick(raycaster){
    let best;
    for(const person of live.values()){
      if(!person.group.visible||person.mesh.userData.action!=='spot')continue;
      const hit=raycaster.intersectObject(person.mesh,false)[0];
      if(hit&&(!best||hit.distance<best.distance))best=hit;
    }
    return best;
  }
  function pose(self,now){
    if(self.mode==='sit')return seatEye(sys,self.seat);
    const body=bodyMotion(self,now);
    const {fall,down,impact,dir,action,actionAge}=body;
    const previous=eye?.person===self&&now-eye.time<350;
    if(!previous)eye={person:self,x:self.x,z:self.z,brace:+body.braced,time:now};
    // The server owns the landing point. Ease only the eye toward it while
    // falling so invalid intermediate positions never enter the walk model.
    const k=1-Math.exp(-Math.max(0,now-eye.time)*.016);
    const slide=down&&!reduced?k:1;
    eye.time=now;
    eye.x+=(self.x-eye.x)*slide;eye.z+=(self.z-eye.z)*slide;
    eye.brace+=(+body.braced-eye.brace)*k;
    eyeMoving=down||!!action||Math.abs(eye.brace-Number(body.braced))>.002;
    const moving=Math.min(1,Math.max(0,((self.walkUntil||0)-now)/125));
    const active=!down&&now<self.until;
    const jump=active&&self.gesture==='jump'?Math.sin((now-self.gestureAt)*Math.PI/620)*.3:0;
    const dance=active&&self.gesture==='dance'?Math.sin((now-self.gestureAt)*.009):0;
    const recoil=!reduced&&['shove','push','throw','deliver'].includes(action)
      ?Math.sin(Math.PI*Math.min(1,actionAge/340)):0;
    const shake=reduced?0:impact;
    const tilt=dir*(fall*.17+shake*.052);
    return {x:eye.x,y:(self.mode==='station'?self.y||0:0)+1.49+moving*.024*Math.sin(self.stride||0)+jump+dance*.037
        -1.08*fall+.047*shake-.25*eye.brace-.044*recoil,
      z:eye.z,yaw:self.yaw,pitch:-.132+fall*.16+Math.cos(self.yaw)*tilt-.047*recoil,
      roll:reduced?0:dance*.038+tilt*(.66+.42*Math.sin(self.yaw)),fov:74};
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
  return {update,pose,chairAt,pick};
}
