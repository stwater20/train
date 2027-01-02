/* 車廂和窗外共用場景與軌道座標。車內物件只在第一次切換時建立。 */
'use strict';

const rideLabel=L('乘客視角','Passenger','乗客視点');
const cabLabel=L('駕駛室','Cab','運転台');
const aisleLabel=L('車廂','Aisle','車内');
const seatSide=()=>platformRight(STATIONS[S.next])?1:-1;
const forestExpress=(train=TRAIN)=>train.key==='dl'&&['beimen','dulishan','jiaoliping','fenqihu','shizilu','erwanping','summit'].includes(ROUTE.journey?.id);
const crossSeats=(train=TRAIN)=>THSR||BULLET||forestExpress(train)||['ap2000','emu3000','kk2100','puyuma','ppush','chu','taroko'].includes(train.key);
const seatLabel=L('看座椅','Seats','座席');
const hasFrontSeat=()=>TRAIN.key==='e10'||TRAIN.key==='e500';
const sitLabel=L('座位','Sit','着席');
const swapLabel=L('換座','Swap','席替え');
const sitButton=attr=>'<button class="btn" type="button" data-'+attr+'="3" hidden>'+sitLabel+'</button>';
const coachBuilders={};
async function loadCoaches(){
  // Prefetch only the layouts that can be selected without leaving this route.
  const lighting=import('./kanto-light.js?v=2027010218')
    .then(m=>coachBuilders.illuminate=m.lightSaloon)
    .catch(err=>console.warn('Using standard saloon lighting',err));
  if(ROUTE.key==='enoden'){
    const [coach]=await Promise.all([import('./enoden-coach.js?v=2026123006'),lighting]);
    coachBuilders.enoden=coach.buildEnodenCoach;
    return;
  }
  if(AL||BULLET){
    const [coach]=await Promise.all([import('./rail-coaches.js?v=2027010102'),lighting]);
    coachBuilders.rail=coach.buildRailCoach;
    return;
  }
  await Promise.all([lighting,
    THSR&&!coachBuilders.amenities&&import('./thsr-seat.js?v=2027010121')
      .then(m=>coachBuilders.amenities??=m.mountAmenities()),
    TRAINS[ROUTE.key].some(crossSeats)&&import('./standard-coach.js?v=2027010220').then(m=>coachBuilders.standard=m.buildStandardCoach),
    !THSR&&import('./commuter.js?v=2027010218').then(m=>coachBuilders.commuter=m.buildCommuterInterior)
  ]);
}
// On a bench the view across the aisle is on the opposite side of the train.
function faceFromSeat(pose){
  S.sitTilt=S.sitNow=pose.tilt;
  S.lookNow=S.look=S.benchSide*pose.yaw;
  S.seatedModel=TRAIN.key;
}

function rideUI(){
  const b=$('bRide');
  b.innerHTML=liIcon('seat')+'<span></span>';
  b.onclick=()=>setPassenger(!S.passenger);
  const bar=$('seatBar');
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label',rideLabel);
  bar.innerHTML=[[-1,L('左窗','Left','左窓')],[0,aisleLabel],[1,L('右窗','Right','右窓')]].map(([d,t])=>
    `<button type="button" data-seat="${d}">${t}</button>`).join('')+
    `<button type="button" data-seat="2">${seatLabel}</button>${sitButton('seat')}<button type="button" id="backToCab">${cabLabel}</button>`;
  bar.querySelectorAll('[data-seat]').forEach(btn=>btn.onclick=()=>selectSeat(+btn.dataset.seat));
  $('backToCab').onclick=()=>setPassenger(false);
  const canvas=$('view');
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!S.passenger||S.onPlatform||S.paused||!e.isPrimary||e.button!==0) return;
    drag={id:e.pointerId,state:S,x:e.clientX,y:e.clientY,yaw:S.look,tilt:S.sitTilt||0};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId||!canvas.hasPointerCapture(e.pointerId)) return;
    if(drag.state!==S||!S.passenger||S.onPlatform||S.paused){drag=null;return;}
    if(!drag.moved){
      // A tap or a shaky finger must not cancel the platform-door view.
      if(Math.abs(e.clientX-drag.x)<5&&(S.seat!==3||Math.abs(e.clientY-drag.y)<5))return;
      drag.moved=true;
      S.lookingAtDoor=false;
      if(S.seat!==3)markSeat(null);
    }
    const yaw=drag.yaw+(drag.x-e.clientX)*2.6/canvas.clientWidth;
    if(S.seat===3){
      // Move the head without moving the eyes through the nearby seat or glass.
      const facing=crossSeats()?0:-S.benchSide*Math.PI/2;
      S.look=clamp(yaw,facing-1.31,facing+1.31);
      S.sitTilt=clamp(drag.tilt+(e.clientY-drag.y)*1.6/canvas.clientHeight,-.59,.44);
    }else if(S.seat===2&&hasFrontSeat())S.look=clamp(yaw,-1.3,1.3);
    else S.look=crossSeats()?yaw:clamp(yaw,-2.7,2.7);
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id===e.pointerId&&!drag.moved&&drag.state===S&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)
      coachBuilders.amenities?.pick(e);
  });
  canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null;});
}

// 停站時把月台側按鈕換成車門。只有主動點選才會轉頭。
function updateDoorView(){
  const open=S.passenger&&S.doors?seatSide():0;
  if(S.doorView===open) return;
  S.doorView=open;
  if(!open&&S.lookingAtDoor) selectSeat(S.seat);
  for(const b of document.querySelectorAll('[data-seat],.tourbar [data-yaw]')){
    const side=Number(b.dataset.seat??b.dataset.yaw);
    if(Math.abs(side)!==1) continue;
    if(!b.dataset.normal) b.dataset.normal=b.innerHTML;
    b.innerHTML=side===open?(side<0?L('左門','L door','左扉'):L('右門','R door','右扉')):b.dataset.normal;
    b.classList.toggle('platform-door',side===open);
  }
}

function selectSeat(side){
  if(side!==3)coachBuilders.amenities?.collapse();
  // A cut to the other end of the aisle avoids passing through seat backs.
  const cut=side>=2||S.seat>=2;
  if(side===3){
    if(S.seat===3&&S.benchSide){
      S.benchSide=-S.benchSide;
      if(typeof eggSwap==='function')eggSwap();
    }
    else S.benchSide??=TS||JP||BULLET?1:-1;
    S.seat=3;S.lookingAtDoor=false;
    // The first frame may still need to build this particular coach.
    const pose=R3?.carriages?.get(TRAIN.key)?.layout.seated;
    if(pose)faceFromSeat(pose);
    else S.seatedModel=null;
    markSeat(3);
    return;
  }
  S.seat=side;
  S.lookingAtDoor=S.doors&&side===seatSide();
  const layout=R3?.carriage?.layout;
  const doorAngle=layout?.doorAngle??(crossSeats()||AL?Math.PI/2:2.62);
  S.look=side===2?(hasFrontSeat()?0:Math.PI):side*(S.lookingAtDoor?doorAngle:Math.PI/2);
  if(cut)S.lookNow=S.look;
  markSeat(side);
}
function markSeat(side){
  document.querySelectorAll('[data-seat],.tourbar [data-yaw]').forEach(b=>{
    const active=+(b.dataset.seat??b.dataset.yaw)===side;
    if((b.dataset.seat??b.dataset.yaw)==='3'){
      b.textContent=active?swapLabel:sitLabel;
      const label=!active?L('坐到座位上','Sit down','座席に座る'):S.benchSide===1?
        L('換到左側座位','Move to a left seat','左側の座席へ'):L('換到右側座位','Move to a right seat','右側の座席へ');
      b.setAttribute('aria-label',label);b.title=label;
    }
    b.setAttribute('aria-pressed',active);
    b.classList.toggle('on',active);
  });
}
function setPassenger(on,side=3){
  if(!S.passenger&&on&&side===3)S.seat=0;
  S.passenger=on;
  if(!on)coachBuilders.amenities?.collapse();
  updateDoorView();
  document.body.classList.toggle('passenger',on);
  const b=$('bRide'), next=on?cabLabel:rideLabel;
  b.title=next+' (V)';
  b.setAttribute('aria-label',next);
  b.setAttribute('aria-pressed',on);
  b.querySelector('span').textContent=next;
  const title=$('hTitle').querySelector('span');
  if(title) title.textContent=on?LINE_NAME+' · '+rideLabel:ROUTE.title;
  $('view').setAttribute('aria-label',on?rideLabel:L('駕駛室前方視野','View from the cab','運転台からの前方視界'));
  $('seatBar').hidden=!on||S.tour;
  document.querySelectorAll('[data-seat="2"],.tourbar [data-yaw="2"]').forEach(b=>{
    b.hidden=!on||!(crossSeats()||hasFrontSeat());
    b.textContent=hasFrontSeat()?L('展望席','Front','展望席'):seatLabel;
  });
  document.querySelectorAll('[data-seat="3"],.tourbar [data-yaw="3"]').forEach(b=>b.hidden=!on);
  const autoCab=tourBar?.querySelector('[data-yaw="4"]');
  if(autoCab)autoCab.hidden=on;
  if(tourBar) tourBar.querySelector('[data-yaw="0"]').textContent=on?aisleLabel:L('前方','Ahead','前');
  if(on){
    if(!S.doors||!STATIONS[S.next]?.spot) factEl.hidden=true;
    selectSeat(side);
    S.lookNow=S.look;
    if(!S.tour && !S.express) toast(L('手動駕駛中，請控制車速與停站','Manual driving. Mind speed and stops.','手動運転中。速度と停車位置に注意。'));
  }else{
    R3x.yaw=R3x.yawT=0;
    if(S.tour) tourLook(0);
  }
}

function buildCarriage(){
  const T=THREE, group=new T.Group(), doors=[], straps=[];
  const st=isN700ST(),express=crossSeats()||AL;
  const wide=THSR||BULLET, width=wide?3.2:2.9;
  group.name='interior-'+TRAIN.key;
  const enoden=ROUTE.key==='enoden',wood=AL;
  const accent=({chu:'#30857c',ppush:'#d67b37',taroko:'#eb8a28',puyuma:'#cf283c',emu3000:'#44494e'})[TRAIN.key]||LINE_COLOR[ROUTE.key];
  const wall=wood?0xe5cfa9:0xe5e8e5, edge=wood?0x956744:0xb4c0c4;
  const steel=0xb5c1c4, rubber=0x213039, warm=0xfff5d5;
  const boxGeo=new T.BoxGeometry(), tubeGeo=new T.CylinderGeometry(1,1,1,14);
  const matrix=new T.Matrix4(), normal=new T.Matrix3(), pt=new T.Vector3(), dir=new T.Vector3();
  const dummy=new T.Object3D(), ink=new T.Color();
  // 合併固定零件，用面朝向和頂點高度決定明暗，避免為每張座椅發出繪製指令。
  function batch(parent){
    const pos=[],col=[],idx=[];
    function shape(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      dummy.position.set(x,y,z); dummy.scale.set(w,h,d); dummy.rotation.set(rx,ry,rz); dummy.updateMatrix();
      matrix.copy(dummy.matrix); normal.getNormalMatrix(matrix); ink.set(color);
      const offset=pos.length/3;
      for(let i=0;i<geo.attributes.position.count;i++){
        pt.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(matrix);
        dir.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(normal);
        const shade=1-.24*Math.exp(-Math.abs(pt.y)*4)-.085*Math.abs(pt.x);
        const light=(.86+dir.y*.18+dir.z*.085+dir.x*.045+Math.min(pt.y,2.4)*.047)*shade;
        pos.push(pt.x,pt.y,pt.z); col.push(ink.r*light,ink.g*light,ink.b*light);
      }
      const count=geo.index?geo.index.count:geo.attributes.position.count;
      for(let i=0;i<count;i++) idx.push(offset+(geo.index?geo.index.getX(i):i));
    }
    const box=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>shape(boxGeo,c,x,y,z,w,h,d,rx,ry,rz);
    const tube=(c,x,y,z,r,h,rx=0,rz=0)=>shape(tubeGeo,c,x,y,z,r,h,r,rx,0,rz);
    function finish(count=0){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
      geometry.setIndex(idx);
      const material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false});
      const mesh=count?new T.InstancedMesh(geometry,material,count):new T.Mesh(geometry,material);
      parent.add(mesh);
      return mesh;
    }
    return {box,tube,shape,finish};
  }
  const {box,tube,shape,finish}=batch(group);
  // Rounded upholstery shares the same vertex-colour batch as the car shell.
  const padGeo=new T.BoxGeometry(1,1,1,4,4,4),padPos=padGeo.attributes.position;
  for(let i=0;i<padPos.count;i++){
    pt.fromBufferAttribute(padPos,i);
    const center=pt.clone().clampScalar(-.31,.31);
    pt.sub(center).normalize().multiplyScalar(.19).add(center);
    padPos.setXYZ(i,pt.x,pt.y,pt.z);
  }
  padGeo.computeVertexNormals();
  const pad=(...args)=>shape(padGeo,...args);
  function standardShell(){
    const floor=document.createElement('canvas');floor.width=256;floor.height=512;
    const fc=floor.getContext('2d'),shadow=fc.createLinearGradient(0,0,256,0);
    const jrFloor=({e235:'#777d7e',e233:'#998c76',e233chuo:'#9a897e',k209:'#8f9093',kk1000:'#535e76',kk600:'#9b9690',kk2100:'#b7b8b2'})[TRAIN.key];
    const base=jrFloor??(TRAIN.key==='chu'?'#8e4641':THSR?(st?'#85847e':'#655f51'):BULLET?'#bfc2c4':wood?'#86715e':express?'#515761':'#75848a');
    for(const [t,c] of [[0,'#172830'],[.24,'#344651'],[wide?.31:.34,base],[THSR?.42:BULLET?.58:.5,wide?(st?'#bcbab0':BULLET?'#d3d6d9':'#8b8474'):wood?'#aa9380':express?'#75787f':'#95a3a4'],[.66,base],[.76,'#344651'],[1,'#172830']])shadow.addColorStop(t,c);
    fc.fillStyle=shadow;fc.fillRect(0,0,256,512);
    if(KY||KK){
      // A satin aisle between the darker floor strips under the benches.
      const gloss=fc.createLinearGradient(0,0,256,0);
      for(const [a,b] of [[0,'#07101b66'],[.26,'#26343d44'],[.35,'#fefaea23'],[.51,'#fffcf518'],[.66,'#fdf7df36'],[.76,'#13172240'],[1,'#0408146b']])gloss.addColorStop(a,b);
      fc.fillStyle=gloss;fc.fillRect(0,0,256,512);
    }
    if(TRAIN.key==='chu'||TRAIN.key==='ppush'){
      // Waxed vinyl aisle bounded by the dark mounting tracks of each seat pair.
      const chu=TRAIN.key==='chu',runner=fc.createLinearGradient(0,0,256,0);
      for(const [x,t] of [[0,'#403b34'],[.375,'#766859'],[.396,'#302822'],[.406,chu?'#83352a':'#537463'],
        [.51,chu?'#bf5a43':'#8bb79a'],[.594,chu?'#893425':'#628671'],[.604,'#302822'],[.625,'#766859'],[1,'#403b34']])
        runner.addColorStop(x,t);
      fc.fillStyle=runner;fc.fillRect(0,0,256,512);
      for(const x of [100,155]){fc.fillStyle='#bbb7a9';fc.fillRect(x,0,1,512);}
    }
    for(let i=0;i<12500;i++){
      fc.fillStyle=i%2?'#ffffff28':'#070d1b30';fc.fillRect(rnd(i)*256,rnd(i+173)*512,1,wood?15:1.4);
    }
    if(THSR){
      // Offset the runner to follow the 2 + 3 layout. The older saloon
      // has a field of small pale flecks on a darker floor.
      if(!st)for(let y=0;y<512;y+=6)for(let x=y%12?0:3;x<256;x+=6){
        fc.fillStyle=rnd(y*256+x)>.6?'#efe0b36b':'#25263567';fc.fillRect(x,y,1.45,1.55);
      }
      const aisle=fc.createLinearGradient(0,0,256,0);
      for(const [x,t] of [[0,.58],[.28,.45],[.33,.17],[.42,0],[.51,.17],[.56,.45],[1,.58]])
        aisle.addColorStop(x,'rgba(13,23,34,'+t+')');
      fc.fillStyle=aisle;fc.fillRect(0,0,256,512);
    }
    const floorTex=new T.CanvasTexture(floor);floorTex.encoding=T.sRGBEncoding;floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.y=4;
    const mat=new T.Mesh(new T.PlaneGeometry(width,BULLET?24.8:19.1),new T.MeshBasicMaterial({map:floorTex,toneMapped:false}));
    mat.name='lit-coach-floor';
    mat.rotation.x=-Math.PI/2;mat.position.y=.002;if(!AL)group.add(mat);
    if(!st&&!BULLET)for(let i=-7;i<=7;i++){
      box(0xb1b6af,0,2.386,i*1.22,1.36,.012,.012);
      box(0xf9f7e9,0,2.382,i*1.22+.014,1.36,.009,.009);
    }
    strip(wood?0x786050:0x64747d,0,-.05,width,.1);
    strip(0xebe9de,0,2.45,width,.12);
  }
  const railX=.69,railY=2.13;
  const anchors=Array.from({length:30},(_,i)=>(i-14.5)*.62);
  const strip=(c,x,y,w,h)=>box(c,x,y,0,w,h,BULLET?24.9:19.2);
  if(!enoden)standardShell();
  const hasPosters=STATIONS.some(st=>st.spot);
  const build=enoden?coachBuilders.enoden:AL||BULLET?coachBuilders.rail:express?coachBuilders.standard:coachBuilders.commuter;
  const layout=build({T,group,batch,box,tube,shape,pad,padGeo,strip,wall,edge,steel,rubber,warm,wood,accent,doors,hasPosters,anchors,railX,railY,TRAIN,THSR,
    thsrStops:THSR?ROUTE.stations:null,intercityTrim:true});
  const aisleX=layout.aisleX??0;
  if(AL)group.scale.set(.8,1,.58);
  // End doors and displays follow the aisle on trains with asymmetric seating.
  if(!AL&&!enoden&&!layout.saloonEnds)for(const z of BULLET?[-12.4,12.4]:[-9.58,9.58]){
    const d=Math.sign(z),face=z-d*.063;
    box(st?0xe3dfd7:wall,0,1.21,z,width,2.42,.09);
    box(0x52616a,aisleX,1.046,face,.971,2.09,.06);
    box(layout.doorPaint??(st?0xe9e6df:0xc6cfcf),aisleX,1.035,face-d*.035,.94,2.03,.04);
    box(rubber,aisleX,1.342,face-d*.06,st?.254:.55,st?1.076:.88,.03);
    box(0x40505b,aisleX,1.348,face-d*.08,st?.224:.49,st?1.04:.81,.012);
    if(!wide&&!layout.doorPaint)box(accent,aisleX,.795,face-d*.08,.925,.064,.018);
  }
  const dividerZ=layout.dividerZ;
  const body=finish();
  layout.onBuilt?.(body);
  // 每條吊帶的原點都在自己的固定扣。先旋轉，再平移至橫桿，避免整排繞車廂中心擺動。
  padGeo.dispose();
  const ring=new T.TorusGeometry(.064,.012,7,20);
  for(const side of [-1,1]){
    if(!layout.strapAnchors)break;
    const row=new T.Group();
    row.position.set(side*layout.strapX,layout.strapY,0);
    for(const priority of [false,true]){
      const points=layout.strapAnchors.filter((z,i)=>(layout.isPriority?.(z)??(i%6===3))===priority);
      if(!points.length)continue;
      const parts=batch(row);
      if(layout.handle)layout.handle(parts,ring,priority);
      else{
        parts.box(0x53585a,0,-.09,0,.018,.18,.035);
        parts.shape(ring,priority?layout.strapPriority:layout.strapColor,0,-.235,0,1,1,1,0,-side*.52,0);
      }
      const mesh=parts.finish(points.length);
      mesh.userData.anchors=points;
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
    group.add(row); straps.push(row);
  }
  let previousLean;
  function swing(lean){
    if(lean===previousLean) return;
    previousLean=lean;
    matrix.makeRotationX(lean);
    for(const row of straps) for(const mesh of row.children){
      mesh.userData.anchors.forEach((z,i)=>mesh.setMatrixAt(i,matrix.setPosition(0,0,z)));
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  swing(0);
  layout.handleGeometry?.dispose();
  ring.dispose(); tubeGeo.dispose(); boxGeo.dispose();
  // 路線色、停靠站與月台方向隨進站狀態更新。
  const sign=document.createElement('canvas'); sign.width=1024; sign.height=160;
  const ctx=sign.getContext('2d'), tex=new T.CanvasTexture(sign); tex.encoding=T.sRGBEncoding;
  const panel=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const board=(x,y,z,yaw,w,h,material=panel)=>{
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),material);
    plane.position.set(x,y,z); plane.rotation.y=yaw; group.add(plane);
  };
  if(layout.display)layout.display(board);
  else if(!express)for(const side of [-1,1]) for(const z of layout.signZs) board(side*1.304,2.231,z,-side*Math.PI/2,1.35,.212);
  if(!AL&&!enoden&&!layout.doorScreens){
    const caseBox=new T.Mesh(new T.BoxGeometry(1.49,.33,.145),new T.MeshBasicMaterial({color:rubber}));
    const z=BULLET?-12.256:express?-9.436:0;
    caseBox.position.set(aisleX,2.217,z);group.add(caseBox);board(aisleX,2.218,z+.077,0,1.43,.243);
  }
  let poster;
  if(hasPosters&&!enoden){
    poster=stationPoster();
    if(Number.isFinite(dividerZ))board(1.036,1.205,dividerZ+.04,0,.43,.645,poster.material);
    if(layout.saloonEnds){
      const [front,rear]=layout.saloonEnds;
      board(.903,1.36,front+.056,0,.605,.671,poster.material);
      board(-.903,1.36,rear-.056,Math.PI,.605,.671,poster.material);
    }else{
      board(.905,1.35,BULLET?-12.34:-9.52,0,.56,.84,poster.material);
      board(-.905,1.35,BULLET?12.34:9.52,Math.PI,.56,.84,poster.material);
    }
  }
  function updateSign(){
    const next=STATIONS[S.next]||STATIONS.at(-1);
    if(poster) poster.update(next);
    if(layout.drawSign){
      layout.drawSign(ctx,next,seatSide());
      tex.needsUpdate=true;
      return;
    }
    if(layout.saloonEnds){
      ctx.fillStyle='#1e1b1a';ctx.fillRect(0,0,1024,160);
      const chu=TRAIN.key==='chu';
      ctx.textBaseline='middle';ctx.font='bold 92px '+SHARE_FONT;
      ctx.fillStyle=ctx.shadowColor=chu?'#ff4b28':'#ffaf4a';ctx.shadowBlur=13;
      ctx.fillText(S.doors?L('本站','At','停車中'):L('下站','Next','次は'),32,85,241);
      ctx.fillText(stName(next),330,85,593);
      ctx.fillText(seatSide()<0?'◀':'▶',919,85,75);
      ctx.shadowBlur=0;ctx.fillStyle='#28190f73';
      for(let i=0;i<1024;i+=8)ctx.fillRect(i,0,1.5,160);
      for(let i=0;i<160;i+=8)ctx.fillRect(0,i,1024,1.5);
      tex.needsUpdate=true;
      return;
    }
    ctx.fillStyle='#091016';ctx.fillRect(0,0,1024,160);
    ctx.fillStyle=accent;ctx.fillRect(0,0,18,160);
    ctx.fillStyle='#e1edec';ctx.textBaseline='middle';
    ctx.font='600 36px '+SHARE_FONT;
    ctx.fillText(S.doors?L('停靠','At','停車中'):L('下一站','Next','次は'),44,57,145);
    ctx.fillStyle='#ffcb64';ctx.font='700 66px '+SHARE_FONT;
    ctx.fillText(stName(next),210,58,610);
    ctx.fillStyle='#cedde5';ctx.font='600 39px '+SHARE_FONT;
    ctx.fillText(seatSide()<0?L('◀ 左','◀ L','◀ 左'):L('右 ▶','R ▶','右 ▶'),870,57);
    ctx.fillStyle='#56636c';ctx.fillRect(70,124,882,7);
    ctx.fillStyle='#ffa936';ctx.fillRect(70,124,882*(S.next-1)/(STATIONS.length-1),7);
    STATIONS.forEach((_,i)=>{
      ctx.fillStyle=i<=S.next?'#ffc15a':'#8d9ca1';ctx.beginPath();ctx.arc(70+i*882/(STATIONS.length-1),127,i===S.next?14:9,0,7);ctx.fill();
    });
    tex.needsUpdate=true;
  }
  // N700ST: brighten the rack as the train approaches. Spill falls off
  // towards the side wall without a point light or a transparent overlay.
  let arrival;
  if(st){
    const light=new T.MeshBasicMaterial({color:0xfff4cf,toneMapped:false,vertexColors:true});
    const strip=new T.PlaneGeometry(.49,17.38,5,1),rgb=[];
    const wash=[1.08,.84,.59,.43,.33,.21];
    for(let i=0;i<strip.attributes.position.count;i++){
      const value=wash[i%wash.length];rgb.push(value,value,value);
    }
    strip.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    for(const d of [-1,1]){
      const lamp=new T.Mesh(strip,light);
      lamp.rotation.x=Math.PI/2;lamp.scale.x=d;
      lamp.position.set(d*1.31,1.884,0);
      group.add(lamp);
    }
    const cruising=new T.Color(0x777c84),approach=new T.Color(0xfff6e6);
    arrival=dist=>light.color.lerpColors(cruising,approach,1-smooth(100,1100,dist));
  }
  coachBuilders.illuminate?.(T,group,layout);
  R3.scene.add(group);
  const glass=passengerGlass(group,layout,express,wide);
  return {group,doors,straps,swing,updateSign,arrival,layout,glass};
}

// Two clipped panes behind the actual frames. Avoid a second rendering of the
// full interior on phones: a small drawing suggests the reflected lights, grab
// handles or seat backs. The view angle shifts the reflection, never the rain.
function passengerGlass(group,layout,express,wide){
  const T=THREE, planes=[],distance=layout.glassX??(wide?1.692:1.51);
  const eye=new T.Vector3(),height=express?1.22:1.4;
  let reflection,water;
  function build(droplets){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=256;
    const c=canvas.getContext('2d');
    if(droplets){
      for(let i=0;i<365;i++){
        const x=rnd(i)*512,y=rnd(i+443)*256,r=.6+2.2*rnd(i+117)**2;
        c.fillStyle='#0f22334a';c.beginPath();c.ellipse(x,y,r,r*1.32,0,0,7);c.fill();
        c.fillStyle='#e1f7ffae';c.beginPath();c.arc(x-r*.25,y-r*.38,r*.53,0,7);c.fill();
      }
    }else{
      const fill=c.createLinearGradient(0,0,0,256);
      fill.addColorStop(0,'#def2ffa1');fill.addColorStop(.56,'#c6e5fe16');fill.addColorStop(1,'#9fc1cf49');
      c.fillStyle=fill;c.fillRect(0,0,512,256);
      c.shadowColor='#e6f5ff';c.shadowBlur=9;
      c.fillStyle='#fffce2b9';c.fillRect(7,66,497,6);c.fillRect(7,80,497,1);
      c.shadowBlur=0;
      if(express&&(!AL||forestExpress())){
        for(let x=45;x<512;x+=256){
          c.fillStyle=THSR?'#e4d5c488':TRAIN.key==='chu'?'#28656d99':TRAIN.key==='ppush'?'#ad354999':'#748fb799';
          c.beginPath();c.moveTo(x-24,256);c.quadraticCurveTo(x-8,166,x+18,168);c.lineTo(x+85,168);
          c.quadraticCurveTo(x+111,166,x+103,256);c.fill();
          c.fillStyle='#fffdfb92';c.fillRect(x+16,165,60,26);
        }
      }else{
        c.fillStyle='#cddcef70';c.fillRect(0,94,512,3);c.fillRect(384,84,4,172);
        if(layout.strapAnchors)for(let x=65;x<512;x+=123){
          c.fillRect(x,97,3,25);c.strokeStyle='#f6efc5a8';c.lineWidth=4;
          c.beginPath();
          if(layout.handleGeometry){
            c.moveTo(x+1,122);c.lineTo(x+12,140);c.lineTo(x-10,140);c.closePath();
          }else c.arc(x+1,133,11,0,7);
          c.stroke();
        }
      }
    }
    if(!droplets){
      const fade=c.createLinearGradient(0,0,0,256);
      fade.addColorStop(0,'transparent');fade.addColorStop(.12,'white');
      fade.addColorStop(.87,'white');fade.addColorStop(1,'transparent');
      c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,512,256);
    }
    const tex=new T.CanvasTexture(canvas);
    tex.wrapS=T.RepeatWrapping;tex.repeat.x=3.5;tex.encoding=T.sRGBEncoding;
    const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex,toneMapped:false,fog:false});
    const geo=new T.PlaneGeometry(7.2,1.28);
    for(const side of [-1,1]){
      const glass=new T.Mesh(geo,material);
      glass.name=droplets?'window-rain':'window-reflection';
      glass.rotation.y=-side*Math.PI/2;
      glass.position.set(side*(distance+(droplets?.004:0)),height,layout.seatZ);
      group.add(glass);planes.push({side,glass});
    }
    return material;
  }
  return (shade,wet)=>{
    const visible=Math.abs(Math.sin(S.lookNow))>.34&&!S.lookingAtDoor&&!S.film;
    const detail=window.railFX?.level??1;
    const center=S.seat===3?(layout.seated.glassZ??layout.seatZ):S.seat===2&&layout.front?layout.front.z:layout.seatZ;
    // Preserve the view of the passing landscape on low-end devices.
    // Keep the rain on the outer pane even when the inner reflection sleeps.
    const reflect=visible&&(detail>0||shade>.15);
    if(reflect&&!reflection)reflection=build(false);
    if(visible&&wet>.05&&!water)water=build(true);
    if(reflect){
      // Project the reflected saloon behind the pane. Only eye displacement
      // changes parallax, so panning cannot drag the reflection along the glass.
      group.worldToLocal(eye.copy(R3.cam.position));
      const side=Math.sign(Math.sin(S.lookNow)),depth=(wide?1.22:.95)/Math.max(.25,distance-side*eye.x);
      const {repeat,offset}=reflection.map;
      repeat.set(7.2*(1+depth)/2.45,1.28*(1+depth)/1.96);
      offset.set(.5+side*(center-eye.z)*depth/2.45-repeat.x*.5,.5+(height-eye.y)*depth/1.96-repeat.y*.5);
      // A grazing view reflects more of the lit interior. Increase it
      // smoothly near a dark portal instead of switching material.
      const grazing=1-Math.abs(Math.sin(S.lookNow));
      reflection.opacity=detail===0?.2*(shade-.15):.04+.20*shade+(.08+.12*shade)*grazing*grazing;
    }else if(reflection)reflection.opacity=0;
    if(water)water.opacity=.72*wet;
    for(const {side,glass} of planes){
      glass.position.z=center;
      glass.visible=visible&&side*Math.sin(S.lookNow)>0&&glass.material.opacity>.005&&!(S.doors&&seatSide()===side);
    }
  };

}

// 共用一張畫布。只在站點改變時更新，避免慢載入的上一張圖蓋住新站名。
function stationPoster(){
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=768;
  const ctx=canvas.getContext('2d'), texture=new THREE.CanvasTexture(canvas);
  texture.encoding=THREE.sRGBEncoding;
  const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false,fog:false});
  let current;
  function update(st){
    if(st===current||!st.spot) return;
    current=st;
    ctx.fillStyle='#fff4d9'; ctx.fillRect(0,0,512,768);
    ctx.fillStyle='#15354a'; ctx.fillRect(0,0,512,440);
    ctx.fillStyle='#fdb456'; ctx.fillRect(28,414,104,8);
    ctx.fillStyle='#15354a';
    ctx.font='700 44px '+SHARE_FONT; ctx.fillText(st.code,28,500,450);
    ctx.font='900 84px '+SHARE_FONT; ctx.fillText(st.name,25,598,458);
    ctx.font='700 43px '+SHARE_FONT; ctx.fillText(st.spot.title,28,665,456);
    ctx.fillStyle='#2d6371'; ctx.font='700 30px '+SHARE_FONT;
    ctx.fillText('SecTools.tw',484-ctx.measureText('SecTools.tw').width,741);
    texture.needsUpdate=true;
    withTravelArt(stationDesign(st,S.next),(image,x,y,w,h)=>{
      if(st!==current) return;
      ctx.drawImage(image,x,y+h*.125,w,h*.75,0,0,512,384);
      texture.needsUpdate=true;
    });
  }
  return {material,update};
}

function passengerCamera(dt){
  const {cam}=R3, active=(S.passenger||S.onPlatform)&&S.phase==='run';
  if(!active){
    if(R3.carriage?.group.visible){
      R3.carriage.group.visible=false;
      cam.near=.6; resize();
    }
    return;
  }
  // Reusing the landscape must never reuse a different model’s seats.
  const stock=R3.carriages??=new Map();
  if(!stock.has(TRAIN.key))stock.set(TRAIN.key,buildCarriage());
  const car=stock.get(TRAIN.key), layout=car.layout;
  if(R3.carriage&&R3.carriage!==car)R3.carriage.group.visible=false;
  R3.carriage=car;
  updateDoorView();
  car.group.visible=true;
  car.arrival?.((STATIONS[S.next]?.pos??END)-S.pos);
  R3.glare.visible=false;
  const key=S.next+'-'+S.doors;
  if(car.key!==key){ car.key=key; car.updateSign(); }
  const coachPos=S.pos-(TRAIN.loco||0)-(layout.offset??R3x.tokyoWay?.coachOffset??14), f=fr(coachPos), t=S.t;
  car.group.position.set(f.x,f.y+PT,f.z);
  car.group.rotation.set(0,-f.th,bodyTilt(coachPos),'YXZ');
  coachBuilders.amenities?.bind(layout);
  layout.updateInterior?.(dt);
  const amt=S.doors?smooth(0,.85,Math.min(t-S.boarded[S.next],S.dwell)):0;
  for(const d of car.doors){
    const opened=d.side===seatSide()?amt:0;
    if(d.setOpen)d.setOpen(opened);
    else d.slide.position.z=d.base+opened*d.leaf*(d.travel??.7);
  }
  const moving=Math.min(1,S.v/10), quiet=reduceMotion.matches;
  const lean=quiet?0:clamp(-Math.atan(S.acc/9.81),-.2,.2)+Math.sin(3*t)*.027*moving;
  car.swing(lean);
  if(S.onPlatform)return; // Preserve the original seat, head angle and view across the aisle.
  const sitting=S.seat===3;
  if(sitting&&S.seatedModel!==TRAIN.key)faceFromSeat(layout.seated);
  const diff=S.look-S.lookNow;
  const transverse=crossSeats();
  if(!S.paused)S.lookNow+=(transverse?Math.atan2(Math.sin(diff),Math.cos(diff)):diff)*(quiet?1:1-Math.exp(-dt*9));
  const side=Math.sin(S.lookNow), across=Math.abs(side);
  const aspect=W/H, bob=quiet?0:.008*moving*Math.sin(t*6);
  const portrait=clamp((1.3-aspect)/.75,0,1);
  const door=S.lookingAtDoor&&S.doors;
  const faceSeats=transverse&&Math.cos(S.lookNow)<0;
  const windowView=transverse&&!door?smooth(.35,1,across):0;
  const wideFov=Math.min(94,Math.max(66,2*Math.atan(1.27/aspect)*180/Math.PI));
  const fov=sitting?clamp(2*Math.atan(1.06/aspect)*180/Math.PI,61,86):wideFov-((ROUTE.metro?2:19)*portrait*across)-windowView*(THSR?6-4*portrait:12-6*portrait);
  if(cam.near!==.05||cam.fov!==fov){cam.near=.05;cam.fov=fov;cam.updateProjectionMatrix();}
  const aisle=layout.aisleX??0;
  let x=side*(layout.eyeX+(layout.portraitX??(transverse?.16:.29))*portrait)+(1-across)*aisle;
  let y=(faceSeats?1.49:1.565)*(1-across)+layout.eyeY*across;
  let z=layout.seatZ+(transverse?-.33:.25)*(1-across);
  // Aisle: clear the raised headrest of the nearest row. Side: keep
  // the area inside the roller blind in frame on a narrow display.
  if(THSR)z+=.093*portrait*windowView-.27*(1-across);
  if(door){
    x=S.seat*(layout.doorEyeX??.04);
    z=layout.doorZ-(layout.doorAngle?0:2.26);
    y=1.44;
  }
  const front=S.seat===2&&layout.front;
  if(front){
    ({x,y,z}=front);
  }else if(S.seat===2){
    x=aisle;y=(layout.saloonEnds?1.492:1.36)+bob;z=layout.saloonEnds?layout.saloonEnds[0]+.19:BULLET?-10.76:-8.86;
  }
  if(sitting){
    x=S.benchSide*layout.seated.x;
    y=layout.seated.y;
    z=layout.seated.z;
    if(!S.paused)S.sitNow+=(S.sitTilt-S.sitNow)*(quiet?1:1-Math.exp(-dt*10));
  }
  const pitch=sitting?S.sitNow:front?-.018:S.seat===2?(layout.saloonEnds?-.095:-.215):transverse?-.116*(1-across):.011*across;
  cam.position.set(x,y+bob,z).multiply(car.group.scale).applyQuaternion(car.group.quaternion).add(car.group.position);
  cam.rotation.set(pitch,-S.lookNow,quiet?0:.0025*moving*Math.sin(t*2),'YXZ');
  cam.quaternion.premultiply(car.group.quaternion);
  R3.sky.position.copy(cam.position); R3.stars.position.copy(cam.position);
}
