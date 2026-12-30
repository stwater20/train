// The shift runs on the server. All meshes here use the same coach coordinates
// as the seats and avatars, except the small first-person view of a held item.
import * as T from 'three';
import { fittings, texture } from './carriage.mjs?v=2026123101';
import { carNumber, seatNumber } from './walk.mjs';
import { disposeTree } from './corridor.mjs';

const pi=Math.PI, brass=0xf3bc66, cream=0xfff1ca, ink=0x253446, jade=0x14685f;
const font=' "PingFang TC","Microsoft JhengHei",sans-serif';
const material=options=>new T.MeshBasicMaterial({fog:false,toneMapped:false,...options});
const hit=(itemId,title)=>({action:'shift',itemId,title});

function plate(parent,map,w,h,x,y,z,yaw=0){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material({map,alphaTest:.45}));
  mesh.position.set(x,y,z);
  mesh.rotation.y=yaw;
  parent.add(mesh);
  return mesh;
}

function cartSign(c){
  // A little screen-printed mountain railway, on both ends of the trolley.
  c.fillStyle='#fff2cf';c.fillRect(0,0,512,448);
  c.fillStyle='#f7b042';c.beginPath();c.arc(330,131,92,0,2*pi);c.fill();
  for(const [color,points] of [
    ['#69a696',[0,102,63,82,124,102,211,20,308,116,411,70,512,136]],
    ['#207873',[0,140,123,61,234,154,372,132,460,90,512,125]],
    ['#144446',[0,156,106,143,221,198,409,157,512,147]]
  ]){
    c.fillStyle=color;c.beginPath();c.moveTo(0,242);
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.lineTo(512,242);c.fill();
  }
  c.fillStyle='#102e36';c.fillRect(0,215,512,11);
  for(let x=14;x<460;x+=153){
    c.fillStyle='#fff1c9';c.beginPath();c.roundRect(x,161,146,52,[15,15,4,4]);c.fill();
    c.fillStyle='#d34c27';c.fillRect(x,190,146,16);
    c.fillStyle='#162e3e';
    for(let i=0;i<5;i++)c.fillRect(x+10+i*26,170,19,16);
  }
  c.fillStyle='#87351e';c.textAlign='center';c.font='900 107px'+font;
  c.fillText('鐵路便當',256,358,480);
  c.fillStyle='#16615c';c.font='bold 34px sans-serif';c.fillText('TAIWAN   •   RAIL BENTO',256,411);
}

function makeCart(parent,batch){
  const {box,pad,tube,finish}=batch(parent);
  const sign=texture(512,448,cartSign);
  pad(ink,0,.147,0,.378,.054,.865);
  pad(0x9b4d2a,0,.51,0,.352,.68,.817);
  pad(jade,0,.796,0,.37,.12,.846);
  for(const y of [.18,.713,.846])box(brass,0,y,0,.369,.018,.84);
  pad(cream,0,.875,0,.38,.05,.864);
  box(0xad5a39,0,.9,0,.324,.002,.803);
  for(const s of [-1,1]){
    // Inset timber panelling with contrasting louvres, brass rails and corner caps.
    for(let i=-5;i<=5;i++)box(i%2?0xb66137:0xda8546,.18*s,.445,.069*i,.01,.493,.063);
    tube(brass,.178*s,.936,0,.009,.844,pi/2);
    for(const t of [-1,1]){
      const x=.133*s,z=.338*t;
      tube(0x929997,x,.119,z,.029,.05);
      tube(0x222934,x,.061,z,.059,.042,0,pi/2);
      tube(0x647378,x,.061,z,.038,.046,0,pi/2);
      tube(brass,x,.061,z,.016,.05,0,pi/2);
      pad(jade,.169*s,.524,.399*t,.04,.67,.058);
      tube(brass,.174*s,.859,.412*t,.012,.165);
      tube(brass,.147*s,.904,.44*t,.015,.249);
    }
    pad(jade,0,.458,.41*s,.328,.49,.02);
    pad(brass,0,.62,.423*s,.316,.286,.014);
    plate(parent,sign,.299,.26,0,.62,.431*s,s===1?0:pi);
    for(const y of [.26,.381,.793])tube(brass,0,y,.43*s,.009,.283,0,pi/2);
    tube(ink,0,1.015,.44*s,.024,.313,0,pi/2);
    pad(ink,0,.957,.451*s,.231,.086,.025);
  }
  const body=finish();
  body.userData=hit('cart','推餐車');
  const lock=texture(256,80,()=>{});
  const tags=[1,-1].map(s=>plate(parent,lock,.217,.069,0,.957,s*.465,s===1?0:pi));
  let prev;
  return locked=>{
    if(locked===prev)return;
    prev=locked;
    const c=lock.image.getContext('2d');
    c.fillStyle=locked?'#bf422e':'#168361';c.fillRect(0,0,256,80);
    c.fillStyle='#fff8de';c.font='bold 53px'+font;c.textAlign='center';
    c.fillText(locked?'已鎖定':'可推行',128,59);
    lock.needsUpdate=true;
    for(const tag of tags)tag.userData=hit('lock',locked?'鬆開餐車煞車':'鎖住餐車');
  };
}

// Warm wood, red paper band, white rice, black sesame, sliced pork cutlet,
// a halved marinated egg, greens and pickles. All boxes share one geometry.
function makeBento(parent,batch){
  const {box,pad,shape,tube,finish}=batch(parent),ball=new T.SphereGeometry(1,10,7);
  const oval=(...args)=>shape(ball,...args);
  pad(0xb95024,0,.036,0,.262,.072,.205);
  box(0xf0ab5b,0,.034,0,.264,.045,.207);
  box(0xc73d27,0,.034,0,.265,.021,.208);
  pad(0xffcf85,0,.073,0,.27,.014,.216);
  pad(0xfff7d9,0,.078,0,.251,.012,.195);
  for(let i=0;i<14;i++)oval(0x49312b,.062+.038*Math.sin(i*72),.085,.043+.034*Math.cos(i*13),.003,.0015,.0013,0,i);
  for(let i=0;i<5;i++){
    const z=.062-.031*i;
    oval(0x873514,-.066,.084,z,.058,.013,.019,0,-.16);
    oval(0xe48229,-.066,.091,z,.057,.011,.016,0,-.16);
    for(let j=-1;j<=1;j++)box(0xffbb4e,-.065+.024*j,.101,z,.01,.002,.005);
  }
  oval(0x864329,.084,.083,-.052,.036,.014,.042);
  oval(cream,.084,.091,-.052,.032,.01,.038);
  oval(0xffaa14,.084,.1,-.049,.02,.005,.02);
  for(let i=0;i<6;i++)oval(i%2?0x62972d:0x2b7735,.012+.01*Math.sin(i),.087,-.08+i*.014,.017,.011,.016);
  for(let i=0;i<3;i++)tube(0xfc5b38,.017,.09,.03+i*.019,.011,.012);
  for(const x of [-.106,-.094])tube(0xffe2a0,x,.108,0,.004,.204,pi/2);
  box(0xc73d27,-.1,.109,.047,.025,.009,.063);
  finish();
}

function makeCase(parent,batch){
  const {box,pad,tube,finish}=batch(parent);
  pad(0xcc5723,0,.212,0,.262,.361,.2);
  for(const s of [-1,1]){
    for(let i=-3;i<=3;i++)pad(0xff9438,i*.034,.213,s*.098,.028,.334,.021);
    for(const x of [-.081,.081]){
      pad(0x542c26,x,.211,0,.028,.373,.219);
      box(brass,x,.262,.11*s,.036,.044,.007);
      tube(ink,x,.023,.075*s,.023,.027,0,pi/2);
    }
    box(ink,.052*s,.414,0,.014,.044,.026);
    tube(0x198374,.035,.179,.111*s,.047,.006,pi/2);
    tube(cream,.035,.179,.112*s,.036,.006,pi/2);
    tube(0xff5a24,.035,.179,.113*s,.021,.006,pi/2);
    box(0x14685f,-.086,.32,s*.115,.073,.036,.008,0,0,-.32);
  }
  pad(ink,0,.437,0,.122,.021,.03);
  finish();
}

function makeExtinguisher(parent,batch){
  const {box,pad,tube,shape,finish}=batch(parent);
  const red=0xdb321f;
  tube(red,0,.176,0,.081,.313);
  tube(ink,0,.02,0,.085,.035);
  shape(new T.SphereGeometry(1,18,12),red,0,.321,0,.081,.053,.081);
  for(const y of [.11,.276])tube(cream,0,y,0,.082,.014);
  tube(brass,0,.384,0,.027,.065);
  pad(ink,.046,.41,0,.155,.018,.034);
  pad(red,.046,.436,0,.156,.018,.035,0,0,.153);
  tube(ink,0,.385,.034,.024,.027,pi/2);
  tube(cream,0,.385,.05,.02,.008,pi/2);
  box(red,.002,.391,.055,.003,.015,.003,0,0,-.44);
  shape(new T.TorusGeometry(.016,.003,5,14),brass,.061,.395,.03,1,1,1);
  const hose=new T.CatmullRomCurve3([[-.02,.394,0],[-.099,.406,0],[-.115,.351,0],[-.109,.223,0]]
    .map(p=>new T.Vector3(...p)));
  shape(new T.TubeGeometry(hose,16,.009,7),ink,0,0,0,1,1,1);
  shape(new T.CylinderGeometry(.012,.026,.105,12),ink,-.11,.177,0,1,1,1);
  finish();
  const label=texture(128,224,c=>{
    c.fillStyle='#fff5db';c.fillRect(0,0,128,224);
    c.fillStyle='#b5291b';c.font='bold 64px'+font;c.textAlign='center';
    [...'滅火器'].forEach((ch,i)=>c.fillText(ch,64,66+67*i));
  });
  for(const s of [-1,1])plate(parent,label,.078,.14,0,.196,s*.082,s>0?0:pi);
}

function makeHands(parent,batch,both){
  const {pad,finish}=batch(parent);
  for(const s of both?[-1,1]:[1]){
    pad(ink,s*.166,-.048,.161,.086,.082,.193,-.41,.14*s);
    pad(brass,s*.151,-.021,.11,.084,.086,.016,-.41,.14*s);
    pad(0xf8b27c,s*.143,.018,.068,.064,.073,.103);
    pad(0xffc494,s*.134,.061,.056,.029,.046,.065,0,0,.26*s);
  }
  return finish();
}

// Seat numbers face the eye from either direction. Their shape and text remain
// readable with the cabin light off. Green means the server accepts delivery.
function seatPin(parent){
  const map=texture(384,224,()=>{});
  const pin=plate(parent,map,.38,.222,0,0,0);
  pin.name='delivery-seat';
  return (order,carrying,camera,self)=>{
    pin.visible=!!order&&!order.done;
    if(!pin.visible)return;
    const {x,z,id}=order;
    const close=carrying&&Math.hypot(self.x-x,self.z-z)<=1.35;
    const key=id+':'+close;
    if(pin.name!==key){
      pin.name=key;
      pin.userData=hit('deliver','送到 '+carNumber(z)+' 車 '+seatNumber(id)+' 座');
      const c=map.image.getContext('2d');
      c.clearRect(0,0,384,224);
      c.fillStyle=close?'#0d765b':'#9f3b21';c.strokeStyle='#fff6d9';c.lineWidth=10;
      c.beginPath();c.roundRect(7,7,370,161,38);c.fill();c.stroke();
      c.beginPath();c.moveTo(152,161);c.lineTo(192,214);c.lineTo(232,161);c.fill();c.stroke();
      c.fillRect(146,145,92,17);
      c.fillStyle='#f6af52';c.beginPath();c.roundRect(31,66,74,52,9);c.fill();
      c.fillStyle='#fdf3cf';c.fillRect(26,62,84,13);c.fillRect(60,62,16,56);
      c.fillStyle='#b52820';c.fillRect(64,62,8,56);
      c.fillStyle='#fff9ed';c.textAlign='center';c.font='bold 118px sans-serif';
      c.fillText(seatNumber(id),234,131,222);
      map.needsUpdate=true;
    }
    const dist=Math.hypot(camera.position.x-x,camera.position.z-z);
    pin.position.set(x,1.6,z);
    pin.quaternion.copy(camera.quaternion);
    pin.scale.setScalar(T.MathUtils.clamp(dist*.155,.78,1.42));
  };
}

function radial(){
  return texture(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fff');g.addColorStop(.48,'#ffffffa6');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,96,96);
  });
}

// One draw call for smoke and another for a short cone of powder.
function mist(parent,map,spray){
  const count=spray?26:13;
  const puffs=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    material({map,transparent:true,depthWrite:false,color:spray?0xffffff:0x493e39,opacity:spray?.73:.76}),count);
  puffs.frustumCulled=false;
  if(!spray)puffs.userData=hit('spray','用滅火器撲滅濃煙');
  parent.add(puffs);
  const node=new T.Object3D();
  return (source,now,camera)=>{
    const age=now-source?.at;
    puffs.visible=!!source&&(!spray||age<920);
    if(!puffs.visible)return false;
    puffs.position.set(source.x,0,source.z);
    const yaw=source.yaw||0;
    node.quaternion.copy(camera.quaternion);
    for(let i=0;i<count;i++){
      const t=spray?T.MathUtils.clamp((age-i*18)/440,0,1):(now/2300+i/count)%1;
      const r=Math.sin(pi*t);
      if(spray){
        const z=.28+t*2.85,x=(.14+t*.24)*Math.sin(i*13);
        node.position.set(-Math.sin(yaw)*z+Math.cos(yaw)*x,1.2-t*.62+.29*t*Math.cos(i*5),
          -Math.cos(yaw)*z-Math.sin(yaw)*x);
        node.scale.setScalar((.32+.65*t)*r);
      }else{
        node.position.set(.17*Math.sin(6*t+11*i),.13+t*2.16,.28*Math.cos(4*t+i));
        node.scale.setScalar((.64+.82*t)*r);
      }
      node.updateMatrix();
      puffs.setMatrixAt(i,node.matrix);
    }
    puffs.instanceMatrix.needsUpdate=true;
    if(!spray)puffs.computeBoundingSphere();
    return true;
  };
}

const types={
  cart:[makeCart,'推餐車'], bento:[makeBento,'拿便當'],
  case:[makeCase,'拿行李箱'], extinguisher:[makeExtinguisher,'拿滅火器']
};

function setup(group){
  const batch=fittings(),fade=radial();
  const smoke=mist(group,fade,false),spray=mist(group,fade,true);
  const shadows=material({map:fade,transparent:true,depthWrite:false,color:0x090d19,opacity:.62});
  const ground=new T.PlaneGeometry(1,1);
  const hands=makeHands(group,batch,true),grip=makeHands(group,batch,false);
  const records=[],pins=[];
  function spawn(kind){
    const copy=records.find(r=>r.kind===kind);
    const model=copy?copy.model.clone():new T.Group();
    const setLock=copy?null:types[kind][0](model,batch);
    const shadow=new T.Mesh(ground,shadows);
    shadow.rotation.x=-pi/2;
    const node=new T.Group();
    node.add(model);
    group.add(node,shadow);
    const entry={node,model,kind,shadow,setLock};
    records.push(entry);
    return entry;
  }
  function select(item){
    const {id,kind}=item;
    const match=records.find(r=>r.id===id&&r.kind===kind);
    if(match)return match;
    // A new run can reuse the previous run's meshes, including shared meals.
    const entry=records.find(r=>r.kind===kind&&r.id==null)||spawn(kind);
    entry.id=id;
    entry.fresh=true;
    entry.node.name='shift-'+id;
    return entry;
  }

  let last=0;
  function update(shift,now,sys,self,others,camera){
    const dt=Math.max(0,Math.min(.25,(now-last)/1000));
    last=now;
    let moving=false,carrying=false;
    hands.visible=grip.visible=false;
    for(const entry of records){
      if(!shift.items.some(item=>item.id===entry.id)){
        entry.id=null;
        entry.node.visible=entry.shadow.visible=false;
      }
    }
    for(const item of shift.items){
      const {kind,held,x,y,z}=item;
      if(!Object.hasOwn(types,kind))continue;
      const entry=select(item);
      const {node,model,shadow,setLock}=entry;
      const cart=kind==='cart',meal=kind==='bento';
      node.visible=true;
      shadow.visible=!held&&!item.cart;
      setLock?.(!!item.locked);
      if(entry.held!==held||entry.fresh){
        // Held items must not steal a click intended for a seat or player.
        model.traverse(mesh=>{
          if(mesh.isMesh&&mesh.userData.itemId!=='lock')mesh.userData=held?{}:hit(item.id,types[kind][1]);
        });
      }
      model.rotation.set(0,0,0);
      node.scale.setScalar(1);
      if(held&&held===self?.id){
        carrying=meal;
        // Scale the whole near-field rig into the space between the eye and
        // seat backs. Camera-local placement keeps both hands steady in turns.
        const k=Math.min(1,camera.aspect*(meal?1:1.24));
        const half=.149*Math.tan(camera.fov*pi/360);
        node.scale.setScalar((meal?.31:.215)*k);
        // Keep a held item above the thumb controls and trip bar on phones.
        const lift=camera.aspect<.82?.36:camera.aspect>1.9?.44:.63;
        node.position.set(meal?0:Math.min(.069,.05*camera.aspect),-half*lift-(meal?.011:.046)*k,-.149)
          .applyQuaternion(camera.quaternion).add(camera.position);
        node.quaternion.copy(camera.quaternion);
        model.rotation.set(meal?.26:0,meal?-.07:-.39,meal?-.02:-.08);
        const hand=meal?hands:grip;
        hand.visible=true;
        hand.scale.copy(node.scale);
        hand.quaternion.copy(node.quaternion).multiply(model.quaternion);
        const flask=kind==='extinguisher';
        hand.position.set(flask?-.071:0,meal?0:.156,flask?-.04:0)
          .multiply(hand.scale).applyQuaternion(hand.quaternion).add(node.position);
      }else if(held){
        const p=others?.find(a=>a.id===held);
        const avatar=group.parent?.children.find(o=>o.name==='rider-'+held);
        node.visible=!!p&&p.mode!=='cab'&&avatar?.visible!==false;
        if(node.visible){
          const yaw=avatar?.rotation.y??p.yaw;
          const pos=avatar?.position??p;
          node.position.set(pos.x-.32*Math.sin(yaw),.94-(p.braced?.25:0),pos.z-.32*Math.cos(yaw));
          node.rotation.set(0,yaw,0);
        }
      }else{
        const distance=Math.hypot(node.position.x-x,node.position.y-y,node.position.z-z);
        const k=entry.fresh||entry.held||distance>4||distance<.002?1:1-Math.exp(-dt*18);
        node.position.x+=(x-node.position.x)*k;
        node.position.y+=(y-node.position.y)*k;
        node.position.z+=(z-node.position.z)*k;
        moving||=k<1;
        const inAir=!cart&&!item.cart&&y>.012;
        const lean=inAir?Math.min(.6,y*2):0;
        node.rotation.set(lean*Math.sin(node.position.z*2),cart||item.cart?0:.12,lean*.5);
        shadow.position.set(node.position.x,.01,node.position.z);
        const size=1/(1+node.position.y*.6);
        shadow.scale.set((cart?.67:.49)*size,(cart?1.45:.44)*size,1);
      }
      entry.fresh=false;
      entry.held=held;
    }
    const orders=shift.finished?[]:shift.orders;
    while(pins.length<orders.length)pins.push(seatPin(group));
    pins.forEach((move,i)=>{
      const seat=orders[i];
      // Two distant tags on the same side can overlap. Expose the next
      // one as the player gets closer or the earlier delivery is made.
      const dz=seat?.z-camera.position.z;
      const obscured=Math.abs(dz)>5&&orders.some(other=>{
        const oz=other.z-camera.position.z;
        return !other.done&&Math.abs(oz)<Math.abs(dz)&&oz*dz>0&&
          Math.abs((other.x-camera.position.x)/oz-(seat.x-camera.position.x)/dz)<.1;
      });
      move(obscured?null:seat,carrying,camera,self);
    });
    const smoking=smoke(shift.smoke,now,camera);
    const spraying=spray(shift.spray,now,camera);
    return moving||smoking||spraying;
  }
  return update;
}

export function createShiftProps(){
  const group=new T.Group();
  group.name='meal-service';
  let draw;
  return {
    group,
    update(shift,now,sys,self,others,camera){
      group.visible=!!shift;
      if(!group.visible)return false;
      draw??=setup(group);
      return draw(shift,now,sys,self,others,camera);
    },
    dispose(){ disposeTree(group); }
  };
}
