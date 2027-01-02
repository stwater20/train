// A tabletop railway. One tile = 1, +X east, +Z south. The track profiles,
// rolling stock and all scenery share the same construction datum, y=0.
import * as T from 'three';
const pi=Math.PI,half=pi/2,tau=2*pi;
const iron=0x364447,brass=0xcd9d5b,ivory=0xfff2dc,teal=0x196555,
  timber=0x754229,oak=0xad663c,steel=0x7a8b8b,rust=0x8e4d34,vermilion=0xc54824;
function seed(value){
  return ()=>((value=Math.imul(1664525,value)+1013904223>>>0)/4294967296);
}

function workshop(owner){
  const lit=owner(new T.MeshLambertMaterial());
  const glow=owner(new T.MeshBasicMaterial());
  const metal=owner(new T.MeshPhongMaterial({shininess:61,specular:0x807060}));
  const cube=owner(new T.BoxGeometry()),tube=owner(new T.CylinderGeometry(1,1,1,8));
  const wire=owner(new T.CylinderGeometry(1,1,1,5,1,true));
  const spike=owner(new T.CylinderGeometry(.05,1,1,7)),clump=owner(new T.IcosahedronGeometry(1));
  const plane=owner(new T.PlaneGeometry());
  function map(w,h,fn,repeat=false){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    fn(c.getContext('2d'),w,h);
    const t=owner(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
    return t;
  }
  const blur=map(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fff');g.addColorStop(.5,'#ffffffc5');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,96,96);
  });
  const shade=owner(new T.MeshBasicMaterial({map:blur,transparent:true,opacity:.56,depthWrite:false,color:0x2e211a}));
  const draw=owner(new T.MeshBasicMaterial({vertexColors:false,alphaTest:.17}));
  const labels=new Map();
  draw.map=map(1024,512,(c,w,h)=>{
    let i=0;
    for(const [name,bg,fg,sub] of [
      ['花 谷','#fffae7','#265345','HUAGU'],['縱 谷 模 型 線','#143d36','#ffde94','VALLEY RAIL'],
      ['月 台 1','#28455b','#fff6da','PLATFORM'],['30','#f2e8c8','#313633',''],
      ['平交道','#edb438','#302619','停　看　聽'],['山 町','#fcf8e9','#22585c','YAMAMACHI'],
      ['N 09','#87472b','#ffe7ae','MINIATURE RAILWAY'],['慢 行','#fbf2cc','#974624',''],
      ['米 糧 行','#8b3122','#fff6d3',''],['茶 屋','#214642','#fff4cf',''],
      ['鐵 道 便 當','#ac4728','#ffe5ba',''],['信 號 所','#4a686c','#fff5c3',''],
      ['區間車','#171e27','#ffca65',''],['V R','#1b3235','#ffefbb',''],
      ['北  岸','#fbf5e2','#20425a','NORTH BANK'],['45','#f3ebd2','#282c31','']
    ]){
      const x=i%4*256,y=(i>>2)*128;i++;
      c.save();c.translate(x+128,y+64);
      c.fillStyle=bg;c.fillRect(-128,-64,256,128);
      c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
      c.font='bold '+(sub?62:77)+'px sans-serif';c.fillText(name,0,sub?-12:4,226);
      if(sub){c.font='bold 23px sans-serif';c.fillText(sub,0,37,222);}
      c.restore();
      const g=owner(new T.PlaneGeometry());
      const uv=g.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setXY(j,(x+3+250*uv.getX(j))/w,1-(y+125-122*uv.getY(j))/h);
      labels.set(name,g);
    }
  });
  // All scenery is compiled only once. Editing the track rewrites the
  // instance list of affected batches, never reallocating GPU buffers.
  const scratch=new T.Object3D(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
  function batch(parent){
    let condition=null;
    const bins=new Map(),records=[];
    function when(fn){condition=fn;}
    function part(g,m,tint,x,y,z,w=1,h=1,d=1,ry=0,rx=0,rz=0,q=null){
      let byMaterial=bins.get(g);
      if(!byMaterial){byMaterial=new Map();bins.set(g,byMaterial);}
      let items=byMaterial.get(m);
      if(!items){items=[];byMaterial.set(m,items);}
      scratch.position.set(x,y,z);scratch.scale.set(w,h,d);
      if(q)scratch.quaternion.copy(q);else scratch.rotation.set(rx,ry,rz,'YXZ');
      scratch.updateMatrix();
      items.push({matrix:scratch.matrix.clone(),color:new T.Color(tint),condition});
    }
    const box=(c,...a)=>part(cube,lit,c,...a);
    const lamp=(c,...a)=>part(cube,glow,c,...a);
    const alloy=(c,...a)=>part(cube,metal,c,...a);
    const oval=(c,...a)=>part(clump,lit,c,...a);
    const cone=(c,...a)=>part(spike,lit,c,...a);
    const post=(c,x,y,z,r,h,rx=0,rz=0)=>part(tube,lit,c,x,y,z,r,h,r,0,rx,rz);
    const shadow=(x,z,w,d,y=.002,ry=0)=>part(plane,shade,0xffffff,x,y,z,w,d,1,ry,-half);
    const sign=(name,x,y,z,w,h,ry=0,rx=0)=>part(labels.get(name),draw,0xffffff,x,y,z,w,h,1,ry,rx);
    const q=new T.Quaternion();
    function rod(c,x,y,z,a,b,d,r=.007){
      v.set(a-x,b-y,d-z);const len=v.length();
      if(len<.00001)return;
      part(wire,lit,c,(a+x)/2,(b+y)/2,(d+z)/2,r,len,r,0,0,0,q.setFromUnitVectors(up,v.normalize()));
    }
    function flush(){
      for(const [g,mats] of bins)for(const [m,items] of mats){
        const inst=owner(new T.InstancedMesh(g,m,items.length));
        parent.add(inst);records.push({inst,items});
      }
      const update=tiles=>{
        for(const {inst,items} of records){
          let n=0;
          for(const item of items){
            if(item.condition&&!item.condition(tiles))continue;
            inst.setMatrixAt(n,item.matrix);inst.setColorAt(n++,item.color);
          }
          inst.count=n;inst.visible=!!n;
          if(n){
            inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;
            inst.computeBoundingSphere();
          }
        }
      };
      return update;
    }
    return {box,lamp,alloy,oval,post,cone,rod,shadow,sign,when,part,flush};
  }
  return {batch,map,owner,lit,glow,metal,cube,plane};
}

function river(z){
  return 5.32+.43*Math.sin(z*1.32+.64)+.14*Math.cos(z*2.74);
}
function tabletop(parent,kit,outside){
  const {batch,map,owner,cube,plane}=kit,b=batch(parent);
  const {box,part,alloy,shadow,sign}=b;
  const rnd=seed(6733);
  const wood=map(512,128,(c,w,h)=>{
    c.fillStyle='#9b5b31';c.fillRect(0,0,w,h);
    for(let i=0;i<400;i++){
      const y=h*rnd(),x=-146+rnd()*w;
      c.lineWidth=.4+rnd()*1.6;c.strokeStyle=i%4?'#56261144':'#f0b76c60';
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+90,y-8,x+200,y+9,x+301,y);c.stroke();
    }
  },true);
  wood.repeat.set(3,1);
  const veneer=owner(new T.MeshPhongMaterial({map:wood,specular:0x47322a,shininess:27}));
  // Bevelled walnut edging, varnished cherry veneer and brass fascia.
  part(cube,veneer,0xffefcb,5.5,-.192,3.5,12.23,.36,8.23);
  box(0x553220,5.5,-.376,3.5,12.12,.076,8.12);
  box(0x241916,5.5,-.45,3.5,11.92,.088,7.92);
  for(const s of [-1,1]){
    for(const [h,c,d] of [[-.281,0x60341f,.037],[-.249,brass,.019],[-.065,0x693d29,.012]]){
      alloy(c,5.5,h,3.5+s*4.113,12.234,d,.018);
      alloy(c,5.5+s*6.113,h,3.5,.018,d,8.234);
    }
    for(const a of [-1,1]){
      const z=3.5+4.116*s;
      alloy(0xb0804c,5.5+a*5.995,-.195,z,.252,.334,.024);
      alloy(0xb0804c,5.5+a*6.119,-.195,3.5+3.992*s,.021,.334,.265);
      for(const h of [-.083,-.31])b.post(0x473928,5.5+6.045*a,h,z+.012*s,.021,.013,half);
    }
    box(0x87502b,5.5,-.009,3.5+4.047*s,12.185,.053,.114);
    box(0x925f3b,5.5+6.047*s,-.009,3.5,.114,.053,8.108);
    alloy(brass,5.5,-.001,3.5+s*4.018,12,.014,.012);
  }
  alloy(brass,5.5,-.152,7.633,.926,.199,.021);
  sign('N 09',5.5,-.152,7.647,.787,.16);
  // The large felt work surface ends below the driver's horizon.
  const desk=kit.batch(outside);
  desk.part(plane,kit.lit,0x35463f,5.5,-.505,3.5,32,23,1,0,-half);desk.flush()();
  shadow(5.78,3.1,18,12,-.5);
  const turf=map(1536,1024,(g,w,h)=>{
    g.fillStyle='#9ca958';g.fillRect(0,0,w,h);
    for(let i=0;i<880;i++){
      const x=rnd()*w,y=rnd()*h,r=13+rnd()*91;
      const spot=g.createRadialGradient(x,y,1,x,y,r);
      spot.addColorStop(0,['#335e35a6','#47582787','#c9cd6587','#ded8799b'][i%4]);
      spot.addColorStop(1,'#82a55200');g.fillStyle=spot;g.fillRect(x-r,y-r,r*2,r*2);
    }
    g.save();g.scale(128,128);g.translate(.5,.5);
    // Row-cropped fields and access paths, in the same frame as the rails.
    for(const [x,z,n,m] of [[1.84,1.65,3,1],[6.14,4.16,3,2],[.07,2.78,1,2],[7.4,-.38,3,1]]){
      for(let k=0;k<n;k++)for(let j=0;j<m;j++){
        const u=x+.924*k,v=z+.575*j;
        g.fillStyle='#bfac6c';g.fillRect(u-.018,v-.021,.908,.556);
        g.fillStyle=['#968b28','#718629','#a6aa41','#728140'][(k+j*3)%4];g.fillRect(u,v,.867,.516);
        for(let i=0;i<12;i++){
          g.fillStyle=['#e5b640','#a2b738','#e1d445','#adbd55'][(k+j*3)%4];
          g.fillRect(u+.005,v+.042*i,.854,.023);
        }
      }
    }
    function route(points,color,width,dash=[]){
      g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.lineJoin='round';
      g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.stroke();
    }
    const road=[[-.55,3.87],[2.05,3.87],[2.54,4.2],[4.46,4.2],[4.99,3.76],[10.13,3.76],[11.56,3.76]];
    const brook=[];
    for(let z=-.55;z<7.6;z+=.038)brook.push([river(z),z]);
    for(const [c,d] of [['#c0b075',.746],['#8e8e64',.661],['#d2c281',.593],['#387f82',.529],['#498e90',.453],['#4c9f9b',.336]]){
      route(brook,c,d);
    }
    for(let j=0;j<470;j++){
      const z=8*rnd()-.5,x=river(z)+(rnd()-.5)*.44;
      g.fillStyle=j%2?'#cff6d647':'#22626845';g.fillRect(x,z,.008,.018+.083*rnd());
    }
    route(road,'#ceb682',.381);route(road,'#5f625f',.303);route(road,'#ddd9ac',.014,[.146,.103]);
    route([[3.04,4.12],[3.04,5.05],[3.81,5.36]],'#b19a68',.244);
    route([[9.26,3.71],[9.26,1.59],[7.32,1.59]],'#b8a372',.165);
    g.restore();
    const px=g.getImageData(0,0,w,h);
    for(let i=0;i<px.data.length;i+=4){
      const delta=(rnd()+rnd()-1)*38;
      px.data[i]+=delta;px.data[i+1]+=delta;px.data[i+2]+=delta*.8;
    }
    g.putImageData(px,0,0);
  });
  part(plane,owner(new T.MeshLambertMaterial({map:turf})),0xffffff,5.5,0,3.5,12,8,1,0,-half);
  b.flush()();
}

function panorama(parent,kit,asset,wake){
  const {owner}=kit;
  const stars=new T.Group();parent.add(stars);
  const sky=owner(new T.Texture(new Image()));
  sky.colorSpace=T.SRGBColorSpace;
  sky.wrapS=T.MirroredRepeatWrapping;sky.repeat.x=2;
  const dome=new T.Mesh(owner(new T.CylinderGeometry(39,39,63,64,1,true)),
    owner(new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,depthWrite:false})));
  dome.position.set(5.5,29,3.5);dome.visible=false;dome.renderOrder=-4;stars.add(dome);
  sky.image.onload=()=>{sky.needsUpdate=true;dome.visible=true;wake();};
  sky.image.src=asset('/art/hualien/sky.webp');
  sky.addEventListener('dispose',()=>{sky.image.onload=null;});
  const forest=owner(new T.Texture(new Image()));
  forest.colorSpace=T.SRGBColorSpace;
  forest.wrapS=forest.wrapT=T.RepeatWrapping;
  forest.image.onload=()=>{forest.needsUpdate=true;wake();};
  forest.image.src=asset('/art/hualien/forest.webp');
  forest.addEventListener('dispose',()=>{forest.image.onload=null;});
  const pts=[],color=[],uv=[],palette=[0x99c9e4,0x94c8c2,0xb9cb8c];
  const rnd=seed(3478),c=new T.Color();
  for(let j=0;j<3;j++){
    const r=31-j*5.3,top=[],base=[];
    for(let i=0;i<384;i++){
      const a=i*tau/384;
      const ridge=6.53-j*2.07+1.34*Math.cos(a*6+j)+.68*Math.sin(14*a)+.36*Math.sin(32*a+j)+rnd()*.29;
      top.push([5.5+r*Math.cos(a),ridge,3.5+r*Math.sin(a)]);
      base.push([5.5+(r-1)*Math.cos(a),-2.2,3.5+(r-1)*Math.sin(a)]);
    }
    for(let i=0;i<384;i++){
      const next=(i+1)%384;
      c.setHex(palette[j]).multiplyScalar(1.27+.3*Math.cos(.27*i+j)+rnd()*.14);
      for(const p of [base[i],top[i],top[next],base[i],top[next],base[next]]){
        const u=i+(p===top[next]||p===base[next]?1:0);
        uv.push(u/384*(18-3*j),p[1]*.123+.47);pts.push(...p);color.push(c.r,c.g,c.b);
      }
    }
  }
  const g=owner(new T.BufferGeometry());
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  stars.add(new T.Mesh(g,owner(new T.MeshBasicMaterial({map:forest,vertexColors:true,side:T.DoubleSide}))));
  // Painted tree cutouts at the base of the mountain backdrop only appear
  // to the seated driver. Individual trees on the table stay fully solid.
  const canopy=owner(new T.Texture(new Image()));
  canopy.colorSpace=T.SRGBColorSpace;
  canopy.image.onload=()=>{canopy.needsUpdate=true;wake();};
  canopy.image.src=asset('/art/hualien/trees.webp');
  canopy.addEventListener('dispose',()=>{canopy.image.onload=null;});
  const cards=kit.batch(stars);
  const leaves=owner(new T.MeshBasicMaterial({map:canopy,alphaTest:.55,side:T.DoubleSide}));
  for(let i=0;i<132;i++){
    const a=i*tau/132,r=11+rnd()*4.7,h=1.17+rnd()*1.84;
    cards.part(kit.plane,leaves,i%3===0?0x95ac8b:0xb7c197,
      5.5+r*Math.sin(a),h*.5-.58,3.5+r*Math.cos(a),h*1.58,h,1,a);
  }
  cards.flush()();
}


// Canonical EW and NE sweeps. Each rail is a continuous rolled I section
// including the web and bright running surface. Shared endpoints leave no
// gaps where the quarter-circle and the straight meet.
function section(kit,bend,profile,closed=false){
  const count=bend?20:1;
  const p=[],uv=[],color=[],tint=new T.Color();
  const vertex=(i,j)=>{
    const [offset,y,shade]=profile[j];
    const u=i/count;
    if(bend){
      const angle=u*half,r=.5+offset;
      p.push(.5-r*Math.cos(angle),y,-.5+r*Math.sin(angle));
    }else p.push(u-.5,y,offset);
    uv.push(u*(bend?1.67:2.12),offset*2.12+.5);
    tint.setHex(shade);color.push(tint.r,tint.g,tint.b);
  };
  for(let i=0;i<count;i++)for(let j=0;j<profile.length-(closed?0:1);j++){
    const k=(j+1)%profile.length;
    vertex(i,j);vertex(i,k);vertex(i+1,j);
    vertex(i+1,j);vertex(i,k);vertex(i+1,k);
  }
  const g=kit.owner(new T.BufferGeometry());
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals();
  return g;
}
function rails(parent,kit){
  const rnd=seed(705);
  const stones=kit.map(256,256,(c,w,h)=>{
    c.fillStyle='#5f554a';c.fillRect(0,0,w,h);
    for(let j=0;j<9200;j++){
      const x=rnd()*w,y=rnd()*h,r=.9+rnd()*3.5;
      c.fillStyle=['#a89c82','#807460','#928774','#b5ab9a','#8d8a82','#73685b','#c4ad8e'][j%7];
      c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.41,y-r*.73);c.lineTo(x+r*.65,y-r);
      c.lineTo(x+r*.85,y+r*.28);c.lineTo(x,y+r*.89);c.closePath();c.fill();
      c.fillStyle='#403c355f';c.fillRect(x-r*.43,y+r*.24,r*1.23,r*.48);
    }
  },true);
  const ballast=kit.owner(new T.MeshLambertMaterial({map:stones,vertexColors:true}));
  const chrome=kit.owner(new T.MeshPhongMaterial({vertexColors:true,shininess:67,specular:0x9d9384}));
  const bed=[[-.168,.001,0x60594b],[-.134,.009,0xbba890],[-.109,.019,0xe1d7bf],
    [-.088,.019,0xfff7ef],[-.069,.02,0xaaa698],[0,.021,0xe4ded4],
    [.069,.02,0xaaa698],[.088,.019,0xfff7ef],[.109,.019,0xe1d7bf],[.134,.009,0xbba890],[.168,.001,0x60594b]];
  const profile=[[-.011,.028,0x74432b],[-.011,.032,0x99624a],[-.003,.034,0x70422a],
    [-.003,.039,0x734933],[-.006,.04,0x9d816a],[-.006,.044,0xbba383],
    [-.004,.045,0xebdfc5],[.004,.045,0xe4e4d7],[.006,.044,0xb4a89b],
    [.006,.04,0x996e4e],[.003,.039,0x603c2d],[.003,.034,0x70422a],[.011,.032,0xa9714f],[.011,.028,0x754329]];
  const tracks=[false,true].map(turn=>{
    const bank=section(kit,turn,bed);
    const strips=[-.051,.051].map(x=>section(kit,turn,profile.map(([o,y,c])=>[x+o,y,c])));
    const count=turn?14:18;
    return {turn,bank,strips,count};
  });
  const kinds=['EW','NS','NE','ES','SW','WN'];
  const sleeper=kit.owner(new T.BoxGeometry());
  const matrix=new T.Object3D(),tint=new T.Color();
  function rack(g,m,max){
    const mesh=kit.owner(new T.InstancedMesh(g,m,max));parent.add(mesh);
    mesh.count=0;
    return mesh;
  }
  for(const t of tracks){
    t.floor=rack(t.bank,ballast,96);
    t.rail=t.strips.map(g=>rack(g,chrome,96));
  }
  const wood=rack(sleeper,kit.lit,18*96),bolts=rack(kit.cube,kit.metal,36*96);
  const items=[wood,bolts,...tracks.flatMap(t=>[t.floor,...t.rail])];
  function put(mesh,c,x,y,z,angle,w=1,h=1,d=1){
    matrix.position.set(x,y,z);matrix.rotation.y=angle;matrix.scale.set(w,h,d);matrix.updateMatrix();
    mesh.setMatrixAt(mesh.count,matrix.matrix);mesh.setColorAt(mesh.count++,tint.setHex(c));
  }
  return tiles=>{
    for(const m of items)m.count=0;
    for(let index=0;index<96;index++){
      const kind=kinds.indexOf(tiles[index]);if(kind<0)continue;
      const x=index%12,z=index/12|0,t=tracks[+(kind>=2)],yaw=kind<2?kind*half:-(kind-2)*half;
      put(t.floor,0xffffff,x,0,z,yaw);
      for(const m of t.rail)put(m,0xffffff,x,0,z,yaw);
      for(let j=0;j<t.count;j++){
        const f=(j+.5)/t.count,a=f*half,y=t.turn?yaw+a-half:yaw;
        const u=t.turn?.5-.5*Math.cos(a):f-.5,v=t.turn?.5*Math.sin(a)-.5:0;
        const tx=x+u*Math.cos(yaw)+v*Math.sin(yaw),tz=z-u*Math.sin(yaw)+v*Math.cos(yaw);
        const hue=[0x70462e,0x724b34,0x594132,0x613f30,0x784d34][(j+index)%5];
        put(wood,hue,tx,.0228,tz,y,.026,.012,.184);
        for(const s of [-1,1]){
          put(bolts,0x554941,tx+s*.051*Math.sin(y),.0295,tz+s*.051*Math.cos(y),y,.023,.005,.035);
        }
      }
    }
    for(const m of items){
      m.visible=!!m.count;
      if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();}
    }
  };
}

function scenery(parent,kit){
  const b=kit.batch(parent),r=seed(481);
  const {box,alloy,rod,lamp,post,oval,cone,shadow,sign,when}=b;
  // A scenic item owns its entire footprint. Editing a cell can remove
  // the whole building or grove, never a stray chimney or unsupported roof.
  const occupy=(x,z,dx,dz=dx)=>{
    const cells=[];
    for(let i=Math.max(0,Math.floor(x-dx+.5));i<=Math.min(11,Math.floor(x+dx+.5));i++){
      for(let j=Math.max(0,Math.floor(z-dz+.5));j<=Math.min(7,Math.floor(z+dz+.5));j++)cells.push(j*12+i);
    }
    when(tiles=>!cells.some(k=>tiles[k]));
  };
  function tree(x,z,h,style=0,base=0){
    const w=h*(style===1?.27:.32);
    if(!base){
      shadow(x+.066*h,z-.06*h,w*3,w*2.7);
      shadow(x+.41*h,z-.274*h,w*2.44,h*1.47,.002,.975);
    }
    rod(0x614528,x,base,z,x,base+h*.72,z,h*.047);
    if(style===1){
      for(let i=0;i<3;i++){
        const k=w*(1-i*.218);
        cone([0x245036,0x38633c,0x658541][i],x,base+h*(.378+.192*i),z,k,h*.534,k,pi*i*.34);
      }
    }else{
      const palette=[
        [0x315a38,0x4d763c,0x7ba047,0x9dad45],
        [],
        [0x7b3e24,0xad5422,0xd8802e,0xecaa34],
        [0x9c5d61,0xdb9296,0xf4aaa2,0xffc8af],
        [0x314b31,0x4f803e,0x8aaa43,0xc6be55]
      ][style];
      oval(palette[0],x,base+h*.595,z,w*.95,w*.92,w,1.2);
      for(const s of [-1,1])rod(0x674423,x,base+h*.28,z,x+s*w*.69,base+h*.668,z+w*.28,h*.021);
      for(let i=0;i<5;i++){
        const a=i*2.4,k=w*(.61+r()*.215);
        const u=x+Math.cos(a)*w*.54,v=z+Math.sin(a)*w*.54;
        const y=base+h*(.615+i*.047);
        oval(palette[1+(i>>1)],u,y,v,k,k*1.113,k,a,.39);
        if(i===1||i===4)oval(style===3?0xffcfb9:palette[i===4?3:2],
          u-.41*k,y+.59*k,v+.54*k,k*.47,k*.57,k*.49,a);
      }
    }
  }
  function hedge(x,z,w,d,color=0x6c8a34){
    shadow(x,z,w*1.38,d*1.5);
    for(let j=0;j<5;j++)oval(j%2?color:0x608038,x+w*(j-2)/5,.055,z,w*.17,.087,d*.52,0,.2*j);
  }
  function picket(x,z,len,along=true){
    const n=Math.floor(len/.093);
    for(let i=0;i<=n;i++)box(0xe3c697,x+(along?i*len/n:0),.053,z+(along?0:i*len/n),.015,.106,.014);
    for(const y of [.044,.081])box(0xe9d7ae,x+(along?len/2:0),y,z+(along?0:len/2),
      along?len:.014,.011,along?.014:len);
  }

  // Station hall, iron braced timber canopy and level boarding slab.
  function station(x,z,side,main){
    const total=main?2.86:1.85;
    const roof=main?0x307566:0x566d84,edge=z+side*.128;
    const spans=main?5:3;
    const ids=[];
    for(let i=0;i<spans;i++){
      const tx=x+(i-(spans-1)/2)*(total/spans);
      ids.push(z*12+Math.round(tx));
    }
    when(tiles=>ids.every(i=>tiles[i]==='EW'));
    shadow(x,edge+side*.114,total*1.27,.61);
    box(0x847767,x,.05,edge+side*.111,total,.094,.221);
    box(0xcebfa3,x,.096,edge+side*.109,total+.018,.024,.232);
    box(0xf0ae27,x,.109,edge+side*.025,total,.005,.027);
    for(let i=0;i<spans*3;i++){
      const sx=x+total*((i+.5)/(spans*3)-.5);
      box(0x887764,sx,.052,edge,.013,.092,.014);
      box(0xf3efe0,sx,.108,edge+side*.011,.104,.005,.012);
    }
    for(const s of [-1,1]){
      const sx=x+s*(total*.5-.225),sz=edge+side*.135;
      for(const j of [-1,1])post(iron,sx+j*.124,.223,sz,.011,.235);
      box(iron,sx,.315,sz,.319,.122,.021);
      sign(main?'花 谷':'北  岸',sx,.315,sz-side*.012,.299,.111,side===1?pi:0);
      sign(main?'花 谷':'北  岸',sx,.315,sz+side*.012,.299,.111,side===1?0:pi);
      post(iron,sx-.159*s,.275,sz,.008,.334);
      lamp(0xfff1af,sx-.159*s,.441,sz,.055,.026,.042);
    }
    const canopy=main?1.53:.709;
    for(let j=0;j<=2;j++){
      const sx=x+canopy*(j/2-.5)*.868;
      box(iron,sx,.256,edge+side*.161,.032,.294,.033);
      for(const d of [-1,1]){
        rod(iron,sx,.306,edge+side*.164,sx,.407,edge+side*.137+d*.124,.01);
        box(oak,sx,.417,edge+side*.151,.025,.018,.332);
      }
    }
    for(const s of [-1,1]){
      box(roof,x,.444,edge+side*.132+s*.092,canopy,.021,.201,0,s*.273);
      box(0x7f4530,x,.414,edge+side*.134+s*.181,canopy+.016,.029,.025);
      lamp(0xffe8a6,x,.394,edge+side*.122+s*.081,canopy*.58,.011,.019);
    }
    for(let j=0;j<spans*4;j++){
      const sx=x+canopy*((j+.5)/(spans*4)-.5);
      for(const s of [-1,1])box(0x75a095,sx,.456,edge+side*.132+s*.092,.008,.009,.199,0,s*.273);
    }
    for(const s of [-1,1]){
      box(timber,x+s*canopy*.237,.164,edge+side*.173,.223,.037,.077);
      for(const t of [-1,1])box(iron,x+s*canopy*.237+t*.078,.132,edge+side*.173,.017,.046,.081);
    }
    // Miniature platform figures, sized to the door opening.
    for(let j=0;j<(main?6:3);j++){
      const sx=x+canopy*((j+.5)/(main?6:3)-.5)+r()*.034,sz=edge+side*(.071+.019*(j%3));
      const c=[0x395578,0xcb482a,0xe2b641,teal,0x736098,0xffffff][j];
      for(const d of [-1,1])rod(iron,sx+d*.009,.111,sz,sx+d*.005,.173,sz,.007);
      box(c,sx,.19,sz,.037,.062,.026);
      for(const d of [-1,1]){
        rod(c,sx,.211,sz,sx+.026*d,.181,sz,.008);
        oval(0xe4a36e,sx+.026*d,.169,sz,.008,.011,.009);
      }
      if(j%2===0)box(0x8e5128,sx+.031,.136,sz,.021,.055,.032);
      oval(0xe4a36e,sx,.238,sz,.019,.024,.019);
      oval(0x3c281d,sx,.252,sz,.021,.015,.021);
    }
    const dz=z+side;
    when(tiles=>ids.every(i=>tiles[i]==='EW')&&[x-1,x,x+1].every(k=>!tiles[Math.round(k)+dz*12]));
    const cz=z+side*.719;
    shadow(x+.057,cz-.032,1.77,.942);
    box(0xdacfaf,x,.041,cz,1.41,.082,.594);
    box(0xf7e7c3,x,.258,cz,1.094,.348,.458);
    box(0x8e4433,x,.148,cz,1.123,.121,.467);
    for(const s of [-1,1]){
      box(roof,x,.506,cz+s*.156,1.281,.042,.353,0,s*.421);
      box(timber,x,.434,cz+s*.314,1.303,.034,.028);
      box(0x254245,x,.254,cz+s*.238,.209,.308,.031);
      for(let k=-3;k<=3;k++){
        const tx=x+k*.158;
        box(0x974827,tx,.261,cz+s*.243,.019,.343,.039);
        if(!k)continue;
        box(0x335153,tx,.282,cz+s*.237,.111,.132,.029);
        box(0x93b7ab,tx,.297,cz+s*.254,.09,.078,.008);
        box(0xeae3b9,tx,.286,cz+s*.259,.006,.117,.007);
      }
    }
    box(0x314f4e,x,.589,cz,1.327,.046,.043);
    box(iron,x,.442,cz+side*.334,.394,.132,.034);
    sign(main?'縱 谷 模 型 線':'北  岸',x,.442,cz+side*.357,.374,.113,side<0?pi:0);
    for(const s of [-1,1])tree(x+.819*s,cz,.58,main?3:0);
  }
  station(4,6,1,true);station(8,1,-1,false);


  function cottage(x,z,height,c,wall=0xeec792,shop=''){
    occupy(x,z,.241,.196);
    shadow(x+.041,z-.06,.813,.671);
    box(0xb29b83,x,.023,z,.492,.045,.396);
    box(wall,x,height*.5+.032,z,.419,height,.318);
    box(rust,x,.084,z,.428,.089,.327);
    for(const s of [-1,1]){
      box(c,x,height+.094,z+s*.101,.504,.031,.232,0,s*.412);
      box(0x623b27,x,height+.038,z+s*.208,.526,.024,.031);
      for(let j=-3;j<=3;j++)box(0x775747,x+j*.068,height+.108,z+s*.101,.009,.01,.231,0,s*.412);
      box(0x3f565c,x,height*.57+.04,z+s*.159,.317,.123,.017);
      box(0x8cb8b7,x,height*.57+.057,z+s*.172,.287,.072,.009);
      for(const i of [-1,0,1])box(0xecdcb5,x+i*.092,height*.57+.039,z+s*.179,.008,.116,.009);
      box(0x794632,x+s*.207,.146,z,.03,.22,.1);
      if(height>.32)box(0x46606c,x+s*.217,.308,z,.019,.082,.168);
    }
    box(0x514233,x,height+.154,z,.529,.034,.037);
    if(shop){
      sign(shop,x,height+.034,z+.22,.239,.079);
      for(let k=-3;k<=3;k++)box(k%2?ivory:vermilion,x+k*.053,.212,z+.206,.053,.023,.137,0,.271);
    }
    if(r()>.5){
      post(steel,x+.142,height+.177,z,.059,.132);
      post(ivory,x+.142,height+.237,z,.062,.015);
    }
  }
  const roofs=[0xa74526,0x3b635b,0x435b68,0x8f4938];
  for(const [x,z,h,t,name] of [
    [2,3.43,.272,3,'米 糧 行'],[2.568,3.46,.332,1,'茶 屋'],[3.251,3.39,.257,0,'鐵 道 便 當'],
    [3.963,3.52,.26,2],[2.16,2.86,.324,2],[2.81,2.737,.254,0],[3.7,2.794,.371,1],
    [6.43,3.311,.347,1],[7,3.283,.299,0],[7.64,3.129,.241,2],[8.411,3.231,.27,3],
    [8,5.397,.271,1],[9.11,4.853,.26,0],[2.11,4.99,.339,0],[4.14,4.951,.281,2,'信 號 所'],
    [.01,5.6,.256,0],[10.93,2.08,.36,1],[1.63,6.969,.34,3],[7.681,7.084,.27,2]
  ])cottage(x,z,h,roofs[t],[0xffe1b2,0xe5d4b3,0xd88f57,0xf2c78c][t],name);
  occupy(3.95,2.02,.384);
  for(const s of [-1,1]){
    const x=3.99+s*.133;
    shadow(x+.045,1.94,.45,.544);
    post(0xd3ccc0,x,.244,2.018,.123,.488);
    post(teal,x,.432,2.018,.127,.033);
    cone(0x795241,x,.546,2.018,.144,.123,.144);
    for(let j=0;j<6;j++)box(iron,x,.085+j*.064,2.147,.042,.006,.011);
  }
  // A hillside temple and mixed forest. Rock faces are broken into
  // overlapping low-poly slabs rather than vertical terrain walls.
  for(const [x,z,h,w,d] of [[6.68,2.103,.67,.79,.576],[7.65,2.072,.79,.77,.612],[8.472,2.32,.64,.689,.668],
    [9.073,2.2,.493,.46,.664],[3.66,.055,.534,1.156,.394],[4.736,.032,.41,.664,.404],
    [11,4.55,.491,.39,.649],[.022,1.532,.446,.419,.844]]){
    occupy(x,z,w*.85,d*.78);
    shadow(x,z,w*2.933,d*2.72);
    oval(0x637e3c,x,-.065,z,w*1.149,h*1.06,d*1.14,.1);
    for(let j=0;j<12;j++){
      const a=j*2.4,s=.31+.59*r(),u=x+w*Math.sin(a)*s,v=z+d*Math.cos(a)*s;
      oval(j%3?0x7e8d42:0x98947d,u,h*(.51-s*.48),v,w*.342,h*(.96-s*.626),d*.407,a);
      if(j%2===0)tree(u,v,.244+r()*.314,1,h*(.873-.581*s));
    }
  }
  occupy(7.604,2.129,.411,.283);
  box(0xc1aa79,7.607,.723,2.132,.546,.089,.457);
  for(let i=0;i<3;i++){
    const h=.844+i*.157,w=.372-i*.049;
    box(0xcd4730,7.606,h,2.127,w,.172,w*.81);
    for(const s of [-1,1]){
      box(0x2f534c,7.61,h+.114,2.13+s*w*.34,w*1.46,.041,w*.823,0,s*.466);
      box(0xffca65,7.611+s*w*.33,h-.005,2.127+w*.419,.019,.104,.021);
    }
    box(0x3b2823,7.61,h,2.128+w*.422,w*.28,.092,.012);
  }
  post(brass,7.611,1.402,2.132,.014,.26);
  // A road crossing and the creek bridge.
  for(const x of [1,10]){
    const z=x===1?3.87:3.76;
    when(t=>t[48+x]==='NS');
    for(const s of [-1,1]){
      const tx=x+s*.24,tz=z+s*.19;
      box(0x8c7865,x+s*.113,.025,z,.099,.034,.271);
      box(iron,tx,.177,tz,.019,.351,.021);
      for(let k=0;k<4;k++)box(0xffbc2f,tx,.062+k*.062,tz,.023,.031,.025);
      for(const f of [-1,1]){
        box(f<0?0xe59f27:0xffcc39,tx,.333,tz,.16,.025,.014,0,0,f*.687);
        box(iron,tx+f*.031,.247,tz,.062,.069,.043);
        lamp(f*s===1?0xff5134:0x8e221b,tx+f*.031,.247,tz-s*.025,.037,.031,.015);
      }
      box(0xb13624,tx,.132,z,.015,.021,.324);
      for(let j=0;j<5;j++)box(ivory,tx,.132,z-.114+j*.059,.017,.023,.026);
    }
    box(0x857464,x,.023,z,.073,.031,.274);
  }
  occupy(5.077,3.761,.409,.205);
  for(const s of [-1,1]){
    box(0xdad2aa,5.13,.031,3.76+s*.151,.926,.064,.032);
    box(rust,5.13,.085,3.76+s*.151,.947,.018,.021);
    for(let j=0;j<7;j++)box(timber,4.72+j*.137,.053,3.76+s*.15,.022,.053,.022);
  }
  for(const z of [1,6]){
    const x=river(z);
    when(tiles=>tiles[z*12+Math.round(x)]==='EW');
    for(const s of [-1,1]){
      const u=z+s*.15;
      box(0x63382b,x,.026,u,.973,.053,.035);
      box(0x994d36,x,.115,u,.972,.02,.017);
      for(let i=0;i<10;i++){
        const v=x+(i-4.5)*.092;
        box(0xbb5d39,v,.084,u,.017,.134,.016,0,0,(i%2?1:-1)*.784);
      }
    }
  }
  for(let i=0;i<70;i++){
    const z=r()*7.78-.39,x=river(z)+(i%2?1:-1)*(.272+r()*.085);
    if(Math.abs(z-3.76)<.321)continue;
    occupy(x,z,.052);
    oval(i%4?0x817e66:0xb1a183,x,.019,z,r()*.064+.025,.034,.061,r()*4);
    if(i%5===0)tree(x,z,.313+r()*.151,4);
  }
  // Foliage, farmland details and lineside telegraph poles.
  const copses=[[.025,.04],[.151,3.1],[.042,6.91],[1.163,.073],[2.211,.05],[4.187,.024],
    [6.687,.063],[9.88,.073],[10.892,.117],[11,1.078],[10.963,3.037],[10.972,5.586],[11,6.991],
    [9.86,7.036],[8.87,7.08],[6.583,7.025],[.937,7.053],[2.074,2.239],[2.028,4.416],
    [3.669,4.656],[4.403,2.989],[6.008,2.291],[7.658,2.554],[8.96,2.811],[9.17,4.369],[6.707,5.36]];
  for(const [x,z] of copses){
    for(let i=0;i<5;i++){
      const tx=x+r()*.58-.29,tz=z+r()*.51-.255;
      occupy(tx,tz,.135);
      tree(tx,tz,.29+r()*.398,i%3===1?1:i===2&&x<4?3:i===4&&r()>.4?2:i%2?4:0);
    }
  }
  for(const [x,z,along] of [[2.011,1.746,1],[6.48,4.054,1],[8.927,4.226,0],[3.498,5.361,1],[6.248,5.381,1]]){
    occupy(x+(along?.49:0),z+(along?0:.49),along?.492:.087,along?.087:.492);
    picket(x,z,.96,along);
    hedge(x+.201,z+.137,.462,.137);
  }
  for(let i=0;i<10;i++){
    const x=i+1;
    for(const z of [1,6]){
      const s=z===1?-1:1,tz=z-s*.207;
      when(t=>t[z*12+x]==='EW');
      if(i%3===0){
        post(iron,x,.184,tz,.012,.367);
        box(iron,x,.348,tz,.066,.173,.045);
        for(const side of [-1,1]){
          lamp(0x50e87d,x+side*.034,.388,tz,.011,.039,.033);
          lamp(0x8e4035,x+side*.034,.313,tz,.011,.034,.033);
        }
      }else{
        post(oak,x,.195,tz,.012,.392);
        box(timber,x,.376,tz,.028,.023,.189);
        for(const d of [-1,0,1])post(0xe6d5a3,x,.4,tz+.068*d,.012,.033);
        if(i%3===1)for(const d of [-1,1])sign('30',x+.014*d,.241,tz,.085,.072,d*half);
        const end=i%3===1?1:2;
        if(i+end<9){
          when(t=>t[z*12+x]==='EW'&&t[z*12+x+end]==='EW');
          for(const d of [-.068,0,.068]){
            rod(iron,x,.419,tz+d,x+end/2,.381,tz+d,.00155);
            rod(iron,x+end/2,.381,tz+d,x+end,.419,tz+d,.00155);
          }
        }
      }
    }
  }
  for(const z of [1.296,5.685]){
    for(let i=0;i<6;i++){
      const x=2+i*1.389;
      if(Math.abs(x-river(z))<.4)continue;
      when(t=>t[Math.round(z)*12+Math.round(x)]==='EW');
      for(let j=0;j<13;j++){
        const u=x+j*.029,v=z+.041*Math.sin(j*1.814);
        const h=.031+.034*r();
        cone(0x65833b,u,.027,v,.031,h+.012,.021);
        oval([0xffce4b,0xff8866,0xfff1cb][j%3],u,h,v,.021,.021,.023,j*.54);
      }
    }
  }
  return b.flush();
}


function coach(parent,kit,number){
  const car=new T.Group();car.name='miniature-'+(number+1);parent.add(car);
  const b=kit.batch(car),{box,rod,post,alloy,lamp,shadow,sign}=b;
  const cab=number===0?-1:number===2?1:0;
  const orange=0xf05226,yellow=0xf4ad39,blue=0x17344a;
  shadow(0,0,.32,.854,.046);shadow(0,0,.232,.652,.047);
  box(0x192327,0,.082,0,.155,.044,.525);
  box(0x323838,0,.059,0,.129,.052,.211);
  box(steel,0,.08,0,.036,.022,.584);
  for(const z of [-.168,.168]){
    box(iron,0,.066,z,.134,.032,.127);
    for(const s of [-1,1])for(const d of [-1,1]){
      post(0x232625,s*.051,.062,z+.036*d,.024,.021,0,half);
      post(steel,s*.066,.062,z+.036*d,.009,.01,0,half);
    }
  }
  // Longitudinal ribs make the rolled steel roof and curved skirt.
  const rows=[[-.262,.151,.175],[-.247,.181,.184],[-.202,.187,.192],
    [.202,.187,.192],[.247,.181,.184],[.262,.151,.175]];
  const ring=[[-.71,0],[-.94,.053],[-1,.157],[-1,.357],[-1,.391],[-1,.432],[-1,.853],
    [-.97,.887],[-.896,.946],[-.63,.991],[0,1],[.63,.991],[.896,.946],[.97,.887],
    [1,.853],[1,.432],[1,.391],[1,.357],[1,.157],[.94,.053],[.71,0]];
  const colors=[iron,orange,orange,ivory,yellow,ivory,orange,orange,0xede4cd,0xded7c1,
    0xded7c1,0xede4cd,orange,orange,ivory,yellow,ivory,orange,orange,iron,iron];
  const points=[],rgb=[],paint=new T.Color();
  function vertex(j,k){
    const [z,w,h]=rows[j],p=ring[k%ring.length];
    points.push(p[0]*w*.5,.079+p[1]*h,z);rgb.push(paint.r,paint.g,paint.b);
  }
  for(let k=0;k<ring.length;k++){
    paint.setHex(colors[k]);
    for(let j=0;j<rows.length-1;j++){
      vertex(j,k);vertex(j+1,k);vertex(j,k+1);
      vertex(j,k+1);vertex(j+1,k);vertex(j+1,k+1);
    }
  }
  const geo=kit.owner(new T.BufferGeometry());
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
  car.add(new T.Mesh(geo,kit.owner(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
    shininess:38,specular:0x655844}))));
  for(const s of [-1,1]){
    box(orange,0,.13,s*.253,.148,.065,.027);
    box(ivory,0,.195,s*.252,.153,.112,.021);
    if(s===cab){
      box(blue,0,.189,s*.264,.155,.084,.012);
      for(const d of [-1,1]){
        box(0x366273,d*.037,.195,s*.271,.063,.049,.006);
        box(0x6c9a9d,d*.037,.209,s*.274,.059,.014,.003);
        rod(iron,d*.034-.018,.165,s*.278,d*.034+.012,.195,s*.278,.002);
        box(iron,d*.052,.116,s*.269,.034,.026,.012);
        lamp(s<0?0xffed9f:0xf62b11,d*.052,.116,s*.278,.023,.016,.005);
      }
      lamp(0xffeda7,0,.239,s*.269,.024,.012,.009);
      box(iron,0,.085,s*.269,.117,.021,.025);
      sign('區間車',0,.137,s*.278,.056,.019,s>0?0:pi);
    }else box(iron,0,.177,s*.269,.088,.154,.018);
    box(orange,s*.092,.112,0,.008,.055,.48);
    box(0x842812,s*.094,.087,0,.008,.012,.476);
    box(0x183843,s*.093,.193,0,.007,.076,.463);
    for(let i=-4;i<=4;i++){
      const z=i*.051;
      if(Math.abs(i)===3){
        box(orange,s*.097,.156,z,.006,.138,.051);
        box(0xffedc5,s*.101,.174,z,.004,.094,.042);
        box(blue,s*.104,.19,z,.003,.049,.03);
        box(steel,s*.104,.092,z,.006,.007,.044);
      }else{
        box(0x3c667a,s*.097,.196,z,.005,.049,.038);
        box(0x87adb2,s*.1,.207,z,.003,.015,.038);
        if(i%2===0)lamp(0xffce83,s*.1,.174,z,.004,.008,.036);
      }
    }
    sign('V R',s*.097,.113,0,.065,.031,s*half);
    box(0xaaa99b,0,.273,s*.123,.117,.026,.144);
    for(let j=-3;j<=3;j++)box(steel,0,.288,s*.123+j*.017,.089,.009,.009);
    box(0xe7e1cf,s*.058,.271,0,.01,.011,.406);
    for(const d of [-1,1]){
      alloy(steel,s*.046,.271,d*.211,.009,.008,.042);
      box(0xef4915,s*.082,.246,d*.209,.017,.016,.062);
      box(0xf5c05f,s*.098,.143,d*.182,.003,.007,.118);
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)alloy(steel,s*.033,.272,(j-1.5)*.022,.014,.011,.009);
  }
  if(number===1){
    for(const s of [-1,1]){
      rod(iron,.039*s,.274,-.007,.039*s,.323,.058,.004);
      rod(iron,.039*s,.323,.058,.039*s,.366,-.007,.003);
    }
    box(iron,0,.367,-.007,.145,.009,.014);
  }
  b.flush()();
  car.visible=false;
  return car;
}


export function createDiorama(scene,asset=path=>path,wake=()=>{}){
  const owned=new Set();
  const kit=workshop(o=>{owned.add(o);return o;});
  const world=new T.Group(),outside=new T.Group();
  world.name='valley-miniature';outside.visible=false;world.add(outside);scene.add(world);
  tabletop(world,kit,outside);
  panorama(outside,kit,asset,wake);
  const track=rails(world,kit),town=scenery(world,kit);
  const cars=[0,1,2].map(i=>coach(world,kit,i));
  const empty=Array(96).fill(0);
  track(empty);town(empty);
  return {
    setTiles(tiles){track(tiles);town(tiles);},
    setCab(value){outside.visible=!!value;},
    placeTrain(poses){
      for(let i=0;i<cars.length;i++){
        const car=cars[i],pose=poses?.[i];
        car.visible=!!pose;
        if(pose){
          car.position.set(pose.x,0,pose.z);car.rotation.y=pose.yaw;
        }
      }
    },
    dispose(){
      world.removeFromParent();
      for(const item of owned)item.dispose();
      owned.clear();
    }
  };
}
