import * as T from 'three';

// The caller owns the world transform. This rig stands on y=0, facing -Z.
const pi=Math.PI, tau=pi*2;
const suits=[
  [0x008b88,0xffce58,0x294054],[0xd55440,0xffdf94,0x2f4358],
  [0x6354ae,0x8af4df,0x313657],[0xe69029,0xf9f5de,0x2e4d68],
  [0x3479bc,0xffb368,0x243449],[0xb5476a,0xffdf98,0x37385b],
  [0x568749,0xffbb66,0x2e3d4a]
];
const cream=0xfff4db,ink=0x15273b,gold=0xffc45b;
const headY=.185,headWidth=.437,headHeight=.414,headDepth=.391,roundness=.81;
function identity(id){
  let seed=2166136261;
  for(const c of String(id))seed=Math.imul(seed^c.charCodeAt(0),16777619);
  return n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%n;
}

// Bake local solids into one indexed mesh with a rigid weight per joint.
// No per-frame vertex uploads, external model or per-limb draw calls.
function rig(compact=false){
  const positions=[],colors=[],indices=[],joints=[],weights=[],bones=[];
  const p=new T.Vector3(),normal=new T.Vector3(),paint=new T.Color(),rot=new T.Euler();
  const power=(v,e)=>Math.sign(v)*Math.abs(v)**e;
  function bone(parent,x=0,y=0,z=0){
    const b=new T.Bone();
    b.position.set(x,y,z);
    parent?.add(b);
    bones.push(b);
    b.updateWorldMatrix(true,false);
    return b;
  }
  // A superellipsoid interpolates between round cheeks and boxy luggage.
  function part(b,color,x,y,z,w,h,d,shape=.65,rz=0,rx=0,n=10){
    if(compact)n=Math.max(6,Math.ceil(n*.71));
    const start=positions.length/3,m=Math.max(4,Math.floor(n*.6)),id=bones.indexOf(b);
    const origin=b.matrixWorld.elements;
    paint.set(color);
    rot.set(rx,0,rz);
    for(let j=0;j<=m;j++){
      const lat=pi*(j/m-.5),r=Math.cos(lat);
      for(let i=0;i<n;i++){
        const a=tau*i/n,u=Math.cos(a)*r,v=Math.sin(lat),q=Math.sin(a)*r;
        p.set(power(u,shape)*w/2,power(v,shape)*h/2,power(q,shape)*d/2).applyEuler(rot);
        normal.set(power(u,2-shape)/w,power(v,2-shape)/h,power(q,2-shape)/d).normalize().applyEuler(rot);
        const light=.84+.29*normal.y-.10*normal.x-.12*normal.z+.035*v;
        positions.push(origin[12]+x+p.x,origin[13]+y+p.y,origin[14]+z+p.z);
        colors.push(paint.r*light,paint.g*light,paint.b*(light+.02));
        joints.push(id,0,0,0);weights.push(1,0,0,0);
        if(j<m){
          const k=start+j*n+i,next=start+j*n+(i+1)%n;
          if(j)indices.push(k,k+n,next);
          if(j<m-1)indices.push(next,k+n,next+n);
        }
      }
    }
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
    geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    geometry.setIndex(indices);
    const mesh=new T.SkinnedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false}));
    const skeleton=new T.Skeleton(bones);
    mesh.add(bones[0]);
    mesh.bind(skeleton);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.80,0),1.29);
    geometry.addEventListener('dispose',()=>skeleton.dispose());
    return mesh;
  }
  return {part,bone,finish};
}

function canvasMap(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
function nameplate(name,driver,tint){
  const map=canvasMap(448,96),c=map.image.getContext('2d');
  const colors={橘隊:'#ff963e',藍隊:'#6dcfff',鬼:'#ff667a',躲藏:'#7ef0b8',接餐:'#7ef0b8',出局:'#a1adbe'};
  let previous;
  function paint(role=''){
    if(role===previous)return;
    previous=role;
    const accent=colors[role]||new T.Color(tint).getStyle();
    c.clearRect(0,0,448,96);
    c.beginPath();c.roundRect(4,4,440,88,44);
    c.fillStyle='#102332ed';c.fill();c.strokeStyle=colors[role]||(driver?'#ffce71':'#cedfe9');c.lineWidth=5;c.stroke();
    c.fillStyle=accent;c.beginPath();c.arc(46,48,20,0,tau);c.fill();
    c.fillStyle='#f9fbff';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 48px "PingFang TC","Microsoft JhengHei",sans-serif';
    c.fillText((role?role+' ':driver?'司機 ':'')+name,247,50,337);
    map.needsUpdate=true;
  }
  paint();
  const label=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:true,toneMapped:false,fog:false}));
  label.scale.set(.675,.145,1);
  label.name='player-label';
  label.setRole=paint;
  return label;
}

// Conform the face to the cheek surface. Only repaint for a new expression.
function expression(head,glasses){
  const map=canvasMap(384,256),c=map.image.getContext('2d');
  const g=new T.PlaneGeometry(.342,.228,28,20),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)-.02,k=2/roundness;
    const z=1-Math.abs(2*x/headWidth)**k-Math.abs(2*y/headHeight)**k;
    p.setXYZ(i,x,headY+y,-headDepth*.5*Math.max(0,z)**(1/k)-.002);
  }
  // Look at the front from -Z, keeping asymmetric features readable.
  const face=new T.Mesh(g,new T.MeshBasicMaterial({map,transparent:true,side:T.BackSide,
    depthWrite:false,toneMapped:false,fog:false}));
  head.add(face);
  function oval(x,y,w,h,color){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
  }
  function arc(x,y,a,b,u,v,w=8){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.lineWidth=w;c.stroke();
  }
  let previous;
  return gesture=>{
    if(gesture===previous)return;
    previous=gesture;
    c.clearRect(0,0,384,256);
    const happy=['dance','clap','jump'].includes(gesture);
    c.lineCap='round';c.strokeStyle='#402932';
    for(const s of [-1,1]){
      const x=192+s*81;
      oval(x+20*s,159,34,18,'#fb736789');
      if(gesture==='strain')arc(x-24,51-s*11,x,49,x+24,51+s*11,10);
      else arc(x-23,48,x,32,x+22,46,8);
      if(gesture==='dazed'){
        for(const d of [-1,1])arc(x-19,112+d*21,x,112,x+19,112-d*21,11);
      }else if(gesture==='sleep')arc(x-22,105,x,126,x+22,105,10);
      else if(gesture==='strain')arc(x-23,119,x,105,x+23,119,12);
      else if(gesture==='heart'){
        c.fillStyle='#e72e56';c.beginPath();c.moveTo(x,141);
        c.bezierCurveTo(x-66,92,x-18,63,x,91);
        c.bezierCurveTo(x+18,63,x+66,92,x,141);c.fill();
      }else if(happy||(gesture==='wave'&&s===1))arc(x-23,119,x,85,x+23,119,11);
      else{
        oval(x,113,21,32,'#261b27');oval(x,127,15,11,'#694337');
        oval(x+6,99,8,10,'#fff');oval(x-9,118,4,4,'#ffedd4');
      }
      if(glasses){
        c.beginPath();c.roundRect(x-57,68,114,91,36);
        c.lineWidth=7;c.strokeStyle='#283447';c.stroke();
        if(s===1)arc(168,104,192,93,216,104,7);
        c.strokeStyle='#402932';
      }
    }
    oval(192,145,10,5,'#ac4a3e73');
    if(happy||gesture==='wave'||gesture==='heart'){
      oval(192,185,29,21,'#662731');oval(192,194,20,10,'#ff837d');
    }else if(gesture==='dazed'||gesture==='strain')arc(166,193,192,169,218,193,8);
    else if(gesture==='throw'||gesture==='kick'||gesture==='startled')oval(192,184,14,18,'#762c36');
    else arc(166,177,192,201,218,177,8);
    map.needsUpdate=true;
  };
}

// A compact seated rig, with the same curved face and baked light as players.
// Each customer costs one mesh for the entire outfit, plus the expression.
// Turn shoulders and head independently so the feet stay planted in the row.
const wardrobe=[
  // Plum cardigan and a silver bun, school uniform, hiker, sleepy commuter,
  // denim and headphones, cyclist, tea farmer, student with pigtails.
  [0xcf416a,0xffce78,0xffc491,0x827b91],
  [0xf9f1d7,0x166d94,0xf4b38c,0x322439],
  [0x218570,0xffb144,0xd38c62,0x45272c],
  [0x516385,0xf46e5d,0xf5b889,0x25233a],
  [0x2365bc,0xff9262,0xc6845f,0x482f2a],
  [0xed6532,0xffed9d,0xf8b182,0x5c2627],
  [0x2ca599,0xf9c35c,0xd88b61,0x49332b],
  [0x8e5ac0,0xffc765,0xffc899,0x482328]
];
export function createPassenger(style){
  const [coat,trim,skin,hair]=wardrobe[style];
  const {bone,part,finish}=rig(),hips=bone(null,0,.55,0),waist=bone(hips),body=bone(waist),head=bone(body,0,.45,0);
  const hands=[],glasses=style===0||style===3;
  const solid=(joint,color,x,y,z,w,h,d,k=.73,rz=0,rx=0,n=8)=>part(joint,color,x,y,z,w,h,d,k,rz,rx,n);
  solid(waist,coat,0,.134,0,.31,.332,.249,.66);
  solid(body,coat,0,.208,0,.348,.474,.262,.57,0,0,12);
  solid(body,cream,0,.36,-.023,.334,.091,.252);
  solid(body,trim,0,.33,-.14,.08,.098,.042,.48,pi/4);
  solid(body,style===3?trim:cream,0,.205,-.129,style===3?.05:.019,.21,.027);
  for(const s of [-1,1]){
    solid(hips,ink,s*.077,-.012,-.108,.155,.152,.382);
    solid(hips,ink,s*.077,-.26,-.245,.143,.454,.142);
    solid(hips,coat,s*.077,-.479,-.288,.149,.098,.23);
    solid(hips,cream,s*.077,-.519,-.288,.15,.044,.24);
    const arm=bone(body,s*.169,.311,0),wrist=bone(arm,0,-.205,0);
    solid(arm,coat,0,-.097,0,.117,.308,.134);
    solid(wrist,coat,0,-.086,0,.116,.27,.119);
    solid(wrist,trim,0,-.183,0,.13,.055,.136);
    solid(wrist,skin,0,-.27,0,.12,.156,.122,.91);
    solid(wrist,skin,-s*.056,-.258,-.025,.059,.084,.07,.9);
    hands.push({arm,wrist,s});
  }
  solid(head,skin,0,headY,0,headWidth,headHeight,headDepth,roundness,0,0,20);
  solid(head,hair,0,.207,.084,.459,.406,.326,.8,0,0,14);
  solid(head,hair,0,.328,.004,.468,.209,.417,.86,0,0,14);
  for(const s of [-1,1]){
    solid(head,skin,s*.211,.149,.007,.072,.105,.076,.93);
    solid(head,hair,s*.191,.229,-.092,.067,.171,.095,.8,-s*.19);
    solid(head,hair,s*.135,.307,-.138,.133,.086,.123,.86,-s*.56);
    if(style===1||style===7){
      solid(head,hair,s*.171,.092,.096,.137,.309,.17,.83,-s*.17);
      solid(head,trim,s*.19,.19,.064,.139,.051,.148);
      if(style===7)solid(head,hair,s*.174,.364,.076,.161,.177,.16,.93);
    }
    if(style===4)solid(head,trim,s*.227,.166,0,.069,.177,.163);
    if(style===0)solid(head,gold,s*.215,.088,-.026,.045,.054,.049);
  }
  solid(head,hair,.028,.324,-.157,.235,.087,.129,.83,.32);
  if(style===0){
    solid(head,trim,0,.415,.071,.205,.075,.191);
    solid(head,hair,0,.465,.076,.206,.154,.204,.95,0,0,12);
    solid(head,cream,-.113,.331,-.164,.132,.036,.04,.85,-.56);
  }else if(style===2||style===6){
    solid(head,0xe7a042,0,.405,.017,.493,.188,.463,.77,0,0,14);
    solid(head,coat,0,.381,.017,.51,.064,.474);
    solid(head,0xffce71,0,.349,-.007,.615,.049,.557,.87,0,0,16);
  }else if(style===5){
    solid(head,coat,0,.372,.005,.493,.189,.45,.75,0,0,14);
    solid(head,trim,0,.35,-.185,.413,.043,.203,.75,0,.08);
    solid(head,cream,0,.4,-.208,.063,.061,.029);
  }else if(style===1)solid(head,trim,-.158,.312,-.159,.116,.039,.039,.8,-.68);
  const mesh=finish(),face=expression(head,glasses);
  const correction=new T.Quaternion();
  mesh.name='customer-'+style;
  function update(seat,camera,now,asking,thanks,urgent){
    const side=seat.side,metro=seat.yaw!==0;
    const active=asking||thanks,sleep=!active&&style===3;
    const phase=now*.001+style*1.8;
    const wave=Math.sin(phase*(urgent?11:7));
    // Lean into the aisle, rising just above the seat back when ordering.
    const space=Math.min(1,Math.max(0,(Math.abs(camera.z-seat.z)-.35)/.8));
    const lean=active?(metro?.26:.107)*space:0;
    const x=seat.x-side*(lean+.039),z=seat.z-(metro?0:.065);
    const yaw=active?Math.atan2(x-camera.x,z-camera.z):seat.yaw+side*(sleep?.09:.49);
    const turn=Math.atan2(Math.sin(yaw-seat.yaw),Math.cos(yaw-seat.yaw));
    mesh.position.set(seat.x-side*.039,metro?.028:0,z);
    mesh.rotation.y=seat.yaw;
    waist.rotation.set(metro&&active?-.48*space:0,0,!metro&&active?side*.16*space:0);
    const lift=active?(metro?.103:.245)+(thanks?.04*Math.abs(wave):.011*wave):.033;
    body.position.set(0,lift,0);
    body.rotation.set(sleep?-.23:0,turn*.88,0,'YXZ');
    head.rotation.set(sleep?-.3:thanks?.04+wave*.135:active?.083:.01,turn*.12,
      sleep?.19:active?.063*wave:0,'YXZ');
    if(active)head.quaternion.premultiply(correction.copy(waist.quaternion)
      .multiply(body.quaternion).invert().multiply(body.quaternion));
    const waving=side*Math.cos(yaw)<0?1:-1;
    for(const {arm,wrist,s} of hands){
      const up=active&&s===waving&&space>.3;
      arm.rotation.set(up?2.37:.65,0,s*(up?.36:.03));
      wrist.rotation.set(up?.83:1.03,0,s*(up?.28*wave-.08:-.25));
    }
    face(thanks?'heart':asking?urgent?'startled':'wave':sleep?'sleep':'idle');
    mesh.userData.action=asking?'shift':undefined;
    mesh.userData.itemId='deliver';
  }
  // Raycasting every skinned triangle on each move is expensive on phones.
  const sphere=new T.Sphere(new T.Vector3(),.23),point=new T.Vector3();
  mesh.raycast=(raycaster,out)=>{
    sphere.center.set(0,headY,0).applyMatrix4(head.matrixWorld);
    if(!raycaster.ray.intersectSphere(sphere,point))return;
    const distance=point.distanceTo(raycaster.ray.origin);
    if(distance>=raycaster.near&&distance<=raycaster.far)out.push({object:mesh,distance,point:point.clone()});
  };
  return {mesh,update};
}

export function createAvatar({id,name,driver=false,outfit,hat,bag:gear,incognito=false}){
  const pick=identity(id);
  // The room owner is still the driver for permissions, but a traveller can
  // choose their own clothes. Older journeys keep the original uniform.
  const uniform=driver&&outfit==null;
  const [coat,trim,pants]=uniform?[0x263d62,gold,0x1c304d]:suits[outfit]||suits[pick(suits.length)];
  const skin=[0xffc698,0xe9a677,0xffd1aa,0xb47050][pick(4)];
  const hair=[0x382630,0x563426,0x24243a,0x86452e][pick(4)];
  const style=uniform?0:1+pick(4),glasses=pick(4)===1;
  const pack=gear??(uniform?0:1);
  const group=new T.Group(),{part,bone,finish}=rig(incognito);
  const hips=bone(null,0,.657,0),chest=bone(hips),head=bone(chest,0,.394,0);
  const bag=bone(chest),limbs=[];
  const heart=bone(chest,0,.331,-.377);
  for(const s of [-1,1])part(heart,0xff4265,s*.021,0,0,.073,.107,.046,.86,-s*.72);
  part(hips,pants,0,.001,0,.25,.138,.199);
  part(chest,coat,0,.201,0,.306,.394,.233,.52,0,0,14);
  part(chest,skin,0,.383,0,.147,.118,.136);
  part(chest,uniform?cream:trim,0,.359,-.01,.291,.079,.247);
  part(chest,uniform?0xd95745:cream,0,.244,-.116,.022,.207,.017);
  part(chest,trim,-.067,.264,-.117,.059,.034,.012,.36);
  if(uniform){
    part(chest,cream,0,.31,-.108,.118,.105,.025,.46,pi/4);
    part(chest,0xbd3832,0,.271,-.133,.049,.136,.023);
    part(chest,ink,0,.06,0,.313,.046,.234);
    part(chest,gold,0,.057,-.121,.058,.036,.018,.37);
  }else{
    part(chest,coat,0,.318,.086,.34,.157,.171,.77);
    part(chest,trim,.041,.311,-.133,.062,.143,.038,.67,-.34);
  }
  if(pack===1){
    part(bag,pants,0,.199,.145,.269,.311,.161,.51);
    part(bag,trim,0,.243,.218,.242,.128,.051,.53);
    part(bag,coat,0,.12,.23,.219,.097,.055,.56);
    part(bag,cream,0,.182,.25,.047,.051,.025,.4);
    if(gear===1){
      // A rolled picnic mat on top of the hiking pack.
      part(bag,0x92c8a0,0,.364,.171,.344,.091,.107,.75);
      for(const s of [-1,1])part(bag,0x70442e,.099*s,.364,.171,.025,.101,.118);
    }
  }else if(pack===2){
    const leather=0xa65426;
    part(chest,leather,0,.225,-.14,.039,.355,.029,.45,-.66);
    part(chest,leather,0,.225,.136,.039,.355,.029,.45,-.66);
    part(chest,leather,-.091,.11,-.144,.204,.153,.093,.46,-.12);
    part(chest,0xffb661,-.091,.145,-.19,.21,.093,.024,.47,-.12);
    part(chest,leather,-.091,.103,-.207,.038,.062,.019,.35,-.12);
    part(chest,cream,-.091,.103,-.219,.02,.019,.01,.99);
  }else if(pack===3){
    // Wrist-sized film camera and leather neck strap.
    for(const s of [-1,1])part(chest,0x713e2d,s*.071,.273,-.132,.021,.199,.026,.51,-s*.08);
    part(chest,ink,0,.174,-.169,.211,.137,.115,.39);
    part(chest,cream,0,.218,-.185,.216,.046,.106,.35);
    part(chest,0xcce5df,.015,.16,-.23,.101,.101,.051,.94);
    part(chest,ink,.015,.16,-.252,.078,.078,.04,.95);
    part(chest,0x61c8db,.008,.179,-.271,.027,.026,.01,.99);
    part(chest,0xe66237,-.072,.218,-.24,.046,.026,.012,.53);
  }
  for(const s of [-1,1]){
    const thigh=bone(hips,.069*s,0,0),shin=bone(thigh,0,-.284,0);
    const arm=bone(chest,s*.152,.302,0),elbow=bone(arm,0,-.181,0);
    const ankle=bone(shin,0,-.29,0);
    limbs.push({s,thigh,shin,ankle,arm,elbow});
    part(thigh,pants,0,-.143,0,.133,.367,.156,.58);
    part(shin,pants,0,-.126,0,.124,.304,.136,.57);
    part(shin,uniform?ink:cream,0,-.282,0,.103,.093,.108);
    part(ankle,uniform?ink:coat,0,-.021,-.022,.137,.095,.217,.62);
    part(ankle,uniform?0x101e2b:cream,0,-.064,-.026,.14,.038,.222,.41);
    part(ankle,uniform?0x44506a:trim,0,.003,-.075,.112,.02,.061,.52);
    if(pack===1)part(chest,pants,s*.104,.23,-.10,.035,.274,.033,.53,.12*s);
    part(arm,coat,0,-.082,0,.109,.252,.122,.77);
    part(elbow,coat,0,-.065,0,.101,.182,.116,.62);
    part(elbow,trim,0,-.143,0,.105,.044,.117);
    part(elbow,skin,0,-.192,0,.104,.113,.112,.93);
    part(elbow,skin,-s*.043,-.184,-.031,.051,.062,.058,.9);
  }
  const bell=bone(limbs[1].elbow,0,-.253,-.03);
  part(bell,gold,0,-.012,0,.085,.082,.085,.85);
  part(bell,0xcc762d,0,-.044,0,.105,.022,.105);
  part(bell,gold,0,-.064,0,.033,.042,.033,1);
  part(head,skin,0,headY,0,headWidth,headHeight,headDepth,roundness,0,0,24);
  part(head,hair,0,.232,.069,.461,.413,.329,.76,0,0,16);
  part(head,hair,0,.33,.015,.466,.205,.408,.83,0,0,16);
  for(const s of [-1,1]){
    part(head,skin,s*.212,.15,.002,.07,.111,.082,.97);
    part(head,hair,s*.193,.233,-.091,.067,.174,.087,.78,-s*.23);
    part(head,hair,s*.128,.318,-.135,.163,.096,.119,.87,-s*.55);
    if(style===3&&!hat)part(head,hair,s*.164,.361,.084,.171,.164,.177,.99);
  }
  if(style===3)for(const s of [-1,1]){
    part(head,hair,s*.181,.146,.086,.108,.326,.159,.75,-s*.12);
    part(head,trim,s*.153,.351,.069,.116,.056,.157);
  }
  part(head,hair,.035,.316,-.165,.195,.091,.104,.89,.38);
  if(style===4)part(head,hair,.113,.306,-.157,.143,.097,.101,.83,-.58);
  if(uniform||hat===1||hat==null&&style===1){
    const cap=uniform?ink:coat;
    part(head,cap,0,.39,.015,.48,.144,.441,.65,0,0,16);
    part(head,uniform?gold:cream,0,.367,0,.49,.026,.462,.69,0,0,16);
    part(head,uniform?0x101e2b:trim,0,.336,-.185,.378,.039,.224,.8,0,.08,14);
    part(head,trim,0,.394,-.201,.074,.066,.032,.93);
  }else if(hat===2||hat==null&&style===2){
    part(head,coat,0,.382,.013,.47,.169,.419,.86,0,0,14);
    part(head,trim,0,.345,.009,.495,.083,.466,.68,0,0,14);
    part(head,cream,0,.465,.036,.079,.079,.079,1);
  }else if(hat===3){
    part(head,0xe8a149,0,.412,.009,.475,.214,.442,.72,0,0,16);
    part(head,coat,0,.387,.008,.493,.074,.451,.7,0,0,16);
    part(head,0xffd480,0,.358,.003,.713,.052,.626,.8,0,0,20);
    part(head,0xf26f39,.206,.397,-.135,.081,.087,.053,.84);
    part(head,cream,.203,.396,-.165,.033,.032,.017,.9);
  }
  // Three glints orbit the player's head during a knockdown. Use one more
  // bone in the existing mesh instead of extra materials or sprites.
  const glints=bone(hips);
  for(let i=0;i<3;i++){
    const a=i*tau/3,x=.235*Math.sin(a),z=.235*Math.cos(a),y=.033*Math.sin(a);
    for(const rz of [0,pi/2])part(glints,i===0?cream:gold,x,y,z,.033,.106,.038,.94,rz,0,6);
  }
  const mesh=finish();
  group.add(mesh);
  if(incognito){
    // Keep both crowds and players on the same rig, with less exaggerated
    // proportions and changes in stature independent of the outfit.
    head.scale.set(.70,.72,.70);
    group.scale.set(1.06,1.15+.016*pick(7),1.06);
    mesh.material.fog=true;
  }
  mesh.userData={action:'shove',itemId:id,title:incognito?'觀察這位旅客':'推一下 · '+name};
  if(incognito&&!uniform)mesh.userData.look={outfit:outfit??0,hat:hat??0,bag:gear??0};
  // Native SkinnedMesh picking deforms every triangle on the CPU. A few
  // bone-local spheres provide a cheap moving target on pointer hover.
  const volumes=[[head,headY,.225],[chest,.239,.174],[hips,0,.15]];
  for(const {thigh,shin} of limbs)volumes.push([thigh,-.15,.12],[shin,-.14,.106]);
  const sphere=new T.Sphere(),hit=new T.Vector3();
  mesh.raycast=function(raycaster,out){
    const {ray,near,far}=raycaster;
    let best=Infinity;
    for(const [joint,y,r] of volumes){
      sphere.center.set(0,y,0).applyMatrix4(joint.matrixWorld);
      sphere.radius=r;
      if(!ray.intersectSphere(sphere,hit))continue;
      const d=hit.distanceTo(ray.origin);
      if(d>=near&&d<=far&&d<best)best=d;
    }
    if(Number.isFinite(best))out.push({object:mesh,distance:best,point:ray.at(best,new T.Vector3())});
  };
  const face=expression(head,glasses);
  const label=incognito?new T.Group():nameplate(name,uniform,trim);
  group.add(label);
  let stride=0,lastGesture=null,started=0,brace=0;
  const axis=new T.Vector3(),up=new T.Vector3(0,1,0),twist=new T.Quaternion(),offset=new T.Vector3();
  function update(pose={},dt=0,now=0){
    const {moving=false,speed=0,seated=false,gesture=null,down=false,fall=0,impact=0,
      dir=-1,age=0,braced=false,action,actionAge=0,carry}=pose;
    mesh.userData.action=incognito?'spot':seated||down?undefined:'shove';
    brace=down||seated?0:brace+(Number(braced)-brace)*(1-Math.exp(-dt*17));
    const pushing=action==='push'||action==='shove';
    const reaching=['take','deliver','drop','lock'].includes(action);
    const reach=pushing||reaching?Math.sin(pi*Math.min(1,actionAge/(action==='push'?750:560))):0;
    const spray=action==='spray'?Math.sin(pi*actionAge/970):0;
    if(gesture!==lastGesture){started=now;lastGesture=gesture;}
    const t=Math.max(0,now-started)*.001;
    const walking=moving&&!seated;
    if(walking)stride=(stride+Math.min(.1,dt)*(6+Math.min(4,speed)*2))%tau;
    const step=walking?Math.sin(stride):0;
    const dance=gesture==='dance',swing=dance?Math.sin(t*9):0;
    const jump=gesture==='jump'&&!seated&&t<.62?Math.sin(pi*t/.62):0;
    const kick=gesture==='kick'&&t<.61?Math.sin(pi*t/.61):0;
    const tossing=action==='throw'||action==='pass'?Math.max(0,1-actionAge/600):gesture==='throw'?Math.max(0,1-t/.67):0;
    const front=gesture==='heart'||gesture==='clap';
    const wave=gesture==='wave'||gesture==='bell';
    // Lower the hips as the stance leg extends, then flex the other knee
    // through the swing. The supporting sole remains parallel to the floor.
    const lift=jump*.3+Math.abs(swing)*(seated?0:.045)-.574*(1-Math.cos(step*.39));
    // Rotate around the coach's cross-axis in the player's local frame.
    // Facing the rear or looking sideways must not change impact direction.
    const theta=dir*(1.47*fall-.10*impact);
    const facing=Math.cos(group.rotation.y);
    axis.set(facing,0,Math.sin(group.rotation.y));
    hips.quaternion.setFromAxisAngle(axis,theta);
    const crouch=.966*brace;
    const hipHeight=seated?.575:.657-.574*(1-Math.cos(crouch));
    const landing=.04*Math.sin(pi*fall);
    hips.position.set(0,.238+(hipHeight-.238)*Math.cos(theta)+lift+landing,seated?-.044:0);
    chest.scale.y=seated?.9:1;
    const bendBody=brace*.14+reach*(pushing?.24:.32);
    chest.rotation.set(seated?-.10:-.055*Math.abs(step)-bendBody,
      step*.12+swing*(seated?.09:.24),-swing*.15);
    head.rotation.set(.04*Math.abs(step)+bendBody*.66-.11*dir*facing*fall,
      -.095*step,.055*step+(wave?.09:0)+swing*.14+impact*.18);
    if(incognito){
      const breath=now*.0024+skin*.001;
      chest.scale.y+=.009*Math.sin(breath);
      head.rotation.y+=.16*Math.sin(breath*.62);
      head.rotation.x+=.04*Math.cos(breath*.9);
    }
    glints.quaternion.copy(hips.quaternion).invert();
    glints.position.set(0,.57,0).add(offset.set(0,.411,0).applyQuaternion(glints.quaternion));
    glints.quaternion.multiply(twist.setFromAxisAngle(up,age*.005));
    glints.scale.setScalar(Math.max(.001,(fall-.62)*2.63));
    bag.scale.setScalar(seated?.001:1);
    heart.position.z=gesture==='heart'?-.377:0;
    heart.scale.setScalar(gesture==='heart'?1+.12*Math.sin(t*10):.001);
    bell.position.y=gesture==='bell'?-.253:-.192;
    bell.scale.setScalar(gesture==='bell'?1:.001);
    for(const {s,thigh,shin,ankle,arm,elbow} of limbs){
      const leg=s*step,k=s===1?kick:0;
      const bend=walking?.65*Math.max(0,s*Math.cos(stride)):0;
      const flail=down?Math.sin(age*.02+s)*Math.exp(-age/415):0;
      const tuck=fall*(.37+dir*facing*.24+s*.11)+flail*.22;
      thigh.rotation.x=seated?pi/2:leg*.39+bend*.5+k*1.11+.38*jump+.24*Math.max(0,s*swing)+crouch+tuck;
      shin.rotation.x=seated?-1.5+k*1.02:-bend-.72*jump+.23*k-2*(crouch+tuck);
      ankle.rotation.x=-leg*.39+bend*.5+crouch+tuck;
      let a=seated?.79:.12-leg*.36,b=seated?-.02:.072,e=seated?.7:.128,f=0;
      if(down){
        const alarm=Math.max(0,1-age/335);
        // Tuck the floor-side elbow when rolling onto a shoulder.
        const tuckArm=fall*Math.sqrt(Math.max(0,-s*dir*axis.z));
        a=.16+alarm*(1.54+flail*.22)+fall*(.24+.18*dir*facing)-.25*tuckArm;
        b=.18+.32*fall+.15*flail-.46*tuckArm;
        e=.57+alarm*.91+flail*.19-.27*tuckArm;f=-.08;
      }else if(pushing){
        a=.27+1.47*reach;b=.13;e=.55*(1-reach);f=-.075;
      }else if(carry){
        a=1.01+.25*spray+.55*reach+.14*brace;
        b=.058;e=.99-.51*spray-.46*reach;f=-.21;
      }else if(uniform&&seated&&incognito){
        // One hand rests on the desk while the other follows the throttle.
        a=1.23+(s>0?.25*reach:0);b=.076;e=.53-.30*reach;
      }else if(reaching){
        a+=1.29*reach;e+=.24*reach;b=.09;
      }else if(brace>.01){
        a=.18+brace*(s===1?1.43:.50);b=.08+brace*.28;e=.12+.77*brace;f=-.1;
      }else if(gesture==='bell'&&s===1){a=1.53;b=.48;e=.74+.45*Math.sin(t*14);f=.18;}
      else if(wave&&s===1){a=2.06;b=.42;e=1.04;f=.34*Math.sin(t*14)-.11;}
      else if(front){
        a=1.33;b=0;e=.73;f=gesture==='clap'?-.56-.21*Math.cos(t*17):-.64;
      }else if(dance||jump>.01){
        a=1.81+s*swing*.86;b=.29;e=.72;f=-.16;
      }else if(tossing&&s===1){
        a=1.97*tossing+1.47*Math.min(1,tossing*3);b=.26;e=.44*tossing;
      }else if(kick>.01){a+=s*.54*kick;b=.22;}
      arm.rotation.set(seated?Math.min(2.69,a):a,0,s*b);
      elbow.rotation.set(e,0,s*f);
    }
    face(down?(age<295?'startled':'dazed'):braced||pushing||spray?'strain':tossing?'throw':gesture||'idle');
    label.position.set(0,.59,0).applyQuaternion(hips.quaternion).add(hips.position);
    label.position.y+=seated?.32:.427+.17*fall;
    return !!(down||action||Math.abs(brace-Number(braced))>.002||walking||dance||wave||
      gesture==='clap'||tossing||t<.62&&(gesture==='jump'||gesture==='kick'));
  }
  update();
  return {group,label:incognito?null:label,mesh,update};
}
