// Exercise a cold cache and rejected timetable responses, even outside operating hours.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page = await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    const base = process.argv[2] || 'http://127.0.0.1:8128';
    let requests = 0;
    await page.route('https://rail-api.sectools.tw/**', r => {
      if (r.request().url().includes('/Today')) requests++;
      return r.fulfill({status:502,json:{status:429}});
    });
    const sample = require('../live/timetable.json');
    const url = base + '/live/?t=10:00';
    await page.route('**/live/timetable.json',r=>r.fulfill({json:{...sample,date:'2025-10-10'}}));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    const get = s => page.locator(s);
    await get('#filmStart').click();
    await get('#filmTry').waitFor();
    assert.ok(await get('.filmWait.busy').count() === 0);
    const before = requests;
    await get('#filmTry').click();
    await get('#filmTry').waitFor();
    assert.ok(requests > before);
    await get('#filmPeak').click();
    await page.waitForFunction(()=>window.liveFilm.target);
    assert.match(await get('#filmInfo').innerText(),/2025-10-10 範例回放/);
    await get('#filmExit').click();
    assert.match(await get('#tClock').innerText(),/^10:00/);
    assert.ok((await get('#sTra').innerText()|0) === 0);
    await page.unroute('**/live/timetable.json');
    const date = await page.evaluate(()=>new Date(Date.now()+28800000).toISOString().slice(0,10));
    await page.route('**/live/timetable.json',r=>r.fulfill({json:{...sample,date}}));
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>Number(document.querySelector('#sTra').textContent)>0);
    assert.ok(Number(await get('#sThsr').innerText())>0);
    assert.deepEqual(errors,[]);
    console.log('Cold start, retries, dated fallback and restored time OK');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
