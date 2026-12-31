// node tools/test_route_fade.cjs [local origin]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8128';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const mobile of [false,true]){
   const errors=[],images=[];
   const page=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1340,height:820},
     serviceWorkers:'block',hasTouch:mobile,deviceScaleFactor:mobile?3:1,locale:'zh-TW'});
   page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   let release;
   const slow=new Promise(r=>release=r);
   await page.route('**/*',async r=>{
     const url=new URL(r.request().url());
     if(url.origin!==base)return r.abort();
     if(r.request().resourceType()==='image')images.push(url.pathname);
     if(url.pathname==='/art/hualien.webp')await slow;
     return r.continue();
   });
   await page.addInitScript(()=>{
     window.addEventListener('pagereveal',e=>{
       if(e.viewTransition){
         window.incoming={mounted:!!document.querySelector('.journey')};
         e.viewTransition.finished.then(()=>window.incoming.done=true);
       }
     });
   });
   const canvas=page.locator('.landscape canvas:visible');
   const key='a.line-card[data-route="hualien"]';
   await page.goto(base+'/thsr/',{waitUntil:'domcontentloaded'});
   await canvas.waitFor();
   assert.ok(!images.includes('/art/hualien.webp'),'unselected cover downloaded');
   if(mobile){
     await page.locator('.pick-line').tap();
     await page.locator('.pick-row[data-line=hualien] a.pick-target').tap();
   }else await page.locator(key).click();
   await page.waitForURL(base+'/hualien/',{waitUntil:'domcontentloaded'});
   await page.locator('.landscape.warming').waitFor();
   assert.ok(await page.locator('.landscape').evaluate(el=>getComputedStyle(el).backgroundImage.includes('/art/thumbs/hualien.webp')));
   assert.ok(await page.locator('#loading').isHidden());
   assert.ok(await page.locator('#ovGo').isEnabled());
   await page.waitForFunction(()=>window.incoming?.mounted);
   await page.waitForTimeout(150);
   assert.ok(!await page.evaluate(()=>window.incoming.done));
   assert.ok(await page.evaluate(()=>window.incoming.mounted),'loader was captured');
   release();await canvas.waitFor();
   await page.waitForFunction(()=>window.incoming.done);
   await page.waitForFunction(()=>!document.querySelector('.landscape.warming'));
   const poster=await canvas.evaluate(c=>{
     const src=c.parentElement.querySelector('img').src;
     const entry=performance.getEntriesByName(src)[0];
     return [entry.initiatorType,c.width,c.height,document.querySelector('.journey').dataset.line];
   });
   assert.equal(poster[0],'link');assert.equal(poster[3],'hualien');
   if(mobile)assert.ok(poster[2]<=401);
   assert.equal(images.filter(p=>p==='/art/hualien.webp').length,1);
   assert.ok(!images.includes('/og/zh-hualien.jpg'));
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.locator('a.line-card[data-route=thsr]').click();
   await page.waitForURL(base+'/thsr/',{waitUntil:'domcontentloaded'});
   await canvas.waitFor();
   assert.ok(await page.evaluate(()=>!window.incoming&&!document.querySelector('.landscape').getAnimations({subtree:true}).length));
   await page.goto(base+'/thsr/?train=n700st',{waitUntil:'domcontentloaded'});
   await canvas.waitFor();assert.match(await page.locator('.landscape img').getAttribute('src'),/n700st\.webp/);
   await page.goBack({waitUntil:'domcontentloaded'});await canvas.waitFor();
   assert.match(await page.locator('.landscape img').getAttribute('src'),/thsr\.webp/);
   assert.deepEqual(errors,[]);
   console.log(mobile?'mobile':'desktop',poster,'fade, delayed image, reduced motion, train choice and Back OK');
   await page.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
