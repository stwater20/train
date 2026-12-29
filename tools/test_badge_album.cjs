// node tools/test_badge_album.cjs [origin] [screenshot folder]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8157',out=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];
    p.setDefaultTimeout(8000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    const click=s=>p.locator(s).first().click(), esc=()=>p.keyboard.press('Escape');
    for(const [prefix,w,h] of [['',390,844],['',320,568],['/en',375,750],['/ja',844,390],['',1230,840]]){
      const snap=async name=>{if(out)await p.screenshot({path:out+'/pins'+w+name+'.jpg',quality:94});};
      await p.setViewportSize({width:w,height:h});
      await p.goto(base+prefix+'/chuo/',{waitUntil:'domcontentloaded'});
      await p.locator('.project-star').waitFor();
      if(w<440){
        await p.locator('.lobby footer').scrollIntoViewIfNeeded();
        await snap('footer');
        if(!prefix)assert.equal(await p.locator('.project-star span').evaluate(s=>Math.round(s.offsetHeight/parseFloat(getComputedStyle(s).lineHeight))),2);
      }
      const initial=await p.evaluate(()=>{
        document.documentElement.dataset.theme=innerWidth===320?'dark':'light';
        const stamps=Object.fromEntries(['grad','firstDuty','first','enoshima','zeroSonic','zeroPass','zeroCentury','zeroKilo','zeroFinale'].map((id,i)=>[id,1735000000000+i*86400000]));
        ACH=innerWidth===320?{}:stamps;
        save('cabAch',ACH);
        openLobbyDialog('collect');
        return [ACHS.length,JSON.stringify(ACH)];
      });
      await click('[data-log="1"]');
      await snap('album');
      assert.equal(await p.locator('.pin-grid [data-pin]').count(),initial[0]);
      assert.equal(await p.locator('.pin-grid .rail-badge').count(),initial[0]);
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#lobbyDialog,.pin-grid,.pin')].every(n=>n.scrollWidth<=n.clientWidth+1)));
      await click('[data-badges="3"]');
      const zero=p.locator('.pin-grid [data-pin]:visible');
      assert.equal(await zero.count(),6);
      await p.locator('[data-pin="zeroKilo"]').scrollIntoViewIfNeeded();
      await snap('zero');
      await click('[data-pin="zeroOverride"]');
      assert.equal(await p.locator('#pinDetail .is-secret').count(),1);
      assert.equal(await p.locator('#pinDetail .pin-share').count(),0);
      await esc();
      await click('[data-badges="2"]');
      if(w===320){
        assert.equal(await zero.count(),0);
        assert.ok(await p.locator('#shareBadges').isDisabled());
        assert.ok(await p.locator('.empty-badges').isVisible());
      }else{
        assert.equal(await zero.count(),9);
        await click('.pin-grid [data-pin="zeroFinale"]');
        await snap('detail');
        await click('.pin-share');
        assert.equal(await p.locator('[data-earned="zeroFinale"]').getAttribute('aria-pressed'),'true');
        assert.equal(await p.locator('[data-earned][aria-pressed="true"]').count(),1);
        await snap('share');
        await esc();
      }
      assert.equal(await p.evaluate(()=>localStorage.getItem('cabAch')),initial[1]);
      console.log(w,initial[0],'pins, filters, save isolation OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
