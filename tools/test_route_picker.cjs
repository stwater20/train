// node tools/test_route_picker.cjs http://127.0.0.1:8128 [screenshots-dir]
// Use disposable browser storage. No real passenger data or payment services.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const dir=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const errors=[];
    for(const [lang,width,height] of [['',390,844],['en/',320,640],['ja/',768,1024],['',1366,868]]){
      const p=await browser.newPage({viewport:{width,height},isMobile:width<768,hasTouch:width<768,locale:'zh-TW',reducedMotion:'reduce'});
      p.on('pageerror',e=>errors.push(e.message));
      const snap=name=>dir&&p.screenshot({path:join(dir,name+'-'+width+'.png')});
      const go=async path=>{await p.goto(base+'/'+lang+path,{waitUntil:'domcontentloaded'});await p.waitForSelector('.pick-line');};
      const field=p.locator('#lineSearch'), found=p.locator('.pick-row:visible');
      const fit=async()=>{
        const issues=await p.evaluate(()=>Array.from(document.querySelectorAll('#lobbyPanel,dialog,.pick-row,.pick-target,.pick-results,.trial-print,.trial-stop,.stop-plan,time,thead th,.stop-plan td,.card button'))
          .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.nodeName));
        assert.deepEqual(issues,[],lang+width);
      };
      await go('');
      await p.locator('#zhushanInvite button').click();
      if(width>1200)assert.ok(await p.locator('.line-title h2').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>70));
      await p.evaluate(()=>localStorage.setItem('cabFavoriteRoutes','["__proto__",{},1]'));
      await p.click('.pick-line');
      assert.equal(await found.count(),13);
      await fit();
      if(width===320){
        const visible=await p.evaluate(()=>{
          const v=visualViewport;
          Object.defineProperty(v,'height',{value:306,configurable:true});
          v.dispatchEvent(new Event('resize'));
          const box=document.querySelector('#lobbyDialog').getBoundingClientRect();
          const list=document.querySelector('.pick-results').getBoundingClientRect();
          delete v.height;
          v.dispatchEvent(new Event('resize'));
          return box.bottom<=306&&list.height>=104&&list.bottom<=box.bottom+1;
        });
        assert.ok(visible,'route choices should stay above the keyboard');
      }
      await p.click('[data-line="enoden"] .pick-save');
      await p.click('[data-filter="saved"]');
      assert.equal(await found.count(),1);
      await p.reload({waitUntil:'domcontentloaded'});
      await p.click('.pick-line');
      await snap('routes');
      await p.click('[data-filter="saved"]');
      assert.equal(await found.getAttribute('data-line'),'enoden');
      await p.click('[data-line="enoden"] .pick-save');
      assert.equal(await found.count(),0);
      assert.ok(await p.isVisible('.pick-empty'));
      await p.click('.pick-empty button');
      await p.click('[data-filter="JP"]');
      assert.equal(await found.count(),7);
      await field.fill('EMU800');
      assert.equal(await found.count(),0);
      await p.click('[data-filter="TW"]');
      assert.equal(await found.count(),1);
      await p.click('[data-filter="all"]');
      for(const [q,key] of [['ＥＭＵ８００','hualien'],['志学','hualien'],['志學','hualien'],['Keiyō','keiyo'],['江ノ電','enoden'],['臺灣高鐵','thsr'],['N700ST','thsr']]){
        await field.fill(q);
        assert.equal(await found.count(),1,q);
        assert.equal(await found.getAttribute('data-line'),key,q);
      }
      await field.press('Enter');
      await p.waitForURL(base+'/'+lang+'thsr/');
      await p.click('.line-stats button');
      await fit();
      assert.equal(await p.locator('.stop-plan tbody tr').count(),12);
      assert.equal(await p.locator('.stop-plan time').count(),22);
      assert.ok(await p.locator('.stop-plan time').evaluateAll(times=>times.every(t=>t.getClientRects().length===1&&/^\d\d:\d\d:\d\d$/.test(t.textContent))));
      await snap('timetable');
      await p.click('#lobbyDialog header button');
      await go('hualien/');
      await p.evaluate(()=>{
        localStorage.setItem('cabPractice',JSON.stringify({[practiceKey(1)]:'invalid'}));
        localStorage.setItem('cabDuties',JSON.stringify({[serviceKey('peak')]:{stars:-1,score:'bad'}}));
      });
      await p.click('[data-dialog="duties"]');
      await p.click('#lobbyDialog header button');
      await p.click('[data-dialog="practice"]');
      await fit();
      await snap('practice');
      if(width===390){
        await p.click('#lobbyDialog header button');
        await p.click('.plan-link');
        await p.click('.stop-plan [data-practice="2"]');
        await p.waitForFunction(()=>S.practice&&S.next===2&&S.phase==='run');
        await p.evaluate(()=>{S.pos=STATIONS[S.next].pos;S.v=0;action()});
        await p.click('#ovTitle');
        await p.click('[data-dialog="practice"]');
        await p.click('.trial-start');
        for(const [idx,error] of [3,-1,.5].entries()){
          await p.waitForFunction(i=>S.phase==='run'&&S.job?.trial?.length===i,idx);
          assert.ok(await p.evaluate(()=>S.practice&&trialStages[S.job.trial.length].stop===S.next));
          if(idx===1){
            await p.evaluate(()=>togglePause());
            await p.click('#resetPractice');
            assert.equal(await p.evaluate(()=>S.job.trial.length),1);
          }
          await p.evaluate(e=>{S.job.brakeAt=148;S.pos=STATIONS[S.next].pos+e;S.v=0;action()},error);
          await p.waitForSelector('#advanceTrial');
          await fit();
          assert.equal(await p.locator('.trial-stop.hit').count(),idx+1);
          const side=await p.evaluate(()=>{
            const rail=document.querySelector('.stop-track').getBoundingClientRect();
            return document.querySelector('.stop-track svg').getBoundingClientRect().right-rail.x-rail.width/2;
          });
          assert.equal(Math.sign(side),Math.sign(error));
          if(idx<2)await p.click('#advanceTrial');
        }
        assert.equal(await p.evaluate(()=>trialBest()),3);
        assert.equal(await p.evaluate(()=>load('cabXP',0)),0);
        await snap('result');
        await p.click('#advanceTrial');
        await p.evaluate(()=>{S.pos=STATIONS[S.next].pos+16;step(1/60)});
        assert.equal(await p.locator('.trial-stop.miss').count(),1);
        assert.equal(await p.locator('.stop-plot').count(),0);
        await p.click('#ovTitle');
        await go('shinkansen/');
        assert.ok(await p.evaluate(()=>trialStages.every(s=>s.stop===1)&&trialBest()===null));
        await go('hualien/');
        assert.equal(await p.evaluate(()=>trialBest()),3);
      }
      await p.goto(base+'/'+lang+'metro/drive/?line=r&start=R08&end=R11',{waitUntil:'domcontentloaded'});
      await p.selectOption('#metroDuty','trial');
      assert.equal(await p.locator('#metroTrial .trial-stop:visible').count(),3);
      await fit();
      await p.locator('#metroTrial').scrollIntoViewIfNeeded();
      await snap('metro-trial');
      if(width===320){
        await p.click('#ovGo');
        await p.waitForFunction(()=>S.practice&&S.job.trial?.length===0);
        await p.evaluate(()=>{S.pos=STATIONS[S.next].pos+3.01;S.v=0;action()});
        assert.equal(await p.locator('.trial-stop.miss').count(),1);
        await fit();
      }
      assert.deepEqual(errors,[]);
      console.log(lang||'zh',width,'OK');
      await p.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
