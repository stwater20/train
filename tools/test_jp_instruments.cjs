// node tools/test_jp_instruments.cjs [origin]
// Compare actual CanvasTexture pixels at several simulated instrument states.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.argv[2]||'http://127.0.0.1:8128';
async function checkDials(){
  frame=()=>{};sfxOn=voiceOn=false;
  await engineReady;await startGame(false,{mode:'regular'});
  const ui=R3.cabUI;
  const enoden=ROUTE.key==='enoden';
  const face=kind=>ui.group.getObjectByName((enoden?'enoden-':'desk-')+kind);
  const image=kind=>face(kind).material.map.image;
  const speed=BULLET?'atc':'speed';
  const expect=(value,what)=>{
    if(!value)throw Error(TRAIN.key+' '+what);
  };
  function tick(kmh,effort=0,seconds=20){
    Object.assign(S,{v:kmh/3.6,curF:effort,doors:false,t:seconds});
    ui.update(.05);
    expect(ui.speed===Math.round(kmh)&&ui.bc===brakePressure(),'readings');
  }
  for(const train of TRAINS[ROUTE.key]){
    configureTrain(train);
    S.express=false;tick(0);
    const photo=kind=>image(kind).toDataURL();
    // The BC pointer sweeps into the upper-left quadrant when braking.
    // A digital number changing below the hub cannot satisfy this check.
    // Sample a copy so repeated readback doesn't change the dial's rasterizer.
    const sample=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    const upperLeft=()=>{
      sample.clearRect(0,0,78,86);
      sample.drawImage(image('bc'),-94,-18);
      return sample.getImageData(0,0,78,86).data;
    };
    const idleFace=upperLeft();
    const zero=photo(speed),released=photo('bc');
    tick(36);
    const moving=photo(speed),map=face(speed).material.map,version=map.version;
    expect(moving!==zero&&released===photo('bc'),'accelerating changed the wrong instrument');
    tick(36.4); // Same integer readout. Only the pointer or ATC bar can change.
    expect(photo(speed)!==moving&&map.version>version,'pointer stalled between integer readings');
    const stable=map.version;
    tick(36.4);
    expect(map.version===stable,'unchanged dial was uploaded again');
    tick(36,-ROUTE.ebDecel*.5);
    expect(upperLeft().some((v,i)=>v!==idleFace[i])&&photo(speed)===moving,'braking did not move BC independently');
    if(face('clock')?.visible){
      const clock=photo('clock');
      tick(36,0,25);
      expect(photo('clock')!==clock,'clock stalled');
    }
    if(face('load')?.visible){
      const idle=photo('load');
      tick(36,TRAIN.acc*.5);
      expect(photo('load')!==idle,'traction stalled');
    }
    tick(36);
    const pressure=photo('bc');
    S.express=true;S.multiplier=10000;
    tick(110000);
    expect(photo('bc')===pressure,'speed multiplier changed pressure scale');
    S.express=false;tick(0);
    expect(photo(speed)===zero&&photo('bc')===released,'dials did not return to zero');
  }
  return TRAINS[ROUTE.key].length;
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
  try{
    for(const route of ['enoden','keiyo','keikyu','yamanote','chuo','haneda','shinkansen']){
      const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
      await page.goto(origin+'/'+route+'/',{waitUntil:'domcontentloaded'});
      console.log(route,await page.evaluate(checkDials),'instrument sets OK');
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
