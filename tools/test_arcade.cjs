// Run after build_pages.py against a local static preview.
'use strict';
const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');
const base = new URL(process.argv[2] || 'http://127.0.0.1:8128').origin;
const editions = [['', 'zh-Hant'], ['/en', 'en'], ['/ja', 'ja']];
const play = {
  'n-gauge':'/n-gauge/#model', roam:'/live/play/#roam',
  track:'/track/', dispatch:'/dispatch/', lofi:'/lofi/', zero:'/hualien/?zero=1',
  bento:'/bento/make/', models:'/trains/models/', stamps:'/stamps/'
};
const games = Object.keys(play);
const intro = key => '/games/' + key + '/';
const direct = (prefix,key) => base + (play[key].startsWith('/live/play/') ? '' : prefix) + play[key];

async function test(browser,width,height,mobile) {
  const page = await browser.newPage({
    viewport:{width,height}, isMobile:mobile, hasTouch:mobile,
    reducedMotion:'reduce', serviceWorkers:'block'
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror',error => errors.push(page.url()+' '+error.message));
  await page.route('**/*',route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('home-intro-seen','1');
    Object.defineProperty(navigator,'share',{value:undefined});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text => { window.copied = text; }}});
  });
  const go = async path => {
    const response = await page.goto(base+path,{waitUntil:'domcontentloaded'});
    assert(response?.ok(),path+' '+response?.status());
  };
  const click = async (link,path) => {
    assert.equal(await link.evaluate(a => a.href),base+path);
    await Promise.all([
      page.waitForURL(base+path,{waitUntil:'domcontentloaded'}),
      mobile ? link.tap() : link.click()
    ]);
  };
  async function checkWidth() {
    const sizes = await page.evaluate(async () => {
      await document.fonts.ready;
      return [document.documentElement.scrollWidth,document.documentElement.clientWidth];
    });
    assert(sizes[0] <= sizes[1]+1 && sizes[1] <= width+1, page.url()+' overflow at '+width+'px: '+sizes);
  }
  async function checkCards(selector,prefix,link) {
    const cards = page.locator(selector);
    await cards.nth(games.length-1).waitFor({state:'attached'});
    const urls = await cards.evaluateAll((items,link) => items.map(item => ({
      home:[...item.querySelectorAll(link)].map(a=>a.href),
      all:[...item.querySelectorAll('a')].map(a=>a.href)
    })),link);
    assert.equal(urls.length,games.length,selector);
    for (const key of games) {
      const found = urls.filter(item => item.home.includes(base+prefix+intro(key)));
      assert.equal(found.length,1,selector+' missing or duplicate '+key);
      if (selector==='main article') assert(found[0].all.includes(direct(prefix,key)),key+' missing direct launch');
    }
  }
  async function checkLayout() {
    const failures=await page.locator('.collection article:visible').evaluateAll(async cards=>{
      await document.fonts.ready;
      return cards.flatMap(card=>{
        const box=s=>card.querySelector(s).getBoundingClientRect();
        const photo=box('.photo'), info=box('.caption'), title=box('h2'), label=box('.caption span'), button=box('.launch');
        const bad=info.top<photo.bottom-1 || label.top<photo.bottom+8 || title.bottom>info.bottom-8 ||
          Math.max(title.right,label.right)>button.left-6 || button.right>info.right-6 ||
          button.top<photo.bottom+6 || button.bottom>info.bottom-6 || button.height<44 ||
          card.scrollWidth>card.clientWidth+1;
        return bad?[card.querySelector('h2').textContent]:[];
      });
    });
    assert.deepEqual(failures,[],page.url()+' card overlap at '+width+'px');
  }
  async function inspect(path,key) {
    for (const [prefix,lang] of editions) {
      const here = prefix+path;
      if (prefix) {
        await Promise.all([
          page.waitForURL(base+here,{waitUntil:'domcontentloaded'}),
          page.locator('.rail-lang select').selectOption(here)
        ]);
      }
      assert.equal(page.url(),base+here);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      const select = page.locator('.rail-lang select');
      assert.equal(await select.inputValue(),here);
      assert.deepEqual((await select.locator('option').evaluateAll(opts => opts.map(o=>o.value))).sort(),
        editions.map(([p])=>p+path).sort());
      if (!key) {
        await checkCards('main article',prefix,'a');
        await checkLayout();
        for(const [group,count] of [['together',2],['challenge',3],['slow',4],['all',9]]){
          await page.locator('[data-mode="'+group+'"]').click();
          assert.equal(await page.locator('.collection article:visible').count(),count);
          await checkLayout();
          await page.waitForFunction(mode=>{
            const button=document.querySelector('[data-mode="'+mode+'"]');
            return document.querySelector('.featured').getAttribute('href')===button.dataset.link &&
              document.querySelector('.scene img:not(.leaving)').getAttribute('src')===button.dataset.shot;
          },group);
        }
      } else {
        const start = page.locator('.launch').first();
        assert(await start.isVisible(),here+' launch');
        assert.equal(await start.evaluate(a=>a.href),direct(prefix,key),here);
        const frames=page.locator('.frames a');
        const stage=page.locator('.screen');
        const links=await frames.evaluateAll(anchors=>anchors.map(a=>a.href));
        assert.equal(new Set(links).size,3,here+' three distinct shots');
        assert.equal(await stage.evaluate(el=>el.href),links[0]);
        assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'),
          'https://train.sectools.tw'+new URL(links[0]).pathname);
        await page.locator('.frames img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
        async function checkShot(index) {
          await page.waitForFunction(href=>document.querySelector('.screen').href===href,links[index]);
          assert.equal(await frames.nth(index).getAttribute('aria-current'),'true');
          assert.equal(await stage.locator('.effect').getAttribute('data-fx'),await frames.nth(index).getAttribute('data-effect'));
          assert.equal(await stage.locator('img:not(.leaving)').evaluate(i=>i.currentSrc),links[index]);
        }
        if(mobile)await frames.nth(1).tap();else await frames.nth(1).click();
        await checkShot(1);
        await stage.click();
        const viewer=page.locator('.viewer[open]');
        await viewer.waitFor();
        await viewer.locator('[data-delta="1"]').click();
        await checkShot(2);
        assert.equal(await viewer.locator('img').evaluate(i=>i.src),links[2]);
        await page.keyboard.press('ArrowRight');
        await checkShot(0);
        await page.keyboard.press('Escape');
        await viewer.waitFor({state:'hidden'});
        if(mobile&&key==='track'){
          await stage.evaluate(el=>{
            for(const [type,clientX] of [['touchstart',205],['touchend',90]]){
              // WebKit does not expose a constructible Touch in every context.
              const touch={target:el,identifier:1,clientY:95,clientX};
              const event=new Event(type,{bubbles:true,cancelable:true});
              el.dispatchEvent(Object.assign(event,{changedTouches:[touch],touches:type==='touchend'?[]:[touch]}));
            }
          });
          await checkShot(1);
          assert.equal(await viewer.count(),0);
        }

        const steps = await page.locator('.steps li').allTextContents();
        assert.equal(steps.length,3,here);
        assert(steps.every(step=>step.trim().length>0),here+' empty step');
        const share = page.locator('[data-share]').first();
        if (mobile) await share.tap(); else await share.click();
        await page.waitForFunction(()=>!!window.copied);
        const copied = await page.evaluate(()=>window.copied);
        assert([base+here,'https://train.sectools.tw'+here].includes(copied),here+' shared '+copied);
      }
      await checkWidth();
    }
  }
  try {
    for (const [prefix] of editions) {
      await go(prefix+'/');
      await checkCards('.play-shelf article',prefix,'a.game-home');
      const title = page.locator('.play-shelf h2 a');
      assert.equal(await title.evaluate(a => a.href),base+prefix+'/games/');
      await click(page.locator('.play-shelf a.game-home[href$="/games/track/"]'),prefix+intro('track'));
      assert.equal(await page.locator('.launch').first().evaluate(a=>a.href),direct(prefix,'track'));
    }
    await go('/');
    await click(page.locator('.play-shelf h2 a'),'/games/');
    await inspect('/games/');
    for (const key of games) {
      await go(intro(key));
      await inspect(intro(key),key);
    }
    // A failed image must not replace the good one or change the launch target.
    await page.route('**/art/arcade/track-2.jpg',route=>route.abort());
    await go('/games/track/');
    await page.locator('.frames a').nth(1).click();
    await page.locator('.problem:not(:empty)').waitFor();
    assert.equal(await page.locator('.screen').getAttribute('href'),'/art/arcade/track-1.jpg');
    assert.equal(await page.locator('.launch').first().getAttribute('href'),play.track);
    await page.locator('.frames a').nth(2).click();
    await page.locator('.frames a[aria-current=true][href$="track-3.jpg"]').waitFor();
    assert.deepEqual(errors,[]);
    console.log('Verified three editions of the shelf, hub and nine game pages at '+width+'×'+height+'.');
  } catch (error) {
    console.error('Failed at '+page.url()+' ('+width+'px)',errors);
    throw error;
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = process.argv.includes('--webkit') ? await webkit.launch() : await chromium.launch({channel:'chrome'});
  try {
    await test(browser,1366,900,false);
    await test(browser,360,800,true);
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
