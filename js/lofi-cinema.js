import {makeCarriage} from './lofi-carriage.js?v=2027010121';
import {viaduct,place} from './lofi-rail.js?v=2026123006';

const {sin,cos,PI}=Math;
const rad=PI/180;

function disposeTree(root){
  const resources=new Set();
  root.traverse(node=>{
    if(node.geometry)resources.add(node.geometry);
    if(node.shadow)resources.add(node.shadow);
    for(const m of [node.material].flat())if(m){
      resources.add(m);
      if(m.map)resources.add(m.map);
      if(m.emissiveMap)resources.add(m.emissiveMap);
    }
  });
  for(const r of resources)r.dispose();
}

// A dim outer halo and a bright core remain anchored to the physical light.
// Transparent shafts use depth testing so they vanish behind passing cars.
function lanterns(T,prototype,car,radius,winter){
  function texture(cone){
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d');
    if(!cone){
      const k=g.createRadialGradient(64,64,0,64,64,64);
      for(const [r,a] of [[0,1],[.09,.88],[.17,.52],[.42,.21],[1,0]])k.addColorStop(r,'rgba(255,255,255,'+a+')');
      g.fillStyle=k;g.fillRect(0,0,128,128);
    }else{
      for(let y=0;y<128;y++){
        const w=6+y*.45;
        const k=g.createLinearGradient(64-w,0,64+w,0);
        k.addColorStop(0,'transparent');k.addColorStop(.5,'#fff');k.addColorStop(1,'transparent');
        g.globalAlpha=(1-y/128)**1.7;g.fillStyle=k;g.fillRect(0,y,128,1);
      }
    }
    return new T.CanvasTexture(c);
  }
  const light=texture(false),flare=texture(true);
  const opt={depthWrite:false,transparent:true,blending:T.AdditiveBlending};
  const lens=new T.SpriteMaterial({...opt,map:light,color:0xffb358,opacity:.82});
  const shaft=new T.MeshBasicMaterial({...opt,side:T.DoubleSide,map:flare,color:0xffca85,opacity:.42});
  const block=new T.PlaneGeometry(6,7.4);
  for(const s of [-20.625,6.875]){
    const bulb=new T.Group();place(bulb,s,radius,-1.93);bulb.position.y=5.2;
    const aura=new T.Sprite(lens);
    aura.scale.setScalar(5.7);aura.position.y=-.12;
    const ray=new T.Mesh(block,shaft);ray.position.y=-3.64;ray.rotation.x=-.14;
    bulb.add(ray,aura);prototype.add(bulb);
  }
  const wash=new T.MeshBasicMaterial({...opt,side:T.DoubleSide,map:flare,color:winter?0xffebb2:0xffcc89,opacity:winter?.66:.48});
  const shape=new T.PlaneGeometry(3.45,13);
  for(const side of [-1,1]){
    const cone=new T.Mesh(shape,wash);
    cone.rotation.z=PI*.5-.128;cone.position.set(16.29,.89,.99*side);
    car.add(cone);
    const pool=cone.clone();pool.rotation.x=-PI/2;pool.rotation.z=PI*.5;
    pool.position.set(16.29,.085,.99*side);car.add(pool);
  }
  const head=new T.SpotLight(0xffe4ac,4.4,28,.265,.66,1.2);
  head.position.set(9.8,1.72,0);head.target.position.set(18,0,0);
  car.add(head,head.target);
}

function shot(scene,view,t){
  const wave=sin(t*.091), drift=cos(t*.13);
  if(view==='front')return [59+5*wave,9+drift,21];
  if(view==='rear')return [-54+7*wave,11.5+drift,22.5];
  if(view==='wide')return [13*wave,5+drift,31];
  if(view==='high')return [39+10*wave,15+2.3*drift,27];
  // A long unbroken dolly. The three departures start on different beats
  // and opposite sides of the consist. No abrupt cuts in an idle clock.
  const phase=t*.058+(scene==='snow'?1.52:scene==='bay'?.34:-1.1);
  const yaw=57*sin(phase);
  return [yaw,(scene==='bay'?6:9)+4.8*sin(phase*2+.7),23.8+2.5*cos(phase*2)+1.8*drift];
}

export function cinema(T,canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.setClearColor(0x000000,0);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  let world,scene,cars,panes,carriers,track,lamps,key,fill,travel,radius;
  const camera=new T.PerspectiveCamera(33,1,.24,260);
  const a=new T.Vector3(),b=new T.Vector3();
  function change(next,img){
    if(world)disposeTree(world);
    scene=next;
    const snow=scene==='snow',summer=scene==='valley';
    world=new T.Scene();
    world.fog=new T.Fog(snow?0x7396d1:summer?0xaecfc4:0xa287a5,73,146);
    radius=snow?-156:summer?-182:-226;
    travel=snow?7.6:summer?10.4:8.9;
    cars=[0,1].map(i=>makeCarriage(T,next,img,i));
    panes=cars.map(car=>car.getObjectByName('side-glazing'));
    carriers=cars.map((car,i)=>{
      const node=new T.Group();
      place(node,i?-10:10,radius,-21/radius);
      node.add(car);world.add(node);return node;
    });
    const segment=viaduct(T,scene,radius);
    if(!summer)lanterns(T,segment,cars[0],radius,snow);
    track=Array.from({length:7},(_,i)=>i===0?segment:segment.clone());
    world.add(...track);
    lamps=summer?[]:[0,1].map(()=>{
      const lamp=new T.PointLight(0xff9c42,2.15,12,1.55);
      world.add(lamp);return lamp;
    });
    key=new T.DirectionalLight(summer?0xffefcd:snow?0xa7ceff:0xffbb7b,summer?1.48:snow?1.02:1.35);
    const vec=summer?[-15,25,16]:snow?[19,25,-12]:[24,12,-19];
    key.position.set(...vec);key.castShadow=true;
    Object.assign(key.shadow.camera,{left:-30,right:30,top:23,bottom:-23,near:1,far:88});
    key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.032;key.shadow.bias=-.00015;
    fill=new T.HemisphereLight(summer?0xe7f6ff:snow?0xa2c5ff:0xffdded,summer?0xedd8bc:snow?0x625576:0x525870,summer?.97:snow?.71:.85);
    const rim=new T.DirectionalLight(snow?0xa7fdff:summer?0xffe3b4:0xff7948,summer?.47:snow?.43:.59);
    rim.position.set(-7,5,-11);world.add(key,fill,rim);
  }
  let detail,viewportW,viewportH;
  function resize(w,h){
    viewportW=w;viewportH=h;
    detail=window.railFX?.level??1;
    const pixels=[950000,1600000,2200000][detail];
    const d=Math.min(devicePixelRatio,detail===0?1.25:1.75,Math.sqrt(pixels/(w*h)));
    renderer.setSize(Math.round(w*d),Math.round(h*d),false);
    camera.aspect=w/h;
  }
  function draw(t,view){
    if(detail!==(window.railFX?.level??1))resize(viewportW,viewportH);
    const [yaw,elevation,extent]=shot(scene,view,t);
    const pos=t*travel,phase=pos%55;
    for(let i=0;i<track.length;i++){
      const s=(i-3)*55+27.5-phase;
      place(track[i],s,radius);
      track[i].visible=Math.abs(s)<146;
    }
    for(let i=0;i<lamps.length;i++){
      const s=(i?34.375:6.875)-phase;
      place(lamps[i],s,radius,-1.9);lamps[i].position.y=5.07;
      lamps[i].intensity=2.25*Math.min(1,Math.max(0,(19-Math.abs(s))/6));
    }
    for(let i=0;i<2;i++){
      cars[i].position.y=.009*sin(t*5.4+i)+.011;
      cars[i].rotation.z=.0013*sin(t*2.33-i);
      // Both cars pass the same lights, 20 metres apart. The rear cab
      // points in the opposite direction, so reverse its local axis.
      const glass=panes[i];
      glass.visible=detail>0;
      if(glass.visible){
        const u=glass.material.uniforms;
        u.offset.value=phase+(i?-10:10)-6.875;
        u.angle.value=(i?-1:1)*sin(yaw*rad);
        u.amount.value=detail===2?1:.68;
      }
    }
    if(scene==='valley')key.intensity=1.47+.18*sin(.73*t)+.17*sin(.46*t);
    const u=yaw*rad,v=elevation*rad,aspect=camera.aspect;
    const portrait=aspect<.94;
    const span=Math.max(extent,Math.min(48,47*cos(u)+7)/Math.max(.86,aspect));
    const range=span/(2*Math.tan(rad*camera.fov/2));
    const focus=portrait?10*Math.sin(u):1.6*Math.sin(u);
    camera.position.set(focus+range*cos(v)*sin(u),1.86+range*sin(v),range*cos(v)*cos(u));
    camera.lookAt(focus,1.86,0);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    // Offset the optical centre to protect the clock without changing
    // perspective. Keep the leading end in frame on portrait screens.
    a.set(-19.9,2,-1).project(camera);
    b.set(19.9,2,-1).project(camera);
    const dx=portrait?(yaw>=0?Math.max(b.x-.78,(a.x+b.x)/2):Math.min(a.x+.78,(a.x+b.x)/2)):(a.x+b.x)/2-.047;
    camera.projectionMatrix.elements[8]=dx;
    camera.projectionMatrix.elements[9]=Math.min(a.y,b.y)+(aspect>2?.36:portrait?.43:.435);
    renderer.render(world,camera);
    return yaw;
  }
  return {change,resize,draw,dispose(){if(world)disposeTree(world);world=null;renderer.dispose()}};
}
