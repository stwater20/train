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
   for(const key of ['cab','careers','etiquette','privacy']){
     await page.goto(base+lang+'/'+key+'/',{waitUntil:'domcontentloaded'});
     for(const width of [375,1190]){
       await page.setViewportSize({width,height:780});
       assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key+' overflow '+lang);
     }
     if(key==='privacy'){
       assert.equal(await page.locator('article').count(),8);
       assert.match(await page.innerText('main'),/MET Norway/);
       assert.equal(await page.locator('a[href$="privacy-policy"]').count(),1);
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
   save('cabAch',{[ACHS[0].id]:Date.now(),airLink:1700000000000,bubbleTea:1700000001000});
   save('cabFlags',{rank2:Date.now()});save('cabBest',{score:250,grade:'B',at:Date.now()});
   save('cabStamps',{'花蓮':Date.now()});
   const day=Math.floor((Date.now()+28800000)/86400000);
   save('cabDutyDays',[day-2,day-1,day]);
   save('cabPracticeSeries',{'hualien+/emu800/pro/morning':3,'metro-r-R08-R11/c381/easy/morning':2});
   save('cabPractice',{'thsr/n700st/easy/morning/3':.3,'thsr/n700st/easy/morning/3/atc':1.2,
     'thsr/t700/pro/rain/5/atc':.4,'thsr/n700st/easy/morning/10/atc':.07,'shinkansen/n700s/easy/morning/1/atc-2':.5});
   save('cabPrecision_hualien+_pro',[
     {train:'emu800',day:day-1,error:.5,comfort:95},
     {train:'emu900',day,error:.5,comfort:80}]);
   save('cabPrecision_thsr_easy',[{train:'t700',day,error:2.5,comfort:100}]);
   localStorage.setItem('railTape_hualien+','source-tape');
   localStorage.setItem('railView_hualien_100','source-thumbnail');
   localStorage.setItem('railRain:25.04,121.52','source-weather');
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
 assert.equal(await page.getAttribute('.save-panel a.guide-ref','href'),'/privacy/');
 assert.match(await page.innerText('.save-panel'),/行車回放與攝影圖鑑縮圖/);
 // Reject invalid local data before it can be exported. The same validation
 // runs after decryption and again before storage replacement.
 for(const bad of ['trialScore','trialTrain','atcTrain','atcStop','badTokaido','future','duplicate','tooManyDays','wrongTrain','comfort','error','ranking','extra','tooManyScores']){
   await page.evaluate(bad=>{
     const days=load('cabDutyDays',[]),key='cabPrecision_hualien+_pro',rows=load(key,[]);
     const today=days.at(-1);
     const trials=load('cabPracticeSeries',{}), practice=load('cabPractice',{});
     window.restoreFixture=()=>{save('cabDutyDays',days);save(key,rows);save('cabPracticeSeries',trials);save('cabPractice',practice);};
     if(bad==='atcTrain')save('cabPractice',{'thsr/emu800/easy/morning/3/atc':0});
     if(bad==='badTokaido')save('cabPractice',{'shinkansen/n700s/easy/morning/1/atc-4':0});
     if(bad==='atcStop')save('cabPractice',{'thsr/t700/easy/morning/1/atc':0});
     if(bad==='trialScore') save('cabPracticeSeries',{'hualien/emu800/easy/morning':4});
     if(bad==='trialTrain') save('cabPracticeSeries',{'hualien/t700/easy/morning':1});
     if(bad==='future')save('cabDutyDays',[today+1]);
     if(bad==='duplicate')save('cabDutyDays',[today,today]);
     if(bad==='tooManyDays')save('cabDutyDays',Array.from({length:367},(_,i)=>today-366+i));
     if(bad==='ranking')save(key,[...rows].reverse());
     if(bad==='tooManyScores')save(key,Array(11).fill(rows[0]));
     const patch={wrongTrain:{train:'t700'},comfort:{comfort:101},error:{error:-1},extra:{other:1}}[bad];
     if(patch)save(key,[{...rows[0],...patch}]);
   },bad);
   await page.click('.save-out');
   await page.waitForFunction(()=>!document.querySelector('.save-out').disabled);
   assert.match(await page.innerText('.save-status'),/無法建立備份/,bad);
   await page.evaluate(()=>window.restoreFixture());
 }
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('.save-out')]);
 const bytes=fs.readFileSync(await download.path());
 assert(!bytes.includes(Buffer.from('cabXP')));
 const corrupt=Buffer.from(bytes);corrupt[corrupt.length-5]^=1;
 await page.evaluate(()=>{
   localStorage.clear();save('cabXP',17);save('cabSfx',false);
   localStorage.setItem('railTape_hualien+','destination-tape');
   localStorage.setItem('railView_hualien_100','destination-thumbnail');
   localStorage.setItem('railRain:25.04,121.52','destination-weather');
 });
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
 assert.match(await page.innerText('.verify-save p'),/3 天勤務 · 3 筆停車榜紀錄 · 2 筆三連挑戰/);
 await page.click('.save-cancel');
 assert.equal(await page.evaluate(()=>load('cabXP',0)),17);
 await check(bytes,passwd,true);
 await page.evaluate(()=>save('cabXP',19));
 await page.click('.save-confirm');
 assert.equal(await page.evaluate(()=>load('cabXP',0)),19);
 await check(bytes,passwd,true);
 await page.evaluate(()=>save('cabDutyDays',[1]));
 await page.click('.save-confirm');
 assert.deepEqual(await page.evaluate(()=>load('cabDutyDays',[])),[1]);
 await check(bytes,passwd,true);
 await page.evaluate(()=>{
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
     if(k==='cabPrecision_thsr_easy'){
       Storage.prototype.setItem=set;
       throw new DOMException('full','QuotaExceededError');
     }
     return set.call(this,k,v);
   };
 });
 await page.click('.save-confirm');
 assert.deepEqual(await page.evaluate(()=>[load('cabXP',0),load('cabDutyDays',[]),localStorage.getItem('cabPrecision_hualien+_pro')]),[19,[1],null]);
 await check(bytes,passwd,true);
 await Promise.all([page.waitForEvent('domcontentloaded'),page.click('.save-confirm')]);
 await page.waitForSelector('.career-link');
 assert.deepEqual(await page.evaluate(()=>load('cabPracticeSeries',{})),{'hualien+/emu800/pro/morning':3,'metro-r-R08-R11/c381/easy/morning':2});
 assert.deepEqual(await page.evaluate(()=>load('cabPractice',{})),{'thsr/n700st/easy/morning/3':.3,'thsr/n700st/easy/morning/3/atc':1.2,
   'thsr/t700/pro/rain/5/atc':.4,'thsr/n700st/easy/morning/10/atc':.07,'shinkansen/n700s/easy/morning/1/atc-2':.5});
 assert(await page.evaluate(()=>load('cabXP',0)===1500&&load('cabRuns',0)===2&&load('cabTours',{}).haneda&&!load('cabSfx',true)));
 assert.deepEqual(await page.evaluate(()=>[ACH.airLink,ACH.bubbleTea]),[1700000000000,1700000001000]);
 assert.deepEqual(await page.evaluate(()=>[
   runBook.streak(),load('cabPrecision_hualien+_pro',[]).map(r=>r.train),load('cabPrecision_thsr_easy',[])[0]?.error,
   localStorage.getItem('railTape_hualien+'),localStorage.getItem('railView_hualien_100'),localStorage.getItem('railRain:25.04,121.52')
 ]),[3,['emu800','emu900'],2.5,'destination-tape','destination-thumbnail','destination-weather']);
 assert.deepEqual(errors,[]);
 console.log('Guide layouts, cab exercise, locks, daily duty and precision validation, wrong password, corruption, cancel, race, rollback and restore passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
