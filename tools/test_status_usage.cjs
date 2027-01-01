// node tools/test_status_usage.cjs http://127.0.0.1:8239 [screenshot directory]
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const origin=new URL(process.argv[2]||'https://site.test').origin;
const at=Date.parse('2026-12-22T13:00:00+08:00');
const today={points:0.08,calls:93,bytes:2700000,bySource:{
  delay:{calls:92,bytes:2699999},fare:{calls:1,bytes:1},'<img>':{calls:1,bytes:1}}};
const usage={day:'2026-12-22',since:at-86400000,mode:'normal',cooldownUntil:0,
  forecast:{asOf:at,perDay:1.33,projected:13.9,partial:true,budget:null,saving:false},
  today,month:{points:1.33,calls:1392,bytes:60000000}};
const data={at,rows:{site:{now:{state:'ok',at},days:{}}},usage};
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const p=await browser.newPage({viewport:{width:320,height:740}});
    p.setDefaultTimeout(5000);
    const errors=[],requests=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.clock.install({time:at});
    await p.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin===origin){
        if(process.argv[2])return route.continue();
        if(!/^\/(?:css|js|icons|status|en\/status|ja\/status)\//.test(url.pathname))return route.abort();
        return route.fulfill({path:join(__dirname,'..',url.pathname,url.pathname.endsWith('/')?'index.html':'')});
      }
      if(url.origin!=='https://rail-api.sectools.tw')return route.abort();
      requests.push(url.pathname);
      if(url.pathname==='/status')return route.fulfill({json:data});
      if(url.pathname==='/status/tra')return route.fulfill({json:{at,state:'limit',retryAfter:300}});
      return route.fulfill({status:429,json:{retryAfter:301}});
    });
    const panel=p.locator('#tdx-usage'), quota=p.locator('#quota');
    const go=async prefix=>{
      const url=origin+prefix+'/status/#services';
      if(p.url()===url)await p.reload();else await p.goto(url);
      await p.locator('#components article').first().waitFor();
    };
    for(const [prefix,label,source] of [['','今天\n0.08 點','臺鐵車次動態'],['/en','0.08 pts','TRA train reports'],['/ja','0.08 pt','台鉄の列車動態']]){
      await go(prefix);
      assert.ok((await panel.innerText()).includes(label));
      assert.ok(await quota.isHidden(),'no donation prompt while live data works');
      await panel.locator('summary').click();
      assert.ok((await panel.innerText()).includes(source));
      assert.match(await panel.locator('.usage-forecast').innerText(),/13\.9/);
      await panel.locator('#trial-budget').fill('2.66');
      assert.match(await panel.locator('#trial-date').innerText(),/2026-12-23/);
      await panel.locator('#trial-budget').fill('50');
      assert.doesNotMatch(await panel.locator('#trial-date').innerText(),/2026-12-23/);
      assert.equal(await panel.locator('img').count(),0);
      for(const width of [320,390,768,1280]) {
        await p.setViewportSize({width,height:900});
        await p.emulateMedia({colorScheme:width===390?'dark':'light'});
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),prefix+' overflow '+width);
        if(process.argv[3])await panel.screenshot({path:process.argv[3]+'/usage-'+(prefix.slice(1)||'zh')+'-'+width+'.png'});
      }
    }
    assert.deepEqual(requests,['/status','/status','/status'],'expanding the breakdown must not make any requests');
    usage.forecast={...usage.forecast,saving:true,budget:2.66,depletionDay:'2026-12-23'};
    await go('');
    assert.ok(await quota.isHidden());
    assert.match(await panel.innerText(),/節省用量/);
    await panel.locator('summary').click();
    assert.equal(await panel.locator('#trial-budget').count(),0);
    assert.match(await panel.innerText(),/優先保留臺鐵誤點/);
    assert.match(await panel.locator('#trial-date').innerText(),/2026-12-23/);
    delete usage.forecast; // A frontend deployment can precede its Worker.
    usage.mode='limited';
    usage.cooldownUntil=at+90000;
    for(const [prefix,label] of [['/en','query limit'],['/ja','利用上限'],['','查詢量已達上限']]){
      await go(prefix);
      assert.ok((await quota.innerText()).includes(label));
      assert.equal(await quota.locator('a').getAttribute('href'),'https://sectools.tw/support');
      for(const width of [320,1280]){
        await p.setViewportSize({width,height:900});
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),prefix+' quota overflow '+width);
        if(process.argv[3])await p.screenshot({path:process.argv[3]+'/quota-'+(prefix.slice(1)||'zh')+'-'+width+'.png'});
      }
    }
    const check=id=>p.locator('#components button[data-id="'+id+'"]');
    assert.ok(await check('tra').isDisabled());
    assert.match(await p.locator('[data-source="tra"] .retry').innerText(),/13:01:30/);
    assert.match(await panel.innerText(),/已達上限/);
    await p.clock.fastForward(91000);
    assert.match(await panel.innerText(),/正常/);
    assert.ok(await quota.isHidden(),'prompt clears once the cooldown ends');
    await check('tra').click();
    await check('delay').click();
    await check('delay').filter({hasText:'稍後再查'}).waitFor();
    await p.clock.fastForward(125000);
    assert.ok(await check('tra').isDisabled());
    assert.ok(await check('delay').isDisabled());
    await p.clock.fastForward(180000);
    assert.ok(await check('tra').isEnabled());
    assert.ok(await check('delay').isEnabled());
    for(const u of [undefined,{...usage,day:'2026-12-21'},{...usage,today:null}]) {
      data.usage=u;
      await go('');
      assert.equal(await panel.count(),0);
    }
    // A recent summary can contain older train reports. Never keep the top trains
    // on screen after those reports expire, or use another API call to clear them.
    for(const prefix of ['','/en','/ja']) {
      const current=await p.evaluate(()=>Date.now());
      data.at=current;
      data.rows.delay={now:{at:current,state:'ok',timeAt:current-297000,
        total:30,late:1,major:1,top:[{station:'臺北',no:'1234',min:12}]},days:{}};
      data.rows.tra={now:{at:current,state:'ok',normal:true},days:{}};
      await p.setViewportSize({width:320,height:850});
      await p.goto(origin+prefix+'/status/');
      await p.locator('#op-tra summary').click();
      await p.locator('#op-tra .late').waitFor();
      assert.ok(await p.locator('#op-tra time').isVisible());
      assert.equal(await p.locator('#op-tra .guide a').getAttribute('href'),prefix+'/delays/');
      const before=requests.length;
      await p.clock.fastForward(3500);
      assert.ok(await p.locator('#op-tra .late').isHidden());
      assert.ok(await p.locator('#op-tra .guide [href="https://www.railway.gov.tw/"]').isVisible());
      assert.equal(requests.length,before);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),prefix+' fallback overflow');
      if(process.argv[3])await p.screenshot({path:process.argv[3]+'/expired-'+(prefix.slice(1)||'zh')+'.jpg'});
    }
    assert.deepEqual(errors,[]);
    console.log('Status usage, forecast, calculator, limit notice, donation link, three languages, responsive layout, expiry and retry windows OK');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
