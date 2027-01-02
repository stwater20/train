// node tools/test_metro_platforms.cjs [port] [optional screenshot folder]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {join}=require('node:path');
const base='http://127.0.0.1:'+Number(process.argv[2]||8000),folder=process.argv[3];

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    page.on('console',m=>{if(m.text().includes('THREE.WebGLProgram: Shader Error'))errors.push(m.text());});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    for(const [lang,line,start,end,width,height,env] of [
      ['','bl','BL11','BL12',1360,854,'morning'],['en/','br','BR20','BR19',390,844,'morning'],
      ['ja/','v','V26','V27',844,390,'dusk']
    ]){
      await page.setViewportSize({width,height});
      await page.goto(base+'/'+lang+'metro/drive/?line='+line+'&start='+start+'&end='+end,{waitUntil:'domcontentloaded'});
      await page.locator('#ovPlatforms').waitFor();
      await page.evaluate(()=>{frame=()=>{};sfxOn=voiceOn=false;});
      await page.selectOption('#metroEnv',env);
      await page.click('#ovPlatforms');
      const tour=page.locator('#platformTour');
      await tour.waitFor({timeout:65000});
      const picker=tour.locator('select'), canvas=tour.locator('canvas');
      assert.equal(await picker.inputValue(),'0');
      const capture=async(code,shot)=>{
        await page.waitForFunction(([code,shot])=>{
          const c=document.querySelector('#platformTour canvas');
          return c?.getAttribute('aria-label')?.startsWith(METRO.stops[code][0])&&
            document.querySelector('#platformTour [data-shot="'+shot+'"]').getAttribute('aria-pressed')==='true';
        },[code,shot]);
        const visible=await canvas.evaluate(c=>{
          const x=c.getContext('2d'),pixels=x.getImageData(0,0,c.width,c.height).data;
          const palette=new Set();
          for(let i=0;i<pixels.length;i+=2044)palette.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2]);
          const d=c.closest('dialog');
          return palette.size>100&&d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1;
        });
        if(folder)await page.screenshot({path:join(folder,code+'-'+shot+'.jpg'),quality:95});
        assert.ok(visible,code+' '+shot+' should have a rendered view and accessible controls');
      };
      await capture(start,0);
      // A quick second press at the last stop must keep a valid selection,
      // even if a slow device has not drawn the first change yet.
      await tour.locator('.platform-choose button').last().evaluate(b=>{b.click();b.click();});
      assert.equal(await picker.inputValue(),'1');
      await capture(end,0);
      for(const shot of [1,2,3]){
        await tour.locator('[data-shot="'+shot+'"]').click();
        await capture(end,shot);
      }
      if(lang==='en/'){
        await page.setViewportSize({width:640,height:320});
        await page.waitForFunction(()=>{
          const c=document.querySelector('#platformTour canvas');
          return c.width>c.height&&c.width===cv.width&&c.height===cv.height;
        });
        await capture(end,3);
        await page.setViewportSize({width,height});
        await page.waitForFunction(()=>{
          const c=document.querySelector('#platformTour canvas');
          return c.width<c.height&&c.width===cv.width&&c.height===cv.height;
        });
        await capture(end,3);
      }
      const bounds=await canvas.boundingBox();
      await page.mouse.move(bounds.x+bounds.width*.3,bounds.y+50);
      await page.mouse.down();
      await page.mouse.move(bounds.x+bounds.width*.6,bounds.y+75,{steps:2});
      await page.mouse.up();
      await page.keyboard.press('Escape');
      await tour.waitFor({state:'detached'});
      assert.ok(await page.evaluate(()=>S.phase==='title'&&S.pos===0&&!S.log.length&&R3.platformTrain.every(c=>!c.visible)));
      await page.click('#ovRide');
      await page.waitForFunction(()=>S.phase==='run'&&S.passenger);
      const check=await page.evaluate(()=>{
        const st=STATIONS[1];
        const gates=side=>R3.scene.children.filter(m=>m.name==='platform-gate-'+st.code+'-'+side);
        const boarding=gates('boarding'),opposite=gates('opposite');
        const murals=R3.scene.children.filter(m=>m.material?.name==='mural-'+st.code);
        const sample=()=>{
          render(.03);
          return [...boarding,...opposite].map(m=>Math.round(1000*m.position.length()));
        };
        resize();S.pos=st.pos;S.t=st.arr;S.v=S.acc=0;
        const shut=sample(),offset=14+R3.carriage.layout.doorZ;
        action();S.t+=.425;const half=sample();
        S.t+=1;selectSeat(seatSide());S.lookNow=S.look;const open=sample();
        const range=metroBoardingBays(ROUTE);
        const alignment=range.some(b=>Math.abs(b.d-offset)<.01);
        const clear=range.every((b,i)=>i===0||b.d>range[i-1].d+3.8);
        const picture=R3.renderer.domElement.toDataURL('image/jpeg',.95);
        S.dwell=.001;step(1/60);const closed=sample();
        return {shut,half,open,closed,clear,alignment,picture,side:seatSide(),track:loopLat(st.pos),
          mural:!!murals.length&&murals.every(m=>m.material===murals[0].material)};
      });
      if(folder)require('node:fs').writeFileSync(join(folder,end+'-opened.jpg'),Buffer.from(check.picture.split(',')[1],'base64'));
      assert.ok(check.mural&&check.clear&&check.alignment,end);
      assert.equal(check.side,line==='br'?1:-1);
      assert.equal(check.track,line==='bl'?-17.7:line==='br'?-4.2:-14.7);
      const zero=line==='v'?[]:[0,0,0,0];
      assert.deepEqual(check.shut,zero);
      assert.deepEqual(check.half,line==='v'?[]:[525,525,0,0]);
      assert.deepEqual(check.open,line==='v'?[]:[1050,1050,0,0]);
      assert.deepEqual(check.closed,zero);
      assert.deepEqual(errors,[]);
      console.log(line,lang||'zh',width,'x',height,'OK');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
