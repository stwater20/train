'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8119';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    let release;
    const wait=new Promise(resolve=>release=resolve);
    await p.route('**/dispatch.js*',async route=>{await wait;await route.continue()});
    await p.route('https://www.youtube.com/iframe_api',r=>r.fulfill({
      contentType:'application/javascript',body:`
      window.YT={Player:class{
        constructor(el,{events,videoId}){
          this.el=el;this.time=0;this.events=events;this.id=videoId;window.mock=this;
        }
        getIframe(){return this.el}
        playVideo(){this.state(1)}
        pauseVideo(){this.state(2)}
        getCurrentTime(){return this.time}
        state(data){this.events.onStateChange({data})}
        mute(){this.muted=true}
        unMute(){this.muted=false}
        destroy(){this.el.remove()}
      }};
      onYouTubeIframeAPIReady();`}));
    await p.goto(base+'/dispatch/',{waitUntil:'commit'});
    await p.waitForSelector('#loading');
    assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#loading .shuttle')).animationName),'shuttle');
    release();
    await p.click('#play');
    await p.waitForFunction(()=>window.mock);
    assert.equal(await p.evaluate(()=>mock.id),'cg827JeX9ws');
    assert(await p.isVisible('#trackState.busy'));
    for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1366,850]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(()=>W===map.clientWidth&&H===map.clientHeight);
      const box=await p.locator('#video').boundingBox();
      assert(box.width>=200&&box.height>=200);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert(await p.evaluate(()=>['hold','switches'].every(id=>$(id).getBoundingClientRect().bottom<=innerHeight)),
        'video must leave room for dispatch controls at '+width+'×'+height);
      assert(await p.evaluate(()=>H>=100&&W>=260),'map must remain playable');
    }
    assert.equal(await p.evaluate(()=>beat),0);
    await p.evaluate(()=>{mock.events.onReady();mock.time=.3});
    await p.waitForFunction(()=>beat===.5);
    await p.evaluate(()=>{mock.state(3);mock.time=4});
    await p.click('#sound');
    assert(await p.evaluate(()=>mock.muted&&beat===.5));
    await p.evaluate(()=>{mock.state(1);mock.time=4.3});
    await p.waitForFunction(()=>beat>.99);
    await p.click('#pause');
    await p.evaluate(()=>mock.time=10);
    await p.click('#ok');
    await p.waitForFunction(()=>mode==='run');
    assert(await p.evaluate(()=>Math.abs(beat-1)<.001));
    await p.evaluate(()=>mock.events.onError({data:150}));
    await p.waitForFunction(()=>beat>1.1);
    assert.equal(await p.inputValue('#track'),'local');
    assert(await p.isHidden('#video'));
    assert.deepEqual(errors,[]);
    console.log('Loader, video size, timing, buffering, mute, pause and fallback OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
