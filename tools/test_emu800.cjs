// node tools/test_emu800.cjs [origin] [optional directory for WebGL captures]
'use strict';
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const [base='http://127.0.0.1:8128',out]=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const page=await browser.newPage({viewport:{width:1152,height:800},locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',r=>{
      const u=r.request().url();
      return u.startsWith(base+'/')||u.includes('/npm/three@')?r.continue():r.abort();
    });
    await page.goto(base+'/hualien/',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('.landscape canvas');
    const results=await page.evaluate(async capture=>{
      sfxOn=voiceOn=false;
      frame=()=>{};
      await startGame(false,{mode:'express'});
      const check=(ok,reason)=>{if(!ok)throw Error(reason);};
      const chooseEgg=value=>{
        const random=Math.random;
        try{Math.random=()=>value;eggStart();}
        finally{Math.random=random;}
      };
      chooseEgg(.1);
      check(EGG.taroko?.cars===R3.tarokoCars && R3.tarokoCars?.length===8,'special consist');
      check(R3.tarokoCars[0].getObjectByName('taroko-front') && R3.tarokoCars.at(-1).getObjectByName('taroko-tail'),'special cab ends');
      check(R3.tarokoCars.slice(1,-1).every(car=>!car.getObjectByName('taroko-front')&&!car.getObjectByName('taroko-tail')),'special end cap between cars');
      R3.tarokoCars[0].visible=true;
      chooseEgg(.8);
      check(!R3.tarokoCars.some(c=>c.visible),'special consist still visible');
      const player=R3.makeTrain('emu800'), consists=[player,R3.leadCars,...R3.meets.map(m=>m.cars)];
      // A vertical ray just ahead of the body must hit the cab roof in the aerial shot.
      for(const [car,end] of [[player[0],'front'],[player.at(-1),'tail']]){
        const mesh=car.getObjectByName('EMU800-'+end);
        mesh.updateWorldMatrix(true,false);
        for(const x of [-.8,0,.8]){
          const z=mesh.position.z+Math.sign(mesh.position.z)*.4;
          const ray=new THREE.Raycaster(new THREE.Vector3(x,10,z),new THREE.Vector3(0,-1,0));
          check(ray.intersectObject(mesh)[0]?.point.y>4,'open cab roof '+end);
        }
      }
      const masks=(car,face)=>{
        const mesh=car.getObjectByName('EMU800-'+face);
        const ctx=mesh.material.emissiveMap.image.getContext('2d');
        // Scan across the lower lamps and each upper housing, excluding the destination LED.
        const lit=(x,y)=>{
          const [r,g]=ctx.getImageData(x,y,1,1).data;
          return r<150?'off':g>120?'white':'red';
        };
        return [[124,58],[388,58],[134,335],[200,346],[312,346],[378,335]].map(a=>lit(...a)).join(' ');
      };
      const frames={};
      for(const env of ['morning','night','morning']){
        ENV=ENVS[env];applyEnv();
        for(const cars of consists){
          check(cars.length===8,'car count');
          check(cars.slice(1,-1).every(car=>!car.getObjectByName('EMU800-front')&&!car.getObjectByName('EMU800-tail')),'cab between cars');
          const front=env==='night'?'white white off white white off':'white white off off off off';
          check(masks(cars[0],'front')===front,'headlamps '+env);
          check(masks(cars.at(-1),'tail')==='off off red off off red','tail lamps '+env);
        }
        if(!capture||frames[env])continue;
        const T=THREE,renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
        renderer.outputEncoding=T.sRGBEncoding;
        renderer.setSize(580,470);
        const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,580/470,.1,100);
        const dark=env==='night';
        scene.background=new T.Color(dark?0x151d28:0xc6d9e1);
        const sun=new T.DirectionalLight(0xfff5e0,dark?.23:1.4);
        sun.position.set(4,6,-6);scene.add(sun,new T.HemisphereLight(0xe1f3ff,0x86918a,dark?.21:.98));
        for(const [view,index,x,y] of [['',0,0,2.7],['-angle',0,3.6,4.6],['-roof',0,4,7],['-tail',7,0,2.7]]){
          const car=player[index].clone();
          car.visible=true;
          car.position.z=(index?-1:1)*car.userData.center;
          if(index){car.rotation.y=Math.PI;car.position.z=player[0].userData.center;}
          scene.add(car);
          camera.position.set(x,y,-8.6);camera.lookAt(0,2.6,.9);
          renderer.render(scene,camera);
          frames[env+view]=renderer.domElement.toDataURL().split(',')[1];
          scene.remove(car);
        }
        renderer.dispose();
      }
      return {frames,count:consists.length};
    },!!out);
    assert.equal(results.count,4);
    assert.deepEqual(errors,[]);
    for(const [name,data] of Object.entries(results.frames))fs.writeFileSync(out+'/emu-'+name+'.png',Buffer.from(data,'base64'));
    console.log('EMU800 player, lead, two passing trains, special livery reset and day/night lights OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
