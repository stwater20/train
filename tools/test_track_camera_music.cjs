// node tools/test_track_camera_music.cjs http://127.0.0.1:8191 [screenshots]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8191').origin,shots=process.argv[3];
assert(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
if(shots)require('node:fs').mkdirSync(shots,{recursive:true});
const settle=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const status=p=>p.evaluate(()=>{
  const b=document.querySelector('#scene').getBoundingClientRect();
  return {...boardZoom.read(b.width,b.height),flat:BoardScene.flat,rails:+document.querySelector('#rail').textContent};
});
const cell=(p,x,z)=>p.evaluate(([x,z])=>{
  const at=(clientX,clientY)=>BoardScene.coords({clientX,clientY});
  const [a,b]=at(0,0),[c,d]=at(1,0),[e,f]=at(0,1),det=(c-a)*(f-b)-(e-a)*(d-b);
  return {x:((x-a)*(f-b)-(z-b)*(e-a))/det,y:((z-b)*(c-a)-(x-a)*(d-b))/det};
},[x,z]);

async function music(p,requests){
  await p.tap('#music');
  await p.selectOption('#musicSelect','city');
  const rect=await p.locator('#musicPanel').boundingBox();
  const {width,height}=p.viewportSize();
  assert(rect.x>=0&&rect.x+rect.width<=width+1&&rect.height+rect.y<=height,JSON.stringify(rect));
  await p.locator('#musicVolume').fill('23');
  assert.equal(requests.length,0,'Picking a song alone must not request audio');
  await p.tap('#musicPlay');
  await p.waitForFunction(()=>window._track&&!_track.paused&&_track.currentTime>.05);
  assert.equal(await p.evaluate(()=>_track.volume),.23);
  await p.selectOption('#musicSelect','coast');
  await p.waitForFunction(()=>_track.currentTime>0&&_track.src.endsWith('/coast.mp3'));
  await p.tap('#musicClose');
  await p.tap('#sound');
  assert.equal(await p.evaluate(()=>_track.paused),false);
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await p.evaluate(()=>_track.paused),true);
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
  await p.waitForFunction(()=>!_track.paused);
  await p.tap('#music');await p.tap('#musicPlay');
  assert.equal(await p.evaluate(()=>_track.paused),true);
  await p.reload();await p.waitForSelector('#loading',{state:'hidden'});await p.tap('#music');
  assert.equal(await p.inputValue('#musicVolume'),'23');
  assert.equal(await p.inputValue('#musicSelect'),'coast');
  assert.equal(await p.locator('#musicPlay').getAttribute('aria-pressed'),'false');
  assert.equal(await p.evaluate(()=>!!window._track),false);
  await p.keyboard.press('Escape');
  assert(await p.locator('#musicPanel').isHidden());
}

async function view(browser,mobile){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:844},
    isMobile:mobile,hasTouch:true,deviceScaleFactor:1.5,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  p.on('request',r=>{if(r.url().includes('/live/music'))requests.push(r.url())});
  await p.addInitScript(()=>{
    const A=window.Audio;
    window.Audio=class extends A{constructor(...a){super(...a);window._track=this}};
  });
  const snap=async name=>{
    if(shots)await p.screenshot({path:shots+'/'+(mobile?'phone-':'pc-')+name+'.jpg',quality:94,scale:'css'});
  };
  const control=c=>p.locator('[data-zoom="'+c+'"]');
  const load=async n=>{
    await p.goto(origin+'/track/?level='+n);
    await p.waitForSelector('#loading',{state:'hidden'});
    await settle(p);assert.equal((await status(p)).flat,false);
  };
  await load(1);
  await music(p,requests);
  const b=await p.locator('#scene').boundingBox();
  const cx=b.x+b.width*.5,cy=b.y+b.height*.5;
  const cdp=await p.context().newCDPSession(p);
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const move=async(dx,dy)=>{
    if(mobile){
      await touch('touchStart',[{x:cx,y:cy,id:1}]);
      await touch('touchMove',[{x:cx+dx,y:cy+dy,id:1}]);await touch('touchEnd',[]);
    }else{
      await p.mouse.move(cx,cy);await p.mouse.down({button:'right'});
      await p.mouse.move(cx+dx,cy+dy,{steps:3});await p.mouse.up({button:'right'});
    }
    await settle(p);
  };
  if(mobile)await control('orbit').click();
  for(let i=0;i<4;i++)await move(b.width*.29,-b.height*.12);
  const low=await status(p);
  assert.ok(Math.abs(low.yaw)>2*Math.PI&&low.pitch<-.88,JSON.stringify(low));
  assert.equal(low.rails,0);await snap('low');
  await move(0,b.height*.41);await move(0,b.height*.42);
  assert((await status(p)).pitch>.55);
  await snap('overhead');
  if(mobile){
    await control('orbit').click();
    const points=[{x:cx-47,y:cy,id:1},{x:cx+47,y:cy,id:2}];
    await touch('touchStart',points.slice(0,1));await touch('touchStart',points);
    await touch('touchMove',[{x:cx-31,y:cy-36,id:1},{x:cx+31,y:cy+36,id:2}]);
    await touch('touchEnd',[]);
    await settle(p);assert((await status(p)).yaw-low.yaw>.5);assert.equal((await status(p)).rails,0);
  }
  const t=await cell(p,1,2);
  if(mobile)await p.touchscreen.tap(t.x,t.y);else await p.mouse.click(t.x,t.y);
  assert.equal((await status(p)).rails,1);
  await control('fit').click();await settle(p);
  const final=await status(p);
  assert.equal(final.yaw,0);assert.equal(final.pitch,0);assert.equal(final.rails,1);
  await load(16);
  if(mobile)await control('orbit').click();
  await move(b.width*.17,-b.height*.22);await snap('twilight');
  assert.deepEqual(errors,[]);console.log(mobile?'Mobile':'PC','360°, 6–90°, placement, reset, music OK');
  await cdp.detach();await p.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    await view(browser,false);
    await view(browser,true);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
