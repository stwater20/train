// node tools/test_badge_goals.cjs [origin] [screenshot directory]
// Exercise real registration, flags, filtering, navigation and end-of-run awards.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8123',dir=process.argv[3];
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{
    const page=await b.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];
    page.setDefaultTimeout(8000);
    page.on('requestfailed',req=>{if(req.url().includes('badge-album'))console.error(req.failure(),req.url());});
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    const el=s=>page.locator(s),click=s=>el(s).click(),key=k=>page.keyboard.press(k);
    const open=path=>page.goto(base+path,{waitUntil:'load'});
    const visible=el('.pin-grid .pin:visible');
    const shot=async name=>{if(dir)await page.screenshot({path:dir+'/'+name+'.jpg',quality:93});};
    await open('/?badges=funny');
    await el('.pin-tools').waitFor();
    assert.equal(await visible.count(),6);
    assert.equal(await el('.pin-feature').getAttribute('data-feature'),'wakeUpCall');
    assert.deepEqual(await page.evaluate(()=>[ACHS.length,ACHS[67].id,new Set(ACHS.map(a=>a.id)).size]),[80,'komagome',80]);
    const search=el('.pin-find input');
    await search.pressSequentially('sectools');
    assert.equal(await visible.count(),0);
    assert.equal(await page.evaluate(()=>!!(ACH.hacker||HACK)),false);
    await search.fill('還沒開就下班');
    assert.equal(await visible.count(),0);
    await search.fill('８０');
    assert.equal(await visible.count(),1);
    await visible.click();
    assert.match(await el('#pinDetail').innerText(),/線索/);
    assert.doesNotMatch(await el('#pinDetail').innerText(),/複製貼上/);
    await key('Escape');
    await search.fill('鴿子');
    assert.equal(await visible.count(),1);
    await visible.click();
    await page.evaluate(()=>{frame=()=>{};prepareCab=async()=>true;sfxOn=voiceOn=false;});
    await click('.pin-start');
    await key('h');
    assert.deepEqual(await page.evaluate(()=>[S.phase,!!ACH.wakeUpCall,!!S.tut]),['run',true,false]);
    await page.evaluate(()=>{
      save('cabAch',{sgold:1700000000500,grad:1700000000000,wakeUpCall:1700000000100,bubbleTea:1700000000400});
      save('cabFlags',{done_airport:1700000000000,done_haneda:1700000000200,
        done_thsr:1700000000300,done_pingxi:1700000000400,'done_trip-sunrise':1700000000500,
        'done_metro-r-R08-R11':1700000000600,S_airport:1700000000000,S_haneda:1700000000200,S_chuo:1700000000500});
    });
    for(const prefix of ['','/en','/ja']){
      for(const width of [320,390,1280]){
        await page.setViewportSize({width,height:width===320?600:850});
        await open(prefix+'/?badges=routes');
        await el('.pin-tools').waitFor();
        const name='goals-'+(prefix.slice(1)||'zh')+width;
        await page.evaluate(()=>document.documentElement.dataset.theme=innerWidth===390?'dark':'light');
        await shot(name);
        assert.equal(await visible.count(),6);
        assert.deepEqual(await page.evaluate(()=>[ACH.grad,ACH.airLink,ACH.dualGold,!!ACH.mountainPair,lastNew.length]),
          [1700000000000,1700000000200,1700000000200,false,0]);
        assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#lobbyDialog,.pin-cover,.pin-feature,.pin-grid,.pin,.pin-tools')].every(n=>n.scrollWidth<=n.clientWidth+1)),name);
        await click('[data-pin="bulletPair"]');
        assert.equal(await el('#pinDetail progress').getAttribute('value'),'1');
        assert.equal(await el('.pin-legs .done').count(),1);
        assert.equal(await el('.pin-legs a:not(.done)').getAttribute('href'),prefix+'/shinkansen/');
        assert.ok(await el('#pinDetail').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
        await shot(name+'-detail');
        await key('Escape');
        await el('.pin-find select').selectOption('near');
        assert.equal(await visible.first().getAttribute('data-pin'),'bulletPair');
        await el('.pin-find select').selectOption('latest');
        assert.ok(await visible.first().evaluate(n=>n.classList.contains('on')));
        await click('[data-badges="4"]');
        assert.equal(await visible.first().getAttribute('data-pin'),'bubbleTea');
        await el('.pin-find select').selectOption('serial');
        assert.equal(await visible.first().getAttribute('data-pin'),'wakeUpCall');
        await shot(name+'-fun');
      }
    }
    await open('/?badges=routes');
    await click('[data-pin="bulletPair"]');
    await click('.pin-track');
    assert.equal(await el('.pin-feature').first().getAttribute('data-feature'),'bulletPair');
    await key('Escape');
    assert.match(await el('#albumShortcut').innerText(),/台日雙高鐵/);
    await click('#albumShortcut button');
    await click('[data-feature="bulletPair"]');
    await click('.pin-legs a:not(.done)');
    await page.waitForURL(base+'/shinkansen/');
    assert.match(await el('#albumShortcut').innerText(),/台日雙高鐵/);
    await page.evaluate(async()=>{
      frame=()=>{};prepareCab=async()=>true;sfxOn=voiceOn=false;
      await startGame(false,{mode:'regular'});
      for(let i=1;i<=6;i++){cueShow('call'+i,CALLS.stop(),{});driveCall();}
      if(ACH.calls)throw Error('Premature point-and-call award');
      cueShow('missed',CALLS.stop(),{});
      Object.assign(S,{score:120,t:380,pos:END});
      endGame();
    });
    assert.deepEqual(await page.evaluate(()=>[!!ACH.calls,!!ACH.bulletPair,lastNew.filter(id=>id==='bulletPair').length]),[false,true,1]);
    assert.equal(await el('.new-pins [data-pin="bulletPair"]').count(),1);
    await click('.pin-result a');
    await el('.pin-tools').waitFor();
    assert.ok(await page.evaluate(()=>ACH.bulletPair&&!lastNew.length));
    assert.notEqual(await el('.pin-feature').first().getAttribute('data-feature'),'bulletPair');
    await click('[data-pin="airLink"]');
    await click('.pin-share');
    assert.equal(await el('[data-earned="airLink"]').getAttribute('aria-pressed'),'true');
    await key('Escape');
    await click('[data-pin="freeWash"]');
    assert.equal(await el('#pinDetail .pin-link').getAttribute('href'),'/hualien/?weather=rain');
    await click('.pin-track');
    await click('[data-feature="freeWash"]');
    await click('.pin-track');
    assert.equal(await page.evaluate(()=>load('cabBadgeGoal','')),'');
    await page.evaluate(()=>{
      const saved={};
      for(const [i,k] of ROUTE_KEYS.entries())saved['done_'+k]=1700000001000+i;
      save('cabFlags',saved);
    });
    await open('/?badges=routes');
    assert.deepEqual(await page.evaluate(()=>lineBadges.map(a=>!!ACH[a.id])),[true,true,true,true,true,true]);
    assert.equal(await page.evaluate(()=>ACH.airLink),1700000000200);
    await page.evaluate(()=>{
      Object.assign(S,{phase:'end',calls:{ok:6,tot:6},comfort:90});
      driveEnd();
    });
    assert.equal(await page.evaluate(()=>!!ACH.calls),true);
    assert.deepEqual(errors,[]);
    console.log('80 stable badges, three locales, search, clues, sorting, route credit, goal tracking, completion and sharing OK');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
