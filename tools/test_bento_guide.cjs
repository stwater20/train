// node tools/test_bento_guide.cjs [http://127.0.0.1:8191] [screenshots]
'use strict';
const assert = require('node:assert/strict');
const {mkdirSync} = require('node:fs');
const {chromium} = require('playwright');
const origin = new URL(process.argv[2] || 'http://127.0.0.1:8191').origin;
assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const output = process.argv[3];
if (output) mkdirSync(output, {recursive:true});

async function checkGuide(page, target, prefix) {
  const home = origin + prefix + '/bento/';
  await page.goto(home);
  const make = page.locator('.make-bento');
  assert.equal(await make.getAttribute('href'), prefix + '/bento/make/');
  for (const [width,height] of [[320,568], [390,844], [768,1024], [1366,820]]) {
    await page.setViewportSize({width,height});
    const box = await make.boundingBox();
    assert(box && box.y >= 0 && box.height >= 44 && box.y + box.height <= height);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (output) await page.screenshot({path:output+'/'+(prefix.slice(1)||'zh')+'-'+width+'.png'});
  }
  await page.setViewportSize({width:390,height:844});
  const budgets = page.locator('.budgets');
  await target.goto(home+'#budget');
  await target.locator('#budget .caps a').first().waitFor({state:'visible'});
  await budgets.locator('summary').click();
  const linksByPrice = budgets.locator('.caps a');
  assert.equal(await linksByPrice.count(), 6);
  for (const width of [320, 390, 768, 1024, 1366]) {
    await page.setViewportSize({width, height:844});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (output && [320, 390, 1366].includes(width))
      await budgets.screenshot({path:output+'/'+(prefix.slice(1)||'zh')+'-budget-'+width+'.png'});
  }
  for (const link of await linksByPrice.all()) {
    const url = new URL(await link.getAttribute('href'),home);
    const limit = url.searchParams.get('price');
    const expected = parseInt(await link.locator('span').innerText(),10);
    await target.goto(url.href);
    assert.equal(await target.inputValue('#price'),limit);
    const amounts = await target.locator('article.dish:visible').evaluateAll(
      rows=>rows.map(row=>Number(row.dataset.price)));
    assert.equal(amounts.length,expected,url.href);
    assert(amounts.every(price=>price>0 && price<=Number(limit)),url.href);
  }
  await budgets.locator('summary').click();
  await page.setViewportSize({width:390,height:844});
  const search = page.locator('#search');
  for (const [query,n] of [['台北車站 排骨',1], ['ＴＡＩＰＥＩ Station',1], ['東京駅',2],
                           ['東京 炸雞',1], ['横浜',1], ['橫濱站',1], ['蔬食',1],
                           ['海鮮',4], ['Pingxi Line',1], ['札幌',0]]) {
    await search.fill(query);
    assert.equal(await page.locator('article:visible').count(),n,query);
    assert.equal(new URL(page.url()).searchParams.get('q'),query);
  }
  const fallback = page.locator('#empty a[href*="/japan-bento/"]');
  await fallback.click();
  assert.equal(new URL(page.url()).pathname, prefix + '/japan-bento/');
  assert.equal(await page.inputValue('#q'),'札幌');
  assert.equal(await page.locator('.dish:visible').count(),3);
  await page.goBack();
  assert.equal(await search.inputValue(),'札幌');
  await page.click('#reset');
  await page.click('[data-place=jp]');
  await page.selectOption('#tag','fish');
  await page.reload();
  assert.equal(await page.locator('article:visible').count(),2);
  await page.click('#pick');
  const chosen = page.locator('article.chosen');
  const first = await chosen.getAttribute('id');
  await chosen.locator('.pick-actions button').click();
  assert.notEqual(await chosen.getAttribute('id'),first);
  assert.equal(await chosen.getAttribute('data-tag'),'fish');
  assert.equal(await chosen.getAttribute('data-region'),'jp');
  await chosen.locator('.pick-actions a').click();
  await search.fill('東京');
  await page.click('#pick');
  assert.equal(await chosen.getAttribute('id'),'tokyo-fukagawa');
  assert.equal(await chosen.locator('.pick-actions button').isVisible(),false);
  await page.click('#reset');
  assert.equal(new URL(page.url()).search,'');
  const links = await page.locator('article').evaluateAll(cards => cards.map(c => ({
    id:c.id, region:c.dataset.region, href:c.querySelector('.contact').href,
    source:c.querySelector('.source').href
  })));
  assert.equal(links.length,12);
  for (const {id,region,href,source} of links) {
    assert(href.startsWith(origin+prefix+'/'));
    await target.goto(href);
    if (region==='jp') {
      const dish = target.locator('article.dish:visible');
      assert.equal(await dish.count(),1,id);
      assert.equal(await dish.locator('.sources a').first().getAttribute('href'),source,id);
    } else {
      const slug = new URL(href).hash;
      assert.match(slug, id==='fengshan-two-eels' ? /^#store-/ : /^#office-/);
      assert(await target.locator(slug+' .phone').isVisible(),id);
    }
  }
  console.log(prefix||'zh','· maker entry, search, fallback, redraw and 12 buying links OK');
}

(async()=>{
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const ctx = await browser.newContext({hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
    await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/') ? r.continue() : r.abort());
    ctx.setDefaultTimeout(5000);
    const errors = [];
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    const page = await ctx.newPage(), target = await ctx.newPage();
    for (const prefix of ['','/en','/ja']) await checkGuide(page,target,prefix);
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
