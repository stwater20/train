// node tools/test_live_loading.cjs http://127.0.0.1:8191 [screenshots] --offline
'use strict';
const {chromium} = require('playwright');
const {base,screenshots,setupOffline,offline} = require('./live_test_fixtures.cjs');
const {playTool} = require('./live_test_controls.cjs');
const {join} = require('node:path');
const assert = require('node:assert/strict');
assert(offline,'Only runs with --offline');
(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
    p.setDefaultTimeout(25000);
    const errors=[],roads=[],net=[];
    await setupOffline(p);
    const snap = async name => {if(screenshots) await p.screenshot({path:join(screenshots,name+'.jpg'),quality:93,scale:'css'});};
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.on('request',r=>{
      const url=r.url();
      if(/\/layers\/|GetBusData|\/(bus-routes|freeways)\.json/.test(url)) roads.push(url);
      if(url.includes('/live/net.json'))net.push(url);
    });
    let allow;
    const gate = new Promise(resolve=>{allow=resolve;});
    await p.route('**/live/net.json*',async r=>{await gate;await r.continue();},{times:1});
    await p.addInitScript(()=>{
      window.draws=0;
      const clear=CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect=function(...args){
        if(this.canvas.id==='trains')window.draws++;
        return clear.apply(this,args);
      };
    });
    await p.goto(base+'/live/?t=10:00&x=0',{waitUntil:'domcontentloaded'});
    await p.locator('#loading[data-step="2"]').waitFor();
    await p.locator('#loading img').evaluate(img=>img.decode());
    await snap('loading');
    // Slow networks may recover after the retry button is displayed.
    await p.locator('#loading button').waitFor();
    assert.ok((await p.innerText('#loading p')).includes('等候'));
    await snap('slow');
    allow();
    await p.waitForFunction(()=>Number(document.querySelector('#sTra').textContent)>0&&Number(document.querySelector('#sThsr').textContent)>0);
    assert.ok(await p.isHidden('#loading'));
    assert.equal(await p.getAttribute('#loading','data-step'),'3');
    assert.equal(await p.evaluate(()=>document.getElementById('trains').width),780);
    await p.evaluate(()=>{window.draws=0;});
    await p.waitForTimeout(1600);
    const idle = await p.evaluate(()=>window.draws);
    assert.ok(idle>0 && idle<9,'Idle overview redraws: '+idle);
    await playTool(p,'#replayOpening');
    await p.waitForSelector('#railOpening[open]');
    await p.evaluate(()=>{window.draws=0;});
    await p.waitForTimeout(750);
    assert.equal(await p.evaluate(()=>window.draws),0);
    await p.click('#skipOpening');
    await p.waitForSelector('#railOpening',{state:'detached'});
    await p.waitForFunction(()=>window.draws>0);
    await p.tap('#layerBtn');
    await p.tap('#layerClose');
    await playTool(p,'#replayOpening');
    await p.tap('#watchFilm');
    await p.waitForFunction(()=>window.liveFilm?.target);
    await p.tap('#filmExit');
    await p.waitForFunction(()=>!window.liveFilm.active);
    assert.equal(net.length,1);
    assert.equal(roads.length,0);
    for(const [prefix,reason] of [['','無法開啟地圖'],['/en','Map unavailable'],['/ja','地図を開けません']]){
      await p.route('**/js/live.js*',r=>r.abort(),{times:1});
      await p.goto(base+prefix+'/live/?t=10:00');
      await p.waitForSelector('#loading.trouble button');
      assert.equal(await p.innerText('#loading strong'),reason);
    }
    assert.deepEqual(errors,[]);
    console.log('Slow map, recovery, overview pacing, replay, opening to film and localized failure states OK.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
