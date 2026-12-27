// Local DOM + intercepted responses only. Do not contact MET Norway or TDX.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');
const read = f => readFileSync(__dirname+'/../'+f, 'utf8');

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({hasTouch:true, timezoneId:'America/Los_Angeles'});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await page.route('**/*', route => {errors.push(route.request().url()); return route.abort();});
    const tools = read('live/index.html').match(/<div id="stationTools"[\s\S]*?<\/div>\s*<\/div>/)[0];
    const el = s => page.locator(s);
    const count = () => page.evaluate(() => window.calls.length);
    const click = () => el('#stationWeather').tap();
    const loaded = () => el('#weatherDialog table').waitFor();
    const close = () => el('#weatherDialog button').tap();
    const status = el('#weatherDialog [role=status]');
    for (let lang = 0; lang < 3; lang++) {
      await page.setContent(`<body class="live"><main><section id="board" class="follow board">${tools}</section></main></body>`);
      for (const css of ['live','live-film','live-traffic','live-shell','live-weather']) await page.addStyleTag({content:read('css/'+css+'.css')});
      await page.addScriptTag({content:read('js/live-weather.js')});
      await page.evaluate(lang => {
        window.calls = [];
        const start = Date.parse('2026-12-27T15:00:00Z');
        window.now = start + 1200000;
        Date.now = () => window.now;
        const current = (temp) => new Response(JSON.stringify({properties:{
          meta:{updated_at:new Date(start).toISOString()},
          timeseries:Array.from({length:12},(_,i)=>({
            time:new Date(start+i*3600000).toISOString(),
            data:{instant:{details:{air_temperature:temp,wind_speed:2.3}},
              next_1_hours:{details:{precipitation_amount:i===0?null:1.4},summary:{symbol_code:'rain'}}}
          }))
        }}));
        navigator.geolocation.getCurrentPosition = navigator.geolocation.watchPosition = () => {throw Error('device location requested');};
        window.fetch = async (url,init) => {
          window.calls.push([url,init.credentials,init.referrerPolicy,init.redirect]);
          if (url.includes('lon=121.000')) return new Promise(resolve => {window.finish=()=>resolve(current(12));});
          if (url.includes('lon=120.000')) return new Response('',{status:429,headers:{'Retry-After':'1800'}});
          if (url.includes('lon=119.000')) return new Response('invalid');
          return current(28);
        };
        document.querySelector('#pinStation span').textContent = ['已釘選','Saved','保存済み'][lang];
        document.querySelector('#nearbyLines').innerHTML = '<button>THSR</button><button>BL11</button>';
        window.openBoard = (lon,name='Taipei') => liveWeather.station({
          sys:'tra',id:String(lon),name,lon,lat:25.04776,mapText:(...words)=>words[lang]
        });
        openBoard(121.51647);
      },lang);
      assert.equal(await count(),0);
      await click();
      await loaded();
      assert.deepEqual(await page.evaluate(()=>window.calls),[
        ['https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=25.048&lon=121.516','omit','no-referrer','error']
      ]);
      assert.equal(await el('#weatherDialog tbody tr').count(),6);
      assert.match(await status.innerText(),/12\/27 23:00 UTC\+8/);
      assert.match(await el('#weatherDialog tbody tr').first().innerText(),/23:00.*—/);
      assert.match(await el('#weatherDialog tbody tr').nth(1).innerText(),/12\/28\s+00:00.*1\.4 mm/);
      for (const [width,height] of [[320,568],[390,844],[667,320],[1280,820]]) {
        await page.setViewportSize({width,height});
        for (const selector of ['#weatherDialog','#stationTools']) {
          const sizes = await el(selector).evaluate(n=>[n.clientWidth,n.scrollWidth]);
          assert.ok(sizes[0]>=sizes[1]-1,[lang,width,selector,sizes].join(' '));
        }
      }
      await page.keyboard.press('Escape');
      await click();
      assert.equal(await count(),1);
      await close();
      await page.evaluate(() => openBoard(121,'B'));
      await click();
      await close();
      await click();
      assert.equal(await count(),2);
      await page.evaluate(()=>openBoard(121.51647,'New <b>Station</b>'));
      await click();
      await loaded();
      await page.evaluate(()=>window.finish());
      assert.match(await el('#weatherTitle').textContent(),/New <b>Station/);
      assert.match(await el('#weatherDialog tbody').innerText(),/28°C/);
      await close();
      await page.evaluate(() => {window.now+=3600000;});
      await click();
      assert.equal(await count(),3);
      await close();
      await page.evaluate(() => openBoard(119));
      await click();
      assert.ok(await el('#weatherDialog table').isHidden());
      await close();
      await page.evaluate(() => openBoard(120));
      await click();
      assert.match(await status.innerText(),/12\/28 00:50/);
      await close();
      await page.evaluate(() => openBoard(122));
      await click();
      assert.match(await status.innerText(),/12\/28 00:50/);
      assert.equal(await count(),5);
      await close();
      await page.evaluate(() => openBoard(null));
      assert.ok(await el('#stationWeather').isHidden());
    }
    assert.deepEqual(errors,[]);
    console.log('Station forecasts: 3 languages, 4 viewports, opt-in, Taipei time, cache, race, errors and cooldown OK');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
