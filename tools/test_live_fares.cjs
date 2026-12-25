// node tools/test_live_fares.cjs — all requests are intercepted, including the map and TDX.
'use strict';
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {chromium} = require('playwright');
const {fares} = require('./live_od.json');
assert.deepEqual(require('../live/fares.json'), fares, 'Regenerate the static index with python3 tools/build_live_od.py');

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}, locale:'zh-TW', serviceWorkers:'block'});
    const calls = [], errors = [];
    let indexes = 0;
    page.on('pageerror', e => errors.push(e.stack));
    page.setDefaultTimeout(6000);
    const el = s => page.locator(s);
    await page.addInitScript(() => {
      const date = new Date(Date.now()+28800000).toISOString().slice(0,10);
      const trains = (id, a, b) => [0,1].map(dir => [String(id+dir),'3','自強',dir,'起點','終點',
        [[dir ? b : a,'10:10','10:10'],[dir ? a : b,'11:15','11:15']]]);
      const data = {tra:[...trains(100,'1000','4400'), ...trains(200,'0990','1000'), ...trains(400,'0990','1020')], thsr:trains(300,'1000','1070')};
      for (const [sys,rows] of Object.entries(data))
        localStorage.setItem('live-day-'+sys, JSON.stringify({date,rows,saved:Date.now()}));
      window.maplibregl = {Map:class {
        on(event,fn) { if (event === 'load') fn(); }
        once(event,fn) { if (event === 'style.load') fn(); }
        getLayer() {} getSource() {} addSource() {} addLayer() {} fitBounds() {}
        getCenter() { return {toArray:()=>[120.92,23.75]}; }
        getZoom() { return 5; } project() { return {x:-100,y:-100}; }
      }, LngLatBounds:class { extend() {} }};
    });
    await page.route('**/*', r => {
      const {hostname,pathname} = new URL(r.request().url());
      if (hostname === 'rail-api.sectools.tw') {
        calls.push(pathname);
        if (pathname.endsWith('/1020')) return r.fulfill({status:503, headers:{'Retry-After':'120'}, json:{status:429}});
        return r.fulfill({json:{ODFares:[{TrainType:3,Direction:0,Fares:[{TicketType:1,FareClass:1,Price:45}]}]}});
      }
      if (hostname !== 'example.test') return r.abort();
      if (pathname === '/live/fares.json') indexes++;
      if (pathname === '/live/' || /^\/(js\/(live|rail-data)\.js|live\/(net|fares)\.json|css\/[\w-]+\.css)$/.test(pathname))
        return r.fulfill({path:join(__dirname,'..',pathname === '/live/' ? 'live/index.html' : pathname)});
      return r.abort();
    });
    await page.goto('https://example.test/live/?t=10:00&from=台北&to=高雄&depart=10:00');
    const price = sys => el('.triplist [data-sys="'+sys+'"] .cost');
    for (const width of [390,1280]) {
      await page.setViewportSize({width,height:844});
      await el('.trip-source').filter({hasText:'全票參考價'}).waitFor();
      assert.equal(await price('tra').innerText(), 'NT$ '+fares['tra-1000-4400']['3'][0].toLocaleString('en-US'));
      assert.equal(await price('thsr').innerText(), 'NT$ '+fares['thsr-1000-1070'].std.toLocaleString('en-US'));
      assert.equal(await el('#tripFare').count(),0);
      await el('#tSwap').click();
    }
    await el('#tTo').fill('松山');
    await el('#trip .when button').click();
    await el('#tripFare').waitFor();
    assert.deepEqual(calls, [], 'shared links, swaps and missing prices must not query TDX');
    await el('#tripFare').click();
    await price('tra').filter({hasText:'NT$ 45'}).waitFor();
    await el('#tSwap').click();
    await price('tra').filter({hasText:'NT$ 45'}).waitFor();
    assert.deepEqual(calls,['/v3/Rail/TRA/ODFare/0990/to/1000']);
    await el('#tTo').fill('板橋');
    await el('#trip .when button').click();
    await el('#tripFare').click();
    await price('tra').filter({hasText:'暫無票價'}).waitFor();
    await el('#tSwap').click();
    await price('tra').filter({hasText:'暫無票價'}).waitFor();
    assert.equal(await el('#tripFare').count(),0);
    assert.deepEqual(calls,['/v3/Rail/TRA/ODFare/0990/to/1000','/v3/Rail/TRA/ODFare/0990/to/1020']);
    assert.equal(indexes,1);
    assert.deepEqual(errors,[]);
    console.log('Static fares, both directions, deliberate lookup and reuse passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
