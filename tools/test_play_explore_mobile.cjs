// Run against a fresh local tools/play_local.mjs, never a public server.
// ENGINE=webkit node tools/test_play_explore_mobile.cjs 8799 [screenshots]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const url='http://127.0.0.1:'+Number(process.argv[2]||8799)+'/live/play/';
const folder=process.argv[3],ios=process.env.ENGINE==='webkit';
const errors=[],layout=[];
if(folder)mkdirSync(folder,{recursive:true});
async function player(browser){
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW'});
  p.setDefaultTimeout(24000);
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(/Shader Error|GL_INVALID|Train view unavailable/.test(m.text()))errors.push(m.text());});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const message=JSON.parse(payload);
    if(message.type==='error')errors.push(message.message);
  }));
  await p.goto(url);
  await p.waitForSelector('#startTrip:enabled');
  await p.waitForFunction(()=>document.getElementById('eye').width>310);
  return p;
}
const until=(p,selector,word,timeout=15000)=>p.waitForFunction(([s,w])=>document.querySelector(s).innerText.includes(w),[selector,word],{timeout});
async function shot(p,file,check=false){
  await p.waitForTimeout(350);
  if(folder)await p.screenshot({path:join(folder,file+'.png'),scale:'css'});
  if(check){
    const issues=await p.evaluate(()=>{
      const buttons=[...document.querySelectorAll('#tour button,#dock button,#cameraBar button,#steps button,#stick,#toolsButton')]
        .filter(b=>b.getClientRects().length);
      const problems=[],eye=document.querySelector('#eye:not([hidden])')||document.getElementById('atlas'),rect=eye.getBoundingClientRect();
      if(rect.width!==innerWidth||rect.height!==innerHeight||eye.width<innerWidth-1||eye.height<innerHeight-1)
        problems.push(['viewport',rect.width,rect.height,eye.width,eye.height]);
      const name=b=>b.id||b.dataset.view||b.dataset.stop;
      for(const [i,b] of buttons.entries()){
        const a=b.getBoundingClientRect();
        if(a.left<-.5||a.top<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5||a.width<39||a.height<39)
          problems.push(['bounds',name(b),a.toJSON()]);
        if(!b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))problems.push(['covered',name(b)]);
        for(const other of buttons.slice(i+1)){
          const v=other.getBoundingClientRect();
          if(Math.min(a.right,v.right)-Math.max(a.left,v.left)>1&&Math.min(a.bottom,v.bottom)-Math.max(a.top,v.top)>1)
            problems.push(['overlap',name(b),name(other)]);
        }
      }
      return problems;
    });
    if(issues.length){layout.push([file,issues]);console.error(file,JSON.stringify(issues));}
  }
  console.log(file);
}
async function sizes(p,stage){
  for(const [width,height] of [[320,568],[360,640],[430,932],[568,320],[844,390],[1280,820],[390,844]]){
    await p.setViewportSize({width,height});await shot(p,stage+'-'+width,true);
  }
}
async function visit(p,key,action){
  await p.tap('#stationGuide');await p.tap('[data-place='+key+']');
  await p.locator('#cancelWalk').waitFor({state:'hidden',timeout:55000});
  if(action)await until(p,'#nearby',action);
  await shot(p,key,true);
}
async function drag(p){
  const c=await p.context().newCDPSession(p),r=await p.locator('#stick').boundingBox();
  try{
    const touch=(type,points)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    const pad={x:r.x+r.width/2,y:r.y+r.height*.12};
    await touch('touchStart',[pad]);await p.waitForTimeout(480);await touch('touchEnd',[]);
    await touch('touchStart',[{x:200,y:300}]);
    await touch('touchMove',[{x:260,y:305}]);await touch('touchEnd',[]);
  }finally{await c.detach();}
}
(async()=>{
  const browser=await (ios?webkit:chromium).launch(ios?{}:{channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const a=await player(browser);
  try{
    await sizes(a,'home');
    await a.tap('[data-stop="6050"]');await until(a,'#startLabel','關山');await shot(a,'guanshan');
    await a.tap('[data-stop="6070"]');await a.tap('#startTrip');await until(a,'#stopName','池上');
    await sizes(a,'platform');
    if(!ios)await drag(a);
    await a.tap('#tourSky');await a.tap('[data-light=sunset]');await shot(a,'sunset');
    await a.tap('#tourSky');await a.tap('[data-weather=rain]');await shot(a,'rain');
    await a.tap('#tourSky');await a.tap('[data-weather=clear]');
    await a.tap('#tourSky');await a.tap('[data-light=night]');await shot(a,'night');
    await a.tap('#tourSky');await a.tap('[data-light=day]');
    await visit(a,'stamp','紀念章');await a.tap('#nearby');await shot(a,'stamp-book');
    await a.tap('#takePhoto');await until(a,'#notice','已存入');
    await a.tap('#tripBook');await a.tap('#journalAlbum');await a.waitForSelector('.jGrid img');await shot(a,'album');
    await a.tap('#journalWardrobe');await a.tap('[data-field=outfit][data-value="2"]');await shot(a,'outfit');
    await a.tap('#journalSave');await a.waitForSelector('#journal',{state:'hidden'});
    if(!ios){
      await visit(a,'shop','便當');await a.tap('#nearby');await shot(a,'bento');await a.tap('#closeTour');
      await visit(a,'hall','候車');await a.tap('#nearby');await until(a,'#nearby','起身');await a.tap('#nearby');
      await visit(a,'passage','走去');await visit(a,'vista','望遠鏡');
      await a.tap('#nearby');await shot(a,'view');await a.tap('#nearby');
    }
    const b=await player(browser);
    await b.tap('#startTrip');await until(a,'#stopCount','2 人');
    await b.tap('#salute');await until(a,'#notice','👋');
    await a.tap('#goTrain');await a.waitForSelector('#inviteRide');await until(b,'#goTrain','一起上車');
    await b.tap('#goTrain');await until(a,'#dockInfo','2 人');await until(b,'#quickPlay','等車主');
    await sizes(a,'coach');
    await a.tap('#quickPlay');await until(a,'#dockInfo','km/h');
    await a.tap('#sitHere');await until(a,'[data-view=walk]','起身');
    await sizes(a,'seat');
    await b.tap('[data-view=cab]');await until(b,'#role','司機');await shot(b,'cab',true);
    await b.tap('[data-view=map]');await shot(b,'map',true);await b.tap('[data-view=walk]');
    await a.tap('#takePhoto');await until(a,'#notice','已存入');
    await until(a,'#quickPlay','下車逛逛',65000);
    await shot(a,'arrival',true);
    await a.tap('#quickPlay');await b.tap('#quickPlay');
    await until(a,'#stopName','關山');await until(b,'#stopCount','2 人');
    await shot(a,'destination',true);
    await a.tap('#tripBook');await a.waitForSelector('.jStub');await shot(a,'tickets');
    const data=await a.evaluate(()=>JSON.parse(localStorage.getItem('rail-journey-v1')));
    assert.equal(data.look.outfit,2);
    assert.ok(data.stamps['6070']);
    assert.equal(data.tickets[0].to,'6050');
    if(!ios)for(const place of ['hall','shop','passage','vista'])assert.ok(data.visits['6070/'+place],place);
    await a.tap('#journalClose');await a.tap('#tripMenu');await a.tap('#tripHome');
    await a.waitForSelector('#startTrip');await a.tap('#partyLink');await a.tap('#toTour');
    await a.waitForSelector('#startTrip');
    assert.deepEqual(errors,[]);assert.deepEqual(layout,[]);
    console.log('PASS',ios?'WebKit':'Chrome');
  }catch(err){
    console.error({errors,layout});
    for(const p of browser.contexts().flatMap(c=>c.pages()))console.error((await p.locator('body').innerText()).slice(0,460));
    await shot(a,'failed');throw err;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
