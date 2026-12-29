// node tools/test_exteriors.cjs http://127.0.0.1:8128 [directory for a visual review]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const [base='http://127.0.0.1:8128',output]=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[],images=[];
    page.on('pageerror',e=>errors.push(page.url()+' '+e.message));
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')||r.request().url().includes('three@')?r.continue():r.abort());
    const lines=['hualien','alishan','pingxi','tamsui','airport','enoden','keiyo','keikyu','haneda','chuo','yamanote','thsr','shinkansen'];
    const metro=['br','r','r22a','g','g03a','o','bl','y','v','k','lb','a','sb'];
    const seen=new Set();
    for(const path of [...lines.map(k=>'/'+k+'/'),...metro.map(k=>'/metro/drive/?line='+k)]){
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.lobby');
      const rows=await page.evaluate(async capture=>{
        await engineReady;
        const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1.12,.1,120);
        const tex=(w,h,fn)=>{
          const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
          const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
        };
        const options={T,tex,scene:null,rail:0,emuLights:[]};
        const express=THSR||BULLET?await import('/js/n700st.js'):null;
        const results=[],queue=[...TRAINS[ROUTE.key]];
        if(ROUTE.key==='hualien')queue.push({key:'taroko',cars:8,length:163.49});
        if(ROUTE.key==='keikyu')queue.push({...queue[0],cars:8,length:144,yellow:true});
        const renderer=capture&&new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
        if(renderer){
          renderer.outputEncoding=T.sRGBEncoding;renderer.setSize(252,225);
          scene.background=new T.Color(0xc6d9e1);
          const sun=new T.DirectionalLight(0xfff5e0,1.38);
          sun.position.set(4,6,-6);scene.add(sun,new T.HemisphereLight(0xe1f3ff,0x86918a,.96));
        }
        for(const stock of queue){
          const {key,yellow}=stock,model=yellow?'yellow':key;
          const check=(ok,why)=>{if(!ok)throw Error(ROUTE.key+' '+model+' '+why);};
          const small=ROUTE.key==='alishan';
          const cars=express?express.highSpeedTrain({...options,scene:new T.Scene(),cam},key).consist():
            buildPictureTrain({...options,yellow},stock,pictureTrainDimensions());
          check(cars.length===(stock.cars||ROUTE.cars),'consist length');
          for(const [i,c] of cars.entries()){
            check(c.userData.center>(cars[i-1]?.userData.center||0),'invalid placement');
            c.traverse(o=>{
              if(o.geometry){
                o.geometry.computeBoundingSphere();
                check(Number.isFinite(o.geometry.boundingSphere.radius),'invalid geometry');
              }
            });
          }
          for(const car of cars){
            if(small&&car===cars[0]||express)continue;
            // Cab cars in the TRA fleet use the 1.5× side artwork.
            const sides=car.children.filter(m=>{
              const img=m.material?.map?.image;
              return img&&((img.width===1024&&img.height===160)||(img.width===1536&&img.height===240));
            });
            check(sides.length===2&&sides[0].position.x*sides[1].position.x<0,'missing left or right flank');
          }
          if(!small&&!express){
            const prefix=key==='emu800'?'EMU800':key;
            const a=cars[0].getObjectByName(prefix+'-front'),b=cars.at(-1).getObjectByName(prefix+'-tail');
            check(a&&b&&a.material!==b.material,'independent cab ends');
            check(!cars.slice(1,-1).some(c=>c.getObjectByName(prefix+'-front')||c.getObjectByName(prefix+'-tail')),'cab between cars');
            check(a.material.map.image.toDataURL()!==b.material.map.image.toDataURL()||key==='emu800','front and tail identical');
          }
          const row={model,label:ROUTE.metro?ROUTE.metro+' / '+model:model,views:[]};
          if(renderer){
            for(const tail of [false,true]){
              const car=(tail?cars.at(-1):cars[0]).clone();
              car.visible=true;car.position.z=cars[0].userData.center;
              if(tail)car.rotation.y=Math.PI;
              scene.add(car);
              cam.position.set(tail?0:3.15,3.1,-8.4);cam.lookAt(0,2.26,.92);
              renderer.render(scene,cam);
              row.views.push(renderer.domElement.toDataURL());
              scene.remove(car);
            }
          }
          results.push(row);
        }
        if(renderer){renderer.dispose();renderer.forceContextLoss();}
        return results;
      },!!output);
      for(const row of rows){
        if(!seen.has(row.model)||row.model==='medium')images.push(row);
        seen.add(row.model);
      }
    }
    // Exercise the real scene cache and both paths of the special livery switch.
    await page.goto(base+'/keikyu/',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('.lobby');
    const traffic=await page.evaluate(async()=>{
      frame=()=>{};voiceOn=sfxOn=false;
      await startGame(false,{mode:'express'});
      const stream=R3.streams[0],regular=stream.cars;
      stream.front=S.pos+1550;
      const random=Math.random;
      try{
        Math.random=()=>.01;R3.lastSpawn=5;eggTick(0);
        const yellow=stream.cars;
        yellow[0].visible=true;
        Math.random=()=>.95;R3.lastSpawn=70;eggTick(0);
        return [regular.length,regular[0].userData.stock,yellow.length,yellow[0].userData.stock,
          stream.cars===regular,yellow[0].visible,R3.overtake.cars.length,R3.overtake.cars[0].userData.stock];
      }finally{Math.random=random;}
    });
    assert.deepEqual(traffic,[6,'traffic-kk1000',8,'traffic-yellow',true,false,8,'traffic-kk2100']);
    assert.deepEqual(errors,[]);
    assert.ok(seen.size>=35);
    if(output){
      fs.mkdirSync(output,{recursive:true});
      await page.goto('about:blank');
      await page.setViewportSize({width:1344,height:1800});
      await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(4,336px);font:16px monospace;background:#101820;color:white}img{width:168px}div{text-align:center;padding-bottom:8px}</style>'+
        images.map(r=>'<div>'+r.views.map(url=>'<img src="'+url+'">').join('')+'<br>'+r.label+'</div>').join(''));
      await page.locator('body').screenshot({path:output+'/exteriors.png'});
    }
    console.log(lines.length+' routes, '+metro.length+' metro services, '+seen.size+' stock and livery keys OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
