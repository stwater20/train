// node tools/test_kaohsiung.cjs [local origin] [optional screenshot directory]
'use strict';
const {chromium}=require('playwright');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8179';
const folder=process.argv[3];

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const errors=[];
    const page=await browser.newPage({serviceWorkers:'block',locale:'zh-TW',reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push([page.url(),e.message]));
    page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url());});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    page.setDefaultTimeout(12000);
    for(const lang of ['','/en','/ja'])for(const width of [390,1360]){
      await page.setViewportSize({width,height:844});
      const go=async url=>page.goto(base+lang+'/metro/'+url,{waitUntil:'load'});
      const snap=async key=>{
        const size=await page.evaluate(()=>document.documentElement.scrollWidth);
        assert.equal(size,width,page.url());
        if(folder)await page.screenshot({path:join(folder,(lang.slice(1)||'zh')+'-'+key+'-'+width+'.jpg'),quality:87});
      };
      await go('c/');
      await snap('line');
      assert.equal(await page.locator('.track li[data-code]').count(),38);
      assert.equal(await page.locator('#ride select[name=end]').inputValue(),'C1');
      assert.equal(await page.locator('.loop-dir :checked').inputValue(),'cw');
      await page.selectOption('#ride select[name=start]','C37');
      assert.match(await page.innerText('#ride output'),/\b1\b/);
      await page.locator('#ride .swap').click();
      assert.equal(await page.locator('.loop-dir :checked').inputValue(),'ccw');
      assert.match(await page.innerText('#ride output'),/\b1\b/);
      await page.check('input[value=cw]');
      assert.match(await page.innerText('#ride output'),/37/);
      await page.selectOption('#ride select[name=end]','C1');
      await page.check('input[value=ccw]');
      await page.locator('#ride .action').click();
      await page.waitForSelector('.metro-gate');
      assert.equal(new URL(page.url()).searchParams.get('dir'),'ccw');
      assert.equal(new URL(page.url()).pathname,lang+'/metro/drive/');
      assert.deepEqual(await page.evaluate(()=>[ROUTE.invalid,TRAIN.key,ROUTE.forward,STATIONS.length,STATIONS[1].code,STATIONS.at(-1).code,END]),[false,'urbos',false,39,'C37','C1',22102]);
      await snap('drive');
      await go('station/c1/');
      await snap('station');
      assert.deepEqual(await page.locator('.adjacent small').allTextContents(),['C37','C2']);
      assert.equal(await page.locator('.direction a.start').count(),2);
      await go('c/');
      await page.locator('.loop-rides a').last().click();
      await page.waitForSelector('.metro-gate');
      assert.deepEqual(await page.evaluate(()=>STATIONS.map(st=>st.code)),['C20','C21A','C21','C22']);
      assert.equal(await page.evaluate(()=>STATIONS.at(-1).plat),'L');
      if(width===1360){
        const ok=await page.evaluate(()=>{
          const path=METRO.lines.c.services[0];
          for(const start of path)for(const end of path){
            const get=dir=>metroRoute(ROUTES.tamsui,new URLSearchParams({line:'c',start,end,dir}));
            const a=get('cw'),b=get('ccw');
            if(a.key===b.key||a.stations.at(-1).pos+b.stations.at(-1).pos!==(start===end?44204:22102))throw Error(start+end);
            for(const r of [a,b]){
              if(r.stations.at(-1).code!==end||r.stations[0].code!==start||r.invalid)throw Error(r.key);
              if(new Set(r.stations.slice(1).map(s=>s.code)).size!==r.stations.length-1)throw Error(r.key);
            }
          }
          return true;
        });
        assert(ok);
      }
      console.log(lang||'/zh',width,'loop, direction, station and cab OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
