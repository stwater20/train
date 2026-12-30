// node tools/test_taiwan_trips.cjs [origin] [screenshot folder]
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8157';
const folder=process.argv[3];
const north=['northNanao','northHeping','northChongde','northHualien'];
const yilan=['yilanWest','yilanHills','yilanCoast','yilanPlain','yilanLuodong','yilanSuao'];
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({locale:'zh-TW',hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url())});
    p.setDefaultTimeout(9000);
    const snap=async name=>{if(folder)await p.screenshot({path:join(folder,name+'.jpg')})};
    const fits=async where=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),where);
    for(const [lang,width] of [['',390],['en/',320],['ja/',1024]]){
      const root=base+'/'+lang;
      await p.setViewportSize({width,height:836});
      await p.goto(root+'taiwan/');
      const routes=await p.locator('.segment').evaluateAll(cards=>Promise.all(cards.map(async a=>{
        const img=a.querySelector('img');
        img.loading='eager';await img.decode();
        return [a.id,a.href,img.naturalWidth];
      })));
      assert.equal(new Set(routes.map(r=>r[0])).size,31);
      assert.equal(await p.locator('#main a').count(),7);
      await fits('directory'+width);
      await snap('catalogue'+width);
      if(!lang){
        await p.setViewportSize({width:1280,height:880});await snap('catalogue1280');
        await p.setViewportSize({width,height:836});
      }
      for(const [id,href,w] of routes){
        assert(w>=390);
        assert(href.startsWith(root)&&href.endsWith('?trip='+id));
        if(lang&&!id.startsWith('yilan')&&!['beimen','mianyue','chishang','jiji',...north].includes(id))continue;
        await p.goto(href,{waitUntil:'domcontentloaded'});
        await p.waitForSelector('.pick-line');
        await fits(id);
        const trip=await p.evaluate(()=>{
          const t=ROUTE.journey;
          const next=document.createElement('div');next.innerHTML=tripContinuation();
          return [t.id,recordRoute,document.querySelector('.line-title h1').textContent,ROUTE.name,next.querySelector('a').href,t.next];
        });
        assert.equal(trip[0],id);
        assert.equal(trip[1],'trip-'+id);
        assert.equal(trip[2],trip[3]);
        assert.equal(trip[4],trip[5]?routes.find(r=>r[0]===trip[5])[1]:root+'taiwan/');
        if(id==='yilanPlain')assert.equal(trip[4],root+'pingxi/?trip=yilanLuodong');
        if(id==='yilanLuodong')assert.equal(trip[4],root+'pingxi/?trip=yilanSuao');
        if(id==='northHeping')assert.equal(trip[4],root+'pingxi/?trip=northChongde');
        if(id==='northChongde')assert.equal(trip[4],root+'pingxi/?trip=northHualien');
        if(id==='yilanSuao'||id==='northHualien')assert.equal(trip[4],root+'taiwan/');
        if(id.startsWith('yilan')||id.startsWith('north')){
          const shelf=p.locator('.line-shelf [data-journey]');
          assert.deepEqual(await shelf.evaluateAll(nodes=>nodes.map(a=>a.href)),
            (id.startsWith('north')?north:yilan).map(key=>root+'pingxi/?trip='+key));
          assert.equal(await p.locator('.line-shelf [aria-current]').getAttribute('data-journey'),id);
          assert.equal(await p.locator('.line-shelf [aria-current]').count(),1);
          if(id==='yilanHills')await snap(id+width);
        }
        if(id==='mianyue'||id==='chishang')await snap(id+width);
      }
      await p.goto(root,{waitUntil:'domcontentloaded'});
      if(await p.locator('#zhushanInvite[open]').count())await p.keyboard.press('Escape');
      await p.locator('.pick-line').click();
      assert.equal(await p.locator('.journey-links,.scenery-notice').count(),0);
      assert.equal(await p.locator('.trip-directory').evaluate(a=>a.href),root+'taiwan/');
      await p.locator('#lineSearch').fill('Fenqihu');
      await p.locator('.trip-matches a').first().waitFor();
      assert.equal(await p.locator('.trip-matches a').count(),2);
      for(const [query,keys] of [['Yilan Line',yilan],['North-Link Line',north]]){
        await p.locator('#lineSearch').fill(query);
        await p.waitForFunction(n=>document.querySelectorAll('.trip-matches a').length===n,keys.length);
        assert.deepEqual(await p.locator('.trip-matches a').evaluateAll(list=>list.map(a=>a.href)),
          keys.map(key=>root+'pingxi/?trip='+key));
      }
      console.log(root+' directory, trip links, language, stages and route search OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
