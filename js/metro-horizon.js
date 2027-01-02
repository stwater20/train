/* 淡水、機捷與捷運導覽的戶外景觀，共用花東線的天空、山林和光色。
   物件一律沿列車里程定位，分段可見性由 render3d / metroVisibility 管理。 */
import {skyFragment, weatherGLSL, hillside} from './hualien.js?v=2026122903';

export async function prepare(){
  if(ROUTE.metro&&STATIONS.every(st=>st.underground))return null;
  const images={};
  const names=['sky','trees','forest','rice'];
  if(TS||ROUTE.metro)names.push('verge');
  const loads=names.map(async name=>{
    const image=new Image();
    image.src=new URL('../art/hualien/'+name+'.webp',import.meta.url);
    await image.decode();
    images[name]=image;
  });
  // Only the network simulator needs the building atlases. A missing
  // facade must not lose the sky, river and trees on the same route.
  if(ROUTE.metro)for(const name of ['homes','offices']){
    const image=new Image();
    image.src=new URL('../art/tokyo/'+name+'.webp',import.meta.url);
    loads.push(image.decode().then(()=>{ images[name]=image; },()=>{}));
  }
  if(ROUTE.metro)loads.push(import('./tokyo-traffic.js?v=2026122923')
    .then(m=>{ images.motorPool=m.motorPool; },()=>{}));
  await Promise.all(loads);
  return options=>build(images,options);
}

function build(images,{T,scene,inst,tex,ribbon,skyMat,ANISO}){
  function map(image,repeat=false){
    const t=new T.Texture(image);
    if(repeat)t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
    t.anisotropy=Math.min(ANISO,4);
    t.needsUpdate=true;
    return {value:t};
  }
  const weather={
    time:{value:0},sunDir:skyMat.uniforms.sunDir,air:{value:new T.Vector3()},
    night:{value:0},rain:{value:0},sunset:{value:0},veil:{value:0}
  };
  const lamps=[],details=[];
  let pathLights;
  const bridgeAxis={value:new T.Vector4()};
  function lighting(key,L){
    for(const [mat,color,amount] of lamps)mat.emissive.setHex(color).multiplyScalar(amount*L.lamps);
    if(pathLights){pathLights.visible=L.lamps>.01;pathLights.opacity=.37*L.lamps;}
    const sunrise=key==='first'||key==='dawn';
    weather.night.value=key==='night'?1:sunrise?1-dawnK():0;
    weather.sunset.value=key==='dusk'?1:key==='golden'?.46:sunrise?.66:0;
    weather.rain.value=key==='showers'?cloudCover(S.t):key==='rain'?1:key==='mist'?.7:0;
    weather.veil.value=key==='mist'?1:0;
    const rgb=L.fog[0];
    weather.air.value.set(((rgb>>16)&255)/255,((rgb>>8)&255)/255,(rgb&255)/255);
  }
  const panorama=map(images.sky,true),forest=map(images.forest,true),rice=map(images.rice,true);
  panorama.value.wrapS=T.RepeatWrapping;
  panorama.value.generateMipmaps=false;panorama.value.minFilter=T.LinearFilter;panorama.value.anisotropy=1;
  Object.assign(skyMat.uniforms,weather,{panorama});
  skyMat.fragmentShader='#define VALLEY_SKY\n'+skyFragment;
  skyMat.toneMapped=false;

  // Each atlas contains four whole elevations. Keep the same masonry
  // around corners and vary window lighting independently on each face.
  function frontage(image,office){
    return new T.ShaderMaterial({
      uniforms:{...weather,wall:map(image),office:{value:office}},toneMapped:false,
      vertexShader:`uniform float office;
        varying vec3 view, tint, n;
        varying vec2 tiles, corner, st;
        varying float seed;
        void main(){
          vec4 p=instanceMatrix*vec4(position,1.);
          view=cameraPosition-p.xyz;
          n=normalize(mat3(instanceMatrix)*normal);
          tint=instanceColor;
          st=uv;
          float id=fract(dot(instanceMatrix[3].xz,vec2(.173,.051)));
          corner=vec2(step(.5,id),step(.5,fract(id*2.)));
          seed=fract(id+dot(normal.xz,vec2(.32,.14)));
          float width=length(abs(normal.x)>.5 ? instanceMatrix[2].xyz : instanceMatrix[0].xyz);
          float height=length(instanceMatrix[1].xyz);
          vec2 span=vec2(width,height)/mix(vec2(13.,12.),vec2(16.,18.),office);
          tiles=uv*max(vec2(1.),floor(span+.5));
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:weatherGLSL+`
        uniform sampler2D wall;
        uniform float office;
        varying vec3 view, tint, n;
        varying vec2 tiles, corner, st;
        varying float seed;
        void main(){
          vec2 at=corner*.5+.004+fract(tiles)*.492;
          #if __VERSION__ >= 300
            vec3 paint=textureGrad(wall,at,dFdx(tiles)*.492,dFdy(tiles)*.492).rgb;
          #else
            vec3 paint=texture2D(wall,at).rgb;
          #endif
          float d=length(view);
          vec3 eye=normalize(view);
          float glass=smoothstep(.038,.22,paint.b-paint.r);
          float sun=smoothstep(-.28,.56,dot(n,sunDir));
          float grazing=1.-max(0.,dot(eye,n));
          float sky=smoothstep(-.36,.31,-eye.y);
          float glint=pow(max(0.,dot(reflect(-eye,n),sunDir)),36.);
          vec3 c=paint*(.32+.68*tint);
          c=mix(c,vec3(.58,.74,.82)*(.48+.52*sky),glass*(.15+.26*grazing+.19*office));
          c+=glint*glass*(1.-rain)*vec3(.68,.52,.29);
          c*=mix(vec3(.58,.68,.78),vec3(1.08,1.01,.95),sun);
          c*=.55+.45*smoothstep(0.,.64,st.y);
          c=lightAt(c);
          // The glazing mask leaves brickwork, plants and air conditioners
          // dark. Group the office lights by floor and the flats by room.
          vec2 grid=tiles*mix(vec2(4.),vec2(6.-2.*corner.x,5.+.5*max(1.-corner.x,corner.y)),office);
          vec2 room=floor(grid)+floor(seed*263.);
          float row=hash(vec2(seed*17.,room.y));
          float lit=hash(room);
          float on=smoothstep(.54,.74,mix(lit,row,.62*office));
          vec2 cell=abs(fract(grid)-.5);
          float pane=1.-smoothstep(.365,.475,max(cell.x,cell.y));
          float frame=smoothstep(.01,.046,cell.x);
          float resolve=1.-smoothstep(90.,265.,d);
          float glow=glass*mix(.11,pane*on*(.45+.4*frame),resolve);
          float lamps=night+.64*sunset;
          vec3 bulb=mix(vec3(1.,.73,.43),vec3(.75,.87,1.),smoothstep(.58,.9,row+.18*office));
          c+=lamps*(bulb*glow+vec3(.13,.064,.026)*(1.-smoothstep(0.,.25,st.y)));
          float haze=smoothstep(18.,mix(785.,445.,rain),d);
          gl_FragColor=outputColor(mix(c,air,haze));
          #include <encodings_fragment>
        }`
    });
  }
  const frontages=images.homes&&images.offices?
    [frontage(images.homes,0),frontage(images.offices,1)]:null;

  // Merge consecutive street segments through station boundaries, but
  // stop at rivers and portals. Vehicles keep to the right in both lanes.
  const streets=[[],[]],car=new T.Object3D();
  const traffic=images.motorPool?.(T,scene,{dark:weather.night,evening:weather.sunset,clouds:weather.rain});
  function roadside(a,b,x,y){
    const side=streets[x<0?0:1],prev=side.at(-1);
    if(prev?.b===a&&prev.x===x)prev.b=b;
    else side.push({a,b,x,y});
  }
  function drive(pos,time){
    traffic.begin();
    for(const side of streets)for(const {a,b,x,y} of side){
      const lo=Math.max(pos-285,a+3),hi=Math.min(pos+285,b-3);
      if(lo>=hi)continue;
      for(const dir of [-1,1]){
        // Constant lane speeds keep gaps stable. Derive only the cars
        // in view from the simulation clock, so a replay needs no state.
        const offset=dir*time*(9.2+dir*.87+Math.sign(x)*.61);
        for(let i=Math.floor((lo-offset)/76);i*76+offset<hi;i++){
          const key=i*139+dir*47+Math.round(x*80);
          const s=i*76+offset+10+rnd(key)*54;
          if(s<lo||s>=hi)continue;
          place(car,s,x+dir*2.1,y,dir>0?0:Math.PI);
          car.updateMatrix();
          traffic.draw(car.matrix,key);
        }
      }
    }
    traffic.end();
    fr(pos); // place() reuses the renderer's shared track frame.
  }

  const hills=new T.ShaderMaterial({
    uniforms:{...weather,forest},side:T.DoubleSide,toneMapped:false,
    vertexShader:`varying vec3 p,n;
      void main(){
        p=position;n=normal;
        #ifdef USE_INSTANCING
          p=(instanceMatrix*vec4(position,1.)).xyz;
          mat3 basis=mat3(instanceMatrix);
          n=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'#define VALLEY_SKY\n'+hillside+`
      void main(){
        gl_FragColor=outputColor(hillColor());
        #include <encodings_fragment>
      }`
  });

  // Keep the long spans in one coordinate frame, independent of track curves.
  // All parts with the same lighting share one draw. Lamps use the route clock.
  function landmark(s,x,y,yaw,range){
    const group=new T.Group();
    place(group,s,x,y,yaw);
    scene.add(group);
    details.push({s,range,group});
    const unit=new T.BoxGeometry(1,1,1),obj=new T.Object3D();
    function parts(list,glow=0,brightness=1){
      if(!list.length)return;
      const mat=new T.MeshLambertMaterial({fog:!AP||brightness<1.8});
      if(glow)lamps.push([mat,glow,brightness]);
      const mesh=new T.InstancedMesh(unit,mat,list.length);
      for(let i=0;i<list.length;i++){
        const [x,y,z,w,h,d,c,a=0,b=0]=list[i];
        obj.position.set(x,y,z);obj.rotation.set(0,b,a);obj.scale.set(w,h,d);obj.updateMatrix();
        mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(c));
      }
      group.add(mesh);
    }
    return {group,parts};
  }

  // 關渡大橋的五孔跨距與橋寬依設計顧問的資料。引橋坡度、方位和燈光配合遊戲地形。
  // https://www.tylin.com.tw/ProjectPage?ID=D7AB4C3356DD3C56C299FEB3521B888F
  function guandu(){
    const {group,parts}=landmark(3100,-33,0,.12,2380);
    group.name='guandu-bridge';
    const axis=group.rotation.y;
    bridgeAxis.value.set(group.position.x,group.position.z,-Math.cos(axis),Math.sin(axis));
    const stone=[],steel=[],lights=[],fixtures=[],edge=8.68,road=17.5;
    // Local negative X runs towards Bali. Positive Y is height above the river.
    const beam=(list,x1,y1,x2,y2,z,h,w,c)=>{
      const a=Math.atan2(y1-y2,x2-x1);
      list.push([-(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x1-x2,y1-y2)+.05,h,w,c,a]);
    };
    function pier(x,h,d){
      stone.push([-x,h*.5-2.2,0,d,h+1,11.4,0x9d9589],[-x,h-2.62,0,d+.9,1.92,17.6,0xc9bfa9],
        [-x,1.2,0,d+2,4.4,d>5?20:14,0x706d67]);
    }
    const start=193,end=start+539,far=1178;
    // The short approach lands on the raised bank, beside the bike path.
    stone.push([3,-.54,0,17,1.57,83,0x776c5a],[3,.27,0,15.2,.14,83,0x5f6366]);
    for(let j=-18;j<=18;j+=4)stone.push([3,.36,j*2,.13,.044,4,0xdcb546]);
    for(const [a,b,h,k,n] of [[0,start,.3,road,5],[start,end,road,road,19],[end,far,road,1,14]]){
      const ramp=a!==start;
      beam(stone,a,h-.96,b,k-.96,0,1.88,19,0xc2bcae);
      beam(stone,a,h,b,k,0,.16,18,0x515661);
      for(const side of [-1,1]){
        const z=side*9.24;
        beam(stone,a,h+.42,b,k+.42,z,.95,.63,0xd5d0bf);
        beam(steel,a,h-1.14,b,k-1.14,z,1.49,.43,ramp?0x8a6547:0xb22c13);
        beam(lights,a,h+.15,b,k+.15,z+side*.37,.17,.13,0xf89953);
        for(let j=0;j<n;j++){
          const t=(j+.5)/n,x=a+(b-a)*t,y=h+(k-h)*t;
          stone.push([-x,y+4.2,z,.18,8.4,.18,0x505e61],[-x,y+8.36,z-side*.81,.18,.18,1.77,0x647077]);
          fixtures.push([-x,y+8.24,z-side*1.71,.63,.53,.94,0xfff2bf]);
        }
      }
      if(ramp)for(let j=1;j<n;j++)pier(a+(b-a)*j/n,h+(k-h)*j/n,3.36);
      for(let j=0;j<n;j++){
        for(const d of [-1,1]){
          const t=(j+.1+.68*rnd(93*j+d+a))/n,x=a+(b-a)*t,y=h+(k-h)*t;
          if(rnd(j+d+b)<.58)continue;
          const z=d*(2.45+3*rnd(a+j+1));
          const paint=[0xf3f0e3,0x9a4123,0xe7bb48,0x637384,0x264966][j%5];
          stone.push([-x,y+.66,z,4.32,.93,1.82,paint],[-x-.06,y+1.34,z,2.43,.61,1.68,0x466579],
            [-x-.06,y+1.69,z,2.36,.08,1.68,paint]);
          fixtures.push([-x+d*2.17,y+.69,z,.16,.32,1.56,d>0?0xf2efd1:0xb02b15]);
        }
      }
    }
    let a=start;
    pier(a,road,6);
    for(const width of [44,143,165,143,44]){
      const short=width===44,center=width===165;
      const n=short?8:center?32:28;
      const top=t=>short?4+(road-4)*Math.pow(a===start?1-t:t,1.6):4+(center?42:35)*4*t*(1-t);
      for(let i=0;i<n;i++){
        const x=a+width*i/n,y=top(i/n),next=a+width*(i+1)/n,ny=top((i+1)/n);
        for(const side of [-1,1]){
          const z=edge*side;
          beam(steel,x,y,next,ny,z,1.87,1.6,0xc83515);
          beam(lights,x,y+.6,next,ny+.6,z+side*.84,.26,.18,0xf25b2e);
          if(i%2===1&&Math.abs(y-road)>1.2){
            steel.push([-x,(y+road)/2,z,y>road?.22:.89,Math.abs(y-road),.48,0xc7371c]);
          }
        }
        if(y>road+6&&i%2===0){
          steel.push([-x,y,0,.86,.88,17,0xba3719]);
          if(i>0)steel.push([-x+width/n,y,0,.43,.43,20,0xa02918,0,(i%4===0?1:-1)*.53]);
        }
      }
      a+=width;
      pier(a,road,6);
    }
    parts(stone);parts(steel,0xa6250b,.46);parts(lights,0xff6628,.91);parts(fixtures,0xffdfa1,1.85);
  }

  // 觀音山的三段稜線及大屯山系沿用沿線地標的位置，坡面以放射狀的支稜、溝谷分割。
  function ridges(){
    const pos=[],idx=[];
    function peak(s,lat,d,radius,height,seed){
      const f=fr(s),x=f.x+f.rx*lat+f.dx*d,z=f.z+f.rz*lat+f.dz*d;
      const n=92,m=19,first=pos.length/3;
      for(let j=0;j<=m;j++){
        const t=j/m,rad=radius*Math.pow(1-t,.75);
        for(let i=0;i<n;i++){
          const a=i*Math.PI*2/n,phase=a+seed+Math.sin(5*t+seed)*.065;
          const r=rad*(1+.14*Math.sin(phase*3)+.11*Math.cos(phase*7)+.057*Math.sin(phase*14)+.034*Math.cos(phase*27));
          const h=height*(t+Math.sin(Math.PI*t)*(.075*Math.sin(phase*4)+.042*Math.cos(phase*12)+.037*(rnd(i+91*j)-.5)));
          pos.push(x+r*Math.cos(a)+radius*t*.09,h-36,z+r*Math.sin(a)+radius*t*.13);
          if(j===m)continue;
          const l=first+j*n+i,k=first+j*n+(i+1)%n;
          idx.push(l,l+n,k,k,l+n,k+n);
        }
      }
    }
    peak(3520,-3450,300,1700,640,1.3);
    peak(3520,-3260,-1300,1400,430,2.4);
    peak(3520,-3460,1500,1200,330,.6);
    peak(2400,5200,0,2600,1050,2.1);
    peak(4800,5600,-600,2200,820,3.3);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();
    scene.add(new T.Mesh(g,hills));

    guandu();
  }

  // 河面遠處映入天光，近岸水色轉深。擾動取樣世界座標，切換到側窗也不會跟著鏡頭游移。
  function surface(glsl){
    return new T.ShaderMaterial({
      uniforms:{...weather,panorama,forest,rice,bridgeAxis},side:T.DoubleSide,toneMapped:false,
      vertexShader:`varying vec3 p,n;
        void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:weatherGLSL+`
        uniform sampler2D panorama, forest, rice;
        varying vec3 p,n;`+glsl+`
        void main(){
          float d=length(p-cameraPosition);
          float haze=smoothstep(45.,mix(mix(1660.,730.,rain),260.,veil),d);
          vec3 lit=lightAt(tone(d));
          #ifdef RIVER
            lit+=spill(d);
          #endif
          gl_FragColor=outputColor(mix(lit,air,haze));
          #include <encodings_fragment>
        }`
    });
  }
  const water=surface(`
    #define RIVER
    uniform vec4 bridgeAxis;
    vec3 spill(float d){
      vec2 v=p.xz-bridgeAxis.xy,axis=bridgeAxis.zw;
      if(dot(axis,axis)<.5)return vec3(0.);
      float x=dot(axis,v),z=dot(vec2(-axis.y,axis.x),v);
      float t=mod(time,1024.);
      float wave=valueNoise(vec2(x*.19,z*.94+t*.61));
      float run=abs(z+4.*wave);
      float band=1.-smoothstep(0.,76.,run);
      float land=smoothstep(0.,100.,x)*(1.-smoothstep(837.,1160.,x));
      float point=pow(.5+.5*cos(.222*x+wave*3.),6.);
      return (night+.47*sunset)*land*band*wave*
        (vec3(.51,.149,.054)+vec3(.83,.53,.29)*point);
    }
    vec3 tone(float d){
      vec3 dir=normalize(p-cameraPosition);
      vec2 q=vec2(p.x*.46+p.z*.18,p.z*1.2-p.x*.66);
      float wave=valueNoise(q*.51+vec2(time*.26,time*.84));
      float ripples=valueNoise(q*vec2(1.13,3.7)+wave+vec2(.23,-1.6)*time);
      float u=.49+atan(dir.x,-dir.z)*.63662+time*.00022;
      vec3 reflection=texture2D(panorama,vec2(u,.03-dir.y*.9+wave*.24)).rgb;
      float sun=pow(max(.0,dot(normalize(dir.xz),normalize(sunDir.xz))),6.);
      vec3 c=mix(vec3(.08,.38,.42),vec3(.22,.56,.67),smoothstep(-.32,.01,dir.y));
      c=mix(c,reflection,.12+.29*wave+.14*sun);
      float glitter=smoothstep(.76,.99,.57*ripples+.43*wave);
      return c+(1.-smoothstep(45.,290.,d))*((ripples-.55)*.085+glitter*(.32+.55*sun));
    }`);

  // 林口台地東側的茶綠坡面與西側平原。格田按地面座標接合，車窗中不會出現跟著軌道彎的田埂。
  const plateau=surface(`
    vec3 tone(float d){
      vec2 cell=mat2(.8,.6,-.6,.8)*p.xz/vec2(34.,54.);
      vec2 block=floor(cell),edge=abs(fract(cell)-.5);
      float light=hash(block),cloud=valueNoise(p.xz*.004);
      vec3 field=texture2D(rice,p.xz*.042).rgb*mix(vec3(.52,.66,.50),vec3(.99,1.,.76),light);
      float rim=smoothstep(.47,.495,max(edge.x,edge.y));
      field=mix(field,vec3(.28,.37,.20),.58*rim);
      vec3 leaves=texture2D(forest,p.xz*.011).rgb*vec3(.64,.81,.65);
      float slope=smoothstep(.008,.065,1.-abs(n.y));
      float canopy=valueNoise(p.xz*.009);
      float woodland=max(slope,smoothstep(.46,.72,canopy+cloud*.26));
      leaves=mix(leaves,leaves*vec3(.45,.68,.75)+vec3(.03,.1,.13),slope*(1.-.64*canopy));
      vec3 paint=mix(field,leaves,woodland)*(.76+.32*cloud);
      return mix(paint,vec3(.34,.44,.31),.25);
    }`);


  // 高架側牆沿里程展開。護欄頂透光，螺帽、止水縫和檢修線槽投影留在貼圖上。
  const parapet=new T.MeshLambertMaterial({map:tex(176,512,(ctx,w,h)=>{
    const shade=ctx.createLinearGradient(0,0,w,0);
    for(const [p,color] of [[0,'#58616a'],[.21,'#999f9e'],[.43,'#bec3bc'],[.89,'#dcdbcd'],[1,'#aeafa6']])shade.addColorStop(p,color);
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    for(let i=0;i<1100;i++){
      ctx.fillStyle=i%2?'#39464514':'#ffffff14';
      ctx.fillRect(rnd(i)*w,rnd(i+11)*h,1+rnd(i+41)*6,1+rnd(i+22)*2);
    }
    for(const [x,k,c] of [[16,14,'#717d7d'],[36,8,'#535d60'],[44,2,'#e3e3df'],[144,7,'#7c8886'],[151,22,'#e7e7d9']]){
      ctx.fillStyle=c;ctx.fillRect(x,0,k,h);
    }
    for(const y of [0,256]){
      ctx.fillStyle='#5e6567';ctx.fillRect(0,y,w,3);
      ctx.fillStyle='#efe7db';ctx.fillRect(0,y+3,w,1);
      for(const x of [62,126])for(const v of [28,230]){
        ctx.fillStyle='#61665f';ctx.fillRect(x,y+v,5,5);
        ctx.fillStyle='#f3edca';ctx.fillRect(x+1,y+v+1,2,2);
      }
    }
  },'tile')});

  const trees=[],grass=[],shadows=[];
  function footprint(s,lat,h,w,d){
    shadows.push({s,lat,h:h+.15,sx:w*1.93,sz:d*1.68});
  }
  function tree(s,lat,h,size,key,shadow=true){
    trees.push({s,lat,h:h-.24,sx:size*(.72+.27*rnd(key+4)),sy:size,ry:rnd(key)*6,
      c:[0xe0ecce,0xcddeaf,0xa5bfab,0xfff3bf,0x94b897][Math.floor(rnd(key+37)*5)]});
    if(shadow&&Math.abs(lat)<27&&(!AP||s<4390))shadows.push({s,lat:lat+size*.1,h:h+.135,sx:size*1.36,sz:size*.9});
  }
  function reeds(s,lat,h,size,key){
    grass.push({s,lat,h:h-.08,sx:size*2.5,sy:size,ry:rnd(key)*Math.PI,
      c:[0xffdb9c,0xabcf96,0xe4e59d,0xb8d58e][Math.floor(rnd(key+37)*4)]});
  }
  function leaves(list,isTree){
    if(!list.length)return;
    const m=new T.ShaderMaterial({
      uniforms:{...weather,atlas:map(isTree?images.trees:images.verge)},
      defines:isTree?{TREE:1}:{},toneMapped:false,side:T.DoubleSide,
      vertexShader:`uniform float time;
        varying vec2 coord;
        varying vec3 shade;
        varying float dist;
        void main(){
          vec3 base=instanceMatrix[3].xyz;
          vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
          vec3 p=base;
          coord=uv;
          dist=length(base-cameraPosition);
          #ifdef TREE
            float id=fract(base.x*.86+base.z*.29);
            float flip=fract(17.*id)>.5?-1.:1.;
            vec2 right=normalize(vec2(cameraPosition.z-base.z,base.x-cameraPosition.x));
            p.xz+=right*size.x*(position.x+flip*(id>.47?.035:.21));
            coord.x=flip<0.?1.-uv.x:uv.x;
            coord.x=id>.47?coord.x*.525:.526+.473*coord.x;
          #else
            p+=instanceMatrix[0].xyz*position.x;
            p.x+=uv.y*uv.y*size.y*(.084*sin(base.z*.63+time*2.4)+.041*sin(base.x-time*1.8));
          #endif
          p.y+=uv.y*size.y;
          shade=.59+.41*instanceColor;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:weatherGLSL+`
        uniform sampler2D atlas;
        varying vec2 coord;
        varying vec3 shade;
        varying float dist;
        void main(){
          vec4 plant=texture2D(atlas,coord);
          #ifdef TREE
            float fade=smoothstep(440.,660.,dist);
          #else
            float fade=smoothstep(80.,150.,dist);
          #endif
          if(plant.a<.36+.65*fade)discard;
          vec3 c=plant.rgb*shade*(.58+.45*smoothstep(.0,.43,coord.y));
          float fog=smoothstep(16.,mix(mix(1150.,660.,rain),270.,veil),dist);
          gl_FragColor=outputColor(mix(lightAt(c),air,fog));
          #include <encodings_fragment>
        }`
    });
    inst(new T.PlaneGeometry(),m,list);
  }
  function finish(){
    leaves(trees,true);leaves(grass,false);
    if(!shadows.length)return;
    const disk=tex(48,48,ctx=>{
      const g=ctx.createRadialGradient(24,24,2,24,24,24);
      g.addColorStop(0,'#0b211e99');g.addColorStop(.57,'#0b211e59');g.addColorStop(1,'#0b211e00');
      ctx.fillStyle=g;ctx.fillRect(0,0,48,48);
    });
    inst(new T.PlaneGeometry().rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:disk,transparent:true,depthWrite:false}),shadows);
  }

  // Viewed from the south side of Fuxinggang, the Beitou depot forms a
  // long foreground of service bays and storage tracks. A scenic yard,
  // deliberately separate from the two running tracks and stop logic.
  // https://www.ct.ntust.edu.tw/ct/files/files/CT4207701/CT4207701_ch1.pdf#page=64
  function beitou(box,lamp){
    const concrete=new T.MeshLambertMaterial({color:0x8e9289});
    const strip=(a,b,x,w,h,mat)=>ribbon(a,b,5,[[x-w/2,h],[x+w/2,h]],mat);
    strip(934,1612,-53,64,.18,concrete);
    const walk=new T.MeshLambertMaterial({color:0x605f55});
    const paint=new T.MeshLambertMaterial({color:0xe4bb6a});
    strip(947,1599,-22.3,2.1,.21,walk);
    strip(947,1599,-23.15,.082,.22,paint);
    for(let at=954;at<1597;at+=6){
      box(at,-21.42,.61,.057,.96,.056,0x4b5760);
      for(const h of [.55,1.05])box(at+3,-21.42,h,.06,.046,6.05,0x4b5760);
    }
    const ballast=tex(256,256,(ctx,w,h)=>{
      ctx.fillStyle='#938d84';ctx.fillRect(0,0,w,h);
      for(let i=0;i<7900;i++){
        ctx.fillStyle=['#615e58','#c2bbb0','#8a837b','#aaa194'][i%4];
        ctx.fillRect(w*rnd(i),h*rnd(i+11),1+2*rnd(i+91),1+3*rnd(i+51));
      }
      for(let i=0;i<6;i++){
        ctx.fillStyle='#56504a';ctx.fillRect(24,i*h/6,208,18);
        ctx.fillStyle='#a29e90';ctx.fillRect(24,i*h/6,208,14);
      }
    },true);
    const bed=new T.MeshLambertMaterial({map:ballast,color:0xaba69f});
    const iron=new T.MeshLambertMaterial({color:0x4c4c46});
    for(let j=0;j<6;j++){
      const x=-26-j*5.5,a=957+j*13,b=1570-j*7;
      ribbon(a,b,4,[[x-1.86,.191],[x-1.57,.242],[x+1.57,.242],[x+1.86,.191]],bed,{u:1/3.72,v:1/4.2});
      for(const d of [-1,1])strip(a,b,x+d*.72,.13,.347,iron);
      box(a,x,.58,1.92,.84,.49,0x814835);
      box(b,x,.58,1.92,.84,.49,0x814835);
    }
    // Ribbed sheds, roof monitors, open workshop doors and apron lights.
    for(const [s,x,len,w,h] of [[1118,-69,132,23,8],[1406,-70,204,22,10],[1510,-39,87,16,7]]){
      const mat=new T.MeshLambertMaterial({color:0x809299});
      ribbon(s-len*.5,s+len*.5,4,[[x-w/2-.6,h],[x,h+1.6],[x+w/2+.6,h]],mat);
      for(let j=0;j<len;j+=8){
        const at=s-len/2+j+4;
        box(at,x,h/2,w,h,8.01,0xc6c6b7);
        box(at,x+w*.5,h*.61,.16,h*.34,7.8,0x4a5d64);
        for(let k=-3;k<=3;k+=1.5)box(at+k,x+w*.5+.09,h*.61,.15,h*.35,.12,0x899393);
        box(at,x+w*.5,h*.33,.18,.54,8.05,0x486677);
        box(at,x+w*.5,h*.55,.27,h*.9,.27,0xe1dbca);
        if(j%32===0){
          box(at,x,h+1.4,4.71,1.2,17.4,0xacb7b5);
          lamp(at,x+w*.5+.14,h*.81,.15,.24,2.2,0xfff1c0);
        }
      }
      for(const side of [-1,1])for(const dir of [-1,1]){
        const at=s+side*(len/2+.26),u=x+dir*w*.22;
        box(at,u,h*.4,w*.31,h*.77,1,0x343c3f);
        box(at,u,h*.79,w*.34,.34,1.13,0xdab24c);
      }
    }
    for(let s=953;s<1603;s+=44){
      box(s,-22.7,5,.23,10,.23,0x6d797b);
      box(s,-22.7,10.12,.21,.18,3.39,0x57616b);
      for(const d of [-1,1])lamp(s+d*1.52,-22.7,10,.56,.27,.74,0xffe3b4);
    }
  }
  // Both parked sets share one six-car model. Follow the chord of
  // each individual car rather than projecting 141 m onto one tangent.
  function stabling(template){
    function axle(s,x){
      const f=fr(s);
      return new T.Vector3(f.x+x*f.rx,f.y,f.z+x*f.rz);
    }
    for(const [at,x] of [[1002,-31.5],[1376,-53.5]]){
      let start=axle(at,x);
      for(const [i,source] of template.entries()){
        const s=at+source.userData.center,end=axle(s+11.75,x);
        // Cab ends face outwards. Along this chord, increasing s points to local -Z.
        const train=template[template.length-1-i].clone();
        const axis=end.clone().sub(start),len=axis.length();
        train.position.lerpVectors(start,end,.5);
        train.rotation.set(Math.asin(axis.y/len),-Math.atan2(axis.x,-axis.z),0,'YXZ');
        train.scale.z=len/23.5;
        train.userData.stock='depot-'+i;
        scene.add(train);
        details.push({s,range:335,group:train});
        start=end;
      }
    }
  }
  // Run the covered power rail below the sill, and keep service boxes
  // off the platform. The separate Tamsui line already has conductor rails.
  function wayside(box,lamp,atStation){
    const top=new T.MeshLambertMaterial({color:0xb9b5a8});
    for(const d of [-1,1]){
      const x=d<0?0:LOOP_LAT,e=x+d*1.39;
      if(AP){
        ribbon(-180,END+130,2,[[e-.119,.46],[e-.119,.684],[e+.119,.684],[e+.119,.46]],top);
        for(let s=-180;s<END+130;s+=6)box(s,e,.386,.29,.25,.23,0x464847);
      }
      for(let s=27;s<END;s+=24){
        if(atStation(s)||TS&&s>2580&&s<2748||AP&&s>4390)continue;
        const lat=x+d*(AP?2.85:2.87);
        box(s,lat,.224,.35,.28,1.61,0x595855);
        if((s-27)%96)continue;
        box(s,lat,.78,.47,1.26,1.21,0xa4a298);
        box(s,lat,1.42,.5,.084,1.26,0x5f6a6c);
        for(const h of [.43,.55,.67])box(s,lat-d*.24,h,.053,.054,.78,0x6e6d65);
        lamp(s+.58,lat-d*.22,1.11,.06,.083,.089,0xffc165);
      }
    }
  }

  function river(box,lamp,atStation){
    wayside(box,lamp,atStation);
    beitou(box,lamp);
    // 自行車道、低矮的護岸與潮間帶，特意留出能看見河水和對岸的空隙。
    const rail=new T.MeshLambertMaterial({color:0x847864});
    const path=new T.MeshBasicMaterial({color:0x414a50});
    ribbon(2620,2710,3,[[-3.8,.7],[-3.05,.7],[-3.05,.07],[7.25,.07],[7.25,.7],[8,.7]],path);
    const curb=new T.MeshLambertMaterial({color:0xb5afa3});
    ribbon(2760,5160,4,[[-13.35,.04],[-13.35,.21],[-12.94,.21],[-12.94,.08]],curb);
    for(const y of [.56,1.04])ribbon(2760,5160,4,[[-13.22,y],[-13.2,y+.082],[-13.12,y+.082]],rail);
    for(let s=2760;s<=5160;s+=4)box(s,-13.17,.63,.108,.98,.14,0x746252);
    for(let s=2770;s<=5156;s+=38){
      box(s,-13.2,2.67,.105,5,.105,0x445254);
      box(s,-12.66,5.1,1.17,.114,.13,0x445254);
      lamp(s,-12.26,4.98,.69,.095,.21,0xffe3a5);
    }
    // Low mudflat islands leave the view to the arches open above the reeds.
    const flats=[],stone=[];
    for(let j=0;j<67;j++){
      const s=2718+j*5.3;
      const lat=-49-5*Math.sin(s*.048);
      flats.push({s,lat,h:.028,sx:11+rnd(j)*7,sy:.22+rnd(j+15)*.31,sz:5.5,
        c:[0x7a9241,0x77914e,0x95a153,0x638553][j%4]});
      for(let k=0;k<4;k++){
        const s0=s+k*1.32;
        reeds(s0,lat+9*rnd(j+k),.2,1.12+rnd(s0)*.85,j*4+k);
        reeds(s0,-23+rnd(s0+18)*4,.06,.94+rnd(s0+3)*.68,j*9+k);
      }
      if(rnd(s)>.69)tree(s,lat-8,.05,1.84+rnd(s+31)*1.63,s+220);
    }
    for(let s=3172;s<5130;s+=4.7)for(let j=0;j<2;j++){
      const k=s+j;
      const x=-20.3-1.25*Math.sin(.06*s)-j*1.8;
      stone.push({s:s+rnd(k+20)*1.85,lat:x,h:-.42,sx:1.24+rnd(k),sy:.36+rnd(k+3)*.41,sz:1.35+rnd(k+7),ry:rnd(k+2)*2,
        c:j?0x626953:0x72765e});
      if(j===0&&rnd(k)>.46)reeds(s,x,.07,1.1+rnd(s+7)*.54,k);
    }
    inst(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),flats.concat(stone));
    const pools=[];
    for(let s=2770;s<=5156;s+=38)pools.push({s,lat:-11.82,h:.117,sx:6.45,sz:12.2});
    const map=tex(96,96,(c,w,h)=>{
      const glow=c.createRadialGradient(48,48,0,48,48,48);
      glow.addColorStop(0,'#fff1bd');glow.addColorStop(.37,'#ffd89993');glow.addColorStop(1,'#ffb97d00');
      c.fillStyle=glow;c.fillRect(0,0,w,h);
    });
    const spill=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    inst(new T.PlaneGeometry().rotateX(-Math.PI/2),spill,pools);
    pathLights=spill;
    for(let s=12;s<END;s+=2){
      if(s>2590&&s<2740||atStation(s))continue;
      const seed=13*s;
      for(const side of [-1,1]){
        const x=side<0?0:LOOP_LAT;
        reeds(s,x+side*(3.8+rnd(seed+side)*.67),.02,.72+rnd(seed)*.69,seed+side);
        if(s%6===0)box(s,x+side*3.3,.86,.079,1.72,.083,0x495e58);
      }
      if(s<2700){
        if(rnd(seed+4)>.74&&(s<940||s>1615||s%36===0)){
          const lat=s>1770?-26-rnd(seed+5)*19:-11-rnd(seed+5)*6;
          tree(s,lat,.05,4+rnd(seed+2)*6,seed);
        }
        if(s>1770)reeds(s,-8-rnd(seed+12)*12,.04,1.12+rnd(seed+33),seed);
      }else{
        if(rnd(seed+2)>.87)tree(s,12,.03,5+rnd(seed+23)*5,seed);
        if(rnd(seed+19)>.84)tree(s,24.4,.03,5+rnd(seed+28)*4,seed+28);
        if(s>5160)continue;
        reeds(s,-14-rnd(seed+12)*1.8,.04,.79+rnd(seed+1)*.66,seed);
        const thicket=s>3520&&s<4520;
        if((s<2850||s>3160)&&rnd(seed+3)>(thicket?.54:.88))tree(s,-16-rnd(seed+3)*3,.03,thicket?3.2+rnd(seed)*3:4+rnd(seed)*4,seed);
      }
    }
    finish();
  }

  // 機場地下段的矩形頂版與關渡短隧道的拱頂共用展開方式。
  // 把燈池、環片與線槽暗部畫進同一張貼圖，兩側沿里程循環，不增設大量即時光源。
  function tunnel(profile,start,spacing){
    let length=0;
    for(let i=1;i<profile.length;i++){
      const [x,y]=profile[i],p=profile[i-1];
      length+=Math.hypot(x-p[0],y-p[1]);
    }
    const lining=tex(1024,384,(ctx,w,h)=>{
      const unit=w/length;
      const gradient=ctx.createLinearGradient(0,0,w,0);
      for(const [x,c] of [[0,'#101b26'],[.14,'#485564'],[.28,'#273542'],[.5,'#182532'],[.72,'#273542'],[.86,'#485564'],[1,'#101b26']])gradient.addColorStop(x,c);
      ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
      for(const flip of [false,true]){
        ctx.save();
        if(flip){ctx.translate(w,0);ctx.scale(-1,1);}
        for(const y of [0,h]){
          const u=(AP?4.58:4.05)*unit;
          const g=ctx.createRadialGradient(u,y,2,u,y,unit*4.7);
          g.addColorStop(0,AP?'#dcf6ff':'#ffedba');
          g.addColorStop(.36,AP?'#9bbad2aa':'#ffd09688');g.addColorStop(1,'#89b4d300');
          ctx.fillStyle=g;ctx.fillRect(0,0,w/2,h);
        }
        for(let x=0;x<w/2;x+=unit*1.55){
          for(let y=0;y<h;y+=h/4){
            ctx.strokeStyle='#0b13246b';ctx.lineWidth=1.6;ctx.strokeRect(x,y,unit*1.55,h/4);
            ctx.fillStyle='#d7eed538';ctx.fillRect(x+2,y,1.6,h/4);
            ctx.fillStyle='#1d2d3a99';ctx.fillRect(x+4,y+6,3,3);ctx.fillRect(x+4,y+h/4-9,3,3);
          }
        }
        for(const x of [2.93,3.13,5.76,6,7.81,8.07,8.33]){
          ctx.fillStyle='#13212e';ctx.fillRect(x*unit,0,unit*.13,h);
          ctx.fillStyle='#a8bacc94';ctx.fillRect(x*unit,0,1.2,h);
        }
        ctx.restore();
      }
    },'tile');
    lining.offset.y=-(start%spacing)/spacing;
    return {material:new T.MeshBasicMaterial({map:lining,toneMapped:false}),uv:{u:1/length,v:1/spacing}};
  }

  function approachFields(groundAt){
    // Irrigation reservoirs and farm lanes on the last broad bend. Keep each
    // water surface level and sink its outer embankment into the hillside.
    const pos=[],index=[],rim=[],border=[];
    function pond(s,lat,w,d){
      const f=fr(s),n=44,first=pos.length/3;
      const y=f.y+groundAt(lat+w,s+d)+.35;
      pos.push(f.x+f.rx*lat,y,f.z+f.rz*lat);
      for(let i=0;i<n;i++){
        const angle=i*Math.PI*2/n;
        const norm=v=>Math.sign(v)*Math.pow(Math.abs(v),.68);
        const dx=norm(Math.cos(angle)),dz=norm(Math.sin(angle));
        const x=lat+w*dx,z=d*dz;
        pos.push(f.x+f.rx*x+f.dx*z,y,f.z+f.rz*x+f.dz*z);
        index.push(first,first+1+i,first+1+(i+1)%n);
        const begin=rim.length/3,a=i<n-1?begin+3:begin-3*i;
        const margin=7+7*rnd(s+i);
        for(const [pad,h] of [[-.34,-.21],[1.5,.37],[margin,-5.1]]){
          rim.push(f.x+f.rx*(x+dx*pad)+f.dx*(z+dz*pad),y+h,
                   f.z+f.rz*(x+dx*pad)+f.dz*(z+dz*pad));
        }
        for(let j=0;j<2;j++)border.push(begin+j,a+j,a+j+1,begin+j,a+j+1,begin+j+1);
        if(i%4===1&&i!==9)tree(s+z,x,y-visElev(s+z)+.1,3.5+rnd(i+s)*5.4,i+s);
      }
    }
    pond(3730,-85,30,41);pond(4095,-92,45,57);pond(4295,-121,62,41);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();
    scene.add(new T.Mesh(g,water));
    const bank=new T.BufferGeometry();
    bank.setAttribute('position',new T.Float32BufferAttribute(rim,3));bank.setIndex(border);bank.computeVertexNormals();
    scene.add(new T.Mesh(bank,plateau));
    for(let s=2805;s<4400;s+=13)for(let r=0;r<3;r++){
      const x=-167-61*r+14*rnd(s*3+r);
      if(rnd(s+r)<.4||s>4240&&!r)continue;
      tree(s,x,groundAt(x,s)-.3,6+rnd(s+r+9)*7,s+r);
    }

    // The service road follows the contour of the plateau instead of the
    // elevated tracks. Leave a verge on either side for the trees.
    const lane=[],uv=[],segments=[];
    for(let s=3140;s<=3610;s+=5){
      const x=-76-10*Math.sin((s-3150)*.009),f=fr(s),i=lane.length/3;
      for(const d of [-1,1]){
        const l=x+d*4.25;
        lane.push(f.x+f.rx*l,visElev(s)+groundAt(l,s)+.46,f.z+f.rz*l);
        uv.push(.5+.5*d,s*.071);
      }
      if(i)segments.push(i-2,i,i-1,i-1,i,i+1);
      if(s%40===0){
        tree(s,x+7,groundAt(x+7,s),4.3+rnd(s)*3,s);
        tree(s,x-12,groundAt(x-12,s),5+rnd(s-2)*4,s-5);
      }
    }
    const asphalt=tex(128,128,c=>{
      c.fillStyle='#626568';c.fillRect(0,0,128,128);
      c.fillStyle='#dadacc';c.fillRect(5,0,2,128);c.fillRect(121,0,2,128);
      c.fillStyle='#e3bc60';c.fillRect(63,0,2,128);
    },'tile');
    const road=new T.BufferGeometry();
    road.setAttribute('position',new T.Float32BufferAttribute(lane,3));
    road.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    road.setIndex(segments);road.computeVertexNormals();
    scene.add(new T.Mesh(road,new T.MeshLambertMaterial({map:asphalt,side:T.DoubleSide})));

    // Airside maintenance sheds. Their massing is intentionally low to keep
    // the runway and the arriving aircraft visible above the rooftops.
    for(const [s,lat,width,yaw] of [[3200,-193,85,.07],[3455,-163,69,-.14],
        [3710,-296,65,-.18],[3860,-281,86,.024],[4200,-312,64,.12]]){
      const {parts}=landmark(s,lat,groundAt(lat+17,s)+.58,yaw,1390);
      const site=[],glass=[],gates=[];
      const half=width*.5;
      site.push([0,-4.5,0,47,9,width+18,0x85877c],[-8,3,0,27,12,width,0xdedbd2],
        [-8,9,0,28.4,.71,width+1.8,0x708895],[-3,8,0,18,2.1,width+.15,0x304f64]);
      for(let j=-half+4;j<half;j+=7.25){
        site.push([5.05,2.7,j,1.3,5.4,5.97,0x747f83],[5.82,2.7,j+3.3,.6,6,.65,0xf4efe3],
          [5.05,6.04,j,3.2,.3,6.5,0x53677a],[16,.063,j+3.2,18,.05,.21,0xf4df9a]);
        glass.push([6.05,7.51,j,.19,1.02,5.5,0x375771]);
        if(rnd(j+s)<.49){
          gates.push([9.75,1.97,j,7.85,3,2.61,rnd(s+j+9)>.4?0xdce0e1:0x256177],[14.3,1.36,j,2.34,2.72,2.62,0xe6e4dc],
            [14.97,1.92,j,1.19,1.12,2.65,0x354956],
            [10,.54,j,9.25,.39,2.26,0x272e37]);
          for(const x of [7.7,8.6,13.7,14.65])gates.push([x,.42,j,.78,.87,2.55,0x222933]);
        }
      }
      for(let j=-half+8;j<half;j+=19)site.push([-8,10.24,j,11,1.9,4,0xb6c1c7],[-8,11.23,j,11,.13,3,0x556268]);
      parts(site.concat(gates));parts(glass,0xffbb71,.72);
    }
  }

  function runway(){
    // Match the airfield coordinate system in buildAirport, independently of
    // the underground railway alignment.
    const {parts}=landmark(5600,0,-12,0,3560),tower=[],white=[],blue=[],amber=[],red=[];
    for(const [lat,fw] of [[-520,300],[-1000,600]]){
      const threshold=1830-fw;
      for(let j=0;j<=60;j++){
        const z=threshold-60*j;
        for(const d of [-1,1])white.push([lat+31*d,.84,z,.97,.88,1.25,0xfff6dd]);
        if(j<40)blue.push([lat+76,.84,z,.94,.82,1.31,0x5fbcff]);
      }
      for(let i=1;i<=17;i++){
        const z=threshold+30*i,h=2.4+.12*i;
        tower.push([lat,h*.5,z,.36,h,.36,i%2?0xb14730:0xfff0df]);
        amber.push([lat,h,z,i%5?5.1:21,.56,.94,0xffc388]);
      }
    }
    // Floodlights around the hardstand and obstacle lamps on the tower.
    for(let z=-213;z<=203;z+=51){
      tower.push([-292,13,z,.7,26,.7,0x888f93],[-292,25.6,z,4.5,2,1.5,0x525861]);
      white.push([-291.6,25.61,z,4.62,1.4,1.58,0xe7f4ff]);
    }
    for(const side of [-1,1]){
      tower.push([-380,82,-380+side*6,.52,8,.52,0x5c5e62]);
      red.push([-380,86,-380+side*6,1.21,1.21,1.21,0xff3930]);
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      white.push([-380+9.3*Math.cos(a),74,-380+9.3*Math.sin(a),1.6,3.2,4.1,0x9db4b0,0,-a]);
    }
    parts(tower);parts(white,0xffefc7,2.46);parts(blue,0x488cff,2.3);
    parts(amber,0xff9b32,1.89);parts(red,0xff2113,2.65);
  }

  function airport(groundAt,freeway,box,lamp,atStation){
    wayside(box,lamp,atStation);
    approachFields(groundAt);
    // Transparent barriers between the elevated railway and freeway.
    // Keep the station throats open and alternate protected and open views.
    const rail=new T.MeshLambertMaterial({color:0x4a6168});
    const glass=new T.MeshPhongMaterial({color:0x689eaa,transparent:true,opacity:.29,
      specular:0x7e939f,shininess:48,side:T.DoubleSide,depthWrite:false});
    for(const [a,b,x] of [[75,692,LOOP_LAT+3.47],[1010,1318,-3.47],[1584,1790,-3.47]]){
      ribbon(a,b,4,[[x,1],[x,2.05]],glass);
      ribbon(a,b,4,[[x,2.05],[x,2.12]],rail);
      for(let s=a;s<b;s+=4.1)box(s,x,1.57,.11,1.12,.11,0x576a70);
    }
    // Crown silhouettes on the plateau disappear before the rural cut.
    const towers=[],rooftops=[];
    for(let i=0,s=45;s<1740;s+=49,i++){
      const x=(i%4===0?1:-1)*(117+rnd(i+32)*56);
      const height=23+4*Math.floor(rnd(i+45)*12),h=groundAt(x,s);
      if(Math.abs(x-freeway(s))<37||corridor.lots.some(([p,u])=>Math.abs(x-u)<28&&Math.abs(s-p)<24))continue;
      towers.push({s,lat:x,h:h+height*.5-2,sx:19,sy:height+4,sz:27,
        c:[0xe4dacd,0xc1c8c9,0xd3c2a0,0xccd9db][i%4]});
      rooftops.push({s,lat:x,h:h+height+.25,sx:20,sy:.52,sz:27.5,c:0xc0bab0},
        {s:s+2,lat:x+4,h:h+height+1.58,sx:8.5,sy:2.95,sz:14,c:0x82878a});
      for(let y=height-12;y>8;y-=12)
        rooftops.push({s,lat:x,h:h+y,sx:19.74,sy:.64,sz:27.5,c:0x736e6c});
      lamp(s+2,x+4,h+height+3.18,.39,.3,.39,0xff6f55);
    }
    const wall=railFacade(T,tex,13,true);
    lamps.push([wall,0xffe9bc,.77]);
    inst(new T.BoxGeometry(),wall,towers);
    inst(new T.BoxGeometry(),new T.MeshLambertMaterial(),rooftops);

    runway();
    // 長庚院區通往林口的行道樹為國道與橋墩留出空間，出站後隨台地轉成較密的野林。
    for(let s=16;s<4400;s+=7){
      for(const side of [-1,1]){
        const k0=s*91+side*13;
        const woodland=s>1680&&(s<2710||side>0&&s<4200);
        const count=woodland?(side>0?9:6):s<1720?4:2;
        for(let j=0;j<count;j++){
          const k=k0+j*53;
          const x=(side>0?LOOP_LAT:0)+side*(13+3*rnd(k)+j*(woodland?17:24)+j*rnd(k+13)*7);
          if(s<1790&&Math.abs(x-freeway(s))<17||atStation(s)&&!j)continue;
          if(rnd(k+12)<(woodland?.16:s<1720?.41:.61))continue;
          const pos=s+rnd(k+4)*3;
          tree(pos,x,groundAt(x,pos),7.9+rnd(k+17)*(woodland?9:6),k);
        }
      }
    }
    // Box girder faces, pier heads and expansion joints at 26 m intervals.
    for(let s=26;s<4390;s+=26){
      const x=LOOP_LAT/2;
      box(s,x,-2.27,8.21,.96,3.28,0x8d918c);
      box(s,x,-2.87,5.75,.42,2.6,0xa4a59b);
      for(const d of [-1,1]){
        box(s,x+4.17*d,-1.38,2.8,.58,24.97,0x8a8b85);
        box(s,x+5.42*d,-.57,.09,.76,.18,0x676964);
        if(s%52===0)box(s,x+5.47*d,-.5,.063,.35,.64,0xebe1d3);
      }
    }
    // 橋上管道、檢修箱、反光帶。進站前收邊，保留整段月台淨空。
    for(const side of [-1,1]){
      const x=side<0?-3.4:LOOP_LAT+3.4;
      for(let s=36;s<4398;s+=6){
        if(atStation(s-4)||atStation(s+35))continue;
        box(s,x-side*.048,.41,.112,.119,6.06,0x726f66);
        box(s,x-side*.064,.42,.134,.32,.09,0x4a5658);
        if(s%24===0)lamp(s,x-side*.01,.86,.033,.085,.31,0xf3d391);
        if(s%72===0){
          box(s,x+side*.29,.99,.47,.86,.68,0xb2b9b6);
          box(s,x+side*.28,1.46,.6,.091,.82,0x6f797c);
          box(s,x+side*.026,1.21,.09,.097,.51,0x354857);
        }
      }
    }
    // 洞口前的階梯狀擋土牆，沿進洞坡道加高。
    for(let s=4510;s<4580;s+=3)for(const side of [-1,1]){
      const x=side<0?-6.45:LOOP_LAT+6.45;
      const y=-9+15.4*smooth(4420,4580,s);
      box(s,x,y+.31,.18,.85,.12,0x414e55);
      box(s,x,y+.68,.15,.12,3.06,0x7b888b);
      if(s%2===0)lamp(s,x-side*.16,.52,.095,.14,.54,0xffcf78);
    }
    for(let s=4420;s<4580;s+=4){
      const y=-9+15.4*smooth(4420,4580,s);
      for(const side of [-1,1]){
        const x=(side>0?LOOP_LAT:0)+side*(10+rnd(s+side)*10);
        tree(s,x,y,3.4+rnd(s*37+side)*6.6,s);
      }
    }
    for(const side of [-1,1]){
      const x=side<0?-5.65:LOOP_LAT+5.65;
      ribbon(4580,END-130,5,[[x,1.95],[x,2.04]],new T.MeshBasicMaterial({color:0x77919e}));
      for(let s=4580;s<END-130;s+=9){
        box(s,x+side*.31,4.19,.31,.35,3.02,0x303c48);
        box(s,x+side*.09,3.03,.38,.22,.15,0x647382);
        lamp(s,x,1.36,.18,.079,.82,0xf7c264);
      }
    }
    finish();
  }

  return {stabling,ridges,hills,water,plateau,parapet,tree,reeds,river,airport,tunnel,frontages,footprint,finish,lighting,
    roadside:traffic?roadside:null,
    tick(s,t){
      weather.time.value=t;
      if(traffic)drive(s,t);
      for(const item of details)item.group.visible=Math.abs(s-item.s)<item.range;
    }};
}
