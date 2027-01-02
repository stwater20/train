// node tools/test_play_boot.cjs · requires Playwright, Chrome and Playwright WebKit.
// Set ENGINE=chromium or ENGINE=webkit to run one engine. No game server needed.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createServer}=require('node:http');
const {join,extname}=require('node:path');
const {chromium,webkit}=require('playwright');

const base='/live/play/',link=base+'?source=qr&room=demo#station=6050';
const css=base+'style.css',mission=base+'mission.mjs',net='/live/net.json';
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.json':'application/json'};

// Use real HTTP so a connection can stall either before the headers or halfway
// through response.json(). Each case has its own origin, sockets and browser data.
async function check(browser,label,target,fault,manual=false){
  let blocked=true;
  const requests=[],visits=[];
  const server=createServer((req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1');
    const path=url.pathname;
    res.setHeader('Cache-Control','no-store');
    if(path===base)visits.push(url.searchParams);
    if(path===target){
      requests.push(Date.now());
      if(blocked&&(manual||target===css||requests.length===1)){
        if(fault==='error')return res.writeHead(503).end();
        if(fault==='stale')return res.writeHead(200,{'Content-Type':'text/javascript'}).end('export const old=1;');
        if(fault==='body'){
          res.writeHead(200,{'Content-Type':'application/json'});
          // Flush enough bytes for browsers which buffer small response chunks.
          res.write('{"st":'+' '.repeat(4096));
        }
        return; // Leave the response open until the client times out.
      }
    }
    // The 3D view and multiplayer are separate from booting the station menu.
    if(path===base+'first-person.mjs')return;
    const file=path===base?base+'index.html':path;
    if(file!==net&&!/^\/live\/play\/[\w-]+\.(?:html|css|mjs)$/.test(file))
      return res.writeHead(404).end();
    try{
      const data=readFileSync(join(__dirname,'..',file));
      res.writeHead(200,{'Content-Type':types[extname(file)]}).end(data);
    }catch{res.writeHead(404).end();}
  });
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    deviceScaleFactor:2,locale:'zh-TW',serviceWorkers:'block'});
  try{
    await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
    const origin='http://127.0.0.1:'+server.address().port;
    await page.routeWebSocket('**/*',()=>{});
    page.setDefaultTimeout(20000);
    await page.goto(origin+link,{waitUntil:'commit'});
    const retry=page.locator('#bootRetry');
    const attempts=fault==='watchdog'?1:2;
    if(manual){
      await retry.waitFor({state:'visible'});
      await retry.tap({trial:true});
      assert.equal(requests.length,attempts,'attempts before manual retry');
      assert.equal(new URL(page.url()).hash,'#station=6050');
      if(target===net)assert.ok(Date.now()-requests[1]>=8000,'second network request interrupted early');
      if(fault==='watchdog')assert.ok(Date.now()-requests[0]>=10500,'watchdog interrupted a slow module early');
      blocked=false;
      await retry.tap();
    }
    await page.locator('#modelEntry').waitFor({state:'attached'});
    await page.locator('#preparing').waitFor({state:'hidden'});
    assert.equal(await retry.isVisible(),false);
    assert.equal(page.url(),origin+link,'preserve link and clear temporary retry parameter');
    assert.equal(requests.length,attempts+Number(manual),'unexpected retry count');
    if(target===mission&&fault!=='watchdog'){
      assert.equal(visits.length,2+Number(manual),'one automatic page reload');
      assert.ok(visits[1].has('playRetry'));
    }
    if(target===net){
      const elapsed=requests[1]-requests[0];
      assert.equal(visits.length,1+Number(manual),'retry network data without reloading the page');
      assert.ok(elapsed>=4500&&elapsed<8000,'first network timeout took '+elapsed+'ms');
    }
    console.log('PASS',browser.browserType().name(),label);
  }catch(error){
    console.error(label,page.url(),{requests,visits});
    throw error;
  }finally{
    server.close();
    server.closeAllConnections();
    await page.close();
  }
}

async function run(engine){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    await check(browser,'missing stylesheet',css,'error');
    await check(browser,'one missing import',mission,'error');
    await check(browser,'old dependency missing an export',mission,'stale');
    await check(browser,'persistent import failure and tap to retry',mission,'error',true);
    await check(browser,'stalled network headers',net,'headers');
    await check(browser,'stalled JSON body',net,'body');
    await check(browser,'stalled JSON twice and tap to retry',net,'body',true);
    await check(browser,'stalled import watchdog and tap to retry',mission,'watchdog',true);
  }finally{await browser.close();}
}

(async()=>{
  const engines=[chromium,webkit].filter(e=>!process.env.ENGINE||e.name()===process.env.ENGINE);
  assert.ok(engines.length,'set ENGINE to chromium or webkit');
  for(const engine of engines)await run(engine);
})().catch(error=>{console.error(error);process.exitCode=1;});
