// Run after build_pages.py against a local preview, never submitting to GitHub.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:8128';
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({serviceWorkers:'block'});
    await page.addInitScript(()=>localStorage.setItem('home-intro-seen','1'));
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(base).origin) return route.abort();
      if (['/releases.json','/js/release-info.js'].includes(url.pathname)) {
        errors.push('Unexpected automatic version request: '+url.pathname);
        return route.abort();
      }
      return route.continue();
    });
    const open = path => page.goto(base + path, {waitUntil:'domcontentloaded'});
    const link = page.locator('.lobby-version');
    for (const [prefix,route,quality] of [['','/','方塊 · 細緻'],['/en','/thsr/','Blocky · High'],['/ja','/hualien/','ブロック · 高精細']]) {
      await open(prefix + route);
      await link.waitFor();
      assert.equal(await link.textContent(), prefix==='/en' ? 'Updates' : '更新');
      assert.equal(await link.getAttribute('href'), prefix+'/updates/');
      for (const width of [320,345,346,360,375,390,412,540,541,840,841,960,961,1121,1181,1279,1280,1440]) {
        await page.setViewportSize({width,height:780});
        const bad = await page.evaluate(() => {
          const rect = selector => document.querySelector(selector).getBoundingClientRect();
          const logo = rect('.lobby-logo'), badge = rect('.lobby-version');
          const right = Math.max(badge.right,logo.right);
          const next = rect(innerWidth<=840 ? '.lobby-tools' : '.station-nav');
          const end = rect(innerWidth<=840 ? '#navToggle' : '.lobby-tools');
          return right>next.left+.5 || end.right>innerWidth || badge.bottom>rect('.lobby-head').bottom
            || !document.elementFromPoint(badge.left+5,badge.top+10)?.closest('.lobby-version');
        });
        assert(!bad, 'Header overlap at '+prefix+route+' '+width);
        if (process.env.SHOTS && [320,390,841,1181].includes(width)) {
          await page.locator('.lobby-head').screenshot({path:process.env.SHOTS+'/'+(prefix.slice(1)||'zh')+width+'.png'});
        }
      }
      await page.evaluate(() => {
        localStorage.setItem('cabStyle',JSON.stringify('block'));
        localStorage.setItem('railLightMode','fine');
      });
      await open(prefix+'/report/?route=yamanote');
      assert.equal(await page.inputValue('[name=version]'),'');
      await page.fill('[name=version]','v3.10.1');
      assert.equal(await page.inputValue('[name=route]'),'yamanote');
      assert.equal(await page.inputValue('[name=quality]'),quality);
      await page.evaluate(() => { window.open = url => { window.issueURL = url; }; });
      for (const name of ['title','steps','actual']) await page.fill('[name='+name+']','Escaped <b> &');
      const submit = () => page.click('.report button[type=submit]');
      const body = () => page.evaluate(() => new URL(window.issueURL).searchParams.get('body'));
      await submit();
      const sent = await body();
      const device = await page.inputValue('[name=device]');
      assert(device && sent.includes('v3.10.1') && sent.includes(quality) && sent.includes(device));
      assert.equal(await page.locator('#draft b').count(),0);
      for (const name of ['version','quality','device']) await page.fill('[name='+name+']','');
      await submit();
      assert(!(await body()).includes('v3.10.1'));
    }
    assert.deepEqual(errors,[]);

    // Verify the mobile link, static history and optional report field.
    const mobile = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block'});
    mobile.setDefaultTimeout(6000);
    await mobile.route('**/*', r => new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort());
    await mobile.goto(base+'/metro/drive/?line=g&start=G01&end=G03',{waitUntil:'domcontentloaded'});
    const mark = mobile.locator('.lobby-version');
    assert.equal(await mark.textContent(),'更新');
    await mark.tap();
    await mobile.waitForURL(base+'/updates/');
    assert.equal(await mobile.locator('body').getAttribute('data-version'),null);
    await mobile.locator('article').first().waitFor();
    const theme = mobile.locator('header button');
    const pressed = await theme.getAttribute('aria-pressed');
    await theme.tap();
    assert.notEqual(await theme.getAttribute('aria-pressed'),pressed);
    await mobile.goBack({waitUntil:'domcontentloaded'});
    assert.equal(await mark.textContent(),'更新');
    await mobile.goto(base+'/report/?route=metro',{waitUntil:'domcontentloaded'});
    assert.equal(await mobile.inputValue('[name=version]'),'');
    assert.equal(await mobile.inputValue('[name=device]'),'手機');
    assert.equal(await mobile.inputValue('[name=quality]'),'寫實 · 自動');
    assert(await mobile.evaluate(() => document.body.scrollWidth <= innerWidth));
    console.log('Verified static update links, history and editable GitHub drafts in zh, en and ja.');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode=1;});
