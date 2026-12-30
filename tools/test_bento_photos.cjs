// node tools/test_bento_photos.cjs http://127.0.0.1:8186 [preview directory]
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {mkdirSync} = require('node:fs');
const {join} = require('node:path');
const server = new URL(process.argv[2] || 'http://127.0.0.1:8186');
assert(['127.0.0.1','localhost'].includes(server.hostname));
const output = process.argv[3];
if (output) mkdirSync(output, {recursive:true});

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const ctx = await browser.newContext({serviceWorkers:'block', reducedMotion:'reduce', hasTouch:true});
    const errors = [];
    await ctx.route('**/*', r => {
      const url = new URL(r.request().url());
      if (!/^https?:$/.test(url.protocol) || url.origin === server.origin) return r.continue();
      errors.push(url.href);
      return r.abort();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push(e.message));
    for (const prefix of ['', '/en', '/ja']) {
      for (const [route, total, photos] of [['/japan-bento/',77,29], ['/taiwan-bento/menu/',53,53], ['/bento/',12,12]]) {
        const japan = route.startsWith('/japan-');
        const url = new URL(prefix + route, server);
        await page.goto(url.href);
        const cards = page.locator('article:has(.meal-photo)');
        assert.equal(await cards.count(), photos);
        const checks = await cards.evaluateAll(elements => elements.every(card => {
          const frame = card.querySelector('figure.meal-photo');
          const image = frame.querySelector('img');
          return image.alt && image.src === frame.querySelector('.magnify').href &&
            image.src.startsWith(location.origin + '/art/') &&
            frame.querySelector('a[rel~=license]').href.startsWith('https://') &&
            frame.querySelector('figcaption a').href.startsWith('https://');
        }));
        assert(checks, route);
        if (japan) {
          assert.equal(await page.locator('.dish .sources a:first-child[href^="https://"]').count(), total);
          const odates = page.locator('.dish').filter({has:page.getByRole('heading', {name:'鶏めし弁当', exact:true})});
          assert.equal(await odates.count(),2);
          assert.equal(await odates.locator('.meal-photo').count(),1);
          assert.match(await odates.locator('.meal-photo figcaption a').first().getAttribute('href'),/Tori_Meshi_of_/);
          await page.check('#photos');
          assert.equal(await page.locator('article.dish:visible').count(),photos);
          assert.equal(new URL(page.url()).searchParams.get('photos'),'1');
          await page.reload();
          assert.equal(await page.textContent('#count'),String(photos));
          await page.fill('#q','鶏めし弁当');
          assert.equal(await page.textContent('#count'),'1');
          await page.click('#clear');
          assert.equal(await page.textContent('#count'), String(total));
          assert(!new URL(page.url()).searchParams.has('photos'));
        }
        for (const width of [320,390,1366]) {
          await page.setViewportSize({width, height:820});
          const link = cards.first().locator('a.magnify');
          await link.evaluate(el=>el.scrollIntoView({block:'center'}));
          await link.locator('img').evaluate(img=>img.decode());
          const capture = name=>output && !prefix && page.screenshot({path:join(output, route.split('/')[1]+'-'+name+width+'.jpg'),quality:90});
          await capture('list');
          await link.focus();
          if (width===390) await link.tap();
          else await page.keyboard.press('Enter');
          const dlg = page.locator('dialog[open]');
          await dlg.waitFor();
          assert.equal(await dlg.locator('img').getAttribute('src'), await link.getAttribute('href'));
          await dlg.locator('img').evaluate(img=>img.decode());
          assert(await dlg.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
          await capture('zoom');
          if (width===390) await dlg.locator('button').tap();
          else await page.keyboard.press('Escape');
          await dlg.waitFor({state:'hidden'});
          if (width!==390) assert(await link.evaluate(el=>el===document.activeElement));
        }
        console.log(url.pathname,photos,'pictures OK');
      }
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(err => {console.error(err);process.exitCode=1});
