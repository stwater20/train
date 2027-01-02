// node tools/test_status_freshness.cjs [screenshots directory] — local pages, simulated clock, no network.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const at=Date.parse('2027-01-02T10:08:00+08:00'),min=60000;
const row=(values={})=>({now:{state:'ok',at,...values},days:{}});

async function check(browser,lang,pending,normal,checkNow) {
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block',timezoneId:'UTC'});
  context.setDefaultTimeout(5000);
  const page=await context.newPage();
  await page.clock.install({time:at-min});
  await page.clock.pauseAt(at);
  const calls=[],errors=[];
  const rows={
    site:row(),tra:row({normal:true,at:at-60*min+1000}),thsr:{days:{}},trtc:row({state:'limit'}),
    delay:row({timeAt:at,total:161,late:14,major:2,top:[]}),
    arrivals:row({timeAt:at,total:25,counts:{R:14,BL:11}})
  };
  let offline=false,release,traAt=at+1001;
  const traReady=new Promise(resolve=>{release=resolve});
  context.on('weberror',e=>errors.push(e.error().message));
  await context.route('**/*',r=>{
    const {hostname,pathname}=new URL(r.request().url());
    if(hostname==='site.test')return r.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
    if(hostname!=='rail-api.sectools.tw')return r.abort();
    calls.push(pathname);
    if(pathname==='/status')return offline?r.abort():r.fulfill({json:{at,rows}});
    if(pathname==='/status/tra')return traReady.then(()=>r.fulfill({json:{state:'ok',at:traAt,normal:true}}));
    if(pathname==='/status/thsr')return r.fulfill({status:429,json:{retryAfter:90}});
    return r.abort();
  });
  const el=s=>page.locator(s), reason=id=>el('#op-'+id+' summary .notice-reason');
  const direct=(id,tab=page)=>tab.locator('#operators button.notice-check[data-id="'+id+'"]');
  const localized=async()=>{
    const copy=await el('#rail').innerText();
    if(lang==='en')assert.doesNotMatch(copy,/\p{Script=Han}/u);
    if(lang==='ja')assert.doesNotMatch(copy,/待確認|公告|查最新|分鐘|資料時間|臺鐵|無法|流量受限/);
  };
  await page.goto('https://site.test'+(lang==='zh'?'':'/'+lang)+'/status/');
  await el('#op-tra .tag').filter({hasText:normal}).waitFor();
  assert.equal(await reason('tra').count(),0);
  assert.equal(await direct('tra').count(),0);
  const guide=el('#rail #updateGuide');
  assert.ok(await guide.isVisible());
  const copy=await guide.innerText();
  assert.match(copy,/5.*5.*3.*60/s,'summary, delay, arrival and notice windows');
  for(const word of [pending,checkNow])assert.ok(copy.includes(word),copy);
  await page.clock.runFor(1001);
  await reason('tra').waitFor();
  assert.equal(await el('#op-tra .tag').innerText(),pending);
  assert.match(await el('#op-tra summary').innerText(),/161[\s\S]*14/);
  const reasons=await Promise.all(['tra','thsr','trtc'].map(id=>reason(id).innerText()));
  assert.match(reasons[0],/1 ?(?:小時|h|時間)/);
  assert.match(reasons[1],/尚無|not been checked|履歴/);
  assert.match(reasons[2],/受限|rate limit|制限/);
  await localized();
  for(const width of [320,1280,390]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      [...document.querySelectorAll('#operators summary,.notice-check,#updateGuide')].every(e=>e.scrollWidth<=e.clientWidth+1)),lang+' overflow '+width);
    for(const id of ['tra','thsr','trtc'])assert.ok(await direct(id).isVisible(),lang+' missing '+id+' button at '+width);
    assert.equal((await direct('tra').innerText()).trim(),checkNow);
    await direct('tra').tap({trial:true});
    if(process.argv[2]){
      await el('#rail').evaluate(e=>window.scrollBy({top:e.getBoundingClientRect().top,behavior:'instant'}));
      await el('#rail').screenshot({path:join(process.argv[2],lang+'-'+width+'.png')});
    }
  }
  assert.deepEqual(calls,['/status']);
  // Hold the response until a second touch lands. Neither tap should toggle the row.
  await direct('tra').tap();
  assert.ok(await direct('tra').isDisabled());
  const box=await direct('tra').boundingBox();
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  assert.equal(await el('#operators details[open]').count(),0);
  release();
  await el('#op-tra:not([open]) .tag').filter({hasText:normal}).waitFor();
  assert.equal(await reason('tra').count(),0);
  assert.equal(await direct('tra').count(),0);
  assert.deepEqual(calls,['/status','/status/tra']);
  assert.match(await el('#op-tra summary').innerText(),/161[\s\S]*14/);
  assert.match(await el('#op-trtc summary').innerText(),/25/);

  // A server retry interval longer than the usual minute is visible in Taiwan time.
  await direct('thsr').tap();
  await el('#operators').getByText(/10:09:31/).filter({visible:true}).first().waitFor();
  assert.equal(await el('#operators details[open]').count(),0);
  await localized();
  // Tabs share a browser clock and per-operator cooldowns, not notice results.
  const tab=await context.newPage(),thsr=direct('thsr',tab),trtc=direct('trtc',tab);
  await tab.goto(page.url());
  await thsr.filter({hasText:'10:09:31'}).waitFor();
  assert.ok(await thsr.isDisabled());
  assert.ok(await trtc.isEnabled());
  assert.ok(await direct('tra',tab).isVisible(),'new tab reads its own summary');
  rows.trtc.now.retryUntil=at+46001;
  await tab.reload();
  await thsr.filter({hasText:'10:09:31'}).waitFor();
  assert.ok(await thsr.isDisabled());
  await trtc.filter({hasText:'10:08:46'}).waitFor();
  await page.clock.fastForward(44999);
  assert.ok(await trtc.isDisabled());
  await page.clock.fastForward(2);
  assert.ok(await trtc.isEnabled());
  assert.ok(await thsr.isDisabled());
  await tab.close();
  await page.clock.fastForward(44998);
  assert.ok(await direct('thsr').isDisabled());
  await page.clock.fastForward(2);
  assert.ok(await direct('thsr').isEnabled());
  assert.equal((await direct('thsr').innerText()).trim(),checkNow);
  assert.deepEqual(calls,['/status','/status/tra','/status/thsr','/status','/status']);

  // The original expanded view still supports manual checks after the cooldown.
  await el('#op-tra summary').tap();
  traAt=await page.evaluate(()=>Date.now());
  await el('#op-tra .inspect button[data-id="tra"]').tap();
  await el('#op-tra[open] .inspect .retry').waitFor();
  assert.equal(await el('#op-tra .tag').innerText(),normal);
  await page.clock.fastForward(90000);
  assert.doesNotMatch(await el('#op-trtc summary').innerText(),/25/);
  assert.match(await el('#op-tra summary').innerText(),/161/);
  rows.thsr=row({state:'down'});
  await page.clock.fastForward(2*min);
  await reason('thsr').filter({hasText:/讀不到|retrieve|取得できません/}).waitFor();
  assert.doesNotMatch(await el('#op-tra summary').innerText(),/161/);
  assert.ok(await el('#op-tra[open]').isVisible());
  await localized();
  offline=true;
  await page.reload();
  await el('#warning').waitFor();
  assert.match(await reason('thsr').innerText(),/連不上|Cannot reach|接続できません/);
  await localized();
  assert.deepEqual(calls,['/status','/status/tra','/status/thsr','/status','/status','/status/tra','/status','/status']);
  assert.deepEqual(errors,[]);
  await context.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    await check(browser,'zh','待確認','營運正常','立即查公告');
    await check(browser,'en','Unconfirmed','Normal service','Check now');
    await check(browser,'ja','確認中','平常運転','今すぐ確認');
    console.log('Status freshness, direct and expanded checks, duplicate taps, cross-tab and server retry timing, offline and three-language layouts OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
