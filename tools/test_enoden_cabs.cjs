// node tools/test_enoden_cabs.cjs [origin] [optional capture folder]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const origin=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const shots=process.argv[3];
if(shots)fs.mkdirSync(shots,{recursive:true});

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:1200,height:780},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/enoden/',{waitUntil:'domcontentloaded'});
    const keys=await page.evaluate(async()=>{
      frame=()=>{};voiceOn=sfxOn=false;nextPref=true;
      await startGame(false,{mode:'regular'});
      if(!R3)throw Error($('cabError').textContent);
      Object.assign(S,{v:9,pos:715,t:55,depOK:true,obs:null,notch:0,eff:0,first:false});
      toastEl.setAttribute('data-off','');
      return TRAINS.enoden.map(t=>t.key);
    });
    assert.deepEqual(keys.slice().sort(),['e10','e1000','e300','e500']);
    for(const key of keys){
      const state=await page.evaluate(key=>{
        configureTrain(TRAINS.enoden.find(t=>t.key===key));
        const {cabUI,cam}=R3;
        const part=name=>cabUI.group.getObjectByName('enoden-'+name);
        const map=name=>part(name).material.map;
        const step=(notch,effort,speed=9)=>{
          Object.assign(S,{notch,curF:effort,v:speed});
          cabUI.update(.15,Math.tan(cam.fov*Math.PI/360)/Math.tan(Math.PI/9));
          return [part('left-master').rotation.y,part('right-brake').rotation.y,part('right-controller').rotation.x];
        };
        ENV=ENVS.morning;S.doors=false;
        const idle=step(0,0),lamps=map('lamps').version;
        S.doors=true;step(0,0);
        const door=map('lamps').version!==lamps;S.doors=false;
        const traction=step(5,TRAIN.acc),braking=step(-8,-TRAIN.svc,10);
        const brakeReading=cabUI.bc;
        const day=map('speed').version;
        ENV=ENVS.night;step(-8,-TRAIN.svc,10);
        const night=map('speed').version>day;
        const expected=cabUI.speed===36&&brakeReading===brakePressure()&&brakeReading>0;
        const speed=map('speed').version;step(-8,-TRAIN.svc,10);
        const cache=map('speed').version===speed;
        S.express=true;S.multiplier=10000;
        step(5,TRAIN.acc,110000/3.6);
        const zero=cabUI.speed===110000&&map('speed').version>speed;
        S.express=false;
        const unique=part('clock').visible&&part('load').visible;
        const right=part('right-controller').visible;
        const pair=part('left-master').visible&&part('right-brake').visible;
        const independent=traction[0]!==idle[0]&&traction[1]===idle[1]&&braking[0]===idle[0]&&braking[1]!==idle[1];
        const single=braking[2]<idle[2]&&traction[2]>idle[2];
        ENV=key==='e500'?ENVS.night:ENVS.morning;
        BASE_CLOCK=ENV.clock;applyEnv();
        step(1,TRAIN.acc*.2);setCabDescription();resize();render(.1);hud(lastHud+100);
        return {right,pair,motion:pair?independent:single,door,night,expected,cache,zero,unique,
          reference:vehicleSource().cab.startsWith('https://')};
      },key);
      assert.deepEqual(state,{right:key!=='e300',pair:key==='e300',motion:true,door:true,night:true,
        expected:true,cache:true,zero:true,unique:key==='e500'||key==='e10',reference:true},key);
      if(shots)await page.screenshot({path:path.join(shots,key+'.jpg'),quality:94});
    }
    for(const [width,height] of [[390,844],[320,568],[568,320],[844,390]]){
      await page.setViewportSize({width,height});
      const clear=await page.evaluate(()=>{
        resize();render(.1);hud(lastHud+150);nextTick();
        const help=document.querySelector('.nx-go').getBoundingClientRect();
        const canvas=cv.getBoundingClientRect();
        const face=R3.cabUI.group.getObjectByName('enoden-speed');
        const top=face.localToWorld(new THREE.Vector3(0,112,0)).project(R3.cam);
        S.first=true;nextTick();
        const intro=document.querySelector('.nx-intro').getBoundingClientRect();
        S.first=false;nextTick();
        return intro.left>=canvas.left&&intro.top>=canvas.top-1&&help.width>0&&help.top>=canvas.top-1&&help.right<=canvas.right&&
          help.bottom<canvas.top+canvas.height*(1-top.y)/2;
      });
      assert.ok(clear,'Driving hint hides the instruments at '+width);
      if(shots)await page.screenshot({path:path.join(shots,width+'.jpg'),quality:94});
    }
    assert.deepEqual(errors,[]);
    console.log('Enoden 4 desks, controls, lamps, night lighting, instruments and mobile hints OK');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
