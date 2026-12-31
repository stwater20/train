// node tools/test_rail_links.cjs [base URL] [screenshots/] [--offline]
// Checks the real status summary unless --offline is selected.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const schedule=require('../live/timetable.json');
const {base,screenshots,offline,setupOffline}=require('./live_test_fixtures.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const p=await browser.newPage({hasTouch:true,viewport:{width:375,height:812},locale:'zh-TW',colorScheme:'light',serviceWorkers:offline?'block':'allow'});
 const el=s=>p.locator(s), goto=path=>p.goto(base+path,{waitUntil:'domcontentloaded'});
 const snap=async name=>{if(screenshots)await p.screenshot({path:screenshots+name+'.jpg',quality:93})};
 const problems=[];p.on('pageerror',e=>problems.push(e.message));
 p.setDefaultTimeout(17000);
 await p.addInitScript(data=>{
   const date=new Date(Date.now()+28800000).toISOString().slice(0,10);
   for(const k of ['thsr','tra'])localStorage.setItem('live-day-'+k,JSON.stringify({date,saved:Date.now(),rows:data[k]}));
 },schedule);
 if(offline)await setupOffline(p);
 else await p.route('https://rail-api.sectools.tw/**',r=>new URL(r.request().url()).pathname==='/status'?r.continue():r.fulfill({json:[]}));
 try{
   await goto('/');
   await el('#zhushanInvite button').tap();
   const nav=el('.lobby .rail-pages');
   await nav.waitFor();await nav.scrollIntoViewIfNeeded();await snap('lobby-rail');
   assert.equal(await nav.locator('a').count(),8);
   await nav.locator('[href="/delays/"]').tap();
   await el('#delayList').waitFor({state:'attached'});
   await p.goBack({waitUntil:'domcontentloaded'});
   await nav.locator('[href="/status/"]').tap();
   await el('#op-tra').waitFor();
   await snap(offline?'status-offline':'status-official');
   assert.ok(await el('#warning').isHidden(),await el('#warning').textContent());
   await el('.parts a[href="#services"]').tap();
   assert.equal(await el('#components article').count(),8);
   await snap(offline?'services-offline':'services-official');
   await el('.parts a[href="#history"]').tap();
   assert.ok(await el('#timeline details').count()>0);
   await el('.mast a[href="/museum/"]').tap();
   await el('#island').waitFor();
   await el('.mast a[href="/trains/"]').tap();
   await el('.vehicle').first().waitFor();
   assert.equal(await el('.vehicle').count(),12);
   await goto('/live/?t=09:30#st-thsr-1000');
   await el('#bList [data-no]').first().tap();
   await el('#fDetails').tap();
   await el('#photoButton').tap();await el('#photoGuide').tap();await el('.specs').waitFor();
   assert.match(p.url(),/\/trains\/700t\//);
   await goto('/live/?t=09:30');
   await el('#toolsBtn').tap();await snap('tools-menu');
   await el('#toolsPanel [href="/status/"]').tap();
   await el('#op-thsr').waitFor();
   assert.deepEqual(problems,[]);
   console.log('Lobby, live tools, '+(offline?'offline':'production')+' status, train photo, museum and collection navigation OK');
 }catch(e){await snap('link-fail');throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
