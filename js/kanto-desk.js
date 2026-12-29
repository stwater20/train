// Reference images and estimated controls in docs/kanto-fleet.md.
// Each dial uses its own texture so a change in BC never redraws the dashboard.
const box=(c,x,y,w,h,r,color)=>{
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
};
const dot=(c,x,y,r,color)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
};
const blend=(c,y,h,...colors)=>{
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
};
const text=(c,s,x,y,size,color,w=340)=>{
  c.textBaseline='middle';c.textAlign='center';c.font='bold '+size+'px sans-serif';
  c.fillStyle=color;c.fillText(s,x,y,w);
};
const steel='#bbc7c6',black='#0e161d',rim='#39434b',pale='#ecf3ed';
function plan(k){
  const lamp=['status',-523,111,93],speed=['speed',-138,125,180],pressure=['bc',-341,125,151];
  const train=['train',348,120,164];
  if(k==='n700s')return {body:'#505864',cover:'#151d2b',dual:true,
    faces:[['bc',-450,126,137],['atc',-110,128,195],['train',315,128,178]],handles:[-660,655]};
  if(k.startsWith('kk')){
    const old=k==='kk800';
    return {body:old?'#815343':'#737c84',cover:old?'#362522':'#323537',
      faces:[['status',-500,114,134],['speed',-253,116,169],['bc',-63,116,149],
        old?['clock',163,115,107]:train],handles:[old?481:113]};
  }
  if(k==='k201'||k==='k205')return {body:'#6d9588',cover:'#273d39',dual:true,
    faces:[['bc',-245,122,173],['speed',-47,123,178],['status',266,120,146]],handles:[-482,500]};
  const screen=k==='e235';
  return {body:screen?'#aab4ba':'#8c989d',cover:'#1b222b',
    faces:[pressure,speed,['clock',26,161,89],train,['status',672,123,88]],handles:[-566],screen};
}
function fascia(c,p){
  c.clearRect(0,0,1800,368);c.save();c.translate(900,308);
  const silver=blend(c,-60,78,'#3c4547',steel,'#7f8c90','#454d55','#262d35');
  const hood=blend(c,-249,215,'#131a20',p.cover,'#181f25','#0c1014');
  box(c,-900,-105,1800,205,1,p.body);
  box(c,-817,-252,1634,252,58,blend(c,-254,254,steel,p.body,'#586269','#232e37'));
  box(c,-802,-238,1604,224,47,hood);
  box(c,-796,-230,1592,5,2,'#12181b');
  for(const [kind,x,y,h] of p.faces){
    const monitor=kind==='train'||kind==='atc';
    const w=monitor||kind==='status'?h*384/224:h;
    box(c,x-w/2-12,-y-h/2-10,w+24,h+25,10,'#101416');
    box(c,x-w/2-9,-y-h/2-9,w+18,h+17,8,blend(c,-230,220,rim,'#161d23','#383e40'));
    if(monitor)for(let i=-4;i<=4;i++)box(c,x+i*25-9,-y+h/2+3,18,9,2,i===-4?'#7fb76c':'#58636d');
  }
  // JR East's two dials share an LCD bezel on the 235.
  if(p.screen)box(c,-433,-226,394,206,8,'#122e3c');
  if(!p.dual){
    const x=p.handles[0]<0?109:216;
    box(c,x-39,-203,78,150,8,'#171e22');
    for(let i=0;i<3;i++){
      const y=-180+51*i;
      dot(c,x,y,23,'#848483');dot(c,x,y,19,black);
      dot(c,x,y,16,['#932626','#ebe0b4','#4b6056'][i]);
      dot(c,x-4,y-5,5,'#fff8');
    }
  }
  box(c,-898,-33,1796,104,6,blend(c,-33,103,'#21272b',p.body,'#9ca6aa','#444d54','#101920'));
  for(const side of [-1,1]){
    for(let j=0;j<5;j++){
      const x=side*(606+j*39);
      box(c,x-16,-22,33,52,3,black);box(c,x-13,-20,27,35,2,silver);
      box(c,x-9,-13,19,27,1,j===2?'#ab3727':'#333d47');box(c,x-9,-14,19,6,2,steel);
      box(c,x-10,18,20,7,1,'#dad7c9');
    }
    for(const y of [-196,-70]){
      dot(c,side*782,y,6,'#080e11');dot(c,side*782,y,4,steel);box(c,side*782-3,y-1,6,2,0,rim);
    }
  }
  for(const x of p.handles){
    box(c,x-65,-39,130,96,5,silver);box(c,x-24,-29,48,93,4,black);
    for(let i=0;i<8;i++)box(c,x-47,-18+i*9,i===4?21:13,4,1,i===4?'#fff9ca':black);
  }
  c.restore();
}
function gauge(c,v,max,meter,lit,display,alert){
  const ivory=!display&&meter!=='clock';
  const face=display?'#122e3c':ivory?(lit?'#ecd9ac':'#e4e5d8'):'#131d27';
  const ink=ivory?'#1e2528':pale;
  c.translate(192,112);
  if(!display){
    dot(c,0,0,111,black);dot(c,0,0,107,blend(c,-105,210,steel,rim,black,steel));dot(c,0,0,101,black);
  }
  dot(c,0,0,97,face);
  const clock=meter==='clock',ticks=clock?60:meter==='bc'?30:max===160?40:max===120?30:50;
  const angle=f=>clock?f*Math.PI*2-Math.PI/2:(.75+1.5*f)*Math.PI;
  for(let i=clock?1:0;i<=ticks;i++){
    const a=angle(i/ticks);
    c.save();c.rotate(a);box(c,i%5?83:76,-1,i%5?9:16,i%5?2:4,0,ink);c.restore();
    if(i%5===0)text(c,clock?i/5:Math.round(max*i/ticks)/(max>5000?1000:1),
      Math.cos(a)*63,Math.sin(a)*63,clock?20:16,ink,35);
  }
  function pointer(f,len,color,w){
    c.save();c.rotate(angle(f));box(c,-15,-w/2,len+15,w,2,color);c.restore();
  }
  if(clock){pointer(v%43200/43200,51,ink,7);pointer(v%3600/3600,80,ink,4);pointer(v%60/60,86,'#ce6753',2);}
  else{
    text(c,meter==='bc'?'BC kPa':max>5000?'×1000 km/h':'km/h',0,-27,15,ink,85);
    pointer(Math.min(1,v/max),86,ivory?'#bb291e':'#fabc56',5);
    box(c,-48,23,96,42,4,black);text(c,v,0,45,39,alert?'#ff724c':lit?'#ffde94':pale,89);
  }
  dot(c,0,0,9,ink);dot(c,0,0,4,'#828581');
  c.beginPath();c.arc(0,0,95,Math.PI*1.08,Math.PI*1.88);c.fillStyle='#d9f7ff1a';c.fill();
}
function screen(c,kind,s){
  const {clock,n,speed,limit,alert}=s;
  const green='#81ebb7',red='#ff744d';
  box(c,0,0,384,224,5,black);
  if(kind==='status'){
    for(let i=0;i<6;i++){
      const x=9+i%3*124,y=12+Math.floor(i/3)*103;
      const light=[!S.doors,n>0,n<0,n===0,alert,n<=-9][i];
      box(c,x,y,114,96,4,light?i>3?red:i===0?green:'#e6dda2':rim);
      text(c,['戸閉','力行','制動','切','警告','非常'][i],x+57,y+50,38,light?black:'#839091',108);
    }
  }else if(kind==='atc'){
    text(c,'ATC',57,38,33,pale);
    text(c,speed,190,54,76,alert?red:pale,152);text(c,limit,317,38,44,green,109);
    const max=S.express?expressScale(limit).max:350;
    for(let i=0;i<=70;i++){
      const x=17+i*5;
      box(c,x,110,4,39,0,i/70<=speed/max?'#f7e395':rim);
      if(i%10===0)text(c,Math.round(i*max/70),x,177,20,steel,46);
    }
    box(c,15+350*limit/max,99,7,57,1,green);
  }else{
    const next=STATIONS[S.next];
    const id=TRAIN.key==='e235'?'INTEROS':TRAIN.key.startsWith('e233')?'TIMS':TRAIN.key.toUpperCase();
    box(c,0,0,384,54,0,'#26516f');text(c,id,95,28,30,pale,166);
    text(c,fmtClock(clock),289,28,32,pale,172);
    const count=TRAIN.cars||ROUTE.cars||1;
    for(let i=0;i<count;i++){
      const x=12+i*360/count;
      box(c,x,69,360/count-4,41,3,'#cad8dd');box(c,x+3,74,360/count-10,18,1,'#336482');
      box(c,x,114,360/count-4,10,0,S.doors?'#f6bf67':green);
    }
    text(c,nLabel(n),47,172,36,n<0?'#f8c16c':green,73);
    text(c,next?stName(next):'—',228,171,41,pale,270);
  }
}
export function buildKantoDesk({T,tex,cam}){
  const group=new T.Group();cam.add(group);group.scale.setScalar(.001);group.position.z=-1.23;
  const hint=document.getElementById('nextStep');hint?.classList.add('enoden-hint');
  function plane(w,h,z){
    const map=tex(w,h,()=>{}),m=new T.Mesh(new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({map,alphaTest:.4,toneMapped:false}));
    m.position.z=z;group.add(m);return m;
  }
  const face=plane(1800,368,0);face.position.y=124;
  const deck=new T.Mesh(new T.BoxGeometry(4400,272,380),new T.MeshBasicMaterial({toneMapped:false}));
  deck.position.set(0,-125,-205);group.add(deck);
  const handles=Array.from({length:2},()=>{
    const pivot=new T.Group();group.add(pivot);
    const part=(geo,color,y)=>{
      const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.38,metalness:.22}));
      m.position.y=y;pivot.add(m);return m;
    };
    part(new T.BoxGeometry(22,85,28),0x535b63,40);
    part(new T.CylinderGeometry(17,17,134,20),0x1c2025,84).rotation.z=Math.PI/2;
    for(const d of [-1,1]){
      const ring=part(new T.CylinderGeometry(17,17,7,20),0x8a9299,84);
      ring.rotation.z=Math.PI/2;ring.position.x=d*60;
    }
    return pivot;
  });
  const faces=Array.from({length:5},()=>plane(384,224,1));
  const ui={group,mcPivot:handles[0]};
  let key,style,lastHeight;
  ui.update=(dt,factor=1)=>{
    if(key!==TRAIN.key){
      key=TRAIN.key;style=plan(key);group.name='driver-'+key;
      fascia(face.material.map.image.getContext('2d'),style);face.material.map.needsUpdate=true;
      faces.forEach((m,i)=>{
        m.visible=i<style.faces.length;
        if(!m.visible)return;
        const [kind,x,y,h]=style.faces[i];
        m.name='desk-'+kind;m.position.set(x,y,1);m.scale.setScalar(h/224);m.userData.stamp=null;
      });
      handles.forEach((p,i)=>{p.visible=i<style.handles.length;p.position.set(style.handles[i]||0,-8,92);});
    }
    const unit=1.23*Math.tan(Math.PI/9)*factor,lift=Math.max(.062,35*unit/H);
    group.position.y=lift-unit;
    const height=Math.ceil((lift+.253)*H/(2*unit))+8;
    if(lastHeight!==height){lastHeight=height;hint?.style.setProperty('--enoden-panel',height+'px');}
    const n=S.phase==='run'?S.notch:-8,bc=brakePressure(),speed=Math.round(S.v*3.6),limit=currentLimit();
    const alert=S.atpOver||S.atpSig||S.spad||speed>limit+1;
    const clock=Math.floor(BASE_CLOCK+(S.t||0)),night=ENV.night?ENV.key==='night'?1:1-dawnK():ENV.key==='dusk'?.44:0;
    const lit=night>.34,max=S.express?expressScale(limit).max:style.dual?120:160;
    face.material.color.setRGB(1-.82*night,1-.81*night,1-.75*night);
    deck.material.color.set(style.body).multiplyScalar(.52-.41*night);
    for(let i=0;i<style.faces.length;i++){
      const [kind]=style.faces[i],m=faces[i],map=m.material.map,c=map.image.getContext('2d');
      const hack=window.HACK&&(kind==='speed'||kind==='atc');
      const v=kind==='speed'?speed:kind==='bc'?bc:kind==='clock'?clock:null;
      const stamp=hack?'hack'+clock:v!=null?[v,max,alert,lit].join('/'):
        [kind==='train'?clock:S.doors,S.next,n,alert,kind==='atc'?speed:0,limit,S.doors].join('/');
      if(m.userData.stamp===stamp)continue;
      m.userData.stamp=stamp;c.save();c.clearRect(0,0,384,224);
      if(hack)drawHackMon(c,384,224);
      else if(v!=null)gauge(c,v,kind==='bc'?600:max,kind,lit,style.screen&&kind!=='clock',kind==='speed'&&alert);
      else screen(c,kind,{clock,n,speed,limit,alert});
      c.restore();map.needsUpdate=true;
    }
    handles.forEach((p,i)=>{
      if(!p.visible)return;
      const a=style.dual?i?Math.max(n,0)*.129:Math.max(-n,0)*.074:n>0?n*.119:n*.071;
      p.rotation.x+=(a-p.rotation.x)*Math.min(1,dt*12);
      p.position.y=10+Math.max(0,unit-.49)*75;
    });
    ui.speed=speed;ui.bc=bc;
  };
  return ui;
}
