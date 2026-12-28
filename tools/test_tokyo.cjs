// node tools/test_tokyo.cjs [base URL] [optional screenshot directory/]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',viewport:{width:1090,height:694}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
    page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL/i.test(m.text()))errors.push(m.text());});
    page.setDefaultTimeout(13000);
    const snap=async n=>{if(process.argv[3])await page.screenshot({path:process.argv[3]+n+'.jpg',quality:91});};
    for(const [line,count,places] of [
      ['yamanote',7,[300,1620,3740,5310]],['chuo',5,[1570,2140,4820,9160]],
      ['shinkansen',2,[635,2450,3490,5330]],['haneda',7,[1390,3090,4460,5180,6430]]
    ]){
      await page.setViewportSize({width:1090,height:694});
      const commuter=line==='yamanote'||line==='chuo';
      if(commuter){
        await page.goto(base+'/japan/line/'+line+'/');
        await page.locator('aside .ride').first().click();
      }else await page.goto(base+'/'+line+'/');
      await page.waitForSelector('.landscape canvas');
      await page.waitForTimeout(360);
      await snap(line+'-lobby');
      const state=await page.evaluate(async()=>{
        sfxOn=false;voiceOn=false;frame=()=>{};
        await startGame(false,{mode:'regular'});resize();
        if(!R3x.tokyoArt)throw Error(ROUTE.key+' failed to load the Tokyo scenery');
        return [ROUTE.key,STATIONS.length,S.phase,!!R3,corridor.bearing.length,END/10+1,workZones.length];
      });
      assert.deepEqual(state.slice(0,5),[line,count,'run',true,state[5]]);
      if(commuter)assert.equal(state[6],2);
      for(const pos of places){
        const output=await page.evaluate(({pos,side})=>{
          S.pos=pos;S.t=pos/18;S.v=18;
          S.next=STATIONS.findIndex(st=>st.pos>pos);
          setPassenger(!!side,side);
          resize();render(1/30);hud(performance.now()+S.t*1000);
          if(el.next.textContent!==stName(STATIONS[S.next]))throw Error('Wrong next stop');
          const canvas=document.createElement('canvas');
          canvas.width=80;canvas.height=48;
          const ctx=canvas.getContext('2d');
          ctx.drawImage(cv,0,0,80,48);
          const colors=new Set(ctx.getImageData(0,0,80,26).data);
          return [R3.renderer.getContext().isContextLost(),colors.size,!!S.passenger];
        },{pos,side:pos===places[2]?line==='chuo'?1:-1:0});
        assert(!output[0]&&output[1]>30&&output[2]===(pos===places[2]));
        await snap(line+'-'+pos);
      }
      await page.setViewportSize({width:390,height:844});
      const phone=await page.evaluate(()=>{
        ENV=ENVS.night;applyEnv();resize();render(.03);
        return [R3.renderer.getContext().isContextLost(),cv.width,cv.height];
      });
      assert(!phone[0]&&phone[1]>0&&phone[2]>0);
      await snap(line+'-night');
      console.log(line,'3D cab, turns, passenger and phone OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
