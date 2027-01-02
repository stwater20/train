// node tools/test_overnight_live.cjs http://127.0.0.1:8128 --offline
// The two service dates deliberately disagree about the same train number.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {base,offline,setupOffline}=require('./live_test_fixtures.cjs');
assert(offline);
const now=Date.parse('2030-01-01T00:01:00+08:00'), previous='2029-12-31';
const night={date:previous,rows:[
  ['152','3','自強',0,'板橋','汐止',[['1020','23:51','23:53'],['1000','00:02','00:05'],['0990','00:12','00:13'],['0960','00:23','00:23']]],
  ['447','2','普悠瑪',1,'松山','樹林',[['0990','23:50','23:50'],['1000','23:56','23:59'],['1020','00:04','00:06'],['1040','00:12','00:12']]]
]};
const morning=['152','3','自強',0,'松山','板橋',[['0990','22:50','22:51'],['1000','23:00','23:01'],['1020','23:11','23:11']]];
const ghost=['999','6','區間',0,'板橋','松山',[['1020','23:49','23:49'],['1000','00:09','00:10'],['0990','00:20','00:20']]];
const board={UpdateTime:new Date(now).toISOString(),TrainLiveBoards:[
  {TrainNo:'152',StationID:'1020',TrainStationStatus:2,DelayTime:0},
  {TrainNo:'447',StationID:'0990',TrainStationStatus:2,DelayTime:8}
]};
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const p=await b.newPage({viewport:{width:390,height:844},timezoneId:'America/Los_Angeles'});
    const calls=[],errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(10000);
    await setupOffline(p,{initialize:false});
    await p.addInitScript(({now,morning,ghost})=>{
      Date.now=()=>now;
      for (const sys of ['tra','thsr']) localStorage.setItem('live-day-'+sys,JSON.stringify({
        date:'2030-01-01',rows:sys==='tra'?[morning,ghost]:[morning]
      }));
    },{now,morning,ghost});
    await p.route('https://rail-api.sectools.tw/**',r=>{
      const path=new URL(r.request().url()).pathname;
      calls.push(path);
      const json=path==='/overnight/tra'?night:path==='/overnight/thsr'?{date:previous,rows:[]}:
        path.endsWith('TrainLiveBoard')?board:[];
      return r.fulfill({json});
    });
    const el=s=>p.locator(s), go=path=>p.goto(base+path,{waitUntil:'domcontentloaded'});
    await go('/live/tra/taipei/');
    await el('#stationDepartures button').click();
    const link=el('#stationResults a').first();
    await link.waitFor();
    assert.equal(await link.getAttribute('href'),'/live/#tra-152@'+previous);
    await link.click();
    await el('#fTitle').filter({hasText:'汐止'}).waitFor({state:'attached'});
    assert.equal(await el('#railOpening').count(),0);
    assert.equal(await el('body.replay').count(),0);
    await go('/live/#st-tra-1000');
    await el('#bList [data-no="447"]').waitFor();
    assert.match(await el('#bList [data-no="152"]').innerText(),/00:05/);
    assert.match(await el('#bList [data-no="447"]').innerText(),/00:07/);
    assert.equal(await el('#bList [data-no="999"]').count(),0,'do not project tomorrow into today');
    await go('/delays/#q='+encodeURIComponent('臺北')+'&order=arrival');
    await el('#delayList [data-no="447"]').waitFor();
    assert.deepEqual(await el('#delayList li').evaluateAll(ls=>ls.map(l=>l.dataset.no)),['152','447']);
    assert.match(await el('#delayList [data-no="152"]').innerText(),/00:02/);
    assert.match(await el('#delayList [data-no="447"]').innerText(),/00:04/);
    assert.equal(await el('#delayList [data-no="447"] a').getAttribute('href'),'/live/#tra-447@'+previous);
    await el('#delayList [data-no="447"] a').click();
    await el('#fTitle').filter({hasText:'樹林'}).waitFor({state:'attached'});
    assert.equal(await el('body.replay').count(),0);
    assert.equal(calls.filter(k=>k==='/overnight/tra').length,1,'share yesterday across all landing pages');
    assert.deepEqual(errors,[]);
    console.log('Overnight deep links, live station board, same-number isolation and arrival order OK');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
