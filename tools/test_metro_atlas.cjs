// node tools/test_metro_atlas.cjs [local origin] [optional screenshot folder]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {mkdirSync}=require('node:fs');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8191').origin;
assert(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const shots=process.argv[3];
if(shots)mkdirSync(shots,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    const snap=async n=>{if(shots)await p.screenshot({path:join(shots,n+'.jpg'),quality:94});};
    const ready=async()=>{
      await p.waitForSelector('.atlas-load',{state:'hidden'});
      await p.waitForSelector('.atlas .here .name');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.equal(await p.locator('.atlas .stop').count(),await p.evaluate(()=>metroPlaces.size));
    };
    // Reproduce a stalled script, then a failed request and an explicit retry.
    let release;
    const gate=new Promise(resolve=>release=resolve);
    await p.route('**/js/metro-atlas.js*',async r=>{await gate;await r.abort();},{times:1});
    const nav=p.goto(origin+'/metro/');
    try{
      await p.waitForSelector('.atlas-load');
      assert.match(await p.innerText('.atlas-load'),/捷運路網圖/);
      await p.locator('.atlas-load img').evaluate(img=>img.decode());
      await p.waitForFunction(()=>getComputedStyle(document.querySelector('.atlas-load')).opacity==='1');
      await snap('atlas-loading');
    }finally{release();await nav;}
    await p.waitForSelector('.atlas-load button');await snap('atlas-failed');
    assert.match(await p.innerText('.atlas-load'),/載入失敗/);
    await p.tap('.atlas-load button');await ready();
    const value=()=>p.locator('.atlas .count .num').allTextContents();
    const fares=await value();
    const theme=()=>p.evaluate(()=>document.documentElement.dataset.theme);
    const previous=await theme();
    await p.tap('#themeBtn');
    assert.notEqual(await theme(),previous);
    assert.deepEqual(await value(),fares);
    await snap('atlas-theme');
    const moves=await p.evaluate(async()=>{
      const svg=document.querySelector('.atlas svg'),before=svg.getAttribute('viewBox');
      let writes=0;
      const observe=new MutationObserver(list=>writes+=list.length);
      observe.observe(svg,{attributes:true,attributeFilter:['viewBox']});
      const pointer=(type,x,id)=>svg.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:410,pointerId:id,bubbles:true,pointerType:'touch'}));
      pointer('pointerdown',120,1);pointer('pointerdown',240,2);
      for(let i=0;i<24;i++){pointer('pointermove',120-i,1);pointer('pointermove',240+i,2);}
      pointer('pointerup',97,1);pointer('pointerup',263,2);
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      observe.disconnect();
      return {before,after:svg.getAttribute('viewBox'),writes};
    });
    assert.notEqual(moves.before,moves.after);
    assert.equal(moves.writes,1);
    assert.equal(await p.inputValue('#destination'),'');
    await p.tap('[data-count="time"]');
    assert.notDeepEqual(await value(),fares);
    for(const [width,height,lang] of [[320,568,'ja/'],[390,844,'en/'],[1280,860,'']]){
      await p.setViewportSize({width,height});
      await p.goto(origin+'/'+lang+'metro/');
      await ready();
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.atlas-count button')].every(b=>b.scrollWidth<=b.clientWidth+1)));
      await snap('atlas-'+width);
    }
    await p.fill('#destination','淡水');await p.keyboard.press('Enter');
    await p.waitForSelector('.atlas .runner');
    await p.waitForSelector('.atlas .runner',{state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('Metro atlas loading, retry, theme, mobile pinch batching, fare/time and trip animation OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
