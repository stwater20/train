/* Local, no live transport requests. Pass the URL of the static site and an optional screenshot directory. */
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8239', shots=process.argv[3];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:390,height:844},colorScheme:'light',locale:'zh-TW',hasTouch:true,serviceWorkers:'block'});
 const errors=[], failed=[];
 page.setDefaultTimeout(8000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
 await page.addInitScript(()=>Object.defineProperty(navigator,'share',{value:o=>{window.shared=o.url;return Promise.resolve();}}));
 const el=s=>page.locator(s), go=p=>page.goto(base+p,{waitUntil:'domcontentloaded'});
 const shot=async name=>{if(shots)await page.evaluate(()=>Promise.all([...document.images].filter(i=>i.offsetWidth && i.getBoundingClientRect().top<innerHeight && i.getBoundingClientRect().bottom>0).map(i=>i.decode())));if(shots)await page.screenshot({path:shots+'/'+name+'.jpg',quality:88});};
 try{
   for(const [lang,width] of [['',390],['en/',320],['ja/',768],['',1380]]){
     await page.setViewportSize({width,height:850});
     for(const path of ['trains/japan/','trains/japan/shinkansen/','trains/japan/class-1694384/','trains/e233chuo/','museum/japan/','live/tra/','live/thsr/']){
       await go('/'+lang+path);
       assert.equal(await el('h1').count(),1,path);
       const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,.mast,.rail-countries,.record,.profile,.library-search,.library-cover,.op-index')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
       assert.deepEqual(overflow,[],lang+path+' at '+width);
       await shot((lang||'zh').replace('/','')+'-'+width+'-'+path.split('/').filter(Boolean).join('-'));
     }
   }
   await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
   for(const [lang,width] of [['en/',320],['ja/',360],['',390],['en/',428]]){
     await page.setViewportSize({width,height:812});
     for(const path of ['trains/','trains/700t/','museum/','trains/japan/','trains/e233chuo/','museum/japan/']){
       await go('/'+lang+path);
       const label=(lang||'zh').replace('/','')+'-dark-'+width+'-'+path.split('/').filter(Boolean).join('-');
       const nav=await page.evaluate(()=>{
         const menu=document.querySelector('.mast nav'), region=document.querySelector('.rail-countries');
         return {separate:menu.getBoundingClientRect().right<=region.getBoundingClientRect().left,
           readable:parseFloat(getComputedStyle(menu).fontSize)>=14,
           controls:[...document.querySelectorAll('.mast a,.mast button,.mast .rail-lang')].every(a=>!a.offsetWidth||a.offsetHeight>=44),
           fits:document.documentElement.scrollWidth<=innerWidth};
       });
       assert.deepEqual(nav,{separate:true,readable:true,controls:true,fits:true},label);
       if(path==='trains/japan/'){
         await el('#filterToggle').tap();
         await el('#pictures').tap();
         await el('#matches .record img').first().waitFor();
         assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label);
       }
       await shot(label);
     }
   }
   await page.emulateMedia({colorScheme:'light',reducedMotion:'no-preference'});
   await page.setViewportSize({width:375,height:812});
   await go('/trains/japan/');
   assert.equal(await el('.profile-card').count(),27);
   assert.equal(await el('.portraits figure .photo-rights').count(),27);
   const firstCredit=el('.portraits .photo-rights').first();
   await firstCredit.locator('summary').tap();
   assert.ok(await firstCredit.locator('a[rel=license]').isVisible());
   assert.match(await firstCredit.innerText(),/WebP/);
   await firstCredit.locator('summary').tap();
   assert.equal(await el('.stacks a').count(),36);
   assert.equal(await el('#filterPanel').isVisible(),false);
   await el('#filterToggle').click();
   await el('#era').selectOption('1960');
   await el('#matches .record').first().waitFor();
   assert.equal(await el('#filterToggle span').innerText(),'1');
   await el('#era').press('Escape');
   assert.equal(await el('#filterPanel').isVisible(),false);
   assert.match(await el('#matches .record').first().innerText(),/196[0-9]/);
   await el('#filterToggle').click();
   await el('#era').selectOption('');
   await el('#stockQuery').fill('Ｅ５ 系');
   await el('#matches .record a[href="/trains/japan/class-1694384/"]').waitFor();
   await el('#matches .photo-rights summary').first().tap();
   assert.ok(await el('#matches .photo-rights a[rel=license]').first().isVisible());
   await el('#stockQuery').fill('七星');
   await el('#matches .record a[href*="v2477461"]').first().waitFor();
   await el('#stockQuery').fill('unmatched-0000'); await el('#matches h2').filter({hasText:'沒有符合'}).waitFor();
   await el('#finder button[type=reset]').click();
   await el('#filterToggle span').waitFor({state:'hidden'});
   await el('#playable').click();
   await el('#matches h2').filter({hasText:'14 筆'}).waitFor();
   await el('#matches [data-compare="338723"]').click();
   await el('#matches [data-compare="3016911"]').click();
   await el('#comparison[open]').waitFor();
   await shot('compare');
   assert.equal(await el('#comparison .photo-rights').count(),2);
   await el('#comparison .photo-rights summary').first().tap();
   assert.ok(await el('#comparison .photo-rights a[rel=license]').first().isVisible());
   assert.ok(await el('#comparison').evaluate(d=>d.scrollWidth<=d.clientWidth));
   await el('#comparison footer button').first().click();
   const link=await page.evaluate(()=>window.shared);
   assert.equal(link,base+'/trains/japan/#compare-338723-3016911');
   await page.reload();await el('#comparison[open]').waitFor();
   await page.keyboard.press('Escape');
   await el('#tray button').last().click();
   await el('.rail-lang select').selectOption('/ja/trains/japan/');
   await page.waitForURL('**/ja/trains/japan/');
   await el('#filterToggle').click();
   await el('#shelf').selectOption('shinkansen');await el('#matches .record').first().waitFor();
   await el('#pictures').click();await el('#matches .record img').first().waitFor();
   await el('#matches .record h3 a').first().click();
   await el('#browse .record:target').waitFor();
   await go('/trains/');await el('.rail-countries a').last().click();await page.waitForURL('**/trains/japan/');
   await go('/museum/');await el('.rail-countries a').last().click();await page.waitForURL('**/museum/japan/');
   for (const [sys,n,expected] of [['tra','０４０８','408'],['thsr','108','0108']]){
     await go('/live/'+sys+'/'); await el('#op-filter').fill('臺北車站');
     assert.equal(await el('.op-area [data-terms]:visible').count(),1);
     await el('#op-number').fill(n);
     await page.route(base+'/live/',r=>r.fulfill({status:200,body:'<html></html>',contentType:'text/html'}));
     await el('.op-lookup button').click();await page.waitForURL(base+'/live/#'+sys+'-'+expected);
   }
   await go('/trains/kk2100/');
   await el('.rail-game a').click();
   await el('#lobbyDialog[open] [data-train=kk2100][aria-expanded=true]').waitFor();
   assert.notEqual(await page.evaluate(()=>TRAIN.key),'kk2100');
   // Museum figures are per articulated pair. The four-car simulation
   // couples a 25.4 m pair behind the 24.1 m set 305 or a newer lead set.
   assert.deepEqual(await page.evaluate(()=>Object.fromEntries(TRAINS.enoden.map(
     t=>[t.key,[t.cars,t.length,t.sound]]))),{
       e1000:[4,50.8,'resistor'],e300:[4,49.5,'resistor'],
       e10:[4,50.8,'resistor'],e500:[4,50.8,'vvvf']
   });
   assert.deepEqual(await page.evaluate(()=>[ROUTES.shinkansen.cars, ROUTES.shinkansen.trainLen]),[16,404.7]);
   assert.match(await page.evaluate(()=>TRAINS.keikyu.find(t=>t.key==='kk800').name),/2019/);
   await go('/trains/e233keiyo/'); await el('.rail-game a').click();await el('#cabPicks').waitFor();
   assert.equal(await page.evaluate(()=>TRAIN.key),'e233');
   assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
   console.log('Japan collections, language switch, fleet filters and comparison, game links, live operator search passed');
 }catch(e){console.log(page.url(),failed.slice(0,4),errors.slice(0,2)); await shot('failure');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
