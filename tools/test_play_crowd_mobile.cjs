// Fresh local server only. Two isolated phone sessions and real taps.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const port=Number(process.argv[2]||8799),dir=process.argv[3],ios=process.env.ENGINE==='webkit';
if(dir)mkdirSync(dir,{recursive:true});
const issues=[],messages=new Map(),sent=new Map();
async function player(browser){
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW'});
  p.setDefaultTimeout(15000);
  const log=[],out=[];
  messages.set(p,log);sent.set(p,out);
  p.on('pageerror',e=>issues.push(e.message));
  p.on('response',r=>{if(r.status()>=400)issues.push(r.url());});
  p.on('console',m=>{if(/Shader Error|GL_INVALID|Train view unavailable|Audio unavailable/.test(m.text()))issues.push(m.text());});
  p.on('websocket',ws=>{
    ws.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);log.push(m);
      if(m.type==='error')issues.push(m.message);
    });
    ws.on('framesent',({payload})=>out.push(JSON.parse(payload)));
  });
  await p.goto('http://127.0.0.1:'+port+'/live/play/');
  await p.tap('#startTrip:enabled');await p.waitForSelector('#stationGuide');
  return p;
}
async function shot(p,name){
  await p.waitForTimeout(370);
  if(dir)await p.screenshot({path:dir+'/'+name+'.png',scale:'css'});
  console.log(name);
}
const until=(p,s,w)=>p.waitForFunction(([s,w])=>document.querySelector(s)?.innerText.includes(w),[s,w]);
async function checkCab(p){
  await p.tap('#hunt');await p.tap('#watchCab');await p.waitForSelector('#quitWatch');
  await p.waitForSelector('#stick',{state:'hidden'});
  await shot(p,'driver');
  await until(p,'#hunt','辨認司機');
  await p.touchscreen.tap(154,477);await p.tap('#guessHuman');
}
(async()=>{
  const {crowdAt}=await import('../live/play/crowd.mjs');
  const browser=await (ios?webkit:chromium).launch(ios?{}:{channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const a=await player(browser);
    await a.tap('#hunt');await until(a,'.detectives','只有你');
    await a.tap('#closeTour');await a.waitForSelector('#goTrain:enabled');
    await shot(a,'station');
    // Project the torso of a nearby walker at the default spawn, using the
    // same shared clock as the server. Never send a fabricated spot packet.
    const tapNPC=async()=>{
      const {x,z}=crowdAt({station:'6070'},Date.now())[0];
      const dx=x+3.2,forward=35.05-z;
      const depth=forward*Math.cos(.23)+dx*Math.sin(.23);
      const focal=422/Math.tan(40*Math.PI/180);
      const u=195+focal*(dx*Math.cos(.23)-forward*Math.sin(.23))/depth;
      await a.touchscreen.tap(u,422+focal*(.50/depth-.035));
      await a.waitForSelector('#copyLook');
    };
    await tapNPC();await shot(a,'inspect');await a.tap('#copyLook');
    await until(a,'#notice','同款');
    assert.equal(sent.get(a).filter(m=>m.type==='dress').length,2);
    await tapNPC();await a.tap('#guessHuman');
    await until(a,'#notice','NPC');await until(a,'#hunt','再等');
    await shot(a,'miss');
    const b=await player(browser);
    await until(a,'#stopCount','2 人');
    await b.tap('#hunt');await until(b,'.detectives','1 位真人');await shot(b,'choices');
    await b.tap('#stroll');await until(b,'#cancelWalk','偽裝');
    await b.waitForTimeout(1700);
    assert.ok(sent.get(b).some(m=>m.type==='move'&&!m.run&&m.forward>.5));
    await b.tap('#cancelWalk');await b.waitForSelector('#hunt');
    await a.tap('#hunt');await a.tap('#boardCab');
    await a.waitForSelector('[data-view=cab][aria-pressed=true]');
    await a.tap('[data-view=walk]');await a.waitForSelector('#stick');
    await until(b,'#goTrain','一起上車');
    await b.tap('#goTrain');await until(a,'#dockInfo','2 人');await until(a,'#hunt','找真人');
    // Wait until the aisle walker has passed the space between both players.
    for(let i=0;i<100;i++){
      const z=crowdAt({train:true},Date.now())[3].z;
      if(z<1.9||z>7.35)break;
      await a.waitForTimeout(100);
    }
    await shot(a,'suspect');
    await a.touchscreen.tap(195,430);await a.tap('#guessHuman');
    await until(a,'#foundCount','1');await until(b,'#notice','認出你');
    assert.equal(messages.get(a).find(m=>m.type==='spotted'&&m.found)?.target,messages.get(b).find(m=>m.type==='hello').id);
    await shot(a,'hit');await shot(b,'seen');
    await checkCab(b);await until(b,'#notice','NPC');await b.tap('#quitWatch');
    await a.tap('#hunt');await a.tap('#driveCab');await a.waitForSelector('[data-view=cab][aria-pressed=true]');
    await a.tap('#quickPlay');await until(b,'#dockInfo','km/h');
    await until(b,'#hunt','找真人');await checkCab(b);
    await until(b,'#foundCount','1');await until(a,'#notice','認出你');
    assert.ok(messages.get(b).some(m=>m.type==='spotted'&&m.target==='cab'&&m.found));
    await shot(b,'found-driver');await b.tap('#quitWatch');await b.waitForSelector('#stick');
    assert.deepEqual(issues,[]);console.log('PASS',ios?'WebKit':'Chrome');
  }catch(e){
    for(const [p,log] of messages){
      console.error((await p.locator('body').innerText()).slice(0,470),log.filter(m=>['error','spotted','seen'].includes(m.type)));
      await shot(p,'failed-'+messages.get(p)[0]?.id);
    }
    console.error(issues);throw e;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
