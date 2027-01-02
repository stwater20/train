// node tools/render_bento_trays.cjs [v1.box.rice.main.side...]
// Default to the examples on the generated workshop page. No server is required.
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root, '.' + url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
      if (url.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file))
        return route.abort();
      return route.fulfill({ path: file });
    });
    await page.goto(origin + '/bento/make/');
    await page.waitForSelector('#random:enabled');
    const recipes = process.argv.length > 2 ? process.argv.slice(2) :
      await page.locator('a.example-bento').evaluateAll(links => links.map(a => a.hash.slice(1)));
    assert(recipes.length, 'Build the workshop page first or supply a recipe');

    for (const recipe of new Set(recipes)) {
      assert.match(recipe, /^v1(?:\.[a-z]+){3,6}$/);
      const main = recipe.split('.')[3];
      await page.evaluate(code => new Promise(resolve => {
        window.addEventListener('hashchange', () => resolve(), { once: true });
        location.hash = code;
      }), recipe);
      assert.equal(new URL(page.url()).hash, '#' + recipe);
      assert.equal(await page.locator('[data-group=main] [aria-pressed=true]').getAttribute('data-id'), main);
      const image = await page.locator('#tray').evaluate(tray => {
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 407;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(tray, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', .86);
      });
      assert(image.startsWith('data:image/webp;base64,'));
      const bytes = Buffer.from(image.split(',')[1], 'base64');
      fs.writeFileSync(path.join(root, 'art/bento-maker', main + '.webp'), bytes);
      console.log(recipe, main + '.webp', bytes.length);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
