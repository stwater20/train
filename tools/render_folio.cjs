// node tools/render_folio.cjs http://127.0.0.1:8179 [keys...]
// Render engraved railway plates directly from our own meshes. The vintage
// cartography is a separate CSS layer and is never baked into the rolling stock.
'use strict';
const {chromium}=require('playwright');
const {join}=require('node:path');
const {mkdirSync,writeFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const [address='http://127.0.0.1:8161',...requested]=process.argv.slice(2);
const {origin,hostname}=new URL(address);
assert(['127.0.0.1','localhost'].includes(hostname));
const dir=join(__dirname,'../art/folio');
mkdirSync(dir,{recursive:true});

async function prepare(){
  const T=window.THREE, w=1440,h=720;
  const gpu=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  gpu.setSize(w,h);
  gpu.outputEncoding=T.sRGBEncoding;
  const scene=new T.Scene();
  const sun=new T.DirectionalLight(0xfff5e6,1.16);
  sun.position.set(-6,11,-6);
  const edge=new T.DirectionalLight(0xfdfaff,.66);
  edge.position.set(5,7,6);
  scene.add(sun,edge,new T.HemisphereLight(0xf9faff,0xb2a190,1.22));
  const paper=document.createElement('canvas');
  paper.width=w;paper.height=h;
  const ctx=paper.getContext('2d',{willReadFrequently:true});
  const clamp=x=>Math.max(0,Math.min(1,x));
  function smooth(x){
    x=clamp(x);
    return x*x*(3-2*x);
  }
  function track(gauge){
    const group=new T.Group(),dummy=new T.Object3D();
    const box=new T.BoxGeometry();
    const material=new T.MeshStandardMaterial({roughness:.63});
    const parts=[];
    function block(x,y,z,l,b,d,color){parts.push([x,y,z,l,b,d,color]);}
    for(const side of [-1,1]){
      const x=(gauge+.062)*side/2;
      block(x,-.025,43,.075,.05,101,0xd1cbbb);
      block(x,-.085,43,.042,.077,101,0x55483d);
      block(x,-.132,43,.138,.03,101,0x372b24);
    }
    for(let i=-12;i<155;i++){
      const z=i*.6;
      block(0,-.216,z,gauge+.99,.14,.27,i%3===0?0x62544c:0x827669);
      for(const sign of [-1,1]){
        block(sign*(gauge+.062)/2,-.154,z,.31,.065,.216,0x393634);
        block(sign*(gauge+.28)/2,-.104,z,.054,.065,.061,0x635b56);
      }
    }
    const inst=new T.InstancedMesh(box,material,parts.length);
    parts.forEach(([x,y,z,l,b,d,color],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(l,b,d);dummy.updateMatrix();
      inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,new T.Color(color));
    });
    group.add(inst);
    // Etch a tapered bed of ballast. The dark strip beneath the train
    // anchors the running gear without adding a rectangular display plinth.
    const sheet=document.createElement('canvas');
    sheet.width=512;sheet.height=2048;
    const b=sheet.getContext('2d');
    let seed=107;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    b.fillStyle='#847c70';b.fillRect(0,0,512,2048);
    for(let i=0;i<29000;i++){
      const x=random()*512,y=random()*2048;
      b.fillStyle=['#272627','#625240','#baaf93','#f7eed1','#544334'][i%5];
      b.beginPath();b.ellipse(x,y,random()*6+1,random()*3+.7,random()*3,0,7);b.fill();
    }
    const ramp=b.createLinearGradient(0,0,512,0);
    for(const [t,c] of [[0,0],[.13,.12],[.26,.95],[.75,.95],[.89,.16],[1,0]])ramp.addColorStop(t,'rgba(0,0,0,'+c+')');
    b.globalCompositeOperation='destination-in';b.fillStyle=ramp;b.fillRect(0,0,512,2048);
    const gravel=new T.CanvasTexture(sheet);
    gravel.wrapT=T.RepeatWrapping;gravel.repeat.y=5;gravel.anisotropy=4;
    const bed=new T.Mesh(new T.PlaneGeometry(5.6,112),
      new T.MeshBasicMaterial({map:gravel,transparent:true,depthWrite:false}));
    bed.rotation.x=-Math.PI/2;bed.position.set(0,-.3,47);group.add(bed);
    const shadow=new T.Mesh(new T.PlaneGeometry(3.1,96),
      new T.MeshBasicMaterial({color:0x1b100d,transparent:true,depthWrite:false,opacity:.74}));
    shadow.rotation.x=-Math.PI/2;shadow.position.set(0,-.062,48.3);group.add(shadow);
    return group;
  }
  // Broken black lines at silhouettes, a second fine pass at internal seams
  // and two diagonal screens for the shadows. The original pigment survives
  // in the painted bands and destination boards.
  function print(){
    const raw=ctx.getImageData(0,0,w,h),rgba=raw.data;
    const lum=new Float32Array(w*h);
    for(let i=0;i<lum.length;i++){
      const j=i*4;
      lum[i]=rgba[j+3]?(.27*rgba[j]+.59*rgba[j+1]+.14*rgba[j+2])/255:1;
    }
    let seed=641;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
      const i=y*w+x,j=i*4;
      if(!rgba[j+3])continue;
      const l=lum[i],tooth=rand()-.5;
      const local=(lum[i-2]+lum[i+2]+lum[i-w*2]+lum[i+w*2])/4;
      const delta=Math.max(0,l-Math.min(lum[i-2],lum[i+2],lum[i-w*2],lum[i+w*2]));
      const outline=Math.max(0,1-Math.min(rgba[j-8+3],rgba[j+8+3],rgba[j-w*8+3],rgba[j+w*8+3])/255);
      const hatch=Math.sin((x*.91+y*1.24)+tooth+.8*Math.sin(y*.13));
      const cross=Math.sin((x*1.05-y*.65)+tooth+.8*Math.sin(x*.071));
      const shade=clamp((.91-l)*1.4);
      const lines=smooth((hatch+.92-shade*1.35)*-3)+.67*smooth((cross+1.5-shade*1.3)*-3);
      const ink=clamp(outline*1.25+delta*1.86+Math.max(0,local-l)*1.66+lines*.44);
      const chroma=Math.max(rgba[j],rgba[j+1],rgba[j+2])-Math.min(rgba[j],rgba[j+1],rgba[j+2]);
      const pigment=clamp(chroma/110)*.9;
      const tone=clamp(.02+l*1.15-.13*shade+.085*tooth);
      const fade=smooth((w-x+tooth*36)/315)*smooth((x+tooth*55)/159)*smooth((h-y+tooth*55)/114);
      const color=[tone*228+28,tone*216+19,tone*193+14];
      for(let c=0;c<3;c++)rgba[j+c]=[31,19,14][c]*ink+(1-ink)*(color[c]*(1-pigment)+rgba[j+c]*pigment);
      rgba[j+3]*=fade;
    }
    ctx.putImageData(raw,0,0);
    ctx.clearRect(0,0,w,3);ctx.clearRect(0,h-3,w,3);ctx.clearRect(0,0,3,h);ctx.clearRect(w-3,0,3,h);
    return paper.toDataURL('image/webp',.9);
  }
  window.engrave=async row=>{
    const {car,lights}=await buildModelCar(row,{illustration:true});
    lights(0,false,false);
    const bounds=new T.Box3().setFromObject(car,true);
    car.position.z=-bounds.min.z;
    const rails=track(row.gauge);
    scene.add(car,rails);
    const bullet=['t700','n700s','n700st'].includes(row.key);
    const highland=row.line==='alishan';
    const distance=bullet?14.3:highland?8.8:row.line==='enoden'?11.3:12.5;
    const half=bullet?.54:.555,yaw=Math.atan(half*1.11),pitch=bullet?.172:.188;
    const camera=new T.PerspectiveCamera(360/Math.PI*Math.atan(half/2),2,.3,180);
    const eye=yaw+Math.atan(half*(bullet?.785:.642));
    camera.position.set(-distance*Math.sin(eye),distance*(bullet?.27:.34),-distance*Math.cos(eye));
    camera.lookAt(camera.position.clone().add(new T.Vector3(Math.sin(yaw),-Math.tan(pitch),Math.cos(yaw))));
    camera.rotateZ(-.063);
    // Centre on the body, then leave space above raised pantographs. A
    // bounding box would include empty air above the nearest end of the cab.
    car.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const transform=new T.Matrix4(),point=new T.Vector3();
    let top=h;
    car.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.isInstancedMesh)return;
      transform.multiplyMatrices(view,mesh.matrixWorld);
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(p,i).applyMatrix4(transform);
        if(Math.abs(point.x)<1)top=Math.min(top,(1-point.y)*h/2);
      }
    });
    if(top<32)camera.setViewOffset(w,h,0,Math.floor(top-32),w,h);
    gpu.render(scene,camera);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(gpu.domElement,0,0);
    const plate=print();
    const used=new Set();
    for(const part of [rails,car]){
      part.traverse(obj=>{
        if(!obj.isMesh)return;
        used.add(obj.geometry);used.add(obj.material);
        for(const v of Object.values(obj.material))if(v?.isTexture)used.add(v);
        if(obj.isInstancedMesh)used.add(obj);
      });
      scene.remove(part);
    }
    for(const item of used)item.dispose();
    return plate;
  };
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({serviceWorkers:'block'});
    page.on('pageerror',e=>console.error(e.message));
    await page.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.origin!==origin||r.request().resourceType()==='image')return r.abort();
      if(url.pathname==='/js/model-shelf.js')return r.fulfill({contentType:'application/javascript',body:''});
      return r.continue();
    });
    await page.goto(origin+'/trains/models/',{timeout:90000});
    const stock=await page.evaluate(()=>JSON.parse(document.getElementById('modelData').textContent));
    await page.evaluate(prepare);
    for(const key of requested.length?requested:stock.map(m=>m.key)){
      const row=stock.find(m=>m.key===key);
      assert(row,'Unknown model '+key);
      const s=await page.evaluate(row=>window.engrave(row),row);
      assert(s.startsWith('data:image/webp;base64,')&&s.length>18000,key);
      writeFileSync(join(dir,key+'.webp'),Buffer.from(s.split(',')[1],'base64'));
      console.log(key,s.length);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
