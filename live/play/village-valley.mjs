import * as T from 'three';
import {seeded,texture,pi,ink,steel,wood,cream,teal} from './village-kit.mjs?v=2027010112';

const moods={
  day:[0x235eaa,0x80c4de,0xffefbf,0xffffef,0xa8c9d6,0xffecd0,2.78,1.65],
  sunset:[0x554f9c,0xee8c84,0xffdf92,0xffea9a,0xfab18b,0xffb863,2.51,1.64],
  night:[0x091635,0x253c70,0x775e89,0xe7f4ff,0x4c5482,0xacc6ff,.56,.68],
  rain:[0x425870,0x8398ab,0xb1c6cc,0xadb9ca,0x9caebc,0xb3d3ed,.86,1.69]
};

function atmosphere(scene,rng,skyMap){
  const sun=new T.DirectionalLight(),fill=new T.HemisphereLight(0xfffaf1,0xd2c5af,1.94);
  scene.add(sun,fill);
  const fog=scene.fog=new T.FogExp2(0xe6f4f2,.004);
  const sky=new T.Group();scene.add(sky);
  const sphere=new T.SphereGeometry(412,64,42);
  const pos=sphere.attributes.position;
  const colors=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3);
  sphere.setAttribute('color',colors);
  // The sky panorama wraps the sky sphere twice. Fold the second copy so
  // the cloud banks meet without a seam. Retain the vertex gradient through
  // twilight and rain, and fade the panorama out above the lens.
  const skyMat=new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,depthWrite:false,fog:false});
  skyMat.cloudMap=skyMap;
  const grade={value:new T.Vector3()},ready={value:0};
  skyMat.onBeforeCompile=shader=>{
    shader.uniforms.valleyClouds={value:skyMap};
    shader.uniforms.valleyGrade=grade;shader.uniforms.valleyReady=ready;
    shader.vertexShader='varying vec2 cloudUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncloudUV=uv;');
    shader.fragmentShader='uniform sampler2D valleyClouds; uniform vec3 valleyGrade; uniform float valleyReady; varying vec2 cloudUV;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 skyColor=texture2D(valleyClouds,vec2(cloudUV.x*2.0-.16,clamp((cloudUV.y-.488)*3.42,.01,.995))).rgb;
      float skyLight=dot(skyColor,vec3(.30,.57,.13));
      vec3 cloud=mix(skyColor,vec3(skyLight),valleyGrade.y);
      cloud=mix(cloud,cloud*diffuseColor.rgb*1.32,valleyGrade.z);
      float falloff=smoothstep(.46,.53,cloudUV.y)*(1.-smoothstep(.667,.78,cloudUV.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,cloud,falloff*valleyGrade.x*valleyReady);
      `);
  };
  const bowl=new T.Mesh(sphere,skyMat);
  bowl.renderOrder=-5;
  sky.add(bowl);
  const glow=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128);
    for(const [f,v] of [[0,1],[.069,1],[.08,.83],[.115,.62],[.32,.26],[.55,.12],[1,0]])g.addColorStop(f,'rgba(255,255,240,'+v+')');
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const disc=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,fog:false,depthWrite:false}));
  disc.scale.set(228,228,1);sky.add(disc);
  const glitter=[];
  for(let i=0;i<650;i++){
    const a=2*pi*rng(),s=.07+rng()*1.4;
    glitter.push(356*Math.cos(a)*Math.cos(s),356*Math.sin(s),356*Math.sin(a)*Math.cos(s));
  }
  const stars=new T.BufferGeometry();
  stars.setAttribute('position',new T.Float32BufferAttribute(glitter,3));
  const night=new T.Points(stars,new T.PointsMaterial({color:0xfaf1de,size:.6,fog:false,transparent:true,opacity:.82}));
  sky.add(night);

  let previous;
  return ({now,light='day',weather='clear',position})=>{
    const wet=weather==='rain',dark=light==='night',dusk=light==='sunset';
    const key=light+weather;
    sky.position.set(position.x,0,position.z);
    bowl.rotation.y=.053*Math.sin(now*.000017);
    ready.value=Number(!!skyMap.image.naturalWidth);
    if(key===previous)return;
    previous=key;
    const [top,mid,rim,rays,haze,lit,direct,ambient]=moods[wet&&!dark?'rain':light]||moods.day;
    const lower=new T.Color(rim),upper=new T.Color(top),middle=new T.Color(mid),tmp=new T.Color();
    for(let i=0;i<pos.count;i++){
      const t=pos.getY(i)/412;
      if(t<.28)tmp.copy(lower).lerp(middle,T.MathUtils.smoothstep(t,-.038,.31));
      else tmp.copy(middle).lerp(upper,T.MathUtils.smoothstep(t,.263,.82));
      colors.setXYZ(i,tmp.r,tmp.g,tmp.b);
    }
    colors.needsUpdate=true;
    scene.background=new T.Color(rim);
    sun.color.setHex(lit);sun.intensity=direct;
    sun.position.set(-58,dusk?30:49,-42);
    fill.intensity=ambient;
    fill.color.setHex(dark?0x86a4db:wet?0xcad8e8:dusk?0xf5c5dd:0xcddff7);
    fill.groundColor.setHex(dark?0x9282b5:dusk?0xd28a81:0xf4ddbc);
    disc.position.set(126,dusk?95:dark?148:141,-270);
    disc.material.color.setHex(rays);disc.visible=!wet;
    night.visible=dark&&!wet;
    grade.value.set(dark?.52:wet?.66:dusk?.79:.94,wet?.94:dark?.62:dusk?.84:.13,dark||wet||dusk?1:.03);
    fog.color.setHex(haze);fog.density=wet?.0105:.0047;
  };
}

// Fractal ridgelines, deep gullies, and a separate forest colour layer
// for each fold of the East Rift Valley. No geometry beyond the fog wall.
function mountains(scene,station,rng,forest){
  const positions=[],shades=[],uv=[],paint=new T.Color();
  const n=566;
  for(const [j,r] of [263,182,109].entries()){
    const points=[];
    for(let i=0;i<n;i++){
      const a=2*pi*i/n;
      const ridge=Math.sin(5*a+j*2.2+station*.19)*.054+
        Math.cos(10*a-j+station)*.031+Math.sin(a*17+station*.1)*.017+
        Math.cos(30*a-j+station)*.008+Math.sin(a*57+station)*.006+Math.cos(137*a)*.004+rng()*.007;
      const h=r*(.272-.092*j+ridge);
      points.push([Math.sin(a),-Math.cos(a),Math.max(3,h),
        .91+.083*Math.sin(35*a)+.055*Math.sin(74*a+j)+rng()*.014]);
    }
    const tint=[0xa4caed,0x80b4ce,0xb6cfc7][j];
    for(let i=0;i<n;i++){
      const at=(k,t)=>{
        const [x,z,h,d]=points[k%n];
        const rad=r*(1-.24*t)*(d*(.35+.19*t)+.65-.19*t);
        const y=h*(1-t)-8*t;
        return [rad*x,y,rad*z,k/n*(18-j*4),y*.023+.14*d];
      };
      for(let l=0;l<4;l++){
        const t=l/4,end=t+.25;
        const a=at(i,t),b=at(i+1,t),c=at(i,end),d=at(i+1,end);
        for(const [x,y,z,u,v] of [a,b,c,c,b,d]){
          positions.push(x,y,z);uv.push(u,v);
          paint.setHex(tint).multiplyScalar(1.07+.13*Math.sin(11*u+v*3)+.08*Math.cos(14.8*u)+y/r);
          shades.push(paint.r,paint.g,paint.b);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  scene.add(new T.Mesh(g,new T.MeshLambertMaterial({map:forest,vertexColors:true,side:T.DoubleSide})));
}

// A small cluster of bent rice panicles and tapered leaves. Use an instanced
// cutout per clump rather than individual meshes for thousands of grains.
function rice(parent,golden){
  const rand=seeded(3288);
  const map=texture(192,192,c=>{
    c.lineCap='round';
    for(let i=0;i<19;i++){
      const x=24+rand()*146,d=i%2?1:-1,h=35+rand()*81;
      c.beginPath();c.moveTo(x,199);
      c.quadraticCurveTo(x-10*d,111,x+51*d,h);
      c.quadraticCurveTo(x+10*d,99,x+11,198);
      c.fillStyle=golden?['#ac8629','#c2ae41','#ba962b'][i%3]:['#6a8f29','#879f3b','#7f9a23'][i%3];
      c.fill();
    }
    for(let i=0;i<10;i++){
      const x=i*14+12,h=12+rand()*64,dx=rand()*24;
      c.lineWidth=3.5;c.strokeStyle=golden?'#ceb345':'#96b339';
      c.beginPath();c.moveTo(x,192);c.quadraticCurveTo(x-5,h,x+dx,h);c.quadraticCurveTo(x+dx+22,h,x+dx+31,h+32);c.stroke();
      for(let j=0;j<7;j++){
        const u=j/6;
        c.fillStyle=golden?(i%2?'#ffc749':'#ffe67a'):(i%2?'#cee447':'#d3d85e');
        c.beginPath();c.ellipse(x+dx+u*31,h+u*u*33+(j%2?4:-3),4,8,-.91,.0,2*pi);c.fill();
      }
    }
  });
  const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.46});
  const stalks=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,2600);
  const unit=new T.Object3D(),color=new T.Color();
  let n=0;
  for(let i=0;i<24;i++)for(let j=0;j<102;j++){
    const x=14.65+i*.55+rand()*.14,z=-37.46+j*.74+rand()*.12;
    if((z+38)%5.3<.38)continue;
    const h=.71+.35*rand();
    unit.position.set(x,-1.02+h*.47,z);
    unit.rotation.y=-pi/2+.91*(rand()-.5);
    unit.scale.set(.9+rand()*.45,h,1);unit.updateMatrix();
    stalks.setMatrixAt(n,unit.matrix);
    stalks.setColorAt(n++,color.setScalar(.78+.46*rand()));
  }
  stalks.count=n;parent.add(stalks);
}

export function landscape(scene,batch,station,art){
  const rng=seeded(+station),chishang=station==='6070';
  const sky=atmosphere(scene,rng,art.sky);
  mountains(scene,+station,rng,art.forest);
  const group=new T.Group(),b=batch(group);scene.add(group);
  const {box,oval,cone,tube,rod,lamp}=b;
  // Keep the tunnel and both ramp openings clear all the way down.
  for(const s of [-1,1]){
    box(0x97a754,s*112,-1.72,0,196,.21,420);
    box(0x97a754,0,-1.72,s*123,28,.21,174);
  }
  const plantGeo=new T.PlaneGeometry(1,1);
  const paddy=art.rice;paddy.repeat.set(1.35,1.35);
  const farms=new T.InstancedMesh(plantGeo,new T.MeshLambertMaterial({map:paddy}),240);
  const tile=new T.Object3D(),tint=new T.Color();
  let count=0;
  for(let ix=-7;ix<=7;ix++)for(let iz=-8;iz<8;iz++){
    const x=ix*16,z=iz*14;
    if(!ix||x<0&&x>-24&&Math.abs(z)<11)continue;
    if(x===16&&Math.abs(z)<43)continue;
    tile.position.set(x,-1.27+rng()*.04,z);
    tile.scale.set(15.42-rng()*.25,13.66-rng()*.37,1);
    tile.rotation.x=-pi/2;tile.updateMatrix();farms.setMatrixAt(count,tile.matrix);
    farms.setColorAt(count++,tint.setHex(rng()<.56?chishang?0xffe796:0x94ea9e:0xd0ffbb));
  }
  farms.count=count;group.add(farms);
  const grass=new T.Group();
  scene.add(grass);
  rice(grass,chishang);
  box(chishang?0xceaa3e:0x76a444,21,-1.17,0,13.89,.476,76);
  for(let i=0;i<16;i++){
    const z=i*5.3-38;
    box(0xdcc990,21,-.859,z,13.9,.13,.245);
  }
  // Rice-field scarecrow and white egrets visible from the observation deck.
  const hx=21.8,hz=11.365;
  rod(wood,hx,-1.13,hz,hx,1.075,hz,.054);
  rod(wood,hx,.563,hz-.96,hx,.627,hz+.96,.049);
  // A faded field jacket, patched pocket and a woven conical hat.
  const straw=seeded(702),coat=0x456672;
  cone(coat,hx,.382,hz,.196,1.005,.419,pi);
  oval(coat,hx,.336,hz,.171,.538,.382);
  oval(0x9d6f46,hx,.697,hz,.177,.131,.412);
  for(const s of [-1,1]){
    const k=s*.117;
    rod(coat,hx,.583,hz+k,hx,.605,hz+s*.563,.171);
    rod(0x4c778b,hx,.61,hz+s*.54,hx,.598,hz+s*.737,.144);
    rod(0x274453,hx,.615,hz+s*.751,hx,.604,hz+s*.773,.141);
    for(let i=0;i<13;i++){
      const y=.55+straw()*.106;
      rod(0xc7964a,hx+.09-straw()*.18,y,hz+s*.649,hx+.12-straw()*.24,y+.05-straw()*.21,hz+s*(.799+straw()*.17),.009);
    }
  }
  oval(0xd9ab6b,hx,1.085,hz,.261,.32,.297);
  tube(0x805332,hx,1.305,hz,.481,.023);
  cone(0xd79a4e,hx,1.486,hz,.493,.346,.493);
  for(let j=0;j<6;j++)tube(0xbe783a,hx,1.329+.042*j,hz,.481-j*.051,.011);
  for(let j=0;j<27;j++){
    const a=j*2*pi/27,dx=Math.cos(a),dz=Math.sin(a);
    rod(0xdeaf67,hx+dx*.052,1.644,hz+dz*.052,hx+dx*.47,1.321,hz+dz*.47,.006);
  }
  tube(0xab3025,hx,.835,hz,.235,.109);
  rod(0xc84536,hx-.126,.824,hz-.108,hx-.255,.564,hz-.148,.064);
  rod(0xb53220,hx-.127,.812,hz-.105,hx-.208,.612,hz-.268,.054);
  box(0xb8996e,hx-.151,.375,hz+.155,.014,.174,.142);
  box(0x86684d,hx-.162,.458,hz+.155,.016,.026,.161);
  for(const y of [.143,.338,.551])oval(cream,hx-.176,y,hz,.017,.021,.021);
  for(const s of [-1,1]){
    rod(0x713d24,hx-.231,1.011,hz+s*.078,hx-.237,.981,hz,.011);
    oval(0x382619,hx-.23,1.138,hz+s*.106,.028,.037,.031);
    oval(cream,hx-.257,1.149,hz+s*.11,.008,.009,.008);
  }
  for(const [x,z] of [[21.58,9.13],[23.12,10.54],[17.96,13.52],[27.13,7.09]]){
    oval(0xfff7d4,x,.094,z,.124,.174,.323);
    rod(cream,x,.136,z-.125,x,.267,z-.326,.065);
    rod(cream,x,.267,z-.326,x,.388,z-.278,.042);
    rod(cream,x,.389,z-.278,x,.43,z-.337,.042);
    oval(cream,x,.417,z-.362,.116,.108,.138);
    rod(0xc56c18,x,.414,z-.404,x,.392,z-.692,.021);
    for(const side of [-1,1]){
      oval(ink,x+side*.078,.453,z-.404,.019,.019,.019);
      oval(0xf9f7ed,x+side*.071,.124,z+.095,.087,.099,.29);
    }
    for(const s of [-1,1])rod(ink,x+s*.082,.012,z,x+s*.082,-.323,z+.094,.023);
  }
  // Two facings along the tracks and an irregular treeline close the
  // gap between the 3D fields and the high slopes.
  const coords=[],uvs=[],colours=[];
  function card(x,y,z,w,h,a,col=0xffffff,u=0,v=1){
    const c=new T.Color(col);
    for(const [i,j] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
      coords.push(x+w*(i-.5)*Math.cos(a),y+h*j,z-w*(i-.5)*Math.sin(a));
      uvs.push(i?v:u,j);
      const f=.69+.51*j;
      colours.push(c.r*f,c.g*f,c.b*f);
    }
  }
  function plant(map,cut){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:cut});
    group.add(new T.Mesh(geo,mat));
    coords.length=uvs.length=colours.length=0;
    return mat;
  }
  function tree(x,z,h,near=false){
    const alt=rng()>.54&&!near;
    const a=Math.atan2(x,z)+(near?.21:(rng()-.5)*.75);
    for(let i=0;i<(near?2:1);i++){
      const tint=rng()<.6?0xd7e4bc:0xefedc5;
      card(x,-1.59,z,h*.859,h,a+i*pi/2,tint,alt?.531:.001,alt?.997:.527);
    }
  }
  for(let i=0;i<204;i++){
    const x=(i%2?-1:1)*(17+rng()*63),z=rng()*157-78;
    if(x>0&&x<36&&Math.abs(z)<30)continue;
    tree(x,z,4+rng()*10);
  }
  for(const [x,z,h] of [[-9.18,29,9.03],[-10,24,7.9],[-8,10,7.1],[-8,-16,5.6],[-8,-28,8],
    [-9.5,34,11.5],[17,26,6.4],[17,-26,8],[18,31,10.5],[-10,-38,12],[10,-43,8]]){
    tree(x,z,h,true);
  }
  const crowns=plant(art.trees,.46);
  for(const x of [-7.15,27.6,-14.5,31.8]){
    for(let j=-7;j<7;j++)if(x>0||Math.abs(j)>1)card(x,-1.41,j*8,8.08,1.66+rng()*.83,pi/2);
  }
  const bushes=plant(art.hedge,.45);
  for(const x of [-6.39,14.19,27.6,-14.2]){
    for(let j=-7;j<7;j++)if(x>0||Math.abs(j)>1)card(x,-1.15,j*7,7.1,.73+rng()*.37,pi/2);
  }
  const grassline=plant(art.verge,.49);
  // Stucco farmhouses with deep tiled eaves, rooftop water tanks and lights.
  for(let i=0;i<27;i++){
    const x=i<14?-22-rng()*12:34+rng()*25,z=-78+(i%14)*12,h=2.87+(i%3)*1.84;
    const tile=[0xb45136,0x36575d,0x688795][i%3];
    box([0xffdfab,0xf6e9d2,0xf2b88b][i%3],x,h/2-1.3,z,6,h,7);
    for(const s of [-1,1]){
      box(tile,x+s*1.76,h-.75,z,3.61,.187,8.2,0,0,-s*.29);
      for(const d of [-1,1])for(const j of [-1,0,1]){
        box(ink,x+s*3.012,.28,z+j*2.14,.056,1.6,1.27);
        lamp(i%3?0xffd78a:0x77abd1,x+s*3.062,.28,z+j*2.14,.056,1.38,.973);
        box(cream,x+j*1.74,.2,z+d*3.53,1.07,1.218,.076);
      }
    }
    tube(0xb4bebf,x+1.67,h-.31,z-1.3,.61,1.38);
    for(let j=0;j<3;j++)tube(steel,x+1.67,h-.92+j*.589,z-1.3,.636,.064);
  }
  // Telephone lines along the rural road. The railway's own supply is taller.
  for(const x of [-17,29]){
    box(0xa89c7b,x,-1.24,0,3.88,.168,177);
    for(let j=-4;j<=4;j++){
      const z=j*19;
      rod(steel,x,-1.35,z,x,6.05,z,.105);
      for(const dy of [5.97,5.41])box(ink,x,dy,z,2.16,.104,.145);
      if(j<4)for(const dx of [-.81,0,.81]){
        rod(0x31434c,x+dx,6.17,z,x+dx,5.71,z+9.5,.018);
        rod(0x31434c,x+dx,5.71,z+9.5,x+dx,6.17,z+19,.018);
      }
    }
  }
  if(chishang){
    for(const z of [-19,-13]){
      tube(0xf2deb3,-19,2.6,z,2.71,7.6);
      tube(teal,-19,5.92,z,2.76,.41);
      cone(0x84949a,-19,7.49,z,2.91,2.23,2.91);
      for(let j=0;j<16;j++)box(steel,-16.22,j*.453-1,z,.108,.087,.7);
    }
  }else{
    for(const x of [-23,-18])for(const z of [17,22])box(cream,x,3.87,z,.45,9.83,.45);
    tube(cream,-20.5,10.3,19.5,4.32,4.7);
    tube(teal,-20.5,8.33,19.5,4.36,.69);
    cone(0x556574,-20.5,13.56,19.5,4.69,1.92,4.69);
  }
  b.finish();
  const flock=new T.Group(),birds=batch(flock);scene.add(flock);
  for(let i=0;i<9;i++){
    const x=(i-4)*2.14,z=Math.abs(x)*.83,y=.66*Math.sin(i*2)+rng();
    for(const s of [-1,1]){
      birds.rod(ink,x,y,z,x+s*.36,y+.25,z-.04,.079);
      birds.rod(ink,x+s*.36,y+.25,z-.04,x+s*.644,y+.17,z,.052);
    }
  }
  birds.finish();
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return state=>{
    sky(state);
    const tint=state.light==='night'?0x525f87:state.weather==='rain'?0x99adb9:state.light==='sunset'?0xf4b480:0xffffff;
    for(const m of [crowns,bushes,grassline])m.color.setHex(tint);
    const t=reduced?0:state.now/1000;
    flock.position.set(45*Math.sin(t*.067)+5,16+1.13*Math.sin(t),-39-12*Math.cos(t*.12));
    grass.position.x=.062*Math.sin(t*2.4);
  };
}
