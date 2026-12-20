// node tools/test_delays.cjs [base URL] [screenshot directory/]
// Fixed, synthetic railway reports. No real TDX requests, browser location or actual shares.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const base=process.argv[2]||'http://127.0.0.1:8128';
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:'light',locale:'zh-TW'});
  const errors=[],calls=[];
  p.setDefaultTimeout(18000);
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
    await go('/delays/');
    await el('#delayList li').first().waitFor();
    await el('#delayList .where').filter({hasText:'估 10:04'}).first().waitFor();
    const ids=()=>el('#delayList li').evaluateAll(ls=>ls.map(li=>li.dataset.no));
    assert.deepEqual(await ids(),['99','176','1162','864']);
    assert.deepEqual(await el('.rank').allInnerTexts(),['1','1','3','4']);
    assert.deepEqual(await el('.numbers output').allInnerTexts(),['5班','3班','2班','17分']);
    assert.match(await el('.ticket').innerText(),/資料時間 10:00/);
    for(const [width,height] of [[320,640],[390,844],[768,962],[1366,821],[844,390]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
      assert.equal(await el('#delayList .bookmark').first().evaluate(a=>a.getBoundingClientRect().width>=44),true);
      if([390,1366,320].includes(width))await snap('delay-'+width);
    }
    await p.setViewportSize({width:390,height:844});
    await tap('[data-min="10"]'); assert.deepEqual(await ids(),['99','176']);
    await el('#findDelay').fill('板橋站');assert.deepEqual(await ids(),['99','176']);
    await tap('li[data-no="176"] button');
    await tap('#sharePage');const shared=await p.evaluate(()=>window.sent);
    assert.equal(new URL(shared).hash,'#min=10&q='+encodeURIComponent('板橋站'));
    await go('/delays/#min=1&q=129');
    await el('li[data-no="129"]').waitFor();
    assert.equal(await el('li[data-no="129"] .minutes').innerText(),'準點');
    await go(shared.slice(base.length));assert.deepEqual(await ids(),['99','176']);
    await el('#findDelay').fill('台北');assert.deepEqual(await ids(),['99','176']);
    await el('#findDelay').fill('');
    await tap('[data-min="saved"]'); assert.deepEqual(await ids(),['176']);
    assert.deepEqual(calls,['/v3/Rail/TRA/TrainLiveBoard']);
    await tap('li[data-no="176"] .run');
    await el('#fDelay').filter({hasText:'誤點 17'}).waitFor();
    assert.equal(await el('#fSave').getAttribute('aria-pressed'),'true');
    assert.ok(!await el('body').evaluate(a=>a.classList.contains('replay')));
    await tap('#fClose');await tap('[data-tab="late"]');
    await el('.latelist [data-no="176"]').waitFor();
    await snap('delay-map');
    await tap('[data-min="saved"]');
    assert.equal(await el('.latelist li').count(),1);
    await tap('.latelist [data-no="176"]');
    await el('#backBoard').waitFor();
    await tap('#backBoard');
    await el('#fullRank').waitFor();
    await tap('[data-min="3"]');await tap('#shareLate');
    assert.equal(await p.evaluate(()=>window.sent),base+'/delays/#min=3');
    await tap('.latelist [data-no="176"]');await tap('#fSave');
    assert.equal(await el('#fSave').getAttribute('aria-pressed'),'false');
    await go('/live/#delays');
    await el('.latelist [data-no="176"]').waitFor();
    await tap('[data-min="saved"]');
    assert.match(await el('#lateOut').innerText(),/沒有行駛中的收藏/);
    await go('/live/?t=10:00#delays');
    await el('#lateOut [data-live]').waitFor();await tap('#lateOut [data-live]');
    await el('.latelist [data-no="176"]').waitFor();
    await go('/live/#refund');await el('.refund h3').first().waitFor();
    update=new Date(now-360000).toISOString();
    await p.emulateMedia({colorScheme:'dark'});
    await go('/delays/');await el('#boardTime').filter({hasText:'過期'}).waitFor();
    assert.deepEqual(await ids(),[]);
    assert.equal(await el('#reported').innerText(),'—');
    await snap('stale-delay');
    update=stamp;
    rows=[{...report('164',14),StationName:{Zh_tw:'<b>測試</b>'}}];
    await p.reload();
    await el('#delayList li').first().waitFor();
    assert.equal(await el('#delayList small b').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Delay ranking, ties, missing reports, estimates, filter links, favorites, live follow, replay, stale data and layout OK');
  }catch(e){await snap('delay-failure');throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
