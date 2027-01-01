// node tools/test_live_quota.cjs [screenshots-dir]
// Exercise /live with an expired local snapshot. All requests stay in Playwright.
'use strict';
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {chromium} = require('playwright');
const oldSnapshot = {...require('../live/timetable.json'),date:'2026-12-20'};
const board = '#st-tra-1000';
const trip = '?from=Taipei&to=Banqiao&depart=10%3A00';
const tra = '/v3/Rail/TRA/DailyTrainTimetable/Today';
const thsr = '/v2/Rail/THSR/DailyTimetable/Today';
const support = 'https://sectools.tw/support';
const official = {
  tra:'https://www.railway.gov.tw/tra-tip-web/tip/tip001/tip121/query',
  thsr:'https://irs.thsrc.com.tw/IMINT/'
};
const locales = [
  {path:'', title:/TDX 免費額度/, donate:'小額贊助', operator:'臺鐵', unavailable:'無班表資料'},
  {path:'/en', title:/free TDX quota/i, donate:'Donate', operator:'TRA', unavailable:'Timetable unavailable'},
  {path:'/ja', title:/TDX 無料利用上限/, donate:'寄付する', operator:'台鉄', unavailable:'時刻表なし'}
];

function timetable(system,TrainDate) {
  const rail = system === tra;
  const info = {TrainNo:rail?'176':'0601', Direction:0, TrainTypeCode:'3',
    StartingStationName:{Zh_tw:'臺北'}, EndingStationName:{Zh_tw:'板橋'}};
  const StopTimes = [
    {StationID:'1000', ArrivalTime:'10:20', DepartureTime:'10:21'},
    {StationID:rail?'1020':'1010', ArrivalTime:'10:30', DepartureTime:'10:30'}
  ];
  return rail ? {TrainDate, TrainTimetables:[{TrainInfo:info, StopTimes}]} :
    [{TrainDate, DailyTrainInfo:info, StopTimes}];
}

async function scenario(browser, lang, target, mode) {
  const date = ['verified','rate','offline'].includes(mode) ? '2026-12-29' : '2027-01-03';
  const now = Date.parse(date+'T10:00:00+08:00');
  const page = await browser.newPage({viewport:{width:390,height:844}, isMobile:true,
    hasTouch:true, reducedMotion:'reduce', colorScheme:'light', serviceWorkers:'block'});
  const name = [lang.path.slice(1)||'zh', target===board?'board':'trip', mode].join('-');
  const errors = [], calls = [], diagnostics = [];
  let recovered = false;
  try {
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => {
      if (msg.type()==='error' && !msg.text().startsWith('Failed to load resource'))
        diagnostics.push(msg.text());
    });
    await page.clock.install({time:now});
    await page.addInitScript(offline => {
      if (offline) Object.defineProperty(navigator, 'onLine', {value:false});
      sessionStorage.setItem('live-opening-seen','1');
      window.maplibregl = {
        Map:class {
          on(event,fn){if (event==='load') fn();}
          once(event,fn){if (event==='style.load') fn();}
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
    },mode==='offline');
    await page.route('**/*', route => {
      const {hostname,pathname} = new URL(route.request().url());
      if (hostname==='rail-api.sectools.tw') {
        if (mode==='offline') return route.abort('internetdisconnected');
        if (pathname===tra || pathname===thsr) {
          calls.push(pathname);
          if (recovered || (mode==='partial' && pathname===thsr))
            return route.fulfill({json:timetable(pathname,date)});
          // The proxy can report 429 in a 503 JSON body, even without Retry-After.
          return route.fulfill({status:mode==='partial'?429:503,
            json:{status:['outage','verified'].includes(mode)?502:429,reason:mode==='rate'?'rate':'upstream'}});
        }
        if (pathname.endsWith('/TrainLiveBoard'))
          return route.fulfill({json:{UpdateTime:new Date(now).toISOString(),TrainLiveBoards:[]}});
        return route.fulfill({json:[]});
      }
      if (hostname==='site.test' && pathname==='/live/timetable.json') return route.fulfill({json:oldSnapshot});
      if (hostname==='site.test' && (pathname.endsWith('/') || /^\/(css|icons|js|live)\//.test(pathname)))
        return route.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
      return route.abort();
    });
    await page.goto('https://site.test'+lang.path+'/live/'+target);
    const root = page.locator(target===board?'#bList':'#tripOut');
    const grip = page.locator(target===board?'#board .grip':'#fold');
    if (mode==='offline' || mode==='rate') {
      await page.locator('#feed.bad').waitFor();
      await root.waitFor();
      assert.ok((await root.innerText()).trim());
      assert.equal(await page.locator('.quota').count(),0,'no donation prompt for local limits or offline');
      return;
    }
    const quota = root.locator('.quota');
    await quota.waitFor();
    if (mode==='outage') {
      assert.match(await quota.locator('strong').innerText(),/TDX 無法提供時刻表/);
      assert.match(await quota.innerText(),/上游服務/);
      assert.doesNotMatch(await quota.innerText(),/額度|贊助/);
      assert.doesNotMatch(await page.locator('#feed').textContent(),/額度受限|額度用完/);
    } else if (mode==='verified') {
      const text=await quota.innerText();
      assert.match(text,/本月的 TDX 免費額度已用完|month’s free TDX quota is exhausted|今月の TDX 無料利用枠/);
      assert.match(text,/資料中斷原因尚未確認|reason for this interruption is unconfirmed|原因は未確認/);
      assert.doesNotMatch(text,/因額度|由於本站|because of|のため停止/);
    } else assert.match(await quota.locator('strong').innerText(),lang.title);
    assert.ok((await quota.innerText()).includes(lang.operator));
    if (mode!=='outage') assert.equal(await quota.locator('a[href="'+support+'"]').innerText(),lang.donate);
    const both = target===trip && mode!=='partial';
    const links = [...(mode==='outage'?[]:[support]), official.tra, ...(both?[official.thsr]:[]),
      'https://site.test'+lang.path+'/status/'];
    assert.deepEqual(await quota.locator('a').evaluateAll(as=>as.map(a=>a.href)), links);
    if (mode==='partial' && target===trip) {
      await root.locator('[data-sys="thsr"][data-no="0601"]').waitFor();
      assert.equal(await root.locator('[data-sys="tra"]').count(),0);
      const missing = root.locator('[data-op="tra"]');
      assert.ok(await missing.isDisabled());
      assert.equal(await missing.locator('small').textContent(),lang.unavailable,'unavailable timetable is not a no-service result');
      assert.equal(await missing.locator('em').textContent(),'—','unknown train count');
      assert.ok(await root.locator('[data-op="thsr"]').isEnabled());
    } else {
      assert.equal(await root.locator('[data-no]').count(),0,'no yesterday trains');
    }
    if (mode==='partial' && target===board) {
      await page.locator('#bSwap').click();
      await root.locator('[data-sys="thsr"][data-no="0601"]').waitFor();
      assert.equal(await quota.count(),0,'THSR board still available');
      await page.locator('#bSwap').click();
      await quota.waitFor();
    }
    if (mode==='cold') {
      if (target===board) {
        await grip.tap();
        await page.locator('#board.tall').waitFor();
        await grip.tap();
      } else {
        await grip.tap();
        await page.locator('#side.folded').waitFor();
        await page.locator('#alerts .health-toggle').waitFor();
        await page.locator('.tabs [data-tab="trip"]').tap();
      }
      await quota.waitFor();
    }
    for (const [width,height] of [[320,568],[390,844]]) {
      await page.setViewportSize({width,height});
      await grip.click({trial:true});
      assert.equal(await grip.getAttribute('aria-expanded'),'true','deep link opens the mobile sheet');
      assert.equal(await page.locator('.quota:visible').count(),1,'no duplicate notice under the open sheet');
      for (const link of await quota.locator('a').all())
        await link.click({trial:true});
      assert.ok(await quota.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'notice overflows '+width);
      assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'results overflow '+width);
      if (process.argv[2]) await page.screenshot({path:join(process.argv[2],name+'-'+width+'.png')});
    }
    assert.deepEqual(calls,[tra,thsr],'no extra timetable fetches');
    if (!lang.path) {
      recovered = true;
      await page.clock.fastForward(121000);
      await root.locator('[data-sys="tra"][data-no="176"]').waitFor();
      if (target===trip) {
        assert.ok(await root.locator('[data-op="tra"]').isEnabled());
        assert.equal(await root.locator('[data-op="tra"] em').textContent(),'1','actual count after recovery');
      }
      assert.equal(await page.locator('.quota').count(),0,'old quota notices cleared');
      assert.deepEqual(calls,mode==='partial'?[tra,thsr,tra]:[tra,thsr,tra,thsr],
        'retry only missing schedules');
    }
  } catch (e) {
    if (process.argv[2]) await page.screenshot({path:join(process.argv[2],name+'-failure.png')});
    throw new Error([name+': '+e.message, 'Timetable calls: '+calls.join(', '), ...diagnostics].join('\n'),{cause:e});
  } finally {
    await page.close();
    assert.deepEqual(errors,[],name);
  }
}

(async()=>{
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const lang of locales) {
      await scenario(browser,lang,board,'cold');
      await scenario(browser,lang,board,'partial');
      await scenario(browser,lang,trip,'cold');
      await scenario(browser,lang,trip,'partial');
      await scenario(browser,lang,board,'verified');
      await scenario(browser,lang,trip,'verified');
    }
    for (const mode of ['offline','rate','outage'])
      for (const target of [board,trip]) await scenario(browser,locales[0],target,mode);
    console.log('Station and route quota notices, partial schedules, links, non-quota errors and recovery OK.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
