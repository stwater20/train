// node tools/test_metro_levels.cjs [port or https://train.sectools.tw] [snapshot directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{join}=require('node:path');
const src=process.argv[2]||'8000',dir=process.argv[3];
const host=src==='https://train.sectools.tw'?src:'http://127.0.0.1:'+Number(src);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
 try{
  for(const [lang,line,start,end,width,height] of [
    ['','bl','BL11','BL12',1280,800],['en/','r','R22','R23',390,844],['ja/','a','A8','A9',844,390]
  ]){
    const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
    page.on('console',m=>{if(m.text().includes('THREE.WebGLProgram: Shader Error'))errors.push(m.text());});
    await page.route('**/*',r=>r.request().url().startsWith(host+'/')&&r.request().method()==='GET'?r.continue():r.abort());
    await page.goto(host+'/'+lang+'metro/drive/?line='+line+'&start='+start+'&end='+end,{waitUntil:'domcontentloaded'});
    await page.locator('#ovPlatforms').click();
    const tour=page.locator('#platformTour[open]'), canvas=tour.locator('canvas');
    await tour.waitFor({timeout:110000});
    const click=async selector=>{
      await tour.locator(selector).click();
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    };
    const capture=async(name)=>{
      const metrics=await canvas.evaluate(c=>{
        const d=c.closest('dialog'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        const colors=new Set();
        for(let i=0;i<pixels.length;i+=344)colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2]);
        return [colors.size,d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth];
      });
      if(dir)await page.screenshot({path:join(dir,name+'.jpg'),quality:95});
      assert(metrics[0]>45&&metrics[1]<=1&&metrics[2]<=1,name+' '+metrics);
      assert.deepEqual(errors,[]);
    };
    await click('[data-shot="4"]');
    await capture(start+'-levels');
    if(line==='bl'){
      assert.equal(await tour.locator('.platform-decks button').count(),3);
      assert.match(await tour.locator('.platform-key').innerText(),/B2.*BL.*1.*G.*2/s);
      await click('.platform-decks button:last-child');
      await capture('BL11-lower');
      assert.match(await tour.locator('.platform-key').innerText(),/B3.*BL.*3.*G.*4/s);
    }
    await click('[data-shot="3"]');
    await click('.platform-decks button:last-child');
    await capture(start+'-opposite');
    await click('[data-shot="4"]');
    await click('.platform-choose button:last-child');
    await capture(end+'-levels');
    await page.keyboard.press('Escape');
    await tour.waitFor({state:'detached'});
    assert(await page.evaluate(()=>S.phase==='title'&&S.pos===0&&!S.log.length));
    assert.deepEqual(errors,[]);
    console.log(lang||'zh',start,end,'OK');
    await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
