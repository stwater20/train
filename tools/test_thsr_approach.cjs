// node tools/test_thsr_approach.cjs [local origin] [optional screenshot directory]
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8128', dir=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const errors=[];
    const p=await browser.newPage({locale:'zh-TW',hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.on('requestfailed',r=>{
      if(r.url().startsWith(base+'/')&&r.failure()?.errorText!=='net::ERR_ABORTED')console.error(r.url(),r.failure());
    });
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await p.addInitScript(()=>localStorage.setItem('cabZhushanInvite','1'));
    const el=s=>p.locator(s), tap=s=>el(s).tap();
    const snap=name=>dir&&p.screenshot({path:join(dir,'thsr-'+name+'.png')});
    const fit=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll(
      '#ovCard,.journey-copy,.hsr-launch,#lobbyDialog,#lobbyPanel,.hsr-course,.hsr-stock,.hsr-report,.hsr-conditions,.hsr-chart,.hsr-actions,#tripStrip'
    )].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1).map(x=>[x.id||x.className,x.clientWidth,x.scrollWidth,
      [...x.children].map(c=>[c.id||c.className,c.clientWidth,c.scrollWidth])])),[]);
    const go=async path=>{
      await p.goto(base+path,{waitUntil:'domcontentloaded'});
      await el('.journey-copy').waitFor({timeout:9000});
    };
    p.setDefaultTimeout(20000);
    for(const [lang,width,height] of [['en/',320,568],['ja/',360,740],['',1280,820],['',390,844]]){
      await p.setViewportSize({width,height});
      await go('/'+lang+'hualien/');
      assert.equal(await el('.hsr-launch').count(),0);
      await go('/'+lang);
      assert.equal(await el('.depart-buttons button > svg.li-icon[aria-hidden="true"]').count(),2);
      const card=el('.line-shelf [data-route=thsr]');
      assert.ok(await card.evaluate(b=>{
        const r=b.getBoundingClientRect();
        return r.left>=0&&r.right<=innerWidth&&b.previousElementSibling.dataset.route==='hualien';
      }));
      if(width===390)await snap('home');
      await card.tap();
      await p.waitForURL(base+'/'+lang+'thsr/');
      await el('.hsr-launch').waitFor();
      assert.match(await el('#approachTime').innerText(),/5–6/);
      await snap('lobby-'+width);
      assert.ok(await el('.hsr-launch').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
      await fit();
      await tap('.hsr-launch');
      assert.equal(await el('[data-approach]').count(),3);
      assert.ok(await el('[data-approach="11"]').innerText().then(s=>s.includes('230 → 160 → 80')));
      if(await el('[data-hsr-train=n700st]').getAttribute('aria-pressed')==='true')await tap('[data-hsr-train=t700]');
      await tap('[data-hsr-train=n700st]');
      assert.equal(await el('[data-hsr-train=n700st]').getAttribute('aria-pressed'),'true');
      assert.equal(new URL(p.url()).searchParams.get('train'),'n700st');
      await el('.hsr-stock img,.hsr-course img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      assert.equal(await el('.hsr-course img').evaluateAll(imgs=>new Set(imgs.map(img=>img.currentSrc)).size),3);
      await fit();
      assert.ok(await el('[data-approach="11"]').evaluate(b=>b.getBoundingClientRect().bottom<=b.closest('dialog').getBoundingClientRect().bottom));
      await snap('picker-'+width);
      await tap('[data-stops=all]');
      assert.equal(await el('[data-approach]').count(),9);
      assert.equal(await el('.hsr-course img').evaluateAll(async imgs=>{
        await Promise.all(imgs.map(img=>img.decode()));
        return new Set(imgs.map(img=>img.currentSrc)).size;
      }),9);
      await fit();
      if(width===390)await snap('all-stops');
      await tap('[data-stops=featured]');
    }
    // Take the normal DOM path into the cab, then accelerate only the test clock.
    await p.evaluate(()=>{sfxOn=false;voiceOn=false;});
    await tap('[data-approach="3"]');
    const running=async stop=>{
      await p.waitForFunction(i=>$('cabError')?.getClientRects().length||
        S.phase==='run'&&S.next===i&&S.practice&&S.job.approach?.stop===i,stop,{timeout:60000});
      assert.ok(!await el('#cabError').isVisible());
    };
    await running(3);
    await el('#loading').waitFor({state:'hidden',timeout:45000});
    assert.ok(await p.evaluate(()=>TRAIN.key==='n700st'&&currentLimit()===300&&S.v*3.6>296&&S.pos>33000&&S.pos<34000));
    assert.equal(await el('#hLim').evaluate(b=>getComputedStyle(b,'::before').content),'"ATC"');
    assert.match(await el('#tripStrip').innerText(),/起煞/);
    await fit();await snap('cab');
    await p.evaluate(()=>togglePause());
    await el('.hsr-report').waitFor();
    await tap('#resetPractice');
    await running(3);
    assert.ok(await p.evaluate(()=>S.job.passed.length===0&&!S.job.excess&&currentLimit()===300));
    const drive=()=>p.evaluate(()=>{
      const c=S.job.approach, start=S.t;
      for(let frame=0;frame<60*450&&S.phase==='run';frame++){
        if(frame%24===0){
          const a=nextAdvice();
          if(a.k==='door'){action();break;}
          if(a.n!=null)setNotch(a.n);
        }
        step(1/60);
      }
      return {station:c.name,sec:Math.round(S.t-start),late:S.log.at(-1)?.late,passed:S.job.passed,excess:S.job.excess,err:S.log.at(-1)?.err,phase:S.phase};
    });
    for(const stop of [3,8,11]){
      if(stop!==3){await tap('#nextPractice');await running(stop);}
      const result=await drive();
      console.log(result);
      assert.equal(result.phase,'practiceEnd');
      await el('.hsr-postcard img').evaluate(img=>img.decode());
      await fit();
      await snap('result-'+stop);
      assert.equal(result.passed.length,stop===11?3:2);
      assert.equal(result.excess,undefined);
      assert.ok(result.late<=0&&result.late>=-25);
      assert.ok(Math.abs(result.err)<=3);
      assert.equal(await el('.hsr-report .hit').count(),result.passed.length);
      assert.equal(await el('#nextPractice').count(),stop===11?0:1);
      const graph=el('#hsrReview'), rect=await graph.boundingBox();
      assert.ok(Number(await graph.getAttribute('max'))>200);
      await p.touchscreen.tap(rect.x+rect.width*.5,rect.y+rect.height*.5);
      assert.match(await graph.getAttribute('aria-valuetext'),new RegExp(({3:'6.0',8:'6.5',11:'8.0'})[stop]+' km'));
      await graph.press('Home');
      assert.match(await graph.getAttribute('aria-valuetext'),/300\.0 km\/h · N/);
      await graph.press('End');
      assert.match(await graph.getAttribute('aria-valuetext'),/· 0\.0 km\/h/);
    }
    const records=()=>p.evaluate(()=>load('cabPractice',{}));
    const saved=await records();
    assert.deepEqual(Object.keys(saved).sort(),[11,3,8].map(i=>'thsr/n700st/easy/morning/'+i+'/atc'));
    await tap('#repeatPractice');await running(11);
    await p.evaluate(()=>{
      // Speeding after the first change invalidates a closer stop too.
      S.pos=339000-.1;S.v=225/3.6;step(1/60);
      S.v=240/3.6;step(1/60);
      S.pos=344000-.1;S.v=150/3.6;step(1/60);
      S.pos=346800-.1;S.v=70/3.6;step(1/60);
      S.pos=STATIONS[S.next].pos;S.v=0;action();
    });
    assert.ok(await el('.hsr-over:visible').count());
    assert.equal(await el('.hsr-fault').count(),1);
    assert.deepEqual(await records(),saved);
    await tap('#repeatPractice');await running(11);
    await p.evaluate(()=>{S.pos=STATIONS[S.next].pos+16;step(1/60);});
    assert.equal(await el('.stop-plot').count(),0);
    assert.deepEqual(await records(),saved);
    await tap('#ovTitle');await tap('.hsr-launch');
    assert.equal(await el('.hsr-best:visible').count(),3);
    await tap('[data-hsr-train=t700]');
    assert.equal(await el('.hsr-best:visible').count(),0);
    await tap('#lobbyDialog header button');
    await p.evaluate(()=>{setEnv('rain');setDiff('pro');updateDeparture();});
    assert.match(await el('#approachTime').innerText(),/5–7/);
    await tap('.hsr-launch');await tap('[data-approach="3"]');
    for(const stop of [3,8,11]){
      if(stop!==3)await tap('#nextPractice');
      await running(stop);
      const r=await drive();
      console.log('700T rain',r);
      assert.equal(r.phase,'practiceEnd');
      assert.equal(r.excess,undefined);
      assert.ok(r.late<=0&&r.late>=-25);
      assert.ok(Math.abs(r.err)<=3);
    }
    assert.deepEqual(Object.keys(await records()).filter(k=>k.includes('t700')).sort(),[11,3,8].map(i=>'thsr/t700/pro/rain/'+i+'/atc'));
    // Start the longer sequence in the middle. Retrying must not switch
    // back to the featured list. No brake coaching with the aid disabled.
    await tap('#ovTitle');await tap('.hsr-launch');await tap('[data-stops=all]');
    await tap('[data-approach="4"]');await running(4);
    assert.equal(await el('#tripStrip strong').innerText(),'');
    for(let stop=4;stop<=11;stop++){
      if(stop>4){await tap('#nextPractice');await running(stop);}
      const r=await drive();
      assert.equal(r.phase,'practiceEnd');
      assert.equal(r.excess,undefined);
      assert.ok(r.late<=0&&r.late>=-25&&Math.abs(r.err)<=3,r.station);
      if(stop===4){
        await tap('#repeatPractice');await running(4);
        assert.ok(await p.evaluate(()=>S.job.approach.all&&S.job.trace.length<10));
        await drive();
      }
    }
    assert.equal(await el('#nextPractice').count(),0);
    await tap('#ovTitle');
    await tap('[data-dialog=practice]');await tap('[data-practice="3"]');
    await p.waitForFunction(()=>S.practice&&S.next===3);
    assert.ok(await p.evaluate(()=>!S.job.approach&&S.v*3.6<=48&&STATIONS[S.next].pos-S.pos<=280));
    assert.deepEqual(await p.evaluate(()=>[load('cabXP',0),load('cabRuns',0),load('cabPracticeSeries',{}),load('cabDuties',{})]),[0,0,{},{}]);
    // Visit all stations and return north. After each jump only the current
    // station's signs should be resident, including both platform faces.
    const signs=await p.evaluate(()=>[...STATIONS,STATIONS[0]].map(st=>{
      R3x.highSpeed.tick(st.pos);
      const objects=R3.scene.children.filter(o=>o.name.startsWith('thsr-'));
      const boards=objects.filter(o=>o.userData.thsrStop);
      return boards.every(o=>o.userData.thsrStop===st.en)&&boards.reduce((n,o)=>n+o.count,0)===24
        &&new Set(objects.map(o=>o.name)).size<=6;
    }));
    assert.deepEqual(signs,Array(13).fill(true));
    assert.deepEqual(errors,[]);
    console.log('THSR quick approaches, controls, speed checks, records and localized layouts OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
