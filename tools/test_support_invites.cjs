// node tools/test_support_invites.cjs [base URL] [optional screenshot directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const storage='trainSupportInvites';
const editions=[
  ['zh','/','/support','updates'],
  ['en','/en/','/en/support','runs10'],
  ['ja','/ja/','/support/ja','lobby']
];

// Hold the original painting's clock still. Motion from the lobby alone
// would otherwise pass these checks even if a card lost its own animation.
async function checkArtwork(page,key){
  const changed=await page.locator('.scene').evaluate((scene,key)=>{
    const img=scene.querySelector('img');
    const canvas=document.createElement('canvas');
    canvas.width=420;canvas.height=140;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    let time=0;
    const draw=railArtwork(img,key==='n700st'?'thsr':key,key,art=>{
      const effect=supportFoil(art);
      return target=>effect(target,time);
    });
    function sample(t){
      time=t;
      const scale=canvas.width/img.naturalWidth;
      c.setTransform(scale,0,0,scale,0,(canvas.height-img.naturalHeight*scale)/2);
      draw(c,scene.parentNode.dataset.env,0);
      return c.getImageData(0,0,canvas.width,canvas.height).data;
    }
    const a=sample(0),b=sample(2.6);
    let pixels=0;
    for(let i=0;i<a.length;i+=4){
      if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>32)pixels++;
    }
    return pixels;
  },key);
  assert.ok(changed>50,key+' has no visible scene-specific motion ('+changed+' pixels)');
}

async function checkScene(page,label){
  const motion=page.locator('#motion'),choice=page.locator('#trainChoice');
  const canvas=page.locator('.scene canvas:not([hidden])');
  const frame=()=>canvas.evaluate(c=>c.toDataURL('image/jpeg',.8));
  async function train(key){
    await page.waitForFunction(key=>{
      const img=document.querySelector('.scene img');
      return img.complete&&img.naturalWidth&&new URL(img.currentSrc).pathname==='/art/'+key+'.webp';
    },key);
    await canvas.waitFor();
    assert.equal(await choice.inputValue(),key,label+' train selection');
  }
  async function playback(playing,step){
    await page.locator(playing?'.scene.playing':'.scene:not(.playing)').waitFor();
    await canvas.waitFor();
    const action=await motion.getAttribute(playing?'data-pause':'data-play');
    assert.ok(action,label+' animation control');
    assert.equal(await motion.getAttribute('aria-label'),action,label+' '+step);
    const before=await frame();
    await page.waitForTimeout(300);
    assert.equal((await frame())!==before,playing,label+' '+step);
  }
  await train('hualien');
  await playback(false,'reduced motion');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await playback(true,'automatic playback');
  await motion.click();
  await playback(false,'user pause');

  const keys=await choice.evaluate(s=>Array.from(s.options,o=>o.value));
  assert.ok(keys.length>1&&keys[0]==='hualien',label+' train options');
  const original=await frame();
  await page.click('#prevTrain');
  await train(keys.at(-1));
  assert.ok((await frame())!==original,label+' train artwork changed');
  await playback(false,'paused after switching trains');
  await page.click('#nextTrain');
  await train('hualien');
  await choice.selectOption(keys[1]);
  await train(keys[1]);
  assert.equal(new URL(page.url()).hash,'#'+keys[1],label+' direct link');
  await page.reload();
  await train(keys[1]);
  if(label==='zh 1280'){
    for(const key of keys){
      await choice.selectOption(key);
      await train(key);
      await checkArtwork(page,key);
    }
  }
  await choice.selectOption('hualien');
  await train('hualien');
  await playback(false,'paused after selecting a train');

  await page.reload();
  await playback(false,'saved pause');
  await motion.click();
  await playback(true,'resume');
  await page.emulateMedia({reducedMotion:'reduce'});
  await playback(false,'changed motion preference');
}

async function check(browser,[lang,root,external,source],width){
  const mobile=width<600, label=lang+' '+width;
  const page=await browser.newPage({viewport:{width,height:360},isMobile:mobile,hasTouch:mobile,
    colorScheme:mobile?'light':'dark',reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(label,e.message,e.stack?.slice(0,320));});
  await page.context().route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.addInitScript(()=>{
    const now=Date.now;
    Date.now=()=>now()+Number(sessionStorage.getItem('testDay'))*86400000;
  });
  const day=n=>page.evaluate(n=>sessionStorage.setItem('testDay',n),n);
  const visit=(part='')=>page.goto(base+root+part);
  const shot=name=>process.argv[3]&&page.screenshot({path:path.join(process.argv[3],name+'-'+lang+'-'+width+'.png')});
  const invite=type=>page.locator('[data-support-invite="'+type+'"]');
  const absent=async type=>assert.ok(await invite(type).isHidden(),label+' unexpected '+type);
  const link=type=>page.locator('a[data-support-invite="'+type+'"], [data-support-invite="'+type+'"] a');
  async function reveal(type,value){
    await invite(type).waitFor();
    assert.equal(await invite(type).count(),1,label);
    assert.equal(await link(type).evaluate(a=>a.origin+a.pathname),base+root+'support/',label);
    await invite(type).evaluate(el=>el.scrollIntoView({block:'center'}));
    await page.waitForFunction(([key,type,value])=>JSON.parse(localStorage.getItem(key)||'{}')[type]===value,
      [storage,type,value]);
    assert.ok(await invite(type).evaluate(el=>el.scrollWidth<=el.clientWidth+1 &&
      el.getBoundingClientRect().left>=0 && el.getBoundingClientRect().right<=innerWidth+1),label);
    await shot(type);
  }
  async function book(runs){
    await page.evaluate(n=>localStorage.setItem('cabRuns',n),runs);
    await page.locator('.career-link').waitFor({state:'attached'});
    if(await page.locator('.career-link').isHidden())await page.click('#navToggle');
    await page.click('.career-link');
    await page.locator('#lobbyDialog .logbook').waitFor();
  }
  async function closeBook(){
    await page.click('#lobbyDialog header button');
    await page.locator('#lobbyDialog').waitFor({state:'hidden'});
  }
  try{
    // An offscreen invitation must stay eligible until the reader actually sees it.
    await visit('updates/');
    const latest=page.locator('.timeline article').first();
    assert.equal(await latest.locator('[data-support-invite="updates"]').count(),1,label);
    await invite('updates').waitFor();
    assert.ok(await invite('updates').evaluate(el=>el.getBoundingClientRect().top>=innerHeight),label);
    assert.ok(!await page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}').updates,storage),label);
    await page.setViewportSize({width,height:844});
    await reveal('updates',await latest.getAttribute('id'));
    await page.reload();
    await absent('updates');
    await day(13);
    await visit();
    await book(10);
    await absent('runs10');
    await day(15);
    await visit('updates/');
    await absent('updates');
    await visit();
    await book(9);
    await absent('runs10');
    await closeBook();
    await book(10);
    await reveal('runs10',true);
    await closeBook();
    await day(30);
    await book(11);
    await absent('runs10');

    // Each edition exercises one click source. Keep the browser on the test site.
    await page.evaluate(key=>localStorage.removeItem(key),storage);
    await day(0);
    await visit(source==='updates'?'updates/':'');
    if(source==='runs10')await book(11);
    const lobby=page.locator('a.project-gift');
    const clicked=source==='lobby'?lobby:link(source);
    await page.evaluate(()=>window.addEventListener('click',e=>e.preventDefault(),{once:true}));
    await clicked.click();
    await day(89);
    await visit('updates/');
    await absent('updates');
    await visit();
    await book(10);
    await absent('runs10');
    await closeBook();
    assert.ok(await lobby.isVisible(),label);
    // Render the ordinary end card without loading the 3D engine.
    await page.evaluate(()=>{frame=()=>{};S=fresh();driveStart();S.phase='end';showOverlay('end');});
    assert.ok(await page.locator('#ovCard a.promo.gift').isVisible(),label);
    await day(91);
    if(source==='updates'){
      await visit();
      await book(10);
      await invite('runs10').waitFor();
    }else{
      await visit('updates/');
      await invite('updates').waitFor();
    }
    await visit('support/');
    const donate=page.locator('main a[href="https://sectools.tw'+external+'"]');
    await donate.waitFor();
    assert.ok(await donate.evaluate(a=>a.getBoundingClientRect().bottom<=innerHeight),label);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);
    await shot('support');
    await checkScene(page,label);
    // The alternative to donating shares only the localized game URL.
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async value=>{window.copiedGame=value;}
    },configurable:true}));
    await page.click('#copy');
    assert.equal(await page.evaluate(()=>window.copiedGame),'https://train.sectools.tw'+root);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:null}));
    await page.click('#copy');
    assert.equal(await page.locator('.actions input:visible').inputValue(),'https://train.sectools.tw'+root);
    // Even a visit from a direct bookmark must quiet new prompts across languages.
    await page.evaluate(key=>{
      localStorage.removeItem(key);
      window.addEventListener('click',e=>e.preventDefault(),{once:true});
    },storage);
    await donate.click();
    await page.goto(base+(lang==='zh'?'/en/':'/')+'updates/');
    await absent('updates');
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{
      get(){throw new DOMException('Storage blocked','SecurityError');}
    }));
    await visit('updates/');
    await absent('updates');
    assert.ok(await page.locator('.timeline article .go').first().isVisible(),label);
    assert.deepEqual(errors,[],label);
    console.log('Support invitations',label,'OK');
  }finally{await page.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const width of [390,1280])for(const edition of editions)await check(browser,edition,width);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
