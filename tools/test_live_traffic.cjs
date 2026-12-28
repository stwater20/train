// node tools/test_live_traffic.cjs [base URL] [screenshots/] [--offline]
// Without --offline, run against the production service during service hours.
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {base,screenshots,offline,setupOffline} = require('./live_test_fixtures.cjs');
(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:1360,height:840},locale:'zh-TW',colorScheme:'dark',serviceWorkers:offline?'block':'allow'});
  const el = s => page.locator(s);
  const click = s => el(s).click();
  const snap = async name => {
    if (screenshots) await page.screenshot({path:screenshots+name+'.jpg',quality:92});
  };
  const errors = [], requests=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('request',r=>{if(/\/layers\/|GetBusData|\/(bus-routes|freeways)\.json/.test(r.url())) requests.push(r.url());});
  page.on('console',e=>{if(e.type()==='error' && !e.text().includes('Failed to load resource'))console.log(e.text().slice(0,185));});
  const wait = t => page.waitForTimeout(t);
  page.setDefaultTimeout(24000);
  try {
    if (offline) await setupOffline(page);
    await page.addInitScript(()=>sessionStorage.setItem('live-opening-seen','1'));
    await page.goto(base+'/live/',{waitUntil:'domcontentloaded'});
    await el('#loading').waitFor({state:'hidden'});
    assert.equal(requests.length,0);
    await click('#layerBtn');
    assert.equal(requests.length,0);
    assert.ok(!await el('#t-bus').isChecked() && !await el('#t-road').isChecked());
    await click('#t-road');
    await click('#t-bus');
    await page.waitForFunction(()=>['bus','road'].every(k=>!/讀取|等待/.test(document.getElementById(k+'Status').textContent)));
    console.log(await el('#roadStatus').innerText(),await el('#busStatus').innerText());
    await wait(1500); await snap('layers');
    assert.match(await el('#roadStatus').innerText(),/[1-9]\d+ 路段/);
    assert.match(await el('#busStatus').innerText(),/[1-9]\d+ 輛/);
    if (offline) {
      assert.match(await el('#busStatus').innerText(),/^12 輛/,'discard stale, duplicate and off-duty reports');
      assert.equal(requests.filter(url=>url.includes('GetBusData')).length,2);
      assert.equal(requests.filter(url=>url.includes('/layers/bus/')).length,0,'local feeds need no TDX fallback');
    }
    console.log('Traffic requests',requests.map(u=>new URL(u).pathname));
    const loaded = requests.length;
    await click('#t-bus'); await click('#t-bus'); await wait(300);
    assert.equal(requests.length,loaded,'reuse fresh snapshots');
    await el('#roadName').selectOption({label:'國道1號'});
    await el('#roadDir').selectOption('SE');
    await el('#roadFind').fill('基隆');
    await el('#roadList button:enabled').first().click();
    await wait(1400);
    assert.match(await el('.trafficInfo').innerText(),/南下/);
    await snap('freeway');
    await click('#layerBtn');
    await el('#busFind').fill('2');
    await el('#busList button').first().click();
    await wait(1700);
    assert.match(await el('.trafficInfo').innerText(),/定位/);
    await snap('buses');
    await click('#theme');
    await wait(1800);
    await page.setViewportSize({width:390,height:844});
    await wait(650); await snap('traffic-phone');
    await click('#layerBtn');
    await el('#busFind').fill('');
    await el('#roadFind').fill('');
    await el('#roadName').selectOption('');
    await wait(200); await snap('layers-phone');
    await click('#t-bus');
    assert.ok(await el('#t-road').isChecked());
    await click('#layerClose');
    await click('#tMore');
    await click('.speed [data-x="10"]');
    await click('#layerBtn');
    await el('#layerReplay').waitFor();
    assert.ok(await el('#roadOptions').isHidden());
    await click('#layerReplay button');
    await el('#roadOptions').waitFor();
    assert.equal(requests.length,loaded,'use cache after replay');
    await click('#t-road');
    assert.ok(!await el('#t-bus').isChecked());
    await page.setViewportSize({width:320,height:640});
    await wait(400);
    assert.ok(await el('#layerPanel').evaluate(e=>e.scrollWidth <= e.clientWidth+1));
    await snap('layers-small');
    await click('#t-road');
    await click('#t-bus');
    await page.reload({waitUntil:'domcontentloaded'});
    await el('#loading').waitFor({state:'hidden'});
    assert.ok(!await el('#t-bus').isChecked() && !await el('#t-road').isChecked());
    assert.equal(requests.length,loaded,'fresh navigation must start with both layers off');
    let limits = 0;
    await page.route('**/layers/bus/Taichung', r=>{
      limits++;
      return r.fulfill({status:503,json:{status:429},headers:{'access-control-allow-origin':'*'}});
    });
    await click('#layerBtn');
    await el('#busArea').evaluate(s=>s.value='Taichung');
    await click('#t-bus');
    await page.waitForFunction(()=>document.querySelector('#busStatus').textContent.includes('達流量上限'));
    await click('#t-bus'); await click('#t-bus'); await wait(300);
    assert.equal(limits,1,'rate limit cooldown survives toggling the layer');
    assert.equal(errors.length,0);
    console.log('Traffic feeds, filters, details, toggles, mobile, theme and replay OK');
  } catch(e) { await snap('failed'); throw e; }
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
