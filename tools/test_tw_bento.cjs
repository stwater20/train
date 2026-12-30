// node tools/test_tw_bento.cjs [origin] [screenshot directory]
// Compare all three editions against the official links in the local data.
// Intercept external requests before they leave the browser, including on filter changes.
'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

const origin = new URL(process.argv[2] || 'http://127.0.0.1:8191').origin;
const shots = process.argv[3];
if (shots) mkdirSync(shots, { recursive: true });

const { stores, dishes } = JSON.parse(execFileSync('python3', ['-B', '-c', [
  'import json',
  'from tw_bento_stores import STORES',
  'from tw_bento_dishes import DISHES',
  'print(json.dumps(dict(stores=STORES, dishes=DISHES)))',
].join('\n')], { cwd: __dirname, encoding: 'utf8' }));
assert.equal(stores.length, 30);
assert.equal(dishes.length, 53);
const layouts = [[320, 568], [390, 844], [768, 1024], [1366, 820]];
const editions = [['zh-Hant', ''], ['en', '/en'], ['ja', '/ja']];
const sections = ['', 'menu/', 'order/', 'stories/'];

async function checkLayout(page, label) {
  for (const [width, height] of layouts) {
    await page.setViewportSize({ width, height });
    const problems = await page.evaluate(async () => {
      await document.fonts.ready;
      const bad = [];
      await Promise.all([...document.images].map(async image => {
        image.loading = 'eager';
        try {
          await image.decode();
          if (!image.naturalWidth || !image.naturalHeight) bad.push(image.src);
        } catch {
          bad.push('decode ' + image.src);
        }
      }));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const max = document.documentElement.clientWidth;
      if (max !== innerWidth || document.documentElement.scrollWidth > max + 1) {
        bad.push('viewport ' + innerWidth + ', content ' + document.documentElement.scrollWidth);
      }
      for (const node of document.querySelectorAll('main,header,footer,article.store,article.dish,#q,#area,#price,#clear,a.official')) {
        const r = node.getBoundingClientRect();
        if (r.width && (r.left < -1 || r.right > max + 1)) {
          bad.push((node.id || node.className || node.tagName) + ' [' + r.left + ', ' + r.right + ']');
        }
      }
      return bad;
    });
    if (shots) await page.screenshot({ path: join(shots, label + '-' + width + '.jpg'), quality: 90 });
    assert.deepEqual(problems, [], label + ' at ' + width + 'px');
  }
}

async function checkCatalogue(page, menu) {
  const rows = menu ? dishes : stores;
  const cards = page.locator(menu ? 'article.dish' : 'article.store');
  const area = page.locator('#area'), price = page.locator('#price');
  const query = page.locator('#q'), clear = page.locator('#clear');
  assert(await page.locator('form.finder').isVisible(), 'JavaScript must enable search');
  const allAreas = await area.inputValue(), allPrices = menu ? await price.inputValue() : null;

  // Several stores share a branch URL. Preserve multiplicities when comparing them.
  const sources = async () => cards.evaluateAll(list => list.filter(el => el.getClientRects().length)
    .map(el => el.querySelector('a.official').href).sort());
  async function expectRows(expected, reason) {
    const urls = expected.map(r => r.source).sort();
    await page.waitForFunction(({ selector, n }) =>
      [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length).length === n,
      { selector: menu ? 'article.dish' : 'article.store', n: urls.length }, { timeout: 3000 })
      .catch(() => {}); // Let the assertion identify the missing or extra official links.
    assert.deepEqual(await sources(), urls, reason);
    assert.equal(await page.locator('#count').textContent(), String(expected.length), reason);
    assert.equal(await page.locator('#empty').isVisible(), expected.length === 0, reason);
  }
  async function reset() {
    await clear.click();
    await expectRows(rows, 'reset should restore every entry');
    assert.equal(await query.inputValue(), '');
    assert.equal(await area.inputValue(), allAreas);
    if (menu) assert.equal(await price.inputValue(), allPrices);
    for (const key of ['q', 'area', 'price']) assert(!new URL(page.url()).searchParams.has(key), key);
  }

  assert.equal(await cards.count(), rows.length);
  const missing = await cards.evaluateAll(list => list.flatMap((el, i) => {
    const a = el.querySelector('a.official');
    return a && a.protocol === 'https:' && a.getClientRects().length ? [] : [i];
  }));
  assert.deepEqual(missing, [], 'every entry must link to an official HTTPS source');
  await expectRows(rows, 'initial catalogue');

  const field = menu ? 'branch' : 'region';
  for (const value of new Set(rows.map(r => r[field]))) {
    await area.selectOption(value);
    await expectRows(rows.filter(r => r[field] === value), 'area ' + value);
  }
  await reset();
  if (menu) {
    const budget = dishes.filter(r => r.price <= 100);
    assert(budget.some(r => r.price === 100), 'the upper bound must include 100');
    await price.selectOption('100');
    await expectRows(budget, 'price up to and including NT$100');
    await area.selectOption('臺北');
    await expectRows(budget.filter(r => r.branch === '臺北'), 'Taipei and budget combined');
  } else {
    for (const station of ['臺北火車站', '台北站', '台北駅', 'ＴＡＩＰＥＩ Station']) {
      await query.fill(station);
      await expectRows(stores.filter(r => r.station === '臺北'), station);
      assert.equal(new URL(page.url()).searchParams.get('q'), station);
    }
    await reset();
    await area.selectOption('北');
    await expectRows(stores.filter(r => r.region === '北'), 'northern stores');
  }

  // The original Chinese signs and dish names should also be searchable abroad.
  const term = menu ? '懷舊排骨菜飯' : '七堵';
  const target = rows.find(r => r.name.includes(term));
  assert(target, 'missing search fixture ' + term);
  await query.fill(term);
  await page.waitForFunction(({ selector, target, total }) => {
    const list = [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length);
    return list.length < total && list.some(el => el.textContent.includes(target));
  }, { selector: menu ? 'article.dish' : 'article.store', target: term,
    total: rows.filter(r => menu ? r.branch === '臺北' && r.price <= 100 : r.region === '北').length });
  assert((await sources()).includes(target.source), 'search should retain ' + term);
  const params = new URL(page.url()).searchParams;
  assert.equal(params.get('area'), menu ? '臺北' : '北');
  assert.equal(params.get('q'), term);
  if (menu) assert.equal(params.get('price'), '100');
  await query.fill('__nothing_matches_7aa915__');
  await expectRows([], 'unmatched query');
  await reset();
}

async function checkSharedMenu(page) {
  await page.goto(origin + '/taiwan-bento/');
  const shop = page.locator('article.store').filter({ hasText: '板橋' }).first();
  await shop.locator('a[href*="/menu/"]').click();
  // The form stays hidden until the deferred script restores the selection.
  await page.locator('.finder:visible').waitFor();
  const deepLink = new URL(page.url());
  assert.equal(deepLink.pathname, '/taiwan-bento/menu/');
  assert.equal(deepLink.searchParams.get('area'), '臺北');
  assert.equal(deepLink.hash, '#dishes');
  assert.equal(await page.inputValue('#area'), '臺北');
  assert.equal(await page.locator('article.dish:visible').count(), dishes.filter(r => r.branch === '臺北').length);
  await page.selectOption('#price', '100');
  await page.fill('#q', '懷舊排骨菜飯');
  await page.reload();
  for (const [lang, root] of editions) {
    const path = root + '/taiwan-bento/menu/';
    if (new URL(page.url()).pathname !== path) {
      await Promise.all([
        page.waitForURL(url => url.pathname === path),
        page.selectOption('.rail-lang select', path),
      ]);
    }
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(new URL(page.url()).hash, '#dishes');
    assert.equal(await page.inputValue('#area'), '臺北');
    assert.equal(await page.inputValue('#price'), '100');
    assert.equal(await page.inputValue('#q'), '懷舊排骨菜飯');
    assert.equal(await page.locator('article.dish:visible').count(), 1);
    assert.equal(await page.locator('article.dish:visible h3').textContent(), '懷舊排骨菜飯');
  }
  await page.click('#clear');
  assert.equal(new URL(page.url()).hash, '#dishes');
  assert.equal(new URL(page.url()).search, '');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const errors = [], external = [];
    const ctx = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) {
        external.push(route.request().resourceType() + ' ' + url.href);
        return route.abort();
      }
      return route.continue();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', err => errors.push(page.url() + ' ' + err.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    for (const [lang, root] of editions) {
      for (const section of sections) {
        const path = root + '/taiwan-bento/' + section;
        const label = lang + '-' + (section.slice(0, -1) || 'stores');
        await page.setViewportSize({ width: 320, height: 568 });
        const response = await page.goto(origin + path);
        assert.equal(response.status(), 200, path);
        assert.equal(new URL(page.url()).pathname, path);
        assert.equal(await page.locator('html').getAttribute('lang'), lang, path);
        assert((await page.locator('h1').first().innerText()).trim().length > 0, path);
        await checkLayout(page, label);
        if (section === '' || section === 'menu/') {
          await page.setViewportSize({ width: 320, height: 568 });
          await checkCatalogue(page, section === 'menu/');
        }
        assert.deepEqual(external, [], path + ' made external requests');
        assert.deepEqual(errors, [], path + ' JavaScript or resource errors');
        console.log(label + ' · 320, 390, 768, 1366 px OK');
      }
    }
    await checkSharedMenu(page);
    await ctx.close();
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
