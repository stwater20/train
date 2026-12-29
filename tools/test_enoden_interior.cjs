// node tools/test_enoden_interior.cjs [base URL] [screenshot directory]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {join}=require('node:path');
const {mkdirSync}=require('node:fs');
const [origin='http://127.0.0.1:8157',folder]=process.argv.slice(2);
if(folder)mkdirSync(folder,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:1190,height:803},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url.startsWith(origin+'/'))return r.continue();
      if(!url.includes('three@'))return r.abort();
      return process.env.THREE_JS?r.fulfill({path:process.env.THREE_JS,contentType:'application/javascript'}):r.continue();
    });
    await page.goto(origin+'/enoden/',{waitUntil:'domcontentloaded'});
    await page.locator('.lobby').waitFor();
    await page.evaluate(async()=>{
      frame=()=>{};sfxOn=voiceOn=false;
      await engineReady;await startTour(true);
      if(!R3)throw Error(document.getElementById('cabError').textContent);
      Object.assign(S,{pos:1660,v:9,t:STATIONS[2].arr-40,next:2,doors:false,paused:true});
      toastEl.setAttribute('data-off','');
    });
    for(const type of ['e1000','e300','e10','e500']){
      const paired=type==='e10'||type==='e500';
      const state=await page.evaluate(key=>{
        configureTrain(TRAINS.enoden.find(t=>t.key===key));
        S.seat=0;
        S.benchSide=1;
        setPassenger(true);toastEl.setAttribute('data-off','');
        resize();render(.03);hud(performance.now());
        const {doors,group,straps,layout}=R3.carriage;
        const center=new THREE.Vector3(),ray=new THREE.Raycaster();
        function sight(dir){
          group.updateMatrixWorld(true);
          center.copy(R3.cam.position);
          ray.set(center,dir);
          const first=ray.intersectObject(group,true).find(h=>!h.object.name.startsWith('window-'));
          return first?group.worldToLocal(first.point).toArray():null;
        }
        const seatHeights=[];
        for(let i=0;i<2;i++){
          const cushion=sight(new THREE.Vector3(0,-1,0));
          seatHeights.push(cushion?.[1]);selectSeat(3);passengerCamera(.1);
        }
        const pane=sight(R3.cam.getWorldDirection(new THREE.Vector3()));
        const visible=!document.querySelector('.tourbar [data-yaw="2"]').hidden;
        let front;
        if(visible){
          selectSeat(2);passengerCamera(.1);
          front=sight(R3.cam.getWorldDirection(new THREE.Vector3()));
          selectSeat(3);passengerCamera(.1);
        }
        return {type:group.name,leaves:doors.length,rings:straps.length,cloth:!!group.getObjectByName('enoden-moquette'),
          floor:!!group.getObjectByName('enoden-timber'),visible,pane,seatHeights,front,
          offsets:layout.signZs,offset:layout.offset};
      },type);
      console.log(type,JSON.stringify(state));
      assert.equal(state.type,'interior-'+type);
      assert.equal(state.leaves,paired?16:8);
      assert.equal(state.offsets.length,4);
      assert.equal(state.rings,2);
      assert.equal(state.cloth,true);
      assert.equal(state.floor,type==='e300');
      assert.equal(state.offset,type==='e300'?12.05:12.7);
      assert.ok(state.seatHeights.every(y=>y>.38&&y<.52),'bench placement');
      assert.equal(state.pane,null,'window center obscured');
      assert.equal(state.visible,paired);
      if(paired)assert.equal(state.front,null,'front seat sightline');
      async function snap(view,name){
        await page.evaluate(side=>{resize();selectSeat(side);S.lookNow=S.look;render(.03);},view);
        if(folder)await page.locator('#view').screenshot({path:join(folder,type+'-'+name+'.jpg'),quality:92});
      }
      await snap(0,'aisle');
      await snap(3,'seated');
      if(paired)await snap(2,'front');
      await snap(-1,'sea');
      await page.setViewportSize({width:390,height:844});
      await snap(3,'mobile');
      if(paired)await snap(2,'mobile-front');
      assert.ok(await page.locator('.tourbar').evaluate(bar=>[...bar.querySelectorAll('button:not([hidden])')].every(b=>{
        const r=b.getBoundingClientRect();
        return r.left>=0&&r.right<=innerWidth+.5&&b.scrollWidth<=b.clientWidth+1;
      })),'mobile controls clipped');
      await page.setViewportSize({width:1190,height:803});
      const doors=await page.evaluate(()=>{
        S.doors=true;S.dwell=18;S.boarded[S.next]=S.t-2;
        selectSeat(seatSide());passengerCamera(.1);
        const {group}=R3.carriage;
        group.updateMatrixWorld(true);
        const centre=new THREE.Raycaster(R3.cam.position,R3.cam.getWorldDirection(new THREE.Vector3()));
        const clear=!centre.intersectObject(group,true).some(h=>!h.object.name.startsWith('window-'));
        const ok=R3.carriage.doors.every(d=>Math.abs(d.slide.position.z-d.base-(d.side===seatSide()?d.travel*d.leaf:0))<.001);
        S.doors=false;passengerCamera(.1);
        return ok&&clear&&R3.carriage.doors.every(d=>d.slide.position.z===d.base);
      });
      assert.equal(doors,true,'single- and double-leaf platform side operation');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
