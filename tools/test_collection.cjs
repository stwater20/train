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
    assert.equal(paths.length,19);
    assert.equal(new Set(paths).size,paths.length);
    const matches=()=>el('.vehicle:visible').evaluateAll(rows=>rows.map(r=>r.dataset.key).sort());
    await el('#theme').selectOption('classic');
    assert.deepEqual(await matches(),['ck124','dr2700','emu100','r100']);
    await el('#filter').fill('白鐵仔');
    assert.deepEqual(await matches(),['dr2700']);
    await el('.collection-tools button').filter({hasText:'清除篩選'}).tap();
    assert.equal((await matches()).length,19);
    await el('#theme').selectOption('local');
    assert.deepEqual(await matches(),['dr1000','emu500','emu800','emu900']);
    await el('#theme').selectOption('drive');
    const driveKeys=await matches();
    assert.equal(driveKeys.length,13);
    await el('#theme').selectOption('');
    await el('#filter').fill('ＥＭＵ-８００');
    assert.deepEqual(await matches(),['emu800']);
    await el('#filter').fill('');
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
    assert.equal(await presets.count(),6);
    for(const link of await presets.all()){
      const expected=(await link.getAttribute('href')).split('-').slice(1);
      await link.tap();
      await page.waitForFunction(keys=>[...document.querySelectorAll('#compare select')].every((s,i)=>s.value===keys[i]),expected);
    }
    await go('/trains/#compare-taroko-puyuma');
    assert.deepEqual(await el('#pair b').allInnerTexts(),['TEMU1000','TEMU2000']);
    await el('#compare').scrollIntoViewIfNeeded();
    await snap('compare');
    const years=new Set();
    for (const path of paths){
      await go(path);
      await el('figure img').evaluate(i=>i.decode());
      if(path==='/trains/n700st/'){
        assert.equal(await el('figure img').getAttribute('src'),'/art/n700st.webp');
        assert.match(await el('figcaption').innerText(),/遊戲插畫/);
        assert.equal(await el('a[href="/thsr/?train=n700st"]').count(),1);
      }else assert.ok(await el('figure [rel*=license]').count());
      assert.ok(await el('.refs a').count());
      const key=path.split('/')[2];
      assert.equal(await el('.fleet-drive').count(),Number(driveKeys.includes(key)));
      assert.equal(await el('.specs dt').count(),5);
      const href=await el('.archive-link').getAttribute('href');
      assert.match(href,/^\/museum\/#year-\d{4}$/);
      years.add(href.split('#')[1]);
      if(key==='emu900')assert.deepEqual(await el('.cars .marked').allInnerTexts(),['1','10']);
      if(key==='emu3000')assert.deepEqual(await el('.cars .marked').allInnerTexts(),['6']);
      if(['dr1000','emu800','emu500'].includes(key)){
        const route=key==='dr1000'?'pingxi':'hualien';
        assert.equal(await el('.fleet-drive').getAttribute('href'),'/'+route+'/?train='+key);
      }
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
    assert.equal(await el('.stories article').count(),30);
    for(const id of years)assert.equal(await el('#'+id).count(),1);
    assert.equal(await el('.contact-sheet a').count(),9);
    assert.equal(await el('.archive-photo [rel~=license]').count(),9);
    for(const link of await el('.contact-sheet a').all()){
      const id=await link.getAttribute('href'),full=el(id+' .archive-photo img');
      assert.equal(await full.getAttribute('src'),await link.locator('img').getAttribute('src'));
      await full.scrollIntoViewIfNeeded();
      await full.evaluate(i=>i.decode());
    }
    await el('#archives').scrollIntoViewIfNeeded();await snap('archive-index');
    const dates=await el('#era option').evaluateAll(opts=>opts.map(o=>o.value));
    assert.deepEqual(dates,['1893','1908','1922','1924','1926','1979','1980','1982','1991','2014','2020']);
    assert.equal(await el('#island .current').count(),1);
    await el('#nextEra').tap();assert.match(page.url(),/#map-1908/);
    for(const year of dates){
      await el('#era').selectOption(year);
      assert.equal(await el('#island .current').count(),1);
      assert.equal(await el('#mapText [data-caption]:visible').getAttribute('id'),'map-'+year);
      assert.equal(await el('#map-'+year+' a').getAttribute('href'),'#year-'+(year==='1893'?'1887':year));
    }
    await el('#era').selectOption('1991');assert.match(await el('#mapText').innerText(),/南迴/);
    await el('#island').scrollIntoViewIfNeeded();await snap('map1991');
    await el('#era').selectOption('2020');assert.equal(await el('#nextEra').isEnabled(),false);
    await el('#sharePage').tap();assert.match(await page.evaluate(()=>window.sent),/#map-2020/);
    await page.reload();await el('#era').waitFor();assert.equal(await el('#era').inputValue(),'2020');
    await page.waitForFunction(()=>document.getElementById('island').getBoundingClientRect().bottom>innerHeight/4);
    await el('#era').selectOption('1991');
    await el('#map-1991 a').tap();
    await el('#year-1991 details summary').tap();assert.ok(await el('#year-1991 details a').first().isVisible());
    await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
    await el('#year-1991 a[href="#map-2020"]').tap();
    await page.waitForFunction(()=>document.getElementById('era').value==='2020');
    assert.equal(await el('#year-1980 a[href*="northChongde"],#year-2014 a[href*="extended=1"],#year-2020 a[href*="trip=south"]').count(),3);
    await go('/museum/#year-1979');await snap('historical-dark');
    for(const lang of ['en','ja']){
      for(const width of [320,768,1366]){
        await page.setViewportSize({width,height:844});
        for(const path of ['/trains/#compare-emu100-emu3000','/trains/dr1000/','/museum/#map-1982']){
          await go('/'+lang+path);
          await check(lang+path+' '+width);
        }
      }
      assert.equal(await el('#era').inputValue(),'1982');
      await el('#map-1982 a').click();
      await el('#year-1982 .related a[href="#year-1966"]').click();
      await el('#year-1966 a[href$="/trains/dr2700/"]').click();
      assert.equal(await el('.archive-link').getAttribute('href'),'/'+lang+'/museum/#year-1966');
    }
    assert.deepEqual(errors,[]);
    console.log('19 vehicle pages, 30 chapters, 9 archive images, 11 maps, three languages and five viewport sizes OK');
  } catch(e){await snap('gallery-fail');throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
