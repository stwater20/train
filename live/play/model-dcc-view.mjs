import * as T from 'three';
import {createLayout,layoutPoses,makeAuto} from './layout.mjs?v=2027010501';
import {createLighting} from './model-light.mjs?v=2027010402';
import {createDiorama} from './model-scenery.mjs?v=2027010501';
import {blocks,dccPose,stations} from './model-dcc.mjs?v=2027010501';

const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
function lampTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const c=canvas.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#fff');g.addColorStop(.12,'#fff8dc');g.addColorStop(.36,'#ffdd8e88');g.addColorStop(1,'#ffad4600');
  c.fillStyle=g;c.fillRect(0,0,96,96);
  return new T.CanvasTexture(canvas);
}

// The diorama batches each coach's little lenses with the lit windows.
// Recolour just the lenses when a decoder changes F0 or direction.
function endLamps(scene,names){
  const units=[],matrix=new T.Matrix4(),p=new T.Vector3(),color=new T.Color();
  names.forEach((name,tail)=>scene.getObjectByName(name)?.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!mesh.material.isMeshBasicMaterial||mesh.material.map||!mesh.instanceColor)return;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);p.setFromMatrixPosition(matrix);
      if(Math.abs(p.x)<.08&&Math.abs(p.z)>.16)units.push({mesh,i,tail});
    }
  }));
  let previous;
  return t=>{
    const forward=t.light?(t.reverse?-1:1):0;
    if(previous===forward)return;
    previous=forward;
    for(const {mesh,i,tail} of units){
      color.setHex(!forward?0x384044:!!tail===t.reverse?0xffeca4:0xf52e13);
      mesh.setColorAt(i,color);mesh.instanceColor.needsUpdate=true;
    }
  };
}

export function createDCCView(canvas,{asset,markers,sound,wake,failed}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.autoClear=false;renderer.setClearColor(0,0);
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,4,-4,.01,90);
  const world=createDiorama(scene,asset,wake);
  const light=createLighting(scene,renderer,world,new T.FogExp2(0xe3edf2,.031));
  const layout=createLayout(0),cargo=makeAuto(20,'W',.5);
  layout.trains=[cargo];
  for(const b of blocks)layout.signals[b.index]='green';
  world.setLayout(layout);
  const glow=lampTexture();
  // The shared lighting rig already provides the passenger headlight.
  const freightBeam=new T.SpotLight(0xffde8c,0,1.72,.53,.58,1.6);
  scene.add(freightBeam,freightBeam.target);
  const lights=markers.map((_,i)=>{
    const halo=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(halo);
    halo.scale.setScalar(.35);
    return {halo,lamps:endLamps(scene,i?['yard-diesel','insulated-tank']:['miniature-1','miniature-3'])};
  });
  const pad=new T.BoxGeometry(.16,.012,.075);
  const sensors=stations.map(({index})=>{
    const unit=new T.Mesh(pad,new T.MeshBasicMaterial({color:0x1fc4b7}));
    unit.position.set(index%12,.046,index/12|0);
    scene.add(unit);
    return unit;
  });
  let width,height,orbit=0,elevation=.64,zoom=1,mode=false,look=-1,lastBell=0;
  const anchor=new T.Vector3(),screen=new T.Vector3(),offset=new T.Vector3();
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    wake();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);resize();
  function aim(poses,follow,reverse){
    let span;
    if(follow){
      const a=reverse?poses.at(-1):poses[0],b=(reverse?poses.at(-2):poses[1])??a;
      // Both station buildings sit outside the loop. View the cars from
      // inside its 9 × 5 spans and keep the player's drag as a relative orbit.
      const angle=Math.atan2((5.5-b.x)/4.5,(3.5-b.z)/2.5)+orbit;
      // Rise over the wooded hill beside North Shore, then ease back down.
      const hill=1-T.MathUtils.smoothstep(Math.hypot(b.x-8,b.z-1),1.5,4);
      const pitch=Math.min(1.38,elevation+.31*hill);
      anchor.set(a.x*.46+b.x*.54,.16,a.z*.46+b.z*.54);
      span=clamp(3.75*height/width,2,3.95)/zoom;
      const lift=span*(height>width?-.075:-.015);
      anchor.y+=lift*Math.cos(pitch);
      anchor.x-=lift*Math.sin(pitch)*Math.sin(angle);
      anchor.z-=lift*Math.sin(pitch)*Math.cos(angle);
      offset.setFromSphericalCoords(9,Math.PI*.5-pitch,angle);
    }else{
      const turn=width<height*1.08,pitch=turn?.92:.81,side=19*Math.sqrt(1-pitch*pitch);
      const cell=Math.min(width/(turn?8.4:12.45),height/((turn?12:8)*pitch+.68));
      span=height/cell;
      anchor.set(5.5,0,3.5);offset.set(turn?side:0,19*pitch,turn?0:side);
    }
    cam.position.copy(anchor).add(offset);cam.lookAt(anchor);
    cam.top=span*.5;cam.bottom=-cam.top;cam.right=cam.top*width/height;cam.left=-cam.right;
    cam.updateProjectionMatrix();
  }
  function draw(state,taken,selected,follow,now){
    if(!width||!height||renderer.getContext().isContextLost())return false;
    // Do not clear the old frame when the phone rotates until its replacement is ready.
    const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(1500000/(width*height)));
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    if(look!==state.light){look=state.light;light.look(look);}
    if(follow!==mode){
      mode=follow;world.setCab(mode);light.update();
    }
    for(let i=0;i<blocks.length;i++)layout.signals[blocks[i].index]=taken[i]?'red':'green';
    const [local,freight]=state.trains;
    if(layout.consist.length!==local.cars||cargo.consist.length!==freight.cars){
      layout.consist=Array.from({length:local.cars},(_,i)=>i?'coach':'electric');
      cargo.consist=Array.from({length:freight.cars},(_,i)=>!i?'diesel':i===freight.cars-1?'tank':'container');
      world.setLayout(layout);light.update();
    }
    const poses=state.trains.map((t,i)=>layoutPoses({...layout,...dccPose(t),consist:i?cargo.consist:layout.consist}));
    const extra=[poses[1]];
    const changing=world.animate(poses[0],now,[],extra);
    world.setSignals(layout);
    world.placeTrain(poses[0],[],extra);
    aim(poses[selected],mode,state.trains[selected].reverse);
    for(const [i,sensor] of sensors.entries()){
      sensor.material.color.setHex(state.trains.some(t=>t.station===i)?0xff9b28:0x43ead2);
    }
    for(let i=0;i<2;i++){
      const t=state.trains[i],{halo,lamps}=lights[i];
      const p=t.reverse?poses[i].at(-1):poses[i][0];
      const heading=p.yaw+(t.reverse?Math.PI:0),dx=-Math.sin(heading),dz=-Math.cos(heading);
      lamps(t);
      halo.position.set(p.x+.28*dx,.197,p.z+.28*dz);
      halo.visible=t.light;
      if(i){
        freightBeam.position.copy(halo.position);
        freightBeam.target.position.set(p.x+dx,.024,p.z+dz);
        freightBeam.intensity=t.light?[.25,1.05,1.83][look]:0;
      }
    }
    renderer.clear();
    const train=state.trains[0];
    light.draw(cam,now,mode?9:0,mode?1:0,train.reverse?poses[0].at(-1):poses[0][0],train.reverse,train.light,
      state.trains.some(t=>t.speed>0)||changing);
    if(world.crossing&&now-lastBell>650){lastBell=now;sound('crossing');}
    for(let i=0;i<2;i++){
      const marker=markers[i];
      marker.hidden=mode;
      if(mode)continue;
      const mid=(poses[i].length-1)/2;
      const p=poses[i][Math.floor(mid)],q=poses[i][Math.ceil(mid)];
      screen.set((p.x+q.x)/2,.27,(p.z+q.z)/2).project(cam);
      const x=(screen.x+1)*.5*width,y=(1-screen.y)*.5*height;
      // Move the chip off the track, particularly on the long stretches
      // running up and down a phone in portrait orientation.
      const vertical=(Math.abs(Math.sin(p.yaw))>Math.abs(Math.cos(p.yaw)))===(width<height*1.08);
      const dx=vertical?(x<width/2?28:-28):0,dy=vertical?0:y<39?26:-23;
      marker.dataset.side=dx?(dx<0?'left':'right'):dy>0?'bottom':'top';
      marker.style.transform='translate('+Math.round(x+dx-22)+'px,'+Math.round(y+dy-22)+'px)';
    }
    return changing;
  }
  const drag=new Map(),events=new AbortController();
  const on=(name,f)=>canvas.addEventListener(name,f,{signal:events.signal});
  const distance=()=>{
    const [a,b]=drag.values();
    return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  };
  on('pointerdown',e=>{
    if(!mode||drag.size>=2)return;
    canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,e);
  });
  on('pointermove',e=>{
    if(!mode||!drag.has(e.pointerId))return;
    const old=drag.get(e.pointerId),gap=drag.size===2?distance():0;
    drag.set(e.pointerId,e);
    if(gap)zoom=clamp(zoom*distance()/gap,.6,2.5);
    else{
      orbit-=(e.clientX-old.clientX)*.008;
      elevation=clamp(elevation+(e.clientY-old.clientY)*.006,.18,1.38);
    }
    wake();
  });
  on('lostpointercapture',e=>drag.delete(e.pointerId));
  on('wheel',e=>{if(mode){zoom=clamp(zoom*Math.exp(-e.deltaY*.002),.6,2.5);wake();}});
  on('webglcontextlost',e=>{e.preventDefault();failed(true);});
  on('webglcontextrestored',()=>{light.update();failed(false);resize();});
  function dispose(){
    events.abort();observer.disconnect();
    for(const sensor of sensors)sensor.material.dispose();
    for(const lamp of lights)lamp.halo.material.dispose();
    pad.dispose();glow.dispose();
    light.dispose();world.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {draw,dispose};
}
