// The tabletop is the XZ plane. All track, camera and rolling stock dimensions
// are in mm. Only the connector handles and tap tolerance use screen pixels.
import * as T from 'three';
import {BED_MM,GAUGE_MM,GAUGE_CAR_STEP,GAUGE_END,geometry,inspectGauge,sampleGauge,gaugeCapacity} from './model-gauge.mjs?v=2027010501';

const pi=Math.PI,rad=pi/180,clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
const iron=0x29333b,brass=0xc68f48,steel=0xb6c7cc,cream=0xfff3d5,teal=0x105453,orange=0xf07135;
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const shift=(p,u,v)=>{
  const a=p.angle*rad,s=Math.sin(a),c=Math.cos(a);
  return {x:p.x+u*c-v*s,y:p.y+u*s+v*c};
};
function distance(p,a,b){
  const x=b.x-a.x,y=b.y-a.y;
  const t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
  return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t);
}

function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// Book-matched walnut, a thin boxwood measuring rule and engraved grid.
// The scale stays true when the physical size of the workbench changes.
function timber(width,height){
  const r=random(1953);
  const w=clamp(Math.round(2048*width/Math.max(width,height)),256,2048);
  const h=clamp(Math.round(2048*height/Math.max(width,height)),256,2048);
  return texture(w,h,(g,w,h)=>{
    const image=g.createImageData(w,h),data=image.data;
    for(let y=0;y<h;y++){
      const z=y*1024/h,panel=Math.floor(z/128);
      const tint=8*Math.sin(panel*5.6)+7*(r()-.5);
      for(let x=0;x<w;x++){
        const u=x*2/w-1,v=y*2/h-1;
        const vein=z+4.6*Math.sin(u*4.2+panel*2)+2.1*Math.sin(u*7-z*.09);
        const k=tint+10*(r()-.5)+4*Math.sin(vein*.22)+7*Math.sin(vein*1.99)-14*(u*u+v*v);
        const i=(y*w+x)*4;
        data[i]=171+k;data[i+1]=113+k*.87;data[i+2]=67+k*.61;data[i+3]=255;
      }
    }
    g.putImageData(image,0,0);
    for(let j=0;j<350;j++){
      const x=r()*w,y=r()*h;
      g.strokeStyle=j%2?'#57220930':'#f3c07f44';g.lineWidth=.3+r();
      g.beginPath();g.moveTo(x,y);
      g.bezierCurveTo(x+25,y+2,x+80,y-5,x+60+r()*320,y+r()*9-4);g.stroke();
    }
    for(let i=1;i<8;i++){
      g.fillStyle='#42200d44';g.fillRect(0,h*i/8,w,1);
      g.fillStyle='#ffe2b324';g.fillRect(0,h*i/8+1,w,1);
    }
    function ruler(length,span){
      // Limit work for large imported boards and keep scales legible.
      const step=10*Math.max(1,Math.ceil(length/(span*2)));
      for(let mm=0;mm<length;mm+=step){
        const x=Math.round(mm*span/length);
        if(mm%(step*5)===0){
          g.fillStyle=mm%(step*10)===0?'#3a200f44':'#36180024';g.fillRect(x,0,1,2048);
        }
        const size=mm%(step*10)===0?17:mm%(step*5)===0?11:6;
        g.fillStyle='#502208ad';g.fillRect(x,0,2,size);
        if(size===17&&mm){
          g.font='bold 14px monospace';g.fillText(String(mm),x+4,16);
        }
      }
    }
    ruler(width,w);g.translate(w,0);g.rotate(pi/2);ruler(height,h);
  });
}

// Shared prototype meshes. A batch has one draw call per material and
// primitive, regardless of sleeper, wheel or window count.
function workshop(){
  const owned=new Set(),own=o=>{owned.add(o);return o;};
  const cube=own(new T.BoxGeometry()),disk=own(new T.CylinderGeometry(1,1,1,12));
  const ball=own(new T.IcosahedronGeometry(1)),cone=own(new T.ConeGeometry(1,1,8));
  const plane=own(new T.PlaneGeometry());
  const lit=own(new T.MeshLambertMaterial()),metal=own(new T.MeshPhongMaterial({shininess:52,specular:0x99928a}));
  const light=own(new T.MeshBasicMaterial());
  const soft=own(texture(64,64,g=>{
    const blur=g.createRadialGradient(32,32,0,32,32,32);
    blur.addColorStop(0,'#fff');blur.addColorStop(.42,'#ffffff9f');blur.addColorStop(1,'#fff0');
    g.fillStyle=blur;g.fillRect(0,0,64,64);
  }));
  const shadow=own(new T.MeshBasicMaterial({map:soft,transparent:true,opacity:.65,depthWrite:false}));
  const stone=own(texture(128,128,(g,w,h)=>{
    const r=random(652);g.fillStyle='#83796d';g.fillRect(0,0,w,h);
    for(let j=0;j<4000;j++){
      g.fillStyle=['#504d48','#b1aca4','#817261','#615f5e','#797775'][j%5];
      g.fillRect(r()*w,r()*h,1+r()*3,1+r()*2);
    }
  }));
  stone.wrapS=stone.wrapT=T.RepeatWrapping;
  const bed=own(new T.MeshLambertMaterial({map:stone,side:T.DoubleSide}));
  const nickel=own(new T.MeshPhongMaterial({color:0xa8a399,specular:0xa09d96,shininess:32}));
  const marker=own(new T.MeshBasicMaterial({transparent:true,opacity:.82,depthWrite:false,depthTest:false}));
  const matrix=new T.Object3D(),paint=new T.Color();
  function batch(parent){
    const sets=new Map();
    function put(geo,mat,c,x,y,z,w,h,d,yaw=0,roll=0,pitch=0){
      const key=geo.id+'-'+mat.id;
      if(!sets.has(key))sets.set(key,{geo,mat,values:[]});
      matrix.position.set(x,y,z);matrix.rotation.set(pitch,yaw,roll,'YXZ');matrix.scale.set(w,h,d);
      matrix.updateMatrix();
      sets.get(key).values.push([matrix.matrix.clone(),c]);
    }
    function flush(){
      for(const {geo,mat,values} of sets.values()){
        const mesh=new T.InstancedMesh(geo,mat,values.length);
        for(let i=0;i<values.length;i++){
          mesh.setMatrixAt(i,values[i][0]);mesh.setColorAt(i,paint.setHex(values[i][1]));
        }
        mesh.castShadow=mesh.receiveShadow=mat===lit||mat===metal;
        if(mat===marker)mesh.renderOrder=2;
        parent.add(mesh);
      }
      sets.clear();
    }
    return {flush,put,box:(...a)=>put(cube,lit,...a),alloy:(...a)=>put(cube,metal,...a),
      post:(c,x,y,z,r,h,roll=0,pitch=0)=>put(disk,lit,c,x,y,z,r,h,r,0,roll,pitch),
      leaf:(...a)=>put(ball,lit,...a),spire:(...a)=>put(cone,lit,...a),
      lamp:(...a)=>put(cube,light,...a),mark:(...a)=>put(cube,marker,...a),
      shade:(x,z,w,d,y=.08)=>put(plane,shadow,0x27160f,x,y,z,w,d,1,0,0,-pi/2)};
  }
  // Dynamic sweeps and deck textures belong to their group. Instanced
  // rolling stock shares the workshop's prototypes across layout changes.
  function clear(group){
    group.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.geometry&&!owned.has(o.geometry))o.geometry.dispose();
      if(o.material&&!owned.has(o.material)){
        if(o.material.map&&!owned.has(o.material.map))o.material.map.dispose();
        o.material.dispose();
      }
    });
    group.clear();
  }
  return {batch,bed,nickel,plane,clear,dispose(){for(const item of owned)item.dispose();owned.clear();}};
}

function deck(parent,kit,width,height){
  const b=kit.batch(parent),x=width/2,z=height/2;
  const material=new T.MeshPhongMaterial({map:timber(width,height),shininess:21,specular:0x271810});
  const board=new T.Mesh(kit.plane,material);
  board.position.set(x,0,z);board.rotation.x=-pi/2;board.scale.set(width,height,1);
  board.receiveShadow=true;parent.add(board);
  b.box(0x542c1a,x,-21,z,width+24,41,height+24);
  b.box(0x281f19,x,-47,z,width+15,14,height+15);
  for(const side of [-1,1]){
    const end=z+side*(z+6),wall=x+side*(x+6);
    b.box(0x9c5627,x,-2,end,width+24,10,12);
    b.box(0x9c5627,wall,-2,z,12,10,height);
    b.alloy(brass,x,3.1,end,width+24,.8,2);
    b.alloy(brass,wall,3.1,z,2,.8,height);
    b.alloy(brass,x,-27,z+side*(z+12),width+24,2,1);
    b.alloy(brass,x+side*(x+12),-27,z,1,2,height+24);
    for(const s of [-1,1]){
      b.alloy(brass,x+s*(x-9),4,end,42,2,12);
      b.alloy(brass,wall,4,z+s*(z-15),12,2,30);
      b.post(iron,wall,5.3,end,3.5,1);
      b.alloy(steel,wall,6,end,4.6,.5,.85,side*.7);
    }
  }
  b.box(0x173a39,x,-71,z,width+4800,24,height+4800);b.shade(x,z,width*1.7,height*1.72,-58.9);
  b.flush();
}

// Sweep the ballast shoulder and nickel-silver rail sections along the
// engine's tangents. The rail faces, not their centres, are 9 mm apart.
function sweep(parent,material){
  const pos=[],uv=[],indices=[];
  function strip(path,profile,lift=0){
    let prev,run=0;
    for(const p of path){
      if(prev)run+=Math.hypot(p.x-prev.x,p.y-prev.y);
      for(let k=0;k<profile.length;k++){
        const [side,h]=profile[k],q=shift(p,0,side),n=pos.length/3,a=n-profile.length;
        pos.push(q.x,h+lift,q.y);uv.push(run/23,side/23);
        if(prev&&k)indices.push(a-1,a,n-1,n-1,a,n);
      }
      prev=p;
    }
  }
  function finish(){
    if(!indices.length)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;parent.add(mesh);
  }
  return {strip,finish};
}
function walk(path,interval,fn){
  let d=interval*.5;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    const angle=Math.atan2(dy,dx)/rad;
    for(;d<len;d+=interval)fn({x:a.x+d*dx/len,y:a.y+d*dy/len,angle});
    d-=len;
  }
}
function rails(parent,kit,items){
  const b=kit.batch(parent),gravel=sweep(parent,kit.bed),metal=sweep(parent,kit.nickel);
  const half=BED_MM/2,r=random(2027);
  for(const {piece,paths,ports} of items){
    for(const [branch,path] of paths.entries()){
      const lift=branch?.064:0;
      gravel.strip(path,[[-half,0],[-9,3],[9,3],[half,0]],lift);
      for(const side of [-1,1]){
        const c=side*(GAUGE_MM/2+.54);
        metal.strip(path,[[c-1,3.9],[c-1,4.35],[c-.27,4.42],[c-.27,5.25],[c-.54,5.3],
          [c-.54,5.87],[c+.54,5.87],[c+.54,5.3],[c+.27,5.25],[c+.27,4.42],[c+1,4.35],[c+1,3.9]],lift);
      }
      walk(path,6.3,p=>{
        if(branch&&Math.hypot(p.x-piece.x,p.y-piece.y)<64)return;
        const angle=-p.angle*rad;
        b.box([0x483831,0x563e2f,0x604638][Math.floor(r()*3)],p.x,3.51+lift,p.y,2.32,1.2,16.7,angle);
        for(const side of [-1,1]){
          const q=shift(p,0,side*6.07);
          b.box(iron,q.x,4.28+lift,q.y,1.33,.5,1.18,angle);
        }
      });
    }
    for(const p of ports){
      const q=shift(p,-1.51,0);
      b.box(0x141b20,q.x,3.31,q.y,1.3,.42,21,-p.angle*rad);
      for(const s of [-1,1]){
        const u=shift(p,-1.9,s*5.08);
        b.alloy(brass,u.x,4.54,u.y,3.8,.93,2.23,-p.angle*rad);
      }
    }
    if(paths.length>1){
      const s=Math.sign(Math.sin((paths[1][2].angle-piece.angle)*rad));
      const motor=shift(piece,56,-s*12);
      b.box(iron,motor.x,4,motor.y,27,5,5,-piece.angle*rad);
      b.lamp(piece.branch?0xffa13b:0x7bffe0,motor.x,6.8,motor.y,13,1,3,-piece.angle*rad);
      // A separate movable tongue points into the active road.
      for(const side of [-1,1]){
        const p=shift(piece,36,side*4+(piece.branch?1.8*s:0));
        b.alloy(0xebb769,p.x,5.3,p.y,45,.89,.85,-piece.angle*rad-(piece.branch?.073*s:0));
      }
    }
  }
  b.flush();gravel.finish();metal.finish();
}

function highlight(parent,kit,paths,color,ghost){
  const b=kit.batch(parent);
  for(const path of paths){
    for(let j=1;j<path.length;j++){
      const a=path[j-1],p=path[j],dx=p.x-a.x,dy=p.y-a.y;
      const x=(a.x+p.x)/2,z=(a.y+p.y)/2,yaw=-Math.atan2(dy,dx),len=Math.hypot(dx,dy);
      for(const side of [-1,1]){
        const v=side*(ghost?5:13);
        b.mark(color,x+Math.sin(yaw)*v,6.4,z+Math.cos(yaw)*v,len+.3,.45,ghost?4.4:8.4,yaw);
      }
    }
    if(ghost)walk(path,13,p=>b.mark(color,p.x,5,p.y,4,1,23,-p.angle*rad));
  }
  b.flush();
}

// An optional island platform clips onto a long straight. The bench,
// hanging clock and platform figures share the rail's local coordinate frame.
function station(parent,kit,origin){
  const group=new T.Group(),b=kit.batch(group);
  group.position.set(origin.x,0,origin.y);group.rotation.y=-origin.angle*rad;parent.add(group);
  b.shade(0,0,260,79);
  b.box(0x605f55,0,5,0,210,10,42);
  b.box(0xd9c8a8,0,11,0,211,3,45);
  for(const s of [-1,1]){
    b.box(0xec9518,0,12.75,s*19,208,.68,3);
    for(let i=-16;i<=16;i++){
      b.box(cream,i*6.3,12.7,s*21.5,4,.54,1.4);
      b.box(0x8b7f68,i*6.3,5,s*21,5.9,7,.5);
    }
    b.box(0x205f59,0,49,s*12,154,2.3,26,0,0,.23*s);
    for(let i=-18;i<=18;i++)b.box(0x509581,i*4.12,50.1,s*12,.78,.77,26,0,0,.23*s);
    b.box(cream,0,45,s*24.8,155,3.1,1.85);
    b.lamp(0xffdc80,0,43.2,s*24.9,148,.69,1.52);
    for(const x of [-67,-24,24,67]){
      b.box(0x873d2d,x,29,s*9,2.2,33,2.2);
      b.box(0xe4c29a,x,42,s*14,2.4,1.86,15,0,0,.58*s);
      b.box(0x978c77,x,15,s*9,3.9,5,3.9);
    }
    for(const x of [-44,44]){
      b.box(0x9f542a,x,17,s*5,25,1.6,5.3);
      b.box(0xcd7d43,x,20,s*2.5,25,5,1);
      for(const d of [-1,1])b.box(iron,x+d*8.7,14.5,s*5,2,4,4);
    }
    const map=texture(256,96,g=>{
      g.fillStyle='#fef6e1';g.fillRect(0,0,256,96);
      g.fillStyle='#054f51';g.fillRect(0,67,256,29);g.textAlign='center';
      g.font='900 51px sans-serif';g.fillText('花　谷',128,54);
      g.fillStyle='#fffcec';g.font='700 22px sans-serif';g.fillText('H U A   G U',128,90);
    });
    const sign=new T.Mesh(kit.plane,new T.MeshBasicMaterial({map}));
    sign.position.set(0,40,26*s);sign.rotation.y=s<0?pi:0;sign.scale.set(29,11,1);group.add(sign);
    b.post(iron,s*86,27,0,1.3,29);
    b.post(iron,s*86,41,0,6,4,0,pi/2);
    b.post(cream,s*86,41,0,5.1,4.2,0,pi/2);
    for(const d of [-1,1]){
      b.box(iron,s*86,42.6,d*2.2,.55,3.7,.6);
      b.box(iron,s*86+1.34,40.3,d*2.2,3,.53,.6,0,-.48);
    }
  }
  b.alloy(0x29675e,0,52,0,156,2,4);
  for(const [i,x] of [-77,-58,-49,-39,-19,-12,15,38,48,73].entries()){
    const z=(i%3?1:-1)*(13+(i%2?0:2));
    b.shade(x,z,12,8,12.7);
    for(const s of [-1,1])b.box(iron,x+s,15,z,1.25,5.5,1.6);
    b.box([teal,orange,0x586591,0xa94628,cream][i%5],x,20,z,3.8,5.7,2.9);
    b.leaf(0xf0bd89,x,24.2,z,1.82,2,1.85);b.leaf(iron,x,25.2,z,1.84,1.31,1.93);
    if(!(i%3))b.box(0x5b4637,x+3,15,z,2.1,4.8,3.8);
  }
  b.flush();
}

function village(parent,kit,board,items){
  const spans=[];
  for(const {paths} of items)for(const path of paths)
    for(let i=1;i<path.length;i++)spans.push([path[i-1],path[i]]);
  const {width:w,height:h}=board,b=kit.batch(parent),r=random(2345);
  const occupied=[];
  function clear(x,y,reach){
    if(Math.min(x,y,w-x,h-y)<reach||occupied.some(p=>Math.hypot(p.x-x,p.y-y)<reach+p.reach))return false;
    if(spans.some(([a,c])=>distance({x,y},a,c)<reach+19))return false;
    occupied.push({x,y,reach});return true;
  }
  // Try the inside as well on narrow tables where the platform cannot
  // fit between the outer rail and the edge of the wood.
  platform:for(const side of [-49,49])for(const {piece} of items){
    if(piece.part!=='S248')continue;
    const spots=[-111,-74,-37,0,37,74,111].map(dx=>shift(piece,124+dx,side));
    if(!spots.every(p=>Math.min(p.x,p.y,w-p.x,h-p.y)>31&&
        !spans.some(([a,c])=>distance(p,a,c)<47)))continue;
    for(const p of spots)occupied.push({...p,reach:37});
    station(parent,kit,{...spots[3],angle:piece.angle});break platform;
  }
  function tree(x,z,height,pink=false){
    b.shade(x,z,height*1.55,height*.95);
    b.post(0x523424,x,height*.37,z,height*.059,height*.72);
    for(let i=0;i<6;i++){
      const a=i*2.4,t=height*(.21+.061*r()),d=i===5?0:height*.196;
      const c=(pink?[0xe98987,0xffb0a3,0xffccc0]:[0x2e5b38,0x608032,0x96a43c])[i%3];
      b.leaf(c,x+d*Math.sin(a),height*(.51+i*.068),z+d*Math.cos(a),t,t*1.17,t,a);
    }
  }
  function house(x,z,roof){
    b.shade(x,z,143,96);
    b.box(0xa68b6c,x,2,z,91,4,59);b.box(cream,x,18,z,79,30,43);
    b.box(0x994628,x,8,z,80,9,44);
    for(const sign of [-1,1]){
      const side=z+sign*22;
      b.box(teal,x,16,side,12,25,2);
      b.box(roof,x,36,z+sign*14,92,4,32,0,0,.426*sign);
      for(let k=-8;k<=8;k++)b.box(0x713932,x+k*5.23,38,z+sign*14,1.2,1.1,32,0,0,.426*sign);
      for(const dx of [-28,-15,15,28]){
        b.box(iron,x+dx,21,side,11,14,2);b.lamp(0xffcb79,x+dx,21,side+sign*1.1,8.3,10,.5);
        b.box(0x654535,x+dx,21,side+sign*1.5,.9,12,.5);
      }
      b.box(0x3b2b21,x,29,z+sign*23,85,2,3);
    }
    b.box(iron,x,43,z,96,4,4);b.post(steel,x+22,45,z,4,11);
    b.box(0xab3220,x,29,z+30,33,2,17,0,0,.26);
    for(let i=-3;i<=3;i+=2)b.box(cream,x+i*4.72,30.2,z+30,4.65,1,17,0,0,.26);
  }
  // Removable scenic bases. A footprint is never kept under a newly laid
  // section, even if the only obstruction is a turnout's unused branch.
  for(const [u,v,c] of [[.44,.334,0x993722],[.56,.362,teal],[.43,.676,0x405056],[.775,.486,0xad4532]]){
    const x=w*u,z=h*v;
    if(!clear(x,z,73))continue;
    b.box(0x6b733a,x,1,z,118,2,75);house(x,z,c);
    for(const side of [-1,1])tree(x+side*51,z+side*13,33+r()*11,side===1);
  }
  for(const [u,v] of [[.125,.158],[.907,.835],[.30,.53],[.69,.526],[.113,.86],[.893,.153]]){
    const x=w*u,z=h*v;
    if(!clear(x,z,66))continue;
    b.leaf(0x526333,x,-2.3,z,63,5,46);
    for(let k=0;k<6;k++){
      const angle=k*2.4;
      tree(x+36*Math.sin(angle),z+25*Math.cos(angle),25+r()*34,k%4===0);
    }
  }
  b.flush();
}

// Bodies are aligned to a chord between bogie
// centres, so a long coach overhangs a curve instead of bending with it.
function carriage(parent,kit,ends){
  const car=new T.Group(),b=kit.batch(car);
  parent.add(car);
  b.shade(0,0,141,34,3.64);
  b.box(iron,0,11,0,111,4,17);
  b.box(0x1d252d,0,8,0,41,5,13);
  b.box(cream,0,18.6,0,109,13.7,18.5);
  b.box(teal,0,22,0,109.2,7.8,18.65);
  b.box(0xe7d9be,0,26.2,0,108,2.3,18.9);
  b.box(steel,0,27.6,0,105,1.3,16);
  for(const side of [-1,1]){
    const z=side*9.41;
    b.box(orange,0,16,z,108,2.2,.52);
    b.box(0x2d5455,0,13.4,z,109,1,.37);
    b.alloy(0x9eadaf,0,27,z*.88,107,1.85,2.42,0,0,.52*side);
    b.alloy(steel,0,25.52,z,109,.46,.36);
    for(let i=-5;i<=5;i++){
      const x=i*9.2;
      if(Math.abs(i)===3){
        b.box(0xc6c6b9,x,19.4,z,7.6,12.7,.42);
        b.box(0x34606b,x,21.9,z+side*.3,5.5,5.4,.5);
        b.alloy(iron,x,19.3,z+side*.6,.6,12,.33);
        b.lamp(0xff9e45,x+2.9,19.3,z+side*.78,.7,.92,.25);
        b.alloy(0x767775,x,11.9,z,7.9,.52,1.65);
      }else{
        b.box(iron,x,21.7,z,8,6,.42);
        b.box(0x74adb1,x,22.2,z+.3*side,7,4.3,.55);
        b.lamp(i%3?0xfdd28e:0xffe7b8,x,20.1,z+.59*side,6.8,.78,.22);
        b.box(0x46666e,x,22,z+.7*side,.47,4.12,.22);
      }
    }
    b.box(iron,side*34,9,0,17,4,13);
    for(const x of [side*29,side*39]){
      b.post(iron,x,8.2,0,2.45,13.2,0,pi/2);
      for(const d of [-1,1])b.post(steel,x,8.2,d*6.7,1.22,.5,0,pi/2);
    }
    b.box(0x9a9d98,side*26,29.3,0,19,2.3,12);
    for(let i=-3;i<=3;i++)b.alloy(0x4f6666,side*26+i*2.25,30.5,0,.9,.34,10);
    b.box(iron,side*55.5,11,0,5,2.2,4.6);
    b.alloy(teal,side*43,28.6,0,7,.55,16);
  }
  for(const end of ends){
    b.box(teal,end*55.1,18,0,2,15,18);
    b.box(iron,end*56.1,21,0,1.2,7,15);
    b.box(0x507580,end*56.9,21,0,.4,5,13);
    b.box(teal,end*57.2,21,0,.4,5,.86);
    b.box(orange,end*56.4,15,0,1,3,18);
    b.alloy(0x394b4d,end*55.7,10.8,0,2.2,4.8,15.1);
    for(const side of [-1,1]){
      b.box(iron,end*57,14.85,side*5.9,.74,3.35,3.6);
      b.lamp(end>0?0xfff8be:0xff3519,end*57.45,15,side*5.9,.75,1.9,2);
      b.alloy(iron,end*57.4,19.6,side*3,.22,.34,4.8,0,0,side*.54);
      b.alloy(steel,end*53,16,side*9.6,.35,6.1,.38);
    }
    b.lamp(0xffc45c,end*56.6,25.2,0,.7,1,6);
  }
  if(!ends.length){
    for(const s of [-1,1]){
      b.alloy(iron,0,31,s*3,19,.71,.71,0,.24);
      b.alloy(iron,1,35,s*3,13,.65,.65,0,-.36);
    }
    b.box(iron,-5,37,0,1,1,11);
  }
  b.flush();return car;
}

// Depth-dependent blur keeps the nearest track sharp without a second
// geometry pass. Overhead construction is always sampled at full resolution.
function macroLens(renderer){
  if(!renderer.capabilities.isWebGL2)return null;
  const rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
  const u={film:{value:rt.texture},depth:{value:rt.depthTexture},stepSize:{value:new T.Vector2()},
    focus:{value:0},scale:{value:0}};
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms:u,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 v;
      uniform float focus,scale;
      uniform vec2 stepSize;
      uniform sampler2D film,depth;
      void main(){
        float z=texture2D(depth,v).x;
        float blur=smoothstep(.12,.82,abs(z-focus)*scale);
        vec3 rgb=texture2D(film,v).rgb*3.;
        vec2 axis=vec2(1.,0.);
        for(int i=0;i<8;i++){
          vec2 a=axis*stepSize*(.4+blur*sqrt(float(i)+1.)*2.5);
          vec3 s=texture2D(film,v+a).rgb;
          rgb+=s+max(vec3(0.),s-.72)*.25;
          axis=mat2(-.737,-.675,.675,-.737)*axis;
        }
        vec2 d=v-.5;
        gl_FragColor=vec4(rgb*(1.-.53*dot(d,d))/11.,1.);
        #include <colorspace_fragment>
      }`
  }));
  mesh.frustumCulled=false;
  const eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  return {draw(scene,camera,dist){
    const {width:w,height:h}=renderer.domElement;
    rt.setSize(w,h);
    u.focus.value=(dist-camera.near)/(camera.far-camera.near);
    u.scale.value=(camera.far-camera.near)/Math.min(camera.top*2,camera.right*2);
    u.stepSize.value.set(1/w,1/h);
    renderer.setRenderTarget(rt);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(mesh,eye);
  },dispose(){rt.dispose();mesh.material.dispose();mesh.geometry.dispose();}};
}

export function createGaugeView(canvas,{choose}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x183738);
  const coarse=matchMedia('(pointer:coarse)').matches;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const lens=macroLens(renderer),kit=workshop(),scene=new T.Scene();
  const table=new T.Group(),track=new T.Group(),guide=new T.Group(),rolling=new T.Group();
  const cam=new T.OrthographicCamera(-1,1,1,-1,.1,6000);
  const sun=new T.DirectionalLight(0xffe4c0,2.65);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(coarse?1024:1536);sun.shadow.normalBias=.26;sun.shadow.bias=-.00014;
  const headlight=new T.SpotLight(0xffd58b,0,111,.56,.74,1.5);
  scene.add(table,track,guide,rolling,headlight,headlight.target,sun,sun.target,
    new T.HemisphereLight(0xfff7e8,0xa9cce4,1.84));
  // Cache the two cab cars, the double-ended railcar and only the trailers
  // a player actually uses. A change in length reuses the existing meshes.
  const cars=new Map();
  let stock=[];
  function compose(count){
    for(const car of cars.values())car.visible=false;
    stock=Array.from({length:count},(_,i)=>{
      const key=count===1?'single':!i?'lead':i===count-1?'tail':i;
      if(!cars.has(key)){
        const ends=key==='single'?[1,-1]:key==='lead'?[1]:key==='tail'?[-1]:[];
        cars.set(key,carriage(rolling,kit,ends));
      }
      const car=cars.get(key);
      car.visible=true;
      return car;
    });
    canvas.dataset.cars=count;
  }
  const ring=new T.RingGeometry(.52,1,32).rotateX(-pi/2);
  const dots=new T.InstancedMesh(ring,new T.MeshBasicMaterial({depthTest:false,depthWrite:false}),1539);
  dots.renderOrder=3;dots.frustumCulled=false;dots.count=0;
  scene.add(dots);
  const matrix=new T.Matrix4(),tint=new T.Color(),aim=new T.Vector3(),nose=new T.Vector3();
  const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0),cursor=new T.Vector3();
  let W=0,H=0,width=1,height=1,signature,items=[],ends=[],selection,plan;
  let mode='top',turn=false,mm=1,zoom=1,panX=0,panY=0,yaw=.51,elevation=.49,close=1;
  let route=null,speed=0,position=0,direction=1,number=0,frame=0,last=0,dirty=true,disposed=false;
  const wake=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(draw);};
  function resize(){
    const r=canvas.getBoundingClientRect();
    width=Math.max(1,r.width);height=Math.max(1,r.height);
    const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt((coarse?1300000:2600000)/(width*height)));
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    const rotate=(W>H)!==(width>height);
    if(turn!==rotate){turn=rotate;panX=panY=0;}
    const across=turn?H:W,along=turn?W:H;
    mm=zoom*Math.min(width/(across+58),height/(along+58));
    const mx=Math.max(0,((across+50)*mm-width)/2),my=Math.max(0,((along+50)*mm-height)/2);
    panX=clamp(panX,-mx,mx);panY=clamp(panY,-my,my);
    Object.assign(canvas.dataset,{turn:turn?'1':'0',mm,
      ox:r.left+width/2+panX+(turn?H:-W)*mm/2,oy:r.top+height/2+panY-(turn?W:H)*mm/2});
    wake();
  }
  function fit(){
    zoom=close=1;panX=panY=0;
    yaw=.51;elevation=.49;
    resize();
  }
  function update(board,selected=null,preview=null){
    const changed=W!==board.width||H!==board.height;
    W=board.width;H=board.height;
    if(changed){
      kit.clear(table);deck(table,kit,W,H);fit();
      const size=Math.hypot(W,H)*.54+50;
      sun.target.position.set(W/2,0,H/2);sun.position.set(W/2-size,size*1.65,H/2+size*.75);
      Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,far:4*size});
      sun.shadow.camera.updateProjectionMatrix();
    }
    const key=JSON.stringify(board.pieces);
    if(changed||key!==signature){
      signature=key;kit.clear(track);
      items=board.pieces.map(piece=>({piece,...geometry(piece)}));ends=inspectGauge(board).open;
      rails(track,kit,items);village(track,kit,board,items);dirty=true;
    }
    selection=selected;plan=preview;
    kit.clear(guide);
    const picked=items.find(t=>t.piece.id===selected?.id);
    for(const item of items)if(item.paths.length>1){
      // A green route line shows the switch position even at whole-table scale.
      const active=item.paths[item.piece.branch];
      const b=kit.batch(guide);
      walk(active,12,p=>b.mark(0x70ffb1,p.x,6.8,p.y,9,.52,3.12,-p.angle*rad));
      b.flush();
    }
    if(picked)highlight(guide,kit,picked.paths,selected.port==null?0xff7247:0xffd564,false);
    if(plan?.paths)highlight(guide,kit,plan.paths,plan.ok?0x59ffcb:0xff6b59,true);
    const path=picked?.paths[0]||plan?.paths?.[0]||items[0]?.paths[0];
    const a=path?.[0],b=path?.at(-1);
    aim.set(a?(a.x+b.x)/2:W/2,6,a?(a.y+b.y)/2:H/2);
    wake();
  }
  function run(next,velocity=0,count=3){
    const limit=gaugeCapacity(next);
    const size=limit?clamp(Number.isInteger(count)?count:3,1,limit):0;
    if(number!==size){number=size;compose(number);}
    if(route!==next){
      route=limit?next:null;
      position=0;
      direction=1;
    }
    if(route&&!route.closed)position=Math.max(position,GAUGE_END+GAUGE_CAR_STEP*(number-1));
    speed=route&&Number.isFinite(velocity)?velocity:0;
    rolling.visible=!!route;last=0;dirty=true;wake();
  }
  function roll(dt){
    if(!route){headlight.intensity=0;return;}
    const min=GAUGE_END+(number-1)*GAUGE_CAR_STEP,max=route.length-GAUGE_END;
    position+=speed*dt*direction;
    if(route.closed)position%=route.length;
    else if(max<min)position=route.length/2;
    else if(position<min||position>max){position=clamp(position,min,max);direction*=-1;}
    for(const [i,car] of stock.entries()){
      // Swap the active cab and its headlight at the end of a shuttle run.
      const slot=direction>0?i:number-1-i;
      const center=position-slot*GAUGE_CAR_STEP;
      const p=sampleGauge(route,center);
      const a=sampleGauge(route,center-34)||p,b=sampleGauge(route,center+34)||p;
      const angle=(a===b?p.angle*rad:Math.atan2(b.y-a.y,b.x-a.x))+(direction<0?pi:0);
      car.position.set((a.x+b.x)*.5,0,(a.y+b.y)*.5);
      car.rotation.y=-angle;
      // Keep the camera on the same physical cab through a direction change.
      if(!slot){nose.copy(car.position);nose.y=14;}
      if(!i){
        const dx=Math.cos(angle),dz=Math.sin(angle);
        headlight.position.set(car.position.x+58*dx,18,car.position.z+58*dz);
        headlight.target.position.set(car.position.x+124*dx,1,car.position.z+124*dz);
        headlight.intensity=180;
      }
    }
  }
  function camera(view){
    mode=view;canvas.dataset.view=view;
    if(mode!=='top'){close=1;yaw=.51;elevation=mode==='follow'?.38:.54;}
    wake();
  }
  function draw(now){
    frame=0;
    if(!W||document.hidden||renderer.getContext().isContextLost())return;
    roll(last?Math.min(.1,(now-last)/1000):0);last=now;
    const dist=Math.hypot(W,H)+610;
    const top=mode==='top',focus=mode==='follow'&&route?nose:aim;
    const scale=top?mm:Math.min(width,height)*close/(mode==='follow'?236:406);
    const dx=top?panX:0,dy=top?panY:0;
    Object.assign(cam,{left:(-width/2-dx)/scale,right:(width/2-dx)/scale,
      top:(height/2+dy)/scale,bottom:(-height/2+dy)/scale,far:dist*2});
    if(top){
      cam.up.set(turn?-1:0,0,turn?0:-1);
      cam.position.set(W/2,dist,H/2);cam.lookAt(W/2,0,H/2);
    }else{
      cam.up.set(0,1,0);
      cam.position.setFromSphericalCoords(dist,pi/2-elevation,yaw).add(focus);
      cam.lookAt(focus);
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    guide.visible=!route;dots.visible=top&&!route;
    if(dots.visible){
      dots.count=0;
      function point(p,color,r){
        matrix.makeScale(r,1,r).setPosition(p.x,8,p.y);
        dots.setMatrixAt(dots.count,matrix);dots.setColorAt(dots.count++,tint.setHex(color));
      }
      for(const p of ends){
        const picked=selection?.id===p.id&&selection.port===p.port;
        point(p,picked?0xfff8bc:0xffa035,clamp((picked?10:7.6)/mm,3,24));
      }
      if(dots.count){dots.instanceMatrix.needsUpdate=true;dots.instanceColor.needsUpdate=true;}
    }
    if(dirty||speed){renderer.shadowMap.needsUpdate=true;dirty=false;}
    if(!top&&lens)lens.draw(scene,cam,dist);else renderer.render(scene,cam);
    if(speed)wake();
  }
  function zoomAt(k,x=0,y=0){
    if(mode!=='top'){close=clamp(close*k,.27,3.5);wake();return;}
    const next=clamp(zoom*k,1,Math.max(4,Math.min(30,zoom*6/mm)));
    panX=x+(panX-x)*next/zoom;panY=y+(panY-y)*next/zoom;
    zoom=next;resize();
  }
  function tap(x,y){
    if(mode!=='top'||route)return;
    ray.setFromCamera({x:2*x/width,y:-2*y/height},cam);
    if(!ray.ray.intersectPlane(ground,cursor))return;
    const p={x:cursor.x,y:cursor.z};
    let nearest=18/mm,hit;
    for(const port of ends){
      const d=Math.hypot(port.x-p.x,port.y-p.y);
      if(d<nearest){hit={id:port.id,port:port.port};nearest=d;}
    }
    if(hit)return choose(hit);
    nearest=Math.max(BED_MM/2,9/mm);
    for(const item of items)for(const path of item.paths)for(let i=1;i<path.length;i++){
      const d=distance(p,path[i-1],path[i]);
      if(d<nearest){hit={id:item.piece.id};nearest=d;}
    }
    if(hit)return choose(hit);
    if(p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H)choose({x:Math.round(p.x),y:Math.round(p.y)});
  }
  const events=new AbortController(),points=new Map();
  const on=(node,event,cb)=>node.addEventListener(event,cb,{signal:events.signal});
  const local=e=>{
    const r=canvas.getBoundingClientRect();
    return {x:e.clientX-r.left-width/2,y:e.clientY-r.top-height/2};
  };
  const span=()=>{
    const [a,b]=points.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  let dragging=false;
  const priorTouch=canvas.style.touchAction;canvas.style.touchAction='none';
  on(canvas,'pointerdown',e=>{
    if(e.button||points.size===2)return;
    const {x,y}=local(e);
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x,y,sx:x,sy:y});dragging=points.size>1;
  });
  on(canvas,'pointermove',e=>{
    const p=points.get(e.pointerId);
    if(!p)return;
    const {x,y}=local(e),dx=x-p.x,dy=y-p.y,old=points.size===2?span():0;
    p.x=x;p.y=y;
    if(Math.hypot(x-p.sx,y-p.sy)>6)dragging=true;
    if(!dragging)return;
    if(old>8){
      const [a,b]=points.values();
      zoomAt(span()/old,(a.x+b.x)/2,(a.y+b.y)/2);
    }else if(mode==='top'){
      panX+=dx;panY+=dy;resize();
    }else{
      yaw-=dx*4/width;elevation=clamp(elevation+dy*2/height,.17,1.45);wake();
    }
  });
  on(canvas,'pointerup',e=>{
    if(!points.delete(e.pointerId)||dragging||!W)return;
    const {x,y}=local(e);tap(x,y);
  });
  on(canvas,'lostpointercapture',e=>{if(points.delete(e.pointerId))dragging=true;});
  on(canvas,'wheel',e=>{
    e.preventDefault();const {x,y}=local(e);zoomAt(Math.exp(-e.deltaY*.0017),x,y);
  });
  on(canvas,'webglcontextlost',e=>e.preventDefault());
  on(canvas,'webglcontextrestored',()=>{dirty=true;resize();});
  on(document,'visibilitychange',()=>{last=0;wake();});
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);camera('top');run(null,0);
  return {update,run,camera,fit,dispose(){
    if(disposed)return;
    disposed=true;observer.disconnect();events.abort();cancelAnimationFrame(frame);
    canvas.style.touchAction=priorTouch;
    kit.clear(scene);kit.dispose();lens?.dispose();sun.shadow.dispose();
    renderer.dispose();renderer.forceContextLoss();
  }};
}
