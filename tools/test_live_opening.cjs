// node tools/test_live_opening.cjs http://127.0.0.1:8128 --offline
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {base,offline,setupOffline} = require('./live_test_fixtures.cjs');
const {playTool} = require('./live_test_controls.cjs');
assert(offline,'Only runs with --offline');

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const errors = [];
  const key = 'live-opening-seen';
  const go = (page,path) => page.goto(base+path,{waitUntil:'domcontentloaded'});
  const newTab = async context => {
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror',e => errors.push(e.message));
    await setupOffline(page,{initialize:false});
    return page;
  };
  try {
    for (const [prefix,skip,links] of [
      ['', '直接看地圖', ['#tra-176','?from=臺北&to=臺中&depart=10:00']],
      ['/en', 'Skip to map', ['#st-tra-1000','?t=10:00&x=0','?layer=bus']],
      ['/ja', '地図へ', ['#st-trtc-BL12','?3d=1','?share=1']],
    ]) {
      const context = await browser.newContext({viewport:{width:320,height:640},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      const page = await newTab(context);
      const path = prefix+'/live/';
      for (const link of links) {
        await go(page,path+link);
        assert.equal(await page.locator('#railOpening').count(),0,link);
        assert.equal(await page.evaluate(k => localStorage.getItem(k)||sessionStorage.getItem(k),key),null,link);
      }
      await go(page,path);
      const action = page.locator('#railOpening[open] .openingActions button:first-child');
      assert.equal(await action.innerText(),skip);
      await action.tap();
      await page.locator('#q').tap();
      await page.keyboard.type('176');
      assert.equal(await page.inputValue('#q'),'176');
      await page.close();
      // A new tab has fresh session storage. Language changes share the same first visit.
      const next = await newTab(context);
      await go(next,prefix ? '/live/' : '/en/live/');
      assert.equal(await next.locator('#railOpening').count(),0);
      await context.close();
    }
    for (const blocked of [['localStorage'],['localStorage','sessionStorage']]) {
      const context = await browser.newContext({serviceWorkers:'block'});
      const page = await newTab(context);
      await page.addInitScript(names => {
        for (const name of names) Object.defineProperty(window,name,{
          get() { throw new DOMException('Storage denied','SecurityError'); },
        });
      },blocked);
      await go(page,'/live/');
      if (blocked.length === 1) {
        assert.equal(await page.evaluate(k => sessionStorage.getItem(k),key),'1');
        await page.click('#skipOpening');
        await page.reload({waitUntil:'domcontentloaded'});
      }
      assert.equal(await page.locator('#railOpening').count(),0);
      await playTool(page,'#replayOpening');
      await page.locator('#railOpening[open]').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#railOpening').waitFor({state:'detached'});
      await context.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Live opening OK across locales, deep links, new tabs and restricted storage');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
