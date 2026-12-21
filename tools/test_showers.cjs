// node tools/test_showers.cjs http://127.0.0.1:8128 [optional screenshot folder/]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',viewport:{width:960,height:680}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/shader error|program not valid|WebGL: INVALID/i.test(m.text()))errors.push(m.text());});
    await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().includes('cdn.jsdelivr.net/npm/three@')?r.continue():r.abort());
    for(const [line,pos] of [['haneda',550],['shinkansen',2860],['yamanote',1630],['chuo',2140],['hualien',4200],['alishan',560],['enoden',1080]]){
      await page.goto(base+'/'+line+'/?weather=showers',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.journey[data-env=showers]');
      const state=await page.evaluate(async pos=>{
        voiceOn=sfxOn=false;
        frame=()=>{};
        await startGame(false,{mode:'regular'});
        S.pos=pos;S.v=11;S.next=STATIONS.findIndex(st=>st.pos>pos);
        resize();
        return [S.phase,!!R3,!!R3x.tokyoArt,!!R3x.valleyArt];
      },pos);
      assert.deepEqual(state,['run',true,['haneda','shinkansen','yamanote','chuo'].includes(line),line==='hualien']);
      const snapshots=await page.evaluate(()=>{
        const sample=t=>{
          S.t=t;
          R3.envT=.31;
          render(.02);
          return [ENV.rain,R3.rain.visible,R3.rain.geometry.drawRange.count,R3.scene.fog.far,brakingAt(TRAIN,8,rainLevel()),R3.renderer.getContext().isContextLost()];
        };
        return [0,40,65,156].map(sample);
      });
      const [dry,light,heavy,clear]=snapshots;
      assert.deepEqual(dry,clear);
      assert.deepEqual(dry.slice(0,3),[false,false,0]);
      assert.deepEqual(heavy.slice(0,2),[true,true]);
      assert(heavy[2]>light[2] && light[2]>0);
      assert(heavy[3]<light[3] && light[3]<dry[3]);
      assert(heavy[4]<light[4] && light[4]<dry[4]);
      assert(!snapshots.some(v=>v[5]));
      if(line==='haneda'){
        const tunnel=await page.evaluate(()=>{
          S.t=70;applyEnv();
          return [1750,2300,3500].map(pos=>{S.pos=pos;render(.01);return R3.rain.visible;});
        });
        assert.deepEqual(tunnel,[false,true,false]);
      }
      if(process.argv[3]&&['shinkansen','haneda'].includes(line)){
        await page.setViewportSize({width:390,height:844});
        await page.evaluate(()=>{S.pos=ROUTE.key==='haneda'?580:2860; S.t=61;resize();applyEnv();render(.04);});
        await page.screenshot({path:process.argv[3]+line+'-showers.jpg'});
        await page.setViewportSize({width:960,height:680});
      }
      console.log(line,'weather, visibility and braking OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
