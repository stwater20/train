// node tools/test_metro_cars.cjs [base URL]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const routes={
  br:'c370',r:'c381',r22a:'c371',g:'c381',g03a:'c371',o:'c371',bl:'c321',
  y:'medium',v:'danhai',k:'ankeng',lb:'medium',a:'ap1000',sb:'medium'
};

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',err=>errors.push(page.url()+' '+err.message));
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')||r.request().url().includes('three@')?r.continue():r.abort());
    const visit=async path=>{
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.locator('.lobby').waitFor();
      await page.evaluate(async()=>{frame=()=>{};sfxOn=voiceOn=false;await engineReady;});
    };
    // Build the real saloon meshes and move the camera and doors without loading
    // kilometres of scenery for every train. Exercise the full renderer below.
    async function inspect(path,keys){
      await visit(path);
      if(!path.includes('/metro/drive/'))await page.click('#cabPicks [data-dialog=train]');
      const actual=await page.evaluate(async()=>{
        await loadCoaches();
        S=fresh();
        Object.assign(S,{phase:'run',passenger:true,paused:true,next:1,t:30});
        W=innerWidth;H=innerHeight;
        R3={scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(60,W/H,.6,1000),
          glare:new THREE.Object3D(),sky:new THREE.Object3D(),stars:new THREE.Object3D()};
        const models=TRAINS[ROUTE.key].map(t=>{
          configureTrain(t);
          const check=(ok,message)=>{if(!ok)throw Error(ROUTE.key+' '+t.key+' '+message);};
          const src=vehicleSource(t);
          check(src?.title&&src.note&&new URL(src.url).protocol==='https:','reference');
          if(src.interior)check(new URL(src.interior).protocol==='https:','interior reference');
          check(vehicleSource().url===src.url,'selected reference');
          const area=document.querySelector(ROUTE.metro?'.metro-gate':'#lobbyPanel');
          const section=area.querySelector('.stock-links[data-stock="'+t.key+'"]');
          check(section&&section.textContent.includes(src.title),'vehicle links missing');
          const links=[...section.querySelectorAll('a')];
          const urls=[src.url,src.interior,src.cab].filter(Boolean);
          check(links.length===urls.length&&links.every((a,i)=>a.href===new URL(urls[i]).href&&
            a.target==='_blank'&&a.relList.contains('noopener')),'wrong reference destination');
          selectSeat(0);S.lookNow=S.look;passengerCamera(.02);
          const car=R3.carriage;
          check(car.group.name==='interior-'+t.key&&car.group.visible,'selected car');
          check([...R3.carriages.values()].filter(c=>c.group.visible).length===1,'stale car');
          const bounds=new THREE.Box3().setFromObject(car.group);
          check(!bounds.isEmpty()&&[...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite),'geometry');
          check(crossSeats()===!car.straps.length,'hand straps');
          for(const view of [-1,1]){
            selectSeat(view);S.lookNow=S.look;passengerCamera(.02);
            check(bounds.containsPoint(R3.cam.position),'window camera');
          }
          // Exercise the same saloon on both left and island platforms.
          for(const side of [-1,1]){
            STATIONS[1].plat=side===1?'I':'L';
            S.doors=true;S.dwell=8;S.boarded[1]=S.t-2;
            selectSeat(side);S.lookNow=S.look;passengerCamera(.02);
            check(S.lookingAtDoor&&S.doorView===side,'platform view');
            const pair=car.doors.filter(d=>d.side===side);
            check(pair.length>0&&pair.length*2===car.doors.length,'unbalanced doors');
            for(const d of car.doors){
              const shift=d.slide.position.z-d.base;
              check(d.side===side?shift*d.leaf>.4:shift===0,'wrong door travel');
            }
            S.doors=false;passengerCamera(.02);
            check(!S.lookingAtDoor&&car.doors.every(d=>d.slide.position.z===d.base),'close and return');
          }
          return t.key;
        });
        // Release the minimal scene before any deferred canvas resize.
        R3=null;
        return models;
      });
      assert.deepEqual(actual,keys,path);
      console.log(path,keys.join(' '));
    }
    await inspect('/tamsui/',['c381','c301','c321','c371']);
    await inspect('/airport/',['ap1000','ap2000']);
    for(const [line,model] of Object.entries(routes)){
      await inspect('/metro/drive/?line='+line,[model]);
      assert.deepEqual(await page.evaluate(()=>[ROUTE.metro,ROUTE.invalid]),[line,false]);
    }
    assert.deepEqual(await page.evaluate(()=>Object.keys(METRO.lines).sort()),Object.keys(routes).sort());
    await visit('/metro/drive/?line=g&start=G01&end=G03');
    await page.click('#ovRide');
    await page.waitForFunction(()=>S.phase==='run'&&S.passenger);
    const arrival=await page.evaluate(()=>{
      resize();
      const st=STATIONS[S.next];
      S.pos=st.pos; S.t=st.arr; S.v=S.acc=0;
      action(); S.t+=1;
      selectSeat(seatSide()); S.lookNow=S.look; render(.02);
      const car=R3.carriage;
      return [car.group.name,S.doors,S.lookingAtDoor,
        car.doors.every(d=>d.side===seatSide()?d.slide.position.z!==d.base:d.slide.position.z===d.base)];
    });
    assert.deepEqual(arrival,['interior-c381',true,true,true]);
    assert.deepEqual(errors,[]);
    console.log('Metro interiors, references, side-specific doors and WebGL arrival OK');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
