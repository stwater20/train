// node tools/test_express_ui.cjs [port or origin]. No requests leave the local server.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const arg=process.argv[2]||'8000';
const base=/^\d+$/.test(arg)?'http://127.0.0.1:'+arg:arg.replace(/\/$/,'');
const api=`
  window.calls=[];
  window.YT={Player:class{
    constructor(mount,{events,videoId}){
      window.player=this;this.events=events;this.state=-1;
      this.frame=document.createElement('iframe');mount.replaceWith(this.frame);
      calls.push(videoId);
      queueMicrotask(()=>events.onReady({target:this}));
    }
    getIframe(){return this.frame;}
    getPlayerState(){return this.state;}
    change(data){this.state=data;this.events.onStateChange({target:this,data});}
    playVideo(){calls.push('play');this.change(1);}
    pauseVideo(){calls.push('pause');this.change(2);}
    destroy(){calls.push('destroy');this.frame.remove();}
  }};
  window.onYouTubeIframeAPIReady();`;

async function main(){
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({locale:'zh-TW',isMobile:true,hasTouch:true,
      viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'no-preference'});
    page.setDefaultTimeout(10000);
    const errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    const watch='https://www.youtube.com/watch?v=7G7umMPwlO4';
    await page.context().route('**/*',r=>{
      const url=r.request().url();
      if(url.includes('youtube.com/'))requests.push(url);
      if(url===watch)return r.fulfill({contentType:'text/html',body:'<title>Mock watch page</title>'});
      if(url==='https://www.youtube.com/iframe_api')return r.fulfill({contentType:'text/javascript',body:api});
      return url.startsWith(base+'/')?r.continue():r.abort();
    });
    const el=s=>page.locator(s);
    const tap=s=>el(s).tap();
    const pause=()=>page.keyboard.press('p');
    const labels=()=>page.evaluate(()=>['bDoor','bCall','score','clock'].map(id=>
      (id.startsWith('b')?$(id):$(id).previousElementSibling).textContent));
    async function open(){
      await page.goto(base+'/hualien/',{waitUntil:'domcontentloaded'});
      await el('#ovExpress').waitFor();
      // Keep the real input and overlay handlers. Freeze the opening shot until tapped.
      await page.evaluate(()=>{frame=()=>{};prepareCab=async()=>true;sfxOn=voiceOn=false;});
      await page.addStyleTag({content:'#zeroLaunch{animation-play-state:paused!important}'});
      await tap('#ovExpress');
    }
    async function roll(value){
      await tap('#bDoor');
      const result=await page.evaluate(value=>{
        if(S.notch!==5)throw Error('Expected P5 on departure');
        // Force only the departure draw. Every subsequent frame uses the real RNG.
        const original=Math.random;
        try{Math.random=()=>value;step(1/60);}
        finally{Math.random=original;}
        if(S.intrusion===null)return false;
        if(!S.intrusion||typeof S.intrusion!=='object')throw Error('Unknown event state');
        for(let i=0;i<60*60&&!$('zeroAlert');i++)step(1/60);
        return S.pos>=END*.2&&S.pos<END*.21;
      },value);
      assert.equal(result,value<.001,'unexpected incident draw or trigger distance');
      assert.equal(await el('#zeroAlert .zero-reclaim').isVisible(),value<.001);
    }
    const ticks=n=>page.evaluate(n=>{for(let i=0;i<n;i++)step(1/60);},n);
    async function finish(award=false){
      const result=await page.evaluate(()=>{
        if(ACH.zeroOverride)throw Error('Recovery badge awarded before arrival');
        if(S.notch!==5)setNotch(5);
        for(let i=0;i<60*60&&S.phase==='run';i++)step(1/60);
        const badge=ACHS.find(a=>a.id==='zeroOverride');
        return [S.phase,!!ACH.zeroOverride,!!load('cabAch',{}).zeroOverride,achGridHTML().includes(badge.name)];
      });
      assert.deepEqual(result,['end',award,award,award]);
    }
    await open();
    const ordinary=await labels();
    assert.ok(await el('[data-power="100"]').isDisabled());
    assert.equal(await el('[data-power="50"]').getAttribute('aria-pressed'),'true');
    assert.ok(!await el('#zeroMusic').isChecked());
    await tap('#zeroGo');
    await tap('#zeroLaunch');
    assert.equal(await el('#zeroLaunch,#zeroDeck').count(),0);
    assert.deepEqual(requests,[]);
    await pause();await tap('#ovTitle');
    assert.deepEqual(await labels(),ordinary);

    await tap('#ovExpress');await tap('#zeroMusic');
    assert.deepEqual(requests,[]);
    await tap('#zeroGo');await tap('#zeroLaunch');
    await page.waitForFunction(()=>window.calls?.includes('play'));
    assert.deepEqual(requests,['https://www.youtube.com/iframe_api']);
    assert.deepEqual(await page.evaluate(()=>calls),['7G7umMPwlO4','play']);
    for(const [width,height] of [[320,568],[568,320],[844,390],[768,1024],[1366,768],[390,844]]){
      await page.setViewportSize({width,height});
      const fits=await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const p=rect('#zeroDeck iframe');
        return p.width>=200&&p.height>=200&&p.left>=0&&p.top>=0&&p.right<=innerWidth&&p.bottom<=innerHeight&&
          ['.stage','#bDoor','#zeroDeck button'].map(rect).every(b=>b.width>0&&b.height>0&&
            (p.bottom<=b.top||p.top>=b.bottom||p.left>=b.right||p.right<=b.left));
      });
      assert.ok(fits,'Player too small, clipped or overlapping at '+width+'×'+height);
    }
    await pause();await tap('#ovGo');
    assert.deepEqual(await page.evaluate(()=>calls.slice(-2)),['pause','play']);
    await page.evaluate(()=>player.pauseVideo());
    await pause();await tap('#ovGo');
    assert.equal(await page.evaluate(()=>calls.at(-1)),'pause','keep manually paused music paused');
    await page.evaluate(()=>player.playVideo());
    await pause();await tap('#ovTitle');
    assert.deepEqual(await page.evaluate(()=>calls.slice(-2)),['pause','destroy']);
    assert.equal(await el('#zeroDeck,body.zero-music,body.zero-run').count(),0);
    assert.deepEqual(await labels(),ordinary);

    await tap('#ovExpress');await el('#zeroMusic').check();await tap('#zeroGo');
    await tap('#zeroLaunch');await el('#zeroDeck iframe').waitFor();
    await page.evaluate(()=>player.events.onError({target:player,data:150}));
    assert.equal(await page.evaluate(()=>calls.at(-1)),'destroy');
    assert.equal(await el('#zeroDeck iframe,body.zero-music').count(),0);
    assert.match(await el('#zeroDeck [role=status]').textContent(),/YouTube/);
    const [external]=await Promise.all([page.waitForEvent('popup'),tap('#zeroDeck a')]);
    assert.equal(external.url(),watch);
    assert.equal(await external.evaluate(()=>window.opener),null);
    await external.close();
    await tap('#zeroDeck button');
    assert.equal(await el('#zeroDeck,body.zero-music').count(),0);
    assert.ok(await el('body.zero-run #bDoor').isVisible());

    await page.emulateMedia({reducedMotion:'reduce'});
    await open();await tap('#zeroGo');
    await el('body.zero-run').waitFor();
    assert.equal(await el('#zeroLaunch,#zeroDeck').count(),0);
    await roll(.001);
    await finish();
    await el('.zero-awards').waitFor();
    await tap('#ovTitle');await tap('#ovExpress');
    assert.equal(await el('[data-power="100"]').getAttribute('aria-pressed'),'true');
    await tap('[data-power="50"]');
    assert.match(await el('#zeroGo').textContent(),/×50/);

    const reclaim=el('#zeroAlert .zero-reclaim');
    await tap('#zeroGo');await roll(.000999);
    await pause();await ticks(9*60);await tap('#ovGo');
    await ticks(8*60-6);
    assert.ok(await reclaim.isVisible(),'the eight-second timer must stop while paused');
    await ticks(12);
    assert.ok(await reclaim.isHidden(),'timeout should return control automatically');
    await finish();

    await tap('#ovGo');await roll(0);
    await page.keyboard.press('e');
    assert.ok(await reclaim.isHidden());
    assert.equal(await page.evaluate(()=>S.notch),-9);
    await finish();

    await tap('#ovGo');await roll(.0005);
    await tap('#bN');await tap('#bDoor');
    assert.ok(await reclaim.isHidden());
    await pause();await tap('#ovTitle');
    assert.ok(!await page.evaluate(()=>ACH.zeroOverride),'abandoned recovery must not earn a badge');

    await tap('#ovExpress');await tap('#zeroGo');await roll(.0005);
    await reclaim.tap();
    assert.ok(await reclaim.isVisible(),'manual recovery needs both actions');
    await reclaim.tap();
    assert.ok(await reclaim.isHidden());
    assert.equal(await page.evaluate(()=>S.notch),5);
    await finish(true);
    assert.deepEqual(requests,['https://www.youtube.com/iframe_api',watch]);
    assert.deepEqual(errors,[]);
    console.log('Train Zero launch, music, 6 screen sizes, pause, exit, reduced motion, unlocks and incident recovery OK');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
