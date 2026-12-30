// node tools/test_endless.cjs [origin]. No flight site, music or system share requests.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=new URL(process.argv[2]||'http://127.0.0.1:8191').origin;
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      locale:'zh-TW',serviceWorkers:'block'});
    const p=await context.newPage();
    const errors=[],external=[],windows=[];
    p.setDefaultTimeout(8000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('popup',popup=>windows.push(popup.url()));
    await p.context().route('**/*',r=>{
      const req=r.request(),url=new URL(req.url());
      if(url.origin===base)return r.continue();
      if(req.isNavigationRequest()||url.hostname==='airplane.sectools.tw')external.push(req.url());
      return r.abort();
    });
    const start=base+'/hualien/?zero=1&endless=1';
    await p.addInitScript(()=>{
      if(location.pathname!=='/hualien/')return;
      localStorage.cabXP='560';
      localStorage.cabRuns='6';
      localStorage.cabBest=JSON.stringify({score:480,grade:'B',at:1780000000000});
      localStorage.cabAch=JSON.stringify({grad:1780000000000});
    });
    await p.goto(start,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#zeroPass');
    const tap=s=>p.locator(s).tap();
    assert(await p.isChecked('#zeroLoop'));
    assert.equal(await p.isChecked('#zeroMusic'),false);
    await tap('#zeroLoop');assert.match(await p.textContent('#zeroHint'),/×100/);
    await tap('#zeroLoop');assert.match(await p.textContent('#zeroHint'),/暫停/);
    // Keep the real game step, buttons, HUD and overlay. Advance the clock in
    // fixed intervals to inspect the exact frame before and after each seam.
    await p.evaluate(()=>{frame=()=>{};prepareCab=async()=>true;sfxOn=voiceOn=false});
    const records=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
      .filter(([k])=>/^cab(XP|Runs|Best|Duties|Streak|Practice|Stamps|Flags|Tours|EnvDone)/.test(k))));
    const ordinary=await records();
    const depart=async (button,roll)=>{
      await tap(button);
      await p.waitForFunction(()=>S.phase==='run'&&S.express&&S.endless);
      await p.evaluate(()=>document.getElementById('zeroLaunch')?.click());
      await tap('#bDoor');
      assert.deepEqual(await p.evaluate(roll=>{
        const draw=Math.random;
        try{Math.random=()=>roll;step(1/60)}finally{Math.random=draw}
        return [S.multiplier,S.laps,S.notch,S.launched];
      },roll),[50,0,5,true]);
    };
    const pause=async()=>{
      await p.keyboard.press('p');await p.waitForSelector('#zeroFinish');
      assert(await p.evaluate(()=>{
        const before=[S.laps,S.pos,S.v,S.t,S.notch].join(',');
        for(let i=0;i<600;i++)step(1/60);
        return S.paused&&before===[S.laps,S.pos,S.v,S.t,S.notch].join(',');
      }));
    };
    async function settle(laps){
      const before=await p.evaluate(()=>({
        meters:Math.round(S.laps*END+S.pos),speed:Math.round(S.maxV*3.6),time:Math.round(S.t*100),
        km:((S.laps*END+S.pos)/1000).toFixed(2)+' km'
      }));
      assert((await p.textContent('#zeroFinish')).includes(before.km));
      await tap('#zeroFinish');await p.waitForSelector('#zeroShare');
      assert.deepEqual(await p.evaluate(()=>[S.phase,S.paused,S.laps]),['end',false,laps]);
      const receipt=await p.locator('.zero-card .zero-body').innerText();
      assert(receipt.includes(before.km)&&receipt.includes('完成 '+laps+' 圈'));
      assert.deepEqual(await records(),ordinary);
      return before;
    }
    // Reaching sonic speed alone must not unlock a badge without a complete lap.
    await depart('#zeroGo',.8);
    assert(await p.evaluate(()=>{
      for(let i=0;i<1800&&S.pos<.55*END&&!S.laps;i++)step(1/60);
      return !S.laps&&S.maxV>343&&!S.pending&&!S.crossing&&!S.visits.length;
    }));
    await pause();await settle(0);
    assert.equal(await p.locator('.zero-awards').count(),0);
    assert.deepEqual(await p.evaluate(()=>Object.keys(load('cabAch',{}))),['grad']);
    console.log('Partial run, pause and unranked isolation OK');
    await depart('#ovGo',.012);
    for(const [lap,key,label,nextRoll] of [[0,'jet','空域交會',.05],[1,'meteor','流星雨',.09],[2,'aurora','極光之夜',.8]]){
      const event=await p.evaluate(()=>{
        for(let i=0;i<1800&&!S.crossing;i++)step(1/60);
        if(!S.crossing)return {};
        for(let i=0;i<120;i++)step(1/60);
        zeroTrain.hud();
        const c=document.createElement('canvas');c.width=720;c.height=360;
        const ctx=c.getContext('2d');
        zeroSky.draw(ctx,c.width,c.height,zeroTrain.fxLevel());
        const visible=(y,h)=>ctx.getImageData(0,y,c.width,h).data.some(v=>v!==0);
        return {key:S.crossing?.key,status:$('zeroStatus').textContent,visits:S.visits.length,
          sky:visible(0,140),instruments:visible(260,100)};
      });
      assert.deepEqual(event,{key,status:label,visits:lap+1,sky:true,instruments:false});
      assert.equal(p.url(),start);
      assert.deepEqual([external,windows],[[],[]]);
      const seam=await p.evaluate(({lap,nextRoll})=>{
        const dt=1/60;
        for(let i=0;i<3000&&S.laps===lap&&S.pos+S.v*dt<END;i++)step(dt);
        const speed=S.v,at=S.pos,draw=Math.random;
        try{Math.random=()=>nextRoll;step(dt)}finally{Math.random=draw}
        zeroTrain.hud();
        return {moving:S.phase==='run'&&S.notch===5&&S.v===speed&&speed>343&&S.seamAt===S.t,
          offset:S.pos>=0&&S.pos<END&&Math.abs(S.pos+END-(at+speed*dt))<.000001,
          next:S.next===1&&el.next.textContent===stName(STATIONS[1]),lap:S.laps,
          label:$('tripStrip').firstElementChild.textContent,visiting:!!S.crossing};
      },{lap,nextRoll});
      assert.deepEqual(seam,{moving:true,offset:true,next:true,lap:lap+1,label:'∞ 第 '+(lap+2)+' 圈',visiting:false});
      assert.deepEqual(await records(),ordinary);
      console.log(key,'and lap',lap+1,'OK');
    }
    await pause();
    const flight=p.locator('.zero-stamps a');
    assert.equal(await flight.count(),1);
    assert.equal(await flight.getAttribute('href'),'https://airplane.sectools.tw/');
    assert.equal(await flight.getAttribute('target'),'_blank');
    assert.match(await flight.getAttribute('rel'),/noopener/);
    await tap('#ovGo');
    assert(await p.evaluate(()=>{
      const before=S.pos;
      for(let i=0;i<60;i++)step(1/60);
      return S.pos>before&&S.laps===3&&S.notch===5&&S.phase==='run';
    }));
    await pause();const run=await settle(3);
    assert.equal(await flight.count(),1);
    assert.deepEqual(await p.evaluate(()=>Object.keys(load('cabAch',{})).sort()),['grad','zeroPass','zeroSonic']);
    await tap('#zeroShare');
    const url=new URL(await p.getAttribute('.rs-preview','href'));
    assert.equal(url.pathname,'/share/');
    const ticket=JSON.parse(Buffer.from(url.hash.slice(4),'base64url').toString('utf8'));
    assert.deepEqual([ticket.kind,ticket.power,ticket.speed,ticket.meters,ticket.time],
      ['zero',50,run.speed,run.meters,run.time]);
    assert(!('score' in ticket||'grade' in ticket||'xp' in ticket));
    assert.equal(ticket.endless,true);
    assert(ticket.line.includes('∞3'));
    assert.deepEqual(ticket.badges.map(b=>b.id).sort(),['zeroPass','zeroSonic']);
    assert.deepEqual(await records(),ordinary);
    assert.deepEqual([errors,external,windows],[[],[],[]]);
    const share=await context.newPage();
    share.setDefaultTimeout(8000);
    share.on('pageerror',e=>errors.push(e.message));
    await share.goto(base+url.pathname+url.search+url.hash);
    assert(await share.isVisible('#record'),'Invalid share for '+ticket.path);
    const replay=new URL(await share.getAttribute('#challenge','href'),base);
    assert.equal(replay.pathname,'/hualien/');
    assert.equal(replay.searchParams.get('zero'),'1');
    assert.equal(replay.searchParams.get('endless'),'1');
    assert.equal(replay.searchParams.get('train'),new URL(ticket.path,base).searchParams.get('train'));
    await share.tap('#challenge');
    await share.waitForSelector('#zeroPass');
    assert(await share.isChecked('#zeroLoop'));
    assert.deepEqual(await records(),ordinary);
    assert.deepEqual([errors,external,windows],[[],[],[]]);
    console.log('Endless result, challenge, badges, sharing and no automatic external navigation OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
