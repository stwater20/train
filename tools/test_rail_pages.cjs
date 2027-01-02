// node tools/test_rail_pages.cjs <base URL> [screenshot directory/]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const schedule=require('../live/timetable.json');
const {followMore}=require('./live_test_controls.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const base=process.argv[2]||'http://127.0.0.1:8128';
 const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844},locale:'zh-TW',colorScheme:'light'});
 const errors=[],calls=[];
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 const go=path=>p.goto(base+path,{waitUntil:'domcontentloaded'});
 const el=q=>p.locator(q), tap=q=>el(q).tap();
 const shot=async f=>{if(process.argv[3])await p.screenshot({path:process.argv[3]+f+'.jpg',quality:92})};
 const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url()+' overflows '+p.viewportSize().width);
 const shared=async()=>new URL(await p.evaluate(()=>window.shared.url));
 const at=Date.now(),date=new Date(at+28800000).toISOString().slice(0,10);
 const row=(o={})=>({now:{state:'ok',at,...o},days:{[date]:{n:2,ok:2}}});
 const rows={tra:row({normal:true}),thsr:row({normal:true}),trtc:row({normal:true}),site:row({checks:{home:true,map:true,net:true}}),
   delay:row({timeAt:at,total:110,late:16,major:2,top:[{no:'176',min:13,station:'板橋'}]}),
   arrivals:row({timeAt:at,total:12,counts:{板南線:4,文湖線:8}}),traDay:row({date}),thsrDay:row({date})};
 try{
  await p.addInitScript(({schedule,date})=>{
   sessionStorage.setItem('live-opening-seen','1');
   for(const key of ['tra','thsr']) localStorage.setItem('live-day-'+key,JSON.stringify({date,saved:Date.now(),rows:schedule[key]}));
   Object.defineProperty(navigator,'share',{value:async v=>window.shared=v,configurable:true});
  },{schedule,date});
  let fail=false;
  await p.route('https://rail-api.sectools.tw/**',r=>{
    const path=new URL(r.request().url()).pathname;
    calls.push(path);
    if(path==='/status')return fail?r.abort():r.fulfill({json:{at,rows}});
    if(path==='/status/delay')return r.fulfill({json:{...rows.delay.now,at:Date.now(),timeAt:Date.now()}});
    if(path==='/status/tra')return r.fulfill({json:{at:at+1,state:'ok',notices:['公告 <strong>內容</strong>']}});
    return r.fulfill({json:path.includes('TrainLiveBoard')?{TrainLiveBoards:[],UpdateTime:new Date().toISOString()}:[]});
  });
  await go('/status/');
  await el('#op-tra').waitFor();
  await fit(); await shot('status');
  await tap('#op-tra summary');
  assert.match(await el('#op-tra').innerText(),/176/);
  assert.equal(await el('#op-tra .late').getAttribute('href'),'/live/#tra-176');
  assert.deepEqual(calls,['/status']);
  await tap('button[data-id="tra"]:visible');
  await el('#op-tra .advice').waitFor();
  assert.equal(await el('#op-tra .advice strong').count(),0);
  await tap('.parts [href="#services"]');await tap('#sharePage');
  assert.equal((await shared()).hash,'#services');
  await tap('article[data-source="delay"] .strip');
  await el('article[data-source="delay"] .reading').waitFor();
  await fit();await shot('sources');
  await tap('.parts [href="#history"]');
  await el('#range').selectOption('90');
  assert.match(await el('#timeline').innerText(),/2 \/ 2/);
  await tap('.parts [href="#rail"]');
  for(const [width,height] of [[320,640],[390,844],[844,390],[1260,863]]){
   await p.setViewportSize({width,height});await fit();await shot('operator-'+width);
  }
  rows.delay.now.timeAt=at-6*60000; rows.arrivals.now.state='limit';
  await tap('#refresh');await el('#op-tra').getByText(/更新延遲/).first().waitFor();
  assert.equal(await el('#op-tra .late').count(),0);
  await tap('.quick');await el('#op-tra .late').waitFor();
  fail=true;await tap('#refresh');await el('#warning').waitFor();
  assert.doesNotMatch(await el('#overview').innerText(),/目前沒有異常公告/);
  await p.evaluate(()=>{Object.defineProperty(navigator,'share',{value:undefined});Object.defineProperty(navigator,'clipboard',{value:undefined})});
  await tap('#sharePage');await el('#railShareBox').waitFor();await tap('#railShareBox button');
  console.log('Status, history, alert escaping, stale data, offline and manual share OK');
  await p.setViewportSize({width:360,height:780});
  await go('/live/?t=10:00&x=10&utm_source=test#st-tra-1000');
  await el('#bList [data-no]').first().waitFor();
  await tap('#bShare');let url=await shared();
  assert.equal(url.hash,'#st-tra-1000');assert.equal(url.searchParams.get('x'),'10');assert.ok(!url.searchParams.has('utm_source'));
  await shot('station-share');
  await el('#bList [data-no]').first().tap();
  await followMore(p);
  await tap('#fShare');url=await shared();assert.match(url.hash,/^#tra-\d+/);
  await tap('#fClose');
  await tap('[data-tab=trip]');
  await el('#tFrom').fill('台北');await el('#tTo').fill('高雄');await el('#tWhen').fill('09:40');
  await tap('#trip button:not(#tSwap)');await tap('#tripShare');url=await shared();
  assert.equal(url.searchParams.get('from'),'台北');assert.equal(url.searchParams.get('to'),'高雄');
  assert.equal(url.searchParams.get('depart'),'09:40');assert.ok(!url.hash);
  await go(url.pathname+url.search);
  await el('#tripShare').waitFor();
  assert.equal(await el('#tWhen').inputValue(),'09:40');
  await shot('trip-share');
  await tap('#toolsBtn');await el('#toolsPanel [href="/status/"]').waitFor();await tap('#mapShare');
  assert.ok(!(await shared()).hash);
  assert.equal(await el('#toolsPanel').isVisible(),false);
  console.log('Mobile train, station, route, time and map share OK');
  assert.deepEqual(errors,[]);
 }catch(e){await shot('rail-fail');throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
