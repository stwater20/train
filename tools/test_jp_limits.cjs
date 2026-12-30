// THREE_JS=track/vendor/three.r149.min.js node tools/test_jp_limits.cjs http://127.0.0.1:8128
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:8128').origin;

// Exercise the actual track, sign textures, driving rules and instruments.
async function checkRoute({line,protection,cab}){
  const check=(ok,what)=>{if(!ok)throw Error(line+' · '+what);};
  const tra=line==='hualien', wayside=!tra&&!cab;
  frame=()=>{};sfxOn=voiceOn=false;
  await engineReady;
  check(ROUTE.key===line && PROTECTION===protection,'route protection');
  check(JP_WAYSIDE===wayside && CAB_SIGNAL===cab && TRA_LINE===tra,'route isolation');

  // Capture the actual digits painted on each canvas without depending on
  // font metrics or comparing screenshots across operating systems.
  const digits=new WeakMap(), ctx=CanvasRenderingContext2D.prototype;
  const original=ctx.fillText;
  ctx.fillText=function(value,...args){
    if(/^\d+$/.test(value)){
      if(!digits.has(this.canvas))digits.set(this.canvas,[]);
      digits.get(this.canvas).push(Number(value));
    }
    return original.call(this,value,...args);
  };
  try{await startGame(false,{mode:'works'});}finally{ctx.fillText=original;}
  check(R3 && S.job?.mode==='works','3D work service did not start');
  const posted=new Map();
  R3.scene.traverse(obj=>{
    if(!/^jp-(limit|release|clear|work)-/.test(obj.name))return;
    check(!posted.has(obj.name),'duplicate '+obj.name);
    posted.set(obj.name,obj);
  });
  function sign(name,at){
    const obj=posted.get('jp-'+name);
    check(obj && obj.userData.boundary===at,'missing or misplaced '+name);
    const p=obj.getWorldPosition(new THREE.Vector3()), f=fr(at);
    check(Math.abs((p.x-f.x)*f.dx+(p.z-f.z)*f.dz)<.01,'track position '+name);
    return obj;
  }
  const face=(obj,i=1)=>{
    const mat=obj.children[i].material;
    return (Array.isArray(mat)?mat[4]:mat).map.image;
  };
  const pixel=(img,x,y)=>img.getContext('2d').getImageData(x*img.width,y*img.height,1,1).data;
  const show=at=>{S.pos=at;hud(lastHud+120);};
  show(0);
  check($('pAtp').textContent.startsWith(protection),'protection status');
  if(cab){
    check(!R3.workSigns && !posted.size,'cab route has trackside speed boards');
    check($('roLimitSub').textContent.startsWith(protection),'cab limit label');
    check(manualSpeed.join('').includes(protection),'cab manual');
  }else if(tra){
    check(!posted.size && !R3.speedSigns.visible && R3.workSigns.visible,'TRA work boards');
  }else{
    check(!R3.speedSigns && R3.workSigns.visible,'JP work boards');
    check(R3.workSigns.children.length===3*workZones.length,'three signs per work site');
  }
  for(const z of workZones){
    const clear=z.e+(wayside?TRAIN_LEN:0);
    check(currentLimit(z.s)===z.v && currentLimit(clear-.01)===z.v,'work limit '+z.s);
    check(limitEnd(z)===clear && currentLimit(clear)>z.v,'work clearance '+z.e);
    if(!wayside)continue;
    const a=sign('work-advance-'+(z.s-400),z.s-400), b=sign('work-start-'+z.s,z.s);
    const c=sign('work-end-'+z.e,z.e);
    for(const marker of [a,b])check(digits.get(face(marker,2))?.[0]===z.v,'work digits '+z.s);
    const advance=face(a), yellow=pixel(face(b),.5,.5), green=pixel(face(c),.5,.5);
    check(pixel(advance,.5,.25)[0]>200 && pixel(advance,.5,.6)[0]<60,'advance triangle');
    check(yellow[0]>200 && yellow[1]>150 && yellow[2]<80,'yellow start disc');
    check(green[1]>green[0]+70 && green[1]>green[2] && pixel(face(c),.91,.5)[0]>200,'green end disc');
  }
  if(cab){
    const z=workZones[0];
    S.pos=z.e;serviceStep(z.e-.01);
    check(toastEl.textContent.startsWith(protection),'cab work clearance message');
  }
  beginService({mode:'regular'});
  check(!R3.workSigns?.visible && !activeLimits().some(z=>z.work),'work signs and rules hidden');
  const first=LIMITS[0];
  check(limitEnd(first)===first.e+(wayside?TRAIN_LEN:0),'first clearance');
  check(currentLimit(limitEnd(first)-.01)===first.v && currentLimit(limitEnd(first))>first.v,'first limit change');
  if(tra)check(R3.speedSigns.visible && R3.speedSigns.children.some(o=>o.userData.boundary===first.e),'TRA boards restored');
  if(line==='enoden'){
    const end=face(sign('release-160',160));
    check(pixel(end,.5,.16)[0]<60 && pixel(end,.5,.84)[0]<60 &&
      pixel(end,.1,.5)[0]>200 && pixel(end,.9,.5)[0]>200,'release board orientation');
    for(const s of [3080,3600,3780])check(!posted.has('jp-release-'+s),'false release '+s);
    for(const [s,v] of [[3012,25],[3600,15]]){
      check(digits.get(face(sign('limit-'+s,s)))?.[0]===v && currentLimit(s)===v,'number board '+s);
    }
    check(currentLimit(3011.99)===30 && currentLimit(3080+TRAIN_LEN)===25,'overlapping sections');
    show(160);check($('roLimitSub').textContent.includes(Math.ceil(TRAIN_LEN)+' m'),'rear countdown');
  }
  if(line==='keikyu'){
    const next=sign('limit-560',560);
    for(const [key,cars,length,after] of [['kk1000',6,108,90],['kk2100',8,144,55]]){
      configureTrain(TRAINS.keikyu.find(t=>t.key===key));
      const at=420+length;
      check(TRAIN_LEN===length && limitEnd(first)===at,'single length offset '+key);
      for(const e of [420,1880,3320]){
        const board=face(sign('clear-'+e+'-'+cars,e+length));
        check(digits.get(board)?.[0]===cars && pixel(board,.1,.1)[0]<60,'car count '+e);
      }
      check(currentLimit(at-.01)===45 && currentLimit(at)===after,'rear release '+key);
      check(currentLimit(560)===(cars===8?45:55),'adjacent restriction '+key);
      show(at);check(Number($('roLimit').textContent)===after,'cab limit '+key);
    }
    const box=o=>new THREE.Box3().setFromObject(o);
    check(!box(next).intersectsBox(box(sign('clear-420-8',564))),'overlapping sign geometry');
  }else check(![...posted.keys()].some(name=>name.startsWith('jp-clear-')),'Keikyu markers on another line');
  if(line==='keiyo'||line==='chuo'){
    const [at,speed,metres]=line==='keiyo'?[2650,75,410]:[1300,50,930];
    const numbers=digits.get(face(sign('limit-'+at,at)));
    check(numbers?.[0]===speed && numbers[1]===metres,'JR speed and distance');
  }
}

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url=new URL(r.request().url());
      const engine=url.href.includes('three@')||/\/three(?:\.r\d+)?\.min\.js$/.test(url.pathname);
      if(engine && process.env.THREE_JS)return r.fulfill({path:process.env.THREE_JS,contentType:'application/javascript'});
      return url.origin===base||engine?r.continue():r.abort();
    });
    for(const [line,protection,cab=false] of [
      ['enoden','ATS'],['keikyu','C-ATS'],['haneda','C-ATS'],['keiyo','ATS-P'],['chuo','ATS-P'],
      ['yamanote','D-ATC',true],['shinkansen','ATC',true],['hualien','ATP']
    ]){
      await page.goto(base+'/'+line+'/',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.lobby');
      await page.evaluate(checkRoute,{line,protection,cab});
      assert.deepEqual(errors,[],line);
      console.log(line,protection,'OK');
    }
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
