// A single-ended shunting ladder. s (mm) is distance along the selected
// track from the point blades, not the horizontal coordinate of the wagon.
const pitch=90,half=pitch/2,radius=310,arc=Math.PI/6,curve=2*radius*arc;
const left=-520,right=738,dock=535,clear=-120;
const names={engine:'調車機',rice:'穀車',tank:'罐車'};
const lanes=['A 月台','B 糧倉'];
const jobs=[
  {title:'稻穀入倉',cargo:[['rice',0,535],['tank',1,685]],goals:[['rice',1]]},
  {title:'罐車回站',cargo:[['tank',1,535],['rice',0,685]],goals:[['tank',0]]},
  {title:'分送兩車',cargo:[['tank',0,-210],['rice',0,-120]],goals:[['rice',0],['tank',1]]}
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function yardPose(s,lane){
  if(!lane||s<=0)return {x:s,z:0,yaw:0};
  const x=2*radius*Math.sin(arc),z=2*radius*(1-Math.cos(arc));
  if(s>=curve)return {x:x+s-curve,z,yaw:0};
  const back=s>curve/2,a=(back?curve-s:s)/radius;
  const dx=radius*Math.sin(a),dz=radius*(1-Math.cos(a));
  return {x:back?x-dx:dx,z:back?z-dz:dz,yaw:-a};
}
export function newYard(job=0){
  const cars=[{id:'engine',lane:0,s:job===2?-300:-120},
    ...jobs[job].cargo.map(([id,lane,s])=>({id,lane,s}))];
  return {job,cars,n:job===2?3:1,speed:0,direction:0,slow:false,event:''};
}
const front=y=>y.cars[y.n-1];
const free=y=>y.cars.slice(y.n);
const lane=y=>y.cars[0].lane;
const moving=y=>!!(y.speed||y.direction);
const aligned=c=>Math.abs(c.s-dock)<=38;
const delivered=(y,[id,track])=>free(y).some(c=>c.id===id&&c.lane===track&&aligned(c));
const assigned=(y,c)=>jobs[y.job].goals.some(([id,l])=>id===c.id&&l===c.lane);
const parked=y=>front(y).s<=-half&&!moving(y);
export function yardComplete(y){
  return y.n===1&&parked(y)&&jobs[y.job].goals.every(goal=>delivered(y,goal));
}
function advise(y){
  const c=front(y),target=jobs[y.job].goals.find(g=>!delivered(y,g));
  if(yardComplete(y))return ['jobs','送達完成，調車機已回到牽出線。'];
  if(moving(y))return ['',y.direction<0?'拉回牽出線後會自動停車。':!y.direction?'正在煞車，停穩後可解聯。':
    y.n>1&&assigned(y,c)?'對準卸貨區後會自動停車。':'靠近車廂時會自動減速連掛。'];
  if(y.n>1&&assigned(y,c)&&aligned(c))return ['cut','已對準 '+lanes[c.lane]+'，解聯放下'+names[c.id]+'。'];
  if(!target)return ['left','按左拉，讓調車機回到牽出線。'];
  const [id,dest]=target,car=y.cars.find(t=>t.id===id),aboard=y.cars.indexOf(car)<y.n;
  const track=aboard?dest:car.lane;
  if(lane(y)!==track)return parked(y)?['points','切換道岔，前往 '+lanes[track]+'。']:
    ['left','按左拉，等整列車退出道岔。'];
  if(aboard&&c!==car)return ['cut','先解聯最右一輛，再調整編組。'];
  if(aboard&&c.s>dock)return ['left','往左退回卸貨區，對準後再解聯。'];
  return ['right',aboard?'向右推送'+names[id]+'至 '+lanes[dest]+'。':'按右推，接近'+names[id]+'就會自動慢速連掛。'];
}

export function yardAction(y,action){
  y.event='';
  if(action==='stop')y.direction=0;
  else if(action==='left'||action==='right'){
    const sign=action==='left'?-1:1;
    if(sign*y.speed<0){y.direction=0;return '煞停後再換向。';}
    y.direction=sign;
  }else if(action==='slow')y.slow=!y.slow;
  else if(action==='points'){
    if(moving(y))return '請先停穩再切換道岔。';
    if(!parked(y))return '整列車向左退出道岔後再切換。';
    if(free(y).some(c=>c.s>-half&&c.s<curve+half))return '道岔上還有車廂，請重新連掛移開。';
    for(const c of y.cars)if(c.s<=-half)c.lane=1-c.lane;
    y.event='已切往 '+lanes[lane(y)];
  }else if(action==='cut'){
    if(moving(y))return '請先停穩再解聯。';
    if(y.n<2)return '先向右接近車廂，低速連掛。';
    const c=front(y);
    y.n--;
    y.event=names[c.id]+(assigned(y,c)&&aligned(c)?'已送達 '+lanes[c.lane]:'已解聯，可再向右接回');
  }else return '找不到這項操作。';
  return '';
}
function tick(y,dt){
  const engine=y.cars[0],nose=front(y),sign=y.direction||Math.sign(y.speed);
  const obstacle=free(y).filter(c=>c.lane===lane(y)).sort((a,b)=>a.s-b.s)[0];
  let stop=sign>0?right-nose.s:engine.s-left,event='已到車擋前',couple=false;
  if(sign>0&&obstacle&&obstacle.s-pitch<=right){
    stop=obstacle.s-pitch-nose.s;couple=true;
  }
  if(y.n>1&&assigned(y,nose)&&(dock-nose.s)*sign>0&&Math.abs(dock-nose.s)<stop){
    stop=Math.abs(dock-nose.s);event='已對準 '+lanes[lane(y)]+' 卸貨區';couple=false;
  }
  if(sign<0&&nose.s>clear&&nose.s-clear<stop){
    stop=nose.s-clear;event='已退至牽出線';
  }
  // Brake for the next target, then crawl over the last few millimetres.
  const brake=390,vmax=y.slow?28:170,approach=couple?8:13;
  const limit=Math.sqrt(2*brake*Math.max(0,stop-10)+approach*approach);
  const target=y.direction*Math.min(vmax,limit);
  const delta=(Math.abs(target)<Math.abs(y.speed)?brake:250)*dt;
  y.speed+=clamp(target-y.speed,-delta,delta);
  const amount=Math.max(0,Math.min(stop,Math.abs(y.speed)*dt));
  for(let i=0;i<y.n;i++)y.cars[i].s+=sign*amount;
  if(stop<=amount+1e-7){
    if(couple){
      if(Math.abs(y.speed)>12)event='接近速度過快，請低速接回。';
      else {
        const i=y.cars.indexOf(obstacle);
        y.cars.splice(i,1);
        y.cars.splice(y.n++,0,obstacle);
        event='已連掛'+names[obstacle.id];
      }
    }
    y.speed=0;y.direction=0;y.event=event;
  }
}
export function stepYard(y,seconds){
  if(!Number.isFinite(seconds))return;
  while(seconds>0&&moving(y)){
    const dt=Math.min(seconds,1/90);
    tick(y,dt);seconds-=dt;
  }
}

// Restore at rest. Validate each wagon's own lane, the coupler spacing,
// sorted clearances, and any parked stock that would foul the active road.
export function restoreYard(data){
  if(!data||!Number.isInteger(data.job)||!jobs[data.job]||!Array.isArray(data.cars)||
    data.cars.length!==3||!Number.isInteger(data.n)||data.n<1||data.n>3)return null;
  const y=newYard(data.job),ids=new Set(['engine','rice','tank']);
  y.n=data.n;y.slow=data.slow===true;
  for(const [i,c] of data.cars.entries()){
    if(!c||!ids.delete(c.id)||i===0&&c.id!=='engine'||![0,1].includes(c.lane)||
      !Number.isFinite(c.s)||c.s<left-1e-6||c.s>right+1e-6)return null;
    if(i&&c.lane!==lane(y)&&c.s<curve+half)return null;
    if(i<y.n&&i&&(c.lane!==lane(y)||Math.abs(c.s-y.cars[0].s-i*pitch)>1e-6))return null;
    if(i>=y.n&&c.lane===lane(y)&&c.s<front(y).s+pitch-1e-6)return null;
    for(let j=0;j<i;j++)if(c.lane===y.cars[j].lane&&Math.abs(c.s-y.cars[j].s)<pitch-1e-6)return null;
    y.cars[i]={id:c.id,s:c.s,lane:c.lane};
  }
  return y;
}

// The whole valley uses a few batches per model. All cabin windows, wheel
// sets, crop rows and roof tiles share the same compact set of primitives.
function makeYardView(T,canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,4600);
  scene.background=new T.Color(0xffd4a0);
  scene.fog=new T.Fog(0xffdbad,1610,2960);
  const sun=new T.DirectionalLight(0xffda95,2.65);
  sun.position.set(-680,800,-550);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-1080,right:1080,bottom:-850,top:850,near:20,far:2400});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.34;sun.shadow.bias=-.00018;sun.shadow.radius=3;
  scene.add(new T.HemisphereLight(0xfff4dc,0xc8cdda,1.8),sun);
  const geos=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,14),
    new T.DodecahedronGeometry(.5,0),new T.ConeGeometry(.5,1,8)];
  const matte=new T.MeshLambertMaterial({flatShading:true}),bright=new T.MeshBasicMaterial();
  const resource=[...geos,matte,bright],temp=new T.Object3D(),paint=new T.Color();
  const pi=Math.PI,dark=0x303434,iron=0x4b504c,wood=0x966644,cream=0xf8e3b7,glass=0x29535a;
  let seed=2915;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function batch(){
    const g=new T.Group(),lists=new Map();
    scene.add(g);
    function add(kind,c,x,y,z,w,h,d,yaw=0,roll=0,tilt=0){
      temp.position.set(x,y,z);temp.rotation.set(tilt,yaw,roll,'YXZ');
      temp.scale.set(w,h,d);temp.updateMatrix();
      if(!lists.has(kind))lists.set(kind,[]);
      lists.get(kind).push([temp.matrix.clone(),c]);
    }
    function flush(){
      for(const [k,list] of lists){
        const mesh=new T.InstancedMesh(geos[k%4],k>3?bright:matte,list.length);
        list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,paint.setHex(c));});
        mesh.castShadow=mesh.receiveShadow=k<=3;
        g.add(mesh);
      }
      return g;
    }
    return {flush,box:(...a)=>add(0,...a),cyl:(...a)=>add(1,...a),leaf:(...a)=>add(2,...a),
      cone:(...a)=>add(3,...a),lit:(...a)=>add(4,...a)};
  }
  const {box,cyl,leaf,lit,cone,flush}=batch();
  function tree(x,z,h=52){
    cyl(0x705139,x,h*.33,z,h*.092,h*.65,h*.092);
    const base=rnd()>.72?[0xb5943e,0xdda83b,0xe4c45a]:[0x4a7850,0x689344,0x8dad56];
    for(let j=0;j<5;j++){
      const a=j*pi/2+.3;
      leaf(base[j===4?2:j%2],x+(j===4?0:Math.cos(a)*h*.17),h*(j===4?.84:.61+rnd()*.12),
        z+(j===4?0:Math.sin(a)*h*.15),h*.55,h*(.44+rnd()*.24),h*.52,rnd()*2);
    }
  }
  function sign(text,x,y,z,w,h){
    const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);
    const pen=c.getContext('2d');
    pen.fillStyle='#12494b';pen.fillRect(0,0,c.width,c.height);
    pen.strokeStyle=pen.fillStyle='#ffe9b3';pen.lineWidth=5;
    pen.strokeRect(9,9,494,c.height-18);
    pen.font='800 '+Math.floor(c.height*.64)+'px sans-serif';
    pen.textBaseline='middle';pen.textAlign='center';pen.fillText(text,256,c.height*.52,454);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const m=new T.MeshBasicMaterial({map}),g=new T.PlaneGeometry(w,h);
    resource.push(map,m,g);
    const plane=new T.Mesh(g,m);plane.position.set(x,y,z);scene.add(plane);
  }
  function house(x,z,w,h,d,roof,wall=0xead2a2){
    box(wall,x,h/2,z,w,h,d);
    box(0x926947,x,4,z,w+2,8,d+2);
    for(let u=-w/2+12;u<w/2-6;u+=21){
      box(0x855842,x+u,h*.58,z+d/2+1,17,h*.41,2);
      box(glass,x+u,h*.58,z+d/2+2,14,h*.34,1);
      box(cream,x+u,h*.58,z+d/2+3,1,h*.34,1);
    }
    for(const dir of [-1,1]){
      box(roof,x,h+5,z+dir*d*.26,w+15,4,d*.66,0,0,dir*.31);
      for(let i=0;i<w;i+=10)box(roof,x-w/2+i,h+7.4,z+dir*d*.26,1.7,1,d*.65,0,0,dir*.31);
    }
    box(roof,x,h+7+d*.083,z,w+18,5,6);
  }
  // Ochre harvested fields, grassy banks, water channels and a line of
  // atmospheric hills. Use staggered furrows so no two paddies repeat.
  box(0x92994f,70,-7,0,4200,12,4200);
  for(let n=0;n<42;n++){
    const x=-1810+n*90,z=-1160+rnd()*220,h=260+rnd()*420;
    leaf(n%2?0x648a77:0x4c8079,x,-36,z,560,h*1.72,620,rnd());
    leaf(0x679366,x,0,z+268,335,208+rnd()*150,340);
  }
  const colors=[0xcacd69,0xe6b744,0x93b04d,0xb8bf51,0xe4c75a,0x93b88e];
  for(let row=-4;row<=4;row++)if(row){
    for(let i=-6;i<=6;i++){
      const x=i*262+(row%2)*121,z=Math.sign(row)*(145+Math.abs(row)*159);
      const c=colors[Math.floor(rnd()*colors.length)];
      box(c,x,-.2,z,247,2,145);
      for(let j=-6;j<=6;j++){
        box(c,x,1.1+rnd(),z+j*11,243,3,6);
        if(Math.abs(row)<3)for(let k=0;k<6;k++){
          const xp=x-116+rnd()*232;
          leaf(j%2?0xe9ca6f:0xa6b344,xp,3,z+j*11,5+rnd()*10,5,6);
        }
      }
      if(rnd()>.45)tree(x-118,z+70,39+rnd()*57);
      if(row===-3&&rnd()>.4)house(x,z,104,38,60,rnd()>.45?0x9a5d49:0x607678);
    }
  }
  box(0xb7a27c,0,0,-197,3800,2,46);
  for(let i=-12;i<=12;i++){
    tree(i*112+rnd()*32,-242,50+rnd()*72);
    if(i%3===0)tree(i*112,239,39+rnd()*29);
    box(cream,i*112,1.4,-198,31,.5,2);
  }
  box(0x689b97,0,-.5,202,3700,2,38);
  for(const d of [181,222])box(0xa5a183,0,1,d,3700,4,5);
  for(let j=0;j<100;j++)box(0xb3c6a4,rnd()*2400-1200,.6,187+rnd()*30,4+rnd()*26,.25,.6);
  for(const x of [-317,370,890]){
    box(wood,x,5,200,52,6,53);
    for(let j=0;j<10;j++)box(0xb18c61,x,9,177+j*5,56,2,4.5);
    for(const side of [-1,1]){
      box(wood,x+side*26,19,200,2,2,56);
      for(let k=0;k<4;k++)box(wood,x+side*26,14,175+k*17,3,14,3);
    }
  }
  // River, gravel bars and roadside trees at the near edge of the valley.
  box(0x9db69b,0,-.2,1220,4200,2,749);
  for(let i=0;i<210;i++){
    const x=rnd()*3900-1950,z=874+Math.sin(x/147)*40;
    leaf(i%2?0xc8be92:0x899d74,x,0,z,rnd()*90+60,rnd()*12+18,rnd()*55+35);
    box(0xd3cf9e,x,1,z+73+rnd()*483,12+rnd()*100,.8,1+rnd()*1.8);
    if(i%5===0)tree(x,z-24,32+rnd()*64);
  }
  for(let j=0;j<7;j++){
    const x=78+j*40;
    box(0x78644b,x,16,998,35,32,234);
    box(0xb99265,x,33,998,37,3,234);
  }
  // Forecourt, timber station and corrugated grain store.
  box(0xc1ac84,95,0,-96,1600,2,143);
  for(const x of [-606,-518,-343,198,252,675,849,962])tree(x,-118,60+rnd()*35);
  for(let x=-625;x<870;x+=23)box(wood,x,7,-38,2.4,15,2.4);
  for(const y of [7,12])box(0xcaa76d,111,y,-38,1490,1.8,2);
  house(-153,-113,197,44,81,0x41646b);
  for(const x of [-222,-179,-136,-93]){
    box(0x815539,x,19,-56,4,38,4);
    box(0xc0ae82,x,29,-63,3,3,21,0,0,-.55);
  }
  box(0x446069,-154,37,-57,211,3,35,0,0,.16);
  sign('禾 風 驛',-154,38,-38,65,17);
  house(493,-110,185,58,97,0xb35639,0xdec89c);
  for(const x of [453,532]){
    box(0x785439,x,20,-58,46,41,4);
    for(let j=0;j<7;j++)box(0x987044,x-18+j*6,20,-55,5,38,2);
  }
  sign('禾 風 糧 倉',493,50,-54,82,16);
  for(const x of [332,371]){
    cyl(0xa1a8a1,x,43,-118,35,86,35);cone(0x6c7e80,x,93,-118,38,16,38);
    for(let i=0;i<6;i++)cyl(0x737f7c,x,4+i*16,-118,36,2,36);
  }
  for(const [x,z] of [[-477,-57],[105,-73],[615,-81],[717,-106],[538,148],[-197,83]]){
    for(let j=0;j<8;j++){
      const u=x+(j%3)*18,v=z+Math.floor(j/3)*12;
      box(j%2?0xc78e43:0xae7137,u,7,v,17,13,11);
      for(const k of [-5,5])box(0x83673c,u+k,7,v,1.7,13.5,11.4);
    }
  }
  // Workers, painted handcarts and a cab-over farm truck give the scenery a
  // human scale. Models stand clear of the stock and the active point blades.
  function worker(x,y,z,shirt){
    for(const side of [-1,1]){
      box(0x283f4a,x+side*1.2,y+2.3,z,1.7,4.7,1.9);
      box(shirt,x+side*2.5,y+6.1,z,1.4,4,1.6,0,side*.24);
    }
    box(shirt,x,y+6.4,z,4.3,5,3);box(cream,x,y+7,z,4.5,.74,3.2);
    leaf(0xd39363,x,y+10,z,3.7,4,3.7);cyl(0xf6b341,x,y+11.7,z,4.6,1.7,4.6);
  }
  for(const [x,z] of [[-199,-48],[-168,-49],[77,-62],[400,-44],[522,-46]])worker(x,1,z,x%2?0xd9682f:0x317077);
  worker(552,9,111,0xe26e2c);
  for(const [x,z] of [[-360,-186],[252,-98],[653,-109],[-68,125]]){
    box(0x245867,x,7,z,35,8,17);box(0x32758b,x+12,13,z,13,13,17);
    box(glass,x+12,15,z,13.5,6,17.6);box(0xc3d7c3,x+12,19,z,15,2,18);
    for(const u of [-11,12])cyl(dark,x+u,5,z,9,19,9,0,0,pi/2);
    for(const u of [-12,-4,4])box(0xce974a,x+u,13,z,7,5,14);
  }
  for(const x of [-375,-62,174,393,645,792]){
    cyl(iron,x,34,-34,3,67,3);box(iron,x,67,-27,3,3,16);
    box(dark,x,65,-19,9,4,7);lit(0xffeb98,x,62,-19,8,3,6);
  }
  for(let n=0;n<430;n++){
    const x=rnd()*1970-950,z=x>10?130+rnd()*41:38+rnd()*132;
    if(Math.abs(x+317)<40||Math.abs(x-370)<42)continue;
    leaf(n%2?0x708c41:0x96aa49,x,2,z,5+rnd()*9,4+rnd()*8,8);
    if(n%4===0)leaf(n%8?0xeda84a:0xffed94,x,6,z,4,5,4);
  }
  // Ballast, sleepers, polished rails, guard rails and a striped buffer stop.
  function track(from,to,l){
    const count=Math.ceil((to-from)/9),ds=(to-from)/count;
    for(let j=0;j<count;j++){
      const p=yardPose(from+(j+.5)*ds,l);
      const {x,z,yaw}=p;
      box(0x978c7c,x,1.7,z,ds+1.3,4.5,30,yaw);
      box(j%3?0x664735:0x7d5a46,x,4.7,z,3.5,2,21,yaw);
      for(const d of [-1,1]){
        const u=x+Math.sin(yaw)*d*4.5,v=z+Math.cos(yaw)*d*4.5;
        box(iron,u,6.3,v,ds+.45,2.2,1.6,yaw);
        box(0xc2bbaa,u,7.5,v,ds+.4,.6,1.25,yaw);
        const side=d*(12+rnd()*3);
        leaf(j%2?0xb7a68b:0x8e8071,x+Math.sin(yaw)*side,3,z+Math.cos(yaw)*side,5,3,4);
      }
    }
  }
  track(left-half,right+half,0);track(0,right+half,1);
  for(const [s,l] of [[left-half,0],[right+half,0],[right+half,1]]){
    const {x,z}=yardPose(s,l);
    box(dark,x,12,z,7,14,19);
    for(let k=0;k<5;k++)box(k%2?0xfeebc5:0xc04026,x,19,z-10+k*5,6,6,5);
  }
  for(const l of [0,1]){
    const {x,z}=yardPose(dock,l),k=l?1:-1;
    box(0xbaab8e,x,4,z+k*28,145,10,22);
    for(let i=0;i<12;i++)box(i%2?0xf6d163:0x615d50,x-66+i*12,9.2,z+k*19,12,.7,3);
    const sx=x-61,sz=z+k*29;
    cyl(dark,sx,20,sz,2,26,2);sign(l?'B':'A',sx,32,sz,15,15);
  }
  flush();
  const blades=[0,1].map(l=>{
    const b=batch();
    for(let i=0;i<24;i++){
      const {x,z,yaw}=yardPose(7+i*11,l);
      b.lit(0xffc04c,x,7.79,z,6,.7,2.4,yaw);
    }
    b.box(iron,1,9,24,13,16,8);b.lit(l?0xff9e41:0x7ee8bd,1,18,24,12,5,9);
    return b.flush();
  });
  function vehicle(id){
    const b=batch(),body=id==='engine'?0xda5428:id==='tank'?0x1e6268:0x617947;
    b.box(dark,0,18,0,79,4,21);
    b.box(body,0,20,0,81,2,22);
    for(const dir of [-1,1]){
      b.box(iron,dir*41,15,0,8,3,3);
      b.box(dark,dir*44,15,0,2,4,5);
      for(const u of [21,31]){
        b.cyl(dark,dir*u,11.6,0,8.5,17,8.5,0,0,pi/2);
        b.cyl(iron,dir*u,11.6,0,5,18,5,0,0,pi/2);
      }
      for(const side of [-1,1]){
        b.box(dark,dir*26,13,side*9,17,4,1.8);
        b.box(iron,dir*26,13,side*10,7,3,1);
        b.box(0x9b713e,dir*38,16,side*9,5,2,3);
      }
    }
    if(id==='engine'){
      b.box(body,1,29,0,68,17,16);
      b.box(cream,1,24,0,68.4,3,16.5);
      b.box(body,-9,32,0,21,24,21);
      b.box(cream,-9,40,0,21.5,10,21.5);
      b.box(glass,-9,40,0,22,7.7,22);
      b.box(0x344b50,-9,46,0,26,3,25);
      for(const u of [-19,-9,1])b.box(cream,u,40,0,1.2,9,22.4);
      for(const dir of [-1,1]){
        b.box(cream,0,28,dir*11,78,1,.9);
        for(let i=0;i<9;i++)b.box(cream,i*9.5-38,24,dir*11,.9,8,.9);
        for(let k=0;k<10;k++)b.box(iron,15+k*1.5,31,dir*8.2,.8,7,.8);
        b.box(cream,dir*38,27,0,1,1,22);
        b.lit(0xffeb91,1+dir*34.2,34,0,1.5,3,6);
        for(let n=0;n<7;n++)b.box(n%2?dark:0xffb53e,dir*40,19,-9+n*3,2,6,3,0,0,.31);
      }
      b.cyl(iron,7,40,0,4,7,4);b.cyl(dark,7,44,0,5,1,5);
      for(const u of [17,27])b.cyl(iron,u,38,0,8,1.1,8);
    }else if(id==='rice'){
      b.box(body,0,26,0,75,13,22);
      for(let i=0;i<8;i++){
        const x=i*10-35;
        b.box(0x3d523b,x,26,0,1.4,14,23);
        for(let j=-1;j<2;j++)b.leaf(i%2?0xe7b85c:0xc9904d,x,33+(j===0?3:0),j*6,12,9,9);
      }
      b.box(cream,-18,26,11.6,12,5,.6);
    }else{
      b.cyl(0xe2e7d6,0,32,0,23,63,23,0,pi/2);
      for(const d of [-1,1]){
        b.leaf(0xd4ddcf,d*31,32,0,15,23,23);
        b.cyl(body,d*22,32,0,23.7,5,23.7,0,pi/2);
      }
      b.cyl(iron,0,45,0,8,4,8);
      for(const u of [-5,5])b.box(iron,u,34,12,1,25,1);
      for(let i=0;i<7;i++)b.box(iron,0,23+i*3.6,12,10,1,1);
    }
    return b.flush();
  }
  const models={engine:vehicle('engine'),rice:vehicle('rice'),tank:vehicle('tank')};
  const puffMat=new T.MeshBasicMaterial({color:0xfbeacb,transparent:true,opacity:.21,depthWrite:false});
  resource.push(puffMat);
  const smoke=Array.from({length:6},()=>{
    const puff=new T.Mesh(geos[2],puffMat);
    models.engine.add(puff);return puff;
  });
  let w,h;
  function draw(y,wide,pan){
    if(w!==canvas.clientWidth||h!==canvas.clientHeight){
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(!w||!h)return;
      renderer.setSize(w,h,false);
    }
    const scale=wide?Math.max(1570,415*w/h):Math.max(y.n===3?414:344,218*w/h);
    const cx=wide?95:clamp((yardPose(y.cars[0].s,lane(y)).x+yardPose(front(y).s,lane(y)).x)/2+38+pan,-560,835);
    const cz=wide?25:yardPose(front(y).s,lane(y)).z*.7;
    const center=new T.Vector3(cx,11,cz);
    Object.assign(camera,{left:-scale/2,right:scale/2,top:scale*h/w/2,bottom:-scale*h/w/2});
    camera.position.set(cx-235,wide?1220:710,cz+1140);
    camera.lookAt(center);camera.updateProjectionMatrix();
    blades.forEach((g,i)=>g.visible=i===lane(y));
    for(const c of y.cars){
      const p=yardPose(c.s,c.lane),g=models[c.id];
      g.position.set(p.x,0,p.z);g.rotation.y=p.yaw;
    }
    for(const [i,puff] of smoke.entries()){
      const t=(performance.now()/1350+i/smoke.length)%1;
      puff.visible=Math.abs(y.speed)>14;
      puff.position.set(7-y.speed*t*.28,44+32*t,2*t);
      puff.scale.setScalar(3+12*t);puff.rotation.z=t*2;
    }
    renderer.render(scene,camera);
    return scale/w;
  }
  return {draw,dispose(){
    scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
    for(const r of resource)r.dispose();
    sun.shadow.dispose();renderer.dispose();
  }};
}

// The interlocking diagram is also a playable view if WebGL is unavailable.
function drawPlan(c,y,large=false){
  const w=c.clientWidth,h=c.clientHeight;
  if(!w||!h)return;
  if(c.width!==w*2||c.height!==h*2){c.width=w*2;c.height=h*2;}
  const g=c.getContext('2d'),span=Math.min(large?128:36,h*.49),sx=s=>14+(s+600)/1420*(w-81);
  const sy=(s,l)=>h/2-span/2+yardPose(s,l).z/yardPose(curve,1).z*span;
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
  if(large){g.fillStyle='#20474a';g.fillRect(0,0,w,h);}
  g.lineCap='round';g.font='bold 12px sans-serif';g.textBaseline='middle';
  for(const l of [1-lane(y),lane(y)]){
    const active=l===lane(y);
    g.strokeStyle=active?'#ffe3a0':'#789191';g.lineWidth=active?4:3;
    g.beginPath();
    for(let s=-550;s<=780;s+=10)g.lineTo(sx(s),sy(s,l));
    g.stroke();
    g.fillStyle=active?'#ffe3a0':'#ccdad1';g.fillText(lanes[l],w-56,sy(780,l));
    if(jobs[y.job].goals.some(([,dest])=>dest===l)){
      g.strokeStyle='#83e2be';g.lineWidth=1.5;
      g.strokeRect(sx(dock)-14,sy(dock,l)-8,28,16);
    }
  }
  for(const car of y.cars){
    const u=sx(car.s),v=sy(car.s,car.lane);
    g.fillStyle=car.id==='engine'?'#fa7847':car.id==='rice'?'#e4bd49':'#91d2e7';
    g.strokeStyle='#183132';g.lineWidth=1.5;
    const size=Math.min(27,(w-81)*.058);
    g.fillRect(u-size/2,v-6,size,12);g.strokeRect(u-size/2,v-6,size,12);
    if(large){g.fillStyle='#fff3d2';g.fillText(names[car.id],u-15,v-20);}
  }
}

const saveKey='rail-yard-v1';
export function createYard(parent){
  const d=document.createElement('dialog');
  d.id='modelYard';d.setAttribute('aria-label','禾風調車場');
  d.innerHTML=`
    <div class="ydTop">
      <button id="ydBack" aria-label="返回模型桌"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
      <div class="ydTitle"><small>N SCALE　/　禾風</small><b>調車場</b></div>
      <button id="ydJobs" data-action="jobs">工作單</button>
      <button id="ydView">全景</button>
    </div>
    <div id="ydStage">
      <canvas id="ydCanvas" aria-label="禾風調車場，左右滑動查看沿線"></canvas>
      <div class="ydMission"><b id="ydOrder"></b><span id="ydHint" role="status"></span></div>
      <div id="ydToast" role="status" hidden></div>
      <button id="ydReturn" hidden>跟拍調車機</button>
    </div>
    <div class="ydPanel">
      <div class="ydMap"><canvas id="ydPlan" aria-label="股道圖，綠框為卸貨位置"></canvas>
        <div class="ydMeter"><strong id="ydSpeed"></strong><small>mm/s</small></div></div>
      <div class="ydControls">
        <button id="ydPoints" data-action="points"></button>
        <button id="ydSlow" data-action="slow" aria-pressed="false">低速</button>
        <button id="ydCut" data-action="cut">解聯</button>
        <button id="ydLeft" data-action="left">◀ 左拉</button>
        <button id="ydStop" data-action="stop">■ 停車</button>
        <button id="ydRight" data-action="right">右推 ▶</button>
      </div>
    </div>
    <div class="ydShade" id="ydSheet" hidden>
      <div class="ydPaper" role="dialog" aria-modal="true" aria-labelledby="ydSheetTitle">
        <h2 id="ydSheetTitle">調車工作單</h2>
        <div id="ydList"></div>
        <p>車廂會在低速接觸時連掛。左拉整列車退出道岔，再切換股道。綠框是卸貨區，停穩後解聯最右一輛。</p>
        <small id="ydSaved"></small>
        <div><button id="ydReset">重開本單</button><button id="ydResume">繼續調車</button></div>
      </div>
    </div>`;
  parent.append(d);
  const $=id=>d.querySelector('#yd'+id),canvas=$('Canvas'),sheet=$('Sheet');
  let y=newYard(),wide=false,pan=0,scale=1,drag,view,failed=false,saved=true,frame,last,toastTimer;
  const records=jobs.map((_,job)=>newYard(job));
  try{
    const data=JSON.parse(localStorage.getItem(saveKey));
    if(data&&Array.isArray(data.records)){
      records.forEach((_,i)=>{
        const state=restoreYard(data.records[i]);
        if(state&&state.job===i)records[i]=state;
      });
      if(Number.isInteger(data.active)&&records[data.active])y=records[data.active];
    }
  }catch{saved=false;}
  records[y.job]=y;
  function save(){
    records[y.job]=y;
    try{localStorage.setItem(saveKey,JSON.stringify({active:y.job,records}));saved=true;}
    catch{saved=false;}
  }
  function toast(text){
    clearTimeout(toastTimer);$('Toast').hidden=!text;$('Toast').textContent=text;
    if(text)toastTimer=setTimeout(()=>$('Toast').hidden=true,2100);
  }
  const title=i=>jobs[i].goals.map(([id,dest])=>names[id]+' → '+lanes[dest]).join('　');
  function paint(){
    if(!d.open)return;
    if(view)scale=view.draw(y,wide,pan)||scale;
    else if(failed)drawPlan($('Canvas'),y,true);
    drawPlan($('Plan'),y);
    const [action,hint]=advise(y);
    const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
    const win=yardComplete(y);
    text('Order',win?'✓ '+jobs[y.job].title+'　完成':'0'+(y.job+1)+'　'+title(y.job));
    text('Hint',hint);
    text('Jobs',win?'選工單':'工作單');
    text('View',wide?'跟拍':'全景');
    text('Points','道岔 '+(lane(y)?'B':'A')+' ⇄');
    text('Speed',String(Math.round(Math.abs(y.speed))));
    text('Cut',y.n===1?'解聯':'解聯'+names[front(y).id]);
    $('Return').hidden=!pan;
    $('Cut').disabled=moving(y)||y.n===1;
    $('Slow').setAttribute('aria-pressed',String(y.slow));
    for(const b of d.querySelectorAll('[data-action]')){
      b.classList.toggle('ydNext',b.dataset.action===action);
      b.classList.toggle('ydRunning',!!y.direction&&b.dataset.action===(y.direction>0?'right':'left'));
    }
  }
  function stop(){y.direction=0;y.speed=0;cancelAnimationFrame(frame);save();}
  function animate(now){
    if(!d.open||!sheet.hidden)return;
    stepYard(y,Math.min(.16,(now-last)/1000));last=now;
    paint();
    if(moving(y))frame=requestAnimationFrame(animate);
    else{save();toast(yardComplete(y)?'工單完成！可選下一張工作單。':y.event);}
  }
  function resume(){
    sheet.hidden=true;pan=0;toast('');save();paint();$('Jobs').focus();
  }
  function showJobs(){
    stop();paint();toast('');
    $('List').replaceChildren();
    for(const [i,job] of jobs.entries()){
      const b=document.createElement('button');
      b.innerHTML='<b>0'+(i+1)+'　'+job.title+(yardComplete(records[i])?'　✓':'')+'</b><span>'+title(i)+'</span>';
      b.setAttribute('aria-pressed',String(i===y.job));
      b.onclick=()=>{y=records[i];resume();};
      $('List').append(b);
    }
    $('Saved').textContent=saved?'進度已儲存在這台裝置。':'無法存取本機儲存，離開頁面後進度會消失。';
    $('Reset').textContent='重開本單';sheet.hidden=false;$('Resume').focus();
  }
  function act(action){
    if(action==='jobs')return showJobs();
    const running=moving(y);
    const message=yardAction(y,action);
    if(moving(y))pan=0;
    toast(message||y.event);paint();
    if(!moving(y))save();
    else if(!running){last=performance.now();frame=requestAnimationFrame(animate);}
  }
  for(const b of d.querySelectorAll('[data-action]'))b.onclick=()=>act(b.dataset.action);
  $('Reset').onclick=()=>{
    if($('Reset').textContent==='重開本單'){$('Reset').textContent='確定重開';return;}
    y=newYard(y.job);resume();
  };
  $('Resume').onclick=resume;
  $('View').onclick=()=>{wide=!wide;pan=0;paint();};
  $('Return').onclick=()=>{pan=0;paint();};
  canvas.onpointerdown=e=>{
    if(wide||failed)return;
    drag={id:e.pointerId,x:e.clientX,start:pan};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    pan=clamp(drag.start+(drag.x-e.clientX)*scale,-1400,1400);paint();
  };
  canvas.onlostpointercapture=()=>drag=null;
  const resize=new ResizeObserver(paint);
  let generation=0;
  async function open(){
    if(d.open)return;
    const session=++generation;
    sheet.hidden=true;pan=0;wide=false;d.showModal();resize.observe($('Stage'));paint();
    if(failed)return;
    try{
      const T=await import('three');
      if(!d.open||session!==generation)return;
      view=makeYardView(T,canvas);paint();
    }catch(error){
      failed=true;view?.dispose();view=null;
      console.warn('Yard WebGL unavailable',error);
      canvas.replaceWith(canvas.cloneNode());$('View').hidden=true;
      paint();toast('目前以股道圖顯示，可照常調車。');
    }
  }
  function close(){
    if(!d.open)return;
    generation++;stop();resize.disconnect();toast('');view?.dispose();view=null;
    d.close();parent.dispatchEvent(new CustomEvent('modelreturn'));
  }
  $('Back').onclick=close;
  d.oncancel=e=>{e.preventDefault();if(sheet.hidden)close();else resume();};
  d.onkeydown=e=>{
    if(!sheet.hidden){
      if(e.key==='Tab'){
        const list=[...sheet.querySelectorAll('button')],first=list[0],last=list.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
      return;
    }
    const action={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'stop',KeyS:'points',KeyU:'cut'}[e.code];
    if(!action)return;
    e.preventDefault();e.stopPropagation();if(!e.repeat)act(action);
  };
  d.onpointerdown=e=>e.stopPropagation();
  d.onpointerup=e=>e.stopPropagation();
  document.addEventListener('visibilitychange',()=>{if(d.open&&document.hidden){stop();paint();}});
  return {open,close};
}
