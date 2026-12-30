'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8119';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({locale:'zh-TW',viewport:{width:1380,height:880}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/');
  await p.waitForSelector('.dispatch-entry');
  if(process.env.SHOTS)await p.screenshot({path:'/private/tmp/dispatchhome.jpg'});
  await Promise.all([p.waitForURL('**/dispatch/',{waitUntil:'domcontentloaded'}),p.click('.dispatch-entry')]);
  await p.waitForFunction(()=>document.querySelectorAll('#points button').length===3&&document.getElementById('loading')?.hidden);
  for(const [width,height] of [[1366,850],[390,844],[320,568],[844,390]]){
   await p.setViewportSize({width,height});
   await p.waitForFunction(()=>W===map.clientWidth&&H===map.clientHeight);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(await p.evaluate(()=>document.getElementById('play').getBoundingClientRect().bottom<=innerHeight));
   if(process.env.SHOTS)await p.screenshot({path:'/private/tmp/dispatch'+width+'.jpg',quality:95});
  }
  await p.setViewportSize({width:1280,height:816});
  assert.equal(await p.inputValue('#track'),'yt');
  await p.selectOption('#track','local');
  await p.click('#play');
  await p.waitForFunction(()=>beat>.4&&sound.spectrum()?.some(v=>v>0));
  if(process.env.SHOTS){
    await p.evaluate(()=>{for(let i=0;i<78;i++)advance(.25);paint()});
    await p.screenshot({path:'/private/tmp/dispatch-live.jpg',quality:95});
  }
  await p.keyboard.press('1');
  assert.equal(await p.evaluate(()=>points[0]),1);
  await p.click('#hold');
  assert(await p.evaluate(()=>hold));
  await p.focus('.rail-lang select');
  await p.keyboard.press('2');
  assert.equal(await p.evaluate(()=>points[1]),0,'select controls must not switch tracks');
  await p.click('#pause');
  const n=await p.evaluate(()=>beat);await p.waitForTimeout(150);
  assert.equal(await p.evaluate(()=>beat),n);
  await p.click('#ok');await p.click('#sound');
  assert(await p.evaluate(()=>mode==='run'&&muted));
  await p.click('#help');await p.click('#exit');
  await p.waitForFunction(()=>mode==='intro');
  for(let level=0;level<3;level++){
    await p.locator('.choices button').nth(level).click();
    await p.click('#play');
    const result=await p.evaluate(()=>{
      for(let i=0;i<3000&&mode==='run';i++){
        const d=config().duration;
        for(const t of trains){
          const part=(beat-t.at)/d;
          if(part>.75&&part<1&&points[0]!==Math.floor(t.dest/2))flip(0);
          const s=t.fork+1;
          if(part>1.75&&part<2&&points[s]!==t.dest%2)flip(s);
        }
        advance(.125);
      }
      return {good,mode,count:orders.length,score,record:best()};
    });
    assert.equal(result.good,result.count);assert.equal(result.mode,'end');assert(result.record>=result.score);
    await p.click('#exit');await p.waitForFunction(()=>mode==='intro');
    console.log(level,result);
  }
  await p.click('#play');
  assert(await p.evaluate(()=>{
    const c=config();advance(c.duration-beat+.01);flip(0);
    if(points[0]!==0)return false;
    while(mode==='run'&&beat<300)advance(.25);
    return mistakes===3&&mode==='end';
  }));
  const failed=await p.evaluate(()=>orders.slice());
  await p.click('#ok');await p.waitForFunction(()=>mode==='run');
  assert.deepEqual(await p.evaluate(()=>orders),failed,'retry must preserve the complete schedule');
  assert(await p.evaluate(()=>!good&&!mistakes&&!score&&!hold&&beat<2));

  const phone=await browser.newPage({hasTouch:true,viewport:{width:320,height:568},reducedMotion:'reduce'});
  phone.on('pageerror',e=>errors.push(e.message));
  await phone.route('**/dispatch/dispatch.js*',r=>r.abort(),{times:1});
  await phone.goto(base+'/dispatch/');
  await phone.waitForSelector('#mapRetry');
  assert.equal(await phone.textContent('#mapStatus'),'調度地圖載入失敗。');
  await phone.tap('#mapRetry');
  await phone.waitForSelector('#loading',{state:'hidden'});
  for(const [prefix,tip] of [['','點 1 切到 CD'],['en/','Tap 1 for CD'],['ja/','1 を押して CD へ']]){
    await phone.goto(base+'/'+prefix+'dispatch/');
    await phone.waitForFunction(()=>document.getElementById('loading')?.hidden);
    assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&$('play').getBoundingClientRect().bottom<=innerHeight));
    await phone.selectOption('#track','local');
    const original=await phone.evaluate(()=>orders.slice());
    await phone.tap('#points button:nth-child(2)');
    assert.equal(await phone.textContent('#target'),'B');
    await phone.tap('#play');
    assert.deepEqual(await phone.evaluate(()=>points),[0,1,1],'keep the tested switches');
    assert.deepEqual(await phone.evaluate(()=>orders),original);
    await phone.tap('#pause');await phone.tap('#retry');
    await phone.waitForFunction(()=>mode==='run');
    assert.deepEqual(await phone.evaluate(()=>orders),original,'retry while paused');
    assert(await phone.evaluate(()=>{
      advance(9.1-beat);
      return $('switches').firstChild.getAttribute('aria-disabled')==='true'&&$('points').firstChild.classList.contains('busy');
    }));
    // A real tap can land during a lock. Don't let Playwright wait until it clears.
    await phone.tap('#switches button:first-child',{force:true});
    assert.equal(await phone.evaluate(()=>points[0]),0,'passing trains lock both controls');
    await phone.evaluate(()=>advance(12-beat));
    assert.equal(await phone.textContent('#advice'),tip);
    assert.equal(await phone.locator('.suggest').count(),2);
    await phone.tap('#switches button.suggest');
    assert.equal(await phone.evaluate(()=>points[0]),1);
    await phone.tap('#points button.suggest');
    assert.equal(await phone.evaluate(()=>points[1]),0);
    await phone.tap('#hold');
    assert(await phone.evaluate(()=>{
      while(beat<40)advance(.25);
      return good===2&&hold&&sent===2;
    }));
    await phone.tap('#hold');
    assert(await phone.evaluate(()=>{
      // Following only the beginner hints should always produce a clear run.
      for(let i=0;i<1200&&mode==='run';i++){
        const hint=Number(guide.dataset.hint);
        if(hint>=0)flip(hint);
        advance(.25);
      }
      return good===orders.length&&!mistakes&&mode==='end';
    }));
    await phone.tap('#exit');await phone.waitForFunction(()=>mode==='intro');
  }
  await phone.close();
  assert.deepEqual(errors,[]);
  console.log('dispatch, records, pause, mute, interlocks, retry, touch and zh/en/ja guidance OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
