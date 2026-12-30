// node tools/test_track_hardware.cjs [local origin]
// Check the near-field detail pool, not the length of any particular line.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    for(const width of [390,1280]){
      const p=await browser.newPage({viewport:{width,height:810},hasTouch:width===390,serviceWorkers:'block'});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(/THREE.WebGLProgram|GL_INVALID|Shader Error/.test(m.text()))errors.push(m.text().slice(0,200))});
      await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      await p.goto(base+'/hualien/?extended=1',{waitUntil:'domcontentloaded'});
      const result=await p.evaluate(async()=>{
        frame=()=>{};voiceOn=sfxOn=false;await engineReady;
        await startGame(false,{mode:'regular'});
        const {scene,renderer,cam,nearTrack}=R3;
        const ties=scene.getObjectByName('Rail fastenings'),chips=scene.getObjectByName('Ballast chips');
        const pool=[ties,chips];
        const sample=(s,wet=0)=>{
          const f=fr(s);
          nearTrack({x:f.x,y:f.y+3,z:f.z},s,false,wet);
          return pool.map(m=>Array.from(m.instanceMatrix.array.slice(0,m.count*16)));
        };
        const first=sample(3380);
        const dry=ties.material.roughness;
        const crossing=sample(CROSSINGS[0]);
        if(crossing[0].length>=first[0].length)throw Error('Fastenings under the level crossing');
        for(const at of [12090,19320,685,14880])sample(at);
        const second=sample(3380,1);
        if(!first.every((a,i)=>a.length===second[i].length&&a.every((v,k)=>v===second[i][k])))throw Error('Unstable rail detail after seeking');
        const radius=ties.count;
        for(let i=0;i<ties.count*16;i+=32){
          const a=second[0];
          const spacing=Math.hypot(a[i+12]-a[i+28],a[i+14]-a[i+30]);
          if(Math.abs(spacing-ROUTE.gauge)>.002)throw Error('Gauge mismatch '+spacing);
        }
        const wet=ties.material.roughness;
        nearTrack(cam.position,S.pos,true,0);
        if(pool.some(m=>m.visible))throw Error('Hidden detail cost at extreme speeds');
        S.pos=3380;S.v=18;resize();render(.033);
        const gl=renderer.getContext();
        const cost=()=>{
          renderer.render(scene,cam);
          return [renderer.info.render.calls,renderer.info.render.triangles];
        };
        const high=cost();
        pool.forEach(m=>m.visible=false);
        const low=cost();
        return {radius,dry,wet,calls:high[0]-low[0],tris:high[1]-low[1],gl:gl.getError()};
      });
      assert.ok(result.radius>0&&result.radius<=(width===390?58:102));
      assert.ok(result.dry>result.wet);
      assert.equal(result.calls,2);assert.equal(result.gl,0);
      assert.ok(result.tris<(width===390?18000:42000),JSON.stringify(result));
      assert.deepEqual(errors,[]);
      console.log(width,result);
      await p.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
