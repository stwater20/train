// node tools/test_zero_finale.cjs [origin] [optional screenshot directory]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8157', out=process.argv[3];
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  page.setDefaultTimeout(5500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  async function load(path){
    await page.goto(base+path,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#ovExpress');
    await page.evaluate(()=>{frame=()=>{};prepareCab=async()=>true;sfxOn=voiceOn=false;Math.random=()=>.6;});
  }
  const click=s=>page.locator(s).click();
  const snap=async name=>{if(out)await page.screenshot({path:out+'/z-'+name+'.jpg',quality:92});};
  await load('/hualien/?zero=1');
  assert.equal(await page.locator('#zeroPass').isVisible(),true);
  assert.deepEqual(await page.evaluate(()=>[100,500,1000,10000,NaN,-1,'10000'].map(zeroTrain.powerFor)),Array(7).fill(50));
  await snap('pass');
  await click('#zeroBack');
  await page.locator('.lobby footer').scrollIntoViewIfNeeded();
  await snap('footer');
  await click('#ovExpress');
  for(const power of [10,25,50,100,500,1000,10000]){
    await click('[data-power="'+power+'"]');
    if(power===10000)await snap('last');
    await click('#zeroGo');
    await page.waitForFunction(p=>S.express&&S.multiplier===p&&S.phase==='run',power);
    await page.evaluate(()=>{
      setNotch(5);
      for(let i=0;i<250;i++)step(1/60);
      if(S.multiplier===10000){
        setNotch(0);step(.2);
        const pos=S.pos;
        setNotch(5);step(.02);
        if(S.pos<=pos||S.pos>=END)throw Error('discontinuous final arc');
      }
    });
    const [end,full,badges,xp]=await page.evaluate(()=>{
      for(let i=0;i<30000&&S.phase==='run';i++)step(1/60);
      return [S.pos===END&&S.phase==='end',Math.abs(S.maxV*3.6-currentLimit())<.001,JSON.parse(localStorage.getItem('cabAch')||'{}'),localStorage.getItem('cabXP')];
    });
    assert.ok(end&&full,'failed to reach top speed and finish at '+power);
    assert.ok(!xp||xp==='0');
    assert.equal(!!badges.zeroPass,power>=50);
    assert.equal(!!badges.zeroCentury,power>=100);
    assert.equal(!!badges.zeroKilo,power>=1000);
    assert.equal(!!badges.zeroFinale,power===10000);
    assert.equal(await page.locator('.zf-film').count(),Number(power===10000));
    if(power!==10000)await click('#zeroChange');
    console.log('cleared ×'+power);
  }
  await page.waitForTimeout(1600);
  await snap('film');
  await click('.zf-skip');
  await page.waitForTimeout(650);
  await snap('receipt');
  assert.equal(await page.locator('.pin-row [data-pin="zeroFinale"]').count(),1);
  const earned=await page.evaluate(()=>localStorage.getItem('cabAch'));
  await click('#zeroAgain');await page.keyboard.press('Escape');await page.waitForSelector('#zeroShare');
  assert.equal(await page.evaluate(()=>localStorage.getItem('cabAch')),earned);
  await click('#ovTitle');
  for (const [locale,width,height] of [['en',320,568],['ja',667,375],['',1280,780]]){
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    await load((locale?'/'+locale:'')+'/shinkansen/?zero=1');
    await page.waitForSelector('#zeroPass');
    await page.evaluate(()=>document.querySelector('#zeroPass').scrollTop=0);
    await snap('pass'+width);
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#zeroPass,[data-power]')].every(el=>el.scrollWidth<=el.clientWidth+1)));
    assert.equal(await page.locator('[data-power="10000"]').getAttribute('aria-pressed'),'true');
    await click('#zeroGo');
    await page.evaluate(()=>{setNotch(5);for(let i=0;i<410&&S.phase==='run';i++)step(1/60);});
    await page.waitForSelector('.zf-film');
    await click('.zf-skip');await snap('end'+width);
    assert.equal(await page.evaluate(()=>localStorage.getItem('cabAch')),earned);
  }
  assert.deepEqual(errors,[]);
  console.log('Unlock gates, continuity, receipt, replay, reduced motion, reload, locales and unranked isolation passed.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
