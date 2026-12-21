// node tools/test_tra.cjs http://127.0.0.1:8128
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8128';
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.route('**/*',route=>{
      const u=route.request().url();
      return u.startsWith(base)||u.includes('three@')?route.continue():route.abort();
    });
    const load=async route=>{
      await page.goto(base+'/'+route+'/',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.lobby');
    };
    await load('hualien');
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(async()=>{
      frame=()=>{};sfxOn=false;voiceOn=false;
      await startGame(true);resize();
    });
    await page.click('#coachGo');
    await page.click('#coachGo');
    const indication=await page.evaluate(()=>{
      for(let i=0;i<106;i++){step(1/60);tutTick();}
      render(1/30);hud(performance.now()+500);
      return [dispatchLit(),document.querySelector('#hErrBox').dataset.info];
    });
    assert.deepEqual(indication,[true,'開車燈亮']);
    await page.click('.callcue');
    assert.deepEqual(await page.evaluate(()=>{tutTick();return [S.calls.ok,T_.i];}),[1,2]);
    await page.setViewportSize({width:1060,height:730});
    const result=await page.evaluate(async()=>{
      const check=(ok,message)=>{if(!ok) throw Error(message);};
      setDiff('easy');
      await startGame(false,{mode:'regular'});
      S.obs=null;
      const tick=n=>{for(let i=0;i<n;i++)step(1/60);};
      const lamp=()=>{
        render(1/30);
        return R3.dispatchLamps[0].glow.visible;
      };
      check(!S.depOK && !lamp(),'lamp off before release');
      setNotch(1);
      check(S.notch<0,'power interlock');
      tick(105);
      check(lamp() && S.depOK && S.cue.c.zh==='出發 All Right！','lamp release and call');
      check(driveCall()==='dep1' && S.calls.ok===1,'departure call');
      S.pos=STATIONS[1].pos; S.next=1; action();
      check(S.doors && !lamp(),'no lamp while boarding');
      S.dwell=.001;tick(1);
      check(!S.depOK && !usesDispatchLamp() && departureWait().includes('哨音'),'whistle stop');
      tick(210);
      check(S.depOK && driveCall()==='dep2','second release');
      const seen=[];
      for(const t of TRAINS.hualien){
        const old=R3.stopBoards[0].material[4].map;
        const changed=TRAIN!==t;
        pickTrain(t);
        check(TRAIN_LEN===t.length && ROUTE.cars===t.cars,'formation '+t.key);
        check(!changed || R3.stopBoards.every(b=>b.material[4].map!==old),'stop boards '+t.key);
        const end=LIMITS[0].e+t.length;
        check(currentLimit(end-.01)===45 && currentLimit(end+.01)===110,'rear clears '+t.key);
        S=fresh();S.phase='run';S.tour=true;beginService({mode:'tour'});driveStart();
        let atRed=0,waiting=false,slow=false;
        endGame=()=>{S.phase='end';};
        for(let i=0;i<1800*60 && S.phase==='run';i++){
          tourDrive();step(1/60);
          if(S.sig.aspect==='R'){
            if(S.v<.01 && S.sig.pos-S.pos<45){atRed++;waiting=true;}
            if(currentLimit()===45) slow=true;
          }
          check(!S.atpSig && !S.spad,'tour overran a red signal');
        }
        check(slow && waiting && S.phase==='end' && S.log.every(l=>!l.miss),'yellow, stop and proceed '+t.key);
        seen.push([t.key,CARS(),Math.round(atRed/6)/10]);
      }
      pickTrain(TRAINS.hualien[0]);
      S=fresh();S.phase='run';beginService({mode:'regular'});driveStart();S.depOK=true;S.obs=null;
      S.pos=13839.96;S.v=10;S.next=3;tick(1);
      const colors=()=>BLOCKS.map((b,i)=>blockAspect(i)).join('');
      check(colors().includes('GYR') && S.sig.aspect==='R' && currentLimit()===45,'caution to occupied block');
      S.pos=14875;S.v=0;tick(1);render(1/30);
      check(R3.signals.map(s=>s.aspect).join('')===colors(),'all 3D heads match occupancy');
      check(R3.leadCars.length===8&&R3.leadCars.every(c=>c.visible),'preceding consist');
      check(S.cue.c.zh.includes('紅燈'),'stop call');
      S.lead.front=S.sig.end+S.lead.length-.1;tick(1);
      check(S.sig.aspect==='R','rear still in block');
      S.lead.front+=.2;tick(1);
      check(S.sig.aspect==='Y' && S.cue.c.zh.includes('黃燈'),'release and fresh call');
      S.lead.front+=1200;tick(1);
      check(S.sig.aspect==='G' && currentLimit()===45,'hold restriction to next signal');
      S.lead=newTraffic();S.v=11;tick(1);
      check(S.atpSig && S.pens.atp>0,'ATP protects occupied section');
      S.pos=14899.99;tick(1);
      check(S.spad && S.pens.spad>0,'SPAD on overrun');
      tick(1200);setNotch(3);
      check(S.v===0 && S.spad && S.notch<0,'hold while occupied');
      S.lead.front=S.redEnd+S.lead.length+1;tick(1);
      check(!S.spad && currentLimit()===45,'protected recovery');
      S=fresh();beginService({mode:'practice',stop:3});
      check(!S.lead && currentLimit()===110,'no artificial traffic in stopping practice');
      return seen;
    });
    assert.deepEqual(result.map(r=>r[1]),['8','10','12','4']);
    console.log('Consists and stopped seconds at red',result);
    await load('hualien');
    assert.deepEqual(await page.evaluate(()=>[CARS(),TRAIN_LEN]),['8',164.3]);
    for(const lang of ['en','ja']){
      await load(lang+'/hualien');
      assert.equal(await page.evaluate(()=>CALLS.dep().zh),'出發 All Right！');
    }
    await load('haneda');
    assert.deepEqual(await page.evaluate(()=>[DJP,CALLS.dep().ja,BLOCKS.length]),[true,'出発進行！',0]);
    await load('tamsui');
    assert.deepEqual(await page.evaluate(()=>{driveStart();return [S.depOK,BLOCKS.length];}),[true,0]);
    assert.deepEqual(errors,[]);
    console.log('TRA dispatch, calls, rolling release, ATP, practice and route isolation OK');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
