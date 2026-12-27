// Isolate the time bar from MapLibre and all network services.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const read = file => readFileSync(__dirname + '/../' + file,'utf8');

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({hasTouch:true});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route('**/*', route => { errors.push(route.request().url()); return route.abort(); });
    const el = selector => page.locator(selector);
    const range = el('#tDayPanel input');
    for (const [lang, prefix] of ['','en/','ja/'].entries()) {
      const html = read(prefix + 'live/index.html');
      const bar = html.match(/<div class="timebar"[\s\S]*?<\/div>\s*<\/div>/)[0];
      await page.setViewportSize({width:320,height:640});
      await page.setContent(`<body class="live"><main>${bar}</main></body>`);
      for (const css of ['live','live-film','live-traffic','live-shell','live-timeline']) await page.addStyleTag({content:read('css/'+css+'.css')});
      for (const js of ['rail-data','live-timeline']) await page.addScriptTag({content:read('js/'+js+'.js')});
      await page.evaluate(lang => {
        const more = document.getElementById('tMore');
        more.onclick = () => more.setAttribute('aria-expanded',String(more.closest('.timebar').classList.toggle('open')));
        const clock = document.getElementById('tClock');
        clock.textContent = '07:46';
        clock.onclick = () => more.click();
        const train = (dep, arr) => ({stops:[{dep},{arr}]});
        const state = window.state = {
          trains:{tra:[train(23*3600,86400+60),train(27000,28800)], thsr:[train(25200,32400)]},
          show:{tra:true, thsr:true}, sim:{on:false,x:1}, sec:28000,
          day:railData.serviceDate(), serviceDay:() => state.day, curSec:() => state.sec, hm:railData.hm, mapText:(...words)=>words[lang],
          setSim(sec,x) {
            state.sec = sec;
            Object.assign(state.sim,{on:true,x});
            document.getElementById('tLive').textContent = ['回到即時','Go live','現在に戻る'][lang];
            document.getElementById('tClock').textContent = state.hm(sec);
          },
        };
        liveTimeline.attach(state);
      }, lang);
      assert.ok(await el('#tSlider').isHidden());
      const ribbon = el('#tFlow path');
      const bothLines = await ribbon.getAttribute('d');
      assert.ok(bothLines.length > 200 && !bothLines.includes('NaN'));
      await el('#tClock').tap();
      assert.equal(await el('#tMore').getAttribute('aria-expanded'),'true');
      assert.ok(await el('#tSlider').isVisible());
      await el('#tMore').tap();
      assert.ok(await el('#tDayPanel').isHidden());
      assert.ok(await el('#tSlider').isHidden());
      await el('#tDay svg').tap();
      assert.equal(await el('.td-bars span').count(),48);
      assert.match(await range.getAttribute('aria-valuetext'),/07:30 · 2 /);
      await range.press('ArrowRight');
      assert.match(await range.getAttribute('aria-valuetext'),/08:00 · 1 /);
      await range.press('Home');
      assert.match(await range.getAttribute('aria-valuetext'),/00:00 · 1 /);
      await page.evaluate(() => {state.sim.x=10; liveTimeline.refresh();});
      await range.press('Space');
      assert.equal(await page.evaluate(()=>state.sim.x),0);
      await el('#tPause').click();
      assert.equal(await page.evaluate(()=>state.sim.x),10);
      for (const [width,height] of [[320,568],[360,720],[390,844],[510,720],[667,375],[768,900],[1280,810]]) {
        await page.setViewportSize({width,height});
        assert.ok(await el('.timebar').evaluate(n => n.scrollWidth <= n.clientWidth + 1),prefix + width);
        for (const selector of ['#tSlider','#tDay','#tPause','.speed [data-x="1"]','.speed [data-x="60"]']) {
          assert.ok(await el(selector).evaluate(n => {
            const {left,top,width,height} = n.getBoundingClientRect();
            return width >= 24 && n.contains(document.elementFromPoint(left+width/2,top+height/2));
          }),prefix + width + ' ' + selector);
        }
        const {width:w} = await range.boundingBox();
        await range.tap({position:{x:w*15.5/48,y:35}});
        assert.equal(await page.evaluate(()=>state.sec),27000,prefix+width);
        await range.press('End');
        assert.equal(await page.evaluate(()=>state.sec),84600);
      }
      await page.evaluate(() => {state.show.tra=false; liveTimeline.refresh();});
      assert.match(await range.getAttribute('aria-valuetext'),/23:30 · 0 /);
      assert.notEqual(await ribbon.getAttribute('d'),bothLines);
      await page.evaluate(() => {state.trains.thsr=[]; liveTimeline.refresh();});
      assert.ok(await el('.td-empty').isVisible());
      assert.equal(await ribbon.getAttribute('d'),null);
      await page.evaluate(() => {state.show.tra=true;state.sim.sample={};liveTimeline.refresh();});
      assert.ok(await el('.td-empty').isVisible());
      await page.evaluate(() => {delete state.sim.sample;state.day='2020-01-01';liveTimeline.refresh();});
      assert.ok(await el('.td-empty').isVisible());
      assert.equal(await ribbon.getAttribute('d'),null);
      await page.evaluate(() => {state.day=railData.serviceDate();liveTimeline.refresh();});
      assert.ok(await range.isVisible());
      await page.keyboard.press('Escape');
      assert.ok(await el('#tDayPanel').isHidden());
    }
    assert.deepEqual(errors,[]);
    console.log('Timeline: 3 languages, 7 viewports, mobile shell, touch, keyboard, layers, midnight, pause and missing data OK');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; });
