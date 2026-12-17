/* 車廂和窗外共用場景與軌道座標。車內物件只在第一次切換時建立。 */
'use strict';

const rideLabel=L('乘客視角','Passenger','乗客視点');
const cabLabel=L('駕駛室','Cab','運転台');
const aisleLabel=L('車廂','Aisle','車内');
const seatSide=()=>STATIONS[S.next]?.plat==='I'?1:-1;
const defaultSide=()=>['enoden','tamsui'].includes(ROUTE.key)?-1:1;

function rideUI(){
  const b=$('bRide');
  b.innerHTML=liIcon('seat')+'<span></span>';
  b.onclick=()=>setPassenger(!S.passenger);
  const bar=$('seatBar');
  bar.innerHTML=[[-1,L('左窗','Left','左窓')],[0,aisleLabel],[1,L('右窗','Right','右窓')]].map(([d,t])=>
    `<button type="button" data-seat="${d}">${t}</button>`).join('')+
    `<button type="button" id="backToCab">${cabLabel}</button>`;
  bar.querySelectorAll('[data-seat]').forEach(btn=>btn.onclick=()=>selectSeat(+btn.dataset.seat));
  $('backToCab').onclick=()=>setPassenger(false);
  const canvas=$('view');
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!S.passenger||S.paused||e.button!==0) return;
    drag={x:e.clientX,yaw:S.look};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!S.passenger||!canvas.hasPointerCapture(e.pointerId)) return;
    S.lookingAtDoor=false;
    S.look=clamp(drag.yaw+(drag.x-e.clientX)*2.6/canvas.clientWidth,-2.7,2.7);
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
}

// 停站時把月台側按鈕換成車門。只有主動點選才會轉頭。
function updateDoorView(){
  const open=S.passenger&&S.doors?seatSide():0;
  if(S.doorView===open) return;
  S.doorView=open;
  if(!open&&S.lookingAtDoor) selectSeat(S.seat);
  for(const b of document.querySelectorAll('[data-seat],.tourbar [data-yaw]')){
    const side=Number(b.dataset.seat??b.dataset.yaw);
    if(!side) continue;
    if(!b.dataset.normal) b.dataset.normal=b.innerHTML;
    b.innerHTML=side===open?(side<0?L('左門','L door','左扉'):L('右門','R door','右扉')):b.dataset.normal;
    b.classList.toggle('platform-door',side===open);
  }
}

function selectSeat(side){
  S.seat=side;
  S.lookingAtDoor=S.doors&&side===seatSide();
  S.look=side*(S.lookingAtDoor?2.62:Math.PI/2);
  document.querySelectorAll('[data-seat],.tourbar [data-yaw]').forEach(b=>{
    const active=+(b.dataset.seat??b.dataset.yaw)===side;
    b.setAttribute('aria-pressed',active);
    b.classList.toggle('on',active);
  });
}
function setPassenger(on,side=defaultSide()){
  S.passenger=on;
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
  if(tourBar) tourBar.querySelector('[data-yaw="0"]').textContent=on?aisleLabel:L('前方','Ahead','前');
  if(on){
    if(!S.doors||!STATIONS[S.next]?.spot) factEl.hidden=true;
    selectSeat(side);
    S.lookNow=S.look;
    if(!S.tour) toast(L('手動駕駛中，仍需控制車速與停站','Manual driving remains active. Watch your speed and stops.','手動運転中です。速度と停車位置にご注意ください。'));
  }else{
    R3x.yaw=R3x.yawT=0;
    if(S.tour) tourLook(0);
  }
}

function buildCarriage(){
  const T=THREE, group=new T.Group(), doors=[], straps=[];
  const wood=ROUTE.key==='alishan'||ROUTE.key==='enoden';
  const accent=LINE_COLOR[ROUTE.key];
  const upholstery={hualien:0x286d94,alishan:0xa44c37,enoden:0x317764,tamsui:0x2787ad,
    keikyu:0xa94a57,keiyo:0x447e9d,airport:0x645991}[ROUTE.key]||accent;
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
        const light=0.76+dir.y*.18+dir.z*.075+dir.x*.035+Math.min(pt.y,2.4)*.05;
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
  const {box,tube,finish}=batch(group);
  const railX=.69,railY=2.13;
  const anchors=Array.from({length:30},(_,i)=>(i-14.5)*.62);
  const strip=(c,x,y,w,h)=>box(c,x,y,0,w,h,19.2);
  strip(wood?0x786050:0x64747d,0,-.05,2.9,.1);
  strip(0xebe9de,0,2.45,2.9,.12);
  const hasPosters=STATIONS.some(st=>st.spot);
  for(const side of [-1,1]){
    const x=side*1.415;
    strip(edge,x,2.25,.12,.36);
    strip(wall,side*1.34,2.25,.05,.32);
    strip(0x48545a,side*.91,.004,.035,.008);
    strip(0xbfc9cb,side*1.08,2.35,.48,.1);
    strip(warm,side*.76,2.34,.16,.12);
    strip(0x95a0a2,side*.64,2.36,.013,.06);
    for(let i=0;i<5;i++) strip(0x939d9c,side*(.22+.042*i),2.388,.018,.008);
    tube(steel,side*railX,railY,0,.024,19.2,Math.PI/2);
    for(let i=-2;i<=1;i++){
      const z=i*4.8;
      // 門洞中心在兩排座椅之間；左右各有獨立的兩扇滑門。
      const doorZ=z+2.4;
      for(const leaf of [-1,1]){
        const slide=new T.Group(), b=batch(slide);
        b.box(edge,0,.42,0,.068,.84,.72);
        b.box(edge,0,1.975,0,.068,.25,.72);
        for(const sign of [-1,1]) b.box(edge,0,1.345,sign*.316,.068,1.02,.088);
        for(const sign of [-1,1]) b.box(rubber,-side*.022,1.345,sign*.283,.04,1.04,.032);
        for(const h of [.835,1.855]) b.box(rubber,-side*.022,h,0,.04,.032,.58);
        b.box(rubber,-side*.01,1.04,-leaf*.351,.076,2.08,.019);
        b.box(accent,-side*.036,.76,0,.006,.045,.7);
        b.box(0xffca4e,-side*.037,1.94,-leaf*.21,.006,.074,.22);
        b.finish();
        slide.position.set(x,0,doorZ+leaf*.36); group.add(slide);
        doors.push({slide,side,leaf,base:slide.position.z});
      }
      box(0xffc447,side*1.345,.009,doorZ,.16,.018,1.43);
      for(let k=-4;k<=4;k++) box(rubber,side*1.35,.02,doorZ+k*.15,.135,.004,.065,0,.4);
    }
    for(let i=-2;i<=2;i++){
      const z=i*4.8;
      // 深窗框、膠條、窗台和金屬窗緣
      box(wall,x,.48,z,.17,.96,3.36);
      box(edge,x,2.025,z,.19,.17,3.36);
      for(const sign of [-1,1]){
        box(wall,x,1.445,z+sign*1.493,.17,1.02,.37);
        box(steel,side*1.308,1.45,z+sign*1.328,.06,1.08,.093);
        box(rubber,side*1.35,1.45,z+sign*1.27,.065,1.015,.043);
        box(0xe3e8e8,side*1.273,1.45,z+sign*1.342,.008,1.03,.013);
        box(edge,side*1.318,1.04,z+sign*1.656,.02,2.08,.028);
        tube(steel,side*.803,1.29,z+sign*1.477,.027,1.69);
        tube(steel,side*(.803+railX)/2,railY,z+sign*1.477,.025,.14,0,Math.PI/2);
        tube(0xeaf0ef,side*.777,1.29,z+sign*1.477,.003,1.69);
        box(0x778d95,side*1.03,.62,z+sign*1.488,.47,.46,.035);
        tube(steel,side*1.031,.86,z+sign*1.488,.027,.49,0,Math.PI/2);
      }
      for(const h of [.94,1.95]){
        box(steel,side*1.307,h,z,.06,.09,2.68);
        box(rubber,side*1.35,h+(h<1?.046:-.046),z,.065,.04,2.55);
      }
      box(wall,side*1.283,.93,z,.085,.026,2.63);
      box(0x344048,side*1.106,.2,z,.54,.395,2.95);
      box(0x79888e,side*1.066,.323,z,.635,.136,2.95);
      box(0xa2aeb2,side*.751,.372,z,.029,.048,2.95);
      for(let k=-2;k<=2;k++){
        const seatZ=z+.58*k;
        box(upholstery,side*1.034,.436,seatZ,.58,.11,.57);
        box(upholstery,side*1.254,.686,seatZ,.112,.441,.57,0,0,-side*.13);
        box(0x192e3b,side*1.182,.484,seatZ,.052,.022,.565);
        box(accent,side*1.184,.827,seatZ,.016,.04,.559,0,0,-side*.13);
        for(const sign of [-1,1]){
          box(0xabb9b8,side*1.04,.493,seatZ+sign*.262,.52,.005,.006);
          box(0xabb9b8,side*1.193,.693,seatZ+sign*.262,.007,.391,.006,0,0,-side*.13);
        }
      }
      tube(steel,side*railX,2.26,z,.018,.29);
    }
    for(const z of anchors) tube(steel,side*railX,railY,z,.032,.058,Math.PI/2);
  }
  // 車廂端門與貫通道
  for(const z of [-9.58,9.58]){
    box(wall,0,1.21,z,2.82,2.42,.09);
    const face=z-Math.sign(z)*.063;
    box(0x52616a,0,1.046,face,1.04,2.09,.06);
    box(0xc6cfcf,0,1.035,face-Math.sign(z)*.035,.94,2.03,.04);
    box(rubber,0,1.342,face-Math.sign(z)*.06,.695,.88,.03);
    box(0x40505b,0,1.348,face-Math.sign(z)*.08,.61,.81,.012);
    box(accent,0,.795,face-Math.sign(z)*.08,.925,.064,.018);
  }
  // 近端海報嵌在右側座椅隔板，靠走道的一邊與立桿相接。
  const dividerZ=4.8-1.488;
  if(hasPosters) box(steel,1.036,1.203,dividerZ,.47,.69,.028);
  finish();
  // 每條吊帶的原點都在自己的固定扣。先旋轉，再平移至橫桿，避免整排繞車廂中心擺動。
  const ring=new T.TorusGeometry(.064,.012,7,20);
  for(const side of [-1,1]){
    const row=new T.Group();
    row.position.set(side*railX,railY,0);
    for(const priority of [false,true]){
      const points=anchors.filter((z,i)=>(i%6===3)===priority);
      const parts=batch(row);
      parts.box(0x53585a,0,-.09,0,.018,.18,.035);
      parts.shape(ring,priority?0xffb948:0xfff9e8,0,-.235,0,1,1,1,0,-side*.52,0);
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
  ring.dispose(); tubeGeo.dispose(); boxGeo.dispose();
  // 路線色、停靠站與月台方向隨進站狀態更新。
  const sign=document.createElement('canvas'); sign.width=1024; sign.height=160;
  const ctx=sign.getContext('2d'), tex=new T.CanvasTexture(sign); tex.encoding=T.sRGBEncoding;
  const panel=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const board=(x,y,z,yaw,w,h,material=panel)=>{
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),material);
    plane.position.set(x,y,z); plane.rotation.y=yaw; group.add(plane);
  };
  for(const side of [-1,1]) for(const z of [-7.2,-2.4,2.4,7.2]) board(side*1.304,2.231,z,-side*Math.PI/2,1.35,.212);
  const caseBox=new T.Mesh(new T.BoxGeometry(1.49,.33,.145),new T.MeshBasicMaterial({color:rubber}));
  caseBox.position.set(0,2.217,0); group.add(caseBox); board(0,2.218,.077,0,1.43,.243);
  let poster;
  if(hasPosters){
    poster=stationPoster();
    board(1.036,1.205,dividerZ+.016,0,.43,.645,poster.material);
    board(.905,1.35,-9.52,0,.56,.84,poster.material);
    board(-.905,1.35,9.52,Math.PI,.56,.84,poster.material);
  }
  function updateSign(){
    const next=STATIONS[S.next]||STATIONS.at(-1);
    if(poster) poster.update(next);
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
  R3.scene.add(group);
  return {group,doors,straps,swing,updateSign};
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
  const {cam}=R3, active=S.passenger&&S.phase==='run';
  if(!active){
    if(R3.carriage?.group.visible){
      R3.carriage.group.visible=false;
      cam.near=.6; resize();
    }
    return;
  }
  const car=R3.carriage||(R3.carriage=buildCarriage());
  updateDoorView();
  car.group.visible=true;
  R3.glare.visible=false;
  const key=S.next+'-'+S.doors;
  if(car.key!==key){ car.key=key; car.updateSign(); }
  const f=fr(S.pos-14), t=S.t;
  car.group.position.set(f.x,f.y+PT,f.z); car.group.rotation.y=-f.th;
  const amt=S.doors?smooth(0,.85,Math.min(t-S.boarded[S.next],S.dwell)):0;
  for(const d of car.doors) d.slide.position.z=d.base+(d.side===seatSide()?amt*d.leaf*.7:0);
  const moving=Math.min(1,S.v/10), quiet=reduceMotion.matches;
  const lean=quiet?0:clamp(-Math.atan(S.acc/9.81),-.2,.2)+Math.sin(3*t)*.027*moving;
  car.swing(lean);
  const diff=S.look-S.lookNow;
  if(!S.paused) S.lookNow+=diff*(quiet?1:1-Math.exp(-dt*9));
  const side=Math.sin(S.lookNow), across=Math.abs(side);
  const aspect=W/H, pitch=across*.011, bob=quiet?0:.008*moving*Math.sin(t*6);
  const portrait=clamp((1.3-aspect)/.75,0,1)*across;
  // 直向窄螢幕的捷運月台保留一整跨視野，站碼與相鄰燈箱能一起入鏡。
  const fov=Math.min(94,Math.max(66,2*Math.atan(1.27/aspect)*180/Math.PI))-(ROUTE.metro?2:19)*portrait;
  if(cam.near!==.08||cam.fov!==fov){cam.near=.08; cam.fov=fov; cam.updateProjectionMatrix();}
  // 坐著看窗外，轉向走道時略微抬高視線。
  cam.position.set(side*(.08+.39*portrait),1.5-.135*across+bob,4.8-.24*across).applyQuaternion(car.group.quaternion).add(car.group.position);
  cam.rotation.set(pitch,-f.th-S.lookNow,quiet?0:.0025*moving*Math.sin(t*2),'YXZ');
  R3.sky.position.copy(cam.position); R3.stars.position.copy(cam.position);
}
