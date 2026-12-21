// Run with Playwright and an isolated Chrome profile against a local build.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=process.argv[2]||'http://127.0.0.1:8128';
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const page=await b.newPage({viewport:{width:1170,height:780},locale:'zh-TW',serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.setDefaultTimeout(6000);
 await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().includes('cdn.jsdelivr.net/npm/three@')?r.continue():r.abort());
 for(const lang of ['','/en','/ja']){
   for(const key of ['cab','careers','etiquette']){
     await page.goto(base+lang+'/'+key+'/',{waitUntil:'domcontentloaded'});
     for(const width of [375,1190]){
       await page.setViewportSize({width,height:780});
       assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key+' overflow '+lang);
     }
     if(key!=='cab')continue;
     const plus=page.locator('[data-step="1"]');
     await plus.click();
     assert.equal(await page.innerText('#notch'),'N');
     await page.click('#door');
     await plus.click();
     await page.waitForFunction(()=>+document.querySelector('#speed').textContent>=1);
     assert(await page.isDisabled('#door'));
     await page.click('[data-step="0"]');await page.click('[data-step="-1"]');
     await page.waitForFunction(()=>+document.querySelector('#speed').textContent===0);
     await page.click('#restart');
   }
 }
 await page.goto(base+'/report/?route=yamanote',{waitUntil:'domcontentloaded'});
 assert.equal(await page.inputValue('[name=route]'),'yamanote');
 // Inspect only the generated draft. Do not create a public issue during testing.
 await page.evaluate(()=>{window.open=(url)=>window.issuePreview=url});
 for(const [name,text] of Object.entries({title:'進站時間',steps:'雨天 #3',actual:'<b>測試</b> &'}))
   await page.fill('[name='+name+']',text);
 await page.click('.report button[type=submit]');
 const u=new URL(await page.evaluate(()=>window.issuePreview));
 assert.equal(u.origin+u.pathname,'https://github.com/stwater20/train/issues/new');
 assert(u.searchParams.get('title').includes('山手'));
 assert(u.searchParams.get('body').includes('<b>測試</b> &'));
 assert.equal(await page.locator('#draft b').count(),0);
 await page.goto(base+'/keikyu/',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('.career-link');
 await page.evaluate(()=>{
   localStorage.setItem('cabTrain_'+ROUTE.key,JSON.stringify(TRAINS.keikyu[1].key));
   save('cabXP',1500);save('cabRuns',2);
   save('cabTours',{haneda:Date.now()});
   save('cabAch',{[ACHS[0].id]:Date.now()});
   save('cabFlags',{rank2:Date.now()});save('cabBest',{score:250,grade:'B',at:Date.now()});
   save('cabStamps',{'花蓮':Date.now()});
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForSelector('.career-link');
 assert(await page.evaluate(()=>TRAIN===TRAINS.keikyu[0]&&rankOf(1500)===1));
 await page.click('[data-dialog=train]');
 await page.locator('[data-locked]').first().click();
 assert(await page.isVisible('.unlock-note'));
 await page.keyboard.press('Escape');
 await page.click('.career-link');await page.click('[data-log="3"]');
 const passwd='test-only-0000',pass=page.locator('.save-pass');
 await pass.fill(passwd);
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('.save-out')]);
 const bytes=fs.readFileSync(await download.path());
 assert(!bytes.includes(Buffer.from('cabXP')));
 const corrupt=Buffer.from(bytes);corrupt[corrupt.length-5]^=1;
 await page.evaluate(()=>{localStorage.clear();save('cabXP',17);save('cabSfx',false)});
 async function check(data,pwd,ok){
   await pass.fill(pwd);
   await page.setInputFiles('.save-file input',{name:'test.railpass',mimeType:'application/octet-stream',buffer:data});
   await page.click('.save-in');
   await page.waitForFunction(()=>!document.querySelector('.save-in').disabled);
   const msg=await page.innerText('.save-status');
   assert.equal(await page.isVisible('.save-confirm'),ok,msg);
   assert(msg.includes(ok?'驗證通過':'原進度未變更'),msg);
 }
 await check(corrupt,passwd,false);
 await check(bytes,passwd+'x',false);
 await check(bytes,passwd,true);
 await page.click('.save-cancel');
 assert.equal(await page.evaluate(()=>load('cabXP',0)),17);
 await check(bytes,passwd,true);
 await page.evaluate(()=>save('cabXP',19));
 await page.click('.save-confirm');
 assert.equal(await page.evaluate(()=>load('cabXP',0)),19);
 await check(bytes,passwd,true);
 await Promise.all([page.waitForEvent('domcontentloaded'),page.click('.save-confirm')]);
 await page.waitForSelector('.career-link');
 assert(await page.evaluate(()=>load('cabXP',0)===1500&&load('cabRuns',0)===2&&load('cabTours',{}).haneda&&!load('cabSfx',true)));
 assert.deepEqual(errors,[]);
 console.log('Guide layouts, cab exercise, locks, encrypted file, wrong password, corruption, cancel, race and restore passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
