// node tools/test_live_trends.cjs [screenshots-dir]
// Load generated /live pages and synthetic public reports. No external network.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const today=Date.parse(require('../live/timetable.json').date+'T10:00:00+08:00');
const delay='/v3/Rail/TRA/TrainLiveBoard';

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for (const [prefix,title] of [['','台鐵誤點走勢'],['/en','TRA delay trends'],['/ja','台鉄の遅延推移']]) {
      const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-TW',colorScheme:prefix==='/en'?'dark':'light',
        reducedMotion:'reduce',isMobile:true,hasTouch:true,serviceWorkers:'block'});
      const calls=[], errors=[];
      page.setDefaultTimeout(5000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(date=>{
        Date.now=()=>date+(window.delta||0);
        sessionStorage.setItem('live-opening-seen','1');
        window.maplibregl={
          Map:class {
            on(event,fn){if(event==='load') fn();}
            once(event,fn){if(event==='style.load') fn();}
            getLayer(){} getSource(){} addSource(){} addLayer(){} fitBounds(){} easeTo(){} flyTo(){}
            getCenter(){return {toArray:()=>[120.92,23.75]};}
            getZoom(){return 5;} project(){return {x:-100,y:-100};}
          },
          LngLatBounds:class {extend(){}}
        };
      },today);
      await page.route('**/*', route=>{
        const {hostname,pathname}=new URL(route.request().url());
        if (hostname==='rail-api.sectools.tw') {
          calls.push(pathname);
          if (pathname===delay) return route.fulfill({json:{
            UpdateTime:new Date(today).toISOString(),
            TrainLiveBoards:[{TrainNo:'176',DelayTime:8,StationName:{Zh_tw:'臺北'}}]
          }});
          return route.fulfill({json:[]});
        }
        if (hostname==='site.test' && (pathname.endsWith('/') || /^\/(css|icons|js|live)\//.test(pathname)))
          return route.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
        return route.abort();
      });
      const el=selector=>page.locator(selector);
      const shot=name=>process.argv[2] && page.screenshot({path:join(process.argv[2],(prefix.slice(1)||'zh')+'-trends-'+name+'.png')});
      await page.goto('https://site.test'+prefix+'/live/#delays');
      await el('#openTrends').waitFor();
      const late=el('.tabs button[data-tab="late"]');
      await late.tap();
      await el('#side.folded').waitFor();
      await late.tap();
      await el('#openTrends').tap({trial:true});
      assert.equal(await el('#fold').getAttribute('aria-expanded'),'true');
      await shot('list');
      await el('#openTrends').tap();
      assert.equal(await el('#trendTitle').innerText(),title);
      assert.equal(await el('#trendPlot circle').count(),1,'live map callback records one actual report');
      assert.equal(await el('#trendTrains select').first().inputValue(),'176');
      assert.equal(await el('#trendDay option').count(),1);
      await page.setViewportSize({width:320,height:568});
      await shot('first');
      await el('#trendClose').tap();
      await el('#openTrends').tap();
      assert.ok(await el('#trendDialog').evaluate(d=>d.scrollTop===0),'reopens at the chart');
      const report=async (minutes,values)=>page.evaluate(({minutes,values})=>{
        window.delta=minutes*60000;
        const stamp=Date.now();
        const rows=new Map(values.map(([no,delay,atName])=>[no,{time:stamp,delay,atName}]));
        window.liveTrends.record(rows,stamp);
      },{minutes,values});
      await report(0,[['176',8,'臺北']]);
      assert.equal(await el('#trendPlot circle').count(),1,'duplicate timestamp');
      await report(1,[['176',10,'臺北'],['2011',0,'新竹'],['115',5,'松山'],['bad',-1,'invalid']]);
      if (!prefix) {
        assert.deepEqual(calls,[delay]);
        calls.length=0;
        await page.reload();
        await el('#openTrends').click();
        assert.equal(await el('#trendPlot circle').count(),2,'persisted reports survive reload');
      }
      await report(2,[['176',12,'板橋'],['2011',1,'新竹'],['115',4,'松山']]);
      await report(3,[['176',12,'板橋'],['2011',1,'新竹'],['115',5,'松山']]);
      await report(7,[['176',9,'樹林'],['2011',3,'竹南'],['115',5,'南港']]);
      const selects=el('#trendTrains select');
      assert.equal(await selects.count(),3);
      await selects.nth(1).selectOption('2011');
      await selects.nth(2).selectOption('115');
      assert.equal(await selects.nth(2).locator('option[value="176"]').count(),0,'no duplicate selection');
      assert.equal(await el('#trendPlot g').count(),3);
      assert.equal(await el('#trendPlot circle').count(),13);
      const path=await el('#trendPlot g path').first().getAttribute('d');
      assert.equal(path.split('M').length,3,'no interpolation through missing reports');
      assert.doesNotMatch(path,/NaN|Infinity/);
      for (const [width,height] of [[320,568],[390,844],[667,375],[1280,840]]) {
        await page.setViewportSize({width,height});
        await el('#trendClose').click({trial:true});
        assert.ok(await el('#trendDialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1),'fits '+width);
        if (width<=390) {
          const box=await el('#trendDialog').boundingBox();
          assert.ok(Math.abs(box.y+box.height-height)<1,'trend sheet anchors to the bottom');
          await el('#trendDay').tap({trial:true});
          for (const select of await selects.all()) await select.tap({trial:true});
        }
        await shot(width);
      }
      await el('#trendDetails summary').click();
      await el('#trendLog>div').first().waitFor();
      assert.equal(await el('#trendLog>div').count(),13);
      await report(8,[['176',9,'<img src=x onerror="1">']]);
      assert.equal(await el('#trendLog img').count(),0);
      assert.match(await el('#trendLog').innerText(),/<img/);
      await report(9,[['176',2,'南港'],['2011',2,'板橋'],['115',2,'松山']]);
      assert.deepEqual(await el('#trendPlot g circle:last-child').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('r'))),
        ['9.5','6.5','3.5'],'identical points remain visible');
      assert.deepEqual(calls,[delay],'opening and comparing do not fetch any additional data');
      await report(1440,[['2011',0,'新竹']]);
      assert.equal(await el('#trendDay option').count(),2);
      await el('#trendDay').selectOption({index:0});
      assert.equal(await el('#trendPlot circle').count(),1);
      await report(3*1440,[['2011',1,'新竹']]);
      assert.equal(await el('#trendDay option').count(),2,'keep only the last three calendar dates');
      if (!prefix) {
        await page.evaluate(()=>{
          window.delta+=60000;
          const rows=new Map(Array.from({length:4100},(_,i)=>[String(i),{delay:0}]));
          window.liveTrends.record(rows,Date.now());
        });
        assert.equal(await page.evaluate(()=>Math.max(...Object.keys(localStorage).filter(k=>k.startsWith('live-tra-trends-v1-'))
          .map(k=>JSON.parse(localStorage[k]).length))),4000);
      }
      page.once('dialog',d=>d.accept());
      await el('#trendClear').click();
      await el('#trendEmpty').waitFor();
      await shot('empty');
      assert.equal(await el('#trendDay option').count(),0);
      assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('live-tra-trends-v1-'))),false);
      await page.evaluate(()=>{
        Storage.prototype.setItem=()=>{throw new Error('full');};
      });
      await report(3*1440+2,[['88',0,'嘉義']]);
      await el('#trendVolatile').waitFor();
      assert.equal(await el('#trendPlot circle').count(),1,'storage failures keep in-memory reports');
      await el('#trendClose').click();
      assert.ok(await el('#trendDialog').isHidden());
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('TRA local trend comparison, gaps, retention, clearing, storage failures and mobile layouts OK.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
