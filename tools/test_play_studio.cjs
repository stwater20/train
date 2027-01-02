// Run against a fresh tools/play_local.mjs --port 8811.
// node tools/test_play_studio.cjs 8811 [screenshots] (ENGINE=chromium or webkit to select one)
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {mkdirSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const host='127.0.0.1:'+Number(process.argv[2]||8811);
const base='http://'+host+'/live/play/';
const dir=process.argv[3];
if(dir)mkdirSync(dir,{recursive:true});

async function wait(label,fn){
  for(const end=Date.now()+12000;Date.now()<end;){
    if(fn())return;
    await delay(40);
  }
  throw Error('Timeout: '+label);
}
async function phone(browser,errors,width,height){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
    locale:'zh-TW',deviceScaleFactor:2,serviceWorkers:'block'});
  const u={p,commands:[]};
  p.setDefaultTimeout(12000);
  // Keep share links in the test browser instead of changing the system clipboard.
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',
    {value:{writeText:async s=>{window.copied=s;}}}));
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()]);});
  p.on('console',m=>{if(/Shader Error|GL_INVALID|WebGL.*CONTEXT_LOST|view unavailable/i.test(m.text()))errors.push(m.text());});
  p.on('websocket',s=>{
    const ws=new URL(s.url());
    if(ws.host!==host||ws.pathname!=='/ws')return errors.push('unexpected connection '+ws.host);
    s.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='hello')u.id=m.id;
      if(m.type==='layout')u.l=m.layout;
      if(m.type==='error')errors.push(m.message);
    });
    s.on('framesent',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='layout')u.commands.push(m);
    });
  });
  return u;
}
async function enter(u,link){
  const {p}=u;
  if(p.url()!=='about:blank')await p.goto('about:blank');
  u.l=null;
  await p.goto(link||base+'#model');
  await p.waitForSelector('#modelTable[open] #modelCanvas');
  await wait('model room',()=>u.l&&u.id);
}
async function leave(u){
  await u.p.tap('#modelLeave');
  await u.p.waitForSelector('#modelEntry');
  await wait('exit model table',()=>u.l===null);
}

const frames=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function shot(p,label,scope='#modelTable'){
  await frames(p);
  const png=await p.screenshot({scale:'css'});
  if(dir)writeFileSync(join(dir,p.context().browser().browserType().name()+'-'+label+'.png'),png);
  const issues=await p.locator(scope).evaluate(root=>{
    const bad=[];
    if(root.scrollWidth>root.clientWidth+1)bad.push('sheet overflow');
    for(const b of root.querySelectorAll('button,input')){
      if(!b.getClientRects().length)continue;
      const r=b.getBoundingClientRect(),id=b.id||b.innerText;
      if(r.left<-.5||r.right>innerWidth+.5||b.scrollWidth>b.clientWidth+2)bad.push([id,'horizontal',r.left,r.width,b.scrollWidth]);
      if(root.id==='modelTable'&&(r.top<-.5||r.bottom>innerHeight+.5))bad.push([id,'vertical',r.top,r.height]);
      if(!b.disabled&&r.top>=0&&r.bottom<innerHeight&&!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        bad.push([id,'obscured']);
    }
    return bad;
  });
  assert.deepEqual(issues,[],label+' '+JSON.stringify(issues));
  return png;
}
async function cell(p,index){
  await frames(p);
  const pos=await p.locator('#modelCanvas').evaluate((c,i)=>{
    const d=c.dataset,dx=(i%12-5.5)*d.cellX,dz=(Math.floor(i/12)-3.5)*d.cellZ;
    const x=+d.centerX+(d.turn==='1'?-dz:dx),y=+d.centerY+(d.turn==='1'?dx:dz);
    return {x,y,covered:document.elementFromPoint(x,y)!==c};
  },index);
  assert.ok(!pos.covered,'unreachable cell '+index);
  await p.touchscreen.tap(pos.x,pos.y);
}
async function gear(p,key){
  await p.tap('#modelTabGear');
  await p.tap('#model'+key);
}

async function narrowScreens(p){
  for(const [width,height] of [[568,320],[320,568]]){
    await p.setViewportSize({width,height});
    await p.tap('#modelTabTrack');await frames(p);
    const turn=await p.getAttribute('#modelCanvas','data-turn');
    for(const tab of ['Gear','Control']){
      await p.tap('#modelTab'+tab);
      await shot(p,tab+'-'+width);
      assert.equal(await p.getAttribute('#modelCanvas','data-turn'),turn,tab+' rotated the board at '+width);
    }
    await gear(p,'Depot');
    await shot(p,'depot-'+width,'#modelDepotPanel');
    await p.tap('[data-car=tank]');
    await p.locator('#modelCouple').tap({trial:true});
    await p.tap('#modelDepotClose');
    await gear(p,'Scene');
    await shot(p,'scene-'+width);
    await p.tap('#modelView');
    await shot(p,'orbit-'+width);
    await p.tap('#modelTableView');
  }
  await p.setViewportSize({width:390,height:844});
}

async function brightness(p,image){
  return p.evaluate(async src=>{
    const photo=new Image();
    photo.src='data:image/png;base64,'+src;
    await photo.decode();
    const canvas=document.createElement('canvas');
    canvas.width=64;canvas.height=48;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(photo,0,photo.height*.25,photo.width,photo.height*.5,0,0,64,48);
    const pixels=ctx.getImageData(0,0,64,48).data;
    let sum=0;
    for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2];
    return sum/(64*48*3);
  },image.toString('base64'));
}

async function studio(a,b){
  const both=(label,test)=>wait(label,()=>[a,b].every(u=>u.l&&test(u.l)));
  await both('two builders',l=>l.people.length===2&&l.driver===a.id);
  await narrowScreens(a.p);
  await gear(a.p,'Depot');
  await a.p.tap('[data-car=steam]');
  await a.p.tap('[data-car=tank]');
  await shot(a.p,'depot','#modelDepotPanel');
  assert.equal(a.l.consist.length,3,'draft changed the actual train');
  await a.p.tap('#modelCouple');
  await both('steam and tank',l=>l.consist[0]==='steam'&&l.consist.at(-1)==='tank'&&l.freight);
  await gear(b.p,'Engineering');
  await b.p.tap('#modelDouble');
  await shot(b.p,'second-loop');
  await b.p.tap('#modelBuild');
  await both('second circuit',l=>l.tiles.filter(Boolean).length===48);
  await gear(b.p,'Engineering');
  for(const [item,i] of [['bridge',29],['tunnel',34],['turntable',17]]){
    await b.p.tap('#model'+item);await cell(b.p,i);
    await both(item,l=>l.structures[i]===item);
  }
  await b.p.tap('#modelrotate');await cell(b.p,17);
  await both('turntable vertical',l=>l.tiles[17]==='NS');
  await cell(b.p,17);
  await both('turntable horizontal',l=>l.tiles[17]==='EW');
  await b.p.setViewportSize({width:844,height:390});
  await gear(b.p,'Scene');
  await shot(b.p,'scenery');
  for(const [item,i] of [['home',41],['shop',42],['field',53],['trees',54],['station',55]]){
    await b.p.tap('#model'+item);await cell(b.p,i);
    await both(item,l=>l.decor[i]===item);
  }
  await gear(b.p,'Dispatch');
  await b.p.tap('#modelsignal');await cell(b.p,68);
  await both('automatic signal',l=>l.signals[68]==='auto');
  await cell(b.p,68);
  await both('red signal',l=>l.signals[68]==='red');
  await gear(a.p,'Dispatch');
  await a.p.tap('#modelExpress');
  await both('second train moving',l=>l.auto?.speed>0);
  await both('second train obeys the red signal',l=>l.auto?.waiting==='signal'&&l.auto.speed===0);
  await shot(a.p,'dispatch-red');
  await cell(b.p,68);
  await both('clear signal',l=>!l.signals[68]&&l.auto?.speed>0);
  await a.p.tap('#modelExpress');
  await both('retract auto train',l=>!l.auto);
  await cell(b.p,68);
  await both('restore automatic signal',l=>l.signals[68]==='auto');
  await a.p.tap('#modelView');
  await a.p.waitForSelector('#modelLight');
  await a.p.locator('#modelToast').waitFor({state:'hidden'});
  const sunset=await brightness(a.p,await shot(a.p,'diorama'));
  await a.p.tap('#modelLight');await a.p.waitForTimeout(400);
  const night=await brightness(a.p,await shot(a.p,'light'));
  assert.ok(night>8&&night<sunset-5,'expected rendered scene to darken at night '+JSON.stringify({night,sunset}));
  await a.p.tap('#modelSide');
  await shot(a.p,'trackside');
  await a.p.tap('#modelTableView');
  await a.p.waitForSelector('#modelTabGear');
}
async function saveAndShare(a,b){
  const name='縱谷線 · 第一版';
  await gear(a.p,'Works');
  await a.p.fill('#modelSaveName',name);
  await a.p.tap('#modelSaveNow');
  const first=a.p.locator('#modelSaveList article').first();
  assert.equal(await first.locator('strong').textContent(),name);
  await shot(a.p,'library','#modelSave');
  await first.locator('[data-op=link]').tap();
  const link=await a.p.evaluate(()=>window.copied);
  assert.ok(link.startsWith(base+'#model=N1')&&link.length<512);
  await first.locator('[data-op=load]').tap();
  assert.equal(await a.p.isVisible('#modelSaveConfirm'),false,'shared table offered replacement');
  await a.p.tap('#modelSaveClose');
  await leave(b);
  await enter(b,link);
  await b.p.waitForSelector('#modelIncoming article');
  assert.equal(b.commands.some(c=>c.action==='restore'),false,'link loaded without confirmation');
  await shot(b.p,'invitation','#modelSave');
  await b.p.tap('[data-op=import]');
  await b.p.waitForSelector('#modelSaveList article');
  await b.p.tap('#modelSaveClose');
  await leave(b);
  await wait('driver alone',()=>a.l.people.length===1);
  await gear(a.p,'Scene');await a.p.tap('#modelclear');await cell(a.p,41);
  await wait('new edit',()=>!a.l.decor[41]);
  const revision=a.l.revision;
  await gear(a.p,'Works');
  await first.locator('[data-op=load]').tap();
  await a.p.tap('#modelSaveCancel');
  assert.equal(a.l.revision,revision);
  await first.locator('[data-op=load]').tap();
  await shot(a.p,'replace','#modelSave');
  await a.p.tap('#modelConfirmSave');
  await wait('restored scene',()=>a.l.decor[41]==='home'&&a.l.revision===revision+1);
  assert.equal(a.l.driver,a.id);
  await leave(a);
  await enter(b,link);
  await b.p.waitForSelector('#modelIncoming article');
  assert.equal(b.l.tiles.filter(Boolean).length,28,'preview replaced demo');
  await b.p.tap('#modelIncoming [data-op=load]');
  await b.p.tap('#modelConfirmSave');
  await wait('restore on friend device',()=>b.l.decor[41]==='home');
  assert.equal(b.l.signals[68],'auto');
  assert.equal(b.l.structures[29],'bridge');
  assert.equal(b.l.consist[0],'steam');
  assert.equal(b.l.driver,b.id);
  await gear(b.p,'Works');
  await b.p.tap('#modelSaveList [data-op=delete]');
  await b.p.tap('#modelSaveCancel');
  assert.equal(await b.p.locator('#modelSaveList article').count(),1);
  await b.p.tap('#modelSaveList [data-op=delete]');
  await b.p.tap('#modelConfirmSave');
  assert.equal(await b.p.locator('#modelSaveList article').count(),0);
  await b.p.tap('#modelSaveClose');await leave(b);
}
async function run(engine){
  const browser=await engine.launch(engine===chromium?{channel:'chrome',args:['--enable-unsafe-swiftshader']}:{});
  const errors=[],users=[];
  try{
    const a=await phone(browser,errors,390,844),b=await phone(browser,errors,320,568);
    users.push(a,b);
    await enter(a,base+'#diorama');
    await a.p.waitForSelector('#modelOrbit[aria-pressed=true]');
    await shot(a.p,'direct-diorama');
    await a.p.tap('#modelTableView');
    await a.p.setViewportSize({width:365,height:700});
    await shot(a.p,'table-light-365');
    for(const next of ['夜色','晴日','夕照']){
      await a.p.tap('#modelLight');
      assert.equal(await a.p.innerText('#modelLight span'),next);
    }
    await enter(b);
    await b.p.tap('#modelTableView');
    await studio(a,b);
    await saveAndShare(a,b);
    await enter(a,base+'#model=valley');
    await a.p.waitForSelector('#modelIncoming article');
    assert.match(await a.p.innerText('#modelIncoming'),/花谷夜行/);
    assert.equal(a.l.tiles.filter(Boolean).length,28,'opening an example must not replace the public layout');
    await a.p.tap('#modelIncoming [data-op=load]');
    await a.p.tap('#modelConfirmSave');
    await wait('two-train example',()=>a.l?.auto&&a.l?.consist[0]==='steam'&&a.l?.structures[65]==='bridge');
    await a.p.tap('#modelView');
    await a.p.tap('#modelLight');
    await a.p.locator('#modelToast').waitFor({state:'hidden'});
    await shot(a.p,'valley');
    await leave(a);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'two builders, rolling stock, engineering, signals, automatic train, scenery, views, library and shared restore');
  }catch(e){
    console.error(errors);
    for(const [i,u] of users.entries()){
      console.error(i,(await u.p.innerText('body')).slice(-400),u.commands.slice(-2).map(m=>m.action));
      if(dir)await u.p.screenshot({path:join(dir,engine.name()+'-failed-'+i+'.png'),scale:'css'});
    }
    throw e;
  }finally{await browser.close();}
}
(async()=>{
  const engines=[chromium,webkit].filter(e=>!process.env.ENGINE||e.name()===process.env.ENGINE);
  assert.ok(engines.length,'set ENGINE to chromium or webkit');
  for(const engine of engines)await run(engine);
})().catch(e=>{console.error(e);process.exitCode=1;});
