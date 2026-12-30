/* A moving, gauge-correct plate girder bridge. The camera follows the
   exhibit. The riveted steelwork, poles and vegetation repeat together
   on a 40-sleeper pitch. Each span shares its buffers with its neighbours. */
const span=25.6;
const {sin,cos,PI}=Math;
function brush(T,w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'));
  const t=new T.CanvasTexture(c);
  t.encoding=T.sRGBEncoding;
  return t;
}
function bank(T,rand,snow,bay){
  // Two depth planes of individual pixel-art plants, with a separate
  // foreground silhouette so the camera can pass through the cutting.
  const atlas=brush(T,512,128,c=>{
    const palette=snow?['#101d46','#223667','#335d94','#649ed0','#a0d4ef','#e4faff']:
      bay?['#181530','#32233f','#654052','#9c5a55','#fca35c','#ffe1a5']:
      ['#0e3031','#155341','#267342','#6eaa3a','#b6d943','#fff298'];
    const dot=(x,y,w,h,k)=>{
      c.fillStyle=palette[k];c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
    };
    for(let tile=0;tile<4;tile++){
      c.save();c.translate(tile*128,0);
      c.beginPath();c.rect(2,2,124,124);c.clip();
      if(tile<2){
        dot(60,8,7,120,0);dot(65,26,3,101,2);
        if(snow){
          for(let j=12;j>=0;j--){
            const r=7+j*4,base=6+j*7;
            for(let x=-r;x<r;x++){
              const y=base+Math.abs(x)*.42+rand()*5;
              dot(63+x,y,2,13,0);dot(63+x,y-3,2,10,2);
              dot(63+x,y-4,2,4+rand()*4,x>4?3:4);
              if(rand()>.29)dot(63+x,y-4,2,3,5);
            }
          }
        }else{
          for(let j=0;j<28;j++){
            const x=64+(rand()-.5)*78,y=22+rand()*53;
            for(let a=0;a<40;a++)dot(62+(x-62)*a/40,113+(y-113)*a/40,4,4,0);
            for(let k=0;k<54;k++){
              const t=rand()*2*PI,r=rand()*22,dx=r*cos(t),dy=r*sin(t);
              const p=Math.min(4,Math.max(1,Math.round(2.75+(dx-dy)*.065)));
              dot(x+dx,y+dy,6,7,p-1);dot(x+dx+1,y+dy-1,5,4,p);
              if(rand()>.73)dot(x+dx+2,y+dy-1,2,1,p+1);
            }
          }
        }
      }else{
        for(let i=0;i<280;i++){
          const x=rand()*122,y=50+rand()*67,dx=rand()*35-12;
          const k=1+Math.floor(rand()*3),tall=y*sin(PI*x/128);
          for(let j=0;j<tall;j+=2)dot(x+dx*(j/y)**2,126-j,3,3,j<tall*.65?k-1:k);
          if(rand()>.72)dot(x+dx*(tall/y)**2,126-tall,3+rand()*4,5,4+(i%2));
        }
      }
      c.restore();
    }
  });
  atlas.magFilter=T.NearestFilter;
  const pts=[],uv=[],idx=[],tint=[];
  function plant(i,x,y,z,w,h,light,turn=0){
    const j=pts.length/3,l=(i+.01)/4,r=(i+.99)/4;
    const dx=w*.5*cos(turn),dz=w*.5*sin(turn);
    pts.push(x-dx,y,z-dz,x+dx,y,z+dz,x+dx,y+h,z+dz,x-dx,y+h,z-dz);
    uv.push(l,0,r,0,r,1,l,1);idx.push(j,j+1,j+2,j,j+2,j+3);
    for(let k=0;k<4;k++)tint.push(light,light,light);
  }
  for(let j=0;j<30;j++){
    const x=(rand()-.5)*span;
    if(!bay&&j<9){
      const z=-4.8-rand(),w=2.1+rand()*1.8,h=1.68+rand()*2.8;
      for(const t of [.15,1.54])plant(j%2,x,-1.26,z,w,h,.68+rand()*.31,t);
    }
    const base=-4.24+.6*cos(2*PI*x/span);
    plant(2+j%2,x,base,4+rand()*.54,2+rand()*2.3,rand()*1.05+1.15,.4+rand()*.6,.32*sin(j*3.4));
    if(!bay)plant(2+j%2,x,-.59,-1.91,1.5+rand(),.49+rand()*.65,.86);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  geo.setIndex(idx);
  return new T.Mesh(geo,new T.MeshBasicMaterial({map:atlas,vertexColors:true,alphaTest:.45,side:T.DoubleSide}));
}
function lamps(T,root){
  const halo=brush(T,96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    for(const [u,a] of [[0,1],[.08,.88],[.17,.58],[.42,.17],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,96,96);
  });
  const cone=brush(T,96,96,c=>{
    for(let j=0;j<96;j++){
      const r=5+j*.43;
      const g=c.createLinearGradient(48-r,0,48+r,0);
      g.addColorStop(0,'#ffffff00');g.addColorStop(.5,'#ffffff');g.addColorStop(1,'#ffffff00');
      c.globalAlpha=(1-j/96)**1.55;c.fillStyle=g;c.fillRect(0,j,96,1);
    }
  });
  const glow={blending:T.AdditiveBlending,transparent:true,depthWrite:false,color:0xffbe6e};
  const bulb=new T.Sprite(new T.SpriteMaterial({...glow,map:halo,opacity:.92}));
  bulb.scale.setScalar(4.1);
  const shaft=new T.Mesh(new T.PlaneGeometry(4.2,6),
    new T.MeshBasicMaterial({...glow,map:cone,opacity:.39,side:T.DoubleSide}));
  for(const x of [-9.6,3.2]){
    const point=bulb.clone();point.position.set(x,5.54,-1.77);root.add(point);
    const ray=shaft.clone();ray.position.set(x,2.56,-1.57);root.add(ray);
  }
}
export function viaduct(T,row,light){
  const {gauge}=row;
  const tram=row.key==='danhai'||row.key==='ankeng';
  const overhead=tram||(!row.line.startsWith('metro-')&&
    !['alishan','pingxi','tamsui','airport'].includes(row.line));
  const snow=light==='moon',bay=light==='dusk',night=snow||bay;
  const root=new T.Group(),tile=new T.Group();
  let seed=4815;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Batch timber, concrete, steel and cable hardware in the same geometry.
  const cube=new T.BoxGeometry(),p=cube.attributes.position,colour=new T.Color();
  const vertices=[],colors=[],indices=[],lit=[];
  function box(x,y,z,w,h,d,paint,angle=0,emissive=false){
    const n=vertices.length/3,a=cos(angle),b=sin(angle);
    colour.set(paint);
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)*w,v=p.getY(i)*h;
      vertices.push(x+u*a-v*b,y+v*a+u*b,z+d*p.getZ(i));
      colors.push(colour.r,colour.g,colour.b);
    }
    for(const i of cube.index.array)(emissive?lit:indices).push(n+i);
  }
  function bar(x,y,X,Y,z,width,paint){
    box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),width,width,paint,Math.atan2(Y-y,X-x));
  }
  const steel=snow?0x556e8b:bay?0xad4839:0x994837,trim=snow?0x8eabbf:0xe48255,ink=0x293241;
  const rocks=snow?[0x293a69,0x384b79,0x5f75a9,0x9dbbe1]:bay?[0x191630,0x342337,0x453049,0x634055]:
    [0x152f2b,0x224e33,0x477233,0x79a535];
  // Keep the roots visibly attached to an uneven bank from every angle.
  for(let i=0;i<54;i++){
    const x=((i+.5)/54-.5)*span;
    const y=-4.14+.6*cos(2*PI*x/span)+rand()*.25;
    box(x,y-8,4.22,.54,16,1.14,rocks[0]);
    for(let j=0;j<4;j++)box(x,y-j*.14,4.57+.14*j,.58,.23,.61,rocks[3-j],rand()*.21-.11);
    for(let j=0;j<12;j++){
      const z=4.85+rand()*.39;
      box(x,y-.67-j*.3,z,.53+rand()*.68,.19+rand()*.31,.36,rocks[rand()>.69?1:0],rand()*.23-.115);
    }
  }
  box(0,-.38,0,span,.27,4.34,0x50443e);
  for(let j=0;j<40;j++){
    const x=(j-19.5)*.64;
    box(x,-.19,0,.24,.135,gauge+1.1,j%2?0x735145:0x533833);
    for(const sign of [-1,1])box(x,-.119,sign*(gauge+.07)/2,.205,.049,.32,0x48382e);
  }
  for(const sign of [-1,1]){
    const z=sign*(gauge+.07)/2;
    box(0,-.084,z,span,.102,.07,0x865344);
    box(0,-.021,z,span,.042,.1,0xb8c2c9);
    box(0,-.28,2.09*sign,span,.23,.34,snow?0xb4d6ef:0x926554);
    box(0,-1.08,1.78*sign,span,1.3,.16,steel);
    for(const y of [-.53,-1.63]){
      box(0,y,1.89*sign,span,.17,.45,ink);
      box(0,y+.075,2.1*sign,span,.06,.06,trim);
    }
    for(const y of [.12,.43])box(0,y,2.13*sign,span,.04,.047,snow?0xbcd2ef:0xae9384);
    for(let j=0;j<16;j++){
      const x=(j-8)*1.6;
      box(x,.045,2.13*sign,.058,.84,.058,ink);
      box(x,-1.06,1.91*sign,.12,1.22,.18,trim);
      bar(x,-1.54,x+1.6,-.59,1.92*sign,.09,ink);
      for(let k=0;k<4;k++)box(x,-.7-.25*k,2.01*sign,.064,.065,.032,ink);
    }
  }
  for(const x of [-9.6,3.2]){
    box(x,-1.92,0,1.9,.46,4.32,0x8a8880);
    box(x,-13.18,0,1.36,22.1,3.52,0x6c7073);
    box(x,-2.47,0,1.5,.58,3.7,0x454557);
    for(let j=0;j<7;j++)box(x,-2.94-j*.57,1.77,1.36,.04,.032,0x474d59);
    box(x,2.81,-2.22,.136,6.5,.136,ink);
    box(x,.21,-2.22,.31,1.45,.31,0x414754);
    box(x,5.76,-1.9,.16,.12,.88,ink);
    box(x,5.68,-1.67,.65,.13,.43,ink);
    box(x,5.57,-1.67,.54,.09,.38,night?0xffecac:0xdbe5e5,0,night);
    if(snow)box(x,5.83,-1.67,.74,.12,.55,0xc9e9ff);
    if(overhead){
      box(x,5.68,-.9,.049,.069,2.76,ink);
      box(x,tram?5.48:5.56,0,.06,tram?.37:.21,.06,ink);
      for(let j=0;j<4;j++)box(x,5.6,-1.35-j*.145,.14,.18,.066,0x847364);
    }
  }
  if(overhead)box(0,tram?5.305:5.463,0,span,.026,.03,0x4e3b32);
  // End poles belong to the following span. The wire meets the next
  // insulator at exactly the same height and at the same track offset.
  for(const y of [5.99,6.4]){
    box(-9.6,y,-2.22,.12,.115,1.63,ink);
    box(-9.6,y+.14,-2.78,.13,.25,.14,0xc1b7a6);
    box(-9.6,y,-2.22,.127,.64,.13,ink);
    const sag=j=>y+.24-.71*sin(PI*j/20);
    for(let i=0;i<20;i++)bar(-9.6+i*1.28,sag(i),-9.6+(i+1)*1.28,sag(i+1),-2.78,.033,ink);
  }
  cube.dispose();
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices.concat(lit));geo.addGroup(0,indices.length,0);geo.addGroup(indices.length,lit.length,1);
  geo.computeVertexNormals();
  const deck=new T.Mesh(geo,[new T.MeshPhongMaterial({vertexColors:true,shininess:14,specular:0x252433}),new T.MeshBasicMaterial({vertexColors:true})]);
  deck.receiveShadow=deck.castShadow=true;tile.add(deck,bank(T,rand,snow,bay));
  if(night)lamps(T,tile);
  for(let i=-2;i<=2;i++){
    const part=i?tile.clone():tile;
    part.position.x=i*span;root.add(part);
  }
  root.rotation.y=-PI/2;
  return {root,move(distance){root.position.z=distance%span;}};
}
