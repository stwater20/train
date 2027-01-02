/* Taiwan wayside scenery. The working envelopes and warning phases are
   adapted to game distances, not a specification for real equipment.
   Photo references (no source images or textures are distributed):
   https://commons.wikimedia.org/wiki/File:TRA_level_crossing_signals_in_Zhongli_Station_20160430_T1023.jpg
   https://commons.wikimedia.org/wiki/File:Level_Crossing_in_Taiwan_6.JPG
   https://blair-train.blogspot.com/2015/02/tra-train-highway-cross-gate.html */
export function traWayside({T,tex,glowTex,scene,ribbon,place,gauge,railTop}){
  const dark=0x23262a,rim=0x444649,iron=0x6c7677,zinc=0x9fa9a8,yellow=0xe4a720;
  const steel=new T.MeshStandardMaterial({roughness:.68,metalness:.2,vertexColors:true,side:T.DoubleSide});
  const cube=new T.BoxGeometry(),pipe=new T.CylinderGeometry(.5,.5,1,12);
  const visor=new T.CylinderGeometry(.5,.5,1,16,1,true,-Math.PI*.54,Math.PI*1.08);
  const hx=Math.PI/2;
  // Bake each fixed assembly once. Tubes are Y-up, visors face the road (+Z).
  function batch(name,build){
    const p=[],n=[],c=[],indices=[],v=new T.Vector3(),col=new T.Color(),mat=new T.Matrix4();
    const rotation=new T.Euler(0,0,0,'ZXY');
    function shape(mesh,x,y,z,w,h,d,paint,rx=0,rz=0){
      const first=p.length/3;
      mat.makeRotationFromEuler(rotation.set(rx,0,rz));
      col.setHex(paint);
      const {position,normal}=mesh.attributes;
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i);
        v.set(v.x*w,v.y*h,v.z*d).applyMatrix4(mat);
        p.push(x+v.x,y+v.y,z+v.z);
        v.fromBufferAttribute(normal,i).applyMatrix4(mat);
        n.push(v.x,v.y,v.z);c.push(col.r,col.g,col.b);
      }
      for(const i of mesh.index.array)indices.push(first+i);
    }
    const box=(...args)=>shape(cube,...args);
    const tube=(x,y,z,diam,len,tint,rx,rz)=>shape(pipe,x,y,z,diam,len,diam,tint,rx,rz);
    function hood(x,y,z,r){
      tube(x,y,z,r*2.08,.18,dark,hx);
      tube(x,y,z+.094,r*2,.036,rim,hx);
      tube(x,y,z+.118,r*1.81,.034,0x15191e,hx);
      // Cylinder +Z becomes -Y after rotation. Roll over to put the lip on top.
      shape(visor,x,y,z+.244,2*r,.26,2*r,0x171b20,hx,Math.PI);
    }
    build(box,tube,hood);
    const geo=new T.BufferGeometry();
    for(const [k,attr] of [['position',p],['normal',n],['color',c]])geo.setAttribute(k,new T.Float32BufferAttribute(attr,3));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo,steel);
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }

  // Perforated reflectors stay coloured at close range, with a separate low
  // intensity halo. A flat road lamp must not flash back along the tracks.
  const glass=tex(128,128,x=>{
    const g=x.createRadialGradient(57,51,4,64,64,63);
    g.addColorStop(0,'#fff');g.addColorStop(.77,'#eee');g.addColorStop(.97,'#888');g.addColorStop(1,'#333');
    x.fillStyle=g;x.fillRect(0,0,128,128);
    x.fillStyle='#120d0748';
    for(let y=0;y<130;y+=8)for(let i=0;i<132;i+=8)x.fillRect(i+y%16/2,y,4,3);
    x.fillStyle='#ffffff4a';x.beginPath();x.ellipse(45,32,24,7,-.35,0,2*Math.PI);x.fill();
  });
  const lensGeo=new T.CircleGeometry(.117,24),haloGeo=new T.PlaneGeometry(1.12,1.12);
  function lamp(group,x,y,z,col,road){
    const m=new T.Mesh(lensGeo,new T.MeshBasicMaterial({map:glass,color:dark,toneMapped:false}));
    m.position.set(x,y,z);group.add(m);
    const opts={map:glowTex,color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      opacity:road?.54:.38,toneMapped:false};
    const gl=road?new T.Mesh(haloGeo,new T.MeshBasicMaterial(opts)):new T.Sprite(new T.SpriteMaterial(opts));
    gl.position.set(x,y,z+.018);
    if(!road)gl.scale.set(1.84,1.84,1);
    group.add(gl);
    return {m,gl,col};
  }
  const levels=[['G',4.9,0x34ff9b],['Y',4.45,0xffce26],['R',4,0xff3725]];
  const mast=batch('tra-block-signal',(box,tube,hood)=>{
    box(0,.112,0,.56,.38,.62,0x878683);
    box(0,.34,0,.35,.085,.35,rim);
    tube(0,2.17,0,.169,3.62,zinc);
    for(const x of [-1,1]){
      for(const z of [-1,1])tube(x*.132,.387,z*.132,.04,.06,iron);
      box(x*.18,2.56,-.409,.04,4.74,.046,iron);
      for(const y of [.59,2.28,3.68,4.82])box(x*.144,y,-.265,.044,.047,.38,rim);
    }
    for(let i=0;i<14;i++)box(0,.46+.31*i,-.406,.37,.032,.036,zinc);
    for(const y of [.57,2.28,3.68])tube(0,y,0,.194,.072,iron);
    // Rounded backboard, bolted lamp bodies, inspection doors and individual hoods.
    box(0,4.45,0,.59,.92,.059,dark);
    for(const y of [3.99,4.91])tube(0,y,0,.59,.06,dark,hx);
    for(const [,y] of levels){
      box(0,y,-.114,.355,.384,.256,0x32363a);
      box(0,y,-.254,.282,.296,.042,rim);
      hood(0,y,.064,.158);
      for(const x of [-.246,.246])tube(x,y,.037,.023,.018,iron,hx);
    }
    box(0,3.42,.096,.423,.423,.048,rim);
    box(.105,1.98,-.045,.019,3.31,.02,dark);
  });
  const plateGeo=new T.PlaneGeometry(.384,.384);
  function signal(group,sig,numberMap){
    group.add(mast.clone());
    const plate=new T.Mesh(plateGeo,new T.MeshLambertMaterial({map:numberMap}));
    plate.position.set(0,3.42,.125);group.add(plate);
    for(const [key,y,col] of levels){
      const light=lamp(group,0,y,.203,col,false);
      sig.lamps[key]=light;sig.glows[key]=light.gl;
    }
  }

  // Local +X extends over the roadway, -Z faces the approaching motorist.
  const post=batch('tra-crossing-head',(box,tube)=>{
    const x=-.82;
    box(-.36,-.6,0,1.68,1.22,1.14,0x797871);
    box(-.36,.027,0,1.63,.074,1.11,0xa4a297);
    box(x,.11,0,.34,.12,.34,dark);
    tube(x,.26,0,.21,.26,rim);
    for(let i=0;i<10;i++)tube(x,.425+.365*i,0,.139,.366,i%2?yellow:dark);
    tube(x,3.94,0,.167,.061,rim);
    for(const side of [-1,1]){
      // Alternating black and ochre sections on each crossbuck blade.
      for(let i=-2;i<=2;i++){
        const a=side*.697;
        box(x+i*.288*Math.cos(a),3.33+i*.288*Math.sin(a),-.103+side*.023,
          .29,.198,.039,i%2?dark:yellow,0,a);
      }
      const u=x+.374*side;
      tube(u,2.541,0,.043,.208,rim);
      tube(u,2.414,-.045,.321,.244,dark,hx);
      tube(u,2.414,-.169,.37,.044,0x16191d,hx);
      // Road-facing hoods are open underneath.
      shapeHood(u);
    }
    function shapeHood(u){
      tube(u,2.414,-.21,.269,.06,rim,hx);
      for(let i=-6;i<=6;i++){
        const a=i*.23;
        box(u+Math.sin(a)*.143,2.414+.143*Math.cos(a),-.339,.036,.014,.209,dark,0,-a);
      }
    }
    tube(x,2.636,0,.052,.82,rim,0,hx);
    box(x,3.33,-.167,.18,.173,.032,dark,0,.75);
    for(const side of [-1,1])tube(x+side*.058,3.33,-.188,.021,.032,zinc,hx);
    box(x,3.967,-.093,.22,.167,.25,rim);
    box(x,3.967,-.226,.18,.126,.024,dark);
    box(x,1.407,-.109,.365,.504,.173,dark);
    box(x,1.485,-.203,.296,.241,.035,0x353935);
    tube(x+.079,1.267,-.21,.112,.079,0xbb3027,hx);
    box(x-.071,1.267,-.21,.132,.065,.031,0xefcc63);
    for(let i=0;i<4;i++)box(x,1.444+i*.035,-.224,.236,.011,.01,0xbba45b);
    // Drive housing, mounting plate, black warning bands, hinge and gearbox.
    box(0,.133,0,.382,.115,.38,rim);
    for(let i=0;i<4;i++)box(0,.219+i*.126,0,.18,.127,.18,i%2?dark:yellow);
    box(0,.848,.046,.59,.579,.42,yellow);
    for(const y of [.688,.956])box(0,y,.046,.602,.101,.429,dark);
    box(0,1.144,.046,.55,.043,.427,0xb28629);
    tube(0,.984,-.215,.201,.232,rim,hx);
    tube(0,.984,-.345,.12,.057,zinc,hx);
    for(const z of [-.14,.14])for(const dx of [-.14,.14])tube(dx,.201,z,.038,.045,iron);
    for(const z of [-.49,.49]){
      for(const x of [-.366,-1.055])for(let j=0;j<6;j++)tube(x,.14+j*.167,z,.065,.17,j%2?dark:yellow);
      for(const y of [.44,1.017])tube(-.71,y,z,.058,.74,y===.44?dark:yellow,0,hx);
    }
  });
  const arm=batch('tra-crossing-boom',(box,tube)=>{
    box(-.183,0,0,.712,.155,.139,iron);
    box(-.406,0,0,.239,.24,.184,dark);
    for(let i=0;i<16;i++){
      const dia=i<7?.092:i<12?.078:.06;
      tube(.406+i*.503,0,0,dia,.504,i%2?dark:yellow,0,hx);
      if(!(i%2))tube(.573+i*.503,0,0,dia+.006,.05,0xffecab,0,hx);
    }
    for(const x of [.266,.42])tube(x,0,0,.112,.037,zinc,0,hx);
    tube(8.213,0,0,.07,.07,0xf2f2d9,0,hx);
  });
  function gate(crossing,lat,dir){
    const base=new T.Group(),pivot=new T.Group();
    const level=.06+(railTop-.015-.06)*(7-4.51)/4.2;
    place(base,crossing.c-dir*4.23,lat-1.01*dir,level,dir*hx);
    base.add(post.clone());
    pivot.position.set(0,.984,-.285);pivot.add(arm.clone());base.add(pivot);
    scene.add(base);crossing.gates.push(pivot);
    for(const side of [-1,1]){
      const light=lamp(base,-.82+side*.374,2.414,-.247,0xff3423,true);
      light.m.rotation.y=light.gl.rotation.y=Math.PI;
      light.gl.position.z=-.28;
      crossing.lamps.push(light);
    }
  }


  // One UV strip draped over both ramps and all running tracks. Retain the
  // rail tops and their shadows. Never paint tarmac through a flangeway.
  const decks=new Map();
  function surface(first,last){
    const span=last-first+14;
    const texel=tex(1024,512,(ctx,w,h)=>{
      ctx.scale(w/span,h/8);
      ctx.fillStyle='#666664';ctx.fillRect(0,0,span,8);
      for(let i=0;i<4;i++){
        const strip=ctx.createLinearGradient(0,i*2,0,i*2+2);
        strip.addColorStop(0,'#12181a00');strip.addColorStop(.45,'#12181a38');strip.addColorStop(1,'#12181a00');
        ctx.fillStyle=strip;ctx.fillRect(0,i*2,span,2);
      }
      // Ribbed rubber panels, expansion joints and hold-downs.
      const axes=[0];
      if(first<-1.6)axes.push(first);
      if(last>1.6)axes.push(last);
      for(const a of axes){
        const x=a-first+7;
        ctx.fillStyle='#494744';ctx.fillRect(x-1.06,0,2.12,8);
        for(let i=0;i<8;i++){
          ctx.fillStyle='#25282b';ctx.fillRect(x-1.06,i,2.12,.028);
          ctx.fillStyle='#797671';ctx.fillRect(x-1.06,i+.028,2.12,.009);
          for(let k=0;k<15;k++){
            ctx.fillStyle='#373736';ctx.fillRect(x-1.04,i+.062+k*.063,2.08,.019);
          }
          for(const dx of [-.91,-.337,.337,.91])for(const dy of [.12,.895]){
            ctx.fillStyle='#292a29';ctx.beginPath();ctx.arc(x+dx,i+dy,.043,0,Math.PI*2);ctx.fill();
            ctx.fillStyle='#858582';ctx.beginPath();ctx.arc(x+dx,i+dy,.022,0,Math.PI*2);ctx.fill();
          }
        }
      }
      ctx.strokeStyle='#dfaa4c';ctx.lineWidth=.102;
      ctx.strokeRect(.12,.14,span-.24,7.72);
      ctx.save();ctx.beginPath();ctx.rect(.12,.14,span-.24,7.72);ctx.clip();
      for(let k=-8;k<span+8;k+=3.17)for(const dir of [-1,1]){
        ctx.beginPath();ctx.moveTo(k,0);ctx.lineTo(k+8*dir,8);ctx.stroke();
      }
      ctx.restore();
      for(const a of axes)for(const side of [-1,1]){
        const x=a-first+7+side*gauge*.5;
        ctx.fillStyle='#17191c';ctx.fillRect(x-.083-side*.024,0,.166,8);
        ctx.fillStyle='#71685d';ctx.fillRect(x-.119*side,0,.018,8);
      }
      let seed=4711;
      const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      const flecks=['#dfd8c52a','#1b151736','#44413b40'];
      for(let i=0;i<20300;i++){
        ctx.fillStyle=flecks[i%3];
        ctx.fillRect(random()*span,random()*8,.011+random()*.043,.012+random()*.031);
      }
      ctx.fillStyle='#918a7e';ctx.fillRect(0,0,span,.05);ctx.fillRect(0,7.95,span,.05);
    });
    return new T.MeshStandardMaterial({map:texel,roughness:.86,metalness:.03});
  }
  function deck(c,first,last){
    const top=railTop-.015,span=last-first+14,id=[first.toFixed(2),last.toFixed(2)].join('/');
    if(!decks.has(id))decks.set(id,surface(first,last));
    const prof=[[first-7,.06],[first-2.8,top],[last+2.8,top],[last+7,.06],[last+7,-.54],[first-7,-.54]];
    const intervals=16;
    const mesh=ribbon(c-4,c+4,8/intervals,prof,decks.get(id),{closed:true,caps:true});
    const uv=mesh.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
      // Each face has two UVs per sample. End caps follow all six faces.
      const face=Math.floor(i/(2*(intervals+1)));
      if(face<3)uv.setXY(i,(prof[face+i%2][0]-first+7)/span,(uv.getY(i)-c+4)/8);
      else uv.setXY(i,.5,0);
    }
    mesh.name='tra-crossing-deck';
  }
  return {signal,gate,deck};
}

// Gameplay timing only. Start with the warning, then lower the arms. Forced
// seeks (film shots, practice starts and replay) must never put an open arm
// across a train. At low speed the arm finishes lowering even if we stop.
export function updateBarrier(X,time,front,length,lead,express){
  const dist=X.c-front,other=lead?X.c-lead.front:Infinity;
  const occupied=dist>-length-5&&dist<450;
  const prior=lead&&other>-lead.length-5&&other<450;
  const active=!!(express||occupied||prior);
  const approach=Math.min(occupied?dist:Infinity,prior?other:Infinity);
  const reset=X.tick===undefined||time<X.tick||Math.abs(front-X.lastFront)>35;
  if(reset||active!==X.active){
    X.started=time;X.from=reset?1.45:X.ang;
    if(reset)X.ang=1.45;
  }
  X.tick=time;X.lastFront=front;X.active=active;
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  if(active){
    const byTime=ease((time-X.started-1.45)/5.1);
    const byDist=ease((400-approach)/222);
    X.ang=express?0:Math.min(X.ang,X.from*(1-byTime),1.45*(1-byDist));
  }else X.ang=X.from+(1.45-X.from)*ease((time-X.started)/4.4);
  return active;
}
