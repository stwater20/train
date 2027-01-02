// node tools/test_station_departures.cjs [screenshot directory] — generated site, Chrome, all requests intercepted.
'use strict';
const assert = require('node:assert/strict');
const {mkdirSync, readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require('playwright');
const stations = require('./live_stations.json');
const root = join(__dirname, '..'), shots = process.argv[2], origin = 'https://site.test';
const day = '2030-05-11', at = time => Date.parse(day+'T'+time+':00+08:00');
const daily = {tra:'/v3/Rail/TRA/DailyTrainTimetable/Today', thsr:'/v2/Rail/THSR/DailyTimetable/Today'};
const board = '/v3/Rail/TRA/TrainLiveBoard';
const languages = [
  ['', 'zh', '晚 8 分', '無回報', '準點', '表定'],
  ['/en', 'en', '8 min late', 'No report', 'On time', 'Scheduled'],
  ['/ja', 'ja', '8分遅れ', '情報なし', '定刻', '時刻表']
];

function checkGuides() {
  for (const [prefix] of languages) for (const sys of ['tra','thsr']) {
    const served = Object.entries(stations[sys]).filter(([,station])=>station.n);
    assert.equal(served.length, sys==='tra'?240:12);
    for (const [sid,station] of served) {
      const file = join(root,prefix,'live',sys,station.slug,'index.html');
      const html = readFileSync(file,'utf8');
      assert.ok(html.includes('data-station="'+sys+'-'+sid+'"'),file);
      assert.ok(html.includes('href="'+prefix+'/live/#st-'+sys+'-'+sid+'"'),file);
      assert.ok(html.includes(stations.v),file);
      assert.equal(html.match(/\/js\/station-departures\.js/g)?.length,1,file);
      if (sys==='tra') {
        const href = html.match(/href="([^"]*\/delays\/#q=[^"]+)"/)?.[1];
        assert.ok(href?.startsWith(prefix+'/delays/'),file);
        const params = new URLSearchParams(href.split('#')[1].replaceAll('&amp;','&'));
        assert.equal(params.get('q'),station.name,file);
        assert.equal(params.get('order'),'arrival',file);
      } else assert.ok(html.includes('href="'+prefix+'/status/"'),file);
    }
  }
}

function trip(no, time, dest, first='09:30', last='11:45') {
  const info = {TrainNo:no,Direction:1,EndingStationName:{Zh_tw:dest}};
  const stops = [[first,'0990'],[time,'1000'],[last,'4400']].map(([t,id])=>({
    StationID:id,ArrivalTime:t,DepartureTime:t
  }));
  return {TrainDate:day,DailyTrainInfo:info,TrainInfo:{...info,TrainTypeCode:'3',TrainTypeName:{Zh_tw:'自強'}},StopTimes:stops};
}
const terminal = trip('109','10:01','臺北');
terminal.StopTimes.pop();
const TRA = {TrainDate:day,TrainTimetables:[
  trip('101','09:59','高雄'),trip('102','10:03','花蓮'),trip('103','10:04','基隆'),
  trip('104','10:06','新竹'),trip('105','10:12','臺中'),trip('106','10:20','嘉義'),
  terminal,trip('152','00:05','汐止','23:30','00:23')
]};
const THSR = [trip('0108','10:08','左營')];
function reports(mode) {
  return {UpdateTime:new Date(at('10:00')-(mode==='stale'?300000:0)).toISOString(), TrainLiveBoards:[
    {TrainNo:'101',DelayTime:8},
    {TrainNo:'102',DelayTime:30,UpdateTime:new Date(at('09:54')).toISOString()},
    {TrainNo:'103',DelayTime:0,StationID:'1000',TrainStationStatus:2},
    {TrainNo:'104',DelayTime:0,StationID:'4400',TrainStationStatus:1},
    {TrainNo:'105',DelayTime:0}
  ]};
}

async function test(browser) {
  checkGuides();
  if (shots) mkdirSync(shots,{recursive:true});
  const p = await browser.newPage({hasTouch:true,locale:'zh-TW',colorScheme:'light',serviceWorkers:'block'});
  p.setDefaultTimeout(5000);
  const errors=[], calls=[];
  let mode;
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(time=>{window.testTime=time;Date.now=()=>window.testTime},at('10:00'));
  await p.route('**/*', r=>{
    const url=new URL(r.request().url()), path=url.pathname;
    if (url.hostname==='rail-api.sectools.tw') {
      calls.push(path);
      const headers={'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'Retry-After'};
      if (mode==='error') return r.fulfill({status:503,headers:{...headers,'Retry-After':'120'},json:{status:429}});
      if (path===board && mode==='offline') return r.abort();
      if (path===board) return r.fulfill({headers,json:reports(mode)});
      if (path===daily.tra || path===daily.thsr) return r.fulfill({headers,json:path===daily.tra?TRA:THSR});
      return r.abort();
    }
    if (url.origin!==origin) return r.abort();
    if (path==='/live/net.json'||path==='/live/timetable.json'||path==='/js/rail-data.js') calls.push(path);
    return r.fulfill({path:join(root,path,path.endsWith('/')?'index.html':'')});
  });
  const button=p.locator('#stationDepartures button'), results=p.locator('#stationResults');
  const links=results.locator('li a'), states=results.locator('.dep-state');
  const go=async(prefix='',sys='tra',scenario='normal')=>{
    calls.length=0;mode=scenario;
    await p.goto(origin+prefix+'/live/'+sys+'/taipei/');
    await button.waitFor();
    assert.deepEqual(calls,[],'station guides should wait for a tap before loading data');
    assert.equal(await p.locator('#viewLive').getAttribute('href'),prefix+'/live/#st-'+sys+'-1000');
    await p.evaluate(()=>{sessionStorage.clear();localStorage.clear()});
  };
  const query=async()=>{
    await button.tap();
    await results.locator('li, .dep-empty').first().waitFor();
    assert.ok(await button.isDisabled());
    await button.evaluate(b=>{for(let i=0;i<5;i++)b.click()});
  };
  const apiCalls=()=>calls.filter(path=>path.startsWith('/v'));
  const setClock=ms=>p.evaluate(t=>{window.testTime=t;document.dispatchEvent(new Event('visibilitychange'))},ms);
  for (const [prefix,lang,late,noReport,onTime,scheduled] of languages) {
    for (const width of [390,320,1366]) {
      await p.setViewportSize({width,height:844});
      await go(prefix);
      await query();
      assert.deepEqual(await states.allTextContents(),[noReport,late,onTime]);
      assert.deepEqual(await links.evaluateAll(list=>list.map(a=>a.getAttribute('href'))),
        ['102','101','105'].map(no=>prefix+'/live/#tra-'+no),'exclude departed, passed and terminal trains');
      assert.deepEqual(await links.locator('time').allTextContents(),['10:03','10:07','10:12']);
      assert.match(await links.nth(1).innerText(),/09:59/);
      if (lang==='en') assert.match(await links.first().innerText(),/Hualien/);
      assert.deepEqual(apiCalls(),[daily.tra,board]);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 &&
        [...document.querySelectorAll('.station-head, #stationResults li a, .station-head button, #viewLive')]
          .every(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().height>=44)),lang+' '+width);
      if (shots && width===390) {
        await p.waitForTimeout(300); // Let Chrome's temporary touch highlight fade before the screenshot.
        await p.screenshot({path:join(shots,'station-'+lang+'-390.png')});
      }
    }
    await go(prefix,'thsr');
    await query();
    assert.deepEqual(apiCalls(),[daily.thsr]);
    assert.equal(await links.getAttribute('href'),prefix+'/live/#thsr-0108');
    assert.equal(await states.innerText(),scheduled);
  }
  await go();
  await query();
  await p.goto(origin+'/en/live/tra/taipei/');
  await query();
  assert.equal(await states.nth(1).innerText(),'8 min late');
  assert.deepEqual(apiCalls(),[daily.tra,board],'reuse the same schedule and minute of reports across languages');
  await setClock(at('10:05'));
  assert.equal(await results.locator('.dep-late').count(),0);
  assert.match(await results.innerText(),/Scheduled times only/);
  assert.deepEqual(apiCalls(),[daily.tra,board],'expiring an estimate should not poll the network');
  await p.waitForFunction(()=>!document.querySelector('#stationDepartures button').disabled);
  await query();
  assert.deepEqual(apiCalls(),[daily.tra,board,board],'refresh a minute later should only fetch the report');
  for (const scenario of ['stale','offline']) {
    await go('','tra',scenario);
    await query();
    assert.deepEqual(await states.allTextContents(),['無回報','無回報','無回報']);
    assert.match(await results.innerText(),/僅列表定時間/);
  }
  await go('','tra','error');
  await query();
  assert.match(await results.innerText(),/無法取得/);
  assert.deepEqual(apiCalls(),[daily.tra]);
  await p.reload();
  await query();
  assert.deepEqual(apiCalls(),[daily.tra],'honour Retry-After after reload');
  await go();
  await setClock(at('23:55'));
  await query();
  assert.match(await results.innerText(),/次日\s*00:05|00:05\s*次日/);
  assert.equal(await links.getAttribute('href'),'/live/#tra-152');
  await setClock(at('23:55')+6*60000);
  assert.match(await results.innerText(),/跨日|重新查詢/);
  assert.deepEqual(apiCalls(),[daily.tra,board]);
  assert.deepEqual(errors,[]);
  console.log('Station departures OK: 252 stations × 3 languages, mobile/desktop, TRA reports, THSR, midnight and throttling.');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {await test(browser)} finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
