// node tools/test_route_art.cjs [local origin] [output folder or -] [route keys...]
// One station approach, one passenger window and one film shot per default run.
'use strict';
const {chromium}=require('playwright');
const {mkdirSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const [base='http://127.0.0.1:8128',folder,...selection]=process.argv.slice(2);
const origin=new URL(base).origin;
const save=folder&&folder!=='-';
if(save)mkdirSync(folder,{recursive:true});

async function catalogue(context){
  const page=await context.newPage();
  try{
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    const routes=await page.evaluate(()=>[
      ...ROUTE_KEYS.map(k=>[k,k+'/']),
      ...ISLAND_DATA.map(t=>[t.id,t.base+'/?trip='+t.id])
    ]);
    await page.goto(origin+'/metro/drive/?line=br',{waitUntil:'domcontentloaded'});
    const metro=await page.evaluate(()=>Object.keys(METRO.lines).map(k=>['m-'+k,'metro/drive/?line='+k]));
    return routes.concat(metro);
  }finally{await page.close()}
}

async function views(){
  frame=()=>{};sfxOn=voiceOn=false;
  await engineReady;
  await startGame(false,{mode:'regular'});
  if(!R3)throw Error($('cabError').textContent);
  resize();
  const pts=TOUR_POI[ROUTE.key]||[],trip=ROUTE.journey;
  const at=trip?.shot?.[0]||pts.find(p=>p[0]>80)?.[0]||Math.min(STATIONS[1].pos*.54,440);
  const canvas=R3.renderer.domElement,thumb=document.createElement('canvas');
  function shoot(s){
    Object.assign(S,{pos:s,sig:signalAhead(s,null),next:STATIONS.findIndex(st=>st.pos>s),
      t:20,v:8,doors:false,lead:null,notch:0,eff:0});
    render(.033);
    if(!R3.cam.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid camera');
    if(!$('loading').hidden||R3.renderer.getContext().getError())throw Error('First frame failed');
    // Read immediately. The WebGL canvas can be cleared at the next paint.
    thumb.width=580;thumb.height=Math.round(580*canvas.height/canvas.width);
    const ctx=thumb.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(canvas,0,0,thumb.width,thumb.height);
    const pixels=ctx.getImageData(0,0,thumb.width,thumb.height).data;
    let lo=255,hi=0;
    for(let j=1;j<pixels.length;j+=124){lo=Math.min(lo,pixels[j]);hi=Math.max(hi,pixels[j])}
    if(hi-lo<9)throw Error('Blank frame at '+s);
    return thumb.toDataURL('image/webp',.9);
  }
  const cab=shoot(Math.max(12,STATIONS[1].pos-155));
  await startTour(true);
  tourLook(trip?.shot?.[1]==='R'?1:-1);
  resize();
  const pax=shoot(at);
  if(!S.passenger||!R3.carriage.group.visible)throw Error('Missing carriage');
  await startTour(false,true);
  S.paused=true;resize();
  const first=pts.find(p=>p[4]?.lens&&p[0]>115);
  const sel=$(first?'filmSite':'filmShot');
  sel.value=first?Array.from(sel.options).find(o=>o.text===first[2]).value:'4';
  sel.dispatchEvent(new Event('change'));
  if(first&&($('filmShot').value!=='6'||Math.abs(S.pos-first[4].at)>.05))throw Error('Camera did not seek to '+first[2]);
  const film=shoot(first?.[4].at??at);
  if(!S.film)throw Error('Missing film view');
  if(ROUTE.metro&&R3.stopBoards.some((board,i)=>Math.abs(STATIONS[i].pos-S.pos)<24&&board.visible))
    throw Error('Stop board in front of camera');
  scenic.end();
  if(R3.stopBoards.some(board=>!board.visible))throw Error('Stop board missing on return');
  return {cab,pax,film};
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
  try{
    const context=await browser.newContext({viewport:{width:920,height:736},locale:'zh-TW',serviceWorkers:'block'});
    await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    const all=await catalogue(context);
    for(const name of selection)if(!all.some(([key])=>key===name))throw Error('Unknown route '+name);
    let count=0;
    for(const [tag,path] of all){
      if(selection.length&&!selection.includes(tag))continue;
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{
        if(/THREE\.WebGLProgram|GL_INVALID|Route artwork unavailable|Shader Error/.test(m.text()))errors.push(m.text().slice(0,200));
      });
      page.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)errors.push(r.url())});
      try{
        await page.goto(origin+'/'+path,{waitUntil:'domcontentloaded'});
        const result=await page.evaluate(views);
        if(errors.length)throw Error(errors.join(' / '));
        if(save)for(const [key,data] of Object.entries(result)){
          writeFileSync(join(folder,key+'-'+tag+'.webp'),Buffer.from(data.split(',')[1],'base64'));
        }
        count++;
        console.log(tag,'OK');
      }catch(e){console.error(tag,e.message);process.exitCode=1}
      finally{await page.close()}
    }
    console.log(count,'runs,',count*3,'frames checked');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
