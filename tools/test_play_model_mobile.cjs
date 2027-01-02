// Start a fresh node tools/play_local.mjs --port 8811 first.
// node tools/test_play_model_mobile.cjs 8811 [screenshot-dir]
// Both browsers run by default. Set ENGINE=chromium or ENGINE=webkit to select one.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const host='127.0.0.1:'+Number(process.argv[2]||8811),url='http://'+host+'/live/play/';
const folder=process.argv[3];
if(folder)mkdirSync(folder,{recursive:true});

// Observe the same messages as a real client. All commands come from taps.
async function player(browser,errors,direct=false){
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    deviceScaleFactor:2,locale:'zh-TW',serviceWorkers:'block'});
  const user={p,sent:[],layout:undefined};
  p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(/Shader Error|GL_INVALID|WebGL.*CONTEXT_LOST|view unavailable/i.test(m.text()))errors.push(m.text());});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  p.on('websocket',socket=>{
    const endpoint=new URL(socket.url());
    if(endpoint.host!==host||endpoint.pathname!=='/ws')return errors.push('Unexpected server '+endpoint.host);
    socket.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='hello')user.id=m.id;
      if(m.type==='layout')user.layout=m.layout;
      if(m.type==='error')errors.push(m.message);
    });
    socket.on('framesent',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='layout')user.sent.push(m);
    });
  });
  await p.goto(url+(direct?'#model':''));
  if(!direct)await p.tap('#modelEntry:enabled');
  await p.waitForSelector('#modelTable #modelCanvas');
  await p.waitForFunction(()=>Number(document.querySelector('#modelCanvas').dataset.cellX)>0);
  await until('player identity from local /ws',()=>user.id);
  return user;
}

async function until(label,condition){
  for(const end=Date.now()+10000;Date.now()<end;){
    if(condition())return;
    await delay(30);
  }
  assert.fail('Timed out waiting for '+label);
}

// The short side of a portrait phone can rotate the tabletop by 90 degrees.
async function cells(p){
  return p.locator('#modelCanvas').evaluate(c=>{
    const d=c.dataset;
    return Array.from({length:96},(_,i)=>{
      const dx=(i%12-5.5)*Number(d.cellX),dz=(Math.floor(i/12)-3.5)*Number(d.cellZ);
      const x=Number(d.centerX)+(d.turn==='1'?-dz:dx);
      const y=Number(d.centerY)+(d.turn==='1'?dx:dz);
      return {x,y,hit:document.elementFromPoint(x,y)===c};
    });
  });
}

// Touch targets must be visible and reachable, including after rotation.
async function checkControls(p){
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const problems=await p.evaluate(()=>{
    const issues=[],table=document.querySelector('#modelTable'),canvas=document.querySelector('#modelCanvas');
    const r=canvas.getBoundingClientRect();
    if(!canvas.width||!canvas.height||r.width<innerWidth*.7||r.height<innerHeight*.45)issues.push(['canvas',r.width,r.height]);
    if(table.scrollWidth>table.clientWidth+1)issues.push(['overflow',table.scrollWidth,table.clientWidth]);
    for(const button of table.querySelectorAll('button')){
      if(!button.getClientRects().length)continue;
      const b=button.getBoundingClientRect(),name=button.id||button.dataset.tool||button.innerText;
      // The press animation temporarily scales down the rendered button.
      if(b.left<-.5||b.top<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5||button.offsetWidth<36||button.offsetHeight<36)
        issues.push(['bounds',name,b.x,b.y,b.width,b.height]);
      if(!button.disabled&&!button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
        issues.push(['covered',name]);
    }
    return issues;
  });
  assert.deepEqual(problems,[],JSON.stringify(p.viewportSize())+' model controls '+JSON.stringify(problems));
  if(await p.getAttribute('#modelCab','aria-pressed')==='false'){
    const covered=(await cells(p)).flatMap(({hit},i)=>hit?[]:[i]);
    assert.deepEqual(covered,[],JSON.stringify(p.viewportSize())+' grid cells blocked by controls');
  }
}

// Read a composited screenshot instead of relying on a preserved WebGL buffer.
// Exclude the outer controls so a rendered HUD cannot hide a blank scene.
async function picture(p,label){
  const png=await p.screenshot({scale:'css'});
  if(folder)writeFileSync(join(folder,p.context().browser().browserType().name()+'-'+label+'.png'),png);
  const pixels=await p.evaluate(async base64=>{
    const image=new Image();
    image.src='data:image/png;base64,'+base64;
    await image.decode();
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    c.width=64;c.height=48;
    const w=image.naturalWidth,h=image.naturalHeight;
    ctx.drawImage(image,w*.15,h*.3,w*.7,h*.4,0,0,c.width,c.height);
    const rgba=ctx.getImageData(0,0,c.width,c.height).data;
    return Array.from(rgba).filter((_,i)=>i%4!==3);
  },png.toString('base64'));
  const colours=new Set();
  for(let i=0;i<pixels.length;i+=3)colours.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
  assert.ok(colours.size>12,label+' has only '+colours.size+' colours in the central scene');
  return pixels;
}

function changed(before,after,label){
  const ratio=after.filter((v,i)=>Math.abs(v-before[i])>30).length/after.length;
  assert.ok(ratio>.15,'only '+Math.round(ratio*100)+'% of the scene changed on '+label);
}

async function tile(user,peer,tool,index){
  const {p}=user,expected=user.layout.tiles[index],start=user.sent.length;
  await p.tap('#modelTable [data-tool="'+tool+'"]');
  const point=(await cells(p))[index];
  assert.ok(point.hit,tool+' '+index+' not visible '+JSON.stringify(point));
  await p.touchscreen.tap(point.x,point.y);
  const action=tool==='place'?'place':'track',value=tool==='erase'?0:tool;
  await until(tool+' at '+index+' on both players',()=>[user,peer].every(({layout:l})=>
    action==='place'?l.index===index:l.tiles[index]===value));
  const sent=user.sent.slice(start).filter(m=>m.action===action);
  assert.equal(sent.length,1,'one tap should emit one command');
  assert.equal(sent[0].index,index);
  if(action==='track'){
    assert.equal(sent[0].expected,expected);
    assert.equal(sent[0].tile,value);
  }
  assert.deepEqual(user.layout.tiles,peer.layout.tiles);
}

async function zoom(user,full){
  const {p}=user;
  const size=()=>p.locator('#modelCanvas').evaluate(c=>Number(c.dataset.cellX));
  const initial=await size(),commands=user.sent.length;
  await p.tap('#modelIn');
  assert.ok(await size()>initial*1.2,'zoom in did not enlarge the cells');
  await p.tap('#modelOut');
  assert.ok(Math.abs(await size()-initial)<.1,'zoom out did not restore the scale');
  if(p.context().browser().browserType()===chromium){
    const c=await p.context().newCDPSession(p);
    const touch=(type,r)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:r?
      [{id:1,x:195-r,y:360},{id:2,x:195+r,y:360}]:[]});
    try{
      await touch('touchStart',42);
      for(const radius of [52,65,73,87])await touch('touchMove',radius);
      await touch('touchEnd');
      assert.ok(await size()>initial*1.6,'two fingers did not enlarge the board');
    }finally{await c.detach();}
  }else await p.tap('#modelIn');
  await p.tap('#modelFit');
  assert.ok(Math.abs(await size()-initial)<.1,'fit did not restore the board');
  await p.tap('#modelFollow');
  assert.ok(await size()>initial*2,'train close-up did not zoom in');
  const grid=await cells(p);
  assert.ok(grid[user.layout.index].hit&&grid[user.layout.index-1].hit,'train out of view after close-up');
  // WebKit may present the previous compositor frame immediately after a tap.
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  changed(full,await picture(p,'train-detail'),'train close-up');
  await p.tap('#modelFit');
  await checkControls(p);
  assert.equal(user.sent.length,commands,'zoom gesture accidentally built a track');
}

async function leave(user){
  await user.p.tap('#modelLeave');
  await user.p.locator('#modelTable').waitFor({state:'hidden'});
  await user.p.waitForSelector('#modelEntry');
  await user.p.waitForFunction(()=>document.getElementById('eye').width>=innerWidth-1);
  await until('left the shared table',()=>user.layout===null);
}

// Both builders make an independent inner line from scratch. Drive its
// unfinished section, connect the gap from the other screen and finish a lap.
async function buildAndDrive(a,b,both){
  const top=[['ES',27],['EW',28],['EW',29],['EW',30],['EW',31],['SW',32],['NS',44],['NS',56]];
  const bottom=[['NE',63],['EW',64],['EW',65],['EW',66],['EW',67],['WN',68],['NS',39]];
  for(const [key,index] of top)await tile(b,a,key,index);
  for(const [key,index] of bottom)await tile(a,b,key,index);
  await tile(a,b,'place',30);
  await a.p.tap('#modelCab');
  await checkControls(a.p);
  const screen=await a.p.locator('#modelCanvas').boundingBox();
  // Tap the physical right-hand control in the rendered cab on a 390px phone.
  await a.p.touchscreen.tap(screen.x+screen.width*.885,screen.y+screen.height*.78);
  await both('depart using cab handle',l=>l.level===1);
  await a.p.tap('#modelPower');
  await both('get up to cruising speed',l=>l.level===2);
  await a.p.tap('#modelPower');
  await both('cab stops at missing piece',l=>l.blocked&&l.speed===0&&l.index===63);
  await picture(a.p,'gap-in-cab');
  await tile(b,a,'NS',51);
  await both('other builder fixed track',l=>!l.blocked);
  await picture(b.p,'two-loops');
  await a.p.tap('#modelPower');
  await both('resumed over the repair',l=>l.speed>0&&l.index===51&&!l.blocked);
  await a.p.tap('#modelPower');
  await both('back on upper section',l=>[29,30,31].includes(l.index)&&l.speed>0&&!l.blocked);
  await picture(a.p,'custom-cab');
  await a.p.tap('#modelBrake');
  await both('parked on the custom loop',l=>!l.level&&!l.speed&&!l.blocked);
  await a.p.tap('#modelCab');
}

async function run(engine){
  const browser=await engine.launch(engine===webkit?{}:{channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const errors=[],players=[];
  try{
    const a=await player(browser,errors);players.push(a);
    await until('first driver',()=>a.layout?.driver===a.id);
    const original=a.layout;
    assert.equal(original.tiles.length,96);
    assert.equal(original.tiles.filter(Boolean).length,28);
    assert.equal(original.people.length,1);
    const {layoutPoses}=await import('../live/play/layout.mjs');
    const cars=layoutPoses(original);
    assert.equal(cars.length,3);
    assert.ok(cars.every(car=>car&&Number.isFinite(car.x+car.z+car.yaw)));
    let full;
    for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
      await a.p.setViewportSize({width,height});
      await checkControls(a.p);
      full=await picture(a.p,'table-'+width);
    }
    await zoom(a,full);
    const b=await player(browser,errors,true);players.push(b);
    assert.notEqual(a.id,b.id);
    const both=(label,test)=>until(label,()=>players.every(({layout:l})=>l&&test(l)));
    await both('shared table',l=>l.driver===a.id&&l.people.length===2&&l.people.some(p=>p.id===b.id));
    assert.deepEqual(b.layout.tiles,original.tiles);
    assert.equal(await b.p.isVisible('#modelPower:enabled'),false,'guest can drive');
    await b.p.setViewportSize({width:320,height:568});
    await checkControls(b.p);
    await tile(b,a,'EW',11);
    await tile(b,a,'erase',11);
    await buildAndDrive(a,b,both);
    await tile(b,a,'EW',41);
    await tile(a,b,'SW',42);
    await tile(b,a,'erase',42);
    await tile(a,b,'place',17);
    await a.p.tap('#modelReverse');
    await both('reverse',l=>l.reverse);
    await a.p.tap('#modelReverse');
    await both('forward',l=>!l.reverse);
    await a.p.tap('#modelPower');
    await both('start',l=>l.level===1);
    await a.p.tap('#modelPower');
    await both('accelerate',l=>l.level===2&&l.speed>0);
    await both('train moving on the loop',l=>l.index!==17&&!l.blocked);
    await b.p.setViewportSize({width:844,height:390});
    await checkControls(b.p);
    await tile(b,a,'NS',42);
    const outside=await picture(b.p,'guest-outside');
    await b.p.tap('#modelCab');
    await b.p.waitForSelector('#modelCab[aria-pressed=true]');
    await checkControls(b.p);
    const cab=await picture(b.p,'guest-cab');
    changed(outside,cab,'entering cab');
    assert.equal(b.layout.driver,a.id,'passenger took controls by changing camera');
    await b.p.setViewportSize({width:390,height:844});
    await checkControls(b.p);
    await picture(b.p,'guest-cab-portrait');
    await b.p.tap('#modelCab');
    await b.p.waitForSelector('#modelCab[aria-pressed=false]');
    await a.p.tap('#modelBrake');
    await both('stop',l=>!l.level&&!l.speed);
    await a.p.tap('#modelMenu');
    await a.p.waitForSelector('#modelRelease');
    assert.equal(await a.p.isVisible('#modelReset:enabled'),false,'driver can reset a shared layout');
    await a.p.tap('#modelRelease');
    await both('release controls',l=>!l.driver);
    await b.p.tap('#modelClaim');
    await both('new driver',l=>l.driver===b.id);
    assert.equal(await a.p.isVisible('#modelPower:enabled'),false);
    await b.p.tap('#modelPower');
    await both('second player driving',l=>l.speed>0);
    await leave(b);
    await until('driver departure stops train',()=>!a.layout.driver&&!a.layout.speed&&a.layout.people.length===1);
    await a.p.tap('#modelClaim');
    await until('reclaimed controls',()=>a.layout.driver===a.id);
    await a.p.tap('#modelMenu');
    await a.p.tap('#modelReset');
    await a.p.tap('#confirmReset');
    await until('reset demo',()=>a.layout.index===original.index&&!a.layout.tiles[41]&&!a.layout.tiles[42]);
    assert.deepEqual(a.layout.tiles,original.tiles);
    await leave(a);
    await picture(a.p,'back-at-station');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'96 cells, zoom, close-up, three cars, edits, cab handle, custom loop, stop and repair, guest cab, handover and exit');
  }catch(error){
    console.error(engine.name(),errors);
    for(const [i,u] of players.entries()){
      console.error((await u.p.innerText('body')).slice(0,400),u.sent.slice(-4),u.layout);
      if(folder)await u.p.screenshot({path:join(folder,engine.name()+'-failed-'+i+'.png'),scale:'css'});
    }
    throw error;
  }finally{await browser.close();}
}

(async()=>{
  const engines=[chromium,webkit].filter(e=>!process.env.ENGINE||e.name()===process.env.ENGINE);
  assert.ok(engines.length,'ENGINE must be chromium or webkit');
  for(const engine of engines)await run(engine);
})().catch(e=>{console.error(e);process.exitCode=1;});
