// The landmark groups are rigid in their own local frame. Trackside fittings
// and tunnel lighting use route chainage to follow curves and changes of grade.
export function reserved(s,x,near,depth){
  if(HANEDA)return near<103&&Math.abs(s-2386)<16+depth/2 ||
    near<(x<0?102:54)&&Math.abs(s-2632)<23+depth/2 ||
    near<41&&s+depth/2>2260&&s-depth/2<2680;
  return x<0&&near<85&&Math.abs(s-790)<75+depth/2 ||
    x>0&&near<122&&Math.abs(s-465)<126+depth/2 ||
    x>0&&near<99&&Math.abs(s-5800)<129+depth/2 ||
    near<132&&Math.abs(s-3275-x*.86)<25+depth/2;
}
export function buildSouth(api){
  if(HANEDA){
    return airport(api,anamori(api));
  }
  yurakucho(api);
  takanawa(api);
  return {tick:hamamatsucho(api)};
}

// Rigid buildings share one draw per material, instead of one per window.
function kit(T,parent){
  const parts=[],dummy=new T.Object3D();
  function slab(x,y,z,w,h,d,color,ry=0,rx=0,rz=0){
    dummy.rotation.set(rx,ry,rz,'YXZ');
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    parts.push([dummy.matrix.clone(),color]);
  }
  function done(mat=new T.MeshLambertMaterial()){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,parts.length);
    parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
    mesh.receiveShadow=true;
    parent.add(mesh);
    parts.length=0;
    return mesh;
  }
  return {slab,done};
}

function yurakucho({T,anchored,framework,tex,tree,lamp,lightAtNight}){
  // The International Forum's glass hall is a lens in plan. A grid following
  // its surface lets the internal white ribs read through the edge of the roof.
  const hall=new T.Group(),ribs=framework(hall),stone=kit(T,hall);
  hall.name='tokyo-international-forum';
  anchored(hall,465,79,-8,960);
  stone.slab(0,11,0,47,22,220,0xccbdb1);
  stone.slab(0,18.8,0,47.8,1.93,170,0x475059);
  for(let j=1;j<7;j++)stone.slab(0,2.95*j,0,47.2,.1,220.3,0x867f7a);
  for(let j=-17;j<=17;j++)stone.slab(-23.55,11,j*6,.28,22,.18,0x908880);
  stone.slab(19,29,0,15,58,196,0xb6b8b6);
  for(let i=-19;i<=19;i++){
    const z=i*5.52;
    stone.slab(-23.78,9.91,z,.53,13,4.25,0x938c87);
    for(const y of [4,7.32,10.64,13.96]){
      stone.slab(-24.12,y,z,.18,2.31,3.95,0x3c505c);
      stone.slab(-24.51,y-1.15,z,.97,.3,4.71,0xb3a997);
    }
  }
  stone.done();
  const shell=[],indices=[],w=i=>23*(1-Math.pow(i/22,2)),al=0xc9d4d3;
  for(let i=-22;i<=22;i++){
    const z=i*5,x=-w(i);
    shell.push(x,22,z,x,59,z);
    if(i<22){
      const a=(i+22)*2;
      indices.push(a,a+1,a+2,a+1,a+2,a+3);
      for(let j=0;j<=10;j++){
        const h=22+j*3.7;
        ribs.beam([x,h,z],[-w(i+1),h,z+5],j===10?.6:.18,al);
      }
    }
    ribs.beam([x,22,z],[x,59,z],.24,al);
    ribs.beam([x,59,z],[14,59,z],.54,0xc9d8d8);
    if(i%2===0){
      ribs.beam([x,59,z],[8,49,z],.62,0xf3f4e7);
      ribs.beam([8,49,z],[14,59,z],.62,0xe0ebe9);
      ribs.beam([x,22,z],[14,59,z],.26,0xe4eeee);
    }
  }
  const glass=new T.BufferGeometry();
  glass.setAttribute('position',new T.Float32BufferAttribute(shell,3));
  glass.setIndex(indices);glass.computeVertexNormals();
  const pane=new T.MeshPhongMaterial({color:0x719da8,transparent:true,opacity:.65,
    specular:0x9cc5d5,shininess:38,side:T.DoubleSide,depthWrite:false});
  hall.add(new T.Mesh(glass,lightAtNight(pane,0x244564)));
  lightAtNight(ribs.finish(),0xe6c8a2);

  const tower=new T.Group(),shells=kit(T,tower),windows=kit(T,tower);
  tower.name='tokyo-kotsu-kaikan';
  anchored(tower,790,-47,-8,895);
  const cream=0xd5cbb4;
  shells.slab(0,6.1,0,55,12.2,109,0xb0a996);
  shells.slab(0,11.88,0,56,1,110,0xe3dcbe);
  shells.slab(-5.6,28.8,0,34,33,89,cream);
  for(let i=0;i<9;i++){
    const y=13.9+i*3.59;
    shells.slab(-5.6,y,0,34.15,1.93,89.38,0x385570);
    shells.slab(-5.6,y-.97,0,34.4,.16,89.7,0x978d7f);
    for(const side of [-1,1])for(let j=-7;j<=7;j++){
      const x=j*2.18-5.6,z=side*44.75;
      shells.slab(x-1.07,y,z,.13,1.9,.13,0x808585);
      if(rnd(i*41+j*5)<.35)windows.slab(x,y,z,1.95,1.62,.16,0x89999c);
    }
    for(let j=-20;j<=20;j++){
      const z=j*2.13;
      shells.slab(11.53,y,z,.22,1.92,.09,0x687678);
      if(rnd(i*51+j)<.41)windows.slab(11.5,y,z+1.02,.09,1.63,1.9,0x91a3aa);
    }
  }
  for(let i=-19;i<=19;i++){
    shells.slab(27.12,13.12,i*2.8,.09,1.4,.14,0x48524e);
    if(!(i%2)){
      shells.slab(23.41,12.78,i*2.8,2.75,.88,3.4,0x6b6252);
      tree(790-i*2.8,-23.56,5.01,4.13+rnd(i)*3,3490+i);
    }
  }
  for(const side of [-1,1])for(let i=-8;i<=8;i++){
    for(const y of [3.2,7.03,10.6])windows.slab(i*3.05,y,side*54.57,2.67,2.36,.15,0x677784);
    shells.slab(i*3.05-1.5,5.48,side*54.84,.32,11.15,.72,0xa49580);
  }
  for(let i=-18;i<=18;i++){
    const z=i*2.85;
    for(const y of [4.8,9.4])windows.slab(27.56,y,z,.17,2.53,2.59,0x829eaa);
    shells.slab(27.74,8.15,z,.75,.24,2.87,0xc2b393);
  }
  shells.slab(27.12,13.81,0,.14,.13,107,0xa1aaa2);
  shells.slab(-6,45.6,0,28,2.95,81,0xa8a89f);
  shells.done().castShadow=true;
  lightAtNight(windows.done().material,0x704b28);
  const crown=(y,top,bottom,h,c,lit=false)=>{
    const mat=new T.MeshLambertMaterial({color:c});
    const disk=new T.Mesh(new T.CylinderGeometry(top,bottom,h,48),lit?lightAtNight(mat,0xcca362):mat);
    disk.position.set(-4,y,0);
    tower.add(disk);
  };
  crown(48.8,9,8.3,4.2,0xa5a8a5);
  crown(51,19.75,8.5,2.6,0xb4b5ac);
  crown(54,18.92,18.2,3.7,0x445969,true);
  crown(56.1,19.52,19.72,.66,0xebe1cb);
  crown(57.5,9.8,18.97,2.41,0xc6b397);
  crown(58.71,6,10,.86,0xb7ab94);
  for(let i=0;i<56;i++){
    const a=i*Math.PI/28;
    shells.slab(-4+18.53*Math.sin(a),54,18.53*Math.cos(a),.18,3.8,.86,0x394049,a);
  }
  shells.done();
  const title=tex(1024,128,c=>{
    c.fillStyle='#f0ead9';c.fillRect(0,0,1024,128);
    c.font='bold 87px sans-serif';c.fillStyle='#33445e';c.textAlign='center';
    c.fillText('東 京 交 通 会 館',512,95);
  });
  const panel=new T.Mesh(new T.PlaneGeometry(20,2.5),new T.MeshBasicMaterial({map:title}));
  panel.position.set(11.75,44,0);panel.rotation.y=Math.PI/2;tower.add(panel);
  for(const s of [751,829])lamp(s,-37.5,40,.32,.35,.3,0xff5a42);
}

// The Tokyo Monorail leaves the west side of Hamamatsuchō for the bay,
// high above both JR tracks and the Shinkansen. Scale the crossing and its
// distance to the next bend to suit the in-game alignment.
function hamamatsucho({T,anchored,lightAtNight}){
  const over=new T.Group(),steel=kit(T,over);
  over.name='hamamatsucho-crossing';anchored(over,3275,0,0,795);
  over.rotation.y-=.713;
  for(const x of [-130,-88,-44,-7.5,58,98,138]){
    steel.slab(x,1.12,0,2.62,18.23,3.2,0x91968f);
    steel.slab(x,9.57,0,3,1.5,10.1,0xb4b6ae);
    for(const side of [-1,1])steel.slab(x,8.15,side*2.62,2.8,1.28,4.59,0x909a98,0,side*-.65);
  }
  for(const z of [-2.54,2.54]){
    steel.slab(0,11.66,z,322,2.76,1.32,0xb1b9b4);
    steel.slab(0,12.85,z,322,.35,1.48,0x6e7a7b);
    steel.slab(0,11.49,z,322,.08,1.47,0x41484d);
    for(let i=-38;i<39;i++)steel.slab(i*4.1,11.55,z,.13,2.42,1.49,0x686f72);
  }
  steel.slab(0,9.73,0,322,1.32,7.94,0x4f6170);
  for(const side of [-1,1])for(const y of [9.17,10.33,11.32])
    steel.slab(0,y,side*3.94,322,.13,.13,0x8c9aa0);
  for(let i=-58;i<59;i++)for(const d of [-1,1])
    steel.slab(i*2.7,10.79,d*3.94,.055,1.12,.055,0x6d808c);
  steel.done().castShadow=true;
  const train=new T.Group(),body=kit(T,train),glass=kit(T,train);
  over.add(train);
  for(let j=0;j<6;j++){
    const x=(j-2.5)*15.67;
    body.slab(x,1.86,0,15.34,3.18,2.93,0xe9ecdf);
    body.slab(x,.31,0,15.33,.85,2.98,0x869397);
    body.slab(x,3.51,0,11.6,.46,2,0x929999);
    body.slab(x,.92,0,15.4,.24,3,0x1385b3);
    body.slab(x,1.11,0,15.42,.12,3,0x81bf44);
    body.slab(x,3.11,0,15.4,.38,3,0x175585);
    if(j<5)body.slab(x+7.81,1.64,0,.53,2.9,2.63,0x23313a);
    for(const d of [-1,1]){
      for(const off of [-6.23,-3,-1.02,1.02,3,6.23])glass.slab(x+off,2.06,d*1.48,1.76,1.32,.086,0x254052);
      for(const off of [-4.69,4.69]){
        body.slab(x+off,1.94,d*1.49,1.21,2.37,.07,0x719eac);
        glass.slab(x+off,2.1,d*1.53,.91,1.32,.045,0x182938);
      }
    }
  }
  for(const d of [-1,1]){
    body.slab(d*46.85,2.02,0,.32,2.5,2.92,0x132135);
    for(const z of [-.9,.9])glass.slab(d*47.03,1.14,z,.1,.2,.49,d===1?0xf8e8ad:0xd12e27);
  }
  body.done();lightAtNight(glass.done().material,0x957753);
  // The train always runs out beyond the aperture before the next pass.
  train.position.set(0,12.8,2.54);
  return (s,t)=>{
    const p=(t+2)%46;
    train.visible=p<28;
    if(train.visible)train.position.x=197-p*14.1;
  };
}

// All the spill and contact shadows are batched decals. The existing light
// rig crossfades by distance, so reduced frame rates don't cause lamp flashes.
function airport({T,tex,box,lamp,batch,anchored},crossing){
  const warm=new T.Color(0xffe4bb),cool=new T.Color(0xc0ddfc),platform=new T.Color(0xfbfcf6);
  const amber=new T.Color(0x302b2a),blue=new T.Color(0x1d2937),open=new T.Color(0x455066);
  const bounce=new T.Color(),floor=new T.Color(0x464c54),wall=new T.Color(0x9aa8b2);
  function light(s,sky,fog){
    if(Math.abs(s-2632)<220)crossing(S.t);
    let station=0;
    for(const st of STATIONS){
      if(st.pos<1700)continue;
      station=Math.max(station,smooth(st.pos-190,st.pos-132,s)*(1-smooth(st.pos+18,st.pos+79,s)));
    }
    const tint=smooth(2760,2870,s)*(1-smooth(4575,4675,s));
    sky.copy(warm).lerp(cool,tint).lerp(platform,station);
    fog.copy(amber).lerp(blue,tint).lerp(open,station);
    bounce.copy(floor).lerp(wall,station);
    return station;
  }
  const falloff=tex(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#ffffff');g.addColorStop(.2,'#ffffffbb');g.addColorStop(.7,'#ffffff25');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  function spill(list,amount,shade=false){
    const mat=new T.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false,
      blending:shade?T.NormalBlending:T.AdditiveBlending,opacity:amount,toneMapped:false});
    batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat,list,190);
  }
  const track=[];
  for(let s=1732.5;s<=END;s+=15){
    if(!airportTunnel(s)||STATIONS.some(st=>s>st.pos-154&&s<st.pos+58))continue;
    const c=s>=2760&&s<4600?0xb5ddf7:0xffd7a3;
    for(const lat of [-1.46,loopLat(s)+1.46])track.push({s,lat,h:.17,sx:5.38,sz:12,c});
  }
  spill(track,.24);

  // Two distinct concourses. The domestic platform's T2 exit is towards the
  // leading end when arriving from Kamata. The T1 exit is towards the rear.
  function terminal(st){
    const domestic=st.pos===END;
    const piers=[],pools=[],shade=[],plates=new Map();
    const color=id=>[0,0xac1c36,0x145ba4,0x194262][id];
    const ref=id=>[0,'#b21330','#184c9b','#10375b'][id];
    const anchor=st.pos-55;
    function plate(id,kind,s,x,h,side){
      const key=id+'-'+kind;
      if(!plates.has(key)){
        const wide=kind==='wall',w=wide?1024:768,height=wide?256:180;
        const map=tex(w,height,c=>{
          c.fillStyle=wide?'#e1e7e4':'#f6d23b';c.fillRect(0,0,w,height);
          c.fillStyle=ref(id);c.fillRect(0,0,height,height);
          c.fillStyle='white';c.textAlign='center';c.font='800 '+Math.round(height*.55)+'px sans-serif';
          c.fillText('T'+id,height/2,height*.71);
          c.textAlign='left';c.fillStyle='#122337';
          c.font='bold '+(wide?77:62)+'px sans-serif';
          c.fillText(wide?'羽田空港':'出口    第'+id+'ターミナル',height+26,height*.48,w-height-47);
          c.font='600 '+(wide?43:32)+'px sans-serif';
          c.fillText(wide?'HANEDA AIRPORT    Terminal '+id:'Exit     Terminal '+id,height+28,height*.8,w-height-48);
          c.fillStyle=ref(id);c.fillRect(0,height-10,w,10);
        });
        const geom=new T.PlaneGeometry(wide?7.62:3.03,wide?1.9:.71);
        plates.set(key,[geom,new T.MeshBasicMaterial({map,toneMapped:false})]);
      }
      const plane=new T.Mesh(...plates.get(key));
      plane.name='haneda-T'+id+'-'+kind;
      anchored(plane,s,x,h,282);plane.rotation.y+=side;
    }
    const mid=domestic?6.7:2.1;
    for(let s=st.pos-132;s<=st.pos+24;s+=8){
      const id=domestic?(s<anchor?1:2):3;
      for(const side of [-1,1]){
        const x=domestic?mid+side*3.34:mid+side*7.64;
        const axis=domestic?mid+side*2.04:mid+side*8.34;
        piers.push({s,lat:axis,h:3.63,sx:.46,sy:4.28,sz:.46,c:0xdee0d9});
        for(const [h,height,r,c] of [[1.84,.32,.49,0x697174],[4.39,.14,.465,color(id)],[5.46,.43,.53,0xa3a8a7]]){
          piers.push({s,lat:axis,h,sx:r,sy:height,sz:r,c});
        }
        shade.push({s,lat:axis,h:PT+.019,sx:3.86,sz:3.86,c:0x07172a});
        pools.push({s:s+3.82,lat:x,h:PT+.025,sx:3.81,sz:10,c:id===3?0xd6e9ff:0xffe4c2});
        box(s,x,5.32,.46,.22,8.01,0x626b75);
        lamp(s,x,5.19,.29,.051,7.97,0xfff9df);
        if((s-st.pos+132)%32===0){
          const yaw=domestic?side*Math.PI/2:-side*Math.PI/2;
          const postX=domestic?mid+side*2.36:axis-side*.46,at=s+3.75;
          box(at,postX,4.38,.14,.83,3.18,0x202730);
          plate(id,'exit',at,postX+(domestic?side:-side)*.078,4.38,yaw);
          for(const dz of [-.95,.95])box(at+dz,postX,5.17,.055,.84,.055,0x344047);
        }
        const outer=side<0?-9.55:17.55;
        box(s,outer,3.45,.15,6.7,8.05,domestic?0x96a0a4:0xe1e1dc);
        for(let j=0;j<4;j++)box(s+j*2-3,outer-side*.085,3.47,.025,6.58,.032,0x5c6769);
        box(s,outer-side*.1,2.08,.072,.27,8.05,color(id));
        if((s-st.pos+132)%24===0){
          box(s,outer-side*.116,3.5,.18,2.05,7.77,0x353f4e);
          plate(id,'wall',s,outer-side*.22,3.5,-side*Math.PI/2);
        }
      }
      if(domestic){
        box(s,-6.63,.03,6.13,.4,8.13,0x6e797f);
        box(s,-9.03,.62,1.12,.87,8.14,0x8d989d);
        for(const h of [1.13,1.46])box(s,-9.26,h,.23,.1,8.17,0x28394b);
        box(s,mid,5.75,9.42,.47,8.1,0xb9c4c7);
        for(const dx of [-4.47,4.47])lamp(s,mid+dx,5.47,.22,.11,7.88,0xedfaff);
      }else{
        for(const side of [-1,1]){
          box(s,mid+side*7.76,5.79,7.42,.47,8.09,0xabb5b6);
          lamp(s,mid+side*4.38,5.49,.19,.08,7.9,0xedfaff);
        }
      }
      for(let j=0;j<4;j++)box(s-3+j*2,mid,6.79,domestic?23:21,.14,.094,0xa8acb1);
    }
    const cols=new T.CylinderGeometry(1,1,1,16);
    batch(cols,new T.MeshStandardMaterial({roughness:.55,metalness:.17}),piers,282);
    spill(pools,.25);
    spill(shade,.44,true);
  }
  return {bounce,light,terminal};
}

// Takanawa Gateway, seen from across the parallel conventional lines. The
// folded eaves, not an opaque block, form the silhouette against the skyline.
function takanawa({T,anchored,framework,lightAtNight,tex}){
  const g=new T.Group(),frame=framework(g),pier=kit(T,g),lit=kit(T,g),glazing=kit(T,g),interior=kit(T,g);
  g.name='takanawa-gateway';
  anchored(g,5800,64,-2.3,880);
  const white=0xe7e7de,wood=0xc3a177,grey=0x919c9d;
  const sheet=[];
  const face=(a,b,c)=>sheet.push(...a,...b,...c);
  for(let j=-4;j<4;j++){
    const z=j*20;
    for(const side of [-1,1]){
      const x=side*23.5,a=[x,18,z],b=[x,23,z+10],c=[x,18,z+20];
      const l=[0,24,z],m=[0,25.5,z+10],r=[0,24,z+20];
      face(a,b,l);face(b,m,l);face(b,c,r);face(b,r,m);
      for(const [p,q] of [[a,b],[b,c],[a,l],[b,m],[b,l],[b,r]])frame.beam(p,q,.35,white);
      frame.beam([side*14,16,z+10],b,.52,wood);
      frame.beam([side*14,16,z+10],m,.48,white);
      for(const dz of [0,20])frame.beam([side*14,14.2,z+10],[side*19,19,z+dz],.39,white);
      pier.slab(side*14,8,z+10,.79,16,.86,white);
      // The glass runs behind the deep overhang. Stagger its rails and the
      // public gallery to preserve parallax when travelling alongside it.
      for(let k=0;k<5;k++){
        glazing.slab(side*19,13.31,z+2+k*4,.067,9.52,3.98,k%3?0x467986:0x51808c);
        pier.slab(side*19.16,13.31,z+4*k,.18,9.52,.13,0xa5aaa7);
        interior.slab(side*17,9.23,z+4*k,.12,1.43,.11,0x68848a);
      }
      for(const h of [8.73,10,14.8,18])pier.slab(side*19.18,h,z+10,.27,.19,20,grey);
      interior.slab(side*17,9.91,z+10,.17,.12,20,0xb1a490);
      lit.slab(side*16,15.15,z+10,.17,.13,18.8,0xfef8e5);
    }
    frame.beam([0,25.5,z+10],[0,24,z+20],.4,white);
    frame.beam([0,24,z],[0,25.5,z+10],.4,white);
  }
  for(const z of [-80,80]){
    for(const side of [-1,1])frame.beam([side*23.5,18,z],[0,24,z],.41,white);
    for(let j=-9;j<=9;j++){
      const h=14.63-Math.abs(j)*.52;
      glazing.slab(j*2,8.55+h/2,z,1.98,h,.1,0x668b99);
      pier.slab(j*2+1,8.55+h/2,z+.1,.11,h,.18,grey);
    }
    for(const y of [8.8,13,17.4])pier.slab(0,y,z,38,.18,.34,grey);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(sheet,3));
  geometry.computeVertexNormals();
  const roof=new T.Mesh(geometry,lightAtNight(new T.MeshLambertMaterial({
    color:0xfff9ed,side:T.DoubleSide}),0x75644d));
  roof.name='takanawa-folds';roof.castShadow=true;g.add(roof);
  lightAtNight(frame.finish(),0x473827);
  pier.slab(0,8,0,39,1.08,164,0xb6b5ac);
  pier.slab(0,7.4,0,39.6,.41,164.5,0x777979);
  for(const side of [-1,1]){
    const x=side*9.7;
    pier.slab(x,-2.2,0,10.8,7.2,222,0x555e62);
    interior.slab(x,1.45,0,11.38,.23,222,0xdad6c7);
    interior.slab(x,6.29,0,11.9,.27,223,0x8d9395);
    for(const z of [-69,-20,20,69]){
      pier.slab(x,3.83,z,4.5,4.61,13,0x62717b);
      interior.slab(x,3.15,z,4.57,2.66,9.5,0x99abb0);
      lit.slab(x,4.7,z,4.63,.28,11.01,0xfefafa);
    }
    for(let z=-105;z<110;z+=10){
      for(const d of [-1,1]){
        interior.slab(x+d*3.4,3.83,z,.37,4.75,.37,0xe7e9e2);
        interior.slab(x+d*5.23,2.01,z,.15,.92,10,0x82979a);
        interior.slab(x+d*5.3,2.1,z,.24,1.06,6,0xd2d9d9);
        pier.slab(x+d*5.3,2.57,z,.29,.19,6,side<0?0x2dabc2:0x94c644);
        lit.slab(x+d*5.71,6.02,z,.18,.18,9.86,0xf6f6e2);
      }
    }
    for(const dz of [-1,1]){
      pier.slab(x,4.77,88*dz,3.8,.7,16.74,0xaab4b8,0,dz*.438);
      for(const d of [-1,1])pier.slab(x+d*1.91,5.46,88*dz,.22,.99,16.73,0x739299,0,dz*.438);
    }
  }
  // A shallow service block behind the gallery. Its light is visible through
  // the tinted panes, but the backing wall still picks up the time of day.
  pier.slab(4,12,0,11,7,108,0x829290);
  for(let z=-50;z<=50;z+=5)lit.slab(-1.56,11,z,.12,3.64,4.1,z%4?0x698188:0x54616c);
  pier.done().castShadow=true;
  lightAtNight(interior.done().material,0x52595c);
  lightAtNight(glazing.done(new T.MeshPhongMaterial({transparent:true,opacity:.55,depthWrite:false,
    specular:0x9eafbd,shininess:30})).material,0x153144);
  lightAtNight(lit.done().material,0xf5ce96);
  const board=tex(768,128,c=>{
    c.fillStyle='#f6f5ed';c.fillRect(0,0,768,128);
    c.fillStyle='#242f37';c.textAlign='center';c.font='bold 74px sans-serif';c.fillText('高輪ゲートウェイ',384,86);
    c.fillStyle='#178d59';c.fillRect(0,106,768,22);
  });
  const mat=new T.MeshBasicMaterial({map:board}),plane=new T.PlaneGeometry(6.3,1.05);
  for(const z of [-80,0,80]){
    const sign=new T.Mesh(plane,mat);sign.position.set(-14.96,4.87,z);sign.rotation.y=-Math.PI/2;
    g.add(sign);
  }
}

// A short open-air gap between Ōtorii and the next descent. Both station
// bridges clear the catenary supports, including on the opposing track.
function anamori({T,anchored,lightAtNight,tex,facades,box,batch}){
  // Two rows of houses flank the uncovered section of line. Keep the roofs
  // level while the track emerges from the cut. No lots under the expressway.
  const homes=[];
  for(const side of [-1,1])for(const row of [0,1]){
    for(let s=2269;s<2675;s+=14){
      if(Math.abs(s-2386)<24||Math.abs(s-2632)<21)continue;
      const x=side*(row?33:side<0?16:21);
      const h=(row?10.2:6.5)+Math.floor(4*rnd(s+x))*2.95;
      const w=row?11.6:8.9,d=9+3.84*rnd(s-x),y=-12-elevAt(s);
      homes.push({s,lat:x,h:y+h*.5,sx:w,sy:h,sz:d,c:[0xcccac4,0xcebfb1,0xc3c9cf][Math.floor(rnd(s+x+7)*3)]});
      box(s,x,y+h+.11,w+.28,.24,d+.29,0x666f71);
      box(s+2,x,y+h+.65,2.95,1.08,4.04,0x898f8d);
      if(!row&&h>10){
        const lat=x-side*(w/2+.42);
        for(let floor=3;floor<h;floor+=3){
          box(s,lat,y+floor,1.19,.18,d-.41,0xccc7ba);
          box(s,lat-side*.49,y+floor+.56,.13,.96,d-.46,0xa3a29b);
        }
      }
    }
  }
  batch(new T.BoxGeometry(),facades[0],homes,405);
  const highway=new T.Group(),road=kit(T,highway);
  highway.name='anamori-yokohane';anchored(highway,2386,2.1,0,495);
  for(const x of [-88,-57,-23,23,57,88]){
    road.slab(x,4,0,3.16,11,4.87,0x9e9e94);
    road.slab(x,9.61,0,3.34,1.4,21.93,0xb0ada4);
    for(const d of [-1,1])road.slab(x,8.39,d*5,3,1.02,9.2,0x999a91,0,-d*.4);
  }
  for(const z of [-9,-5,-1,1,5,9]){
    road.slab(0,11.43,z,204,2.37,.24,0x864436);
    for(const y of [10.31,12.58])road.slab(0,y,z,204,.16,.85,0x63372c);
    for(let x=-100;x<=100;x+=5)road.slab(x,11.43,z,.13,2.26,.63,0x9c4f3d);
  }
  road.slab(0,12.87,0,204,.57,21.75,0xa4a7a0);
  for(const d of [-1,1]){
    road.slab(0,14.5,d*10.76,204,2.98,.14,0xc5ccca);
    for(let x=-101;x<=101;x+=3)road.slab(x,14.56,d*10.76,.12,3.14,.27,0x8b999e);
    for(let y=13;y<=16;y+=.5)road.slab(0,y,d*10.76,204,.05,.21,0x939da0);
  }
  road.done().castShadow=true;

  const g=new T.Group(),shell=kit(T,g),glass=kit(T,g),lights=kit(T,g);
  g.name='anamori-inari-crossing';anchored(g,2632,2.1,0,450);
  const white=0xd8d8cd,steel=0x59636b,red=0x8a3e32,amber=0xefac1c;
  // The old station room straddles the narrow street. Its lower girders
  // are exposed below the later pedestrian passages on the platform side.
  for(const [z,depth,w] of [[38,4,24],[26,3.4,26],[4,17.6,34]]){
    shell.slab(0,10.71,z,w,3.64,depth,white);
    shell.slab(0,12.62,z,w+.38,.24,depth+.55,0xa1aaa8);
    shell.slab(0,8.87,z,w,.45,depth,0x616464);
    for(const d of [-1,1]){
      const face=z+d*depth*.5;
      shell.slab(0,8.57,face,w,.45,.28,z===4?red:steel);
      shell.slab(0,9.97,face,w,.08,.25,0x919792);
      for(let x=-w*.5+1.51;x<w*.5-1;x+=2.71){
        glass.slab(x,10.84,face,2.35,1.45,.1,0x40606b);
        shell.slab(x,10.84,face,.069,1.48,.15,0x9fa8a7);
      }
      const x=d*(w*.5-1.75);
      // Carry the station on the platform side, behind the green shoulders.
      shell.slab(x,4,z===4?8:z,1.26,9.47,z===4?4:depth,0xa9aaa2);
      lights.slab(d*5.39,8.51,z,.21,.067,depth*.75,0xf4f0dd);
    }
    for(let x=-9;x<=9;x+=3)shell.slab(x,8.54,z,.19,.34,depth,z===4?red:steel);
  }
  for(const d of [-1,1]){
    // Enclosed stairs descend back along the platforms, behind the canopy.
    shell.slab(d*11.25,6.23,46.2,3.1,4.84,19.8,white,0,.43);
    shell.slab(d*11.25,8.71,46.2,3.38,.26,19.8,steel,0,.43);
    shell.slab(d*11.25,2.06,53.5,3.04,4.53,2.86,0x999d93);
    shell.slab(d*12.03,6.3,26,3.03,12.93,4.94,0x909a9c);
    shell.slab(d*10.49,6.4,26,.12,10.53,3.86,0x435767);
    for(let n=0;n<8;n++)shell.slab(d*10.41,2+n*1.32,26,.12,.12,4.16,0x98a4a4);
  }
  // Closed barriers, street shoulders and rubber infill. Leave a channel for
  // each running rail. Ground outside the crossing is slightly below the track.
  for(const [x,w] of [[0,2.49],[-49,92.02],[23,40.02],[-2.1,1.18],[2.1,1.18]]){
    shell.slab(x,.115,0,w,.75,8.57,0x494f51);
    for(const d of [-1,1]){
      shell.slab(x,.494,d*3.36,w,.014,1.59,0x346c5c);
      shell.slab(x,.506,d*2.52,w,.014,.16,0xe0e1d7);
    }
  }
  for(const d of [-1,1]){
    const x=d*6.85;
    shell.slab(x,.511,0,.36,.02,8.31,0xdadbcf);
    for(let n=0;n<12;n++)shell.slab(x,.71+.32*n,d*4,.17,.32,.17,n%2?0x262a2a:amber);
    for(const side of [-1,1]){
      shell.slab(x,4.27,d*4,.1,.15,1.66,amber,0,side*.74);
      shell.slab(x-d*.065,4.27,d*4,.07,.15,.45,0x202427,0,side*.74);
      shell.slab(x,3.35,d*4+.29*side,.44,.46,.51,0x202126);
      shell.slab(x,3.59,d*4+.29*side,.72,.062,.54,0x14171a);
    }

    shell.slab(x,.98,d*4,.5,.88,.46,0x50545a);
    for(let n=0;n<20;n++)shell.slab(x,1.27,d*(3.8-n*.4),.097,.098,.402,n%2?0x171d24:amber);
    for(const side of [-1,1]){
      shell.slab(x,.97,side*4.7,.21,1.31,.23,amber);
      shell.slab(x+d*1.85,1.57,side*4.7,3.88,.11,.14,amber);
    }
  }
  // The small vermilion gate belongs on the north side of the shopping alley.
  // It is distinct from the old airport torii across the river.
  for(const dz of [-1,1]){
    shell.slab(-21,2.8,dz*2.38,.43,4.9,.44,0xc43b20,0,-dz*.048);
    shell.slab(-21,.89,dz*2.46,.56,.91,.56,0x4c4c4a);
    shell.slab(-21,5.58,dz*3.38,.73,.19,1.82,0x342e2a,0,-dz*.11);
  }
  shell.slab(-21,5.25,0,.56,.42,8.02,0xb5371d);
  shell.slab(-21,4.25,0,.35,.32,6.74,0xb5371d);
  shell.slab(-21,5.49,0,.71,.2,5.16,0x342e2a);
  shell.slab(-21,4.68,0,.51,.79,.56,0xb5371d);
  for(const d of [-1,1]){
    shell.slab(-16.9,4.49,d*4.17,.21,8.3,.21,steel);
    shell.slab(-16.9,8.23,d*3.67,.16,.19,1.17,steel);
    lights.slab(-16.9,8.08,d*3.17,.33,.18,.48,0xe7ddba);
    for(let k=0;k<4;k++)shell.slab(-27.52,7.23+.19*k,d*4.16,21.3,.043,.043,0x263439);
  }
  shoppingStreet({T,g,tex,lightAtNight,shell,lights,facades});
  const structure=shell.done();
  structure.castShadow=true;
  lightAtNight(structure.material,0x251d1b);
  lightAtNight(glass.done().material,0x634e32);
  lightAtNight(lights.done().material,0xdfcb9e);
  // Back-to-back lenses light the approach from either side of the street.
  // Use simulation time so a paused train never leaves the lamps flickering.
  const lamps=[-1,1].map(side=>{
    const material=new T.MeshBasicMaterial({color:0x531314,toneMapped:false});
    const lens=new T.InstancedMesh(new T.CylinderGeometry(.184,.184,.472,20),material,2);
    lens.name='anamori-crossing-lens';
    for(const d of [-1,1])lens.setMatrixAt(d<0?0:1,new T.Matrix4()
      .makeRotationZ(Math.PI*.5).setPosition(d*6.85,3.35,d*4+.29*side));
    g.add(lens);
    return material;
  });
  return t=>{
    const phase=Math.floor(t*2)%2;
    lamps[phase].color.setHex(0xff2417);
    lamps[1-phase].color.setHex(0x570d0b);
  };
}

// The storefronts and projecting signs share a single atlas. Very close to
// the crossing, the corners, awnings and shop bays also need actual depth.
function shoppingStreet({T,g,tex,lightAtNight,shell,lights,facades}){
  const surfaces=kit(T,g),warm=kit(T,g),pos=[],uv=[],indices=[];
  // Cover the approach, stopping short of the actual rails. The texture
  // repeats once per lamp pair, with a separate mask for warm reflected light.
  const asphalt=tex(768,512,c=>{
    c.fillStyle='#44494c';c.fillRect(0,0,768,512);
    for(const y of [0,411]){
      c.fillStyle='#327261';c.fillRect(0,y,768,101);
      c.fillStyle='#e4e2d5';c.fillRect(0,y?402:101,768,9);
    }
    for(const y of [6,486]){
      c.fillStyle='#172932';c.fillRect(311,y,60,20);
      c.fillStyle='#8c9b96';for(let x=312;x<371;x+=6)c.fillRect(x,y,2,20);
    }
    for(const r of [24,19,12]){
      c.strokeStyle='#252d2d';c.lineWidth=3;c.beginPath();c.arc(187,215,r,0,Math.PI*2);c.stroke();
    }
    for(let k=0;k<24000;k++){
      c.fillStyle=k%2?'#252e3844':'#d1dbd42c';
      c.fillRect(rnd(k+613)*768,rnd(k+334)*512,2,1.5);
    }
  },true);
  const pools=tex(256,256,c=>{
    c.fillStyle='#0b1018';c.fillRect(0,0,256,256);
    for(const y of [12,244]){
      const wash=c.createRadialGradient(128,y,0,128,y,118);
      wash.addColorStop(0,'#7b694b');wash.addColorStop(.4,'#52534c');wash.addColorStop(1,'#181c2000');
      c.fillStyle=wash;c.fillRect(0,0,256,256);
    }
  },true);
  asphalt.repeat.x=pools.repeat.x=7;
  const paving=new T.Mesh(new T.PlaneGeometry(84,8.36),lightAtNight(new T.MeshLambertMaterial({
    map:asphalt,emissiveMap:pools}),0xffe8ce));
  paving.rotation.x=-Math.PI/2;paving.position.set(-50,.524,0);paving.receiveShadow=true;g.add(paving);
  shell.slab(-95,.15,0,8,.78,44,0x44494c);
  for(let j=-4;j<=4;j++)shell.slab(-89,.55,j*.86,2.21,.024,.45,0xe9ebde);
  for(const d of [-1,1]){
    shell.slab(-17,.16,d*8.7,5.5,.64,8.77,0x7c7b78);
    for(let n=0;n<3;n++)shell.slab(-14.02+n*.44,.1-n*.08,d*8.7,.45,.46-n*.16,8.77,0x8e8982);
  }
  const signs=['手打ちそば','和菓子','喫 茶','青果店','らーめん','花 屋'];
  const ink=['#243754','#932f2d','#456342','#435e58','#993530','#253d51'];
  const atlas=tex(1024,1024,c=>{
    const rect=(paint,x,y,w,h)=>{c.fillStyle=paint;c.fillRect(x,y,w,h);};
    rect('#1d2f36',0,0,1024,1024);
    for(let i=0;i<6;i++){
      const x=i%2*512,y=100*Math.floor(i/2);
      rect('#e2d8bd',x,y,512,100);
      rect(ink[i],x+6,y+6,500,88);
      rect('#f1db99',x+24,y+23,11,54);
      c.font='bold 66px "Hiragino Sans", sans-serif';c.fillStyle='#fff7df';c.textAlign='center';
      c.fillText(signs[i],x+256,y+74,390);
    }
    // Sliding glass doors, small posters, fabric shade and lit shelves.
    for(let k=0;k<3;k++){
      const x=k*256;
      const tint=c.createLinearGradient(0,300,0,660);
      tint.addColorStop(0,'#132736');tint.addColorStop(.48,'#627986');tint.addColorStop(1,'#273238');
      rect(tint,x,300,256,360);
      for(let i=0;i<4;i++){
        const y=430+i*50;
        for(let j=0;j<13;j++){
          const n=k*500+i*13+j;
          rect(['#efaa66','#75816a','#bbc4bb','#b85a36','#728891'][Math.floor(rnd(n)*5)],
            x+8+j*19,y-rnd(n+10)*19,13,23+rnd(n+10)*19);
        }
        rect('#293638',x,y+23,256,7);
        rect('#c5af87',x,y+21,256,2);
      }
      rect('#25415880',x,330,256,330);
      rect('#dfb97b',x+8,315,240,7);
      rect('#131f28',x+122,300,9,360);
      rect('#a7b5b8',x+124,300,2,360);
      rect('#ece5c5',x+20+k*32,410,78,97);
      rect(ink[k],x+26+k*32,417,66,32);
      for(let j=0;j<4;j++)rect('#666455',x+28+k*32,464+j*7,55,3);
    }
    // A generic drinks machine with coin slot, bottle rows and collection flap.
    rect('#ebede8',768,300,256,460);
    rect('#24374a',779,312,234,247);
    for(let i=0;i<3;i++){
      const y=316+i*81;
      rect('#ade1f3',783,y,224,59);
      for(let j=0;j<10;j++){
        const x=787+22*j;
        rect('#dde1e0',x+4,y+5,9,12);
        rect(['#ea4133','#007eb2','#f3d343','#467447','#e6e9db'][(i*4+j)%5],x,y+15,17,37);
        rect('#e9f5f3',x,y+26,16,5);
        rect('#2381ae',x,y+63,16,8);
      }
    }
    rect('#303845',947,566,65,82);rect('#85c986',955,573,50,19);
    rect('#232834',791,651,215,56);rect('#acb8ba',799,656,202,8);
    rect('#286590',769,722,254,38);
  });
  function panel(x,y,z,yaw,w,h,u,v,du,dv){
    const i=pos.length/3,dx=Math.cos(yaw)*w/2,dz=-Math.sin(yaw)*w/2;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x+a*dx,y+b*h*.5,z+a*dz);
      uv.push((u+(a>0?du-2:2))/1024,1-(v+(b>0?2:dv-2))/1024);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(const side of [-1,1])for(let n=0;n<8;n++){
    const x=-21.46-n*8.82,z=side*9.1,h=9.9+Math.round(3*rnd(772+n*11+side))*2.91;
    const k=(n+(side>0?2:0))%6,trim=[0x284771,0x812a2a,0x376444,0x374d43,0x883723,0x1c3950][k];
    surfaces.slab(x,(3.4+h)*.5,z,8.49,h-3.4,8.47,n%2?0xf0d7bf:0xc3d7e0);
    shell.slab(x,1.72,z,8.49,3.45,8.47,0x887d71);
    for(const y of [3.5,h])shell.slab(x,y,z,8.7,.23,8.77,0x6d7376);
    shell.slab(x+1,h+.64,z,3.2,1.15,3.2,0x8d9092);
    if(n>4)continue;
    const yaw=side<0?0:Math.PI;
    shell.slab(x,3.32,side*4.48,8.59,.44,1.51,trim,0,-side*.18);
    for(let j=-2;j<=2;j++){
      const dx=j*1.6;
      panel(x+dx,1.75,side*4.76,yaw,1.54,2.47,256*((k+j+3)%3),300,256,360);
      shell.slab(x+dx+.78,1.76,side*4.76,.08,2.64,.25,0x504435);
      lights.slab(x+dx,3,side*4.11,1.44,.056,.12,0xffe8ad);
    }
    panel(x,3.2,side*3.66,yaw,4.22,.76,k%2*512,Math.floor(k/2)*100,512,100);
    // Projecting lightboxes are readable when looking down the narrow lane.
    shell.slab(x+3.16,5.33,side*4.06,.26,.59,1.77,trim);
    panel(x+3.3,5.33,side*4.06,Math.PI/2,1.76,.53,k%2*512,Math.floor(k/2)*100,512,100);
    if(!n){
      panel(x+4.27,1.76,z,Math.PI/2,7.73,2.45,0,300,768,360);
      shell.slab(x+4.67,3.28,z,1.39,.42,8.6,trim,0,0,-.18);
      panel(x+5.4,3.16,z-side*1.19,Math.PI/2,4.39,.94,k%2*512,Math.floor(k/2)*100,512,100);
      for(let j=-3;j<=3;j++)shell.slab(x+4.31,1.75,z+j*1.24,.17,2.51,.094,0x655044);
      for(let j=0;j<2;j++){
        const dz=side*(6.03+j*1.32);
        shell.slab(-16.59,1.43,dz,1.05,1.96,1.26,j?0xe1e7ea:0xa72b31);
        panel(-16.03,1.43,dz,Math.PI/2,1.21,1.94,768,300,256,460);
      }
    }
    shell.slab(x+4.14,4.94,side*4.75,.13,9.89,.14,0xa4a098);
    // Physical sills reveal depth as the train sweeps past the corner.
    for(let y=3.8;y<h-1;y+=(h-3.4)/Math.round((h-3.4)/3.3)){
      shell.slab(x,y,side*4.82,8.53,.124,.48,0x9e9991);
      if(!n)shell.slab(x+4.22,y,z,.41,.15,8.44,0xb5b3a7);
    }
  }
  surfaces.done(facades[0]);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const material=new T.MeshLambertMaterial({map:atlas,emissiveMap:atlas,emissive:0x919797});
  const storefronts=new T.Mesh(geo,material);storefronts.name='anamori-shotengai';g.add(storefronts);
  for(let n=0;n<7;n++)for(const d of [-1,1]){
    const x=-14-n*12;
    warm.slab(x,3.22,d*3.89,.12,5.53,.12,0x7d4e31);
    warm.slab(x,5.81,d*3.58,.18,.17,.83,0x7d4e31);
    lights.slab(x,5.58,d*3.25,.33,.41,.29,0xffd392);
    shell.slab(x,.518,d*4,.56,.043,.27,0x32383a);
    shell.slab(x,.53,d*4.23,11.98,.1,.18,0x929593);
  }
  lightAtNight(warm.done().material,0x413329);
}
