// Orthographic miniature board. The projected cell basis is shared by pointer
// input, labels and hints, including the overhead map used without WebGL.
(() => {
  'use strict';
  const box = document.getElementById('scene'), markers = document.getElementById('markers');
  const T = window.THREE;
  let renderer, scene, camera, sun, rail, landscape, level, cols, rows, size, project, inverse;
  let state, elapsed = 0, hint = null, current, fallback, path;
  let redrawShadow = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const tier=()=>window.railFX?.level??1;
  const shadowResolution=()=>tier()===0?512:tier()===2&&box.clientWidth>=760?1536:1024;
  const same = (a,b) => a && b && a[0] === b[0] && a[1] === b[1];
  // Distant ridges deliberately omit roads: the island is the only place
  // where players should try to build. Paint once, not in the WebGL loop.
  const sky=document.createElement('canvas');
  sky.id='skyline';sky.setAttribute('aria-hidden','true');
  document.body.append(sky);
  function panorama(theme){
    const h=480,w=Math.max(300,Math.min(1500,Math.round(h*sky.clientWidth/(sky.clientHeight||h))));
    if(sky.dataset.season===theme&&sky.width===w)return;
    sky.dataset.season=theme;
    const dusk=theme==='dusk',coast=theme==='coast',autumn=theme==='autumn';
    let seed=192;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    sky.width=w;sky.height=h;
    const g=sky.getContext('2d');
    const palette=dusk?['#263161','#ae789b','#ffc384','#987494','#596089','#32486c','#273452']:
      autumn?['#a4c8d8','#f7d6b3','#ffe4af','#dbad82','#b28573','#7e675e','#4b5048']:
      coast?['#75bedb','#bfe7eb','#fff5cd','#80bdbe','#569eaa','#358394','#1a6076']:
      ['#93cada','#dae9d1','#fff0c3','#96c3b1','#78aa97','#558779','#366554'];
    function rect(c,x,y,a,b){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b))}
    const gradient=g.createLinearGradient(0,0,0,h);
    for(const [i,p] of [0,.28,.49,.75,1].entries())gradient.addColorStop(p,palette[i]);
    rect(gradient,0,0,w,h);
    if(dusk)for(let i=0;i<195;i++)rect('#fff9d483',rand()*w,rand()*h*.33,1,1);
    const cx=w*.185,cy=h*.24;
    const light=g.createRadialGradient(cx,cy,0,cx,cy,135);
    light.addColorStop(0,'#fffad5fa');light.addColorStop(.27,'#fff9bc63');light.addColorStop(1,'#ffeb9a00');
    rect(light,0,0,w,h);
    g.fillStyle='#ffffde';g.beginPath();g.arc(cx,cy,dusk?15:22,0,2*Math.PI);g.fill();
    for(let i=0;i<27;i++){
      const x=rand()*w,y=36+rand()*130;
      for(let j=0;j<9;j++){
        const dx=rand()*96,dy=12*Math.sin(dx*.033)*rand();
        rect(dusk?'#ffb0aa1c':'#fffbed2b',x+dx,y-dy,16+rand()*24,2+rand()*6);
      }
    }
    for(let k=0;k<4;k++){
      for(let x=0;x<w;x++){
        const f=x/w;
        const peak=.06*Math.cos(f*13+k*2)+.025*Math.sin(f*37+2*k)+.012*Math.sin(f*87);
        const y=h*(.37+k*.111+peak+.08*Math.sin(f*3.14))+rand()*3;
        rect(palette[k+3],x,y,1,h);
        if(k>1){
          const r=rand()*(k===2?8:17);
          for(let j=0;j<r;j++)rect(palette[k+3],x-j*.18,y-r+j,1+j*.36,1);
        }
      }
    }
    if(coast){
      const water=g.createLinearGradient(0,275,0,h);
      water.addColorStop(0,'#a1dce0');water.addColorStop(1,'#11778c');
      rect(water,0,275,w,h-275);
      for(let i=0;i<850;i++)rect('#d2fdff55',rand()*w,275+rand()*200,rand()*16,1);
      for(let i=0;i<126;i++)rect('#fff4c5af',cx-36+rand()*70,275+rand()*150,rand()*19,1);
    }
    // A hillside village sits on terraces. Crop strips and the silhouettes
    // of distant conifers keep the buildings rooted in each season.
    if(!coast&&tier()){
      for(let i=0;i<6;i++){
        const contour=x=>h*(.735+i*.048+.017*Math.cos(x*.031+i*.4)+.009*Math.sin(x*.047));
        const bank=g.createLinearGradient(0,h*(.70+i*.048),0,h*(.815+i*.048));
        bank.addColorStop(0,dusk?'#b2bdd12c':autumn?'#ffca714a':'#d3e99d55');
        bank.addColorStop(1,'#17234142');
        for(let x=0;x<w;x++)rect(bank,x,contour(x),1,h*.063);
      }
    }
    for(let i=0;i<51;i++){
      const x=rand()*w,y=h*(.75+rand()*.075);
      if(coast)continue;
      const r=5+rand()*12;
      if(tier()){
        rect('#101c3255',x-r*.27,y+r*.4,r*1.4,r*.21);
        for(let n=0;n<5;n++){
          const px=x-(n+1)*3,py=y+r*.54;
          const height=r*(.62+.83*((n+i)%7)/7);
          for(let k=0;k<height;k++)rect(dusk?'#1d2b4c':autumn?'#59483f':'#294f47',px-.17*k,py-height+k,1+.34*k,1);
        }
      }
      rect(dusk?'#243048':'#554a3e',x,y,r,r*.6);
      for(let j=0;j<r*.5;j++)rect(dusk?'#733f4b':'#9d5440',x+j,y-j,r-2*j,1);
      for(let j=1;j<r-1;j+=4)rect(dusk?'#ffd482':'#ccaa72',x+j,y+2,2,2);
    }
    // Feather the centre so terrain and passable cells remain easy to read.
    const haze=g.createRadialGradient(w*.43,219,45,w*.43,219,w*.35+88);
    haze.addColorStop(0,dusk?'#776381b0':'#eff8ddde');
    haze.addColorStop(1,dusk?'#6c658300':'#f7edcf00');
    rect(haze,0,0,w,h);
  }
  function release() {
    if(!scene) return;
    const resources = new Set();
    scene.traverse(mesh => {
      if (mesh.isInstancedMesh) mesh.dispose();
      if (mesh.geometry) resources.add(mesh.geometry);
      if (mesh.material) for(const m of [mesh.material].flat()){
        resources.add(m); if(m.map)resources.add(m.map);
      }
    });
    resources.forEach(r=>r.dispose());
    sun?.shadow.dispose();
    scene=null; rail=null; landscape=null;
  }
  function flat() {
    if(fallback)return;
    release();
    if(renderer) renderer.dispose();
    renderer=null;
    const canvas = document.createElement('canvas');
    box.replaceChildren(canvas);
    fallback=canvas.getContext('2d');
    box.classList.add('flat');
    resize();
    box.dispatchEvent(new Event('flatmap'));
  }
  function make() {
    if(!T||!window.makeLand||!window.makeRail)return flat();
    try {
      T.ColorManagement.legacyMode = false;
      renderer = new T.WebGLRenderer({antialias:true,alpha:true});
      renderer.outputEncoding=T.sRGBEncoding;
      renderer.shadowMap.enabled=true;
      // Clouds of steam and water glints don't cast shadows. Keep the last
      // shadow pass while planning. Redraw it on track edits and in motion.
      renderer.shadowMap.autoUpdate=false;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      box.replaceChildren(renderer.domElement);
      renderer.domElement.addEventListener('webglcontextlost',flat,{once:true});
    }catch(e){ flat(); }
  }
  function set(l, startText, endText) {
    if(l!==level)window.boardZoom?.reset();
    release();
    level=l; rows=l.rows.length; cols=l.rows[0].length;
    state=null; path=null; hint=null; current=null;

    document.body.dataset.theme=l.theme;panorama(l.theme);
    if(!renderer && !fallback) make();
    if(renderer) try {
      scene=new T.Scene();
      camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
      const center=new T.Vector3((cols-1)/2,0,(rows-1)/2);
      const dusk=l.theme==='dusk',gold=l.theme==='autumn',coast=l.theme==='coast';
      scene.add(new T.HemisphereLight(dusk?0xc0caff:0xd6edff,dusk?0x786189:0xba9e89,dusk?.51:.68));
      // Cool skylight delineates the rear of the train during an orbit.
      const rim=new T.DirectionalLight(dusk?0xa6caff:0xbadfff,dusk?.6:.31);
      rim.position.set(3,4,-7);scene.add(rim);
      sun=new T.DirectionalLight(dusk?0xffa668:gold?0xffcc92:coast?0xfff5dc:0xffe8be,
        dusk?.96:gold?1.43:coast?1.08:1.19);
      sun.position.copy(center).add(new T.Vector3(-5,dusk?4.2:gold?5.8:coast?12:7.6,4));
      sun.target.position.copy(center);
      const shadowSize=shadowResolution();
      sun.castShadow=true;sun.shadow.mapSize.set(shadowSize,shadowSize);
      const extent=Math.max(rows,cols)*.78;
      Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.2,far:32});
      sun.shadow.normalBias=.015; sun.shadow.bias=-.00025;
      scene.add(sun,sun.target);
      const group=new T.Group();scene.add(group);
      landscape=window.makeLand(T,group,l);rail=window.makeRail(T,group,l);
    }catch(error){
      console.warn('Using the overhead map',error);
      flat();
    }
    markers.replaceChildren();
    l.rows.forEach((line,z)=>[...line].forEach((v,x)=>{
      if(!/[SF123]/.test(v)) return;
      const a=document.createElement('span');
      a.dataset.tile=v;a.dataset.x=x;a.dataset.z=z;
      a.textContent=v==='F'?endText:v==='S'?startText:v;
      if(/[123]/.test(v))a.className='passenger';
      markers.append(a);
    }));
    resize();
  }
  function resize() {
    if(!level)return;
    const w=box.clientWidth,h=box.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1.0,tier()===0?1.5:2,Math.sqrt((tier()===0?920000:1750000)/(w*h)));
    const dx=cols/2-.5,dz=rows/2-.5;
    const {k,x:tx,y:ty,yaw=0,pitch=0}=window.boardZoom?.read(w,h)||{k:1,x:0,y:0};
    if(renderer) {
      const canvas=renderer.domElement;
      if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr))
        renderer.setDrawingBufferSize(w,h,dpr);
      // The projected lengths of both board axes determine the frustum.
      // Keep a nonzero ground projection even when looking along the rails.
      const theta=Math.atan2(6.4,20)+yaw,phi=Math.atan2(33,Math.hypot(6.4,20))+pitch;
      const sx=Math.sin(theta),cz=Math.cos(theta),rise=Math.sin(phi),run=Math.cos(phi);
      const pan=Math.sin(yaw);
      sky.style.transform='translateX('+(-pan*3)+'%)';
      camera.position.set(dx+40*sx*run,40*rise,dz+40*cz*run);
      // At a true 90-degree elevation a fixed world up vector is ambiguous.
      camera.up.set(-sx*rise,run,-cz*rise);
      camera.lookAt(dx,0,dz);camera.updateMatrixWorld();
      const spanX=cols*Math.abs(cz)+rows*Math.abs(sx);
      const spanZ=rows*Math.abs(cz)+cols*Math.abs(sx);
      size=k*Math.min(w/(spanX+.42),h/(spanZ*rise+1+1.15*run));
      markers.classList.toggle('low',rise<.37);
      Object.assign(camera,{left:(-w/2-tx)/size,right:(w/2-tx)/size,top:(h/2+ty)/size,bottom:(-h/2+ty)/size});
      camera.updateProjectionMatrix();
      project=(x,z,y=0)=>{
        const p=new T.Vector3(x,y,z).project(camera);
        return [(1+p.x)*.5*w,(1-p.y)*.5*h];
      };
    }else{
      if(fallback.canvas.width!==Math.round(w*dpr))fallback.canvas.width=Math.round(w*dpr);
      if(fallback.canvas.height!==Math.round(h*dpr))fallback.canvas.height=Math.round(h*dpr);
      fallback.setTransform(dpr,0,0,dpr,0,0);
      size=k*Math.min(w/(cols+.5),h/(rows+.9));
      project=(x,z,y=0)=>[w/2+tx+(x-dx)*size,h/2+ty+(z-dz-y*.55)*size];
    }
    const [a,b]=project(0,0),[c,d]=project(1,0),[e,f]=project(0,1);
    const det=(c-a)*(f-b)-(e-a)*(d-b);
    inverse=(x,y)=>[((x-a)*(f-b)-(y-b)*(e-a))/det,((y-b)*(c-a)-(x-a)*(d-b))/det];
    markers.style.setProperty('--tile',size+'px');
    markers.classList.toggle('compact',size<38);
    const zoom=document.getElementById('magnify');
    const corner=k===1&&zoom ? [zoom.offsetLeft-12,zoom.offsetTop+zoom.offsetHeight+15] : null;
    for(const el of markers.children){
      const [x,y]=project(+el.dataset.x,+el.dataset.z,el.classList.contains('passenger') ? 1.22 : 1.25);
      el.style.left=(corner&&y<corner[1]?Math.min(x,corner[0]):x)+'px';
      el.style.top=(k===1?Math.max(19,y):y)+'px';
    }
    showGuide();draw();
  }
  function coords(ev){
    const r=box.getBoundingClientRect();
    return inverse(ev.clientX-r.left,ev.clientY-r.top);
  }
  const pin=document.createElement('div');
  pin.id='guideCell';box.parentNode.append(pin);
  function showGuide(){
    const target=hint || current;
    pin.hidden=!target;
    if(!target)return;
    const [x,y]=project(...target);
    pin.classList.toggle('hint',!!hint);
    const [a,b]=project(target[0]+1,target[1]), [c,d]=project(target[0],target[1]+1);
    pin.style.transform='matrix('+[a-x,b-y,c-x,d-y,x,y].join(',')+')';
  }
  function point(cell,asHint=false) {
    if(asHint)hint=cell;
    else current=cell;
    showGuide();
  }
  function track(p) {
    path=p;hint=null;current=null;showGuide();
    redrawShadow=true;
    rail?.track(path);
    for(const a of markers.children) {
      a.classList.toggle('selected',path.some(c=>same(c,[+a.dataset.x,+a.dataset.z])));
      a.classList.remove('picked');
    }
  }
  function map2d() {
    const g=fallback,s=size;
    g.clearRect(0,0,box.clientWidth,box.clientHeight);
    g.lineJoin=g.lineCap='round';
    level.rows.forEach((line,z)=>[...line].forEach((v,x)=>{
      const [u,w]=project(x,z);
      g.fillStyle=({'~':'#54aabd','#':'#5a8d60','H':'#d7bc8b'})[v]||'#abcb7b';
      g.fillRect(u-s*.49,w-s*.49,s*.98,s*.98);
      if('#H~'.includes(v)){
        g.textAlign='center';g.font=s*.54+'px sans-serif';g.fillStyle=v==='#'?'#23503c':v==='H'?'#854a33':'#caf0eb';
        g.fillText(({'#':'▲',H:'⌂','~':'≈'})[v],u,w+s*.18);
      }
    }));
    g.beginPath();for(const c of path)g.lineTo(...project(...c));
    g.strokeStyle='#594b40';g.lineWidth=s*.2;g.stroke();g.strokeStyle='#f0e3cb';g.lineWidth=s*.06;g.stroke();
    const i=Math.floor(state.progress),t=state.progress-i;
    const a=path[i],b=path[i+1]||a;
    g.beginPath();g.arc(...project(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),s*.21,0,2*Math.PI);
    g.fillStyle='#d74b2f';g.fill();g.strokeStyle='#fff';g.stroke();
  }
  function draw(){
    if(!state||!path)return;
    if(renderer)try{
      landscape?.(reduce.matches?0:elapsed);
      rail.update(state,elapsed,reduce.matches);
      renderer.shadowMap.needsUpdate=redrawShadow||state.phase!=='plan';
      renderer.render(scene,camera);
      redrawShadow=false;
    }catch(error){
      console.warn('Using the overhead map',error);
      flat();
    }
    else map2d();
  }
  function render(next,now) {
    const changed=!state||next.picked.length!==state.picked.length;
    if(changed)for(const el of markers.children) {
      el.classList.toggle('picked',next.picked.some(i=>same(path[i],[+el.dataset.x,+el.dataset.z])));
    }
    state=next;
    elapsed=now/1000;draw();
  }
  new ResizeObserver(resize).observe(box);
  // Leave the puzzle, camera and running train in place when a hot device
  // needs a lighter frame. Larger scenery batches change at level load.
  window.addEventListener('railfxchange',()=>{
    if(!renderer||!sun)return;
    const n=shadowResolution();
    if(sun.shadow.mapSize.x!==n){
      sun.shadow.map?.dispose();sun.shadow.map=null;
      sun.shadow.mapSize.set(n,n);redrawShadow=true;
    }
    resize();
  });
  new ResizeObserver(()=>{if(level)panorama(level.theme)}).observe(sky);
  window.BoardScene={set,point,track,coords,render,resize,get flat(){return !!fallback;}};
})();
