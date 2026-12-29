// node tools/test_metro_discover.cjs [origin] [optional screenshot directory]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {join}=require('node:path');
const base=(process.argv[2]||'http://127.0.0.1:8157').replace(/\/$/,'');
const folder=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({hasTouch:true,locale:'zh-TW',serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url());});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    for(const [key,slug,count] of [
      ['hub','',6],['green','g/',3],['spur','r22a/',2],['taipei','station/r10/',3],
      ['fork','station/v26/',2],['planned','station/sb22/',2],['direct','fare/r28-r10/',3],
      ['short','fare/r22-r22a/',2],['red','fare/',3]
    ]){
      for(const [lang,width] of [['',390],['en/',320],['ja/',810],['',1280]]){
        const path=base+'/'+lang+'metro/';
        await page.setViewportSize({width,height:840});
        await page.goto(path+slug+'#discover',{waitUntil:'load'});
        const block=page.locator('#discover');
        await block.scrollIntoViewIfNeeded();
        const links=block.locator('a');
        assert.equal(await links.count(),count,slug);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,lang+slug);
        const targets=await links.evaluateAll(ls=>ls.map(a=>a.href));
        assert(targets.every(href=>href.startsWith(path+'station/')));
        assert.equal(new Set(targets).size,targets.length);
        if(key==='fork')assert(!targets.some(href=>/v1[01]\//.test(href)));
        if(key==='planned')assert(targets.every(href=>href.includes('station/sb')));
        if(key==='short')assert(targets.every(href=>href.includes('station/r22')));
        assert(await block.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
          img.loading='eager';
          await img.decode();
          return img.naturalWidth>0;
        })).then(matches=>matches.every(Boolean))));
        if(folder)await page.screenshot({path:join(folder,key+'-'+width+'.jpg')});
        if(key==='taipei'&&width===390){
          await page.locator('.line-tabs [data-line=bl]').tap();
          await page.locator('.ways [href="#discover"]').tap();
          await page.waitForURL('**/#discover');
          assert.equal(await page.locator('.line-tabs [aria-current=true]').getAttribute('data-line'),'bl');
          await links.first().tap();
          await page.waitForURL(targets[0]);
          assert.equal(await page.locator('.line-tabs [aria-current=true]').getAttribute('data-line'),'r');
        }
      }
      console.log(key+' localized station links and layout OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
