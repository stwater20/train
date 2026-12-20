// node tools/test_rail_scene.cjs http://127.0.0.1:8128
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
const lines=['enoden','hualien','keikyu','tamsui','airport','alishan','keiyo','haneda','shinkansen'];
async function run(){
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    page.setDefaultTimeout(10000);
    const canvas=page.locator('.landscape canvas');
    const hero=page.locator('.journey');
    const toggle=page.locator('#sceneMotion');
    const pixels=()=>canvas.evaluate(c=>c.toDataURL('image/jpeg',.74));
    const changed=async(before,expected)=>{
      await page.waitForTimeout(380);
      assert.equal((await pixels())!==before,expected,page.url());
    };
    for(const line of lines){
      await page.goto(base+'/'+line+'/',{waitUntil:'domcontentloaded'});
      await canvas.waitFor();
      assert.equal(await hero.getAttribute('data-line'),line);
      await changed(await pixels(),true);
      const loops=await page.locator('.lobby').evaluate(n=>n.getAnimations({subtree:true})
        .filter(a=>a.playState==='running'&&a.effect.getTiming().iterations===Infinity).length);
      assert.equal(loops,0,'Unexpected looping decoration on '+line);
      await toggle.click();
      await changed(await pixels(),false);
      await page.setViewportSize({width:390,height:844});
      const clip=await canvas.boundingBox();
      assert.equal(clip.width,390);
      assert.ok(clip.height>=190);
      await toggle.click();
      await changed(await pixels(),true);
      await page.setViewportSize({width:1426,height:900});
      console.log(line,'motion & pause OK');
    }
    await page.goto(base+'/enoden/');
    await canvas.waitFor();
    await page.locator('[data-dialog=env]').click();
    await page.locator('.lobby-choice[data-env=rain]').click();
    assert.equal(await hero.getAttribute('data-env'),'rain');
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await changed(await pixels(),false);
    await hero.scrollIntoViewIfNeeded();
    await changed(await pixels(),true);
    await toggle.click();
    await page.goto(base+'/ja/enoden/');
    await toggle.waitFor();
    assert.ok(await canvas.isHidden());
    await toggle.click();
    await canvas.waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('.motion-off').waitFor();
    await changed(await pixels(),false);
    await page.goto(base+'/en/hualien/');
    await toggle.waitFor();
    assert.ok(await canvas.isHidden());
    await toggle.click();
    await canvas.waitFor();
    await changed(await pixels(),true);
    assert.deepEqual(errors,[]);
    console.log('Weather, offscreen, reduced motion, persistence and languages OK');
  }finally{await browser.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1});
