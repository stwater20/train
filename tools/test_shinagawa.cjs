// Real train physics, with the simulation clock accelerated for these stops.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {join}=require('node:path');
const [base='http://127.0.0.1:8928',dir]=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const p=await browser.newPage({locale:'zh-TW',hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    const el=s=>p.locator(s),tap=s=>el(s).tap(),snap=name=>dir&&p.screenshot({path:join(dir,name+'.png')});
    const fit=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll(
      '#ovCard,.journey-copy,.hsr-launch,#lobbyDialog,#lobbyPanel,.hsr-course,.hsr-report,.hsr-chart,.hsr-actions,#tripStrip'
    )].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1).map(x=>[x.id||x.className,x.clientWidth,x.scrollWidth])),[]);
    p.setDefaultTimeout(30000);
    for(const [lang,width,height] of [['en/',320,568],['ja/',375,812],['',1200,770],['',390,844]]){
      await p.setViewportSize({width,height});
      await p.goto(base+'/'+lang+'shinkansen/',{waitUntil:'domcontentloaded'});
      await el('.hsr-launch').waitFor();
      await fit();
      await tap('.hsr-launch');
      await el('.hsr-course img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
      assert.equal(await el('[data-approach]').count(),3);
      await fit();if(dir)await p.waitForTimeout(380);await snap('picker-'+width);
    }
    await p.evaluate(()=>{sfxOn=false;voiceOn=false;});
    for(const wet of [false,true]){
      if(wet){
        await tap('#ovTitle');await p.evaluate(()=>{setEnv('rain');updateDeparture();});await tap('.hsr-launch');
      }
      for(const id of [1,2,3]){
        await tap(id===1?'[data-approach="1"]':'#nextPractice');
        await p.waitForFunction(id=>S.phase==='run'&&S.job?.approach?.id===id,id,{timeout:65000});
        await el('#loading').waitFor({state:'hidden'});
        await fit();
        if(!wet&&id===1)await snap('cab');
        const run=await p.evaluate(()=>{
          const first=S.job.approach.initial;
          for(let f=0;f<60*400&&S.phase==='run';f++){
            if(f%24===0){
              const a=nextAdvice();
              if(a.k==='door'){action();break;}
              if(a.n!=null)setNotch(a.n);
            }
            step(1/60);
          }
          return {first,err:S.log.at(-1)?.err,late:S.log.at(-1)?.late,passed:S.job.passed,overspeed:S.job.excess};
        });
        assert.equal(run.first,id===1?65:110);
        assert.ok(Math.abs(run.err)<3&&run.late<0&&run.late>=-25,JSON.stringify(run));
        assert.equal(run.overspeed,undefined);
        assert.equal(run.passed.length,id);
        await el('.hsr-postcard img').evaluate(i=>i.decode());
        await fit();
        if(!wet)await snap('result-'+id);
      }
      assert.equal(await el('#nextPractice').count(),0);
    }
    const ids=await p.evaluate(()=>Object.keys(load('cabPractice',{})));
    assert.equal(ids.length,6);
    assert.ok(ids.every(id=>/^shinkansen\/n700s\/easy\/(morning|rain)\/1\/atc-[123]$/.test(id)));
    assert.deepEqual(errors,[]);
    console.log('N700S Shinagawa three approaches, localized layout, artwork, dry/wet braking and records OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
