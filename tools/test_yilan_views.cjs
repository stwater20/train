// node tools/test_yilan_views.cjs [port] [directory for screen captures]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const base='http://127.0.0.1:'+Number(process.argv[2]||8267);
const shots=process.argv[3];
(async()=>{
  const chrome=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const [id,width,height] of [['yilanWest',390,844],['yilanHills',1280,820],['yilanCoast',844,390],['yilanPlain',390,844],['yilanLuodong',390,844],['yilanSuao',390,844],['northNanao',390,844],['northHeping',390,844],['northChongde',390,844],['northHualien',390,844]]){
      const page=await chrome.newPage({viewport:{width,height},locale:'zh-TW',hasTouch:true,serviceWorkers:'block'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',msg=>{
        if(/WebGL.*(INVALID_|ERROR)|THREE.WebGLProgram: Shader Error/.test(msg.text()))errors.push(msg.text().slice(0,160));
      });
      page.on('response',r=>{if(r.url().startsWith(base+'/')&&r.status()>=400)errors.push(r.url())});
      page.on('console',m=>{if(/THREE.WebGLProgram|GL_INVALID|Route artwork unavailable/.test(m.text()))errors.push(m.text().slice(0,360))});
      await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      await page.goto(base+'/pingxi/?trip='+id,{waitUntil:'domcontentloaded'});
      const snap=async name=>{
        if(shots)await page.screenshot({animations:'disabled',path:join(shots,id+'-'+name+'.jpg'),quality:90});
      };
      assert.equal(await page.evaluate(()=>typeof yilanJiaoxi==='function'),id==='yilanPlain',id+' conditional scene assets');
      assert.equal(await page.evaluate(()=>typeof yilanSouthLandscape==='function'),id==='yilanLuodong',id+' conditional bridge');
      assert.equal(await page.evaluate(()=>typeof dongshanStation==='function'),id==='yilanSuao',id+' conditional arch station');
      assert.equal(await page.evaluate(()=>typeof northTrack==='function'),id.startsWith('north'),id+' conditional mountain assets');
      assert.equal(await page.evaluate(()=>typeof hepingGround==='function'),id==='northHeping',id+' conditional coast');
      assert.equal(await page.evaluate(()=>typeof chongdeGround==='function'),id==='northChongde',id+' conditional cliffs');
      assert.equal(await page.evaluate(()=>typeof huabeiGround==='function'),id==='northHualien',id+' conditional valley');
      await snap('lobby');
      const details=await page.evaluate(async()=>{
        frame=()=>{};voiceOn=sfxOn=false;
        await engineReady;await startGame(false,{mode:'regular'});
        if(!R3)throw Error($('cabError').textContent);
        const [at]=ROUTE.journey.shot;
        // Sample an in-motion frame without the departure toast or the initial brake.
        S.pos=at;S.sig=signalAhead(at,null);S.v=6;S.t=40;S.doors=false;S.lead=null;
        S.notch=S.eff=0;S.depOK=true;toastEl.setAttribute('data-off','');
        S.next=STATIONS.findIndex(st=>st.pos>at);
        resize();render(.033);hud(performance.now());
        if(/\.\d{2,}‰/.test(el.grade.textContent+el.ahead.textContent))throw Error('Grade display overflow');
        return [ROUTE.journey.id,!!R3x.valleyArt,!!R3.cabUI.group.visible,R3x.yilanTiles.length>0];
      });
      assert.deepEqual(details,[id,true,true,true]);
      await snap('cab');
      if(id.startsWith('north')&&id!=='northHualien'){
        await page.evaluate(()=>{
          S.pos=ROUTE.journey.id==='northChongde'?9320:7100;
          S.next=2;
          if(!railTunnel(S.pos)||S.pos<=STATIONS[1].pos||S.pos>=STATIONS[2].pos)throw Error('Expected second-leg tunnel');
          S.sig=signalAhead(S.pos,null);render(.033);hud(performance.now());
        });
        await snap('tunnel');
      }
      if(id==='yilanSuao'){
        const shelter=await page.evaluate(()=>{
          const skin=R3.scene.getObjectByName('dongshan-membrane');
          const count=skin.geometry.index.count/(8*8*6);
          ENV=ENVS.rain;applyEnv();
          const visible=[4760,4855,5002].map(pos=>{
            S.pos=pos;render(.03);
            return R3.rain.visible;
          });
          S.pos=4855;ENV=ENVS.morning;applyEnv();
          return [count,...visible];
        });
        assert.deepEqual(shelter,[54,true,false,true],'Dongshan canopy and open approaches');
      }
      const passenger=await page.evaluate(async()=>{
        await startTour(true);
        const at={yilanWest:1569,yilanHills:4335,yilanCoast:21030,yilanPlain:8390,yilanLuodong:4672,yilanSuao:4862,northNanao:10250,northHeping:17462,northChongde:13492,northHualien:3165}[ROUTE.journey.id];
        S.pos=at;S.t=45;S.doors=false;S.v=8;S.next=STATIONS.findIndex(st=>st.pos>at);
        tourLook(ROUTE.journey.shot[1]==='R'?1:-1);tourTickPOI();resize();render(.04);hud(performance.now());
        return S.passenger&&!tourCapEl.hidden&&R3.carriage.group.visible;
      });
      assert(passenger,id+' window and tour caption');
      await snap('passenger');
      const result=await page.evaluate(async()=>{
        await startTour(false,true);
        S.paused=true;S.doors=false;S.t=30;S.v=11;
        ENV=ENVS.rain;applyEnv();resize();
        const [a,b]=ROUTE.tunnels[0]||(ROUTE.journey.id==='northHualien'?huabeiRivers[0]:ROUTE.journey.id==='yilanSuao'?[4494,4566]:ROUTE.journey.id==='yilanLuodong'?[4280,5064]:[13539,13772]);
        const rain=[];
        for(const at of [a-70,(a+b)/2,b+(ROUTE.journey.id==='northNanao'?23:54)]){
          S.pos=at;S.next=STATIONS.findIndex(st=>st.pos>at);render(0);
          rain.push(R3.rain.visible);
          if(!R3.cam.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid camera');
        }
        return [S.film,...rain];
      });
      // A bridge does not shelter the cab. The first three stages have tunnels.
      assert.deepEqual(result,[true,true,['yilanPlain','yilanLuodong','yilanSuao','northHualien'].includes(id),true],id+' shelter and rain');
      await snap('cinema');
      const sights=await page.evaluate(()=>{
        ENV=ENVS.morning;applyEnv();resize();
        return TOUR_POI[ROUTE.key].map(p=>[p[0],p[1],p[2],!!p[4].lens]);
      });
      for(const [at,side,name,fixed] of sights){
        const selected=await page.evaluate(name=>{
          const picker=$('filmSite');
          const option=Array.from(picker.options).find(opt=>opt.text===name);
          if(!option)throw Error('Missing site '+name);
          picker.value=option.value;
          picker.dispatchEvent(new Event('change'));
          render(.033);
          if(ROUTE.journey.id==='northHualien'&&S.pos===18392){
            const gate=R3.xings.find(x=>x.c===S.pos);
            if(!gate.car.visible||gate.gates.some(p=>p.rotation.z!==0))throw Error('Jialin gate must be closed after seek');
          }
          return [S.pos,Number($('filmShot').value),ROUTE.tunnels.some(([a,b])=>S.pos>=a&&S.pos<b)];
        },name);
        assert.deepEqual(selected,[at,fixed?6:{F:1,L:2,R:3}[side],false],name);
        await snap('spot-'+at);
      }
      if(id.startsWith('north')||id==='yilanPlain'||id==='yilanLuodong'||id==='yilanSuao'){
        const near=await page.evaluate(()=>{
          const parts=R3.scene.children.filter(obj=>obj.name.startsWith('scenic-'+ROUTE.journey.id+'-'));
          return [parts.filter(obj=>obj.visible).length,parts.length];
        });
        assert(near[0]>0&&near[0]<near[1],id+' scenery within draw distance');
      }
      const automatic=await page.evaluate(()=>{
        const select=$('filmShot');
        select.value='0';select.dispatchEvent(new Event('change'));
        ENV=ENVS.night;applyEnv();
        S.v=8;S.doors=false;
        const at=TOUR_POI[ROUTE.key].find(p=>p[4]?.lens)[0];
        S.pos=at;S.next=STATIONS.findIndex(st=>st.pos>at);
        render(.033);
        const m=R3.cam.matrixWorld.clone();
        S.pos+=5;render(.033);
        return [m.equals(R3.cam.matrixWorld),m.elements.every(Number.isFinite),R3.cam.zoom];
      });
      assert(automatic[0]&&automatic[1]&&automatic[2]>0,id+' automatic fixed shot');
      await snap('night');
      assert.deepEqual(errors,[]);
      console.log(id,width+'x'+height,'driver, passenger, window caption, cinema and rain visibility OK');
      await page.close();
    }
    // The optional scenery download can time out on a phone. Missing art
    // must not prevent the base railway from loading or drawing a frame.
    for(const id of ['northNanao','northHeping','northChongde','northHualien']){
      const page=await chrome.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
      await page.route('**/*',r=>{
        const u=new URL(r.request().url());
        return u.origin===base&&!u.pathname.endsWith('/hualien.js')?r.continue():r.abort();
      });
      await page.goto(base+'/pingxi/?trip='+id,{waitUntil:'domcontentloaded'});
      const ok=await page.evaluate(async()=>{
        frame=()=>{};voiceOn=sfxOn=false;
        await engineReady;await startGame(false,{mode:'regular'});
        if(!R3)throw Error($('cabError').textContent);
        S.pos=ROUTE.journey.shot[0];S.next=STATIONS.findIndex(st=>st.pos>S.pos);
        resize();render(.03);
        return !R3x.valleyArt&&R3x.yilanTiles.length>0&&!R3.renderer.getContext().getError();
      });
      assert(ok,id+' basic terrain without the painted textures');
      console.log(id,'fallback OK');
      await page.close();
    }
  }finally{await chrome.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
