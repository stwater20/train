// node tools/test_live_film.cjs http://127.0.0.1:8128 [screenshot-directory/] [--offline]
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function test() {
  const base = (process.argv[2] || 'http://127.0.0.1:8128') + '/live/';
  const browser = await chromium.launch({channel:'chrome', args:['--disable-audio-output','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const errors = [];
  try {
    const page = await browser.newPage({locale:'zh-TW',viewport:{width:1366,height:820}, colorScheme:'dark'});
    // Keep the local timetable valid even when testing without a live data connection.
    if (process.argv.includes('--offline')) {
      const {date} = require('../live/timetable.json');
      await require('./live_test_fixtures.cjs').setupOffline(page,{initialize:false});
      await page.clock.setFixedTime(new Date(date + 'T10:00:00+08:00'));
      await page.route('https://rail-api.sectools.tw/**', r => r.abort());
    }
    page.setDefaultTimeout(22000);
    const go = suffix => page.goto(base + suffix, {waitUntil:'domcontentloaded'});
    const el = selector => page.locator(selector);
    const click = selector => el(selector).click();
    const wait = ms => page.waitForTimeout(ms);
    const snap = async name => {
      if (process.argv[3] && process.argv[3] !== '--offline') await page.screenshot({path:process.argv[3] + name + '.jpg',quality:93});
    };
    const train = () => page.waitForFunction(() => window.liveFilm?.target);
    const checkBrand = async () => {
      const brand = el('#film .filmBrand');
      assert.equal(await brand.innerText(),'SecTools.tw');
      assert.equal(new URL(await brand.getAttribute('href')).hostname,'sectools.tw');
      assert.equal(await el('#film .filmHome').getAttribute('href'),'/');
      assert.ok(await brand.evaluate(a=>{
        const frame=a.getBoundingClientRect(), controls=[...a.parentNode.children].map(x=>x.getBoundingClientRect());
        return parseFloat(getComputedStyle(a).fontSize)>=(innerWidth>760?21:17) &&
          controls.every((r,i)=>r.left>=0 && r.right<=innerWidth && (!i || r.left>=controls[i-1].right)) &&
          a.contains(document.elementFromPoint(frame.x+frame.width/2,frame.y+frame.height/2));
      }),'Brand must remain readable and clear of the controls at '+page.viewportSize().width);
    };
    const playing = () => page.waitForFunction(() => {
      const audio = document.querySelector('#liveAudio');
      return !audio.paused && audio.currentTime > .1 && audio.readyState >= 2;
    });
    page.on('pageerror', e => {errors.push(e.message);console.error(e.stack);});
    page.on('requestfailed', r => {if (['script','document','media'].includes(r.resourceType())) console.log('failed',r.url(),r.failure());});
    let unblock;
    const gate = new Promise(resolve => { unblock = resolve; });
    const delayed = '**/js/live-opening.js*';
    await page.route(delayed, async r => { await gate; await r.continue(); });
    const first = go('');
    try {
      await el('#railOpening[open]').waitFor({timeout:5000});
      assert.ok(await page.evaluate(() => document.elementFromPoint(10,10).closest('#railOpening') !== null));
      await el('#skipOpening').click();
    } finally {
      unblock();
      await first;
      await page.unroute(delayed);
    }
    assert.equal(await el('#railOpening').count(),0, 'deferred scripts must not reopen the intro');
    await go('');
    assert.equal(await el('#railOpening').count(), 0);
    await click('#replayOpening');
    await el('#railOpening').waitFor();
    await click('#skipOpening');
    await go('?intro=1&t=10:00');
    await el('#railOpening').waitFor();
    assert.ok(await el('#liveAudio').evaluate(a => !a.src && a.paused));
    await wait(3450);
    await snap('opening');
    await click('#openingAudio');
    await playing();
    await click('#openingAudio');
    assert.ok(await el('#liveAudio').evaluate(a => a.paused));
    await click('#watchFilm');
    await train();
    assert.ok(await el('#liveAudio').evaluate(a => a.paused), 'respect sound preference');
    await wait(5300);
    await snap('film');
    await checkBrand();
    console.log('Cinema', await el('.filmCaption').innerText());
    const original = await el('#filmTitle').innerText();
    await click('#filmAngle');
    assert.match(await el('#filmAngle').innerText(),/跟車/);
    await click('#filmNext');
    await page.waitForFunction(prev => document.querySelector('#filmTitle').innerText !== prev, original);
    await click('#filmSound');
    await click('[data-track="2"]');
    await playing();
    const reactive = () => page.waitForFunction(() => liveBeat.on && liveBeat.strength > .08);
    const quiet = () => page.waitForFunction(() => !liveBeat.on && liveBeat.strength === 0);
    await reactive();
    await page.waitForFunction(() => document.querySelector('#mDot i').style.transform);
    await click('#scoreFx'); await quiet();
    assert.ok(await el('#liveAudio').evaluate(a => !a.paused));
    await click('#scoreFx'); await reactive();
    await page.emulateMedia({reducedMotion:'reduce'}); await quiet();
    await page.emulateMedia({reducedMotion:'no-preference'}); await reactive();
    await el('#liveAudio').evaluate(a => a.muted=true); await quiet();
    await el('#liveAudio').evaluate(a => a.muted=false); await reactive();
    assert.match(await el('#liveAudio').evaluate(a => a.src), /coast\.mp3/);
    await click('#scorePlay');
    await quiet();
    assert.ok(await el('#liveAudio').evaluate(a => a.paused));
    await click('#scoreAuto');
    await playing();
    await wait(1200);
    await snap('music');
    await checkBrand();
    await click('#scoreDJ');
    await page.waitForFunction(()=>liveBeat.dj && liveBeat.on && liveBeat.pulse > .4);
    await click('#filmSound');
    await click('#filmAngle');
    await wait(4800);
    await snap('dj');
    await checkBrand();
    await click('#filmDJ');
    assert.equal(await page.evaluate(()=>liveBeat.dj),false);
    await page.keyboard.press('Escape');
    assert.ok(await el('#film').isHidden());
    assert.ok(await el('#liveAudio').evaluate(a => a.paused));
    assert.ok(await el('#q').isVisible());
    assert.ok(page.url().includes('t=10:00'));

    await page.setViewportSize({width:390,height:844});
    await go('?intro=1&t=10:00');
    await wait(3500);
    await snap('opening-phone');
    await click('#skipOpening');
    await el('#railOpening').waitFor({state:'detached'});
    await page.waitForFunction(() => Number(document.querySelector('#sTra').textContent) > 0);
    await snap('overview-phone');
    await click('#filmStart');
    await train();
    await playing();
    await wait(5100);
    await snap('film-phone');
    await checkBrand();
    await page.setViewportSize({width:844,height:390});await wait(380);
    await checkBrand();await snap('film-landscape');
    await page.setViewportSize({width:390,height:844});
    await click('#filmExit');
    await el('#q').fill('高鐵');
    await el('#matches .thsr').first().click();
    if (await el('#bTitle').isVisible()) await el('#bList [data-no]').first().click();
    await click('#fDetails');
    await el('#fMovie').waitFor();
    const url = page.url();
    await snap('phone-follow');
    await click('#fMovie');
    await train();
    assert.equal(await page.evaluate(() => location.hash === '#' + liveFilm.target.sys + '-' + liveFilm.target.no), true);
    await click('#filmExit');
    assert.ok(await el('#follow').isVisible());
    assert.equal(page.url(),url);
    await page.setViewportSize({width:320,height:640});
    await page.emulateMedia({colorScheme:'light'});
    await go('?t=02:30');
    await el('#empty').waitFor();
    await click('#filmStart');
    await el('#filmPeak').waitFor();
    await playing();
    assert.match(await el('#liveAudio').evaluate(a => a.src), /coast\.mp3/);
    await snap('no-service');
    await click('#filmPeak');
    await train();
    await wait(4600);
    assert.doesNotMatch(await el('#liveAudio').evaluate(a => a.src), /coast\.mp3/);
    assert.match(await el('#filmInfo').innerText(), /07:3\d.*回放 10×/);
    await snap('film-light');
    await checkBrand();
    assert.ok(await el('#filmNext').evaluate(btn => {
      const r = btn.getBoundingClientRect();
      return document.elementFromPoint(r.left + r.width / 2, r.bottom - 3) === btn;
    }), 'attribution must not overlay the movie controls');
    await click('#filmExit');
    await el('#empty').waitFor();
    assert.match(await el('#tClock').innerText(),/^02:30/);
    assert.ok(page.url().includes('t=02:30'));
    await click('#toolsBtn');
    await click('a[href="/live/?intro=1"]');
    await el('#railOpening').waitFor();
    await wait(3100);
    await snap('small');
    await page.setViewportSize({width:680,height:360});
    await wait(350);
    await snap('wide');
    await page.keyboard.press('Escape');
    await el('#railOpening').waitFor({state:'detached'});
    await go('');
    assert.ok(await el('#railOpening').isHidden());
    await page.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('live-opening-seen'); });
    await go('?t=10:00');
    assert.ok(await el('#railOpening').isHidden());
    await page.emulateMedia({reducedMotion:'reduce'});
    await go('');
    assert.ok(await el('#railOpening').isHidden());
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width:1260,height:795});
    await go('');
    await el('#railOpening').waitFor();
    await el('#railOpening').waitFor({state:'detached',timeout:9000});
    assert.ok(await el('#liveAudio').evaluate(a => !a.src && a.paused));
    await snap('desktop');
    // Exercise the iframe API callbacks without streaming a third-party video in CI.
    await page.evaluate(() => {
      window.YT = { Player:class {
        constructor(node,options) {
          this.events = options.events;
          this.stamp = performance.now();
          window.mockVideo = this;
          setTimeout(()=>this.events.onReady({target:this}),0);
        }
        getCurrentTime(){ return (performance.now()-this.stamp)*this.getPlaybackRate()/1000; }
        getPlaybackRate(){ return 1.25; }
        isMuted(){ return this.muted; }
        getVolume(){ return 50; }
        playVideo(){ this.events.onStateChange({target:this,data:1}); }
        pauseVideo(){ this.events.onStateChange({target:this,data:2}); }
        destroy(){ this.pauseVideo(); }
      } };
    });
    await click('#musicBtn');
    await click('#sourceVideo');
    await click('#mDemo');
    await reactive();
    assert.equal(await el('#mBpm').innerText(),'100');
    await click('#mFaster');
    assert.equal(await el('#mBpm').innerText(),'101');
    await page.evaluate(()=>mockVideo.muted=true); await quiet();
    await page.evaluate(()=>mockVideo.muted=false); await reactive();
    await click('#mClose'); await quiet();
    await click('#musicBtn');
    await click('#sourceScore');
    await click('[data-track="0"]'); await playing();
    await click('[data-track="1"]');
    await page.waitForFunction(()=>document.querySelector('#liveAudio').src.endsWith('city.mp3'));
    await reactive();
    await click('#mClose'); await quiet();
    assert.deepEqual(errors,[]);
    console.log('Live film smoke OK');
  } finally { await browser.close(); }
}
test().catch(err => {console.error(err);process.exitCode = 1;});
