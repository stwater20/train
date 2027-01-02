// Integration test for the local DCC desk launched from the model room.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const dir=process.argv[3],base='http://127.0.0.1:'+Number(process.argv[2]||8908);
if(dir)require('node:fs').mkdirSync(dir,{recursive:true});
async function run(engine){
  const browser=await ({chromium,webkit})[engine].launch(engine==='chromium'?{channel:'chrome'}:{});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW',serviceWorkers:'block'});
  const errors=[];
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const game=p.frameLocator('#ngGame');
  const tap=id=>game.locator('#'+id).tap();
  async function img(name){
    await p.waitForTimeout(1200);
    await game.locator("#dcCanvas").evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+name+'.png',scale:'css'});
  }
  try{
    await p.goto(base+'/n-gauge/#model');
    await game.locator('#modelCanvas[aria-busy=false]').waitFor();
    await tap('modelMenu');await tap('modelDCCEntry');
    await game.locator('#dcCanvas').waitFor();await img('open');
    await tap('dcAll');assert.match(await game.locator('#dcMessage').innerText(),/亮色/);await tap('dcFollow');
    await p.setViewportSize({width:320,height:568});await img('follow');
    await game.locator('.dcTab').nth(1).tap();
    const before=await game.locator('#dcF0').getAttribute('aria-pressed');
    await tap('dcF0');await tap('dcF2');assert.match(await game.locator('#dcMessage').innerText(),/08 號 · 鳴笛/);
    assert.notEqual(await game.locator('#dcF0').getAttribute('aria-pressed'),before);
    await tap('dcEStop');await tap('dcSetup');
    await game.locator('#dcForm [name=cars]').selectOption('12');
    assert.ok((await game.locator('#dcForm [name=cars]').boundingBox()).height>=44);
    await img('options');
    await game.locator('#dcForm [name=dwell]').fill('12');await tap('dcSave');
    assert.match(await game.locator('#dcTarget').innerText(),/12 輛/);
    await tap('dcFollow');await img('long-freight');
    await game.locator('.dcTab').first().tap();
    await tap('dcSetup');await game.locator('#dcForm [name=cars]').selectOption('1');
    await p.setViewportSize({width:568,height:320});await img('options-wide');
    await tap('dcSave');await tap('dcReverse');await tap('dcFollow');await tap('dcGo');
    await img('single');
    await tap('dcSetup');
    assert.ok(await game.locator('#dcForm [name=cars]').isDisabled());
    await tap('dcCancel');
    await tap('dcBack');await tap('modelMenu');await tap('modelDCCEntry');
    await game.locator('.dcTab').nth(1).tap();await tap('dcSetup');
    assert.equal(await game.locator('#dcForm [name=dwell]').inputValue(),'12');
    assert.equal(await game.locator('#dcForm [name=cars]').inputValue(),'12');
    await tap('dcCancel');await tap('dcBack');
    await game.locator('#modelMenu').waitFor();
    // Restart with an opposing pair and no programmed station pauses.
    await p.evaluate(()=>localStorage.setItem('rail-play-dcc/1',JSON.stringify({
      trains:[{cruise:126,stops:0,cars:12},{cruise:126,stops:0,reverse:true,cars:12}]
    })));
    await p.reload();await game.locator('#modelCanvas[aria-busy=false]').waitFor();
    await tap('modelMenu');await tap('modelDCCEntry');await tap('dcAll');
    await game.locator('#dcGo').filter({hasText:'換向發車'}).waitFor({timeout:45000});
    await img('opposed');await tap('dcGo');
    await game.locator('#dcGo').filter({hasText:'停車'}).waitFor();
    await tap('dcBack');
    assert.deepEqual(errors,[]);
    console.log(engine,'PASS DCC two trains, follow, light, horn, stop and saved dwell');
  }catch(e){await img('error');throw e;}finally{await browser.close();}
}
(async()=>{for(const e of ['chromium','webkit'])await run(e);})().catch(e=>{console.error(e);process.exitCode=1;});
