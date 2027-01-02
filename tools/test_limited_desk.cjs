// node tools/test_limited_desk.cjs [origin]
// Inspect the instrument textures used in the live 3D scene, including a
// stock change between two tilting trains and a conventional intercity EMU.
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
    p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Error'))console.error(m.text())});
    await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await p.goto(origin+'/hualien/',{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#ovGo');
    await p.evaluate(async()=>{
      frame=()=>{};sfxOn=voiceOn=false;
      await engineReady;await startGame(false,{mode:'regular'});
      if(!R3)throw Error($('cabError').textContent);
      const desk=R3.cabUI,stop=STATIONS[2];
      const check=(ok,msg)=>{if(!ok)throw Error(TRAIN.key+' '+msg);};
      const panels=[];
      desk.group.traverseVisible(m=>{
        const map=m.material?.map;
        if(map?.image?.width===384&&map.image.height===224){
          const ctx=map.image.getContext('2d'),text=[],draw=ctx.fillText.bind(ctx);
          ctx.fillText=(t,...args)=>{text.push(t);draw(t,...args)};
          panels.push({map,text,pixel:(x,y)=>ctx.getImageData(x,y,1,1).data});
        }
      });
      const [left,atp,brake,tcms]=panels;
      const version=()=>panels.map(panel=>panel.map.version).join();
      for(const key of ['taroko','puyuma','emu3000','emu800','taroko']){
        configureTrain(TRAINS.hualien.find(t=>t.key===key));
        for(const panel of panels)panel.text.length=0;
        Object.assign(S,{pos:stop.pos-8.4,next:2,notch:0,curF:0,t:45,doors:false,v:0,atpOver:false});
        desk.update(.05);
        if(key==='emu800'){check(!desk.intercity,'restore commuter controls');continue}
        check(atp.text.includes('8.4 m'),'stop distance');
        check(tcms.text.includes('TCMS')&&tcms.text.includes(stName(stop)),'station and train status');
        check(tcms.text.includes(key==='emu3000'?12:8),'consist');
        const unchanged=version();
        desk.update(.05);
        check(version()===unchanged,'no redraw after a repeated frame');
        if(key!=='emu3000'){
          // Rightmost digit of 000 → 001. The top horizontal segment goes dark.
          const x=(key==='taroko'?97:56)+31+2*57+18;
          check(left.pixel(x,124)[0]>235,'repeater zero');
          S.v=1/3.6;desk.update(.05);
          check(left.pixel(x,124)[0]<150,'repeater one');
          const a=desk.group.getObjectByName('cab-left'),b=desk.group.getObjectByName('cab-right');
          check(a.parent.position.x>b.parent.position.x&&b.parent.position.x>0,'outboard brake grip');
        }else check(left.text.includes(stName(stop)),'left timetable');
        Object.assign(S,{pos:stop.pos+1.2,v:0,notch:-4,curF:-.5,doors:true});
        desk.update(.05);
        check(atp.text.includes('+1.2 m'),'overrun');
        check(tcms.text.includes('BC '+brakePressure())&&brakePressure()>0,'brake pressure');
        check(brake.pixel(38,197)[0]>205&&tcms.pixel(17,94)[0]>210,'brake and door lights');
        S.atpOver=true;desk.update(.05);
        check(brake.pixel(38,124)[0]>210,'ATP warning');
      }
    });
    assert.deepEqual(errors,[]);
    console.log('TEMU1000, TEMU2000 and EMU3000 gauges, door lamps and stopping distance OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
