// node tools/test_kanto_way.cjs [screenshots]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const three=process.env.THREE_JS||require.resolve('three').replace(/three\.cjs$/,'three.min.js');
const shots=process.argv[2];
if(shots)fs.mkdirSync(shots,{recursive:true});
const origin='http://127.0.0.1:8157';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const page=await browser.newPage({viewport:{width:1000,height:566},locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'&&/shader|THREE|WebGL/.test(m.text()))errors.push(m.text());});
    await page.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.pathname.includes('three@'))return r.fulfill({
        path:three,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});
      if(url.origin!==origin)return r.abort();
      const file=path.resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
      if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
      return r.fulfill({path:file});
    });
    for(const [line,views] of [['keikyu',[[2510],[2640,'morning',7]]],['keiyo',[[1510],[3910,'rain'],[2540,'dusk']]]]){
      await page.goto(origin+'/'+line+'/',{waitUntil:'domcontentloaded'});
      const result=await page.evaluate(async()=>{
        await engineReady;frame=()=>{};voiceOn=sfxOn=false;
        await startGame(false,{mode:'tour'});S.paused=true;resize();
        const beds=R3.scene.children.filter(m=>m.name==='jp-ballast');
        const decks=R3.scene.children.filter(m=>m.name==='jp-track-deck');
        if(!R3.M.jpParapet?.map||R3.M.jpParapet===R3.M.concrete)
          throw Error('Missing dedicated parapet texture');
        for(const m of [...beds,...decks]){
          const a=m.geometry.attributes;
          for(const key of ['position','normal','uv','color']){
            if(a[key]?.count!==a.position.count||!a[key].array.every(Number.isFinite))
              throw Error('Invalid '+m.name+' '+key);
          }
        }
        let minY=1;
        for(const m of beds){
          const normals=m.geometry.attributes.normal;
          for(let i=0;i<normals.count;i++)minY=Math.min(minY,normals.getY(i));
        }
        // A downward ray must meet the girder near both shoulders, but
        // never beyond the tapered parapet as the switch comes into view.
        const ray=new THREE.Raycaster(),bad=[];
        for(const st of STATIONS.filter(st=>st.plat==='I'||st.paired)){
          for(let s=platformEntry(st)-165;s<=platformEnd(st)+165;s+=15){
            const f=fr(s);
            if(loopLat(s)>7){
              // The channel is centred between the diverging lines. Its
              // cover sits above the gravel and below the surrounding bed.
              const level=delta=>{
                const x=loopLat(s)*.5+delta;
                ray.set(new THREE.Vector3(f.x+x*f.rx,f.y+1,f.z+x*f.rz),new THREE.Vector3(0,-1,0));
                return ray.intersectObjects(decks,false)[0]?.point.y;
              };
              const centre=level(0);
              for(const d of [-.35,.35]){
                const lip=centre-level(d);
                if(!(lip>.035&&lip<.085))throw Error('Channel width or height at '+s);
              }
            }
            for(const d of [-1,1]){
              const x=(d>0?loopLat(s):0)+d*(3.65+R3x.extraWidth(s));
              for(const gap of [-.15,.15]){
                const lat=x+d*gap;
                ray.set(new THREE.Vector3(f.x+lat*f.rx,f.y+1,f.z+lat*f.rz),new THREE.Vector3(0,-1,0));
                if((ray.intersectObjects(decks,false).length>0)!==(gap<0))bad.push([s,d,gap]);
              }
            }
          }
        }
        return {beds:beds.length,decks:decks.length,minY,bad};
      });
      console.log(line,result);
      assert.ok(result.beds>0&&result.decks>0&&result.minY>.5);
      assert.deepEqual(result.bad,[]);
      for(const [s,weather='morning',mode=1] of views){
        const ok=await page.evaluate(({s,weather,mode})=>{
          if(S.film)scenic.end();
          Object.assign(S,{pos:s,v:9,t:65+s/8,next:STATIONS.findIndex(st=>st.pos>s),doors:false,depOK:true});
          ENV=ENVS[weather];BASE_CLOCK=ENV.clock;applyEnv();scenic.begin({mode});
          S.paused=true;resize();render(.03);render(.03);toastEl.setAttribute('data-off','');
          const gl=R3.renderer.getContext();
          return !gl.isContextLost()&&gl.getError()===0;
        },{s,weather,mode});
        assert.ok(ok);assert.deepEqual(errors,[]);
        if(shots)await page.screenshot({path:path.join(shots,line+'-'+s+'.jpg'),quality:92});
      }
    }
    // Test the actual positions of the leaves at every gated platform.
    // Only the active face should move, even on a shared island platform.
    for(const [line,first,doors,fallback] of [['yamanote',0,4],['haneda',5,3],['shinkansen',1,2],['yamanote',0,4,true]]){
      if(fallback)await page.route('**/js/tokyo-scene.js*',r=>r.abort());
      await page.goto(origin+'/'+line+'/'+(fallback?'?extended=1':''),{waitUntil:'domcontentloaded'});
      const result=await page.evaluate(async({first,doors})=>{
        await engineReady;frame=()=>{};voiceOn=sfxOn=false;
        await startGame(false,{mode:'tour'});S.paused=true;
        const gates=name=>R3.scene.children.filter(m=>m.name===name);
        const near=gates('jp-platform-gates'),far=gates('jp-opposite-gates');
        const count=STATIONS.length-first;
        if(near.length!==count||far.length!==count)throw Error('Missing gate pairs');
        if(ROUTE.extended){
          if(R3x.tokyoArt||count!==10)throw Error('Expected the extended route without the city module');
          R3x.localNearby(0);
          if(!near[0].visible||near.at(-1).visible)throw Error('Distant gates still render at departure');
          R3x.localNearby(END);
          if(near[0].visible||!near.at(-1).visible)throw Error('Wrong gates at the terminus');
        }
        const snapshot=meshes=>meshes.map(m=>{
          if(m.count!==2*doors*ROUTE.cars||!m.instanceMatrix.array.every(Number.isFinite))
            throw Error('Invalid gate layout');
          return m.instanceMatrix.array.slice();
        });
        const changed=(matrices,meshes)=>matrices.map((data,i)=>
          data.some((v,j)=>v!==meshes[i].instanceMatrix.array[j]));
        S.doors=false;R3x.tokyoWay.tick(S.pos);
        const closed=snapshot(near),other=snapshot(far);
        setPassenger(true,0);
        let worst=0;
        for(let i=0;i<count;i++){
          const next=first+i;
          Object.assign(S,{next,pos:STATIONS[next].pos,v:0,t:12,doors:true,dwell:3,boarded:{[next]:10}});
          if(platformEntry(STATIONS[next])>S.pos-ROUTE.trainLen)
            throw Error('Platform shorter than the train at '+next);
          passengerCamera(.05);
          // Compare the physical door positions to the centres of the paired
          // gate leaves, allowing for a straight coach on a curved platform.
          const {group,layout}=R3.carriage;
          const gaps=layout.signZs||[-layout.doorZ,layout.doorZ];
          if(gaps.length!==doors)throw Error('Wrong number of doors');
          const gate=closed[i],inv=group.quaternion.clone().invert();
          for(const z of gaps){
            let error=Infinity;
            for(let j=12;j<gate.length;j+=32){
              const p=new THREE.Vector3().fromArray(gate,j)
                .lerp(new THREE.Vector3().fromArray(gate,j+16),.5)
                .sub(group.position).applyQuaternion(inv);
              if(Math.sign(p.x)===seatSide())error=Math.min(error,Math.abs(p.z-z));
            }
            if(!(error<.25))throw Error('Door misses the platform gate at '+next+' by '+error+' m');
            worst=Math.max(worst,error);
          }
          R3x.tokyoWay.tick(S.pos);
          if(changed(closed,near).some((moved,j)=>moved!==(i===j))||changed(other,far).some(Boolean))
            throw Error('Door opened on the wrong platform at '+next);
          S.doors=false;R3x.tokyoWay.tick(S.pos);
          if(changed(closed,near).some(Boolean))throw Error('Gate stayed open at '+next);
        }
        return {count,offsetCm:Math.round(worst*100)};
      },{first,doors});
      assert.deepEqual(errors,[]);
      console.log(line,result,'aligned gates opened and closed independently');
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
