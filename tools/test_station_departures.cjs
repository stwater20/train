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
const night = {tra:'/overnight/tra', thsr:'/overnight/thsr'};
const board = '/v3/Rail/TRA/TrainLiveBoard';
const languages = [
  ['', 'zh', '晚 8 分', '無回報', '準點', '表定', '跨日'],
  ['/en', 'en', '8 min late', 'No report', 'On time', 'Scheduled', 'Overnight'],
  ['/ja', 'ja', '8分遅れ', '情報なし', '定刻', '時刻表', '日付越え']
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
// Service date is the train's origin date, not the calendar date at Taipei.
function previous(no,time,dest='高雄') {
  return [no,'3','自強',1,'松山',dest,[['0990','23:30','23:30'],['1000',time,time],['4400','00:40','00:40']]];
}
const ended = previous('449','00:04','臺北');
ended[6].pop();
const yesterday = {date:'2030-05-10',rows:[
  previous('152','00:05','汐止'), previous('447','23:59'), previous('453','00:03'),
  previous('454','00:02'), ended, previous('451','00:00')
]};
const evening = trip('447','23:59','高雄','23:30','00:40');
const morning = trip('101','05:24','基隆','05:00','05:50');
const afterMidnight = {UpdateTime:new Date(at('00:01')).toISOString(),TrainLiveBoards:[
  {TrainNo:'447',DelayTime:8,StationID:'0990',TrainStationStatus:2},
  {TrainNo:'453',DelayTime:0,StationID:'1000',TrainStationStatus:2},
  {TrainNo:'454',DelayTime:0,StationID:'4400',TrainStationStatus:1}
]};

function nightFeed(path,mode) {
  if (mode==='night-both-down' || (mode==='night-today-down' && path===daily.tra) ||
      (mode==='night-missing' && path===night.tra)) return null;
  if (path===night.tra) {
    if (mode==='night-wrong-date') return {...yesterday,date:'2030-05-09'};
    if (mode==='night-same-number') return {...yesterday,rows:[previous('447','23:59')]};
    if (mode==='night-rollover') return {date:day,rows:[previous('152','00:05','汐止')]};
    return yesterday;
  }
  if (path===night.thsr) return {date:yesterday.date,rows:[previous('0109','00:12','左營')]};
  if (path===daily.thsr) return THSR;
  if (path===daily.tra) {
    if (mode==='night-rollover') return {TrainDate:'2030-05-12',TrainTimetables:[{...morning,TrainDate:'2030-05-12'}]};
    return {TrainDate:day,TrainTimetables:mode==='night-same-number'?[evening]:[morning,evening]};
  }
  if (path===board) return afterMidnight;
  return null;
}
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
  // Taiwan service dates must not follow the visitor's device time zone.
  const p = await browser.newPage({hasTouch:true,locale:'zh-TW',timezoneId:'America/Los_Angeles',colorScheme:'light',serviceWorkers:'block'});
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
      if (mode.startsWith('night')) {
        const data=nightFeed(path,mode);
        return data?r.fulfill({headers,json:data}):r.fulfill({status:503,headers,json:{status:503}});
      }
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
  const apiCalls=()=>calls.filter(path=>path.startsWith('/v') || path.startsWith('/overnight/'));
  const setClock=ms=>p.evaluate(t=>{window.testTime=t;document.dispatchEvent(new Event('visibilitychange'))},ms);
  const enabled=()=>p.waitForFunction(()=>!document.querySelector('#stationDepartures button').disabled);
  const rows=results.locator(':scope > ol > li');
  const departures=()=>rows.evaluateAll(list=>list.map(li=>li.querySelector('time').textContent));
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 &&
    [...document.querySelectorAll('.station-head, #stationResults ol > li, #stationResults li a, .station-head button, #viewLive')]
      .every(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().height>=44));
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
      assert.ok(await fits(),lang+' '+width);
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
  await enabled();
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
  mode='night-rollover';
  await enabled();
  await query();
  assert.deepEqual(await departures(),['00:05','05:24'],'reuse the previous schedule only as yesterday');
  assert.equal(apiCalls().filter(path=>path===daily.tra).length,2,'fetch the new service date');
  assert.equal(apiCalls().filter(path=>path===board).length,2,'discard the previous day’s reports');
  assert.ok(!apiCalls().includes(night.tra),'local schedule survives midnight without another overnight download');

  async function dawn(prefix='',sys='tra',scenario='night') {
    await go(prefix,sys,scenario);
    await setClock(at('00:01'));
    await query();
  }
  for (const [prefix,lang,late,noReport,,,overnight] of languages) {
    for (const width of [320,390,1366]) {
      await p.setViewportSize({width,height:844});
      await dawn(prefix);
      assert.deepEqual(apiCalls().sort(),[night.tra,daily.tra,board].sort(),'one request per source');
      assert.deepEqual(await departures(),['00:05','00:07','05:24'],'skip departed, passed and terminating trains');
      assert.deepEqual(await states.allTextContents(),[noReport,late,noReport]);
      assert.ok((await rows.nth(0).innerText()).includes(overnight));
      assert.ok((await rows.nth(1).innerText()).includes(overnight));
      assert.ok(!(await rows.nth(2).innerText()).includes(overnight));
      assert.match(await rows.nth(1).innerText(),/23:59/);
      assert.doesNotMatch(await results.innerText(),/次日|Next day|翌日|不含前一天|are not included|含みません/);
      assert.ok(await fits(),lang+' overnight '+width);
      if (shots && width===390) await p.screenshot({path:join(shots,'overnight-'+lang+'-390.png')});
    }
  }
  await setClock(at('00:02'));
  await enabled();
  await query();
  assert.deepEqual(apiCalls().sort(),[night.tra,daily.tra,board,board].sort(),'reuse schedules, update reports');
  await setClock(at('00:06'));
  assert.deepEqual(await departures(),['05:24','23:59'],'expired delay cannot keep a train on the board');
  assert.equal(apiCalls().length,4,'no background refresh');

  await dawn('','tra','night-same-number');
  assert.deepEqual(await departures(),['00:07','23:59'],'separate two services with the same number');
  assert.deepEqual(await states.allTextContents(),['晚 8 分','無回報']);
  assert.deepEqual(await links.evaluateAll(list=>list.map(a=>a.hash)),['#tra-447@2030-05-10','#tra-447@2030-05-11']);
  await dawn('','thsr');
  assert.deepEqual(apiCalls().sort(),[night.thsr,daily.thsr].sort(),'THSR never needs a TRA request');
  assert.deepEqual(await departures(),['00:12','10:08']);
  assert.deepEqual(await states.allTextContents(),['表定','表定']);
  for (const scenario of ['night-wrong-date','night-missing']) {
    await dawn('','tra',scenario);
    assert.deepEqual(await departures(),['05:24','23:59']);
    assert.match(await results.innerText(),/前一日班表.*跨日/,'explain missing overnight coverage');
  }
  await dawn('','tra','night-today-down');
  assert.deepEqual(await departures(),['00:05','00:07']);
  assert.match(await results.innerText(),/今日班表.*跨日/,'explain missing daytime coverage');
  await dawn('','tra','night-both-down');
  assert.deepEqual(await departures(),[]);
  assert.match(await results.innerText(),/無法取得|重試/);
  assert.deepEqual(errors,[]);
  console.log('Station departures OK: 252 stations × 3 languages, mobile/desktop, TRA reports, THSR, overnight service dates, fallback and throttling.');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {await test(browser)} finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
