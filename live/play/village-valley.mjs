import * as T from 'three';
import {seeded,texture,pi,ink,steel,wood,cream,teal} from './village-kit.mjs?v=2027010111';

const moods={
  day:[0x439ad5,0x92d6ee,0xfff3cd,0xfff8db,0x99c9d4,0xfff1cf,2.04,1.97],
  sunset:[0x554f9c,0xee8c84,0xffdf92,0xffea9a,0xfab18b,0xffb863,2.51,1.64],
  night:[0x091635,0x253c70,0x775e89,0xe7f4ff,0x4c5482,0xacc6ff,.56,.68],
  rain:[0x425870,0x8398ab,0xb1c6cc,0xadb9ca,0x9caebc,0xb3d3ed,.86,1.69]
};

function atmosphere(scene,rng,batch){
  const sun=new T.DirectionalLight(),fill=new T.HemisphereLight(0xfffaf1,0xd2c5af,1.94);
  scene.add(sun,fill);
  const fog=scene.fog=new T.FogExp2(0xe6f4f2,.004);
  const sky=new T.Group();scene.add(sky);
  const sphere=new T.SphereGeometry(412,64,42);
  const pos=sphere.attributes.position;
  const colors=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3);
  sphere.setAttribute('color',colors);
  const bowl=new T.Mesh(sphere,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,depthWrite:false,fog:false}));
  bowl.renderOrder=-5;
  sky.add(bowl);
  const glow=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128);
    for(const [f,v] of [[0,1],[.217,1],[.221,.57],[.36,.29],[1,0]])g.addColorStop(f,'rgba(255,255,240,'+v+')');
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const disc=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,fog:false,depthWrite:false}));
  disc.scale.set(129,129,1);sky.add(disc);
  const glitter=[];
  for(let i=0;i<650;i++){
    const a=2*pi*rng(),s=.07+rng()*1.4;
    glitter.push(356*Math.cos(a)*Math.cos(s),356*Math.sin(s),356*Math.sin(a)*Math.cos(s));
  }
  const stars=new T.BufferGeometry();
  stars.setAttribute('position',new T.Float32BufferAttribute(glitter,3));
  const night=new T.Points(stars,new T.PointsMaterial({color:0xfaf1de,size:.6,fog:false,transparent:true,opacity:.82}));
  sky.add(night);
  const clouds=new T.Group(),billows=batch(clouds);sky.add(clouds);
  for(let i=0;i<30;i++){
    const a=2*pi*i/30,r=175+rng()*24,y=47+rng()*113,x=r*Math.sin(a),z=r*Math.cos(a);
    const spin=rng(),scale=spin*.75+.52;
    for(let j=-4;j<=4;j++){
      const h=(2+rng()*7)*(6-Math.abs(j))*.26*scale;
      billows.oval(j%2?0xfff4e1:0xfffaff,x+j*7*scale*Math.cos(a),y+h*.56,z-j*7*scale*Math.sin(a),
        13*scale,h,8*scale,0,a);
    }
    billows.oval(0xf8e8d3,x,y,z,39*scale,1.8*scale,8,0,a);
  }
  billows.finish();
  let previous;
  return ({now,light='day',weather='clear',position})=>{
    const wet=weather==='rain',dark=light==='night',dusk=light==='sunset';
    const key=light+weather;
    sky.position.set(position.x,0,position.z);
    clouds.rotation.y=.12*Math.sin(now*.000072);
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
    sun.position.set(-55,dusk?26:68,45);
    fill.intensity=ambient;
    fill.color.setHex(dark?0x86a4db:wet?0xcad8e8:dusk?0xf5c5dd:0xfffef2);
    fill.groundColor.setHex(dark?0x9282b5:dusk?0xd28a81:0xdfd2c2);
    disc.position.set(141,dusk?95:dark?148:138,-270);
    disc.material.color.setHex(rays);disc.visible=!wet;
    night.visible=dark&&!wet;
    clouds.visible=!wet;
    fog.color.setHex(haze);fog.density=wet?.0105:.0042;
  };
}

function mountains(scene,station,rng){
  const positions=[],shades=[],paint=new T.Color();
  const n=150;
  for(const [j,r] of [269,181,110].entries()){
    const points=[];
    for(let i=0;i<n;i++){
      const a=2*pi*i/n;
      const ridge=Math.sin(5*a+j*2.2+station*.19)*.058+
        Math.cos(10*a-j+station)*.032+Math.sin(a*17+station*.1)*.014+rng()*.016;
      const h=r*(.23-.077*j+ridge);
      points.push([Math.sin(a),-Math.cos(a),Math.max(4,h)]);
    }
    const tint=[0x5284a5,0x27768a,0x418776][j];
    for(let i=0;i<n;i++){
      const at=(k,t)=>{
        const [x,z,h]=points[k%n];
        return [r*x*(1-.22*t),h*(1-t)-10*t,r*z*(1-.22*t)];
      };
      for(const t of [0,.42]){
        const end=t===0?.42:1;
        const a=at(i,t),b=at(i+1,t),c=at(i,end),d=at(i+1,end);
        for(const triangle of [[a,b,c],[c,b,d]]){
          const value=.8+rng()*.31;
          for(const p of triangle){
            positions.push(...p);
            paint.setHex(tint).multiplyScalar(value*(.73+p[1]/r));
            shades.push(paint.r,paint.g,paint.b);
          }
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  g.computeVertexNormals();
  scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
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

export function landscape(scene,batch,station){
  const rng=seeded(+station),chishang=station==='6070';
  const sky=atmosphere(scene,rng,batch);
  mountains(scene,+station,rng);
  const group=new T.Group(),b=batch(group);scene.add(group);
  const {box,oval,cone,tube,rod,lamp}=b;
  // Keep the tunnel and both ramp openings clear all the way down.
  for(const s of [-1,1]){
    box(0x97a754,s*112,-1.72,0,196,.21,420);
    box(0x97a754,0,-1.72,s*123,28,.21,174);
  }
  const plantGeo=new T.PlaneGeometry(1,1);
  const paddy=texture(256,256,c=>{
    c.fillStyle='#c3c166';c.fillRect(0,0,256,256);
    for(let x=0;x<256;x+=8){
      c.fillStyle='#677c37';c.fillRect(x,0,2,256);
      for(let y=0;y<256;y+=4){
        c.fillStyle=rng()<.5?'#fadb74':'#ddd777';
        c.fillRect(x+2,y,3,2+rng());
      }
    }
  });
  paddy.wrapS=paddy.wrapT=T.RepeatWrapping;paddy.repeat.set(2,2);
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
  box(0x307695,hx,.378,hz,.245,.967,.718);
  for(const s of [-1,1])box(0x3c7190,hx,.605,hz+s*.498,.247,.28,.474);
  oval(0xeaa755,hx,1.09,hz,.267,.33,.29);
  tube(0xd68938,hx,1.328,hz,.474,.048);
  cone(0xf8aa4e,hx,1.492,hz,.459,.286,.46);
  box(0xc83e25,hx,.816,hz,.303,.139,.492);
  box(0xe6933c,hx-.133,.244,hz+.174,.021,.181,.144);
  for(const y of [.143,.338,.551])oval(cream,hx-.141,y,hz,.038,.038,.038);
  for(const s of [-1,1])rod(0x713d24,hx-.217,1.002,hz+s*.094,hx-.225,.956,hz,.014);
  for(const s of [-1,1])oval(ink,hx-.219,1.135,hz+s*.104,.044,.048,.042);
  for(const [x,z] of [[21.58,9.13],[23.12,10.54],[17.96,13.52],[27.13,7.09]]){
    oval(0xfff7d4,x,.094,z,.124,.174,.323);
    rod(cream,x,.082,z-.125,x,.415,z-.35,.043);
    oval(cream,x,.417,z-.362,.116,.108,.138);
    rod(0xff8a25,x,.414,z-.404,x,.392,z-.692,.027);
    for(const s of [-1,1])rod(ink,x+s*.082,.012,z,x+s*.082,-.323,z+.094,.023);
  }
  function tree(x,z,h,flower=false){
    const y=-1.19;
    rod(wood,x,y,z,x,y+h*.89,z,.093+h*.011);
    for(let j=0;j<5;j++){
      const a=(j+1)*2.27,t=h*(j===4?.85:.63+rng()*.21);
      const dx=j===4?0:h*.16*Math.cos(a),dz=j===4?0:h*.16*Math.sin(a);
      rod(wood,x,y+h*.43,z,x+dx,y+t,z+dz,.065);
      const palette=flower?[0xe07083,0xf7929d,0xffbac3]:[0x3a8060,0x529044,0x80af5b,0x94b85e];
      oval(palette[j%palette.length],x+dx,y+t,z+dz,h*.22,h*.236,h*.23,0,a);
    }
  }
  for(let i=0;i<105;i++){
    const x=(i%2?-1:1)*(17+rng()*63),z=rng()*157-78;
    if(x>0&&x<36&&Math.abs(z)<30)continue;
    tree(x,z,3+rng()*6);
  }
  for(const [x,z,h] of [[-8,28,7.5],[-10,24,5.4],[-8,9,6.2],[-8,-16,5.6],[-8,-28,8],[17,26,6.4],[17,-26,8]]){
    tree(x,z,h,z===28||!chishang&&z===26);
  }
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
    const t=reduced?0:state.now/1000;
    flock.position.set(45*Math.sin(t*.067)+5,16+1.13*Math.sin(t),-39-12*Math.cos(t*.12));
    grass.position.x=.062*Math.sin(t*2.4);
  };
}
