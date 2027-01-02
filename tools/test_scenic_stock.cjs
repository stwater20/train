// node tools/test_scenic_stock.cjs [local origin] [optional image directory] [optional route names...]
// Render the real follow camera on each route. Use a fixed point on the
// first leg so every livery on the same line is photographed consistently.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const [base='http://127.0.0.1:8161',out,...filter]=process.argv.slice(2);
const lines=['thsr','hualien','keiyo','alishan','pingxi','tamsui','airport','enoden',
  'keikyu','haneda','chuo','yamanote','shinkansen'];
const metro=['br','r','r22a','g','g03a','o','bl','y','v','k','lb','a','c','sb'];
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname));
if(out)mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  const errors=[],seen=new Set(),traffic=new Set();
  try{
    const page=await browser.newPage({viewport:{width:864,height:510},reducedMotion:'no-preference',serviceWorkers:'block',locale:'zh-TW'});
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE|TypeError/i.test(m.text()))errors.push(m.text());});
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url.startsWith(base+'/'))return r.continue();
      if(url.includes('/npm/three@'))return r.fulfill({path:join(__dirname,'../track/vendor/three.r149.min.js'),
        contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});
      return r.abort();
    });
    for(const line of filter.length?filter:[...lines,...metro]){
      const url=base+(metro.includes(line)?'/metro/drive/?line='+line:'/'+line+'/');
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.locator('.lobby').waitFor();
      const {models,passing}=await page.evaluate(async()=>{
        await engineReady;frame=()=>{};sfxOn=voiceOn=false;
        await startGame(false,{mode:'tour',film:true});
        if(!S.film||!S.tour||!R3)throw Error('Cannot start scenic mode on '+ROUTE.key);
        scenic.end();
        const passing=[];
        // Inspect the actual formations built for this route, including
        // the train waiting at a loop and the train that overtakes us.
        const inspect=(role,cars)=>{
          const id=cars[0]?.userData.stock||cars[0]?.name.split('-')[0];
          if(!id||!(THSR||BULLET||id.startsWith('traffic-'))||
             !cars.every(c=>c.parent===R3.scene&&Number.isFinite(c.userData.center)))
            throw Error(ROUTE.key+' invalid '+role+' train '+id);
          passing.push(role+'/'+id);
        };
        if(ROUTE.double&&R3.streams.length!==2)throw Error(ROUTE.key+' missing oncoming trains');
        for(const stream of R3.streams)inspect('oncoming',stream.cars);
        for(const meet of R3.meets)inspect('meet',meet.cars);
        if(R3.overtake)inspect('overtake',R3.overtake.cars);
        if(R3.leadCars.length)inspect('lead',R3.leadCars);
        if(ROUTE.key==='hualien'){
          const random=Math.random;
          try{Math.random=()=>.01;eggStart();inspect('meet',EGG.taroko.cars);}
          finally{Math.random=random;}
        }
        return {models:TRAINS[ROUTE.key].map(t=>t.key),passing:[...new Set(passing)]};
      });
      passing.forEach(id=>traffic.add(id));
      for(const key of models){
        const frame=await page.evaluate(({key,capture})=>{
          configureTrain(TRAINS[ROUTE.key].find(t=>t.key===key));
          const pos=STATIONS[0].pos+Math.min(THSR?920:273,(STATIONS[1].pos-STATIONS[0].pos)*.53);
          Object.assign(S,{pos,next:1,v:12,depOK:true,doors:false,paused:true});
          scenic.begin({mode:4});resize();render(.033);
          if(railAtmosphere.inside(pos)&&(!R3.lowBeams||R3.atmosphere.shade<.99))
            throw Error(key+' delayed lighting on a paused seek into a tunnel');
          // Opposing high-speed consists can enter the same frame and
          // have the same mesh names as the player's high-speed train.
          const oncoming=new Set(R3.streams.flatMap(stream=>stream.cars));
          const cars=R3.scene.children.filter(g=>g.visible&&!oncoming.has(g)&&Number.isFinite(g.userData.center)&&
            (g.userData.stock===key||g.name.startsWith(key==='t700'?'700T-':key.toUpperCase()+'-')));
          const lead=cars[0],cam=R3.cam;
          if(!lead||cars.length!==ROUTE.cars)throw Error(key+' visible cars '+cars.length+' / '+ROUTE.cars);
          const project=()=>{
            const f=fr(S.pos);
            return new THREE.Vector3(f.x,f.y+2,f.z).project(cam).toArray();
          };
          const nose=project();
          const data=capture?cv.toDataURL('image/jpeg',.94).split(',')[1]:null;
          const last=lead.position.clone();
          const steam=lead.getObjectByName('stack-steam');
          if(key==='sl31'&&(!steam||!steam.visible||steam.position.distanceTo(new THREE.Vector3(...lead.userData.stack))>.001))
            throw Error('Steam is not attached to the chimney');
          const clock=steam?.material.uniforms.clock.value;
          S.pos+=6;scenic.view(.033);
          if(steam&&clock!==steam.material.uniforms.clock.value)throw Error('Steam moved during pause');
          const distance=lead.position.distanceTo(last);
          const ok=cars.every((c,i)=>c.userData.center>(cars[i-1]?.userData.center||0)&&
            c.position.toArray().every(Number.isFinite));
          const gl=R3.renderer.getContext().getError();
          scenic.end();
          return {data,ok,nose,gl,distance,hidden:cars.every(g=>!g.visible),zoom:cam.zoom};
        },{key,capture:!!out});
        if(out)writeFileSync(join(out,line+'-'+key+'.jpg'),Buffer.from(frame.data,'base64'));
        assert.equal(frame.gl,0,key+' WebGL error');
        assert(frame.ok&&frame.hidden&&frame.zoom===1,key+' consist or reset');
        assert(frame.distance>4&&frame.distance<8,key+' not following track');
        assert(frame.nose.every(x=>Math.abs(x)<1),line+' '+key+' nose outside viewport '+frame.nose);
        assert.deepEqual(errors,[]);
        seen.add(key);
      }
      console.log(line,models.join(', '),passing.join(', '));
    }
    if(!filter.length){
      assert.equal(seen.size,40);
      for(const id of ['meet/traffic-taroko','overtake/traffic-kk2100','oncoming/700T','oncoming/N700ST','oncoming/N700S'])
        assert(traffic.has(id),'Missing '+id);
    }
    console.log(seen.size+' distinct trains in scenic follow mode OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
