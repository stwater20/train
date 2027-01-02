// A visitor opening a snapshot must not take a seat at the builder's table.
const {chromium,webkit}=require('playwright');
const {mkdirSync}=require('node:fs');
const assert=require('node:assert/strict');
const dir=process.argv[3],base='http://127.0.0.1:'+Number(process.argv[2]||8912);
if(dir)mkdirSync(dir,{recursive:true});
async function run(engine){
  const browser=await ({chromium,webkit})[engine].launch(engine==='chromium'?{channel:'chrome'}:{});
  const errors=[];
  async function phone(width){
    const p=await browser.newPage({viewport:{width,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW',serviceWorkers:'block'});
    p.setDefaultTimeout(13000);
    p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    return p;
  }
  const shot=async(p,name)=>{
    await p.waitForTimeout(660);
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+name+'.png',scale:'css'});
  };
  const host=await phone(390),guest=await phone(320);
  try{
    await host.goto(base+'/n-gauge/#model');
    const game=host.frameLocator('#ngGame'),tap=id=>game.locator('#'+id).tap();
    await game.locator('#modelCanvas[aria-busy=false]').waitFor();
    await tap('modelRooms');await tap('mrNew');await tap('mrCreate');
    await host.waitForURL(/#model-room=[a-f0-9]{32}/);
    await tap('modelMenu');await tap('modelExpoEntry');await game.locator('#mxCanvas[aria-busy=false]').waitFor();
    await shot(host,'curated');
    await tap('mxNext');await tap('mxNext');await tap('mxPhoto');
    await game.locator('#mxDownload').waitFor();
    await shot(host,'card');await tap('mxBack');await tap('mxPublish');await tap('mxConfirm');
    const url=await game.locator('#mxUrl').inputValue();
    assert.ok(url.startsWith(base+'/n-gauge/#exhibit=N1'));
    assert.ok(!url.includes('room'));
    const sockets=[];guest.on('websocket',s=>sockets.push(s.url()));
    await guest.goto(url);await guest.waitForSelector('#mxCanvas[aria-busy=false]');
    await shot(guest,'guest');
    assert.equal(sockets.length,0);
    await guest.tap('#mxFavorite');await guest.tap('#mxCopy');
    await guest.frameLocator('#ngGame').locator('#modelIncoming [data-op=load]').waitFor();
    assert.equal(sockets.length,1);assert.ok(!sockets[0].includes('room='));
    assert.deepEqual(errors,[]);
    console.log(engine,'PASS exhibition, photo, private snapshot, read-only visit, copy');
  }catch(e){await shot(guest,'failure');await shot(host,'host-error');throw e;}
  finally{await browser.close();}
}
(async()=>{for(const e of ['chromium','webkit'])await run(e);})().catch(e=>{console.error(e);process.exitCode=1;});
