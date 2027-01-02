import * as T from 'three';
import {createAvatar} from './avatars.mjs?v=2027010201';
import { createVillage } from './village.mjs?v=2027010112';
import { createCockpit, operatorSeat } from './cockpit.mjs?v=2027010201';
import { createCarriage } from './carriage.mjs?v=2027010111';
import { createCorridor, disposeTree } from './corridor.mjs?v=2027010111';
import { createPassingTrain } from './passing.mjs';
import { positionAt } from './line.mjs';
import { createToys } from './toys.mjs';
import { lifetime } from './interactions.mjs';
import { peopleInCoach } from './travellers.mjs?v=2027010201';
import { createShiftProps, createCustomers } from './shift-props.mjs?v=2027010201';
import { coachPitch, carNumber } from './walk.mjs';

const clamp=(lo,hi,v)=>Math.max(lo,Math.min(hi,v));

// Local rain volume. Leave the carriage and covered platforms dry.
function rainVolume(parent,coach=false){
  const n=850,points=new Float32Array(n*6);
  for(let i=0;i<points.length;i+=6){
    let x=17*(Math.random()-.5);
    if(coach&&Math.abs(x)<1.7)x+=Math.sign(x)*1.7;
    const y=Math.random()*9,z=24*(Math.random()-.5);
    points.set([x,y,z,x-.026,y-.27,z],i);
  }
  const geometry=new T.BufferGeometry();
  const attr=new T.BufferAttribute(points,3);
  geometry.setAttribute('position',attr);
  const drops=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xe9f8ff,transparent:true,opacity:.48,depthWrite:false}));
  drops.frustumCulled=false;
  parent.add(drops);
  return (enabled,dt,p)=>{
    drops.visible=!!enabled;
    if(!enabled)return;
    drops.position.set(coach?0:p.x,-.1,p.z);
    for(let i=1;i<points.length;i+=6){
      const y=(points[i]+9-dt*10)%9;
      points[i]=y;points[i+3]=y-.27;
    }
    attr.needsUpdate=true;
  };
}

function stationView(scene,id,asset,wake){
  const village=createVillage(scene,id,asset,wake);
  const camera=new T.PerspectiveCamera(76,1,.04,720);
  const walkers=peopleInCoach(scene,'tra');
  const rain=rainVolume(scene);
  const ray=new T.Raycaster(),hit=new T.Vector3();
  const destinations=[
    ['stamp','紀念章台',-5,1,19,1.5,2.2,2.2],
    ['hall','候車室',-10.45,.55,-5.2,3.6,1.2,1.25],
    ['shop','車站商店',-13.6,2,3,1.7,4.3,4.8],
    ['vista','稻田展望台',13.3,1,11,1.2,2,1.4],
    ['train','乘車處',1.6,1.44,-5,3,3.2,60],
  ].map(([itemId,title,x,y,z,a,b,c])=>({itemId,title,action:'landmark',
    box:new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(a,b,c))}));
  let paused=false,docked=false;
  function pick(x,y){
    ray.setFromCamera({x,y},camera);
    ray.far=14;
    const guest=walkers.pick(ray);
    if(paused)return guest?.object.userData;
    let distance=22,picked;
    for(const item of destinations){
      if(item.itemId==='train'&&!docked)continue;
      if(!ray.ray.intersectBox(item.box,hit))continue;
      const d=hit.distanceTo(camera.position);
      if(d<distance){distance=d;picked=item;}
    }
    return guest&&guest.distance<distance?guest.object.userData:picked;
  }
  let last=0,active=false;
  function place(t,d,mode,w,h,look,tilt,trains,now){
    const dt=clamp(.001,.08,(now-last)/1000);
    last=now;
    const p=t.self,pose=walkers.pose(p,now);
    const wet=t.weather==='rain'&&p.y>=0&&(p.x>-.2||p.z< -6||p.z>7);
    const remaining=clamp(0,1,(t.trainDue-now)/4000);
    const trainOffset=remaining>0?-90*remaining*remaining:0;
    paused=t.rest||t.zoom||p.y<0;docked=!remaining;
    village.update({now,light:t.light,weather:t.weather,position:p,trainVisible:true,trainOffset});
    rain(wet,dt,p);
    active=walkers.update(t,true,dt,now)||wet||now<t.trainDue+650||now<p.until||now<p.walkUntil;
    camera.aspect=w/h;
    camera.fov=(t.zoom?39:w<h?80:66);
    camera.updateProjectionMatrix();
    let yaw=pose.yaw;
    if(t.zoom){
      camera.position.set(14.18,1.82,11);yaw=-Math.PI/2;
    }else if(t.rest==='hall'){
      camera.position.set(-10.5,1.23,-4.97);yaw=Math.PI;
    }else if(t.rest==='bench'){
      camera.position.set(-5.02,1.23,25.5);yaw=-Math.PI/2;
    }else camera.position.set(pose.x,t.rest?pose.y-.36:pose.y+.06,pose.z);
    camera.rotation.set((t.pitch??-.035)+tilt,yaw+look,pose.roll,'YXZ');
    return camera;
  }
  return {place,pick,get animating(){return active;},
    dispose(){village.dispose?.();disposeTree(scene);}};
}

// All objects use metres and Y up. The front of a car points down its local -Z.
// Keep the driver's eye and the whole saloon in the train frame so a head turn
// changes the view through the windows, not the orientation of the tracks.
export function buildView(scene,net,trip,asset,refresh){
  scene.background=new T.Color(0xc6e8f8);
  scene.fog=new T.FogExp2(0xc2e3ee,.0047);
  const sun=new T.DirectionalLight(0xfff0d6,2.05);
  sun.position.set(-210,280,120);
  const ambient=new T.HemisphereLight(0xfffaff,0xcad2d8,1.93);
  scene.add(sun,ambient);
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
  const rain=trip.explore?rainVolume(interior,true):null;
  const travellers=peopleInCoach(interior,trip.sys);
  const customers=createCustomers(interior,trip.sys);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let warnedAt=0,impact=0;
  interior.add(cab.group,camera);
  scene.add(interior);
  const toys=createToys();
  interior.add(toys.group);
  let props,conductor,watching=false,lastNotch,reachAt=-Infinity;
  let coach=null,view='',aspect=0,last=0,animating=false;
  function place(t,d,mode,w,h,look=0,tilt=0,trains=[],now=0){
    const dt=clamp(.001,.06,(now-last)/1000);
    last=now;
    line.update(d);
    traffic(t,d,trains,now);
    watching=mode==='watch';
    const driving=mode==='cab'||watching;
    if(watching){
      if(!conductor){
        conductor=createAvatar({id:'operator',name:'司機',driver:true,incognito:true});
        conductor.group.position.set(0,-1.45,-.32);
        conductor.seat=operatorSeat(interior);
        conductor.seat.position.copy(conductor.group.position);
        interior.add(conductor.group);
        lastNotch=t.level;
      }
      // The uniform stays the same when someone takes the controls. Only
      // the work at the desk (power changes and horn) gives them away.
      if(lastNotch!==t.level){lastNotch=t.level;reachAt=now;}
      const age=now-reachAt;
      conductor.update({seated:true,action:age<560?'take':null,actionAge:age},dt,now);
      conductor.group.rotation.y=.11*Math.sin(now*.0013)+(t.hornUntil>now?-.34:0);
    }
    if(conductor)conductor.seat.visible=conductor.group.visible=watching;
    if(!driving&&!coach){
      coach=createCarriage(t.sys,t.explore);
      interior.add(coach.group);
    }
    if(coach)coach.group.visible=!driving;
    cab.group.visible=driving;
    // Follow the rail tangent under the passenger. Pivot around the eye so
    // the floor, avatars and tray stay together as the train rounds a bend.
    const pose=watching?{x:.46,y:.16,z:.77,yaw:.29,pitch:-.27,fov:76}:driving?{x:0,y:0,z:0,yaw:0,pitch:-.055,fov:62}
      :(mode==='walk'||mode==='sit')&&t.self?travellers.pose(t.self,now):coach.pose(mode);
    const pivot=t.self&&!driving?pose.z:0;
    const {x,z,yaw}=line.pose(driving?d:d-16-coachPitch-pivot,driving?-.38:0);
    const sway=Math.min(1,t.speed/90);
    interior.position.set(x-pivot*Math.sin(yaw),(driving?2.73:1.23)+.006*sway*Math.sin(d*.32),z-pivot*Math.cos(yaw));
    interior.rotation.y=yaw;
    if(mode!==view||aspect!==w/h){
      aspect=w/h;view=mode;
      camera.aspect=aspect;
      const widest=t.explore&&aspect<.8?82:t.sys==='trtc'&&aspect<.62?82:76;
      camera.fov=mode==='walk'?clamp(54,widest,pose.fov-24*(aspect-1.6)):pose.fov;
      camera.updateProjectionMatrix();
      if(driving)cab.resize?.(aspect);
    }
    toys.group.visible=!driving;
    const clock=now+(t.clockOffset||0),s=t.shift;
    const warning=s?.mode==='survival'&&!s.finished&&!s.waiting&&s.nextImpact&&
      clock>=s.nextImpact-(s.forceMove?8000:3000)&&clock<s.nextImpact;
    const danger=warning?s.impactCar:0;
    const sunset=t.light==='sunset'?1:s?.endsAt&&!s.waiting?clamp(0,1,(clock-s.start)/(s.endsAt-s.start)):0;
    sun.color.setRGB(1,.871-.32*sunset,.672-.4*sunset);
    sun.position.y=280-210*sunset;
    if(t.explore){
      const night=t.light==='night',gold=t.light==='sunset',wet=t.weather==='rain';
      line.lighting(t.light,wet);
      sun.intensity=night?.24:wet?.7:2.05;
      sun.color.setHex(night?0x8aabff:gold?0xff985e:0xfff0d6);
      ambient.intensity=night?1.08:1.93;
      ambient.color.setHex(night?0xb4cbff:gold?0xffdfcb:0xfffaff);
      rain(wet&&scene.fog.density<.008,dt,pose);
    }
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
    if(watching&&now-reachAt<600||t.explore&&t.weather==='rain')animating=true;
    if(travellers.update(t,!driving,dt,now))animating=true;
    if(!driving&&(now<t.self?.walkUntil||now<t.self?.until))animating=true;
    if(!driving){
      const items=(t.items||[]).filter(item=>clock-item.born<lifetime);
      animating=toys.update(items,clock,t.sys)||animating||items.length>0;
    }else if(toys.group.children.length)toys.update([],now,t.sys);
    camera.position.set(pose.x,pose.y,pose.z);
    camera.rotation.set(pose.pitch+tilt,pose.yaw+look,pose.roll||0,'YXZ');
    if(!driving)coach.clip(camera);
    if(!t.explore&&customers(t,camera,now,!driving))animating=true;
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
    if(watching){
      ray.far=4;
      return ray.intersectObject(conductor.mesh,false).length?{action:'spot',itemId:'cab',title:'觀察司機'}:undefined;
    }
    ray.far=view==='walk'||view==='sit'?4.5:Infinity;
    if(trip.explore&&view!=='cab'){
      ray.far=13.6;
      const guest=travellers.pick(ray);
      if(guest)return guest.object.userData;
      ray.far=4.5;
    }
    const hit=ray.intersectObjects(candidates,false)[0];
    if(['kick','shift','shove'].includes(hit?.object.userData.action)||view!=='walk')return hit?.object.userData;
    const chair=travellers.chairAt(ray.ray);
    if(chair&&(!hit||hit.distance>chair.distance))return chair;
    return hit?.distance<4.5?hit.object.userData:undefined;
  }
  return {place,pick,get animating(){return animating;},dispose(){props?.dispose();line.dispose();disposeTree(scene);}};
}

// Only pointers which start on the canvas belong to the camera. In
// particular, the joystick can keep its own capture on the other thumb.
export function bindLook(canvas,{mode,pan,tap,hover,level,reset}){
  const fingers=new Map(),events=new AbortController();
  const listen=(target,name,fn,capture=false)=>target.addEventListener(name,fn,{capture,signal:events.signal});
  const doubleDelay=250,slop=7;
  let owner,pending,lastTouch=-Infinity,sensitivity=1,invertX=false,invertY=false;
  function configureLook(settings={}){
    if(Number.isFinite(settings.sensitivity))sensitivity=clamp(.25,3,settings.sensitivity);
    if(typeof settings.invertX==='boolean')invertX=settings.invertX;
    if(typeof settings.invertY==='boolean')invertY=settings.invertY;
  }
  function forgetTap(){
    if(pending)clearTimeout(pending.timer);
    pending=null;
  }
  function cancelLook(){
    forgetTap();
    owner=null;
    const ids=[...fingers.keys()];
    fingers.clear();
    for(const id of ids)if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  }
  function down(e){
    if(e.button!==0||fingers.has(e.pointerId))return;
    const direct=e.pointerType==='touch'||e.pointerType==='pen';
    if(owner&&(!owner.direct||!direct))return;
    const x=e.clientX,y=e.clientY;
    const twice=direct&&pending&&e.timeStamp-pending.time<=doubleDelay&&Math.hypot(x-pending.x,y-pending.y)<=30;
    forgetTap();
    const finger={x,y,direct,twice,start:e.timeStamp,noTap:!!owner,moved:false};
    if(owner)owner.noTap=true;
    else owner=finger;
    fingers.set(e.pointerId,finger);
    canvas.setPointerCapture(e.pointerId);
    if(direct){
      lastTouch=performance.now();
      e.preventDefault();
    }
  }
  function drag(e,finger){
    const x=e.clientX,y=e.clientY;
    let dx=x-finger.x,dy=y-finger.y;
    if(finger!==owner){
      // Rebase a waiting finger continuously. If it takes over, the first
      // delta starts here, never at the old owner's last screen position.
      finger.x=x;finger.y=y;
      return;
    }
    if(!finger.moved){
      const length=Math.hypot(dx,dy);
      if(finger.direct&&length>5)finger.noTap=true;
      if(length<(finger.direct?slop:6))return;
      finger.moved=true;
      if(finger.direct){
        dx*=1-slop/length;
        dy*=1-slop/length;
      }
    }
    finger.x=x;finger.y=y;
    if(!dx&&!dy)return;
    const view=mode();
    if(finger.direct){
      // Radians per CSS pixel, independent of orientation and render scale.
      // In this world positive yaw is left, positive pitch is up.
      const gain=.0044*sensitivity*(view==='zoom'?.5:view==='cab'?.6:1);
      pan(dx*gain*(invertX?1:-1),dy*gain*(invertY?1:-1));
    }else{
      const walk=['walk','sit','station','zoom'].includes(view);
      pan(dx*(walk?4.4:1.9)/canvas.clientWidth,dy*(walk?2.35:1.4)/canvas.clientHeight);
    }
  }
  function move(e){
    const finger=fingers.get(e.pointerId);
    if(finger)drag(e,finger);
    else if(!owner&&e.pointerType==='mouse')hover(e);
  }
  function end(e){
    const finger=fingers.get(e.pointerId);
    if(!finger)return;
    const released=e.type==='pointerup';
    // Fast swipes can arrive with just a down and an up.
    if(released&&finger.direct)drag(e,finger);
    fingers.delete(e.pointerId);
    if(owner!==finger)return;
    owner=fingers.values().next().value;
    if(!released||finger.noTap||finger.moved)return;
    if(!finger.direct){tap(e)?.();return;}
    if(e.timeStamp-finger.start>350)return;
    if(finger.twice){level();return;}
    // Resolve the exact hit now, but let a second tap cancel boarding,
    // sitting or using an object. Ignore the action if a panel covered it.
    const action=tap(e),x=e.clientX,y=e.clientY;
    const timer=setTimeout(()=>{
      pending=null;
      if(action&&document.elementFromPoint(x,y)===canvas)action();
    },doubleDelay);
    pending={x,y,time:e.timeStamp,timer};
  }
  listen(canvas,'pointerdown',down);
  listen(canvas,'pointermove',move);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,end);
  listen(canvas,'dblclick',e=>{
    if(performance.now()-lastTouch>500&&!tap(e))reset();
  });
  listen(window,'pointerdown',e=>{
    if(e.target===canvas)return;
    forgetTap();
    if(owner)owner.noTap=true;
  },true);
  listen(window,'blur',cancelLook);
  listen(document,'visibilitychange',cancelLook);
  return {configureLook,cancelLook,get active(){return !!owner;},
    dispose(){cancelLook();events.abort();}};
}

// One renderer per tab, reused on route changes. No simulation runs here.
export function createView(canvas,net,asset,onError,onTouch,onRotate,notice){
  const touch=matchMedia('(pointer:coarse)').matches;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:touch?'default':'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastCamera,scene,model,routeKey,t,others=[],mode='cab',visible=false,look=0,tilt=0,frame,broken=false,previous=0;
  let idle, lost=false,timeout,scale=touch?1.4:1.6,slow=0;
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
      const key=t.village?'station/'+t.village:[t.sys,t.from,t.to,t.explore].join('/');
      if(key!==routeKey){
        model?.dispose();
        scene=new T.Scene();
        lastCamera=null;
        model=t.village?stationView(scene,t.village,asset,wake):buildView(scene,net,t,asset,wake);
        routeKey=key;
      }
      const dpr=Math.min(scale,window.devicePixelRatio||1,Math.sqrt((touch?1050000:2200000)/(w*h)));
      const px=Math.floor(w*dpr),py=Math.floor(h*dpr);
      if(canvas.width!==px||canvas.height!==py)renderer.setSize(px,py,false);
      const s=t.village?0:positionAt(t,now);
      const moving=(now<t.received+505&&t.start!==t.pos)||
        others.some(v=>v.start!==v.pos&&now<v.received+505);
      if(!(moving||model.animating)||now-previous>=(reduce?40:15)||input.active){
        const cam=model.place(t,s,mode,w,h,look,tilt,others,now);
        lastCamera=cam;
        renderer.render(scene,cam);
        if(touch&&(moving||t.village||t.explore)&&now-previous>45&&now-previous<300){
          if(++slow>22){scale=Math.max(1,scale-.2);slow=0;}
        }else slow=Math.max(0,slow-1);
        previous=now;
      }
      clearTimeout(idle);
      if(moving||model.animating)wake();
      else if(t.village||t.explore)idle=setTimeout(wake,reduce?190:95);
    }catch(err){fail(err);}
  }
  function reset(){input.cancelLook();look=tilt=0;wake();}
  function pan(dx,dy){
    if(!visible||!t||lost||broken)return;
    if(mode==='walk'||mode==='station'&&!t.rest&&!t.zoom)onRotate(dx);
    else {
      const range=t.zoom?.48:mode==='cab'?.42:mode==='sit'||t.rest?2.35:1.27;
      look=clamp(-range,range,look+dx);
    }
    tilt=mode==='station'||mode==='walk'||mode==='sit'?clamp(-1.20,1.1,tilt+dy):clamp(-.47,.37,tilt+dy);
    wake();
  }
  function target(e){
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)*2/canvas.clientWidth-1,y=1-(e.clientY-r.top)*2/canvas.clientHeight;
    return {x,y,hit:model?.pick(x,y)};
  }
  const tips={light:'車內照明',horn:'按喇叭',wiper:'雨刷',power:'加速',brake:'煞停',disco:'派對燈',
    shadeL:'拉動左窗簾',shadeR:'拉動右窗簾',tray:'收放餐桌',kick:'踢回去！'};
  const input=bindLook(canvas,{
    mode:()=>t?.zoom?'zoom':mode,pan,reset,
    level(){tilt=0;wake();},
    hover(e){
      const hit=target(e).hit;
      canvas.style.cursor=hit?.action?'pointer':'grab';
      canvas.title=hit?.title||tips[hit?.action]||'';
    },
    tap(e){
      if(!visible||lost||broken)return;
      const {x,y,hit}=target(e);
      if(hit)return ()=>onTouch(hit.action,x,hit.itemId,hit.look);
      if(mode==='aisle'&&y<.55&&e.type!=='dblclick')return ()=>onTouch('throw',x);
    }
  });
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    if(broken)return;
    lost=true;input.cancelLook();
    // Dispose against the original renderer state. After a restore Three
    // cannot delete buffers that belonged to the lost context.
    model?.dispose();
    model=scene=lastCamera=routeKey=null;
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
      input.dispose();
      clearTimeout(timeout);
      clearTimeout(idle);cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener('visibilitychange',wake);
      model?.dispose();
      renderer.dispose();
    },
    park(){
      // A separate model table is about to use WebGL. Release the hidden
      // station meshes and full-resolution drawing buffer on small devices.
      if(visible||broken||lost)return;
      model?.dispose();
      model=scene=lastCamera=routeKey=null;
      renderer.renderLists.dispose();
      renderer.setSize(1,1,false);
    },
    set(train,seat,open,trains=[]){
      if(train?.id!==t?.id||seat!==mode||train?.village!==t?.village||
        train?.rest!==t?.rest||train?.zoom!==t?.zoom)reset();
      else if(!open&&visible)input.cancelLook();
      t=train;mode=seat;visible=open;
      // Leave the GPU asleep at the platform when distant trains move.
      others=t.village?[]:trains.filter(v=>{
        if(v.sys!==t.sys||v.id===t.id)return false;
        const start=t.path.oncoming(v.path,v.start),end=t.path.oncoming(v.path,v.pos);
        return (start===null||start>=t.start-240)&&(end===null||end<=t.pos+420)&&
          (start!==null||end!==null);
      });
      if(open)wake();
    },
    capture(){
      if(!visible||!lastCamera||lost||broken)return null;
      renderer.render(scene,lastCamera);
      return canvas.toDataURL('image/jpeg',.91);
    },
    configureLook:input.configureLook,cancelLook:input.cancelLook,
    pan,reset,wake,get pitch(){return tilt;}
  };
}
