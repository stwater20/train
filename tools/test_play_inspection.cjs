// Start a clean local table with node tools/play_local.mjs --port 8937 first.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:'+Number(process.argv[2]||8937),dir=process.argv[3];
if(dir)require('node:fs').mkdirSync(dir,{recursive:true});
async function run(engine){
  const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  const errors=[];
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  p.setDefaultTimeout(11000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(/Shader Error|GL_INVALID|CONTEXT_LOST/.test(m.text()))errors.push(m.text());});
  let board;
  p.on('websocket',s=>s.on('framereceived',({payload})=>{
    const m=JSON.parse(payload);
    if(m.type==='layout')board=m.layout;
    if(m.type==='error')errors.push(m.message);
  }));
  async function until(cond){
    for(let i=0;i<120&&!errors.length;i++){
      if(cond(board))return;
      await p.waitForTimeout(60);
    }
    assert.fail(cond+' '+errors.join(' '));
  }
  const tap=id=>p.tap('#'+id);
  async function shot(name){
    await p.waitForTimeout(250);
    if(dir)await p.screenshot({path:dir+'/'+engine.name()+'-'+name+'.png',scale:'css'});
  }
  async function cell(index){
    await p.waitForTimeout(150);
    const [x,y]=await p.locator('#modelCanvas').evaluate((c,i)=>{
      const d=c.dataset;
      const dx=(i%12-5.5)*d.cellX,dz=(Math.floor(i/12)-3.5)*d.cellZ;
      return [+d.centerX+(d.turn==='1'?-dz:dx),+d.centerY+(d.turn==='1'?dx:dz)];
    },index);
    await p.touchscreen.tap(x,y);
  }
  try{
    await p.goto(base+'/live/play/#model');
    await p.waitForSelector('#modelCanvas[aria-busy=false]');
    await tap('modelTableView');
    await p.tap('[data-tool="erase"]');await cell(17);
    await until(l=>l?.tiles[17]===0);
    await tap('modelUndo');await until(l=>l.tiles[17]==='EW');
    await cell(17);await until(l=>l.tiles[17]===0);
    await tap('modelRoute');
    assert.match(await p.innerText('#miSummary'),/0 條可環行 · 2 個未接軌端/);
    assert.match(await p.innerText('#miAddress'),/1 \/ 1.*F2/);
    for(const [width,height] of [[320,568],[568,320],[844,390],[1280,800],[390,844]]){
      await p.setViewportSize({width,height});await shot('repair-'+width);
      for(const id of ['miClose','miLocate','miRepair']){
        assert.ok(await p.locator('#'+id).evaluate(el=>{
          const r=el.getBoundingClientRect();
          return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>=43&&r.height>=43&&
            el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }),id+' '+width);
      }
    }
    await tap('miLocate');await p.waitForSelector('#modelCanvas[data-focus-cell="17"]');await shot('location');
    await tap('modelRoute');await tap('miRepair');
    await until(l=>l.tiles[17]==='EW');
    await p.locator('#miSummary').filter({hasText:'1 條可環行'}).waitFor();
    assert.ok(await p.isHidden('#miRepair'));
    await shot('repaired');await tap('miClose');await tap('modelFit');
    await tap('modelTabGear');await tap('modelDispatch');await tap('modelsignal');
    await cell(17);await until(l=>l.signals[17]==='auto');
    await cell(17);await until(l=>l.signals[17]==='red');
    await tap('modelMenu');await tap('modelInspect');await shot('signal');
    assert.equal(await p.innerText('#miRepair'),'切回自動');
    await tap('miRepair');await until(l=>l.signals[17]==='auto');
    await tap('miLoop');await p.waitForSelector('#modelBuild');
    assert.equal(board.tiles[26],0);
    await tap('modelBuild');await until(l=>l.tiles[26]==='ES');
    await tap('modelRoute');await p.locator('#miSummary').filter({hasText:'2 條可環行'}).waitFor();
    await tap('miClose');await tap('modelCab');
    await p.setViewportSize({width:568,height:320});await shot('cab');
    const canvas=p.locator('#modelCanvas'),before=await canvas.boundingBox();
    await tap('modelFocus');await shot('focused');
    const after=await canvas.boundingBox();
    assert.ok(after.height>before.height+65);
    await p.touchscreen.tap(after.x+after.width*.50,after.y+after.height*.30);
    await tap('modelFocus');await p.waitForSelector('#modelCab');await tap('modelCab');
    await tap('modelLeave');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'undo, map, repair, automatic block release, second loop and cab focus');
  }catch(e){await shot('failure');throw e;}finally{await b.close();}
}
(async()=>{for(const e of [chromium,webkit])await run(e);})().catch(e=>{console.error(e);process.exitCode=1});
