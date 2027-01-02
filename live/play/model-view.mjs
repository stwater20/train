import * as T from 'three';
import {createDiorama} from './model-scenery.mjs?v=2027010208';
import {createCockpit} from './cockpit.mjs?v=2027010208';
import {disposeTree} from './corridor.mjs?v=2027010111';
import {layoutPose,layoutPoses,predictLayout,CAR_SPACING,TILES,TURNOUTS,activeRail,tilePose,tileLength} from './layout.mjs?v=2027010208';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const directions={E:[1,0,'W'],W:[-1,0,'E'],N:[0,-1,'S'],S:[0,1,'N']};
export function openEnds(tiles){
  const ends=[];
  tiles.forEach((tile,i)=>{
    if(!tile)return;
    const x=i%12,z=Math.floor(i/12);
    for(const edge of tile.slice(0,3)){
      const [dx,dz,opposite]=directions[edge],next=tiles[i+dz*12+dx];
      if(x+dx<0||x+dx>=12||!next||!next.includes(opposite))
        ends.push([x+dx*.45,z+dz*.45]);
    }
  });
  return ends;
}

export function createModelView(canvas,{asset,choose,action,readout,failed,sound}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.autoClear=false;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.setClearColor(0,0);
  const scene=new T.Scene(),dash=new T.Scene();
  function lights(root){
    const sun=new T.DirectionalLight(0xffe2b4,2.43);
    sun.position.set(-5,10,11);
    if(root===scene)sun.target.position.set(5.5,0,3.5);
    root.add(sun,sun.target,new T.HemisphereLight(0xfff8e8,0xbab39d,1.92));
  }
  lights(scene);lights(dash);
  const fog=new T.FogExp2(0xe3edf2,.031);
  const overhead=new T.OrthographicCamera(-6,6,4,-4,.01,90);
  const forward=new T.PerspectiveCamera(67,1,.008,90);
  const eye=new T.PerspectiveCamera(62,1,.025,6);
  const ray=new T.Raycaster();
  let pending=0,destroyed=false,state,received=0,last=0,revision=-1,tilesKey='',count=0,breaks=0;
  let width,height,turn=false,inCab=false,zoom=1,panX=0,panY=0,cell=1,depth=1;
  let hornUntil=0,yaw=0,pitch=0,props={light:true,wiper:false,disco:false};
  function wake(){if(!pending&&!destroyed)pending=requestAnimationFrame(render);}
  const world=createDiorama(scene,asset,wake);
  const cab=createCockpit('model');
  dash.add(cab.group);
  // Dots mark the corners of a grid square without hiding the miniature scenery.
  const marks=new T.Group();
  const grid=new T.InstancedMesh(new T.CylinderGeometry(.024,.024,.009,8),
    new T.MeshBasicMaterial({color:0xfff7d8,transparent:true,opacity:.74}),13*9);
  const pins=new T.InstancedMesh(new T.RingGeometry(.073,.126,24).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xff572f}),192);
  const highlight=new T.Mesh(new T.PlaneGeometry(.96,.96).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffef90,transparent:true,depthWrite:false,opacity:.42}));
  highlight.visible=false;
  const matrix=new T.Matrix4();
  for(let i=0;i<13*9;i++)grid.setMatrixAt(i,matrix.makeTranslation(i%13-.5,.057,Math.floor(i/13)-.5));
  // Trace the actual path of the selected piece above the cell contents.
  // Never change the track until the pointer is released and the server agrees.
  const samples=new T.BufferAttribute(new Float32Array(17*3),3);
  const path=new T.BufferGeometry();
  path.setAttribute('position',samples);
  const ghost=new T.Line(path,new T.LineBasicMaterial({color:0xfff5cf,depthTest:false,transparent:true}));
  ghost.renderOrder=2;
  ghost.frustumCulled=false;
  let tool='EW',hoverCell=-1,previewTiles=null,lastBell=-Infinity;
  const branch=ghost.clone();
  branch.geometry=new T.BufferGeometry();
  const branchSamples=samples.clone();
  branch.geometry.setAttribute('position',branchSamples);
  const footprint=new T.InstancedMesh(new T.PlaneGeometry(.94,.94).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x74f6cb,transparent:true,opacity:.42,depthTest:false,depthWrite:false}),8);
  const indicators=new T.InstancedMesh(new T.RingGeometry(.254,.306,32).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,opacity:.82}),96);
  footprint.count=indicators.count=0;
  indicators.renderOrder=2;
  marks.add(branch,footprint,indicators);
  function signage(tiles){
    indicators.count=0;
    const color=new T.Color();
    for(const [i,tile] of tiles.entries()){
      const sensor=state.sensor===i;
      if(tile.length!==4&&!sensor)continue;
      const n=indicators.count++;
      indicators.setMatrixAt(n,matrix.makeTranslation(i%12,.068,Math.floor(i/12)));
      indicators.setColorAt(n,color.setHex(sensor?0x86deff:tile[3]==='0'?0x67f2b3:0xffc146));
    }
    indicators.instanceMatrix.needsUpdate=true;
    if(indicators.instanceColor)indicators.instanceColor.needsUpdate=true;
    indicators.computeBoundingSphere();
  }
  function preview(plan){
    if(!state)return;
    footprint.count=plan?.length||0;
    previewTiles=null;
    if(plan){
      zoomAt(1);
      previewTiles=state.tiles.slice();
      for(const [n,{index,tile}] of plan.entries()){
        previewTiles[index]=tile;
        footprint.setMatrixAt(n,matrix.makeTranslation(index%12,.05,Math.floor(index/12)));
      }
      footprint.instanceMatrix.needsUpdate=true;
      footprint.computeBoundingSphere();
    }
    world.setTiles(previewTiles||state.tiles);
    signage(previewTiles||state.tiles);
    hover(-1);
  }
  marks.add(grid,pins,highlight,ghost);
  scene.add(marks);
  function update(L){
    const previous=state;
    state=L;received=performance.now();
    if(!previous||L.freight!==previous.freight)world.setFreight(!!L.freight);
    const key=L.tiles.join(',');
    if(revision!==L.revision||tilesKey!==key){
      world.setTiles(previewTiles||L.tiles);
      signage(previewTiles||L.tiles);
      tilesKey=key;revision=L.revision;
      const ends=openEnds(L.tiles);
      pins.count=breaks=ends.length;
      for(const [i,[x,z]] of ends.entries())pins.setMatrixAt(i,matrix.makeTranslation(x,.073,z));
      pins.instanceMatrix.needsUpdate=true;
      pins.computeBoundingSphere();
      count=L.tiles.filter(Boolean).length;
    }
    if(!previous||L.sensor!==previous.sensor){
      world.setSensors(L.sensor!=null?[L.sensor]:[]);
      signage(previewTiles||L.tiles);
    }
    wake();
  }
  // Keep projection, hit testing and drag distances on one CSS-pixel scale.
  function fit(){
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return;
    width=r.width;height=r.height;
    const aspect=width/height;
    // Keep the cardinal axes stable as the taller power pack slides in.
    const rotary=canvas.closest('dialog').dataset.rack==='Control';
    const baseHeight=height+(rotary?(width<=365?39:51):0);
    const rotated=innerWidth<innerHeight&&width<baseHeight*1.12;
    if(turn!==rotated){turn=rotated;zoom=1;panX=panY=0;}
    const ratio=turn?.91:.79;
    const across=turn?8:12,along=turn?12:8;
    cell=zoom*Math.min(width/(across+.46),height/(along*ratio+.72));
    depth=cell*ratio;
    const maxX=Math.max(0,(across+.6)*cell-width)/2;
    const maxY=Math.max(0,(along+.9)*depth-height)/2;
    panX=clamp(panX,-maxX,maxX);panY=clamp(panY,-maxY,maxY);
    const cam=overhead;
    cam.left=(-width/2-panX)/cell;cam.right=(width/2-panX)/cell;
    cam.top=(height/2+panY)/cell;cam.bottom=(-height/2+panY)/cell;
    const h=Math.sqrt(1-ratio*ratio)*19;
    cam.position.set(5.5+(turn?h:0),19*ratio,3.5+(turn?0:h));
    cam.lookAt(5.5,0,3.5);
    cam.updateProjectionMatrix();
    Object.assign(canvas.dataset,{turn:turn?'1':'0',centerX:r.left+width/2+panX,centerY:r.top+height/2+panY,
      cellX:turn?depth:cell,cellZ:turn?cell:depth});
    canvas.closest('dialog').classList.toggle('mtTurn',turn);
    forward.aspect=eye.aspect=aspect;
    forward.fov=clamp(76/aspect**.42,59,91);
    forward.updateProjectionMatrix();
    eye.updateProjectionMatrix();
    cab.resize(aspect);
    const budget=matchMedia('(pointer:coarse)').matches?1250000:2600000;
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(budget/(width*height)));
    const w=Math.round(width*dpr),hh=Math.round(height*dpr);
    if(canvas.width!==w||canvas.height!==hh)renderer.setSize(w,hh,false);
    wake();
  }
  function zoomAt(v,x=0,y=0){
    const next=clamp(v,1,3.2);
    panX=x+(panX-x)*next/zoom;
    panY=y+(panY-y)*next/zoom;
    zoom=next;fit();
  }
  function follow(){
    if(!state)return;
    const poses=layoutPoses(state,state.time+performance.now()-received);
    const target=poses[1]||poses[0];
    // Inspect the current consist. A subsequent pan stays under the builder's control.
    zoom=2.45;
    fit();
    panX=-(turn?3.5-target.z:target.x-5.5)*cell;
    panY=-(turn?target.x-5.5:target.z-3.5)*depth;
    fit();
  }
  function render(now){
    pending=0;
    if(destroyed||!state||!width||document.hidden||renderer.getContext().isContextLost())return;
    const L=predictLayout(state,state.time+now-received);
    const poses=layoutPoses(L);
    const front=L.reverse?poses.findLastIndex(Boolean):0;
    const leading=poses[front];
    const speed=Math.round(L.speed*40);
    readout(speed,L);
    renderer.clear();
    let animating=world.animate(poses,now);
    if(world.crossing&&now-lastBell>=640){
      sound('crossing');
      lastBell=now;
    }
    if(inCab&&leading){
      const heading=leading.yaw+(L.reverse?Math.PI:0);
      forward.position.set(leading.x-Math.sin(heading)*.133,.249,leading.z-Math.cos(heading)*.133);
      // On tight miniature bends, look towards the next piece before the
      // nose reaches it. Blend through the yaw wrap at the south tangent.
      const ahead=layoutPose(L,-front*CAR_SPACING+(L.reverse?-.49:.49));
      const delta=ahead?ahead.yaw-leading.yaw:0;
      const look=Math.atan2(Math.sin(delta),Math.cos(delta))*.55;
      forward.rotation.set(-.187+pitch,heading+look+yaw,0,'YXZ');
      eye.rotation.set(-.113+pitch,yaw,0,'YXZ');
      const wait=Math.ceil((L.dwellUntil-L.time)/1000);
      const line=L.siding?(L.tiles[15][3]==='1'?'待避線':'主線'):'縱谷模型線';
      animating=cab.update({speed,level:L.level,props,hornUntil,riders:L.people,modelTarget:L.target,
        modelSign:wait>0?'停站 '+wait+' 秒':L.blocked?'前方不通':L.reverse?'反向行駛':line,
        modelLength:L.freight?'貨運列車':count+' 格',path:{length:86},pos:L.target||0},(now-last)/1000)||animating;
      renderer.render(scene,forward);
      renderer.clearDepth();
      renderer.render(dash,eye);
    }else{
      world.placeTrain(poses);
      renderer.render(scene,overhead);
    }
    last=now;
    if(animating||((L.level||L.speed)&&now-received<2200))wake();
  }
  function cabView(value){
    inCab=value;
    yaw=pitch=0;
    marks.visible=!value;
    world.setCab(value);
    if(value)world.placeTrain([]);
    scene.fog=value?fog:null;
    fit();
  }
  function local(e){
    const r=canvas.getBoundingClientRect();
    return [e.clientX-r.left-width/2,e.clientY-r.top-height/2];
  }
  function pick(e){
    const [x,y]=local(e);
    const a=(x-panX)/cell,b=(y-panY)/depth;
    const col=Math.round(5.5+(turn?b:a)),row=Math.round(3.5+(turn?-a:b));
    return col>=0&&col<12&&row>=0&&row<8?col+row*12:-1;
  }
  function hover(i){
    hoverCell=i;
    highlight.visible=i>=0&&!previewTiles;
    branch.visible=highlight.visible&&TURNOUTS.includes(tool);
    ghost.visible=branch.visible||(highlight.visible&&TILES.includes(tool));
    highlight.material.color.setHex(tool==='erase'?0xff6955:tool==='place'?0x65e8ff:0xffef90);
    function curve(attr,tile){
      for(let j=0;j<attr.count;j++){
        const p=tilePose(i,tile,tileLength(tile)*j/(attr.count-1));
        attr.setXYZ(j,p.x,.086,p.z);
      }
      attr.needsUpdate=true;
    }
    if(ghost.visible)curve(samples,activeRail(tool));
    if(branch.visible)curve(branchSamples,activeRail(tool.slice(0,3)+'1'));
    if(i>=0)highlight.position.set(i%12,.078,Math.floor(i/12));
    wake();
  }
  function cabTap(e){
    const [x,y]=local(e);
    ray.setFromCamera({x:x*2/width,y:-y*2/height},eye);
    const hit=ray.intersectObject(cab.group,true).find(v=>v.object.userData.action);
    const name=hit?.object.userData.action;
    if(name&&Object.hasOwn(props,name))props[name]=!props[name];
    else if(name)action(name);
    else yaw=pitch=0;
    wake();
  }
  const events=new AbortController(),pointers=new Map();
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
  const span=()=>{
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  let drag=false;
  on(canvas,'pointerdown',e=>{
    if(e.button!==0||pointers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);
    const [x,y]=local(e);
    pointers.set(e.pointerId,{x,y,startX:x,startY:y});
    drag=pointers.size>1;
    if(!inCab)hover(drag?-1:pick(e));
  });
  on(canvas,'pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if(!p){if(!inCab&&e.pointerType==='mouse')hover(pick(e));return;}
    const [x,y]=local(e),dx=x-p.x,dy=y-p.y;
    const old=pointers.size===2?span():0;
    p.x=x;p.y=y;
    if(Math.hypot(x-p.startX,y-p.startY)>7)drag=true;
    if(!drag)return;
    if(inCab){
      yaw=clamp(yaw-dx*1.1/width,-.47,.47);
      pitch=clamp(pitch-dy*1.1/height,-.31,.21);
      wake();return;
    }
    hover(-1);
    if(old>8){
      const [a,b]=pointers.values();
      zoomAt(zoom*span()/old,(a.x+b.x)/2,(a.y+b.y)/2);
    }else{panX+=dx;panY+=dy;fit();}
  });
  on(canvas,'pointerup',e=>{
    if(!pointers.delete(e.pointerId))return;
    hover(-1);
    if(drag||!state)return;
    if(inCab)return cabTap(e);
    const i=pick(e);
    if(i>=0)choose(i);
  });
  on(canvas,'lostpointercapture',e=>{if(pointers.delete(e.pointerId))hover(-1);});
  on(canvas,'pointerleave',()=>hover(-1));
  on(canvas,'wheel',e=>{
    if(inCab)return;
    e.preventDefault();
    zoomAt(zoom*Math.exp(-e.deltaY*.0017),...local(e));
  });
  on(canvas,'webglcontextlost',e=>{e.preventDefault();failed(true);});
  on(canvas,'webglcontextrestored',()=>{failed(false);fit();});
  on(document,'visibilitychange',wake);
  const observer=new ResizeObserver(fit);
  observer.observe(canvas);
  fit();
  return {update,cabView,follow,preview,tool(key){tool=key;hover(hoverCell);},zoom:k=>zoomAt(k?zoom*k:1),horn:()=>{hornUntil=performance.now()+700;wake();},
    dispose(){
      destroyed=true;cancelAnimationFrame(pending);observer.disconnect();events.abort();
      world.dispose();disposeTree(marks);disposeTree(dash);
      renderer.dispose();
      renderer.forceContextLoss();
    }};
}
