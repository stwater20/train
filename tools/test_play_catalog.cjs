// Open each activity from the standalone landing page, before joining a table.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const dir=process.argv[3],base='http://127.0.0.1:'+Number(process.argv[2]||8913)+'/n-gauge/';
if(dir)mkdirSync(dir,{recursive:true});
async function run(engine){
  const browser=await ({chromium,webkit})[engine].launch(engine==='chromium'?{channel:'chrome'}:{});
  const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW',serviceWorkers:'block'});
  const errors=[],sockets=[];
  p.setDefaultTimeout(15000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  p.on('websocket',ws=>sockets.push(ws.url()));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const game=p.frameLocator('#ngGame');
  const tap=id=>game.locator('#'+id).tap();
  async function shot(name){
    await p.waitForTimeout(400);
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+name+'.png',scale:'css'});
  }
  try{
    await p.goto(base);
    await p.waitForSelector('#ngFilm.ready');
    await p.tap('.ngMore');
    await p.locator('.ngMode img').last().scrollIntoViewIfNeeded();
    await p.waitForFunction(()=>[...document.querySelectorAll('.ngMode img')].every(i=>i.naturalWidth>0));
    await p.locator('#guide').evaluate(el=>el.scrollIntoView());
    await shot('guide');
    assert.equal(await p.locator('.ngMode').count(),6);
    assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    for(const [mode,selector] of [['expo','#mxCanvas[aria-busy=false]'],['precision','#mpAdd'],['yard','#ydRight'],['dcc','#dcAll'],['collection','[data-box="1"]']]){
      await p.locator('.ngMode [data-ng='+mode+']').tap();
      await (mode==='expo'?p:game).locator(selector).waitFor();
      assert.equal(sockets.length,0,mode+' should not join a table');
      if(mode==='collection')break;
      await p.goBack();
      await p.waitForSelector('#ngFilm.ready');
    }
    await game.locator('#modelCollection [data-box="1"]').tap();
    await p.setViewportSize({width:568,height:320});
    for(const id of ['mcOpenBox','mcAll','mcTest','mcUse']){
      await shot('box-'+id);
      const rect=await game.locator('#'+id).boundingBox();
      assert.ok(rect.y>=0&&rect.y+rect.height<=320,id+' outside screen');
      await tap(id);
    }
    await p.setViewportSize({width:320,height:568});
    await game.locator('#modelCanvas[aria-busy=false]').waitFor();
    await game.locator('#modelToast').filter({hasText:/潮汐號/}).waitFor();
    assert.equal(sockets.length,1);
    await tap('modelMenu');await shot('menu');
    await tap('modelAudio');
    assert.ok(await game.locator('#lookSpeed').isHidden());
    await tap('silence');
    assert.equal(await game.locator('#musicLevel').inputValue(),'0');
    await tap('silence');await shot('audio');await tap('closePrefs');
    await tap('modelClose');await tap('modelLeave');
    await p.waitForSelector('#ngGame',{state:'detached'});
    await p.setViewportSize({width:844,height:390});
    await p.goto(base+'#cab');
    await game.locator('#modelCab[aria-pressed=true]').waitFor();
    await tap('modelTableView');await tap('modelManual');
    const part=game.locator('[data-tool="NE"]');
    await part.tap();
    const tip=game.locator('#modelTip');
    assert.ok(await tip.isVisible());
    assert.ok((await tip.textContent()).includes(await part.getAttribute('title')));
    await shot('build');
    await tap('modelMenu');await shot('landscape-menu');
    await p.setViewportSize({width:568,height:320});
    await tap('modelAudio');await shot('volume-wide');
    assert.ok(await game.locator('#preferences').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
    await tap('closePrefs');await tap('modelClose');await shot('build-small');
    await tap('modelLeave');
    await game.locator('#modelTable[data-camera=orbit]').waitFor();
    await tap('modelLeave');
    await p.waitForSelector('#ngGame',{state:'detached'});
    await p.goto(base+'#guide');
    await shot('mobile-cards');
    assert.ok((await p.locator('.ngMode').first().boundingBox()).height<260);
    await p.setViewportSize({width:1320,height:890});
    await p.goto(base+'#guide');
    await shot('catalog');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'catalog, solo links without seats, deploy, audio, cab and selected rail');
  }catch(e){await shot('catalog-error');throw e;}finally{await browser.close();}
}
(async()=>{for(const e of ['chromium','webkit'])await run(e);})().catch(e=>{console.error(e);process.exitCode=1;});
