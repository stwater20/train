// Start tools/play_local.mjs --port 8891, then run this with the same port.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {mkdirSync}=require('node:fs');
const {setTimeout:delay}=require('node:timers/promises');
const dir=process.argv[3],base='http://127.0.0.1:'+Number(process.argv[2]||8891)+'/live/play/';
if(dir)mkdirSync(dir,{recursive:true});
async function wait(label,ready){
  for(let i=0;i<180;i++){if(ready())return;await delay(80);}
  throw Error('Timeout '+label);
}
async function phone(browser,url,width,height,errors){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW',serviceWorkers:'block'});
  const u={p};
  p.setDefaultTimeout(13000);
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}}));
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  p.on('console',m=>{if(/Shader Error|GL_INVALID|WebGL.*CONTEXT_LOST|view unavailable/i.test(m.text()))errors.push(m.text());});
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const m=JSON.parse(payload);
    if(m.type==='layout')u.board=m.layout;
    if(m.type==='error'){console.error(m.message);errors.push(m.message);}
  }));
  await p.goto(url);
  await p.waitForSelector('#modelCanvas[aria-busy=false]');
  await wait('joined',()=>u.board);
  return u;
}
async function size(p,width,height){
  await p.setViewportSize({width,height});
  await delay(260);
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.mtHead,.mtFoot,.mtCinema,#modelRoomPanel section')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(x=>x.id||x.className)),[]);
}
async function check(engine){
  const browser=await ({chromium,webkit})[engine].launch(engine==='chromium'?{channel:'chrome'}:{});
  const errors=[];
  let p;
  async function shot(name){
    await delay(420);
    if(dir&&p)await p.screenshot({path:dir+'/'+engine+'-'+name+'.png',scale:'css'});
  }
  try{
    const a=await phone(browser,base+'#model',390,844,errors);
    p=a.p;
    const tap=id=>p.tap('#'+id);
    await shot('home');
    await tap('modelRooms');await tap('mrClose');
    await tap('modelRooms');await p.touchscreen.tap(5,5);
    await p.waitForSelector('#modelRoomPanel',{state:'hidden'});
    await tap('modelRooms');await tap('mrNew');
    await p.fill('#mrName','太魯閣 · 一起玩');
    await tap('mrClone');await tap('mrCreate');
    await wait('created',()=>a.board?.revision>0&&p.url().includes('model-room'));
    console.log(engine,'created clone');
    await tap('modelRooms');
    await shot('private');
    await tap('mrInvite');
    const invite=await p.evaluate(()=>window.copied);
    assert.equal(invite,p.url());
    const b=await phone(browser,invite,320,568,errors);
    await wait('invited',()=>a.board?.people.length===2);
    await p.waitForFunction(()=>document.querySelector('#mrSize').textContent.includes('2 人'));
    assert.match(await p.textContent('#mrInvite'),/已複製/);
    for(const rows of [12,16,20,24,28,32,36,40]){
      await tap('mrExpand');
      if(rows===16)await tap('mrEmpty');
      await size(p,rows===12?390:rows===16?568:320,rows===12?844:rows===16?320:568);
      await shot('preview-'+rows);
      await tap('mrInstall');
      await wait('new section',()=>[a,b].every(u=>u.board?.tiles.length===rows*12));
      assert.equal(!!a.board.tiles[(rows-4)*12+1],rows!==16);
      await p.waitForSelector('#modelTable[data-camera=table]');
      await shot('table-'+rows);
      if(rows<40){await tap('modelMenu');await tap('modelOpenRooms');}
    }
    console.log(engine,'eight expansions');
    await tap('modelLeave');await tap('modelLandscape');
    await tap('modeltrees');await tap('modelFit');
    await delay(350);
    const xy=await p.locator('#modelCanvas').evaluate(canvas=>{
      const d=canvas.dataset,dx=5.5*d.cellX,dz=19.5*d.cellZ;
      return [+d.centerX+(d.turn==='1'?-dz:dx),+d.centerY+(d.turn==='1'?dx:dz)];
    });
    await p.touchscreen.tap(...xy);
    await wait('scenery',()=>b.board?.decor?.[479]==='trees');
    await b.p.close();
    await tap('modelMenu');await tap('modelMyWorks');await tap('modelShareNow');
    const code=await p.evaluate(()=>window.copied);
    assert.ok(code.startsWith(base+'#model=N4')&&!code.includes('room='));
    await tap('modelSaveClose');await tap('modelView');await tap('modelRooms');
    await tap('mrPublic');
    await wait('public untouched',()=>a.board?.tiles.length===96);
    await tap('modelRooms');
    assert.match(await p.textContent('#mrRecent'),/太魯閣/);
    await p.tap('#mrRecent button');
    await wait('revisited',()=>a.board?.decor?.[479]==='trees');
    await p.reload();
    await p.waitForSelector('#modelCanvas[data-rows="40"][aria-busy=false]');
    await shot('revisited');
    await p.close();
    const c=await phone(browser,code,390,844,errors);
    p=c.p;
    await p.tap('#modelIncoming [data-op=load]');
    await wait('blueprint into new room',()=>c.board?.decor?.[479]==='trees');
    assert.notEqual(p.url(),invite);
    await p.tap('#modelRooms');await p.tap('#mrJump');await p.tap('#mrBlocks button:last-child');
    await p.waitForSelector('#modelTable[data-camera=table]');await shot('last-block');
    await tap('modelMenu');await tap('modelOpenRooms');await tap('mrPublic');
    await wait('back to public',()=>c.board?.tiles.length===96);
    await tap('modelRooms');await tap('mrExpand');await tap('mrInstall');
    await wait('public extended',()=>c.board?.tiles.length===144);
    await tap('modelMenu');await tap('modelExitRoom');
    await wait('public left',()=>c.board===null);
    assert.deepEqual(errors,[]);
    console.log(engine,'OK private invite / expand / decor / return / N4 snapshot');
  }catch(e){await shot('error');throw e;}
  finally{await browser.close();}
}
(async()=>{for(const engine of process.env.ENGINE?[process.env.ENGINE]:['chromium','webkit'])await check(engine);})().catch(e=>{console.error(e);process.exitCode=1;});
