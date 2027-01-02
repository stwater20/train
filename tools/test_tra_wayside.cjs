// node tools/test_tra_wayside.cjs [local origin] [optional gameplay screenshots]
'use strict';
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {chromium}=require('playwright');
const [base='http://127.0.0.1:8128',out]=process.argv.slice(2);
if(out)mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:780},serviceWorkers:'block',locale:'zh-TW'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('response',r=>{if(r.url().startsWith(base+'/')&&r.status()>=400)errors.push(r.url());});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await page.goto(base+'/hualien/',{waitUntil:'domcontentloaded'});
    await page.evaluate(async()=>{
      frame=()=>{};voiceOn=sfxOn=false;
      await engineReady;await startGame(false,{mode:'regular'});resize();
      const check=(ok,what)=>{if(!ok)throw Error(what);};
      const gate=R3.xings[3],c=gate.c;
      const tick=(front,time,lead=null,express=false)=>{
        R3.updateBarrier(gate,time,front,TRAIN_LEN,lead,express);
        return gate.ang;
      };
      check(tick(c-460,0)===1.45,'clear');
      check(tick(c-445,1)===1.45&&gate.active,'warn before movement');
      check(tick(c-420,4)>0&&gate.ang<1.45,'lowering');
      check(tick(c-415,9)===0,'close at low speed');
      check(tick(c,13)===0&&tick(c+TRAIN_LEN+3,20)===0,'protect last car');
      check(tick(c+TRAIN_LEN+7,21)===0&&!gate.active,'start opening');
      check(tick(c+TRAIN_LEN+13,26)===1.45,'fully open');
      check(tick(c,24)===0&&tick(c-416,0)===1.45,'rewind does not retain the closed gate');
      check(tick(c-700,1,{front:c+26,length:100})===0,'occupied by lead train');
      check(tick(c-900,0,null,true)===0,'Train Zero');
      Object.assign(S,{obs:null,lead:null,t:20,v:8,next:2,pos:c-10,doors:false});
      S.sig=signalAhead(S.pos,null);positionView(0);
      check(gate.lamps.length===4&&gate.lamps.filter(l=>l.gl.visible).length===2,'two red lamps active');
      for(const l of gate.lamps){
        const axis=l.m.getWorldDirection(new THREE.Vector3()),road=fr(c);
        check(Math.abs(axis.x*road.rx+axis.z*road.rz)>.99,'lamps face the road');
      }
      const original=gate.car.position.clone(),rotation=gate.car.quaternion.clone();
      S.obs={i:3,c,state:'active'};driveRender(0);
      check(gate.car.visible&&Math.abs(gate.car.position.y-fr(c).y-RT+.015)<.001,'tyres sit on deck');
      const first=R3.obsLamp.position.clone();
      S.obs=null;positionView(0);
      check(gate.car.position.equals(original)&&gate.car.quaternion.equals(rotation)&&!R3.obsLamp.visible,'abandon event');
      S.obs={i:4,c:CROSSINGS[4],state:'stopped'};driveRender(0);
      check(R3.obsLamp.visible&&R3.obsLamp.position.distanceTo(first)>250,'move obstruction signal');
      S.obs.state='clear';driveRender(0);
      check(!R3.obstructedCar&&!R3.xings[4].car.visible,'remove obstruction');
      S.obs=null;
      const A=BLOCKS[0],B=BLOCKS[1];
      for(const [front,k] of [[A.pos+4,'R'],[B.pos+46,'Y'],[null,'G']]){
        S.lead=front?{front,length:35}:null;
        positionView(0);
        const signal=R3.signals[0];
        check(signal.aspect===k&&signal.glows[k].visible&&Object.values(signal.glows).filter(g=>g.visible).length===1,'signal '+k);
      }
      await startTour(false,true);S.paused=true;
    });
    for(const [width,height] of [[1280,780],[390,844]]){
      await page.setViewportSize({width,height});
      for(const env of ['morning','night']){
        const result=await page.evaluate(env=>{
          ENV=ENVS[env];applyEnv();resize();
          const picker=$('filmSite'),title=TOUR_POI.hualien.find(p=>p[0]===4269)[2];
          picker.value=Array.from(picker.options).find(o=>o.text===title).value;
          picker.dispatchEvent(new Event('change'));render(0);
          return [S.pos,$('filmShot').value,R3.xings[3].gates.every(g=>g.rotation.z===0),R3.renderer.getContext().getError()];
        },env);
        assert.deepEqual(result,[4264,'6',true,0]);
        if(out)await page.screenshot({path:join(out,width+'-'+env+'.jpg'),quality:94});
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Taiwan signals, crossing warning, clearance, obstruction reset and film OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
