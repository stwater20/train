// A moving window of geometry along the network path. Static objects are
// batched by material. Their positions depend on distance, never frame time.
import * as T from 'three';
import { alignment } from './line.mjs';
import { createPlatform } from './platform.mjs';

const SIZE=120;
function random(seed){
  let v=seed|0;
  return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};
}
function bitmap(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'));
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
  return t;
}
function surfaces(asset,refresh){
  const r=random(2030);
  const stone=bitmap(256,256,c=>{
    c.fillStyle='#867b6e';c.fillRect(0,0,256,256);
    for(let i=0;i<18000;i++){
      const x=r()*256,y=r()*256,b=100+r()*97|0;
      c.fillStyle='rgb('+b+','+(b-5)+','+(b-12)+')';
      c.fillRect(x,y,r()*4+1,r()*4+1);
    }
  });
  const facade=bitmap(512,512,c=>{
    c.fillStyle='#fbf8ee';c.fillRect(0,0,512,512);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=i*128,y=j*128;
      c.fillStyle='#c1c9c9';c.fillRect(x,y+120,128,5);
      c.fillStyle='#495c6f';c.fillRect(x+18,y+14,94,67);
      c.fillStyle=r()>.4?'#82b4c9':'#6896b0';c.fillRect(x+22,y+19,86,53);
      c.fillStyle='#40546c';c.fillRect(x+22,y+19,86,9);
      c.fillStyle='#dfe7dd';c.fillRect(x+63,y+16,4,58);
      if(r()<.46){c.fillStyle='#c1c9bf';c.fillRect(x+66,y+88,39,21);c.fillStyle='#839298';c.fillRect(x+70,y+90,26,17);}
    }
  });
  const painted=(key,repeat=false)=>{
    const img=new Image(),tex=new T.Texture(img);
    tex.colorSpace=T.SRGBColorSpace;
    if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
    img.onload=()=>{tex.needsUpdate=true;refresh();};
    img.src=asset('/art/hualien/'+key+'.webp');
    return tex;
  };
  const foliage=key=>new T.MeshBasicMaterial({map:painted(key),alphaTest:.52,side:T.DoubleSide});
  return {
    solid:new T.MeshLambertMaterial(),
    liner:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
    lamp:new T.MeshBasicMaterial({toneMapped:false}),
    facade:new T.MeshLambertMaterial({map:facade}),
    ballast:new T.MeshLambertMaterial({map:stone,side:T.DoubleSide}),
    crop:new T.MeshLambertMaterial({map:painted('rice',true),side:T.DoubleSide,color:0xcbdc94}),
    tree:foliage('trees'), bushes:foliage('hedge'), grass:foliage('verge'),
    sky:new T.MeshBasicMaterial({map:painted('sky',true),side:T.BackSide,fog:false,depthWrite:false}),
    ground:new T.MeshLambertMaterial({color:0x8ca36d}),
    wire:new T.LineBasicMaterial({color:0x384a50,transparent:true,opacity:.76}),
    steel:new T.MeshBasicMaterial({color:0xd4d8d1,side:T.DoubleSide}),
    dark:new T.MeshLambertMaterial({color:0x503f38,side:T.DoubleSide}),
    shadow:new T.MeshBasicMaterial({color:0x233248,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide}),
  };
}

// Instanced boxes and cut-out foliage use the same placement in local track coordinates.
function batches(pose,materials,geos){
  const matrices=new Map(),m=new T.Matrix4(),rot=new T.Quaternion(),axis=new T.Vector3(0,1,0);
  const v=new T.Vector3(),size=new T.Vector3();
  function place(kind,s,l,y,w,h,d,col,turn=0){
    const p=pose(s,l);
    rot.setFromAxisAngle(axis,p.yaw+turn);
    m.compose(v.set(p.x,y,p.z),rot,size.set(w,h,d));
    if(!matrices.has(kind))matrices.set(kind,[]);
    matrices.get(kind).push([m.clone(),col]);
  }
  function finish(g){
    for(const [kind,items] of matrices){
      const mesh=new T.InstancedMesh(geos[kind]||geos.box,materials[kind],items.length);
      items.forEach(([mat,col],i)=>{
        mesh.setMatrixAt(i,mat);
        if(col!=null)mesh.setColorAt(i,new T.Color(col));
      });
      mesh.frustumCulled=false;
      g.add(mesh);
    }
  }
  return {place,finish};
}

// Continuous strips for rails, gravel and fields. Curves share their exact
// boundary coordinates between adjacent chunks.
function strip(group,pose,begin,material,sections,tile=4){
  const pos=[],uv=[],indices=[];
  for(const [a,b,y,y2=y] of sections){
    let k=pos.length/3;
    for(let u=0;u<=SIZE;u+=3){
      const p=pose(begin+u,a),q=pose(begin+u,b);
      pos.push(p.x,y,p.z,q.x,y2,q.z);uv.push(0,u/tile,(b-a)/tile,u/tile);
      if(u){indices.push(k-2,k-1,k,k,k-1,k+1);}
      k+=2;
    }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(indices);geom.computeVertexNormals();
  group.add(new T.Mesh(geom,material));
}

// Approximate portals for the game. Both directions use the same geographic
// limits, including when a journey starts at an intermediate station.
function underground(trip,s){
  if(trip.sys==='trtc')return trip.path.stops[0].id.startsWith('BL');
  const [lon,lat]=trip.path.at(s);
  return (lat>24.986&&lat<25.071&&lon>121.456&&lon<121.63)||
    (trip.sys==='tra'&&lat>22.619&&lat<22.683&&lon>120.269&&lon<120.378);
}

function tunnel(g,batch,pose,begin,stops,material,sys){
  const accent=sys==='thsr'?0xd57931:sys==='trtc'?0x2876a9:0x397090;
  // The wall opens gradually into a wider hall at each platform. Sample the
  // same profile at both ends of adjacent sections, with no end caps.
  function hall(s){
    let d=90;
    for(const st of stops)d=Math.min(d,Math.abs(st.pos-s));
    return Math.min(1,Math.max(0,(84-d)/20));
  }
  const pos=[],colors=[],indices=[],tint=new T.Color();
  for(let i=0;i<=SIZE;i+=3){
    const s=begin+i,f=hall(s),r=3.2+6.8*f;
    const k=pos.length/3;
    // A chamfered concrete cross section. The platform side clears both
    // the canopy and the far railing. Shading is baked into each ring.
    for(const [x,y,c] of [
      [-7.32,-.68,0x222830],[-7.32,1.5,0x596069],[-7.32,4.9,0x818887],
      [-6.5,6.22,0x4d5660],[-5,6.92,0x303b46],[1,6.92,0x303b46],
      [r-1.47,6.92,0x303b46],[r-.68,6.22,0x4d5660],[r,4.9,0x818887],
      [r,1.5,0x596069],[r,-.68,0x222830],[-7.32,-.68,0x222830]
    ]){
      const p=pose(s,x);
      pos.push(p.x,y,p.z);
      colors.push(...tint.set(c).multiplyScalar((i%12===6 ? .62 : 1)*(1+f*.55)).toArray());
    }
    const n=pos.length/3-k;
    if(i)for(let j=k;j<k+n-1;j++)indices.push(j-n,j,j+1,j-n,j+1,j+1-n);
  }
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  shell.setIndex(indices);
  g.add(new T.Mesh(shell,material));
  const box=(...args)=>batch.place('solid',...args);
  const lamp=(...args)=>batch.place('lamp',...args);
  for(let s=begin;s<begin+SIZE;s+=6){
    const station=hall(s)===1;
    box(s,-2.02,6.74,6.98,.31,.2,0x202d39);
    if(s%12===0){
      box(s,-2.02,3.02,.32,7.13,.48,0x495261);
      box(s,-2.02,1.54,.34,.45,.50,0xc4b268);
      for(const l of [-4.05,0])lamp(s,l,6.51,.21,.13,3.84,0xfff4d6);
    }
    for(const side of [-1,1]){
      const l=side<0?-7.18:3.06;
      if(side>0&&hall(s+3)>0)continue;
      box(s,l,2.45,.16,6.04,.15,0x35404d);
      box(s+3,l,2.55,.12,.54,6.11,station?accent:0x424c5b);
      box(s+3,l,2.85,.14,.065,6.11,0xb3b8b4);
      for(const y of [.64,.86,1.08])box(s+3,l-side*.1,y,.13,.115,6.12,0x242d36);
      box(s,l-side*.16,1.02,.14,1.31,.12,0x87919b);
      if(s%12===0)lamp(s,l-side*.12,4.17,.18,.18,2.86,0xd0f7ff);
      else lamp(s,l-side*.18,1.47,.1,.11,.34,0xffae43);
    }
    if(sys!=='trtc')for(const x of [-4.05,0]){
      box(s+3,x,5.72,.065,.083,6.12,0x20292e);
      box(s,x,6.14,.12,.75,.15,0x657577);
    }
  }
}

function buildSection(begin,pose,trip,mats,geos){
  const {sys,path}=trip;
  const g=new T.Group(),batch=batches(pose,mats,geos);
  const box=(...a)=>batch.place('solid',...a);
  const [lon,lat]=path.at(begin+60);
  const rand=random(Math.floor(lon*50000+lat*14000)+begin);
  const metro=sys==='trtc',fast=sys==='thsr',high=metro||fast;
  const urban=metro||lat>24.92&&lon>121.37&&lon<121.67||lat<22.79&&lon<120.4||
    Math.abs(lat-24.14)<.07&&lon<120.76||Math.abs(lat-23.0)<.05&&lon<120.29;
  const nearest=path.stops.filter(st=>Math.abs(st.pos-(begin+60))<148);
  const platformAt=s=>nearest.some(st=>Math.abs(st.pos-s)<71);
  const gauge=sys==='tra'?.534:.718;
  strip(g,pose,begin,mats.ballast,[[-6.8,-5.8,-.79,-.29],[-5.8,1.85,-.29],[1.85,2.8,-.29,-.79]],2);
  const rails=[],sides=[],shadows=[];
  for(const track of [-4.05,0]){
    for(let i=0;i<200;i++){
      const s=begin+i*.60;
      box(s,track,-.213,2.46,.14,.235,high?0xbcbab0:rand()>.6?0xaea89a:0x918f86);
    }
    for(const l of [track-gauge,track+gauge]){
      rails.push([l-.042,l+.042,0]);
      sides.push([l-.07,l+.07,-.136],[l-.036,l-.036,-.14,0],[l+.036,l+.036,0,-.14]);
      shadows.push([l-.205,l+.025,-.14]);
    }
  }
  strip(g,pose,begin,mats.dark,sides);
  strip(g,pose,begin,mats.steel,rails);
  strip(g,pose,begin,mats.shadow,shadows);
  if(underground(trip,begin+SIZE/2)){
    tunnel(g,batch,pose,begin,nearest,mats.liner,sys);
    batch.finish(g);
    return g;
  }
  if(high){
    for(const l of [-6.3,2.28]){
      for(let i=0;i<SIZE;i+=6) {
        const s=begin+i+3;
        if(l>0&&platformAt(s))continue;
        box(s,l,.08,.26,1.3,6.08,0xa4acb1);box(s,l,.77,.32,.1,6.1,0xe8e6da);
        box(s,l,.99,.048,.06,6.1,0x666f7a);box(s,l,.91,.05,.31,.066,0x48535b);
      }
    }
  }
  if(!urban){
    strip(g,pose,begin,mats.crop,[[-35,-6.7,-.84],[2.7,32,-.84]],12);
  }
  const wires=[];
  const wire=(s,l,y,s2,l2,y2)=>{
    const a=pose(s,l),b=pose(s2,l2);
    wires.push(a.x,y,a.z,b.x,y2,b.z);
  };
  for(let s=begin;s<begin+SIZE;s+=40){
    if(!metro){
      const left=-6.93,right=platformAt(s)?9.76:3.12;
      for(const l of [left,right]){
        box(s,l,3.49,.18,8.44,.21,0x626f72);
        box(s,l,3.4,.10,8.36,.235,0xbec5bc);
        box(s,l,.17,.45,1.5,.48,0x949998);
        box(s,l,1.4,.205,.39,.254,0xefb845);
        box(s,l,1.42,.209,.125,.258,0x283334);
      }
      box(s,(left+right)/2,7.0,right-left+.37,.16,.22,0x637277);
      box(s,(left+right)/2,7.54,right-left+.37,.10,.17,0x788481);
      for(let j=0;j<=10;j++){
        const l=left+(right-left)*j/10;
        box(s,l,7.28,.055,.57,.1,0x5b6766);
        wire(s,l,7,s,l+(right-left)/10,7.54);
      }
      for(const l of [-4.05,0]){
        box(s,l,6.42,.059,1.12,.062,0x52656b);
        box(s,l,6.82,.148,.37,.148,0x396d65);
        box(s,l,5.97,1.65,.056,.062,0x687a7b);
        wire(s,l,5.72,s+40,l,5.72);wire(s,l,6.66,s+20,l,6.17);wire(s+20,l,6.17,s+40,l,6.66);
        for(const i of [0,10,20,30])wire(s+i,l,5.72,s+i,l,6.17+Math.abs(20-i)*.0245);
      }
      wire(s,left,7.68,s+40,left,7.68);
    }
    if(((s/40)%7===2)&&!platformAt(s)){
      box(s,2.1,1.7,.135,4.2,.135,0x687374);box(s,2.1,3.93,.46,1.33,.33,0x182327);
      for(let i=0;i<3;i++)box(s,2.1,4.34-i*.4,.22,.22,.36,i===0?0x30f9a2:0x392f2b);
    }
  }
  if(wires.length){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(wires,3));
    g.add(new T.LineSegments(geo,mats.wire));
  }
  const palette=[0xe8d4c3,0xf4e9d6,0xd0d8dd,0xe1ccb6,0xe5e4dd,0xdfc0ae,0xc2d0c7];
  for(const sign of [-1,1]){
    const base=sign===1?0:-4;
    for(let i=0;i<12;i++){
      const s=begin+i*10+rand()*4, near=platformAt(s)&&sign>0;
      const h=5+rand()*9;
      const l=base+sign*(near?14+rand()*8:6+rand()*(urban?8:20));
      if(!urban||rand()<.54){
        const turn=sign<0?1.06:-1.06;
        const y=high?-4.2:-.95;
        batch.place(rand()>.5?'tree':'alt',s,l,y+h*.5,h*.95,h,1,0xffffff,turn);
        batch.place('bushes',s,l*.89,y+1.15,7.4,2.9,1,0xe4e4c1,turn);
        box(s,l,y+.33,.24,2.4,.27,0x615544);
      }
      if(!high&&!near){
        const turn=sign<0?1.41:-1.41;
        batch.place('grass',s,base+sign*2.9,-.41,5.8,1.19,1,0xffffff,turn);
        batch.place('bushes',s+3,base+sign*(4+rand()),-.08,6+rand()*5,2.1,1,0xf4f0cf,turn);
      }
    }
    for(let row=0;row<(urban?3:1);row++){
      for(let i=0;i<6;i++){
        const s=begin+20*i+rand()*3;
        if(!urban&&rand()<.75)continue;
        const width=8+rand()*8,depth=9+rand()*9;
        const l=base+sign*((urban?20+row*22:31)+rand()*8);
        const floors=urban?3+Math.floor(rand()*(row?9:5)):2;
        const height=floors*3.36;
        const floor=high?-6:-1;
        const color=palette[Math.floor(rand()*palette.length)];
        const offset=rand()*.2-.1;
        for(let level=0;level<height;level+=13.44){
          const h=Math.min(height-level,13.44);
          batch.place('facade',s,l,floor+level+h/2,width,h,depth,color,offset);
        }
        const top=floor+height;
        box(s,l,top,width+.38,.39,depth+.4,rand()<.24?0x5a8392:0xa49c91,offset);
        box(s+1,l,top+1.32,width*.43,2.67,depth*.44,color,offset);
        box(s-1,l+1,top+3.28,1.83,1.4,1.83,0xa4b1b3);
        if(urban)box(s+1,l-1,top+3,.095,6,.095,0x525b62);
      }
    }
  }
  batch.finish(g);
  return g;
}

export function disposeTree(root,shared=new Set()){
  const used=new Set();
  const drop=obj=>{
    if(!obj||used.has(obj)||shared.has(obj))return;
    used.add(obj);obj.dispose?.();
  };
  root.traverse(o=>{
    if(o.isInstancedMesh)drop(o);
    drop(o.geometry);
    for(const mat of Array.isArray(o.material)?o.material:[o.material]){
      if(!mat||shared.has(mat))continue;
      for(const v of Object.values(mat))if(v?.isTexture)drop(v);
      drop(mat);
    }
  });
  root.removeFromParent();
}

function horizon(mats){
  const g=new T.Group();
  // Cylindrical panorama and two layers of distant, uneven mountain ridges.
  const sky=new T.Mesh(new T.CylinderGeometry(850,850,1350,96,1,true),mats.sky);
  sky.position.y=636;sky.renderOrder=-10;
  mats.sky.map.wrapS=T.MirroredRepeatWrapping;
  mats.sky.map.repeat.x=2;
  g.add(sky);
  for(let j=0;j<2;j++){
    const radius=690-j*145,n=400;
    const geo=new T.CylinderGeometry(radius,radius,1,n,1,true);
    const pos=geo.getAttribute('position'),colors=[];
    const rand=random(13+j);
    for(let i=0;i<pos.count;i++){
      const a=(i%(n+1))*2*Math.PI/n;
      const h=radius*(.115+.052*Math.sin(a*4+2*j)+.027*Math.sin(a*11+j)+.009*Math.sin(a*34+j)+.013*rand());
      const top=pos.getY(i)>0;
      pos.setY(i,top?h*(j?.64:1):-38);
      const color=new T.Color(top?(j?0x4f8e8a:0x6699bb):0xc3dedd);
      colors.push(...color.multiplyScalar(top?.90+.1*rand():1).toArray());
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false})));
  }
  return g;
}

export function createCorridor(scene,trip,net,asset,refresh){
  const pose=alignment(trip.path,trip.sys);
  const mats=surfaces(asset,refresh);
  const plane=new T.PlaneGeometry(1,1);
  const geos={box:new T.BoxGeometry(),bushes:plane,grass:plane};
  for(const [i,key] of ['tree','alt'].entries()){
    const geo=plane.clone(),uv=geo.getAttribute('uv');
    for(let p=0;p<uv.count;p++)uv.setX(p,(uv.getX(p)+i)*.5);
    geos[key]=geo;
  }
  mats.alt=mats.tree;
  const shared=new Set([...Object.values(mats),...Object.values(geos)]);
  const sky=horizon(mats);
  const ground=new T.Mesh(new T.PlaneGeometry(1600,1600),mats.ground);
  ground.rotation.x=-Math.PI/2;
  ground.position.y=trip.sys==='tra'?-.96:-6.1;
  const root=new T.Group();
  root.add(ground,sky);scene.add(root);
  const parts=new Map(),platforms=new Map();
  const daylight=scene.fog?.color.clone(),night=new T.Color(0x131c29);
  const density=scene.fog?.density,background=scene.background;
  let last;
  function update(s){
    const c=pose(s);
    sky.position.set(c.x,0,c.z);
    ground.position.x=c.x;ground.position.z=c.z;
    const k=Math.floor(s/SIZE);
    if(last===k)return;
    last=k;
    const enclosed=underground(trip,k*SIZE+SIZE/2);
    // Keep the outdoor environment visible beyond actual tunnel portals.
    const deep=enclosed&&underground(trip,(k-2.5)*SIZE)&&underground(trip,(k+5.5)*SIZE);
    sky.visible=ground.visible=!deep;
    scene.background=deep?night:background;
    if(scene.fog){
      scene.fog.color.copy(enclosed?night:daylight);
      scene.fog.density=enclosed ? .012 : density;
    }
    for(const [i,g] of parts)if(i<k-3||i>k+5){
      disposeTree(g,shared);parts.delete(i);
    }
    for(let i=k-3;i<=k+5;i++){
      if(parts.has(i))continue;
      const start=i*SIZE;
      // Local matrices preserve centimetre-sized details even after 300 km.
      const origin=pose(start);
      const section=buildSection(start,(p,l)=>{
        const v=pose(p,l);v.x-=origin.x;v.z-=origin.z;return v;
      },trip,mats,geos);
      section.position.set(origin.x,0,origin.z);
      parts.set(i,section);root.add(section);
    }
    for(const st of trip.path.stops){
      const inRange=st.pos>k*SIZE-300&&st.pos<k*SIZE+650;
      if(!inRange&&platforms.has(st)){
        disposeTree(platforms.get(st));platforms.delete(st);
      }else if(inRange&&!platforms.has(st)){
        const p=pose(st.pos);
        const accent=net.metro.colors[st.id.match(/^[A-Z]+/)?.[0]];
        const model=createPlatform(trip.sys,st.name,net.st[trip.sys][st.id][1],1,accent);
        model.position.set(p.x,0,p.z);model.rotation.y=p.yaw;
        platforms.set(st,model);root.add(model);
      }
    }
  }
  return {pose,update,lighting(light,rain){
    const dark=light==='night',warm=light==='sunset';
    const tint=dark?0x365582:warm?0xffad83:rain?0x9cadbc:0xffffff;
    sky.traverse(obj=>obj.material?.color?.setHex(tint));
    background.setHex(dark?0x162747:warm?0xfbc491:rain?0x9ebacb:0xc6e8f8);
    if(scene.fog.density===density)scene.fog.color.copy(background);
  },dispose(){
    disposeTree(root,shared);
    const textures=new Set();
    for(const item of shared){
      if(item.map)textures.add(item.map);
      item.dispose();
    }
    for(const t of textures){if(t.image)t.image.onload=null;t.dispose();}
  }};
}
