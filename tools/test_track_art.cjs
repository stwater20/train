'use strict';
// NODE_PATH=... node tools/test_track_art.cjs [http://127.0.0.1:8159] [screenshots]
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const [base='http://127.0.0.1:8159',shots]=process.argv.slice(2);
if(shots)mkdirSync(shots,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    const shot=async name=>{
      if(shots)await p.screenshot({path:join(shots,name+'.png'),scale:'css'});
    };
    // Count redraws by pass, independent of the host GPU and refresh rate.
    await p.addInitScript(()=>{
      window.draws={scene:0,shadows:0};
      for(const ctx of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
        if(!ctx)continue;
        const original=ctx.prototype.clear;
        ctx.prototype.clear=function(...args){
          if(this.getParameter(this.FRAMEBUFFER_BINDING))window.draws.shadows++;
          else window.draws.scene++;
          return original.apply(this,args);
        };
      }
    });
    const ready=async()=>{
      await p.waitForSelector('#loading',{state:'hidden'});
      assert.ok(await p.isVisible('#scene canvas'));
      assert.equal(await p.evaluate(()=>BoardScene.flat),false);
    };
    const url=base+'/track/?level=1';
    await p.route('**/track/game.js*',r=>r.abort(),{times:1});
    await p.goto(url);
    await p.waitForSelector('#loading[data-phase=error] #reload:visible');
    assert.ok(await p.evaluate(()=>document.querySelector('#view').inert));
    await shot('retry');
    await p.click('#reload');
    await ready();
    await p.evaluate(()=>{
      window.stages=[];
      const panel=document.getElementById('loading');
      new MutationObserver(()=>window.stages.push(panel.dataset.phase))
        .observe(panel,{attributes:true,attributeFilter:['data-phase']});
    });
    const choose=async n=>{
      await p.tap('#levels');
      await p.tap('button[data-level="'+n+'"]');
      await ready();
    };
    for(let i=0;i<5;i++)await p.keyboard.press('ArrowRight');
    await choose(1);
    assert.deepEqual(await p.evaluate(()=>window.stages),['build','draw']);
    await choose(0);
    assert.equal(await p.innerText('#rail'),'5');
    assert.equal(await p.evaluate(()=>document.querySelector('#scene canvas').width),780);
    await shot('planned');
    const start=await p.evaluate(()=>({...draws}));
    await p.waitForFunction(n=>draws.scene>=n+2,start.scene);
    assert.equal(await p.evaluate(()=>draws.shadows),start.shadows,'Idle frames must reuse the shadow map');
    await p.tap('#go');
    await p.waitForFunction(n=>draws.shadows>n,start.shadows);
    await p.waitForSelector('dialog[open] #next',{timeout:18000});
    await p.tap('#retry');
    await choose(1);
    await choose(0);
    assert.equal(await p.innerText('#stars'),'★★★');
    assert.equal(await p.innerText('#rail'),'5');
    await p.emulateMedia({reducedMotion:'reduce'});
    await ready();
    await p.waitForTimeout(250);
    const idle=await p.evaluate(()=>draws.scene);
    await p.waitForTimeout(500);
    assert.equal(await p.evaluate(()=>draws.scene),idle,'Reduced motion should sleep when planning');
    for(const [locale,level] of [['en',6],['ja',9],['zh',16]]){
      await p.setViewportSize({width:320,height:568});
      await p.goto(base+(locale==='zh'?'':'/'+locale)+'/track/?level='+level);
      await ready();
      assert.ok(await p.evaluate(()=>['#tools','#go','#levels','#language'].every(s=>{
        const b=document.querySelector(s).getBoundingClientRect();
        return b.x>=0&&b.right<=innerWidth+1;
      })));
      await shot(locale);
    }
    assert.deepEqual(errors,[]);
    console.log('Forest Rails OK. Retry, loading stages, 3 languages, 4 seasons, layout, shadow reuse, idle sleep and progress.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
