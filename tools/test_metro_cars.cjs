// node tools/test_metro_cars.cjs [base URL] [optional screenshots directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const folder=process.argv[3];
const routes={
  br:'c370',r:'c381',r22a:'c371',g:'c381',g03a:'c371',o:'c371',bl:'c321',
  y:'medium',v:'danhai',k:'ankeng',c:'urbos',lb:'medium',a:'ap1000',sb:'medium'
};

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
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
          sun:new THREE.DirectionalLight(0xfff5db,1.1),SUNDIR:new THREE.Vector3(-.5,.7,-.5).normalize(),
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
          const seatZ=car.layout.benchZ;
          check(Number.isFinite(seatZ),'missing seat position');
          const eye=()=>car.group.worldToLocal(R3.cam.position.clone());
          const sides=new Set();
          for(let j=0;j<2;j++){
            selectSeat(3);passengerCamera(.02);
            const p=eye();
            sides.add(S.benchSide);
            check(S.seat===3&&Math.abs(S.benchSide)===1,'seat selection');
            check(p.x*S.benchSide>.84&&p.x*S.benchSide<1.25&&Math.abs(p.z-seatZ)<1e-6,'seat placement');
            check(p.y>1.08&&p.y<1.27&&R3.cam.near>.01&&R3.cam.near<.12,'seated eye height');
            // Check the actual mesh under the eye, not just a point in the car's bounding box.
            const down=new THREE.Raycaster(R3.cam.position.clone(),new THREE.Vector3(0,-1,0));
            const hit=down.intersectObject(car.group,true)[0];
            const pad=hit&&car.group.worldToLocal(hit.point.clone());
            check(pad&&pad.y>.39&&pad.y<.51,'missing cushion, first surface at '+pad?.y);
            const front=crossSeats()?0:-S.benchSide*Math.PI/2;
            check(Math.abs(S.look-front)<1,'seated facing');
            S.paused=false;
            for(const turn of [-1.31,0,1.31]){
              S.look=front+turn;
              S.sitTilt=turn<0?-.58:.42;
              passengerCamera(1);
              check(eye().distanceTo(p)<1e-6&&bounds.containsPoint(R3.cam.position),'head turn moved occupant');
              check(Math.abs(S.lookNow-S.look)<.01&&Math.abs(S.sitNow-S.sitTilt)<.01,'head turned');
            }
            S.paused=true;
          }
          check(sides.size===2,'seat swap');
          for(const view of [-1,0,1]){
            selectSeat(view);S.lookNow=S.look;passengerCamera(.02);
            check(bounds.containsPoint(R3.cam.position),'window camera');
            check(S.seat===view&&Math.abs(S.lookNow-view*Math.PI/2)<.01,'window or aisle orientation');
            if(view===0)check(Math.abs(eye().x)<.2&&eye().y>1.48,'aisle restored');
          }
          // Exercise the same saloon on both left and island platforms.
          for(const side of [-1,1]){
            STATIONS[1].plat=side===1?'I':'L';
            selectSeat(3);passengerCamera(.02);
            const before=eye();
            S.doors=true;S.dwell=8;S.boarded[1]=S.t-2;
            passengerCamera(.02);
            check(S.seat===3&&!S.lookingAtDoor&&eye().distanceTo(before)<1e-6,'arrival moved occupant');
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
    const yaw=side=>page.locator('.tourbar [data-yaw="'+side+'"]');
    const swap=yaw(3);
    async function ride(){
      await page.locator('#ovRide').tap();
      await page.waitForFunction(()=>S.phase==='run'&&S.passenger);
      await page.evaluate(()=>{resize();render(.03);toastEl.setAttribute('data-off','');});
      assert.equal(await swap.innerText(),'換座');
      assert.equal(await swap.getAttribute('aria-pressed'),'true');
      return page.evaluate(()=>{
        const local=R3.carriage.group.worldToLocal(R3.cam.position.clone());
        return [S.seat,S.benchSide,local.x*S.benchSide>.84,local.y<1.3,R3.carriage.group.name];
      });
    }
    const shot=async name=>{
      if(folder&&folder!=='-')await page.screenshot({path:join(folder,name+'.jpg'),quality:94});
    };
    await visit('/metro/drive/?line=g&start=G01&end=G03');
    assert.deepEqual(await ride(),[3,-1,true,true,'interior-c381']);
    await shot('metro-c381-seated');
    const screen=await page.locator('#view').boundingBox();
    await page.mouse.move(screen.x+screen.width*.5,screen.y+screen.height*.5);
    await page.mouse.down();
    await page.mouse.move(screen.x+screen.width*.8,screen.y+screen.height*.75,{steps:3});
    await page.mouse.up();
    assert.ok(await page.evaluate(()=>{
      const before=R3.cam.position.clone(),angle=R3.cam.quaternion.clone();
      passengerCamera(.4);
      return before.distanceTo(R3.cam.position)<1e-6&&angle.angleTo(R3.cam.quaternion)>.3;
    }),'drag should turn the head in place');
    await swap.tap();
    assert.deepEqual(await page.evaluate(()=>{
      render(.03);
      return [S.seat,S.benchSide,R3.carriage.group.worldToLocal(R3.cam.position.clone()).x>.84];
    }),[3,1,true]);
    await shot('metro-c381-swapped');
    await yaw(-1).tap();
    assert.equal(await swap.innerText(),'座位');
    assert.equal(await swap.getAttribute('aria-pressed'),'false');
    assert.equal(await page.evaluate(()=>S.seat),-1);
    await yaw(0).tap();
    assert.equal(await page.evaluate(()=>S.seat),0);
    await swap.tap();
    assert.deepEqual(await page.evaluate(()=>[S.seat,S.benchSide]),[3,1]);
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
    await visit('/airport/');
    // Make express available only in this isolated page and select it in the garage.
    await page.evaluate(()=>{FLAGS.gradeA_airport=Date.now()});
    await page.locator('#cabPicks [data-dialog=train]').tap();
    await page.locator('.lobby-choice[data-train=ap2000]').tap();
    assert.match(await page.locator('#hSub').textContent(),/2000/);
    assert.deepEqual(await ride(),[3,-1,true,true,'interior-ap2000']);
    await shot('metro-ap2000-phone');
    await page.setViewportSize({width:1200,height:760});
    await page.evaluate(()=>{resize();render(.03);});
    await shot('metro-ap2000-seated');
    await swap.tap();
    assert.deepEqual(await page.evaluate(()=>{
      render(.03);
      return [S.seat,S.benchSide,S.lookNow>0,R3.carriage.group.worldToLocal(R3.cam.position.clone()).x>.84];
    }),[3,1,true,true]);
    await shot('metro-ap2000-swapped');
    assert.deepEqual(errors,[]);
    console.log('Metro seats, seat swaps, head turns, references, doors, express and WebGL arrival OK');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
