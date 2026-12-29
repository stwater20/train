// node tools/test_scenery_update.cjs [base URL] [optional screenshot directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const base=(process.argv[2]||'http://127.0.0.1:8156').replace(/\/$/,'');
const folder=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({locale:'zh-TW',hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    page.setDefaultTimeout(6000);
    for(const lang of ['','en/','ja/']){
      const path=base+'/'+lang;
      await page.goto(path+'updates/scenery/');
      await page.waitForSelector('.album.ready');
      for(const width of [1280,768,320,390]){
        await page.setViewportSize({width,height:860});
        await page.locator('.cover img').evaluate(i=>i.decode());
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang+width);
        if(folder&&(!lang||width===320)){
          await page.screenshot({path:join(folder,'article-'+lang.slice(0,2)+width+'.jpg')});
        }
      }
      assert.equal(await page.locator('#sit a').evaluate(a=>a.href),path+'metro/drive/?line=g&start=G01&end=G03');
      for(const [id,len] of [['#shenao',4],['#now',8],['#previous',10]]){
        const album=page.locator(id),menu=album.locator('select');
        assert.equal(await album.locator('option').count(),len);
        await album.locator('[data-step="-1"]').tap();
        assert.equal(await menu.evaluate(m=>m.selectedIndex),len-1);
        await album.locator('[data-step="1"]').tap();
        assert.equal(await menu.evaluate(m=>m.selectedIndex),0);
        for(let index=0;index<len;index++){
          await menu.selectOption({index});
          const f=album.locator('figure:visible');
          assert.equal(await f.getAttribute('id'),await menu.inputValue());
          const sizes=await f.locator('img').evaluateAll(images=>Promise.all(images.map(async i=>{
            await i.decode();
            return [i.naturalWidth,i.naturalHeight];
          })));
          assert.deepEqual(sizes[0],sizes[1],await menu.inputValue());
          if(id==='#shenao')assert.equal(await f.locator('a').evaluate(a=>a.href),path+'pingxi/?trip=shenao');
          assert((await f.locator('a').evaluate(a=>a.href)).startsWith(path));
        }
        const f=album.locator('figure:visible');
        for(const pos of ['0','100','50']){
          await f.locator('[data-pos="'+pos+'"]').tap();
          assert.equal(await f.evaluate(el=>el.style.getPropertyValue('--split')),pos+'%');
        }
        const range=f.locator('input');
        await range.press('ArrowLeft');
        assert.equal(await range.inputValue(),'49');
        const box=await range.boundingBox();
        await page.mouse.move(box.x+box.width*.49,box.y+box.height/2);
        await page.mouse.down();
        await page.mouse.move(box.x+box.width*.75,box.y+box.height/2,{steps:6});
        await page.mouse.up();
        assert(Number(await range.inputValue())>70);
      }
      await page.locator('.album-extra summary').tap();
      const extra=page.locator('.album-extra a');
      assert.equal(await extra.count(),13);
      assert(await extra.evaluateAll(links=>Promise.all(links.map(async a=>{
        const img=a.querySelector('img');
        img.loading='eager';
        await img.decode();
        return a.href===img.src&&img.naturalWidth===+img.getAttribute('width')&&img.naturalHeight===+img.getAttribute('height');
      })).then(matches=>matches.every(Boolean))));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      console.log(path+' 22 matching pairs, 13 extra shots, controls, drag, keyboard, mobile layout OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
