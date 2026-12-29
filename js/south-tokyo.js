// The landmark groups are rigid in their own local frame. Trackside fittings
// and tunnel lighting use route chainage to follow curves and changes of grade.
export function reserved(s,x,near,depth){
  return x<0&&near<85&&Math.abs(s-790)<75+depth/2 ||
    x>0&&near<122&&Math.abs(s-465)<126+depth/2 ||
    near<132&&Math.abs(s-3275-x*.86)<25+depth/2;
}
export function buildSouth(api){
  if(HANEDA)return airport(api);
  yurakucho(api);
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
function airport({T,tex,box,lamp,batch,anchored}){
  const warm=new T.Color(0xffe4bb),cool=new T.Color(0xc0ddfc),platform=new T.Color(0xfbfcf6);
  const amber=new T.Color(0x302b2a),blue=new T.Color(0x1d2937),open=new T.Color(0x455066);
  const bounce=new T.Color(),floor=new T.Color(0x464c54),wall=new T.Color(0x9aa8b2);
  function light(s,sky,fog){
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
