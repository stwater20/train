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
  if(k==='n700s')return {body:'#515662',cover:'#151825',dual:true,bullet:true,
    faces:[['bc',-445,122,130],['atc',-148,128,184],['train',336,125,168]],handles:[-654,638]};
  if(k.startsWith('kk')){
    const old=k==='kk800';
    return {body:old?'#81584a':'#878589',cover:old?'#362d2a':'#343337',keikyu:true,old,
      faces:[['status',-496,120,132],['speed',-228,120,168],['bc',107,120,155],
        old?['clock',-56,145,100]:['train',454,125,161]],handles:[old?432:-56]};
  }
  if(k==='k201'||k==='k205')return {body:'#749187',cover:'#273d39',dual:true,
    faces:[['bc',-230,122,163],['speed',-29,123,174],['status',277,123,135]],handles:[-482,500]};
  const screen=k==='e235'||k.startsWith('e233');
  return {body:k==='e235'?'#aeb8bd':'#919ca1',cover:'#292c32',screen,jr:true,
    faces:[['bc',-367,121,148],['speed',-180,121,170],['clock',22,166,85],
      ['train',284,123,161],['status',651,124,91]],handles:[-593]};
}
function fastener(c,x,y){
  dot(c,x,y+1,5,'#ffffff42');dot(c,x,y,5,'#0c1014');
  dot(c,x,y,3.6,blend(c,y-4,8,'#dadcda','#5b656b'));
  box(c,x-2.5,y-.9,5,1.8,0,'#222930');
}
function grille(c,x,y,w,h){
  box(c,x-w/2-3,y-h/2-4,w+6,h+8,4,'#090f1540');
  for(let a=-w/2;a<=w/2;a+=9)for(let b=-h/2;b<=h/2;b+=9){
    dot(c,x+a,y+b+1,3,'#ffffff28');dot(c,x+a,y+b,3,'#080b10');
  }
}
function button(c,x,y,r,color){
  dot(c,x+2,y+3,r+4,'#06090c80');
  dot(c,x,y,r+4,blend(c,y-r,2*r,steel,rim,'#0a0f13',steel));
  dot(c,x,y,r+1,'#070b0f');dot(c,x,y,r-1,color);
  dot(c,x,y,r-1,blend(c,y-r,2*r,'#fff8','#fff0','#0005'));
  dot(c,x-r*.34,y-r*.52,r*.2,'#ffffff70');
}
function fascia(c,p){
  c.clearRect(0,0,1800,512);c.save();c.translate(900,308);
  const silver=blend(c,-60,100,'#252c30',steel,'#7f8c90','#454d55','#262d35');
  const hood=blend(c,-244,232,'#090c10',p.cover,p.cover,'#15181e','#0c1014');
  const soft=p.jr||p.dual;
  box(c,-900,-76,1800,286,1,p.body);
  // Rolled hood, recessed instrument bays and a lip casting a shadow on the shelf.
  box(c,-821,-252,1642,258,p.jr?22:41,blend(c,-252,252,p.body,p.cover,'#1c2329'));
  box(c,-814,-248,1628,247,p.jr?19:35,blend(c,-248,246,soft?'#d2d6d6':'#878582',p.cover,'#141920'));
  box(c,-793,-237,1586,228,p.jr?11:28,hood);
  box(c,-783,-237,1566,37,10,blend(c,-237,37,'#030507e0','#070b1000'));
  for(const x of [-777,777]){
    for(const y of [-195,-61])fastener(c,x,y);
  }
  for(const [kind,x,y,h] of p.faces){
    if(p.screen&&(kind==='speed'||kind==='bc'))continue;
    const monitor=kind==='train'||kind==='atc';
    const w=monitor||kind==='status'?h*384/224:h;
    box(c,x-w/2-14,-y-h/2-10,w+28,h+26,8,'#080c11');
    box(c,x-w/2-12,-y-h/2-8,w+24,h+20,7,blend(c,-230,220,'#494e51','#20232b','#34373b'));
    for(const sx of [-1,1])for(const sy of [-1,1])fastener(c,x+sx*(w/2+5),-y+sy*(h/2+1));
    if(monitor){
      box(c,x-w/2-5,-y-h/2-6,w+10,h+12,4,black);
      for(let i=-4;i<=4;i++)box(c,x+i*25-9,-y+h/2+6,18,7,2,i===-4?'#7fb76c':'#54606c');
    }
  }
  if(p.screen){
    box(c,-480,-231,424,224,6,blend(c,-231,224,'#06090c','#424852'));
    box(c,-473,-223,410,205,3,black);
    box(c,-467,-217,398,192,1,'#11212c');
    for(const x of [-461,-80])for(const y of [-212,-29])fastener(c,x,y);
  }
  if(p.jr){
    button(c,22,-71,22,'#efe4af');
    grille(c,-700,-143,45,63);
    grille(c,-556,-145,36,54);
    box(c,451,-197,65,139,5,'#11171b');
    button(c,483,-165,18,'#a92e26');
    text(c,'防護無線',483,-114,12,steel);
    for(let j=0;j<3;j++)box(c,464+j*15,-99,9,22,1,j===0?'#dbdbc7':'#586066');
  }else if(p.keikyu){
    grille(c,-693,-119,54,81);
    if(p.old)grille(c,552,-114,81,63);
    else{
      // The divider to the right of the pressure gauge separates the monitor.
      box(c,235,-233,30,214,5,blend(c,-234,217,'#141419','#555458','#141419'));
      grille(c,692,-119,45,81);
      button(c,-56,-166,12,'#bbb9ac');
    }
  }else if(p.bullet){
    for(let j=0;j<4;j++)button(c,85,-189+44*j,13,['#8d3138','#eee4d6','#2a744f','#495050'][j]);
    for(const x of [-640,608])grille(c,x,-146,72,45);
  }else{
    for(const x of [-503,493])grille(c,x,-149,63,54);
    button(c,99,-152,17,'#e7cd99');button(c,99,-91,17,'#903522');
  }
  // Powder-coated shelf. Diffuse window light fades towards the side walls.
  box(c,-900,-22,1800,235,0,p.body);
  box(c,-900,-22,1800,235,0,blend(c,-22,235,'#05070ba8','#f6f5e90d','#ffffff33','#ffffff60','#0009','#080910a2'));
  const side=c.createLinearGradient(-900,0,900,0);
  ['#01050b65','#ffffff05','#fff6dd20','#ffffff03','#03080d70'].forEach((c,i)=>side.addColorStop(i/4,c));
  box(c,-900,-22,1800,235,0,side);
  for(const x of [-773,-386,385,762]){
    box(c,x,-20,3,136,0,'#141a2094');box(c,x+3,-19,2,136,0,'#ffffff56');
    for(const y of [-1,91])fastener(c,x+16,y);
  }
  // Two discrete banks, leaving each master controller a clear sweep.
  const switches=(x,labels)=>{
    box(c,x-11,-11,labels.length*44+19,99,6,'#10151b74');
    box(c,x-9,-10,labels.length*44+14,94,5,'#30353b');
    for(let j=0;j<labels.length;j++){
      const a=x+j*44;
      box(c,a,-5,39,82,2,'#12171a');
      box(c,a+4,0,31,36,2,'#e0e0d4');text(c,labels[j],a+19,18,12,'#20262a',30);
      box(c,a+4,43,31,31,3,silver);box(c,a+7,45,25,22,2,j===0?'#84352d':'#53585c');
      box(c,a+7,45,25,5,1,'#c5c6be');
    }
  };
  switches(p.jr?-336:p.dual?-332:-657,['灯','照明','前照','切換']);
  switches(p.jr?481:p.bullet?201:p.dual?163:p.old?606:441,['放送','連絡','確認']);
  if(p.jr){
    box(c,89,-8,263,83,5,'#494f52');box(c,94,-6,252,74,4,'#11171c');
    box(c,102,6,231,57,2,blend(c,6,57,'#838485','#acaeb3'));
    box(c,125,27,162,45,6,'#0007');box(c,259,22,36,49,6,black);
    box(c,121,17,175,21,7,blend(c,17,21,'#0f161b','#414549','#14191b','#04080b'));
    button(c,391,37,18,'#277954');
  }else{
    button(c,p.keikyu?137:7,36,20,'#ce3528');
    button(c,p.keikyu?205:74,36,13,'#ece5cd');
  }
  for(const x of p.handles){
    box(c,x-92,-13,184,145,9,'#06090f55');
    box(c,x-83,-15,166,133,8,silver);
    box(c,x-77,-10,154,124,5,'#14191e');
    box(c,x-33,-2,66,103,6,'#020408');
    for(const dir of [-1,1])for(let j=0;j<10;j++)
      box(c,x+dir*53-10,3+j*10,j===5?23:17,4,1,j===5?'#f1d796':j===0?'#b62d2c':'#c9cdd2');
  }
  box(c,-900,121,1800,79,3,blend(c,121,77,'#12161a','#383e42','#171c23','#0c0f13'));
  for(const x of [-705,-251,216,689])fastener(c,x,141);
  c.restore();
}
function gauge(c,v,max,meter,lit,style,alert){
  const display=style.screen&&meter!=='clock';
  const ivory=!style.keikyu&&!style.bullet&&meter!=='clock';
  const face=display?'#a9d4ba':ivory?(lit?'#ecd9ac':'#e4e5d8'):'#12151a';
  const ink=ivory?'#182326':lit?'#ffe6b1':pale;
  c.translate(192,112);
  if(!display){
    dot(c,0,0,111,black);dot(c,0,0,107,blend(c,-105,210,steel,rim,black,steel));dot(c,0,0,101,black);
  }
  dot(c,0,0,97,face);
  const clock=meter==='clock',ticks=clock?60:meter==='bc'?30:max===160?80:max===120?60:50;
  const angle=f=>clock?f*Math.PI*2-Math.PI/2:(.81+1.38*f)*Math.PI;
  for(let i=clock?1:0;i<=ticks;i++){
    const a=angle(i/ticks);
    c.save();c.rotate(a);box(c,i%5?84:76,-1,i%5?8:16,i%5?2:4,0,ink);c.restore();
    if(i%(ticks>50&&!clock?10:5)===0)text(c,clock?i/5:Math.round(max*i/ticks)/(max>5000?1000:1),
      Math.cos(a)*63,Math.sin(a)*63,clock?20:16,ink,35);
  }
  function pointer(f,len,color,w){
    c.save();c.rotate(angle(f));box(c,-15,-w/2,len+15,w,2,color);c.restore();
  }
  if(clock){pointer(v%43200/43200,51,ink,7);pointer(v%3600/3600,80,ink,4);pointer(v%60/60,86,'#ce6753',2);}
  else{
    text(c,meter==='bc'?'BC kPa':max>5000?'×1000 km/h':'km/h',0,-27,15,ink,85);
    pointer(Math.min(1,v/max),86,ivory?'#bb291e':'#ffbc6a',5);
    const width=v>999?102:76;
    box(c,-width/2,29,width,41,4,black);text(c,v,0,50,38,alert?'#ff724c':lit?'#ffde94':pale,width-6);
  }
  dot(c,0,0,9,ink);dot(c,0,0,4,'#828581');
  c.beginPath();c.arc(0,0,95,Math.PI*1.08,Math.PI*1.88);c.fillStyle=blend(c,-95,77,'#0a121948','#c3e0ef26','#c3e0ef08');c.fill();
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
    const id=TRAIN.key==='e235'?'INTEROS':TRAIN.key.startsWith('e233')?'TIMS':TRAIN.key.replace(/^kk/,'').toUpperCase();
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
  const face=plane(1800,512,0);face.position.y=52;
  const deck=new T.Mesh(new T.BoxGeometry(4400,272,380),new T.MeshBasicMaterial({toneMapped:false}));
  deck.position.set(0,-125,-205);group.add(deck);
  const handles=Array.from({length:2},()=>{
    const pivot=new T.Group();group.add(pivot);
    const part=(geo,color,y)=>{
      const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.38,metalness:.22}));
      m.position.y=y;pivot.add(m);return m;
    };
    part(new T.BoxGeometry(22,98,22),0x888f97,32);
    part(new T.CylinderGeometry(22,22,35,20),0x343a42,-12).rotation.z=Math.PI/2;
    part(new T.CylinderGeometry(15,16,134,20),0x34383e,84).rotation.z=Math.PI/2;
    part(new T.BoxGeometry(33,36,36),0x454a51,79);
    for(const d of [-1,1]){
      const ring=part(new T.CylinderGeometry(16,16,5,20),0x8a9299,84);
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
      handles.forEach((p,i)=>{
        p.visible=i<style.handles.length;p.position.set((style.handles[i]||0)*.94,-8,76);
        p.scale.x=style.keikyu&&!style.old?1.5:style.jr?.58:.94;
      });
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
      else if(v!=null)gauge(c,v,kind==='bc'?600:max,kind,lit,style,kind==='speed'&&alert);
      else screen(c,kind,{clock,n,speed,limit,alert});
      c.restore();map.needsUpdate=true;
    }
    handles.forEach((p,i)=>{
      if(!p.visible)return;
      const a=style.dual?i?Math.max(n,0)*.129:Math.max(-n,0)*.074:n>0?n*.119:n*.071;
      p.rotation.x+=(a-p.rotation.x)*Math.min(1,dt*12);
      p.position.y=(style.keikyu?-20:2)+Math.max(0,unit-.49)*40;
    });
    ui.speed=speed;ui.bc=bc;
  };
  return ui;
}
