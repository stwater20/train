// node tools/test_live_reminder.cjs [screenshots-dir]
// Exercise the real /live pages with local data, synthetic TRA delays and a THSR timetable and no network.
'use strict';
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {chromium} = require('playwright');
const date = Date.parse(require('../live/timetable.json').date + 'T10:04:15+08:00');
const snapshot = {
  date: require('../live/timetable.json').date,
  tra:[['113','3','自強(推拉式)',1,'七堵','彰化',[
    ['0930','07:54','07:54'],['1000','08:24','08:27'],['1210','09:37','09:39'],['1250','09:54','09:55'],
    ['2130','10:08','10:09'],['2170','10:25','10:27'],['2180','10:33','10:34'],['3360','11:22','11:22']
  ]],
  ...['10:21','10:23','10:30'].map((time,i) => [String(221+i),'6','區間',1,'後龍','通霄',
      [['2130',time,time],['2170','10:45','10:45']]])],
  thsr:[['0117','','',0,'南港','左營',[
    ['0990','09:20','09:20'],['1000','09:28','09:31'],['1010','09:38','09:39'],['1040','10:18','10:20'],['1070','11:05','11:05']
  ]]]
};
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({
      isMobile:true, hasTouch:true, reducedMotion:'reduce', locale:'zh-TW',
      colorScheme:'light', serviceWorkers:'block', viewport:{width:390,height:844}
    });
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
    await page.addInitScript(now => {
      Date.now = () => now + (window.delta || 0);
      sessionStorage.setItem('live-opening-seen','1');
      window.maplibregl = {
        Map:class {
          on(event,fn) {
            if (event === 'load') fn();
          }
          once(event,fn){if(event==="style.load")fn();}
          off(){} resize(){} setSky(){}
          getLayer(){} getSource(){} addSource(){} addLayer(){} fitBounds(){} easeTo(){} flyTo(){}
          setPadding(){} jumpTo(){} getBearing(){return 0} getPitch(){return 0} getZoom(){return 5}
          getCenter(){return {lng:121.6,lat:25.05,toArray:()=>[121.6,25.05]};}
          project(){return {x:-100,y:-100};}
        },
        Marker:class {
          constructor({element}){this.element=element;} getElement(){return this.element;}
          setLngLat(){return this;} addTo(){} remove(){}
        },
        LngLatBounds:class {extend(){}}
      };
    },date);
    await page.route('**/*', route => {
      const {hostname,pathname} = new URL(route.request().url());
      if (hostname === 'rail-api.sectools.tw') {
        const UpdateTime = new Date(date).toISOString();
        if (pathname.endsWith('/TRA/TrainLiveBoard')) return route.fulfill({json:{
          UpdateTime,TrainLiveBoards:[{TrainNo:'113',DelayTime:5}]
        }});
        return route.fulfill({json:[]});
      }
      if (hostname==='site.test' && pathname==='/live/timetable.json') return route.fulfill({json:snapshot});
      if (hostname === 'site.test' && (pathname.endsWith('/') || /^\/(art|css|icons|js|live)\//.test(pathname)))
        return route.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
      return route.abort();
    });
    const el=s=>page.locator(s).first();
    for(const [lang,t,width,height] of [['','tra-113',390,844],['/en','thsr-0117',320,568],['/ja','tra-113',1280,720],['/en','tra-113',568,320]]){
      const sys=t.split('-')[0];
      const shot = n => process.argv[2] && page.screenshot({path:join(process.argv[2],'rem-'+width+'-'+n+'.jpg')});
      await page.setViewportSize({width,height});
      await page.goto('https://site.test'+lang+'/live/#'+t);
      if(width<=760&&height>500)await el('#fDetails').tap();
      await el('.stopReminder').waitFor();
      await el('#fPhoto').waitFor();
      assert.ok(await el('#follow').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'horizontal overflow');
      await el('.stopReminder').scrollIntoViewIfNeeded();
      await shot('base');
      await el('.stopReminder').click();
      const text=await el('#reminderEstimate').textContent();console.log(lang,t,width,text);
      assert.match(text,sys==='tra'?/10:13/:/10:18/);
      await el('#reminderLead').selectOption(sys==='tra'?'5':'10');
      await shot('modal');
      await el('#reminderSave').click();
      await el('#reminderCurrent').waitFor();
      await el('#fClose').click();
      await el('#follow').waitFor({state:'hidden'});
      await shot('saved');
      await el('#reminderCurrent').click();
      await el('#reminderTrack').click();
      await el('#follow').waitFor();
      await el('#reminderCurrent').click();
      await el('#reminderCancel').click();
      assert.equal(await el('#reminderCurrent').isVisible(),false);
      if(width<=760&&height>500)await el('#fDetails').tap();
      await el('.stopReminder').click();
      await el('#reminderLead').selectOption(sys==='tra'?'5':'10');
      await el('#reminderSave').click();
      await el('#fClose').click();
      await page.evaluate(()=>{document.querySelector('#tSlider').value=36600;document.querySelector('#tSlider').dispatchEvent(new Event('input'))});
      await page.waitForTimeout(620);
      await page.evaluate(()=>window.delta=226000);
      await page.waitForTimeout(620);
      assert.equal(await el('#reminderDialog').isVisible(),false);
      await page.evaluate(()=>document.getElementById('tLive').click());
      await el('#reminderDialog').waitFor();
      await shot('due');
      await el('#reminderClose').click();
      await page.waitForTimeout(620);
      assert.equal(await el('#reminderCurrent').isVisible(),false);
      assert.equal(await el('#reminderDialog').isVisible(),false);
    }
    // A five-minute delay shifts the planned connection to 10:13. Check the
    // cutoff exactly, including the train leaving after ten minutes at 10:23.
    await page.setViewportSize({width:390,height:844});
    await page.goto('https://site.test/live/#tra-113');
    await el('#fDetails').tap();
    await el('#fDelay').filter({hasText:'誤點'}).waitFor();
    await el('#stageTrack button:last-child').click();
    await el('#connectionTime').waitFor();
    assert.match(await el('#connectionTime span').textContent(),/10:13/);
    const ids = () => page.locator('#bList [data-no]').evaluateAll(items=>items.map(x=>x.dataset.no));
    assert.deepEqual(await ids(),['222','223']);
    if(process.argv[2])await page.screenshot({path:join(process.argv[2],'connection.jpg')});
    await el('#connectionGap').selectOption('5');
    assert.deepEqual(await ids(),['221','222','223']);
    await el('#connectionGap').selectOption('15');
    assert.deepEqual(await ids(),['223']);
    await el('#connectionGap').selectOption('0');
    assert.ok((await ids()).includes('113'));
    assert.deepEqual(errors,[]);
    console.log('Arrival reminders: TRA delay, THSR timetable, track, cancel, replay and one-time delivery passed.');
  } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
