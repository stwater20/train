// node tools/test_scenic_music.cjs [base URL]. No network requests to YouTube.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
const api=`
  window.actions=[];
  window.YT={Player:class{
    constructor(mount,options){
      this.opts=options;this.state=-1;
      this.frame=document.createElement('iframe');
      mount.replaceWith(this.frame);
      window.mockPlayer=this;
      actions.push(['init',options.videoId,options.playerVars.start]);
      setTimeout(()=>options.events.onReady({target:this}),10);
    }
    getPlayerState(){return this.state;}
    getIframe(){return this.frame;}
    playVideo(){this.state=1;actions.push('play');this.opts.events.onStateChange({target:this,data:1});}
    pauseVideo(){this.state=2;actions.push('pause');this.opts.events.onStateChange({target:this,data:2});}
    destroy(){actions.push('destroy');this.frame.remove();}
  }};
  window.onYouTubeIframeAPIReady();`;
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({serviceWorkers:'block',locale:'zh-TW',reducedMotion:'reduce'});
    // Observe the real audio element while keeping the test browser silent.
    await page.addInitScript(()=>{
      const NativeAudio=Audio;
      window.Audio=class extends NativeAudio{
        constructor(...args){super(...args);this.muted=true;window.filmAudio=this;}
      };
    });
    page.setDefaultTimeout(10000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    let requests=0,failApi=false;
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url==='https://www.youtube.com/iframe_api'){
        requests++;
        return failApi?r.abort():r.fulfill({contentType:'text/javascript',body:api});
      }
      return url.startsWith(base+'/')?r.continue():r.abort();
    });
    const el=s=>page.locator(s);
    const click=id=>el('#'+id).click();
    async function open(prefix){
      await page.goto(base+prefix+'/thsr/',{waitUntil:'domcontentloaded'});
      await el('.lobby').waitFor();
      // Use production controls and their keyboard listeners without allocating WebGL.
      await page.evaluate(()=>{
        frame=()=>{};resize=()=>{};sfxOn=false;voiceOn=false;
        hideOverlay();tourUI();document.body.classList.add('playing');
        S=fresh();S.tour=true;S.phase='run';
        scenic.begin();
      });
      await click('filmMusic');
    }
    await open('');
    const input=el('#filmMusicUrl');
    await input.pressSequentially('pa');
    assert.equal(await input.inputValue(),'pa');
    assert.equal(await page.evaluate(()=>S.paused),false);
    await page.keyboard.press('Escape');
    assert.ok(await el('#filmMusicEditor').isHidden());
    assert.ok(await page.evaluate(()=>S.film));
    await click('filmMusic');
    for(const invalid of ['javascript:alert(1)','https://youtube.com.example/watch?v=cg827JeX9ws',
      'https://youtu.be/cg827JeX9ws-extra','https://wrong@youtube.com/watch?v=cg827JeX9ws']){
      await input.fill(invalid);await click('filmMusicPlay');
      assert.equal(await input.getAttribute('aria-invalid'),'true');
    }
    assert.equal(requests,0);
    await click('filmMusicDemo');
    await page.waitForFunction(()=>window.actions?.includes('play'));
    assert.equal(requests,1);
    assert.deepEqual(await page.evaluate(()=>actions),[['init','cg827JeX9ws',0],'play']);
    await click('filmAngle');await click('filmRate');
    assert.equal(await page.evaluate(()=>actions.length),2);
    await click('filmPause');await click('filmPause');
    assert.deepEqual(await page.evaluate(()=>actions.slice(-2)),['pause','play']);
    await page.evaluate(()=>mockPlayer.pauseVideo());
    await click('filmPause');await click('filmPause');
    assert.equal(await page.evaluate(()=>actions.at(-1)),'pause','manual pause preserved');
    for(const [width,height] of [[320,568],[390,844],[568,320],[667,375],[820,410],[768,1024],[1366,850]]){
      await page.setViewportSize({width,height});
      const clear=await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const c=rect('.film-ctrl'),p=rect('#filmMusicPlayer iframe');
        return p.width>=200&&p.height>=200&&p.top>=0&&p.bottom<=innerHeight&&p.left>=0&&p.right<=innerWidth&&
          (p.left>=c.right||p.bottom<=c.top||p.top>=c.bottom);
      });
      assert.ok(clear,'Player obstructed at '+width+' x '+height);
    }
    await click('filmMusic');
    await input.fill('https://youtu.be/9GNf_ee40_8?t=2m5s');
    await input.press('Enter');
    await page.waitForFunction(()=>actions.at(-1)==='play');
    assert.deepEqual(await page.evaluate(()=>actions.slice(-3)),['destroy',['init','9GNf_ee40_8',125],'play']);
    await page.evaluate(()=>mockPlayer.opts.events.onError({data:150,target:mockPlayer}));
    assert.match(await el('.film-music-state').textContent(),/不允許嵌入/);
    assert.equal(await el('.film-music-state a').getAttribute('href'),'https://www.youtube.com/watch?v=9GNf_ee40_8&t=125s');
    assert.equal(await el('#filmMusicPlayer iframe').count(),0);
    for(const track of ['city','hills','coast']){
      await el('[data-score="'+track+'"]').click();
      await page.waitForFunction(id=>filmAudio.src.endsWith(id+'.mp3')&&filmAudio.currentTime>0,track);
      await click('filmPause');
      assert.ok(await page.evaluate(()=>filmAudio.paused));
      await click('filmPause');
      await page.waitForFunction(()=>!filmAudio.paused);
      await click('filmMusic');
    }
    await click('filmMusicDemo');await page.waitForFunction(()=>actions.at(-1)==='play');
    assert.ok(await page.evaluate(()=>filmAudio.paused&&!filmAudio.hasAttribute('src')));
    await click('filmMusicStop');
    assert.equal(await page.evaluate(()=>actions.at(-1)),'destroy');
    await click('filmMusic');await click('filmMusicDemo');
    await page.waitForFunction(()=>actions.at(-1)==='play');
    await page.evaluate(()=>{
      R3={cam:{zoom:1},stopBoards:[]};
      scenic.end();R3=null;
    });
    assert.equal(await page.evaluate(()=>actions.at(-1)),'destroy');
    assert.equal(await el('#filmMusicPlayer iframe').count(),0);
    assert.equal(await input.inputValue(),'');
    assert.equal(requests,1);
    failApi=true;
    await open('/en');await click('filmMusicDemo');
    await el('#filmMusicEditor').waitFor();
    assert.match(await el('.film-music-state').textContent(),/could not load/);
    failApi=false;
    await click('filmMusicDemo');
    await page.waitForFunction(()=>window.actions?.includes('play'));
    await open('/ja');
    assert.equal(await el('#filmMusicPlay').textContent(),'再生');
    assert.deepEqual(errors,[]);
    console.log('Cinema music: consent, validation, sync, controls, 7 screen sizes, retry and locales OK');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
