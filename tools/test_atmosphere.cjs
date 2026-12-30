// NODE_PATH=... node tools/test_atmosphere.cjs [base URL] [optional screenshots directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const [origin='http://127.0.0.1:8128',folder]=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:820},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.stack);console.error(e.message);});
    page.on('console',m=>{if(m.type()==='error'&&/shader|THREE|WebGL/.test(m.text()))errors.push(m.text());});
    await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().includes('three@')?r.continue():r.abort());
    const shot=async name=>{if(folder)await page.screenshot({path:join(folder,'weather-'+name+'.jpg'),quality:91});};
    for(const path of ['thsr','ja/haneda','en/alishan']){
      await page.goto(origin+'/'+path+'/',{waitUntil:'domcontentloaded'});
      await page.locator('.lobby').waitFor({timeout:12000});
      const result=await page.evaluate(async()=>{
        frame=()=>{};voiceOn=false;
        await engineReady;
        await startGame(false,{mode:'regular'});
        auInit();setSfx(true);
        const rows=[];
        // Check map stability in light space on long lines as well as grades.
        setEnv('morning');
        S.pos=STATIONS[1].pos-26;
        render(0);
        const {sun,SUNDIR,stLights,glare,exterior}=R3;
        const x=new THREE.Vector3(SUNDIR.z,0,-SUNDIR.x).normalize();
        const y=new THREE.Vector3().crossVectors(SUNDIR,x);
        const step=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x;
        for(const axis of [x,y]){
          const n=axis.dot(sun.target.position)/step;
          if(Math.abs(n-Math.round(n))>1e-6)throw Error('unstable shadow texels');
        }
        if(!glare.material.depthTest||stLights.length!==3||stLights.some(l=>l.visible))
          throw Error('daylight occlusion or platform lamp budget');
        setEnv('night');render(0);
        const lit=stLights.map(l=>l.position.clone());
        if(stLights.some(l=>!l.visible||l.intensity<=0))throw Error('missing platform illumination');
        S.pos+=5;render(.1);
        if(stLights.some((l,i)=>!l.position.equals(lit[i])))throw Error('lamps followed the cab');
        setEnv('rain');render(0);
        if(exterior.specular.lineWet.value!==1||exterior.specular.lineBeam.value.r!==0)
          throw Error('wet surfaces under direct sunlight');
        Object.assign(S,{pos:310,v:10,t:32,next:1,eff:2});
        const first=TRAIN;
        for(const t of TRAINS[ROUTE.key]){
          configureTrain(t);
          for(const eff of [2,0,-4,-9,0]){
            S.eff=eff;S.curF=eff*.12;S.pos+=.2;
            audioTick(.02);
          }
          if(!Number.isFinite(AU.pitch+AU.carrier+AU.sealed+AU.axles[5])||AU.stock!==t)throw Error('invalid audio '+t.key);
          rows.push(t.key);
        }
        configureTrain(first);
        for(const tag of ['liveLink','replay']){
          const before=JSON.stringify([localStorage,FLAGS,ACH,STAMPS]);
          S[tag]=true;
          setFlag('observer-test');unlockAch('observer-test');giveStamp(STATIONS[1]);
          save('cabXP',2468);
          if(!extrasEnd('A').observer||before!==JSON.stringify([localStorage,FLAGS,ACH,STAMPS]))throw Error('record changed');
          S[tag]=false;
        }
        for(const m of [ANN.welcome(),ANN.next(STATIONS[1]),ANN.approach(STATIONS[1]),ANN.doors()]){
          if(!m[LANG]||!m[NATIVE]||JSON.stringify(m).includes('undefined'))throw Error('missing announcement');
        }
        platformChime(true);platformChime(false);
        setEnv('rain');render(.05);
        for(let i=0;i<30;i++)railAtmosphere.rain(.025);
        return {rows,inside:railAtmosphere.inside(310),drops:DROPS.length};
      });
      console.log(path,result);
      if(path==='thsr'){
        assert.ok(result.inside&&!result.drops);
        const pressure=await page.evaluate(()=>{
          S.pos=21500;S.v=36;S.next=3;S.t=920;
          render(.06);
          const a=R3.streams[0];
          a.front=S.pos-6;a.v=26;
          const p={...railAtmosphere.passing()};
          a.front=S.pos-640;
          return [p.level,p.pulse,railAtmosphere.passing().level];
        });
        assert.ok(pressure[0]>.4&&pressure[1]>.1&&pressure[2]===0,'pressure profile');
        await page.evaluate(()=>{
          S.pos=341820;S.v=55;S.next=11;
          WIPE.ph=1.13;render(.09);
        });
        await shot('rain');
        const pane=await page.evaluate(()=>{
          setEnv('night');setPassenger(true,1);render(.04);
          const pane=R3.carriage.group.children.find(g=>g.name==='window-reflection'&&g.visible);
          return [pane.visible,pane.material.opacity,R3x.highSpeed.city.emissive.r];
        });
        assert.ok(pane[0]&&pane[1]>.1&&pane[2]>.4,'passenger window and city lights');
        await shot('night');
        await page.setViewportSize({width:390,height:844});
        const wet=await page.evaluate(()=>{
          setEnv('rain');resize();render(.04);
          return R3.carriage.group.children.some(g=>g.name==='window-rain'&&g.visible);
        });
        assert.ok(wet);
        await shot('wet-phone');
        await page.setViewportSize({width:1280,height:820});
      }else{
        assert.ok(!result.inside&&result.drops>0&&result.drops<=510);
        const freeze=await page.evaluate(()=>{
          const phase=WIPE.ph;S.paused=true;render(.1);return phase===WIPE.ph;
        });
        assert.ok(freeze,'paused wipers');
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
