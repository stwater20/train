// node tools/test_jp_bento.cjs [origin] [screenshot directory]
// Run against a local build. No official shop or game services are contacted.
'use strict';

const assert = require('node:assert/strict');
const { mkdirSync, statSync } = require('node:fs');
const { resolve, join } = require('node:path');
const { chromium } = require('playwright');

const rootDir = resolve(__dirname, '..');
const origin = new URL(process.argv[2] || 'http://127.0.0.1:8191').origin;
const shots = process.argv[3];
if (shots) mkdirSync(shots, { recursive: true });

const editions = [['zh-Hant', ''], ['en', '/en'], ['ja', '/ja']];
const sites = [
  ['japan-bento', ['', 'stations/', 'guide/', 'stories/']],
  ['taiwan-bento', ['', 'menu/', 'order/', 'stories/']],
];
const layouts = [[320, 568], [390, 844], [768, 1024], [1366, 820]];
const tokaido = ['東京', '品川', '新横浜', '名古屋', '京都', '新大阪'];
const ticketTargets = new Set();

async function inspectLayout(page, label, widths = layouts) {
  // Force decoding of images below the fold, including lazy historical photos.
  const failures = await page.evaluate(async () => {
    const errors = [];
    for (const img of document.images) img.loading = 'eager';
    await Promise.all([...document.images].map(async img => {
      try { await img.decode(); } catch { errors.push('decode: ' + img.src); }
      if (!img.naturalWidth || !img.naturalHeight) errors.push('size: ' + img.src);
    }));
    return errors;
  });
  assert.deepEqual(failures, [], label);
  for (const [width, height] of widths) {
    await page.setViewportSize({width, height});
    const issues = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const max = document.documentElement.clientWidth;
      const problems = [];
      if (document.documentElement.scrollWidth > max + 1) {
        problems.push('document width ' + document.documentElement.scrollWidth + ' > ' + max);
      }
      const selector = 'main,header,footer,nav,figure,article.store,article.dish,#q,#station,#area,#kind,#price,#clear,a.official,a.ride-ticket';
      for (const el of document.querySelectorAll(selector)) {
        const r = el.getBoundingClientRect();
        if (r.width && (r.left < -1 || r.right > max + 1)) {
          problems.push([el.id || el.className || el.tagName, r.left, r.right]);
        }
      }
      return problems;
    });
    if (shots) await page.screenshot({path:join(shots, label + '-' + width + '.jpg'),quality:90});
    assert.deepEqual(issues, [], label + ' at ' + width + 'px');
  }
}

async function checkTickets(page, prefix) {
  // Validate hidden as well as visible links, including a new selection's ticket.
  const links = await page.locator('a.ride-ticket').evaluateAll(nodes => nodes.map(a => a.href));
  for (const href of links) {
    const url = new URL(href);
    assert.equal(url.origin, origin, 'external game link ' + href);
    assert.equal(url.pathname.match(/^\/(en|ja)\//)?.[1] || '', prefix.slice(1), 'game language ' + href);
    const relative = decodeURIComponent(url.pathname).slice(1);
    assert(!relative.split('/').includes('..'), href);
    const path = join(rootDir, relative, url.pathname.endsWith('/') ? 'index.html' : '');
    assert(statSync(path, {throwIfNoEntry:false})?.isFile(), 'missing game file ' + path);
    ticketTargets.add(url.pathname);
  }
  return page.locator('a.ride-ticket:visible').evaluateAll(nodes => nodes.map(a => new URL(a.href).pathname));
}

async function checkMenu(page, prefix, lang) {
  const all = await page.locator('article.dish').count();
  const visible = page.locator('article.dish:visible');
  const visibleTitles = async () => (await visible.allTextContents()).join('\n');
  const stationValues = await page.locator('#station option').evaluateAll(options =>
    options.map(opt => opt.value).filter(Boolean));
  assert(all > 0 && stationValues.length >= tokaido.length, 'catalogue did not load');
  const controls = ['station', 'area', 'kind', 'price', 'q'];
  const defaults = await Promise.all(controls.map(id => page.inputValue('#' + id)));
  const checkCount = async expected => {
    const n = await visible.count();
    if (expected !== undefined) assert.equal(n, expected, page.url());
    assert.equal((await page.textContent('#count')).trim(), String(n), page.url());
    assert.equal(await page.locator('#empty').isVisible(), !n, page.url());
    return n;
  };
  const reset = async () => {
    await page.click('#clear');
    await checkCount(all);
    assert.deepEqual(await Promise.all(controls.map(id => page.inputValue('#' + id))), defaults);
  };

  await checkCount(all);
  await page.setViewportSize({ width:390, height:844 });
  for (const name of [...tokaido, '鎌倉']) {
    assert(stationValues.includes(name), 'missing station ' + name);
    await page.selectOption('#station', name);
    assert((await checkCount()) > 0, name);
    if (tokaido.includes(name)) {
      assert.equal(await visible.filter({hasText:'東海道新幹線弁当'}).count(), 1, name + ' corridor listing');
    }
    const rides = await checkTickets(page, prefix);
    if (name === '東京' || name === '品川') assert(rides.length, 'no game for ' + name);
    if (name === '鎌倉') {
      assert(rides.includes(prefix + '/enoden/'), 'Kamakura needs an Enoden ticket');
      await inspectLayout(page, lang + '-kamakura', [[320,568],[390,844]]);
    }
    await reset();
  }

  // A corridor item belongs to its Osaka and Kyoto region as well as Tokyo.
  await page.selectOption('#area', 'kansai');
  await page.selectOption('#station', '新大阪');
  await page.selectOption('#kind', 'local');
  await page.selectOption('#price', '1500');
  await page.fill('#q', '東海道新幹線弁当');
  await checkCount(1);
  assert((await visibleTitles()).includes('東海道新幹線弁当'));
  await page.selectOption('#price', '1000');
  await checkCount(0);
  await page.selectOption('#price', '2000');
  await checkCount(1);
  await reset();

  // The upper bound includes the ¥1,000 chicken bento. The ¥1,280 clam rice
  // should disappear before applying the meat and free-text filters.
  await page.selectOption('#area', 'kanto');
  await page.selectOption('#station', '東京');
  assert((await visibleTitles()).includes('深川めし'));
  await page.selectOption('#price', '1000');
  assert(!(await visibleTitles()).includes('深川めし'));
  await page.selectOption('#kind', 'meat');
  await page.fill('#q', 'チキン弁当');
  await checkCount(1);
  assert((await visibleTitles()).includes('チキン弁当'));
  await page.selectOption('#kind', 'sushi');
  await checkCount(0);
  await reset();
  await page.fill('#q', '___no_dish_matches_765487___');
  await checkCount(0);
  await reset();
  await page.selectOption('#kind', 'rail');
  assert((await checkCount()) >= 5);
  assert((await visibleTitles()).includes('500系ひっぱりだこ飯'));
  assert((await visibleTitles()).includes('コンテナ'));
  await reset();
  await page.selectOption('#station', '厚岸');
  assert((await checkCount()) > 0);
  await page.selectOption('#price', '2000');
  await checkCount(0);
  await reset();
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => scrollTo(0,1500));
  await page.locator('.refine').click();
  await page.waitForFunction(() => document.querySelector('#q').getBoundingClientRect().top > 0);
  await page.goto(origin + prefix + '/japan-bento/?station=' + encodeURIComponent('鎌倉') + '#dishes');
  await page.locator('article.dish:visible').first().waitFor();
  const route = page.locator('.ride-ticket:visible');
  assert.equal(await route.getAttribute('href'),prefix + '/enoden/');
  if (shots) await page.screenshot({path:join(shots,lang+'-result.jpg')});
  return stationValues;
}

async function checkStores(page, prefix, options) {
  const home = prefix + '/japan-bento/';
  const rows = await page.locator('article.store').evaluateAll(cards =>
    cards.map(card => [...card.querySelectorAll('a[href]')].map(a => a.href)
      .filter(href => new URL(href).searchParams.has('station'))));
  assert(rows.length, 'station directory is empty');
  const choices = new Map();
  for (const links of rows) {
    assert(links.length, 'station is missing its menu link');
    for (const href of links) {
      const url = new URL(href);
      const station = url.searchParams.get('station');
      assert.equal(url.origin, origin, href);
      assert.equal(url.pathname, home, href);
      assert(options.includes(station), 'unknown station in ' + href);
      choices.set(station, href);
    }
  }
  assert.deepEqual([...choices.keys()].sort(), [...options].sort(), 'directory and menu station names');
  await page.goto(choices.get('東京'));
  assert.equal(await page.inputValue('#station'), '東京');
  assert.equal(await page.locator('article.dish:visible').filter({hasText:'チキン弁当'}).count(), 1);
  assert((await checkTickets(page, prefix)).length > 0, 'missing game on direct Tokyo link');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const errors = [];
    const context = await browser.newContext({serviceWorkers:'block', reducedMotion:'reduce'});
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) {
        errors.push('external request ' + url.href);
        return route.abort();
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', err => errors.push(page.url() + ' ' + err.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    page.on('requestfailed', req => {
      if (req.failure()?.errorText !== 'net::ERR_ABORTED') errors.push('failed request ' + req.url());
    });
    for (const [lang, prefix] of editions) {
      let stations;
      for (const [site, sections] of sites) {
        for (const section of sections) {
          const path = prefix + '/' + site + '/' + section;
          const label = [lang, site, section.slice(0,-1) || 'home'].join('-');
          await page.setViewportSize({width:320,height:568});
          const response = await page.goto(origin + path);
          assert.equal(response.status(), 200, path);
          assert.equal(new URL(page.url()).pathname, path);
          assert.equal(await page.locator('html').getAttribute('lang'), lang, path);
          assert.equal(await page.locator('h1').count(), 1, path);
          await inspectLayout(page, label);
          await checkTickets(page, prefix);
          if (site === 'taiwan-bento' && !section) {
            await page.fill('#q','花蓮站');
            assert.deepEqual(await checkTickets(page, prefix),[prefix+'/hualien/']);
          }
          if (site === 'japan-bento' && !section) stations = await checkMenu(page, prefix, lang);
          if (site === 'japan-bento' && section === 'stations/') await checkStores(page, prefix, stations);
          assert.deepEqual(errors, [], path);
          console.log(label + ' · 320/390/768/1366 OK');
        }
      }
    }
    await context.close();
    assert.deepEqual(errors, []);
    console.log(ticketTargets.size + ' localized game targets verified');
  } finally {
    await browser.close();
  }
})().catch(e => {console.error(e);process.exitCode=1;});
