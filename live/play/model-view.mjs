import {smartTrack} from './model-assist.mjs?v=2027010501';
import * as T from 'three';
import {createLighting} from './model-light.mjs?v=2027010402';
import {createDiorama} from './model-scenery.mjs?v=2027010501';
import {createCab} from './model-cab.mjs?v=2027010501';
import {disposeTree} from './corridor.mjs?v=2027010111';
import {autoLayout,trainLayout,layoutMoving,layoutPose,layoutPoses,predictLayout,CAR_SPACING,TILES,TURNOUTS,activeRail,tilePose,tileLength,COLS,ROWS,MAX_ROWS,ROW_STEP} from './layout.mjs?v=2027010501';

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

// Enamel locomotive numbers float just above the roof in the workshop.
// The texture is shared across frames, even while rotating the phone.
function numberPlate(key,mine){
  const c=document.createElement('canvas');c.width=112;c.height=108;
  const g=c.getContext('2d');
  g.scale(4,4);
  g.fillStyle=mine?'#ffd481':'#12363e';
  g.strokeStyle=mine?'#7d4218':'#f2eed7';
  g.lineWidth=1.3;
  g.beginPath();
  g.moveTo(7,1);g.lineTo(21,1);g.arcTo(27,1,27,7,6);
  g.lineTo(27,15);g.arcTo(27,21,21,21,6);
  g.lineTo(10,21);g.lineTo(2,26);g.lineTo(3,19);
  g.quadraticCurveTo(1,17.5,1,15);g.lineTo(1,7);g.arcTo(1,1,7,1,6);
  g.fill();g.stroke();
  g.fillStyle=mine?'#192e33':'#fffbe6';
  g.font='800 14px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(String(key+1).padStart(2,'0'),14,11.1);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,toneMapped:false}));
  sign.renderOrder=mine?5:4;
  return sign;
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
    root.add(sun,sun.target,new T.HemisphereLight(0xfff8e8,0xbab39d,1.92));
  }
  lights(dash);
  const fog=new T.FogExp2(0xe3edf2,.031);
  const overhead=new T.OrthographicCamera(-6,6,4,-4,.01,90);
  const forward=new T.PerspectiveCamera(67,1,.008,90);
  const eye=new T.PerspectiveCamera(62,1,.025,6);
  const ray=new T.Raycaster();
  let pending=0,destroyed=false,state,received=0,last=0,revision=-1,tilesKey='',count=0,breaks=0;
  let width,height,turn=false,inCab=false,zoom=1,panX=0,panY=0,cell=1,depth=1;
  let rows=ROWS,midZ=(rows-1)/2;
  let hornUntil=0,yaw=0,pitch=0,props={light:true,wiper:false,dim:null};
  let idle;
  let suspended=false;
  function wake(){if(suspended)return;clearTimeout(idle);if(!pending&&!destroyed)pending=requestAnimationFrame(render);}
  const world=createDiorama(scene,asset,wake);
  const lighting=createLighting(scene,renderer,world,fog);
  const scenic=new T.OrthographicCamera(-4,4,4,-4,.01,90);
  const tripod=new T.PerspectiveCamera(45,1,.008,90);
  let framing=null;
  let whole=false;
  let lens='table',azimuth=.56,elevation=.53,magnify=1,second=false,twilight=1;
  const centre=new T.Vector3(),offset=new T.Vector3();
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let cab;
  // Dots mark the corners of a grid square without hiding the miniature scenery.
  const marks=new T.Group();
  const grid=new T.InstancedMesh(new T.CylinderGeometry(.036,.036,.012,8),
    new T.MeshBasicMaterial({color:0xfff7d8,transparent:true,opacity:.93}),13*(MAX_ROWS+1));
  const pins=new T.InstancedMesh(new T.RingGeometry(.073,.126,24).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xff572f}),3*COLS*MAX_ROWS);
  const highlight=new T.Mesh(new T.PlaneGeometry(.96,.96).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffef90,transparent:true,depthWrite:false,opacity:.42}));
  highlight.visible=false;
  // Keep the repair target separate from the moving tool preview. The narrow
  // outline leaves the rails, joint warnings and turnout state visible.
  const repairTarget=new T.Group();
  let targetIndex=-1,targetTile;
  for(const [inner,outer,color] of [[.565,.69,0x462913],[.59,.665,0xffde70]]){
    const rim=new T.Mesh(new T.RingGeometry(inner,outer,4,1,Math.PI/4).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true,toneMapped:false}));
    rim.renderOrder=2+repairTarget.children.length;
    repairTarget.add(rim);
  }
  repairTarget.visible=false;
  function clearTarget(){
    if(targetIndex<0)return;
    targetIndex=-1;repairTarget.visible=false;delete canvas.dataset.focusCell;
  }
  const matrix=new T.Matrix4();
  for(let i=0;i<grid.count;i++)grid.setMatrixAt(i,matrix.makeTranslation(i%13-.5,.057,Math.floor(i/13)-.5));
  grid.count=13*(rows+1);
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
    new T.MeshBasicMaterial({color:0x74f6cb,transparent:true,opacity:.42,depthTest:false,depthWrite:false}),COLS*MAX_ROWS);
  const indicators=new T.InstancedMesh(new T.RingGeometry(.254,.306,32).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,opacity:.82}),COLS*MAX_ROWS);
  footprint.count=indicators.count=0;
  indicators.renderOrder=2;
  marks.add(branch,footprint,indicators);
  function signage(tiles){
    indicators.count=0;
    const color=new T.Color();
    for(const [i,tile] of tiles.entries()){
      const sensor=state.sensor===i,signal=state.signals?.[i];
      if(tile.length!==4&&!sensor&&!signal)continue;
      const n=indicators.count++;
      indicators.setMatrixAt(n,matrix.makeTranslation(i%12,.068,Math.floor(i/12)));
      indicators.setColorAt(n,color.setHex(signal==='red'?0xff4840:sensor?0x86deff:signal?0x8affcc:tile[3]==='0'?0x67f2b3:0xffc146));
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
    world.setTiles(previewTiles||state.tiles);lighting.update();
    signage(previewTiles||state.tiles);
    hover(-1);
  }
  marks.add(grid,pins,highlight,ghost,repairTarget);
  scene.add(marks);
  const numbers=new Map(),seenTrains=[],screen=new T.Vector3();
  function markTrain(train,poses,myId,show){
    const key=train.key??0,mine=!!myId&&train.driver===myId;
    const entry={key,poses,index:train.index};
    seenTrains.push(entry);
    if(!show)return;
    const id=key*2+Number(mine);
    let tag=numbers.get(id);
    if(!tag){
      tag=numberPlate(key,mine);
      numbers.set(id,tag);marks.add(tag);
    }
    const w=clamp(cell*.65,22,32),h=w*27/28,lead=poses[0];
    tag.visible=true;
    tag.scale.set(w/cell,h/cell,1);
    tag.position.set(lead.x,(lead.y||0)+.36,lead.z);
    // Leave the car visible below the pointer and keep edge numbers legible.
    screen.copy(tag.position).project(overhead);
    const x=screen.x*width/2,y=-screen.y*height/2;
    tag.center.set(clamp(1-(width/2-x-1)/w,2/28,.95),clamp(1-(height/2+y-1)/h,0,.85));
    entry.tag={x:x+(.5-tag.center.x)*w,y:y-(.5-tag.center.y)*h,w,h};
  }
  // Resolve taps against the positions the player saw, not the last packet.
  // Keep the original cell index available for switches and construction.
  function trainAt(x,y){
    let nearest=Math.max(12,cell*.34),hit;
    for(const train of seenTrains){
      const tag=train.tag;
      if(tag&&Math.abs(x-tag.x)<tag.w/2&&Math.abs(y-tag.y)<tag.h/2)return train;
      for(const p of train.poses){
        if(!p)continue;
        screen.set(p.x,(p.y||0)+.17,p.z).project(overhead);
        const d=Math.hypot(x-screen.x*width/2,y+screen.y*height/2);
        if(d<nearest){nearest=d;hit=train;}
      }
    }
    return hit;
  }
  function update(L){
    const previous=state;
    state=L;received=performance.now();
    if(targetIndex>=0&&targetTile!==L.tiles[targetIndex])clearTarget();
    if(rows!==L.tiles.length/COLS){
      clearTarget();
      rows=L.tiles.length/COLS;midZ=(rows-1)/2;
      previewTiles=null;footprint.count=0;hover(-1);
      grid.count=13*(rows+1);grid.computeBoundingSphere();
      zoom=1;panX=panY=0;fit();
      lighting.resize(rows);
    }
    world.setLayout(previewTiles?{...L,tiles:previewTiles}:L);
    if(!L.auto)second=false;
    lighting.update();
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
    const rack=(canvas.closest('dialog')||canvas.parentElement).dataset.rack;
    const baseHeight=height+(rack==='Control'?(width<=365?39:51):rack==='Gear'?55:0);
    const rotated=rows===ROWS?innerWidth<innerHeight&&width<baseHeight*1.12:
      rows>COLS&&width>baseHeight*1.1;
    if(turn!==rotated){turn=rotated;zoom=1;panX=panY=0;clearTarget();}
    const ratio=turn||rows>ROWS&&width<baseHeight?.91:.79;
    const across=turn?rows:COLS,along=turn?COLS:rows;
    cell=zoom*Math.min(width/(across+.46),height/(along*ratio+.72));
    depth=cell*ratio;
    const maxX=Math.max(0,(across+.6)*cell-width)/2;
    const maxY=Math.max(0,(along+.9)*depth-height)/2;
    panX=clamp(panX,-maxX,maxX);panY=clamp(panY,-maxY,maxY);
    const cam=overhead;
    cam.left=(-width/2-panX)/cell;cam.right=(width/2-panX)/cell;
    cam.top=(height/2+panY)/cell;cam.bottom=(-height/2+panY)/cell;
    const h=Math.sqrt(1-ratio*ratio)*19;
    cam.position.set(5.5+(turn?h:0),19*ratio,midZ+(turn?0:h));
    cam.lookAt(5.5,0,midZ);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    Object.assign(canvas.dataset,{turn:turn?'1':'0',centerX:r.left+width/2+panX,centerY:r.top+height/2+panY,
      cellX:turn?depth:cell,cellZ:turn?cell:depth,rows});
    (canvas.closest('dialog')||canvas.parentElement).classList.toggle('mtTurn',turn);
    forward.aspect=eye.aspect=tripod.aspect=aspect;
    tripod.updateProjectionMatrix();
    forward.fov=clamp(76/aspect**.42,59,91);
    forward.updateProjectionMatrix();
    eye.updateProjectionMatrix();
    if(inCab){
      if(!cab){cab=createCab();dash.add(cab.group);}
      cab.resize(aspect);
    }
    const budget=matchMedia('(pointer:coarse)').matches?1250000:2600000;
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(budget/(width*height)));
    const w=Math.round(width*dpr),hh=Math.round(height*dpr);
    if(canvas.width!==w||canvas.height!==hh)renderer.setSize(w,hh,false);
    wake();
  }
  function zoomAt(v,x=0,y=0){
    if(lens!=='table'){magnify=clamp(v/zoom*magnify,.57,2.25);wake();return;}
    const next=clamp(v,1,Math.max(3.2,rows*.25));
    if(next===1)clearTarget();
    panX=x+(panX-x)*next/zoom;
    panY=y+(panY-y)*next/zoom;
    zoom=next;fit();
  }
  function focus(target,scale){
    clearTarget();
    zoom=scale;
    fit();
    panX=-(turn?midZ-target.z:target.x-5.5)*cell;
    panY=-(turn?target.x-5.5:target.z-midZ)*depth;
    fit();
  }
  function focusCell(index){
    if(!state||lens!=='table'||!Number.isInteger(index)||index<0||index>=state.tiles.length)return false;
    fit();
    if(!width||!cell)return false;
    const x=index%COLS,z=Math.floor(index/COLS);
    const size=Math.max(60,Math.min(width,height)/6);
    const scale=clamp(Math.max(zoom,size*zoom/cell),1,Math.max(3.2,rows*.25));
    focus({x,z},scale);
    targetIndex=index;targetTile=state.tiles[index];
    repairTarget.position.set(x,.077,z);repairTarget.visible=true;
    canvas.dataset.focusCell=index;
    hover(-1);
    return true;
  }
  function follow(){
    if(!state)return;
    const poses=layoutPoses(state,state.time+performance.now()-received);
    focus(poses[1]||poses[0],Math.max(2.45,rows*.18));
  }
  function focusBlock(start){
    if(!state||!cell)return;
    const scale=clamp(45*zoom/cell,1,Math.max(3.2,rows*.25));
    focus({x:5.5,z:start+1.5},scale);
  }
  function focusExtension(){
    if(rows===ROWS||lens!=='table'||!width)return;
    // Show the join as well as the new strip. Aim for a finger-sized cell.
    const seam=rows-ROW_STEP,edge=state.tiles.slice((seam-1)*COLS,seam*COLS);
    const open=edge.findIndex(tile=>tile&&tile.includes('S'));
    const scale=clamp(Math.max(46,(turn?width:height)/12)*zoom/cell,1.28,Math.max(3.2,rows*.25));
    focus({x:open<0?5.5:open,z:seam+(ROW_STEP-1)/2},scale);
  }
  function render(now){
    pending=0;
    if(destroyed||suspended||!state||!width||document.hidden||renderer.getContext().isContextLost())return;
    const L=predictLayout(state,state.time+now-received);
    const poses=layoutPoses(L);
    const auto=autoLayout(L),others=auto?layoutPoses(auto):[];
    const extra=(L.trains||[]).map(train=>layoutPoses(trainLayout(L,train)));
    const rolling=layoutMoving(L);
    const front=L.reverse?poses.findLastIndex(Boolean):0;
    const leading=poses[front];
    const speed=Math.round(L.speed*40);
    readout(speed,L);
    renderer.clear();
    world.setSignals(L);
    let animating=world.animate(poses,now,others,extra);
    world.placeTrain(inCab?[]:poses,others,extra);
    const draw=(cam,dist=0,blur=0)=>lighting.draw(cam,now,dist,blur,leading,L.reverse,props.light,rolling||animating);
    if(world.crossing&&now-lastBell>=640){
      sound('crossing');
      lastBell=now;
    }
    if(inCab&&leading){
      const heading=leading.yaw+world.yawOffset(leading.x,leading.z)+(L.reverse?Math.PI:0);
      forward.position.set(leading.x-Math.sin(heading)*.133,.249+(leading.y||0),leading.z-Math.cos(heading)*.133);
      // On tight miniature bends, look towards the next piece before the
      // nose reaches it. Blend through the yaw wrap at the south tangent.
      const ahead=layoutPose(L,-front*CAR_SPACING+(L.reverse?-.49:.49));
      const delta=ahead?ahead.yaw-leading.yaw:0;
      const look=Math.atan2(Math.sin(delta),Math.cos(delta))*.55;
      forward.rotation.set(-.24+pitch+(leading.pitch||0)*(L.reverse?-1:1),heading+look+yaw,0,'YXZ');
      eye.rotation.set(-.113+pitch,yaw,0,'YXZ');
      const wait=Math.ceil((L.dwellUntil-L.time)/1000);
      const modelSign=wait>0?'停 '+wait+' 秒':L.waiting==='train'?'等前車':L.waiting?'紅燈':L.blocked?'斷軌':
        L.siding?(L.tiles[15][3]==='1'?'待避線':'主線'):L.reverse?'反向':L.speed&&!L.level?'煞車':L.level?'行駛':'停車';
      animating=cab.update({speed,train:L,props,hornUntil,modelSign,night:twilight===2},(now-last)/1000)||animating;
      draw(forward);
      renderer.clearDepth();
      renderer.render(dash,eye);
    }else if(lens==='table'){
      seenTrains.length=0;
      for(const tag of numbers.values())tag.visible=false;
      markTrain(L,poses,L.myId,extra.length>0);
      for(let i=0;i<extra.length;i++)markTrain(L.trains[i],extra[i],L.myId,true);
      draw(overhead);
    }else{
      // Keep the horizon stable on a half-tile bend. Frame the first coupling
      // instead of steering the lens around every individual wheelset.
      const cars=second&&others.length?others:poses;
      const a=cars[0],b=cars[1]||a;
      centre.set(a.x*.56+b.x*.44,.154+(a.y||0),a.z*.56+b.z*.44);
      const side=lens==='side',cam=side?tripod:scenic;
      const altitude=clamp(elevation,side?.14:.29,1.35);
      let span=clamp(3.58*height/width,1.91,4.85);
      const full=whole&&!side&&!framing&&cars.length>1;
      if(full){
        // Use a fixed scale around the entire formation. A changing bounding
        // box alone would make the camera pump on each miniature bend.
        let x0=a.x,x1=a.x,z0=a.z,z1=a.z;
        for(const p of cars)if(p){
          x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);
          z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);
        }
        centre.set((x0+x1)/2,.22,(z0+z1)/2);
        span=(CAR_SPACING*(cars.length-1)+1.45)*Math.max(height/width,Math.sin(altitude),.56);
      }
      span/=magnify;
      if(!side){
        cam.top=span*.5;cam.bottom=-cam.top;cam.right=cam.top*width/height;cam.left=-cam.right;
        cam.updateProjectionMatrix();
      }
      // Keep the focal train near the lower third in portrait. Offset the
      // framing along camera-up so the measured focal distance stays intact.
      const lift=span*(full?.018:framing?.lift??(height>width?.118:.044));
      if(framing){
        const shift=span*framing.offset*width/height;
        centre.x-=shift*Math.cos(azimuth);
        centre.z+=shift*Math.sin(azimuth);
      }
      centre.y+=lift*Math.cos(altitude);
      centre.x-=lift*Math.sin(altitude)*Math.sin(azimuth);
      centre.z-=lift*Math.sin(altitude)*Math.cos(azimuth);
      const distance=side?span*.88:9;
      offset.setFromSphericalCoords(distance,Math.PI/2-altitude,azimuth);
      cam.position.copy(centre).add(offset);cam.lookAt(centre);
      draw(cam,distance,side?.84:1);
    }
    if(canvas.getAttribute('aria-busy')==='true')canvas.setAttribute('aria-busy','false');
    last=now;
    if(animating||(rolling&&now-received<2200))wake();
    else if(!reduced&&lens!=='table'&&twilight!==0)idle=setTimeout(wake,70);
  }
  function camera(mode){
    pointers.clear();clearTarget();
    whole=false;lens=mode;inCab=mode==='cab';
    canvas.dataset.view=lens;
    zoom=magnify=1;panX=panY=0;
    azimuth=mode==='side'?.24:.56;
    elevation=mode==='side'?.245:.53;
    const value=mode!=='table';
    yaw=pitch=0;
    zoomCab(1);
    marks.visible=!value;
    world.setCab(value);
    hover(-1);lighting.update();
    scene.fog=inCab||mode==='side'?fog:null;
    fit();
  }
  function local(e){
    const r=canvas.getBoundingClientRect();
    return [e.clientX-r.left-width/2,e.clientY-r.top-height/2];
  }
  function pick(e){
    const [x,y]=local(e);
    const a=(x-panX)/cell,b=(y-panY)/depth;
    const col=Math.floor(COLS/2+(turn?b:a)),row=Math.floor(rows/2+(turn?-a:b));
    if(col<0||col>=COLS||row<0||row>=rows)return {index:-1};
    const index=col+row*COLS,tile=state?.tiles[index];
    if(tool==='smart'&&tile&&!previewTiles){
      // A loose-end ring sits just inside the occupied cell. Project the tap
      // onto the ring's plane and keep the central turnout control separate.
      const ratio=depth/cell,along=b+.073*Math.sqrt(1-ratio*ratio)/ratio;
      const u=(turn?along:a)+5.5-col,v=(turn?-a:along)+midZ-row;
      if(Math.hypot(u,v)>.31)for(const edge of tile.slice(0,3)){
        const [dx,dz]=directions[edge],next=index+dx+dz*COLS;
        if(col+dx<0||col+dx>=COLS||state.tiles[next]!==0)continue;
        if(Math.hypot(u-dx*.45,v-dz*.45)<.22)return {index:next,endpoint:true};
      }
    }
    return {index};
  }
  function hover(i){
    hoverCell=i;
    highlight.visible=i>=0&&!previewTiles;
    branch.visible=highlight.visible&&TURNOUTS.includes(tool);
    const piece=tool==='smart'?smartTrack(state?.tiles,i):tool;
    ghost.visible=branch.visible||(highlight.visible&&TILES.includes(piece));
    highlight.material.color.setHex(tool==='erase'?0xff6955:tool==='place'?0x65e8ff:0xffef90);
    function curve(attr,tile){
      for(let j=0;j<attr.count;j++){
        const p=tilePose(i,tile,tileLength(tile)*j/(attr.count-1));
        attr.setXYZ(j,p.x,.086,p.z);
      }
      attr.needsUpdate=true;
    }
    if(ghost.visible)curve(samples,activeRail(piece));
    if(branch.visible)curve(branchSamples,activeRail(tool.slice(0,3)+'1'));
    if(i>=0)highlight.position.set(i%12,.078,Math.floor(i/12));
    wake();
  }
  // Only magnify the view through the glass. The console camera and its
  // button hit tests keep their original projection at every focal length.
  function zoomCab(value){
    forward.zoom=clamp(value,1,2.5);
    forward.updateProjectionMatrix();
    canvas.dataset.cabZoom=forward.zoom;
    wake();
  }
  function cabTap(e){
    const [x,y]=local(e);
    ray.setFromCamera({x:x*2/width,y:-y*2/height},eye);
    const hit=ray.intersectObject(cab.group,true).find(v=>v.object.userData.action);
    const name=hit?.object.userData.action;
    if(name&&Object.hasOwn(props,name)){
      props[name]=!(props[name]??(twilight===2));sound('click');
    }
    else if(name)action(name);
    else{yaw=pitch=0;zoomCab(1);}
    wake();
  }
  const events=new AbortController(),pointers=new Map();
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
  const span=()=>{
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  let drag=false,cabPinch=null;
  on(canvas,'pointerdown',e=>{
    if(e.button!==0||pointers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);
    const [x,y]=local(e);
    pointers.set(e.pointerId,{x,y,startX:x,startY:y});
    drag=pointers.size>1;
    cabPinch=inCab&&drag?{distance:span(),zoom:forward.zoom}:null;
    if(lens==='table')hover(drag?-1:pick(e).index);
  });
  on(canvas,'pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if(!p){if(lens==='table'&&e.pointerType==='mouse')hover(pick(e).index);return;}
    const [x,y]=local(e),dx=x-p.x,dy=y-p.y;
    const old=pointers.size===2?span():0;
    p.x=x;p.y=y;
    if(Math.hypot(x-p.startX,y-p.startY)>7)drag=true;
    if(!drag)return;
    if(inCab){
      // The remaining finger still belongs to the pinch until it lifts.
      // Do not turn the driver's head or trigger a console button on release.
      if(cabPinch){
        if(pointers.size===2){
          if(cabPinch.distance>8)zoomCab(cabPinch.zoom*span()/cabPinch.distance);
          else cabPinch.distance=span();
        }
        return;
      }
      yaw=clamp(yaw-dx*1.1/(width*forward.zoom),-.47,.47);
      pitch=clamp(pitch-dy*1.1/(height*forward.zoom),-.31,.21);
      wake();return;
    }
    hover(-1);
    if(old>8){
      const [a,b]=pointers.values();
      zoomAt(zoom*span()/old,(a.x+b.x)/2,(a.y+b.y)/2);
    }else if(lens!=='table'){
      azimuth-=dx*4/width;
      elevation=clamp(elevation+dy*2/height,lens==='side'?.14:.29,1.35);
      wake();
    }else{panX+=dx;panY+=dy;fit();}
  });
  on(canvas,'pointerup',e=>{
    if(!pointers.delete(e.pointerId))return;
    hover(-1);
    if(drag||!state)return;
    if(inCab)return cabTap(e);
    if(lens!=='table')return;
    const {index:i,endpoint}=pick(e),hit=endpoint?null:trainAt(...local(e));
    if(i>=0||hit)choose(i>=0?i:hit.index,hit?.key);
  });
  const cancelPointer=e=>{if(pointers.delete(e.pointerId))hover(-1);};
  on(canvas,'pointercancel',cancelPointer);
  on(canvas,'lostpointercapture',cancelPointer);
  on(canvas,'pointerleave',()=>hover(-1));
  on(canvas,'wheel',e=>{
    e.preventDefault();
    const scale=Math.exp(-e.deltaY*.0017);
    if(inCab)zoomCab(forward.zoom*scale);
    else zoomAt(zoom*scale,...local(e));
  });
  on(canvas,'webglcontextlost',e=>{e.preventDefault();failed(true);});
  on(canvas,'webglcontextrestored',()=>{lighting.update();failed(false);fit();});
  on(document,'visibilitychange',wake);
  const observer=new ResizeObserver(fit);
  observer.observe(canvas);
  fit();
  return {update,camera,follow,focusCell,focusBlock,focusExtension,preview,
    frame(shot){
      framing=shot;
      azimuth=shot.angle;elevation=shot.elevation;magnify=shot.zoom;wake();
    },
    suspend(value){suspended=value;if(!value)wake();},
    train(value){second=value;whole=false;wake();},
    whole(value){whole=value;magnify=1;wake();},
    light(value){twilight=value;lighting.look(value);wake();},tool(key){tool=key;hover(hoverCell);},zoom:k=>zoomAt(k?zoom*k:1),horn:()=>{hornUntil=performance.now()+700;wake();},
    dispose(){
      destroyed=true;clearTimeout(idle);cancelAnimationFrame(pending);observer.disconnect();events.abort();
      lighting.dispose();world.dispose();disposeTree(marks);disposeTree(dash);
      renderer.dispose();
      renderer.forceContextLoss();
    }};
}
