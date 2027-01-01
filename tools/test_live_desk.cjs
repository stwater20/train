// node tools/test_live_desk.cjs http://127.0.0.1:8364 [screenshots/] --offline
'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {base,screenshots,offline,setupOffline}=require('./live_test_fixtures.cjs');
const {playTool}=require('./live_test_controls.cjs');
assert(offline,'Use a local server and --offline');
const timetable=require('../live/timetable.json');
const {date}=timetable, start=Date.parse(date+'T10:00:00+08:00');
const prior=n=>new Date(start-86400000*n).toISOString().slice(0,10);
const board={UpdateTime:new Date(start).toISOString(),TrainLiveBoards:[
  {TrainNo:'9911',DelayTime:8,StationID:'1000',TrainStationStatus:0},
  {TrainNo:'9912',DelayTime:14,StationID:'1000',TrainStationStatus:0},
  {TrainNo:'9913',DelayTime:1,StationID:'1020',TrainStationStatus:2},
  {TrainNo:'9914',DelayTime:18,StationID:'1020',UpdateTime:new Date(start-360000).toISOString()}
]};
const extra=['9911','9912'].map(no=>[no,'6','區間',1,'基隆','板橋',[
  ['0900','09:23','09:23'],['0990','09:53','09:55'],['1000','09:58','09:59'],['1020','10:08','10:08']
]]);
const data={...timetable,tra:[...timetable.tra,...extra,['9915','6','區間',1,'臺北','板橋',[
  ['1000','23:55','23:55'],['1020','00:17','00:17']
]]]};
const history={from:prior(30),to:prior(1),runs:{9911:{days:5,onTime:4,avg:1.2},9912:{days:2,onTime:1,avg:4.5}}};
const script=readFileSync(join(__dirname,'../js/live.js'),'utf8').replace(
  'const common = {net,trains','window.checkDesk=()=>({map,sim,curSec,live,shown});const common = {net,trains');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    for(const [width,height,prefix,theme] of [[390,844,'','light'],[320,568,'/en','dark'],[1330,830,'/ja','dark']]){
      const p=await browser.newPage({viewport:{width,height},locale:'zh-TW',colorScheme:theme,hasTouch:width<760,reducedMotion:'reduce',serviceWorkers:'block'});
      p.setDefaultTimeout(9000);
      const errors=[],calls=[];
      p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
      await setupOffline(p);
      await p.route('**/js/live.js*',r=>r.fulfill({body:script,contentType:'application/javascript'}));
      await p.route('**/live/timetable.json*',r=>r.fulfill({json:data}));
      await p.route('https://rail-api.sectools.tw/**',r=>{
        const path=new URL(r.request().url()).pathname;
        calls.push(path);
        if(path.endsWith('/TrainLiveBoard'))return r.fulfill({json:board});
        if(path==='/history/delay')return r.fulfill({json:history});
        return r.fallback();
      });
      const $=id=>p.locator('#'+id);
      const click=async id=>$(id).click();
      const fit=async id=>assert(await $(id).evaluate(e=>e.scrollWidth<=e.clientWidth+1),id+' overflow at '+width);
      const snap=async name=>screenshots&&p.screenshot({path:join(screenshots,name+'-'+width+'.png')});
      await p.goto(base+prefix+'/live/',{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.checkDesk?.().live.tra.size===3 && +document.getElementById('sThsr').textContent);
      await $('loading').waitFor({state:'hidden'});
      await click('toolsBtn');await snap('tools');await fit('railTools');await click('openDepartures');
      assert.equal(await $('wallStation').inputValue(),'tra-1000');
      await fit('stationDisplay');
      const delayed=p.locator('[data-run="9911"]');
      assert.equal(await delayed.locator('time').textContent(),'10:0609:58');
      await snap('station');
      const origin=await delayed.locator('b').innerText();
      await $('wallMode').selectOption('dep');
      assert.equal(await delayed.locator('time').textContent(),'10:0709:59');
      assert.notEqual(await delayed.locator('b').innerText(),origin);
      await $('wallDir').selectOption('0');
      assert.equal(await delayed.count(),0);
      await $('wallStation').selectOption('thsr-1000');
      assert(await p.locator('#wallRows .wallTrain').count());
      assert.equal(await p.locator('#wallRows .wallLate').count(),0);
      await p.keyboard.press('Escape');
      await click('toolsBtn');await click('openDisruptions');
      await $('delayAreas').waitFor();
      assert.equal(await p.locator('#delayAreas button').count(),1);
      assert.match(await $('delayAreas').textContent(),/14/);
      await p.waitForFunction(()=>!!checkDesk().map.getLayer('live-delays-leg'));
      const geo=await p.evaluate(()=>checkDesk().map.getSource('live-delays').serialize().data.features);
      assert.equal(geo.find(f=>f.geometry.type==='Point').properties.n,2);
      assert(geo.some(f=>f.geometry.type==='LineString'&&f.geometry.coordinates.length>1));
      assert(!calls.includes('/history/delay'));
      await snap('areas');
      await click('delayForecast');
      await p.locator('#forecastResults progress').waitFor();
      assert.equal(await p.locator('#forecastResults progress').getAttribute('value'),'20');
      await snap('forecast');
      await p.locator('#forecastForm input').fill('9912');await p.keyboard.press('Enter');
      assert.equal(await p.locator('#forecastResults progress').count(),0);
      assert.match(await $('forecastResults').textContent(),/2.*3/);
      await p.keyboard.press('Escape');
      assert.equal(calls.filter(p=>p==='/history/delay').length,1);
      await playTool(p,'#startLapse');
      await $('dayReplay').waitFor();await fit('dayReplay');
      await click('dayToggle');
      assert.equal(await p.evaluate(()=>checkDesk().sim.x),0);
      assert.equal(await p.evaluate(()=>checkDesk().map.getSource('live-delays').serialize().data.features.length),0);
      await $('dayRange').evaluate(e=>{e.value=36000;e.dispatchEvent(new Event('input'));});
      await p.waitForFunction(()=>checkDesk().shown.length>20);
      assert.equal(await $('dayTime').textContent(),'10:00');
      await snap('day');
      await $('dayRange').press('End');
      assert.match(await $('dayTime').innerText(),/\+1/);
      await click('dayToggle');
      assert(await p.evaluate(()=>checkDesk().sim.x>1000));
      await p.evaluate(()=>{checkDesk().sim.t0-=61000;});
      await p.waitForFunction(()=>checkDesk().sim.x===0&&checkDesk().curSec()===checkDesk().sim.lapse.end);
      await p.keyboard.press('Escape');
      assert(await p.evaluate(()=>!checkDesk().sim.on&&!checkDesk().sim.lapse));
      await p.waitForFunction(()=>checkDesk().map.getSource('live-delays').serialize().data.features.length);
      await p.evaluate(()=>{checkDesk().live.tra.clear();window.liveDesk.refresh();});
      assert.equal(await p.locator('#delayAreas button').count(),0);
      await click('delayLayer');
      assert(await $('delayAreas').isHidden());
      await p.evaluate(()=>{window.railData.delayHistory=async()=>null;});
      await click('delayForecast');
      assert.equal(await p.locator('#forecastResults progress').count(),0);
      assert.match(await $('forecastResults').textContent(),/暫時無法取得|History unavailable|取得できません/);
      await p.keyboard.press('Escape');
      await p.evaluate(()=>location.hash='st-tra-1020');
      await click('bLarge');
      assert.equal(await $('wallStation').inputValue(),'tra-1020');
      await p.keyboard.press('Escape');await click('bClose');
      if(width<760&&!await $('side').evaluate(e=>e.classList.contains('folded')))
        await p.locator('.tabs [data-tab="late"]').click();
      await click('tDay');await click('tdLapse');
      await $('dayReplay').waitFor();await click('dayExit');
      assert(await $('dayReplay').isHidden());
      assert.deepEqual(errors,[]);
      console.log(width,prefix||'/zh','station display, history sample sizes, mapped delays and overnight replay OK');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
