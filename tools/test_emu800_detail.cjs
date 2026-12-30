// node tools/test_emu800_detail.cjs [local URL] [optional image output directory]
// Fixed focal lengths and world-space lights for checking the bodywork at the
// platform, especially below the sill and around both ends of the first car.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const [base='http://127.0.0.1:8886',dest]=process.argv.slice(2);
assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:720},serviceWorkers:'block',locale:'zh-TW'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGL|THREE/i.test(msg.text()))errors.push(msg.text());});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await page.goto(base+'/hualien/',{waitUntil:'domcontentloaded'});
    const result=await page.evaluate(async capture=>{
      frame=()=>{};sfxOn=voiceOn=false;
      await engineReady;
      await startGame(false,{mode:'regular'});
      const T=THREE,stock=R3.makeTrain('emu800');
      // Validate the paired bands on the curved cab return, on both sides.
      // Neither the yellow nor blue stripe continues across the joint.
      const mask=stock[0].getObjectByName('EMU800-front').material.map.image.getContext('2d');
      for(const x of [0,511]){
        const sign=x?-1:1;
        for(const [v,channel] of [[99,0],[105,2]]){
          const y=Math.floor((.232+2.984*v/160)*640/3.64);
          const pigment=u=>mask.getImageData(x+sign*u,y,1,1).data;
          const inside=pigment(8),outside=pigment(16);
          if(inside[channel]-inside[2-channel]<70||Math.abs(outside[0]-outside[2])>30)
            throw Error('Misaligned waist stripe on the cab joint');
        }
      }
      for(const car of stock){
        const mesh=car.children.find(m=>m.geometry?.attributes.color&&!m.geometry.attributes.uv);
        if(!mesh?.geometry.index)throw Error('Missing indexed fittings');
        const geo=mesh.geometry,n=geo.attributes.position.count;
        for(const i of geo.index.array)if(i>=n)throw Error('Invalid fittings index');
      }
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.outputEncoding=T.sRGBEncoding;
      renderer.setSize(1056,624);
      const scene=new T.Scene(),cam=new T.PerspectiveCamera(20,1056/624,.1,150);
      const sun=new T.DirectionalLight(0xfff4e0,1.42),sky=new T.HemisphereLight(0xe8f6ff,0x94857d,.98);
      sun.position.set(-3.5,7,-6);scene.add(sun,sky);
      for(const original of stock.slice(0,3)){
        const car=original.clone();
        car.position.set(0,0,car.userData.center);car.rotation.set(0,0,0);
        car.visible=true;scene.add(car);
      }
      const frames={},stats={};
      for(const [name,x,y,z,target,focus,angle] of [
        ['platform',-6.8,2.6,-16,3,2.47,18],['side',-9,2.25,-4,4,2.31,27],
        ['roof',-6.3,8.5,-3,5,3.1,29],['wheels',-4.4,1,-.4,3.8,1.1,24],
        ['joint',-7,3.3,17,20.6,2.52,35],['night',-6.8,2.6,-16,3,2.47,18]
      ]){
        const night=name==='night';
        ENV=night?ENVS.night:ENVS.morning;applyEnv();
        scene.background=new T.Color(night?0x192330:0xc3d8e1);
        sun.intensity=night?.19:1.42;sky.intensity=night?.25:.98;
        cam.position.set(x,y,z);cam.lookAt(0,focus,target);cam.fov=angle;cam.updateProjectionMatrix();
        renderer.render(scene,cam);
        const {calls,triangles}=renderer.info.render;
        stats[name]={calls,triangles};
        if(capture)frames[name]=renderer.domElement.toDataURL().split(',')[1];
      }
      renderer.dispose();
      return {frames,stats};
    },!!dest);
    assert.deepEqual(errors,[]);
    assert.ok(result.stats.platform.calls<=17,'Too many draw calls for a three-car shot');
    assert.ok(result.stats.platform.triangles<41000,'Exterior geometry budget');
    console.log(result.stats);
    if(dest){
      fs.mkdirSync(dest,{recursive:true});
      for(const [name,data] of Object.entries(result.frames))fs.writeFileSync(path.join(dest,name+'.png'),Buffer.from(data,'base64'));
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
