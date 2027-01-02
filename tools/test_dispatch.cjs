'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8119';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({locale:'zh-TW',viewport:{width:1380,height:880}});
    await p.addInitScript(()=>localStorage.setItem('home-intro-seen','1'));
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/');
  await p.waitForSelector('.dispatch-entry');
  if(process.env.SHOTS)await p.screenshot({path:'/private/tmp/dispatchhome.jpg'});
  await Promise.all([p.waitForURL('**/dispatch/',{waitUntil:'domcontentloaded'}),p.click('.dispatch-entry')]);
  await p.waitForFunction(()=>document.getElementById('loading')?.hidden||!document.getElementById('mapRetry')?.hidden);
  assert.deepEqual(errors,[],'Render failures must not be mistaken for a slow map');
  assert.equal(await p.locator('#points button').count(),3);
  assert(await p.isHidden('#loading'));
  for(const [width,height] of [[1366,850],[390,844],[320,568],[844,390]]){
   await p.setViewportSize({width,height});
   await p.waitForFunction(()=>W===map.clientWidth&&H===map.clientHeight);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(await p.evaluate(()=>document.getElementById('play').getBoundingClientRect().bottom<=innerHeight));
   if(process.env.SHOTS)await p.screenshot({path:'/private/tmp/dispatch'+width+'.jpg',quality:95});
  }
  await p.setViewportSize({width:1280,height:816});
  assert.equal(await p.inputValue('#track'),'yt');
  await p.selectOption('#track','local');
  await p.click('#play');
  await p.waitForFunction(()=>beat>.4&&sound.spectrum()?.some(v=>v>0));
  if(process.env.SHOTS){
    await p.evaluate(()=>{for(let i=0;i<78;i++)advance(.25);paint()});
    await p.screenshot({path:'/private/tmp/dispatch-live.jpg',quality:95});
  }
  await p.keyboard.press('1');
  assert.equal(await p.evaluate(()=>points[0]),1);
  await p.click('#hold');
  assert(await p.evaluate(()=>hold));
  await p.focus('.rail-lang select');
  await p.keyboard.press('2');
  assert.equal(await p.evaluate(()=>points[1]),0,'select controls must not switch tracks');
  await p.click('#pause');
  const n=await p.evaluate(()=>beat);await p.waitForTimeout(150);
  assert.equal(await p.evaluate(()=>beat),n);
  await p.click('#ok');await p.click('#sound');
  assert(await p.evaluate(()=>mode==='run'&&muted));
  await p.click('#help');await p.click('#exit');
  await p.waitForFunction(()=>mode==='intro');
  const shifts=['harbour','city','harbour','forest','snow','city'];
  assert.equal(await p.locator('.choices button').count(),shifts.length);
  const stations=new Set();
  for(let level=0;level<shifts.length;level++){
    await p.locator('.choices button').nth(level).click();
    assert.equal(await p.evaluate(()=>config().theme),shifts[level]);
    const stops=await p.locator('.stop span').allTextContents();
    assert.equal(stops.length,4);stations.add(stops.join('/'));
    assert.equal(stops.includes('燈塔'),level===0);
    if(process.env.SHOTS)await p.screenshot({path:'/private/tmp/dispatch-stage'+level+'.jpg',quality:95});
    await p.click('#play');
    const result=await p.evaluate(()=>{
      // Change one beat before the crossing, after any previous lock.
      advance(Math.ceil(beat)-beat);
      for(let i=0;i<3000&&mode==='run';i++){
        const d=config().duration;
        for(const t of trains){
          const age=beat-t.at;
          if(age===d-1&&points[0]!==Math.floor(t.dest/2))flip(0);
          const s=t.fork+1;
          if(age===2*d-1&&points[s]!==t.dest%2)flip(s);
        }
        advance(.125);
      }
      return {good,mode,count:orders.length,score,record:best(),longest,perfect,clear:medal(stage)};
    });
    assert.equal(result.good,result.count);assert.equal(result.mode,'end');assert(result.record>=result.score);
    assert.equal(result.clear,'1');assert.equal(result.longest,result.count);
    if(level===4)assert(result.perfect>=4);
    const last=level===shifts.length-1;
    assert.equal(await p.isVisible('button[value=next]'),!last);
    await p.click(last?'#exit':'button[value=next]');await p.waitForFunction(()=>mode==='intro');
    assert.equal(await p.evaluate(()=>stage),last?level:level+1);
    console.log(level,result);
  }
  assert.equal(stations.size,shifts.length);
  assert.equal(await p.locator('.choices button[data-medal="1"]').count(),shifts.length);
  await p.click('#play');
  assert(await p.evaluate(()=>{
    while(mode==='run'&&beat<120)advance(.25);
    return mistakes===1&&mode==='end'&&nextLevel.hidden;
  }),'Midnight must stop on the first miss');
  await p.click('#exit');await p.waitForFunction(()=>mode==='intro');
  await p.locator('.choices button').nth(2).click();
  await p.click('#play');
  assert(await p.evaluate(()=>{
    const c=config();advance(c.duration-beat+.01);flip(0);
    if(points[0]!==0)return false;
    while(mode==='run'&&beat<300)advance(.25);
    return mistakes===3&&mode==='end';
  }));
  const failed=await p.evaluate(()=>orders.slice());
  await p.click('#ok');await p.waitForFunction(()=>mode==='run');
  assert.deepEqual(await p.evaluate(()=>orders),failed,'retry must preserve the complete schedule');
  assert(await p.evaluate(()=>!good&&!mistakes&&!score&&!hold&&beat<2));
  // The one-percent draw must leave the play area and keyboard focus alone.
  assert(await p.evaluate(()=>{
    const draw=Math.random;
    const bounds=()=>[$('hold'),$('map'),...document.querySelectorAll('#points button,#switches button')].map(el=>{
      const r=el.getBoundingClientRect();
      return [r.left,r.top,r.width,r.height].join(',');
    }).join('|');
    const ad=$('stationNotice'),tip=$('tip');
    $('hold').focus();
    const before=bounds();
    try{
      Math.random=()=>.01;notice.reset(false);notice.halfway();
      if(!ad.hidden)return false;
      Math.random=()=>.00999;notice.reset(false);notice.halfway();
      if(ad.hidden||!tip.hidden||bounds()!==before||document.activeElement!==$('hold'))return false;
      notice.close();notice.halfway();
      if(!ad.hidden||tip.hidden)return false;
      notice.reset(true);notice.halfway();
      return ad.hidden&&bounds()===before;
    }finally{Math.random=draw;notice.close()}
  }));

  const phone=await browser.newPage({hasTouch:true,viewport:{width:320,height:568},reducedMotion:'reduce'});
  phone.on('pageerror',e=>errors.push(e.message));
  await phone.addInitScript(()=>{
    if(sessionStorage.noSpeech){
      Object.defineProperty(window,'speechSynthesis',{value:undefined});return;
    }
    window.spoken=[];
    const synth=new EventTarget();
    synth.getVoices=()=>['zh-TW','ja-JP','en-US'].map(lang=>({lang,name:lang,voiceURI:'test-'+lang}));
    synth.speak=u=>spoken.push([u.lang,u.voice?.voiceURI,u.text]);
    synth.cancel=()=>{window.cancelled=true};
    Object.defineProperty(window,'speechSynthesis',{value:synth});
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
  });
  await phone.route('**/dispatch/dispatch.js*',r=>r.abort(),{times:1});
  await phone.goto(base+'/dispatch/');
  await phone.waitForSelector('#mapRetry');
  assert.equal(await phone.textContent('#mapStatus'),'調度地圖載入失敗。');
  await phone.tap('#mapRetry');
  await phone.waitForSelector('#loading',{state:'hidden'});
  for(const [prefix,tip,language,snowStop] of [['','點 1 切到 CD','zh-TW','溫泉'],['en/','Tap 1 for CD','en-US','Onsen'],['ja/','1 を押して CD へ','ja-JP','温泉']]){
    await phone.goto(base+'/'+prefix+'dispatch/');
    await phone.waitForFunction(()=>document.getElementById('loading')?.hidden);
    assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&$('play').getBoundingClientRect().bottom<=innerHeight));
    await phone.locator('.choices button').nth(4).tap();
    assert.equal(await phone.locator('.stop span').last().textContent(),snowStop);
    assert.equal(await phone.locator('#radioVoice option').count(),3);
    assert.equal(await phone.inputValue('#radioVoice'),'');
    await phone.selectOption('#radioVoice','test-'+language);
    assert(await phone.evaluate(()=>spoken.at(-1)[2].includes(config().stops[0])));
    await phone.reload();await phone.waitForFunction(()=>document.getElementById('loading')?.hidden);
    assert.equal(await phone.inputValue('#radioVoice'),'test-'+language);
    await phone.selectOption('#track','local');
    const original=await phone.evaluate(()=>orders.slice());
    await phone.tap('#points button:nth-child(2)');
    assert.equal(await phone.textContent('#target'),'B');
    await phone.tap('#play');
    assert.deepEqual(await phone.evaluate(()=>spoken.at(-1).slice(0,2)),[language,'test-'+language]);
    await phone.selectOption('#radioVoice','');
    assert(await phone.evaluate(()=>window.cancelled));
    assert.deepEqual(await phone.evaluate(()=>points),[0,1,1],'keep the tested switches');
    assert.deepEqual(await phone.evaluate(()=>orders),original);
    await phone.tap('#pause');await phone.tap('#retry');
    await phone.waitForFunction(()=>mode==='run');
    assert.deepEqual(await phone.evaluate(()=>orders),original,'retry while paused');
    assert(await phone.evaluate(()=>{
      advance(9.1-beat);
      return $('switches').firstChild.getAttribute('aria-disabled')==='true'&&$('points').firstChild.classList.contains('busy');
    }));
    // A real tap can land during a lock. Don't let Playwright wait until it clears.
    await phone.tap('#switches button:first-child',{force:true});
    assert.equal(await phone.evaluate(()=>points[0]),0,'passing trains lock both controls');
    await phone.evaluate(()=>advance(12-beat));
    assert.equal(await phone.textContent('#advice'),tip);
    assert.equal(await phone.locator('.suggest').count(),2);
    await phone.tap('#switches button.suggest');
    assert.equal(await phone.evaluate(()=>points[0]),1);
    await phone.tap('#points button.suggest');
    assert.equal(await phone.evaluate(()=>points[1]),0);
    await phone.tap('#hold');
    assert(await phone.evaluate(()=>{
      while(beat<40)advance(.25);
      return good===2&&hold&&sent===2;
    }));
    await phone.tap('#hold');
    assert(await phone.evaluate(()=>{
      // Following only the beginner hints should always produce a clear run.
      for(let i=0;i<1200&&mode==='run';i++){
        const hint=Number(guide.dataset.hint);
        if(hint>=0)flip(hint);
        advance(.25);
      }
      return good===orders.length&&!mistakes&&mode==='end';
    }));
    await phone.tap('#exit');await phone.waitForFunction(()=>mode==='intro');
    // Test the loading status alongside the media player, without a request to YouTube.
    await phone.evaluate(()=>{window.YT={Player:class{constructor(el){this.el=el}getIframe(){return this.el}destroy(){}}}});
    await phone.selectOption('#track','yt');await phone.tap('#play');
    await phone.waitForSelector('#trackState.busy');
    for(const [width,height] of [[320,568],[390,844],[568,320],[320,568]]){
      await phone.setViewportSize({width,height});
      await phone.waitForFunction(()=>W===map.clientWidth&&H===map.clientHeight);
      assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&H>=100&&
        $('hold').getBoundingClientRect().bottom<=innerHeight&&$('trackState').getBoundingClientRect().right<=innerWidth),
        prefix+' player status and controls at '+width+'×'+height);
    }
  }
  await phone.evaluate(()=>{sessionStorage.noSpeech='1'});
  await phone.goto(base+'/dispatch/');
  await phone.waitForFunction(()=>document.getElementById('loading')?.hidden);
  assert.equal(await phone.locator('#radioVoice').count(),0);
  await phone.close();
  assert.deepEqual(errors,[]);
  console.log('Six shifts, medals, pause, notice, interlocks, retries, mobile layout, zh/en/ja speech and guidance OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
