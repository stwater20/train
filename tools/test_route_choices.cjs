// Check every static example, interactive destination list and swap against the generated routes.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8128';
const od = require('./live_od.json');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const p = await browser.newPage({ viewport: {width: 360, height: 810} });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(6000);
    await p.route('**/*', r => r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
    const layout = async () => {
      for (const width of [320, 390, 1280]) {
        await p.setViewportSize({width, height: 810});
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert(overflow<=1, p.url()+' overflow '+overflow+'px at '+width);
      }
    };
    for (const locale of ['', '/en', '/ja']) {
      const prefix = base + locale;
      for (const section of ['/japan/', '/metro/', '/live/route/']) {
        await p.goto(prefix+section);
        const examples = p.locator('.route-choices');
        assert.equal(await examples.locator('h3').count(), 3);
        const links = await examples.locator('a').evaluateAll(as => as.map(a => a.href));
        for (const url of links.filter(url => url.startsWith(base+'/'))) {
          assert(url.startsWith(prefix+section), url);
          assert(fs.existsSync(path.join(__dirname, '..', new URL(url).pathname, 'index.html')), url);
        }
        await layout();
        if (section === '/metro/') {
          for (const href of links.filter(url => url.startsWith(prefix+'/metro/?'))) {
            await p.goto(href);
            await p.locator('#itinerary .trip-go').waitFor({state:'attached'});
            assert((await p.locator('#itinerary h2').first().innerText()).includes('→'), href);
          }
        }
        if (section === '/live/route/') {
          await p.locator('#od-picker').waitFor();
          const available = await p.evaluate(() => {
            const keys = [], from = document.getElementById('od-from'), to = document.getElementById('od-to');
            for (const choice of from.options) {
              from.value=choice.value;
              from.dispatchEvent(new Event('change'));
              for (const target of to.options) keys.push(choice.value+'-'+target.value);
            }
            return keys;
          });
          assert.deepEqual(available.sort(), Object.keys(od.pairs).sort());
          await p.selectOption('#od-from','taipei');
          await p.selectOption('#od-to','hualien');
          await p.click('#od-swap');
          const url = await p.locator('#od-view').evaluate(a => a.href);
          assert.equal(url, prefix+'/live/route/hualien-taipei/');
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log('Japan, Taipei MRT and TRA/THSR guides OK across three languages and widths');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
