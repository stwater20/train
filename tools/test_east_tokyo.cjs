// node tools/test_east_tokyo.cjs [origin] [optional screenshot folder]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const [base='http://127.0.0.1:8157',shots]=process.argv.slice(2);
if(shots)mkdirSync(shots,{recursive:true});

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:1280,height:720},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/shader|THREE|WebGL/.test(m.text()))errors.push(m.text());});
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url.startsWith(base+'/'))return r.continue();
      if(url.includes('three@'))return process.env.THREE_JS?r.fulfill({
        path:process.env.THREE_JS,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}
      }):r.continue();
      return r.abort();
    });
    for(const [route,views] of Object.entries({
      yamanote:[[1740,1,38,'akihabara-sobu'],[3188,2,40,'ameyoko-centre'],[3623,2,34,'ueno-park'],[5756,1,115,'nippori-shimogoinden']],
      chuo:[[2064,1,38,'kanda-steel'],[2268,7,15,'kanda-metro'],[5517,3,260,'ichigaya-ponds'],[9447,1,197,'yoyogi-tower']],
      keiyo:[[812,1,8,'arakawa-langer'],[2888,0,20,'maihama-gateway']]
    })){
      await page.goto(base+'/'+route+'/',{waitUntil:'domcontentloaded'});
      const trees=await page.evaluate(async()=>{
        await engineReady;frame=()=>{};voiceOn=sfxOn=false;
        await startGame(false,{mode:'tour'});
        // Inspect the actual instance transforms, including off-camera batches.
        const crowns=[];
        for(const mesh of R3.scene.children){
          if(!mesh.isInstancedMesh||!mesh.material.map?.image?.src?.includes('/tokyo/trees.webp'))continue;
          const a=mesh.instanceMatrix.array;
          for(let i=0;i<a.length;i+=16){
            const radius=Math.hypot(a[i],a[i+2])*.5;
            crowns.push({x:a[i+12],z:a[i+14],top:a[i+13]+a[i+5]*.5,radius});
          }
        }
        if(!R3x.extraWidth)throw Error('Track module unavailable');
        for(let s=0;s<END;s+=8){
          const f=fr(s),extra=R3x.extraWidth(s),left=-extra,right=loopLat(s)+extra;
          for(const c of crowns){
            const x=c.x-f.x,z=c.z-f.z;
            if(c.top<f.y-1.2||Math.abs(x*f.dx+z*f.dz)>4)continue;
            const lat=x*f.rx+z*f.rz;
            if(lat+c.radius>left-2.5&&lat-c.radius<right+2.5)
              throw Error('Tree inside rail corridor at '+s+' m, lateral '+lat);
          }
        }
        return crowns.length;
      });
      assert.ok(trees>0,route+' missing tree instances');
      await page.addStyleTag({content:'.scenic>*{visibility:hidden!important}'});
      for(const [s,mode,t,name] of views){
        for(const weather of ['morning','night']){
          const state=await page.evaluate(({s,mode,t,name,weather})=>{
            if(S.film)scenic.end();
            Object.assign(S,{pos:s,v:7,t,next:STATIONS.findIndex(st=>st.pos>s),doors:false,depOK:true});
            ENV=ENVS[weather];BASE_CLOCK=ENV.clock;applyEnv();
            scenic.begin({mode});S.paused=true;resize();render(.03);render(.03);
            toastEl.setAttribute('data-off','');
            const group=R3.scene.getObjectByName(name);
            if(!group)return {missing:name};
            let count=0,emission=0;
            group.traverse(m=>{
              if(m.isInstancedMesh){
                if(!m.instanceMatrix.array.every(Number.isFinite))throw Error('Invalid geometry '+name);
                if(m.instanceMatrix.array.some(v=>Math.abs(v)>500))throw Error('Oversized landmark '+name);
                // The subway portal is directly below the JR tracks.
                if(name==='kanda-metro'&&m.parent===group){
                  const a=m.instanceMatrix.array;
                  for(let i=0;i<a.length;i+=16){
                    if(a[i+12]<-17&&a[i+13]+a[i+5]/2>-.3)throw Error('Subway portal above JR roadbed');
                  }
                }
                count+=m.count;
              }
              if(m.material?.emissive?.getHex())emission+=m.material.emissiveIntensity;
            });
            return {visible:group.visible,count,emission,gl:R3.renderer.getContext().getError()};
          },{s,mode,t,name,weather});
          assert.deepEqual(errors,[]);
          assert.ok(state.visible&&state.count>40&&!state.gl,JSON.stringify([route,name,state]));
          if(weather==='night')assert.ok(state.emission>0,name+' unlit');
          if(shots)await page.screenshot({path:join(shots,name+'-'+weather+'.jpg'),quality:92});
        }
      }
      console.log(route,'scenery, light changes and finite geometry OK');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
