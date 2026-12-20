// node tools/test_live_location.cjs [base URL] [screenshots directory/]
// Synthetic position only. Reuse the offline rail schedule so this test spends no TDX quota.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const schedule = require('../live/timetable.json');
(async()=>{
  const base = process.argv[2] || 'http://127.0.0.1:8128';
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const point = {latitude:25.04753,longitude:121.51718,accuracy:16};
  const ctx = await browser.newContext({locale:'zh-TW',hasTouch:true,viewport:{width:390,height:844},
    colorScheme:'light', geolocation:point});
  const page = await ctx.newPage(), errors=[], requests=[];
  page.setDefaultTimeout(12500);
  const el = s=>page.locator(s), tap = s=>el(s).tap(), wait=t=>page.waitForTimeout(t);
  const snap = async name=>{if(process.argv[3]) await page.screenshot({path:process.argv[3]+name+'.jpg',quality:93});};
  page.on('pageerror',e=>{console.error(e.message); errors.push(e.message)});
  page.on('request',r=>{requests.push(r.url()+' '+(r.postData()||''))});
  await page.addInitScript(({data,point})=>{
    sessionStorage.setItem('live-opening-seen','1');
    const date=new Date(Date.now()+28800000).toISOString().slice(0,10);
    for(const key of ['tra','thsr']) localStorage.setItem('live-day-'+key,JSON.stringify({date,saved:Date.now(),rows:data[key]}));
    window.geoCalls=0;
    const find=navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
    navigator.geolocation.getCurrentPosition=(ok,no,opts)=>{
      window.geoCalls++;
      find(p=>{
        if (p.coords.latitude!==point.latitude || p.coords.longitude!==point.longitude)
          return no({code:'unexpected mock location'});
        ok(p);
      },no,opts);
    };
  },{data:schedule,point});
  await page.route('https://rail-api.sectools.tw/**',r=>r.fulfill({json:r.request().url().includes('TrainLiveBoard')?{TrainLiveBoards:[]}:[]}));
  const checkControls=async()=>{
    const targets=['#locate','#layerBtn','#filmStart'];
    for (const s of targets) {
      await el(s).tap({trial:true});
      assert.ok(await el(s).evaluate(b=>{
        const r=b.getBoundingClientRect();
        return r.left>=0 && r.right<=innerWidth && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }),s+' obstructed at '+page.viewportSize().width);
    }
  };
  try{
    await page.goto(base+'/live/',{waitUntil:'domcontentloaded'});
    await el('#locate:enabled').waitFor();
    await checkControls();
    await snap('welcome');
    assert.equal(await page.evaluate(()=>window.geoCalls),0);
    assert.equal(await page.evaluate(()=>document.featurePolicy.allowsFeature('geolocation')),true,'Geolocation blocked by Permissions-Policy');
    await ctx.setGeolocation(point);
    await ctx.grantPermissions(['geolocation'],{origin:new URL(base).origin});
    await tap('#locate');
    await el('#nearList button.tra').waitFor();
    assert.equal(await page.evaluate(()=>window.geoCalls),1);
    assert.equal(await el('#nearList button').count(),3);
    assert.match(await el('#nearList .tra').innerText(),/臺北/);
    assert.doesNotMatch(await el('#nearList').innerText(),/環島/);
    assert.match(await el('#nearList .thsr').innerText(),/台北/);
    assert.match(await el('#nearList .trtc').innerText(),/台北車站/);
    assert.match(await el('#nearStatus').innerText(),/25.04753.*121.51718.*16 公尺/);
    await wait(1600);
    await snap('located');
    const pin=await el('.location-dot').boundingBox();
    assert.ok(pin.y>=(await el('#side').boundingBox()).y+50 && pin.y+pin.height<(await el('#nearPanel').boundingBox()).y,JSON.stringify(pin));
    await tap('#nearList .tra');
    await el('#board').waitFor();
    assert.match(await el('#bTitle').innerText(),/臺鐵 臺北站/);
    assert.ok(await el('#nearPanel').isHidden());
    await tap('#bClose');
    await tap('#locate');
    await el('#nearList .thsr').waitFor();
    await tap('#nearList .thsr');
    assert.match(await el('#bTitle').innerText(),/高鐵 台北站/);
    await tap('#bClose');
    await tap('#locate');
    await tap('#nearList .trtc');
    await el('#nearPanel').waitFor({state:'hidden'});
    await tap('#filmStart');
    assert.ok(await el('.location-dot').isHidden());
    await tap('#filmExit');
    await tap('#locate');await tap('#nearClear');
    assert.equal(await el('.location-dot').count(),0);
    assert.ok(!page.url().includes('25.04753'));
    assert.ok(!requests.some(x=>/25\.04753|121\.51718|\/layers\/|GetBusData/.test(x)));
    assert.ok(!await page.evaluate(()=>Object.values(localStorage).concat(Object.values(sessionStorage)).some(x=>x.includes('25.04753'))));
    console.log('Nearby, boards and privacy OK');
    // 版面測試固定使用同一點，不依賴定位服務的第二次回應。
    await page.evaluate(coords=>{
      navigator.geolocation.getCurrentPosition=ok=>ok({coords});
    },point);
    for(const [width,height] of [[320,640],[724,832],[768,900],[1366,840],[844,390],[667,375]]){
      await page.setViewportSize({width,height});
      await wait(280);
      await checkControls();
      await tap('#locate');
      await el('#nearList button').first().waitFor();
      await wait(1030);
      await snap('located-'+width);
      assert.ok(await el('#nearPanel').evaluate(e=>e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().bottom<=innerHeight), 'panel overflow '+width);
      await tap('#nearClose');
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{
      navigator.geolocation.getCurrentPosition=(ok,no)=>{ window.resolveGPS=ok;window.rejectGPS=no };
    });
    await tap('#locate');
    assert.equal(await el('#locate').getAttribute('aria-busy'),'true');
    await tap('#nearClose');
    await page.evaluate(coords=>window.resolveGPS({coords}),point);
    assert.ok(await el('#nearPanel').isHidden());
    assert.equal(await el('.location-dot').count(),0);
    await tap('#locate');
    await page.evaluate(()=>window.rejectGPS({code:1}));
    assert.match(await el('#nearTitle').innerText(),/允許/);
    await snap('denied');
    await tap('#nearRefresh');
    await page.evaluate(()=>window.rejectGPS({code:3}));
    assert.match(await el('#nearStatus').innerText(),/逾時/);
    await tap('#nearRefresh');
    await page.evaluate(()=>window.resolveGPS({coords:{latitude:35.6,longitude:139.7}}));
    assert.match(await el('#nearStatus').innerText(),/50 公里/);
    assert.equal(await el('.location-dot').count(),1);
    await tap('#nearSearch');
    assert.ok(await el('#q').evaluate(e=>e===document.activeElement));
    await el('#matches').waitFor();
    assert.deepEqual(errors,[]);
    console.log('Viewport, cancellation, permission and manual search OK');
  }catch(e){await snap('geo-error');throw e}
  finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
