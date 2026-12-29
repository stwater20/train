// node tools/test_kanto_fleet.cjs [origin] [screenshot directory] [routes...]
'use strict';
const {chromium}=require('playwright');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const [origin='http://127.0.0.1:8157',folder,...requested]=process.argv.slice(2);
if(folder)mkdirSync(folder,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    for(const line of requested.length?requested:['yamanote','chuo','keiyo','keikyu','haneda','shinkansen']){
      const page=await browser.newPage({locale:'zh-TW',viewport:{width:1120,height:692},serviceWorkers:'block'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|TypeError|THREE/.test(m.text()))errors.push(m.text());});
      await page.route('**/*',r=>{
        const url=r.request().url();
        if(url.startsWith(origin+'/'))return r.continue();
        if(!url.includes('three@'))return r.abort();
        return process.env.THREE_JS?r.fulfill({path:process.env.THREE_JS,contentType:'application/javascript'}):r.continue();
      });
      await page.goto(origin+'/'+line+'/',{waitUntil:'domcontentloaded'});
      const keys=await page.evaluate(async()=>{
        frame=()=>{};sfxOn=voiceOn=false;
        await engineReady;await startGame(false,{mode:'regular'});
        if(!R3)throw Error(document.getElementById('cabError').textContent);
        // A failed optional module still starts the game. Check the actual
        // scene so falling back to generic signs cannot pass unnoticed.
        const signs=new Map();
        R3.scene.traverse(m=>{
          for(const material of [].concat(m.material||[])){
            const map=material.map;
            if(!map?.name?.startsWith('kanto-sign-'))continue;
            if(signs.has(map.name)&&signs.get(map.name)!==map)throw Error('Duplicate texture '+map.name);
            signs.set(map.name,map);
          }
        });
        for(const st of STATIONS){
          const map=signs.get('kanto-sign-'+(st.no||st.en));
          if(!map||map.image.width<640)throw Error('Missing station sign at '+st.ja);
        }
        Object.assign(S,{v:10,pos:380,next:1,t:40,doors:false,depOK:true,notch:2,paused:true});
        toastEl.setAttribute('data-off','');
        document.getElementById('nextStep').style.setProperty('display','none','important');
        return TRAINS[ROUTE.key].map(t=>t.key);
      });
      for(const key of keys){
        const photo=async label=>{
          if(folder){
            const data=await page.evaluate(()=>{render(.05);return cv.toDataURL('image/jpeg',.94);});
            require('node:fs').writeFileSync(join(folder,line+'-'+key+'-'+label+'.jpg'),Buffer.from(data.split(',')[1],'base64'));
          }
        };
        const cab=await page.evaluate(key=>{
          setPassenger(false);
          configureTrain(TRAINS[ROUTE.key].find(x=>x.key===key));
          for(const station of STATIONS){
            const tail=station.pos-TRAIN_LEN;
            if(tail<platformEntry(station))throw Error(key+' extends behind '+station.ja+' platform');
          }
          resize();hud(lastHud+100);render(.05);
          const {group,speed,bc}=R3.cabUI;
          return {visible:group.visible,screen:!!group.getObjectByName(key==='n700s'?'desk-atc':'desk-speed'),speed,bc};
        },key);
        assert.ok(cab.visible&&cab.screen&&cab.speed===36&&Number.isFinite(cab.bc),key+JSON.stringify(cab));
        await photo('cab');
        const result=await page.evaluate(()=>{
          setPassenger(true,0);selectSeat(0);S.lookNow=S.look;resize();toastEl.setAttribute('data-off','');
          render(.05);render(.05);
          const {group,doors,layout}=R3.carriage;
          const uniforms={uniforms:{},vertexShader:'',fragmentShader:''};
          group.getObjectByName('lit-coach-floor').material.onBeforeCompile(uniforms);
          if(!uniforms.uniforms.beamColor.value.toArray().every(Number.isFinite))throw Error('Invalid window light');
          return {lit:!!group.getObjectByName('lit-coach-floor'),doors:doors.length,
            seats:group.getObjectByName('ordinary-backrests')?.count,triangle:!!layout.handleGeometry,
            error:R3.renderer.getContext().getError()};
        });
        assert.ok(result.lit&&result.doors&&!result.error,JSON.stringify(result));
        if(['e235','e233','e233chuo'].includes(key))assert.ok(result.seats>0&&result.triangle);
        await photo('aisle');
        const clear=await page.evaluate(()=>{
          selectSeat(3);S.lookNow=S.look;render(.05);
          const car=R3.carriage;
          const ray=new THREE.Raycaster(R3.cam.position,R3.cam.getWorldDirection(new THREE.Vector3()));
          return !ray.intersectObject(car.group,true).some(h=>!h.object.name.startsWith('window-'));
        });
        if(key!=='kk2100'&&key!=='n700s')assert.ok(clear,key+' seat view obstructed');
        await photo('seat');
        assert.deepEqual(errors,[]);
        console.log(line,key,result.doors,'leaves, cabin, light and seat OK');
      }
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
