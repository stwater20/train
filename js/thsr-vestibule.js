// Interior and platform diorama. No external textures.
const T=THREE, ink="#142a39";
export function buildVestibule(train,station,drinks){
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(58,1,.025,26);
  scene.background=new T.Color(0x405566);
  const mats=new Map(), resources=new Set(), targets=[];
  const unit=new T.BoxGeometry(1,1,1), quad=new T.PlaneGeometry(1,1);
  function group(parent,x=0,y=0,z=0,yaw=0){
    const o=new T.Group();o.position.set(x,y,z);o.rotation.y=yaw;parent.add(o);return o;
  }
  function mat(col){
    if(col.isMaterial)return col;
    if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col,roughness:.65,toneMapped:false}));
    return mats.get(col);
  }
  function light(col){
    return new T.MeshBasicMaterial({color:col,toneMapped:false});
  }
  function mesh(g,geo,m,x,y,z,w=1,h=1,d=1){
    const o=new T.Mesh(geo,mat(m));
    o.scale.set(w,h,d);o.position.set(x,y,z);g.add(o);
    resources.add(geo);resources.add(o.material);
    return o;
  }
  const box=(g,m,x,y,z,w,h,d)=>mesh(g,unit,m,x,y,z,w,h,d);
  const plane=(g,m,x,y,z,w,h)=>mesh(g,quad,m,x,y,z,w,h);
  const cyl=(g,m,x,y,z,r,h,rb=r)=>mesh(g,new T.CylinderGeometry(r,rb,h,32),m,x,y,z);
  const orb=(g,m,x,y,z,w,h,d)=>mesh(g,new T.SphereGeometry(1,32,20),m,x,y,z,w,h,d);
  const disc=(g,m,x,y,z,r,d)=>{const o=cyl(g,m,x,y,z,r,d);o.rotation.x=Math.PI/2;return o;};
  function texture(w,h,paint,lit=false){
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;resources.add(map);
    return lit?new T.MeshBasicMaterial({map,toneMapped:false}):new T.MeshStandardMaterial({map,toneMapped:false});
  }
  function write(c,s,x,y,size,col,max,weight=700){
    c.fillStyle=col;c.textBaseline='middle';c.textAlign='center';
    c.font=weight+' '+size+'px Arial,"PingFang TC",sans-serif';c.fillText(s,x,y,max);
  }
  function sign(g,x,y,z,w,h,s,en,bg=ink,color='#fafbf4'){
    const H=Math.max(80,Math.round(512*h/w));
    return plane(g,texture(512,H,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);
      write(c,s,W/2,H*(en?.36:.51),H*(en?.48:.65),color,452);
      if(en)write(c,en,W/2,H*.78,H*.19,color,455);
    },true),x,y,z,w,h);
  }
  function hit(o,name){o.userData.tap=name;targets.push(o);return o;}
  // Each finish has a baked edge falloff. Narrow specular streaks and the
  // diffuse grain share one texture per material, including on mobile.
  const next=train==='n700st';
  function gradient(c,w,h,vertical,stops){
    const g=c.createLinearGradient(0,0,vertical?0:w,vertical?h:0);
    stops.forEach(([x,color])=>g.addColorStop(x,color));
    c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  function grain(c,w,h,lines=false){
    let seed=7189;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<(lines?780:w*h/4);i++){
      c.fillStyle=i%2?'#111a280e':'#fffff31b';
      c.fillRect(rand()*w*(lines?1.5:1)-(lines?w*.5:0),rand()*h,lines?w*.6:1.4,lines?.7:1.45);
    }
  }
  function finish(stops,metal=false){
    const m=texture(256,512,(c,w,h)=>{
      gradient(c,w,h,false,stops);grain(c,w,h,metal);
      gradient(c,w,h,true,[[0,'#191d2a58'],[.045,'#2425360c'],[.22,'#fffde910'],[.6,'#25242f04'],[.86,'#191e2c18'],[1,'#151e336d']]);
    });
    m.roughness=metal?.46:.63;m.metalness=metal?.12:0;return m;
  }
  const shell=finish([[0,'#75787d'],[.04,'#abaeac'],[.24,next?'#d7dce1':'#d3d0c5'],
    [.69,next?'#c1c9cf':'#c5c1b5'],[.95,'#b2b4b0'],[1,'#747678']]);
  const steel=finish([[0,'#646868'],[.09,'#b6bbb9'],[.29,'#c1c8c6'],[.63,'#969e9e'],[.93,'#c4c7c4'],[1,'#6d7173']],true);
  const chrome=finish([[0,'#38434c'],[.16,'#a4afb5'],[.24,'#eff1eb'],[.4,'#ced4d8'],[.46,'#768387'],[.73,'#959fa0'],[.9,'#e0e2db'],[1,'#58616b']],true);
  const stem=0x545e66,white=0xf0eee6,navy=0x273945;
  const glow=light(0xfffcf1), teal=light(0x7defbc), black=0x172027;
  const hall=group(scene), car=group(hall), v=group(hall,-.724,0,-1.05,Math.PI/2);
  const wc=group(hall,.73,0,-1.04,-Math.PI/2);
  const hemi=new T.HemisphereLight(0xfff9ee,0xc4c8d0,.82);
  scene.add(hemi);
  function bulb(g,x,y,z,hue,strength,distance){
    const p=new T.PointLight(hue,strength,distance,1.6);
    p.position.set(x,y,z);g.add(p);
  }
  bulb(hall,0,2.07,-.8,next?0xfff9ee:0xfff2da,1.29,2.84);
  bulb(hall,-.35,1.43,-1.04,0xc7e7ff,.77,1.36);
  bulb(hall,1.63,1.93,-1.2,0xfff7e2,1.24,1.95);
  bulb(hall,.13,1.9,-2.31,0xfff8de,.87,1.57);
  // Contact shadows stay in local coordinates, even on low-power renderers.
  const shade=texture(96,96,(c,w)=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#182022b8');g.addColorStop(.43,'#13233367');g.addColorStop(1,'#0e1d3300');
    c.fillStyle=g;c.fillRect(0,0,w,w);
  },true);
  shade.transparent=true;shade.depthWrite=false;
  const shadow=(g,x,y,z,w,d)=>{const o=plane(g,shade,x,y,z,w,d);o.rotation.x=-Math.PI/2;return o;};
  // A softly lit, speckled floor with integral kick plates and threshold strips.
  const deck=texture(512,1024,(c,w,h)=>{
    c.fillStyle=next?'#555f66':'#5a5556';c.fillRect(0,0,w,h);
    for(let i=0;i<19000;i++){
      c.fillStyle=i%3?'#27293261':'#fbefcf51';
      c.fillRect((i*337)%w,Math.abs(Math.sin(i*3.16723))*h,1.6,1.2);
    }
    for(let y=76;y<h;y+=247){
      const s=c.createRadialGradient(256,y,0,256,y,158);
      s.addColorStop(0,'#ffeecb3d');s.addColorStop(.8,'#fff3d902');s.addColorStop(1,'#ffefda00');
      c.fillStyle=s;c.fillRect(0,y-160,w,320);
    }
    const g=c.createLinearGradient(0,0,w,0);
    for(const [a,b] of [[0,'#191825a8'],[.18,'#30434f22'],[.52,'#dcd6d22d'],[.83,'#18212c1a'],[1,'#171925a6']])g.addColorStop(a,b);
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  box(car,deck,0,-.04,-.46,1.62,.08,5.18);
  box(car,shell,0,2.255,-.47,1.72,.095,5.2);
  shadow(car,0,.002,-2.792,2.22,.43);
  const trim=0x484e54;
  for(const d of [-1,1]){
    box(car,trim,d*.706,2.159,-.47,.026,.101,5.18);
    box(car,steel,d*.668,2.172,-.47,.113,.058,5.18).rotation.z=-.58*d;
    box(car,0x272e31,d*.7,.017,-.47,.058,.03,5.18);
    shadow(car,d*.695,.002,-.48,.22,6.55);
  }
  for(let i=0;i<4;i++){
    const z=1.35-i*1.25;
    box(car,stem,0,2.192,z,.42,.034,1.01);
    box(car,chrome,0,2.173,z,.394,.013,.981);
    box(car,glow,0,2.162,z,.36,.015,.96);
    box(car,stem,0,2.204,z-.597,1.45,.01,.008);
    for(const side of [-1,1]){
      box(car,0x878887,.6*side,2.19,z,.18,.035,.87);
      for(let k=0;k<5;k++)box(car,0x404752,(.54+k*.03)*side,2.167,z,.012,.018,.82);
    }
  }
  for(const side of [-1,1]){
    const g=group(car,.76*side,0,-1.04,-side*Math.PI/2);
    for(const end of [-1,1]){
      const span=side*end===1?2.54:1.37;
      box(g,shell,(.51+span/2)*end,1.1,0,span,2.2,.08);
      box(g,steel,(.51+span/2)*end,.075,.046,span,.15,.022);
      box(g,trim,(.51+span/2)*end,.151,.059,span,.012,.009);
      for(const x of [.57,1.27]){
        box(g,0x929695,end*x,1.14,.041,.009,2.11,.01);
        box(g,0xf3efe8,end*x+.009,1.14,.041,.005,2.11,.009);
      }
      box(g,chrome,end*.51,1.09,.035,.04,2.16,.08);
    }
    box(g,shell,0,2.125,0,1.03,.17,.09);
    for(const x of [-.68,.68]){
      cyl(g,chrome,x,1.015,.132,.019,.68);
      for(const y of [.676,1.35]){
        disc(g,trim,x,y,.051,.037,.012);disc(g,chrome,x,y,.094,.023,.097);
        orb(g,chrome,x,y,.135,.021,.023,.021);
      }
    }
    const m=side<0?-1:1;
    box(g,stem,m*.915,1.566,.049,.362,.316,.021);
    plane(g,texture(400,342,(c,w,h)=>{
      c.fillStyle='#f0efe6';c.fillRect(0,0,w,h);c.fillStyle='#283e4a';c.fillRect(0,0,w,87);
      c.fillStyle='#dd7338';c.fillRect(0,87,w,9);
      write(c,'5   標準車廂',w/2,48,53,'#fff',340);
      write(c,side<0?'飲料自動販賣機':'洗手間',200,152,47,ink,324);
      write(c,side<0?'VENDING MACHINE':'RESTROOM',200,198,24,ink,324);
      c.fillStyle='#b3aca4';c.fillRect(28,238,344,2);
      write(c,'請輕聲交談',200,270,31,ink,322);write(c,'Please keep your voice down',200,308,21,ink,330);
    }),m*.915,1.566,.061,.347,.297);
  }
  // End-of-car door, vision panel and window-side emergency equipment.
  const end=group(hall,0,0,-2.9);
  box(end,shell,0,1.1,-.09,1.56,2.24,.16);
  hit(box(end,navy,.1,1.03,0,.866,2.06,.046),'seat');
  box(end,steel,.1,1.02,.023,.82,2.02,.038);
  box(end,chrome,.1,.106,.049,.8,.188,.013);
  for(const d of [-1,1])box(end,chrome,.1+d*.42,1.035,.041,.021,2.06,.032);
  box(end,black,.1,1.34,.05,.345,.729,.024);
  plane(end,texture(256,512,(c,w,h)=>{
    // Perspective through the sealed pane. Repeat seats and overhead
    // luggage racks about a single vanishing point inside the next car.
    gradient(c,w,h,true,[[0,'#625f58'],[.43,'#d0d5d1'],[.66,'#586167'],[1,'#40464a']]);
    const line=(x,y,u,v,width,color)=>{
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    };
    for(const d of [-1,1]){
      for(const [x,y,t,color] of [[79,0,13,'#fff8d8'],[154,0,10,'#afb5b7'],[231,0,9,'#5b6367'],
          [190,0,6,'#ebf5ee'],[260,106,8,'#50575c'],[105,h,4,'#a59c89']])
        line(128+d*x,y,128+d*11,221,t,color);
    }
    c.fillStyle='#374047';c.fillRect(113,186,30,52);
    for(let i=10;i>=0;i--){
      const r=1/(1+i*.42),y=221+35*r;
      for(const d of [-1,1]){
        const x=128+d*127*r;
        c.fillStyle=i%2?'#21565d':'#214959';
        c.beginPath();c.roundRect(x-69*r,y,138*r,269*r,14*r);c.fill();
        c.fillStyle='#e5e2d9';c.beginPath();c.roundRect(x-48*r,y+1,96*r,52*r,5*r);c.fill();
        c.fillStyle='#496772';c.fillRect(x-51*r,y+88*r,102*r,95*r);
      }
    }
    gradient(c,w,h,false,[[0,'#131f2577'],[.12,'#def6ff03'],[.79,'#95aeab33'],[1,'#0b191d8f']]);
    c.fillStyle='#ffffff36';c.beginPath();c.moveTo(0,76);c.lineTo(w,240);c.lineTo(w,351);c.lineTo(0,191);c.fill();
  },true),.1,1.34,.066,.308,.689);
  sign(end,.1,1.928,.048,.615,.148,'5 　標準車廂','STANDARD CLASS');
  sign(end,.1,.722,.048,.34,.106,'自動門','AUTOMATIC DOOR','#1d7368');
  for(let i=0;i<3;i++)box(end,chrome,0,.01,.07+i*.02,1.5,.014,.014);
  const h=group(end,-.509,1.32,.075);
  hit(box(h,0x117259,0,0,0,.277,.583,.08),'hammer');
  sign(h,0,.354,.018,.29,.106,'車窗擊破器','EMERGENCY HAMMER','#1b665c');
  sign(h,0,-.365,.018,.29,.104,'非緊急勿取用','EMERGENCY ONLY','#922e23');
  box(h,shell,0,0,.045,.217,.524,.027);
  plane(h,shade,0,.004,.059,.204,.557);
  for(const y of [.23,-.23])for(const x of [-.092,.092])disc(h,stem,x,y,.06,.009,.01);
  const hammer=group(h);
  cyl(hammer,0xbc3926,0,-.031,.082,.022,.38,.024);
  cyl(hammer,0x862014,0,-.162,.082,.028,.127,.027);
  for(let i=0;i<9;i++)cyl(hammer,0x571107,0,-.215+i*.013,.083,.029,.005);
  cyl(hammer,0xc22c18,0,.165,.086,.037,.139).rotation.z=Math.PI/2;
  for(const x of [-.054,.054])cyl(hammer,0x821d13,x,.165,.086,.0379,.007).rotation.z=Math.PI/2;
  cyl(hammer,chrome,.078,.165,.086,.03,.02).rotation.z=Math.PI/2;
  cyl(hammer,chrome,-.092,.165,.086,.023,.052,.006).rotation.z=-Math.PI/2;
  disc(hammer,0x882114,0,.164,.122,.014,.006);
  disc(hammer,chrome,0,.164,.124,.009,.006);
  const cover=new T.MeshStandardMaterial({color:0xc9e2eb,opacity:.18,transparent:true,roughness:.2,depthWrite:false,toneMapped:false});
  box(h,cover,0,0,.099,.233,.55,.103);
  const sheen=texture(192,384,(c,w,h)=>{
    c.translate(w*.5,h*.5);c.rotate(.39);c.translate(-w,-h);
    gradient(c,w*2,h*2,false,[[0,'#fbffff00'],[.25,'#fdfdff03'],[.34,'#d2faff52'],[.38,'#ffffff0a'],
      [.54,'#edf9ff05'],[.62,'#feffff32'],[.64,'#edfbff13'],[.85,'#def4f600'],[1,'#ffffff42']]);
  },true);
  sheen.transparent=true;sheen.depthWrite=false;
  plane(h,sheen,0,0,.153,.222,.543);
  for(const x of [-.113,.113])box(h,chrome,x,0,.148,.007,.55,.009);
  sign(h,0,-.074,.158,.273,.062,'緊急逃生專用',null,'#fff9e7','#b73425');

  // Beverage bay. Individual illuminated shelves, custom can artwork,
  // raised selection keys and a transparent delivery flap.
  const wraps=drinks.map(([,cn,en,body,accent],i)=>texture(256,176,(c,w,h)=>{
    c.fillStyle=body;c.fillRect(0,0,w,h);
    c.fillStyle=accent;c.beginPath();c.moveTo(0,114);c.bezierCurveTo(65,68,179,179,w,108);c.lineTo(w,h);c.lineTo(0,h);c.fill();
    for(const x of [64,192]){
      c.fillStyle='#ffffff36';c.beginPath();c.arc(x,29,13,0,Math.PI*2);c.fill();
      for(let n=0;n<4;n++){
        c.fillStyle=body+'87';const a=x-52+n*32;
        c.beginPath();c.moveTo(a,138);c.lineTo(a+9,124+i*3);c.lineTo(a+21,138);c.fill();
      }
      write(c,cn,x,59,34,'white',89);
      write(c,en,x,91,13,'white',78);
      write(c,'330 ml',x,151,13,ink,80);
    }
    gradient(c,w,h,false,[[0,'#02131c48'],[.15,'#09243190'],[.23,'#ffffff08'],[.29,'#ffffff56'],
      [.37,'#0b193b29'],[.6,'#07142d8c'],[.72,'#ffffff01'],[.79,'#fffddf58'],[1,'#08143266']]);
  }));
  function can(parent,i,x,y,z){
    const g=group(parent,x,y,z);
    cyl(g,wraps[i],0,0,0,.037,.126).rotation.y=Math.PI/2;
    for(const d of [-1,1])cyl(g,chrome,0,.063*d,0,.034,.008);
    return g;
  }
  // At the oblique vestibule angle a single can may be just a few pixels.
  // Let players tap anywhere on the case before choosing an individual can.
  hit(box(v,navy,0,1.019,-.075,.999,2.04,.14),'vend');
  hit(box(v,new T.MeshBasicMaterial({visible:false}),0,1.027,.094,1.05,2.04,.196),'vend');
  box(v,finish([[0,'#202e38'],[.13,'#747c82'],[.41,'#394b54'],[.88,'#566369'],[1,'#303943']],true),0,1.053,.003,.941,1.913,.037);
  for(const x of [-.451,.45])box(v,chrome,x,1.031,.022,.009,1.86,.019);
  box(v,0x172832,-.085,1.365,.027,.703,1.127,.025);
  sign(v,-.085,1.857,.05,.66,.104,'冷 飲 販 賣','COLD DRINKS   /   05','#e4f5fe','#0e546a');
  const lamps=[];
  for(let i=0;i<3;i++){
    const y=1.658-i*.314;
    box(v,light(0xc6e5f5),-.085,y,.042,.647,.235,.022);
    for(let k=0;k<6;k++){
      const x=-.342+k*.102,kind=Math.floor(k/2);
      const drink=can(v,kind,x,y-.004,.096);
      drink.rotation.y=-.04;
      disc(v,black,x,y-.142,.069,.026,.016);
      const key=disc(v,light(0x86daff),x,y-.142,.08,.018,.014);
      lamps.push([kind,key]);
      hit(box(v,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),x,y-.024,.148,.097,.286,.001),'drink'+kind);
    }
    box(v,white,-.085,y-.1,.109,.658,.03,.09);
    box(v,glow,-.085,y+.102,.113,.655,.014,.063);
  }
  box(v,cover,-.085,1.356,.143,.667,.925,.009);
  plane(v,sheen,-.085,1.356,.152,.665,.915);
  for(const x of [-.42,.25])box(v,chrome,x,1.38,.152,.013,1.073,.013);
  sign(v,.35,.869,.147,.151,.101,'免費體驗','NO PAYMENT','#e5ebe7',ink);
  sign(v,.353,1.37,.035,.14,.076,'NT$ 0',null,'#0f2c2e','#79e6b8');
  box(v,black,.352,1.233,.041,.122,.12,.029);
  disc(v,chrome,.351,1.234,.066,.042,.022);
  box(v,black,.351,1.234,.081,.009,.06,.01);
  box(v,navy,.35,1.006,.062,.105,.172,.051);
  sign(v,.35,1,.093,.104,.065,'IC',null,'#237289');
  box(v,chrome,-.084,.562,.044,.71,.284,.025);
  box(v,black,-.084,.572,.062,.647,.208,.023);
  box(v,steel,-.084,.449,.141,.67,.048,.199);
  sign(v,-.08,.338,.029,.51,.097,'取 物 口','PUSH   /   PICK UP','#263a44');
  for(const d of [-1,1])box(v,chrome,d*.29-.084,.659,.073,.049,.032,.031);
  for(let i=0;i<6;i++)box(v,black,0,.145+i*.014,.028,.781,.005,.01);
  const cans=drinks.map((_,i)=>{const o=can(v,i,-.078,.527,.127);o.rotation.z=Math.PI/2;o.visible=false;return o;});
  for(const o of cans)for(const piece of o.children)hit(piece,'collect');
  sign(v,-.082,.774,.04,.654,.066,'SecTools.tw',null,'#0d4556','#f6fcff');

  // The washroom has a real opening: the door retracts into the pocket.
  const door=group(wc);
  hit(box(door,steel,0,1.02,0,1.01,2.04,.034),'wc');
  box(door,black,0,.352,.019,.508,.247,.005);
  box(door,stem,0,1.46,.02,.501,.302,.007);
  for(const x of [-.42,.42])for(const y of [.181,1.963])disc(door,stem,x,y,.02,.008,.008);
  box(wc,chrome,0,.015,.02,1.01,.026,.18);
  for(const z of [.01,.054,.097])box(wc,trim,0,.03,z,1,.006,.01);
  for(const x of [-.473,.473])box(door,chrome,x,1.02,.025,.018,2.02,.018);
  box(door,stem,0,.075,.027,.94,.15,.015);
  for(let j=0;j<10;j++)box(door,stem,0,.25+j*.022,.021,.486,.01,.012);
  sign(door,0,1.46,.024,.482,.281,'洗手間','RESTROOM    /    WC','#214055');
  sign(door,0,1.22,.025,.296,.088,'無人','VACANT','#15644d');
  disc(door,stem,.365,1,.033,.083,.043);
  hit(disc(door,teal,.365,1,.061,.057,.022),'wc');
  sign(door,.365,.861,.026,.17,.067,'按鈕開門',null,'#e8ece5',ink);
  box(wc,texture(320,384,(c,w,h)=>{
    gradient(c,w,h,false,[[0,'#343c40'],[.11,'#655f5e'],[.56,'#837a73'],[.93,'#565553'],[1,'#373b3c']]);
    grain(c,w,h);
    for(let y=0;y<h;y+=12)for(let x=0;x<w;x+=12){
      c.fillStyle='#0a121757';c.beginPath();c.arc(x,y,3.1,0,Math.PI*2);c.fill();
      c.fillStyle='#dce3dc65';c.beginPath();c.arc(x,y-1,2.9,0,Math.PI*2);c.fill();
    }
  }),0,.01,-.88,1.58,.025,1.85);
  shadow(wc,.344,.025,-1.21,.75,.91);
  shadow(wc,-.36,.025,-1.32,.81,.68);
  for(const x of [-.76,.76])box(wc,stem,x,.078,-.88,.023,.11,1.73);
  for(const x of [-.74,-.035,.74])box(wc,0x8b9595,x,1,-1.744,.012,2,.009);
  box(wc,0xe1ded5,0,2.098,-.87,1.65,.09,1.95);
  box(wc,shell,0,1,-1.78,1.65,2.16,.06);
  for(const x of [-.8,.8])box(wc,shell,x,1.01,-.882,.06,2.1,1.78);
  box(wc,glow,0,2.038,-.903,.585,.045,.4);
  const porcelain=0xdeddd7;
  box(wc,0x8d9794,-.375,.43,-1.523,.737,.86,.411);
  box(wc,0x535e65,-.37,.43,-1.31,.61,.708,.018);
  box(wc,steel,-.37,.43,-1.301,.6,.698,.016);
  for(let i=0;i<7;i++)box(wc,stem,-.374,.246+i*.026,-1.29,.312,.013,.011);
  disc(wc,stem,-.128,.704,-1.29,.024,.012);
  box(wc,stem,-.375,.836,-1.47,.76,.032,.496);
  box(wc,0xb5c0bb,-.375,.888,-1.47,.76,.091,.504);
  orb(wc,chrome,-.379,.924,-1.45,.283,.026,.189);
  orb(wc,0x445059,-.379,.931,-1.45,.226,.024,.146);
  cyl(wc,chrome,-.379,.956,-1.45,.039,.007);
  cyl(wc,black,-.379,.961,-1.45,.026,.007);
  const basin=orb(wc,0x9eddec,-.379,.946,-1.45,.192,.018,.129);
  cyl(wc,stem,-.38,1.047,-1.641,.025,.218);
  disc(wc,chrome,-.38,1.148,-1.55,.023,.196);
  cyl(wc,chrome,-.38,1.134,-1.47,.024,.046);
  cyl(wc,0xe3ebef,-.131,.995,-1.619,.038,.13);
  cyl(wc,chrome,-.131,1.071,-1.619,.017,.028);
  box(wc,stem,-.131,1.091,-1.598,.036,.012,.069);
  sign(wc,-.133,1.153,-1.737,.131,.076,'洗手乳','SOAP','#e9ece6',ink);
  const water=cyl(wc,light(0xa4e3f6),-.38,1.047,-1.47,.012,.193);
  box(wc,stem,-.376,1.55,-1.72,.64,.69,.032);
  plane(wc,texture(220,220,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);for(const [a,b] of [[0,'#60747f'],[.41,'#ccdcdf'],[.42,'#e0e5e4'],[.62,'#bbcace'],[.64,'#96a7b3'],[1,'#dfe5e6']])g.addColorStop(a,b);
    c.fillStyle=g;c.fillRect(0,0,w,h);
  },true),-.376,1.55,-1.699,.59,.64);
  box(wc,steel,.353,.39,-1.61,.68,.764,.254);
  box(wc,stem,.346,1.075,-1.737,.223,.191,.023);
  box(wc,steel,.346,1.075,-1.72,.213,.177,.014);
  plane(wc,shade,.344,.709,-1.471,.685,.66);
  box(wc,stem,.353,.771,-1.61,.676,.014,.249);
  cyl(wc,0xd2d6d1,.343,.203,-1.238,.175,.374,.115);
  orb(wc,porcelain,.343,.326,-1.223,.222,.161,.296);
  const bowl=orb(wc,texture(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(60,61,13,64,64,60);
    g.addColorStop(0,'#303e44');g.addColorStop(.7,'#6c7777');g.addColorStop(1,'#bdc4c4');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  }),.343,.474,-1.215,.164,.03,.223);
  const ring=mesh(wc,new T.TorusGeometry(.18,.035,10,44),porcelain,.343,.453,-1.221,1,1.37,.77);ring.rotation.x=Math.PI/2;
  orb(wc,0x9a9f9d,.343,.737,-1.477,.22,.275,.029);
  orb(wc,porcelain,.343,.737,-1.455,.21,.267,.03);
  for(const x of [.239,.451]){
    box(wc,steel,x,.511,-1.442,.058,.055,.074);
    cyl(wc,chrome,x,.527,-1.416,.016,.079).rotation.z=Math.PI/2;
  }
  for(const x of [.095,.631]){
    cyl(wc,stem,x,.73,-1.224,.019,.54).rotation.x=Math.PI/2;
    disc(wc,0x343c43,x,.73,-.96,.019,.026);
    disc(wc,stem,x,.73,-1.48,.047,.03);
  }
  disc(wc,chrome,.348,1.087,-1.709,.066,.038);
  hit(disc(wc,navy,.348,1.087,-1.683,.045,.016),'flush');
  hit(sign(wc,.354,1.29,-1.741,.41,.149,'使用後請沖水','FLUSH AFTER USE','#326579'),'flush');
  const volume=(k,x,y,z,w,h,d)=>hit(box(wc,new T.MeshBasicMaterial({visible:false}),x,y,z,w,h,d),k);
  volume('water',-.355,1.052,-1.479,.409,.247,.295);
  volume('flush',.35,.525,-1.25,.451,.45,.529);
  const dryer=group(wc,-.648,1.052,-1.282,.34);
  hit(box(dryer,0x88999e,0,.049,0,.173,.234,.156),'dry');
  box(dryer,black,0,-.045,.078,.151,.035,.013);
  hit(sign(dryer,0,.063,.082,.142,.074,'烘手','DRYER','#315360'),'dry');
  const jets=group(dryer,0,-.063,.081);
  for(let i=-1;i<=1;i++){
    const jet=mesh(jets,new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(0,0,0),new T.Vector3(0,-.05,.015),new T.Vector3(.012*i,-.09,.04)
    ]),10,.0028,6,false),light(0xb7edff),i*.041,0,0);
    jet.material.transparent=true;
  }
  sign(wc,.355,1.781,-1.744,.401,.106,'使用中','OCCUPIED','#8c3e2c');
  const inside=group(wc);
  box(inside,shell,0,1.06,-.015,1.58,2.12,.045);
  const exit=group(scene);
  exit.visible=false;
  const room=group(exit);
  // A time cut to the next platform, with the railway police waiting outside.
  box(room,0x8c9498,0,-.06,-1,11,.12,9);
  box(room,shell,0,1.66,-4.25,14,3.4,.1);
  box(room,steel,0,.11,-4.168,12,.22,.053);
  box(room,0x53616a,0,2.253,-3.836,3.05,.823,.139);
  for(let i=-12;i<=12;i++){
    box(room,0x707b83,i*.514,.002,-1,.009,.004,7.55);
    box(room,0x707b83,0,.003,i*.514,12,.004,.009);
    box(room,0x939d9e,i*.66,1.6,-4.18,.017,3.2,.01);
  }
  box(room,0xffbe40,0,.009,-.7,12,.018,.212);
  box(room,0xf2f3eb,0,.008,-.35,12,.015,.055);
  box(room,0xe2742f,0,1.39,-4.155,12,.38,.038);
  box(room,0x253e50,0,3.14,-1.7,12,.21,6);
  for(const z of [-1,-2.1,-3.3])box(room,glow,0,3.02,z,10,.04,.14);
  for(const x of [-3,-1.7,1.7,3]){
    box(room,0x7f898b,x,1.54,-3.27,.34,3,.46);
    box(room,0xe99849,x,1.58,-3.27,.364,.2,.467);
  }
  sign(room,0,2.254,-3.76,2.93,.74,station.name,station.en);
  bulb(exit,.22,2.41,-1.72,0xfff9e9,1.8,3.8);
  const officer=group(room,.155,0,-1.945,-.25);
  shadow(officer,.03,.012,.017,1.09,.81);
  for(const d of [-1,1])shadow(officer,d*.153,.013,.071*d,.27,.465);
  for(const d of [-1,1]){
    const leg=group(officer,d*.092,.89,0);
    leg.rotation.z=d*.078;leg.rotation.x=d*.132;
    cyl(leg,0x223341,0,-.202,.014,.102,.418,.073);
    cyl(leg,0x213340,0,-.599,.014,.074,.404,.06);
    orb(leg,0x223341,0,-.416,.012,.074,.07,.074);
    orb(leg,0x141c24,0,-.83,-.034,.074,.069,.158);
    orb(leg,0x10181a,0,-.871,-.034,.077,.032,.16);
    const arm=group(officer,d*.205,1.344,0);
    arm.rotation.z=d===1?.2:-.66;
    orb(arm,navy,0,0,0,.085,.085,.09);
    cyl(arm,navy,0,-.131,0,.086,.288,.066);
    cyl(arm,0xdee9cd,0,-.185,0,.078,.024);
    const forearm=group(arm,0,-.27,0);
    forearm.rotation.x=d===1?.28:.6;
    forearm.rotation.z=d===1?-.16:-.41;
    orb(arm,navy,0,-.27,0,.067,.068,.067);
    cyl(forearm,navy,0,-.112,0,.066,.233,.048);
    cyl(forearm,black,0,-.226,0,.053,.041);
    orb(forearm,0xe6e4dd,0,-.305,0,.055,.092,.04);
    orb(forearm,0xe6e4dd,-d*.051,-.296,-.004,.02,.05,.023);
  }
  orb(officer,navy,0,1.346,0,.246,.117,.131);
  cyl(officer,0x202939,0,.91,0,.195,.144).scale.z=.69;
  cyl(officer,0x161e26,0,.964,0,.207,.058).scale.z=.74;
  cyl(officer,0xa3b841,0,1.194,0,.224,.402,.201).scale.z=.688;
  for(const x of [-.13,.13]){
    box(officer,black,x,.949,.131,.092,.139,.059);
    box(officer,navy,x,.983,.168,.09,.044,.014);
    box(officer,0x23434d,x,1.215,.117,.035,.405,.041);
    box(officer,0xdbdec6,x,1.215,.142,.021,.384,.014);
  }
  for(const y of [1.083,1.161]){
    cyl(officer,0x203746,0,y,0,.222,.044).scale.z=.73;
    cyl(officer,0xe2e6d9,0,y,0,.224,.024).scale.z=.735;
  }
  sign(officer,0,1.298,.16,.297,.121,'鐵路警察','POLICE');
  box(officer,navy,.17,1.051,.124,.073,.168,.054);
  cyl(officer,black,.186,1.196,.136,.008,.188);
  for(let i=0;i<4;i++)box(officer,black,.17,1.054+i*.015,.155,.055,.006,.012);
  box(officer,0x9db2af,.16,1.124,.152,.022,.009,.016);
  for(const d of [-1,1])box(officer,0x3e514c,d*.064,.96,.153,.026,.069,.035);
  cyl(officer,0x1c2935,0,1.437,0,.109,.053);
  const head=group(officer,0,1.602,0,-.53);
  cyl(head,0xb37f61,0,-.136,0,.065,.118);
  orb(head,0xbe896a,0,-.028,-.02,.099,.131,.096);
  orb(head,0x292932,0,.015,.032,.107,.132,.089);
  for(const x of [-.1,.1])orb(head,0xc79679,x,-.014,.004,.019,.043,.024);
  orb(head,black,0,.04,-.103,.116,.021,.114);
  cyl(head,navy,0,.086,0,.147,.077,.116);
  cyl(head,chrome,0,.071,0,.131,.015);
  const leaves=[-1,1].map(side=>{
    const leaf=group(exit,side*.715,0,0);
    box(leaf,shell,0,1.23,0,1.43,2.47,.075);
    box(leaf,ink,-side*.702,1.23,.037,.031,2.47,.026);
    box(leaf,navy,-side*.46,1.384,.055,.347,.73,.034);
    box(leaf,0x657587,-side*.46,1.384,.073,.29,.67,.02);
    return leaf;
  });
  return {scene,camera,targets,hall,exit,door,hammer,inside,water,basin,bowl,jets,cans,lamps,leaves,officer,
    dispose(){for(const r of resources)r.dispose();}};
}
