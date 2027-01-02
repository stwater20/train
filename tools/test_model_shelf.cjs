// node tools/test_model_shelf.cjs [local origin] [screenshots dir]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {mkdirSync}=require('node:fs');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8161').origin,shots=process.argv[3];
assert(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
if(shots)mkdirSync(shots,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    for(const [width,height,path,key] of [[1360,920,'','emu800'],[390,844,'','e300'],[320,640,'/en','n700s'],[375,740,'/ja','e235']]){
      const page=await browser.newPage({viewport:{width,height},locale:'zh-TW',reducedMotion:'reduce',hasTouch:width<600,serviceWorkers:'block'});
      const errors=[];
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
      await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
      await page.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async(data)=>{window.lastShare=data;}}));
      const open=()=>page.goto(origin+path+'/trains/models/?train='+key);
      const el=s=>page.locator(s);
      page.setDefaultTimeout(16000);
      const snap=async type=>{if(shots)await page.screenshot({path:join(shots,type+'-'+width+'.jpg'),quality:94});};
      const ready=async()=>{
        await el('#scene.ready').waitFor();
        assert.equal(await el('#scene').getAttribute('aria-busy'),'false');
        assert.equal(await el('#building').isVisible(),false);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      };
      if(width===390){
        let release;
        const gate=new Promise(resolve=>release=resolve);
        await page.route('**/js/model-shelf.js*',async r=>{await gate;await r.continue();},{times:1});
        const loading=open();
        try{
          await el('#building').waitFor();
          assert.equal(await el('#scene').getAttribute('aria-busy'),'true');
          await page.waitForFunction(()=>getComputedStyle(document.querySelector('#building')).opacity==='1');
          await snap('loading');
        } finally {release();await loading;}
      }else await open();
      await ready();
      await snap('studio');
      await el('#cab').click();await snap('front');
      assert.equal(await el('#cab').getAttribute('aria-pressed'),'true');
      await el('#cab').click();
      assert.equal(await el('.model').count(),40);
      assert.equal(await el('[data-filter="tw"] small').innerText(),'25');
      assert.equal(await el('[data-filter="jp"] small').innerText(),'15');
      assert.equal(await el('.model[aria-current=true]').getAttribute('data-key'),key);
      await el('#moon').click();
      await el('#scene.ready[aria-busy=false]').waitFor();
      await snap('night');
      assert.equal(await el('#moon').getAttribute('aria-pressed'),'true');
      await el('#save').click();
      assert.equal(await el('#save').getAttribute('aria-pressed'),'true');
      await el('#share').click();
      assert.equal(await page.evaluate(()=>window.lastShare.url),page.url());
      await el('#next').click();await ready();
      assert.notEqual(await el('.model[aria-current=true]').getAttribute('data-key'),key);
      await el('[data-filter="saved"]').click();
      assert.equal(await el('.model:visible').count(),1);
      await el('.model:visible').first().click();await ready();
      assert.equal(await el('.model[aria-current=true]').getAttribute('data-key'),key);
      await el('#save').click();await el('#empty').waitFor();
      await el('#empty button').click();
      for(const [query,count] of [['Ｅ１０００',1],['花東線',8],['臺北捷運',5],['祝山線',3],['SL31',1],
        ['機捷',2],['淡海輕軌',1],['高雄輕軌',1],['CAF Urbos 3',1],['環狀線',1],['Tokaido',1],['Keiyō',4]]){
        await el('#search').fill(query);
        assert.equal(await el('.model:visible').count(),count,query);
        if(query==='Ｅ１０００')assert.equal(await el('.model:visible').getAttribute('data-key'),'ppush');
      }
      await el('#search').fill('TEMU2000');assert.equal(await el('.model:visible').count(),1);
      await el('#search').press('Enter');await ready();
      assert.equal(await el('#code').textContent(),'TEMU2000');
      await el('#spin').click();await el('#display').press('ArrowLeft');
      assert.equal(await el('#spin').getAttribute('aria-pressed'),'false');
      await el('#plus').click();await el('#home').click();
      await el('select').selectOption({value:(path==='/ja'?'/en':'/ja')+'/trains/models/'});
      await page.waitForURL(/\?train=puyuma&light=moon$/);await ready();
      assert.equal(await el('#code').textContent(),'TEMU2000');
      assert.equal(await el('#moon').getAttribute('aria-pressed'),'true');
      if(width===390){
        await page.evaluate(()=>{
          localStorage.setItem('rail-models-tw',JSON.stringify(['puyuma']));
          dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
        });
        assert.equal(await el('#save').getAttribute('aria-pressed'),'true');
        await page.route('**/js/n700st.js*',r=>r.abort());
        await page.goto(origin+'/trains/models/?train=n700s');
        await el('#scene.still').waitFor();
        assert.equal(await el('#hint').innerText(),'靜態模型預覽');
        assert(await el('#retryModel').isVisible());
        await el('#next').click();await ready();
        assert.equal(await el('#hint').innerText(),'拖曳旋轉模型');
        assert(await el('#display').evaluate(c=>c.width>200&&c.height>100));
        await page.unroute('**/js/n700st.js*');
        await page.route('**/track/vendor/three*',r=>r.abort());
        await open();await el('#scene.still').waitFor();
        await el('#next').click();
        await page.waitForFunction(()=>document.getElementById('still').naturalWidth>0);
        await snap('poster');
      }
      assert.deepEqual(errors,[]);
      console.log(width,height,path,key,'OK');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
