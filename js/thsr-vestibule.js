import {platformScene} from './thsr-platform.js?v=2027010106';
import {paintDrink} from './thsr-drinks.js?v=2027010106';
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
  // Small panoramic lighting rig. The reflection moves with the eye instead
  // of sliding over flat chrome. Three prefilters it once per exploration.
  const studio=texture(512,256,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#dfd9ce'],[.26,'#5a6b78'],[.36,'#273945'],[.56,'#0a141e'],[.61,'#424044'],[1,'#131722']]);
    for(const x of [24,144,280,443]){
      c.fillStyle='#fef4db';c.fillRect(x,20,70,18);
      c.fillStyle='#ecf9ff';c.fillRect(x+12,58,18,92);c.fillRect(x+38,58,3,92);
      c.fillStyle='#a2bdd2';c.fillRect(x+5,163,68,7);
    }
  },true);
  const envMap=studio.map;
  envMap.mapping=T.EquirectangularReflectionMapping;studio.dispose();
  const illuminate=(m,metalness,roughness,envMapIntensity)=>Object.assign(m,{envMap,metalness,roughness,envMapIntensity});
  illuminate(steel,.51,.34,1.54);
  illuminate(chrome,.77,.2,2.35);
  const stem=0x545e66,white=0xf0eee6,navy=0x273945;
  const glow=light(0xfffcf1), teal=light(0x7defbc), black=0x172027;
  const hall=group(scene), car=group(hall), v=group(hall,-.724,0,-1.05,Math.PI/2);
  const wc=group(hall,.73,0,-1.04,-Math.PI/2);
  const hemi=new T.HemisphereLight(0xfff9ee,0xb6c7da,.66);
  scene.add(hemi);
  function bulb(g,x,y,z,hue,strength,distance){
    const p=new T.PointLight(hue,strength,distance,1.6);
    p.position.set(x,y,z);g.add(p);
  }
  bulb(hall,0,2.07,-.8,next?0xfff9ee:0xfff2da,1.29,2.84);
  bulb(hall,-.35,1.43,-1.04,0xbbe4ff,1.02,1.48);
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
  sign(h,0,.377,.033,.29,.106,'車窗擊破器','EMERGENCY HAMMER','#1b665c');
  sign(h,0,-.386,.033,.29,.104,'非緊急勿取用','EMERGENCY ONLY','#922e23');
  box(h,shell,0,0,.045,.217,.524,.027);
  plane(h,shade,0,.004,.059,.204,.557);
  for(const y of [.23,-.23])for(const x of [-.092,.092])disc(h,stem,x,y,.06,.009,.01);
  const enamel=illuminate(mat(0xc22c18),.21,.24,1.05);
  // Steel spring clips and gasket sit behind the protective acrylic.
  for(const y of [.077,-.092]){
    box(h,stem,0,y,.067,.086,.026,.016);
    for(const d of [-1,1])box(h,chrome,d*.031,y,.085,.008,.026,.032);
  }
  for(const y of [-.186,.185]){
    cyl(h,chrome,-.111,y,.15,.008,.061);
    disc(h,chrome,.112,y,.152,.012,.007);
    box(h,stem,.112,y,.157,.013,.002,.003).rotation.z=.4;
  }
  const hammer=group(h);
  cyl(hammer,enamel,0,-.031,.082,.022,.38,.024);
  cyl(hammer,0x862014,0,-.162,.082,.028,.127,.027);
  for(let i=0;i<9;i++)cyl(hammer,0x571107,0,-.215+i*.013,.083,.029,.005);
  cyl(hammer,enamel,0,.165,.086,.037,.139).rotation.z=Math.PI/2;
  for(const x of [-.054,.054])cyl(hammer,0x821d13,x,.165,.086,.0379,.007).rotation.z=Math.PI/2;
  cyl(hammer,chrome,.078,.165,.086,.03,.02).rotation.z=Math.PI/2;
  cyl(hammer,chrome,-.092,.165,.086,.023,.052,.006).rotation.z=-Math.PI/2;
  disc(hammer,0x882114,0,.164,.122,.014,.006);
  disc(hammer,chrome,0,.164,.124,.009,.006);
  const cover=new T.MeshStandardMaterial({color:0xc9e2eb,opacity:.095,envMap,envMapIntensity:1.15,metalness:.48,transparent:true,roughness:.09,depthWrite:false,toneMapped:false});
  box(h,cover,0,0,.099,.233,.55,.103);
  const sheen=texture(192,384,(c,w,h)=>{
    c.translate(w*.5,h*.5);c.rotate(.39);c.translate(-w,-h);
    gradient(c,w*2,h*2,false,[[0,'#fbffff00'],[.25,'#fdfdff03'],[.34,'#d2faff52'],[.38,'#ffffff0a'],
      [.54,'#edf9ff05'],[.62,'#feffff32'],[.64,'#edfbff13'],[.85,'#def4f600'],[1,'#ffffff42']]);
  },true);
  sheen.transparent=true;sheen.depthWrite=false;
  plane(h,sheen,0,0,.153,.222,.543);
  for(const x of [-.113,.113])box(h,chrome,x,0,.148,.007,.506,.009);
  sign(h,0,-.074,.158,.273,.062,'緊急逃生專用',null,'#fff9e7','#b73425');

  // Reference for the shelf layout (car 11 rather than a survey of car 5):
  // commons.wikimedia.org/wiki/File:Swire_Coca-Cola_vending_machine_in_THSR_700T_20180131.jpg
  // Original labels, complimentary in-game drinks and non-functional payment panel.
  const wraps=drinks.map((_,i)=>illuminate(texture(512,352,(c,w,h)=>paintDrink(c,w,h,i)),.23,.26,.97));
  for(const m of wraps){m.emissiveMap=m.map;m.emissive.setHex(0xffffff);m.emissiveIntensity=.35;}
  const tin=new T.LatheGeometry([[0,-.062],[.027,-.062],[.028,-.06],[.033,-.054],[.033,.054],
    [.029,.059],[.029,.063],[.027,.063],[.027,.061],[0,.061]].map(p=>new T.Vector2(...p)),24);
  const labelGeo=new T.CylinderGeometry(.0333,.0333,.108,28,1,true);
  const alloy=illuminate(new T.MeshStandardMaterial({color:0xdce0e5,toneMapped:false}),.81,.24,2.2);
  function can(parent,i,x,y,z,detail=false){
    const g=group(parent,x,y,z);
    mesh(g,tin,alloy,0,0,0);
    mesh(g,labelGeo,wraps[i],0,0,0).rotation.y=Math.PI/2;
    if(detail){
      const loop=mesh(g,new T.TorusGeometry(.006,.0014,6,16),alloy,0,.0625,0);
      loop.scale.y=1.64;loop.rotation.x=Math.PI/2;
      cyl(g,stem,0,.0613,.012,.007,.0004).scale.x=1.3;
    }
    return g;
  }
  const unlit=new T.MeshBasicMaterial({visible:false});
  const frame=finish([[0,'#141e26'],[.07,'#4f5b69'],[.45,'#3d4958'],[.91,'#29323e'],[1,'#141923']],true);
  illuminate(frame,.39,.34,1.23);
  hit(box(v,navy,0,1.019,-.075,.999,2.04,.14),'vend');
  hit(box(v,unlit,0,1.027,.094,1.05,2.04,.196),'vend');
  box(v,frame,0,1.028,.008,.968,1.952,.061);
  for(const x of [-.475,.475])box(v,chrome,x,1.031,.04,.012,1.94,.016);
  const bay=group(v,-.088,0,0);
  box(bay,black,0,1.36,.045,.717,1.169,.027);
  for(const x of [-.344,.344]){
    box(bay,frame,x,1.36,.102,.031,1.147,.124);
    box(bay,chrome,x,1.36,.167,.012,1.135,.006);
  }
  // Original illuminated route print above the display.
  const poster=texture(1024,176,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#193356'],[.5,'#417884'],[1,'#f3bf82']]);
    c.fillStyle='#fce5a3';c.beginPath();c.arc(876,75,43,0,Math.PI*2);c.fill();
    for(let i=0;i<3;i++){
      c.fillStyle=['#327077','#204f5b','#132f46'][i];c.beginPath();
      for(let x=0;x<=w;x+=2){
        const t=x/31+i*1.46;
        c.lineTo(x,83+i*33+13*Math.sin(t)+18*Math.cos(t*.53)+3*Math.cos(3*t)+2*Math.cos(t*7));
      }
      c.lineTo(w,h);c.lineTo(0,h);c.fill();
    }
    c.fillStyle='#153249ed';c.fillRect(0,0,412,h);
    write(c,'冷 飲 販 賣',204,62,60,'#fffdee',370);
    write(c,'C O L D   D R I N K S',204,129,26,'#ffdf97',362);
    c.fillStyle='#fef9ef';c.beginPath();c.moveTo(412,56);c.lineTo(693,56);
    c.bezierCurveTo(760,56,768,99,811,104);c.lineTo(886,122);c.lineTo(894,134);
    c.lineTo(412,134);c.fill();
    c.fillStyle='#172935';c.fillRect(412,87,238,14);c.beginPath();c.moveTo(699,67);
    c.lineTo(730,67);c.lineTo(780,97);c.lineTo(736,97);c.fill();
    c.fillStyle='#f58334';c.fillRect(412,110,408,13);
    for(let i=0;i<8;i++){c.fillStyle='#fff';c.fillRect(423+i*31,86,11,17)}
    c.fillStyle='#fbad47';c.fillRect(0,h-6,w,6);
    c.fillStyle='#233041';c.fillRect(412,136,612,7);
  },true);
  plane(bay,poster,0,1.868,.158,.657,.109);
  const backlight=texture(512,192,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#6e859b'],[.13,'#f8feff'],[.45,'#dfedf5'],[1,'#90a8b6']]);
    gradient(c,w,h,false,[[0,'#16283c99'],[.08,'#16283c00'],[.92,'#16283c00'],[1,'#16283c99']]);
    for(let j=0;j<6;j++){
      const q=c.createRadialGradient(43+j*85,164,2,43+j*85,164,76);
      q.addColorStop(0,'#10304290');q.addColorStop(1,'#0f223000');c.fillStyle=q;c.fillRect(j*85-28,82,140,110);
    }
  },true);
  const rail=texture(1024,62,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#c4d3e1'],[.09,'#f6ffff'],[.16,'#4c6273'],[.23,'#182e42'],[.82,'#112035'],[.87,'#55758c'],[1,'#213850']]);
    for(let i=0;i<6;i++){
      const x=84+i*171;
      write(c,['山泉水','烏龍茶','柚子汽水'][i>>1],x,32,25,'#fcffff',132);
      c.fillStyle='#63dbff';c.fillRect(x-35,52,70,3);
    }
  },true);
  const overlay=texture(256,256,(c,w,h)=>{
    c.translate(w*.5,h*.5);c.rotate(.36);c.translate(-w,-h);
    gradient(c,w*2,h*2,false,[[0,'#9bccff00'],[.21,'#e7f6ff03'],[.26,'#deefff4c'],[.29,'#f5ffff00'],
      [.42,'#fffdfa00'],[.44,'#d0efff24'],[.53,'#ffffff00'],[.65,'#ffffff00'],[.68,'#ffffff41'],[.75,'#ffffff06'],[1,'#ffffff00']]);
  },true);
  overlay.transparent=true;overlay.depthWrite=false;
  const buttonLip=illuminate(mat(0x354353),.67,.22,1.13);
  const keyFace=texture(128,64,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#24619a'],[.17,'#fcffff'],[.28,'#f2feff'],[.61,'#89a9d6'],[.9,'#bed0ff'],[1,'#355570']]);
  },true);
  const lampMats=drinks.map(()=>keyFace.clone());keyFace.dispose();
  for(let i=0;i<3;i++){
    const y=1.68-i*.315;
    plane(bay,backlight,0,y,.061,.662,.194);
    box(bay,glow,0,y+.097,.101,.655,.013,.077);
    box(bay,steel,0,y-.087,.111,.659,.042,.11);
    plane(bay,rail,0,y-.089,.17,.655,.04);
    box(bay,steel,0,y-.144,.122,.66,.067,.113);
    box(bay,frame,0,y-.185,.117,.66,.014,.108);
    for(let k=0;k<6;k++){
      const x=(k-2.5)*.106,kind=Math.floor(k/2);
      const sample=can(bay,kind,x,y-.004,.112);
      // Vary the can proportions without changing which key selects which flavour.
      const size=i===0?1.15:i===1?1.045:1;
      sample.position.y+=(size-1)*.062;sample.scale.y=size;
      sample.scale.x=sample.scale.z=1/Math.sqrt(size);
      shadow(bay,x,y-.065,.113,.105,.091);
      const rim=disc(bay,buttonLip,x,y-.142,.181,.021,.013);
      rim.scale.x=1.74;
      const key=disc(bay,lampMats[kind],x,y-.142,.19,.015,.009);
      key.scale.x=2;
      hit(box(bay,unlit,x,y-.024,.2,.106,.302,.002),'drink'+kind);
    }
  }
  plane(bay,overlay,0,1.32,.163,.655,.956);
  const panel=group(v,.358,0,.042);
  box(panel,frame,0,1.246,.018,.175,1.342,.043);
  box(panel,black,0,1.664,.044,.14,.265,.015);
  sign(panel,0,1.748,.053,.128,.044,'紙鈔入口',null,'#323846');
  box(panel,chrome,0,1.656,.062,.144,.066,.039);
  box(panel,black,0,1.652,.086,.128,.023,.012);
  box(panel,teal,0,1.698,.061,.081,.006,.008);
  box(panel,black,0,1.408,.044,.152,.104,.014);
  sign(panel,0,1.41,.053,.133,.071,'NT$ 0',null,'#0b131b','#ff9258');
  box(panel,chrome,0,1.239,.058,.132,.159,.036);
  disc(panel,stem,0,1.255,.078,.052,.011);
  disc(panel,alloy,0,1.255,.088,.045,.016);
  box(panel,black,0,1.255,.097,.009,.057,.005);
  box(panel,navy,0,1.002,.063,.136,.177,.051);
  plane(panel,texture(192,214,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#1f3555'],[1,'#277898']]);
    c.strokeStyle='#d2f3fb';c.lineWidth=6;
    for(const r of [16,33,50]){c.beginPath();c.arc(57,84,r,-.85,.85);c.stroke()}
    c.beginPath();c.roundRect(108,50,39,73,6);c.stroke();
    write(c,'IC  感應區',w/2,172,25,'#d1f8ff',154);
  },true),0,.992,.091,.115,.129);
  sign(panel,0,.807,.064,.144,.085,'遊戲免費','NO PAYMENT','#eef0e8',ink);
  box(panel,black,0,.615,.052,.141,.131,.023);
  box(panel,chrome,0,.631,.072,.127,.088,.014);
  box(panel,stem,0,.573,.062,.146,.014,.065);
  // A recessed pickup bin. Can radius + bin height = resting axis height.
  const slot=group(v,-.084,0,0);
  box(slot,black,0,.562,.048,.715,.295,.03);
  box(slot,chrome,0,.567,.066,.698,.273,.015);
  box(slot,black,0,.57,.082,.663,.222,.014);
  box(slot,frame,0,.65,.154,.66,.064,.115);
  box(slot,glow,0,.615,.16,.545,.004,.018);
  box(slot,steel,0,.453,.147,.661,.039,.152);
  for(const x of [-.317,.317])box(slot,frame,x,.539,.145,.024,.169,.151);
  box(slot,0x242b35,0,.468,.218,.655,.034,.016);
  box(slot,chrome,0,.45,.227,.66,.007,.007);
  sign(slot,0,.647,.214,.385,.05,'取 物 口     PICK UP',null,'#213241');
  box(slot,frame,0,.76,.101,.66,.075,.118);
  sign(slot,0,.76,.164,.34,.047,'SecTools.tw',null,'#233543','#d2d9df');
  for(let i=0;i<9;i++)box(v,black,0,.152+i*.019,.04,.817,.009,.01);
  for(const side of [-1,1]){
    box(slot,chrome,.28*side,.653,.21,.041,.02,.013);
    box(slot,black,.28*side,.653,.218,.024,.004,.003);
  }
  const cans=drinks.map((_,i)=>{const o=can(v,i,-.078,.506,.164,true);o.rotation.z=Math.PI/2;o.visible=false;return o;});
  const contact=shadow(slot,.004,.474,.164,.237,.08);
  const pickup=box(slot,light(0xffb948),0,.692,.103,.57,.008,.055);
  // The can clears the chute, bounces twice and rolls against the lip.
  // Picking uses a matching invisible box so the pull ring isn't required.
  const reach=hit(box(slot,unlit,0,.523,.166,.189,.114,.131),'collect');
  function setVending(choice,page,progress){
    for(let i=0;i<cans.length;i++){
      const o=cans[i];
      o.visible=i===choice&&(page==='collect'||page==='drop'&&progress>0);
      if(!o.visible)continue;
      const p=progress;
      const fall=Math.min(1,p/.53),bounce=Math.max(0,(p-.53)/.47);
      const air=.073*(1-fall*fall)+.019*Math.abs(Math.sin(bounce*6.283))*(1-bounce);
      o.position.y=.506+air;
      o.position.z=.127+.037*(p*(2-p));
      o.rotation.x=(1-p)*1.38;
      contact.position.z=o.position.z;
      contact.scale.y=.079+air;
    }
    reach.layers.set(page==='collect'?0:1);
    contact.visible=page==='collect'||page==='drop'&&progress>.32;
    pickup.visible=page==='collect';
    for(let n=0;n<lampMats.length;n++)lampMats[n].color.setHex(choice===n?0xffad31:0x78dcff);
  }
  setVending(null,'hall',0);

  // The washroom has a real opening. Keep the sliding pocket, lighting and
  // washroom materials together; the same set is used for the N700ST preview.
  const {door,inside,water,basin,bowl,jets}=buildWashroom();
  function buildWashroom(){
    const slate=0x354349,gasket=0x252d30,trimGrey=0x899391;
    const ceramic=new T.MeshStandardMaterial({color:0xd6d7d3,roughness:.29,toneMapped:false,side:T.DoubleSide,vertexColors:true});
    // Thin highlights from overhead strips and the darker floor reflected
    // in each curved fitting. This needs no environment capture render.
    const reflection=texture(256,256,(c,w,h)=>{
      gradient(c,w,h,true,[[0,'#667680'],[.12,'#dde2df'],[.22,'#ffffff'],[.255,'#d4d5d1'],
        [.43,'#879699'],[.46,'#53626b'],[.51,'#1c242a'],[.55,'#ebe7dc'],[.59,'#f2f0e6'],[.7,'#736e64'],[.91,'#43464a'],[1,'#aec0bc']]);
      gradient(c,w,h,false,[[0,'#f6faff80'],[.1,'#0a1217be'],[.2,'#d4dde344'],[.32,'#fdfdfdb0'],
        [.42,'#1e2c3230'],[.55,'#19202565'],[.68,'#fcfefee2'],[.76,'#fcfefe2d'],[.83,'#202832ac'],[1,'#eff3eacc']]);
      for(const x of [47,182]){
        c.fillStyle='#fcfffb';c.beginPath();c.roundRect(x,19,10,83,5);c.fill();
      }
    },true);
    const nickel=new T.MeshMatcapMaterial({matcap:reflection.map,toneMapped:false});
    reflection.dispose();
    const ivory=new T.MeshStandardMaterial({color:0xe4e5dc,roughness:.34,toneMapped:false});
    const brushed=finish([[0,'#9a9f9f'],[.13,'#bdc1bd'],[.44,'#d6d9d2'],[.69,'#c7cdcb'],[1,'#9da7a6']],true);
    brushed.roughness=.61;
    // Rounded access plates. Depth is measured from back to front, including
    // the polished bevel. Retain a small shape cache for symmetric fittings.
    const panels=new Map();
    function panel(g,m,x,y,z,w,h,d,r=.012){
      const key=[w,h,d,r].join('/');
      if(!panels.has(key)){
        const p=new T.Shape(),u=w/2,v=h/2,k=Math.min(.004,d*.25,r*.5);
        p.moveTo(-u+r,-v);p.lineTo(u-r,-v);p.quadraticCurveTo(u,-v,u,-v+r);
        p.lineTo(u,v-r);p.quadraticCurveTo(u,v,u-r,v);p.lineTo(-u+r,v);
        p.quadraticCurveTo(-u,v,-u,v-r);p.lineTo(-u,-v+r);p.quadraticCurveTo(-u,-v,-u+r,-v);
        const geo=new T.ExtrudeGeometry(p,{depth:d-2*k,bevelSize:k,bevelThickness:k,bevelSegments:2,curveSegments:4});
        geo.translate(0,0,k-d*.5);
        const pos=geo.attributes.position,uv=geo.attributes.uv;
        for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/(w+2*k),.5+pos.getY(i)/(h+2*k));
        panels.set(key,geo);
      }
      return mesh(g,panels.get(key),m,x,y,z);
    }
    const pipe=(g,m,coords,r)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(
      coords.map(p=>new T.Vector3(...p))),24,r,12,false),m,0,0,0);
    // Each ring defines the two radii, elevation, occlusion, corner exponent
    // and optional fore/aft offset. The lip, drain slope and skirt share
    // vertices, so no flat disc spans either bowl when seen from above.
    function shellRings(g,m,x,y,z,rows){
      const xyz=[],rgb=[],ix=[],n=64;
      const power=(a,v)=>Math.sign(a)*Math.pow(Math.abs(a)<1e-10?0:Math.abs(a),v);
      rows.forEach(([w,d,h,t=1,e=1,q=0],j)=>{
        for(let i=0;i<n;i++){
          const a=i*2*Math.PI/n;
          xyz.push(w*power(Math.cos(a),e),h,d*power(Math.sin(a),e)+q);
          rgb.push(t,t,t);
          if(!j)continue;
          const u=j*n+i,v=j*n+(i+1)%n;
          ix.push(u-n,v-n,u,v-n,v,u);
        }
      });
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.setIndex(ix);geo.computeVertexNormals();
      return mesh(g,geo,m,x,y,z);
    }
    // Suppress the complete room behind the closed pocket door, retaining
    // the same light count to avoid recompiling shaders on the first slide.
    const fittings=group(wc);
    const volume=(k,x,y,z,w,h,d)=>hit(box(fittings,new T.MeshBasicMaterial({visible:false}),x,y,z,w,h,d),k);
    const door=group(wc);
    hit(box(door,brushed,0,1.02,0,1.01,2.04,.034),'wc');
    panel(door,stem,0,.338,.022,.507,.245,.008,.021);
    panel(door,black,0,.338,.028,.466,.208,.01);
    for(let j=0;j<10;j++)box(door,stem,0,.247+j*.021,.038,.46,.011,.022).rotation.x=.27;
    for(const x of [-.42,.42])for(const y of [.181,1.963])disc(door,stem,x,y,.02,.008,.008);
    box(wc,chrome,0,.015,.02,1.01,.026,.18);
    for(const z of [.01,.054,.097])box(wc,slate,0,.03,z,1,.006,.01);
    for(const x of [-.473,.473])box(door,chrome,x,1.02,.025,.018,2.02,.018);
    box(door,steel,0,.075,.027,.94,.15,.015);
    panel(door,chrome,0,1.48,.025,.547,.254,.022);
    plane(door,texture(640,280,(c,w,h)=>{
      c.fillStyle='#1d384e';c.fillRect(0,0,w,h);
      c.fillStyle='#ef812c';c.fillRect(0,h-10,w,10);
      c.fillStyle='#acbece';c.fillRect(247,46,2,176);
      c.fillStyle='#fafbf7';
      for(const x of [72,172]){
        c.beginPath();c.arc(x,64,19,0,Math.PI*2);c.fill();
        c.beginPath();c.roundRect(x-20,90,40,72,10);c.fill();
        for(const d of [-1,1]){
          c.beginPath();c.roundRect(x+d*11-7,145,14,72,6);c.fill();
          c.beginPath();c.roundRect(x+d*29-6,96,12,56,6);c.fill();
        }
      }
      c.beginPath();c.moveTo(172,86);c.lineTo(136,172);c.lineTo(208,172);c.fill();
      write(c,'洗手間',444,107,88,'#ffffff',313);write(c,'RESTROOM',444,187,43,'#eff3f4',302);
    },true),0,1.48,.038,.535,.236);
    panel(door,slate,0,1.249,.024,.265,.083,.013);
    sign(door,0,1.249,.032,.248,.072,'無人','VACANT','#116044','#ddffcf');
    panel(door,steel,.353,.975,.026,.175,.293,.017,.019);
    disc(door,gasket,.353,1.01,.043,.072,.024);
    disc(door,nickel,.353,1.01,.058,.067,.017);
    hit(disc(door,teal,.353,1.01,.069,.055,.014),'wc');
    disc(door,slate,.353,1.01,.079,.044,.013);
    sign(door,.353,1.01,.087,.057,.055,'開','OPEN','#34444b');
    sign(door,.353,.896,.038,.149,.064,'按鈕開門','PRESS TO OPEN','#ecede9',ink);
    const inside=group(wc);
    box(inside,shell,0,1.06,-.015,1.58,2.12,.045);
    Object.defineProperty(fittings,'visible',{get:()=>inside.visible||door.position.x<-.001});
    // Moulded wet-room lining with a coved base, rear service wall and
    // rubber studs. Low contrast and fine pitch prevent distance shimmer.
    box(fittings,texture(512,512,(c,w,h)=>{
      gradient(c,w,h,false,[[0,'#383b3c'],[.13,'#655f5d'],[.5,'#827a72'],[.9,'#726d66'],[1,'#383c3d']]);
      grain(c,w,h);
      for(let y=0;y<h;y+=10)for(let x=0;x<w;x+=10){
        c.fillStyle='#11121759';c.beginPath();c.arc(x,y,2.43,0,Math.PI*2);c.fill();
        c.fillStyle='#d9d9cb4a';c.beginPath();c.arc(x,y-.78,2.27,0,Math.PI*2);c.fill();
      }
    }),0,.01,-.88,1.58,.025,1.85);
    for(const x of [-.76,.76]){
      box(fittings,steel,x,.09,-.88,.02,.143,1.73);
      box(fittings,stem,x,.041,-.88,.041,.04,1.73);
    }
    const laminate=texture(256,384,(c,w,h)=>{
      gradient(c,w,h,false,[[0,'#737d7d'],[.065,'#adb3b0'],[.35,'#c1c5bf'],[.76,'#c9ccc4'],[1,'#898f8c']]);
      grain(c,w,h);
      gradient(c,w,h,true,[[0,'#0b12252b'],[.19,'#fff6dd1a'],[.67,'#373b4330'],[1,'#1e26365b']]);
    });
    box(fittings,laminate,0,2.098,-.87,1.65,.09,1.95);
    box(fittings,brushed,0,1,-1.78,1.65,2.16,.06);
    for(const x of [-.8,.8])box(fittings,laminate,x,1.01,-.882,.06,2.1,1.78);
    box(fittings,glow,0,2.038,-.903,.585,.045,.4);
    box(fittings,laminate,0,1.438,-1.707,1.526,1.227,.078);
    for(const x of [-.744,-.004,.746])box(fittings,chrome,x,1.439,-1.663,.015,1.212,.018);
    shadow(fittings,.354,.027,-1.27,1.17,1.05);
    shadow(fittings,.326,.028,-1.162,.633,.81);
    shadow(fittings,-.36,.027,-1.28,1.1,.82);
    shadow(fittings,-.389,.028,-1.269,.899,.372);
    // Counter and vacuum toilet are built into a connected floor plinth.
    box(fittings,stem,0,.089,-1.599,1.5,.155,.275);
    box(fittings,slate,-.383,.084,-1.429,.707,.141,.319);
    box(fittings,brushed,.362,.423,-1.601,.768,.683,.251);
    panel(fittings,steel,.364,.729,-1.595,.735,.146,.238,.019);
    panel(fittings,ivory,.364,.766,-1.595,.734,.083,.239,.02);
    panel(fittings,brushed,-.383,.405,-1.482,.741,.646,.447,.04);
    // Rear of the moulding stays open underneath the sink so the cabinet
    // never intersects the ceramic recess, even in the close-up.
    panel(fittings,brushed,-.383,.754,-1.278,.718,.112,.038,.019);
    panel(fittings,slate,-.383,.795,-1.267,.699,.019,.033,.008);
    panel(fittings,slate,-.383,.454,-1.253,.604,.576,.018,.024);
    panel(fittings,brushed,-.383,.454,-1.245,.598,.568,.019,.022);
    for(let i=0;i<7;i++)box(fittings,slate,-.383,.284+i*.021,-1.233,.261,.008,.008);
    for(const x of [-.618,-.148]){
      disc(fittings,nickel,x,.669,-1.237,.024,.018);
      box(fittings,slate,x,.669,-1.226,.018,.004,.005).rotation.z=.5;
    }
    const cx=-.383,cz=-1.429;
    shellRings(fittings,ceramic,cx,0,cz,[
      [.027,.027,.748,.21],[.085,.057,.751,.27],[.16,.098,.774,.38],[.203,.131,.807,.43],
      [.224,.148,.848,.53],[.234,.154,.892,.72],[.243,.16,.913,.89],[.254,.17,.922,1],
      [.283,.186,.922,.94,.76],[.349,.236,.921,.88,.27],[.365,.247,.918,.92,.24],
      [.372,.254,.911,.96,.23],[.375,.257,.897,.84,.23],[.375,.257,.859,.76,.23],
      [.368,.252,.815,.85,.23],[.355,.236,.802,.68,.24],[.322,.2,.797,.31,.25]
    ]);
    box(fittings,brushed,cx,.968,-1.654,.736,.139,.058);
    box(fittings,chrome,cx,1.039,-1.654,.734,.014,.064);
    cyl(fittings,nickel,cx,.751,cz,.041,.009);
    cyl(fittings,black,cx,.756,cz,.031,.006);
    cyl(fittings,nickel,cx,.761,cz,.023,.004);
    for(let i=0;i<6;i++)cyl(fittings,black,cx+.015*Math.cos(i*1.047),.764,cz+.015*Math.sin(i*1.047),.003,.004);
    // Curved sensor tap, angled over the centre of the drain.
    const mounting=cx-.096;
    shadow(fittings,mounting,.924,-1.594,.169,.124);
    shadow(fittings,-.115,.923,-1.585,.197,.11);
    cyl(fittings,gasket,mounting,.922,-1.607,.044,.006);
    cyl(fittings,nickel,mounting,.93,-1.607,.042,.014);
    pipe(fittings,nickel,[[mounting,.931,-1.607],[mounting,.999,-1.607],[mounting,1.048,-1.6],
      [cx-.084,1.082,-1.574],[cx-.041,1.103,-1.515],[cx-.01,1.095,-1.459],
      [cx,1.068,-1.435],[cx,1.049,-1.435]],.024);
    disc(fittings,black,mounting,.97,-1.581,.012,.005);
    disc(fittings,light(0x76edcc),mounting,.97,-1.577,.003,.002);
    cyl(fittings,nickel,cx,1.05,-1.435,.0254,.015);
    cyl(fittings,gasket,cx,1.04,-1.435,.021,.004);
    cyl(fittings,nickel,cx,1.036,-1.435,.02,.006);
    hit(sign(fittings,-.247,.981,-1.622,.178,.065,'感應出水','SENSOR TAP','#315879'),'water');
    volume('water',cx,.935,-1.43,.426,.383,.338);
    // A foamy core and separately lit filaments fall into the recess,
    // with the same animation phase as the interactive water control.
    const flow=texture(128,256,(c,w,h)=>{
      gradient(c,w,h,false,[[0,'#caddde66'],[.11,'#dbf4ff9a'],[.28,'#93b7c277'],[.42,'#ffffffcf'],[.58,'#8ab4c584'],[.79,'#fffceaac'],[1,'#d7e9ea66']]);
      for(let i=0;i<165;i++){
        c.fillStyle=i%2?'#ffffff72':'#709ca862';
        c.fillRect(i*57%w,i*97%h-16,1+i%4,10+i%39);
      }
    },true);
    flow.map.wrapT=T.RepeatWrapping;flow.transparent=true;flow.depthWrite=false;
    const water=cyl(fittings,flow,cx,.903,-1.435,.012,.261,.008);
    for(const d of [-1,1])pipe(water,flow,[[d*.008,.122,0],[d*.01,.061,.002],[d*.009,-.054,0],[d*.011,-.128,.006]],.0028);
    const basin=group(fittings,cx,.777,-1.435);
    basin.scale.x=.19;
    const spray=new T.MeshBasicMaterial({color:0xd6f6ff,transparent:true,opacity:.62,toneMapped:false,depthWrite:false});
    const lens=new T.MeshStandardMaterial({color:0xa5cfdb,roughness:.12,transparent:true,opacity:.43,depthWrite:false,toneMapped:false});
    orb(basin,lens,0,-.005,0,.857,.009,.103);
    for(const r of [.049,.089,.125]){
      const ring=mesh(basin,new T.TorusGeometry(r,.00135,5,52),spray,0,.002,0,5.25,.64,1);
      ring.rotation.x=-Math.PI/2;
    }
    const beads=new T.InstancedMesh(new T.SphereGeometry(1,8,6),spray,17);
    const droplet=new T.Matrix4().makeScale(.016,.0041,.003);
    beads.frustumCulled=false;basin.add(beads);resources.add(beads.geometry);resources.add(beads);
    function animateTap(){
      const phase=(basin.scale.x-.19)/.012;
      flow.map.offset.y=phase*.14;
      for(let i=0;i<beads.count;i++){
        const a=i*2.399,d=.028+(i*31%51)*.001;
        const y=.017+(i%7)*.016+Math.sin(i+phase*2.7)*.014;
        beads.setMatrixAt(i,droplet.setPosition(Math.sin(a)*d*5.25,y,Math.cos(a)*d*.73));
      }
      beads.instanceMatrix.needsUpdate=true;
    }
    // Instanced matrices are uploaded before the first onBeforeRender hook.
    animateTap();water.onBeforeRender=animateTap;
    // The mirror samples a baked view of the opposite bulkhead. Parallax
    // comes from the real eye position, without a second scene render.
    panel(fittings,slate,cx,1.499,-1.653,.685,.764,.038,.026);
    panel(fittings,nickel,cx,1.499,-1.634,.68,.759,.018,.024);
    const silvered=texture(768,768,(c,w,h)=>{
      gradient(c,w,h,false,[[0,'#586774'],[.39,'#a1afad'],[.43,'#69777a'],[.51,'#c7cfc9'],[.91,'#969e9f'],[1,'#627580']]);
      c.fillStyle='#47555b';c.fillRect(385,164,346,567);
      const g=c.createLinearGradient(392,180,726,660);
      g.addColorStop(0,'#c5d1d0');g.addColorStop(.5,'#909aa0');g.addColorStop(1,'#52656a');
      c.fillStyle=g;c.fillRect(392,171,332,555);
      for(const x of [337,350,366,389,723,741]){
        c.fillStyle='#50656d';c.fillRect(x,0,6,h);c.fillStyle='#edf2eb';c.fillRect(x+2,0,2,h);
      }
      c.fillStyle='#677980';c.fillRect(0,0,w,156);
      c.fillStyle='#d8dfd9';c.fillRect(0,133,w,11);
      c.fillStyle='#f9fcff';c.fillRect(389,65,348,29);
      c.fillStyle='#d2dcd7';c.fillRect(424,218,116,89);
      c.fillStyle='#364951';c.fillRect(431,225,102,75);
      for(let i=0;i<4;i++){c.fillStyle=i?'#d6ded9':'#f4cb9d';c.fillRect(441,236+i*15,i?83:58,5);}
      c.fillStyle='#bdc4be';c.fillRect(108,224,162,358);
      c.fillStyle='#435258';c.fillRect(120,232,140,339);
      c.fillStyle='#85939a';c.fillRect(123,235,134,334);
      for(let i=0;i<8;i++){c.fillStyle='#49595d';c.fillRect(134,245+i*9,111,4);}
      c.fillStyle='#dce7e6';c.fillRect(180,382,13,180);c.fillRect(180,382,78,12);
      c.fillStyle='#6b777f';c.fillRect(0,124,w,6);
      gradient(c,w,h,true,[[0,'#f5faff28'],[.21,'#e8fafa36'],[.69,'#cde1ec08'],[1,'#15283667']]);
    },true);
    const mirror=plane(fittings,silvered,cx,1.499,-1.623,.648,.724);
    const eye=new T.Vector3();
    mirror.onBeforeRender=(_renderer,_scene,cam)=>{
      wc.worldToLocal(cam.getWorldPosition(eye));
      const depth=1.623/Math.max(.27,1.623+eye.z),k=1+depth;
      silvered.map.repeat.set(k*.648/2.36,k*.724/2.36);
      silvered.map.offset.set((1.71+(cx-.324)*k-eye.x*depth)/2.36,
        (-.19+(1.499-.362)*k-eye.y*depth)/2.36);
    };
    const glazing=texture(128,128,(c,w,h)=>{
      gradient(c,w,h,true,[[0,'#fffffcc4'],[.14,'#fbfffee0'],[.33,'#cde4e807'],[1,'#ebfffd12']]);
      c.fillStyle='#ffffff15';c.beginPath();c.moveTo(61,0);c.lineTo(103,0);c.lineTo(44,h);c.lineTo(0,h);c.fill();
    },true);
    glazing.transparent=true;glazing.depthWrite=false;
    plane(fittings,glazing,cx,1.499,-1.619,.647,.721);
    panel(fittings,chrome,cx,1.935,-1.615,.702,.077,.092,.021);
    panel(fittings,glow,cx,1.933,-1.566,.654,.048,.011,.012);
    box(fittings,glow,cx,1.894,-1.602,.624,.009,.062);
    bulb(wc,cx,1.647,-1.388,0xfff6e9,.47,1.39);
    // Integral soap dispenser and hand dryer project from the walls,
    // leaving the rim and floor clear even in the narrow mobile crop.
    const soap=group(fittings,-.119,1.152,-1.561);
    panel(soap,ivory,0,0,0,.099,.181,.116,.02);
    panel(soap,nickel,0,.008,.063,.083,.137,.021,.011);
    panel(soap,slate,0,.016,.076,.018,.067,.006,.007);
    panel(soap,0x8ab6ac,0,.002,.08,.011,.034,.004,.004);
    cyl(soap,nickel,0,-.097,.042,.015,.033);
    hit(sign(soap,0,-.047,.081,.076,.03,'洗手乳','SOAP','#315579'),'water');
    const dryer=group(fittings,-.668,1.116,-1.343,.51);
    box(fittings,stem,-.742,1.159,-1.334,.117,.189,.145);
    hit(panel(dryer,steel,0,.036,0,.15,.272,.192,.022),'dry');
    panel(dryer,ivory,0,.049,.092,.144,.213,.018,.016);
    panel(dryer,black,0,-.058,.098,.135,.039,.015,.008);
    for(let i=0;i<3;i++)box(dryer,trimGrey,0,.093+i*.013,.104,.102,.005,.005);
    hit(sign(dryer,0,.03,.106,.131,.063,'烘手','DRYER','#315878'),'dry');
    const jets=group(dryer,0,-.063,.102);
    for(let i=-1;i<=1;i++){
      const jet=pipe(jets,light(0xcbeefa),[[0,0,0],[0,-.061,.015],[.018*i,-.115,.047]],.0017);
      jet.position.x=i*.035;jet.material.transparent=true;
    }

    // Vacuum pan with a dark metal funnel, thin seat, rounded rim and
    // separate hinge knuckles. Keep its moving water well below the seat.
    const tx=.354,tz=-1.181;
    shellRings(fittings,ceramic,tx,0,tz,[
      [.151,.202,.405,.42],[.161,.222,.425,.88],[.176,.245,.431,.94],[.192,.267,.424,1],
      [.204,.272,.409,.93],[.206,.268,.381,.84],[.191,.24,.312,.75],[.154,.194,.256,.64],
      [.126,.152,.194,.72,1,-.022],[.116,.115,.089,.52,1,-.057],[.13,.13,.057,.37,1,-.057],
      [.15,.14,.039,.26,1,-.061],[.15,.14,.025,.2,1,-.061]
    ]);
    shellRings(fittings,ceramic,tx,0,tz,[
      [.138,.186,.444,.47],[.142,.196,.46,.91],[.15,.209,.466,.96],[.188,.248,.466,1],
      [.197,.26,.457,.99],[.197,.261,.445,.93],[.188,.245,.437,.67],[.148,.204,.436,.36]
    ]);
    const funnel=new T.MeshStandardMaterial({color:0x313a3b,vertexColors:true,roughness:.36,toneMapped:false,side:T.DoubleSide});
    shellRings(fittings,funnel,tx,0,tz,[
      [.066,.075,.216,.09],[.098,.119,.263,.16],[.127,.15,.313,.47],[.147,.191,.365,.79],
      [.151,.206,.404,.85],[.162,.22,.431,.6]
    ]);
    const surface=texture(128,128,(c,w,h)=>{
      const g=c.createRadialGradient(51,48,3,64,64,68);
      g.addColorStop(0,'#20292d');g.addColorStop(.59,'#596567');g.addColorStop(1,'#cbd7d8');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    });
    // Keep the physical surface recessed while accepting the original
    // animation's offset in carriage coordinates.
    const pool=new T.SphereGeometry(1,24,10);
    pool.scale(.126,.012,.155);pool.translate(0,-.17,0);
    const bowl=mesh(fittings,pool,surface,tx,.474,tz);
    const foam=group(bowl);
    for(let i=0;i<3;i++){
      const ring=mesh(foam,new T.TorusGeometry(.078+i*.026,.0045,6,48,4.91),spray,0,-.156+i*.024,0,1,1.29,1);
      ring.rotation.x=-Math.PI/2;ring.rotation.z=i*2.08;
    }
    Object.defineProperty(foam,'visible',{get:()=>surface.color.g>.47});
    const lid=group(fittings,tx,.701,-1.397);
    lid.rotation.x=-.081;
    shellRings(lid,ceramic,0,0,0,[
      [.0001,.0001,-.029,.76],[.142,.181,-.029,.84],[.181,.226,-.021,.97],
      [.194,.244,0,1],[.19,.24,.014,.76],[.0001,.0001,.018,.58]
    ]).rotation.x=-Math.PI/2;
    plane(fittings,shade,tx,.739,-1.449,.487,.415);
    for(const d of [-1,1]){
      const x=tx+d*.106;
      box(fittings,nickel,x,.453,-1.402,.065,.032,.073);
      cyl(fittings,nickel,x,.471,-1.403,.022,.082).rotation.z=Math.PI/2;
      for(const y of [-.085,.108])panel(lid,0xb7bdb9,d*.124,y,.029,.036,.019,.014,.006);
    }
    // Recessed service panel and silver handle returns. Controls remain
    // operable by direct taps as well as by the deck controls.
    panel(fittings,slate,tx,1.149,-1.661,.656,.568,.018,.04);
    panel(fittings,brushed,tx,1.149,-1.65,.645,.557,.013,.038);
    for(const x of [tx-.286,tx+.286])for(const y of [.918,1.378])disc(fittings,nickel,x,y,-1.64,.01,.012);
    panel(fittings,chrome,tx,1.134,-1.623,.172,.132,.037,.02);
    disc(fittings,slate,tx,1.136,-1.595,.052,.024);
    hit(disc(fittings,0x254761,tx,1.136,-1.579,.044,.016),'flush');
    const flushIcon=texture(128,128,(c,w,h)=>{
      c.strokeStyle='#ecf7f4';c.lineWidth=6;c.lineCap='round';
      c.beginPath();c.arc(64,64,46,-1.6,3.92);c.stroke();
      for(let i=0;i<2;i++){
        c.beginPath();c.moveTo(39,58+i*14);
        c.bezierCurveTo(55,45+i*14,71,71+i*14,89,58+i*14);c.stroke();
      }
      c.fillStyle='#ecf7f4';c.beginPath();c.moveTo(16,40);c.lineTo(35,23);c.lineTo(38,49);c.fill();
    },true);
    flushIcon.transparent=true;
    plane(fittings,flushIcon,tx,1.136,-1.57,.076,.076);
    hit(sign(fittings,tx,1.318,-1.636,.357,.111,'使用後請沖水','FLUSH AFTER USE','#28547b'),'flush');
    volume('flush',tx,.56,tz,.434,.54,.526);
    for(const x of [.072,.658]){
      pipe(fittings,nickel,[[x,.705,-1.477],[x,.705,-1.34],[x,.705,-1.069],
        [x,.686,-1.005],[x,.629,-.99],[x,.583,-1.049],[x,.583,-1.479]],.017);
      for(const y of [.705,.583])disc(fittings,nickel,x,y,-1.469,.036,.03);
    }
    const tissue=group(fittings,.715,1.027,-1.183,-Math.PI/2);
    panel(tissue,ivory,0,0,0,.276,.21,.095,.02);
    panel(tissue,steel,0,.023,.048,.254,.143,.025);
    box(tissue,slate,0,-.061,.048,.19,.019,.025);
    plane(tissue,0xf4f2ee,0,-.084,.063,.141,.049);
    const plaque=texture(512,248,(c,w,h)=>{
      c.fillStyle='#f2f0e9';c.fillRect(0,0,w,h);
      c.fillStyle='#285777';c.fillRect(0,0,w,65);
      write(c,'洗手間   RESTROOM',w/2,35,32,'white',445);
      write(c,'請勿將異物投入馬桶',w/2,127,41,'#2d414d',435);
      write(c,'Please use the waste bin for litter.',w/2,192,24,'#324756',443);
    });
    panel(fittings,slate,tx,1.707,-1.652,.43,.214,.024);
    plane(fittings,plaque,tx,1.707,-1.637,.42,.204);
    return {door,inside,water,basin,bowl,jets};
  }
  const exit=group(scene);
  exit.visible=false;
  const {officer,escortPose}=platformScene(exit,station,{group,mesh,box,cyl,orb,disc,plane,texture,shadow,write,gradient,grain,sign,steel,chrome,black,stem,light,glow,bulb});
  const leaves=[-1,1].map(side=>{
    const leaf=group(exit,side*.715,0,0);
    box(leaf,shell,0,1.23,0,1.43,2.47,.075);
    box(leaf,ink,-side*.702,1.23,.037,.031,2.47,.026);
    box(leaf,navy,-side*.46,1.384,.055,.347,.73,.034);
    box(leaf,steel,-side*.46,1.384,.073,.29,.67,.02);
    plane(leaf,overlay,-side*.46,1.384,.084,.29,.67);
    box(leaf,chrome,0,.111,.054,1.4,.217,.03);
    box(leaf,0xf19a41,0,.87,.048,1.394,.058,.022);
    sign(leaf,-side*.46,1.93,.053,.395,.126,'請勿倚靠車門','KEEP CLEAR','#263542');
    return leaf;
  });
  return {scene,camera,targets,hall,exit,door,hammer,inside,water,basin,bowl,jets,setVending,leaves,officer,escortPose,
    dispose(){for(const r of resources)r.dispose();}};
}
