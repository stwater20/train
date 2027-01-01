// node tools/test_play_mobile.cjs [port] [screenshot directory]
// Run against a fresh local tools/play_local.mjs instance. Requires Playwright,
// Chrome and the Playwright WebKit build. Never create players on the public site.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const origin='http://127.0.0.1:'+Number(process.argv[2]||8787);
const out=process.argv[3];
if(out)mkdirSync(out,{recursive:true});

async function test(engine){
  const chrome=engine===chromium, name=chrome?'chrome':'webkit';
  const browser=await engine.launch(chrome?{channel:'chrome',args:['--enable-unsafe-swiftshader']}:{});
  const errors=[];
  async function open(){
    const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,
      isMobile:true,hasTouch:true,locale:'zh-TW',colorScheme:'dark'});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{
      const text=m.text();
      if(/Train view unavailable|Shader Error|GL_INVALID/.test(text)&&!text.includes('WebGL restore timeout'))errors.push(text);
    });
    p.setDefaultTimeout(20000);
    await p.goto(origin+'/live/play/');
    await p.tap('#partyLink');
    await p.tap('#practice');
    await p.waitForFunction(()=>document.querySelector('#eye').width>300&&!document.querySelector('#drive').disabled);
    return p;
  }
  async function check(p,label){
    await p.waitForTimeout(350);
    const result=await p.evaluate(()=>{
      const eye=document.getElementById('eye'), r=eye.getBoundingClientRect();
      const buttons=[...document.querySelectorAll('#cameraBar button,#ticket,#stick,#steps button,#work button,#dock button,#emergency,#toolsButton')]
        .filter(el=>el.getClientRects().length);
      const issues=[];
      for(const id of ['toolsButton','ticket','quickPlay','routeToggle']){
        if(!buttons.includes(document.getElementById(id)))issues.push([id,'missing']);
      }
      for(const el of buttons){
        const a=el.getBoundingClientRect(), id=el.id||el.dataset.view;
        if(a.left<-.5||a.top<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5||a.width<39||a.height<39)
          issues.push([id,'bounds',a.toJSON()]);
        if(!el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))issues.push([id,'covered']);
        for(const other of buttons.slice(buttons.indexOf(el)+1)){
          const b=other.getBoundingClientRect();
          if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
            issues.push([id,'overlap',other.id||other.dataset.view]);
        }
      }
      return {issues,viewport:[innerWidth,innerHeight],eye:[r.width,r.height],gl:[eye.width,eye.height]};
    });
    if(out)await p.screenshot({path:join(out,name+'-'+label+'.png'),scale:'css'});
    console.log(name,label,JSON.stringify(result));
    assert.deepEqual(result.eye,result.viewport);
    assert.ok(result.gl.every((n,i)=>n>=result.viewport[i]-1));
    if(result.issues.length)errors.push([label,...result.issues]);
  }
  async function until(p,selector,word){
    await p.waitForFunction(([s,w])=>document.querySelector(s)?.textContent.includes(w),[selector,word]);
  }
  async function go(p,condition){
    // Hold at the upper edge of the stick, then release on the target.
    let touch;
    if(chrome){
      touch=await p.context().newCDPSession(p);
      const r=await p.locator('#stick').boundingBox();
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height*.1}]});
    }else{
      await p.keyboard.down('Shift');await p.keyboard.down('w');
    }
    try{await p.waitForFunction(condition);}
    finally{
      if(touch){await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();}
      else {await p.keyboard.up('w');await p.keyboard.up('Shift');}
    }
  }
  try{
    const a=await open();
    for(const [width,height] of [[320,568],[360,640],[430,932],[568,320],[667,375],[844,390],[932,430],[390,844]]){
      await a.setViewportSize({width,height});
      await check(a,width);
    }
    await a.tap('#sitHere');
    await until(a,'[data-view=walk]','起身');
    await check(a,'window');
    await a.setViewportSize({width:320,height:568});
    await check(a,'seated-small');
    await a.tap('[data-view=map]');await a.tap('[data-view=walk]');
    await until(a,'[data-view=walk]','起身');
    await a.setViewportSize({width:390,height:844});
    await a.tap('[data-view=walk]');
    await a.tap('[data-view=cab]');await check(a,'cab');
    await a.tap('[data-view=map]');await a.locator('#atlas').waitFor();
    await a.tap('[data-view=walk]');
    await a.tap('#toolsButton');await a.tap('#closeTools');
    await a.tap('#ticket');await a.tap('#closeBrief');
    const restored=await a.evaluate(async()=>{
      const eye=document.getElementById('eye');
      const gl=eye.getContext('webgl2')||eye.getContext('webgl');
      const ext=gl?.getExtension('WEBGL_lose_context');
      if(!ext)return 'unavailable';
      return new Promise(resolve=>{
        const timer=setTimeout(()=>resolve('timeout'),8000);
        eye.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),260),{once:true});
        eye.addEventListener('webglcontextrestored',()=>{clearTimeout(timer);resolve('restored');},{once:true});
        ext.loseContext();
      });
    });
    console.log(name,'WebGL',restored);
    assert.notEqual(restored,'timeout');
    if(chrome)assert.equal(restored,'restored');
    await check(a,'restored');
    const b=await open();
    await until(a,'#online','2 人');
    await a.tap('#quickPlay');
    await a.locator('body.inTrip').waitFor();
    await until(b,'#quickPlay','班可上車');
    await b.tap('#quickPlay');await b.tap('#fleet .join');
    await b.locator('body.inTrip').waitFor();
    await until(a,'#role','2 人');
    await a.locator('#formation b:nth-child(2).occupied').waitFor();
    await check(b,'guest');
    await go(b,()=>!document.querySelector('#shove').hidden);
    await a.tap('#moreActions');
    await a.locator('#shove').waitFor();
    await a.setViewportSize({width:360,height:640});
    await check(a,'close');
    await a.setViewportSize({width:390,height:844});
    const response=await a.request.get(origin+'/status');
    assert.deepEqual(await response.json(),{online:2,available:1,full:false});
    await a.tap('#mainAction');await until(a,'#mainAction','送到');
    await a.tap('#moreActions');await a.tap('#turn');
    await go(a,()=>document.querySelector('#coachNo').textContent==='3 車');
    await b.locator('#formation b:nth-child(3).occupied').waitFor();
    await check(a,'rear');
    await go(a,()=>/3 車 [23]C 座.*(前方\s0\.|旁邊|身後)/.test(document.querySelector('#objective').textContent));
    await a.tap('#mainAction');
    await until(a,'#points','100');await until(b,'#points','100');
    await check(a,'delivered');
    await until(a,'#mainAction','轉向');
    await a.tap('#mainAction');await until(a,'#objective','前方');
    await b.tap('#moreActions');await b.tap('#turn');
    await go(b,()=>document.querySelector('#coachNo').textContent==='1 車');
    await a.locator('#formation b:nth-child(1).occupied').waitFor();
    await check(b,'front');
    await b.setViewportSize({width:844,height:390});
    await check(b,'front-landscape');
    if(chrome){
      // No automatic restoration this time. The fallback must keep the
      // current socket and passengers while replacing the damaged canvas.
      const who=await a.locator('#who').textContent();
      await a.evaluate(()=>{
        const eye=document.getElementById('eye');
        const gl=eye.getContext('webgl2')||eye.getContext('webgl');
        gl.getExtension('WEBGL_lose_context').loseContext();
      });
      await until(a,'#quickPlay','重試');
      await a.tap('#quickPlay');
      await a.locator('body.fp.inTrip').waitFor();
      await a.locator('#formation b:nth-child(1).occupied').waitFor();
      assert.equal(await a.locator('#who').textContent(),who);
      await until(b,'#role','2 人');
      await check(a,'retry');
    }
    await b.tap('#routeToggle');await b.tap('#leave');
    await b.locator('body:not(.inTrip)').waitFor();
    await until(a,'#role','1 人');
    await a.tap('#routeToggle');await a.tap('#leave');
    await a.locator('body:not(.inTrip)').waitFor();
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    if(process.env.ENGINE && process.env.ENGINE!==engine.name())continue;
    await test(engine);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
