// node tools/test_home_live.cjs [screenshot directory] — offline, no real map or analytics requests.
'use strict';
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {chromium}=require('playwright');
const root=join(__dirname,'..'),origin='https://site.test',shots=process.argv[2];
const labels={'':'查車次・看誤點','/en':'Trains & delays','/ja':'列車・遅延情報'};
if(shots)mkdirSync(shots,{recursive:true});

// Check the first screen before tap() or click() gets a chance to auto-scroll.
async function checkHeader(page,name){
  const issues=await page.evaluate(async()=>{
    // The shortcut switches between the header and the poster on resize.
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const issues=[];
    const controls=['[data-live-entry="quick"]','.scene-preview','#sceneMotion'];
    const boxes=controls.map(sel=>{
      const el=document.querySelector(sel),r=el.getBoundingClientRect();
      if(r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight||
        !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push('clipped or obscured '+sel);
      return r;
    });
    if(boxes[0].height<44)issues.push('Live target shorter than 44px');
    for(const [i,a] of boxes.entries())for(let j=0;j<i;j++){
      const b=boxes[j];
      if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)
        issues.push(controls[i]+' overlaps '+controls[j]);
    }
    for(const sel of ['html','.overlay.is-title','.lobby','[data-live-entry="quick"]','.live-entry','#ovGo','#ovRide']){
      const el=document.querySelector(sel);
      if(el.scrollWidth>el.clientWidth+1)issues.push('horizontal overflow in '+sel);
    }
    return issues;
  });
  assert.deepEqual(issues,[],name+' '+issues.join(', '));
}

async function check(browser,prefix,width,height){
  const mobile=width<=840;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    locale:'zh-TW',serviceWorkers:'block',reducedMotion:'reduce'});
    await page.addInitScript(()=>localStorage.setItem('home-intro-seen','1'));
  page.setDefaultTimeout(7000);
  const name=(prefix.slice(1)||'zh')+'-'+width,home=origin+prefix+'/',live=home+'live/';
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.href==='https://rail-play.sectools.tw/status')return route.fulfill({
      headers:{'Access-Control-Allow-Origin':'*'},json:{online:0,available:0,full:false}});
    if(url.origin!==origin)return route.abort();
    if(url.href===live)return route.fulfill({contentType:'text/html',body:'<title>Live</title>'});
    return route.fulfill({path:join(root,decodeURIComponent(url.pathname),url.pathname.endsWith('/')?'index.html':'')});
  });
  const quick=page.locator('a[data-live-entry="quick"]');
  const card=page.locator('a.live-entry[data-live-entry="card"]');
  const press=(el,trial=false)=>mobile?el.tap({trial}):el.click({trial});
  async function visit(){
    await page.goto(home,{waitUntil:'load'});
    await page.locator('.lobby .journey').waitFor();
    await page.evaluate(()=>document.fonts.ready);
  }
  async function follow(el){
    assert.equal(await el.getAttribute('href'),prefix+'/live/',name);
    await press(el);
    await page.waitForURL(live);
  }
  try{
    await visit();
    assert.equal(await quick.count(),1,name);
    assert.ok((await quick.innerText()).includes(labels[prefix]),name+' missing '+labels[prefix]);
    await checkHeader(page,name);
    if(shots)await page.screenshot({path:join(shots,name+'.png')});
    await follow(quick);
    await visit();
    if(mobile){
      await press(page.locator('#navToggle'));
      const menuLink=page.locator('.station-nav .nav-map');
      assert.equal(await menuLink.getAttribute('href'),prefix+'/live/');
      await press(menuLink,true);
      await press(page.locator('#navToggle'));
      assert.equal(await menuLink.isVisible(),false);
      await checkHeader(page,name);
    }else{
      assert.equal(await page.locator('.station-nav .nav-map').isVisible(),false);
      for(const edge of [370,720,721,840,841,960,961,1024,1041,1121,1181,1200,1280,1281,1361]){
        await page.setViewportSize({width:edge,height});
        await checkHeader(page,(prefix.slice(1)||'zh')+'-'+edge);
      }
      await page.setViewportSize({width,height});
    }
    for(const sel of ['#ovGo','#ovRide']){
      const button=page.locator(sel);
      assert.ok(await button.evaluate(e=>e.getBoundingClientRect().height>=44),name+' '+sel);
      await press(button,true);
    }
    assert.ok(await card.evaluate(a=>a.getBoundingClientRect().bottom<=
      document.querySelector('.play-shelf').getBoundingClientRect().top+1),name+' Live card must precede games');
    await page.evaluate(()=>{window.zaraz={track(){throw new Error('blocked')}}});
    await card.scrollIntoViewIfNeeded();
    if(shots)await page.screenshot({path:join(shots,name+'-card.png')});
    await follow(card);
    assert.deepEqual(errors,[],name);
  }finally{await page.close()}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const prefix of Object.keys(labels)){
      for(const [w,h] of [[320,568],[375,667],[390,844],[1366,844]])await check(browser,prefix,w,h);
    }
    console.log('Home Live links, cards and departure controls OK in 3 languages, 4 viewports and 15 additional breakpoint widths');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
