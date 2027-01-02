'use strict';
/* Three reusable instrument bays. All meshes are camera-local. The casing,
   handle, circuit breakers and lamp bank remain in front of the driver,
   independently of the scenery and independently of the 2D gameplay HUD. */
function buildMetroDesk({T,tex,cam,FONT}){
  const group=new T.Group();
  cam.add(group);
  const ink=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const rubber=ink(0x111619),black=ink(0x070b0e),steel=ink(0x9ba7aa),chrome=ink(0xd3d6cc);
  const enamel=ink(0),trim=ink(0),die=ink(0),red=ink(0xd72d21),amber=ink(0xe6b321);
  const green=ink(0x50e6ae),alarm=ink(0xb33220);
  function add(p,m,x=0,y=0,z=0,rx=0){
    m.position.set(x,y,z);m.rotation.x=rx;p.add(m);m.renderOrder=3;return m;
  }
  const part=(p,...pose)=>add(p,new T.Group(),...pose);
  const mesh=(p,geo,mat,...pose)=>add(p,new T.Mesh(geo,mat),...pose);
  const strip=(p,mat,x,y,z,w,h,d,rx)=>mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z,rx);
  const pin=(p,mat,x,y,z,r,h,rx)=>mesh(p,new T.CylinderGeometry(r,r,h,20),mat,x,y,z,rx);
  const face=(p,texture,w,h,...pose)=>mesh(p,new T.PlaneGeometry(w,h),
    new T.MeshBasicMaterial({map:texture,toneMapped:false}),...pose);
  const base=strip(group,enamel,0,-.797,-1.09,3.6,.142,.6,.14);
  strip(base,trim,0,.069,-.293,3.6,.04,.022);
  const rack=part(group,0,-.60,-1.229);
  strip(rack,trim,0,0,-.047,1.214,.256,.106);
  strip(rack,enamel,0,0,.005,1.204,.242,.032);
  strip(rack,rubber,0,.119,-.024,1.213,.012,.129);
  strip(rack,die,0,-.118,.021,1.18,.009,.01);
  const slots=[];
  for(let i=0;i<3;i++){
    const bay=part(rack,(i-1)*.383,0,.022);
    const texture=tex(384,224,()=>{});
    // The glass sits down inside a stepped lip with a narrow metal reveal.
    strip(bay,black,0,0,0,.365,.223,.018);
    strip(bay,die,0,0,.011,.357,.215,.013);
    strip(bay,rubber,0,0,.018,.346,.204,.009);
    const glass=face(bay,texture,.332,.1937,0,0,.023);
    glass.name=['mrt-left','mrt-speed','mrt-right'][i];
    slots.push({bay,texture,ctx:texture.image.getContext('2d')});
  }
  // A recessed metal sill and its countersunk screws, louvres and index line.
  const vents=tex(1600,32,(c,w)=>{
    c.fillStyle='#303b42';c.fillRect(0,0,w,32);
    c.fillStyle='#768188';c.fillRect(0,1,w,2);
    for(let i=0;i<3;i++){
      for(let j=-8;j<=8;j++){
        const x=790+(i-1)*519+j*21;
        c.fillStyle='#617077';c.fillRect(x,12,14,10);
        c.fillStyle='#091015';c.fillRect(x,10,14,10);
      }
      for(const x of [65+i*519,492+i*519]){
        c.fillStyle='#b3bfc5';c.beginPath();c.arc(x,16,7,0,7);c.fill();
        c.fillStyle='#252e34';c.fillRect(x-5,15,10,2);
      }
    }
  });
  face(rack,vents,1.17,.019,0,-.127,.049);
  // One physical handle. Both the gate and its pivot move to the left armrest
  // for the New Taipei trams. The mushroom button sits on the opposite side.
  const controller=part(group,0,-.70,-1.075);
  strip(controller,trim,0,-.031,0,.178,.09,.28,.14);
  const gate=tex(256,384,()=>{});
  face(controller,gate,.168,.271,0,.015,0,-Math.PI/2+.14);
  const pivot=part(controller,0,.014,0);
  pin(pivot,rubber,0,.022,0,.028,.043);
  pin(pivot,steel,0,.091,0,.015,.126);
  pin(pivot,black,0,.147,0,.021,.044);
  const handle=part(pivot,0,.161);
  pin(handle,rubber,0,0,0,.027,.13).rotation.z=Math.PI/2;
  for(const sign of [-1,1]){
    pin(handle,steel,sign*.059,0,0,.0275,.007).rotation.z=Math.PI/2;
    mesh(handle,new T.SphereGeometry(.026,16,10),rubber,sign*.066).scale.x=.46;
  }
  const paddle=strip(handle,die,0,.026,0,.105,.008,.03);
  const emergency=part(group,0,-.692,-1.11);
  strip(emergency,trim,0,-.032,0,.186,.086,.22,.12);
  pin(emergency,black,0,.016,0,.065,.012);
  pin(emergency,amber,0,.023,0,.058,.012);
  pin(emergency,rubber,0,.04,0,.029,.026);
  pin(emergency,red,0,.061,0,.045,.024);
  pin(emergency,ink(0xed4132),0,.073,0,.041,.004);
  const wings=[];
  for(const sign of [-1,1]){
    const wing=part(group,sign*.964,-.678,-1.195,-.09);
    wings.push(wing);
    strip(wing,enamel,0,-.012,0,.365,.11,.32,.09);
    strip(wing,trim,0,.036,.009,.35,.031,.287,.09);
    const bank=part(wing,0,.062,.046,-.01);
    strip(bank,rubber,0,-.008,0,.30,.02,.136);
    for(const [j,mat] of [chrome,green,chrome,alarm].entries()){
      const x=(j-1.5)*.072;
      pin(bank,steel,x,.009,0,.028,.019);
      pin(bank,black,x,.021,0,.024,.01);
      pin(bank,mat,x,.028,0,.019,.014);
    }
  }
  // Hinged access panel on the auxiliary consoles of automatic trains.
  // https://www.dorts.ntpc.gov.tw/documentary/articleInfo/XlR278oDdV8v?page=329
  const hinge=part(rack,0,.134,-.05);
  for(const x of [-.45,0,.45])pin(hinge,chrome,x,0,0,.012,.085).rotation.z=Math.PI/2;
  strip(hinge,amber,0,-.265,.09,1.17,.013,.022);
  const ui={group,mcPivot:pivot,monKey:''};
  let key,paint,side,handHeight,travel;
  function stock(){
    key=TRAIN.key;
    const old=key==='c301'||key==='c321',tram=['ankeng','danhai','urbos'].includes(key);
    const backup=['medium','c370'].includes(key),airport=key.startsWith('ap');
    paint=backup?paintAutomatedPanel:tram||airport?paintAirportTramPanel:paintTrtcPanel;
    group.name='driver-'+key;
    side=tram?-1:1;
    // Colour and metalwork can change at the depot, or during a replay.
    const finish={
      c301:[0x85877c,0x3d4340,0x787a72],c321:[0x77888a,0x344143,0x717b7c],
      c371:[0x52636b,0x263337,0x697880],c381:[0x404e59,0x192229,0x596670],
      ap1000:[0x546571,0x212d36,0x586975],ap2000:[0x585d71,0x202331,0x656477],
      urbos:[0x6d8b89,0x1c3335,0x568679],
      danhai:[0x82b1c5,0x2a4c5d,0x6b8999],ankeng:[0x839fa9,0x293f47,0x6491a0],
      c370:[0xcccac0,0x666a69,0x929595],medium:[0xd7d6c9,0x747871,0x9a9992]
    }[key];
    enamel.color.setHex(finish[0]);trim.color.setHex(finish[1]);die.color.setHex(finish[2]);
    hinge.visible=backup;
    wings.forEach((wing,i)=>{wing.visible=!backup;wing.rotation.y=(i?-1:1)*(tram?.34:.16);});
    for(const [i,{bay}] of slots.entries()){
      bay.scale.setScalar(i===1?(backup?1.01:1.035):backup?.90:old?.955:1);
      bay.rotation.y=(1-i)*(tram?.085:0);
      bay.position.z=tram&&i!==1?.038:.022;
    }
    pivot.name=tram?'cab-left':'cab-right';
    handHeight=backup?.68:tram?.78:airport?.97:1;
    travel=backup?.44:tram?.51:.55;
    handle.scale.x=backup?.68:tram?.91:1;
    paddle.visible=!backup;
    const c=gate.image.getContext('2d');
    c.fillStyle=old?'#8e938f':'#394047';c.fillRect(0,0,256,384);
    c.fillStyle='#070d10';c.fillRect(99,20,58,344);
    const p=TRAIN.master, max=p.power.length-1;
    for(let n=-p.brake;n<=max;n++){
      const y=176-148*n/(n>0?max:p.brake);
      c.fillStyle=n>0?'#86f8c6':n<0?'#95ceff':'#fff';
      c.fillRect(67,y-2,26,4);c.fillRect(163,y-2,26,4);
      c.font='bold 22px sans-serif';c.textAlign='center';
      c.fillText(p.percent&&n?Math.abs(n)*20+'%':metroControls.label(n),36,y+8,59);
    }
    c.fillStyle='#ff6e48';c.fillText('EB',36,365);
    if(TRAIN.master.atoCab){c.fillStyle='#fff5a8';c.fillText('ATO',219,27,58);}
    gate.needsUpdate=true;
    emergency.visible=!backup;
    ui.monKey='';
  }
  ui.update=(dt,viewFactor=1)=>{
    if(key!==TRAIN.key)stock();
    const lift=clamp((210-H)/80,0,1)*.028;
    group.position.y=.324-.4*(viewFactor-1)+lift;
    rack.rotation.x=-.225/(viewFactor*viewFactor);
    const depth=-1.108-.036*clamp((2.45-cam.aspect)/.45,0,1);
    controller.position.set(side*.677,-.661,depth);
    emergency.position.set(-side*.681,-.665,depth);
    const doors=!!S.doors,ato=!!S.tour,limit=currentLimit(),speed=Math.round(S.v*3.6);
    const alert=!!(S.spad||S.atpOver||S.atpSig||S.v*3.6>limit+1);
    const n=S.phase==='run'?S.notch:-TRAIN.master.brake;
    const eff=S.phase==='run'?S.eff:n;
    const notch=ato&&eff!==-9?'ATO':nLabel(eff);
    const propelling=ato?(S.atoDemand>0&&!alert&&!doors):eff>0;
    const bc=brakePressure(),clock=fmtClock(BASE_CLOCK+S.t),station=STATIONS[S.next];
    const dist=station?Math.max(0,station.pos-S.pos):0;
    // Keep the approach accurate to a metre. Beyond 100 m avoid repainting
    // static legends every animation frame as the odometer advances.
    const metres=dist>100?10*Math.round(dist/10):Math.round(dist);
    const stamp=[key,speed,limit,notch,bc,doors,alert,propelling,clock,S.next,metres].join('|');
    if(stamp!==ui.monKey){
      ui.monKey=stamp;
      const state={key,line:ROUTE.metro||ROUTE.key,model:TRAIN.name,speed,limit,notch,bc,doors,alert,ato,propelling,
        next:station?stName(station):'—',dist:metres,clock,cars:ROUTE.cars,font:FONT,
        terminal:STATIONS.at(-1).code||(ROUTE.key==='tamsui'?'R28':'')};
      for(const [i,{texture,ctx}] of slots.entries()){
        ctx.save();paint(ctx,i,state);ctx.restore();
        texture.needsUpdate=true;
      }
      green.color.setHex(doors?0x28453b:0x6af4b5);
      alarm.color.setHex(alert?0xff4926:0x742d26);
    }
    // In automatic operation the physical handle stays at the selector.
    const range=S.express?(n>0?5:8):n>0?TRAIN.master.power.length-1:TRAIN.master.brake;
    const angle=ato?-.66:n===-9?.72:-travel*n/range;
    pivot.scale.y=handHeight;
    pivot.rotation.x+=(angle-pivot.rotation.x)*Math.min(1,dt*12);
    ui.speed=speed;ui.bc=bc;
  };
  return ui;
}
