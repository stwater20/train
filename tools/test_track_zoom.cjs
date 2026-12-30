// node tools/test_track_zoom.cjs [http://127.0.0.1:8191]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8191').origin;
assert(['localhost','127.0.0.1'].includes(new URL(origin).hostname));

// Browser-level input, including lifting one finger before the other. Validate
// the visible markers as well as the inverse pointer map after each gesture.
const settle=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
const matrix=p=>p.evaluate(()=>{
  const box=document.getElementById('scene').getBoundingClientRect();
  const {k,x,y}=boardZoom.read(box.width,box.height);
  const tile=parseFloat(getComputedStyle(document.getElementById('markers')).getPropertyValue('--tile'));
  const stop=document.querySelector('#markers .passenger');
  return {k,x,y,tile,stop:parseFloat(stop.style.left),w:box.width,h:box.height};
});
async function positions(p,cells){
  return p.evaluate(list=>{
    const coord=(x,y)=>BoardScene.coords({clientX:x,clientY:y});
    const [a,b]=coord(0,0),[u,v]=coord(1,0),[w,h]=coord(0,1);
    const d=(u-a)*(h-b)-(w-a)*(v-b);
    return list.map(([i,j],id)=>({
      x:Math.round(((i-a)*(h-b)-(j-b)*(w-a))/d),
      y:Math.round(((j-b)*(u-a)-(i-a)*(v-b))/d),id:id+1
    }));
  },cells);
}
const near=(a,b,epsilon=.01)=>assert.ok(Math.abs(a-b)<epsilon,a+' differs from '+b);
const control=(p,key)=>p.locator('[data-zoom="'+key+'"]');
async function open(browser,view,flat=false){
  const p=await browser.newPage({viewport:view,isMobile:true,hasTouch:true,deviceScaleFactor:2,
    reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(flat)await p.route('**/track/vendor/three*',r=>r.abort());
  await p.goto(origin+'/track/?level=1');
  await p.waitForSelector('#loading',{state:'hidden'});
  await p.waitForSelector('#magnify');
  assert.equal(await p.evaluate(()=>BoardScene.flat),flat);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  return {p,errors};
}
async function touch(browser,view,flat){
  const {p,errors}=await open(browser,view,flat);
  const cdp=await p.context().newCDPSession(p);
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const rails=async n=>assert.equal(await p.innerText('#rail'),String(n));
  const two=async (points,moved)=>{
    await send('touchStart',points.slice(0,1));
    await send('touchStart',points);
    await send('touchMove',moved);
    await send('touchEnd',[moved[1]]);
    await send('touchEnd',[]);
    await settle(p);
  };
  const before=await matrix(p);
  near(before.k,1);
  assert.ok(await control(p,'out').isDisabled());
  // First finger is on a legal rail tile. Adding the second must cancel it.
  const fingers=await positions(p,[[1,2],[4,2]]);
  await two(fingers,fingers.map((pt,i)=>({...pt,x:pt.x+(i?19:-19)})));
  const large=await matrix(p);
  assert.ok(large.k>1.1&&large.k<2,JSON.stringify(large));
  near(large.tile/before.tile,large.k);
  near(large.stop-before.stop,(before.stop-before.w/2)*(large.k-1)+large.x,.1);
  await rails(0);
  const [tap]=await positions(p,[[1,2]]);
  await p.touchscreen.tap(tap.x,tap.y);await rails(1);
  const second=await positions(p,[[2,2],[3,2]]);
  await two(second,second.map(pt=>({...pt,x:pt.x+14,y:pt.y+10})));
  const moved=await matrix(p);
  near(moved.k,large.k,.02);near(moved.x-large.x,14,2);near(moved.y-large.y,10,2);
  await rails(1);
  const [start,end]=await positions(p,[[2,2],[3,2]]);
  await send('touchStart',[start]);
  await send('touchMove',[{...end,id:start.id}]);await send('touchEnd',[]);
  await rails(3);
  assert.equal(await p.locator('#markers .passenger.selected').count(),1);
  await control(p,'pan').tap();
  const [pan]=await positions(p,[[2,2]]);
  await send('touchStart',[pan]);await send('touchMove',[{...pan,x:pan.x-15}]);await send('touchEnd',[]);
  await settle(p);
  near((await matrix(p)).x-moved.x,-15,2);
  await rails(3);
  await p.tap('#levels');await p.tap('button[data-level="1"]');
  await p.waitForURL('**/?level=2');await p.waitForSelector('#loading',{state:'hidden'});
  const reset=await matrix(p);
  near(reset.k,1);near(reset.x,0);near(reset.y,0);
  assert.ok(await control(p,'pan').isHidden());
  await rails(0);
  await p.tap('#levels');await p.tap('button[data-level="0"]');
  await p.waitForURL('**/?level=1');await p.waitForSelector('#loading',{state:'hidden'});
  await rails(3);
  await control(p,'in').tap();await settle(p);near((await matrix(p)).k,1.35);
  await control(p,'out').tap();await settle(p);near((await matrix(p)).k,1);
  for(let i=0;i<4;i++)await control(p,'in').tap();
  await settle(p);near((await matrix(p)).k,3);
  assert.ok(await control(p,'in').isDisabled());
  await control(p,'fit').tap();await settle(p);near((await matrix(p)).k,1);
  await rails(3);
  assert.deepEqual(errors,[]);
  await cdp.detach();await p.close();
  console.log(view.width,flat?'flat':'3D','pinch, tap, drag, pan, markers, reset and saved rails OK');
}
async function desktop(browser){
  const p=await browser.newPage({viewport:{width:1280,height:820},reducedMotion:'reduce'});
  await p.goto(origin+'/track/?level=1');
  await p.waitForSelector('#loading',{state:'hidden'});
  await p.focus('#scene');await p.keyboard.press('=');await settle(p);
  near((await matrix(p)).k,1.35);
  await p.keyboard.press('-');await settle(p);near((await matrix(p)).k,1);
  const [anchor]=await positions(p,[[1,2]]);
  await p.mouse.move(anchor.x,anchor.y);await p.mouse.wheel(0,-110);
  await p.waitForFunction(()=>document.querySelector('[data-zoom="out"]').disabled===false);
  const [after]=await positions(p,[[1,2]]);
  near(after.x,anchor.x,1.1);near(after.y,anchor.y,1.1);
  await p.mouse.click(anchor.x,anchor.y);
  assert.equal(await p.innerText('#rail'),'1');
  await p.keyboard.press('0');await settle(p);near((await matrix(p)).k,1);
  await p.keyboard.press('ArrowRight');assert.equal(await p.innerText('#rail'),'2');
  await p.close();console.log('Keyboard, wheel anchoring and mouse OK');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    await touch(browser,{width:390,height:844},false);
    await touch(browser,{width:320,height:568},false);
    await touch(browser,{width:390,height:844},true);
    await desktop(browser);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
