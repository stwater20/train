// node tools/test_status_usage.cjs http://127.0.0.1:8239 [screenshot directory]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8239').origin;
const at=Date.parse('2026-12-22T13:00:00+08:00');
const today={points:0.08,calls:93,bytes:2700000,budget:0.1,bySource:{
  delay:{calls:92,bytes:2699999},fare:{calls:1,bytes:1},'<img>':{calls:1,bytes:1}}};
const usage={day:'2026-12-22',since:at-86400000,mode:'normal',cooldownUntil:0,
  today,month:{points:1.33,calls:1392,bytes:60000000,budget:2.4}};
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
      if(url.origin===origin)return route.continue();
      if(url.origin!=='https://rail-api.sectools.tw')return route.abort();
      requests.push(url.pathname);
      if(url.pathname==='/status')return route.fulfill({json:data});
      if(url.pathname==='/status/tra')return route.fulfill({json:{at,state:'limit',retryAfter:300}});
      return route.fulfill({status:429,json:{retryAfter:301}});
    });
    const budget=p.locator('#tdx-budget');
    const go=async prefix=>{
      const url=origin+prefix+'/status/#services';
      if(p.url()===url)await p.reload();else await p.goto(url);
      await p.locator('#components article').first().waitFor();
    };
    for(const [prefix,label,source] of [['','用量偏高','臺鐵車次動態'],['/en','High usage','TRA train reports'],['/ja','使用量が多く','台鉄の列車動態']]){
      await go(prefix);
      assert.ok((await budget.innerText()).includes(label));
      assert.match(await budget.innerText(),/80%/);
      await budget.locator('summary').click();
      assert.ok((await budget.innerText()).includes(source));
      assert.equal(await budget.locator('img').count(),0);
      for(const width of [320,390,768,1280]) {
        await p.setViewportSize({width,height:900});
        await p.emulateMedia({colorScheme:width===390?'dark':'light'});
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),prefix+' overflow '+width);
        if(process.argv[3])await budget.screenshot({path:process.argv[3]+'/budget-'+(prefix.slice(1)||'zh')+'-'+width+'.png'});
      }
    }
    assert.deepEqual(requests,['/status','/status','/status'],'expanding the breakdown must not make any requests');
    usage.mode='saving';
    usage.cooldownUntil=at+90000;
    await go('');
    const check=id=>p.locator('#components button[data-id="'+id+'"]');
    assert.ok(await check('tra').isDisabled());
    assert.match(await budget.innerText(),/暫停更新/);
    await p.clock.fastForward(91000);
    assert.match(await budget.innerText(),/省流模式/);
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
      assert.equal(await budget.count(),0);
    }
    assert.deepEqual(errors,[]);
    console.log('Status budget, warning, three languages, responsive layout, expiry and retry windows OK');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
