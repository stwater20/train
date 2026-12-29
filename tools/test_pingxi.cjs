// node tools/test_pingxi.cjs [http://127.0.0.1:8128]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8128';

async function open(browser,style,size={width:1120,height:740}){
  const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',viewport:size});
  const errors=[],maps=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
    if(m.type()==='error'&&/THREE|shader|WebGL/i.test(m.text())||/Pingxi|Route artwork/.test(m.text()))errors.push(m.text());
  });
  page.on('request',r=>{const m=r.url().match(/rail-map\/(\w+)\.js/);if(m)maps.push(m[1]);});
  await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().includes('/npm/three@')?r.continue():r.abort());
  await page.addInitScript(k=>localStorage.setItem('cabStyle',JSON.stringify(k)),style);
  await page.goto(base+'/pingxi/',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.landscape canvas');
  assert.deepEqual(maps,['pingxi'],'Only the selected route data is downloaded');
  return {page,errors};
}

async function scenery(browser,style,size){
  const {page,errors}=await open(browser,style,size);
  assert.deepEqual(await page.evaluate(async()=>{
    sfxOn=false;voiceOn=false;frame=()=>{};
    await startGame(false,{mode:'regular'});resize();
    return [ROUTE.key,STYLE,S.phase,!!R3,!!R3x.valleyArt,R3.meets.length];
  }),['pingxi',style,'run',true,true,1]);
  // 三貂嶺河谷、隧道內、瀑布、十分老街、會車、三坑溪橋、菁桐。
  const views=[[20,0],[1100,0],[1700,1],[2250,0],[4660,1],[4920,-1],[5250,-1],[6000,0],[6330,0],[11170,-1],[11300,1],[12835,1],[12870,-1]];
  for(const env of ['morning','night','rain','mist'])for(const [pos,side] of views){
    const seen=await page.evaluate(([pos,side,env])=>{
      if(ENV.key!==env)setEnv(env);
      S.pos=pos;S.t=30+pos/10;S.v=8;S.next=STATIONS.findIndex(st=>st.pos>pos);
      setPassenger(side!==0,side);resize();render(1/30);
      const c=document.createElement('canvas');c.width=96;c.height=48;
      const ctx=c.getContext('2d');ctx.drawImage(cv,0,0,96,48);
      return {colors:new Set(ctx.getImageData(0,0,96,30).data).size,rain:R3.rain.visible,
        lanterns:R3.scene.getObjectByName('sky-lanterns').visible,lost:R3.renderer.getContext().isContextLost()};
    },[pos,side,env]);
    const where=[style,env,pos].join(' ');
    assert.equal(seen.lost,false);
    assert.ok(seen.colors>(pos===1100?8:20),'Blank scene at '+where+': '+seen.colors);
    assert.equal(seen.rain,env==='rain'&&pos!==1100,'Rain at '+where);
    // 十分最東側放燈點約 5900 m，天燈可見半徑 1300 m。
    assert.equal(seen.lanterns,env!=='rain'&&(pos>=4660&&pos<=6330||pos>11000),'Lanterns at '+where);
  }
  // 觀瀑吊橋沿鐵路，其餘兩座跨河。檢查橋面和軌道的相對方向。
  const spans=await page.evaluate(()=>[4927.5,5236,6293].map(s=>{
    const bridge=R3.scene.getObjectByName('footbridge-'+s);
    const f=fr(s),x=new THREE.Vector3(1,0,0).applyQuaternion(bridge.quaternion);
    return [Math.abs(x.x*f.dx+x.z*f.dz)>.98,
      Math.round((bridge.position.x-f.x)*f.rx+(bridge.position.z-f.z)*f.rz)];
  }));
  assert.deepEqual(spans,[[true,-11],[false,-55],[false,-96]]);
  // 樹、房屋和山坡都不能擋住軌道。
  const blocked=await page.evaluate(()=>{
    setPassenger(false,0);
    const art=R3x.valleyArt,bad=[];
    for(let s=0;s<=END;s+=10){
      if(art.inside(s))continue;
      for(const lat of [-3,0,3]){
        const h=art.groundAt(s,lat);
        if(h===null||h>.1)bad.push([s,lat,h]);
      }
    }
    return bad.slice(0,5);
  });
  assert.deepEqual(blocked,[],'Terrain above the track');
  assert.deepEqual(errors,[]);
  await page.close();
}

async function journey(browser,env){
  const {page,errors}=await open(browser,'smooth');
  const run=await page.evaluate(async env=>{
    sfxOn=false;voiceOn=false;frame=()=>{};setEnv(env);
    await startTour(false,false);
    const stops=[];let n=0,moving=false,fast=0;
    while(S.phase==='run'&&n++<60000){
      tourDrive();step(.05);
      fast=Math.max(fast,S.v*3.6-currentLimit());
      if(S.v>.3)moving=true;
      else if(moving&&S.v<.01){moving=false;stops.push([S.pos,S.t]);}
    }
    return {phase:S.phase,fast,stops:stops.map(([pos,t],i)=>[pos-STATIONS[i+1].pos,t-STATIONS[i+1].arr])};
  },env);
  assert.equal(run.phase,'end');
  assert.equal(run.stops.length,6);
  assert.ok(run.fast<1.5,'Overspeed '+run.fast);
  for(const [miss,late] of run.stops){
    assert.ok(Math.abs(miss)<1.5,'Stopped '+miss+' m from the mark');
    assert.ok(late<10,'Arrived '+late+' s late');
  }
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    await Promise.all([
      scenery(browser,'smooth').then(()=>console.log('scenery OK')),
      scenery(browser,'block',{width:390,height:844}).then(()=>console.log('block style & phone OK')),
      journey(browser,'morning').then(()=>console.log('timetable OK')),
      journey(browser,'rain').then(()=>console.log('rain timetable OK'))
    ]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
