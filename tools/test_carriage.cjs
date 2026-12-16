// 在獨立的 Chrome 視窗測試真實 Three.js 車廂。需要本機伺服器、Playwright 和網路。
'use strict';

const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function main(){
  const base='http://127.0.0.1:'+Number(process.argv[2]||8000);
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.text().includes('Shader Error')) errors.push(m.text());});
    await page.goto(base+'/hualien/',{waitUntil:'domcontentloaded'});
    await page.click('#ovRide');
    await page.waitForFunction(()=>R3?.carriage&&S.passenger);
    await page.click('.tourbar .seat-view');
    await page.waitForFunction(()=>S.windowView&&S.viewMix>.95);
    await page.keyboard.press('b');
    await page.waitForFunction(()=>!S.windowView&&S.viewMix<.05);

    const report=await page.evaluate(()=>{
      S.paused=true;
      const {cast,update}=R3.carriage.commuters;
      const visible=()=>cast.filter(p=>p.root.visible).map(p=>p.root.name);
      const result={start:visible(),stops:[],valid:true};
      for(let i=1;i<STATIONS.length;i++){
        const before=visible();
        const duration=i===STATIONS.length-1?5:7.5;
        S.next=i;
        S.doors=true;
        S.pos=STATIONS[i].pos;
        S.boarded[i]=S.t;
        S.job.exchange={duration,from:S.job.load,on:0,off:0};
        for(let step=0;step<=80;step++){
          S.t=S.boarded[i]+duration*step/80;
          S.dwell=duration*(1-step/80);
          update(false);
          for(const p of cast){
            if(!p.root.visible) continue;
            p.root.updateMatrixWorld(true);
            p.root.traverse(o=>{
              if(!o.matrixWorld.elements.every(Number.isFinite)) result.valid=false;
            });
          }
        }
        const after=visible();
        update(true);
        result.stops.push({count:after.length,newcomers:after.filter(x=>!before.includes(x)).length,
          reduced:visible().join()===after.join()});
      }
      return result;
    });
    assert.equal(report.valid,true);
    assert.equal(report.start.length,4);
    for(const stop of report.stops.slice(0,-1)){
      assert.deepEqual(stop,{count:4,newcomers:1,reduced:true});
    }
    assert.deepEqual(report.stops.at(-1),{count:0,newcomers:0,reduced:true});
    assert.deepEqual(errors,[]);
    console.log('Carriage, window view and passenger changes OK');
  }finally{
    await browser.close();
  }
}
main().catch(err=>{console.error(err);process.exitCode=1;});
