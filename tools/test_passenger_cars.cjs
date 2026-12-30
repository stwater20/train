// node tools/test_passenger_cars.cjs [base URL] [screenshot folder or -] [thsr|other|all]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const [origin='http://127.0.0.1:8128',folder,scope]=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:1366,height:880},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(page.url()+' '+e.stack));
    page.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('Failed to load resource'))console.log(msg.text().slice(0,200));});
    await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().includes('three@')?r.continue():r.abort());
    const visit=async line=>{
      await page.goto(origin+'/'+line+'/',{waitUntil:'domcontentloaded'});
      await page.locator('.lobby').waitFor();
      await page.evaluate(async()=>{frame=()=>{};sfxOn=voiceOn=false;await engineReady;});
      const linksOK=await page.evaluate(()=>{
        openLobbyDialog('train');
        const panel=document.querySelector('#lobbyPanel');
        const valid=TRAINS[ROUTE.key].every(t=>{
          const row=panel.querySelector('[data-stock="'+t.key+'"]');
          if(!row||row.closest('button'))return false;
          const links=Array.from(row.querySelectorAll('a'));
          return links.length===(vehicleSource(t).interior?2:1)+(vehicleSource(t).cab?1:0)&&links.every(a=>a.protocol==='https:'&&
            a.target==='_blank'&&a.relList.contains('noopener')&&a.relList.contains('noreferrer')&&a.textContent.trim());
        });
        document.querySelector('#lobbyDialog').close();
        return valid;
      });
      assert.ok(linksOK,line+' vehicle links');
    };
    const capture=async name=>{
      const pixels=await page.evaluate(()=>{
        resize();render(.03);
        const thumb=document.createElement('canvas');
        const ctx=thumb.getContext('2d');
        ctx.drawImage(cv,0,0,96,48);
        return new Set(ctx.getImageData(0,0,96,48).data).size;
      });
      assert.ok(pixels>26,'Blank screen for '+name);
      if(folder&&folder!=='-')await page.locator('#view').screenshot({path:join(folder,'rail-'+name+'.jpg'),quality:95});
    };
    if(scope!=='other'){
      await visit('thsr');
      await page.evaluate(async()=>{
        await startGame(false,{mode:'regular'});
        Object.assign(S,{pos:272125,v:60,t:STATIONS[9].dep+120,next:10,paused:true});
        setPassenger(true);toastEl.setAttribute('data-off','');
        resize();
      });
      assert.deepEqual(await page.evaluate(()=>R3.streams.map(s=>[s.cars[0].name,s.cars.at(-1).name])),
        [['700T-1','700T-12'],['N700ST-1','N700ST-12']]);
      for(const model of ['n700st','t700']){
        await page.evaluate(key=>{pickTrain(TRAINS.thsr.find(t=>t.key===key));setPassenger(true);toastEl.setAttribute('data-off','');},model);
        for(const [seat,label] of [[2,'seats'],[0,'aisle'],[1,'right'],[-1,'left'],[1,'phone']]){
          if(label==='phone')await page.setViewportSize({width:390,height:844});
          const state=await page.evaluate(seat=>{
            resize();selectSeat(seat);S.lookNow=S.look;render(.03);
            const car=R3.carriage;
            return [car.group.name,car.straps.length,car.doors.length,car.layout.aisleX,[...R3.carriages.values()].filter(c=>c.group.visible).length];
          },seat);
          assert.deepEqual(state,['interior-'+model,0,4,-.256,1]);
          await capture(model+'-'+label);
        }
        await page.setViewportSize({width:1366,height:880});
        await page.evaluate(()=>{resize();S.doors=true;S.dwell=10;S.boarded[S.next]=S.t-2;selectSeat(-1);S.lookNow=S.look;render(.03);});
        assert.ok(await page.evaluate(()=>R3.carriage.doors.every(d=>d.side===-1?Math.abs(d.slide.position.z-d.base)>1:d.slide.position.z===d.base)));
        await page.evaluate(()=>{S.doors=false;setPassenger(false);render(.01);});
        console.log(model,'both windows, seats, aisle, doors, portrait OK');
      }
    }
    if(scope!=='thsr'){
      await visit('hualien');
      for(const route of await page.evaluate(()=>ROUTE_KEYS.filter(x=>x!=='thsr'))){
        if(route!=='hualien')await visit(route);
        const keys=await page.evaluate(async()=>{
          await loadCoaches();
          // The page can resize as fonts and artwork arrive. Never expose
          // a scene without a renderer outside this synchronous geometry check.
          const previous=R3;
          R3={scene:new THREE.Scene()};
          const models=TRAINS[ROUTE.key].map(t=>{
            configureTrain(t);
            const car=buildCarriage(),layout=car.layout;
            const bounds=new THREE.Box3().setFromObject(car.group);
            if(!Number.isFinite(bounds.min.x+bounds.max.z+layout.seatZ+layout.eyeY+layout.eyeX+layout.doorZ)||!car.doors.length)throw Error(t.key+' dimensions');
            const needsStraps=AL?t.key==='dl':!crossSeats();
            if(!!car.straps.length!==needsStraps)throw Error(t.key+' straps');
            if(!vehicleSource(t)?.url?.startsWith('https://'))throw Error(t.key+' source');
            return t.key;
          });
          R3=previous;
          return models;
        });
        console.log(route,keys.join(' '));
        if(route==='alishan'){
          await page.goto(origin+'/alishan/?trip=beimen',{waitUntil:'domcontentloaded'});
          const forestCar=await page.evaluate(async()=>{
            frame=()=>{};sfxOn=voiceOn=false;await engineReady;await loadCoaches();
            const previous=R3;
            R3={scene:new THREE.Scene()};
            try{
              configureTrain(TRAINS.alishan.find(t=>t.key==='dl'));
              const car=buildCarriage();
              return [crossSeats(),car.straps.length,car.layout.panes.length,car.layout.aisleX];
            }finally{R3=previous;}
          });
          assert.deepEqual(forestCar,[true,0,4,-.304]);
          console.log('alishan main line transverse seats OK');
        }
        if(route==='shinkansen'){
          const cars=await page.evaluate(async()=>{
            await startTour(true);
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            selectSeat(2);toastEl.setAttribute('data-off','');
            return R3.streams[0].cars.map(g=>g.name);
          });
          assert.deepEqual(cars,Array.from({length:16},(_,i)=>'N700S-'+(i+1)));
          await capture('n700s-seats');
        }
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
