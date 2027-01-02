// node tools/test_bento_maker.cjs — use the generated files directly, no server required.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1';
const groups = { box: 4, rice: 4, main: 6, side: 9 };
const editions = { 'zh-Hant': '', en: '/en', ja: '/ja' };
const maker = prefix => prefix + '/bento/make/';
const choices = key => `[data-group="${key}"] button[data-id]`;
const selected = page => page.locator('[data-group] button[data-id][aria-pressed=true]')
  .evaluateAll(nodes => nodes.map(button => button.dataset.id).sort());
const ready = page => page.waitForSelector('#random:enabled');
const preview = (page, id = 'tray') => page.locator('canvas#' + id).evaluate(canvas => {
  const thumbnail = document.createElement('canvas');
  thumbnail.width = 64;
  thumbnail.height = 48;
  const ctx = thumbnail.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, 64, 48);
  // Compare the actual RGBA pixels, independent of how Chrome encodes the PNG.
  return String.fromCharCode(...ctx.getImageData(0, 0, 64, 48).data);
});

async function openGroup(page, group) {
  await page.tap(`[data-tab="${group}"]`);
  await page.waitForSelector(`[data-group="${group}"]`);
  assert.equal(await page.locator(choices(group)).count(), groups[group]);
  await checkWidth(page);
}

async function checkDraft(page, hash, selection) {
  assert.equal(new URL(page.url()).hash, '#' + hash);
  await page.reload();
  await ready(page);
  assert.equal(new URL(page.url()).hash, '#' + hash);
  assert.deepEqual(await selected(page), selection);
  assert(await page.isDisabled('#share'));
  assert(await page.isHidden('#view-meal'));
  assert.equal(await page.isEnabled('#restart'), selection.length > 1);
  assert(await page.isDisabled('[data-tab=side]'));
  assert.equal(await page.isDisabled('[data-tab=main]'), selection.length < 2);
}

async function restartTin(page, emptyPreview) {
  assert(await page.isEnabled('#restart'));
  await page.tap('#restart');
  assert(await page.isVisible('[data-group=box]'));
  assert.deepEqual(await selected(page), ['steel']);
  assert.equal(await preview(page), emptyPreview);
  assert.equal(new URL(page.url()).hash, '#v1.steel');
  assert(await page.isDisabled('#restart'));
  assert(await page.isHidden('#view-meal'));
  assert(await page.isDisabled('#share'));
  assert(await page.isDisabled('[data-tab=main]'));
  assert(await page.isDisabled('[data-tab=side]'));
  assert(await page.isEnabled('#undo'));
}

async function checkWidth(page) {
  const overflow = await page.evaluate(() => {
    const elements = [document.documentElement, ...document.querySelectorAll('dialog[open]')];
    return elements.filter(el => el.scrollWidth > el.clientWidth + 1)
      .map(el => [el.tagName, el.scrollWidth, el.clientWidth]);
  });
  assert.deepEqual(overflow, [], page.url());
}

async function checkRiceCoverage(page) {
  const ratios = await page.evaluate(async () => {
    const { prepareArt, drawTray } = await import('/js/bento-art.js');
    await prepareArt();
    const canvas = document.querySelector('#tray').cloneNode(false);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const ids = group => [...document.querySelectorAll(`[data-group="${group}"] button[data-id]`)]
      .map(b => b.dataset.id);
    const sides = ids('side');
    const sets = ['broccoli egg pickle', 'omelet greens shiitake', 'corn sausage curd'];

    // A rice pixel changes when white rice is swapped for purple. Compare that
    // change with and without toppings so shadows do not count as opaque food.
    function riceContrast(box, main, side) {
      function pixels(rice) {
        drawTray(canvas, { box, rice, main, side });
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      }
      const white = pixels(0), purple = pixels(1);
      const contrast = new Uint16Array(white.length / 4);
      for (let i = 0; i < white.length; i += 4) {
        contrast[i / 4] = Math.abs(white[i] - purple[i]) +
          Math.abs(white[i + 1] - purple[i + 1]) + Math.abs(white[i + 2] - purple[i + 2]);
      }
      return contrast;
    }

    const result = {};
    for (const box of ids('box')) {
      const plain = riceContrast(box, -1, []);
      const riceArea = plain.reduce((n, value) => n + (value >= 50), 0);
      if (riceArea < plain.length / 5) throw new Error('Missing rice in ' + box);
      for (const [main, name] of ids('main').entries()) {
        for (const set of sets) {
          const meal = riceContrast(box, main, set.split(' ').map(id => sides.indexOf(id)));
          let covered = 0;
          for (let i = 0; i < plain.length; i++) {
            if (plain[i] >= 50 && meal[i] * 4 < plain[i]) covered++;
          }
          result[`${box} ${name} ${set}`] = covered / riceArea;
        }
      }
    }
    return result;
  });
  const values = Object.values(ratios);
  assert.equal(values.length, groups.box * groups.main * 3);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const percent = value => (value * 100).toFixed(1) + '%';
  console.log(values.length, 'bentos, rice covered:', percent(Math.min(...values)),
    'to', percent(Math.max(...values)), 'mean', percent(mean));
  for (const [meal, ratio] of Object.entries(ratios))
    assert(ratio >= 0.70, meal + ' covers only ' + percent(ratio) + ' of the rice');
  assert(mean >= 0.75, 'mean coverage below 75%');
}

async function testMaker(context, lang, prefix) {
  const page = await context.newPage();
  const home = origin + maker(prefix);
  await page.goto(home);
  await ready(page);
  assert.equal(await page.getAttribute('html', 'lang'), lang);
  if (!prefix) await checkRiceCoverage(page); // All editions use the same renderer.
  const defaults = await selected(page);
  assert.deepEqual(defaults, ['wood']);
  assert(await page.isVisible('[data-group=box]'));
  assert(await page.isDisabled('#share'));
  assert(await page.isDisabled('#restart'));
  assert(await page.isDisabled('[data-tab=main]'));
  assert(await page.isDisabled('[data-tab=side]'));
  const wood = await preview(page);
  await openGroup(page, 'box');
  await page.tap('[data-id=steel]');
  const tin = await preview(page);
  assert.notEqual(tin, wood);
  const examples = page.locator('.example-bento');
  assert.equal(await examples.count(), 3);
  for (const sample of await examples.all()) {
    const url = new URL(await sample.getAttribute('href'), home);
    await sample.tap();
    assert.equal(page.url(), url.href);
    assert.deepEqual(await selected(page), url.hash.slice(1).split('.').slice(1).sort());
    assert(await page.isVisible('[data-group=side]'));
    assert(await page.isEnabled('#share'));
    await page.tap('#undo');
    assert.equal(new URL(page.url()).hash, '#v1.steel');
    assert.deepEqual(await selected(page), ['steel']);
    assert(await page.isVisible('[data-group=box]'));
    assert(await preview(page) === tin, 'Undo did not restore the empty tin for ' + url.hash);
  }
  await checkDraft(page, 'v1.steel', ['steel']);

  await openGroup(page, 'rice');
  assert(await page.isDisabled('#next'));
  await page.tap('[data-id=white]');
  assert(await page.isEnabled('#restart'));
  assert.notEqual(await preview(page), tin);
  await checkDraft(page, 'v1.steel.white', ['steel', 'white']);
  await openGroup(page, 'main');
  assert(await page.isDisabled('#next'));
  await page.tap('[data-id=salmon]');
  assert.deepEqual(await selected(page), ['salmon', 'steel', 'white']);
  assert(await page.isEnabled('#share'));

  await openGroup(page, 'side');
  const picked = page.locator(choices('side') + '[aria-pressed=true]');
  const noSides = page.url();
  for (const id of ['egg', 'broccoli', 'shiitake', 'corn']) {
    await page.tap(`[data-id="${id}"]`);
    assert((await selected(page)).includes(id));
  }
  assert.equal(await picked.count(), 3);
  for (let n = 3; n > 0; n--) {
    assert.equal(await picked.count(), n);
    await picked.first().tap();
  }
  assert.equal(page.url(), noSides);
  await page.reload();
  await ready(page);
  assert(await page.isEnabled('#share'));
  assert(await page.isVisible('[data-group=side]'));
  assert.equal(await picked.count(), 0);
  await page.tap('[data-id=curd]');
  await page.tap('[data-id=egg]');
  assert.equal(await picked.count(), 2);
  const recipe = await selected(page);
  const description = await page.getAttribute('#tray', 'aria-label');
  const full = await preview(page);
  assert.notEqual(full, tin);
  const original = page.url();
  assert.equal(new URL(original).hash, '#v1.steel.white.salmon.curd.egg');
  await page.tap('#random');
  assert.notEqual(page.url(), original);
  await page.tap('#undo');
  assert.deepEqual(await selected(page), recipe);
  assert.equal(page.url(), original);

  // The box picker shows only the container; the postcard must always show all ingredients.
  await openGroup(page, 'side');
  await page.tap('#share');
  await page.waitForSelector('dialog[open] #download[href]');
  const fullCard = await preview(page, 'card');
  await page.tap('#close');
  await openGroup(page, 'box');
  assert.equal(await preview(page), tin);
  assert.equal(page.url(), original);
  await page.tap('#view-meal');
  assert(await page.isVisible('[data-group=side]'));
  const bounds = await page.locator('#tray').boundingBox();
  assert(bounds.y >= -1 && bounds.y + bounds.height <= page.viewportSize().height + 1);
  assert.deepEqual(await selected(page), recipe);
  assert.equal(await preview(page), full);
  await openGroup(page, 'box');
  await page.tap('#share');
  await page.waitForSelector('dialog[open] #link');
  assert.equal(await preview(page, 'card'), fullCard);
  await checkWidth(page);
  const link = await page.inputValue('#link');
  assert.equal(link, original);
  assert(new URL(link).hash);
  await page.tap('#copy');
  await page.waitForFunction(url => window.copied === url, link);
  if (lang === 'en') {
    assert(await page.isHidden('#send'));
  } else {
    await page.tap('#send');
    assert.equal(await page.evaluate(() => window.shared.url), link);
  }
  const [download] = await Promise.all([page.waitForEvent('download'), page.tap('#download[href]')]);
  const png = fs.readFileSync(await download.path());
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 1200]);
  await page.tap('#close');
  assert.equal(await page.locator('dialog[open]').count(), 0);

  // Start again with the same tin, walking forward without using any category tabs.
  await restartTin(page, tin);
  for (const [group, id] of [['rice', 'purple'], ['main', 'eel'], ['side', 'corn']]) {
    await page.tap('#next');
    assert(await page.isVisible(`[data-group="${group}"]`));
    assert.equal(await page.getAttribute(`[data-tab="${group}"]`, 'aria-pressed'), 'true');
    await page.tap(`[data-id="${id}"]`);
  }
  const second = home + '#v1.steel.purple.eel.corn';
  assert.equal(page.url(), second);
  await page.tap('#share');
  await page.waitForSelector('dialog[open] #download[href]');
  assert.equal(await page.inputValue('#link'), second);
  assert.notEqual(await preview(page, 'card'), fullCard);
  await page.tap('#close');
  assert.equal(await page.evaluate(() => window.copied), link);

  // The previously copied URL still opens the first meal, which can be restarted and undone.
  const friend = await context.newPage();
  await friend.setViewportSize({ width: 1366, height: 820 });
  await friend.goto(link);
  await ready(friend);
  assert(await friend.isVisible('[data-group=side]'));
  assert(await friend.isHidden('#view-meal'));
  assert.equal(await preview(friend), full);
  await checkWidth(friend);
  assert.deepEqual(await selected(friend), recipe);
  assert.equal(await friend.getAttribute('#tray', 'aria-label'), description, 'side order changed');
  await restartTin(friend, tin);
  await friend.tap('#undo');
  assert.equal(friend.url(), link);
  assert(await friend.isVisible('[data-group=side]'));
  assert(await friend.isEnabled('#share'));
  assert.deepEqual(await selected(friend), recipe);
  assert.equal(await preview(friend), full);
  assert.equal(page.url(), second);
  const nextPath = maker(prefix === '' ? '/en' : '');
  await friend.selectOption('.rail-lang select', nextPath);
  await friend.waitForURL(origin + nextPath + new URL(link).hash);
  await ready(friend);
  assert.deepEqual(await selected(friend), recipe);
  assert(await friend.isVisible('[data-group=side]'));
  const legacy = '#v1.wood.white.pork.broccoli.egg.pickle';
  await friend.goto(home + legacy);
  await ready(friend);
  assert.deepEqual(await selected(friend), ['broccoli', 'egg', 'pickle', 'pork', 'white', 'wood']);
  assert(await friend.isVisible('[data-group=side]'));
  assert.notEqual(await preview(friend), wood);
  // Keep the shared example in the guide reproducible in every locale.
  const chicken = '#v1.steel.sticky.chicken.broccoli.egg.pickle';
  await friend.goto(home + chicken);
  await friend.waitForSelector('[data-id=chicken][aria-pressed=true]', {state:'attached'});
  assert.deepEqual(await selected(friend), ['broccoli', 'chicken', 'egg', 'pickle', 'steel', 'sticky']);
  assert.notEqual(await preview(friend), tin);
  await friend.tap('#share');
  assert.equal(await friend.inputValue('#link'), home + chicken);
  await friend.tap('#close');
  for (const hash of ['%E0%A4%/not-a-recipe', 'v1.red.white.eel.egg.egg',
    'v1.red.white.eel.egg.pickle.corn.curd', 'v1.red.white.__proto__', 'v1.steel..salmon']) {
    await friend.goto(home + '#' + hash);
    await ready(friend);
    await friend.waitForFunction(bad => location.hash !== '#' + bad, hash);
    assert.deepEqual(await selected(friend), defaults);
    assert(await friend.isDisabled('#share'));
  }
  await friend.close();
  await page.close();
  console.log(lang, 'bento choices, next, restart, undo, PNG and share round trip OK');
}

(async () => {
  // Keep the rasterizer consistent across canvases when comparing exact pixels.
  const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-accelerated-2d-canvas'] });
  try {
    const context = await browser.newContext({
      serviceWorkers: 'block', reducedMotion: 'reduce', hasTouch: true,
      viewport: { width: 320, height: 640 },
    });
    context.setDefaultTimeout(7000);
    const errors = [];
    context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname),
        url.pathname.endsWith('/') ? 'index.html' : '');
      if (url.origin === origin && file.startsWith(root + path.sep) && fs.existsSync(file))
        return route.fulfill({ path: file });
      errors.push(url.href);
      return route.abort();
    });
    // Simulate both native sharing and the link-only fallback without opening a share sheet.
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: location.pathname.startsWith('/en/')
        ? undefined : async data => { window.shared = data; } });
      Object.defineProperty(navigator, 'clipboard', { value: {
        writeText: async text => { window.copied = text; },
      } });
    });
    for (const [lang, prefix] of Object.entries(editions)) await testMaker(context, lang, prefix);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
