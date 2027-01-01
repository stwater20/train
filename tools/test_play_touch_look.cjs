// node tools/play_local.mjs --port 8811
// NODE_PATH=... node tools/test_play_touch_look.cjs 8811
// Two Google Chrome mobile sessions. The other player observes real room
// updates. No game hooks, injected poses, synthetic DOM events or public rooms.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');
const port=Number(process.argv[2]||8811);
const origin='http://127.0.0.1:'+port;
const errors=[];
const diff=(a,b)=>Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

async function waitFor(test,label){
  for(let limit=Date.now()+6000;Date.now()<limit;){
    if(test())return;
    await delay(25);
  }
  throw Error('Timed out waiting for '+label);
}

async function enter(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
    deviceScaleFactor:2,locale:'zh-TW',reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  const player={page,width,height,frames:[],people:new Map(),photos:0};
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/Shader Error|GL_INVALID|Train view unavailable/.test(m.text()))errors.push(m.text());});
  page.on('websocket',socket=>{
    const ws=new URL(socket.url());
    if(ws.host!=='127.0.0.1:'+port||ws.pathname!=='/ws')return;
    socket.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='hello')player.id=m.id;
      if(m.type==='error')errors.push(m.message);
      if(m.type==='state'&&m.station)for(const p of m.station.people)player.people.set(p.id,p);
      if(m.type==='person'){
        player.people.set(m.person.id,m.person);
        player.frames.push(m.person);
      }
    });
  });
  await page.goto(origin+'/live/play/');
  await page.tap('#startTrip:enabled');
  await page.waitForSelector('#tour[data-stage=station] #stationGuide');
  await page.waitForSelector('#stick');
  assert.ok(player.id,'missing local /ws hello');
  const input=await page.context().newCDPSession(page);
  player.touch=(type,touchPoints=[])=>input.send('Input.dispatchTouchEvent',{type,touchPoints});
  return player;
}

// Every packet has the same finger IDs. The left thumb stays down even when
// the right-hand finger moves. Chrome releases all contacts on touchEnd.
async function drag(player,{dx=0,dy=0,walk=false,interrupt}){
  const {page,touch,width,height}=player;
  const eye={id:2,x:Math.round(width*.59),y:Math.round(height*.48)};
  const fingers=[];
  if(walk){
    const r=await page.locator('#stick').boundingBox();
    fingers.push({id:1,x:r.x+r.width/2,y:r.y+r.height*.12});
  }
  const points=f=>[...fingers,{...eye,x:eye.x+dx*f,y:eye.y+dy*f}];
  await touch('touchStart',points(0));
  try{
    for(let i=1;i<=8;i++){
      await touch('touchMove',points(i/8));
      await delay(walk?47:20);
      if(i===4&&interrupt)await interrupt();
    }
  }finally{await touch('touchEnd');}
}

async function stable(actor,peer){
  const read=()=>peer.people.get(actor.id);
  await delay(240); // allow the last move packet to flush
  const last=read();
  assert.equal(last.mode,'station');
  await delay(320);
  const after=read();
  assert.equal(after.seq,last.seq,'movement continued after release');
  assert.equal(diff(last,after),0,'heading jumped after release');
  assert.equal(distance(last,after),0,'position jumped after release');
  await waitFor(()=>actor.people.get(actor.id)?.seq===last.seq,'the same pose on both clients');
  const local=actor.people.get(actor.id);
  assert.equal(diff(last,local),0);
  assert.equal(distance(last,local),0);
  assert.equal(await actor.page.locator('#stick i').evaluate(el=>el.style.transform),'','stick did not spring back');
  return last;
}

async function turn(actor,peer,dx,walk=false){
  const before=peer.people.get(actor.id),index=peer.frames.length;
  await drag(actor,{dx,walk});
  await waitFor(()=>peer.frames.slice(index).some(p=>p.id===actor.id&&p.seq>before.seq),'remote person packet');
  const after=await stable(actor,peer);
  const moves=peer.frames.slice(index).filter(p=>p.id===actor.id);
  let previous=before,simultaneous=false;
  for(const next of moves){
    assert.ok(distance(previous,next)<=.69,'walk jumped farther than a 200 ms run step');
    if(Math.abs(diff(previous,next))>.008&&distance(previous,next)>.01)simultaneous=true;
    previous=next;
  }
  const yaw=diff(before,after),metres=distance(before,after);
  if(walk){
    assert.ok(simultaneous,'no person update combined walking and looking');
    assert.ok(metres>.32,'left thumb did not move the player');
  }else assert.equal(metres,0,'looking moved the player');
  console.log(actor.width,walk?'two fingers':'turn',dx,'px',yaw.toFixed(3),'rad',metres.toFixed(2),'m');
  return yaw;
}

// Use normal in-game photos, avoiding the HUD, crosshair and changing notices.
// A narrow strip near the optical axis minimises perspective distortion.
async function strip(player){
  const {page}=player;
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await page.tap('#takePhoto');
  await page.tap('#tripBook');
  await page.tap('#journalAlbum');
  const cards=page.locator('#jAlbum .jGrid button');
  await cards.nth(player.photos++).waitFor();
  await cards.first().tap();
  const pixels=await page.locator('#jAlbum .jPhoto img').evaluate(async img=>{
    await img.decode();
    const c=document.createElement('canvas');c.width=24;c.height=128;
    const ctx=c.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,img.naturalWidth*.4,0,img.naturalWidth*.2,img.naturalHeight,0,0,24,128);
    return [...ctx.getImageData(0,0,24,128).data];
  });
  await page.tap('#journalClose');
  return pixels;
}

function shift(base,photo){
  // Positive displacement means the scenery moved down (the eye looked up).
  // Use the station sign, roof and cables above head height. The lower
  // part of two photos now contains travellers at different positions.
  const start=45,end=59;
  let best=Infinity,offset=0,still;
  for(let y=-44;y<=44;y++){
    let error=0;
    for(let i=start*24*4;i<end*24*4;i+=4){
      const j=i+y*24*4;
      for(let channel=0;channel<3;channel++)error+=Math.abs(base[i+channel]-photo[j+channel]);
    }
    if(y===0)still=error;
    if(error<best){best=error;offset=y;}
  }
  return {offset,error:still/((end-start)*24*3),ratio:best/Math.max(1,still)};
}

async function prefs(page,change){
  await page.tap('#tripMenu');
  await page.tap('#tripPrefs');
  for(const id of ['#flipX','#flipY']){
    assert.equal(await page.getAttribute(id,'aria-pressed'),String(!change));
    await page.tap(id);
    assert.equal(await page.getAttribute(id,'aria-pressed'),String(change));
  }
  if(!change){
    const range=page.locator('#lookSpeed'),box=await range.boundingBox();
    await range.tap({position:{x:box.width*.91,y:box.height/2}});
    assert.ok(Number(await range.inputValue())>=1.5,'touch did not change look speed');
  }
  await page.tap('#closePrefs');
}

async function check(actor,peer){
  const {page,width}=actor;
  await page.bringToFront();
  const before=peer.people.get(actor.id);
  await delay(1200); // let textures settle and adaptive resolution converge
  const level=await strip(actor);
  await drag(actor,{dy:-72});
  const up=shift(level,await strip(actor));
  console.log(width,'drag up',up);
  assert.ok(up.offset>=8&&up.ratio<.7,'swiping up should move scenery down');
  await page.tap('#centerLook');
  const center=shift(level,await strip(actor));
  console.log(width,'recentre',center);
  assert.ok(Math.abs(center.offset)<=1&&center.error<5,'recentre did not restore the original pitch');
  assert.ok(Math.abs(diff(before,peer.people.get(actor.id)))<.005,'pitch changed yaw');

  const right=await turn(actor,peer,80);
  assert.ok(right<-.25&&right>-.4,'swiping right must decrease yaw');
  await prefs(page,true);
  const reverse=await turn(actor,peer,80);
  assert.ok(reverse>.2&&Math.abs(right+reverse)<.065,'flipX must reverse the same swipe');
  await drag(actor,{dy:-72});
  const down=shift(level,await strip(actor));
  console.log(width,'inverted drag up',down);
  assert.ok(down.offset<=-8&&down.ratio<.7,'flipY did not reverse vertical look');
  const point={id:2,x:Math.round(width*.6),y:200};
  for(let i=0;i<2;i++){
    await actor.touch('touchStart',[point]);
    await actor.touch('touchEnd');
  }
  const doubleTap=shift(level,await strip(actor));
  console.log(width,'double tap',doubleTap);
  assert.ok(Math.abs(doubleTap.offset)<=1&&doubleTap.error<5,'double tap did not restore pitch');
  await prefs(page,false);
  const faster=await turn(actor,peer,-80);
  assert.ok(faster>Math.abs(right)*1.35,'higher look speed had no effect');
  const moving=await turn(actor,peer,80,true);
  assert.ok(moving<0,'a right swipe should still turn right while walking');
  assert.ok(Math.abs(faster+moving)<.09,'two-finger look changed sensitivity or jumped');

  // Open the guide while both fingers are still physically down. The M key
  // opens the same tour panel without replacing the active CDP touch points.
  const starting=peer.people.get(actor.id);
  let stopped;
  await drag(actor,{dx:68,walk:true,interrupt:async()=>{
    await page.keyboard.press('m');
    await page.waitForSelector('#tourPanel[open]');
    stopped=await stable(actor,peer);
    assert.ok(distance(starting,stopped)>.1&&diff(starting,stopped)<-.03,'interrupted gesture had not started');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#tourPanel',{state:'hidden'});
  }});
  const end=await stable(actor,peer);
  assert.equal(end.seq,stopped.seq,'old touches resumed when the panel closed');
  assert.ok(await turn(actor,peer,-58)>.12,'a new drag was lost after closing the panel');
  return right;
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const a=await enter(browser,390,844),b=await enter(browser,844,390);
    await waitFor(()=>a.people.has(b.id)&&b.people.has(a.id),'both players at the same station');
    const portrait=await check(a,b);
    const landscape=await check(b,a);
    assert.ok(Math.abs(portrait-landscape)<.02,'turn sensitivity changed with orientation');
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome touch look');
  }catch(error){
    console.error('client errors',errors);throw error;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
