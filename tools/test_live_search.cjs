// MAPLIBRE_DIST=/path/to/dist node tools/test_live_search.cjs --offline
// Set LIVE_SEARCH_BASELINE to an older live.js file to compare the same searches.
'use strict';
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {chromium} = require('playwright');
const {base,offline,setupOffline} = require('./live_test_fixtures.cjs');
const tt = require('../live/timetable.json');
const baseline = process.env.LIVE_SEARCH_BASELINE;
const origin = new URL(base).origin;
const queries = [
  '1','12','123','1234','０１０８','台鐵 １７６ 次',
  '台','台北','臺北站','t','tai','Taipei','花','花蓮','BR23','區間',
  '台北到花','台北到花蓮','台北から花蓮まで','Taipei to Hualien','高鐵 台北 → 高雄','xxxx'
];

async function run(browser,lang,width) {
  const page = await browser.newPage({viewport:{width,height:844},hasTouch:true,
    reducedMotion:'reduce',locale:lang,serviceWorkers:'block'});
  const errors = [], calls = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{ if (new URL(r.url()).hostname==='rail-api.sectools.tw') calls.push(r.url()); });
  let snapshots = 0;
  page.setDefaultTimeout(7000);
  await setupOffline(page);
  await page.addInitScript(()=>{
    // Enter a service as soon as the search box becomes usable. Observe the
    // first result in the DOM without adding a Playwright polling interval.
    document.addEventListener('DOMContentLoaded',()=>{
      const box = document.getElementById('loading'), q = document.getElementById('q');
      const observer = new MutationObserver(()=>{
        if (!box.hidden) return;
        if (window.searchStart == null) {
          window.searchStart = performance.now();
          q.focus();
          q.value = 'THSR 0108';
          q.dispatchEvent(new InputEvent('input',{bubbles:true}));
        }
        if (document.querySelector('#matches .thsr.service')) {
          window.firstResult = performance.now()-window.searchStart;
          observer.disconnect();
        }
      });
      observer.observe(box,{attributes:true,attributeFilter:['hidden']});
      observer.observe(document.getElementById('matches'),{childList:true});
    });
  });
  await page.route(origin+'/**',r=>{
    const path = new URL(r.request().url()).pathname;
    if (path==='/live/timetable.json') snapshots++;
    if (baseline && path==='/js/live.js') return r.fulfill({path:baseline});
    return r.fulfill({path:join(__dirname,'..',path,path.endsWith('/')?'index.html':'')});
  });
  await page.goto(origin+(lang==='zh'?'':'/'+lang)+'/live/?t=10:00&x=0');
  await page.waitForFunction(()=>window.firstResult!=null && ['sTra','sThsr'].every(id=>Number(document.getElementById(id).textContent)>0));
  const input = page.locator('#q');
  const first = await page.evaluate(()=>Math.round(window.firstResult));
  await input.focus();
  // Warm up once. Force final layout even if the handler doesn't read it.
  // Median time for a full batch. This measures local input handling, excluding network and paint.
  const median = await input.evaluate((input,queries)=>{
    const list = document.getElementById('matches'), timings = [];
    for (let pass=0;pass<=13;pass++) {
      const start = performance.now();
      for (const q of queries) {
        input.value = q;
        input.dispatchEvent(new InputEvent('input',{bubbles:true}));
        void list.offsetHeight;
      }
      if (pass) timings.push(performance.now()-start);
    }
    return timings.sort((a,b)=>a-b)[6].toFixed(1);
  },queries);
  console.log(lang,width,'first THSR result',first+' ms',queries.length+' searches',median+' ms');
  if (!baseline) {
    const options = page.locator('#matches [role=option]');
    const match = async (query,kind,text) => {
      await input.fill(query);
      assert.ok(await options.first().evaluate((el,kind)=>el.classList.contains(kind),kind),query);
      assert.match(await options.first().innerText(),text,query);
    };
    await match('０１０８','thsr',/0108/);
    await input.press('Enter');
    assert.equal(new URL(page.url()).hash,'#thsr-0108');
    await match('108','tra',/108/);
    await input.press('Enter');
    assert.equal(new URL(page.url()).hash,'#tra-108');
    await match('台鐵 自強號 １７６ 次','tra',/176/);
    await match('Train No. 176','tra',/176/);
    await match('台湾高鉄 108 列車','thsr',/0108/);
    await match('高鐵高雄','thsr',/左營|Zuoying/i);
    await match('R10','trtc',/R10/);
    await match('台北 台中','route',/→/);
    await match('THSR Taipei Kaohsiung','route',/THSR Taipei → Kaohsiung/);
    await match('Taipei-Hualien','route',/→/);
    await match('台北から花蓮まで','route',/→/);
    await match('Taipei Main Station','tra',/臺北|台北|Taipei/);
    await input.fill('1234');
    assert.deepEqual(await options.evaluateAll(rows=>rows.map(row=>row.classList[0])),['tra','thsr']);
    await input.press('Enter');
    assert.equal(new URL(page.url()).hash,'#tra-108','identical numbers require an operator');
    assert.ok(await page.locator('#matches .search-hint').isVisible());
    assert.ok(await page.locator('#matches').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await input.press('ArrowDown');
    await input.press('ArrowDown');
    await input.press('Enter');
    assert.equal(new URL(page.url()).hash,'#thsr-1234');
    await input.fill('台北');
    await input.press('ArrowDown');
    await input.evaluate(q=>{
      q.dispatchEvent(new CompositionEvent('compositionstart'));
      q.value='台';
      q.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
      q.form.requestSubmit();
    });
    assert.equal(new URL(page.url()).hash,'#thsr-1234','IME conversion must not open a station');
    assert.ok(await page.locator('#matches').isHidden());
    await input.evaluate(q=>{q.value='台中';q.dispatchEvent(new CompositionEvent('compositionend'));});
    await options.first().tap();
    assert.equal(new URL(page.url()).hash,'#st-tra-3300');
    await input.fill('Taipei-Hualien');
    await input.press('Enter');
    await page.locator('#tripOut [data-sys=tra]').first().waitFor();
    assert.equal(await page.locator('#tripOut [data-sys=thsr]').count(),0);
  }
  // Repeat the same first search with today's records already cached, as on
  // a return visit. This must not fetch a timetable or a live report.
  await page.evaluate(async()=>{
    const tt = await window.railData.timetableSnapshot();
    for (const sys of ['tra','thsr']) localStorage.setItem('live-day-'+sys,JSON.stringify({date:tt.date,rows:tt[sys]}));
  });
  snapshots = 0;
  await page.goto(origin+(lang==='zh'?'':'/'+lang)+'/live/?t=10:00&x=0');
  await page.waitForFunction(()=>window.firstResult!=null);
  console.log(lang,width,'cached THSR result',await page.evaluate(()=>Math.round(window.firstResult))+' ms');
  assert.equal(snapshots,0);
  assert.deepEqual(calls,[]);
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  assert.ok(offline,'Run with --offline');
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    console.log(baseline?'Baseline':'Current',tt.tra.length+tt.thsr.length,'trains');
    for(const [lang,width] of [['zh',390],['en',320],['ja',1280]]) await run(browser,lang,width);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
