// node tools/test_enoden_way.cjs [origin] [optional screenshot folder]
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
    await page.goto(base+'/enoden/',{waitUntil:'domcontentloaded'});
    const data=await page.evaluate(async()=>{
      await engineReady;frame=()=>{};voiceOn=sfxOn=false;
      await startGame(false,{mode:'tour'});
      if(!R3||!R3x.coastArt)throw Error('Missing Enoden scenery');
      const list=R3.scene.children;
      const wires=list.filter(m=>m.name==='enoden-contact');
      const signs=STATIONS.map(st=>{
        const panel=list.find(m=>m.name==='enoden-'+st.no);
        const f=fr(st.pos);
        const x=(panel.position.x-f.x)*f.rx+(panel.position.z-f.z)*f.rz;
        return [st.no,platformRight(st),x>0,loopLat(st.pos),platformEnd(st)-platformEntry(st)];
      });
      return {signs,
        full:wires.length>4&&wires.every(m=>m.geometry.index.count>0&&m.geometry.attributes.position.array.every(Number.isFinite)),
        before:ROUTE.seasideCrossing<platformEntry(STATIONS[2])&&TOUR_POI.enoden.some(p=>p[0]===ROUTE.seasideCrossing),
        spoken:jpPA.message('stop',STATIONS[3]).spoken,loops:ROUTE.loops.map(l=>[loopLat(l.s),loopLat(l.e)])};
    });
    assert.deepEqual(data.signs,[
      ['EN10',true,true,7.8,59],['EN09',false,false,0,59],['EN08',true,true,0,59],
      ['EN07',true,true,0,42],['EN06',false,false,4.2,59]
    ]);
    assert.ok(data.full&&data.before);
    assert.ok(data.spoken.includes('さいこうぶ'));
    assert.deepEqual(data.loops,[[0,0],[0,0],[0,0]]);
    if(shots)await page.addStyleTag({content:'.scenic>*{visibility:hidden!important}'});
    async function view(s,weather,mode,label){
      const state=await page.evaluate(({s,weather,mode})=>{
        if(S.film)scenic.end();
        Object.assign(S,{pos:s,v:7,t:65+s/9,next:STATIONS.findIndex(st=>st.pos>s),doors:false,depOK:true});
        ENV=ENVS[weather];BASE_CLOCK=ENV.clock;applyEnv();
        scenic.begin({mode});S.paused=true;resize();render(.03);render(.03);
        toastEl.setAttribute('data-off','');
        const camera=R3.cam,point=fr(ROUTE.seasideCrossing);
        const land=(camera.position.x-point.x)*point.rx+(camera.position.z-point.z)*point.rz;
        const crossing=R3.xings.find(x=>x.c===ROUTE.seasideCrossing);
        const gl=R3.renderer.getContext();
        return {land,ok:!gl.isContextLost()&&gl.getError()===0,
          closed:crossing.gates.every(g=>g.rotation.z===0),red:crossing.lamps.filter(l=>l.gl.visible).length,
          meet:R3.meets.find(m=>m.L.meet).state,
          visible:R3.scene.children.some(o=>o.name==='enoden-contact'&&o.visible)};
      },{s,weather,mode});
      assert.ok(state.ok&&state.visible,JSON.stringify(state));assert.deepEqual(errors,[]);
      if(shots&&label)await page.screenshot({path:join(shots,label+'.jpg'),quality:94});
      return state;
    }
    assert.equal((await view(1579,'morning',1,'01-minegahara')).meet,'wait');
    assert.equal((await view(1607,'dusk',7,'02-bay')).meet,'go');
    const cut=await view(1884,'dusk',0,'03-crossing');
    assert.ok(cut.land>18&&cut.land<23&&cut.closed&&cut.red===2,JSON.stringify(cut));
    assert.ok((await view(1884,'morning',1)).land<2,'manual forward view lost');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.ok((await view(1884,'morning',0)).land<2,'unexpected camera cut under reduced motion');
    await page.emulateMedia({reducedMotion:'no-preference'});
    if(shots){
      await view(1916,'morning',1,'04-school');
      await view(3030,'night',1,'05-bridge');
      await view(3548,'morning',1,'06-temple');
      await view(3558,'morning',3,'07-gate');
      await view(3562,'morning',2,'08-tram');
    }
    await page.setViewportSize({width:390,height:844});
    const phone=await view(1887,'morning',0,'09-mobile');
    assert.ok(phone.land>18&&phone.closed);
    await view(2962,'rain',1,'10-koshigoe');
    console.log('Enoden five platforms, siding, short-platform announcement, coastal wires, crossing and camera overrides OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
