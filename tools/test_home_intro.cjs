// Exercise the real lobby, including the first paint, repeat visits and deep links.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const origin = new URL(process.argv[2] || 'http://127.0.0.1:8128').origin;

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const [prefix,width,height] of [['',390,844],['/en',1280,750],['/ja',320,568]]) {
      const page = await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:true,serviceWorkers:'block'});
      const errors = [];
      const requests = [];
      page.on('request',r => {
        if (r.url().includes('/art/lobby/hualien-opening.')) requests.push(r.url());
      });
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
      page.setDefaultTimeout(7500);
      const go = path => page.goto(origin+prefix+path,{waitUntil:'domcontentloaded'});
      const opening = page.locator('#homeIntro');
      await go('/hualien/');
      assert.equal(await opening.count(),0);
      assert.equal(await page.locator('[data-home-replay]').count(),0);
      await go('/?trip=test');
      assert.equal(await opening.count(),0);
      assert.deepEqual(requests,[],'deep links loaded the intro film');
      await go('/');
      await opening.waitFor();
      assert(await opening.evaluate(el=>el.matches(':modal') && el.querySelector('h2').clientWidth<=innerWidth));
      const clip = opening.locator('video.ready');
      await clip.waitFor();
      assert(await clip.evaluate(v => v.muted && v.playsInline && v.duration === 4.5 && !v.paused));
      await opening.locator('img.ready').waitFor();
      const title = await opening.locator('h2').boundingBox();
      assert(title.x >= 0 && title.x + title.width <= width && title.y + title.height < height * .5);
      await page.locator('#skipHomeIntro').tap();
      assert.equal(await opening.count(),0);
      requests.length = 0;
      await page.reload({waitUntil:'domcontentloaded'});
      assert.equal(await opening.count(),0);
      assert.deepEqual(requests,[],'a repeat visit loaded the intro');
      const replay = page.locator('[data-home-replay]');
      await replay.tap();
      await opening.waitFor();
      if(prefix) await page.keyboard.press('Escape');
      await opening.waitFor({state:'detached'});
      await page.route('**/art/lobby/hualien-opening.mp4',r=>r.abort());
      await replay.tap();
      await opening.locator('img.ready').waitFor();
      await page.keyboard.press('Escape');
      await opening.waitFor({state:'detached'});
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.evaluate(()=>{localStorage.removeItem('home-intro-seen');sessionStorage.removeItem('home-intro-seen');});
      await go('/');
      assert.equal(await opening.count(),0);
      await replay.tap();
      await opening.locator('img.ready').waitFor();
      assert.equal(await opening.locator('video').count(),0);
      await page.locator('#skipHomeIntro').tap();
      assert(!(await page.locator('.lobby footer').innerText()).includes('陳勝舢'));
      const about = page.locator('.lobby footer a[href="'+prefix+'/about/"]');
      await about.tap();
      await page.waitForURL(origin+prefix+'/about/');
      assert((await page.locator('#credits').innerText()).includes('蔡宗霖'));
      assert.equal(await page.locator('a[href="https://sectools.tw/tools"]').count(),1);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('Opening, skip, repeat, replay, deep link and credits OK at '+width+'px');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
