// node --test tools/test_play_yard.mjs
// YARD_BROWSER=chromium YARD_SHOTS=/tmp node --test tools/test_play_yard.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {newYard,restoreYard,yardAction,stepYard,yardPose,yardComplete} from '../live/play/model-yard.mjs';
const run=(y,a)=>{
  assert.equal(yardAction(y,a),'');stepYard(y,60);
  assert.ok(!y.speed&&!y.direction);
  assert.ok(restoreYard(y));
};
const plans=['right left points right cut left','points right left points right cut left','right cut left points right cut left'];
for(const [job,plan] of plans.entries())test('switch list '+(job+1)+' survives saving between movements',()=>{
  let y=newYard(job);
  for(const a of plan.split(' ')){
    assert.equal(yardComplete(y),false);
    run(y,a);y=restoreYard(JSON.parse(JSON.stringify(y)));
  }
  assert.ok(yardComplete(y));
});
test('arrival is at coupling speed and a cut leaves its wagon parked for later pickup',()=>{
  const y=newYard();
  yardAction(y,'right');
  let speed=0,max=0;
  for(let i=0;i<2000&&y.direction;i++){
    speed=y.speed;stepYard(y,.01);max=Math.max(max,speed);
  }
  assert.ok(speed>0&&speed<40&&max>100);
  assert.equal(y.n,2);
  const parked=structuredClone(y.cars[1]);
  run(y,'cut');run(y,'left');
  assert.deepEqual(y.cars[1],parked);
  run(y,'right');assert.equal(y.n,2);
  assert.equal(y.cars[1].s,parked.s);
});
test('points stay locked under the last vehicle and a detached wagon in the throat',()=>{
  const y=newYard(2);
  yardAction(y,'right');stepYard(y,1);
  assert.match(yardAction(y,'cut'),/停穩/);
  assert.match(yardAction(y,'points'),/停穩/);
  run(y,'stop');
  assert.ok(y.cars[0].s<0&&y.cars[2].s>0);
  assert.match(yardAction(y,'points'),/退出/);
  run(y,'cut');run(y,'left');
  assert.match(yardAction(y,'points'),/車廂/);
  run(y,'right');assert.equal(y.n,3);
  run(y,'left');run(y,'points');
  assert.ok(y.cars.every(c=>c.lane===1));
});
test('low speed, braking, shunting boundaries and safe recovery at rest',()=>{
  const y=newYard();
  run(y,'slow');yardAction(y,'right');stepYard(y,2);
  assert.equal(y.speed,28);
  assert.match(yardAction(y,'left'),/煞停/);
  const saved=restoreYard(y);
  assert.equal(saved.speed,0);assert.equal(saved.direction,0);
  run(y,'stop');run(y,'left');run(y,'left');
  assert.equal(y.cars[0].s,-520);
  assert.equal(yardPose(105,1).z>0,true);
  const {x,z,yaw}=yardPose(310*Math.PI/3,1);
  assert.ok(Math.abs(x-310)<1e-6&&Math.abs(z-83.064)<.01&&!yaw);
});
test('storage rejects overlaps, impossible coupler gaps and invalid lanes',()=>{
  for(const corrupt of [y=>y.cars[0].s=NaN,y=>y.cars[1].id='rice',y=>y.cars[1].s++,
    y=>y.cars[2].lane=1,y=>y.n=0,y=>y.job=15,y=>y.cars[0].s=-2000]){
    const y=newYard(2);corrupt(y);assert.equal(restoreYard(y),null);
  }
});

if(process.env.YARD_BROWSER)test('phone viewport controls and GL rendering',{timeout:120000},async t=>{
  const {createRequire}=await import('node:module'),{createServer}=await import('node:http');
  const {readFile}=await import('node:fs/promises');
  const name=process.env.YARD_BROWSER,dir=process.env.YARD_SHOTS;
  const browser=await createRequire(import.meta.url)('playwright')[name].launch(
    name==='chromium'?{channel:'chrome',args:['--enable-unsafe-swiftshader']}:{});
  t.after(()=>browser.close());
  const server=createServer(async(req,res)=>{
    const path=req.url.slice(1).split('?')[0];
    if(['style.css','model-table.css','model-yard.css','model-yard.mjs','vendor/three-0.160.0.module.min.js'].includes(path)){
      res.setHeader('Content-Type',path.endsWith('.css')?'text/css':'text/javascript');
      res.end(await readFile(new URL('../live/play/'+path,import.meta.url)));return;
    }
    res.setHeader('Content-Type','text/html;charset=utf-8');
    res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
      <script type="importmap">{"imports":{"three":"./vendor/three-0.160.0.module.min.js"}}</script>
      <link rel="stylesheet" href="style.css"><link rel="stylesheet" href="model-table.css"><link rel="stylesheet" href="model-yard.css">
      <dialog id="modelTable"><button id="open">重開</button></dialog>
      <script type="module">import {createYard} from './model-yard.mjs';
      const d=document.querySelector('dialog');d.showModal();const yard=createYard(d);
      d.addEventListener('modelreturn',()=>d.dataset.back='1');
      document.querySelector('#open').onclick=yard.open;yard.open();</script>`);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>server.close());
  const errors=[];
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(/WebGL unavailable|Shader Error|GL_INVALID/i.test(msg.text()))errors.push(msg.text());});
  const shot=async key=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));if(dir)await p.screenshot({path:dir+'/yard-'+name+'-'+key+'.png',scale:'css'});};
  await p.goto('http://127.0.0.1:'+server.address().port+'/');
  await p.waitForFunction(()=>document.querySelector('#ydCanvas')?.width>300);
  const check=async()=>{
    for(const k of ['#ydBack','#ydPoints','#ydRight','#ydLeft','#ydStop','#ydCut','#ydSlow']){
      const box=await p.locator(k).boundingBox(),v=p.viewportSize();
      assert.ok(box.width>=44&&box.height>=44&&box.x>=0&&box.y>=0&&box.x+box.width<=v.width+1&&box.y+box.height<=v.height+1,k);
    }
  };
  await check();await shot('start');
  await p.tap('#ydView');await shot('wide');await p.tap('#ydView');
  await p.tap('#ydRight');
  await p.waitForSelector('#ydCut:enabled',{timeout:35000});
  await shot('couple');
  await p.tap('#ydLeft');await p.waitForSelector('#ydPoints.ydNext',{timeout:35000});
  await p.tap('#ydPoints');
  await p.reload();await p.waitForFunction(()=>document.querySelector('#ydCanvas')?.width>300);
  assert.match(await p.locator('#ydPoints').textContent(),/B/);
  await p.tap('#ydJobs');await shot('list');
  await p.tap('#ydList button:nth-child(3)');
  await p.setViewportSize({width:844,height:390});await check();await shot('landscape');
  await p.setViewportSize({width:320,height:568});await check();await shot('compact');
  await p.tap('#ydBack');await p.waitForSelector('#modelTable[data-back="1"]');
  await p.tap('#open');await p.waitForSelector('#modelYard[open]');
  assert.match(await p.locator('#ydOrder').textContent(),/03/);
  assert.deepEqual(errors,[]);
});
