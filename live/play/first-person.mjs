import * as T from 'three';
import { createCockpit } from './cockpit.mjs?v=2026123101';
import { createCarriage } from './carriage.mjs?v=2027010105';
import { createCorridor, disposeTree } from './corridor.mjs';
import { createPassingTrain } from './passing.mjs';
import { positionAt } from './line.mjs';
import { createToys } from './toys.mjs';
import { lifetime } from './interactions.mjs';
import { peopleInCoach } from './travellers.mjs?v=2027010105';
import { createShiftProps, createCustomers } from './shift-props.mjs?v=2027010105';
import { coachPitch, carNumber } from './walk.mjs';

const clamp=(lo,hi,v)=>Math.max(lo,Math.min(hi,v));

// All objects use metres and Y up. The front of a car points down its local -Z.
// Keep the driver's eye and the whole saloon in the train frame so a head turn
// changes the view through the windows, not the orientation of the tracks.
export function buildView(scene,net,trip,asset,refresh){
  scene.background=new T.Color(0xc6e8f8);
  scene.fog=new T.FogExp2(0xc2e3ee,.0047);
  const sun=new T.DirectionalLight(0xfff0d6,2.05);
  sun.position.set(-210,280,120);
  scene.add(sun,new T.HemisphereLight(0xfffaff,0xcad2d8,1.93));
  const line=createCorridor(scene,trip,net,asset,refresh);
  const passing=new Map();
  function traffic(t,d,trains,now){
    const seen=new Set();
    for(const other of trains){
      if(other.sys!==t.sys||other.id===t.id)continue;
      const s=t.path.oncoming(other.path,positionAt(other,now));
      if(s===null||s-d>420||s-d< -240)continue;
      seen.add(other.id);
      let vehicle=passing.get(other.id);
      if(!vehicle){
        vehicle=createPassingTrain(other.sys);
        vehicle.name='player-'+other.id;
        passing.set(other.id,vehicle);
        scene.add(vehicle);
      }
      // Nose towards decreasing route metres. Articulate each car on bends.
      vehicle.userData.cars.forEach((car,i)=>{
        const p=line.pose(s+10+20*i,-4.05);
        car.position.set(p.x,0,p.z);
        car.rotation.y=p.yaw+Math.PI;
      });
    }
    for(const [id,vehicle] of passing)if(!seen.has(id)){
      disposeTree(vehicle);
      passing.delete(id);
    }
  }
  const camera=new T.PerspectiveCamera(62,1,.038,1650);
  const cab=createCockpit(trip.sys);
  const interior=new T.Group();
  const travellers=peopleInCoach(interior,trip.sys);
  const customers=createCustomers(interior,trip.sys);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let warnedAt=0,impact=0;
  interior.add(cab.group,camera);
  scene.add(interior);
  const toys=createToys();
  interior.add(toys.group);
  let props;
  let coach=null,view='',aspect=0,last=0,animating=false;
  function place(t,d,mode,w,h,look=0,tilt=0,trains=[],now=0){
    const dt=clamp(.001,.06,(now-last)/1000);
    last=now;
    line.update(d);
    traffic(t,d,trains,now);
    const driving=mode==='cab';
    if(!driving&&!coach){
      coach=createCarriage(t.sys);
      interior.add(coach.group);
    }
    if(coach)coach.group.visible=!driving;
    cab.group.visible=driving;
    // Follow the rail tangent under the passenger. Pivot around the eye so
    // the floor, avatars and tray stay together as the train rounds a bend.
    const pose=driving?{x:0,y:0,z:0,yaw:0,pitch:-.055,fov:62}
      :(mode==='walk'||mode==='sit')&&t.self?travellers.pose(t.self,now):coach.pose(mode);
    const pivot=t.self&&!driving?pose.z:0;
    const {x,z,yaw}=line.pose(driving?d:d-16-coachPitch-pivot,driving?-.38:0);
    const sway=Math.min(1,t.speed/90);
    interior.position.set(x-pivot*Math.sin(yaw),(driving?2.73:1.23)+.006*sway*Math.sin(d*.32),z-pivot*Math.cos(yaw));
    interior.rotation.y=yaw;
    if(mode!==view||aspect!==w/h){
      aspect=w/h;view=mode;
      camera.aspect=aspect;
      const widest=t.sys==='trtc'&&aspect<.62?82:76;
      camera.fov=mode==='walk'?clamp(54,widest,pose.fov-24*(aspect-1.6)):pose.fov;
      camera.updateProjectionMatrix();
      if(driving)cab.resize?.(aspect);
    }
    toys.group.visible=!driving;
    const clock=now+(t.clockOffset||0),s=t.shift;
    const warning=s?.mode==='survival'&&!s.finished&&!s.waiting&&s.nextImpact&&
      clock>=s.nextImpact-(s.forceMove?8000:3000)&&clock<s.nextImpact;
    const danger=warning?s.impactCar:0;
    const sunset=s?.endsAt&&!s.waiting?clamp(0,1,(clock-s.start)/(s.endsAt-s.start)):0;
    sun.color.setRGB(1,.871-.32*sunset,.672-.4*sunset);
    sun.position.y=280-210*sunset;
    animating=driving?cab.update(t,dt):coach.update(t.props||{light:true},dt,pose.z,{
      clock,sunset,danger,force:s?.forceMove,braced:t.self?.braced,eye:pose.z,
      disco:t.props?.disco,tunnel:scene.fog.density>.008
    });
    if(!reduced&&s?.mode==='survival'&&!s.waiting&&!driving){
      if(warning){
        warnedAt=s.nextImpact;impact=danger;
        animating=true;
      }
      const age=clock-warnedAt;
      if(warnedAt&&age>=0&&age<510&&impact===carNumber(pose.z)){
        pose.roll=(pose.roll||0)+.059*Math.sin(age*.034)*Math.exp(-age*.006);
        animating=true;
      }
    }else warnedAt=0;
    if(travellers.update(t,!driving,dt,now))animating=true;
    if(!driving&&(now<t.self?.walkUntil||now<t.self?.until))animating=true;
    if(!driving){
      const items=(t.items||[]).filter(item=>clock-item.born<lifetime);
      animating=toys.update(items,clock,t.sys)||animating||items.length>0;
    }else if(toys.group.children.length)toys.update([],now,t.sys);
    camera.position.set(pose.x,pose.y,pose.z);
    camera.rotation.set(pose.pitch+tilt,pose.yaw+look,pose.roll||0,'YXZ');
    if(!driving)coach.clip(camera);
    if(customers(t,camera,now,!driving))animating=true;
    if(t.shift&&!driving){
      if(!props){props=createShiftProps();interior.add(props.group);}
      props.group.visible=true;
      animating=props.update(t.shift,clock,t.sys,t.self,t.others,camera)||animating;
    }else if(props)props.group.visible=false;
    return camera;
  }
  const ray=new T.Raycaster();
  function pick(x,y){
    const candidates=[];
    interior.traverseVisible(obj=>{
      if(obj.isMesh&&obj.userData.action)candidates.push(obj);
    });
    ray.setFromCamera({x,y},camera);
    ray.far=view==='walk'||view==='sit'?4.5:Infinity;
    const hit=ray.intersectObjects(candidates,false)[0];
    if(['kick','shift','shove'].includes(hit?.object.userData.action)||view!=='walk')return hit?.object.userData;
    const chair=travellers.chairAt(ray.ray);
    if(chair&&(!hit||hit.distance>chair.distance))return chair;
    return hit?.distance<4.5?hit.object.userData:undefined;
  }
  return {place,pick,get animating(){return animating;},dispose(){props?.dispose();line.dispose();disposeTree(scene);}};
}

// One renderer per tab, reused on route changes. No simulation runs here.
export function createView(canvas,net,asset,onError,onTouch,onRotate,notice){
  const touch=matchMedia('(pointer:coarse)').matches;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:touch?'default':'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene,model,routeKey,t,others=[],mode='cab',visible=false,look=0,tilt=0,drag,frame,broken=false,previous=0;
  let lost=false,timeout,scale=touch?1.4:1.6,slow=0;
  function wake(){
    if(!frame&&visible&&!lost&&!broken&&!document.hidden)frame=requestAnimationFrame(paint);
  }
  function fail(err){
    broken=true;
    onError(err);
  }
  function paint(now){
    frame=0;
    if(!t||!visible||document.hidden||broken||lost)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    try{
      const key=[t.sys,t.from,t.to].join('/');
      if(key!==routeKey){
        model?.dispose();
        scene=new T.Scene();
        model=buildView(scene,net,t,asset,wake);
        routeKey=key;
      }
      const dpr=Math.min(scale,window.devicePixelRatio||1,Math.sqrt((touch?1050000:2200000)/(w*h)));
      const px=Math.floor(w*dpr),py=Math.floor(h*dpr);
      if(canvas.width!==px||canvas.height!==py)renderer.setSize(px,py,false);
      const s=positionAt(t,now);
      const moving=(now<t.received+505&&t.start!==t.pos)||
        others.some(v=>v.start!==v.pos&&now<v.received+505);
      if(!(moving||model.animating)||now-previous>=(reduce?40:15)||drag){
        const cam=model.place(t,s,mode,w,h,look,tilt,others,now);
        renderer.render(scene,cam);
        if(touch&&moving&&now-previous>45&&now-previous<300){
          if(++slow>22){scale=Math.max(1,scale-.2);slow=0;}
        }else slow=Math.max(0,slow-1);
        previous=now;
      }
      if(moving||model.animating)wake();
    }catch(err){fail(err);}
  }
  function reset(){look=tilt=0;wake();}
  function pan(dx,dy){
    if(mode==='walk')onRotate(dx);
    else {
      const range=mode==='cab'?.42:mode==='sit'?2.35:1.27;
      look=clamp(-range,range,look+dx);
    }
    tilt=mode==='walk'||mode==='sit'?clamp(-1.20,1.1,tilt+dy):clamp(-.47,.37,tilt+dy);
    wake();
  }
  function target(e){
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)*2/canvas.clientWidth-1,y=1-(e.clientY-r.top)*2/canvas.clientHeight;
    return {x,y,hit:model?.pick(x,y)};
  }
  const tips={light:'車內照明',horn:'按喇叭',wiper:'雨刷',power:'加速',brake:'煞停',disco:'派對燈',
    shadeL:'拉動左窗簾',shadeR:'拉動右窗簾',tray:'收放餐桌',kick:'踢回去！'};
  canvas.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,moved:false};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag){
      if(e.pointerType==='mouse'){
        const hit=target(e).hit;
        canvas.style.cursor=hit?.action?'pointer':'grab';
        canvas.title=hit?.title||tips[hit?.action]||'';
      }
      return;
    }
    if(!canvas.hasPointerCapture(e.pointerId))return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    drag.moved=true;
    const walk=mode==='walk'||mode==='sit';
    pan((e.clientX-drag.x)*(walk?4.4:1.9)/canvas.clientWidth,(e.clientY-drag.y)*(walk?2.35:1.4)/canvas.clientHeight);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.moved||!canvas.hasPointerCapture(e.pointerId))return;
    const {x,y,hit}=target(e);
    if(hit)onTouch(hit.action,x,hit.itemId);
    else if(mode==='aisle'&&y<.55)onTouch('throw',x);
  });
  canvas.addEventListener('lostpointercapture',()=>drag=null);
  canvas.addEventListener('dblclick',e=>{if(!target(e).hit)reset();});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();lost=true;drag=null;
    scale=1;notice('正在恢復 3D 畫面…');
    clearTimeout(timeout);
    timeout=setTimeout(()=>fail(new Error('WebGL restore timeout')),10000);
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    clearTimeout(timeout);lost=false;
    if(!broken){notice('3D 畫面已恢復');wake();}
  });
  const resize=new ResizeObserver(wake);
  resize.observe(canvas);
  document.addEventListener('visibilitychange',wake);
  return {
    dispose(){
      broken=true;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener('visibilitychange',wake);
      model?.dispose();
      renderer.dispose();
    },
    set(train,seat,open,trains=[]){
      if(train?.id!==t?.id||seat!==mode)reset();
      t=train;mode=seat;visible=open;
      // Leave the GPU asleep at the platform when distant trains move.
      others=trains.filter(v=>{
        if(v.sys!==t.sys||v.id===t.id)return false;
        const start=t.path.oncoming(v.path,v.start),end=t.path.oncoming(v.path,v.pos);
        return (start===null||start>=t.start-240)&&(end===null||end<=t.pos+420)&&
          (start!==null||end!==null);
      });
      if(open)wake();
    },
    pan,reset,wake,get pitch(){return tilt;}
  };
}
