/* One WebGL context, one vehicle. The static side of the diorama is printed
   on a separate canvas so rotating the display does not redraw the scenery. */
'use strict';
(() => {
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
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
function baseboard(T,bounds,row){
  const {gauge}=row;
  const base=new T.Group(),w=Math.max(4.08,bounds.x+.94),l=bounds.z+2.31;
  function block(width,height,length,y,tint){
    const g=new T.BoxGeometry(width,height,length);
    const m=new T.MeshStandardMaterial({color:tint,roughness:.8});
    const mesh=new T.Mesh(g,m);
    mesh.position.y=y;mesh.receiveShadow=true;base.add(mesh);
    return mesh;
  }
  block(w-.13,.095,l-.1,-1.008,0x171e2a);
  block(w,.322,l,-.808,0x243341);
  block(w+.012,.032,l+.012,-.956,0xdba454);
  block(w-.02,.052,l-.04,-.631,0x79523b);
  const ballast=block(w-.08,.37,l-.12,-.42,0xffffff);
  const p=ballast.geometry.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setX(i,p.getX(i)*.764);
  ballast.geometry.computeVertexNormals();
  const grain=document.createElement('canvas');
  grain.width=grain.height=512;
  const ctx=grain.getContext('2d');
  let seed=38;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.fillStyle='#494547';ctx.fillRect(0,0,512,512);
  for(let i=0;i<17700;i++){
    const x=rand()*512,y=rand()*512,r=1.3+rand()*4.8,v=69+rand()*114;
    ctx.fillStyle='rgb('+v+','+(v*.974)+','+(v*.963)+')';
    ctx.strokeStyle='#28282a9a';ctx.lineWidth=.75;ctx.beginPath();
    for(let j=0;j<5;j++){
      const a=j*1.2566+rand()*.7;
      ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
    }
    ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff5d743';ctx.fillRect(x-r*.53,y-r*.61,r*.97,1.21);
  }
  // UV density stays constant on the narrow bevels as well as the top.
  const uv=ballast.geometry.attributes.uv;
  for(let i=0;i<p.count;i++){
    const face=Math.floor(i/4);
    const v=face<2?p.getZ(i):p.getX(i);
    uv.setXY(i,v/w,(face===2||face===3?p.getZ(i):p.getY(i)*1.91)/w);
  }
  const map=new T.CanvasTexture(grain);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.encoding=T.sRGBEncoding;map.anisotropy=8;
  Object.assign(ballast.material,{map,bumpMap:map,bumpScale:.031,roughness:.96});
  const chips=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.96}),2100);
  const chip=new T.Object3D(),col=new T.Color();
  for(let i=0;i<chips.count;i++){
    const x=(rand()<.5?-1:1)*(.83+rand()*(w*.5-.91)),f=Math.max(0,(Math.abs(x)-.382*(w-.08))/.118/(w-.08));
    chip.position.set(x,-.244-f*.37,(rand()-.5)*(l-.24));
    chip.scale.set(.022+.047*rand(),.019+.026*rand(),.025+.053*rand());
    chip.rotation.set(rand()*3,rand()*3,rand()*3);
    chip.updateMatrix();chips.setMatrixAt(i,chip.matrix);
    chips.setColorAt(i,col.setScalar(.065+rand()*.37));
  }
  chips.receiveShadow=true;base.add(chips);
  const count=Math.floor(l/.64);
  const sleeper=new T.BoxGeometry(gauge+1.19,.13,.24,8,1,1);
  const corners=sleeper.attributes.position;
  for(let i=0;i<corners.count;i++){
    const x=Math.abs(corners.getX(i));
    if(corners.getY(i)>0){
      corners.setZ(i,corners.getZ(i)*.85);
      if(x<.49)corners.setY(i,.033);
    }
  }
  sleeper.computeVertexNormals();
  const ties=new T.InstancedMesh(sleeper,new T.MeshStandardMaterial({color:0xb3aea4,roughness:.9}),count);
  for(let i=0;i<count;i++){
    ties.setMatrixAt(i,new T.Matrix4().makeTranslation(0,-.211,(i-(count-1)*.5)*.64));
    ties.setColorAt(i,col.setScalar(.72+.27*rand()));
  }
  ties.receiveShadow=true;ties.castShadow=true;base.add(ties);
  // Pair of spring clips, a tie plate and bolt heads at every rail seat.
  // Hardware repeats along the board and needs only two instanced draws.
  const plates=new T.InstancedMesh(new T.BoxGeometry(.32,.019,.21),
    new T.MeshStandardMaterial({color:0x473a31}),count*2);
  const clips=new T.InstancedMesh(new T.CylinderGeometry(.035,.039,.053,6),
    new T.MeshStandardMaterial({color:0x9a7456,metalness:.34,roughness:.4}),count*4);
  const shoes=new T.InstancedMesh(new T.BoxGeometry(.091,.016,.101),
    new T.MeshStandardMaterial({color:0x392c27,roughness:.55}),count*4);
  let j=0;
  for(let i=0;i<count;i++)for(const d of [-1,1]){
    const x=d*(gauge+.07)/2,z=(i-(count-1)*.5)*.64;
    plates.setMatrixAt(j,new T.Matrix4().makeTranslation(x,-.136,z));
    for(const e of [0,1]){
      const edge=x+(e-.5)*.224;
      shoes.setMatrixAt(j*2+e,new T.Matrix4().makeTranslation(edge,-.119,z));
      clips.setMatrixAt(j*2+e,new T.Matrix4().makeTranslation(edge,-.102,z));
    }
    j++;
  }
  plates.receiveShadow=clips.receiveShadow=shoes.receiveShadow=true;base.add(plates,clips,shoes);
  for(const side of [-1,1]) {
    const x=side*(gauge+.07)/2;
    block(.135,.04,l-.32,-.128,0x5d473b).position.x=x;
    block(.055,.08,l-.32,-.076,0x6e5346).position.x=x;
    const top=block(.093,.044,l-.32,-.022,0xe6e5dd);
    top.position.x=x;
    top.material.metalness=.39;top.material.roughness=.26;
  }
  return base;
}

function axleShade(T,size){
  const contact=new T.Mesh(new T.PlaneGeometry(size.x*1.24,size.z+.45),new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        float end=1.-smoothstep(.86,1.,abs(p.y));
        float side=1.-smoothstep(.44,1.,abs(p.x));
        float axle=1.-smoothstep(0.,.25,abs(abs(p.y)-.69));
        gl_FragColor=vec4(.018,.025,.039,(.58+.23*axle)*end*side);
      }`
  }));
  contact.rotation.x=-Math.PI/2;contact.position.y=.006;
  return contact;
}
// The reflected camera sees the actual underside of the miniature. Use
// roughness mip levels and a contact term on the lacquer, not a second car.
function tabletop(T){
  const target=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const uniforms={image:{value:target.texture},extent:{value:new T.Vector2()},strength:{value:.25}};
  const surface=new T.Mesh(new T.PlaneGeometry(240,240),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      varying vec2 floorPoint;
      varying vec4 screen;
      void main(){
        floorPoint=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        screen=gl_Position;
      }`,
    fragmentShader:`
      varying vec2 floorPoint;
      varying vec4 screen;
      uniform vec2 extent;
      uniform sampler2D image;
      uniform float strength;
      void main(){
        vec2 delta=max(abs(floorPoint)-extent,vec2(0.));
        float gap=length(delta);
        float ao=.42*exp(-gap*3.7)+.21*exp(-gap*.91);
        vec2 st=screen.xy/screen.w*.5+.5;
        vec4 mirror=texture2D(image,vec2(st.x,1.-st.y),.7+min(2.6,gap*.22));
        float a=strength*exp(-gap*.22)*mirror.a;
        float alpha=ao+a*(1.-ao);
        vec3 tint=mirror.rgb/max(.015,mirror.a);
        gl_FragColor=vec4((vec3(.012,.019,.034)*ao+tint*a*(1.-ao))/max(.001,alpha),alpha);
        #include <encodings_fragment>
      }`
  }));
  surface.rotation.x=-Math.PI/2;
  surface.position.y=-1.057;surface.renderOrder=-3;
  const flat=new T.OrthographicCamera(),close=new T.PerspectiveCamera(),aim=new T.Vector3();
  return {surface,target,render(renderer,scene,camera,origin,size,light){
    uniforms.extent.value.set(size.x/2-.095,size.z/2-.07);
    uniforms.strength.value=light==='softbox'?.13:.32;
    const c=renderer.domElement;
    target.setSize(Math.ceil(c.width*.55),Math.ceil(c.height*.55));
    const virtual=camera.isPerspectiveCamera?close:flat;
    virtual.copy(camera);
    if(camera.isPerspectiveCamera)virtual.projectionMatrix.elements[9]*=-1;
    virtual.position.y=2*surface.position.y-camera.position.y;
    aim.copy(origin);aim.y=2*surface.position.y-origin.y;virtual.lookAt(aim);
    surface.visible=false;
    renderer.setRenderTarget(target);renderer.render(scene,virtual);renderer.setRenderTarget(null);
    surface.visible=true;
  }};
}

// Render HD scenery on a fine pixel grid. A shallow focus falloff only
// softens the foreground. Cab details remain legible at close range.
function dioramaPlate(T){
  const target=new T.WebGLRenderTarget(1,1,{magFilter:T.NearestFilter,minFilter:T.NearestFilter});
  const uniforms={plate:{value:target.texture},stepUV:{value:new T.Vector2()}};
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D plate;
      uniform vec2 stepUV;
      void main(){
        vec4 p=texture2D(plate,st);
        if(st.y<.23){
          float blur=1.-smoothstep(.02,.23,st.y);
          vec2 d=stepUV*(1.+1.7*blur);
          vec4 edges=texture2D(plate,st+d)+texture2D(plate,st-d)+
            texture2D(plate,st+vec2(d.x,-d.y))+texture2D(plate,st+vec2(-d.x,d.y));
          p=mix(p,edges*.25,blur*.74);
        }
        vec3 ink=mix(vec3(dot(p.rgb,vec3(.26,.65,.09))),p.rgb,1.12);
        vec4 paint=LinearTosRGB(vec4(clamp(ink,0.,1.),p.a));
        paint.rgb=floor(paint.rgb*42.+.5)/42.;
        gl_FragColor=paint;
      }`
  }));
  const scene=new T.Scene(),camera=new T.Camera();quad.frustumCulled=false;scene.add(quad);
  return {target,render(renderer,world,eye){
    const c=renderer.domElement,r=Math.min(1,Math.max(660,c.clientWidth*.84)/c.width);
    target.setSize(Math.round(c.width*r),Math.round(c.height*r));
    target.samples=renderer.capabilities.isWebGL2?4:0;
    uniforms.stepUV.value.set(1/target.width,1/target.height);
    renderer.setRenderTarget(target);renderer.render(world,eye);renderer.setRenderTarget(null);
    renderer.render(scene,camera);
  }};
}

function lightTent(T,renderer){
  // An equirectangular studio with long diffuse ceiling boxes. Polished
  // wheel rims and glazing pick up the strips as the viewing angle changes.
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const g=c.getContext('2d'),gradient=g.createLinearGradient(0,0,0,256);
  for(const [p,s] of [[0,'#bed8f2'],[.41,'#70889f'],[.49,'#b0afab'],[.53,'#323746'],[1,'#79818a']])gradient.addColorStop(p,s);
  g.fillStyle=gradient;g.fillRect(0,0,512,256);
  for(const x of [12,143,275,395]){
    g.fillStyle='#f8f7f5';g.fillRect(x,41,79,27);g.fillRect(x+6,81,8,33);
    g.fillStyle='#18283f';g.fillRect(x+12,112,70,9);
  }
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
  const gen=new T.PMREMGenerator(renderer);
  const env=gen.fromEquirectangular(map);
  gen.dispose();map.dispose();
  return env;
}

window.modelStage=function(panel,fallback,{poster=false}={}){
  const T=window.THREE,button=id=>panel.querySelector('#'+id),canvas=button('display');
  const hint=button('hint').textContent;
  const t=(zh,en,ja)=>document.documentElement.lang==='en'?en:document.documentElement.lang==='ja'?ja:zh;
  T.ColorManagement.legacyMode=false;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,190);
  const perspective=new T.PerspectiveCamera(17,1,2,220);
  const floor=tabletop(T),plate=dioramaPlate(T);
  const scenery=window.modelScenery(panel);
  let environment=lightTent(T,renderer);scene.environment=environment.texture;
  const key=new T.DirectionalLight(0xfff3da,1.05);
  key.position.set(-12,23,-13);
  key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-17,right:17,bottom:-15,top:15,near:.5,far:68});
  key.shadow.bias=-.00009;key.shadow.normalBias=.021;
  const fill=new T.HemisphereLight(0xe3f3ff,0xd4c7bd,.92);
  const rim=new T.DirectionalLight(0xf2fdff,.48);rim.position.set(12,6,10);
  const platform=new T.PointLight(0xffd7a6,0,13,1.6);
  const pool=new T.SpotLight(0xffdfad,0,10,.62,.88,1.38);
  scene.add(key,fill,rim,platform,pool,pool.target,floor.surface);
  const reduced=matchMedia('(prefers-reduced-motion:reduce)'),coarse=matchMedia('(pointer:coarse)');
  const origin=new T.Vector3(),size=new T.Vector3(),axis=new T.Vector3();
  let subject,bridge,makeBridge,epoch=0,lightEpoch=0,hd=false,light='softbox',power;
  let yaw,pitch,zoom,view,auto=false,drag=null,travel=0,elapsed=0;
  let frame=0,last=0,dirty=false,visible=true,lost=false;

  function draw(){
    if(!subject||lost||!canvas.clientWidth||!canvas.clientHeight)return;
    dirty=false;
    const aspect=canvas.width/canvas.height;
    const front=view==='cab';
    // Orbit the nose, independently of the length of the trailing saloon.
    // A longer working distance keeps the roof and the chin in proportion.
    const longNose=['t700','n700s','n700st'].includes(subject.row.key);
    const length=front?(longNose?6.9:4.1):size.z,width=front?3.68:size.x;
    const horizontal=Math.abs(Math.sin(yaw))*length+Math.abs(Math.cos(yaw))*width;
    const depth=Math.abs(Math.cos(yaw))*length+Math.abs(Math.sin(yaw))*width;
    const vertical=Math.sin(pitch)*depth+Math.cos(pitch)*(front?4.75:size.y);
    const span=front?horizontal:Math.max(horizontal,size.z*.69);
    const height=front?Math.min(.79,Math.max(.46,1-132/canvas.clientHeight)):
      canvas.clientHeight<360?.67:.81;
    const half=Math.max(span/((hd?.805:.915)*aspect),vertical/height)*.5/zoom;
    axis.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
    if(hd||front){
      perspective.fov=front?24:17;
      const range=half*zoom/Math.tan(perspective.fov*Math.PI/360)+(front?1.6:0);
      const shift=front?subject.nose+length*.41:-Math.cos(yaw)*size.z*size.z/(5*range);
      perspective.aspect=aspect;perspective.zoom=zoom;
      // The multisampled bridge buffer can have 16-bit depth. Keep the
      // near plane close to the model to separate the glazing from paint.
      perspective.near=Math.max(.7,range-depth*.54-(hd?10:4));
      perspective.far=range+115;
      focus.set(0,front?(longNose?1.64:1.91):size.y*.46,shift);
      perspective.position.copy(axis).multiplyScalar(range).add(focus);
      perspective.lookAt(focus);perspective.updateProjectionMatrix();
      perspective.projectionMatrix.elements[8]=-pan.x;
      perspective.projectionMatrix.elements[9]=-pan.y;
      if(hd){
        bridge.move(travel);
        scenery.move(yaw,pitch,travel);
        if(subject.steam){
          const u=subject.steam.material.uniforms;
          u.clock.value=travel/5.8;
          u.level.value=light==='moon'?.64:light==='dusk'?.87:1;
        }
        plate.render(renderer,scene,perspective);
      }else{
        if(!poster)floor.render(renderer,scene,perspective,focus,size,light);
        renderer.render(scene,perspective);
      }
    }else{
      Object.assign(camera,{top:half,bottom:-half,left:-aspect*half,right:aspect*half});
      focus.copy(origin);
      focus.x+=half*aspect*pan.x*Math.cos(yaw)-half*pan.y*Math.sin(pitch)*Math.sin(yaw);
      focus.y-=half*pan.y*Math.cos(pitch);
      focus.z-=half*aspect*pan.x*Math.sin(yaw)+half*pan.y*Math.sin(pitch)*Math.cos(yaw);
      camera.position.copy(axis).multiplyScalar(55).add(focus);
      camera.lookAt(focus);camera.updateProjectionMatrix();
      if(!poster)floor.render(renderer,scene,camera,focus,size,light);
      renderer.render(scene,camera);
    }
    if(!poster)scenery.focus();
  }
  function tick(now){
    frame=0;
    if(!visible||document.hidden||lost||subject?.token!==epoch)return;
    const dt=last?now-last:0;
    const moving=!reduced.matches&&light!=='softbox'&&!poster;
    if(!dirty&&last&&dt<(auto?(coarse.matches?32:15):40)){schedule();return;}
    const sec=Math.min(.075,dt*.001);last=now;
    if(auto){
      if(hd){travel+=sec*5.8;renderer.shadowMap.needsUpdate=true;}
      else yaw+=sec*.39;
      dirty=true;
    }
    if(moving)elapsed+=sec;
    if(dirty)draw();
    scenery.effects(elapsed);
    if(auto||moving)schedule();else last=0;
  }
  function schedule(){
    if(!frame&&!lost&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function request(){dirty=true;schedule();}
  function sizeTo(w,h){
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    scenery.size(w,h);
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=poster?1:Math.min(Math.max(1.4,devicePixelRatio),2.5,Math.sqrt(5100000/(w*h)));
    sizeTo(Math.round(w*dpr),Math.round(h*dpr));request();
  }
  function lights({head,inside}){
    power={head,inside};
    const intensity=light==='moon'?1:light==='dusk'?.69:0;
    pool.intensity=head?3.75+5.8*intensity:0;
    subject?.lights(intensity,head,inside);
    request();
  }
  function illuminate(value,powerState){
    light=value;
    const night=light==='moon',dusk=light==='dusk',studio=light==='softbox';
    key.intensity=night?.36:dusk?.69:studio?.61:.81;
    key.color.set(night?0x9abfff:dusk?0xffc28a:studio?0xfff9f1:0xffebc9);
    fill.intensity=night?.34:dusk?.45:studio?.52:.61;
    fill.color.set(night?0x709ee6:dusk?0xe0d4fe:0xe3f3ff);
    rim.intensity=night?.66:dusk?.83:studio?.35:.41;
    rim.color.set(night?0xb5dfff:dusk?0xff9362:0xf8fbff);
    platform.intensity=night?1.12:dusk?.83:.14;
    scene.environment=night?null:environment.texture;
    if(hd){
      if(bridge)dispose(bridge.root);
      bridge=makeBridge(T,subject.row,value);scene.add(bridge.root);
    }
    renderer.shadowMap.needsUpdate=true;
    lights(powerState);
  }
  function spin(value){
    auto=value;last=0;
    const btn=button('spin');
    const label=hd?(auto?t('停車','Stop','停車'):t('行駛','Run','走行')):t('自動旋轉','Auto rotate','自動回転');
    btn.setAttribute('aria-pressed',String(auto));
    btn.title=label;btn.setAttribute('aria-label',label);btn.querySelector('span').textContent=label;
    request();
  }
  const pan=new T.Vector2(),focus=new T.Vector3();
  const touches=new Map();
  function panTo(x,y){
    const limit=Math.max(0,zoom-1);
    pan.set(clamp(x,-limit,limit),clamp(y,-limit,limit));request();
  }
  function scale(factor,x=0,y=0){
    const before=zoom;
    zoom=clamp(zoom*factor,.8,3.2);
    panTo(x+(pan.x-x)*zoom/before,y+(pan.y-y)*zoom/before);
    canvas.classList.toggle('magnified',zoom>1);
    button('hint').textContent=zoom>1?t('拖曳移動近景','Drag to pan','ドラッグで移動'):
      hd?t('拖曳變換視角','Drag to look around','ドラッグで視点移動'):hint;
    button('plus').disabled=zoom>=3.2;button('minus').disabled=zoom<=.8;
  }
  function preset(id){
    view=id;
    for(const key of ['cab','side'])button(key).setAttribute('aria-pressed',String(id===key));
  }
  function reset(id=''){
    spin(false);preset(id);zoom=1;travel=0;
    yaw=id==='cab'?0:id==='side'?Math.PI/2:hd?1.014:1.036;
    pitch=id==='cab'?.105:id==='side'?.065:hd?.235:.339;
    if(hd)renderer.shadowMap.needsUpdate=true;
    scale(1);
  }
  function tilt(y,p){
    spin(false);
    if(view==='side')preset('');
    yaw=view==='cab'?clamp(y,-1.58,1.58):hd?clamp(y,.56,2.55):y;
    pitch=clamp(p,.026,hd?.57:.88);request();
  }
  for(const id of ['cab','side'])button(id).onclick=()=>reset(view===id?'':id);
  button('spin').onclick=()=>{
    if(!auto&&!hd&&view)reset();
    spin(!auto);
  };
  button('home').onclick=()=>reset();
  button('plus').onclick=()=>scale(1.25);
  button('minus').onclick=()=>scale(.8);
  function pinch(){
    const [a,b]=touches.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  function zoomAt(factor,x,y){
    const rect=canvas.getBoundingClientRect();
    scale(factor,(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height);
  }
  canvas.onpointerdown=e=>{
    if(e.button||touches.size>=2)return;
    spin(false);canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,e);
    drag={x:e.clientX,y:e.clientY,yaw,pitch,px:pan.x,py:pan.y};
  };
  canvas.onpointermove=e=>{
    if(!drag||!touches.has(e.pointerId))return;
    if(touches.size===2){
      const old=pinch();
      touches.set(e.pointerId,e);
      const [a,b]=touches.values();
      if(old>2)zoomAt(pinch()/old,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
      return;
    }
    touches.set(e.pointerId,e);
    const dx=(e.clientX-drag.x)/canvas.clientWidth,dy=e.clientY-drag.y;
    if(zoom>1)panTo(drag.px+dx*2,drag.py-dy*2/canvas.clientHeight);
    else tilt(drag.yaw+dx*(hd?2.6:5),drag.pitch+dy*.005);
  };
  canvas.onlostpointercapture=e=>{touches.delete(e.pointerId);drag=null;};
  canvas.ondblclick=e=>zoomAt(zoom>1?1/zoom:2.2,e.clientX,e.clientY);
  canvas.onwheel=e=>{
    if(document.activeElement!==canvas||e.ctrlKey||e.metaKey)return;
    e.preventDefault();zoomAt(Math.exp(-clamp(e.deltaY,-160,160)*.002),e.clientX,e.clientY);
  };
  canvas.onkeydown=e=>{
    const actions={ArrowLeft:()=>tilt(yaw-.16,pitch),ArrowRight:()=>tilt(yaw+.16,pitch),
      ArrowUp:()=>tilt(yaw,pitch+.09),ArrowDown:()=>tilt(yaw,pitch-.09),
      '+':()=>scale(1.25),'=':()=>scale(1.25),'-':()=>scale(.8),Home:()=>reset()};
    if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();}
  };
  document.addEventListener('visibilitychange',()=>{last=0;request();});
  reduced.addEventListener('change',request);
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
    if(visible===entry.isIntersecting)return;
    visible=entry.isIntersecting;last=0;request();
  }).observe(panel);
  new ResizeObserver(resize).observe(panel);
  function reveal(){
    if(subject?.token!==epoch)return;
    if(lost||renderer.getContext().isContextLost())return fallback?.();
    panel.classList.remove('still');
    scale(1);
    renderer.shadowMap.needsUpdate=true;
    resize();cancelAnimationFrame(frame);frame=0;last=0;
    draw();scenery.effects(elapsed);
    panel.classList.add('ready');panel.setAttribute('aria-busy','false');
    if(!poster&&!reduced.matches&&light!=='softbox')schedule();
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;spin(false);fallback?.();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;environment.dispose();environment=lightTent(T,renderer);
    scene.environment=light==='moon'?null:environment.texture;reveal();
  });
  return {
    async show(row,{hd:outdoor=false,light:value='softbox',head=false,inside=false}={}){
      const token=++epoch;
      ++lightEpoch;
      spin(false);drag=null;touches.clear();
      const build=outdoor?import('./model-diorama.js?v=2026123016'):null;
      const [module]=await Promise.all([build,scenery.change(row,outdoor,value)]);
      if(token!==epoch)return;
      const reuse=subject?.row===row;
      const built=reuse?subject:await window.buildModelCar(row);
      if(token!==epoch){if(!reuse)dispose(built.car);return;}
      if(bridge){dispose(bridge.root);bridge=null;}
      if(subject){
        if(reuse)subject.car.removeFromParent();
        dispose(subject.group);
      }
      hd=outdoor;makeBridge=module?.viaduct;
      const group=new T.Group();group.add(built.car);
      const bounds=new T.Box3().setFromObject(built.car,true);bounds.getSize(size);
      const nose=bounds.min.z;
      const shade=axleShade(T,size);
      if(!hd)group.add(baseboard(T,size,row));
      floor.surface.visible=!hd&&!poster;
      (hd?floor:plate).target.setSize(1,1);
      platform.position.set(-4.8,3.2,bounds.min.z+3.8);
      pool.position.set(0,2.12,bounds.min.z-.12);
      pool.target.position.set(0,0,bounds.min.z-(hd?3.2:1.08));
      bounds.setFromObject(group,true);bounds.getCenter(origin);bounds.getSize(size);
      group.add(shade);
      // Keep exhaust out of the framing bounds and the reusable model.
      // The 3D display case holds a stationary miniature.
      let steam;
      const lead=built.car.children[0];
      if(hd&&lead.userData.stack){
        steam=trainSteam(T,lead);
        steam.position.add(lead.position);
        steam.material.uniforms.speed.value=5.8;
        group.add(steam);
      }
      subject={car:built.car,lights:built.lights,group,token,row,nose,steam};scene.add(group);
      reset();illuminate(value,{head,inside});reveal();
    },
    lights,
    async illuminate(value,powerState){
      const id=++lightEpoch;
      power=powerState;
      await scenery.change(subject.row,hd,value);
      if(id!==lightEpoch)return;
      illuminate(value,power);
      draw();scenery.effects(elapsed);
    },
    async photo(){
      const w=canvas.width,h=canvas.height;
      const ratio=clamp(2400/Math.max(w,h),1,4);
      const dest=document.createElement('canvas');
      dest.width=Math.round(w*ratio);dest.height=Math.round(h*ratio);
      const c=dest.getContext('2d');
      try{
        sizeTo(dest.width,dest.height);draw();scenery.effects(elapsed);
        for(const id of ['land','weather','display','optics']){
          if(id==='optics')c.globalCompositeOperation='screen';
          c.drawImage(button(id),0,0);
        }
      }finally{sizeTo(w,h);draw();scenery.effects(elapsed);}
      return new Promise((resolve,reject)=>dest.toBlob(b=>b?resolve(b):reject(new Error('PNG'))));
    }
  };
};
})();
