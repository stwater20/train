// node tools/test_all_seats.cjs [base URL]. See test_metro_cars.cjs for metro sections.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');

// Use the real camera, seats and meshes, without a WebGL landscape per stock type.
async function inspect(){
  await loadCoaches();
  W=innerWidth;H=innerHeight;
  R3={scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(60,W/H,.6,1000),
    sun:new THREE.DirectionalLight(0xfff5db,1.1),SUNDIR:new THREE.Vector3(-.5,.7,-.5).normalize(),
    glare:new THREE.Object3D(),sky:new THREE.Object3D(),stars:new THREE.Object3D()};
  try{
    return TRAINS[ROUTE.key].map(t=>{
      configureTrain(t);
      S=Object.assign(fresh(),{phase:'run',tour:true,next:1,t:15});
      const check=(ok,note)=>{if(!ok)throw Error(ROUTE.key+' '+t.key+' '+note);};
      setPassenger(true);
      passengerCamera(.1);
      const {group,layout}=R3.carriage,seat=layout.seated,cam=R3.cam;
      const eye=()=>group.worldToLocal(cam.position.clone());
      check(group.name==='interior-'+t.key&&group.visible,'wrong coach');
      if(t.key==='emu800')check(layout.signZs.length===3&&Number.isFinite(seat?.glassZ),'EMU800 door and rack layout');
      const classic=t.key==='chu'||t.key==='ppush';
      if(classic){
        const cushions=group.getObjectByName('saloon-cushions');
        check(cushions?.count===52,'standard coach seat count');
        check(layout.panes.length===8&&layout.panes.filter(([,w])=>w>1).length===5,'saloon window bays');
        check(layout.saloonEnds?.[1]<layout.doorZ,'vestibule camera inside partition');
      }
      check(seat&&[seat.x,seat.y,seat.z,seat.yaw,seat.tilt].every(Number.isFinite),'seat data');
      const initial=S.benchSide;
      for(const side of [initial,-initial]){
        if(side!==initial){selectSeat(3);passengerCamera(.1);}
        const p=eye();
        check(S.seat===3&&Math.abs(side)===1&&S.benchSide===side,'default seat / swap');
        check(p.distanceTo(new THREE.Vector3(side*seat.x,seat.y,seat.z))<1e-5&&p.y>1.08&&p.y<1.30,'eye position');
        check(Math.abs(S.lookNow-side*seat.yaw)<.01&&Math.abs(S.sitNow-seat.tilt)<.01,'initial angle');
        check(crossSeats()?S.lookNow*side>0:S.lookNow*side<0,'seat orientation');
        // A plausible eye height could still put the camera over the aisle or a headrest.
        group.updateMatrixWorld(true);
        const down=new THREE.Raycaster(cam.position.clone(),new THREE.Vector3(0,-1,0));
        const hit=down.intersectObject(group,true)[0];
        const height=hit&&group.worldToLocal(hit.point).y;
        check(height>.37&&height<.55,'no seat cushion, surface at '+height);
        if(classic){
          const sight=new THREE.Raycaster(cam.position.clone(),cam.getWorldDirection(new THREE.Vector3()),0,.65);
          const blocked=sight.intersectObject(group,true).some(h=>!h.object.material.transparent);
          check(!blocked,'window seat faces a post or a headrest');
        }
        S.look+=.24;S.sitTilt=.32;
        passengerCamera(1);
        check(eye().distanceTo(p)<1e-5&&Math.abs(S.sitNow-.32)<.01&&Math.abs(S.lookNow-S.look)<.01,'turn in place');
      }
      for(const view of crossSeats()?[-1,0,1,2]:[-1,0,1]){
        selectSeat(view);passengerCamera(1);
        check(S.seat===view&&Math.cos(S.lookNow-view*Math.PI/2)>.999,'view '+view);
        if(view===0)check(Math.abs(eye().x-(layout.aisleX??0))<.01&&eye().y>1.48,'aisle');
        if(classic)check(eye().z>layout.saloonEnds[0]+cam.near&&eye().z<layout.saloonEnds[1]-cam.near,'camera in vestibule');
      }
      selectSeat(3);passengerCamera(.1);
      check(S.seat===3&&S.benchSide===-initial,'return to selected side');
      return t.key;
    });
  }finally{R3=null;}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',hasTouch:true,serviceWorkers:'block'});
    page.setDefaultTimeout(60000);
    const errors=[];
    page.on('pageerror',e=>errors.push(page.url()+' '+e.message));
    await page.route('**/*',r=>{
      if(r.request().url().startsWith(base+'/'))return r.continue();
      if(!r.request().url().includes('three@'))return r.abort();
      return process.env.THREE_JS?r.fulfill({path:process.env.THREE_JS,contentType:'application/javascript'}):r.continue();
    });
    async function visit(path){
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.locator('.lobby').waitFor();
      await page.evaluate(async()=>{frame=()=>{};sfxOn=voiceOn=false;await engineReady;});
    }
    await visit('/pingxi/');
    const routes=await page.evaluate(()=>[
      ...ROUTE_KEYS.map(base=>({base})),...ISLAND_DATA.map(({base,id})=>({base,id}))
    ]);
    for(const {base:route,id} of routes){
      const path='/'+route+'/'+(id?'?trip='+id:'');
      await visit(path);
      assert.deepEqual(await page.evaluate(()=>[ROUTE.key,ROUTE.journey?.id]),[route,id]);
      const keys=await page.evaluate(inspect);
      assert.ok(keys.length>0);
      console.log(path,keys.join(' '));
    }

    // Test actual entry points and controls in the three languages, including narrow phones.
    for(const [path,width,height,rows] of [
      ['/enoden/',1100,700,false],['/ja/shinkansen/',390,844,true],['/en/thsr/?train=n700st',320,568,true]
    ]){
      await page.setViewportSize({width,height});
      await visit(path);
      const fit=async selector=>{
        const clipped=await page.locator(selector+' button:visible').evaluateAll(buttons=>buttons.filter(b=>{
          const r=b.getBoundingClientRect();
          return r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5||b.scrollWidth>b.clientWidth+1;
        }).map(b=>b.textContent));
        assert.deepEqual(clipped,[],path+' '+selector);
      };
      await page.locator('#ovRide').tap();
      await page.waitForFunction(()=>S.tour&&S.passenger&&S.phase==='run');
      const side=await page.evaluate(()=>{resize();render(.03);toastEl.setAttribute('data-off','');return S.benchSide;});
      const view=i=>page.locator('.tourbar [data-yaw="'+i+'"]');
      assert.equal(await view(3).getAttribute('aria-pressed'),'true');
      assert.equal(await view(2).isVisible(),rows);
      await fit('.tourbar');
      const screen=await page.locator('#view').boundingBox();
      await page.mouse.move(screen.x+.5*screen.width,screen.y+.5*screen.height);
      await page.mouse.down();
      await page.mouse.move(screen.x+.7*screen.width,screen.y+.75*screen.height,{steps:3});
      await page.mouse.up();
      assert.ok(await page.evaluate(()=>{
        const p=R3.cam.position.clone(),a=R3.cam.quaternion.clone();
        passengerCamera(.5);
        return S.seat===3&&p.distanceTo(R3.cam.position)<1e-5&&a.angleTo(R3.cam.quaternion)>.2;
      }),path+' drag');
      await view(3).tap();
      assert.equal(await page.evaluate(()=>S.benchSide),-side);
      if(rows){
        await view(2).tap();
        assert.equal(await page.evaluate(()=>S.seat),2);
      }
      await view(0).tap();
      assert.equal(await view(3).getAttribute('aria-pressed'),'false');
      await view(3).tap();
      assert.deepEqual(await page.evaluate(()=>[S.seat,S.benchSide]),[3,-side]);
      await page.locator('#tourExit').tap();
      await page.evaluate(()=>startGame(false,{mode:'regular'}));
      await page.keyboard.press('v');
      await page.evaluate(()=>{resize();render(.03);});
      assert.ok(await page.evaluate(()=>S.passenger&&!S.tour&&S.seat===3&&R3.carriage.group.visible));
      await fit('#seatBar');
      const drivingSide=await page.evaluate(()=>S.benchSide);
      await page.locator('#seatBar [data-seat="3"]').tap();
      assert.equal(await page.evaluate(()=>S.benchSide),-drivingSide);
      await page.locator('#backToCab').tap();
      assert.ok(await page.evaluate(()=>{render(.03);return !S.passenger&&!R3.carriage.group.visible&&$('seatBar').hidden;}));
      console.log(path,width+'px controls, tour and manual cab OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
