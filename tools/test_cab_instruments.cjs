// node tools/test_cab_instruments.cjs [origin]
// Inspect the real 3D cab's texture pixels, not a separate copy of the dial.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle='+(process.env.TRAIN_ANGLE||'swiftshader'),'--mute-audio']});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-TW',serviceWorkers:'block'});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    // Step the actual game clock synchronously to compare identical states.
    await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{frame=()=>{};sfxOn=voiceOn=false;}));
    await page.goto(origin+'/hualien/',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#ovGo');
    const result=await page.evaluate(async()=>{
      await engineReady;
      await startGame(false,{mode:'regular'});
      if(!R3)throw Error($('cabError').textContent);
      const desk=R3.cabUI;
      const panels=[];
      desk.group.traverseVisible(m=>{
        const map=m.material?.map;
        if(map?.image?.width===384&&map.image.height===224)panels.push(map);
      });
      const pixel=(map,x,y)=>map.image.getContext('2d').getImageData(Math.round(x),Math.round(y),1,1).data;
      function advance(notch,ticks){
        S.notch=notch;
        for(let i=0;i<ticks;i++)step(1/60);
        render(.03);hud(lastHud+100);
        const a=Math.PI*(.75+1.5*brakePressure()/600);
        const [r,g]=pixel(panels[0],192+55*Math.cos(a),112+55*Math.sin(a));
        const [,,b]=pixel(panels[1],17+Math.round(350*S.v*3.6/120),157);
        if(r-g<65||b<220||desk.speed!==Math.round(S.v*3.6)||desk.bc!==brakePressure()){
          throw Error('Instrument mismatch at '+S.v*3.6+' km/h, '+desk.bc+' kPa');
        }
        return [desk.speed,desk.bc];
      }
      Object.assign(S,{pos:100,next:1,t:30,doors:false,depOK:true,paused:false,curF:0,v:0});
      const drive=[advance(5,240),advance(5,120),advance(-4,120),advance(-9,90),advance(5,120)];

      // Capture two distinct efforts at the same brake notch, then seek between them.
      Object.assign(S,{t:0,notch:-4,curF:-.1});
      runBook.start({mode:'regular'});
      Object.assign(S,{t:2,curF:-.5});
      const area=document.createElement('div');
      runBook.pause(area);area.querySelector('button').click();
      const tape=load('railTape_hualien',null);
      await runBook.replay();
      const bar=$('reelTime');
      bar.value=1000;bar.dispatchEvent(new Event('input'));
      const interpolated=S.curF;
      $('filmExit').click();
      tape.version=1;
      for(const row of tape.samples)row.pop();
      localStorage.setItem('railTape_hualien',JSON.stringify(tape));
      await runBook.replay();
      const legacy=brakePressure();
      $('filmExit').click();

      // A fractional change must move the analogue hand even if both
      // digital readings still round to 20. Repeating a frame should be free.
      configureTrain(TRAINS.hualien.find(t=>t.key==='emu500'));
      const versions=[20,20.45,20.45].map(speed=>{
        S.v=speed/3.6;desk.update(.03);
        return panels[1].version;
      });
      return {drive,interpolated,legacy,versions};
    });
    const {drive,interpolated,legacy,versions}=result;
    assert.ok(drive[1][0]>drive[0][0]&&drive[1][1]===0);
    assert.ok(drive[2][1]>0&&drive[3][1]>drive[2][1]&&drive[4][1]===0);
    assert.equal(interpolated,-.3);
    assert.ok(legacy>0);
    assert.ok(versions[1]>versions[0]&&versions[1]===versions[2]);
    assert.deepEqual(errors,[]);
    console.log('Cab speed, brake cylinder, texture cache and replay OK',result);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
