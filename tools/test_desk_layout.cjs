// NODE_PATH=... node tools/test_desk_layout.cjs [origin] [screenshot prefix]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128', shots=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const p=await browser.newPage({serviceWorkers:'block',viewport:{width:755,height:843}});
    await p.addInitScript(()=>localStorage.setItem('cabLayout','classic'));
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>{
      const u=r.request().url();
      return u.startsWith(base+'/') || u.includes('/npm/three@') ? r.continue() : r.abort();
    });
    await p.goto(base+'/hualien/?extended=1',{waitUntil:'domcontentloaded'});
    await p.locator('.project-support').waitFor();
    for (const width of [320,390,541,687,720,1024,1440]){
      await p.setViewportSize({width,height:843});
      const row=p.locator('.project-support');
      await row.scrollIntoViewIfNeeded();
      const [a,b,c]=await Promise.all(['.project-star svg','.project-star span','.project-gift'].map(x=>p.locator(x).boundingBox()));
      const center=x=>x.y+x.height/2;
      if(width>700){
        assert.ok(Math.abs(center(a)-center(c))<1 && Math.abs(center(b)-center(c))<1,'align footer at '+width);
        assert.ok(b.x+b.width<c.x);
      }else{
        const invite=await row.locator('#ovShareSite').boundingBox();
        assert.ok(c.y>=b.y+b.height && Math.abs(a.x-c.x)<1);
        assert.ok(Math.abs(center(invite)-center(c))<1 && Math.abs(c.width-invite.width)<1 && c.height>=44 && invite.x>=c.x+c.width);
      }
      assert.equal(await row.locator('.project-gift svg').count(),1);
      if(shots)await row.screenshot({path:shots+'footer-'+width+'.png'});
    }
    await p.evaluate(async()=>{
      sfxOn=voiceOn=false;frame=()=>{};
      await startGame(false,{mode:'regular'});
      if(!R3)throw new Error('3D renderer unavailable');
      S.next=2;S.pos=STATIONS[2].pos-669;S.v=50/3.6;S.t=180;
    });
    for (const [width,height] of [[755,843],[687,768],[641,740],[768,1024],[1024,768],[1050,815],[1051,780],[1440,900],[390,844],[844,390]]){
      await p.setViewportSize({width,height});
      const state=await p.evaluate(()=>{
        resize();render(.05);hud(lastHud+120);
        const box=sel=>document.querySelector(sel).getBoundingClientRect();
        const fits=id=>$(id).clientWidth>0&&$(id).scrollWidth<=$(id).clientWidth+1;
        return {title:fits('hTitle'),train:fits('hSub'),speed:fits('roSpeed')&&$('roSpeed').textContent==='50',
          overlay:box('.hud').width>0,gauge:box('#gauge').width>0,
          fits:box('.console').bottom<=innerHeight+1&&box('.app').right<=innerWidth+1&&
            box('#cabHome').left>=0&&box('#score').right<=innerWidth+1,stage:box('#view').height};
      });
      if(shots)await p.screenshot({path:shots+'cab-'+width+'.jpg',quality:90});
      console.log(width,height,state);
      if(width>=641&&width<=1050&&height>500)assert.ok(state.title&&state.train&&state.speed&&!state.overlay);
      if(width>1050)assert.ok(state.gauge&&!state.overlay);
      if(width<641||height<=500)assert.ok(state.overlay);
      assert.ok(state.fits && state.stage>130);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
