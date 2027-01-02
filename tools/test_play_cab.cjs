// Full length formation and the projected handles, using a fresh local table.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const dir=process.argv[3],base='http://127.0.0.1:'+Number(process.argv[2]||8932);
if(dir)require('node:fs').mkdirSync(dir,{recursive:true});
async function run(engine){
  const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,locale:'zh-TW'});
  p.setDefaultTimeout(13000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(/Shader Error|GL_INVALID|WebGL.*CONTEXT_LOST/.test(m.text()))errors.push(m.text());});
  let board;
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const m=JSON.parse(payload);
    if(m.type==='layout')board=m.layout;
    if(m.type==='error')errors.push(m.message);
  }));
  const g=p.frameLocator('#ngGame'),hit=selector=>g.locator(selector).tap();
  const shot=async name=>{
    await p.waitForTimeout(350);
    if(dir)await p.screenshot({path:dir+'/'+engine.name()+'-cab-'+name+'.png',scale:'css'});
  };
  async function until(label,test){
    for(let n=0;n<140;n++){
      if(test(board))return;
      if(errors.length)break;
      await p.waitForTimeout(65);
    }
    throw Error(label+' '+errors.join(' '));
  }
  try{
    await p.goto(base+'/n-gauge/#cab');
    await g.locator('#modelCab[aria-pressed=true]').waitFor();
    await hit('#modelGarage');await hit('#mgList [data-op=edit]');await hit('[data-cars="12"]');await hit('#modelCouple');
    await until('full train on original track',l=>l?.consist.length===12&&l.trains.length===0);
    await shot('engine');
    const r=await g.locator('#modelCanvas').boundingBox();
    const lever=x=>p.touchscreen.tap(r.x+x*r.width,r.y+.78*r.height);
    await lever(.885);
    await until('throttle',l=>l?.level===1&&l.speed>0);
    await shot('rolling');await lever(.115);await until('stop',l=>!l.level&&!l.speed);
    await hit('#modelReverse');await until('reverse',l=>l.reverse);
    await hit('#modelLight');await shot('reverse');
    await hit('#modelCab');await hit('#modelWhole');
    assert.equal(await g.locator('#modelWhole').getAttribute('aria-pressed'),'true');
    await hit('#modelPower');await until('backing',l=>l.reverse&&l.speed>0);
    for(const [width,height] of [[320,568],[568,320],[844,390],[1280,800]]){
      await p.setViewportSize({width,height});await shot('full-'+width);
      const rect=await g.locator('#modelWhole').boundingBox();
      assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1);
    }
    await hit('#modelBrake');await until('parked',l=>!l.level&&!l.speed);
    await hit('#modelCab');await shot('wide');
    await hit('#modelLeave');await p.waitForSelector('#ngGame',{state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'12-car train, physical power and brake, reverse, night and full train camera');
  }catch(e){await shot('failure');throw e;}finally{await b.close();}
}
(async()=>{for(const e of [chromium,webkit])await run(e);})().catch(e=>{console.error(e);process.exitCode=1});
