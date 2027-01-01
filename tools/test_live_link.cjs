// NODE_PATH=/tmp/train-delay-qa/node_modules node tools/test_live_link.cjs [origin] [--offline]
'use strict';
const {chromium}=require('playwright');
const {followMore}=require('./live_test_controls.cjs');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const east=require('../live/net.json').st.tra;
assert.deepEqual(['7000','6250','6240','6230','6220','6210','6200'].map(id=>east[id][0]),
  ['花蓮','吉安','志學','平和','壽豐','豐田','林榮新光']);
const day={
  tra:[['4321','6','區間',0,'花蓮','吉安',[['7000','09:56','09:56'],['6250','10:04','10:04']]],
    ['4323','6','區間',0,'壽豐','豐田',[['6220','09:56','09:56'],['6210','10:04','10:04']]],
    ['4324','6','區間',1,'豐田','壽豐',[['6210','09:56','09:56'],['6220','10:04','10:04']]],
    ['4325','6','區間',0,'豐田','林榮新光',[['6210','09:56','09:56'],['6200','10:04','10:04']]],
    ['4327','3','自強',0,'壽豐','林榮新光',[['6220','09:59','09:59'],['6200','10:12','10:12']]]],
  thsr:[['0811','0','',0,'板橋','左營',[['1010','09:30','09:30'],['1070','10:30','10:30']]],
    ['0812','0','',1,'台北','南港',[['1000','09:55','09:55'],['0990','10:05','10:05']]]]
};
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844},serviceWorkers:'block'});
    const errors=[],weather=[];
    page.setDefaultTimeout(22000);
    page.on('pageerror',error=>{console.error(error.message);errors.push(error.message);});
    const {offline,setupOffline}=require('./live_test_fixtures.cjs');
    if(offline)await setupOffline(page,{initialize:false});
    await page.addInitScript(day=>{
      sessionStorage.setItem('live-opening-seen','1');
      for(const [sys,rows] of Object.entries(day)){
        localStorage.setItem('live-day-'+sys,JSON.stringify({date:new Date(Date.now()+28800000).toISOString().slice(0,10),saved:Date.now(),rows}));
      }
    },day);
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url.startsWith('https://api.met.no/')){
        weather.push(url);
        if(weather.length>1)return r.abort();
        return r.fulfill({json:{properties:{timeseries:[{time:new Date().toISOString(),data:{next_1_hours:{details:{precipitation_amount:2}}}}]}}});
      }
      if(offline)return r.fallback();
      if(url.startsWith(base+'/')||url.includes('three@')||url.includes('maplibre-gl@')||url.startsWith('https://tiles.openfreemap.org/'))return r.continue();
      return r.abort();
    });
    const visit=url=>page.goto(base+url,{waitUntil:'domcontentloaded'});
    await visit('/live/?t=10:00#thsr-0811');
    await followMore(page);
    await page.locator('#mapSimModes a').first().waitFor().catch(async e=>{
      console.log(await page.evaluate(()=>['sThsr','fTitle','mapSimInfo','loading','note'].map(id=>[id,document.getElementById(id).hidden,document.getElementById(id).textContent])));
      throw e;
    });
    const href=mode=>page.locator('#mapSimModes [data-mode='+mode+']').getAttribute('href');
    const film=await href('film');
    const link=new URL(film,base);
    assert.equal(link.pathname,'/thsr/');
    assert.equal(link.searchParams.get('run'),'0811');
    assert.notEqual(link.searchParams.get('from'),'1010','express train should already be past the first leg');
    assert.equal(link.searchParams.get('live'),'film');
    assert.ok(await page.locator('#mapSimModes').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    await page.evaluate(()=>location.hash='thsr-0812');
    await page.waitForFunction(()=>document.querySelector('#mapSimModes').hidden);
    assert.match(await page.innerText('#mapSimInfo'),/南下/);
    await page.evaluate(()=>location.hash='tra-4321');
    await page.waitForFunction(()=>!document.querySelector('#mapSimModes').hidden);
    const drive=await href('drive');
    assert.match(drive,/hualien\/\?src=tra/);
    assert.ok(!new URL(drive,base).searchParams.has('extended'));
    const choose=async no=>{
      await page.evaluate(no=>location.hash='tra-'+no,no);
      await page.waitForFunction(no=>document.querySelector('#fTitle').textContent.includes(no),no);
    };
    await choose('4324');
    assert.match(await page.innerText('#mapSimInfo'),/南下/);
    await choose('4325');
    assert.ok(await page.isHidden('#mapSimModes'));
    await choose('4327');
    assert.match(await page.innerText('#mapSimInfo'),/壽豐 → 豐田/);
    await choose('4323');
    for(const mode of ['drive','ride','film']){
      const q=new URL(await href(mode),base).searchParams;
      assert.deepEqual(['from','to','extended','live'].map(k=>q.get(k)),['6220','6210','1',mode]);
    }
    const extended=await href('drive');
    console.log('Map linked local, express and extended legs, excluding unsupported directions and sections');
    const play=async(url,mode,forecast=false)=>{
      await visit(url);
      await page.waitForSelector('#liveStart');
      assert.ok(await page.locator('#liveBoarding').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
      await page.evaluate(()=>{voiceOn=sfxOn=false;});
      if(forecast)await page.check('#liveForecast');
      await page.click('#liveStart');
      await page.waitForFunction(()=>S.liveTrip&&R3);
      const state=await page.evaluate(()=>{
        S.paused=true;
        const a=STATIONS[S.next-1],b=STATIONS[S.next];
        return {mode:S.liveTrip.mode,at:S.liveTrip.at,clock:(S.t+BASE_CLOCK)%86400,
          part:(S.pos-a.pos)/(b.pos-a.pos),target:S.liveTrip.part,passenger:!!S.passenger,
          live:S.liveLink,tour:S.tour,film:!!S.film,env:ENV.key};
      });
      assert.ok(state.live);
      assert.equal(state.mode,mode);
      assert.equal(state.tour,mode!=='drive');
      assert.equal(state.film,mode==='film');
      assert.equal(state.passenger,mode==='ride');
      assert.ok(Math.abs(state.clock-state.at)<5);
      assert.ok(Math.abs(state.part-state.target)<.04);
      if(forecast)assert.equal(state.env,'rain');
      await page.evaluate(()=>{S.paused=false;endGame();});
      assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/^cab(XP|Runs|Ach|Best|Stamps|Tours|Duties)/.test(k))),[]);
      console.log('Simulator',mode,state);
    };
    await play(drive,'drive');
    assert.equal(await page.evaluate(link=>liveSnapshot(new URL(link,location.origin).search),extended),null);
    await play(extended,'drive');
    assert.deepEqual(await page.evaluate(()=>[ROUTE.extended,S.next,STATIONS[S.next].name]),[true,5,'豐田']);
    assert.equal(await page.evaluate(()=>liveSnapshot(location.search.replace('&extended=1',''))),null);
    assert.equal(await page.evaluate(()=>liveSnapshot(location.search+'&extended=1')),null);
    assert.equal(await page.evaluate(()=>liveSnapshot(location.search.replace('extended=1','extended=0'))),null);
    await play('/en'+film,'film');
    assert.equal(weather.length,0);
    const ride='/ja/metro/drive/?src=trtc&line=r&run=R&start=R15&end=R03&from=R15&to=R14&part=221&at=48100&live=ride&replay=0';
    await play(ride,'ride',true);
    assert.equal(await page.evaluate(()=>liveSnapshot(location.search.replace('to=R14','to=R16'))),null);
    assert.equal(await page.evaluate(()=>liveSnapshot(location.search+'&part=888')),null);
    assert.equal(await page.evaluate(()=>liveSnapshot(location.search.replace('at=48100','at=86400'))),null);
    assert.equal(await page.evaluate(()=>liveSnapshot(location.search.replace('run=R','run=%3Cscript%3E'))),null);
    await page.evaluate(()=>liveRain(liveSnapshot(location.search)));
    assert.equal(weather.length,1);
    assert.match(weather[0],/lat=25\.04&lon=121\.52$/);
    assert.deepEqual(await page.evaluate(async()=>{
      localStorage.removeItem('railRain:25.04,121.52');
      const trip=liveSnapshot(location.search);
      return [await liveRain(trip),await liveRain(trip)];
    }),[null,null]);
    assert.equal(weather.length,2,'network failures should also be cached');
    assert.deepEqual(errors,[]);
    console.log('Live links, simulated clock, career isolation and opt-in regional forecast OK');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
