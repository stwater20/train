'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const width of [390,1366,320,768]){
      const page=await browser.newPage({viewport:{width,height:width===320?620:840},locale:'zh-TW',
        reducedMotion:width===320?'reduce':'no-preference'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto((process.argv[2]||'http://127.0.0.1:8119')+'/thanks/',{waitUntil:'load'});
      await page.evaluate(()=>document.querySelector('.hero').decode());
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.equal(await page.getByRole('link',{name:'回首頁'}).getAttribute('href'),'/');
      assert.equal(await page.locator('.twitch').getAttribute('href'),'https://www.twitch.tv/xiexiegoodboy');
      const motion=page.locator('#motion');
      const playState=()=>page.locator('.open').evaluate(n=>getComputedStyle(n,"::after").animationPlayState);
      assert.equal(await playState(),width===320?'paused':'running');
      await motion.click();
      assert.equal(await playState(),width===320?'running':'paused');
      await motion.click();
      await page.locator('.open').click();
      await page.waitForFunction(()=>{
        const port=document.querySelector('#port');
        return document.activeElement===port&&Math.abs(port.getBoundingClientRect().top)<3;
      },null,{timeout:5000});
      await page.locator('.night').scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>!document.querySelector('.night').classList.contains('offscreen'));
      assert.equal(await page.locator('.express').evaluate(n=>getComputedStyle(n).animationPlayState),width===320?'paused':'running');
      const stamp=page.locator('#stamp');
      await stamp.click();
      assert.ok(await stamp.locator('.seal').isVisible());
      assert.equal(await stamp.getAttribute('aria-pressed'),'true');
      if(process.argv[3]){
        await page.waitForTimeout(500);
        await page.screenshot({fullPage:true,path:process.argv[3]+width+'.jpg',quality:90});
      }
      await stamp.click();
      assert.ok(!await stamp.locator('.seal').isVisible());
      assert.deepEqual(errors,[]);
      console.log(width,'OK');
      await page.close();
    }
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
