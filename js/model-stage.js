/* One WebGL context, one vehicle. The static side of the diorama is printed
   on a separate canvas so rotating the display does not redraw the scenery. */
'use strict';
(() => {
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function landscape(canvas,row,night){
  const dpr=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(canvas.clientWidth*dpr);
  canvas.height=Math.round(canvas.clientHeight*dpr);
  const c=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
  const coast=row.line==='enoden', japan=row.country==='jp';
  const city=row.line.startsWith('metro-')||japan&&!coast&&row.line!=='shinkansen';
  let seed=[...row.line].reduce((n,k)=>n*31+k.charCodeAt(0)>>>0,0);
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  const sky=c.createLinearGradient(0,0,0,h);
  const colors=night?['#0d2540','#385479','#d8a188','#33465c','#142f3f']:
    coast?['#9dcbd7','#d0e9eb','#ffefcc','#abd0cb','#f6ebd7']:
    city?['#9bbacc','#e1ded4','#f9d8b8','#e6d5c5','#eee6db']:
    ['#a5cbd1','#d7e8e1','#f5ebcd','#c6d7c4','#eeebdc'];
  colors.forEach((col,j)=>sky.addColorStop([0,.33,.55,.63,1][j],col));
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const disk=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  if(night)for(let i=0;i<68;i++)disk(rand()*w,rand()*h*.43,rand()*dpr,'#fff7ccbf');
  const sx=w*(city?.29:.23),sy=h*.26;
  const glow=c.createRadialGradient(sx,sy,0,sx,sy,h*.31);
  glow.addColorStop(0,night?'#ffc98038':'#ffedbbd0');glow.addColorStop(1,'#fff5da00');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  disk(sx,sy,h*(night?.043:.065),night?'#fef4da':'#fff8e0');
  for(let j=0;j<11;j++){
    const x=rand()*w,y=(.1+rand()*.28)*h,r=w*(.015+rand()*.038);
    c.fillStyle=night?'#a8bdcc10':'#fffaf448';
    c.beginPath();c.moveTo(x-r*2,y);
    c.bezierCurveTo(x-r*.1,y-r*.1,x-r*.3,y-r*.52,x+r*.34,y-r*.26);
    c.lineTo(x+r*1.8,y);c.fill();
  }
  // Three cut-paper ridges with progressively stronger atmospheric contrast.
  for(let layer=0;layer<3;layer++){
    c.beginPath();c.moveTo(0,.64*h);
    let variation=0;
    for(let x=0;x<=w+3;x+=2){
      const f=x/w;
      variation=.91*variation+(rand()-.5)*.012;
      let crest=.405+layer*.067+variation+.044*Math.cos(f*11+layer*2)+.024*Math.sin(f*31+layer*3);
      if(japan&&!city&&!layer)crest=.49-.28*Math.pow(Math.max(0,1-Math.abs(f-.66)*4.1),1.6)+variation*.19;
      c.lineTo(x,h*crest);
    }
    c.lineTo(w,h*.64);c.closePath();
    c.fillStyle=(night?['#455571','#334962','#23394a']:city?['#c9bcb5','#a6b0b1','#869aa0']:['#a9c4bc','#91afab','#668f89'])[layer];
    c.fill();
  }
  if(city){
    for(let layer=0;layer<2;layer++)for(let x=-2;x<w;){
      const r=(.01+rand()*.028)*w,y=h*(.32+.2*rand()+layer*.08);
      c.fillStyle=night?['#394a64','#223651'][layer]:['#abb4b2','#80949a'][layer];
      c.fillRect(x,y,r,h*.64-y);c.fillRect(x+r*.25,y-h*.009,r*.47,h*.012);
      c.fillStyle=night?'#ffd990a8':'#e5ded555';
      for(let k=0;k<4;k++)for(let a=y+.015*h;a<.61*h;a+=h*.023)
        if(rand()>.63)c.fillRect(x+k*r*.24+r*.07,a,r*.11,h*.008);
      x+=r+w*.002;
    }
  }else if(!coast){
    c.fillStyle=night?'#213847':'#5b807d';
    for(let x=0;x<w;x+=dpr*2){
      const y=.53*h+Math.sin(x/w*14)*h*.054, size=h*(.015+.05*rand());
      c.beginPath();c.moveTo(x-size*.31,y+size);c.lineTo(x,y-size);c.lineTo(x+size*.31,y+size);c.fill();
      c.fillRect(x-size*.25,y+size*.7,size*.5,Math.max(0,h*.645-y-size*.7));
    }
  }
  const floor=c.createLinearGradient(0,h*.58,0,h*.99);
  floor.addColorStop(0,night?'#15293800':'#efecdf00');floor.addColorStop(.24,night?'#294354':coast?'#c2dcd9':'#e1e0d1');
  floor.addColorStop(1,night?'#152938':'#f0eddf');
  c.fillStyle=floor;c.fillRect(0,h*.58,w,h*.42);
  c.fillStyle=night?'#223a4a':'#f6f2e7';
  c.globalAlpha=.34;c.fillRect(0,0,w,h);c.globalAlpha=1;
  // Fine grain keeps the backdrop quieter than the sharp model edges.
  for(let i=0;i<w*h/35;i++){c.fillStyle=i%2?'#ffffff12':'#2235480a';c.fillRect(w*rand(),h*rand(),1.5,1.5);}
}
function dispose(root){
  const resources=new Set();
  root.traverse(node=>{
    if(node.geometry)resources.add(node.geometry);
    for(const m of [].concat(node.material||[])){
      if(resources.has(m))continue;
      resources.add(m);
      for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
    }
    if(node.isInstancedMesh)resources.add(node);
  });
  for(const resource of resources)resource.dispose();
  root.removeFromParent();
}
function baseboard(T,bounds,gauge){
  const base=new T.Group(),w=Math.max(4.08,bounds.x+.94),l=bounds.z+1.75;
  function block(width,height,length,y,tint){
    const g=new T.BoxGeometry(width,height,length);
    const m=new T.MeshStandardMaterial({color:tint,roughness:.8});
    const mesh=new T.Mesh(g,m);
    mesh.position.y=y;mesh.receiveShadow=true;base.add(mesh);
    return mesh;
  }
  block(w-.19,.16,l-.16,-.975,0x182830);
  block(w,.48,l,-.67,0x293d40);
  block(w+.012,.046,l+.012,-.79,0xe0aa51);
  block(w-.05,.07,l-.05,-.397,0x956e4c);
  const ballast=block(w-.25,.126,l-.25,-.298,0xffffff);
  const grain=document.createElement('canvas');
  grain.width=grain.height=256;
  const ctx=grain.getContext('2d');
  ctx.fillStyle='#776e63';ctx.fillRect(0,0,256,256);
  for(let i=0;i<4000;i++){
    ctx.fillStyle=['#a89d89','#8e8170','#b4ae9e','#655f59','#58585a'][i%5];
    ctx.fillRect((i*393.2)%256,Math.sin(i*32)*128+128,4+i%5,5);
  }
  const map=new T.CanvasTexture(grain);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.encoding=T.sRGBEncoding;map.repeat.set(1,l/w);ballast.material.map=map;
  const count=Math.floor(l/.64),ties=new T.InstancedMesh(new T.BoxGeometry(gauge+1,.13,.24),
    new T.MeshStandardMaterial({color:0x908a7d}),count);
  for(let i=0;i<count;i++)ties.setMatrixAt(i,new T.Matrix4().makeTranslation(0,-.211,(i-(count-1)*.5)*.64));
  ties.receiveShadow=true;ties.castShadow=true;base.add(ties);
  // Pair of spring clips, a tie plate and bolt heads at every rail seat.
  // Hardware repeats along the board and needs only two instanced draws.
  const plates=new T.InstancedMesh(new T.BoxGeometry(.32,.019,.21),
    new T.MeshStandardMaterial({color:0x473a31}),count*2);
  const clips=new T.InstancedMesh(new T.CylinderGeometry(.035,.039,.053,6),
    new T.MeshStandardMaterial({color:0x9a7456,metalness:.34,roughness:.4}),count*4);
  let j=0;
  for(let i=0;i<count;i++)for(const d of [-1,1]){
    const x=d*(gauge+.07)/2,z=(i-(count-1)*.5)*.64;
    plates.setMatrixAt(j,new T.Matrix4().makeTranslation(x,-.136,z));
    for(const e of [0,1])clips.setMatrixAt(j*2+e,new T.Matrix4().makeTranslation(x+(e-.5)*.205,-.112,z));
    j++;
  }
  plates.receiveShadow=clips.receiveShadow=true;base.add(plates,clips);
  for(const side of [-1,1]) {
    const x=side*(gauge+.07)/2;
    block(.135,.04,l-.32,-.128,0x5d473b).position.x=x;
    block(.055,.08,l-.32,-.076,0x6e5346).position.x=x;
    const top=block(.093,.044,l-.32,-.022,0xc0c3c0);
    top.position.x=x;
    top.material.metalness=.39;top.material.roughness=.26;
  }
  return base;
}

window.modelStage=function(panel,fallback){
  const T=window.THREE,canvas=panel.querySelector('#display'),sky=panel.querySelector('#land');
  const button=id=>panel.querySelector('#'+id);
  const hint=button('hint').textContent;
  T.ColorManagement.legacyMode=false;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,160);
  const key=new T.DirectionalLight(0xfff3da,1.05);
  key.position.set(-12,21,-13);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-18,right:18,bottom:-18,top:18,near:.5,far:65});
  key.shadow.bias=-.00013;key.shadow.normalBias=.033;
  const fill=new T.HemisphereLight(0xe3f3ff,0xd4c7bd,.92);
  const rim=new T.DirectionalLight(0xf2fdff,.48);
  rim.position.set(12,6,10);
  // Grazing light brings out the window gaskets and bogies against the
  // night sky. A second, warm pool is aimed under the nose at rail level.
  const platform=new T.PointLight(0xffd7a6,0,13,1.6);
  const pool=new T.SpotLight(0xffdfad,0,6.5,.67,.88,1.38);
  scene.add(key,fill,rim,platform,pool,pool.target);
  let current=null,subject=null,epoch=0,night=false,auto=false,visible=true;
  let yaw,pitch,zoom,frame=0,last=0,drag=null,front=false;
  let backdrop='';
  const coarse=matchMedia('(pointer:coarse)');
  const origin=new T.Vector3(),size=new T.Vector3();
  function defaults(){yaw=.99;pitch=.29;zoom=1;}
  defaults();
  function draw(){
    if(subject?.token!==epoch||!canvas.clientWidth||!canvas.clientHeight)return;
    const aspect=canvas.width/canvas.height;
    const horizontal=Math.abs(Math.sin(yaw))*size.z+Math.abs(Math.cos(yaw))*size.x;
    const depth=Math.abs(Math.cos(yaw))*size.z+Math.abs(Math.sin(yaw))*size.x;
    const vertical=Math.sin(pitch)*depth+Math.cos(pitch)*size.y;
    const span=front?horizontal:Math.max(horizontal,size.z*.72);
    const height=front ? Math.min(.82,1-112/canvas.clientHeight) :
      canvas.clientHeight<360 ? .70 : .82;
    const half=Math.max(span/(.91*aspect),vertical/height)*.5/zoom;
    Object.assign(camera,{top:half,bottom:-half,left:-aspect*half,right:aspect*half});
    camera.position.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(55).add(origin);
    camera.lookAt(origin);camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function tick(t){
    frame=0;
    if(!visible||document.hidden)return;
    if(auto&&coarse.matches&&last&&t-last<32){request();return;}
    if(auto){yaw+=Math.min(50,t-(last||t))*.00039;last=t;}
    draw();
    if(auto)request();
  }
  function request(){
    if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function spin(value){
    if(value&&front)defaults();
    if(value)cab(false);
    auto=value;last=0;button('spin').setAttribute('aria-pressed',String(auto));request();
  }
  function scenery(){
    if(!current||!sky.clientWidth||!sky.clientHeight)return;
    const key=[current.line,night,sky.clientWidth,sky.clientHeight,devicePixelRatio].join('/');
    if(backdrop===key)return;
    landscape(sky,current,night);
    backdrop=key;
  }
  function resize(){
    const dpr=Math.min(window.devicePixelRatio,1.8);
    const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    scenery();
    if(canvas.width!==w||canvas.height!==h){renderer.setSize(w,h,false);request();}
  }
  function setNight(n){
    night=!!n;panel.classList.toggle('night',night);
    button('moon').setAttribute('aria-pressed',String(night));
    key.intensity=night?.42:1.05;key.color.set(night?0xbddeff:0xfff3da);
    fill.intensity=night?.46:.92;fill.color.set(night?0x8eb7ec:0xe3f3ff);
    rim.intensity=night?.72:.48;rim.color.set(night?0xf1b475:0xf2fdff);
    platform.intensity=night?.93:.12;
    pool.intensity=night?2.21:0;
    subject?.lights(night?1:0);
    scenery();
    request();
  }
  function scale(factor){
    zoom=clamp(zoom*factor,.8,2.2);
    button('plus').disabled=zoom>=2.2;button('minus').disabled=zoom<=.8;request();
  }
  function cab(on){
    front=on;
    button('cab').setAttribute('aria-pressed',String(on));
  }
  function reset(){spin(false);cab(false);defaults();scale(1);}
  function tilt(y,p){
    spin(false);
    // Allow a close look around the nose before returning to a full view.
    if(front&&Math.abs(y)>.45)cab(false);
    yaw=y;pitch=clamp(p,.04,.85);request();
  }
  button('cab').onclick=()=>{
    if(front)return reset();
    reset();cab(true);yaw=0;pitch=.056;request();
  };
  button('spin').onclick=()=>spin(!auto);
  button('home').onclick=reset;
  button('plus').onclick=()=>scale(1.2);
  button('minus').onclick=()=>scale(1/1.2);
  button('moon').onclick=()=>setNight(!night);
  canvas.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return;
    spin(false);canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,pitch};
  };
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    tilt(drag.yaw+(e.clientX-drag.x)*5/canvas.clientWidth,drag.pitch+(e.clientY-drag.y)*.005);
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onkeydown=e=>{
    const actions={ArrowLeft:()=>tilt(yaw-.16,pitch),ArrowRight:()=>tilt(yaw+.16,pitch),
      ArrowUp:()=>tilt(yaw,pitch+.09),ArrowDown:()=>tilt(yaw,pitch-.09),
      '+':()=>scale(1.2),'=':()=>scale(1.2),'-':()=>scale(1/1.2),Home:reset};
    if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();}
  };
  document.addEventListener('visibilitychange',()=>{last=0;request();});
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
    if(visible===entry.isIntersecting)return;
    visible=entry.isIntersecting;last=0;request();
  }).observe(panel);
  new ResizeObserver(resize).observe(panel);
  function reveal(){
    if(subject?.token!==epoch)return;
    if(renderer.getContext().isContextLost())return fallback?.();
    // The static fallback hides the canvas. Show it before measuring it.
    panel.classList.remove('still');
    button('hint').textContent=hint;
    renderer.shadowMap.needsUpdate=true;
    resize();
    // A newly selected model is drawn synchronously. Cancel any redraw
    // requested by the camera, illumination or sizing pass for this same frame.
    cancelAnimationFrame(frame);frame=0;draw();
    panel.classList.add('ready');panel.setAttribute('aria-busy','false');
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();spin(false);fallback?.();
  });
  canvas.addEventListener('webglcontextrestored',reveal);
  return {
    async show(row){
      const token=++epoch;
      current=row;reset();
      const built=await window.buildModelCar(row);
      if(token!==epoch){dispose(built.car);return;}
      if(subject)dispose(subject.group);
      const group=new T.Group();
      group.add(built.car);
      const bounds=new T.Box3().setFromObject(built.car,true);
      group.add(baseboard(T,bounds.getSize(size),row.gauge));
      platform.position.set(-4.8,3.2,bounds.min.z+3.8);
      pool.position.set(0,2.18,bounds.min.z-.11);
      pool.target.position.set(0,0,bounds.min.z-.56);
      bounds.setFromObject(group,true);bounds.getCenter(origin);bounds.getSize(size);
      subject={...built,group,token};scene.add(group);
      setNight(night);reveal();
    },
  };
};
})();
