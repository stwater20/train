import {collectionBoxes} from './model-boxes.mjs?v=2027010404';
// A tabletop railway. One tile = 1, +X east, +Z south. The track profiles,
// rolling stock and all scenery share the same construction datum, y=0.
import * as T from 'three';
import * as railway from './layout.mjs?v=2027010402';
import {createAccessories} from './model-props.mjs?v=2027010402';
const {layoutPose,COLS,ROWS,MAX_ROWS,ROW_STEP}=railway;
const capacity=COLS*MAX_ROWS;
const pi=Math.PI,half=pi/2,tau=2*pi;
const iron=0x364447,brass=0xcd9d5b,ivory=0xfff2dc,teal=0x196555,
  timber=0x754229,oak=0xad663c,steel=0x7a8b8b,rust=0x8e4d34,vermilion=0xc54824;
function seed(value){
  return ()=>((value=Math.imul(1664525,value)+1013904223>>>0)/4294967296);
}

function workshop(owner){
  const lit=owner(new T.MeshLambertMaterial());
  const glow=owner(new T.MeshBasicMaterial());
  const glass=owner(new T.MeshLambertMaterial());
  const metal=owner(new T.MeshPhongMaterial({shininess:61,specular:0x807060}));
  const cube=owner(new T.BoxGeometry()),tube=owner(new T.CylinderGeometry(1,1,1,8));
  const drum=owner(new T.CylinderGeometry(1,1,1,32));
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
  // A camera-facing halo belongs to the same instance batch and visibility
  // rule as its lamp. Buildings in front of a light still occlude it.
  const aura=owner(new T.ShaderMaterial({
    uniforms:{brightness:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 delta;
      void main(){
        delta=uv-.5;
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        center.xy+=position.xy*length(instanceMatrix[0].xyz);
        center.z+=.028;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 delta;
      uniform float brightness;
      void main(){
        float r=dot(delta,delta);
        gl_FragColor=vec4(1.,.54,.13,brightness*(exp(-26.*r)*.27+.58*exp(-290.*r)));
      }`
  }));
  const spill=owner(new T.MeshBasicMaterial({map:blur,transparent:true,color:0xffad4b,
    blending:T.AdditiveBlending,depthWrite:false}));
  const shade=owner(new T.MeshBasicMaterial({map:blur,transparent:true,opacity:.56,depthWrite:false,color:0x2e211a}));
  const draw=owner(new T.MeshBasicMaterial({vertexColors:false,alphaTest:.17}));
  const labels=new Map();
  draw.map=map(1024,512,(c,w,h)=>{
    let i=0;
    for(const [name,bg,fg,sub] of [
      ['花 谷','#fffae7','#265345','HUAGU'],['縱 谷 模 型 線','#143d36','#ffde94','VALLEY RAIL'],
      ['月 台 1','#28455b','#fff6da','PLATFORM'],['30','#f2e8c8','#313633',''],
      ['平交道','#edb438','#302619','停　看　聽'],['谷 運','#fdf5df','#1f4b52','VALLEY CARGO'],
      ['N 09','#87472b','#ffe7ae','MINIATURE RAILWAY'],['D 32','#164444','#ffe5a3',''],
      ['米 糧 行','#8b3122','#fff6d3',''],['茶 屋','#214642','#fff4cf',''],
      ['鐵 道 便 當','#ac4728','#ffe5ba',''],['信 號 所','#4a686c','#fff5c3',''],
      ['區間車','#171e27','#ffca65',''],['V R','#1b3235','#ffefbb',''],
      ['北  岸','#fbf5e2','#20425a','NORTH BANK'],['貨 運','#25363c','#ffda81','']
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
    const basis=new T.Matrix4();
    let framed=false;
    function frame(x,y,z,yaw=0){
      basis.makeRotationY(yaw).setPosition(x,y,z);framed=true;
    }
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
      if(framed)scratch.matrix.premultiply(basis);
      items.push({matrix:scratch.matrix.clone(),color:new T.Color(tint),condition});
    }
    const box=(c,...a)=>part(cube,lit,c,...a);
    const lamp=(c,...a)=>part(cube,glow,c,...a);
    function lantern(x,y,z,w=.58){
      part(plane,aura,0xffffff,x,y,z,w,w,1);
      part(plane,spill,0xffffff,x,.008,z,w*1.95,w*1.95,1,0,-half);
    }
    const windowPane=(c,...a)=>part(cube,glass,c,...a);
    const alloy=(c,...a)=>part(cube,metal,c,...a);
    const oval=(c,...a)=>part(clump,lit,c,...a);
    const cone=(c,...a)=>part(spike,lit,c,...a);
    const post=(c,x,y,z,r,h,rx=0,rz=0)=>part(tube,lit,c,x,y,z,r,h,r,0,rx,rz);
    const disk=(c,x,y,z,r,h)=>part(drum,lit,c,x,y,z,r,h,r);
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
        inst.castShadow=!!(m===lit||m===metal||m===glass);
        inst.receiveShadow=inst.castShadow||!!m.isMeshLambertMaterial;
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
    return {box,lamp,lantern,windowPane,alloy,oval,post,disk,cone,rod,shadow,sign,when,part,flush,frame};
  }
  return {batch,map,owner,aura,spill,lit,glow,metal,cube,plane,glass,clump};
}

function river(z){
  return 5.32+.43*Math.sin(z*1.32+.64)+.14*Math.cos(z*2.74);
}
function tabletop(parent,kit,outside,rows){
  const {batch,map,owner,cube,plane}=kit,b=batch(parent);
  const {box,part,alloy,shadow,sign}=b;
  const mid=(rows-1)*.5;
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
  part(cube,veneer,0xffefcb,5.5,-.192,mid,12.23,.36,rows+.23);
  box(0x553220,5.5,-.376,mid,12.12,.076,rows+.12);
  box(0x241916,5.5,-.45,mid,11.92,.088,rows-.08);
  for(const s of [-1,1]){
    for(const [h,c,d] of [[-.281,0x60341f,.037],[-.249,brass,.019],[-.065,0x693d29,.012]]){
      alloy(c,5.5,h,mid+s*(rows/2+.113),12.234,d,.018);
      alloy(c,5.5+s*6.113,h,mid,.018,d,rows+.234);
    }
    for(const a of [-1,1]){
      const z=mid+(rows/2+.116)*s;
      alloy(0xb0804c,5.5+a*5.995,-.195,z,.252,.334,.024);
      alloy(0xb0804c,5.5+a*6.119,-.195,mid+(rows/2-.008)*s,.021,.334,.265);
      for(const h of [-.083,-.31])b.post(0x473928,5.5+6.045*a,h,z+.012*s,.021,.013,half);
    }
    box(0x87502b,5.5,-.009,mid+(rows/2+.047)*s,12.185,.053,.114);
    box(0x925f3b,5.5+6.047*s,-.009,mid,.114,.053,rows+.108);
    alloy(brass,5.5,-.001,mid+s*(rows/2+.018),12,.014,.012);
    for(let start=ROWS;start<rows;start+=ROW_STEP){
      const x=5.5+6.05*s;
      alloy(brass,x,.02,start-.5,.095,.012,.4);
      for(const t of [-1,1])b.post(iron,x,.027,start-.5+t*.12,.017,.008);
    }
  }
  alloy(brass,5.5,-.152,rows-.367,.926,.199,.021);
  sign('N 09',5.5,-.152,rows-.353,.787,.16);
  // The large felt work surface ends below the driver's horizon.
  const desk=kit.batch(outside);
  desk.part(plane,kit.lit,0x35463f,5.5,-.505,mid,32,rows+15,1,0,-half);desk.flush()();
  shadow(5.78,mid-.4,18,rows+4,-.5);
  const density=rows>32?96:128;
  const turf=map(12*density,density*rows,(g,w,h)=>{
    g.fillStyle='#9ca958';g.fillRect(0,0,w,h);
    for(let i=0;i<880;i++){
      const x=rnd()*w,y=rnd()*density*8,r=13+rnd()*91;
      const spot=g.createRadialGradient(x,y,1,x,y,r);
      spot.addColorStop(0,['#335e35a6','#47582787','#c9cd6587','#ded8799b'][i%4]);
      spot.addColorStop(1,'#82a55200');g.fillStyle=spot;g.fillRect(x-r,y-r,r*2,r*2);
    }
    g.save();g.scale(density,density);g.translate(.5,.5);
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
    // The same creek meanders through a tea village, rice paddies and a
    // cedar grove. Keep each strip's seed independent as the board grows.
    for(let start=ROWS;start<rows;start+=ROW_STEP){
      const rand=seed(563+start),lane=start+1.45,district=(start-ROWS)/ROW_STEP%3;
      for(let i=0;i<255;i++){
        const x=12*rand()-.5,z=start+rand()*4-.5;
        const spot=g.createRadialGradient(x,z,0,x,z,.18+rand()*.54);
        spot.addColorStop(0,['#304c4990','#556f38a4','#ffdd8882'][i%3]);
        spot.addColorStop(1,'#82a55200');g.fillStyle=spot;g.fillRect(x-.8,z-.8,1.6,1.6);
      }
      for(const side of district===2?[]:[0,1]){
        const x=side?6.48:.58,z=lane+(side?.46:-1.61);
        for(let i=0;i<(district?5:3);i++)for(let j=0;j<2;j++){
          if(i===4&&j===side)continue;
          const u=x+i*.86,v=z+j*.56;
          g.fillStyle='#987747';g.fillRect(u,v,.874,.578);
          const tones=district?['#95b09a','#e5bc54','#de9f38','#c4b944']:['#859d4f','#829246','#95ab4f','#bdb550'];
          g.fillStyle=tones[(i+side+start/4+j)%4];
          g.fillRect(u+.026,v+.025,.794,.491);
          for(let k=0;k<10;k++){
            g.fillStyle=k%2?'#fff2af42':'#45643841';
            g.fillRect(u+.051,v+.05+k*.044,.737,.021);
          }
        }
      }
      const paths=[
        [[-.5,lane-.14],[2.28,lane],[8.8,lane],[11.5,lane+.23]],
        [[-.5,lane+.94],[1.92,lane],[6.2,lane],[6.8,lane-.53],[11.5,lane-.71]],
        [[2.68,lane-.62],[3.61,lane],[5.89,lane],[7.01,lane+.28],[9.46,lane],[11.5,lane-.46]]
      ];
      route(paths[district],'#dec493',.263);route(paths[district],'#a88964',.204);
      if(!district)route([[8.8,lane],[8.46,lane-.83],[7.34,lane-1.17]],'#d6b178',.14);
      if(district===1)route([[6.8,lane-.53],[6.65,lane-.83]],'#d6b178',.138);
    }
    const road=[[-.55,3.87],[2.05,3.87],[2.54,4.2],[4.46,4.2],[4.99,3.76],[10.13,3.76],[11.56,3.76]];
    const brook=[];
    for(let z=-.55;z<rows-.4;z+=.038)brook.push([river(z),z]);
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
  part(plane,owner(new T.MeshLambertMaterial({map:turf})),0xffffff,5.5,0,mid,12,rows,1,0,-half);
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
  const midnight=new T.Color(0x334173),mist=new T.Color(0x344051);
  return factor=>stars.traverse(node=>{
    if(node.material)node.material.color.setHex(0xffffff).lerp(node===dome?midnight:mist,factor);
  });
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
// A turnout is modelled in its own right-handed frame. Local +U is
// straight on from the common end, +V always points down the branch.
// The mirror sign reverses the winding as well as the handedness.
const cardinal={E:[1,0],S:[0,1],W:[-1,0],N:[0,-1]};
function turnout(key,index){
  const [ux,uz]=cardinal[key[1]],[vx,vz]=cardinal[key[2]];
  return {x:index%12,z:index/12|0,ux,uz,vx,vz,yaw:Math.atan2(-uz,ux),
    hand:ux*vz-uz*vx,index,key:key.slice(0,3),selected:key[3]==='1'};
}
const pointLength=.174,pointAngle=.321;
function switchSteel(kit,profile,hand){
  const xyz=[],rgb=[],tint=new T.Color();
  function run(curved,centre,from,to,segments){
    function vertex(i,j){
      const [a,y,c]=profile[j],v=centre+a;
      const t=from+(to-from)*i/segments;
      if(curved)xyz.push(-.5+(.5-v)*Math.sin(t),y,hand*(.5-(.5-v)*Math.cos(t)));
      else xyz.push(t-.5,y,hand*v);
      tint.setHex(c);rgb.push(tint.r,tint.g,tint.b);
    }
    for(let i=0;i<segments;i++)for(let j=0;j<profile.length-1;j++){
      const a=hand>0?j:j+1,b=hand>0?j+1:j;
      vertex(i,a);vertex(i,b);vertex(i+1,a);vertex(i+1,a);vertex(i,b);vertex(i+1,b);
    }
  }
  // The pair of stock rails run to the heel. Interrupt each crossing rail
  // for its flangeway. The two missing toes are supplied by moving blades.
  const frog=Math.acos(.449/.551),cross=.551*Math.sin(frog);
  run(false,-.051,0,1,1);run(true,.051,0,half,18);
  run(false,.051,pointLength,cross-.011,1);run(false,.051,cross+.011,1,1);
  run(true,-.051,pointAngle,frog-.019,4);run(true,-.051,frog+.019,half,13);
  run(false,-.032,.224,.426,1);
  run(true,.032,.432,.801,5);
  const g=kit.owner(new T.BufferGeometry());
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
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
    mesh.receiveShadow=true;
    mesh.count=0;
    return mesh;
  }
  for(const t of tracks){
    t.floor=rack(t.bank,ballast,capacity);
    t.rail=t.strips.map(g=>rack(g,chrome,capacity));
  }
  const forks=[-1,1].map(hand=>rack(switchSteel(kit,profile,hand),chrome,capacity));
  const wood=rack(sleeper,kit.lit,26*capacity),bolts=rack(kit.cube,kit.metal,56*capacity);
  const items=[wood,bolts,...forks,...tracks.flatMap(t=>[t.floor,...t.rail])];
  let raised=false;
  const shift=new T.Matrix4(),incline=new T.Matrix4();
  function put(mesh,c,x,y,z,angle,w=1,h=1,d=1){
    matrix.position.set(x,y,z);matrix.rotation.y=angle;matrix.scale.set(w,h,d);matrix.updateMatrix();
    if(raised)matrix.matrix.premultiply(incline);
    mesh.setMatrixAt(mesh.count,matrix.matrix);mesh.setColorAt(mesh.count++,tint.setHex(c));
  }
  function fork(key,index){
    const p=turnout(key,index);
    const {x,z,yaw,ux,uz,vx,vz,hand}=p;
    const bend=kinds.findIndex(k=>k.includes(key[0])&&k.includes(key[2]));
    put(tracks[0].floor,0xffffff,x,0,z,yaw);
    put(tracks[1].floor,0xffffff,x,-.0007,z,-(bend-2)*half);
    put(forks[hand>0?1:0],0xffffff,x,0,z,yaw);
    // Extended timbers support both routes together until they diverge.
    const tie=(u,v,a,len,wide=false)=>{
      const X=x+ux*u+vx*v,Z=z+uz*u+vz*v,Y=yaw-hand*a;
      put(wood,wide?0x60412e:0x774f35,X,.0228,Z,Y,.027,.012,len);
      const m=wide?.092-len*.5:0;
      for(const offset of [m-.051,m+.051]){
        put(bolts,0x594839,X+hand*Math.sin(Y)*offset,.0295,Z+hand*Math.cos(Y)*offset,Y,.022,.005,.035);
      }
    };
    for(let j=0;j<18;j++){
      const t=(j+.5)/18;
      const extra=t<.417?.5-Math.sqrt(.25-t*t):0;
      tie(t-.5,extra*.5,0,.184+extra,!!extra);
    }
    for(let j=0;j<7;j++){
      const a=half-(j+.5)*.109;
      tie(-.5+.5*Math.sin(a),.5-.5*Math.cos(a),a,.184);
    }
  }
  return (tiles,grades={})=>{
    for(const m of items)m.count=0;
    for(let index=0;index<tiles.length;index++){
      const key=tiles[index];
      const grade=grades[index];
      if(grade?.kind==='turntable')continue;
      raised=grade?.kind==='bridge';
      if(raised){
        const x=index%12,z=index/12|0;
        incline.identity();
        incline.elements[key==='EW'?1:9]=grade.dy;
        incline.setPosition(x,grade.y,z).multiply(shift.makeTranslation(-x,0,-z));
      }
      if(key?.length===4){fork(key,index);continue;}
      const kind=kinds.indexOf(key);if(kind<0)continue;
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

// Small moving parts are pooled by finish. Four barriers, both sets of
// flashing signals, every switch blade and the pickup use two draw calls,
// independent of the number of turnouts. No per-frame mesh allocation.
const crossings=[{x:1,z:3.87},{x:10,z:3.76}];
// Rebuild the approach circuit along the selected route on each edit.
// Adjacent tracks must never ring the bell. The samples overlap by a
// few millimetres on the straight and follow curves in either direction.
function approachCircuit(g,tiles){
  const origin={tiles,index:48+g.x,progress:g.z-3.5,exit:'S',time:0};
  const points=[];
  for(let i=-8;i<=8;i++){
    const p=layoutPose(origin,i*1.55/8);
    if(p)points.push(p);
  }
  return points;
}
function triggered(points,poses){
  for(const pose of poses||[])if(pose)for(const p of points){
    const dx=p.x-pose.x,dz=p.z-pose.z;
    if(dx*dx+dz*dz<.01)return true;
  }
  return false;
}
function fittings(parent,kit,material,max,label,dynamic=false){
  const mesh=kit.owner(new T.InstancedMesh(kit.cube,material,max));
  mesh.name=label;mesh.visible=false;mesh.count=0;parent.add(mesh);
  const matrix=new T.Object3D(),shade=new T.Color();
  if(dynamic)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Moving parts always stay within the tabletop clearance envelope.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(5.5,.25,(MAX_ROWS-1)/2),Math.hypot(COLS,MAX_ROWS)/2+1);
  function box(c,x,y,z,w,h,d,yaw=0,rx=0,rz=0){
    matrix.position.set(x,y,z);matrix.rotation.set(rx,yaw,rz,'YXZ');
    matrix.scale.set(w,h,d);matrix.updateMatrix();
    mesh.setMatrixAt(mesh.count,matrix.matrix);mesh.setColorAt(mesh.count++,shade.setHex(c));
  }
  function local(p,c,u,y,v,w,h,d,a=0,rz=0){
    box(c,p.x+p.ux*u+p.vx*v,y+(p.y||0),p.z+p.uz*u+p.vz*v,w,h,d,p.yaw-p.hand*a,0,rz);
  }
  function begin(){mesh.count=0;}
  function end(){
    mesh.visible=mesh.count>0;
    if(!mesh.count)return;
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
  }
  return {box,local,begin,end};
}

function controls(parent,kit){
  const fixed=fittings(parent,kit,kit.lit,capacity*28,'switch-machinery');
  const metal=fittings(parent,kit,kit.metal,capacity*12+80,'point-blades-and-barriers',true);
  const led=fittings(parent,kit,kit.glow,capacity*9+32,'lineside-signals',true);
  const gates=crossings.map(({x,z})=>({x,z,level:0,enabled:false,near:false,seen:false}));
  const beamLength=.418,amber=0xffa327,mint=0x5fffd4;
  let last=null,warning=false,tiles=[],grades={},switches=[],sensor=-1,pickup=null,dirty=true;
  function motor(p){
    const put=fixed.local;
    // Cast base, throwbar tunnel, ribbed point motor and hazard markings.
    put(p,0x4e4840,-.257,.017,-.202,.321,.032,.199);
    put(p,0x282e2f,-.268,.046,-.204,.289,.046,.173);
    put(p,0x8b8b76,-.271,.074,-.207,.237,.025,.145);
    put(p,0x222f33,-.271,.095,-.211,.219,.018,.129);
    for(const k of [-1,1]){
      put(p,0xf1bc49,-.268+k*.129,.076,-.207,.02,.032,.15);
      put(p,0xe4b660,-.268+k*.097,.101,-.211,.012,.011,.093);
      put(p,steel,-.348,.025,k*.078,.034,.013,.054);
    }
    for(let i=0;i<3;i++)put(p,iron,-.153+i*.025,.049,-.204,.008,.052,.148);
    // The two-aspect indicator clears the vehicle envelope on both routes.
    put(p,iron,-.066,.11,-.253,.026,.217,.025);
    put(p,0xf5ad23,-.066,.103,-.253,.029,.063,.028);
    put(p,0x142328,-.066,.252,-.253,.059,.115,.122);
    put(p,0x455256,-.066,.316,-.253,.098,.011,.142);
    put(p,0x1f332d,-.066,.243,-.253,.105,.012,.129);
    // Reversible reflective chevrons by the two exits.
    put(p,0x2c3634,.308,.019,.107,.147,.037,.069);
    put(p,0x2c3634,.107,.019,.323,.069,.037,.146);
  }
  function blades(p){
    const t=p.throw;
    const put=metal.local;
    const toe=-.5+pointLength;
    put(p,0x6b7166,-.411,.036,-.095+t*.029,.017,.011,.322);
    put(p,0xf4cb7b,-.411,.043,-.128+t*.03,.036,.012,.039);
    // Two independently tapered blades, both attached at the heel.
    // The open side leaves clearance for the wheel flange.
    for(let i=0;i<4;i++){
      const a=i/4,b=(i+1)/4;
      const u=-.5+pointLength*a;
      const n=(1-a)*(1-a),m=(1-b)*(1-b);
      const v=.051-.025*t*n,d=.051-.025*t*m;
      put(p,0xd6cfb7,(u+toe+pointLength*(b-1))*.5,.039,(v+d)*.5,
        Math.hypot(pointLength*.25,d-v)+.001,.012,.005+i*.002,Math.atan2(d-v,pointLength*.25));
      const x1=-.5+.551*Math.sin(pointAngle*a),x2=-.5+.551*Math.sin(pointAngle*b);
      const y1=.5-.551*Math.cos(pointAngle*a)+.024*(1-t)*n;
      const y2=.5-.551*Math.cos(pointAngle*b)+.024*(1-t)*m;
      put(p,0xe0d7b9,(x1+x2)*.5,.039,(y1+y2)*.5,
        Math.hypot(x2-x1,y2-y1)+.001,.012,.005+i*.002,Math.atan2(y2-y1,x2-x1));
    }
    const colour=p.selected?amber:mint;
    const direction=t*half;
    led.local(p,colour,-.271,.108,-.211,.125,.011,.025,direction);
    for(const s of [-1,1]){
      const u=.034*Math.cos(direction)-s*.022*Math.sin(direction);
      const v=.034*Math.sin(direction)+s*.022*Math.cos(direction);
      led.local(p,colour,u-.271,.11,v-.211,.066,.011,.022,direction-s*.718);
    }
    led.local(p,p.selected?0x122e27:mint,-.066,.272,-.253,.066,.041,.079);
    led.local(p,p.selected?amber:0x54311b,-.066,.221,-.253,.066,.033,.079);
    led.local(p,p.selected?0x415753:mint,.308,.041,.107,.11,.009,.021);
    led.local(p,p.selected?amber:0x5d4b3a,.107,.041,.323,.021,.009,.11);
  }
  function reader(){
    const p=pickup;
    if(p.y)fixed.local(p,0x6b695d,0,-p.y*.5,0,.133,p.y,.102);
    fixed.local(p,0x25383c,0,.024,0,.219,.046,.147);
    fixed.local(p,0x3b78ad,0,.076,0,.174,.069,.116);
    fixed.local(p,0x15283a,0,.107,0,.174,.027,.116);
    fixed.local(p,ivory,0,.126,0,.131,.016,.098);
    fixed.local(p,0x143e54,0,.137,0,.119,.009,.079);
    fixed.local(p,0x818077,0,.023,-Math.sign(p.side)*.077,.037,.027,.099);
    for(const s of [-1,1])fixed.local(p,brass,s*.085,.092,0,.018,.012,.117);
    // The magnetic contact sits between the rails, clear of both flanges.
    fixed.local(p,0x384342,-p.offset,.032,-p.side,.144,.013,.044);
    fixed.local(p,0xabb2a9,-p.offset,.039,-p.side,.114,.007,.033);
  }
  function install(){
    fixed.begin();
    for(const p of switches)motor(p);
    pickup=null;
    if(sensor>=0&&(tiles[sensor]==='EW'||tiles[sensor]==='NS')){
      const east=tiles[sensor]==='EW',row=sensor/12|0,col=sensor%12;
      let side=.221,offset=0;
      // Keep the pickup outside the island platform and away from gates.
      if(east&&(row===6||row===1)){
        offset=.251;
        side=Math.abs(col+offset-river(row))<.62?-.264:-.185;
      }
      if(!east&&row===4)offset=.339;
      const g=grades[sensor];
      if(g?.kind==='bridge'){side=.297;offset=0;}
      if(g?.kind==='tunnel'){side=-.392;offset=.398;}
      pickup={x:col+(east?offset:-side),z:row+(east?side:offset),ux:east?1:0,uz:east?0:1,
        vx:east?0:-1,vz:east?1:0,hand:1,yaw:east?0:-half,side,offset,y:g?.y||0};
      reader();
    }
    fixed.end();
  }
  function atSensor(poses){
    for(const car of poses||[]){
      if(car&&Math.abs(car.x-sensor%12)<.306&&Math.abs(car.z-(sensor/12|0))<.306)return true;
    }
    return false;
  }
  function readSensor(poses){
    const p=pickup,aligned=atSensor(poses);
    const glow=aligned?0xffba4d:0x58e3ff;
    for(const s of [-1,1])led.local(p,glow,s*.084,.11,0,.014,.021,.117);
    // Luminous stop bars, visible from above.
    for(const s of [-1,1])led.local(p,glow,s*.021,.143,0,.02,.008,.061);
    led.local(p,glow,-p.offset,.044,-p.side,.043,.007,.023);
    p.lit=aligned;
  }
  function barrier(g,now){
    const on=g.near||g.level>0;
    const side=Math.floor(now/374)%2?1:-1;
    const t=g.level*g.level*(3-2*g.level);
    for(const s of [-1,1]){
      const x=g.x+.252*s,z=g.z+.202*s,angle=s*(1-t)*1.42;
      const cos=Math.cos(angle),sin=Math.sin(angle);
      // Orient the striped pole around the fixed gearbox pivot, including
      // the short steel counterweight behind it.
      const slat=(c,d,len,w,h)=>metal.box(c,x,.138+sin*d*s,z-cos*d*s,w,h,len,0,angle);
      slat(0xe4e0cc,.5*beamLength,beamLength,.021,.025);
      slat(0x38423f,-.036,.074,.039,.049);
      for(let i=0;i<7;i++)slat(i%2?0xe74b2f:0xffc551,.036+i*.059,.029,.023,.027);
      // Two faces on each mast make the alternating lamps readable both
      // from the driver's eye and from across the table.
      for(const k of [-1,1]){
        const light=on&&k===side;
        led.box(light?0xff240b:0x551f19,x+k*.038,.263,z,.045,.041,.067);
        if(light)led.box(0xffb788,x+k*.038,.264,z,.019,.022,.069);
      }
      led.box(on?0xf33c15:0x719790,x,.289,z,.074,.009,.047);
      if(on)led.box(side*s>0?0xff3414:0xffab2f,x,.138+sin*beamLength*s,z-cos*beamLength*s,.027,.027,.029);
    }
  }
  function draw(poses,now){
    metal.begin();led.begin();
    for(const p of switches)blades(p);
    for(const g of gates)if(g.enabled)barrier(g,now);
    if(pickup)readSensor(poses);
    metal.end();led.end();dirty=false;
  }
  function setTiles(next,heights={}){
    grades=heights;
    tiles=next.slice();
    const previous=switches;switches=[];
    for(let i=0;i<tiles.length;i++){
      if(tiles[i]?.length!==4)continue;
      const p=turnout(tiles[i],i),last=previous.find(q=>q.index===i&&q.key===p.key);
      p.throw=last?.throw??Number(p.selected);switches.push(p);
    }
    for(const g of gates){
      g.enabled=tiles[g.x+48]==='NS'&&!grades[g.x+48];
      if(g.enabled)g.circuit=approachCircuit(g,tiles);
      else{g.near=false;g.seen=false;g.level=0;}
    }
    install();draw([],last||0);
  }
  function setSensors(indices){
    const next=indices?.[0]??-1;
    if(sensor===next)return;
    sensor=next;install();draw([],last||0);
  }
  function animate(poses,now){
    const dt=last===null?0:Math.min(200,Math.max(0,now-last));
    last=now;let moving=false;
    for(const p of switches){
      const goal=Number(p.selected);
      if(p.throw===goal)continue;
      const step=dt/176;
      p.throw=goal?Math.min(1,p.throw+step):Math.max(0,p.throw-step);
      moving=moving||p.throw!==goal;dirty=true;
    }
    warning=false;
    for(const g of gates){
      if(!g.enabled)continue;
      const near=triggered(g.circuit,poses);
      const before=g.level;
      if(!g.seen){g.seen=true;g.level=Number(near);}
      else g.level=near?Math.min(1,g.level+dt/489):Math.max(0,g.level-dt/736);
      const phase=Math.floor(now/374)%2;
      if(before!==g.level||near!==g.near||(near||g.level>0)&&phase!==g.phase)dirty=true;
      g.phase=phase;
      g.near=near;warning=warning||near||g.level>0;
    }
    if(pickup&&pickup.lit!==atSensor(poses))dirty=true;
    if(dirty)draw(poses,now);
    return warning||moving;
  }
  return {setTiles,setSensors,animate,get crossing(){return warning;}};
}

function siding(tiles){
  return tiles[15]?.startsWith?.('WES')&&tiles[20]?.startsWith?.('EWS')&&
    tiles[27]==='NE'&&tiles[32]==='WN'&&[16,17,18,19,28,29,30,31].every(i=>tiles[i]==='EW');
}

function scenery(parent,kit,rows){
  const b=kit.batch(parent),r=seed(481);
  const {box,alloy,rod,lamp,post,oval,cone,shadow,sign,when}=b;
  // A scenic item owns its entire footprint. Editing a cell can remove
  // the whole building or grove, never a stray chimney or unsupported roof.
  const occupy=(x,z,dx,dz=dx)=>{
    const cells=[];
    for(let i=Math.max(0,Math.floor(x-dx+.5));i<=Math.min(11,Math.floor(x+dx+.5));i++){
      for(let j=Math.max(0,Math.floor(z-dz+.5));j<=Math.min(rows-1,Math.floor(z+dz+.5));j++)cells.push(j*12+i);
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
      b.lantern(sx-.159*s,.441,sz,.56);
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
    when(tiles=>(ids.every(i=>tiles[i]==='EW')||(!main&&siding(tiles)))&&[x-1,x,x+1].every(k=>!tiles[Math.round(k)+dz*12]));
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
        b.windowPane(0x93b7ab,tx,.297,cz+s*.254,.09,.078,.008);
        box(0xeae3b9,tx,.286,cz+s*.259,.006,.117,.007);
      }
    }
    box(0x314f4e,x,.589,cz,1.327,.046,.043);
    box(iron,x,.442,cz+side*.334,.394,.132,.034);
    sign(main?'縱 谷 模 型 線':'北  岸',x,.442,cz+side*.357,.374,.113,side<0?pi:0);
    for(const s of [-1,1])tree(x+.819*s,cz,.58,main?3:0);
  }
  station(4,6,1,true);station(8,1,-1,false);

  // Both tracks serve a single island platform. Its ends clear the
  // overhang of vehicles leaving either set of points.
  when(siding);
  const mid=5.5,z0=1.5;
  shadow(mid,z0,4.68,1.325);
  box(0x4d4940,mid,.051,z0,3.398,.091,.689);
  box(0x887f68,mid,.093,z0,3.43,.032,.729);
  box(0xcfc19d,mid,.111,z0,3.432,.016,.714);
  for(const s of [-1,1]){
    const edge=z0+.329*s;
    box(0xedb434,mid,.122,edge,3.423,.008,.024);
    for(let i=-8;i<=8;i++){
      box(ivory,mid+i*.196,.124,edge+s*.018,.13,.006,.011);
      box(steel,mid+i*.196,.071,edge+s*.028,.019,.074,.019);
    }
    for(const j of [-1,1]){
      const x=mid+j*1.425;
      for(const d of [-1,1])post(iron,x+d*.148,.236,z0+s*.177,.01,.231);
      box(iron,x,.339,z0+s*.177,.346,.125,.033);
      sign('北  岸',x,.339,z0+s*.195,.325,.108,s<0?pi:0);
      box(0x3a4f4d,x,.399,z0+s*.177,.381,.018,.067);
      if(s<0)continue;
      box(0x784524,x,.151,z0,.702,.065,.17);
      for(let i=-3;i<4;i++){
        oval(i%2?0x678241:0x487339,x+i*.084,.207,z0,.084,.066,.077,i*.34);
        oval(i%3===1?0xfa7351:0xf4b644,x+i*.084,.267,z0,.035,.039,.037);
      }
    }
    box(0x275d65,mid,.482,z0+s*.119,1.936,.027,.262,0,s*.256);
    box(0xd9b384,mid,.446,z0+s*.242,1.96,.028,.021);
    lamp(0xffe2a6,mid,.421,z0+s*.183,1.814,.012,.022);
    for(let k=-7;k<=7;k++)box(0x548580,mid+k*.124,.502,z0+s*.118,.012,.011,.256,0,s*.256);
    for(let j=-1;j<=1;j++){
      const x=mid+j*.824;
      box(iron,x,.279,z0+s*.064,.041,.327,.042);
      rod(oak,x,.315,z0+s*.064,x,.457,z0+s*.219,.017);
      if(s>0)box(timber,x,.438,z0,.047,.041,.442);
    }
    sign('月 台 1',mid,.366,z0+s*.122,.328,.101,s<0?pi:0);
  }
  box(0x183f41,mid,.516,z0,1.96,.032,.047);
  box(0x183f41,mid,.371,z0,.348,.132,.234);
  for(const s of [-1,1]){
    const x=mid+s*.415;
    box(timber,x,.192,z0,.431,.034,.145);
    box(oak,x,.229,z0,.438,.082,.015);
    for(const k of [-1,1])box(iron,x+.136*k,.151,z0,.03,.076,.129);
  }
  for(let i=0;i<6;i++){
    const x=mid+(i-2.5)*.345,z=z0+(i%2?.211:-.192);
    box([0x215869,0xc84929,0xd99936][i%3],x,.199,z,.037,.072,.038);
    oval(0xd29263,x,.255,z,.023,.024,.021);
    oval(0x412f23,x,.27,z,.023,.016,.022);
    for(const s of [-1,1])rod(iron,x+s*.012,.122,z,x+s*.01,.176,z,.008);
    box(0x7c503a,x+.041,.146,z,.032,.052,.031);
  }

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
      b.windowPane(0x8cb8b7,x,height*.57+.057,z+s*.172,.287,.072,.009);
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
  for(const {x,z} of crossings){
    when(t=>t[48+x]==='NS');
    for(const s of [-1,1]){
      const tx=x+s*.252,tz=z+s*.202;
      shadow(tx+.017,tz-.025,.19,.22);
      box(0x786759,x+s*.113,.024,z,.099,.035,.296);
      for(let k=0;k<4;k++)box(0xa99884,x+s*.113,.042,z-.111+k*.074,.098,.002,.064);
      box(steel,tx,.024,tz,.109,.044,.097);
      post(iron,tx,.211,tz,.014,.389);
      for(let k=0;k<5;k++)post(0xfcb02f,tx,.062+k*.061,tz,.015,.029);
      box(0x7b471d,tx,.107,tz,.086,.135,.061);
      box(0xffb327,tx,.116,tz,.09,.107,.064);
      post(iron,tx,.138,tz,.032,.107,0,half);
      post(steel,tx,.138,tz,.021,.114,0,half);
      for(const f of [-1,1]){
        box(0x232f34,tx,.355,tz+f*.005,.205,.033,.014,0,0,f*.653);
        box(0xfbc132,tx,.355,tz+f*.005,.191,.022,.017,0,0,f*.653);
        box(iron,tx+f*.038,.263,tz,.074,.066,.058);
        box(iron,tx+f*.038,.291,tz,.065,.013,.078);
      }
      box(iron,tx,.206,tz,.121,.054,.025);
      for(const d of [-1,1])sign('平交道',tx,.206,tz+d*.014,.119,.051,d>0?0:pi);
      post(steel,tx,.434,tz,.028,.048);
      post(iron,tx,.45,tz,.033,.016);
      box(0xfff4df,x+s*.394,.006,z,.023,.009,.29);
    }
    box(0x857464,x,.023,z,.073,.031,.274);
  }
  occupy(5.077,3.761,.409,.205);
  for(const s of [-1,1]){
    box(0xdad2aa,5.13,.031,3.76+s*.151,.926,.064,.032);
    box(rust,5.13,.085,3.76+s*.151,.947,.018,.021);
    for(let j=0;j<7;j++)box(timber,4.72+j*.137,.053,3.76+s*.15,.022,.053,.022);
  }
  for(const z of [1,6,...Array.from({length:rows-ROWS},(_,i)=>i+ROWS)]){
    const x=river(z);
    when(tiles=>tiles[z*12+Math.round(x)]==='EW'&&(z!==1||!siding(tiles)));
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
      when(t=>t[z*12+x]==='EW'&&!t.signals?.[z*12+x]&&(z!==1||x<4||x>7||!siding(t)));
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
          when(t=>t[z*12+x]==='EW'&&t[z*12+x+end]==='EW'&&!t.signals?.[z*12+x]&&!t.signals?.[z*12+x+end]&&(z!==1||!siding(t)));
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
      when(t=>t[Math.round(z)*12+Math.round(x)]==='EW'&&(z>2||!siding(t)));
      for(let j=0;j<13;j++){
        const u=x+j*.029,v=z+.041*Math.sin(j*1.814);
        const h=.031+.034*r();
        cone(0x65833b,u,.027,v,.031,h+.012,.021);
        oval([0xffce4b,0xff8866,0xfff1cb][j%3],u,h,v,.021,.021,.023,j*.54);
      }
    }
  }
  // Warm enamel lanterns lead the eye from the river towards the fields.
  for(const z of [1,6]){
    const side=z===1?1:-1;
    for(const x of [2.43,3.9,6.48,8.62,9.36]){
      const edge=z+side*.366;
      when(t=>t[z*12+Math.round(x)]==='EW'&&(z===6||!siding(t)));
      post(iron,x,.171,edge,.012,.34);
      post(iron,x,.048,edge,.028,.096);
      box(oak,x,.352,edge,.118,.018,.086);
      box(iron,x,.426,edge,.105,.016,.101);
      cone(iron,x,.45,edge,.081,.051,.081,pi*.25);
      lamp(0xffda79,x,.391,edge,.069,.065,.069);
      for(const d of [-1,1])box(iron,x+.036*d,.391,edge+.035*d,.006,.073,.006);
      b.lantern(x,.391,edge,.68);
    }
  }
  // Match-scale verge grasses and tiny wildflowers. All living inside
  // the ballast margin so the next construction cell stays unobstructed.
  const flora=seed(2911);
  for(const z of [1,6])for(let x=2;x<=9;x++){
    if(x===5||x===6||x===9)continue;
    when(t=>t[z*12+x]==='EW'&&(z===6||!siding(t)));
    for(let i=0;i<34;i++){
      const u=x-.46+.92*flora(),v=z+(z===1?1:-1)*(.228+flora()*.245);
      const height=.031+.056*flora();
      cone([0x93a73c,0xa0ad4c,0x82933f,0x5e8236][i%4],u,height*.5,v,.023,height,.012,flora()*3,.48,flora()-.5);
      if(i%6===2)box(i%4?0xffca65:0xffefce,u,height,v,.018,.019,.019,.6);
    }
  }
  // A timber footbridge and a different landmark at each new bend. Use
  // the usual occupancy masks so track, signals and custom scenery win.
  for(let start=ROWS;start<rows;start+=ROW_STEP){
    const block=(start-ROWS)/ROW_STEP,section=block%3,lane=start+1.45,x=river(lane);
    const trees=[3,0,1,0,3,1,0,1][block],roof=roofs[block%roofs.length];
    for(let i=0;i<34;i++){
      const z=start-.37+r()*3.76,bank=river(z)+(i%2?1:-1)*(.277+r()*.085);
      if(Math.abs(z-lane)<.24)continue;
      occupy(bank,z,.069);
      oval(i%4?0x867e68:0xbab096,bank,.021,z,.057,.04,.076,r()*4);
      if(i%5===0)tree(bank,z,.26+.156*r(),trees);
    }
    occupy(x,lane,.58,.22);
    shadow(x,lane,1.51,.472);
    for(let i=-8;i<=8;i++)box(i%2?oak:timber,x+i*.063,.038,lane,.06,.039,.316);
    for(const side of [-1,1]){
      const z=lane+side*.139;
      box(vermilion,x,.172,z,1.055,.021,.024);
      box(timber,x,.122,z,1.039,.011,.018);
      for(let i=-3;i<=3;i++)post(vermilion,x+i*.166,.113,z,.014,.197);
      for(const end of [-1,1]){
        post(iron,x+end*.498,.218,z,.023,.094);
        lamp(0xffd46a,x+end*.498,.274,z,.062,.079,.062);
        cone(iron,x+end*.498,.337,z,.082,.054,.082,pi/4);
        b.lantern(x+end*.498,.274,z,.48);
      }
    }
    const plaza=section===1?2.68:8.08,direction=section===1?-1:1;
    for(let i=-1;i<=1;i++){
      const h=.262+r()*.083;
      cottage(plaza+i*.584,lane-direction*(.41+.04*i),h,i?roofs[(i+3)%4]:roof,
        i?0xe9cb9a:0xffe2b9,i?'':['茶 屋','米 糧 行','鐵 道 便 當','泉 旅 社','山 貨 行','海 岸 食 堂','花 店','月 台 書 局'][block]);
    }
    for(const x of [plaza-.83,plaza+.83]){
      const z=lane-direction*.184;
      occupy(x,z,.093);
      post(iron,x,.186,z,.014,.375);
      box(iron,x,.37,z,.113,.032,.118);
      lamp(0xffdb7b,x,.408,z,.087,.083,.084);
      cone(iron,x,.477,z,.106,.058,.106,pi/4);
      b.lantern(x,.408,z,.85);
    }
    for(const [u,v] of [[.09,.21],[1.52,2.65],[6.58,.3],[10.81,.87],[10.79,3.12],[.05,3.09]]){
      for(let i=0;i<4;i++){
        const tx=u+r()*.46-.23,tz=start+v+r()*.38-.19;
        occupy(tx,tz,.19);
        tree(tx,tz,.352+.367*r(),i%3?trees:1);
      }
    }
    const z=start+2.51;
    if(section===0){
      cottage(7.32,start+.21,.336,roofs[2]);cottage(8.06,start+.24,.289,roofs[0]);
      for(let i=0;i<16;i++){
        const tx=1.23+i*.217,tz=start+1.074+.059*Math.sin(i*2.4);
        occupy(tx,tz,.083);
        for(let j=0;j<4;j++){
          const u=tx+r()*.082,v=tz+r()*.08;
          cone(0x568039,u,.045,v,.04,.089,.027);
          oval(j%2?0xffb9b1:0xffe0ad,u,.094,v,.036,.032,.034);
        }
      }
      for(let i=0;i<7;i++){
        const tx=2.05+i*.278;
        occupy(tx,z,.134,.54);
        for(let j=-4;j<=4;j++)oval(j%2?0x396544:0x567c37,tx,.099,z+j*.113,.117,.135,.111);
      }
      occupy(3.05,z-.566,1.15,.09);picket(2.001,z-.566,2.091,true);
    }else if(section===1){
      for(const tx of [6.42,6.83]){
        occupy(tx,start+.5,.205);
        post(0xe1d0a9,tx,.332,start+.5,.173,.664);
        for(const y of [.099,.504,.64])post(0x39716b,tx,y,start+.5,.182,.034);
        cone(steel,tx,.745,start+.5,.212,.176,.212);
        for(let j=0;j<8;j++)box(iron,tx,.102+j*.074,start+.68,.053,.009,.009);
      }
    }else{
      for(let i=0;i<10;i++){
        const tx=2.2+i%5*.429,tz=z+(i<5?-.274:.235),h=.28+r()*.416;
        occupy(tx,tz,.346);
        oval(0x7f8848,tx,-.021,tz,.369,h,.356,i);
        tree(tx,tz,.454+r()*.342,1,h*.75);
      }
      // Roadside shrine, mossy steps and a line of red lanterns.
      const u=2.64,v=lane-.84;
      occupy(u,v,.61,.51);
      shadow(u,v,1.69,1.42);
      for(let i=0;i<4;i++)box(0x8f8977,u,i*.041,v-i*.06,.92-i*.079,.071,.86-i*.08);
      box(0x944628,u,.345,v-.106,.517,.361,.325);
      box(0x392519,u,.32,v+.066,.24,.32,.026);
      for(const side of [-1,1]){
        box(teal,u,.59,v-.11+side*.14,.865,.061,.391,0,side*.45);
        box(brass,u,.519,v-.11+side*.317,.889,.033,.038);
        post(vermilion,u+.259*side,.34,v+.072,.031,.388);
        lamp(0xffba58,u+.187*side,.417,v+.134,.072,.129,.071);
        b.lantern(u+.187*side,.417,v+.134,.55);
      }
      box(iron,u,.694,v-.11,.896,.047,.055);
      for(let i=0;i<18;i++){
        const tx=i<9?.41+r()*1.19:7.11+r()*3.45,tz=start+(i<9?.33:2.53)+r()*.61;
        occupy(tx,tz,.224);tree(tx,tz,.41+r()*.465,i%3?1:0);
      }
    }
  }
  return b.flush();
}


function coach(parent,kit,number,paint){
  const car=new T.Group();car.name='miniature-'+(number+1);parent.add(car);
  const b=kit.batch(car),{box,rod,post,alloy,lamp,shadow,sign}=b;
  const cab=number===0?-1:number===2?1:0;
  const orange=paint?.accent??0xf05226,yellow=paint?.accent??0xf4ad39,blue=0x17344a;
  const ivory=paint?.body??0xfff2dc;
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
  const colors=[iron,orange,orange,ivory,yellow,ivory,orange,orange,paint?.roof??0xede4cd,paint?.roof??0xded7c1,
    paint?.roof??0xded7c1,paint?.roof??0xede4cd,orange,orange,ivory,yellow,ivory,orange,orange,iron,iron];
  const points=[],rgb=[],pigment=new T.Color();
  function vertex(j,k){
    const [z,w,h]=rows[j],p=ring[k%ring.length];
    points.push(p[0]*w*.5,.079+p[1]*h,z);rgb.push(pigment.r,pigment.g,pigment.b);
  }
  for(let k=0;k<ring.length;k++){
    pigment.setHex(colors[k]);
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
        b.windowPane(0x3c667a,s*.097,.196,z,.005,.049,.038);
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


// A short centre-cab diesel and two ISO-style ribbed container wagons.
// The bogie spacing and couplers match the passenger set, so switching a
// consist leaves all three car centres on the same points of the route.
function freightCoach(parent,kit,i,paint){
  const car=new T.Group(),b=kit.batch(car);
  car.name=i?'intermodal-flat-'+i:'yard-diesel';parent.add(car);
  const {box,alloy,post,lamp,rod,shadow,sign,windowPane}=b;
  const diesel=paint?.body??0x116761,chrome=0xa6acaa,lemon=paint?.accent??0xffc054,soot=paint?.roof??0x243139;
  shadow(0,0,.327,.811,.046);shadow(0,0,.217,.664,.0464);
  box(soot,0,.076,0,.149,.041,.535);
  box(0x252b2e,0,.064,0,.084,.019,.577);
  box(0x46565a,0,.093,0,.184,.025,.546);
  for(const side of [-1,1]){
    box(soot,0,.066,side*.168,.135,.044,.133);
    box(iron,0,.064,side*.271,.058,.027,.054);
    for(const x of [-1,1]){
      for(const d of [-1,1]){
        const z=side*.168+d*.043;
        post(0x1c2427,.052*x,.066,z,.026,.024,0,half);
        post(0x91887b,.067*x,.066,z,.012,.009,0,half);
      }
      box(iron,.07*x,.068,side*.168,.015,.017,.114);
    }
    for(let j=-2;j<3;j++)box(lemon,.094*side,.09,j*.087,.008,.012,.041);
  }
  if(!i){
    // Short hood at the nose, long hood behind the crew cab.
    box(diesel,0,.153,.027,.129,.104,.443);
    box(0x123e42,0,.206,.092,.122,.015,.286);
    box(0x2e7470,0,.198,-.208,.127,.022,.092);
    box(soot,0,.062,0,.132,.052,.175);
    box(diesel,0,.156,-.078,.168,.114,.151);
    box(0x183b44,0,.246,-.078,.17,.081,.15);
    for(const s of [-1,1]){
      box(0x70a2a5,0,.251,-.078+s*.076,.139,.055,.006);
      box(diesel,0,.249,-.078+s*.081,.007,.061,.009);
      windowPane(0x99c2bd,s*.086,.255,-.078,.007,.05,.117);
      box(diesel,s*.091,.249,-.079,.005,.069,.009);
      box(lemon,s*.086,.169,-.078,.005,.018,.15);
      sign('D 32',s*.088,.132,-.078,.082,.039,s*half);
      box(lemon,s*.067,.164,.123,.008,.023,.249);
      box(0x263839,s*.069,.153,.171,.008,.069,.1);
      for(let k=0;k<7;k++)alloy(steel,s*.074,.154,.129+.014*k,.004,.057,.007);
      box(lemon,s*.068,.166,-.203,.008,.028,.095);
      lamp(0xffebac,s*.055,.134,-.25,.026,.019,.011);
      for(const [a,z] of [[-.253,-.174],[.018,.249]]){
        rod(lemon,s*.089,.179,a,s*.089,.179,z,.004);
        for(const t of [a,z])rod(lemon,s*.089,.106,t,s*.089,.18,t,.004);
      }
      box(soot,0,.111,.268*s,.184,.056,.018);
      for(let k=-2;k<=2;k++)box(lemon,k*.037,.111,.279*s,.017,.062,.007,0,0,-.42*s);
    }
    box(ivory,0,.294,-.078,.193,.021,.194);
    box(lemon,0,.304,-.078,.172,.009,.181);
    box(0xe0a340,0,.309,-.078,.069,.008,.078);
    lamp(0xffeda9,0,.289,-.175,.042,.017,.008);
    box(0x0b3a43,0,.167,-.248,.127,.074,.015);
    sign('貨 運',0,.166,-.258,.089,.042,pi);
    post(chrome,0,.232,.037,.026,.042);
    post(soot,0,.26,.037,.03,.025);
    post(chrome,0,.219,.158,.056,.019);
    post(soot,0,.231,.158,.049,.009);
    for(let j=0;j<6;j++){
      const a=j*pi/3;
      box(steel,.024*Math.cos(a),.238,.158-.024*Math.sin(a),.04,.005,.013,a+.32);
    }
    post(chrome,0,.24,.158,.012,.01);
  }else if(i===3){
    car.name='insulated-tank';
    const pearl=0xeeeade,red=0x994534;
    for(const d of [-1,1]){
      box(0x465866,0,.132,d*.162,.154,.074,.036);
      post(pearl,0,.194,.231*d,.072,.025,half);
      post(0xc5c8bd,0,.194,.244*d,.054,.012,half);
      box(red,0,.113,.26*d,.168,.017,.021);
      lamp(0xcd371c,.062*d,.11,.272,.023,.02,.009);
    }
    post(pearl,0,.194,0,.087,.447,half);
    post(0xd3512a,0,.194,0,.089,.118,half);
    post(steel,0,.286,0,.037,.033);
    post(soot,0,.305,0,.046,.01);
    for(const d of [-1,1]){
      for(const z of [.08,.176])post(0x9b9e94,0,.194,d*z,.09,.011,half);
      sign('V R',.09*d,.197,0,.079,.036,d*half);
      box(chrome,.097*d,.129,0,.009,.013,.417);
      for(const u of [-1,1])rod(soot,.098*d,.116,.136+u*.027,.098*d,.291,.136+u*.027,.003);
      for(let j=0;j<6;j++)rod(chrome,.099*d,.127+j*.03,.109,.099*d,.127+j*.03,.163,.003);
      for(const u of [-1,1])rod(red,.058*d,.264,.087*u,.058*d,.319,.087*u,.003);
      rod(red,.058*d,.319,-.087,.058*d,.319,.087,.003);
    }
  }else if(i===4){
    car.name='copper-valley-steam';
    const red=0xb83b23,black=paint?.roof??0x172629,gold=paint?.accent??0xefb855;
    // Brass-banded boiler, boxed firebox, cab and bunker.
    box(red,0,.112,0,.188,.027,.53);
    post(0x2b393a,0,.208,-.07,.079,.335,half);
    for(const z of [-.232,-.167,-.042,.049])post(gold,0,.208,z,.081,.011,half);
    post(black,0,.208,-.247,.076,.019,half);
    post(steel,0,.208,-.258,.053,.009,half);
    post(black,0,.208,-.264,.043,.012,half);
    post(gold,0,.208,-.277,.014,.017,half);
    post(gold,0,.292,-.235,.028,.03,half);
    lamp(0xffedb8,0,.292,-.252,.04,.033,.012);
    post(black,0,.304,-.165,.028,.069);
    post(0x946032,0,.341,-.165,.036,.019);
    post(black,0,.357,-.165,.044,.019);
    post(0x425453,0,.365,-.165,.028,.007);
    post(brass,0,.299,-.076,.029,.044);
    post(soot,0,.289,.012,.041,.036);
    post(gold,0,.31,.012,.042,.012);
    box(paint?.body??0x174842,0,.198,.136,.181,.178,.154);
    box(black,0,.262,.136,.174,.079,.16);
    box(gold,0,.212,.136,.187,.011,.151);
    box(black,0,.151,.231,.181,.073,.052);
    for(let j=-2;j<=2;j++)b.oval(0x2d3433,j*.033,.189,.226,.021,.019,.028,j*.425);
    for(const d of [-1,1]){
      box(black,d*.048,.326,.133,.109,.024,.198,0,0,-.186*d);
      box(gold,d*.095,.313,.133,.013,.021,.199);
      windowPane(0x6e9697,d*.091,.264,.139,.005,.062,.117);
      box(0x235849,d*.095,.265,.139,.007,.068,.01);
      sign('V R',d*.093,.161,.139,.078,.043,d*half);
      rod(gold,d*.079,.223,-.211,d*.079,.223,.064,.004);
      for(const z of [-.182,-.039,.035])rod(gold,d*.061,.223,z,d*.081,.223,z,.004);
      post(black,d*.078,.116,-.185,.033,.103,half);
      for(let j=-1;j<2;j++){
        const z=j*.089-.005;
        post(black,d*.078,.092,z,.05,.019,0,half);
        post(red,d*.089,.092,z,.043,.012,0,half);
        for(let k=0;k<4;k++)box(0xe06a3d,d*.095,.092,z,.004,.073,.008,0,k*pi*.25);
        post(gold,d*.097,.092,z,.014,.01,0,half);
      }
      rod(chrome,d*.1,.081,-.176,d*.1,.081,.086,.006);
      rod(steel,d*.1,.077,-.105,d*.1,.111,-.184,.005);
    }
    for(let j=-3;j<=3;j++)box(red,.025*j,.088,-.273,.014,.068,.013,.441);
    box(red,0,.063,-.288,.179,.018,.011);
    for(const d of [-1,1]){
      windowPane(0x567780,d*.042,.264,.219,.054,.054,.008);
      lamp(0xb42f15,d*.073,.118,.267,.019,.015,.009);
    }
  }else{
    const shell=i===1?0xb4482a:0x22678c;
    const rim=i===1?0xd46b36:0x4685a0;
    const rib=i===1?0x96361e:0x1e567b;
    for(const s of [-1,1]){
      box(0xb78d61,0,.108,s*.235,.177,.013,.056);
      box(0x3a4249,s*.085,.115,0,.012,.019,.476);
    }
    const n=i===1?1:2;
    for(let j=0;j<n;j++){
      const len=n===1?.487:.236,z=n===1?0:(j-.5)*.25;
      const hue=j?0xd9ab45:shell,trim=j?0xf7c968:rim;
      box(hue,0,.192,z,.165,.161,len);
      box(trim,0,.275,z,.172,.009,len);
      for(let k=1;k<len/.029;k++){
        const at=z-len/2+.029*k;
        box(hue,0,.282,at,.152,.006,.013);
        for(const s of [-1,1])box(j?0xb28234:rib,s*.083,.193,at,.005,.145,.013);
      }
      for(const s of [-1,1]){
        box(trim,s*.085,.272,z,.009,.018,len);
        box(trim,s*.085,.124,z,.009,.018,len);
        box(soot,s*.089,.193,z,.007,.063,.138);
        sign(j?'V R':'谷 運',s*.094,.193,z,.132,.061,s*half);
        const back=z+s*len*.5;
        box(rib,0,.191,back,.165,.141,.009);
        box(trim,0,.195,back+s*.006,.005,.14,.005);
        for(const d of [-1,1]){
          box(trim,.082*d,.192,back,.012,.166,.014);
          alloy(chrome,.036*d,.191,back+s*.007,.005,.134,.006);
          box(brass,.036*d,.171,back+s*.011,.021,.006,.006);
          box(0xe5cc98,.076*d,.281,back,.019,.008,.021);
        }
      }
    }
    if(i===2)for(const s of [-1,1])lamp(0xff4e33,s*.066,.104,.277,.018,.017,.011);
  }
  b.flush()();car.visible=false;
  return car;
}

function rollingStock(world,kit,props){
  const pool=new Map();
  const passenger=['electric','coach','coach'];
  const goods=['diesel','container','tank'];
  let consists=[],signature='';
  const exhaust=new WeakMap();
  let vapour;
  const matrix=new T.Object3D();
  function engine(key,paint){
    if(key==='steam'||key==='tank'||key==='diesel')return freightCoach(world,kit,{steam:4,tank:3,diesel:0}[key],paint);
    if(key.startsWith('container'))return freightCoach(world,kit,key==='container1'?1:2);
    return coach(world,kit,key==='electric'?0:key==='trailer'?2:1,paint);
  }
  // Lazily cache exactly the models a player has used. Moving a car or
  // changing its position in a train never requires reallocating its buffers.
  function select(main=passenger,auto=[],trains=[],paint){
    const paints=[paint,null,...trains.map(t=>t.paint)];
    const lists=[main,auto,...trains.map(t=>t.consist)];
    const key=lists.map((list,i)=>(paints[i]||0)+':'+list.join(',')).join('|');
    if(signature===key)return;
    signature=key;
    const used={};
    const previous=consists.map(train=>train.map(car=>({visible:car.visible,p:car.position.clone(),q:car.quaternion.clone()})));
    for(const cars of pool.values())for(const car of cars)car.visible=false;
    consists=lists.map((list,t)=>list.map((name,i)=>{
      const shape=name==='coach'&&i===list.length-1?'trailer':name==='container'?name+(1+(i+1)%2):name;
      const colors=collectionBoxes[paints[t]-1]?.livery;
      const token=shape+(colors?'-'+paints[t]:'');
      if(!pool.has(token))pool.set(token,[]);
      const cars=pool.get(token),n=used[token]||0;
      used[token]=n+1;
      if(!cars[n]){
        const car=cars[n]=engine(shape,colors);
        car.traverse(obj=>{if(obj.isMesh&&!obj.isInstancedMesh)obj.castShadow=obj.receiveShadow=true;});
      }
      const car=cars[n],prior=previous[t]?.[i];
      if(prior){
        car.visible=prior.visible;car.position.copy(prior.p);car.quaternion.copy(prior.q);
      }
      return car;
    }));
  }
  function placeTrain(poses,autoPoses,extra){
    for(let t=0;t<consists.length;t++){
      const train=consists[t],positions=t===0?poses:t===1?autoPoses:extra?.[t-2];
      for(let i=0;i<train.length;i++){
        const car=train[i],pose=positions?.[i];
        car.visible=!!pose;
        if(pose){
          car.position.set(pose.x,pose.y||0,pose.z);
          car.rotation.set(pose.pitch||0,pose.yaw+props.yawOffset(pose.x,pose.z),0,'YXZ');
        }
      }
    }
  }
  function puff(engine,p,now,grades,phase){
    if(!p||engine?.name!=='copper-valley-steam')return;
    let smoke=exhaust.get(engine);
    if(!smoke){
      vapour??=kit.owner(new T.MeshBasicMaterial({color:0xfff8e9,transparent:true,opacity:.43,depthWrite:false}));
      smoke=kit.owner(new T.InstancedMesh(kit.clump,vapour,7));
      smoke.name='exhaust';smoke.frustumCulled=false;
      engine.add(smoke);
      exhaust.set(engine,smoke);
    }
    smoke.count=0;
    if(!grades[Math.round(p.z)*12+Math.round(p.x)]){
      for(let i=0;i<7;i++){
        const f=(i/7+now*.00084+phase)%1,r=.029+.064*f;
        matrix.position.set(.028*Math.sin(f*9),.372+.379*f,-.165+.284*f*f);
        matrix.rotation.set(f*4,f*5,0);
        matrix.scale.set(r,r,r*1.28);
        matrix.updateMatrix();smoke.setMatrixAt(i,matrix.matrix);smoke.count++;
      }
    }
    smoke.visible=!!smoke.count;smoke.instanceMatrix.needsUpdate=true;
  }
  function animate(poses,now,grades,extra){
    puff(consists[0][0],poses?.[0],now,grades,0);
    for(let t=2;t<consists.length;t++)puff(consists[t][0],extra?.[t-2]?.[0],now,grades,t*.061);
  }
  select();
  return {placeTrain,animate,select,passenger,goods};
}

export function createDiorama(scene,asset=path=>path,wake=()=>{}){
  const owned=new Set(),terrain=new Set();
  let building=false;
  const kit=workshop(o=>{(building?terrain:owned).add(o);return o;});
  const world=new T.Group(),outside=new T.Group();
  world.name='valley-miniature';outside.visible=false;world.add(outside);scene.add(world);
  const deck=new T.Group(),mat=new T.Group(),backdrop=new T.Group();
  world.add(deck);outside.add(mat,backdrop);
  const sky=panorama(backdrop,kit,asset,wake);
  const track=rails(world,kit);
  let rows=0,town;
  function resize(next){
    if(next===rows)return;
    rows=next;
    // Only the deck, mat and stationary landscape change size. Keep rolling
    // stock, rail buffers, sky textures and workshop materials resident.
    deck.clear();mat.clear();
    for(const obj of terrain)obj.dispose();
    terrain.clear();
    building=true;
    try{
      tabletop(deck,kit,mat,rows);
      town=scenery(deck,kit,rows);
    }finally{building=false;}
    const spread=Math.max(1,Math.hypot(6,rows/2)/9);
    backdrop.scale.set(spread,1,spread);
    backdrop.position.set(5.5*(1-spread),0,(rows-1)/2-3.5*spread);
  }
  const mechanisms=controls(world,kit);
  function release(parent){
    parent.removeFromParent();
    parent.traverse(mesh=>{
      if(mesh.isInstancedMesh&&owned.delete(mesh))mesh.dispose();
    });
  }
  const props=createAccessories(world,kit,release);
  const stock=rollingStock(world,kit,props);
  let state={},grades={},lastKey='',dusk=-1;
  function setTiles(tiles){
    const {decor={},structures={},signals={}}=state;
    const key=tiles.join(',')+JSON.stringify([decor,structures,Object.keys(signals)]);
    if(key!==lastKey){
      lastKey=key;
      resize(tiles.length/COLS);
      grades=props.update(state,tiles);
      const occupied=tiles.slice();
      for(const i of Object.keys(decor))occupied[i]='placed';
      for(const i of Object.keys(grades))occupied[i]='built';
      occupied.signals=signals;
      track(tiles,grades);town(occupied);mechanisms.setTiles(tiles,grades);
    }
    props.setSignals(state);
  }
  function setLayout(l){
    state=l;
    stock.select(l.consist||(l.freight?stock.goods:stock.passenger),l.auto?(l.auto.consist||stock.goods):[],l.trains,l.paint);
    setTiles(l.tiles);
    mechanisms.setSensors(l.sensor!=null?[l.sensor]:[]);
  }
  function setDusk(factor){
    if(Math.abs(factor-dusk)<.001)return;
    dusk=factor;
    kit.aura.uniforms.brightness.value=factor*factor;
    kit.spill.opacity=.29*factor*factor;
    kit.glass.emissive.setHex(0xffb852).multiplyScalar(factor*1.36);
    kit.glass.color.setScalar(1-factor*.82);
    sky(factor);
  }
  setTiles(Array(COLS*ROWS).fill(0));
  return {
    setTiles,setLayout,setDusk,
    setSignals:props.setSignals,
    heightAt:props.heightAt,
    yawOffset:props.yawOffset,
    get crossing(){return mechanisms.crossing;},
    animate(poses,now,autoPoses,extra=[]){
      stock.animate(poses,now,grades,extra);
      const moving=props.animate(now);
      const traffic=extra.length||autoPoses?.length?poses.concat(autoPoses||[],...extra):poses;
      return mechanisms.animate(traffic,now)||moving;
    },
    setSensors:mechanisms.setSensors,
    setFreight(enabled){stock.select(enabled?['diesel','container','container']:stock.passenger);},
    setCab(value){outside.visible=!!value;},
    placeTrain:stock.placeTrain,
    dispose(){
      world.removeFromParent();
      for(const item of terrain)item.dispose();
      terrain.clear();
      for(const item of owned)item.dispose();
      owned.clear();
    }
  };
}
