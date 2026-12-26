// node tools/test_locales.cjs [base URL] [screenshot directory/] [layout|flow]
// 最後一項可只跑版面或只跑操作流程，不給就兩段都跑。
// Fixed, synthetic railway reports. No real TDX requests, browser location or actual shares.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const base=process.argv[2]||'http://127.0.0.1:8128', part=process.argv[4];
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:'light',locale:'zh-TW'});
  const errors=[],calls=[];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  const el=s=>p.locator(s), tap=s=>el(s).tap(), go=path=>p.goto(base+path,{waitUntil:'domcontentloaded'});
  const snap=async name=>{if(process.argv[3])await p.screenshot({path:process.argv[3]+name+'.jpg',quality:94})};
  const date='2026-12-20', now=Date.parse(date+'T10:00:00+08:00'),stamp=new Date(now).toISOString();
  const schedule=require('../live/timetable.json');
  const data=[['176','3',17],['1162','6',3],['129','2',0],['99','11',17],['864','6',1]];
  const stops=[['1000','09:41','09:41'],['1020','09:47','09:47'],['1080','09:58','09:58']];
  const packed=data.map(([n,c,d])=>[n,c,'',0,'臺北','桃園',d===17?stops:[...stops.slice(0,-1),['1080','10:20','10:20']]]);
  const report=(no,d)=>({TrainNo:no,DelayTime:d,StationName:{Zh_tw:'臺北'},StationID:'1000',TrainStationStatus:2,UpdateTime:stamp});
  let update=stamp,rows=[...data.map(([n,,d])=>report(n,d)),report('872',null),report('7',-1),report('875',''),
    {...report('80',88),UpdateTime:new Date(now-301000).toISOString()},{...report('176',40),UpdateTime:new Date(now-40000).toISOString()}];
  try{
    await p.addInitScript(({date,now,tra,thsr})=>{
      Date.now=()=>now+Math.floor(performance.now());
      sessionStorage.setItem('live-opening-seen','1');
      localStorage.setItem('live-day-tra',JSON.stringify({date,saved:now,rows:tra}));
      localStorage.setItem('live-day-thsr',JSON.stringify({date,saved:now,rows:thsr}));
      Object.defineProperty(navigator,'share',{value:async o=>window.sent=o.url,configurable:true});
    },{date,now,tra:packed,thsr:schedule.thsr});
    await p.route('https://rail-api.sectools.tw/**',r=>{
      const path=new URL(r.request().url()).pathname;
      calls.push(path);
      return r.fulfill({json:path.endsWith('TrainLiveBoard')?{UpdateTime:update,TrainLiveBoards:rows}:[]});
    });
    const overflow=[];
    const layout=async(name,width=390)=>{
      await p.setViewportSize({width,height:844});
      await p.waitForTimeout(130);
      const bad=await p.evaluate(()=>{
        const w=document.documentElement.clientWidth;
        return document.documentElement.scrollWidth>w+1?
          [...document.querySelectorAll('body *')].filter(n=>n.getBoundingClientRect().right>w+1)
            .slice(0,4).map(n=>n.tagName+'.'+n.className+':'+Math.round(n.getBoundingClientRect().right)):[];
      });
      if(bad.length)overflow.push([name,width,bad]);
      if(width===390)await snap('locale-'+name);
    };
    for(const slug of ['metro','metro/r','metro/station/r10','metro/fare/r28-r10','metro/fare','trains','museum','dispatch','thanks','greetings','live/bus','live/freeway','status','delays']){
      if(part==='flow') break;
      await go('/en/'+slug+'/');
      for(const w of [320,390,768,1366])await layout(slug.replaceAll('/','-'),w);
    }
    await p.setViewportSize({width:390,height:844});
    if(overflow.length)console.log(JSON.stringify(overflow));
    if(part==='layout'){ assert.deepEqual(errors,[]); assert.deepEqual(overflow,[]); console.log('Multilingual layouts OK'); return; }
    await go('/en/metro/r/');
    await el('#lookup').fill('Taipei Main');
    await el('#results a[href*="station/r10/"]').first().click();
    await el('#destination').fill('Airport Terminal 1');
    await tap('#planner .action');
    assert.match(await el('#itinerary').innerText(),/Airport Terminal 1/);
    assert.match(await el('#itinerary a').first().getAttribute('href'),/^\/en\/metro\//);
    await snap('locale-plan');
    await go('/en/metro/station/r10/?ref=link#bl');
    await el('.rail-lang select').selectOption('/ja/metro/station/r10/');
    await p.waitForURL('**/ja/metro/station/r10/?ref=link#bl');
    await el('#destination').fill('R28');
    await tap('#planner .action');
    assert.match(await el('#itinerary').innerText(),/淡水/);
    await tap('#itinerary a[href*="/drive/"]');
    await el('#ovGo').waitFor();
    assert.match(await el('#ovGo').innerText(),/運転開始/);
    await snap('locale-gate-ja');
    await go('/en/metro/drive/?line=r&start=R10&end=R28');
    await el('#ovGo').waitFor();
    await layout('gate');
    assert.match(await el('#ovGo').innerText(),/Drive/);
    await go('/en/delays/');
    await el('#delayList li').first().waitFor();
    await el('#findDelay').fill('Banqiao');
    await el('#delayList .where').first().getByText(/Est/).first().waitFor();
    await snap('locale-delay-search');
    await tap('#sharePage');
    assert.match(await p.evaluate(()=>sent),/\/en\/delays\/#q=Banqiao/);
    await el('#delayList .run').first().tap();
    await el('#fCam').waitFor();
    assert.match(p.url(),/\/en\/live\/#tra-/);
    await snap('locale-follow');
    const beforeRoute=calls.length;
    await go('/en/live/route/taipei-kaohsiung/');
    await layout('route');
    assert.equal(calls.length,beforeRoute);
    assert.match(await el('.about').innerText(),/THSR/);
    await tap('#viewLive');
    await p.waitForFunction(()=>document.getElementById('tTo')?.value);
    assert.equal(await el('#tTo').inputValue(),'Kaohsiung');
    await p.waitForTimeout(400);
    await snap('locale-trips');
    assert.match(await el('#tripOut').innerText(),/THSR|train|fare/i);
    await el('#q').fill('taipei');
    await el('#matches [role=option]').first().waitFor();
    await snap('locale-find');
    await el('#matches [role=option]').first().tap();
    await el('#board').waitFor();
    await snap('locale-board');
    const beforeStation=calls.length;
    await go('/ja/live/tra/taipei/');
    await layout('station-ja');
    assert.equal(calls.length,beforeStation);
    await tap('#viewLive');
    await el('#board').waitFor();
    await snap('locale-board-ja');
    await go('/en/live/');
    await el('#q').waitFor();
    await p.waitForTimeout(800);
    await layout('live');
    await tap('#toolsBtn');
    await el('.bar .rail-lang select').selectOption('/ja/live/');
    await p.waitForURL('**/ja/live/');
    await p.waitForTimeout(450);
    await layout('live-ja');
    assert.deepEqual(errors,[]);
    assert.deepEqual(overflow,[]);
    console.log('Multilingual rail guide, planner, cab, departures, routes, ranking, shares and links OK');
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
