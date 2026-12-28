/* 湘南海岸、東京灣與北品川。所有近景依軌道里程建立，沿用行車與相機座標。 */
import {prepare as loadCity} from './tokyo-scene.js?v=2026122802';
import {skyFragment,weatherGLSL,tracksidePlants,paintBallast} from './hualien.js?v=2026122802';

export async function prepare(){
  const city=loadCity({skyURL:JP?new URL('../art/hualien/sky.webp',import.meta.url):undefined});
  const verge=JP?new Image():null;
  if(verge)verge.src=new URL('../art/hualien/verge.webp',import.meta.url);
  const [create]=await Promise.all([city,verge?.decode()]);
  return context=>build(context,create(context),verge);
}

// Ripples stay in world space as the camera turns. Fade the small flecks before
// they get narrower than a pixel, particularly in the passenger's side window.
const waterVertex=`
  varying vec3 point;
  varying vec2 st;
  void main(){
    point=(modelMatrix*vec4(position,1.)).xyz;
    st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;
const waterFragment=weatherGLSL+`
  varying vec3 point;
  varying vec2 st;
  void main(){
    vec3 eye=point-cameraPosition;
    float dist=length(eye);
    vec3 ray=normalize(eye);
    vec2 p=point.xz;
    float t=mod(time,1024.);
    float swell=valueNoise(p*vec2(.19,.045)+vec2(-t*.5,t*.09));
    float glint=valueNoise(p*vec2(1.28,.34)+vec2(-t*1.2,t*.33)+swell);
    float fade=1.-smoothstep(54.,255.,dist);
    float shine=smoothstep(.88,1.,dot(normalize(sunDir.xz+vec2(.001)),normalize(ray.xz+vec2(.001))));
    float wave=mix(swell,glint,fade*.73);
    float flash=smoothstep(.72,.88,wave+shine*.07)*(1.-rain);
    vec3 c=mix(vec3(.055,.35,.59),vec3(.08,.68,.73),clamp(.19+abs(ray.y)*2.,0.,1.));
    #ifdef BAY
      c=mix(vec3(.17,.38,.47),vec3(.45,.7,.77),wave*.46+.36);
    #endif
    c+=vec3(.14,.21,.23)*(wave-.4)*(.45+fade);
    c=mix(lightAt(c),air,smoothstep(.12,.99,dist/1950.)*.86);
    c+=mix(vec3(.66,.86,.97),vec3(1.,.62,.32),sunset)*
        (flash*(.27+.61*shine)*fade+.14*shine)*(.98-night*.92);
    #ifdef SURF
      // The shore mesh and the open sea share a field, including the waves
      // at their common edge. Vary the reach and phase of each wave train.
      float x=60.-st.x, z=st.y;
      float y=x+1.6*sin(z*.17+t*.43)+swell*1.9;
      float breaker=sin(y*.79+t*1.22+sin(z*.3));
      float wet=smoothstep(34.,38.,y+sin(t)*1.26);
      float surf=(1.-smoothstep(34.,58.,x))*smoothstep(.2,.75,breaker+glint-.53);
      c=mix(c,lightAt(vec3(.85,.98,1.)),(surf*.86+.58*(1.-wet))*fade);
      c=mix(lightAt(vec3(.75,.68,.57)),c,wet);
    #endif
    gl_FragColor=outputColor(c);
    #include <encodings_fragment>
  }
`;

function build({T,scene,M,tex,ribbon,skyMat},city,verge){
  const u=skyMat.uniforms;
  const uniforms={time:u.clockSec,night:u.dark,sunset:u.evening,rain:u.clouds,veil:{value:0},
    air:u.air,sunDir:u.sunDir};
  if(JP){
    paintBallast(M.ballast.map);
    Object.assign(u,uniforms,{panorama:u.horizon});
    u.panorama.value.wrapS=T.RepeatWrapping;
    skyMat.fragmentShader='#define COASTAL_SKY\n#define VALLEY_SKY\n'+skyFragment;
  }
  const water=defines=>new T.ShaderMaterial({uniforms,defines,side:T.DoubleSide,
    vertexShader:waterVertex,fragmentShader:waterFragment});
  const sea=water(JP?{}:{BAY:1});
  const fronts=[];
  let wheel,beacon;
  const cube=new T.BoxGeometry(1,1,1);
  const asphalt=KY?new T.MeshLambertMaterial({
    map:tex(256,256,(c,w,h)=>{
      c.fillStyle='#4e535e';c.fillRect(0,0,w,h);
      c.fillStyle='#dad8cb';
      for(const x of [11,241])c.fillRect(x,0,4,h);
      for(const x of [88,167])c.fillRect(x,0,3,103);
      c.fillStyle='#313944';c.fillRect(0,0,5,h);c.fillRect(w-6,0,6,h);
    },true),side:T.DoubleSide
  }):null;
  function lighting(key,L){
    city.lighting(key,L);
    M.ballast.color.setHex(JP?0xbaa99b:0xa5a6b2).lerp(new T.Color(0x5c7280),rainLevel());
    if(beacon)beacon.visible=L.lamps>.42;
  }
  function tick(s,t){
    city.tick(s,t);
    if(wheel){
      wheel.root.visible=Math.abs(s-1600)<1560;
      if(wheel.root.visible){
        wheel.rim.rotation.z=t*.006;
        for(const car of wheel.cabins)car.rotation.z=-wheel.rim.rotation.z;
      }
    }
    if(beacon?.visible)beacon.material.opacity=.36+.62*Math.pow(.5+.5*Math.cos(t*2.1),6);
  }
  function wheelAt(root,cabins){
    const rim=new T.Group();
    for(const mesh of root.children.slice())rim.add(mesh);
    root.add(rim);
    wheel={root,rim,cabins};
  }
  function headland(materials,glowTex){
    const e={...fr(END)};
    const mesh=(pos,colors,idx)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(idx);
      const m=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide});
      materials.push(m);
      scene.add(new T.Mesh(g,m));
    };
    // Snow follows radial gullies. Rings share vertices, including the closing seam.
    function ridge(x,z,width,peak,steps,cols,island){
      const pos=[],colors=[],idx=[];
      for(let j=0;j<=steps;j++)for(let i=0;i<cols;i++){
        const a=i/cols*Math.PI*2,v=j/steps,b=Math.cos(a),d=Math.sin(a);
        const fluting=Math.sin(a*23+v*5)*.47+Math.sin(a*43-v*9)*.24+Math.cos(a*12+v*2)*.46;
        const r=width*(island?Math.pow(1-v,.37):.053+.947*Math.pow(1-v,1.42))*
          (1+(island ? .13 : .036)*fluting+.054*Math.sin(5*a));
        const h=peak*(v+v*(island ? .11 : .009)*Math.sin(a*9)+.005*rnd(j*cols+i))-3;
        pos.push(x+r*b,h,z+r*d*(island ? .69 : 1));
        const color=new T.Color();
        if(island){
          color.setHex(v<.3?0x757570:0x285447).lerp(new T.Color(0x759353),v*rnd(i+j)*.94);
        }else{
          const snow=smooth(.56,.69,v+.085*fluting+.042*Math.sin(a*33)+.06*(rnd(i+j)-.5));
          color.setHex(0x526c98).lerp(new T.Color(0xc9e0f1),.52*(1-v))
            .lerp(new T.Color(0xfbf8ef),snow).multiplyScalar(.92+.11*fluting-.075*b);
        }
        colors.push(color.r,color.g,color.b);
        if(j<steps){
          const k=j*cols+i,n=j*cols+(i+1)%cols;
          idx.push(k,k+cols,n,n,k+cols,n+cols);
        }
      }
      for(let i=1;i<cols-1;i++)idx.push(steps*cols,steps*cols+i,steps*cols+i+1);
      mesh(pos,colors,idx);
    }
    ridge(e.x+870,e.z-8450,3570,1150,32,164,false);
    const x=e.x-1400,z=e.z-530;
    ridge(x,z,495,65,13,82,true);
    const pieces=[];
    function part(dx,y,dz,w,h,l,c,tilt=0){pieces.push({dx,y,dz,w,h,l,c,tilt});}
    for(let i=0;i<88;i++){
      const a=i*2.4,r=180+rnd(i)*126,h=4+9*rnd(i+5);
      part(r*Math.cos(a),51,r*.69*Math.sin(a),11,h,13,i%4?0xc6c0ad:0x374f55);
    }
    for(let side of [-1,1])for(let k of [-1,1]){
      part(side*6,89,k*5,2,60,2,0xf3eddd,side*.084);
    }
    for(let j=0;j<11;j++)part(0,69+j*4,0,14-j*.34,1.3,11,0xb0c6c9);
    part(0,116,0,23,5,21,0x4c6675);
    part(0,120,0,26,2,24,0xf7f7e8);
    part(0,125,0,9,9,8,0xece6d8);
    part(0,136,0,1,15,1,0xefdfcf);
    for(let j=390;j<=1280;j+=35){
      part(j,4,0,35.2,2.4,12,0x858c8c);
      part(j,1,0,2,6,9,0x7a8389);
    }
    const obj=new T.Object3D(),mat=new T.MeshBasicMaterial({fog:false});
    const fixed=new T.InstancedMesh(cube,mat,pieces.length);
    pieces.forEach(({dx,y,dz,w,h,l,c,tilt},i)=>{
      obj.position.set(x+dx,y,z+dz);obj.rotation.z=tilt;obj.scale.set(w,h,l);obj.updateMatrix();
      fixed.setMatrixAt(i,obj.matrix);fixed.setColorAt(i,new T.Color(c));
    });
    scene.add(fixed);materials.push(mat);
    beacon=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xffefac,blending:T.AdditiveBlending,depthWrite:false}));
    beacon.position.set(x,126,z);beacon.scale.set(46,46,1);scene.add(beacon);
  }

  function surf(sections){
    // The left edge of this ribbon is 60 m from track centre.
    const surfMat=water({SURF:1});
    for(const [a,b] of sections)ribbon(a,b,3,[[-60,-.339],[-26,-.339]],surfMat);
  }
  function shop(s,x,h,sz,side,seed){
    const width=sz*.797;
    fronts.push({s,lat:x+side*.125,h:h+1.49,sx:width,sy:2.32,ry:-side*Math.PI/2,
      c:[0xfff4da,0xefe0ce,0xdfecec,0xffe4b4][Math.floor(rnd(seed)*4)]});
  }
  function shops(batch){
    if(!fronts.length)return;
    const map=tex(768,256,(c,w,h)=>{
      function rect(color,x,y,a,b){c.fillStyle=color;c.fillRect(x,y,a,b);}
      rect('#442e25',0,0,w,h);
      for(let i=0;i<8;i++){
        const x=i*96;
        const reflection=c.createLinearGradient(x,0,x+64,h);
        reflection.addColorStop(0,'#8facae');reflection.addColorStop(.4,'#47636a');
        reflection.addColorStop(.41,'#2d4147');reflection.addColorStop(.72,'#243a3d');
        reflection.addColorStop(1,'#735c41');
        rect(reflection,x+5,6,86,h-12);
        rect('#c59455',x+8,37,78,3);
        rect('#edf6d9',x+11,37,72,1);
        rect('#30261f',x+5,194,86,55);
        for(let j=0;j<12;j++){
          const a=x+6+j*7,y=i===0||i===7?8:198;
          rect(j%2?'#62432d':'#886740',a,y,4,247-y);
        }
        if(i===3||i===4){
          rect('#664934',x+44,10,4,190);
          rect('#7e6652',x,90,94,4);
          rect('#d8c8a3',x+(i===3?79:10),107,4,44);
        }else if(i!==0&&i!==7){
          for(let j=0;j<4;j++){
            rect('#b19563',x+11+j*20,150,14,20);
            rect('#d2b07f',x+16+j*20,142,5,9);
          }
          rect('#886650',x+4,171,87,6);
          if(i===2){
            rect('#ede3c8',x+13,86,59,29);
            c.fillStyle='#473531';c.font='bold 18px serif';c.fillText('営業中',x+15,107);
          }
        }
      }
    });
    batch(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map,emissive:0x14100a,emissiveMap:map}),fronts,320);
  }
  function hydrangeas(batch,atStation,crossing){
    const {grass,plants}=tracksidePlants(T,uniforms,batch);
    const atlas=new T.Texture(verge);
    atlas.needsUpdate=true;
    const leaves=[];
    for(let s=1;s<END;s+=1.45){
      if(atStation(s)||crossing(s)||s>3100)continue;
      for(const side of [-1,1]){
        if(side>0&&loopLat(s)>0)continue;
        const k=Math.round(s*17)+side;
        grass(leaves,s,side*(3.62+rnd(k)*1.45),.03,3.15+rnd(k+14),.36+rnd(k+6)*.63,k);
        grass(leaves,s,side*(5.22+rnd(k+24)*1.28),.015,3.44+rnd(k+16),.54+.6*rnd(k+36),k+2);
      }
    }
    plants(leaves,atlas,154);

    const map=tex(512,320,(c,w,h)=>{
      const dot=(x,y,rx,ry,a,col)=>{
        c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);c.fill();
      };
      for(let i=0;i<840;i++){
        const x=w*rnd(i+4282),y=h-3-rnd(i+87)*(h*.86-Math.abs(x-250)*.39);
        const a=rnd(i+76)*3.14;
        dot(x,y,22,9,a,['#173533','#285143','#38704b','#618844'][i%4]);
        dot(x,y-2,14,2,a,'#71904e');
      }
      for(let i=0;i<17;i++){
        const x=38+(i*83)%437,y=57+rnd(i+764)*134+Math.abs(x-256)*.29;
        const blue=rnd(i+6)<.55;
        const palette=blue?['#545eba','#9a9ae3','#baccff','#ebf6ff']:['#775196','#ac80cb','#dda2d7','#fff2f7'];
        dot(x,y+7,36,31,0,'#34475a');
        for(let j=0;j<54;j++){
          const a=j*2.4,r=32*Math.sqrt(1-j/54);
          const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r;
          const shade=(y-v)/54+rnd(i*54+j+6200);
          for(let k=0;k<4;k++)dot(u+Math.cos(a+k*1.57)*4,v+Math.sin(a+k*1.57)*4,
            5,3,a+k*1.57,palette[clamp(Math.floor(shade*2+.7),0,3)]);
          dot(u,v,1.7,1.7,0,'#fff0c6');
        }
      }
    });
    const rows=[];
    for(let s=4;s<END;s+=1.65){
      if(atStation(s)||crossing(s)||s>3100)continue;
      for(const side of [-1,1]){
        const k=Math.round(s*241)+side*5;
        if(side>0&&loopLat(s)>0||rnd(200+Math.floor(s/13)*side)<.32||rnd(k)<.15)continue;
        const lat=side*(3.15+rnd(k+3)*1.65),h=.82+rnd(k+6)*.66;
        for(let i=0;i<3;i++)rows.push({s,lat,h:h*.48,sy:h,sx:1.58*h,
          ry:i*Math.PI/3+rnd(k+8),c:i===1?0xe1edfa:0xfffaee});
      }
    }
    batch(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map,alphaTest:.38,side:T.DoubleSide}),rows,185);
  }
  function shoreWidth(s){
    const distance=Math.min(...[480,900,1430,2630].map(point=>Math.abs(s-point)));
    return 21+smooth(0,180,distance)*(144+11*Math.sin(s*.057)+7*Math.sin(s*.11));
  }
  function shore(a,b,material){
    // Ease the two headlands into the water. The same edge bounds building plots.
    const p=[],uv=[],idx=[];
    const steps=Math.ceil((b-a)/4);
    for(let i=0;i<=steps;i++){
      const s=a+(b-a)*i/steps,f=fr(s),reach=shoreWidth(s);
      const top=smooth(50,165,reach);
      const row=[[-reach,-1],[-reach+4,.86*top],[-reach+9,1.24*top],[-11,.018]];
      for(const [x,y] of row){
        const k=p.length/3;
        if(i&&k%4)idx.push(k-5,k-1,k-4,k-4,k-1,k);
        p.push(f.x+f.rx*x,y,f.z+f.rz*x);uv.push(x*.08,s*.08);
      }
      if(top>.24&&i%2===0)city.tree(s,10-reach,.6*top,4+7*rnd(i+19),i+15);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);
  }
  function blocked(s,x){
    if(JP)return x<0&&(s>466&&s<915||s>1417&&s<2644||x<15-shoreWidth(s));
    if(KY)return x>408||Math.abs(s-965)<230||Math.abs(s-2440)<134;
    return s<314&&x>5&&x<53||Math.abs(s-1440)<22||Math.abs(s-3545)<13;
  }
  function heightAt(s,x,h){
    if(JP)return Math.min(h,Math.abs(x)<45?7.5:14.5);
    if(KY)return h;
    return s>490&&s<875?Math.min(h,11):h;
  }
  // Two instanced draws cover the body and round wheels. Local -Z is forward.
  const carPaint=new T.MeshLambertMaterial();
  const wheelGeo=new T.CylinderGeometry(1,1,1,12).rotateZ(Math.PI/2);
  function vehicle(root,paint,van){
    const parts=[],z=van?3.24:2.12;
    const part=(x,y,a,w,h,l,c,angle=0)=>parts.push([x,y,a,w,h,l,c,angle]);
    part(0,.58,0,1.76,.61,z*2,paint);
    part(0,.33,0,1.8,.13,z*2+.04,0x333842);
    if(van){
      part(0,1.69,.89,1.92,2.26,4.65,0xe7eae9);
      part(0,1.57,-2.33,1.75,1.28,1.65,paint);
      part(0,1.58,-2.37,1.77,.73,1.68,0x23394c);
      part(0,1.62,3.23,.045,1.86,.05,0x667787);
      part(0,1.06,-3.22,1.45,.2,.04,0x2e3f4a);
      for(const d of [-1,1]){
        part(d*.85,1.6,-3.18,.092,.72,.088,paint);
        part(d*1.01,1.57,-3.04,.16,.27,.13,0x34373b);
        part(d*.965,1.44,.89,.02,.31,4.64,0x496475);
        for(let j=0;j<10;j++)part(d*.967,2.15,-1.34+j*.48,.024,1.22,.037,0xc1c5c6);
      }
    }else{
      part(0,1.1,.1,1.58,.55,2.39,0x263d4d);
      part(0,1.4,.11,1.59,.1,2.36,paint);
      for(const d of [-1,1]){
        part(0,1.1,d*1.34+.08,1.61,.68,.11,0x3e5b6e,d*.57);
        part(d*.79,1.12,.24,.07,.54,.11,0x151e25);
      }
    }
    for(const d of [-1,1]){
      part(d*.62,.68,-z,.38,.17,.06,0xffefd1);
      part(d*.68,.71,z,.35,.23,.06,0xb82327);
    }
    part(0,.59,-z,.83,.26,.05,0x1c2832);
    for(const j of [-1,1])part(0,.49,j*(z+.034),.42,.18,.05,0xfffcde);
    const obj=new T.Object3D(),car=new T.InstancedMesh(cube,carPaint,parts.length);
    parts.forEach(([x,y,z,w,h,l,c,a],i)=>{
      obj.position.set(x,y,z);obj.rotation.x=a;obj.scale.set(w,h,l);obj.updateMatrix();
      car.setMatrixAt(i,obj.matrix);car.setColorAt(i,new T.Color(c));
    });
    const wheels=new T.InstancedMesh(wheelGeo,carPaint,8);
    let i=0;
    obj.rotation.x=0;
    for(const d of [-1,1])for(const j of [-1,1])for(const hub of [false,true]){
      const r=hub ? .168:.321;
      obj.scale.set(hub ? .045:.26,r,r);
      obj.position.set(d*(hub ? .928:.78),.32,j*z*.64);obj.updateMatrix();
      wheels.setMatrixAt(i,obj.matrix);wheels.setColorAt(i++,new T.Color(hub?0xa8babe:0x212328));
    }
    car.castShadow=true;root.add(car,wheels);
  }

  function ground(mid,y,size){
    // Long triangles grazing the horizon can cover the river in a side view.
    // Break the city floor into smaller cells so the water always wins the depth test.
    const blocks=tex(512,512,c=>{
      const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
      fill('#596267',0,0,512,512);
      for(let x=0;x<512;x+=128)for(let y=0;y<512;y+=128){
        fill('#a9a69b',x+14,y+16,111,108);
        fill('#797e76',x+17,y+19,105,102);
        fill('#64745d',x+22,y+21,50,61);
        fill('#dad1b8',x+7,y+25,1,83);
        fill('#ece3c9',x+17,y+8,95,1);
        for(let i=0;i<5;i++)fill('#d7d4bd',x+17,y+i*2.4,5,1.25);
        for(let i=0;i<9;i++)fill('#bdbcae',x+81,y+22+i*10,26,1);
      }
    },true);
    blocks.repeat.set(size/249,size/249);
    const tile=new T.Mesh(new T.PlaneGeometry(size,size,128,128).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:blocks}));
    city.shadeFloor(tile.material);
    tile.position.set(mid.x,y,mid.z);tile.receiveShadow=true;scene.add(tile);
  }
  function pines(list){
    for(const top of list){
      // Root the shore trees in the sand behind the sea wall.
      city.tree(top.s,top.lat,-.23,top.h*.85,top.s+42);
    }
  }
  function overhead({box,batch}){
    const posts=[],braces=[];
    for(let s=-100;s<END+190;s+=JP?32:42){
      if(CROSSINGS.some(c=>Math.abs(s-c)<6))continue;
      const extra=loopLat(s),single=JP&&!inLoop(s,12);
      const left=-3.14+(KK?Math.min(0,passLat(s)):0),right=extra+3.14;
      if(single){
        const x=ROUTE.street.s<s&&s<ROUTE.street.e?6.62:3.13;
        posts.push({s,lat:x,h:4.02});
        box(s,x*.5-.22,6.79,x+.84,.096,.1,0x334557);
        const rise=1.12;
        box(s,x*.5,7.36,Math.hypot(x,rise),.079,.084,0x485866,Math.atan2(rise,x));
        box(s,x,.27,.45,.54,.45,0x666966);
        for(let j=0;j<4;j++)box(s,x-.41-j*.1,6.79,.058,.24,.21,0xdbdfd4);
      }else{
        const span=right-left,mid=(left+right)/2;
        for(const x of [left,right]){
          posts.push({s,lat:x,h:4.02});
          box(s,x,.24,.57,.48,.6,0x73746e);
        }
        for(const h of [7.36,7.95])box(s,mid,h,span+.42,.14,.16,0x405565);
        const n=Math.ceil(span/.78),w=span/n;
        for(let i=0;i<n;i++)braces.push({s,lat:left+w*(i+.5),h:7.65,
          sx:.055,sy:Math.hypot(.59,w),sz:.08,az:Math.atan(w/.59)*(i%2?1:-1)});
        for(const x of [0,extra]){
          box(s,x,6.7,.048,1.39,.048,0x344049);
          for(let i=0;i<3;i++)box(s,x,7.21-i*.093,.19,.052,.18,0xe9efe5);
        }
      }
      for(let i=0;i<4;i++){
        const p=s+i*(JP?8:10.5);
        box(p,0,RT+5.87,.024,.86,.026,0x30353c);
        if(ROUTE.double)box(p,loopLat(p),RT+5.87,.024,.86,.026,0x30353c);
      }
    }
    batch(new T.CylinderGeometry(.104,.166,8.04,8),new T.MeshLambertMaterial({color:JP?0x90948f:0x6e7f88}),posts,690,true);
    batch(cube,new T.MeshLambertMaterial({color:0x536677}),braces,460);
  }
  function coast({box,lamp,batch,atStation,crossing}){
    hydrangeas(batch,atStation,crossing);
    for(let s=8;s<3060;s+=7){
      if(crossing(s)||atStation(s))continue;
      if(rnd(s+5)<.7){
        const h=5+rnd(s+73)*8;
        city.tree(s,9+6*rnd(s),0,h,s*36);
      }
      const seaSide=s>480&&s<900||s>1430&&s<2630;
      if(!seaSide&&rnd(s+29)>.48)city.tree(s,-7.7-rnd(s)*3,0,5+rnd(s)*6,s);
      if(seaSide){
        box(s,-16.54,1.3,.09,.78,.09,0x83919a);
        box(s,-16.54,1.66,.1,.075,7.06,0x9ea4a6);
        box(s,-16.54,1.19,.04,.055,7.06,0x454a51);
        if(s%63===8){
          box(s,-16.56,4.02,.145,6.37,.146,0x8a9591);
          box(s,-15.94,7.46,1.59,.11,.15,0x778785,.41);
          lamp(s,-14.98,7.72,.86,.13,.3,0xffedd0);
        }
      }
    }
    for(let s=18;s<END;s+=12)for(const side of [-1,1]){
      if(crossing(s))continue;
      for(const row of [20,41,72]){
        const x=side*(row+8*rnd(s+row));
        if(blocked(s,x))continue;
        city.tree(s,x,0,6+6*rnd(s+row+1),s+row);
      }
    }
    const {s:a,e:b}=ROUTE.street;
    for(let s=a+4;s<b;s+=6)for(const side of [-1,1]){
      box(s,side*6.94,RT+.048,.52,.1,6.03,0x98958c);
      if(rnd(s*side)>.52){
        box(s,side*6.64,RT+.21,.48,.39,1.45,0x694633);
        city.tree(s,side*6.64,RT+.35,.92+rnd(s)*.61,s);
      }
      if((s-a-4)%30===0){
        box(s,side*6.69,2.4,.105,4.23,.11,0x383e42);
        box(s,side*6.3,4.48,.85,.1,.105,0x383e42);
        lamp(s,side*5.95,4.31,.36,.32,.36,0xffe3aa);
      }
    }
  }
  function bridges({box,lamp}){
    for(const [a,b] of KY?[[735,1195],[2308,2572]]:[[230,400]]){
      const steel=KY?0x637d90:0x30736f,deep=KY?0x384e65:0x24504e;
      for(const side of [-1,1]){
        const x=side<0?-3.04:LOOP_LAT+3.04;
        for(let s=a;s<b;s+=4){
          box(s,x,1,.235,2.27,.18,steel);
          box(s,x,2.07,.32,.16,4.04,steel);
          box(s,x,.42,.29,.21,4.04,deep);
          box(s,x,1.14,.16,.095,4.04,steel);
          box(s+2,x-side*.03,1.22,.14,4.28,.143,steel,0,((s-a)%8?1:-1)*1.21);
          if((s-a)%24===0)lamp(s,x-side*.13,1.23,.088,.27,.18,0xffe4a5);
        }
      }
    }
  }
  function bayside({box,lamp,batch}){
    const blocks=[];
    // Break the silhouette on the inland bank. Keep the park side open to the wheel.
    for(const [s0,s1] of [[220,686],[1240,2110],[2604,2760],[3310,3820],[4130,5050]]){
      for(let s=s0;s<s1;s+=54){
        const x=-96-78*rnd(s),h=14+45*rnd(s+7);
        blocks.push({s,lat:x,h:h/2-12,sy:h,sx:26,sz:38,c:0xeee9e1,ry:.13});
        box(s,x,h-10,10,4,17,0x747c84);
        if(h>40)lamp(s,x,h-7.65,.41,.57,.41,0xff5a4c);
      }
    }
    batch(cube,city.facades[1],blocks,1280);
    for(let s=40;s<END-52;s+=11){
      if(blocked(s,22)||s>1200&&s<2190)continue;
      for(const d of [-1,1]){
        city.tree(s,d*(26+5*rnd(s+2)),-12,6+8*rnd(s+d),s*d+53);
        city.tree(s,d*(66+18*rnd(s+7)),-12,8+8*rnd(s+d+31),s*d+28);
      }
    }
    for(let s=1220;s<2190;s+=6){
      city.tree(s,-23-rnd(s+46)*8,-12,8+rnd(s+99)*6,s+83);
      city.tree(s,25+rnd(s)*56,-12,11+rnd(s+88)*10,s+23);
      if(s%24===20)city.tree(s,122+rnd(s)*85,-12,16+rnd(s+77)*9,s);
    }
    for(const s of [740,1198,2302,2580]){
      for(let i=-18;i<18;i++){
        const x=i*19;
        box(s,x,-11.82,19.6,1.66,5,0x7b8383);
        box(s,x,-10.95,19.6,.19,4,0xc0bca4);
        if(i%2===0)box(s,x,-9.1,.13,4.15,.13,0x677476);
      }
    }
    // Container yards on the bay side, with angled booms and cable stays.
    for(const s of [265,421,3576,3712,4860,5020]){
      const x=224+rnd(s)*87;
      for(const d of [-1,1]){
        box(s+d*10,x,7,4,39,3,0xa94637,0,-d*.22);
        box(s+d*6,x,31,3,20,2.5,0xf6e9d9);
        box(s+d*6,x+18,34,43,.61,.71,0x35495b,-.38);
      }
      box(s,x,24,11,4.6,19,0xb34c35);
      box(s,x+10,25,79,2.15,4.4,0xde6b4b);
      for(let i=0;i<12;i++)box(s+i*5-26,x-54,-9,12,6,4.77,[0x864549,0xa7865b,0x346679][i%3]);
    }
  }
  function shinagawa({box,atStation,crossing,batch}){
    const lots=[];
    for(let s=22;s<END-20;s+=19)for(const d of [-1,1]){
      if(blocked(s,d*20)||s>500&&s<887)continue;
      const x=d*(33+25*rnd(s*d));
      const h=s<320?41+42*rnd(s):10+18*rnd(s+d);
      const y=-8-elevAt(s);
      if(rnd(s-134*d)>.53)lots.push({s,lat:x,h:y+h*.5,sx:11,sy:h,sz:16,c:0xf9ecdf});
      city.tree(s,d*(d>0?19:13)+d*rnd(s+4)*6,y,9+rnd(s+1)*7,s);
    }
    // Film cameras can look back past the origin. Continue the Shinagawa
    // skyline along the straight approach, outside the parallel JR tracks.
    for(let s=-580;s<175;s+=51)for(let j=-7;j<=7;j++){
      if(j===0||j===1||s>=0&&Math.abs(j)<3)continue;
      const k=s*7+j;
      if(rnd(k)<.23)continue;
      const x=j*43+12*rnd(k+4),h=17+69*rnd(k+11);
      lots.push({s,lat:x,h:-8-elevAt(s)+h*.5,sx:23+rnd(k+6)*9,sy:h,sz:26+rnd(k+1)*14,c:0xe4eaeb});
      box(s,x,-7-elevAt(s)+h,12,2.4,15,0x696e73);
    }
    batch(cube,city.facades[1],lots,925);
    for(const s0 of [1440,3545]){
      for(const side of [-1,1])for(let j=-14;j<=14;j++){
        const s=s0+side*(s0===1440?19:12);
        if(Math.abs(j)>1)city.tree(s,j*8,-8-elevAt(s),7+rnd(s+j)*6,s+j);
      }
    }
    // Kita-Shinagawa: keep the open sight lines at the two level crossings.
    for(const side of [-1,1]){
      const x=side>0?LOOP_LAT+14:-14;
      for(let s=498;s<872;s+=11){
        if(crossing(s))continue;
        city.tree(s,x,-8-elevAt(s),4+4*rnd(s+side),s+37);
        box(s,x,1.11,.41,2.2,10.97,0x776e61);
        box(s,x,2.26,.53,.18,11,0x414e50);
      }
      const pole=side<0?-6.5:LOOP_LAT+6.5;
      for(const [dx,y] of [[.52,8.3],[-.52,8.3],[0,7.2]]){
        const pos=[];
        for(let s=532;s<=840;s+=2){
          const f=fr(s),u=s%28/28;
          pos.push(new T.Vector3(f.x+f.rx*(pole+dx),f.y+y-u*(1-u)*1.8,f.z+f.rz*(pole+dx)));
        }
        scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pos),new T.LineBasicMaterial({color:0x343d44})));
      }
    }
    for(let s=20;s<END;s+=14){
      for(let d of [-1,1])for(const row of [76,128]){
        const x=d*(row+18*rnd(s+row));
        if(blocked(s,x)||x*kAt(s)>.57)continue;
        city.tree(s,x,-8-elevAt(s),9+7*rnd(s+row+1),s*d+row);
      }
    }
    for(const x of [-3.38,LOOP_LAT+3.38]){
      for(let s=520;s<861;s+=3){
        if(atStation(s)||crossing(s))continue;
        box(s,x,.61,.095,1.28,.09,0x454e53);
        box(s,x,.43,.063,.068,3.05,0x4e6061);
        box(s,x,1.15,.08,.085,3.05,0x4e6061);
      }
    }
  }
  function finish(api){
    overhead(api);
    shops(api.batch);
    if(JP)coast(api);
    else{
      bridges(api);
      if(KY)bayside(api);
      else shinagawa(api);
    }
    city.finish(api.batch);
  }
  return {sea,asphalt,ground,shore,pines,wheelAt,surf,headland,vehicle,shop,blocked,heightAt,tree:city.tree,facades:city.facades,lighting,tick,finish};
}
