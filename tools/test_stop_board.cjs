// node tools/test_stop_board.cjs [local origin]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:320,height:720},locale:'zh-TW',hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL/i.test(m.text()))errors.push(m.text().slice(0,150))});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  page.setDefaultTimeout(9000);
  const lines=['haneda','hualien','keiyo','shinkansen','enoden','airport','alishan','chuo','thsr','pingxi','tamsui','keikyu','yamanote'];
  for(const prefix of ['','en/','ja/']){
    for(const line of lines){
      const path=prefix+line+'/';
      await page.goto(base+'/'+path,{waitUntil:'domcontentloaded'});
      await page.locator('[data-stop-index]').first().waitFor({state:'attached'});
      const data=await page.evaluate(()=>{
        const buttons=Array.from(document.querySelectorAll('[data-stop-index]'));
        const labels=buttons.map(button=>button.querySelector('span').textContent);
        const list=Array.from(document.querySelectorAll('#game-stops li'),el=>el.textContent);
        const checks=buttons.map((button,i)=>{
          button.click();
          const panel=document.getElementById('stopReading');
          if(panel.hidden||panel.parentElement!==button.parentElement||
             panel.querySelector('.stop-trial')?.dataset.trialIndex!==String(i||1)||
             !panel.querySelector('h3').textContent.includes(stName(STATIONS[i]))||
             /NaN|undefined|null/.test(panel.innerText)||
             panel.scrollWidth>panel.clientWidth+1||button.scrollWidth>button.clientWidth+1)
            return [i,button.scrollWidth,button.clientWidth,panel.scrollWidth,panel.clientWidth,panel.innerText.slice(0,120)];
        }).filter(Boolean);
        return {labels,list,checks,count:STATIONS.length};
      });
      assert.equal(data.count,data.labels.length,path);
      assert.deepEqual(data.checks,[],path);
      assert.deepEqual(data.list,data.labels,'SEO and game stops: '+path);
    }
    console.log(prefix||'zh',lines.length,'routes and station panels OK');
  }
  await page.goto(base+'/hualien/?extended=1',{waitUntil:'domcontentloaded'});
  const last=page.locator('[data-stop-index="5"]');
  await last.tap();
  const pane=page.locator('#stopReading');
  assert.match(await pane.innerText(),/豐田/);
  await page.setViewportSize({width:1120,height:720});
  await page.locator('.stop-board > #stopReading:visible').waitFor();
  assert.match(await pane.innerText(),/豐田/);
  await page.setViewportSize({width:390,height:844});
  await page.locator('li > #stopReading:visible').waitFor();
  await last.tap();assert.ok(await pane.isHidden());
  await page.setViewportSize({width:1120,height:720});
  await page.locator('.stop-board > #stopReading:visible').waitFor();
  await page.locator('[data-stop-index="2"]').click();
  await page.evaluate(()=>{frame=()=>{};sfxOn=voiceOn=false;});
  await page.locator('.stop-trial').click();
  await page.waitForFunction(()=>S.practice&&S.next===2&&S.phase==='run'&&!!R3,null,{timeout:35000});
  assert.deepEqual(errors,[]);
  console.log('Hualien–Fengtian expand, collapse, rotation and Zhixue stop practice OK');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
