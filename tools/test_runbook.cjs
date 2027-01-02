// node tools/test_runbook.cjs [origin] [optional screenshot directory]
// Real WebGL, dialogs and storage. Advance long journeys in the isolated page
// but dispatch incidents, open doors and score using the production game code.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {mkdirSync}=require('node:fs');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const dir=process.argv[3];
const mobile={width:390,height:844},desktop={width:1280,height:800};
const day=20826; // 2027-01-08 in Taiwan. Hualien, rain restriction in the 13-route rotation.
(async()=>{
  if(dir)mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:mobile,locale:'zh-TW',serviceWorkers:'block',timezoneId:'America/Los_Angeles'});
    page.setDefaultTimeout(25000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    await page.route('**/*',r=>{
      const url=r.request().url();
      return url.startsWith(base+'/')||url.includes('/npm/three@')?r.continue():r.abort();
    });
    // 01:00 UTC+8 is the previous date in the browser's own time zone.
    await page.addInitScript(d=>{
      const now=Date.now.bind(Date),delta=d*86400000-7*3600000-now();
      Date.now=()=>now()+delta;
      document.addEventListener('DOMContentLoaded',()=>{sfxOn=false;voiceOn=false;});
    },day);
    const el=s=>page.locator(s);
    const click=s=>el(s).click();
    const tab=i=>click('.book-tabs [data-page-id="'+i+'"]');
    const open=i=>click('.duty-desk [data-tab="'+i+'"]');
    const shot=async name=>{
      if(dir)await page.screenshot({path:join(dir,'runbook-'+name+'.jpg'),quality:92});
    };
    const checkBounds=async selectors=>{
      const bounds=await page.evaluate(selectors=>selectors.map(s=>{
        const el=document.querySelector(s),r=el.getBoundingClientRect();
        return [s,Math.floor(r.left),Math.ceil(r.right),innerWidth,el.scrollWidth-el.clientWidth];
      }),selectors);
      for(const [name,x,x2,w,overflow] of bounds)
        assert.ok(x>=-1&&x2<=w+1&&overflow<=2,name+' overflow '+JSON.stringify(bounds));
    };
    const progress=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage)
      .filter(k=>/^cab(Ach|Flags|Stamps|XP|Best|Runs|Precision|DutyDays|Tours|Streak)|^rail(Tape|View)/.test(k))
      .sort().map(k=>[k,localStorage.getItem(k)])));
    const startDrill=async i=>{
      await open(0);await click('.book-body summary');await click('.drill[data-event="'+i+'"]');
      await page.waitForFunction(i=>S.phase==='run'&&S.incident?.event===i,i);
      assert.equal(await page.evaluate(()=>!!S.day),false);
    };
    await page.goto(base+'/enoden/',{waitUntil:'domcontentloaded'});
    assert.equal(await page.evaluate(()=>document.documentElement.lang),'zh-Hant');
    await open(0);
    await el('#lobbyDialog[open]').waitFor();
    assert.deepEqual(await el('.book-tabs button').allTextContents(),['每日勤務','停車榜','行車回放','攝影圖鑑']);
    assert.match(await el('.daily-ticket').innerText(),/2027-01-08/);
    assert.equal(await el('.daily-ticket h3').textContent(),'花東線');
    assert.match(await el('.daily-ticket').innerText(),/大雨慢行/);
    assert.equal(await el('#startDaily').textContent(),'前往發車站');
    await shot('mobile');
    for(const width of [320,390,768]){
      await page.setViewportSize({width,height:width===320?568:844});
      for(const i of [0,1,2,3]){
        await tab(i);
        await checkBounds(['#lobbyDialog','#lobbyPanel','.book-tabs','.book-body']);
        if(i===1)assert.equal(await el('.accuracy li').count(),0);
        if(i===2)assert.equal(await el('#watchRun').count(),0);
        if(i===3)assert.equal(await el('.photo-sheet img').count(),0);
      }
    }
    await tab(0);await click('#startDaily');
    await page.waitForURL('**/hualien/?duty=today');
    await el('#lobbyDialog[open]').waitFor();
    await page.setViewportSize(desktop);
    await shot('dialog');
    assert.equal(await el('#startDaily').textContent(),'開始勤務');
    console.log('Mobile duty desk, four tabs, UTC+8 rollover and departure deep link OK');
    await click('#startDaily');
    await page.waitForFunction(()=>S.phase==='run'&&R3?.cam&&S.incident?.event===0);
    assert.deepEqual(await page.evaluate(()=>[S.day,ROUTE.key,ENV.key,S.tour,S.practice]),[day,'hualien','rain',false,false]);
    await page.evaluate(()=>{
      Object.assign(S,{pos:200,t:32,v:0,curF:0,notch:-4,eff:-4,depOK:true});
      runBook.sample(true);render(.02);serviceHud();
    });
    assert.match(await el('#tripStrip').innerText(),/大雨慢行/);
    await click('#bShot');await el('#pmImg').waitFor();
    assert.match(await el('.pm-head b').innerText(),/已收入圖鑑.*花蓮南站場/);
    await click('#pmClose');await el('#photoModal').waitFor({state:'hidden'});
    assert.ok(await page.evaluate(()=>!S.paused&&localStorage.getItem('railView_hualien_200').startsWith('data:image/jpeg;base64,')));
    await page.keyboard.press('p');
    const save=page.getByRole('button',{name:'儲存這段行車回放'});
    await save.click();
    await page.getByRole('button',{name:'已儲存至行車回放'}).waitFor();
    assert.ok(await page.evaluate(()=>load('railTape_hualien',{}).samples.length>1));
    await click('#ovGo');
    const slow=await page.evaluate(()=>{
      const a=S.incident;
      Object.assign(S,{pos:a.start+40,t:120,v:8.5,notch:0,eff:0,curF:0});
      runBook.sample(true);step(.02);
      const limit=currentLimit();
      Object.assign(S,{pos:a.end-1,t:210});step(.02);
      const active=!a.done && currentLimit()===a.limit.v;
      Object.assign(S,{pos:a.end,t:211});step(.02);runBook.sample(true);
      // The rain order ends inside the 90 km/h curve.
      return [limit,a.limit.v,active,a.done,a.failed,currentLimit()];
    });
    assert.deepEqual(slow,[55,55,true,true,false,90]);
    const result=await page.evaluate(()=>{
      const offsets=[.1,-.2,.3,-.4];
      for(let i=1;i<STATIONS.length;i++){
        const st=STATIONS[i];
        Object.assign(S,{pos:st.pos+offsets[i-1],v:0,t:st.arr,curF:0,notch:-4,eff:-4,depOK:true});
        S.sig=signalAhead(S.pos,S.lead);
        action();runBook.sample(true);
        if(!S.doors)throw new Error('Failed to board '+st.name);
        for(let n=0;n<1600&&S.doors&&S.phase==='run';n++){step(.05);runBook.sample();}
        if(S.doors)throw new Error('Door timeout at '+st.name);
      }
      const rank=load('cabPrecision_hualien_'+DIFF.key,[]),tape=load('railTape_hualien',null);
      return {phase:S.phase,count:S.log.length,score:Math.round(S.score),xp:load('cabXP',0),runs:load('cabRuns',0),
        best:load('cabBest',null)?.score,completed:S.dutyCompleted,streak:runBook.streak(),days:load('cabDutyDays',[]),
        error:rank[0]?.error,comfort:rank[0]?.comfort,entries:rank.length,final:tape.samples.at(-1),size:tape.samples.length};
    });
    assert.equal(result.phase,'end');
    assert.equal(result.count,4);
    assert.ok(result.completed&&result.xp>0&&result.runs===1&&result.streak===1);
    assert.deepEqual(result.days,[day]);
    assert.ok(await page.evaluate(()=>load('cabAch',{}).firstDuty&&!load('cabAch',{}).weekDuty));
    assert.equal(result.best,result.score);
    assert.equal(result.entries,1);
    assert.ok(Math.abs(result.error-.25)<.001);
    assert.equal(result.final[8],result.score);
    assert.equal(result.final[9],result.comfort);
    assert.ok(result.final[10]<0,'The final brake application was not recorded');
    assert.ok(result.size>15);
    assert.match(await el('.run-result').innerText(),/今日完成/);
    assert.match(await el('.run-result').innerText(),/0.25 m/);
    await page.waitForFunction(score=>parseInt(document.querySelector('.grade span').textContent,10)===score,result.score);
    await shot('result');
    console.log('Partial save, landmark photo, rain restriction, duty completion, precision and scores OK');
    const saved=await progress();
    await click('#watchRun');
    await page.waitForFunction(()=>S.replay&&S.film&&S.t>0);
    // A slow first WebGL frame can outlast the controls' auto-hide timer.
    await el('.scenic').hover({position:{x:25,y:25}});
    await click('#filmPause');
    assert.ok(await page.evaluate(()=>S.paused));
    await el('#reelTime').fill('120000');
    assert.deepEqual(await page.evaluate(()=>[S.pos,S.v,S.notch,S.next,S.doors]),[1638,8.5,0,1,false]);
    await click('#filmSettings');await el('#filmShot').selectOption('1');await click('#filmDone');
    await click('#filmRate');
    assert.equal(await page.evaluate(()=>tourSpeed),2);
    await page.waitForFunction(()=>document.querySelector('#reelText').textContent.includes('31 km/h'));
    await shot('replay');
    for(const viewport of [mobile,{width:320,height:568},{width:667,height:375}]){
      await page.setViewportSize(viewport);
      await checkBounds(['.run-reel','#reelTime','.film-ctrl']);
      if(viewport===mobile)await shot('replay-mobile');
    }
    await page.setViewportSize(desktop);
    await page.evaluate(()=>{
      const tape=load('railTape_hualien',null);
      const stop=tape.samples.find(a=>a[5]===1);
      const bar=document.querySelector('#reelTime');
      bar.value=stop[0];bar.dispatchEvent(new Event('input'));
    });
    assert.ok(await page.evaluate(()=>S.doors&&S.next===1));
    await page.evaluate(()=>{
      const bar=document.querySelector('#reelTime');
      bar.value=+bar.max-400;bar.dispatchEvent(new Event('input'));
    });
    await click('#filmPause');
    await page.waitForFunction(()=>S.paused&&S.replay);
    assert.equal(await page.evaluate(()=>S.score),result.score);
    assert.equal(await page.evaluate(()=>Math.round(S.curF*10000)),result.final[10]);
    await click('#filmExit');
    await page.waitForFunction(()=>S.phase==='title'&&!S.replay&&document.querySelector('.duty-desk'));
    assert.deepEqual(await progress(),saved);
    await page.setViewportSize(mobile);
    await open(0);
    assert.match(await el('.book-body').innerText(),/今日已完成/);
    assert.match(await el('.book-body').innerText(),/連續勤務 · 1 天/);
    await tab(1);
    assert.equal(await el('.accuracy li').count(),1);
    assert.match(await el('.accuracy li').innerText(),/0.25 m/);
    await checkBounds(['#lobbyPanel','.accuracy']);
    await tab(3);
    assert.equal(await el('.photo-sheet img').count(),1);
    assert.equal(await el('.photo-sheet img').getAttribute('alt'),'花蓮南站場');
    assert.equal(await el('.photo-sheet a').getAttribute('download'),'hualien-200.jpg');
    assert.deepEqual(await el('.photo-sheet img').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];}),[360,203]);
    await shot('album');
    await page.keyboard.press('Escape');
    console.log('Replay seek, stop data, controls, final score, exit without duplicate credit and photo gallery OK');
    await page.setViewportSize(desktop);
    await startDrill(1);
    const delay=await page.evaluate(()=>{
      const st=STATIONS[1];
      Object.assign(S,{pos:st.pos,t:st.arr,v:0,notch:-4,curF:0,depOK:true});
      action();
      const ordinary=S.dwell;
      step(.05);
      const extension=S.dwell+.05-ordinary;
      const waiting=S.incident.until>S.t&&S.doors&&!S.incident.done;
      for(let n=0;n<1600&&S.doors;n++)step(.05);
      step(.05);
      return [Math.round(extension),waiting,S.incident.done,S.next];
    });
    assert.deepEqual(delay,[18,true,true,2]);
    await page.keyboard.press('p');await click('#ovTitle');
    await page.waitForURL(base+'/');
    // Reload after leaving an unsaved drill. The completed run, not the
    // abandoned drill, must be available from persisted storage.
    await open(2);
    assert.equal(await el('#watchRun').count(),1);
    await tab(3);
    assert.equal(await el('.photo-sheet img').count(),1);
    await tab(1);
    assert.equal(await el('.accuracy li').count(),1);
    // A bad station index in a stored sample must never reach the renderer.
    // Only the test browser's disposable storage is touched.
    await page.evaluate(()=>{
      const tape=load('railTape_hualien',null);
      tape.samples[1][4]=STATIONS.length;
      localStorage.setItem('railTape_hualien',JSON.stringify(tape));
    });
    await tab(2);
    assert.equal(await el('#watchRun').count(),0);
    await page.evaluate(valid=>localStorage.setItem('railTape_hualien',valid),saved.railTape_hualien);
    await tab(2);
    assert.equal(await el('#watchRun').count(),1);
    await page.keyboard.press('Escape');
    console.log('Saved run, photo and precision survive reload. Invalid replay rejected.');
    await startDrill(2);
    const halt=await page.evaluate(()=>{
      Object.assign(S,{t:130,pos:S.incident.start+5,v:0,notch:-4,curF:0});
      step(.05);
      const wait=Math.round(S.incident.until-S.t);
      for(let n=0;n<130;n++)step(.05);
      const still=S.v===0&&!S.incident.done;
      for(let n=0;n<36;n++)step(.05);
      return [wait,still,S.incident.done,S.incident.failed];
    });
    assert.deepEqual(halt,[8,true,true,false]);
    assert.deepEqual(await page.evaluate(()=>[load('cabRuns',0),runBook.streak()]),[1,1]);
    console.log('Delay and unscheduled-stop drills OK');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
