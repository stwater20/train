/* 江ノ電 — from the cab photos linked in vehicle-sources.js. Layouts are
   adapted to the playable field of view. The simulation supplies only BC
   pressure and tractive effort, not reservoir pressure or motor current. */
const TAU=Math.PI*2;
const round=(c,x,y,w,h,r,color)=>{
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
};
const disc=(c,x,y,r,color)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
};
function gradient(c,x,y,u,v,...list){
  const g=c.createLinearGradient(x,y,u,v);
  list.forEach((color,i)=>g.addColorStop(i/(list.length-1),color));return g;
}
function screw(c,x,y){
  disc(c,x,y+1,5.2,'#141517af');
  disc(c,x,y,4.3,gradient(c,x,y-4,x,y+4,'#dce5e7','#596269','#b7bab8'));
  c.save();c.translate(x,y);c.rotate((x+y)%5);c.fillStyle='#32393f';c.fillRect(-3,-.9,6,1.8);c.restore();
}
function toggles(c,x,y,count,step,tall){
  const block=count*step;
  round(c,x-8,y-4,block+16,tall?78:43,5,'#a1a4a2');
  round(c,x-8,y-6,block+16,tall?78:43,5,'#1a1d1c');
  for(let i=0;i<count;i++){
    const u=x+step*i+1;
    round(c,u,y,step-2,33,2,'#070b0f');
    round(c,u+2,y+2,step-6,24,2,gradient(c,u,y,u,y+23,'#a6a9ab','#5f6267','#13171b','#272d35'));
    round(c,u+3,y+14,step-8,4,1,'#c8d0d5');
    if(tall){
      round(c,u+3,y+35,step-8,31,2,'#d7cfbb');
      c.fillStyle='#534f45';
      for(let n=0;n<3;n++)c.fillRect(u+step*.31,y+41+n*7,step*.31,3);
    }
  }
}
// Textured steelwork with separate layers for the lenses and the actual
// moving handles. Centreline x=0, bottom sill y=0, positive y down the desk.
function panel(c,key){
  c.clearRect(0,0,1792,384);c.save();c.translate(896,290);
  const split=key==='e300',flat=key==='e1000',curved=key==='e500';
  const alloy=gradient(c,-580,0,620,0,'#858982','#bfc6c3','#d8d8ce','#8c928e','#bec4c0');
  const ash=gradient(c,0,-152,0,48,'#555d64','#a4abaa','#8d918f','#525758','#212728');
  const trim=gradient(c,0,-250,0,-120,'#78838e','#343941','#191e25','#31343a');
  const ivory=gradient(c,-640,0,635,0,'#a4a69b','#e6e4d7','#f9f9f0','#ccc6b4','#aaa68f');
  round(c,-896,-116,1792,220,2,split?ivory:ash);
  round(c,-896,-117,1792,6,1,split?'#edeee1':'#c6cdc9');
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    round(c,625,-98,240,139,6,'#343c415e');
    round(c,628,-96,234,135,6,split?ivory:gradient(c,627,-112,647,48,'#888f8f','#bdc1b9','#5c6466'));
    round(c,664,-70,104,36,3,'#353d42');
    round(c,670,-68,91,8,2,'#0f1215');
    for(const [i,color] of ['#b9624c','#435247','#4d8b76'].entries()){
      disc(c,682+34*i,-44,13,'#161a18');disc(c,682+34*i,-46,10,color);
      disc(c,680+34*i,-50,3,'#ffffffaa');
    }
    screw(c,826,-83);screw(c,826,23);c.restore();
  }
  if(split){
    // Set 305: two separate tall, cream cabinets and the low gauge shelf
    // between them, with a separate three-window annunciator.
    round(c,-281,-191,562,254,5,'#4d514c');
    round(c,-279,-188,558,245,4,gradient(c,0,-188,0,38,'#c2bcab','#e8e7de','#fffef1','#a19d92'));
    round(c,-65,-244,130,55,4,'#4a4c43');
    round(c,-61,-201,122,9,3,alloy);
    round(c,-285,10,570,37,4,'#373e4866');
    for(const side of [-1,1]){
      const x=side*412;
      round(c,x-159,-174,318,253,29,'#323633');
      round(c,x-155,-173,310,250,28,side===1?ivory:alloy);
      round(c,x-154,-171,308,140,25,gradient(c,x,-172,x,-31,'#a6a69d','#fbf9ec','#d3d6ce','#6e766f'));
      round(c,x-152,-27,304,104,12,gradient(c,x-155,0,x+155,0,'#767a6b','#c4c5b8','#e1decc','#bcb7a4','#827d6b'));
      round(c,x-146,-16,292,3,1,'#5f5e53');
      c.save();c.translate(x,-78);c.scale(1,.41);
      const shade=c.createRadialGradient(0,0,4,0,0,138);
      shade.addColorStop(0,'#0f120ecc');shade.addColorStop(1,'#1e221900');
      disc(c,0,0,138,shade);disc(c,0,0,72,'#2e302b');
      disc(c,0,0,66,alloy);disc(c,0,0,55,'#282a29');c.restore();
      for(const dx of [-118,118])for(const y of [-141,-62])screw(c,x+dx,y);
      round(c,x-62,7,124,28,2,'#303730');
      c.font='bold 19px sans-serif';c.fillStyle='#efe9cf';c.textAlign='center';
      c.fillText(side<0?'主幹制御器':'ブレーキ',x,28);
    }
    round(c,-785,-80,149,127,5,'#676c63');
    round(c,-775,-68,129,59,4,'#2b302b');
    for(let i=0;i<6;i++)round(c,-765,-60+i*8,105,4,2,'#070b0b');
    // Wall-mounted handset and spiral cable at the left of the master.
    for(let i=0;i<17;i++){
      disc(c,-602+4*Math.sin(i*.37),i*8-101,6,'#161d20');
      round(c,-609+4*Math.sin(i*.37),i*8-100,14,3,1,'#51585b');
    }
    round(c,-655,-153,64,53,8,'#373d3f');
    round(c,-652,-155,58,49,6,alloy);
    disc(c,-622,-119,29,'#192825');disc(c,-622,-122,26,'#3a524a');
    disc(c,-622,-122,22,'#23332d');disc(c,-622,-122,19,'#607269');
    for(let i=0;i<4;i++)round(c,-633,-132+i*6,22,3,1,'#152820');
  }else if(flat){
    // 1000 family: low, straight folded metal casing and inset switch bank.
    round(c,-726,-227,1452,296,19,'#393d3b');
    round(c,-721,-224,1442,287,15,gradient(c,0,-224,0,55,'#e2e2d9','#9c9e94','#b2b1a2','#878980','#575e5b'));
    round(c,-713,-222,1426,17,8,alloy);
    round(c,-658,-193,302,179,3,'#757669');
    toggles(c,-646,-139,11,25,true);
    round(c,-342,-197,601,182,6,'#dbdacb');round(c,-342,-199,601,179,6,'#1b1c1b');
    round(c,-335,-188,581,160,4,gradient(c,0,-188,0,-28,'#101413','#393934','#51514a'));
    round(c,-178,-192,4,169,1,alloy);
    for(const x of [-676,-346,264,565]){
      round(c,x,-226,3,271,1,'#373b38');round(c,x+3,-226,2,272,1,'#e4e2d4');
      screw(c,x+16,-180);screw(c,x+16,18);
    }
    round(c,282,-156,134,193,5,trim);round(c,329,-143,40,164,6,'#0e1215');
    round(c,-623,-14,186,29,6,trim);round(c,-610,-9,160,4,2,alloy);
    round(c,464,-150,57,77,4,'#26292b');round(c,468,-146,48,67,2,trim);
    round(c,485,-138,17,53,4,'#0d0e0e');round(c,490,-168,9,51,4,alloy);
    disc(c,494,-169,17,'#0f1110');disc(c,490,-175,6,'#494e51');
    for(const x of [475,512])for(const y of [-140,-84])screw(c,x,y);
    round(c,574,-99,116,33,3,'#43494b');
    for(const [i,color] of ['#ad5c4e','#81857d','#448076'].entries()){
      disc(c,594+i*38,-82,11,'#232b28');disc(c,594+i*38,-83,8,color);
    }
  }else{
    // 10 and second-generation 500: shared black shroud. The 500 has a
    // shallower, swept shoulder where the panel meets the curved windscreen.
    const shoulder=curved?455:485;
    const hood=(inset,color)=>{
      c.save();c.translate(0,inset);c.scale(1-inset/460,1);
      c.fillStyle=color;c.beginPath();c.moveTo(-649,36);
      c.lineTo(-649,-93);c.bezierCurveTo(-638,-138,-shoulder-55,-237,-shoulder,-237);
      c.lineTo(shoulder,-237);c.bezierCurveTo(shoulder+55,-237,638,-138,649,-93);
      c.lineTo(649,36);c.fill();c.restore();
    };
    hood(0,'#0b0f12');hood(3,'#747d85');hood(7,trim);
    hood(17,gradient(c,-515,-189,578,-1,'#21242a','#111215','#252527','#202529','#13171b'));
    round(c,-611,-23,1222,88,4,'#0d1117');round(c,-604,-17,1208,85,2,trim);
    for(const x of [-511,-222,0,221,483])screw(c,x,-199);
    round(c,280,-166,84,121,6,'#0b0c0f');round(c,371,-166,66,121,6,'#0b0c0f');
    toggles(c,-478,-9,10,28,false);
    round(c,-552,-15,52,65,14,'#11171c');round(c,-547,-12,42,34,9,trim);
    round(c,290,-102,136,160,4,trim);round(c,334,-95,38,146,3,'#0d1014');
    round(c,-147,-14,315,54,4,gradient(c,0,-2,0,40,'#3f4449','#222a30','#15181a'));
  }
  if(!split){
    // Detents and the cast shadow beneath the shaft.
    const y=flat?-161:-109;
    for(let i=0;i<13;i++){
      round(c,303,y+i*11,14,2,1,i===7?'#ece4c7':'#8d9697');
      round(c,378,y+i*11,14,2,1,i===7?'#ece4c7':'#8d9697');
    }
    round(c,330,y,36,141,7,'#07090b');
    round(c,320,y+69,58,69,6,gradient(c,321,y+69,365,y+69,'#07090b','#555659','#121419'));
    round(c,329,y+70,41,63,3,'#151b1d');
  }
  c.restore();
}

function needle(c,angle,length,width,color){
  c.save();c.rotate(angle);
  const tip=width*.56;
  c.beginPath();c.moveTo(-15,-width);c.lineTo(length,-tip);
  c.lineTo(length,tip);c.lineTo(-15,width);c.closePath();
  c.strokeStyle='#fff7df';c.lineWidth=2.7;c.stroke();
  c.fillStyle=color;c.fill();c.restore();
}
// Reuse the printed dial when only the pointer moves. The 224 px disc
// covers just the opaque part of a 384 × 224 instrument texture.
function printDial(c,kind,maximum,divisions,night,scale,compact){
  const clock=kind==='clock',speed=kind==='speed',brake=kind==='bc';
  const ink='#1c2422';
  c.translate(112,112);
  disc(c,0,0,111,'#0a0c0f');
  disc(c,0,0,107,gradient(c,-69,-92,54,102,'#bcc5c3','#414747','#152022','#7e857f','#c8c9b7'));
  disc(c,0,0,102,'#171e1d');
  const paper=c.createRadialGradient(0,12,15,2,5,99);
  (night?['#ffe4ab','#efd198','#ad8355']:['#f4f1df','#e5e4d6','#969889'])
    .forEach((color,i)=>paper.addColorStop([0,.8,1][i],color));
  disc(c,0,0,96,paper);
  const ticks=clock?60:divisions*5;
  c.textAlign='center';c.textBaseline='middle';c.font='bold 15px sans-serif';
  for(let i=clock?1:0;i<=ticks;i++){
    const a=clock?i*Math.PI/30-Math.PI*.5:dialAngle(i,ticks),u=Math.cos(a),v=Math.sin(a);
    const r=i%5?81:74;
    c.strokeStyle=ink;c.lineWidth=i%5?1.8:3;c.beginPath();
    c.moveTo(u*89,v*89);c.lineTo(u*r,v*r);c.stroke();
    if(!(i%5)&&(!compact||clock||i%10===0||i===ticks)){
      c.fillStyle=ink;
      const radius=!clock&&(i===0||i===ticks)?68:61;
      c.fillText(clock?i/5:maximum*i/ticks/(scale?1000:1),u*radius,v*radius,i===ticks?23:34);
    }
  }
  if(!clock){
    c.fillStyle=ink;c.font='bold 16px sans-serif';
    c.fillText(speed?scale?'×1000 km/h':'km/h':brake?'BC  kPa':'負荷  %',0,-25,96);
  }
  c.beginPath();c.arc(0,1,95,Math.PI*1.03,Math.PI*1.91);
  c.fillStyle='#eeffff2b';c.fill();
}
function dial(face,value,maximum,night,scale,compact,reading){
  const {kind,c}=face,clock=kind==='clock',brake=kind==='bc';
  const ink='#151e1c',red='#b0291d';
  const key=[maximum,night,scale?.major,compact].join('/');
  if(face.paperKey!==key){
    const paper=face.paper??=document.createElement('canvas');
    paper.width=paper.height=224;
    const divisions=kind==='speed'?(scale?maximum/scale.major:8):10;
    printDial(paper.getContext('2d'),kind,maximum,divisions,night,scale,compact);
    face.paperKey=key;
  }
  c.drawImage(face.paper,80,0);
  c.translate(192,112);
  if(clock){
    needle(c,value*Math.PI/21600-Math.PI/2,44,6.5,ink);
    needle(c,value*Math.PI/1800-Math.PI/2,71,5,ink);
    needle(c,value*Math.PI/30-Math.PI/2,81,3.2,red);
  }else{
    // Stay inside the unused 90° arc even at zero and full scale.
    round(c,-34,40,68,38,5,ink);c.fillStyle=night?'#ffdb98':'#fcf8dd';
    c.textAlign='center';c.textBaseline='middle';
    c.font=compact?'bold 36px monospace':'bold 32px monospace';c.fillText(value,0,60,64);
    drawInstrumentNeedle(c,0,0,dialAngle(reading,maximum),89,brake?red:ink,true);
  }
  disc(c,0,0,11,ink);disc(c,0,0,6,'#bbb7a4');disc(c,0,0,3,'#484238');
}
function lamps(c,split,flat,closed,braking,alert){
  c.translate(192,112);
  const items=split?[['戸閉',closed],['力行',!braking&&S.notch>0],['非常',alert]]:
    flat?[['戸閉',closed],['力行',S.notch>0],['制動',braking],['非常',alert]]:
      [['戸閉',closed],['非常',alert]];
  const step=flat?82:split?114:145;
  round(c,-180,-95,360,190,12,split?'#cecebf':'#0d1011');
  round(c,-168,-84,336,168,5,'#262828');
  c.font='bold 31px sans-serif';c.textAlign='center';c.textBaseline='middle';
  items.forEach(([name,on],i)=>{
    const x=(i-(items.length-1)/2)*step,color=name==='非常'?'#ef4c2c':name==='制動'?'#f6a331':'#96ed99';
    disc(c,x,-27,step*.36,'#0e1010');
    c.shadowColor=color;c.shadowBlur=on?20:0;
    disc(c,x,-27,step*.29,on?color:'#343d39');
    c.shadowBlur=0;disc(c,x-6,-36,step*.08,on?'#ffffffb8':'#ffffff46');
    c.fillStyle='#d3cfb9';c.fillText(name,x,48);
  });
}

// A small local fill and edge highlights keep the controls readable when
// the camera rotates through sun and shade. Mesh colours are in linear sRGB.
function hardware(T,parent){
  const material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  function part(p,geo,color,x,y,z,chrome=false){
    const n=geo.attributes.normal,xyz=geo.attributes.position,base=new T.Color(color);
    const v=new Float32Array(n.count*3);
    for(let i=0;i<n.count;i++){
      const a=n.getX(i),b=n.getY(i),d=n.getZ(i);
      const lit=.46+Math.max(0,-.35*a+.91*b+.28*d)*.64;
      const shine=chrome?.04+.039*Math.sin(12*a+xyz.getX(i)*.015)+.72*Math.pow(Math.abs(.62*a+.78*d),20):
        .078*Math.pow(Math.max(0,.84*b+.54*d),12);
      v.set([base.r*lit+shine,base.g*lit+shine,base.b*lit+shine],i*3);
    }
    geo.setAttribute('color',new T.BufferAttribute(v,3));
    const m=new T.Mesh(geo,material);m.position.set(x,y,z);p.add(m);return m;
  }
  const cylinder=(p,x,y,z,r,h,color,shiny=false)=>
    part(p,new T.CylinderGeometry(r,r,h,24),color,x,y,z,shiny);
  const knob=(p,x,y,z,r,color)=>part(p,new T.SphereGeometry(r,20,12),color,x,y,z);
  const pivot=(name,x,y,z)=>{
    const p=new T.Group();parent.add(p);p.name=name;p.position.set(x,y,z);return p;
  };
  const black=0x1d242b,metal=0x56565a;
  const single=pivot('enoden-right-controller',310,30,113);
  part(single,new T.BoxGeometry(43,116,35),0x282d30,0,58,0);
  part(single,new T.BoxGeometry(26,89,3),metal,0,61,18,true);
  const bar=cylinder(single,-5,118,0,22,165,black);
  bar.rotation.z=Math.PI/2;
  // Shade the barrel along its cross-section, after the rotation above.
  const shades=bar.geometry.attributes.color,normals=bar.geometry.attributes.normal;
  for(let i=0;i<shades.count;i++){
    const t=Math.max(0,normals.getX(i)*.79+normals.getZ(i)*.61);
    const v=.008+.032*t+.10*t**27;
    shades.setXYZ(i,v,v*1.1,v*1.18);
  }
  for(const x of [-89,79]){
    cylinder(single,x,118,0,22,8,metal,true).rotation.z=Math.PI/2;
    knob(single,x,118,0,21,black).scale.x=.47;
  }
  const power=pivot('enoden-left-master',-393,121,56);
  cylinder(power,0,-35,0,60,29,metal,true);
  cylinder(power,0,-48,0,62,8,black);
  cylinder(power,0,-4,0,27,55,metal,true);
  part(power,new T.BoxGeometry(131,27,32),metal,55,16,0,true);
  cylinder(power,113,43,0,21,79,metal,true);
  cylinder(power,113,77,0,25,13,metal,true);
  knob(power,113,93,0,30,black).scale.y=.72;
  const brake=pivot('enoden-right-brake',393,121,58);
  cylinder(brake,0,-31,0,68,24,0xc1bda7);
  cylinder(brake,0,5,0,40,67,metal,true);
  cylinder(brake,0,44,0,46,28,black);
  cylinder(brake,0,62,0,43,10,metal,true);
  part(brake,new T.BoxGeometry(129,22,26),metal,-59,69,0,true);
  cylinder(brake,-115,71,0,23,78,black).rotation.z=Math.PI/2;
  cylinder(brake,-76,71,0,24,7,metal,true).rotation.z=Math.PI/2;
  knob(brake,-154,71,0,23,black).scale.x=.55;
  return {single,power,brake,material};
}

export function buildEnodenDesk({T,tex,cam}){
  const group=new T.Group();cam.add(group);
  group.scale.setScalar(.001);group.position.z=-1.23;
  const hint=document.getElementById('nextStep');
  hint?.classList.add('enoden-hint');
  function layer(name,w,h,z){
    const map=tex(w,h,()=>{});
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.45,toneMapped:false}));
    m.position.z=z;m.name=name;m.renderOrder=z;group.add(m);return m;
  }
  const apron=new T.Mesh(new T.BoxGeometry(4300,300,710),new T.MeshBasicMaterial({toneMapped:false}));
  apron.position.set(0,-218,16);group.add(apron);
  const sill=new T.Mesh(new T.BoxGeometry(4300,173,150),new T.MeshBasicMaterial({toneMapped:false}));
  sill.position.set(0,11,-93);group.add(sill);
  const fascia=layer('enoden-sill',1792,384,0);fascia.position.y=98;
  const controls=new T.Group();controls.matrixAutoUpdate=false;group.add(controls);
  const {single,power,brake,material}=hardware(T,controls);
  const ui={group,monKey:'',mcPivot:single};
  const faces=['speed','bc','lamps','load','clock'].map(kind=>{
    const m=layer('enoden-'+kind,384,224,1);
    return {kind,m,map:m.material.map,c:m.material.map.image.getContext('2d')};
  });
  let train,split,flat,height,theme;
  function change(key){
    group.name='driver-'+key;
    train=key;split=key==='e300';flat=key==='e1000';
    power.visible=brake.visible=split;single.visible=!split;
    single.position.y=flat?64:47;
    ui.mcPivot=split?power:single;
    const map=fascia.material.map;
    panel(map.image.getContext('2d'),key);map.needsUpdate=true;
    const specs=split?[[-109,98,177],[109,98,177],[0,226,78]]:
      flat?[[-73,109,170],[127,109,170],[-252,107,92]]:
      [[-64,116,177],[142,116,177],[-257,114,103],[-458,113,146],[513,110,86]];
    faces.forEach((face,i)=>{
      const {m}=face;
      m.visible=i<specs.length;face.last=null;
      if(m.visible){
        const [x,y,h]=specs[i];
        m.position.set(x,y,1);m.scale.setScalar(h/224);
      }
    });
    theme=null;
  }
  ui.update=(dt,viewFactor=1)=>{
    if(train!==TRAIN.key)change(TRAIN.key);
    const unit=1.23*Math.tan(Math.PI/9)*viewFactor;
    // The dial faces stay perpendicular to the optical axis on wide-FOV
    // phones. Reserve the bottom 17 px for the map attribution.
    const lift=Math.max(.061,34*unit/H);
    group.position.y=lift-unit;
    // Counter the steeper line of sight on narrow portrait windows.
    controls.matrix.makeShear(0,0,0,0,0,Math.max(0,unit-.52)/1.23);
    controls.matrixWorldNeedsUpdate=true;
    const top=Math.ceil((lift+.26)*H/(2*unit))+8;
    if(top!==height){height=top;hint?.style.setProperty('--enoden-panel',top+'px');}
    const n=S.phase==='run'?S.notch:-8;
    const limit=currentLimit(),scale=S.express?expressScale(limit):null;
    const speed=Math.round(S.v*3.6),bc=brakePressure(),load=Math.round(100*clamp(S.curF/TRAIN.acc,0,1));
    const night=ENV.night?ENV.key==='night'?1:1-dawnK():ENV.key==='dusk'?.45:ENV.key==='golden'?.2:0;
    const ambience=Math.round(night*20);
    if(ambience!==theme){
      theme=ambience;
      fascia.material.color.setRGB(1-.82*night,1-.80*night,1-.73*night);
      material.color.setRGB(1-.67*night,1-.68*night,1-.62*night);
      apron.material.color.setHex(split?0x67695f:flat?0x565853:0x292f35).multiplyScalar(1-.83*night);
      sill.material.color.setHex(split?0xbcbba8:flat?0x85887f:0x666b70).multiplyScalar(1-.8*night);
    }
    const alert=n<=-9||S.atpOver||S.atpSig||S.spad;
    const clock=Math.floor(BASE_CLOCK+(S.t||0)),lit=night>.38,compact=.17*H/(2*unit)<63;
    for(const face of faces){
      const {kind,m,c,map}=face;
      if(!m.visible)continue;
      const hack=window.HACK&&kind==='speed';
      const value=kind==='speed'?speed:kind==='bc'?bc:kind==='load'?load:kind==='clock'?clock:
        [S.doors,n,bc>0,alert].join(',');
      const max=kind==='speed'?scale?.max||80:kind==='bc'?1000:100;
      const reading=kind==='speed'?Math.round(S.v*36)/10:value;
      const stamp=hack?'hack'+clock:[value,reading,lit,max,compact].join('/');
      if(stamp===face.last)continue;
      face.last=stamp;
      c.clearRect(0,0,384,224);c.save();
      if(hack)drawHackMon(c,384,224);
      else if(kind==='lamps')lamps(c,split,flat,!S.doors,bc>0,alert);
      else dial(face,value,max,lit,kind==='speed'?scale:null,compact,reading);
      c.restore();map.needsUpdate=true;
    }
    const step=Math.min(1,dt*12);
    if(split){
      power.rotation.y+=(-.94+Math.max(0,n)*.24-power.rotation.y)*step;
      brake.rotation.y+=(.05+Math.max(0,-n)*.143-brake.rotation.y)*step;
    }else single.rotation.x+=((n>0?n*.14:n*.074)-single.rotation.x)*step;
    ui.speed=speed;ui.bc=bc;
  };
  return ui;
}

// The top lights and visor live on the same layer as the existing seals.
// A shallow profile leaves the right-of-way visible on short screens.
export function drawEnodenFrame(c,w,h,key){
  if(key!=='e10'&&key!=='e500')return;
  const y=Math.max(6,h*.03),left=Math.min(w*.046,h*.135),depth=Math.min(w*.075,h*.083,65);
  c.save();c.translate(0,y);
  if(key==='e10'){
    // Three curved transom panes above the main windscreen on the 10.
    c.fillStyle=gradient(c,0,0,0,depth,'#0a151ecc','#323c4955');
    c.fillRect(left,0,w-2*left,depth);
    for(const x of [w*.276,w*.724]){
      round(c,x-depth*.075,-1,depth*.15,depth+3,1,'#151a1e');
      round(c,x-depth*.06,-1,1,depth,1,'#838483');
    }
    c.fillStyle='#191a1b';c.beginPath();c.moveTo(left,-1);
    c.lineTo(w-left,-1);c.lineTo(w-left,.46*depth);
    c.quadraticCurveTo(w/2,-.35*depth,left,.46*depth);c.fill();
    const rail=gradient(c,0,depth-3,0,depth+6,'#0b0c0f','#7e7564','#201f1e');
    round(c,left,depth-2,w-2*left,Math.max(4,depth*.18),1,rail);
  }else{
    // Short lowered sun visor on the second-generation 500.
    const x=.306*w;
    round(c,x,-2,w-2*x,depth+3,Math.min(6,depth*.1),gradient(c,0,0,0,depth,'#090e11f5','#172026cf'));
    round(c,x+3,depth-2,w-2*x-6,3,1,'#13191b');
    if(depth>25)for(const u of [x+10,w-x-10])disc(c,u,depth-10,2,'#60676a');
  }
  c.restore();
}
