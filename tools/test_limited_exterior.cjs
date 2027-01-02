// node tools/test_limited_exterior.cjs [local origin] [optional output directory]
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [base='http://127.0.0.1:8128',dest]=process.argv.slice(2);
assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const page=await browser.newPage({viewport:{width:1080,height:720},serviceWorkers:'block',locale:'zh-TW'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGL|THREE/i.test(msg.text()))errors.push(msg.text());});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await page.goto(base+'/hualien/');
    await page.evaluate(async()=>{
      frame=()=>{};sfxOn=voiceOn=false;
      await engineReady;
      await startGame(false,{mode:'regular'});
    });
    for(const key of ['puyuma','taroko','emu3000','chu','ppush']){
      const {frames,stats}=await page.evaluate(({key,capture})=>{
        configureTrain(TRAINS.hualien.find(t=>t.key===key));
        const T=THREE,stock=R3.makeTrain(key);
        const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
        renderer.outputEncoding=T.sRGBEncoding;
        renderer.setSize(1024,650);
        const scene=new T.Scene(),cam=new T.PerspectiveCamera(20,1024/650,.1,150);
        const sun=new T.DirectionalLight(0xfff4e0,1.42),sky=new T.HemisphereLight(0xe8f6ff,0x94857d,.98);
        sun.position.set(-3.5,7,-6);scene.add(sun,sky);
        const chu=key==='chu',push=key==='ppush',hauled=chu||push;
        if(hauled){
          if(stock.length!==(chu?9:14))throw Error('Formation changed');
          const inner=stock[0].getObjectByName(key+'-coupled-end');
          if(!!inner!==chu||inner?.material.userData.lenses?.length)throw Error('Coupled cab');
          const sides=stock[1].children.filter(o=>o.material?.userData.panes);
          if(sides.length!==2)throw Error('Missing side');
          for(const side of sides){
            const panes=side.material.userData.panes;
            const seats=panes.filter(p=>p[5]);
            if(panes.length!==11||seats.length!==8||seats.filter(p=>p[2]>70).length!==5)
              throw Error('Expected two doors, one service pane and eight saloon windows');
          }
          if(stock[0].children.some(o=>o.material?.userData.panes?.some(p=>p[5])))
            throw Error('Passenger seats on locomotive');
        }
        let glazing;
        for(const [i,car] of [...stock.slice(0,3),stock.at(-1)].entries()){
          const tail=i===3;
          car.position.set(0,0,tail?stock[0].userData.center:car.userData.center);
          car.rotation.set(0,tail?Math.PI:0,0);
          car.visible=true;scene.add(car);
          if(i===0||tail){
            const face=car.getObjectByName(key+(tail?'-tail':'-front'));
            if(!face)throw Error('Missing '+key+' cab');
            const lights=face.material.userData.lenses;
            if(lights.length!==2||lights.some(([x,y,r,red])=>red!==tail||!(r>0&&x>0&&y>0)))
              throw Error('Lamp position or colour on '+key);
            if(Math.abs(lights[0][0]+lights[1][0]-384)>.01)throw Error('Asymmetric lenses on '+key);
            const arms=face.material.userData.wipers.filter(w=>!w[4]);
            if(key==='puyuma'&&!(arms[0][0]<192&&arms[1][0]>192))
              throw Error('Puyuma wipers must be on different panes');
            if(hauled){
              const count=chu?(tail?0:4):2;
              if(arms.length!==count)throw Error('Incorrect number of wiper arms');
              if(push&&tail&&!(lights[0][0]===103&&lights[1][0]===281))throw Error('Wrong rear lamps');
            }
            if(chu&&tail){
              if(face.geometry.parameters.widthSegments!==1)throw Error('E200 must end with a coach');
            }else{
              if(!tail)glazing=face.material.roughnessMap;
              if(!glazing||face.material.roughnessMap!==glazing)throw Error('Missing shared glass mask');
            }
          }
          car.traverse(obj=>{
            const p=obj.geometry?.attributes.position;
            if(p&&!p.array.every(Number.isFinite))throw Error('Invalid points in '+key);
          });
        }
        const frames={},stats={};
        for(const [name,x,y,z,target,focus,angle] of [
          ['platform',-6.6,2.72,-14,2.8,2.36,17],
          ['front',-.35,2.38,-15,.4,2.38,16.5],
          ['profile',-10,2.72,-2,2.51,2.39,24],
          ['night',-6.6,2.72,-14,2.8,2.36,17],
          ['tail',5.1,3.2,-12,1.91,2.4,19.8]
        ]){
          const night=name==='night'||name==='tail';
          ENV=night?ENVS.night:ENVS.morning;applyEnv();
          scene.background=new T.Color(night?0x192330:0xc3d8e1);
          sun.intensity=night?.19:1.42;sky.intensity=night?.25:.98;
          stock[0].visible=name!=='tail';stock.at(-1).visible=name==='tail';
          cam.position.set(x,y,z);cam.lookAt(0,focus,target);cam.fov=angle;cam.updateProjectionMatrix();
          renderer.render(scene,cam);
          const {calls,triangles}=renderer.info.render;
          stats[name]={calls,triangles};
          if(renderer.getContext().getError())throw Error('WebGL: '+key+' '+name);
          if(capture)frames[name]=renderer.domElement.toDataURL().split(',')[1];
        }
        renderer.dispose();
        return {frames,stats};
      },{key,capture:!!dest});
      assert.deepEqual(errors,[]);
      assert.ok(stats.platform.calls<=(key==='chu'?18:17)&&stats.platform.triangles<(key==='chu'?39000:37000),'Three-car geometry budget');
      console.log(key,stats.platform);
      if(dest){
        fs.mkdirSync(dest,{recursive:true});
        for(const [name,data] of Object.entries(frames))fs.writeFileSync(path.join(dest,key+'-'+name+'.png'),Buffer.from(data,'base64'));
      }
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
