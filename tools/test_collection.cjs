'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const base=process.argv[2]||'http://127.0.0.1:8128',dir=process.argv[3];
  const page=await browser.newPage({viewport:{width:390,height:844},colorScheme:'light',hasTouch:true,locale:'zh-TW'});
  page.setDefaultTimeout(9500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const el=s=>page.locator(s), go=path=>page.goto(base+path,{waitUntil:'domcontentloaded'});
  const snap=async name=>{if(dir)await page.screenshot({path:dir+name+'.jpg',quality:93})};
  const check=async(name)=>{
    const gaps=await page.evaluate(()=>[...document.querySelectorAll('main,section,nav,article,.mast,.frame,.step,.filters,.choices')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.scrollWidth-x.clientWidth]));
    assert.deepEqual(gaps,[],name);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name);
  };
  await page.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async o=>window.sent=o.url,configurable:true}));
  try{
    await go('/trains/');
    await el('.collection-top img').evaluate(a=>a.decode());
    const paths=await el('.vehicle>a').evaluateAll(a=>a.map(x=>x.pathname));
    assert.equal(paths.length,12);
    await snap('catalog');
    await el('[data-group="thsr"]').tap();assert.equal(await el('.vehicle:visible').count(),2);
    await el('[data-group="all"]').tap();await el('#filter').fill('普悠瑪');assert.equal(await el('.vehicle:visible').count(),1);
    await el('#filter').fill('');
    await el('a[href="#compare"]').tap();
    await el('.choices select').first().selectOption('puyuma');
    assert.equal(await el('#pair b').first().innerText(),'TEMU2000');
    await el('#sharePage').tap();
    assert.equal(await page.evaluate(()=>location.href===window.sent),true);
    const presets=el('.spotting a');
    assert.equal(await presets.count(),3);
    for(const link of await presets.all()){
      const expected=(await link.getAttribute('href')).split('-').slice(1);
      await link.tap();
      await page.waitForFunction(keys=>[...document.querySelectorAll('#compare select')].every((s,i)=>s.value===keys[i]),expected);
    }
    await go('/trains/#compare-taroko-puyuma');
    assert.deepEqual(await el('#pair b').allInnerTexts(),['TEMU1000','TEMU2000']);
    await el('#compare').scrollIntoViewIfNeeded();
    await snap('compare');
    for (const path of paths){
      await go(path);
      await el('figure img').evaluate(i=>i.decode());
      if(path==='/trains/n700st/'){
        assert.equal(await el('figure img').getAttribute('src'),'/art/n700st.webp');
        assert.match(await el('figcaption').innerText(),/遊戲插畫/);
        assert.equal(await el('a[href="/thsr/?train=n700st"]').count(),1);
      }else assert.ok(await el('figure [rel*=license]').count());
      assert.ok(await el('.refs a').count());
      await check(path);
      if (path.includes('700t'))await snap('spec');
    }
    for (const [width,height] of [[320,640],[390,844],[768,900],[1366,844],[844,390]]) {
      await page.setViewportSize({width,height});
      for(const path of ['/trains/','/museum/','/trains/emu3000/','/status/']){
        await go(path);await check(path+' '+width);
        if(path==='/museum/' || path==='/trains/'){
          await el('main img').first().evaluate(i=>i.decode());
          if([390,1366].includes(width))await snap((path==='/museum/'?'museum':'fleet')+width);
        }
      }
    }
    await page.setViewportSize({width:390,height:844});
    await go('/museum/');
    assert.equal(await el('.stories article').count(),15);
    assert.equal(await el('#island .current').count(),1);
    await el('#nextEra').tap();assert.match(page.url(),/#map-1908/);
    await el('#era').selectOption('4');assert.match(await el('#mapText').innerText(),/南迴/);
    await el('#island').scrollIntoViewIfNeeded();await snap('map1991');
    await el('#era').selectOption('6');assert.equal(await el('#nextEra').isEnabled(),false);
    await el('#sharePage').tap();assert.match(await page.evaluate(()=>window.sent),/#map-2020/);
    await page.reload();await el('#era').waitFor();assert.equal(await el('#era').inputValue(),'6');
    await el('a[href="#year-1991"]').first().tap();
    await el('#year-1991 details summary').tap();assert.ok(await el('#year-1991 details a').first().isVisible());
    await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
    await el('#year-1991 a[href="#map-2020"]').tap();
    await page.waitForFunction(()=>document.getElementById('era').value==='6');
    assert.equal(await el('#year-1980 a[href*="northChongde"],#year-2014 a[href*="extended=1"],#year-2020 a[href*="trip=south"]').count(),3);
    await go('/museum/#year-1979');await snap('historical-dark');
    assert.deepEqual(errors,[]);
    console.log('12 verified vehicle pages, shareable comparison, museum timeline, maps, 5 viewport sizes OK');
  } catch(e){await snap('gallery-fail');throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
