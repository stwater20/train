// Run using tools/play_local.mjs, so private room URLs and audio stay local.
const {chromium,webkit}=require('playwright');
const {mkdirSync}=require('node:fs');
const assert=require('node:assert/strict');
const dir=process.argv[3],base='http://127.0.0.1:'+Number(process.argv[2]||8901);
if(dir)mkdirSync(dir,{recursive:true});
async function run(engine){
  const browser=await ({chromium,webkit})[engine].launch(engine==='chromium'?{channel:'chrome'}:{});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW',serviceWorkers:'block'});
  const errors=[];
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  p.on('response',r=>{if(r.status()>=400){errors.push(r.url());console.error('resource',r.status(),r.url());}});
  p.on('console',m=>{if(/Shader Error|GL_INVALID|WebGL.*CONTEXT_LOST|unavailable/i.test(m.text())){console.error(p.url().split('#')[0],m.text().slice(0,200));errors.push(m.text());}});
  const game=p.frameLocator('#ngGame');
  const tap=id=>game.locator('#'+id).tap();
  const img=async name=>{if(dir)await p.screenshot({path:dir+'/'+engine+'-'+name+'.png',scale:'css'});};
  async function open(section,lang=''){
    await p.goto(base+'/'+lang+'n-gauge/');
    await p.waitForSelector('#ngFilm.ready');
    await p.waitForTimeout(850);
    await img(section+(lang.slice(0,2)||'zh'));
    await p.tap('.ngCopy [data-ng='+section+']');
    await game.locator(section==='precision'?'#mpAdd':'#modelCanvas[aria-busy=false]').waitFor();
  }
  try{
    await open('model');await tap('modelMenu');await tap('modelYardEntry');
    await game.locator('#ydRight:enabled').waitFor();
    await p.waitForTimeout(450);await img('yard');
    await tap('ydRight');
    await game.locator('#ydCut:enabled').waitFor({timeout:36000});
    await tap('ydBack');
    await tap('modelRooms');await tap('mrNew');await tap('mrCreate');
    await p.waitForURL(/#model-room=[a-f0-9]{32}/);
    const invite=p.url();
    await p.reload();await game.locator('#modelCanvas[aria-busy=false]').waitFor();
    await tap('modelLeave');await p.waitForSelector('#ngGame',{state:'detached'});
    assert.notEqual(p.url(),invite);
    await p.waitForSelector('#ngFilm.ready');
    await p.setViewportSize({width:320,height:568});await open('precision','en/');
    await tap('mpAdd');await tap('mpExit');await tap('modelLeave');
    await p.waitForSelector('#ngGame',{state:'detached'});
    await p.waitForSelector('#ngFilm.ready');
    await p.setViewportSize({width:1280,height:760});await open('model','ja/');
    await p.goBack();await p.waitForSelector('#ngGame',{state:'detached'});
    await p.emulateMedia({reducedMotion:'reduce'});await p.goto(base+'/n-gauge/');
    await p.waitForTimeout(650);await img('reduced');
    assert.equal(await p.locator('#ngFilm.ready').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'opening, yard, private deep link, precision, return, reduced motion');
  }catch(e){await img('failure');throw e;}finally{await browser.close();}
}
(async()=>{for(const e of ['chromium','webkit'])await run(e);})().catch(e=>{console.error(e);process.exitCode=1;});
