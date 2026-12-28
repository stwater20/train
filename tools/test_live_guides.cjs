// node tools/test_live_guides.cjs [base URL] [screenshots/] [--offline]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {base,screenshots,offline,setupOffline}=require('./live_test_fixtures.cjs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:720},colorScheme:'dark',locale:'zh-TW',serviceWorkers:offline?'block':'allow'});
  const errors=[], feeds=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/rail-api|GetBusData/.test(r.url())) feeds.push(r.url());});
  const el=s=>page.locator(s), shot=async name=>{if(screenshots) await page.screenshot({path:screenshots+name+'.jpg',quality:91});};
  try {
    if(offline)await setupOffline(page);
    for(const [path,key,find,match] of [['bus','bus','652','652'],['freeway','road','頭城','頭城']]) {
      feeds.length=0;
      await page.goto(base+'/live/'+path+'/',{waitUntil:'load'});
      assert.ok(await el('figure img').evaluate(img=>img.naturalWidth>0));
      assert.equal(await el('button[name="pick"]').count(),6);
      await shot('guide-'+path);
      await page.setViewportSize({width:360,height:740});
      await page.waitForTimeout(220);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await shot('guide-'+path+'-mobile');
      await page.setViewportSize({width:1280,height:720});
      if(key==='road'){
        await el('[name="road"]').selectOption('國道5號');
        await el('[name="dir"]').selectOption('SE');
      }
      await el('[name="find"]').fill(find);
      assert.equal(feeds.length,0);
      await page.click('button[type=submit]');
      await el('#layerPanel').waitFor();
      assert.equal(await el('#'+key+'Find').inputValue(),find);
      assert.ok(await el('#t-'+key).isChecked());
      assert.equal(await el('#t-'+(key==='road'?'bus':'road')).isChecked(),false);
      assert.equal(new URL(page.url()).search,'');
      const item=el('#'+key+'List button:enabled').first();
      await item.waitFor({timeout:18000});
      assert.ok((await item.innerText()).includes(match));
      if(key==='road') assert.match(await item.innerText(),/國道5號.*南下/);
      await item.click();
      await page.waitForTimeout(3800);
      await shot('live-'+path);
      console.log(path,await el('.trafficInfo').innerText());
    }
    assert.deepEqual(errors,[]);
  }catch(e){await shot('guide-failed');throw e;}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
