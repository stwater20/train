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
    seatViewButton()+
    `<button type="button" id="backToCab">${cabLabel}${liIcon('right')}</button>`;
  bar.querySelectorAll('[data-seat]').forEach(btn=>btn.onclick=()=>selectSeat(+btn.dataset.seat));
  bar.querySelector('.seat-view').onclick=toggleSeatView;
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

function seatViewButton(){
  return '<button type="button" class="btn seat-view" hidden></button>';
}
function updateSeatButton(){
  document.querySelectorAll('.seat-view').forEach(b=>{
    b.hidden=!S.passenger;
    b.textContent=S.windowView?L('對座','Seats','向かい席'):L('窗景','Window','窓景色');
    b.title=b.textContent+' (B)';
  });
}
function toggleSeatView(){
  if(!S.passenger||S.paused) return;
  S.windowView=!S.windowView;
  selectSeat(S.seat||defaultSide(),false);
  updateSeatButton();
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

function selectSeat(side,showDoor=true){
  S.seat=side;
  S.lookingAtDoor=showDoor&&S.doors&&side===seatSide();
  S.look=side*(S.lookingAtDoor?2.62:Math.PI/2);
  document.querySelectorAll('[data-seat],.tourbar [data-yaw]').forEach(b=>{
    const active=+(b.dataset.seat??b.dataset.yaw)===side;
    b.setAttribute('aria-pressed',active);
    b.classList.toggle('on',active);
  });
}
function setPassenger(on,side=defaultSide()){
  S.passenger=on;
  S.windowView=false;
  S.viewMix=0;
  updateSeatButton();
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
    factEl.hidden=true;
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
    keikyu:0xa94a57,keiyo:0x447e9d,airport:0x645991}[ROUTE.key];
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
    function finish(){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
      geometry.setIndex(idx);
      parent.add(new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false})));
    }
    return {box,tube,shape,finish};
  }
  const {box,tube,finish}=batch(group);
  const strip=(c,x,y,w,h)=>box(c,x,y,0,w,h,19.2);
  strip(wood?0x786050:0x64747d,0,-.05,2.9,.1);
  strip(0xebe9de,0,2.45,2.9,.12);
  for(const side of [-1,1]){
    const x=side*1.415;
    strip(edge,x,2.25,.12,.36);
    strip(wall,side*1.34,2.25,.05,.32);
    strip(0x48545a,side*.91,.004,.035,.008);
    strip(0xbfc9cb,side*1.08,2.35,.48,.1);
    strip(warm,side*.76,2.34,.16,.12);
    strip(0x95a0a2,side*.64,2.36,.013,.06);
    for(let i=0;i<5;i++) strip(0x939d9c,side*(.22+.042*i),2.388,.018,.008);
    tube(steel,side*.69,2.13,0,.024,19.2,Math.PI/2);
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
      tube(steel,side*.69,2.25,z,.018,.27);
    }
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
  finish();
  // 吊環與列車加減速同步。整側共用一支轉軸。
  const ring=new T.TorusGeometry(.064,.012,7,20);
  for(const side of [-1,1]){
    const row=new T.Group(), parts=batch(row);
    for(let i=-14;i<=14;i++){
      const z=i*.59+.295;
      parts.box(0x53585a,0,-.091,z,.018,.19,.035);
      parts.tube(steel,0,0,z,.032,.055,Math.PI/2);
      parts.shape(ring,i%6===0?0xffb948:0xfff9e8,0,-.24,z,1,1,1,0,side*.85,0);
    }
    parts.finish(); row.position.set(side*.69,2.13,0); group.add(row); straps.push(row);
  }
  const commuters=buildCommuters(group);
  // 兩排遠座交錯入座。每位旅客一個網格，讓座位數隨上下車變化。
  const riders=[], sphere=new T.SphereGeometry(1,10,8);
  const coats=[0xde9b4b,0x384d63,0x8f4842,0x3f7671,0xd4d2c8,0x485779,0x68515e];
  for(let i=0;i<20;i++){
    const seat=i*7%20, side=seat<10?-1:1;
    const person=new T.Group(), parts=batch(person);
    const coat=coats[i%coats.length], legs=i%3?0x363e49:0x73665d;
    const skin=[0xf6cca9,0xca936d,0xf1bd99,0xdba17a][i%4];
    const hair=i%5===3?0x827972:i%3?0x272731:0x52382d;
    const height=.54+.03*(i%3), head=.78+height;
    const oval=(c,x,y,z,w,h,d,rx=0)=>parts.shape(sphere,c,x,y,z,w,h,d,rx);
    const phone=i%3===0;
    for(const a of [-1,1]){
      parts.box(legs,a*.098,.568,.126,.17,.158,.46);
      parts.box(legs,a*.098,.327,.284,.146,.474,.16,-.09);
      parts.box(i%2?0xe4e0d9:0x252930,a*.098,.062,.349,.156,.113,.28);
      parts.box(0x292e36,a*.098,.018,.35,.158,.025,.284);
      oval(coat,a*.198,.54+height*.64,.046,.068,.196,.094,-.22);
      oval(coat,a*.151,.735,.184,.064,.074,.172,phone?-.45:.32);
      oval(skin,a*.096,phone?.826:.68,.31,.057,.047,.069);
    }
    oval(coat,0,.539+height/2,0,.227,height*.61,.162,-.05);
    parts.tube(skin,0,head-.165,.015,.072,.14);
    oval(skin,0,head,.044,.133,.163,.141);
    oval(hair,0,head+.068,-.005,.149,.134,.15);
    if(i%3===1) oval(hair,0,head-.051,-.06,.15,.206,.076);
    for(const a of [-1,1]){
      oval(skin,a*.124,head-.022,.03,.021,.036,.024);
      oval(hair,a*.055,head-(phone?.04:.01),.175,.009,.014,.009);
    }
    if(phone){
      parts.box(0x18222a,0,.857,.337,.103,.171,.018,.32);
      parts.box(0x7aafbb,0,.86,.327,.088,.14,.004,.32);
    }else if(i%2){
      parts.box(0x915c3a,0,.717,.173,.36,.132,.213);
      parts.box(0x593e35,0,.74,.282,.36,.02,.012);
    }
    parts.finish();
    person.rotation.y=-side*Math.PI/2;
    person.position.set(side*1.034,0,(seat%5-2)*.58-(seat%10>=5?4.8:0));
    group.add(person); riders.push(person);
  }
  sphere.dispose(); ring.dispose(); tubeGeo.dispose(); boxGeo.dispose();
  // 路線色、停靠站與月台方向隨進站狀態更新。
  const sign=document.createElement('canvas'); sign.width=1024; sign.height=160;
  const ctx=sign.getContext('2d'), tex=new T.CanvasTexture(sign); tex.encoding=T.sRGBEncoding;
  const panel=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const board=(x,y,z,yaw,w,h)=>{
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),panel);
    plane.position.set(x,y,z); plane.rotation.y=yaw; group.add(plane);
  };
  for(const side of [-1,1]) for(const z of [-7.2,-2.4,2.4,7.2]) board(side*1.304,2.231,z,-side*Math.PI/2,1.35,.212);
  const caseBox=new T.Mesh(new T.BoxGeometry(1.49,.33,.145),new T.MeshBasicMaterial({color:rubber}));
  caseBox.position.set(0,2.217,.3); group.add(caseBox); board(0,2.218,.377,1e-8,1.43,.243);
  function updateSign(){
    const next=STATIONS[S.next]||STATIONS.at(-1);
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
  group.traverse(obj=>{
    if(obj.isMesh&&obj.material.vertexColors&&obj.material.isMeshBasicMaterial) obj.material.color=commuters.tint;
  });
  R3.scene.add(group);
  return {group,doors,straps,riders,commuters,updateSign};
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
  const quiet=reduceMotion.matches;
  const seated=car.commuters.update(quiet);
  const occupied=Math.round((car.riders.length+4)*onboard()/S.job.capacity)-seated;
  car.riders.forEach((person,i)=>person.visible=i<occupied);
  for(const d of car.doors) d.slide.position.z=d.base+(d.side===seatSide()?amt*d.leaf*.7:0);
  const moving=Math.min(1,S.v/10);
  const lean=quiet?0:clamp(S.acc*.14,-.21,.21)+Math.sin(3*t)*.027*moving;
  car.straps.forEach(row=>row.rotation.x=lean);
  const diff=S.look-S.lookNow;
  if(!S.paused) S.lookNow+=diff*(quiet?1:1-Math.exp(-dt*9));
  const side=Math.sin(S.lookNow), across=Math.abs(side);
  const aspect=W/H, bob=quiet?0:.008*moving*Math.sin(t*6);
  if(!S.paused) S.viewMix+=(Number(S.windowView)-S.viewMix)*(quiet?1:1-Math.exp(-dt*8));
  const lateral=smooth(.64,.995,across);
  const close=lateral*S.viewMix, acrossSeat=lateral-close;
  const pitch=-.115*acrossSeat+.025*close;
  const portrait=clamp((1.3-aspect)/.75,0,1)*across;
  const aisleFov=Math.min(94,Math.max(66,2*Math.atan(1.27/aspect)*180/Math.PI));
  const fov=aisleFov*(1-lateral)+(48+6*portrait)*acrossSeat+60*close;
  if(cam.near!==.08||cam.fov!==fov){cam.near=.08; cam.fov=fov; cam.updateProjectionMatrix();}
  // 坐著看窗外，轉向走道時略微抬高視線。
  const eyeX=side*(.71*close-.51*acrossSeat);
  const eyeY=1.48-.2*acrossSeat-.075*close+bob;
  // 進站時讓鏡頭離開上下車的動線，避免起身的乘客穿過視點。
  const dist=Math.min(Math.abs(STATIONS[S.next].pos-S.pos),Math.abs(STATIONS[S.next-1].pos-S.pos));
  const clearance=quiet?1:smooth(2,14,dist);
  const eyeZ=4.8+(.66*(1-across)-.484*portrait*acrossSeat)*clearance;
  cam.position.set(eyeX,eyeY,eyeZ).applyQuaternion(car.group.quaternion).add(car.group.position);
  cam.rotation.set(pitch,-f.th-S.lookNow,quiet?0:.0025*moving*Math.sin(t*2),'YXZ');
  R3.sky.position.copy(cam.position); R3.stars.position.copy(cam.position);
}
