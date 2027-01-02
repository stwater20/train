// Start a fresh node tools/play_local.mjs --port 8811 first.
// node tools/test_play_garage.cjs 8811 [screenshot-dir]
// Set ENGINE=chromium or ENGINE=webkit to run a single browser.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const host='127.0.0.1:'+Number(process.argv[2]||8811);
const base='http://'+host+'/live/play/';
const dir=process.argv[3];
if(dir)mkdirSync(dir,{recursive:true});

async function wait(label,ready){
  const end=Date.now()+15000;
  while(Date.now()<end){
    if(ready())return;
    await delay(40);
  }
  throw Error('Timeout: '+label);
}
const frames=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));

async function player(browser,width,height,errors){
  // browser.newPage creates a separate context for each phone, including its garage.
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
    locale:'zh-TW',deviceScaleFactor:2,serviceWorkers:'block'});
  const user={p,commands:[]};
  p.setDefaultTimeout(15000);
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
    value:{writeText:async text=>{window.copied=text;}}
  }));
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()]);});
  p.on('console',m=>{
    if(/Shader Error|GL_INVALID|WebGL.*CONTEXT_LOST|view unavailable/i.test(m.text()))errors.push(m.text());
  });
  p.on('websocket',socket=>{
    const url=new URL(socket.url());
    if(url.host!==host||url.pathname!=='/ws')return errors.push('unexpected server '+url.host);
    socket.on('framesent',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='layout')user.commands.push(m);
    });
    socket.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='hello')user.id=m.id;
      if(m.type==='layout')user.l=m.layout;
      if(m.type==='error')errors.push(m.message);
    });
  });
  await p.goto(base+'#model');
  await p.waitForSelector('#modelTable[open] #modelCanvas');
  await wait('connected to table',()=>user.id&&user.l);
  assert.equal(user.commands.find(m=>m.action==='join')?.v,4);
  await p.waitForSelector('#modelOrbit[aria-pressed=true]');
  await p.waitForSelector('#modelCanvas[aria-busy=false]');
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource')
    .some(r=>r.name.includes('/first-person.mjs'))),false,'model link loaded a second 3D view');
  await picture(p,'welcome-'+width,true);
  if(user.l.driver===user.id){
    await p.tap('#modelPower');
    await wait('one tap to depart',()=>user.l.speed>0);
    await p.tap('#modelBrake');
    await wait('stopped',()=>!user.l.level&&!user.l.speed);
  }
  await p.tap('#modelTableView');
  return user;
}

async function picture(p,label,scene=false){
  await frames(p);
  const name=p.context().browser().browserType().name()+'-'+label+'.png';
  const png=await p.screenshot({scale:'css',path:dir?join(dir,name):undefined});
  if(!scene)return;
  // Sample just the canvas. A visible toolbar must not pass a blank WebGL test.
  const contrast=await p.locator('#modelCanvas').evaluate(async (canvas,src)=>{
    const image=new Image();image.src='data:image/png;base64,'+src;await image.decode();
    const r=canvas.getBoundingClientRect(),c=document.createElement('canvas');
    c.width=64;c.height=48;
    const g=c.getContext('2d');
    g.drawImage(image,r.x,r.y,r.width,r.height,0,0,c.width,c.height);
    const pixels=g.getImageData(0,0,c.width,c.height).data;
    let lo=255,hi=0;
    for(let i=0;i<pixels.length;i+=4){
      const v=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
      lo=Math.min(lo,v);hi=Math.max(hi,v);
    }
    return hi-lo;
  },png.toString('base64'));
  assert.ok(contrast>20,label+' scene is blank');
}

async function openGarage(p){
  await p.tap('#modelGarage');
  await p.waitForSelector('#modelGaragePanel[open] #mgOptions [aria-pressed=true]');
}
const control=(op,key)=>'#mgList [data-op="'+op+'"][data-key="'+key+'"]';
async function garageAction(p,op,key){
  await openGarage(p);
  await p.tap(control(op,key));
  await p.waitForSelector('#modelGaragePanel',{state:'hidden'});
}
async function inspectGarage(p,width,height){
  await p.setViewportSize({width,height});
  await openGarage(p);
  await picture(p,'garage-'+width+'x'+height);
  const panel=p.locator('#modelGaragePanel');
  const problems=await panel.evaluate(dialog=>{
    const bad=[];
    const r=dialog.getBoundingClientRect();
    if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)bad.push('dialog clipped');
    for(const el of [dialog,...dialog.querySelectorAll('.mgBody,.mgRow,button')]){
      if(!el.getClientRects().length)continue;
      if(el.scrollWidth>el.clientWidth+2)bad.push('overflow '+(el.id||el.className||el.innerText));
      if(el.tagName==='BUTTON'&&el.getBoundingClientRect().width<32)bad.push('tiny '+el.innerText);
    }
    return bad;
  });
  assert.deepEqual(problems,[],width+'px garage');
  const scroll=await panel.locator('.mgBody').evaluate(el=>{
    const range=el.scrollHeight-el.clientHeight;
    el.scrollTop=range;
    return {range,position:el.scrollTop,overflow:getComputedStyle(el).overflowY};
  });
  // The two-column landscape layout fits on one screen for small fleets.
  if(scroll.range<=1){
    assert.ok(await panel.locator('#mgNote').evaluate(el=>{
      const r=el.getBoundingClientRect(),box=el.closest('.mgBody').getBoundingClientRect();
      return r.top>=box.top-1&&r.bottom<=box.bottom+1;
    }),'last instruction must be visible if there is no scroll range');
  }
  if(scroll.range>1){
    assert.match(scroll.overflow,/^(auto|scroll)$/);
    assert.ok(Math.abs(scroll.position-scroll.range)<2,'garage cannot scroll to bottom');
    await picture(p,'garage-bottom-'+width);
  }
  await p.locator('#mgShared').tap({trial:true});
  await p.locator('#mgPlace').tap({trial:true});
  await p.tap('#mgClose');
}
async function cell(p,i){
  await frames(p);
  const point=await p.locator('#modelCanvas').evaluate((canvas,index)=>{
    const d=canvas.dataset,dx=(index%12-5.5)*d.cellX,dz=(Math.floor(index/12)-3.5)*d.cellZ;
    const x=+d.centerX+(d.turn==='1'?-dz:dx),y=+d.centerY+(d.turn==='1'?dx:dz);
    return {x,y,open:document.elementFromPoint(x,y)===canvas};
  },i);
  assert.ok(point.open,'blocked cell '+i);
  await p.touchscreen.tap(point.x,point.y);
}
async function workshop(p,section){
  await p.tap('#modelTabGear');
  await p.tap('#model'+section);
}
async function share(p,personal){
  await workshop(p,'Works');
  await p.waitForSelector('#modelSave[open]');
  assert.equal(await p.isVisible('#modelPrivateNotice'),personal);
  await p.tap('#modelShareNow');
  await p.waitForFunction(()=>!!window.copied);
  const url=await p.evaluate(()=>window.copied);
  assert.ok(url.startsWith(base+'#model='+(personal?'N1':'N2')),url);
  const {decodeBlueprint}=await import('../live/play/blueprint.mjs');
  const saved=decodeBlueprint(new URL(url).hash.slice(7));
  assert.ok(saved);
  assert.equal(saved.trains.length,personal?0:1);
  if(!personal)assert.deepEqual(saved.trains[0].consist,['steam','coach','coach','tank']);
  await p.tap('#modelSaveClose');
  await p.tap('#modelTabTrack');
}

async function run(engine){
  const browser=await engine.launch(engine===chromium?{channel:'chrome',args:['--enable-unsafe-swiftshader']}:{});
  const errors=[],users=[];
  try{
    const a=await player(browser,390,844,errors);users.push(a);
    assert.equal(a.l.people.length,1,'use a fresh local test table');
    assert.equal(a.l.driver,a.id);
    assert.deepEqual(a.l.trains,[]);
    const b=await player(browser,320,568,errors);users.push(b);
    assert.notEqual(a.id,b.id);
    const both=(label,test)=>wait(label,()=>users.every(u=>u.l&&test(u.l,u.l.trains[0])));
    await both('two players on the same table',l=>l.people.length===2&&l.driver===a.id);
    await inspectGarage(a.p,390,844);
    await inspectGarage(b.p,568,320);
    await inspectGarage(b.p,320,568);

    await openGarage(b.p);
    await b.p.tap('#mgAuto');
    await both('automatic placement clear of the host', (l,t)=>t?.driver===b.id&&t.private&&l.driver===a.id);
    await b.p.waitForSelector('#modelOrbit[aria-pressed=true]');
    await b.p.tap('#modelPower');
    await both('automatic placement can depart',(l,t)=>t?.speed>0&&!l.level);
    await b.p.tap('#modelBrake');
    await both('guest stopped',(l,t)=>t&&!t.speed&&!t.level);
    await garageAction(b.p,'store',b.l.trains[0].key);
    await both('guest brought their train home',l=>!l.trains.length);
    await b.p.tap('#modelTableView');
    await cell(b.p,41);
    await both('start a line on empty ground',l=>l.tiles[41]==='EW');
    await b.p.tap('[data-tool="erase"]');await cell(b.p,41);
    await both('remove the test piece',l=>!l.tiles[41]);
    await b.p.tap('[data-tool="smart"]');

    // Both participants can build while the driver keeps the original train.
    await workshop(a.p,'Engineering');await a.p.tap('#modelDouble');await a.p.tap('#modelBuild');
    await both('shared inner loop',l=>l.tiles[66]==='EW');
    await a.p.tap('#modelTabTrack');
    await b.p.tap('#modelManual');
    await b.p.tap('[data-tool="EW"]');await cell(b.p,41);
    await both('guest track',l=>l.tiles[41]==='EW');
    // Build a one-locomotive consist locally before taking any controls.
    await openGarage(b.p);
    await b.p.tap('#mgEdit');
    for(let i=0;i<2;i++)await b.p.locator('#modelFormation button:enabled').first().tap();
    await picture(b.p,'single-engine');
    await b.p.tap('#modelCouple');
    assert.equal(b.commands.some(m=>m.action==='consist'),false,'garage edited the host train');
    await b.p.tap('#mgPlace');await cell(b.p,41);
    await both('single engine on isolated spur',(l,t)=>t?.index===41&&t.consist.join()==='steam');
    await garageAction(b.p,'store',b.l.trains[0].key);
    await both('spur cleared',l=>!l.trains.length);
    await a.p.tap('[data-tool="erase"]');await cell(a.p,41);
    await both('host cleared guest track',l=>!l.tiles[41]);
    await openGarage(b.p);
    await b.p.locator('#mgOptions button').filter({hasText:/蒸汽機車.*3/}).tap();
    assert.match(await b.p.innerText('#mgOptions [aria-pressed=true]'),/蒸汽機車.*3/);
    assert.equal(await b.p.getAttribute('#mgPrivate','aria-pressed'),'true');
    await b.p.tap('#mgPlace');
    await cell(b.p,79);
    await b.p.locator('#modelToast').filter({hasText:'沒有車的軌道'}).waitFor();
    assert.equal(b.commands.some(m=>m.action==='spawn'&&m.index===79),false,'occupied track accepted a placement');
    await cell(b.p,17);
    await both('guest private train',(l,t)=>l.driver===a.id&&t?.driver===b.id&&t.private&&t.index===17);
    assert.deepEqual(b.l.trains[0].consist,['steam','coach','coach']);
    const key=b.l.trains[0].key;
    await openGarage(a.p);
    assert.equal(await a.p.locator(control('claim',key)).count(),0);
    await picture(a.p,'garage-private');
    await a.p.tap('#mgClose');
    await share(a.p,true);
    // Both users can bring personal rolling stock, leaving the demo empty.
    await openGarage(a.p);
    await a.p.locator('#mgOptions button').filter({hasText:'柴油機車'}).tap();
    await a.p.tap('#mgPlace');await cell(a.p,66);
    await both('two private trains',l=>!l.driver&&l.trains.length===2&&l.trains.every(t=>t.private));
    const own=a.l.trains.find(t=>t.driver===a.id);
    assert.equal(own.consist[0],'diesel');
    await picture(a.p,'personal-fleet',true);
    await a.p.tap('#modelPower');await b.p.tap('#modelPower');
    await both('both private trains moving',l=>!l.speed&&l.trains.every(t=>t.speed>0));
    await a.p.tap('#modelBrake');await b.p.tap('#modelBrake');
    await both('private trains stopped',l=>l.trains.every(t=>!t.speed&&!t.level));
    await garageAction(a.p,'store',own.key);
    await both('demo car available',l=>!l.driver&&l.trains.length===1);
    await cell(a.p,79);
    await both('tap empty demo train to drive',l=>l.driver===a.id);
    await picture(a.p,'two-drivers',true);
    await a.p.tap('#modelPower');
    await both('host starts alone',(l,t)=>l.speed>0&&!t.level&&!t.speed);
    await b.p.tap('#modelPower');
    await both('simultaneous driving',(l,t)=>l.speed>0&&t.speed>0&&l.index!==79&&t.index!==17);
    for(const {p} of users){
      await p.tap('#modelCab');
      await p.waitForSelector('#modelCanvas[data-view=cab]');
      await p.waitForFunction(()=>Number(document.querySelector('#modelSpeed').textContent)>0);
      await picture(p,'cab-'+p.viewportSize().width,true);
    }
    await a.p.tap('#modelBrake');
    await both('independent brakes',(l,t)=>!l.level&&!l.speed&&t.speed>0);
    await b.p.tap('#modelBrake');
    await both('both parked',(l,t)=>!l.speed&&!l.level&&!t.speed&&!t.level);
    for(const {p} of users)await p.tap('#modelCab');

    await workshop(b.p,'Depot');
    await b.p.tap('[data-car=tank]');await b.p.tap('#modelCouple');
    await both('guest formation only',(l,t)=>l.consist[0]==='electric'&&t.consist.join()==='steam,coach,coach,tank');
    await garageAction(b.p,'store',key);
    await both('private train returned',l=>!l.trains.length&&l.driver===a.id);
    assert.deepEqual(await a.p.evaluate(()=>JSON.parse(localStorage.getItem('rail-garage-v1'))),
      [['diesel','container','tank']]);
    assert.deepEqual(await b.p.evaluate(()=>JSON.parse(localStorage.getItem('rail-garage-v1'))[0]),
      ['steam','coach','coach','tank']);
    await openGarage(b.p);
    assert.match(await b.p.innerText('#mgOptions [aria-pressed=true]'),/蒸汽機車.*4/);
    await b.p.tap('#mgShared');
    assert.equal(await b.p.getAttribute('#mgShared','aria-pressed'),'true');
    await picture(b.p,'garage-recent-shared');
    await b.p.tap('#mgPlace');await cell(b.p,66);
    await both('shared train on inner loop',(l,t)=>t?.driver===b.id&&!t.private&&t.index===66);
    await share(b.p,false);
    const shared=b.l.trains[0].key;
    await garageAction(b.p,'release',shared);
    await both('shared train unoccupied',(l,t)=>l.driver===a.id&&!t.driver);
    await garageAction(a.p,'release',0);
    await both('both seats free',(l,t)=>!l.driver&&!t.driver);
    await garageAction(a.p,'claim',shared);
    await both('host takes the former guest train',(l,t)=>!l.driver&&t.driver===a.id);
    await garageAction(b.p,'claim',0);
    await both('swapped drivers',(l,t)=>l.driver===b.id&&t.driver===a.id);
    await a.p.tap('#modelPower');
    await both('host drives inner loop',(l,t)=>!l.level&&t.speed>0);
    await b.p.tap('#modelPower');
    await both('both driving after exchange',(l,t)=>l.speed>0&&t.speed>0&&t.index!==66);
    await picture(b.p,'swapped-320',true);
    await a.p.tap('#modelLeave');
    await wait('shared train parked on departure',()=>{
      const l=b.l,t=l.trains[0];
      return l.people.length===1&&l.driver===b.id&&l.speed>0&&t&&!t.driver&&!t.level&&!t.speed;
    });
    await b.p.tap('#modelLeave');
    await wait('empty test table',()=>users.every(u=>u.l===null));
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'mobile garage, two drivers, private formations, work sharing, exchange and departure');
  }catch(error){
    console.error(engine.name(),errors);
    for(const [i,{p,l,commands}] of users.entries()){
      console.error(i,commands.slice(-4),l&&{people:l.people.length,driver:l.driver,index:l.index,trains:l.trains});
      if(dir&&!p.isClosed())await p.screenshot({path:join(dir,engine.name()+'-garage-failed-'+i+'.png'),scale:'css'});
    }
    throw error;
  }finally{await browser.close();}
}
(async()=>{
  const engines=[chromium,webkit].filter(e=>!process.env.ENGINE||e.name()===process.env.ENGINE);
  assert.ok(engines.length,'set ENGINE to chromium or webkit');
  for(const engine of engines)await run(engine);
})().catch(e=>{console.error(e);process.exitCode=1;});
