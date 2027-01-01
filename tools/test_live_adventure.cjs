// MAPLIBRE_DIST=/path/to/maplibre-gl/dist node tools/test_live_adventure.cjs http://127.0.0.1:8128 --offline
'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {chromium}=require('playwright');
const {base,offline,setupOffline,screenshots}=require('./live_test_fixtures.cjs');
const {followMore}=require('./live_test_controls.cjs');
assert(offline,'Use --offline with a local server');
const day={
  tra:[['4321','6','區間',0,'花蓮','吉安',[['7000','09:56','09:56'],['6250','10:04','10:04']]],
    ['4322','6','區間',1,'吉安','花蓮',[['6250','09:56','09:56'],['7000','10:04','10:04']]]],
  thsr:[['0811','0','',0,'板橋','桃園',[['1010','09:55','09:55'],['1020','10:05','10:05']]]]
};
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:1280,height:900},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    page.setDefaultTimeout(15000);
    await setupOffline(page);
    // The simulator preloads many scripts together. Serve the checked-out
    // modules directly so a low-backlog development server can't drop any.
    await page.route(base+'/js/*.js*',r=>{
      const path=new URL(r.request().url()).pathname;
      if(!/^\/js\/[\w.-]+\.js$/.test(path))return r.fallback();
      return r.fulfill({path:resolve(__dirname,'..',path.slice(1))});
    });
    await page.addInitScript(day=>{
      for(const [sys,rows] of Object.entries(day)){
        localStorage.setItem('live-day-'+sys,JSON.stringify({date:new Date(Date.now()+28800000).toISOString().slice(0,10),saved:Date.now(),rows}));
      }
    },day);
    await page.routeWebSocket('**/ws*',()=>{});
    const visit=url=>page.goto(base+url,{waitUntil:'domcontentloaded'});
    const button=s=>page.locator(s).click();
    const capture=name=>screenshots&&page.screenshot({path:resolve(screenshots,'missions-'+name+'.png')});
    const open=async()=>{
      await page.locator('#adPlay[href]').waitFor({state:'attached'});
      await followMore(page);
      await button('#adOpen');
      await page.locator('#railMissions[open]').waitFor();
      assert.ok(await page.locator('#railMissions').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    };
    await visit('/live/#tra-4321');
    await open();
    const play=await page.getAttribute('#adPlay','href');
    assert.equal(play,'/live/play/?src=tra&run=4321&from=7000&to=6250');
    assert.match(await page.innerText('#adRace'),/花蓮 → 吉安/);
    assert.match(await page.innerText('#adRace'),/10:04/);
    await capture('desktop');
    await button('[aria-controls=adPassport]');
    await button('#adSave');
    await button('#adSave');
    assert.equal(await page.locator('.ad-history li').count(),1);
    assert.deepEqual(await page.locator('.ad-summary b').allTextContents(),['2','1','1']);
    assert.equal(await page.locator('.ad-stamps .earned').count(),1);
    await capture('passport');
    await button('#adPassport summary');
    await button('.ad-history button');
    assert.equal(await page.locator('.ad-history li').count(),0);
    await button('[aria-controls=adTasks]');
    await button('#adShoot');
    await page.waitForFunction(()=>window.liveFilm.target);
    await button('#adCamera');
    await page.locator('.film-photo a[download]').waitFor();
    await capture('photo');
    assert.ok(await page.locator('.film-photo img').evaluate(img=>img.src.startsWith('data:image/jpeg;base64,')&&img.naturalWidth>500));
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('live-film-days')).length),1);
    await page.keyboard.press('Escape');
    await page.locator('.film-photo').waitFor({state:'detached'});
    assert.ok(await page.evaluate(()=>window.liveFilm.active));
    await button('#filmExit');
    await page.evaluate(()=>location.hash='tra-4322');
    await page.locator('#adPlay[href*="run=4322"]').waitFor({state:'attached'});
    await followMore(page);
    assert.ok(await page.isVisible('#adOpen'));
    assert.ok(await page.isHidden('#mapSimModes'));
    console.log('PASS passport, duplicate prevention, removal, cinema photo and stamp');
    await visit(play);
    await page.waitForFunction(()=>document.getElementById('trip')?.textContent.includes('吉安'));
    assert.match(await page.innerText('#service'),/4321/);
    assert.equal(await page.textContent('#from strong'),'花蓮');
    assert.equal(await page.textContent('#to strong'),'吉安');
    await visit(play+'&run=1');
    await page.waitForFunction(()=>document.getElementById('from')?.querySelector('strong').textContent);
    assert.doesNotMatch(await page.textContent('#service'),/4321/);
    console.log('PASS multiplayer preset and invalid duplicate parameter');
    await visit('/live/#tra-4321');
    await open();
    await button('#adRaceStart');
    await page.waitForSelector('#liveStart');
    assert.match(page.url(),/live=challenge/);
    assert.ok(await page.evaluate(()=>liveSnapshot(location.search+'&score=100')===null));
    await page.evaluate(()=>{voiceOn=sfxOn=false;});
    await button('#liveStart');
    await page.waitForFunction(()=>S.liveTrip&&R3,null,{timeout:60000});
    const result=await page.evaluate(()=>{
      const {race}=S.liveTrip;
      const started= !!race.marker.isConnected&&race.elapsed>0&&race.duration===480;
      S.pos=STATIONS[S.next].pos;
      S.t=race.target+3;S.v=0;S.depOK=true;S.notch=S.eff=-4;
      action();S.dwell=.001;step(.02);
      return {started,over:S.phase,score:JSON.parse(localStorage.getItem('live-race-best'))?.score};
    });
    assert.deepEqual(result,{started:true,over:'end',score:97});
    assert.match(await page.innerText('#liveRaceScore'),/97 \/ 100/);
    console.log('PASS one-stop challenge with in-motion comparison and scoring');
    for(const lang of ['en','ja']){
      await page.setViewportSize({width:320,height:640});
      await visit('/'+lang+'/live/?t=10:00#thsr-0811');
      await open();
      await capture(lang);
      assert.match(await page.textContent('#adTitle'),lang==='en'?/Rail missions/:/鉄道/);
      assert.match(await page.textContent('#adRace'),/0811/);
      await button('[aria-controls=adPassport]');
      assert.ok(await page.locator('#railMissions').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
      await button('[aria-controls=adTasks]');
      await button('#adRaceStart');
      await page.waitForSelector('#liveStart');
      assert.equal(new URL(page.url()).pathname,'/'+lang+'/thsr/');
      assert.equal(new URL(page.url()).searchParams.get('replay'),'1');
    }
    console.log('PASS mobile English and Japanese, THSR replay');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
