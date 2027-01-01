// node tools/test_live_follow.cjs [screenshots-dir]
// Exercise the real /live pages with local data, synthetic TRA delays and a THSR timetable and no network.
'use strict';
const {followMore}=require('./live_test_controls.cjs');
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
  ['9920','6','區間',1,'竹南','通霄',[
    ['1250','09:54','09:55'],['2130','10:02','10:03'],['2170','10:12','10:12']
  ]],
  ...['10:21','10:23','10:30'].map((time,i) => [String(221+i),'6','區間',1,'後龍','通霄',
      [['2130',time,time],['2170','10:45','10:45']]])],
  thsr:[['0117','','',0,'南港','左營',[
    ['0990','09:20','09:20'],['1000','09:28','09:31'],['1010','09:38','09:39'],['1040','10:18','10:20'],['1070','11:05','11:05']
  ]],['8108','','',0,'南港','板橋',[
    ['0990','23:58','23:58'],['1000','00:08','00:09'],['1010','00:18','00:18']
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
            if (event === 'click') window.tapTrain=()=>fn({point:{x:120,y:190}});
          }
          once(event,fn){if(event==="style.load")fn();}
          off(){} resize(){} setSky(){}
          getLayer(){} getSource(){} addSource(){} addLayer(){} fitBounds(){} easeTo(){} flyTo(){}
          setPadding(){} jumpTo(){} getBearing(){return 0} getPitch(){return 0} getZoom(){return 5}
          getCenter(){return {lng:121.6,lat:25.05,toArray:()=>[121.6,25.05]};}
          project([lon,lat]){
            return lon>121.60&&lon<121.62&&lat>25.058&&lat<25.075?{x:120,y:190}:{x:-100,y:-100};
          }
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
        if(pathname.endsWith('/LiveBoard/TRTC'))return route.fulfill({json:[{
          LineID:'BR',StationID:'BR23',StationName:{Zh_tw:'南港軟體園區'},
          DestinationStationID:'BR24',DestinationStationName:{Zh_tw:'南港展覽館'},UpdateTime,EstimateTime:1
        }]});
        if (pathname.endsWith('/TRA/TrainLiveBoard')) return route.fulfill({json:{
          UpdateTime,TrainLiveBoards:[{TrainNo:'113',DelayTime:5},
            {TrainNo:'9920',DelayTime:1,StationID:'2130',TrainStationStatus:0}]
        }});
        return route.fulfill({json:[]});
      }
      if (hostname==='site.test' && pathname==='/live/timetable.json') return route.fulfill({json:snapshot});
      if (hostname === 'site.test' && (pathname.endsWith('/') || /^\/(art|css|icons|js|live)\//.test(pathname)))
        return route.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
      return route.abort();
    });
    const el=s=>page.locator(s).first();
    const shots=process.argv[2];
    if(shots)require('node:fs').mkdirSync(shots,{recursive:true});
    for(const [lang,t,width,height] of [['','tra-113',390,844],['/en','thsr-0117',320,568],['/ja','tra-113',375,667],['','tra-113',1280,720]]){
      const sys=t.split('-')[0];
      await page.setViewportSize({width,height});
      await page.goto('https://site.test'+lang+'/live/#'+t);
      await el('#follow').waitFor();
      const snap=async state=>{
        if(shots)await page.screenshot({path:join(shots,'follow-'+width+'-'+state+'.png')});
        const [ratio,x,y]=await el('#follow').evaluate(e=>[e.offsetHeight/innerHeight,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
        console.log(width,state,ratio,x,y);
        assert.ok(x<=1);
        if(state==='preview'||state==='low')assert.ok(y<=1);
        if(state==='low')assert.ok(ratio<.19);
        if(state==='preview')assert.ok(ratio>=.25&&ratio<.40);
      };
      if(width>760){
        assert.ok(!await el('#fDetails').isVisible());
        await el('#photoButton').waitFor();await el('.stopReminder').waitFor();
        continue;
      }
      await el('#fDetails').waitFor();
      await snap('preview');
      assert.equal(await el('#fBriefTime').textContent(),sys==='tra'?'10:13':'10:18');
      assert.equal(await el('#photoButton').isVisible(),false);
      await el('#fCam').tap();await snap('low');
      await el('#fDetails').tap();await el('.stopReminder').waitFor();
      await snap('detail');
      assert.equal(await page.evaluate(()=>scrollY),0,'expanding stops must not scroll the document');
      const track=await el('#stageTrack i').evaluate(rail=>{
        const progress=getComputedStyle(rail,'::before');
        return {left:parseFloat(progress.left),width:parseFloat(progress.width),track:rail.clientWidth};
      });
      assert.ok(track.left===0 && track.width<=track.track+1,'progress should stay between station buttons');
      assert.ok(await el('#fMovie').isHidden());
      await followMore(page);
      const guide=await el('#fStory').getAttribute('href');
      assert.equal(guide,lang+'/live/'+sys+'/'+(sys==='tra'?'houlong':'taichung')+'/');
      assert.ok(require('node:fs').existsSync(join(__dirname,'..',guide,'index.html')));
      for(const key of ['#fMovie','#fShare','#photoButton','#fStops','.connect-stop','#fStory'])assert.ok(await el(key).isVisible(),key);
      await el('#fDetails').tap();await el('#fCam').tap();
      await snap('restored');
      const grip=await el('#follow .grip').boundingBox();
      await page.mouse.move(width/2,grip.y+10);await page.mouse.down();
      await page.mouse.move(width/2,grip.y-height*.42,{steps:6});await page.mouse.up();
      await el('#photoButton').waitFor();
      await el('#stageTrack button:last-child').tap();await el('#connectionTime').waitFor();
      assert.equal(await el('#follow').isVisible(),false);
    }
    await page.setViewportSize({width:390,height:844});
    await page.goto('https://site.test/live/?t=00:03&x=0#thsr-8108');
    await el('#follow').waitFor();
    assert.equal(await el('#fBriefTime').textContent(),'00:08');
    assert.match(await el('#fBriefLabel').textContent(),/約 5 分後/,'not 1,445 min after midnight');
    await page.goto('https://site.test/live/#tra-9920');
    await page.waitForFunction(()=>document.querySelector('#fBriefTime')?.textContent==='10:05');
    assert.match(await el('#fBriefStation').textContent(),/後龍/);
    await el('#fDetails').tap();
    const current=el('#fStops .cur');
    assert.equal(await current.locator('em').textContent(),'估 10:05');
    assert.equal(await el('#fStops li:last-child em').textContent(),'估 10:14');
    await current.locator('.stopReminder').tap();
    assert.match(await el('#reminderEstimate').textContent(),/10:05/);
    await page.keyboard.press('Escape');
    await el('#stageTrack button:last-child').tap();
    await el('#connectionTime').waitFor();
    assert.match(await el('#connectionTime').textContent(),/10:05/);
    await page.goto('https://site.test/live/#taipei');
    await page.waitForFunction(()=>Number(document.querySelector('#sTrtc').textContent)>0);
    await page.evaluate(()=>window.tapTrain());
    await el('#fDetails').waitFor();
    assert.match(await el('#fBriefStation').textContent(),/南港軟體園區/);
    await followMore(page);
    await el('#mapSimModes a[href*="/metro/drive/"]').waitFor();
    assert.equal(await el('#fStory').getAttribute('href'),'/metro/station/br23/');
    if(shots)await page.screenshot({path:join(shots,'metro-detail.png')});
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
