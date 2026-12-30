'use strict';
// NODE_PATH=... node tools/test_track_ui.cjs [http://127.0.0.1:8159]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8159';
const errors = [];

async function openGame(browser, phone) {
  const p = await browser.newPage({
    viewport:phone ? {width:390,height:844} : {width:1280,height:800},
    isMobile:phone, hasTouch:phone, deviceScaleFactor:1,
    reducedMotion:phone ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('requestfailed',r=>{
    if (r.url().startsWith(base+'/track/') && r.failure()?.errorText !== 'net::ERR_ABORTED') {
      errors.push(r.url()+' '+r.failure()?.errorText);
    }
  });
  // Hold back the last script once to verify that loading is visible before input.
  let release;
  const gate = new Promise(resolve=>{release=resolve;});
  await p.route('**/track/game.js*',async route=>{
    await gate;
    await route.continue();
  },{times:1});
  const navigation = p.goto(base+'/track/', {waitUntil:'domcontentloaded',timeout:35000});
  try {
    await p.waitForSelector('#loading:visible');
    assert.ok((await p.innerText('#loading')).trim().length);
  } finally {
    release();
    await navigation;
  }
  await ready(p);
  return p;
}
async function ready(p) {
  await p.waitForSelector('#loading',{state:'hidden'});
  await p.waitForSelector('#scene canvas:visible');
  await p.waitForSelector('#markers [data-tile="F"]');
  assert.equal(await p.locator('#scene.flat').count(),0,'WebGL renderer unexpectedly fell back');
  assert.ok((await p.innerText('#title')).trim().length);
}
async function checkLayout(p,width,height) {
  await p.setViewportSize({width,height});
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const layout = await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const out = ['.brand','#levels','#language','#tools','#go','#clock','#stars','#scene']
      .filter(s=>rect(s).left < -1 || rect(s).right > innerWidth + 1 || !rect(s).width);
    return {out,overflow:document.documentElement.scrollWidth - innerWidth,
      sceneHeight:rect('#scene').height, goBottom:rect('#go').bottom,
      controls:rect('#go').height};
  });
  assert.deepEqual(layout.out,[],width+' controls outside width');
  assert.ok(layout.overflow<=1,width+'px page has horizontal overflow');
  assert.ok(layout.sceneHeight>=150 && layout.controls>=36,JSON.stringify(layout));
  if (height>=667) assert.ok(layout.goBottom<=height+1,JSON.stringify(layout));
}
async function project(p,cells) {
  // Invert the orthographic coordinate transform, in CSS pixels. Recompute
  // after resizing the viewport, so the test also covers rotated phones.
  return p.evaluate(list=>{
    const point=(x,y)=>window.BoardScene.coords({clientX:x,clientY:y});
    const [u,v]=point(0,0), [a,b]=point(1,0), [c,d]=point(0,1);
    const det=(a-u)*(d-v)-(c-u)*(b-v);
    return list.map(([x,z])=>({
      x:((x-u)*(d-v)-(z-v)*(c-u))/det,
      y:((z-v)*(a-u)-(x-u)*(b-v))/det,
    }));
  },cells);
}
async function drag(p,cells) {
  const coords=await project(p,cells);
  const client=await p.context().newCDPSession(p);
  try {
    const send=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await send('touchStart',[coords[0]]);
    for(const cell of coords.slice(1)) await send('touchMove',[cell]);
    await send('touchEnd',[]);
  } finally { await client.detach(); }
}
const line=[[0,2],[1,2],[2,2],[3,2],[4,2],[5,2]];
const finish='#markers [data-tile="F"].selected';
const board='#markers .passenger.selected';
async function desktop(browser) {
  const p = await openGame(browser,false);
  const first = await p.innerText('#title');
  await checkLayout(p,1280,800);
  const before = await p.innerText('#stats');
  await p.click('#hint');
  await p.waitForSelector('#guideCell.hint',{state:'attached'});
  assert.equal(await p.innerText('#stats'),before,'Hint must not build tracks');
  await p.focus('#scene');
  for(let i=0;i<5;i++) await p.keyboard.press('ArrowRight');
  await p.waitForSelector(finish);
  assert.equal(await p.locator(board).count(),1);
  await p.click('#undo');
  assert.equal(await p.locator(finish).count(),0);
  await p.click('#redo');
  await p.waitForSelector(finish);
  await p.click('#sound');
  const sound=await p.getAttribute('#sound','aria-pressed');
  await p.reload({waitUntil:'domcontentloaded'});
  await ready(p);
  assert.equal(await p.getAttribute('#sound','aria-pressed'),sound);
  assert.equal(await p.innerText('#rail'),'5','Reload should restore track layout');
  await p.waitForSelector(finish);
  await p.click('#clear');
  assert.equal(await p.innerText('#stats'),before);
  // Bypass the passenger tile and check that reaching the terminus alone loses.
  const miss = await project(p,[[1,2],[2,2],[2,3],[3,3],[4,3],[4,2],[5,2]]);
  for(const {x,y} of miss) await p.mouse.click(x,y);
  await p.waitForSelector(finish);
  assert.equal(await p.locator(board).count(),0);
  assert.ok(await p.locator('#guide.error').isVisible(),'Missing passenger warning');
  const speed = await p.innerText('#speed');
  await p.click('#speed');
  assert.notEqual(await p.innerText('#speed'),speed);
  await p.click('#go');
  await p.waitForSelector('dialog[open] #retry',{timeout:18000});
  assert.equal(await p.locator('dialog[open] #next:visible').count(),0);
  await p.click('#retry');
  await p.click('#clear');
  assert.equal(await p.innerText('#rail'),'0');
  await p.focus('#scene');
  for(let i=0;i<5;i++) await p.keyboard.press('ArrowRight');
  await p.waitForSelector(finish);
  assert.equal(await p.innerText('#pax'),'2');
  console.log('Desktop layout, keyboard, mouse, saved route, redo and failure passed');
  await p.click('#go');
  await p.click('#go');
  await p.waitForSelector('dialog[open]');
  const clock = await p.innerText('#clock');
  await p.waitForTimeout(450);
  assert.equal(await p.innerText('#clock'),clock);
  await p.keyboard.press('Escape');
  await p.waitForSelector('#resume',{state:'hidden'});
  await p.waitForSelector('dialog[open] #next',{timeout:18000});
  await p.click('#next');
  await ready(p);
  assert.notEqual(await p.innerText('#title'),first);
  await p.reload({waitUntil:'domcontentloaded'});
  await ready(p);
  await p.click('#levels');
  const levels = p.locator('dialog[open] button[data-level]');
  assert.equal(await levels.count(),16);
  assert.ok(await levels.nth(1).isEnabled());
  await levels.first().click();
  await ready(p);
  assert.equal(await p.innerText('#title'),first);
  assert.match(await p.innerText('#stars'),/★★★/);
  console.log('Desktop pause, next stage and saved stars passed');
  await p.close();
}
async function mobile(browser) {
  const p = await openGame(browser,true);
  for(const size of [[320,568],[375,667],[844,390],[390,844]]) await checkLayout(p,...size);
  console.log('Mobile layout passed');
  const [tap] = await project(p,[[1,2]]);
  await p.touchscreen.tap(tap.x,tap.y);
  await p.tap('#undo');
  await drag(p,line);
  await p.waitForSelector(finish);
  assert.equal(await p.locator(board).count(),1);
  await p.tap('#go');
  await p.waitForSelector('dialog[open] #next',{timeout:18000});
  await p.tap('#next');
  await ready(p);
  await p.tap('#levels');
  await p.tap('dialog button[data-level="0"]');
  await ready(p);
  assert.match(await p.innerText('#stars'),/★★★/);
  console.log('Mobile tap, drag and victory passed');
  for(const locale of ['en','ja']){
    const url='/'+locale+'/track/';
    await Promise.all([p.waitForURL(base+url+'?level=1'),p.selectOption('#language',url)]);
    await ready(p);
    assert.equal(await p.getAttribute('html','lang'),locale);
    await checkLayout(p,320,568);
    await checkLayout(p,390,844);
    await p.tap('#levels');
    await p.tap('dialog button[data-level="0"]');
    await ready(p);
    assert.match(await p.innerText('#stars'),/★★★/);
  }
  // Exercise the same gestures on the flat renderer a phone gets without WebGL.
  await p.route('**/track/vendor/three*.js*',route=>route.fulfill({
    contentType:'text/javascript',body:'/* WebGL unavailable */'
  }));
  await p.goto(base+'/track/?level=1');
  await p.waitForSelector('#loading',{state:'hidden'});
  await p.waitForSelector('#scene.flat canvas');
  if(await p.isEnabled('#clear')) await p.tap('#clear');
  await drag(p,line);
  await p.waitForSelector(finish);
  assert.equal(await p.innerText('#rail'),'5');
  await p.close();
}
(async()=>{
  const browser = await chromium.launch({channel:'chrome',headless:true,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try {
    await desktop(browser);
    await mobile(browser);
    assert.deepEqual(errors,[]);
    console.log('Track UI OK. Loading, keyboard, pointer, touch, layout, pause, retry and persistent progress.');
  } finally {
    if(errors.length) console.error(errors);
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
