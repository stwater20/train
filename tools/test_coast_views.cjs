// THREE_JS=$PWD/track/vendor/three.r149.min.js node tools/test_coast_views.cjs [origin] [optional screenshot folder]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const [base='http://127.0.0.1:8157',dir]=process.argv.slice(2);
if(dir)fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const p=await b.newPage({viewport:{width:1160,height:752},serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error'&&/shader|THREE|WebGL/i.test(m.text()))errors.push(m.text());});
    await p.route('**/*',r=>{
      const url=r.request().url();
      if(url.startsWith(base+'/'))return r.continue();
      if(url.includes('three@'))return process.env.THREE_JS?r.fulfill({
        path:process.env.THREE_JS,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}
      }):r.continue();
      return r.abort();
    });
    for(const [route,name,views] of [
      ['keikyu','meguro-chinju',[[1436,2],[1443,7],[1468,-1]]],
      ['keiyo','irifune-twins',[[3780,1],[4140,3],[4190,-2]]]
    ]){
      await p.goto(base+'/'+route+'/',{waitUntil:'domcontentloaded'});
      await p.evaluate(async()=>{
        frame=()=>{};voiceOn=sfxOn=false;await engineReady;await startGame(false,{mode:'regular'});
        toastEl.setAttribute('data-off','');
      });
      for(const [pos,mode] of views)for(const env of ['morning','night']){
        const state=await p.evaluate(({name,pos,mode,env,save})=>{
          if(S.film)scenic.end();
          if(S.passenger)setPassenger(false);
          ENV=ENVS[env];BASE_CLOCK=ENV.clock;applyEnv();
          Object.assign(S,{pos,next:STATIONS.findIndex(st=>st.pos>pos),v:8,t:67,doors:false,depOK:true});
          if(mode>0)scenic.begin({mode});
          else setPassenger(true,mode===-1?-1:1);
          S.paused=true;resize();render(.04);render(.04);
          const g=R3.scene.getObjectByName(name);
          if(!g?.visible)throw Error('Landmark missing '+name);
          let lit=0;
          g.traverse(m=>{
            if(m.material?.emissiveMap)lit+=m.material.emissiveIntensity;
            if(!m.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid geometry');
            if(m.isInstancedMesh&&!m.instanceMatrix.array.every(Number.isFinite))throw Error('Invalid bridge');
          });
          const gl=R3.renderer.getContext();
          return {lost:gl.isContextLost(),error:gl.getError(),lit,
            jpg:save&&cv.toDataURL('image/jpeg',.93).split(',')[1]};
        },{name,pos,mode,env,save:!!dir});
        assert.deepEqual(errors,[]);
        assert.equal(state.error,0);assert.equal(state.lost,false);
        if(route==='keiyo')assert.equal(state.lit>0,env==='night');
        if(dir)fs.writeFileSync(join(dir,route+'-'+pos+'-'+env+'.jpg'),Buffer.from(state.jpg,'base64'));
      }
      console.log(route,'landmark, passenger and film views OK');
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
