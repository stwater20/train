// NODE_PATH=... node tools/test_layout.cjs [origin] [screenshot directory]
// 沉浸式版面（電腦大視窗的預設）與載入保護
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,''),shots=process.argv[3];
if(shots)mkdirSync(shots,{recursive:true});

const drive=()=>(async()=>{
  sfxOn=voiceOn=false;frame=()=>{};
  await startGame(false,{mode:'regular'});
  if(!R3)throw new Error('3D renderer unavailable');
  const next=Math.min(2,STATIONS.length-1);
  S.next=next;S.pos=STATIONS[next].pos-9;S.v=2;S.t=180;S.notch=-3;renderLever();
  resize();for(let i=0;i<3;i++){render(.05);hud(lastHud+200);}
})();
// 面板不能互相遮住，也不能超出視窗
const inspect=()=>{
  const box=sel=>{
    const e=document.querySelector(sel);if(!e)return null;
    const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    return s.visibility==='hidden'||s.display==='none'||r.width<1?null:r;
  };
  const items=['.meters','.route','#tripStrip','.readouts','.speed-cell','.ro:has(#roLimit)','.ro:has(#roSig)','.ro.stopscale',
    '#bDown','#lever','#bUp','#bDoor','#bHorn','#bCall'].map(s=>[s,box(s)]);
  const bad=items.filter(([,r])=>!r).map(([s])=>'missing '+s);
  const seen=items.filter(([,r])=>r);
  for(const [s,r] of seen)if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('outside '+s);
  seen.forEach(([s,a],i)=>seen.slice(i+1).forEach(([t,b])=>{
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)bad.push(s+' covers '+t);
  }));
  return {bad,imm:document.body.classList.contains('imm'),full:cv.clientWidth===innerWidth&&cv.clientHeight===innerHeight};
};

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const errors=[],stalled=[];
  const open=async(path,{block,classic,size=[1440,790]}={})=>{
    const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:size[0],height:size[1]}});
    if(classic)await ctx.addInitScript(()=>localStorage.setItem('cabLayout','classic'));
    const p=await ctx.newPage();
    if(!block)p.on('pageerror',e=>errors.push(path+' '+e.message));
    let hits=0;
    await p.route('**/*',r=>{
      const u=r.request().url();
      if(block&&u.includes(block.file)&&++hits<=block.times){if(block.hang)stalled.push(r);else r.abort();return;}
      return u.startsWith(base+'/')||u.includes('/npm/three@')?r.continue():r.abort();
    });
    await p.goto(base+path,{waitUntil:'domcontentloaded'});
    return p;
  };
  const layouts=async()=>{
    const old=await open('/hualien/',{classic:true});
    await old.evaluate(drive);
    assert.ok(await old.evaluate(()=>LAYOUT==='classic'&&!document.body.classList.contains('imm')),'a saved classic choice is kept');
    await old.context().close();
    const p=await open('/hualien/');
    assert.equal(await p.evaluate(()=>LAYOUT),'immersive');
    await p.evaluate(drive);
    const state=()=>p.evaluate(()=>[LAYOUT,document.body.classList.contains('imm'),S.phase,S.notch]);
    assert.deepEqual(await state(),['immersive',true,'run',-3]);
    await p.keyboard.press('i');
    assert.deepEqual(await state(),['classic',false,'run',-3],'the key switches without touching the run');
    await p.locator('#bView').click();
    assert.deepEqual(await state(),['immersive',true,'run',-3]);
    await p.setViewportSize({width:1000,height:700});
    // 小視窗維持原本版面；媒體查詢在下一次繪製才會通知
    await p.waitForFunction(()=>!document.body.classList.contains('imm'),null,{timeout:5000});
    assert.ok(await p.locator('#bView').isHidden());
    await p.context().close();
  };
  const routes=async()=>{
    for(const [path,size] of [['/hualien/',[1440,790]],['/en/thsr/?train=n700st',[1100,600]],['/ja/enoden/',[1280,720]]]){
      const p=await open(path,{size});
      await p.evaluate(drive);
      const r=await p.evaluate(inspect);
      if(shots)await p.screenshot({path:shots+'/layout-'+path.replace(/\W+/g,'')+'.jpg',quality:85});
      console.log(path,size.join('x'),r);
      assert.deepEqual(r,{bad:[],imm:true,full:true});
      await p.context().close();
    }
  };
  const guard=async()=>{
    const view=p=>p.evaluate(()=>({loading:!document.getElementById('loading').hidden,button:!document.getElementById('ldFail').hidden}));
    let p=await open('/hualien/',{block:{file:'js/service.js',times:1}});
    await p.waitForFunction(()=>window.cabBooted,null,{timeout:15000});
    assert.deepEqual(await view(p),{loading:false,button:false},'one failed request recovers by itself');
    await p.context().close();
    p=await open('/hualien/',{block:{file:'js/service.js',times:99}});
    await p.locator('#ldFail button').waitFor({timeout:15000});
    assert.deepEqual(await view(p),{loading:true,button:true});
    await p.context().close();
  };
  const model=async()=>{
    const p=await open('/hualien/',{block:{file:'js/commuter.js',times:99,hang:true}});
    await p.evaluate(()=>{startGame(false,{mode:'regular'});});
    await p.waitForFunction(()=>!loadingCab,null,{timeout:26000});
    assert.ok(await p.evaluate(()=>document.getElementById('loading').hidden&&!document.getElementById('cabError').hidden));
    for(const r of stalled)await r.abort().catch(()=>{});
    await p.context().close();
  };
  try{
    await Promise.all([layouts(),routes(),guard(),model()]);
    assert.deepEqual(errors,[]);
    console.log('layout and loading checks passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
