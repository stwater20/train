// node tools/test_home_entry.cjs [origin] — run against the generated site.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const playLink='a[href="/live/play/"]';

async function run(){
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(8000);
    const errors=[],maps=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{
      const map=new URL(r.url()).pathname.match(/\/js\/rail-map\/(\w+)\.js$/);
      if(map)maps.push(map[1]);
    });
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url==='https://rail-play.sectools.tw/status')return r.fulfill({
        headers:{'Access-Control-Allow-Origin':'*'},json:{online:12,available:3,full:false}
      });
      return url.startsWith(base+'/')?r.continue():r.abort();
    });
    await page.addInitScript(()=>{
      localStorage.setItem('cabRoute',JSON.stringify('pingxi'));
    });
    async function visit(path,line){
      maps.length=0;
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.locator('.lobby .journey').waitFor();
      assert.equal(await page.locator('.journey').getAttribute('data-line'),line,path);
      assert.equal(await page.evaluate(()=>ROUTE.key),line,path);
    }
    for(const [prefix,lang,width] of [['/','zh',1366],['/en/','en',320],['/ja/','ja',390]]){
      await page.setViewportSize({width,height:844});
      await visit(prefix,'hualien');
      assert.deepEqual(maps,['hualien'],prefix);
      assert.equal(await page.locator('#routeArt').getAttribute('data-line'),'hualien');
      assert.equal(await page.locator('.line-card[aria-current]').getAttribute('data-route'),'hualien');
      assert.equal(await page.evaluate(()=>corridor===RAIL_MAP.hualien&&!!corridor?.bearing.length),true);
      const entry=page.locator('.play-shelf + .play-stop > a.play-entry');
      await entry.waitFor();
      const stamps=page.locator('.play-stop > .stamps-entry');
      assert.equal(await stamps.getAttribute('href'),prefix+'stamps/');
      const original=await entry.elementHandle();
      await page.evaluate(()=>showLobby());
      await entry.waitFor();
      assert.equal(await entry.evaluate((node,old)=>node===old,original),true);
      assert.equal(await page.locator(playLink).count(),1);
      assert.equal(await stamps.count(),1);
      assert.equal(await stamps.evaluate(a=>a.scrollWidth<=a.clientWidth+1),true);
      assert.equal(await entry.getAttribute('data-language'),lang);
      assert.equal(await page.locator('.play-stop + #travelTitle').count(),1);
      assert.equal(await entry.evaluate(a=>a.scrollWidth<=a.clientWidth+1),true);
      await entry.scrollIntoViewIfNeeded();
      await page.locator('.play-entry.can-join').waitFor();
      assert.match(await entry.locator('small').textContent(),/12.*3/);
      await visit(prefix+'enoden/?vs=652A','enoden');
      assert.deepEqual(maps,['enoden']);
      assert.match(await page.locator('.challenge').textContent(),/652/);
      assert.equal(await page.evaluate(()=>new URL(shareUrl()).pathname),prefix+'enoden/');
    }
    await visit('/?extended=1&vs=730S','hualien');
    assert.equal(await page.evaluate(()=>ROUTE.extended&&CHALLENGE.score===730),true);
    await visit('/pingxi/?trip=northNanao','pingxi');
    assert.equal(await page.evaluate(()=>ROUTE.journey.id),'northNanao');
    await visit('/thsr/?train=n700st','thsr');
    assert.equal(await page.evaluate(()=>TRAIN.key),'n700st');
    assert.deepEqual(errors,[]);
    console.log('Home routes, matching rail maps, single game link on redraw and shared trips OK.');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
