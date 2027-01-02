// node tools/test_valley.cjs [origin] [optional directory for gameplay frames]
'use strict';
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {chromium}=require('playwright');
const [origin='http://127.0.0.1:8297',shots]=process.argv.slice(2);
if(shots)mkdirSync(shots,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const [extended,width,height] of [[true,390,844],[false,1280,780]]){
      const page=await browser.newPage({locale:'zh-TW',viewport:{width,height},hasTouch:extended,serviceWorkers:'block'});
      const errors=[],scenery=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)errors.push(r.url())});
      page.on('console',m=>{if(/THREE.WebGLProgram|GL_INVALID|Shader Error|Route artwork unavailable/.test(m.text()))errors.push(m.text().slice(0,300))});
      await page.route('**/*',r=>{
        const url=new URL(r.request().url());
        if(/\/js\/valley.*\.js$/.test(url.pathname))scenery.push(url.pathname);
        return url.origin===origin?r.continue():r.abort();
      });
      const snap=async name=>{
        if(shots)await page.screenshot({animations:'disabled',path:join(shots,width+'-'+name+'.jpg'),quality:89});
      };
      await page.goto(origin+'/hualien/'+(extended?'?extended=1':''),{waitUntil:'domcontentloaded'});
      assert.deepEqual(scenery,[],'Do not load the valley before departure');
      const run=await page.evaluate(async()=>{
        frame=()=>{};voiceOn=sfxOn=false;
        await engineReady;await startGame(false,{mode:'regular'});
        if(!R3)throw Error($('cabError').textContent);
        for(const c of CROSSINGS){
          if(valleyLeftRail(c)!==0||valleyRightRail(c)!==0)throw Error('Unexpected siding at '+c);
          for(const st of STATIONS)for(let n=1;n<=5;n++)
            if(Math.abs(traBoardPosition(st,n)-c)<5)throw Error('Board on crossing '+c);
        }
        for(const [a,b] of valleyRivers)if(!valleyClearance((a+b)/2))throw Error('Uncut bridge '+a);
        for(let s=0;s<END;s+=5){
          const l=valleyLeftRail(s),r=valleyRightRail(s);
          if(!Number.isFinite(l+r+visElev(s))||l>0||l>r||r<0)throw Error('Bad bounds '+s);
        }
        S.pos=8930;S.next=2;S.lead=null;S.sig=signalAhead(S.pos,null);S.doors=false;S.v=17;S.t=40;
        S.depOK=true;S.notch=S.eff=0;toastEl.setAttribute('data-off','');
        resize();render(.033);hud(performance.now());
        return {end:END,doors:STATIONS.map(platformRight),crossings:CROSSINGS.length,
          track:[1495,3222,9750,12298,15251,17000,18888].map(s=>loopLat(s)>0),
          lift:[15200,17100,19820].map(valleyLift),art:!!R3x.valleyArt&&!!R3x.yilanTiles.length};
      });
      assert.deepEqual(run,{end:extended?19900:17200,doors:[false,false,true,true,false,false].slice(0,extended?6:5),
        crossings:9,track:[false,true,false,true,false,true,true],lift:[0,7.2,0],art:true});
      await snap('cab');
      // Tier changes must take effect even when parked at a fixed camera.
      const levels=await page.evaluate(()=>{
        const mode=railFX.mode;
        S.pos=13570;S.next=3;ENV=ENVS.morning;applyEnv();
        const samples=['standard','eco','standard'].map(tier=>{
          railFX.select(tier);render(.033);
          let shade=false,rice=false;
          R3.scene.traverseVisible(mesh=>{
            const name=mesh.material?.name;
            if(name==='valley-leaf-shade')shade=true;
            if(name==='valley-rice')rice=mesh.geometry.drawRange.count/mesh.geometry.index.count;
          });
          return [shade,rice,R3.renderer.getContext().getError()];
        });
        railFX.select(mode);return samples;
      });
      assert.deepEqual(levels,[[true,1,0],[false,1/3,0],[true,1,0]]);
      const passenger=await page.evaluate(async()=>{
        await startTour(true);S.pos=12185;S.t=45;S.next=2;S.doors=false;S.v=8;
        tourLook(-1);tourTickPOI();resize();render(.04);hud(performance.now());
        return S.passenger&&!tourCapEl.hidden&&R3.carriage.group.visible;
      });
      assert(passenger,'Missing tour caption or carriage');
      await snap('passenger');
      const spots=await page.evaluate(async()=>{
        await startTour(false,true);S.paused=true;S.doors=false;S.t=30;S.v=11;
        ENV=ENVS.rain;applyEnv();resize();
        S.pos=9740;S.next=2;render(0);
        if(!S.film||!R3.rain.visible)throw Error('No rain over Mugua');
        ENV=ENVS.morning;applyEnv();
        return TOUR_POI.hualien.map(([at,,,note,view])=>[at,view.at,!!note&&view.lens.length===7]);
      });
      assert.equal(spots.length,extended?21:18);
      assert(spots.some(([at,frame])=>at===4269&&frame===4264),'Ji’an crossing run-up');
      for(const [at,frame,valid] of spots){
        assert(valid);
        const result=await page.evaluate(at=>{
          const picker=$('filmSite'),name=TOUR_POI.hualien.find(p=>p[0]===at)[2];
          const option=Array.from(picker.options).find(opt=>opt.text===name);
          if(!option)throw Error('Missing '+name);
          picker.value=option.value;picker.dispatchEvent(new Event('change'));render(.033);
          return [S.pos,Number($('filmShot').value),R3.cam.matrixWorld.elements.every(Number.isFinite),R3.renderer.getContext().getError()];
        },at);
        assert.deepEqual(result,[frame,6,true,0],'Jump to '+at);
        await snap('spot-'+at);
      }
      assert(await page.evaluate(()=>{
        const select=$('filmShot');
        select.value='0';select.dispatchEvent(new Event('change'));
        ENV=ENVS.night;applyEnv();
        S.v=8;S.doors=false;S.pos=17085;S.next=4;render(.033);
        const m=R3.cam.matrixWorld.clone();S.pos+=5;render(.033);
        return m.equals(R3.cam.matrixWorld)&&m.elements.every(Number.isFinite)&&R3.cam.zoom>0;
      }),'Fixed shot did not engage in auto mode');
      await snap('night');
      assert.deepEqual(scenery.sort(),['light','river','stations','track'].map(k=>'/js/valley-'+k+'.js')
        .concat('/js/valley.js'),'Load each valley module once after departure');
      assert.deepEqual(errors,[]);
      console.log(run.end,width+'x'+height,spots.length,'views, driver, passenger, night and rain OK');
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
