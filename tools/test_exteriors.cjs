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
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url.startsWith(base+'/'))return r.continue();
      if(!url.includes('three@'))return r.abort();
      return process.env.THREE_JS?r.fulfill({path:process.env.THREE_JS,contentType:'application/javascript',
        headers:{'access-control-allow-origin':'*'}}):r.continue();
    });
    const lines=['hualien','alishan','pingxi','tamsui','airport','enoden','keiyo','keikyu','haneda','chuo','yamanote','thsr','shinkansen'];
    const metro=['br','r','r22a','g','g03a','o','bl','y','v','k','lb','a','c','sb'];
    const seen=new Set();
    for(const path of [...lines.map(k=>'/'+k+'/'),...metro.map(k=>'/metro/drive/?line='+k)]){
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.lobby');
      const rows=await page.evaluate(async capture=>{
        await engineReady;
        const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1.12,.1,120);
        T.ColorManagement.legacyMode=false;
        // Check the text actually painted onto every cab, car and light
        // layer, including split, spaced and outlined lettering.
        const lettering=new Set();
        const tex=(w,h,fn)=>{
          const c=document.createElement('canvas');c.width=w;c.height=h;
          const ctx=c.getContext('2d');
          for(const method of ['fillText','strokeText']){
            const draw=ctx[method].bind(ctx);
            ctx[method]=(s,...args)=>{
              lettering.add(String(s).normalize('NFKC').replace(/\s/g,'').toUpperCase());
              draw(s,...args);
            };
          }
          fn(ctx,w,h);
          const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;
        };
        const options={T,tex,scene:null,rail:0,emuLights:[]};
        const express=THSR||BULLET?await import('/js/n700st.js'):null;
        const results=[],queue=[...TRAINS[ROUTE.key]];
        // Exercise both active light maps and the real 384-unit paint grid.
        const lamps=[];
        const japan=paintJapanCab;
        paintJapanCab=args=>japan({...args,emit:(x,y,r,red)=>{
          lamps.push({x,y,r,red,tail:args.tail});
          args.emit(x,y,r,red);
        }});
        if(ROUTE.key==='hualien')queue.push({key:'taroko',cars:8,length:163.49});
        if(ROUTE.key==='keikyu')queue.push({...queue[0],cars:8,length:144,yellow:true});
        const renderer=capture&&new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
        if(renderer){
          renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
          scene.background=new T.Color(0xc6d9e1);
          const sun=new T.DirectionalLight(0xfff5e0,1.38);
          sun.position.set(4,6,-6);scene.add(sun,new T.HemisphereLight(0xe1f3ff,0x86918a,.96));
        }
        for(const stock of queue){
          const {key,yellow}=stock,model=yellow?'yellow':key;
          const check=(ok,why)=>{if(!ok)throw Error(ROUTE.key+' '+model+' '+why);};
          lamps.length=0;
          lettering.clear();
          options.windows=trainWindowLighting(tex);
          const small=ROUTE.key==='alishan';
          const cars=express?express.highSpeedTrain({...options,scene:new T.Scene(),cam},key).consist():
            buildPictureTrain({...options,yellow},stock,pictureTrainDimensions());
          check(cars.length===(stock.cars||ROUTE.cars),'consist length');
          for(const word of lettering){
            check(!/^(JR|TRA|TR|THSR|TRTC|CAF|N700S?|KEIKYU|ENODEN|[台臺]鐵|[台臺]灣高鐵|阿里山林業鐵路)$|RAILWAY(COMPANY)?$/.test(word),
              'operator or brand lettering on exterior: '+word);
          }
          if(key==='taroko')check(lettering.has('1011')&&lettering.has('1012'),'missing running numbers');
          if(key==='urbos')check(cars.length===5&&lettering.has('01'),'missing tram modules or running number');
          const lit=new Set();
          for(const car of cars)car.traverse(o=>{
            if(o.material?.emissiveMap?.image?.height===120)lit.add(o.material);
          });
          check(lit.size>0,'unlit passenger windows');
          const tokyo=['yamanote','chuo','keiyo','keikyu','haneda','shinkansen'].includes(ROUTE.key);
          const cityLights=new Set();
          for(const material of lit){
            const shader={vertexShader:'',fragmentShader:'',uniforms:{}};
            material.onBeforeCompile(shader);
            const night=shader.uniforms.cityNight;
            check(night&&shader.uniforms.tunnel,'missing exterior daylight or tunnel response');
            cityLights.add(night);
          }
          check(cityLights.size===1,'multiple lighting clocks');
          if(tokyo){
            for(const car of cars){
              const shade=car.getObjectByName('bogie-contact');
              check(shade&&shade.position.y>0&&shade.position.y<.04&&!shade.material.depthWrite,
                'contact shadow does not cover running rails');
            }
          }
          options.windows.update(1.6);
          check([...lit].every(m=>m.emissiveIntensity>0&&m.emissiveIntensity<1),'night window lights');
          for(const light of cityLights)check(light.value===1,'night reflections');
          options.windows.update(0);
          check([...lit].every(m=>m.emissiveIntensity===0),'daylight reset');
          for(const light of cityLights)check(light.value===0,'night reflections in daylight');
          options.windows.underground(1);
          check([...lit].every(m=>m.emissiveIntensity>.5),'tunnel window lights');
          options.windows.underground(0);
          check([...lit].every(m=>m.emissiveIntensity===0),'window lights on leaving tunnel');
          if(key==='emu800'){
            const front=cars[0].getObjectByName('EMU800-front');
            const lenses=front.getObjectByName('lens-scatter');
            check(lenses?.geometry.index.count===24,'four projected lenses on EMU800');
            for(const toggle of options.emuLights)toggle(true);
            const ctx=front.material.emissiveMap.image.getContext('2d');
            // The illuminated map must cover the entire 512 x 640 cab,
            // including the coupling cover below the painted smile.
            check(ctx.getImageData(328,505,1,1).data[0]>10,'displaced cab texture');
            for(const toggle of options.emuLights)toggle(false);
          }
          if(!express){
            // Reflect each leading end through its car centre. This also
            // checks asymmetric formations, e.g. a short loco and coaches.
            const length=cars.reduce((end,c)=>2*c.userData.center-end,0);
            check(Math.abs(length-(stock.length||ROUTE.trainLen))<.001,'train length');
          }
          if(REGION==='JP'&&!express){
            check(lamps.length===(['kk800','e10'].includes(key)?3:4),'incorrect head/tail lamp count');
            check(lamps.filter(l=>l.tail).length===2,'tail lamps');
            for(const {x,y,r,red,tail} of lamps){
              check(tail===red&&x>0&&x<384&&y>0&&y<384&&r>0,'invalid lamp');
              const cab=(tail?cars.at(-1):cars[0]).getObjectByName(key+(tail?'-tail':'-front'));
              check(cab.material.map.image.width===768,'cab resolution');
              const ctx=cab.material.emissiveMap.image.getContext('2d');
              const [R,G]=ctx.getImageData(x,y,1,1).data;
              check(R>175&&(red?G<130:G>160),'headlight colour');
            }
          }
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
            if(key==='emu800'&&(car===cars[0]||car===cars.at(-1))){
              // The cab return carries the trapezoidal side glass. The
              // only pane before the passenger doors is the crew door.
              for(const {material} of sides){
                const crew=material.userData.panes.filter(([u])=>u<80);
                check(crew.length===1&&crew[0][0]>=10,'double window at cab joint');
              }
            }
            if(['puyuma','taroko','emu3000'].includes(key)){
              // Coat the entire side, including the panel below the driver's
              // window on both flanks. Even partial alpha darkens the paint.
              for(const {material} of sides){
                const image=material.map.image;
                const y=Math.round(78*image.height/160);
                const strip=image.getContext('2d').getImageData(0,y,image.width,1).data;
                for(let x=3;x<strip.length;x+=4)check(strip[x]===255,'missing side paint');
              }
            }
          }
          if(!small&&!express){
            const prefix=key==='emu800'?'EMU800':key;
            const a=cars[0].getObjectByName(prefix+'-front'),b=cars.at(-1).getObjectByName(prefix+'-tail');
            check(a&&b&&a.material!==b.material,'independent cab ends');
            check(!cars.slice(1,-1).some(c=>c.getObjectByName(prefix+'-front')||c.getObjectByName(prefix+'-tail')),'cab between cars');
            check(a.material.map.image.toDataURL()!==b.material.map.image.toDataURL()||key==='emu800','front and tail identical');
          }
          const row={model,label:ROUTE.metro?ROUTE.metro+' / '+model:model,views:[],sides:[]};
          if(renderer){
            renderer.setSize(252,225);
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
            // A head-on review misses the lettering on the flanks. Include
            // both sides of the lead vehicle and a passenger car at scale.
            renderer.setSize(576,120);
            for(const [i,side] of [[0,-1],[0,1],[Math.floor(cars.length/2),-1]]){
              const car=cars[i].clone();
              car.visible=true;scene.add(car);
              const span=Math.max(23.04,new T.Box3().setFromObject(car).getSize(new T.Vector3()).z+1);
              const h=span*60/576;
              const sideCam=new T.OrthographicCamera(-span/2,span/2,h,-h,.1,90);
              sideCam.position.set(side*35,3.2,0);sideCam.lookAt(0,2.17,0);
              renderer.render(scene,sideCam);
              row.sides.push(renderer.domElement.toDataURL('image/jpeg',.95));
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
    for(const key of ['e233','e235','k201','k205','k209','e233chuo','e10','e300','e500','e1000',
      'kk600','kk800','kk1000','kk2100','yellow','n700s','t700','n700st','sl31','hinoki','dl','dr1000','urbos']){
      assert.ok(seen.has(key),'Missing coverage for '+key);
    }
    assert.ok(seen.size>=41);
    if(output){
      fs.mkdirSync(output,{recursive:true});
      await page.goto('about:blank');
      await page.setViewportSize({width:1344,height:1800});
      await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(4,336px);font:16px monospace;background:#101820;color:white}img{width:168px}div{text-align:center;padding-bottom:8px}</style>'+
        images.map(r=>'<div>'+r.views.map(url=>'<img src="'+url+'">').join('')+'<br>'+r.label+'</div>').join(''));
      await page.locator('body').screenshot({path:output+'/exteriors.png'});
      await page.setViewportSize({width:1728,height:1800});
      await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(3,576px);font:16px monospace;background:#101820;color:white}img{display:block;width:576px}div{text-align:center;line-height:32px}</style>'+
        images.map(r=>'<div>'+r.label+r.sides.map(url=>'<img src="'+url+'">').join('')+'</div>').join(''));
      await page.locator('body').screenshot({path:output+'/flanks.png'});
    }
    console.log(lines.length+' routes, '+metro.length+' metro services, '+seen.size+' stock and livery keys OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
