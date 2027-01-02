// Run against a fresh node tools/play_local.mjs --port 8940.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {setTimeout:delay}=require('node:timers/promises');
const base='http://127.0.0.1:'+Number(process.argv[2]||8940)+'/live/play/#model',dir=process.argv[3];
if(dir)mkdirSync(dir,{recursive:true});
async function run(engine){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  const errors=[];
  async function user(driver){
    const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW'});
    const actor={p};
    p.setDefaultTimeout(11000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
      const msg=JSON.parse(payload);
      if(msg.type==='layout')actor.board=msg.layout;
      if(msg.type==='error')errors.push(msg.message);
    }));
    if(driver)await p.addInitScript(()=>{
      localStorage.setItem('rail-garage-v1',JSON.stringify([
        {paint:2,cars:['electric','coach','coach','container','coach']},['steam','tank']
      ]));
    });
    await p.goto(base);
    await p.waitForSelector('#modelCanvas[aria-busy=false]');
    return actor;
  }
  let p;
  async function shot(name){
    await p.waitForTimeout(180);
    if(dir)await p.screenshot({path:dir+'/'+engine.name()+'-'+name+'.png',scale:'css'});
  }
  async function check(width,height){
    await p.setViewportSize({width,height});
    await shot('depot-'+width);
    const bad=await p.locator('#modelDepotPanel').evaluate(d=>{
      const issues=[];
      for(const el of [d,...d.querySelectorAll('button')]){
        const r=el.getBoundingClientRect();
        if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
           el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2||
           r.width<41||r.height<41||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          issues.push([el.id||el.innerText,r.left,r.top,r.width,r.height,el.scrollWidth,el.scrollHeight]);
      }
      return issues;
    });
    assert.deepEqual(bad,[],'controls '+width+'×'+height+' '+JSON.stringify(bad));
  }
  try{
    const a=await user(true);let b;
    p=a.p;
    const tap=id=>p.tap('#'+id);
    const sync=async n=>{
      for(let i=0;i<160;i++){
        if([a,b].every(actor=>{
          const t=actor.board?.trains[0];
          return t?.consist.length===n&&t.paint===2&&t.private;
        }))return;
        await delay(50);
      }
      throw new Error('Waiting for '+n+' painted cars. '+errors.join(' '));
    };
    await tap('modelGarage');await shot('garage');
    assert.match(await p.innerText('#mgList [data-op=edit]'),/改這列[\s\S]*12 輛/);
    assert.match(await p.innerText('#mgHandoffText'),/01 號.*停在軌道/);
    assert.equal(await p.innerText('#mgLoop'),'加鋪第二環線');
    assert.match(await p.innerText('#mgEdit'),/新增編組/);
    await p.setViewportSize({width:568,height:320});await shot('garage-sideways');
    const original=a.board.revision;
    await tap('mgLoop');await p.waitForSelector('#modelBuild');await shot('loop-preview');
    assert.match(await p.innerText('#modelBuild'),/第二環線/);
    assert.equal(a.board.revision,original);
    await tap('modelUndoPlan');await tap('modelGarage');
    assert.ok(await p.isVisible('#mgLoop'));
    await p.setViewportSize({width:320,height:568});
    // A solo driver can extend the starting train without parking a second one on the loop.
    for(const length of [12,3]){
      await p.tap('#mgList [data-op=edit]');await p.tap('[data-cars="'+length+'"]');
      await tap('modelCouple');
      for(let i=0;i<100&&a.board.consist.length!==length;i++)await delay(50);
      assert.equal(a.board.consist.length,length);
      assert.equal(a.board.trains.length,0);
      await tap('modelGarage');
    }
    b=await user(false);
    await b.p.tap('#modelGarage');await b.p.tap('#mgLoop');await b.p.waitForSelector('#modelBuild');
    await p.locator('#mgOptions button').filter({hasText:/蒸汽機車.*2/}).tap();
    await tap('mgShared');
    await tap('mgLoop');await tap('modelBuild');
    for(let i=0;i<100&&[a,b].some(u=>u.board.tiles[66]!=='EW');i++)await delay(50);
    assert.equal(a.board.tiles[66],'EW');
    assert.equal(b.board.tiles[66],'EW');
    await b.p.waitForSelector('#modelBuild',{state:'hidden'}); // The other player changed the layout.
    await p.waitForSelector('#modelGaragePanel[open]');await shot('return');
    assert.match(await p.innerText('#mgHandoffText'),/第二環線已鋪好/);
    assert.match(await p.innerText('#mgOptions [aria-pressed=true]'),/蒸汽機車.*2/);
    assert.equal(await p.getAttribute('#mgShared','aria-pressed'),'true');
    assert.ok(await b.p.isHidden('#modelGaragePanel'));
    assert.ok(await p.isHidden('#mgLoop'));
    await p.locator('#mgOptions button').filter({hasText:'潮汐號'}).tap();
    assert.match(await p.innerText('#mgOptions [aria-pressed=true]'),/潮汐號.*5/);
    assert.match(await p.innerText('#mgOptions'),/蒸汽機車.*2/);
    await tap('mgEdit');await p.tap('[data-cars="12"]');
    const count=()=>p.locator('#modelFormation button').count();
    assert.equal(await count(),12);
    assert.equal(await p.isDisabled('[data-car=tank]'),true);
    assert.equal(await p.isDisabled('#modelLonger'),true);
    for(const size of [[320,568],[390,844],[568,320],[844,390],[1280,800]])await check(...size);
    await p.setViewportSize({width:320,height:568});
    await tap('modelShorter');
    await p.tap('[data-remove="3"]');
    assert.equal(await count(),10);
    await p.tap('[data-car=tank]');await tap('modelLonger');
    assert.equal(await count(),12);
    await tap('modelCouple');await shot('saved');
    assert.equal(a.board.trains.length,0);
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('rail-garage-v1'))[0]);
    assert.equal(saved.paint,2);assert.equal(saved.cars.length,12);
    assert.deepEqual(saved.cars.slice(-2),['tank','tank']);
    assert.ok(await p.isDisabled('#mgShared'));
    await tap('mgAuto');await sync(12);
    await tap('modelGarage');await shot('on-track');
    assert.ok(await p.isHidden('#mgHandoff'));
    await p.tap('#mgList [data-op=edit]');
    await p.tap('[data-cars="8"]');await tap('modelCouple');await sync(8);
    await tap('modelGarage');await p.tap('#mgList [data-op=store]');
    await b.p.tap('#modelLeave');await tap('modelLeave');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'garage controls, second loop preview/cancel, build and return, 12 cars, livery and live edits on two screens');
  }catch(e){if(p)await shot('failure');throw e;}finally{await browser.close();}
}
(async()=>{for(const engine of [chromium,webkit])await run(engine);})().catch(e=>{console.error(e);process.exitCode=1;});
