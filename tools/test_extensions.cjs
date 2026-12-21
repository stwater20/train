// node tools/test_extensions.cjs [origin] [folder for screenshots]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const [base='http://127.0.0.1:8128',dir]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1160,height:690}}),errors=[];
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))console.log(m.text().slice(0,420));});
  page.on('pageerror',e=>{ console.error(e.message);errors.push(e.message); });
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')||r.request().url().includes('/npm/three@')?r.continue():r.abort());
  await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{frame=()=>{};sfxOn=voiceOn=false;}));
  for(const [path,last,end,n,pos] of [['hualien','豐田',19900,6,18800],['ja/yamanote','駒込',8700,10,6940],['en/enoden','江之島',3750,5,2500],['alishan',null,null,0,980]]){
   const ext=n>5;
   await page.goto(base+'/'+path+'/'+(ext?'?extended=1':''),{waitUntil:'domcontentloaded'});
   await page.locator('.lobby').waitFor();
   if(ext){
    const result=await page.evaluate(()=>[STATIONS.at(-1).name,END,STATIONS.length,new URL(shareUrl()).searchParams.get('extended'),STATIONS.every(st=>Number.isFinite(fr(st.pos).y))]);
    assert.deepEqual(result,[last,end,n,'1',true]);
    assert.ok(!(await page.locator('.duty-desk a').getAttribute('href')).includes('extended'));
   }
   await page.evaluate(async()=>{
    await engineReady;
    await startTour(false,true);
    if(!S.film)throw Error(document.querySelector("#cabError").textContent+" "+S.phase);
    resize();
   });
   const shoot=async(shot)=>{
    const state=await page.evaluate(([p,angle])=>{
      S.pos=p;S.next=STATIONS.findIndex(t=>t.pos>p);S.v=9;S.t=STATIONS[S.next].arr-55;
      const select=document.querySelector('#filmShot');
      select.value=angle;select.dispatchEvent(new Event('change'));
      render(.016);
      const cars=R3.scene.children.filter(o=>o.visible&&o.userData.stock===TRAIN.key);
      return [cars.length,ROUTE.cars,Math.abs(cars.at(-1).userData.center+cars[0].userData.center-TRAIN_LEN)<.1];
    },[pos,shot]);
    assert.equal(state[0],state[1]);assert.ok(state[2]);
    if(dir)await page.screenshot({path:dir+'/rail-'+path.split('/').at(-1)+'-'+shot+'.jpg',quality:85});
   };
   await shoot(4);await shoot(7);
   await page.evaluate(()=>openPhoto());
   assert.equal(await page.evaluate(()=>S.paused),true);
   await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>S.paused||!S.film||!!document.querySelector('#photoModal')),false);
   if(ext){
     const log=await page.evaluate(()=>{
       endGame=()=>S.phase='end';
       renderLever=()=>{};
       const rows=[];
       for(const weather of ['morning','rain']){
         ENV=ENVS[weather];setDiff('pro');
         S=fresh(); S.tour=true;S.phase='run';beginService({mode:'tour'});driveStart();
         for(let i=0;i<60*2400&&S.phase==='run';i++){tourDrive();step(1/60);}
         rows.push(S.log.map(s=>[s.name,Math.round(s.late),s.trank,s.err,s.miss]));
       }
       return rows;
     });
     console.log(path,log.map(row=>row.slice(-3).map(r=>r.slice(0,3))));
     for(const run of log){
       assert.equal(run.length,n-1);
       assert.ok(run.every(r=>!r[4]&&Math.abs(r[3])<=1.5&&r[1]>=-20&&r[1]<=5),JSON.stringify(run));
     }
   }
   console.log(path+' ok');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
