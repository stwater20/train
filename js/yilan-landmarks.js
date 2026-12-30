'use strict';
// The signs, buildings and sight lines are scenery, not additional station stops.
// All local coordinates below are metres along the track, outwards, then up.
function touristLots({T,scene,tex,M}){
  const halfPi=Math.PI/2,near=new T.MeshLambertMaterial(),light=new T.MeshBasicMaterial({toneMapped:false});
  const batches=new Map(),up=new T.Vector3(0,1,0),axis=new T.Vector3(),part=new T.Object3D();

  // Share a local tangent across each lot. Sash bars, diagonal members and
  // roof edges remain coincident even where the train is rounding a bend.
  function lot(s,x,h=0){
    const f=fr(s),sign=x<0?-1:1,angle=-f.th,base=new T.Matrix4().makeRotationY(angle);
    base.setPosition(f.x+f.rx*x,f.y+h,f.z+f.rz*x);
    const point=(a,b,y)=>new T.Vector3(sign*b,y,-a).applyMatrix4(base);
    function emit(color,shape){
      const sector=Math.floor(s/720),key=shape+':'+sector;
      let group=batches.get(key);
      if(!group){group={shape,sector,items:[]};batches.set(key,group);}
      part.updateMatrix();
      group.items.push([new T.Matrix4().multiplyMatrices(base,part.matrix),color]);
    }
    function draw(a,b,y,len,w,z,color,shape='box',roll=0,pitch=0,yaw=0){
      part.position.set(sign*b,y,-a);
      part.scale.set(w,z,len);
      part.rotation.set(pitch,sign*yaw,sign*roll,'YXZ');
      emit(color,shape);
    }
    draw.point=point;
    draw.bar=([a,b,y],[c,d,z],r,color,shape='box',depth=r)=>{
      part.position.set(sign*(b+d)/2,(y+z)/2,-(a+c)/2);
      axis.set(sign*(d-b),z-y,a-c);
      part.scale.set(r,axis.length(),depth);
      part.quaternion.setFromUnitVectors(up,axis.normalize());
      emit(color,shape);
    };
    // Painted lettering faces the right way from either side of the train.
    draw.board=(a,b,y,w,h,label,bg='#253638',fg='#fff6db')=>{
      const map=tex(384,96,(ctx,W,H)=>{
        ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
        ctx.strokeStyle=fg;ctx.lineWidth=3;ctx.strokeRect(6,6,W-12,H-12);
        ctx.font='bold 64px sans-serif';ctx.fillStyle=fg;
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,W/2,H*.54,W-30);
      });
      const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x343434}));
      panel.position.copy(point(a,b,y));panel.rotation.y=angle-sign*halfPi;
      panel.receiveShadow=true;scene.add(panel);
    };
    return draw;
  }
  // One draw call per shape and sector. r149 tests geometry.boundingSphere
  // rather than instance bounds. Compute both once, including offshore lots.
  function flush(){
    const local=new T.Box3(),extents=new T.Box3(),color=new T.Color();
    for(const [key,{shape,sector,items}] of batches){
      const g=shape==='foliage'&&M?.canopy?M.canopy.clone():
        shape==='round'?new T.CylinderGeometry(.5,.5,1,12):
        shape==='taper'?new T.CylinderGeometry(.31,.5,1,10):
        shape==='rock'?new T.DodecahedronGeometry(.54):
        shape==='crown'?new T.IcosahedronGeometry(.58):new T.BoxGeometry();
      g.computeBoundingBox();extents.makeEmpty();
      const material=shape==='foliage'&&M?.leaves?M.leaves:shape==='light'?light:shape==='arch'?new T.MeshLambertMaterial():near;
      if(shape==='arch')material.onBeforeRender=()=>{
        material.emissive.setHex(ENV.key==='night'?0x9b5f1b:ENV.key==='dusk'?0x713f10:0);
      };
      const mesh=new T.InstancedMesh(g,material,items.length);
      items.forEach(([matrix,tint],i)=>{
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));
        extents.union(local.copy(g.boundingBox).applyMatrix4(matrix));
      });
      mesh.boundingSphere=extents.getBoundingSphere(new T.Sphere());
      if(!mesh.computeBoundingSphere)g.boundingSphere=mesh.boundingSphere;
      mesh.frustumCulled=true;
      mesh.receiveShadow=mesh.castShadow=shape!=='light'&&shape!=='foliage';
      // Apply the route's distance limit as well as frustum culling. In
      // open country, a forward view can otherwise draw several towns.
      if(VALLEY||isNorth||ROUTE.journey.id==='yilanPlain'||ROUTE.journey.id==='yilanLuodong'||ROUTE.journey.id==='yilanSuao'){
        const from=sector*720;
        R3x.yilanTiles.push([mesh,from,from+720]);
      }
      mesh.name='scenic-'+(ROUTE.journey?.id||ROUTE.key)+'-'+key;
      scene.add(mesh);
    }
  }

  return {lot,flush};
}

// TRA bridges inventory, Appendix 2, p. 139. Chainage and deck length.
// https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=139
const SIRUI_SPANS=[[4449,155],[5271,119]];

// Leave room for Nuannuan's riverfront, the Sijiaoting station forecourt
// and the two bridges between Sijiaoting and Ruifang.
function secondReserve(id,s,d){
  if(id!=='yilanWest')return false;
  return d<0&&(s>1085&&s<3015||s>3660&&s<3980)||
    SIRUI_SPANS.some(([a,l])=>s>a-45&&s<a+l+45);
}

function yilanWestGround({T,scene,M,ribbon,S0,S1,tex}){
  const rock=new T.MeshLambertMaterial({color:0x807962});
  const moss=new T.MeshLambertMaterial({color:0x556947});
  const asphalt=tex(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#5a6061';ctx.fillRect(0,0,w,h);
    for(let j=0;j<6500;j++){
      ctx.fillStyle=j%3?'#292f362c':'#dbcaa02d';
      ctx.fillRect(w*rnd(j+33),h*rnd(j*2),1+2*rnd(j),1.06);
    }
  },true);
  const road=new T.MeshLambertMaterial({map:asphalt});
  const lane=new T.MeshLambertMaterial({color:0xe7e0ce});
  const curb=new T.MeshLambertMaterial({color:0xb7ae94});
  const water=yilanRiverMaterial(T,tex);
  function surface(a,b,left=-330){
    ribbon(a,b,6,[[left,-.07],[0,-.07],[330,-.07]],M.ground,{u:1/160,v:1/160});
    for(const d of [-1,1])ribbon(a,b,4,d<0?[[Math.max(-11,left),.01],[-2.5,.01]]:[[2.5,.01],[11,.01]],M.grass,{u:.23,v:.23});
  }
  surface(S0,1100);surface(1100,3000,-10);
  let land=3000;
  for(const [a,l] of SIRUI_SPANS){
    const z=a+l;
    surface(land,a);
    ribbon(a,z,3,[[-5.5,.05],[9.67,.05],[9.67,-1.08],[8.3,-1.08],[7.96,-2.24],[-3.74,-2.24],[-4.14,-1.08],[-5.5,-1.08],[-5.5,.05]],M.concrete,{cast:true,caps:true});
    for(const d of [-5.1,9.32]){
      ribbon(a,z,4,[[d-.22,.1],[d-.22,.6],[d+.22,.6],[d+.22,.1]],curb);
      ribbon(a,z,4,[[d,1.12],[d,1.24]],M.mast);
    }
    ribbon(a,z,5,[[-330,-9],[0,-9],[330,-9]],water,{u:.055,v:.14});
    for(const [edge,dir] of [[a,1],[z,-1]]){
      const verts=[],colors=[],faces=[],tone=new T.Color();
      for(let k=-55;k<=55;k++)for(let j=0;j<=5;j++){
        const offset=j*(3.72+rnd(k+45)*1.86),f=fr(edge+dir*offset);
        const x=k*6,v=verts.length/3;
        verts.push(f.x+f.rx*x,f.y-.07-j*(2.02+.39*rnd(j+k*35)),f.z+f.rz*x);
        tone.setHex(j<2?0x52733b:0x777768).multiplyScalar(.7+.48*rnd(k+j*43));
        colors.push(tone.r,tone.g,tone.b);
        if(k>-55&&j)faces.push(v-1,v-7,v-6,v-1,v-6,v);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(faces);g.computeVertexNormals();
      const embankment=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
      embankment.receiveShadow=true;scene.add(embankment);
    }
    land=z;
  }
  surface(land,S1);
  // The roadway lies below the platform edge, with the Keelung River on
  // the other side. Avoid a flat water plane intersecting the climbing track.
  ribbon(1100,3000,4,[[-330,-.07],[-121,-.07],[-113,-1.2],[-106,-2],[-100,-5.6],[-94,-7.8]],moss);
  ribbon(1100,3000,4,[[-97,-7.7],[-90,-9],[-34,-9],[-31,-2],[-10,-2],[-10,.04]],rock);
  ribbon(1100,3000,4,[[-96,-7.45],[-33,-7.45]],water,{u:.08,v:.04});
  ribbon(1100,3000,4,[[-31,-1.59],[-14,-1.59]],road,{u:.14,v:.14});
  for(const [a,z] of [[1100,1392],[1400,3000]])
    ribbon(a,z,4,[[-14,-1.6],[-14,-1.38],[-10,-1.38]],curb);
  ribbon(1392,1400,1,[[-15,-1.58],[-10,.06]],road);
  ribbon(1395.87,1396.13,.26,[[-15,-1.56],[-10,.08]],M.yellow);
  for(const [a,z] of [[1100,1558],[1578,3000]]){
    for(const x of [-30.78,-26.3,-22.58,-22.38,-18.7,-14.3])
      ribbon(a,z,4,[[x,-1.57],[x+.12,-1.57]],x===-22.58||x===-22.38?curb:lane);
    ribbon(a,z,4,[[-32,-5],[-32,-1.42],[-30.9,-1.42],[-30.9,-1.61]],curb);
    ribbon(a,z,4,[[-31.52,-.61],[-31.42,-.61],[-31.42,-.54],[-31.52,-.54]],M.mast);
  }
}

function yilanLandmarks(api){
  switch(ROUTE.journey?.id){
    case 'yilanWest': return yilanKeelungRiver(api);
    case 'yilanHills':
    case 'yilanCoast': return yilanMountainAndCoast(api);
  }
}

function yilanKeelungRiver({batch,T,scene,tex,box,tree,shrub,ribbon}){
  const {lot,flush}=touristLots({T,scene,tex});
  const paper=0xede4c7,dark=0x263a41,shale=0x5d6965,black=0x262b2e,red=0xae3924,
    patina=0x487067,concrete=0xb4b3a6,light=0xffde99;
  const at=i=>STATIONS[i].pos;

  // A 75 × 20.3 m asymmetrical through-arch, with a single clear water span.
  // https://www.ancang.com/case-detail/0__31/
  function nuanjiang(){
    const b=lot(1568,-68.5,-1.59);
    const paint=0xf3bd41,edge=0xbc8023,rail=0xa3a99f,slab=0x9d9d90,street=0x54595a;
    b(0,0,-.72,20.3,75,1.24,slab);
    b(0,0,-.055,13.4,75,.12,street);
    for(const d of [-1,1]){
      b(0,d*36,-2.36,21,3,4.65,0x88877c);
      b(8.47*d,0,.07,3.38,75,.28,0xd8c9ab);
      b(10.16*d,0,-.56,.36,75,1.42,rail);
      b(.12*d,0,.023,.091,75,.019,0xead695);
      b(6.48*d,0,.026,.13,75,.022,paper);
      for(let j=-5;j<=5;j++)b(3.16*d,j*6,.03,.13,3,.02,paper);
      for(let j=0;j<27;j++)b(10*d,-36.4+j*2.8,.81,.093,.1,1.2,shale);
      for(const y of [.4,.64,.88,1.2,1.38])b(10*d,0,y,.058,75,.066,rail);
      b(7.06*d,0,.45,.69,75,.94,slab);
      b(7.06*d,0,.95,.81,75,.15,paper);
      // The two ribs spring just outside the kerbs. Vary along the span,
      // rather than skewing the arch in the plane of the train window.
      const rib=t=>[d*(7.16+1.81*Math.sin(Math.PI*t)),75*t-37.5,
        .83+Math.sin(t*Math.PI)*(19.9-10*t)];
      for(let i=0;i<36;i++){
        const a=rib(i/36),c=rib((i+1)/36);
        b.bar(a,c,1.14,paint,'arch',1.38);
        // A warm pinstripe on both flanks of the arch stays legible when
        // looking back through the window as the station lights come on.
        for(const side of [-.76,.76])b.bar([a[0]+side,a[1],a[2]],[c[0]+side,c[1],c[2]],.175,0xffca7a,'light');
        b.bar([a[0],a[1],a[2]-.58],[c[0],c[1],c[2]-.58],.88,edge,'box',.28);
        if(i>0&&i%2===0){
          b.bar([7.06*d,a[1],.94],a,.102,dark,'round');
          b(7.06*d,a[1],1.15,.39,.39,.61,edge);
          b(a[0],a[1],a[2]-.69,.36,.35,.39,0xffd571,'light');
        }
      }
      for(const i of [-1,1]){
        b(7.05*d,i*34.4,1.14,1.71,6.1,2.28,paint);
        b(7.05*d,i*34.4,.65,1.84,6.38,.46,slab);
      }
    }
    for(let i=-3;i<=3;i++){
      const x=i*1.81;
      b(x,-35,.03,.95,3,.04,paper);
    }
    for(let i=-1;i<=1;i++){
      const s=1568+i*27;
      const pole=lot(s,-13.68,-1.35);
      pole(0,0,3.25,.19,.21,6.5,dark,'taper');
      pole.bar([0,0,6.38],[0,1.96,7.07],.14,dark);
      pole(0,2.34,7,.36,1.1,.17,shale);
      pole(0,2.36,6.91,.31,.89,.1,light,'light');
    }
    // Sign boards at the bridgehead and the striped pedestrian approach.
    const gate=lot(1568,-30.66,-1.59);
    for(const d of [-1,1]){
      gate(d*11.8,0,2.34,.16,.16,4.66,shale,'round');
      gate(d*11.8,-.05,4.28,1.66,.21,.74,black);
      for(let i=-1;i<=1;i++)
        gate(d*11.8+i*.45,-.18,4.28,.35,.35,.12,i===-1?0xf14835:0x403b34,i===-1?'light':'box');
    }
    gate.board(-11.8,-.16,3.33,3.36,.92,'暖 江 橋','#1b604e');
    for(let k=0;k<12;k++)gate(9.85,1.65*k-17.83,.03,3.48,.75,.056,paper);
    for(const i of [-1,1]){
      const h=lot(1568+i*13,-22.35,-1.59);
      h(0,0,.042,.47,16,.025,paper);
    }
    const landing=lot(1543,-31.02),jade=0x457d6a;
    landing(0,0,-1.34,1.45,1.62,2.76,concrete);
    landing(0,1.06,-2.02,5.8,4.6,1.23,slab);
    landing(0,1.14,7.66,3.19,4.49,.43,jade);
    for(let j=0;j<26;j++){
      const a=1.68+j*.314;
      for(const d of [-1,1]){
        const v=d===1?0:26;
        landing(d*a,2.1,7.74-(v+j)*.181,.35,2.48,.19,slab);
        if(j%2===0)for(const x of [.94,3.26])
          landing(d*a,x,8.23-(v+j)*.181,.081,.095,1.11,jade);
      }
    }
    // Two flights return to a pocket beside the river. Support the lower
    // landing from the bank so no column sits in the live traffic lanes.
    landing(4.64,2.11,3.04,12.52,2.68,.31,jade);
    landing(-5.6,2.1,-1.72,9,2.68,.52,slab);
    for(const d of [-1,1]){
      landing(9.56*d,2.1,d>0?-2.2:-4.69,1.26,1.54,d>0?10.6:5.62,slab);
      for(const x of [.96,3.24]){
        const h=d===1?8.72:4.06;
        landing.bar([1.53*d,x,h],[9.72*d,x,h-4.68],.115,jade);
        landing.bar([1.53*d,x,h-1.18],[9.72*d,x,h-5.86],.22,jade);
      }
    }
    for(const d of [-1,1]){
      landing(0,2.1+d*1.21,4.08,3.67,.095,.12,jade);
      landing(0,2.1+d*1.21,3.53,3.67,.11,.68,concrete);
    }
    landing(-9.36,.71,-1.42,19.92,2,.21,concrete);
  }

  function streetTraffic(s,x,tint,bus=false){
    const b=lot(s,x,-1.58),len=bus?10.3:4.43;
    b(0,0,.77,len,2.01,.92,tint);
    b(.17,0,bus?1.88:1.38,len*(bus?.98:.66),1.82,bus?1.33:.74,0x283a42);
    b(.17,0,bus?2.61:1.76,len*(bus?1:.68),1.92,.16,bus?paper:tint);
    if(bus)b(0,0,.98,len+.06,2.06,.22,patina);
    for(const d of [-1,1]){
      b(d*len*.33,0,.43,.87,.87,2.18,black,'round',Math.PI/2);
      b(d*len*.33,0,.43,.43,.43,2.24,railGrey,'round',Math.PI/2);
      for(const m of [-1,1])b(d*len*.5,m*.66,.84,.13,.39,.21,d===Math.sign(x+22.4)?light:red,'light');
    }
    if(bus){
      for(let i=-4;i<=4;i++)b(i,0,1.87,.07,1.87,1.34,concrete);
      b(0,0,2.82,3.74,1.54,.33,concrete);
      b.board(0,-1.05,.63,3.04,.78,'基隆市公車','#1d6f62');
    }else b(0,0,1.39,.22,1.84,.73,tint);
  }
  const railGrey=0x919692;

  // A short view across the river towards the narrow blocks of Guogang Rd.
  // Each staggered building uses a single texture for its tiled facade.
  function riverHomes(){
    const faces=[['#baa999','#685240'],['#ccae91','#885643'],['#bebcae','#804835'],
      ['#a7aba4','#565e5c'],['#b3a384','#695547']].map(([tile,ledge],i)=>{
      const map=tex(384,512,(ctx,w,h)=>{
        const rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b);};
        rect(0,0,w,h,tile);
        for(let x=0;x<w;x+=6)rect(x,0,1,h,'#fff8df22');
        for(let y=0;y<h;y+=8)rect(0,y,w,1,'#15262425');
        for(let j=0;j<4;j++){
          const y=j*128;
          rect(0,y,w,13,ledge);
          rect(0,y+13,w,9,'#312f3154');
          for(let k=0;k<3;k++){
            const x=18+117*k;
            rect(x,y+26,104,84,'#ebdebe');
            rect(x+3,y+29,99,79,(k+j+i)%3?'#2c424b':'#566775');
            for(const p of [35,66])rect(x+p,y+30,2,79,'#c0c0ae');
            rect(x,y+45,103,3,'#c0c0ae');
            if((j+k+i)%5===0)rect(x+6,y+48,25,44,'#c1a476');
            if(k===1){
              rect(x-8,y+87,119,25,'#43392d');
              for(let p=0;p<8;p++)rect(x+14*p,y+86,3,28,'#918676');
            }
          }
          rect(0,y+111,w,12,ledge);
          for(let p=0;p<60;p++)rect(w*rnd(p+j*60),y+12,1+4*rnd(p+j),4+24*rnd(p+11),'#4a3f3318');
        }
      });
      const glow=tex(384,512,(c,w,h)=>{
        c.fillStyle='#000';c.fillRect(0,0,w,h);
        for(let j=0;j<4;j++)for(let k=0;k<3;k++){
          if(rnd(i*12+j*3+k+2)>.53)continue;
          const x=18+117*k,y=j*128;
          c.fillStyle=(j+k)%2?'#db9249':'#efce9c';
          for(let u=0;u<3;u++)for(let v=0;v<2;v++)c.fillRect(x+4+u*33,y+30+v*19,29,v?36:14);
        }
      });
      return new T.MeshLambertMaterial({map,emissiveMap:glow});
    });
    const panels=faces.map(()=>[]),palette=[0xac9a86,0xc8b298,0xabaca3,0x8a9387,0x95816d];
    for(let s=1286;s<2410;s+=21){
      if(Math.abs(s-1568)<42||Math.sin(s*.022)<-.22)continue;
      const x=-125-rnd(s+55)*7,b=lot(s,x),i=Math.floor(rnd(s)*faces.length);
      const h=13+rnd(s+2)*6,w=14+rnd(s+1)*5;
      b(0,0,h/2,w,8,h,palette[i]);
      b(0,0,h+.12,w+.5,8.9,.42,paper);
      b(2,.8,h+1.5,w*.57,5.4,2.85,palette[(i+2)%5]);
      b(2,.8,h+3.08,w*.62,6,.28,i%2?0x37656f:0xad5946);
      for(let k=1;k<=4;k++)b(0,-4.24,k*h*.25-.16,w,.67,.22,concrete);
      for(const p of [-1,1]){
        b(-5,.7+p*1.06,h+1.67,1.93,1.93,2.41,0xa5acac,'round');
        b(-5,.7+p*1.06,h+2.91,1.96,1.96,.22,railGrey,'round');
      }
      panels[i].push({s,lat:x+4.02,h:h/2,sx:.05,sy:h,sz:w});
    }
    const surface=new T.BoxGeometry();
    panels.forEach((rows,i)=>{
      if(!rows.length)return;
      const mat=faces[i];
      mat.onBeforeRender=()=>mat.emissive.setHex(ENV.key==='night'?0xffecce:ENV.key==='dusk'?0x9a8466:0);
      batch(surface,mat,rows,640);
    });
  }

  // Dulled ochre tile, a marble lintel, and the remains of the steam era.
  // https://www.gvm.com.tw/article/41381
  // https://tcmb.culture.tw/zh-tw/detail?id=258869&indexCode=Culture_Place
  function sijiaoting(){
    const s=at(2)-91,x=-19.3,b=lot(s,x);
    const yellow=0xd1aa61,trim=0x897249,wall=0xb2aa92;
    const wallTexture=tex(1024,256,(c,w,h)=>{
      c.fillStyle='#b39d6d';c.fillRect(0,0,w,h);
      for(let i=0;i<59;i++)for(let j=0;j<28;j++){
        const k=i*29+j;
        c.fillStyle=['#d2ad66','#d9b76e','#cfad68','#d4b16b'][Math.floor(rnd(k)*4)];
        c.fillRect(i*17.6,j*9.4,16.92,8.7);
      }
      for(let i=0;i<240;i++){
        const y=38+rnd(i)*103;
        const rain=c.createLinearGradient(0,0,0,y);
        rain.addColorStop(0,'#2e291e50');rain.addColorStop(1,'#2e291e00');
        c.fillStyle=rain;c.fillRect(w*rnd(i+4),0,.5+6*rnd(i+2),y);
      }
    });
    const tileMaterial=new T.MeshLambertMaterial({map:wallTexture});
    const front=new T.Mesh(new T.BoxGeometry(8,5.55,22),tileMaterial);
    front.position.copy(b.point(0,0,2.96));front.rotation.y=-fr(s).th;
    front.receiveShadow=front.castShadow=true;scene.add(front);
    b(0,0,.15,28,13,.34,concrete);
    b(0,0,5.76,22.45,8.42,.19,trim);
    b(0,.64,5.94,22.6,8.7,.19,wall);
    b(0,-4.61,3.89,23.1,2.43,.33,yellow);
    b(0,-5.85,3.89,23.2,.13,.19,trim);
    for(const d of [-1,1]){
      for(let i=0;i<3;i++){
        const p=d*(4.33+2.52*i);
        b(p,-4.09,2.22,2.28,.19,2.24,trim);
        b(p,-4.2,2.19,2.03,.13,2.02,0x283e43);
        for(let j=-1;j<=1;j++)b(p+j*.61,-4.32,2.23,.07,.07,2.11,wall);
        b(p,-4.33,2.69,2.12,.07,.07,wall);
        b(p,-4.28,1.13,2.36,.41,.13,concrete);
      }
      for(const p of [3.05,10.77]){
        b(d*p,-5.18,2,.36,.33,3.46,yellow);
        b(d*p,-5.18,.59,.44,.46,.74,wall);
      }
      b(d*2.73,-4.37,2.02,.3,.8,3.57,wall);
      b(d*2.14,-4.45,3.49,.63,.23,.12,light,'light');
      b(d*1.48,-4.48,1.98,.19,.13,3.11,wall);
    }
    b(0,-4.19,2,5.42,.36,3.28,dark);
    b(0,-4.39,4.97,7.68,.94,2.16,0x68534a);
    b.board(0,-4.91,5.17,5.34,1.24,'四 腳 亭 車 站','#554a42','#ffcf7d');
    b.board(0,-4.88,4.28,3.78,.44,'Sijiaoting Station','#e1d7bf','#27312d');
    for(let j=-2;j<=2;j++)b(j*1.03,-5.76,.25,1.01,3.15,.45,concrete);
    for(const p of [-8.13,8.13]){
      b(p,1.9,11,.15,.14,10.81,shale);
      b(p,1.9,16.72,.094,.092,2.72,concrete);
      for(let i=0;i<6;i++){
        const h=6+i*1.61;
        b(p-.71,1.9,h+.82,.11,.13,1.64,shale);
        b.bar([p,1.9,h],[p-.71,1.9,h+1.61],.073,shale);
      }
    }
    for(const d of [-1,1])for(let j=0;j<24;j++){
      const a=s+d*(18+j*4.6);
      shrub(a,-12.7,0,5.6,1.7+2.7*rnd(a),a);
      if(j%3===0)tree(a,-19-rnd(a+1)*7,0,9+9*rnd(a+29),a);
    }
    const tower=lot(3943,-16),clay=[0x784635,0xa36142,0x98523d,0x94563c];
    tower(0,0,3.57,4.23,4.23,7.1,0x6e5142,'round');
    for(let row=0;row<17;row++){
      for(let j=-12;j<12;j++){
        const theta=(j+(row%2)*.5)*Math.PI/12;
        tower(Math.sin(theta)*2.18,-Math.cos(theta)*2.18,.37+row*.37,.565,.23,.343,
          clay[Math.floor(rnd(row*48+j)*4)],'box',0,0,theta);
      }
    }
    for(let j=0;j<3;j++)tower(0,0,6.53+j*.33,4.6+.2*j,4.6+.2*j,.32,clay[j],'round');
    tower(0,0,7.37,5.1,5.1,.22,wall,'round');
    tower(0,0,7.52,4.72,4.72,.14,dark,'round');
    tree(3944,-17.6,3.29,10.5,91);
    for(let i=-7;i<8;i++){
      const a=3943+i*3.55;
      if(i%2===0)tree(a,-24-rnd(a)*9,0,7+rnd(i)*9,i+51);
      shrub(a,-19-rnd(a)*2,0,4.62,1.38+2.46*rnd(i),i+31);
      if(i%3)shrub(a,-13.4,0,3.34,1.02+rnd(i),i+37);
    }
    for(let i=0;i<9;i++){
      const a=rnd(i)*4-2;
      tower.bar([a,-1.52,8.4],[a+.4,-2.06,5.8-i*.54],.17,0x60533a,'taper');
      shrub(3943+a,-15.5,6-rnd(i+18)*3,2.37,3.9+rnd(i+12)*3,i+32);
    }
  }
  function riverCorridor(){
    nuanjiang();
    riverHomes();
    sijiaoting();
    // Nuannuan sits against a wooded slope on the uphill side. Its first
    // few metres are retained in concrete and softened by a band of ivy.
    const concreteBank=new T.MeshLambertMaterial({color:0x74766a});
    const woodland=new T.MeshLambertMaterial({color:0x3c5a35});
    ribbon(1414,1790,4,[[15.6,-.27],[16.4,3.2],[17.2,3.27]],concreteBank);
    ribbon(1414,1790,4,[[16.7,3.16],[23,8.61],[32,11.1],[47,-.2]],woodland);
    for(let s=1418;s<1790;s+=4){
      const h=6+rnd(s+2)*6;
      tree(s,21+rnd(s)*3,6,h,s);
      if(s%8===2)tree(s,31+rnd(s)*6,9,h+4,s+3);
      shrub(s,16.55,2.55,6.78,3+rnd(s+7)*3,s+12);
      shrub(s,14.73,.05,5.94,rnd(s+5)*2.49+.78,s);
      if(s%12===2)box(s,16.17,1.58,.61,3.28,.31,0x818077);
    }
    for(let s=1107;s<2997;s+=6){
      const b=lot(s,-31.44,-1.45);
      if(Math.abs(s-1568)>11)b(0,0,.43,.15,.13,.84,shale);
      if(s%30===27&&Math.abs(s-1568)>36){
        b(0,0,4.11,.18,.17,8.27,railGrey,'taper');
        b.bar([0,0,8.09],[0,-2.5,8.59],.13,railGrey);
        b(0,-2.55,8.48,.29,1.17,.14,light,'light');
      }
      if(s%36===27&&Math.abs(s-1568)>31){
        const x=-16-3.8*Math.floor(rnd(s)*4);
        streetTraffic(s,x,[paper,red,0xdbab30,shale,0x3b6688][Math.floor(rnd(s+71)*5)]);
      }
      if(s%12===3){
        tree(s,-111-rnd(s)*5,-1,9+rnd(s+5)*7,s);
        shrub(s,-103-rnd(s+11)*4,-4,8,6,s+7);
        if(Math.abs(s-1568)>22&&Math.abs(s-1396)>18)shrub(s,-10.74,-1.3,2.85,2.4+rnd(s)*2,s+21);
      }
      // Rounded river boulders and narrow eddies on the exposed banks.
      for(const d of [-1,1]){
        const n=s+d;
        box(s,-64+d*(11+rnd(n)*18),-7.42,2+rnd(n+5)*7,.043,.15+rnd(n+13)*.42,0x97bfb0);
        if(s%12!==3)continue;
        const c=lot(s,-64+d*(21+6*rnd(n)),-7.51),w=5+rnd(n+3)*8;
        c(0,0,.041,w*1.12,w*.71,.19,0x91c5b7,'round');
        c(0,0,.13,w,w*.65,1.8+rnd(n+27)*2,n%3?0x8b8065:0x555848,'rock',.11,.22);
      }
    }
    streetTraffic(1527,-16.14,0xeae8d5,true);
    // The far riverbank curves back behind the hills rather than ending
    // abruptly at the edges of the modelled corridor.
    for(const s of [1101,2999]){
      for(const x of [-45,-72,-100]){
        const b=lot(s,x);
        b(0,0,-2,21,46,18,0x4e6540,'rock');
        for(let k=-2;k<=2;k++)tree(s,x+k*6.5,2,16+rnd(s+k)*7,s+k);
      }
    }
    for(const [a,l] of SIRUI_SPANS){
      for(let s=a;s<a+l;s+=2.7){
        for(const x of [-5.12,9.32])box(s,x,.78,.09,.89,.087,railGrey);
      }
      for(let j=1;j<5;j++){
        const p=lot(a+j*l/5,2.09);
        p(0,0,-6.14,1.75,8,9.15,concrete,'round');
        p(0,0,-2.54,2.72,12.49,.85,concrete);
      }
      for(const d of [-1,1])for(let i=0;i<25;i++){
        const s=a+11+i/24*(l-22);
        box(s,d*(11+rnd(s)*84),-8.93,4+rnd(i)*9,.05,.22+rnd(s+9)*.53,0x9abca7);
        for(const edge of [a,a+l])tree(edge+(edge===a?-7:7)*rnd(s),d*(13+6*i),-.2,8+rnd(i)*12,i+1);
      }
    }
  }

  riverCorridor();
  flush();
}

function yilanMountainAndCoast({T,scene,tex,tree,shrub,M}){
  const at=i=>STATIONS[i].pos,between=(i,f)=>at(i)+f*(at(i+1)-at(i));
  const clear=(s,w=20)=>s>w&&s<END-w&&!STATIONS.some(v=>s>v.pos-PL-w&&s<v.pos+45+w)
    &&!CROSSINGS.some(x=>Math.abs(s-x)<w+8)&&!(ROUTE.tunnels||[]).some(([a,b])=>s>a-w&&s<b+w);
  const paper=0xece5ce,ink=0x22313b,teal=0x356567,red=0xa3432d,
    steel=0x536765,stone=0xbab7a7,bark=0x48332b,sun=0xedaa3a;
  const {lot,flush}=touristLots({T,scene,tex,M});
  const halfPi=Math.PI/2;
  function boat(s,x,h,k){
    const b=lot(s,x,h);
    b(0,0,.05,12.3,3.6,1.5,0x263948,'round');
    b(0,0,.6,12.9,3.7,.69,k%2?0x1a797c:0x376991,'round');
    b(0,0,.99,12.9,3.78,.15,paper,'round');
    b(-1.8,0,1.91,4.2,2.78,1.91,paper);
    b(-1.8,0,2.29,4.23,2.81,.65,ink);
    b(-1.8,0,2.99,4.6,3.1,.28,k%2?teal:red);
    b(1,0,4,.13,.13,6.3,steel);
    b.bar([1,0,6.95],[4.8,0,1.1],.046,stone);
    b(1,0,7.09,.22,.22,.24,0xffebb4,'light');
    for(let i=-4;i<=3;i+=2)b(i,-1.71,.86,.72,.3,.71,ink,'rock');
  }
  // The two Yilan stops use local UVs. One mesh per finish, with the profile,
  // texture, corner darkening and openings all sized in metres.
  function panels(b,map,glow=0){
    const pos=[],uv=[],idx=[],colors=[],color=new T.Color();
    function quad(a,d,c,e,tint=0xffffff,u=1,v=1,shading=[.8,.83,1,1],v0=0){
      const k=pos.length/3;
      for(const [i,p] of [a,d,c,e].entries()){
        pos.push(...b.point(...p).toArray());
        colors.push(...color.setHex(tint).multiplyScalar(shading[i]).toArray());
      }
      uv.push(0,v0,u,v0,u,v0+v,0,v0+v);idx.push(k,k+1,k+2,k,k+2,k+3);
    }
    quad.wall=(a,d,x,y,z,tint,u,v)=>quad([a,x,y],[d,x,y],[d,x,z],[a,x,z],tint,u,v);
    quad.finish=(alphaTest=0,transparent=false)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(idx);g.computeVertexNormals();
      const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,emissiveMap:map,
        emissive:glow,alphaTest,transparent,depthWrite:!transparent});
      const m=new T.Mesh(g,material);
      m.receiveShadow=m.castShadow=!transparent;scene.add(m);
    };
    return quad;
  }
  function weathering(ctx,w,h,n){
    for(let i=0;i<n;i++){
      ctx.fillStyle=i%2?'#f7ede526':'#351e1724';
      ctx.fillRect(w*rnd(i),h*rnd(i+85),.7+rnd(i-54)*1.6,.7+rnd(i-19)*3.5);
    }
  }
  // In-cab shadows are deliberately short-ranged on phones. Keep soft contact
  // shadows under the trunks, benches and eaves outside that range as well.
  function contact(b){
    const shade=panels(b,tex(128,128,(ctx,w,h)=>{
      const falloff=ctx.createRadialGradient(64,64,0,64,64,64);
      for(const [stop,tone] of [[0,'#151d17b0'],[.4,'#15231477'],[.75,'#11201e39'],[1,'#14211b00']])
        falloff.addColorStop(stop,tone);
      ctx.fillStyle=falloff;ctx.fillRect(0,0,w,h);
    }));
    const add=(a,x,l,w,y=.013)=>shade([a-l,x-w,y],[a+l,x-w,y],[a+l,x+w,y],[a-l,x+w,y]);
    add.finish=()=>shade.finish(0,true);
    return add;
  }
  function panes(b,coastal=false){
    return panels(b,tex(256,256,(ctx,w,h)=>{
      const sky=ctx.createLinearGradient(0,0,32,h);
      sky.addColorStop(0,coastal?'#6695b8':'#8ba2ac');
      sky.addColorStop(.62,coastal?'#295d74':'#4a5e65');
      sky.addColorStop(1,'#15232c');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#192c3699';ctx.beginPath();ctx.moveTo(0,180);
      for(let i=0;i<=64;i++)ctx.lineTo(i*4,90+26*Math.sin(i*.28)+rnd(i)*18);
      ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
      for(let i=0;i<4;i++){
        const x=i*64;
        ctx.fillStyle=['#abbea322','#24506133','#f8c68239','#fff8ce1b'][i];ctx.fillRect(x,0,64,h);
        ctx.fillStyle='#10191f';ctx.fillRect(x,0,5,h);
        ctx.fillStyle='#ad9d89';ctx.fillRect(x+5,0,1,h);
      }
      for(const y of [0,65,166,249]){
        ctx.fillStyle='#121418';ctx.fillRect(0,y,w,5);ctx.fillStyle='#8e8274';ctx.fillRect(0,y+5,w,1);
      }
      ctx.fillStyle='#b1d1ea28';ctx.beginPath();ctx.moveTo(0,238);ctx.lineTo(w,88);
      ctx.lineTo(w,129);ctx.lineTo(42,238);ctx.fill();
    },true),0x4f5961);
  }
  // Houtong. The lower concrete bins survived the collapse. The reconstructed
  // timber frames have an 18 m span, dark weatherboards and two staggered gables.
  // https://www.ntpc.gov.tw/ch/home.jsp?dataserno=71b4a240591cdbd4fbb9661f27c02fff&id=e8ca970cde5c00e1
  function hills(){
    const s=at(1)-250,b=lot(s,-44),shade=contact(b);
    const iron=0x26282a, slate=0x434749;
    const siding=panels(b,tex(256,256,(ctx,w,h)=>{
      for(let j=0;j<16;j++){
        const y=j*16;
        ctx.fillStyle=['#515250','#454448','#504d4d','#494a4d'][j%4];ctx.fillRect(0,y,w,16);
        ctx.fillStyle='#17191c';ctx.fillRect(0,y,w,4);
        ctx.fillStyle='#848082';ctx.fillRect(0,y+14,w,1);
        for(let i=0;i<30;i++){
          ctx.fillStyle=i%2?'#ab9c892f':'#150f1334';
          ctx.fillRect(w*rnd(i+j*30),y+4+rnd(i+j*53)*9,12+rnd(j+i)*50,.9);
        }
      }
      weathering(ctx,w,h,1780);
    },true),0x363932);
    const concrete=panels(b,tex(256,256,(ctx,w,h)=>{
      ctx.fillStyle='#b7aa92';ctx.fillRect(0,0,w,h);
      for(let j=0;j<195;j++){
        const x=w*rnd(99+j),y=h*rnd(j-78);
        ctx.fillStyle=['#352e292f','#ddd7c213','#75634421','#4450402e'][j%4];
        ctx.fillRect(x,y,1+17*rnd(j+16),rnd(j+112)*86);
      }
      ctx.fillStyle='#766856';ctx.fillRect(0,0,w,3);
      weathering(ctx,w,h,7600);
    },true));
    const windows=panes(b);
    // Two connected volumes, uneven bays and low hoppers. The dark interior
    // is recessed so the columns have depth in a moving passenger view.
    for(const [start,n,eave,offset] of [[-27,6,18,0],[3,4,13.7,2]]){
      const end=start+5*n,mid=(start+end)*.5,x=-9+offset,peak=eave+3.46;
      shade(mid,x,n*3.82,6);
      b(mid,offset,4.54,5*n,14.9,3.1,0x292828);
      b(mid,offset+2,1.7,n*5,11,3.43,0x463d36);
      b(mid,offset,(eave+6)/2,n*5,17.82,eave-6,iron);
      for(let i=0;i<=n;i++){
        const a=start+5*i;
        b(a,x+.92,2.88,.71,1.62,5.81,0x9b947f);
        concrete.wall(a-.36,a+.36,x+.09,-.1,5.66,0xf6ffff,.26,1.36);
        b(a,x+.51,.46,1.09,.89,.97,0x766c60);
        b(a,x-.13,(eave+6)/2,.13,.24,eave-6,iron);
        if(i===n)continue;
        b(a+2.5,x+2.4,4.52,4,3.8,2.9,0x34302e,'taper',Math.PI);
        b(a+2.5,x+1.4,3.16,2.16,1.69,.27,0x54392a);
        for(const d of [0,1]){
          const jamb=a+d*5;
          b.bar([jamb,x+.52,3.81],[jamb+(d?-1.38:1.38),x+.52,5.39],.48,0x9d9482);
        }
        siding.wall(a,a+5,x,5.7,eave,0xf8f4ed,1.25,(eave-5.7)*.25);
        const clear=i!==n-1&&i!==1;
        for(const h of eave>16?[7.12,12.06]:[7.05]){
          if(!clear&&h<10){
            for(let p=0;p<8;p++)b(a+2.5,x-.19,h+.5+p*.23,1.89,.26,.16,0x494641,'box',.31);
            continue;
          }
          const inked=i%3?0xe7e0de:0xd9ebf3;
          windows.wall(a+.18,a+4.82,x-.14,h,h+3.47,inked);
          b(a+2.5,x-.23,h-.08,4.86,.39,.17,iron);
          b(a+2.5,x-.34,h+3.54,4.88,.71,.15,slate);
          b(a+2.5,x-.3,h+1.73,.09,.24,3.49,iron);
        }
        for(let j=0;j<6;j++)b(a+.28+j*.84,x-.37,eave-.08,.12,1.23,.18,bark,'box',.34);
      }
      concrete.wall(start,end,x-.1,4.85,5.98,0xfcffff,n*1.26,.28);
      b(mid,x-.03,5.98,n*5+.6,.72,.26,0x534e42);
      for(const d of [-1,1]){
        const outer=offset+9.97*d;
        b(mid,offset+d*4.93,eave+1.58,n*5+1.19,10.61,.24,slate,'box',-d*.33);
        b(mid,outer,eave-.22,n*5+1.29,.27,.38,iron);
        for(let j=0;j<=n*6;j++){
          const a=start+j*5/6;
          b.bar([a,outer,eave-.09],[a,offset,peak],.068,0x75808a);
        }
        const endA=d<0?start-.03:end+.03;
        siding([endA,x,5.72],[endA,x+18,5.72],[endA,x+18,eave],[endA,x,eave],0xffffff,4,(eave-5.72)/4);
        siding([endA,x,eave],[endA,x+18,eave],[endA,x+9,peak],[endA,x+9,peak],0xfafaf9,4,.86);
        windows([endA+d*.1,x+1,6.72],[endA+d*.1,x+17,6.72],[endA+d*.1,x+17,eave-.52],[endA+d*.1,x+1,eave-.52],0xf2ede2,4,2);
        for(let j=-4;j<=4;j++)b(endA+d*.14,offset+j*1.98,(eave+6)/2,.18,.16,eave-6,0x362b26);
        b(endA,x-.75,eave/2,.14,.14,eave,iron,'round');
      }
      b(mid,offset,peak+.06,n*5+1.12,.41,.13,0x656d75);
    }
    siding.finish();concrete.finish();windows.finish();
    // The river bridge reaches the back of the works. The short apron is
    // visible on the approach. The yellow lettering stands free at ground level.
    b(-18,31,9.47,4.19,46,.7,0x4f4d47);
    for(const d of [-1,1]){
      b(-18+d*2,31,10.98,.07,46,.1,steel);
      for(let i=0;i<24;i++)b(-18+d*2,9+i*1.92,10.31,.068,.069,1.24,steel);
      for(let i=0;i<17;i++){
        const x=i*2.82+8,y=1.4+7.36*Math.sin(i*Math.PI/16);
        b(-18+d*1.52,x,(9.35+y)/2,.36,.37,9.35-y,steel);
        b.bar([-18+d*1.52,x,y],[-18+d*1.52,x+2.82,1.4+7.36*Math.sin((i+1)*Math.PI/16)],.73,0x55574c);
      }
    }
    for(const p of [8,53])b(-18,p,3,4.2,1.4,13,0x686655);
    const signs=panels(b,tex(1024,216,(ctx,w,h)=>{
      ctx.fillStyle='#252826';ctx.fillRect(0,0,w,h);
      ctx.font='900 108px sans-serif';ctx.fillStyle='#edc44d';ctx.textAlign='center';
      ['瑞三','礦業','整煤廠'].forEach((t,i)=>ctx.fillText(t,[150,448,812][i],132));
      ctx.strokeStyle='#e7e5d9';ctx.lineWidth=3;
      for(const y of [172,184]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
      for(const x of [298,596]){ctx.fillStyle='#080d0d';ctx.fillRect(x,0,6,h);}
      for(const x of [20,741,863]){
        ctx.beginPath();ctx.moveTo(x,137);ctx.lineTo(x+11,161);ctx.lineTo(x+63,161);ctx.lineTo(x+72,137);ctx.closePath();ctx.stroke();
        for(const d of [18,55]){ctx.beginPath();ctx.arc(x+d,168,5,0,Math.PI*2);ctx.stroke();}
      }
      weathering(ctx,w,h,2800);
    }),0x433f28);
    b(-9,-14,1.57,13.1,.41,2.82,iron);
    shade(-9,-14,10,2.5);
    signs.wall(-15.5,-2.5,-14.22,.21,2.91);signs.finish();
    for(let j=-10;j<=9;j++){
      const a=j*3;
      if(j%2===0)shade(a,-13,5,2.71);
      b(a,-11.55,.24,3.02,4.69,.42,j%2?0x938878:0x928577);
      b(a,-11.55,1.02,.065,.065,1.43,steel);
      for(const y of [.6,1.51])b(a,-11.55,y,3.01,.063,.059,steel);
      if(j<-5||j>0)shrub(s+a,-30,0,1.9,1.34+rnd(j)*1.17,j+7);
      if(j<-7||j>4)tree(s+a,-26,0,6+rnd(j+9)*7,j);
    }
    for(let i=-6;i<=6;i++)tree(s+i*9,-68,0,19+rnd(i)*24,i);
    // A display of mine tubs on short narrow-gauge rails in the forecourt.
    for(const x of [-20.18,-19.53]){
      b(-6,x,.21,25,.069,.091,0x4a3d34);
      b(-6,x,.27,25,.104,.039,0x8a7463);
    }
    for(let j=0;j<34;j++)b(j*.74-18,-19.85,.087,.24,1.18,.14,j%2?0x5f4636:0x533d34);
    for(const d of [-3.9,-1.89,.12]){
      shade(d,-19.84,2.16,.91);
      b(d,-19.85,.7,1.68,1,.31,0x362921);
      b(d,-19.85,.99,1.54,.88,.49,0x805033);
      for(const sign of [-1,1]){
        b(d,-19.85+sign*.439,.96,1.75,.093,.8,sign===1?0x5d3525:0x72472d,'box',-sign*.26);
        b(d,-19.85+sign*.55,1.39,1.88,.086,.093,0x302a23);
        b(d+sign*.87,-19.85,.98,.047,1.12,.83,0x6c4128);
        b(d+sign*.56,-20.2,.46,.42,.35,.081,0x211d1b,'round',halfPi);
        b(d+sign*.56,-20.26,.46,.17,.17,.079,0x8c6a45,'round',halfPi);
      }
      for(const p of [-.76,0,.76])b(d+p,-20.37,1,.063,.056,.75,0xa76a41,'box',.28);
      b(d,-19.87,1.28,1.52,.88,.17,0x312b29);
      for(let j=0;j<13;j++)b(d+1.37*(rnd(j+d)-.5),.74*(rnd(j+d+12)-.5)-19.87,1.39,
        .26,.31,.24,rnd(d+j*77)>.43?0x3b3939:0x222321,'rock',rnd(j),rnd(d+j));
    }
    for(let j=0;j<16;j++){
      const a=j*3.68-29;
      if(a<-20||a>9)shrub(s+a,-20,0,2.34,1.31+rnd(j),j);
      b(a,-17.24,.05,3.67,2.74,.081,j%2?0x958d82:0x999185);
    }
    shade.finish();
  }
  // https://www.necoast-nsa.gov.tw/Attraction-Content.aspx?a=266&l=1
  function temple(s){
    const b=lot(s,22);
    b(0,0,2.54,39,13,5.1,stone);
    for(let level=0;level<3;level++){
      const y=4.8+level*4.9,w=19-4*level;
      b(0,0,y+1.6,w-3,7,3.8,red);
      for(let i=-(w-3)/2;i<=(w-3)/2;i+=2){
        b(i,-4,y+1.8,1.65,.34,3.2,bark);
        b(i,-5,y+1.84,.34,.34,3.76,red,'round');
        b(i,-5,y+3.47,.64,.64,.22,sun);
      }
      b(0,0,y,w+3,12,.42,paper);
      for(const d of [-1,1]){
        b(0,d*3,y+4.1,w+2,6.26,.51,0xb75b2b,'box',-d*.24);
        for(let i=-w/2;i<=w/2;i+=.9)b(i,d*6,y+3.41,.55,.35,.25,sun);
        for(const side of [-1,1]){
          b.bar([side*(w*.5-.5),d*5.9,y+3.49],[side*(w*.5+1.71),d*6.5,y+4.45],.44,sun);
          b(side*(w*.5+1.81),d*6.5,y+4.83,.38,.37,1.12,sun,'taper');
        }
      }
      b(0,0,y+5,w+1,.65,.64,sun);
    }
    b.board(0,-5.37,7.02,5,1.4,'慶雲宮','#942f20','#fada70');
    for(let i=0;i<14;i++)b(0,-7.4+i*.28,.17+i*.31,9,.46,.36,stone);
  }
  // Keep the head, saddle, main peak and low western tail on one fixed island.
  // The width and offshore distance are compressed together for the camera.
  function turtleIsland(frame){
    const b=lot(frame,-762,yilanSeaLevel()-visElev(frame));
    const profile=[[-127,1],[-105,2],[-97,5],[-85,5],[-70,10],[-57,14],[-49,15],
      [-36,22],[-25,31],[-15,35],[-5,32],[8,39],[21,42],[27,41],[34,35],
      [39,34],[49,27],[56,22],[69,8],[76,2],[81,3],[91,13],[97,18],[111,19],[118,14],[124,4],[125,0]];
    const pos=[],idx=[],colors=[],tone=new T.Color(),slices=20,segments=160;
    const ridges=[0x426679,0x617981,0x608074,0x496b5f,0x548170,0x609977];
    for(let i=0;i<=segments;i++){
      const a=-127+252*i/segments,j=profile.findIndex(([x])=>x>=a);
      const [left,y0]=profile[Math.max(0,j-1)],[right,y1]=profile[j];
      const peak=y0+(y1-y0)*(a-left)/Math.max(.1,right-left);
      for(let u=0;u<=slices;u++){
        const t=2*u/slices-1,skirt=Math.abs(t),k=i*(slices+1)+u;
        const crease=1.03*Math.sin(.29*a+t*4.38)+.42*Math.cos(a*.71+t*4.48)+.69*(rnd(k)-.5);
        const width=Math.min(1,peak/22)*43+3;
        const h=skirt===1?-3:peak*(1-Math.pow(skirt,1.43))+.25*crease;
        pos.push(...b.point(a,.062*a+t*width+crease,h).toArray());
        const color=h<4?0x7d8a85:a>86&&t<-.4?0x83796b:ridges[Math.floor(rnd(k+351)*6)];
        colors.push(...tone.setHex(color).multiplyScalar(.76+.069*crease+.4*u/slices).toArray());
        if(i&&u)idx.push(k-1,k-slices-2,k,k,k-slices-2,k-slices-1);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
    scene.add(new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x102533})));
  }
  // Each palm is a curved fan of narrow cutout sprays, all crowns in one mesh.
  function waiaoPalms(b,shade){
    const frond=panels(b,tex(128,256,(ctx,w,h)=>{
      ctx.fillStyle='#556a33';ctx.fillRect(60,0,8,h);
      for(let j=0;j<31;j++)for(const d of [-1,1]){
        const y=8.24*j,k=j*17+d,r=d*(16+34*Math.sin(j*.09)+rnd(k)*13);
        ctx.fillStyle=['#5d824b','#356340','#759047','#214932','#8f9d5c'][Math.floor(rnd(k+367)*5)];
        ctx.beginPath();ctx.moveTo(64,y);ctx.lineTo(64+r*.67,y-16);ctx.lineTo(64+r,y-24-rnd(k+98)*16);
        ctx.lineTo(64+r*.62,y-8);ctx.lineTo(64,y+7);ctx.closePath();ctx.fill();
      }
    }),0x61755b);
    for(const [a,x,h] of [[-24,-11,10],[-16,-11,8.7],[-11.76,-10.5,10.2],[8.2,-10.1,9.73],
      [15,-10,9.24],[-22,11,8.6],[-14,11,9.25],[-7,11,8.7],[7,11,8.9],[14,11,8.3]]){
      const shift=.8*(rnd(a)-.5);
      shade(a,x,2.8,1.56);
      b.bar([a,x,0],[a+shift,x,h],.43,0x80644d,'taper');
      for(let j=0;j<32;j++){
        const t=j/32*(1-2/h),r=.49-t*.18;
        b(a+shift*t,x,t*h,r,r,.038+rnd(j)*.11,j%3?0x503c2c:0x9a7a56,'round');
      }
      for(let j=0;j<15;j++)b(a+shift*(h-2+j*.12)/h,x,h-2+j*.12,.43,.41,.084,j%3?0x564332:0x997c5c,'round');
      for(let k=0;k<25;k++){
        const theta=k*2.4+h,length=2.4+rnd(k+a)*1.03,dx=Math.sin(theta),dz=Math.cos(theta);
        const p=(t,d)=>{
          const lift=6.3*t*(1-t)+t*((k%4)*1.19-2.67);
          return [a+shift+length*t*dx+d*dz,x+length*t*dz-d*dx,h+lift];
        };
        for(let j=0;j<5;j++){
          const l=j/5,r=(j+1)/5;
          frond(p(l,-.59),p(l,.59),p(r,.59),p(r,-.59),k%2?0xebeeda:0xa9c5b8,1,.2,[.9,.9,1,1],l);
        }
      }
    }
    frond.finish(.2);
  }
  // Road side: tilted yellow plane, off-centre opening, raised stairs and a
  // perforated sail. A continuous glass cafe faces the beach on the other side.
  // https://www.necoast-nsa.gov.tw/Attraction-Content.aspx?a=277&l=1
  function waiao(frame){
    const b=lot(frame,-26),shade=contact(b);
    const wall=panels(b,tex(512,256,(ctx,w,h)=>{
      const wash=ctx.createLinearGradient(0,0,w*.36,h);
      wash.addColorStop(0,'#fff06d');wash.addColorStop(.81,'#ffd43d');wash.addColorStop(1,'#eeb623');
      ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
      for(let j=0;j<125;j++){
        ctx.fillStyle=j%2?'#a8720814':'#f4efb327';
        ctx.fillRect(rnd(j)*w,0,1+rnd(j+83)*8,h*rnd(j+19));
      }
      for(let j=0;j<16;j++){
        ctx.fillStyle='#745d181b';ctx.fillRect(j*32,0,1,h);
      }
      weathering(ctx,w,h,1200);
    }),0x685927);
    const windows=panes(b,true),x=-6.81,y=1.68,top=a=>8.21-.086*a;
    const brass=0x956b23;
    function face(a,d,lo,left,right,tint){
      wall([a,x,lo],[d,x,lo],[d,x,right],[a,x,left],tint);
      b.bar([a,x+.05,left],[d,x+.05,right],.17,0xffdb4c);
    }
    face(-28,-4,y,top(-28),top(-4),0xfff6e5);
    face(-4,4,6.09,top(-4),top(4),0xfffff0);
    face(4,16,y,top(4),top(16),0xfffada);
    wall([-28,x,y],[-28,7,y],[-28,7,6.41],[-28,x,top(-28)],0xe2cdab);
    wall([16,7,y],[16,x,y],[16,x,top(16)],[16,7,6.4],0xe3c389);
    // Folded parapet, recessed passage and the sea-facing canopy.
    wall([-28,x,top(-28)],[16,x,top(16)],[16,7,6.51],[-28,7,6.51],0xdbc6a8);
    b(-6,.14,6.26,44,13.66,.33,0x9c8747);
    b(-6,.14,1.48,44,14.12,.4,0x646463);
    for(const a of [-22,-11,9])shade(a,-5,13,5);
    b(-16,.45,3.28,23.84,12.64,5.92,0x685342);
    b(10,.45,3.13,11.84,12.64,5.7,0x706447);
    for(const d of [-1,1]){
      b(4.13*d,0,3.83,.34,13.64,4.51,0xb78119);
      b(4*d,x+.16,3.87,.12,.36,4.47,0xfada68);
      for(let i=0;i<6;i++)b(3.94*d,i*1.9-4.3,5.73,.09,.88,.13,0xf9e095,'light');
    }
    b(0,x+.22,6.16,8.06,.47,.2,brass);
    for(let j=-6;j<=3;j++)b(j*4.31,-5.99,.77,.48,.49,1.63,0xe1dbc2,'round');
    for(const [a,z,w,h] of [[-25,3,.49,.51],[-21,6.7,.58,2.76],[-19.76,6.7,.58,2.76],
      [-18.52,6.7,.58,2.76],[-12.18,5.28,.61,.61],[-10,3.49,.41,.36],[-8.71,5.91,.47,.52],
      [-7.48,5.92,.49,.53],[-7.54,3.12,1.89,.37],[-5.94,4.39,.47,.5],[9.6,3.85,1.81,.41],[14,4.9,.58,1.51]]){
      b(a,x-.012,z,w,.088,h,brass);
      b(a+.013,x-.064,z+.04,w-.11,.048,h-.11,0x263332);
      b(a,x-.08,z-h*.5,w+.06,.17,.066,0xffdd67);
    }
    const cafe=7.12;
    windows.wall(-27.91,-4,cafe,1.61,6.21,0xc7d4ce,5,1);
    windows.wall(4,15.81,cafe,1.61,6.21,0x7ca8ca,3,1);
    for(let a=-27;a<16;a+=2)if(Math.abs(a)>4)b(a,cafe+.08,3.86,.1,.19,4.61,0x78959f);
    wall.finish();windows.finish();
    for(let j=0;j<11;j++){
      const z=(j+1)*y/11;
      b(0,-11.07+j*.37,z*.5,9.34,.38,z,j%2?0xb7b3a3:0xbfb9ac);
      b(0,-11.22+j*.37,z,9.34,.068,.046,paper);
    }
    b(0,-6.89,.82,9.35,.99,1.69,stone);
    for(const d of [-1,1]){
      for(let j=0;j<5;j++)b(4.57*d,j*.99-11.03,.61+j*.384,.069,.08,1.08,steel);
      b.bar([4.57*d,-11.11,1.16],[4.57*d,-7.02,2.77],.093,steel,'round');
    }
    // Freestanding wayfinding sign. Its shortening courses follow the stairs.
    for(let j=0;j<7;j++)b(-7.7-j*.39,-11.61,.18+j*.33,6.7-j*.78,.44,.32,j%2?0x574d46:0x483d39);
    const site=panels(b,tex(512,160,(ctx,w,h)=>{
      ctx.fillStyle='#483d39';ctx.fillRect(0,0,w,h);weathering(ctx,w,h,2800);
      ctx.font='bold 74px serif';ctx.fillStyle='#fbd771';ctx.fillText('外 澳 服 務 區',16,78,w-32);
      ctx.font='bold 37px sans-serif';ctx.fillText('Waiao Scenic Area',16,135,w-35);
    }),0x37231a);
    site.wall(-10.96,-6.32,-11.86,.16,1.41);site.finish();
    const sail=panels(b,tex(128,128,(ctx,w,h)=>{
      ctx.fillStyle='#d4ddd8';ctx.fillRect(0,0,w,h);
      for(let p=0;p<8;p++)for(let q=0;q<8;q++)ctx.clearRect(3+p*16,3+q*16,10,10);
    },true));
    for(let i=0;i<11;i++){
      const edge=k=>[-6.14-2.52*Math.cos(k/11*Math.PI*.5),-11,1.26+4.38*Math.sin(k/11*Math.PI*.5)];
      const a=edge(i),d=edge(i+1);
      sail(a,[-6.14,-11,a[2]],[-6.14,-11,d[2]],d,0xf6faf9,2,1);
      b.bar(a,d,.136,0xd1d9db);
    }
    b(-6.15,-11,3.38,.17,.18,4.51,paper);
    sail.finish(.45);
    for(let j=-7;j<=4;j++)b(j*3.65,-12.03,.025,3.64,1.46,.1,j%2?0xada493:0xb0a798);
    for(let i=-9;i<=5;i++)if(Math.abs(i)>2){
      shrub(frame+i*2.84,-17.36,0,1.29,1+rnd(i)*.41,i*74);
    }
    shade(-7.9,-11.71,4.34,1.91,.09);
    waiaoPalms(b,shade);
    shade.finish();
  }
  function yilanSea(){
    temple(at(2)+72);
    const frame=at(5)+130;
    turtleIsland(frame);
    waiao(frame);
    for(let i=1;i<5;i++){
      const s=between(i,.41);
      if(clear(s,56))boat(s,-92-14*i,yilanSeaLevel()-visElev(s),i);
    }
  }

  if(ROUTE.journey.id==='yilanHills')hills();
  else yilanSea();
  flush();
}
