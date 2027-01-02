// node tools/test_status_freshness.cjs [screenshots directory] — local pages, simulated clock, no network.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const at=Date.parse('2027-01-02T10:08:00+08:00'),min=60000;
const row=(values={})=>({now:{state:'ok',at,...values},days:{}});

async function check(browser,lang,pending,normal,refresh) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  await page.clock.install({time:at-min});
  await page.clock.pauseAt(at);
  const calls=[],errors=[];
  const rows={
    site:row(),tra:row({normal:true,at:at-60*min+1000}),thsr:{days:{}},trtc:row({state:'limit'}),
    delay:row({timeAt:at,total:161,late:14,major:2,top:[]}),
    arrivals:row({timeAt:at,total:25,counts:{R:14,BL:11}})
  };
  let offline=false;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const {hostname,pathname}=new URL(r.request().url());
    if(hostname==='site.test')return r.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
    if(hostname!=='rail-api.sectools.tw')return r.abort();
    calls.push(pathname);
    if(pathname==='/status')return offline?r.abort():r.fulfill({json:{at,rows}});
    if(pathname==='/status/tra')return r.fulfill({json:{state:'ok',at:at+1001,normal:true}});
    return r.abort();
  });
  const el=s=>page.locator(s), reason=id=>el('#op-'+id+' summary .notice-reason');
  const localized=async()=>{
    const copy=await el('#rail').innerText();
    if(lang==='en')assert.doesNotMatch(copy,/\p{Script=Han}/u);
    if(lang==='ja')assert.doesNotMatch(copy,/待確認|公告|查最新|分鐘|資料時間|臺鐵|無法|流量受限/);
  };
  await page.goto('https://site.test'+(lang==='zh'?'':'/'+lang)+'/status/');
  await el('#op-tra .tag').filter({hasText:normal}).waitFor();
  assert.equal(await reason('tra').count(),0);
  const guide=el('#rail #updateGuide');
  assert.ok(await guide.isVisible());
  const copy=await guide.innerText();
  assert.match(copy,/5.*5.*3.*60/s,'summary, delay, arrival and notice windows');
  for(const word of [pending,refresh])assert.ok(copy.includes(word),copy);
  await page.clock.runFor(1001);
  await reason('tra').waitFor();
  assert.equal(await el('#op-tra .tag').innerText(),pending);
  assert.match(await el('#op-tra summary').innerText(),/161[\s\S]*14/);
  const reasons=await Promise.all(['tra','thsr','trtc'].map(id=>reason(id).innerText()));
  assert.match(reasons[0],/1 ?(?:小時|h|時間)/);
  assert.match(reasons[1],/尚無|not been checked|履歴/);
  assert.match(reasons[2],/受限|rate limit|制限/);
  await localized();
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      [...document.querySelectorAll('#operators summary,#updateGuide')].every(e=>e.scrollWidth<=e.clientWidth+1)),lang+' overflow '+width);
    if(process.argv[2]){
      await el('#rail').evaluate(e=>window.scrollBy({top:e.getBoundingClientRect().top,behavior:'instant'}));
      await el('#rail').screenshot({path:join(process.argv[2],lang+'-'+width+'.png')});
    }
  }
  await el('#op-tra summary').click();
  assert.deepEqual(calls,['/status']);
  await el('#op-tra button[data-id="tra"]').click();
  await el('#op-tra[open] .tag').filter({hasText:normal}).waitFor();
  assert.equal(await reason('tra').count(),0);
  assert.match(await el('#op-trtc summary').innerText(),/25/);
  await page.clock.fastForward(3*min);
  assert.doesNotMatch(await el('#op-trtc summary').innerText(),/25/);
  assert.match(await el('#op-tra summary').innerText(),/161/);
  rows.thsr=row({state:'down'});
  await page.clock.fastForward(2*min);
  await reason('thsr').filter({hasNotText:reasons[1]}).waitFor();
  assert.match(await reason('thsr').innerText(),/讀不到|retrieve|取得できません/);
  assert.doesNotMatch(await el('#op-tra summary').innerText(),/161/);
  assert.ok(await el('#op-tra[open]').isVisible());
  await localized();
  offline=true;
  await page.reload();
  await el('#warning').waitFor();
  assert.match(await reason('thsr').innerText(),/連不上|Cannot reach|接続できません/);
  await localized();
  assert.deepEqual(calls,['/status','/status/tra','/status','/status']);
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    await check(browser,'zh','待確認','營運正常','查最新');
    await check(browser,'en','Unconfirmed','Normal service','Refresh');
    await check(browser,'ja','確認中','平常運転','最新情報');
    console.log('Status freshness, reasons, manual refresh, offline and three-language layouts OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
