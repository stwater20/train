// Player-built scenery. Local X follows the rail. A placement is baked
// into one instance batch per shared material and primitive, across the board.
import * as T from 'three';
import * as line from './layout.mjs?v=2027010402';
const pi=Math.PI,half=pi/2;
const stone=0xa09d8e,chalk=0xfff5d2,lacquer=0x993b22,oak=0x815231,
  forest=0x174844,soot=0x223237,amber=0xfcb43b,copper=0xc37234;
const height=line.BRIDGE_HEIGHT??.18;
const sides=[-1,1];

function scenery(b,type,i){
  const {box,cone,post,shadow,oval,rod,sign,windowPane:glass}=b;
  function tree(x,z,h,bloom){
    shadow(x+.05,z-.045,.45,.4);
    post(oak,x,h*.33,z,.025,h*.64);
    for(let k=0;k<4;k++){
      const a=k*2.33,w=h*(.213+.023*k);
      oval((bloom?[0x944847,0xca7363,0xffaca0,0xffcab0]:[0x2c5836,0x4c783e,0x77933c,0x9db447])[k],
        x+.072*Math.cos(a),h*(.53+k*.076),z+.078*Math.sin(a),w,w,w*.95,a);
    }
  }
  if(type==='trees'){
    tree(-.186,-.146,.673,true);tree(.166,.124,.53,false);
    for(const s of sides){
      const x=-.244*s,z=.262*s;
      post(oak,x,.119,z,.019,.238);
      for(let j=0;j<3;j++)cone([0x164c3c,0x246441,0x428552][j],x,.212+.116*j,z,.174-.031*j,.324,.174-.031*j);
    }
    return;
  }
  if(type==='field'){
    box(0x7b8a46,0,.008,0,.875,.015,.904);
    for(let j=-5;j<=5;j++){
      const x=j*.075;
      box(j%2?0xcf9f3c:0xe3bb49,x,.032,0,.059,.045,.814);
      for(let k=-2;k<=2;k++)box(k%2?0xfbdb72:0xf1c960,x,.061,.158*k,.027,.022,.118,0,0,.21);
    }
    box(0x449ba2,.452,.008,0,.044,.014,.886);
    post(oak,-.221,.131,.24,.014,.262);
    box(0x25696c,-.221,.204,.24,.194,.05,.043,0,0,-.136);
    oval(0xe9a360,-.221,.271,.24,.043,.044,.045);
    cone(0xd99132,-.221,.317,.24,.085,.069,.084);return;
  }
  const station=type==='station',shop=type==='shop',w=station?.713:.524;
  const roof=station?0x237774:shop?0x9f452a:[0x335068,0x815843,0x773938][i%3];
  shadow(.07,-.036,1.07,.92);
  box(stone,0,.036,0,w+.151,.073,.718);
  box(0xffdfad,0,.237,-.052,w,.363,.411);
  box(lacquer,0,.121,-.052,w+.006,.122,.414);
  for(const s of sides){
    const z=-.052+s*.149;
    box(roof,0,.481,z,w+.089,.042,.329,0,s*.42);
    for(let j=-4;j<=4;j++)box(roof,j*w*.116,.507,z,.014,.013,.338,0,s*.42);
    const front=-.052+s*.215;
    box(oak,0,.21,front,.13,.27,.02);
    glass(0x416a75,0,.246,front+s*.012,.085,.146,.011);
    for(const k of sides){
      const x=k*w*.314;
      box(forest,x,.249,front,w*.245,.132,.022);
      glass(0x77b8b3,x,.257,front+s*.014,w*.191,.086,.012);
      box(chalk,x,.254,front+s*.023,.009,.093,.007);
      box(oak,k*w*.482,.243,front,.024,.346,.022);
    }
  }
  box(soot,0,.566,-.052,w+.096,.031,.048);
  if(station){
    box(oak,0,.312,.292,.812,.036,.28,0,.11);
    box(amber,0,.076,.324,.867,.011,.034);
    box(soot,0,.404,.311,.351,.135,.045);
    sign('花 谷',0,.404,.338,.326,.112);
    for(const s of sides){
      post(forest,.348*s,.186,.379,.016,.243);
      glass(0xffec91,.348*s,.279,.375,.043,.042,.043);
    }
  }else if(shop){
    sign('鐵 道 便 當',0,.4,.266,.393,.113);
    for(let j=-4;j<=4;j++)box(j%2?chalk:0xeb5933,j*.061,.309,.244,.061,.038,.19,0,.243);
    for(const s of sides)post(lacquer,.215*s,.226,.302,.037,.074);
    box(0xb67236,-.135,.129,.255,.181,.115,.095);
  }else{
    post(stone,.132,.532,-.1,.058,.231);
    post(chalk,.132,.645,-.1,.07,.031);
    tree(-.273,.248,.412,false);
    for(let j=0;j<6;j++)box(chalk,.121+.052*j,.081,.367,.026,.153,.024);
    box(chalk,.251,.089,.367,.292,.023,.021);
  }
}

function viaduct(b){
  const {shadow,box,rod}=b;
  shadow(0,0,3.436,.742);
  box(0x3a484c,0,height-.025,0,1,.053,.336);
  for(const s of sides){
    // Abutments, approach decks and transverse ties.
    const grade=Math.atan(height);
    box(stone,s,.5*height-.029,0,1.016,.054,.331,0,0,-s*grade);
    box(0xcabb99,.495*s,.081,0,.132,.162,.36);
    box(stone,.967*s,.034,0,.146,.069,.343);
    box(lacquer,0,.179,s*.182,1.052,.068,.028);
    box(0xbb4522,0,.591,s*.182,1.06,.045,.029);
    for(let j=-2;j<=2;j++){
      const x=j*.247;
      box(0xcc502e,x,.386,s*.182,.033,.432,.038);
      if(s>0)box(lacquer,x,.614,0,.029,.033,.39);
      if(j<2)rod(0xe57343,x,.194,s*.182,x+.247,.582,s*.182,.015);
      if(j>-2)rod(lacquer,x,.194,s*.191,x-.247,.582,s*.191,.009);
      for(const y of [.186,.598])box(0xf49252,x,y,s*.204,.059,.051,.011);
    }
    for(const k of sides)box(0xaa3926,s,height*.5+.012,k*.166,1.026,.031,.023,0,0,-s*grade);
  }
}

function tunnel(b){
  const {box,oval,cone,post,shadow,windowPane:glass}=b;
  shadow(0,0,1.558,1.253);
  box(0x353234,0,.499,0,.96,.055,.59);
  for(const s of sides){
    box(0x413d3a,0,.245,s*.239,.916,.49,.109);
    box(0x262729,0,.295,s*.184,.934,.276,.017);
    for(let k=-2;k<=2;k++)oval(k%2?0x56634b:0x696d5c,k*.126,.212,.344*s,.193,.326,.142,.13*k);
    // Radial arch stones and thick stone jambs.
    const x=s*.445;
    for(const d of sides){
      box(stone,x,.177,.217*d,.087,.354,.12);
      for(let j=0;j<5;j++)box(j%2?0xa69c83:0xb7ac94,x+s*.007,.036+j*.068,.217*d,.094,.062,.112);
      box(chalk,x,.334,.217*d,.129,.046,.137);
    }
    for(let k=-5;k<=5;k++){
      const a=k*pi/11;
      box(k===0?0xdac09e:k%2?0x9c9180:0xbbad92,x,.332+.206*Math.cos(a),.206*Math.sin(a),
        k===0?.135:.114,.1,.059,0,a);
    }
    for(const k of sides)glass(0xffda89,s*.275,.384,k*.146,.063,.028,.028);
  }
  for(let j=-1;j<2;j++){
    oval(j?0x54763d:0x70933e,j*.196,.585,0,.294,.136,.45,j*.17);
    const z=.192*(j||-.83),x=j*.29;
    post(oak,x,.708,z,.016,.182);
    for(let j=0;j<2;j++)cone(j?0x548440:forest,x,.766+j*.106,z,.107-.024*j,.277,.107-.024*j);
  }
}
function pit(b){
  const {box,post,shadow}=b;
  shadow(0,0,1.313,1.313);
  b.disk(0x4b514a,0,.006,0,.478,.011);
  b.disk(0x19292b,0,.012,0,.413,.01);
  post(copper,0,.021,0,.096,.018);
  for(let j=0;j<32;j++){
    const a=j*pi/16;
    box(j%4?stone:amber,.445*Math.cos(a),.017,-.445*Math.sin(a),.073,.031,.082,a);
  }
  for(const s of sides)for(const k of sides){
    box(0xbb5227,s*.46,.024,.051*k,.08,.025,.016);
    box(0xbb5227,.051*k,.024,s*.46,.016,.025,.08);
  }
}
function turnBridge(b){
  const {box,windowPane:glass}=b;
  box(0x35716a,0,.02,0,.86,.022,.283);
  for(const d of sides){
    box(0xada99e,0,.037,d*.051,1,.016,.014);
    box(amber,0,.109,d*.133,.74,.012,.012);
    for(let i=-2;i<=2;i++)box(amber,i*.183,.067,d*.133,.009,.092,.012);
  }
  for(let i=-7;i<=7;i++)box(oak,i*.059,.027,0,.034,.008,.184);
  box(0xb34221,.193,.081,.186,.113,.133,.115);
  glass(0x55797b,.193,.151,.186,.121,.061,.122);
  box(soot,.193,.185,.186,.151,.025,.15);
}
function signal(b,x,z,y){
  const {box,post}=b;
  if(y>0)box(0x64625c,x,-y/2,z,.086,y,.087);
  box(stone,x,.022,z,.132,.047,.116);
  post(soot,x,.172,z,.014,.321);
  for(let i=0;i<3;i++)post(amber,x,.085+i*.057,z,.016,.026);
  box(0x192627,x,.341,z,.072,.201,.11);
  box(soot,x,.344,z,.14,.013,.112);
  box(soot,x,.451,z,.135,.021,.132);
}

export function createAccessories(world,kit,release){
  let infrastructure=null,grades={},staticKey='',rail=[],lights=[];
  const turntables=new Map(),scratch=new T.Object3D(),paint=new T.Color();
  const indicators=kit.owner(new T.InstancedMesh(kit.cube,kit.glow,3*line.COLS*line.MAX_ROWS));
  indicators.visible=false;indicators.count=0;
  indicators.boundingSphere=new T.Sphere(new T.Vector3(5.5,.5,(line.MAX_ROWS-1)/2),Math.hypot(line.COLS,line.MAX_ROWS)/2+1);
  world.add(indicators);
  function turn(i,angle){
    let table=turntables.get(i);
    if(!table){
      const pivot=new T.Group();world.add(pivot);pivot.name='rotating-rail';
      pivot.position.set(i%12,0,i/12|0);pivot.rotation.y=angle;
      const b=kit.batch(pivot);turnBridge(b);b.flush()();
      table={pivot,angle,axis:angle};turntables.set(i,table);
    }else if(table.axis!==angle){
      table.angle-=half;table.axis=angle;
    }
  }
  function update(l,tiles){
    const {decor={},signals={},structures={}}=l;
    const indices=Object.keys(signals);
    const key=JSON.stringify([decor,structures,indices,
      [...Object.keys(structures),...indices].map(i=>tiles[i]),
      Object.keys(decor).filter(i=>decor[i]==='station').map(i=>{
        const k=Number(i);
        return [tiles[k-12],tiles[k+12],tiles[k-1],tiles[k+1]];
      })]);
    if(key===staticKey)return grades;
    staticKey=key;
    if(infrastructure)release(infrastructure);
    infrastructure=new T.Group();infrastructure.name='placed-scenery';world.add(infrastructure);
    const b=kit.batch(infrastructure);
    grades={};rail=tiles;
    lights=[];
    for(const [i,t] of turntables)if(structures[i]!=='turntable'){
      release(t.pivot);turntables.delete(i);
    }
    for(const [key,kind] of Object.entries(structures)){
      const i=Number(key),x=i%12,z=i/12|0,east=tiles[i]==='EW';
      b.frame(x,0,z,east?0:-half);
      if(kind==='bridge'){
        viaduct(b);
        for(const s of [-1,0,1])grades[i+s*(east?1:12)]={kind,y:s?height*.5:height,dy:-s*height};
      }else{
        grades[i]={kind,y:0,dy:0};
        if(kind==='tunnel')tunnel(b);
        if(kind==='turntable'){pit(b);turn(i,east?0:-half);}
      }
    }
    for(const [key,kind] of Object.entries(decor)){
      const i=Number(key),x=i%12,z=i/12|0;
      const angle=kind==='station'?(tiles[i+12]?0:tiles[i-12]?pi:
        x<11&&tiles[i+1]?half:x>0&&tiles[i-1]?-half:0):0;
      b.frame(x,0,z,angle);scenery(b,kind,i);
    }
    for(const key of indices){
      const i=Number(key),x=i%12,z=i/12|0,east=tiles[i]==='EW',g=grades[i];
      const side=east&&(z===6||z===1)?-1:1,a=east?(side===1?0:pi):-half;
      const u=g?.kind==='tunnel'?-.448:!east&&z===4?-.081:-.238*side;
      const v=g?.kind==='tunnel'?.392:g?.kind==='bridge'?.287:!east&&z===4?.337:.21;
      const y=g?.kind==='tunnel'?.179:g?g.y+u*side*g.dy:0;
      b.frame(x,y,z,a);signal(b,u,v,y);
      lights.push({i,x:x+(east?u*side:-v),z:z+(east?v*side:u),a,y});
    }
    b.flush()();
    indicators.count=0;indicators.visible=false;
    return grades;
  }
  function setSignals(l){
    let dirty=false;
    for(let j=0;j<lights.length;j++){
      const p=lights[j];
      const red=line.signalRed(l,p.i);
      if(p.red===red)continue;
      p.red=red;dirty=true;
      for(let k=0;k<3;k++){
        const lit=k===2||red===(k===0);
        const tint=lit?(red?0xff321a:0x3af9a5):0x27332f;
        scratch.position.set(p.x,p.y+[.391,.294,.468][k],p.z);
        scratch.rotation.y=p.a;
        scratch.scale.set(.083,k===2?.012:.054,.064);
        scratch.updateMatrix();
        indicators.setMatrixAt(j*3+k,scratch.matrix);
        indicators.setColorAt(j*3+k,paint.setHex(tint));
      }
    }
    if(dirty){
      indicators.count=lights.length*3;indicators.visible=true;
      indicators.instanceMatrix.needsUpdate=true;indicators.instanceColor.needsUpdate=true;
    }
  }
  let last=null;
  function animate(now){
    const dt=last===null?0:Math.max(0,Math.min(75,now-last));
    last=now;
    let moving=false;
    for(const {pivot,angle} of turntables.values()){
      const delta=angle-pivot.rotation.y;
      if(!delta)continue;
      if(Math.abs(delta)<dt*.00215)pivot.rotation.y=angle;
      else{pivot.rotation.y+=Math.sign(delta)*dt*.00215;moving=true;}
    }
    return moving;
  }
  function heightAt(x,z){
    const ix=Math.round(x),iz=Math.round(z),i=ix+12*iz;
    const g=grades[i];
    return g?g.y+g.dy*(rail[i]==='EW'?x-ix:z-iz):0;
  }
  function yawOffset(x,z){
    const t=turntables.get(Math.round(x)+12*Math.round(z));
    return t?t.pivot.rotation.y-t.angle:0;
  }
  return {update,animate,heightAt,setSignals,yawOffset};
}
