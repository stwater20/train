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
    let snapshots=0, limit=false, watchNo='176', watchOffset=0;
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>{errors.push(e.stack); console.error(e.message);});
    const go=path=>p.goto('https://site.test'+path);
    const el=sel=>p.locator(sel);
    const expandNotice=async()=>{
      const button=el('#alerts .health-toggle');
      await button.waitFor();
      assert.equal(await button.getAttribute('aria-expanded'),'false');
      assert.equal(await el('#alerts .quota').isVisible(),false);
      await button.click();
      assert.equal(await button.getAttribute('aria-expanded'),'true');
      await el('#alerts .quota').waitFor();
    };
    await p.addInitScript(date=>{
      Date.now=()=>date+(window.delta||0);
      sessionStorage.setItem('live-opening-seen','1');
      window.maplibregl={
        Map:class {
          on(event,fn){if(event==='load') fn();}
          once(event,fn) { if (event === 'style.load') fn(); }
          getLayer(){} getSource(){} jumpTo(){} setPadding(){} addSource(){} addLayer(){} fitBounds(){} easeTo(){} flyTo(){}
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
        if(pathname===metro)return r.fulfill({json:[{
          StationID:'BR23', LineID:'BR', DestinationStationID:'BR24', EstimateTime:1, UpdateTime:new Date(date).toISOString(),
          StationName:{Zh_tw:'南港軟體園區'},DestinationStationName:{Zh_tw:'南港展覽館'}
        }]});
        if(pathname===delay)return r.fulfill({json:{UpdateTime:new Date(date+watchOffset).toISOString(),TrainLiveBoards:[{TrainNo:watchNo,DelayTime:watchOffset?7:5}]}});
        return r.fulfill({json:[]});
      }
      if(hostname!=='site.test')return r.abort();
      if(pathname==='/live/timetable.json')snapshots++;
      if(pathname.endsWith('/')||/^\/(css|icons|js|live)\//.test(pathname))
        return r.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
      return r.abort();
    });
    // Search uses the bundled timetable and latest delay report, including
    // full-width digits and queries typed with Chinese and Japanese keyboards.
    await go('/live/route/');
    for(const [lang,width,query] of [['',390,'台北到花蓮'],['/en',320,'Taipei to Hualien'],['/ja',1280,'台北から花蓮まで']]){
      await p.setViewportSize({width,height:844});
      await p.evaluate(()=>{localStorage.clear();localStorage.setItem('live-recent','{}');});
      calls.length=0;
      await go(lang+'/live/');
      await p.waitForFunction(()=>Number(document.getElementById('sTra').textContent)>0);
      await el('#q').fill('台鐵 １７６ 次');
      await el('#matches .service .late').waitFor();
      assert.match(await el('#matches .service .late').innerText(),/5/);
      await el('.clear-search').click();
      assert.equal(await el('#q').inputValue(),'');
      assert.ok(await el('#q').evaluate(n=>document.activeElement===n));
      await el('#q').fill('xxxxxxxx');
      assert.ok(await el('#matches .search-hint').isVisible());
      await el('#q').press('Escape');
      assert.ok(await el('#matches').isHidden());
      await el('#q').fill('台北');
      await el('#q').press('ArrowDown');
      await el('#q').press('Enter');
      await el('#board').waitFor();
      assert.ok(await el('#board').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'station board fits '+width);
      await el('#q').fill(query);
      await el('#matches .route').click();
      await el('#tripOut .fare-service').first().waitFor();
      assert.ok(await el('#board').isHidden());
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('live-recent'))[0].k),'trip');
      await el('#q').fill('高鐵 台北 → 高雄');
      await el('#q').press('Enter');
      await el('#tripOut [data-sys=thsr]').first().waitFor();
      assert.equal(await el('#tripOut [data-sys=tra]').count(),0);
      await el('#saveTrip').click();
      await el('.commute summary').click();
      await el('.commute small').filter({hasText:/\d\d:\d\d/}).waitFor();
      assert.ok(await el('.commute').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
      if(process.argv[2])await p.screenshot({path:join(process.argv[2],'commute-'+width+'.jpg')});
      await el('.commute button').nth(1).click();
      await el('#saveTrip[aria-pressed=true]').waitFor();
      assert.match(await el('#tFrom').inputValue(),/高雄|Kaohsiung/i);
      assert.match(await el('#tTo').inputValue(),/高鐵|高鉄|THSR/);
      assert.equal(await el('#tripOut [data-sys=tra]').count(),0);
      assert.equal(await el('.commute small').count(),1);
      await el('#saveTrip').click();
      assert.ok(await el('.commute').isHidden());
      assert.deepEqual(calls,[delay],'search must not request live data');
    }
    // Reuse the same local report and timetable for both saved and unsaved searches.
    // TRA shares its saved list with the delay ranking. THSR keeps its leading zeroes.
    const localTrain=schedule.tra.find(t=>t[0]!=='1'&&t[6][0][2]<'09:50'&&t[6].at(-1)[1]>'10:20')[0];
    const bullet=schedule.thsr.find(t=>t[6][0][2]<'09:50'&&t[6].at(-1)[1]>'10:20')[0];
    watchNo=localTrain;
    for(const [lang,width,title] of [['',390,'我的車次'],['/en',320,'My trains'],['/ja',1280,'保存した列車']]){
      calls.length=0;watchOffset=0;
      await p.setViewportSize({width,height:844});
      await p.evaluate(()=>localStorage.clear());
      await go(lang+'/live/');
      await p.waitForFunction(()=>Number(document.getElementById('sTra').textContent)>0);
      for(const [sys,no] of [['tra',localTrain],['thsr',bullet]]){
        await el('#q').fill((sys==='tra'?'台鐵 ':'高鐵 ')+no);
        await el('#matches .'+sys).first().click();
        await el('#fSave').click();
        assert.equal(await el('#fSave').getAttribute('aria-pressed'),'true');
        assert.ok(await el('#follow').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
        await el('#fClose').click();
      }
      assert.deepEqual(calls,[delay],'saving trains uses existing data');
      if(width<760)await el('[data-tab="info"]').click();
      await el('#savedHeading').waitFor();
      assert.ok((await el('#savedHeading').innerText()).includes(title));
      const train=el('[data-saved-open="tra-'+localTrain+'"]');
      const fast=el('[data-saved-open="thsr-'+bullet+'"]');
      assert.match(await train.locator('.late').innerText(),/5/);
      assert.equal(await fast.locator('.late').count(),0);
      await el('#q').fill('');
      await el('#q').focus();
      await el('#matches .thsr.service').click();
      assert.ok(p.url().endsWith('#thsr-'+bullet));
      await el('#fClose').click();
      if(await el('#side').evaluate(n=>n.classList.contains('folded')))await el('[data-tab="info"]').click();
      assert.deepEqual(calls,[delay]);
      watchOffset=61000;
      await p.evaluate(()=>{window.delta=61000;document.dispatchEvent(new Event('visibilitychange'));});
      await train.locator('.late small').waitFor();
      assert.match(await train.locator('.late small').innerText(),/\+2/);
      assert.deepEqual(calls,[delay,delay]);
      assert.ok(await el('#savedRuns').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
      if(process.argv[2])await p.screenshot({path:join(process.argv[2],'saved-'+width+'.png')});
      await train.click();
      assert.ok(p.url().endsWith('#tra-'+localTrain));
      await el('#fClose').click();
      await p.evaluate(()=>{
        localStorage.setItem('rail-thsr-saved',JSON.stringify([...JSON.parse(localStorage.getItem('rail-thsr-saved')),'999999','<bad>']));
        dispatchEvent(new StorageEvent('storage',{key:'rail-thsr-saved'}));
      });
      if(await el('#side').evaluate(n=>n.classList.contains('folded')))await el('[data-tab="info"]').click();
      await el('[data-saved-more]').click();
      assert.equal(await el('.saved-run').count(),3);
      assert.ok(await el('[data-saved-open="thsr-999999"]').isDisabled());
      await el('[data-saved-remove="thsr-999999"]').click();
      await el('[data-saved-remove="thsr-'+bullet+'"]').click();
      assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('rail-tra-saved'))),[localTrain]);
      assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('rail-thsr-saved'))),[]);
    }
    watchNo='176';watchOffset=0;
    await p.setViewportSize({width:390,height:844});
    await p.evaluate(()=>localStorage.clear());
    calls.length=0; snapshots=0;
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
    // Enter an MRT code, pin that station, then find it again without polling twice.
    await el('#q').fill('br23');
    await el('#q').press('Enter');
    await el('#board.metro-board .metro-arrival').waitFor();
    assert.match(await el('#bTitle').innerText(), /BR23/);
    assert.match(await el('#bList').innerText(), /南港展覧館|南港展覽館/);
    await el('#pinStation').click();
    assert.equal(await el('#pinStation').getAttribute('aria-pressed'),'true');
    await el('#bClose').click();
    await el('#q').fill('');
    await el('#q').focus();
    assert.match(await el('#matches [role=option]').first().innerText(),/南港/);
    await el('#matches [role=option]').first().click();
    assert.ok(p.url().endsWith('#st-trtc-BR23'));
    await el('#pinStation').click();
    await el('#bClose').click();
    await el('#toolsBtn').click();
    await el('#eco').click();
    assert.equal(await el('#eco').getAttribute('aria-pressed'),'true');
    await el('#mapOnly').click();
    assert.ok(await el('.bar').isHidden());
    await p.keyboard.press('Escape');
    assert.ok(await el('.bar').isVisible());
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
    await expandNotice();
    assert.match(await el('#alerts .quota').innerText(),/利用上限/);
    assert.equal(await el('#alerts .quota a[href*=support]').getAttribute('href'),'https://sectools.tw/support');
    for(const width of [320,390,1280]){
      await p.setViewportSize({width,height:844});
      await el(width<=760 ? '#side.folded' : '#side:not(.folded)').waitFor({state:'attached'});
      const notice=el('#alerts .quota');
      await notice.waitFor();
      const box=await notice.boundingBox();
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
    await expandNotice();
    await el('#alerts .quota').filter({hasText:'臺鐵、高鐵今天的時刻表'}).waitFor();
    assert.match(await el('#alerts').innerText(),/TDX 免費額度已達上限/);
    assert.match(await el('#alerts .quota').innerText(),/每分鐘查詢次數已滿，或本月免費額度已用完/);
    assert.match(await el('#alerts .quota').innerText(),/小額贊助.*加購/);
    assert.deepEqual(await el('#alerts .quota a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),[
      'https://sectools.tw/support','https://www.railway.gov.tw/tra-tip-web/tip/tip001/tip121/query',
      'https://irs.thsrc.com.tw/IMINT/','/status/'
    ]);
    const replay=el('#alerts .health-example');
    assert.ok((await replay.innerText()).includes(schedule.date));
    assert.doesNotMatch(await el('#note').textContent(),/稍後|重試/);
    for(const [width,height] of [[320,568],[360,640],[390,844],[480,320],[520,320],[667,375],[768,800],[844,390],[1366,768]]){
      await p.setViewportSize({width,height});
      await el('#alerts .quota a[href*=support]').click({trial:true});
      for(const id of ['locate','filmStart','layerBtn','zin','zout','z3d','zfit']){
        await el('#'+id).click({trial:true});
      }
      if(process.argv[2])await p.screenshot({path:join(process.argv[2],'quota-'+width+'.png')});
    }
    await p.setViewportSize({width:390,height:844});
    assert.deepEqual(calls,[delay,'/v3/Rail/TRA/DailyTrainTimetable/Today','/v2/Rail/THSR/DailyTimetable/Today']);
    await el('#feed').click();
    await p.waitForTimeout(900);
    assert.equal(await el('#sTra').innerText(),'—');
    assert.equal(calls.length,3,'manual retry respects cooldown');
    await el('#sourceClose').click();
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
