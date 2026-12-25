// NODE_PATH=/private/tmp/train-delay-qa/node_modules node tools/test_live_savings.cjs [screenshots-dir]
// Serve generated pages and synthetic reports in Playwright. No network or API quota.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const schedule=require('../live/timetable.json');
const date=Date.parse(schedule.date+'T10:00:00+08:00');
const delay='/v3/Rail/TRA/TrainLiveBoard', metro='/v2/Rail/Metro/LiveBoard/TRTC';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},locale:'zh-TW',colorScheme:'light',serviceWorkers:'block'});
    const errors=[],calls=[];
    let snapshots=0, limit=false;
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>{errors.push(e.stack); console.error(e.message);});
    const go=path=>p.goto('https://site.test'+path);
    const el=sel=>p.locator(sel);
    await p.addInitScript(date=>{
      Date.now=()=>date+(window.delta||0);
      sessionStorage.setItem('live-opening-seen','1');
      window.maplibregl={
        Map:class {
          on(event,fn){if(event==='load') fn();}
          once(event,fn) { if (event === 'style.load') fn(); }
          getLayer(){} getSource(){} addSource(){} addLayer(){} fitBounds(){} easeTo(){} flyTo(){}
          getCenter(){return {toArray:()=>[120.92,23.75]};}
          getZoom(){return 5;} project(){return {x:-100,y:-100};}
        },
        LngLatBounds:class {extend(){}},
        Marker:class {
          constructor({element}){this.element=element;}
          getElement(){return this.element;}
          setLngLat(){return this;} addTo(){} remove(){}
        }
      };
    },date);
    await p.route('**/*', r=>{
      const {hostname,pathname}=new URL(r.request().url());
      if (hostname==='rail-api.sectools.tw') {
        calls.push(pathname);
        if(limit)return r.fulfill({status:503,headers:{'Retry-After':'7200','Access-Control-Expose-Headers':'Retry-After'},json:{status:429,reason:'upstream'}});
        if(pathname===delay)return r.fulfill({json:{UpdateTime:new Date(date).toISOString(),TrainLiveBoards:[{TrainNo:'176',DelayTime:5}]}});
        return r.fulfill({json:[]});
      }
      if(hostname!=='site.test')return r.abort();
      if(pathname==='/live/timetable.json')snapshots++;
      if(pathname.endsWith('/')||/^\/(css|icons|js|live)\//.test(pathname))
        return r.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
      return r.abort();
    });
    for(const lang of ['','/en','/ja']) {
      for(const path of ['route','tra/taipei','thsr/taipei','route/taipei-suaoxin','route/taipei-kaohsiung']) {
        await go(lang+'/live/'+path+'/');
        assert.equal(await el('#map,script[src*="maplibre"],script[src*="rail-data"]').count(),0);
        assert.ok(await el('#viewLive').isVisible());
        assert.ok((await el('#viewLive').getAttribute('href')).startsWith(lang+'/live/'));
        if(path.endsWith('suaoxin')){
          const target=await el('#viewLive').evaluate(a=>new URL(a.href).searchParams.get('to'));
          assert.equal(target,lang==='/en'?"Su'aoxin":'蘇澳新');
        }
        assert.ok(await el('main').innerText());
        for(const width of [320,390,1280]){
          await p.setViewportSize({width,height:844});
          assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url()+' overflows '+width);
          if(process.argv[2] && path.endsWith('kaohsiung'))await p.screenshot({path:join(process.argv[2],(lang.slice(1)||'zh')+'-guide-'+width+'.png')});
        }
      }
    }
    assert.deepEqual(calls,[]);
    await el('#viewLive').click();
    await el('#tripShare').waitFor();
    assert.deepEqual(calls,[delay],'only TRA reports on first visit with current snapshot');
    assert.equal(snapshots,1,'one bundled timetable for both operators');
    assert.ok(!await el('#t-trtc').isChecked());
    await el('#ztpe').click();
    await el('#t-trtc:checked').waitFor({state:'attached'});
    const advance=(delta,hidden=false)=>p.evaluate(({delta,hidden})=>{
      window.delta=delta;
      Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    },{delta,hidden});
    const metroResponse=p.waitForResponse(r=>r.url().endsWith(metro));
    await advance(2000);
    await metroResponse;
    assert.deepEqual(calls,[delay,metro]);
    await advance(120000,true);
    if(await el('#tMore').isVisible())await el('#tMore').click();
    await el('[data-x="10"]').click();
    await advance(180000);
    await p.waitForTimeout(100);
    assert.deepEqual(calls,[delay,metro],'pause while hidden and during replay');

    calls.length=0;limit=true;
    await go('/ja/live/tra/taipei/');
    await el('#viewLive').click();
    await el('#board').waitFor();
    assert.ok(p.url().endsWith('#st-tra-1000'));
    assert.match(await el('#feed').innerText(),/時刻表で推定/);
    assert.deepEqual(calls,[delay]);
    await go('/ja/live/');
    await el('#alerts .quota').waitFor();
    assert.match(await el('#alerts .quota').innerText(),/利用上限/);
    assert.equal(await el('#alerts .quota a').getAttribute('href'),'https://sectools.tw/support');
    for(const width of [320,390,1280]){
      await p.setViewportSize({width,height:844});
      const box=await el('#alerts').boundingBox();
      assert.ok(box&&box.x>=0&&box.x+box.width<=width,'limit notice fits '+width);
      if(process.argv[2])await p.screenshot({path:join(process.argv[2],'quota-map-ja-'+width+'.png')});
    }
    await p.setViewportSize({width:390,height:844});
    assert.deepEqual(calls,[delay],'the notice makes no extra requests');
    await go('/delays/');
    await el('#boardAlert').waitFor();
    assert.match(await el('#boardAlert').innerText(),/查詢量已達上限/);
    assert.equal(await el('#boardAlert a').getAttribute('href'),'https://sectools.tw/support');
    assert.deepEqual(calls,[delay],'the map and ranking share Retry-After across navigation');
    await advance(3600000);
    await p.waitForTimeout(100);
    assert.deepEqual(calls,[delay]);
    const delayResponse=p.waitForResponse(r=>r.url().endsWith(delay));
    await advance(7201000);
    await delayResponse;
    assert.deepEqual(calls,[delay,delay],'Retry-After elapsed');

    calls.length=0;
    await go('/live/?t=10:00');
    await p.waitForFunction(()=>Number(document.querySelector('#sTra').textContent)>0);
    assert.deepEqual(calls,[],'replay uses the bundled timetable without calling the worker');
    await p.evaluate(async()=>{
      const {dailyRows,serviceDate}=window.railData;
      localStorage.setItem('live-day-tra',JSON.stringify({date:serviceDate(),saved:Date.now()-4*3600000,rows:[['cached']]}));
      if((await dailyRows('tra'))[0][0]!=='cached')throw Error('same-day cache expired early');
      window.delta=86400000;
      await dailyRows('tra').then(()=>{throw Error('yesterday’s timetable reused');},()=>{});
    });
    assert.deepEqual(calls,['/v3/Rail/TRA/DailyTrainTimetable/Today']);
    // Cold cache on the following service day. Neither a stale snapshot nor a
    // throttled response may be presented as today's train service.
    calls.length=0;
    await p.evaluate(()=>localStorage.clear());
    await p.addInitScript(()=>{window.delta=86400000;});
    await go('/live/');
    await el('#alerts .quota').filter({hasText:'部分列車暫時無法顯示'}).waitFor();
    await p.waitForFunction(()=>document.querySelector('#note').textContent.includes('時刻表暫時讀不到'));
    assert.deepEqual(calls,[delay,'/v3/Rail/TRA/DailyTrainTimetable/Today','/v2/Rail/THSR/DailyTimetable/Today']);
    await el('#feed').click();
    await p.waitForTimeout(900);
    assert.equal(Number(await el('#sTra').innerText()),0);
    assert.equal(calls.length,3,'manual retry respects cooldown');
    await el('#layerBtn').click();
    await el('#busArea').evaluate(n=>n.value='Taichung');
    await el('#t-bus').check();
    await el('#busStatus').filter({hasText:'達流量上限'}).waitFor();
    assert.deepEqual(calls.slice(3),['/layers/bus/Taichung']);
    await el('#t-bus').uncheck(); await el('#t-bus').check();
    await el('#busStatus').filter({hasText:'達流量上限'}).waitFor();
    assert.equal(calls.length,4,'toggle cannot bypass the bus cooldown');
    assert.deepEqual(errors,[]);
    console.log('Static guides, mobile layouts, opt-in MRT, daily cache, paused polling and shared cooldown OK.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e); process.exitCode=1;});
