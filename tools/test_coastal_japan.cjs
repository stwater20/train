// node tools/test_coastal_japan.cjs [base URL] [optional screenshot directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8128';

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[],assets=[];
    let offline=false;
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL/i.test(m.text()))errors.push(m.text());});
    await page.route(/\/art\/(?:hualien|tokyo)\/.*\.webp/,r=>{
      assets.push(new URL(r.request().url()).pathname.split('/').pop());
      return offline?r.abort():r.continue();
    });
    const desktop={width:1184,height:720};
    const phone={width:390,height:844};
    async function open(line,style='smooth'){
      assets.length=0;
      await page.setViewportSize(desktop);
      await page.goto(base+'/'+line+'/',{waitUntil:'domcontentloaded'});
      assert.deepEqual(assets,[],'Loading 3D textures in lobby');
      const result=await page.evaluate(async style=>{
        STYLE=style;
        frame=()=>{};sfxOn=voiceOn=false;
        await startGame(false,{mode:'regular'});
        return [ROUTE.key,!!R3,!!R3x.coastArt,!!R3x.tokyoArt,!!R3x.valleyArt];
      },style);
      assert.deepEqual(result,[line,true,style==='smooth'&&!offline,false,false]);
      if(style==='block')assert.deepEqual(assets,[]);
      else if(!offline)assert.deepEqual(assets.sort(),line==='enoden'?
        ['homes.webp','offices.webp','sky.webp','trees.webp','verge.webp']:
        ['homes.webp','offices.webp','skyline.webp','trees.webp']);
    }
    async function view(pos,env,side=0,shot=0){
      const state=await page.evaluate(({pos,env,side,shot})=>{
        if(S.film)scenic.end();
        S.pos=pos;S.t=30+pos/22;S.v=Math.min(currentLimit()*.86/3.6,20);
        S.next=STATIONS.findIndex(st=>st.pos>pos);
        S.sig=signalAhead(pos,S.lead);
        S.notch=S.eff=1;renderLever();S.depOK=true;
        ENV=ENVS[env];BASE_CLOCK=ENV.clock;applyEnv();
        setPassenger(!!side,side);
        if(shot)scenic.begin({mode:shot});
        resize();render(.03);hud(lastHud+150);
        if(shot&&R3.cabUI.group.visible)throw Error('Cab instruments in aerial view');
        toastEl.setAttribute('data-off','');
        const gl=R3.renderer.getContext(),c=document.createElement('canvas');
        c.width=84;c.height=48;
        const ctx=c.getContext('2d');
        ctx.drawImage(cv,0,0,84,48);
        const data=ctx.getImageData(0,0,84,25).data;
        const water=R3x.coastArt?.sea;
        return {key:ROUTE.key,lost:gl.isContextLost(),err:gl.getError(),colors:new Set(data).size,
          side:!!S.passenger,film:!!S.film,night:water?.uniforms.night.value,rain:water?.uniforms.rain.value,
          clock:!water||water.uniforms.time.value===S.t};
      },{pos,env,side,shot});
      assert.equal(state.err,0);assert.equal(state.lost,false);
      assert.equal(state.side,!!side);assert.equal(state.film,!!shot);
      assert.ok(state.colors>26&&state.clock,'Blank or frozen scene at '+pos);
      if(state.night!=null){
        assert.equal(state.night,Number(env==='night'));
        assert.equal(state.rain,Number(env==='rain'));
      }
      assert.deepEqual(errors,[]);
      if(process.argv[3])await page.screenshot({path:path.join(process.argv[3],state.key+'-'+pos+'-'+env+'.jpg'),quality:94});
    }
    async function checkWheel(){
      // The wheel has one rotor. Gondolas must orbit it, not rotate with it.
      const stats=await page.evaluate(()=>{
        const wheel=R3.scene.getObjectByName('kasai-wheel');
        const cars=wheel.getObjectByName('kasai-gondolas');
        const lights=wheel.getObjectByName('kasai-lights');
        const sample=t=>{
          R3x.coastArt.tick(1400,t);
          const m=cars.instanceMatrix.array;
          return [m[12],m[13],m[5]];
        };
        const night=lights.visible;
        ENV=ENVS.morning;applyEnv();
        const day=lights.visible;
        return [cars.count,night,day,sample(0),sample(255),sample(1020)];
      });
      const [count,night,day,start,quarter,lap]=stats;
      assert.deepEqual([count,night,day],[68,true,false]);
      assert.deepEqual(start,lap);
      assert.ok(Math.abs(quarter[0])<.01&&Math.abs(quarter[1]-start[1]-55.5)<.01);
      assert.equal(quarter[2],1);
      async function aim(mode){
        return page.evaluate(mode=>{
          S.pos=1420;S.next=1;S.v=19;S.doors=false;
          scenic.begin({mode});S.paused=true;resize();
          render(.05);render(.05);
          const p=R3.scene.getObjectByName('kasai-wheel').position.clone().project(R3.cam);
          const result={x:p.x,y:p.y,zoom:R3.cam.zoom,yaw:R3x.yawT};
          scenic.end();
          if(R3.cam.zoom!==1||R3x.yawT!==0)throw Error('Cinema view leaked into cab');
          return result;
        },mode);
      }
      const auto=await aim(0);
      assert.ok(Math.abs(auto.x)<.07&&Math.abs(auto.y)<.07&&auto.zoom>1.3,JSON.stringify(auto));
      const manual=await aim(2);
      assert.equal(manual.yaw,-1.31);assert.equal(manual.zoom,1);
      await page.emulateMedia({reducedMotion:'reduce'});
      const still=await aim(0);
      assert.equal(still.yaw,0);assert.equal(still.zoom,1);
      await page.emulateMedia({reducedMotion:'no-preference'});
      assert.deepEqual(errors,[]);
      console.log('Kasai orbit, day/night, portrait framing, manual override and reduced motion OK');
    }
    for(const [line,cab,feature,side,second] of [
      ['enoden',1608,1810,-1,3240],['keiyo',770,950,1,1180],['keikyu',260,1450,-1,510]
    ]){
      await open(line);
      await view(cab,'morning');
      await view(second,'morning');
      await view(feature,'rain',side);
      await view(cab,'dusk',0,7);
      await page.setViewportSize(phone);
      await view(cab,'night');
      if(line==='keiyo')await checkWheel();
      if(line==='enoden')assert.ok(await page.evaluate(()=>!!R3.scene.getObjectByName('sagami-yacht')));
      console.log(line,'cab, passenger, cinematic aerial, rain and mobile night OK');
    }
    await open('keikyu','block');
    await view(525,'morning');
    offline=true;
    await open('enoden');
    assert.ok(assets.includes('sky.webp'));
    await view(735,'morning');
    console.log('Block mode and missing texture fallback OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
