// node tools/test_live_shortcuts.cjs http://127.0.0.1:8161 [screenshot-dir] --offline
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {base,screenshots,offline,setupOffline} = require('./live_test_fixtures.cjs');
const {randomTrain} = require('./live_test_controls.cjs');
assert(offline,'Use the local timetable fixture');
(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    for (const [width,height,prefix] of [[390,844,''],[320,568,'/en'],[360,680,'/ja'],[1280,720,''],[1140,760,'/en']]) {
      const page = await browser.newPage({viewport:{width,height},hasTouch:width<760,reducedMotion:'reduce',locale:'zh-TW',serviceWorkers:'block'});
      const errors=[];
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
      page.setDefaultTimeout(10000);
      await setupOffline(page);
      await page.addInitScript(()=>{
        localStorage.setItem('live-commutes',JSON.stringify([[{tra:'1000'},{tra:'1020'}]]));
        // First station has no departures, so the second pin should be used.
        localStorage.setItem('live-stations',JSON.stringify([{sys:'tra',id:'5170'},{sys:'thsr',id:'1040'}]));
        window.located=0;
        Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok){
          ++window.located;
          ok({coords:{latitude:25.0478,longitude:121.517,accuracy:30}});
        }}});
      });
      const el = sel=>page.locator(sel);
      await page.goto(base+prefix+'/live/?t=10:00&x=0',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>Number(document.querySelector('#sThsr').textContent)>0);
      assert.equal(await page.evaluate(()=>window.located),0);
      if (screenshots) await page.screenshot({path:join(screenshots,'shortcuts-'+width+'.jpg'),quality:94});
      assert.equal(await el('#quickTrips,#quickTrain').count(),0);
      assert.ok(await el('#randomF').isHidden());
      if(width<=760){
        assert.equal(await el('#departPreview').isVisible(),false);
        for(const sel of ['#locate','.tabs [data-tab=info]','.tabs [data-tab=trip]']) {
          const result = await el(sel).evaluate(n=>{
            const r=n.getBoundingClientRect();
            return {visible:n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
              fits:r.height>=40&&n.clientWidth+1>=n.scrollWidth,text:n.innerText.trim()};
          });
          assert(result.visible && result.fits && result.text,sel+' '+width+' '+JSON.stringify(result));
        }
        await el('#locate').tap();
        await el('#nearPanel').waitFor();
        assert.equal(await page.evaluate(()=>window.located),1);
        await el('#nearClose').tap();
        await el('.tabs [data-tab=trip]').tap();
        if (!await el('.commute').evaluate(n=>n.open)) await el('.commute summary').tap();
        await el('.commute[open] button').first().waitFor();
        await randomTrain(page);
        await el('#follow').waitFor();
        assert.equal(await el('#overviewMore').isVisible(),false);
      } else {
        const preview=el('#departPreview');
        await preview.waitFor();
        assert.match(await preview.innerText(),/台中|臺中|Taichung/);
        assert.match(await preview.innerText(),/10:\d\d/);
        await preview.click();
        await el('#board').waitFor();
        assert(page.url().endsWith('#st-thsr-1040'));
      }
      assert.deepEqual(errors,[]);
      console.log(width,prefix,'ok');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
