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
const layoutIssues=[];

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
      if(m.type==='layout'){
        user.layout=m.layout;
        if(m.layout)user.trip?.push(m.layout);
      }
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
  await p.waitForSelector('#modelOrbit[aria-pressed=true]');
  await p.waitForSelector('#modelCanvas[aria-busy=false]');
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await picture(p,'first-view');
  await p.tap('#modelTableView');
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
  // Keep testing touch input and synchronization when a size check fails.
  if(problems.length){
    layoutIssues.push([p.viewportSize(),problems]);
    console.error('Model control layout',p.viewportSize(),problems);
  }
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

async function tapCell(p,index){
  const point=(await cells(p))[index];
  assert.ok(point.hit,'cell '+index+' not visible '+JSON.stringify(point));
  await p.touchscreen.tap(point.x,point.y);
}

async function tile(user,peer,tool,index){
  const {p}=user,expected=user.layout.tiles[index],start=user.sent.length;
  const selector='#modelTable [data-tool="'+tool+'"]';
  if(!await p.isVisible(selector))await p.tap('#modelManual');
  await p.tap(selector);
  await tapCell(p,index);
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

// The rotary control spans 0–86 km/h, with 43 at twelve o'clock. Use real
// Chrome contact movement as well as the direct taps supported by both engines.
async function dial(a,both){
  const {p}=a;
  const r=await p.locator('#modelDial').boundingBox();
  assert.ok(r&&r.width>=44&&r.height>=44,'rotary controller is not reachable');
  const x=r.x+r.width/2,y=r.y+r.height/2,radius=Math.min(r.width,r.height)*.36;
  if(p.context().browser().browserType()===chromium){
    const c=await p.context().newCDPSession(p);
    const turn=(type,angle)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:angle==null?[]:
      [{id:1,x:x+radius*Math.sin(angle),y:y-radius*Math.cos(angle)}]});
    try{
      await turn('touchStart',0);
      for(const theta of [.25,.5,.75,1])await turn('touchMove',theta);
      await turn('touchEnd');
      await both('clockwise rotation increases target speed',l=>l.target>43);
    }finally{await c.detach();}
  }
  await p.touchscreen.tap(x,y-radius);
  await both('rotary dial at twelve',l=>l.target===43);
}

// A new table is required. The kit occupies the same cells as the upper
// section of the independent line that was built by hand in the first game.
async function sidingTrip(a,b,both){
  for(const u of [a,b]){
    await u.p.tap('#modelEntry:enabled');
    await u.p.tap('#modelTableView');
    await until('fresh table',()=>u.layout?.driver===a.id);
    assert.equal(u.sent.at(-1).v,4,'new controls require layout protocol v4');
  }
  await both('two people on the demo loop',l=>l.people.length===2&&l.tiles.filter(Boolean).length===28);
  const pair=(l,state)=>l.tiles[15]==='WES'+state&&l.tiles[20]==='EWS'+state;
  const revision=a.layout.revision;
  await b.p.tap('#modelTabPoints');
  await b.p.tap('#modelSiding');
  await b.p.waitForSelector('#modelBuild');
  await picture(b.p,'siding-preview');
  assert.equal(a.layout.revision,revision,'preview modified the shared track');
  await b.p.tap('#modelBuild');
  await both('installed passing loop',l=>l.siding&&pair(l,0));
  for(const u of [a,b])assert.deepEqual(u.layout.tiles.slice(27,33),['NE','EW','EW','EW','EW','WN']);
  await tapCell(b.p,15);
  await both('west turnout selects siding',l=>pair(l,1));
  await b.p.tap('#modelSwitch');
  await tapCell(b.p,20);
  await both('east turnout restores main',l=>pair(l,0));
  await a.p.tap('#modelTabControl');
  await a.p.tap('#modelRouteSwitch');
  await both('remote turnout selects siding',l=>pair(l,1));
  await a.p.tap('#modelTabGear');
  await a.p.tap('#modelFreight');
  await both('freight consist',l=>l.freight);
  await a.p.tap('#modelPassenger');
  await both('passenger consist',l=>!l.freight);
  await b.p.tap('#modelTabGear');
  await b.p.tap('#modelSensor');
  await tapCell(b.p,29);
  await both('station installed on the passing track',l=>l.sensor===29);
  await a.p.tap('#modelTabTrack');
  await tile(a,b,'place',14);
  await a.p.tap('#modelTabControl');
  await picture(a.p,'controller');
  for(const u of [a,b])u.trip=[];
  await dial(a,both);
  await a.p.tap('#modelCab');
  await a.p.waitForSelector('#modelCab[aria-pressed=true]');
  await a.p.locator('#modelDial').waitFor({state:'hidden'});
  await both('stopped on the passing track',l=>l.index===29&&l.dwellUntil>l.time&&l.speed===0&&l.target===43);
  const departure=a.layout.dwellUntil,commands=a.sent.length;
  assert.equal(b.layout.dwellUntil,departure);
  await picture(a.p,'station-stop-cab');
  await picture(b.p,'station-stop-table');
  await both('automatic departure',l=>l.time>=departure&&!l.dwellUntil&&l.speed>0);
  await both('east turnout back to main line',l=>[20,21,22].includes(l.index)&&l.speed>0);
  assert.equal(a.sent.length,commands,'departure required extra driver input');
  for(const u of [a,b]){
    const stopped=u.trip.find(l=>l.dwellUntil);
    assert.ok(stopped.dwellUntil-stopped.time>2500&&stopped.dwellUntil-stopped.time<=4000,'missing 4 s dwell');
    assert.ok(u.trip.some(l=>[27,28].includes(l.index)&&l.time<stopped.time),'missed the west branch');
    assert.ok(u.trip.some(l=>[30,31,32].includes(l.index)&&l.time>=departure),'missed the east branch');
    assert.ok(!u.trip.some(l=>l.blocked||l.driver!==a.id),'unexpected stop or change of driver');
    assert.ok(u.trip.filter(l=>l.time>=stopped.time&&l.time<departure).every(l=>l.index===29&&!l.speed),
      'train moved while stopped at station');
    delete u.trip;
  }
  await a.p.tap('#modelMeter');
  await a.p.waitForSelector('#modelDial');
  await a.p.tap('#modelBrake');
  await both('brake after rejoining',l=>!l.target&&!l.speed);
  await a.p.tap('#modelCab');
  await b.p.tap('#modelSensor');
  await tapCell(b.p,29);
  await both('removed station sensor',l=>l.sensor===null);
  await leave(b);
  await leave(a);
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
    await sidingTrip(a,b,both);
    assert.deepEqual(layoutIssues,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'96 cells, zoom, close-up, three cars, edits, cab handle, custom loop, stop and repair, guest cab, handover, siding, points, dial and automatic station stop');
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
