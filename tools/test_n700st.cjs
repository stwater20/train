// node tools/test_n700st.cjs [origin] [screenshot directory]
// Real WebGL renderer; no waiting for a full-length high-speed service.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');

async function test(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const base=process.argv[2]||'http://127.0.0.1:8128',dir=process.argv[3];
  const mobile={width:390,height:844},desktop={width:1366,height:880};
  try{
    const page=await browser.newPage({locale:'zh-TW',viewport:mobile,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url=r.request().url();
      return url.startsWith(base+'/')||url.includes('/npm/three@')?r.continue():r.abort();
    });
    await page.addInitScript(()=>{
      localStorage.setItem('cabTut_thsr','1');
      localStorage.setItem('cabZhushanInvite','1');
    });
    const el=s=>page.locator(s);
    const click=s=>el(s).click();
    const snap=async(name,part)=>{
      if(!dir)return;
      const options={path:join(dir,'N700ST-'+name+'.jpg'),quality:94};
      if(part)await el(part).screenshot(options);else await page.screenshot(options);
    };
    const goto=async url=>{
      await page.goto(base+url,{waitUntil:'domcontentloaded'});
      await el('.landscape canvas').waitFor();
    };
    const pick=async key=>{
      await click('#cabPicks [data-dialog=train]');
      await click('.lobby-choice[data-train="'+key+'"]');
      await el('.landscape[data-train="'+key+'"] canvas').waitFor();
      assert.equal(new URL(page.url()).searchParams.get('train'),key);
    };
    // Ending a run returns to Hualien on the home page. Re-enter THSR
    // through the route shelf and verify that the train was remembered.
    const returnToLine=async()=>{
      await click('#ovTitle');
      await page.waitForURL(base+'/');
      await click('.line-shelf [data-route=thsr]');
      await el('.landscape[data-train=n700st] canvas').waitFor();
    };
    page.setDefaultTimeout(45000);
    await goto('/thsr/');
    assert.equal(await page.evaluate(()=>TRAIN.key),'t700');
    await click('#cabPicks [data-dialog=train]');
    await el('.hsr-choice img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
    await snap('picker');
    await click('.lobby-choice[data-train=n700st]');
    await el('.landscape[data-train=n700st] canvas').waitFor();
    const selection=await page.evaluate(()=>[TRAIN.key,TRAIN.cars,LINE_MAX,TRAIN.est,trainUnlocked(TRAIN),new URL(shareUrl()).searchParams.get('train')]);
    assert.deepEqual(selection,['n700st',12,300,true,true,'n700st']);
    await snap('home-mobile');
    for(const prefix of ['/en','/ja','']){
      await goto(prefix+'/thsr/?train=n700st');
      assert.equal(await el('#cabPicks [data-dialog=train] b').innerText(),'N700ST');
      assert.ok((await el('.landscape img').getAttribute('src')).includes('n700st.webp'));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    }
    await goto('/thsr/?train=unknown');
    assert.equal(await page.evaluate(()=>TRAIN.key),'n700st'); // saved selection
    await page.setViewportSize(desktop);
    await snap('home');
    const alignment=await page.evaluate(()=>{
      const img=document.querySelector('.landscape img'),out=document.createElement('canvas');
      out.width=img.naturalWidth;out.height=img.naturalHeight;
      const g=out.getContext('2d',{willReadFrequently:true}),draw=railArtwork(img,'thsr','n700st');
      draw(g,'night',0);
      const red=(x,y)=>g.getImageData(x,y,1,1).data[0];
      return [[870,506],[888,499],[1095,510],[1119,503]].map(a=>red(...a)-red(1030,508));
    });
    assert.ok(Math.min(...alignment)>50,'N700ST headlight alignment '+alignment);
    await page.evaluate(()=>{sfxOn=false;voiceOn=false;});
    await click('#ovGo');
    await page.waitForFunction(()=>S.phase==='run'&&R3?.cam.getObjectByName('N700ST-cab')?.visible);
    const cab=await page.evaluate(()=>{
      const desk=R3.cam.getObjectByName('N700ST-cab');
      const handles=desk.children.filter(m=>m.isGroup&&m.position.z===-1.2);
      const rot=()=>handles.map(m=>m.rotation.x);
      Object.assign(S,{pos:272125,notch:-6,eff:-6,curF:-.55,v:75,next:10,t:STATIONS[9].dep+120,paused:true});
      render(1);
      const braking=rot();
      Object.assign(S,{notch:4,eff:4,curF:.12,depOK:true});
      toastEl.setAttribute('data-off','');
      render(1);
      return {braking,power:rot(),legacy:R3.cabUI.group.visible};
    });
    assert.ok(cab.braking[0]>cab.power[0]&&cab.braking[1]<cab.power[1]);
    assert.equal(cab.legacy,false);
    await snap('cab','#view');
    await page.setViewportSize(mobile);
    await page.waitForFunction(()=>W<=390);
    await snap('cab-mobile');
    await page.setViewportSize(desktop);
    await page.waitForFunction(()=>W>1000);
    await click('#bRide');await click('[data-seat="0"]');
    await page.evaluate(()=>{S.lookNow=0;toastEl.setAttribute('data-off','');render(.02)});
    assert.deepEqual(await page.evaluate(()=>[R3.carriage.group.name,R3.carriage.straps.length,R3.cam.getObjectByName('N700ST-cab').visible]),['interior-n700st',0,false]);
    await snap('standard','#view');
    await click('#backToCab');
    await page.evaluate(()=>{S.paused=false;togglePause();});
    await returnToLine();
    if(await el('#zhushanInvite[open]').count())await page.keyboard.press('Escape');
    await page.evaluate(()=>{sfxOn=false;voiceOn=false;});
    await click('#ovFilm');
    await page.waitForFunction(()=>S.film&&R3.scene.children.some(g=>g.name==='N700ST-1'&&g.visible));
    // Auto-hide can elapse during shader compilation with software WebGL.
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>S.paused);
    await click('#filmAngle');
    assert.equal(await el('#filmAngle').innerText(),'車外');
    await snap('station');
    await el('#filmStation').selectOption('9');
    await page.evaluate(()=>{Object.assign(S,{pos:272125,v:76,t:S.t+120});scenic.pause();render(.05)});
    const train=await page.evaluate(()=>R3.scene.children.filter(o=>o.visible&&o.name.startsWith('N700ST-')).map(o=>o.userData.center));
    assert.deepEqual(train,[13.5,39.5,64.5,89.5,114.5,139.5,164.5,189.5,214.5,239.5,264.5,290.5]);
    await snap('exterior');
    await page.setViewportSize(mobile);
    // ResizeObserver sets the aspect ratio before the next film frame reframes the train.
    await page.waitForFunction(()=>W<=390&&R3.cam.aspect<1&&R3.cam.zoom>1);
    // A software renderer can take longer than auto-hide on orientation change.
    // Wake the actual controls, then hold the shot just as at the station.
    await page.mouse.click(mobile.width/2,mobile.height/2);
    await click('#filmPause');
    await page.waitForFunction(()=>S.paused);
    await snap('exterior-mobile');
    await click('#filmAngle');
    await page.waitForFunction(()=>!R3.scene.children.some(o=>o.visible&&o.name.startsWith('N700ST-')));
    assert.equal(await page.evaluate(()=>R3.cam.zoom),1);
    await click('#filmExit');
    await page.setViewportSize(desktop);
    await pick('t700');
    await click('#ovFilm');
    await page.waitForFunction(()=>S.film);
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(()=>R3.scene.children.every(o=>!o.visible||!o.name.startsWith('N700ST-'))&&document.getElementById('filmAngle').textContent==='車外');
    assert.match(await el('.film-info b').innerText(),/· 700T$/);
    await page.keyboard.press('Escape');
    await pick('n700st');
    await click('#ovGo');
    await page.waitForFunction(()=>R3.cam.getObjectByName('N700ST-cab')?.visible);
    assert.ok(await page.evaluate(()=>R3.stopBoards.every(b=>b.visible)));
    await page.evaluate(()=>{togglePause();});
    await returnToLine();
    await pick('t700');
    await click('#ovGo');
    await page.waitForFunction(()=>S.phase==='run'&&R3.cabUI.group.visible);
    assert.ok(!await page.evaluate(()=>R3.cam.getObjectByName('N700ST-cab')?.visible));
    assert.equal(await page.evaluate(()=>TRAIN.key),'t700');
    assert.deepEqual(errors,[]);
    console.log('N700ST selection, shared URLs, lighting, dual controls, standard class, film, 700T switch and three languages OK');
  }finally{await browser.close()}
}
test().catch(err=>{console.error(err);process.exitCode=1});
