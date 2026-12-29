// node tools/test_hualien.cjs [http://127.0.0.1:8128]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8128';

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',viewport:{width:1120,height:740}});
    const errors=[],assets=[];
    let broken=false;
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{
      if(m.type()==='error'&&/THREE|shader|WebGL/i.test(m.text()))errors.push(m.text());
    });
    await page.route('**/art/hualien/*.webp',route=>{
      const name=route.request().url().split('/').pop();
      assets.push(name);
      return broken&&name==='forest.webp'?route.abort():route.continue();
    });
    async function load(line,style,art){
      assets.length=0;
      await page.goto(base+'/'+line+'/',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.landscape canvas');
      assert.deepEqual(assets,[],'Artwork requested before departure');
      const state=await page.evaluate(async()=>{
        sfxOn=false;voiceOn=false;frame=()=>{};
        await startGame(false,{mode:'regular'});resize();
        return [ROUTE.key,STYLE,S.phase,!!R3,!!R3x.valleyArt];
      });
      assert.deepEqual(state,[line,style,'run',true,art]);
      if(art)assert.deepEqual(assets.sort(),['forest','hedge','rice','sky','trees','verge'].map(s=>s+'.webp'));
      else if(line==='enoden'&&style==='smooth')assert.deepEqual(assets.sort(),['sky.webp','verge.webp']);
      else if(!broken)assert.deepEqual(assets,[]);
      else assert.ok(assets.includes('forest.webp'));
    }
    // 讀取真正 WebGL 畫面的小縮圖，確認貼圖、著色器和兩個相機都能繪製。
    async function view(pos,env='morning',side=0){
      const stats=await page.evaluate(({pos,env,side})=>{
        S.pos=pos;S.t=30+pos/22;S.v=pos?20:0;
        S.next=STATIONS.findIndex(st=>st.pos>pos);
        if(ENV.key!==env){ENV=ENVS[env];BASE_CLOCK=ENV.clock;applyEnv();}
        setPassenger(side!==0,side);
        resize();render(1/30);
        const canvas=document.createElement('canvas');
        canvas.width=96;canvas.height=48;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(cv,0,0,96,48);
        const pixels=ctx.getImageData(0,0,96,24).data;
        let energy=0;
        for(let i=0;i<pixels.length;i+=4)energy+=pixels[i]+pixels[i+1]+pixels[i+2];
        return {passenger:!!S.passenger,colors:new Set(pixels).size,
          mean:energy/(96*24*3),lost:R3.renderer.getContext().isContextLost()};
      },{pos,env,side});
      assert.equal(stats.passenger,!!side);
      assert.equal(stats.lost,false);
      assert.ok(stats.colors>26,'Blank scene at '+pos+' '+env);
      assert.deepEqual(errors,[]);
      return stats.mean;
    }
    await load('hualien','smooth',true);
    for(const pos of [0,2490,3400,5870,9160,12400,15300,15780,17100])await view(pos);
    const day=await view(7430);
    assert.ok(await view(7430,'night')<day*.6);
    await view(7480,'dusk');
    await view(9660,'morning',1);
    await view(11400,'rain',-1);
    await page.setViewportSize({width:390,height:844});
    await view(9200);
    console.log('Hualien stations, fields, bridges, passenger views, weather and narrow viewport OK');
    // Compare the same frame at Mach 1 with and without the pressure pass.
    const pulse=await page.evaluate(async()=>{
      await startGame(false,{mode:'express'});resize();setNotch(5);
      for(let i=0;i<600&&S.v<343;i++)step(1/60);
      for(let i=0;i<20;i++)step(1/60);
      const gl=R3.renderer.getContext();
      function sample(y){
        const data=new Uint8Array(64*24*4);
        gl.readPixels(Math.floor(cv.width*.15),Math.floor(cv.height*y),64,24,gl.RGBA,gl.UNSIGNED_BYTE,data);
        return data;
      }
      zeroTrain.toggleFX();render(0);
      const scene=sample(.45),desk=sample(.08);
      zeroTrain.toggleFX();render(0);
      const wave=sample(.45),cab=sample(.08);
      let disposed=false;
      const frame=R3.pressure;
      frame.addEventListener('dispose',()=>{disposed=true;});
      for(let i=0;i<60;i++)step(1/60);
      render(0);
      // The speed shutter shares the framebuffer with the Mach wave and
      // continues after the wave ends. Both passes must release it on FX off.
      const {wave:phase,shutter}=R3.blitMat.uniforms;
      const reused=phase.value<0&&shutter.value>.003&&R3.pressure===frame&&!disposed;
      zeroTrain.toggleFX();render(0);
      const released=disposed&&!R3.pressure&&R3.blitMat.uniforms.tDiffuse.value===R3.rt.texture;
      zeroTrain.toggleFX();
      return {error:gl.getError(),reused,released,
        visible:wave.some((c,i)=>i%4!==3&&c>80),
        changed:wave.filter((c,i)=>Math.abs(c-scene[i])>10).length,
        stable:cab.every((c,i)=>c===desk[i])};
    });
    assert.deepEqual(errors,[]);
    assert.equal(pulse.error,0);
    assert.ok(pulse.visible&&pulse.changed>100,'No visible refraction in the landscape');
    assert.ok(pulse.stable,'Pressure wave distorted the instruments');
    assert.ok(pulse.reused,'Speed shutter did not reuse the wave texture');
    assert.ok(pulse.released,'Frame texture was not disposed with effects off');
    console.log('Train Zero pressure wave, stable cab and GPU cleanup OK');
    broken=true;
    await load('hualien','smooth',false);
    await view(9660);
    broken=false;
    await page.evaluate(()=>localStorage.setItem('cabStyle',JSON.stringify('block')));
    await load('hualien','block',false);
    await view(7300);
    await page.evaluate(()=>localStorage.setItem('cabStyle',JSON.stringify('smooth')));
    await load('enoden','smooth',false);
    await view(1200);
    console.log('Missing texture fallback, block style and route isolation OK');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
