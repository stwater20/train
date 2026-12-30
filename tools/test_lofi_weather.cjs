// node tools/test_lofi_weather.cjs
// Standalone, local document. Mock fetch in-page and block all other requests.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const script=readFileSync(__dirname+'/../js/lofi-weather.js','utf8');
const origin='https://lofi.test/';
const html='<!doctype html><span id="temp">—</span><script type="module">import {weather} from "/weather.js";window.select=weather(document.querySelector("#temp"),location.search.slice(1))</script>';
const hour=3600000;
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const errors=[];
    const p=await browser.newPage({timezoneId:'America/Los_Angeles',serviceWorkers:'block'});
    p.setDefaultTimeout(3500);
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>{
      const u=new URL(r.request().url());
      if (u.origin+'/'===origin && u.pathname==='/') return r.fulfill({contentType:'text/html',body:html});
      if (u.href===origin+'weather.js') return r.fulfill({contentType:'text/javascript',body:script});
      errors.push(u.href);
      return r.abort();
    });
    await p.addInitScript(()=>{
      window.now=Date.parse('2026-12-27T15:15:00Z');
      Date.now=()=>window.now;
      window.online=true;
      window.hidden=false;
      window.mode='good';
      window.calls=[];
      Object.defineProperty(document,'hidden',{get:()=>window.hidden});
      Object.defineProperty(navigator,'onLine',{get:()=>window.online});
      Object.defineProperty(navigator,'geolocation',{get:()=>{throw Error('Device location requested');}});
      window.fetch=async(url,init)=>{
        calls.push([url,init.credentials,init.referrerPolicy,init.redirect]);
        const start=Math.floor(Date.now()/3600000)*3600000;
        const data=(value,offset=0)=>new Response(JSON.stringify({properties:{
          meta:{units:{air_temperature:'celsius'},updated_at:new Date(start-8*60000).toISOString()},
          timeseries:[0,1].map(i=>({
            time:new Date(start+(offset+i)*3600000).toISOString(),
            data:{instant:{details:{air_temperature:value===null?null:value+i}}}
          }))
        }}));
        switch(mode){
          case 'hold':return new Promise(resolve=>{window.finish=()=>resolve(data(-2.7));});
          case 'timeout':return new Promise((_,reject)=>{
            init.signal.addEventListener('abort',()=>reject(init.signal.reason));
          });
          case 'throttle':return new Response('',{status:429,headers:{'Retry-After':'1800'}});
          case 'outage':return new Response('',{status:503,headers:{'Retry-After':new Date(start+3600000).toUTCString()}});
          case 'empty':return data(null);
          case 'old':return data(12,-4);
          case 'fail':throw Error('Connection reset');
          case 'zero':return data(0);
          default:return data(22.6);
        }
      };
    });
    const pick=(key,mode='good')=>p.evaluate(([k,m])=>{window.mode=m;select(k);},[key,mode]);
    const count=()=>p.evaluate(()=>calls.length);
    const label=()=>p.locator('#temp').getAttribute('aria-label');
    const wait=value=>p.waitForFunction(v=>document.querySelector('#temp').textContent===v,value);
    const go=lang=>p.goto(origin+'?'+lang);
    const elapsed=ms=>p.evaluate(ms=>{window.now+=ms;window.dispatchEvent(new Event('pageshow'));},ms);
    const online=flag=>p.evaluate(v=>{window.online=v;window.dispatchEvent(new Event(v?'online':'offline'));},flag);
    const hide=flag=>p.evaluate(v=>{window.hidden=v;document.dispatchEvent(new Event('visibilitychange'));},flag);
    await go('zh');
    await p.waitForTimeout(300);
    assert.equal(await count(),0);
    await pick('__proto__');
    await pick('taipei&lon=0');
    await pick(null);
    await hide(true);
    await pick('hualien');
    await p.waitForTimeout(360);
    assert.equal(await count(),0);
    await hide(false);
    await pick('kaohsiung');
    await pick('kamakura','hold');
    await p.waitForFunction(()=>!!window.finish);
    await pick('kamakura','hold');
    await p.waitForTimeout(350);
    assert.equal(await count(),1);
    await pick('taipei');
    await wait('23°C');
    await p.evaluate(()=>finish());
    await p.waitForTimeout(40);
    await wait('23°C');
    assert.match(await label(),/臺北站.*12\/27 23:00 UTC\+8.*23°C.*12\/27 22:52/);
    assert.equal(await label(),await p.locator('#temp').getAttribute('title'));
    const api='https://api.met.no/weatherapi/locationforecast/2.0/compact?';
    assert.deepEqual(await p.evaluate(()=>calls),['lat=35.319&lon=139.550','lat=25.048&lon=121.517']
      .map(coords=>[api+coords,'omit','origin','error']));
    await go('ja');
    await pick('kamakura');
    await wait('-3°C');
    assert.match(await label(),/鎌倉駅.*12\/28 00:00 UTC\+9/);
    await pick('taipei');
    await wait('23°C');
    await elapsed(hour*.75);
    await wait('24°C');
    assert.equal(await count(),0,'Reload and hour rollover should use cached rows');
    await online(false);
    assert.match(await label(),/オフライン/);
    await elapsed(hour*.25);
    await wait('—');
    await pick('tokyo');
    await p.waitForTimeout(320);
    assert.equal(await count(),0);
    await online(true);
    await wait('23°C');
    assert.match(await label(),/東京駅.*12\/28 01:00/);
    assert.equal(await count(),1);
    await hide(true);
    await elapsed(hour);
    await p.waitForTimeout(300);
    assert.equal(await count(),1);
    await hide(false);
    await wait('23°C');
    assert.equal(await count(),2,'Visible page should resume after expiry');

    await p.evaluate(()=>localStorage.clear());
    await go('en');
    await pick('hualien','throttle');
    await wait('—');
    assert.match(await label(),/Hualien Station.*Unavailable.*23:45/);
    await p.reload();
    await pick('tokyo');
    await wait('—');
    await elapsed(29*60000);
    await p.waitForTimeout(350);
    assert.equal(await count(),0,'Server cooldown applies to every station and survives reload');
    await elapsed(60000);
    await wait('23°C');
    await pick('kaohsiung','outage');
    await wait('—');
    assert.match(await label(),/Kaohsiung Station.*12\/28 00:00/);
    await pick('tokyo');
    await wait('23°C');
    await pick('taipei');
    await wait('—');
    assert.equal(await count(),2);
    await elapsed(15*60000);
    await wait('23°C');
    for(const [city,mode] of [['hualien','old'],['kamakura','empty'],['kaohsiung','fail']]){
      await pick(city,mode);
      await wait('—');
      assert.match(await label(),/Unavailable/);
      const before=await count();
      await pick(city);
      await p.waitForTimeout(310);
      assert.equal(await count(),before,'Failed requests must be throttled');
    }
    await p.evaluate(()=>window.mode='zero');
    await elapsed(60000);
    await wait('0°C');
    // Even without persistent storage the active page should reuse its rows.
    await p.evaluate(()=>localStorage.clear());
    await go('zh');
    await p.evaluate(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled');}});
      window.now=Date.parse('2026-12-27T15:59:59.500Z');
    });
    await pick('hualien');
    await wait('23°C');
    await p.evaluate(()=>window.now+=500);
    await wait('24°C'); // No input or visibility event to trigger the refresh.
    await pick('hualien');
    await wait('24°C');
    assert.equal(await count(),1);
    await pick('kaohsiung','timeout');
    await p.waitForFunction(()=>document.querySelector('#temp').textContent==='—',null,{timeout:9000});
    assert.match(await label(),/高雄站.*暫無資料/);
    assert.deepEqual(errors,[]);
    console.log('Hourly station forecasts: languages, time zones, cache, reconnect, late responses, throttling and privacy OK.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
