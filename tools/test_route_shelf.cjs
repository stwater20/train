// node tools/test_route_shelf.cjs http://127.0.0.1:8196 [screenshot folder]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8196';
const shots=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const errors=[];
  try{
    for(const net of ['japan','metro']){
      const jp=net==='japan', result=jp?'#results':'.trip-go';
      const p=await browser.newPage({viewport:{width:390,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(3500);
      const open=async(lang,params='')=>{
        await p.goto(base+lang+'/'+net+'/'+params);
        await p.waitForSelector('dialog.route-shelf',{state:'attached'});
      };
      const fit=async()=>{
        const info=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,
          ...[...document.querySelectorAll('dialog[open],.shelf-journey,.trip-go,.trip-summary')].filter(x=>x.offsetWidth&&x.scrollWidth>x.clientWidth+2).map(x=>x.className)]);
        assert.deepEqual(info,[info[1],info[1]]);
      };
      const shot=async(name)=>{if(shots)await p.screenshot({path:shots+'/'+net+'-'+name+'.png'});};
      await open('');
      assert.ok(await p.locator('.shelf-launch').isHidden());
      await open('',jp?'?from=tokyo&to=shinjuku&mode=stops':'?from=r10&to=br01');
      await p.locator(result+' .shelf-save').click();
      assert.equal(await p.getAttribute(result+' .shelf-save','aria-pressed'),'true');
      const {searchParams:q}=new URL(p.url());
      await fit();await shot('route');
      for(const [width,lang] of [[320,'/en'],[1280,'/ja'],[390,'']]){
        await p.setViewportSize({width,height:765});
        await open(lang);
        await p.click('.shelf-launch');
        await p.waitForSelector('.route-shelf[open]');
        await fit();await shot('dialog-'+width);
        await p.locator('.shelf-select').first().click();
        const query=new URL(p.url()).searchParams;
        assert.equal(query.get('from'),q.get('from'));
        assert.equal(query.get('to'),q.get('to'));
        if(jp)assert.equal(query.get('mode'),'stops');
        await fit();await shot('trip-'+width);
      }
      await p.click('.shelf-launch');
      await p.locator('.shelf-return').first().click();
      const reversed=new URL(p.url()).searchParams;
      assert.equal(reversed.get('from'),q.get('to'));assert.equal(reversed.get('to'),q.get('from'));
      await p.click('.shelf-launch');
      await p.click('.shelf-clear');
      assert.equal(await p.locator('.shelf-journey').count(),1);
      await p.click('.route-shelf .shelf-save');
      await p.keyboard.press('Escape');
      assert.ok(await p.locator('.shelf-launch').isHidden());
      await p.close();
      console.log(net,'saved, recalled, reversed and deleted in three locales');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
