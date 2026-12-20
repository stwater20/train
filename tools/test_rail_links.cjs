// Check published navigation and the real status summary. No live transport queries.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const schedule=require('../live/timetable.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const base=process.argv[2]||'http://127.0.0.1:8128';
 const p=await browser.newPage({hasTouch:true,viewport:{width:375,height:812},locale:'zh-TW',colorScheme:'light'});
 const el=s=>p.locator(s), goto=path=>p.goto(base+path,{waitUntil:'domcontentloaded'});
 const snap=async name=>{if(process.argv[3])await p.screenshot({path:process.argv[3]+name+'.jpg',quality:93})};
 const problems=[];p.on('pageerror',e=>problems.push(e.message));
 p.setDefaultTimeout(17000);
 await p.addInitScript(data=>{
   const date=new Date(Date.now()+28800000).toISOString().slice(0,10);
   for(const k of ['thsr','tra'])localStorage.setItem('live-day-'+k,JSON.stringify({date,saved:Date.now(),rows:data[k]}));
 },schedule);
 await p.route('https://rail-api.sectools.tw/**',r=>new URL(r.request().url()).pathname==='/status'?r.continue():r.fulfill({json:[]}));
 try{
   await goto('/');
   const nav=el('.lobby .rail-pages');
   await nav.waitFor();await nav.scrollIntoViewIfNeeded();await snap('lobby-rail');
   assert.equal(await nav.locator('a').count(),4);
   await nav.locator('[href="/delays/"]').tap();
   await el('#delayList').waitFor({state:'attached'});
   await p.goBack({waitUntil:'domcontentloaded'});
   await nav.locator('[href="/status/"]').tap();
   await el('#op-tra').waitFor();
   await snap('status-official');
   assert.ok(await el('#warning').isHidden(),await el('#warning').textContent());
   await el('.parts a[href="#services"]').tap();
   assert.equal(await el('#components article').count(),8);
   await snap('services-official');
   await el('.parts a[href="#history"]').tap();
   assert.ok(await el('#timeline details').count()>0);
   await el('.mast a[href="/museum/"]').tap();
   await el('#island').waitFor();
   await el('.mast a[href="/trains/"]').tap();
   await el('.vehicle').first().waitFor();
   assert.equal(await el('.vehicle').count(),11);
   await goto('/live/?t=09:30#st-thsr-1000');
   await el('#bList [data-no]').first().tap();
   await el('#photoButton').tap();await el('#photoGuide').tap();await el('.specs').waitFor();
   assert.match(p.url(),/\/trains\/700t\//);
   await goto('/live/?t=09:30');
   await el('#toolsBtn').tap();await snap('tools-menu');
   await el('#toolsPanel [href="/status/"]').tap();
   await el('#op-thsr').waitFor();
   assert.deepEqual(problems,[]);
   console.log('Lobby, live tools, production status, train photo, museum and collection navigation OK');
 }catch(e){await snap('link-fail');throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
