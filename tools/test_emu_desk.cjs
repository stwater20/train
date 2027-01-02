// node tools/test_emu_desk.cjs [origin]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await p.goto(origin+'/hualien/',{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#ovGo');
    await p.evaluate(async()=>{
      frame=()=>{};sfxOn=voiceOn=false;
      await engineReady;await startGame(false,{mode:'regular'});
      const desk=R3.cabUI;
      const panels=[];
      desk.group.traverseVisible(m=>{
        const image=m.material?.map?.image;
        if(image?.width===384&&image.height===224)panels.push(m);
      });
      // Verify the physical positions rather than the order of texture creation.
      panels.sort((a,b)=>a.parent.position.x-b.parent.position.x);
      const [snd,atp,pressure,bank]=panels.map(m=>m.material.map.image.getContext('2d'));
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const pixel=(ctx,x,y)=>ctx.getImageData(x,y,1,1).data;
      const labels=[],draw=atp.fillText.bind(atp);
      atp.fillText=(text,...args)=>{labels.push(text);draw(text,...args)};
      const stop=STATIONS[2];
      Object.assign(S,{doors:false,depOK:true,pos:stop.pos-7.4,next:2,notch:0,curF:0,v:0,t:39});
      desk.update(.05);
      check(labels.includes('7.4 m'),'precise approach distance');
      check(pixel(bank,73,177)[1]>210&&pixel(bank,192,177)[0]<170,'door closed, brake released');
      const versions=()=>panels.map(m=>m.material.map.version).join('/');
      const cached=versions();desk.update(.05);
      check(cached===versions(),'stationary texture cache');
      Object.assign(S,{doors:true,notch:-4,curF:-.5,pos:stop.pos+1.2});
      desk.update(.05);
      check(labels.includes('+1.2 m'),'overshoot sign');
      check(pixel(bank,73,177)[1]<170&&pixel(bank,192,177)[0]>210,'doors open, brake applied');
      check(pixel(snd,27,201)[0]>210&&pixel(snd,27,151)[0]<170,'right side door indication');
      check(pixel(pressure,192,53)[0]>150,'pressure face to right of ATP');
      S.atpOver=true;desk.update(.05);
      check(pixel(bank,311,177)[0]>210,'ATP alert');
      const meshes=()=>{
        let count=0;desk.group.traverseVisible(m=>{if(m.isMesh)count++});return count;
      };
      const emu=meshes();
      configureTrain(TRAINS.hualien.find(t=>t.key==='emu500'));desk.update(.05);
      check(meshes()===emu-1,'EMU800 hardware hidden on EMU500');
      configureTrain(TRAINS.hualien.find(t=>t.key==='emu800'));desk.update(.05);
      check(meshes()===emu,'no duplicate hardware after returning to EMU800');
    });
    assert.deepEqual(errors,[]);
    console.log('EMU800 driver displays, doors, warning lenses and stopping distance OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
