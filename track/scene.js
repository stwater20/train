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
  const same = (a,b) => a && b && a[0] === b[0] && a[1] === b[1];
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
    document.body.dataset.theme=l.theme;
    if(!renderer && !fallback) make();
    if(renderer) try {
      scene=new T.Scene();
      camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
      const center=new T.Vector3((cols-1)/2,0,(rows-1)/2);
      camera.position.copy(center).add(new T.Vector3(6.4,33,20));
      camera.lookAt(center);camera.updateMatrixWorld();
      const dusk=l.theme==='dusk';
      scene.add(new T.HemisphereLight(dusk?0xc6d3fc:0xfff9ed,0xc6b5b1,dusk?.68:.79));
      sun=new T.DirectionalLight(dusk?0xffbc84:0xffeed5,dusk?1:1.11);
      sun.position.copy(center).add(new T.Vector3(-5,dusk?5:10,4));
      sun.target.position.copy(center);
      sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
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
    const dpr=Math.min(devicePixelRatio||1.0,2,Math.sqrt(1750000/(w*h)));
    const dx=cols/2-.5,dz=rows/2-.5;
    const {k,x:tx,y:ty}=window.boardZoom?.read(w,h)||{k:1,x:0,y:0};
    if(renderer) {
      const canvas=renderer.domElement;
      if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr))
        renderer.setDrawingBufferSize(w,h,dpr);
      size=k*Math.min(w/(cols*.952+rows*.305+.42), h/((rows*.952+cols*.305)*.844+1.38));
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
      rail.update(state,elapsed);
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
  window.BoardScene={set,point,track,coords,render,resize,get flat(){return !!fallback;}};
})();
