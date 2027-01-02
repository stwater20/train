// node tools/test_mrt_desks.cjs [port or origin]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const target=process.argv[2]||'8127';
const origin=/^\d+$/.test(target)?'http://127.0.0.1:'+target:target.replace(/\/$/,'');
const heavy=['c301','c321','c371','c381'];
const lines={br:'c370',y:'medium',lb:'medium',sb:'medium',v:'danhai',k:'ankeng',c:'urbos',bl:'c321',r:'c381',o:'c371',a:'ap1000'};
const routes=[['/tamsui/',heavy],['/airport/',['ap1000','ap2000']],
  ...Object.entries(lines).map(([line,key])=>['/metro/drive/?line='+line,[key]])];

function testTrain({key,power,brake,percent}){
  const check=(ok,msg)=>{if(!ok)throw Error(key+' '+msg);};
  const close=(actual,expected,msg)=>check(Math.abs(actual-expected)<1e-8,msg+' expected '+expected+', got '+actual);
  const train=TRAINS[ROUTE.key].find(t=>t.key===key);
  check(train,'missing from '+ROUTE.key);
  const line=new URL(location.href).searchParams.get('line');
  if(line)check(ROUTE.metro===line&&TRAIN.key===key,'unexpected route or default train');
  frame=()=>{}; sfxOn=voiceOn=false; ENV=ENVS.morning;
  configureTrain(train);
  const top=power.length-1, m=TRAIN.master;
  check(m?.brake===brake&&!!m.percent===percent&&m.power.length===power.length,'profile '+JSON.stringify(m));
  power.forEach((v,i)=>close(m.power[i],v,'P'+i));
  close(TRAIN.brakeStep,TRAIN.svc/brake,'brake increment');
  S=fresh(); S.phase='run';
  beginService({mode:'regular'}); driveStart(); renderLever();
  check(S.depOK&&S.notch===-brake&&S.eff===-brake,'initial holding brake');

  const steps=Array.from({length:top+brake+1},(_,i)=>top-i).concat(-9);
  const label=n=>n===-9?'EB':n===0?'N':(n>0?'P':'B')+(percent?Math.abs(n)*20+'%':Math.abs(n));
  const buttons=[...document.querySelectorAll('.notch[data-n]')];
  check(buttons.map(b=>b.dataset.n).join()===steps.join(),'incorrect controller order');
  for(const [i,b] of buttons.entries()){
    const n=steps[i], text=label(n);
    check(nLabel(n)===text&&b.getAttribute('aria-label')?.includes(text),'label '+text);
    check(b.textContent===text,'button '+text);
    b.click();
    check(S.notch===n&&b.classList.contains('on')&&b.getAttribute('aria-pressed')==='true','click '+text);
  }
  notchDown(); check(S.notch===-9,'EB must stay engaged');
  for(let n=-brake;n<=top;n++){notchUp();check(S.notch===n,'up to '+label(n));}
  notchUp(); check(S.notch===top,'maximum traction');
  for(let n=top-1;n>=-brake;n--){notchDown();check(S.notch===n,'down to '+label(n));}
  notchDown(); check(S.notch===-brake,'service brake limit');
  setNotch(9); check(S.notch===top,'clamp excessive power');
  setNotch(-8); check(S.notch===-brake,'clamp excessive service brake');
  document.querySelector('#bEB').click(); check(S.notch===-9,'EB button');

  const manual=document.createElement('template');
  manual.innerHTML=drivingManual();
  check(!/(?:P5|B[78])(?![\d%])/.test(manual.content.textContent),'stale notch in manual');
  const chips=[...manual.content.querySelectorAll('.chips i')].map(b=>b.textContent);
  check(chips.join()===steps.map(label).join(),'manual '+chips.join());

  // Start each sample below base speed. One second lets both ramps settle.
  // Subtract the grade's contribution so routes with different slopes agree.
  function reset(){
    Object.assign(S,{v:0,pos:0,curF:0,notch:0,eff:0,tour:false,atoDemand:null,doors:false,depOK:true,
      atpOver:false,atpSig:false,cue:null,lead:null,sig:signalAhead(0,null)});
  }
  function sample(n,expected,demand=null){
    reset(); setNotch(n);
    S.v=3; S.tour=demand!==null; S.atoDemand=demand;
    const gravity=9.81*trainGrade(0)/1000;
    step(1);
    check(S.eff===n,'effective notch '+label(n));
    close(S.v-3+gravity,expected,'speed change '+label(n)+' ATO '+demand);
  }
  for(const n of steps){
    if(n!==0)sample(n,n>0?TRAIN.acc*power[n]:n===-9?-TRAIN.eb:TRAIN.svc*n/brake);
  }
  sample(1,TRAIN.acc*.37,.37);
  sample(-1,-TRAIN.svc*.43,-.43);
  sample(-9,-TRAIN.eb,1);

  for(const tour of [false,true]){
    reset(); S.tour=tour; S.atoDemand=1;
    S.doors=true; S.dwell=8; setNotch(top);
    check(S.notch===0,'open doors must reject power');
    step(1/60);
    check(S.eff<0&&S.v===0&&S.curF<=0,'door interlock');
    S.doors=false; setNotch(top);
    const limit=currentLimit();
    S.v=(limit+DIFF.atp+1)/3.6; step(1/60);
    check(S.atpOver&&S.eff===-brake&&S.curF<0,'ATP must override traction');
    setNotch(-9); step(1/60);
    check(S.eff===-9,'ATP must preserve EB');
    S.v=(limit-2)/3.6; setNotch(1); step(1/60);
    check(!S.atpOver&&S.eff===1,'ATP release');
  }

  reset();
  const advice=new Set();
  for(const d of [STATIONS[1].pos,100,30,3]){
    for(const v of [0,1,5,12,20]){
      S.pos=Math.max(0,STATIONS[1].pos-d); S.v=v; nxMode='cruise';
      const a=nextAdvice();
      if(a.n==null)continue;
      check(steps.includes(a.n)&&a.n!==-9&&a.t.includes(label(a.n)),'advice '+JSON.stringify(a));
      advice.add(a.k);
      if(d===3&&v===12)check(a.n===-brake,'last-metre braking');
    }
  }
  check(advice.has('power')&&advice.has('brake'),'expected power and brake advice');
  S=fresh();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(page.url()+' '+e.message));
    await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    for(const [path,keys] of routes){
      await page.goto(origin+path,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof nextAdvice==='function'&&typeof drivingManual==='function'&&document.querySelector('.notch[data-n]'));
      for(const key of keys){
        const profile=heavy.includes(key)?{power:[0,1/6,.5,5/6,1],brake:6,percent:false}:{power:[0,.2,.4,.6,.8,1],brake:5,percent:true};
        try{
          await page.evaluate(testTrain,{key,...profile});
          console.log('OK',path,key);
        }catch(e){errors.push(path+' '+key+' '+e.message);}
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
