// Run against an isolated tools/play_local.mjs. Two independent players,
// public invitation, touch relay, actual countdown, rematch and mode changes.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const url='http://127.0.0.1:'+Number(process.argv[2]||8799)+'/live/play/';
const folder=process.argv[3],isWebkit=process.env.ENGINE==='webkit';
const errors=[];
if(folder)mkdirSync(folder,{recursive:true});
async function create(browser){
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW'});
  p.setDefaultTimeout(12000);
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',msg=>{if(/Shader Error|GL_INVALID|Train view unavailable/.test(msg.text()))errors.push(msg.text());});
  return p;
}
async function shot(p,file){
  await p.waitForTimeout(280);
  if(folder)await p.screenshot({path:join(folder,file+'.png'),scale:'css'});
  console.log(file,await p.evaluate(()=>[...document.querySelectorAll('#objective,#points,#notice,#briefTitle,#totals')].filter(b=>b.getClientRects().length).map(b=>b.innerText).join(' / ')));
}
const until=(p,selector,word)=>p.waitForFunction(([s,w])=>document.querySelector(s).innerText.includes(w),[selector,word]);
const clickable=async(p,selector)=>p.waitForSelector(selector+':not(:disabled)');
async function leave(p){
  if(await p.locator('#brief').isVisible())await p.tap('#leaveRound');
  else {await p.tap('#partyMenu');await p.tap('#leave');}
  await p.waitForSelector('#selectGame');
}
async function go(p,done){
  const c=await p.context().newCDPSession(p),r=await p.locator('#stick').boundingBox();
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height*.08}]});
  try{await p.waitForFunction(done);}
  finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
}
(async()=>{
 const browser=isWebkit?await webkit.launch():await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const a=await create(browser),b=await create(browser);
 try{
  await a.goto(url);await a.tap('#partyLink');await clickable(a,'#playNow');
  for(const [width,height] of [[320,568],[360,640],[430,932],[568,320],[844,390],[1280,820],[390,844]]){
    await a.setViewportSize({width,height});
    await shot(a,'home-'+width);
    assert.ok(await a.locator('#playNow').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
  }
  await a.tap('#gather');await a.waitForSelector('#waitingRoom');
  // Clipboard access can be unavailable on a test browser.
  await a.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async link=>{window.invite=link;}}}));
  await a.tap('#invite');const invite=await a.evaluate(()=>window.invite);
  assert.ok(invite.startsWith(url+'#join=')&&!invite.includes('?'));
  await b.goto(invite);await clickable(b,'#playNow');await b.tap('#invitation');
  await until(a,'#roomRoute','2 / 4');await shot(a,'room');
  await a.tap('#begin');await a.locator('#lobby').waitFor({state:'hidden'});await shot(a,'countdown');
  await a.waitForSelector('#mainAction');await shot(a,'rush');
  await a.tap('#mainAction');await a.waitForSelector('#passHeld');await shot(a,'pass');
  await a.tap('#passHeld');await until(b,'#mainAction','送到');await shot(b,'receive');
  await b.tap('#mainAction');await until(a,'#points','150');await shot(a,'relay');
  await a.tap('#mainAction');await a.waitForSelector('#passHeld');
  await b.tap('#mainAction');await b.waitForSelector('#throwHeld');
  const orders=await Promise.all([a,b].map(async p=>(await p.innerText('#objective')).split('座')[0]));
  assert.notEqual(orders[0],orders[1]);
  if(!isWebkit){
    if((await a.innerText('#objective')).includes('身後'))await a.tap('#mainAction');
    await go(a,()=>document.querySelector('#coachNo').textContent!=='2 車');
    await shot(a,'cross');
  }
  await leave(b);await leave(a);
  for(const mode of ['versus','hide']){
    await a.tap('[data-game='+mode+']');await a.tap('#playNow');
    await a.waitForSelector('#waitingRoom');
    assert.ok(await a.isDisabled('#begin'));
    await b.tap('#openRooms');await b.tap('#roomList button');await clickable(a,'#begin');
    await a.tap('#begin');await a.waitForSelector('#countIn:not([hidden])');
    await a.waitForTimeout(3600);await shot(a,mode);await shot(b,mode+'-guest');
    if(mode==='hide'){
      await b.tap('#mainAction');await until(b,'#mainAction','起身');await shot(b,'crouch');
      await until(a,'#objective','1.9');await shot(a,'hunt');
      if(!isWebkit){
        await go(a,()=>document.querySelector('#objective').innerText.includes('抓得到'));
        await a.tap('#mainAction');await b.waitForSelector('#brief[open]');await shot(a,'result');
        await b.tap('#again');await until(a,'#wait','1 / 2');
        await a.tap('#again');await a.waitForSelector('#countIn:not([hidden])');await until(b,'#quota','你是鬼');await shot(b,'rematch');
      }
    }
    await leave(b);await leave(a);
  }
  await a.tap('[data-game=survival]');await a.tap('#playNow');await a.waitForSelector('#mainAction');
  await until(a,'#objective','快扶穩');await shot(a,'survival');
  await a.tap('#mainAction');await until(a,'#objective','已扶穩');
  await until(a,'#objective','快換車廂');await shot(a,'evacuate');await leave(a);
  await a.tap('[data-game=ride]');await a.tap('#playNow');await a.waitForSelector('body.inTrip');
  await shot(a,'free');await a.tap('[data-view=walk]');await a.waitForSelector('#stick');await shot(a,'aisle');
  await a.tap('#routeToggle');await a.tap('#leave');await a.waitForSelector('#selectGame');
  assert.deepEqual(errors,[]);
 }catch(e){console.error(e,errors);await shot(a,'error-a');await shot(b,'error-b');process.exitCode=1;}
 finally{await browser.close();}
})();
