// node tools/test_cab.cjs http://127.0.0.1:8128
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';

async function run(){
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(9000);
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    for(const lang of ['','/ja','/en']){
      await page.goto(base+lang+'/cab/');
      assert.equal(await page.locator('.overview img').evaluate(el=>el.naturalWidth),1859);
      assert.equal(await page.locator('.plate').count(),8);
      const pins=page.locator('.marker');
      const ids=await pins.evaluateAll(els=>els.map(el=>el.hash));
      assert.equal(new Set(ids).size,8);
      assert.deepEqual(ids,await page.locator('.map-links a').evaluateAll(els=>els.map(el=>el.hash)));
      assert.equal(await page.evaluate(()=>{
        const all=[...document.querySelectorAll('[id]')].map(n=>n.id);
        return new Set(all).size===all.length;
      }),true,'Duplicate ID on '+lang);
      for(const width of [320,375,501,768,1250,390]){
        await page.setViewportSize({width,height:844});
        assert.deepEqual(await page.evaluate(()=>{
          const issues=[];
          const rects=Array.from(document.querySelectorAll('.marker b'),el=>el.getBoundingClientRect());
          if(document.documentElement.scrollWidth>innerWidth)issues.push('overflow');
          for(let i=0;i<rects.length;i++){
            const a=rects[i];
            for(const b of rects.slice(0,i)){
              if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)issues.push('overlap '+i);
            }
          }
          return issues;
        }),[],lang+' '+width);
      }
      for(let i=0;i<ids.length;i++){
        await pins.nth(i).click();
        assert.equal(new URL(page.url()).hash,ids[i]);
        const plate=page.locator(ids[i]);
        assert.ok((await plate.boundingBox()).y<50);
        const buttons=plate.locator('button');
        const pictures=new Set();
        for(const choice of await buttons.all()){
          await choice.click();
          assert.equal(await plate.locator('button[aria-pressed=true]').count(),1);
          assert.equal(await plate.locator('.result').textContent(),await choice.getAttribute('data-note'));
          if(!lang)pictures.add((await plate.locator('svg').screenshot()).toString('base64'));
        }
        if(!lang)assert.equal(pictures.size,await buttons.count(),ids[i]+' diagram unchanged');
        await plate.locator('a[href="#cab-map"]').click();
      }
      await page.locator('.intro a').click();
      assert.equal(new URL(page.url()).hash,'#practice');
      console.log(lang+'/cab/ panorama, diagram states and mobile layout OK');
    }
    const notch=page.locator('#handle');
    const set=n=>notch.evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'));},n);
    await set(5);
    assert.equal(await notch.inputValue(),'0','Interlock');
    await page.locator('#door').click();
    await set(5);
    await page.waitForSelector('#atp.active');
    await set(0);
    await page.waitForSelector('#atp:not(.active)');
    assert.ok(await page.isDisabled('#door'));
    for(const [state,notch,pressure] of [[0,0,0],[1,-2,88],[2,-6,264]]){
      await set(notch);
      const caption=await page.textContent('#cab-pressure .s'+state);
      assert.equal(caption,pressure+' kPa');
      assert.equal(await page.innerText('#bc'),'BC '+caption);
    }
    await page.click('#eb');
    assert.equal(await page.innerText('#notch'),'EB');
    assert.equal(await page.innerText('#bc'),'BC 440 kPa');
    assert.ok(await notch.isDisabled());
    await page.waitForSelector('#door:enabled');
    assert.equal(await page.innerText('#notch'),'N');
    assert.equal(await page.textContent('#speed'),'0');
    await set(4);
    await page.click('#restart');
    assert.equal(await page.innerText('#bc'),'BC 0 kPa');
    assert.equal(await page.textContent('#speed'),'0');
    assert.deepEqual(errors,[]);
    console.log('Door interlock, ATP, brake pressure, emergency stop and reset OK');
  } finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
