// node tools/test_south_tokyo.cjs [origin] [optional screenshot folder]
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
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:1100,height:620},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
    page.on('console',m=>{if(m.type()==='error'&&/shader|THREE|WebGL/.test(m.text()))errors.push(m.text());});
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url.startsWith(base+'/'))return r.continue();
      if(url.includes('three@'))return process.env.THREE_JS?r.fulfill({
        path:process.env.THREE_JS,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}
      }):r.continue();
      return r.abort();
    });
    for(const [line,targets] of [
      ['keikyu',['yatsuyama-truss','shinagawa-yard']],
      ['shinkansen',['tokyo-kotsu-kaikan','tokyo-international-forum','hamamatsucho-crossing','takanawa-gateway','takanawa-folds']],
      ['haneda',['haneda-T3-exit','haneda-T1-exit','haneda-T2-exit','anamori-yokohane','anamori-inari-crossing']]]){
      await page.goto(base+'/'+line+'/',{waitUntil:'domcontentloaded'});
      await page.evaluate(async names=>{
        await engineReady;frame=()=>{};voiceOn=sfxOn=false;
        await startGame(false,{mode:'tour'});
        for(const name of names)if(!R3?.scene.getObjectByName(name))throw Error('Missing scene '+name);
      },targets);
      if(shots)await page.addStyleTag({content:'.scenic>*{visibility:hidden!important}'});
      async function view(s,name,mode=1,weather='morning',time=12){
        const result=await page.evaluate(({s,mode,weather,time})=>{
          if(S.film)scenic.end();
          Object.assign(S,{pos:s,v:14,t:time,next:STATIONS.findIndex(st=>st.pos>s),doors:false,depOK:true});
          ENV=ENVS[weather];BASE_CLOCK=ENV.clock;applyEnv();
          scenic.begin({mode});S.paused=true;resize();render(.03);render(.03);
          toastEl.setAttribute('data-off','');
          const gl=R3.renderer.getContext();
          return {ok:!gl.isContextLost()&&gl.getError()===0,sun:R3.sun.intensity,
            level:R3.hemi.intensity,fog:R3.scene.fog.far,hue:R3.hemi.color.getHex()};
        },{s,mode,weather,time});
        assert.ok(result.ok,JSON.stringify(result));assert.deepEqual(errors,[]);
        if(shots&&name)await page.screenshot({path:join(shots,name+'.jpg'),quality:93});
        return result;
      }
      if(line==='keikyu'){
        await view(222,'01-yatsuyama');
        if(shots){await view(296,'02-bridge',1,'dusk');await view(270,'03-elevated',7);}
      }else if(line==='shinkansen'){
        await view(612,'04-yurakucho');
        await view(3172,'05-monorail',1,'dusk');
        await view(5800,'18-takanawa',3);
        if(shots){
          await view(5655,'19-takanawa-approach');
          await view(5800,'20-takanawa-night',3,'night');
          await view(465,'06-glass',3);
          await view(788,'07-terrace',2);
          await view(730,'08-night',7,'night');
          await view(3190,'09-over',7);
        }
      }else{
        const open=await view(439,'10-kamata');
        await view(2600,'21-anamori');
        const t=await view(2990,'11-tunnel');
        assert.ok(open.sun>0&&t.sun<.01&&t.fog<open.fog);
        const hold=await view(4410),blend=await view(4444);
        const platform=await view(4487,'12-terminal');
        assert.ok(hold.level<blend.level&&blend.level<platform.level);
        assert.ok((await view(5450)).hue!==t.hue);
        if(shots){
          await view(2320,'22-yokohane');
          await view(2531,'23-anamori-approach');
          await view(2632,'24-anamori-left',2);
          await view(2600,'25-anamori-night',1,'night');
          await view(4536,'13-t3',2);
          await view(6357,'14-terminal',1,'dusk');
          await view(6394,'15-t1',3);
          await view(6476,'16-t2',3);
        }
        await page.setViewportSize({width:390,height:844});
        await view(6461,'17-mobile',1,'night');
      }
      console.log(line,targets.join(', '),'OK');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
