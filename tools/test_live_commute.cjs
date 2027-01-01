// node tools/test_live_commute.cjs [screenshot-dir]. No live API, geolocation or map tiles.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {existsSync,mkdirSync}=require('node:fs');
const {chromium}=require('playwright');
const {date}=require('../live/timetable.json');
const start=Date.parse(date+'T07:30:00+08:00');
const schedule={
  date,
  tra:[
    ['800','6','區間',0,'新竹','板橋',[['1210','07:10','07:10'],['1080','07:33','07:34'],['1020','07:55','07:55']]],
    ...[['101','07:38','08:20'],['102','07:44','08:12'],['103','07:52','08:26']].map(([no,out,eta])=>
      [no,no==='102'?'3':'6','區間',0,'桃園','臺北',[['1080',out,out],['1000',eta,eta]]]),
    ['104','6','區間',1,'南港','桃園',[['0980','15:55','15:55'],['1000','16:13','16:15'],['1080','17:00','17:00']]]
  ],
  thsr:[['0607','','',0,'桃園','台北',[['1020','07:40','07:40'],['1000','08:00','08:00']]]]
};
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({serviceWorkers:'block',locale:'zh-TW',reducedMotion:'reduce',colorScheme:'light'});
    page.setDefaultTimeout(15000);
    const errors=[],calls=[];
    const shots=process.argv[2];
    if(shots)mkdirSync(shots,{recursive:true});
    const shot=async label=>shots && page.screenshot({path:join(shots,'smart-'+label+'.png')});
    const $=id=>page.locator('#'+id);
    const fits=async id=>assert(await $(id).evaluate(node=>node.scrollWidth<=node.clientWidth+1),id+' overflow');
    const expect=async (id,str)=>page.waitForFunction(([id,str])=>document.getElementById(id)?.textContent.includes(str),[id,str]).catch(async e=>{
      console.error(await page.evaluate(()=>[...Array.from(document.querySelectorAll('#loading,#feed,#smartTrip,#tripOut')).map(n=>n.textContent.slice(0,260)),document.documentElement.dataset.timetable]),calls);
      throw e;
    });
    page.on('console',m=>{if(m.type()==='error' && !m.text().includes('Failed to load resource'))console.error(m.text());});
    page.on('pageerror',e=>{errors.push(e.stack);console.error(e);});
    await page.addInitScript(at=>{
      sessionStorage.setItem('live-opening-seen','1');
      Date.now=()=>at+(window.delta||0);
      Object.defineProperty(navigator,'share',{value:async value=>{window.shared=value.url;}});
      window.maplibregl={
        Map:class {
          on(event,fn){if(event==='load')fn();}
          once(event,fn){if(event==='style.load')fn();}
          getLayer(){} getSource(){} addSource(){} addLayer(){} setPadding(){} jumpTo(){} fitBounds(){} easeTo(){}
          getCenter(){return {lng:121,lat:25,toArray:()=>[121,25]};}
          project(){return {x:-100,y:-100};} getZoom(){return 5;}
        },
        LngLatBounds:class {extend(){}},
        Marker:class {
          constructor({element}){this.element=element;}
          getElement(){return this.element;} addTo(){} remove(){} setLngLat(){return this;}
        }
      };
    },start);
    let late=0,offset=0;
    await page.route('**/*',r=>{
      const {hostname,pathname}=new URL(r.request().url());
      if(hostname==='rail-api.sectools.tw') {
        calls.push(pathname);
        if(pathname.endsWith('/TrainLiveBoard'))return r.fulfill({json:{
          UpdateTime:new Date(start+offset).toISOString(),
          TrainLiveBoards:[{TrainNo:'800',DelayTime:5},{TrainNo:'102',DelayTime:late}]
        }});
        return r.fulfill({json:[]});
      }
      if(hostname!=='site.test')return r.abort();
      if(pathname==='/live/timetable.json')return r.fulfill({json:schedule});
      const path=join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'');
      return existsSync(path)?r.fulfill({path}):r.abort();
    });
    for(const [lang,width,height] of [['',390,844],['/en',320,568],['/ja',1260,740]]){
      const url='https://site.test'+lang+'/live/';
      await page.setViewportSize({width,height});
      offset=late=0;calls.length=0;
      await page.goto(url+'?from=桃園&to=台北');
      await expect('smartFirst','0607');
      await $('smartTitle').click();
      await $('walk-thsr').selectOption('15');
      await expect('smartFirst','102');
      await expect('smartWhy','8');
      await fits('smartTrip');
      await shot('morning-'+width);
      await $('walk-tra').selectOption('15');
      await expect('smartFirst','103');
      await $('walk-tra').selectOption('5');
      await $('saveTrip').click();
      await page.locator('.tabs button[data-tab="info"]').click();
      await expect('commuteArrival','102');
      await $('commuteQuery').click();
      await expect('smartFirst','102');
      assert.deepEqual(calls,['/v3/Rail/TRA/TrainLiveBoard']);
      // Existing scheduled map update changes our recommendation without another search.
      offset=60000;late=12;
      await page.evaluate(delta=>{window.delta=delta;dispatchEvent(new Event('online'));},offset);
      await expect('smartFirst','101');
      const delay=page.locator('.triplist [data-no="102"] .journey-late');
      await delay.waitFor();
      assert.match(await delay.textContent(),/12/);
      assert.equal(calls.filter(p=>p.endsWith('/TrainLiveBoard')).length,2);
      await page.locator('.tabs button[data-tab="info"]').click();
      await page.evaluate(()=>window.delta=8.5*3600000);
      await expect('commuteArrival','104');
      await fits('commuteHome');
      await $('commuteFlip').click();
      await expect('commuteArrival','6');
      await page.evaluate(()=>localStorage.clear());

      offset=late=0;
      await page.goto(url+'?utm_source=test#tra-800');
      await $('follow').waitFor();
      if(width<760){
        assert.ok(await $('pickupQuick').isVisible(),'show pickup with the first service card');
        await fits('follow');
        await $('pickupQuick').click();
        await expect('pickupETA','07:38');
        if(!lang)await expect('pickupETA','約 8 分鐘後');
        await $('pickupClose').click();
        await $('fDetails').click();
      }
      assert.equal(await $('pickupQuick').isVisible(),false);
      await $('pickup').waitFor();
      await $('pickup').click();
      await expect('pickupETA','07:38');
      await $('pickupStop').selectOption('1020');
      await expect('pickupETA','08:00');
      await $('pickupStop').selectOption('1080');
      await $('pickupShare').click();
      assert.equal(await page.evaluate(()=>window.scrollY),0);
      const link=await page.evaluate(()=>window.shared);
      assert.equal(link,url+'#pickup-'+date+'-tra-800-1080');
      await shot('follow-'+width);
      await $('fStops').locator('.connect-stop').first().click();
      await $('transferDest').selectOption('1000');
      await expect('transferAdvice','102');
      await expect('transferList','103');
      await fits('board');await shot('transfer-'+width);
      await $('connectionGap').selectOption('5');
      await expect('transferList','102');
      await $('connectionGap').selectOption('0');
      assert.equal(await $('smartTransfer').isVisible(),false);
      await $('connectionGap').selectOption('5');
      await $('transferList').locator('button').first().click();
      await expect('fTitle','102');
      assert.equal(await $('q').inputValue().then(s=>s.endsWith('102')),true);
      if(width<760)await $('fDetails').click();
      await $('pickup').waitFor();
      await $('pickup').click();
      await expect('pickupETA','08:12');
      assert.equal(await $('pickupStop').inputValue(),'1000');
      await $('pickupClose').click();
      await page.goto(link);
      await expect('pickupETA','07:38');
      await fits('pickupDialog');await shot('pickup-'+width);
      assert.equal(await $('pickupShare').isVisible(),false);
      await $('pickupTrack').click();
      await $('follow').waitFor();
      await page.evaluate(()=>window.delta=3600000);
      await page.waitForFunction(()=>document.getElementById('pickup').hidden);
      assert.equal(await $('pickupQuick').isVisible(),false);
      await page.goto(url+'#pickup-2000-01-01-tra-800-1080');
      await $('pickupDialog').waitFor();
      assert.equal(await $('pickupTrack').isVisible(),false);
      assert.equal(await $('pickupShare').isVisible(),false);
      await page.goto(url+'?t=07:30&x=0#tra-800');
      await $('follow').waitFor();
      assert.equal(await $('pickupQuick').isVisible(),false);
      if(width<760)await $('fDetails').click();
      assert.equal(await $('pickup').isVisible(),false);
      assert.deepEqual(errors,[]);
      console.log(width,lang||'zh','commute, transfers, pickup, replay passed');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
