// MAPLIBRE_DIST=/path/to/dist node tools/test_live_mobile.cjs --offline
// Chrome touch events and generated pages. No server or real service requests.
'use strict';
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {chromium} = require('playwright');
const {base,offline,setupOffline} = require('./live_test_fixtures.cjs');
const {tra} = require('../live/timetable.json');
assert(offline, 'Use --offline with local MapLibre assets');

// Send many moves in one frame to check batching without relying on wall-clock timings.
async function burst(page) {
  const grip = page.locator('#fold'), box = await grip.boundingBox();
  const x = box.width / 2, y = box.y + 10;
  await page.mouse.move(x,y);
  await page.mouse.down();
  const result = await grip.evaluate(async (grip, y) => {
    const sheet = grip.parentElement, h = sheet.offsetHeight;
    const nodes = [sheet, document.getElementById('map'), document.querySelector('header')];
    const {get} = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    let reads = 0, writes = 0;
    for (const node of nodes) Object.defineProperty(node, 'offsetHeight', {
      configurable:true, get() { reads++; return get.call(this); }
    });
    const observer = new MutationObserver(changes => writes += changes.length);
    observer.observe(sheet,{attributes:true,attributeFilter:['style']});
    for (let i=1; i<=90; i++) grip.dispatchEvent(new PointerEvent('pointermove', {
      pointerId:1, pointerType:'mouse', isPrimary:true, clientY:y-i*5, bubbles:true
    }));
    for (const node of nodes) delete node.offsetHeight;
    await new Promise(resolve => requestAnimationFrame(resolve));
    writes += observer.takeRecords().length;
    observer.disconnect();
    return {reads,writes,travel:sheet.offsetHeight-h};
  }, y);
  console.log('90 pointermove events',result);
  assert.deepEqual(result,{reads:0,writes:1,travel:450});
  await page.mouse.move(x,y-450);
  await page.waitForTimeout(100); // A pause before release should discard momentum.
  await page.mouse.up();
  await page.locator('#side:not(.tall,.folded,.dragging)').waitFor();
  await grip.tap();
  await page.locator('#side.folded').waitFor();
}

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      reducedMotion:'reduce',locale:'zh-TW',serviceWorkers:'block'});
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await setupOffline(page);
    const root = new URL(base).origin;
    await page.route(root+'/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:join(__dirname,'..',path,path.endsWith('/')?'index.html':'')});
    });
    const el = s => page.locator(s);
    const client = await page.context().newCDPSession(page);
    const touch = (type, touchPoints=[]) => client.send('Input.dispatchTouchEvent',{type,touchPoints});
    async function drag(selector,y,cancel=false) {
      const handle = await el(selector).boundingBox();
      const x = handle.x + handle.width/2;
      await touch('touchStart',[{x,y:handle.y+10}]);
      await touch('touchMove',[{x,y}]);
      await el('.dragging').waitFor();
      await touch(cancel?'touchCancel':'touchEnd');
      await el('.dragging').waitFor({state:'detached'});
      assert.equal(await el(selector).evaluate(grip => grip.parentElement.style.height),'');
    }
    await page.goto(root+'/live/');
    await page.waitForFunction(() => Number(document.getElementById('sTra').textContent)>0);
    await burst(page);
    await drag('#fold',110,true);
    assert.equal(await el('#fold').getAttribute('aria-expanded'),'false');
    await el('#fold').press('Enter');
    assert.equal(await el('#fold').getAttribute('aria-expanded'),'true');
    await drag('#fold',90);
    await el('#side.tall').waitFor();
    const box = await el('#fold').boundingBox();
    await page.mouse.move(160,box.y+10); await page.mouse.down(); await page.mouse.move(160,390);
    await el('#side.dragging').waitFor();
    await page.setViewportSize({width:844,height:390});
    await el('#side.dragging').waitFor({state:'detached'});
    await page.mouse.up();
    assert.equal(await el('#side').evaluate(n=>n.style.height),'');

    const train = tra.find(t => /^\d{3,4}$/.test(t[0]) && t.at(-1).length>=10 &&
      t.at(-1)[3][2]<'10:00' && t.at(-1).at(-4)[1]>'10:00');
    for (const [lang,width,height] of [['',390,844],['/en',320,568],['/ja',375,667]]) {
      await page.setViewportSize({width,height});
      await page.goto(root+lang+'/live/#st-tra-1000');
      await el('#bList li[data-no]').first().waitFor();
      const scroll = await el('#bList').evaluate(n => { n.scrollTop=100; return n.scrollTop; });
      assert(scroll>0);
      await drag('#board .grip',height-30);
      await el('#board.low').waitFor();
      assert(await el('#board').evaluate(n => n.scrollHeight<=n.clientHeight+1));
      assert(await el('#board .segs').isHidden());
      await drag('#board .grip',110,true);
      await el('#board.low').waitFor();
      await el('#board .grip').tap();
      await el('#bList').waitFor();
      assert.equal(await el('#bList').evaluate(n=>n.scrollTop),scroll);
      await page.goto(root+lang+'/live/#tra-'+train[0]);
      await el('#fDetails').tap();
      await el('#followMore summary').tap();
      const accessible = await el('#follow').evaluate(panel => {
        panel.scrollTop=panel.scrollHeight;
        const grip=panel.querySelector('.grip'), box=grip.getBoundingClientRect();
        return panel.scrollTop>0 && box.y>=panel.getBoundingClientRect().y &&
          [0.05,0.5,0.95].every(f => document.elementFromPoint(box.x+box.width*f,box.y+10)===grip);
      });
      assert(accessible,lang+' grip reachable at the end of the stop sheet');
      await drag('#follow .grip',height-30);
      await el('#follow.low').waitFor();
      await el('#follow .grip').tap();
      await el('#follow:not(.low,.tall) #fBriefStation').waitFor();
      assert.equal(await page.evaluate(()=>scrollY),0);
    }
    assert.deepEqual(errors,[]);
    console.log('Touch cancellation and orientation passed. Board and stop sheets passed in zh/en/ja.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
