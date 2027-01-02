// node tools/test_loading_views.cjs http://127.0.0.1:8191 [screenshot folder]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8128',out=process.argv[3];
if(out)mkdirSync(out,{recursive:true});
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
    await page.addInitScript(()=>localStorage.setItem('home-intro-seen','1'));
    const issues=[];
    page.on('pageerror',e=>issues.push(e.message));
    page.on('console',e=>{if(/THREE.WebGLProgram: Shader Error|INVALID_FRAMEBUFFER_OPERATION/.test(e.text()))issues.push(e.text())});
    await page.route('**/*',r=>{
      const u=r.request().url();
      return u.startsWith(base+'/')?r.continue():r.abort();
    });
    page.setDefaultTimeout(30000);
    const go=async path=>{
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#ovGo');
    };
    await go('/');
    assert.equal(await page.evaluate(()=>STYLE),'smooth');
    assert.equal(await page.locator('.scene-preview').getAttribute('href'),'/about/');
    await page.waitForSelector('.play-shelf .play-mode');
    assert.deepEqual(await page.locator('.play-shelf a.game-launch').evaluateAll(list=>list.map(a=>a.pathname+a.search+a.hash)),
      ['/n-gauge/','/live/play/#roam','/track/','/dispatch/','/lofi/','/hualien/?zero=1','/bento/make/','/trains/models/','/stamps/']);
    for(const style of ['block','smooth']){
      await page.locator('#cabPicks [data-dialog=style]').click();
      await page.locator('[data-style='+style+']').click();
      assert.equal(await page.evaluate(()=>STYLE),style);
    }
    for(const [path,mode] of [['/hualien/','driver'],['/ja/enoden/','passenger'],['/en/thsr/','film'],['/metro/drive/?line=bl','metro']]){
      await go(path);
      assert.equal(await page.evaluate(()=>STYLE),'smooth');
      const result=page.evaluate(async mode=>{
        frame=()=>{};sfxOn=voiceOn=false;
        const steps=[],values=[],ld=document.getElementById('loading'),bar=ld.querySelector('.ld-bar');
        let firstDraw=false,early=false;
        const draw=drawView;
        drawView=()=>{
          if(!firstDraw)early=ld.hidden||+bar.getAttribute('aria-valuenow')>=100||S.t>0;
          draw();
          firstDraw=true;
        };
        const observe=new MutationObserver(()=>{
          const s=ld.querySelector('.ld-step');
          if(!ld.hidden&&s)steps.push(+s.textContent.split('/')[0]);
          const value=+bar.getAttribute('aria-valuenow');
          values.push(value);
          if(!firstDraw&&(ld.hidden||value===100))early=true;
        });
        observe.observe(ld,{subtree:true,childList:true,attributeFilter:['aria-valuenow','hidden']});
        if(mode==='film')setEnv('night');
        await startGame(false,mode==='passenger'?{mode:'tour',ride:true}:mode==='film'?{mode:'tour',film:true}:{mode:'regular'});
        observe.disconnect();
        if(!R3)throw Error('Could not initialize the cab');
        resize();const prev=R3.rt;resize();render(.02);
        const gl=R3.renderer.getContext();
        return {firstDraw,early,complete:values.at(-1)===100&&values.every((n,i)=>!i||n>=values[i-1]),steps:[...new Set(steps)],hidden:ld.hidden,passenger:!!S.passenger,film:!!S.film,
          sized:prev===R3.rt&&cv.width===Math.floor(W*R3.ratio)&&cv.height===Math.floor(H*R3.ratio),
          error:gl.getError(),overflow:document.documentElement.scrollWidth>innerWidth+1};
      },mode);
      if(out&&mode==='driver'){
        await page.waitForSelector('#loading.preparing');
        await page.screenshot({path:join(out,'loading.png')});
      }
      const run=await result;
      assert.deepEqual(run,{firstDraw:true,early:false,complete:true,steps:[1,2,3,4,5,6,7,8,9],hidden:true,passenger:mode==='passenger',film:mode==='film',sized:true,error:0,overflow:false});
      if(out)await page.screenshot({path:join(out,mode+'.png')});
      console.log(mode,path,'OK');
    }
    await go('/hualien/');
    assert.equal(await page.evaluate(async()=>{
      frame=()=>{};sfxOn=voiceOn=false;
      drawView=()=>{throw Error('simulated first frame failure')};
      await startGame(false,{mode:'regular'});
      return !loadingCab&&!$('loading').hidden&&!$('ldFail').hidden&&
        document.activeElement===$('ldFail').querySelector('button')&&
        +$('loading').querySelector('.ld-bar').getAttribute('aria-valuenow')<100;
    }),true);
    assert.deepEqual(issues,[]);
    console.log('Default, style persistence, 9 stages, resize, first frame on mobile OK');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
