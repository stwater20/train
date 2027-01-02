// node tools/test_locomotive_desk.cjs [origin]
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
      const desk=R3.cabUI,stop=STATIONS[2];
      const check=(ok,msg)=>{if(!ok)throw Error(TRAIN.key+' '+msg)};
      const panels=[];
      desk.group.traverseVisible(m=>{
        const map=m.material?.map;
        if(map?.image?.width!==384||map.image.height!==224)return;
        const c=map.image.getContext('2d'),draw=c.fillText.bind(c),text=[];
        c.fillText=(t,...args)=>{text.push(t);draw(t,...args)};
        panels.push({map,text,pixel:(x,y)=>c.getImageData(x,y,1,1).data});
      });
      const version=()=>panels.map(panel=>panel.map.version).join();
      const meshCount=()=>{
        let count=0;
        desk.group.traverseVisible(m=>{if(m.isMesh)count++});
        return count;
      };
      const seen=new Map();
      for(const key of ['chu','ppush','emu800','ppush','chu']){
        configureTrain(TRAINS.hualien.find(t=>t.key===key));
        for(const panel of panels)panel.text.length=0;
        Object.assign(S,{next:2,pos:stop.pos-17.6,t:22,doors:false,notch:0,v:0,curF:0,atpOver:false,express:false});
        desk.update(.05);
        if(key==='emu800'){check(!desk.loco,'restore commuter controls');continue}
        if(seen.has(key))check(seen.get(key)===meshCount(),'duplicate dial hardware');
        seen.set(key,meshCount());
        const pp=key==='ppush',gauge=panels[pp?0:2],atp=panels[1],board=panels[pp?2:0],status=panels[3];
        check(vehicleSource().cab.includes(pp?'E1033':'#page=48'),'driver reference');
        check(atp.text.includes('17.6 m')&&board.text.includes(stName(stop)),'stop marker and timetable');
        check(gauge.text.includes('BC kPa')&&gauge.text.includes('LOAD %'),'pair of gauges');
        const cached=version();desk.update(.05);
        check(cached===version(),'stationary texture cache');
        const loadPixel=()=>gauge.pixel(96,70)[0];
        check(loadPixel()<150,'no traction');
        Object.assign(S,{notch:2,v:60/3.6,curF:TRAIN.acc/2});
        desk.update(.05);
        check(loadPixel()>210,'traction pointer at half load');
        check(pp?status.text.includes('060'):status.pixel(112,70)[0]>210,'speed indication');
        if(pp){
          check(board.text.includes('TCMS')&&board.text.includes('E1000'),'monitor');
          let count=0,bar=false;
          for(let x=0;x<384;x++){
            const lit=board.pixel(x,102)[1]>160;
            if(lit&&!bar)count++;
            bar=lit;
          }
          check(count===12,'door strips on coaches only');
        }
        Object.assign(S,{notch:-9,v:0,curF:-ROUTE.ebDecel,pos:stop.pos+1.8,doors:true,atpOver:true});
        desk.update(.05);
        check(atp.text.includes('+1.8 m')&&gauge.text.includes(440),'overrun and emergency brake');
        check(loadPixel()<150,'no traction while braking');
        if(pp){
          check(board.pixel(65,102)[0]>200&&board.text.includes('BC 440'),'doors open and BC');
          check(status.pixel(267,152)[0]>200&&status.pixel(345,152)[0]>200,'ATP and BC lamps');
        }else{
          check(status.pixel(240,32)[0]>200&&status.pixel(240,140)[0]>200,'ATP and EB telltales');
          check(status.pixel(312,29)[1]<150,'closed lamp goes dark');
        }
        Object.assign(S,{express:true,multiplier:10000,atpOver:false,doors:false,notch:4,v:1000000/3.6});
        desk.update(.05);
        check(status.text.includes(pp?'1000000':1000000),'seven-digit speed');
      }
    });
    assert.deepEqual(errors,[]);
    console.log('E200 and E1000 gauges, lamps, stopping distances, speed and TCMS OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
