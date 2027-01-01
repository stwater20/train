// node tools/test_thsr_deck.cjs [origin] [optional screenshots] [train] [locale]
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {join}=require('node:path');
const [base='http://127.0.0.1:8928',dir,stock='t700',lang='zh']=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle='+(process.env.TRAIN_ANGLE||'swiftshader'),'--mute-audio']});
  try{
    const phone={width:390,height:844},desk={width:1280,height:820};
    const p=await b.newPage({viewport:stock==='t700'?phone:desk,hasTouch:true,isMobile:true,serviceWorkers:'block',locale:'zh-TW'});
    p.setDefaultTimeout(25000);
    const errors=[];
    p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    p.on('console',m=>{if(m.type()==='warning'&&/Coach unavailable/.test(m.text()))console.error(m.text());});
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    const el=s=>p.locator(s),tap=s=>el(s).tap();
    async function snap(name){
      if(!dir)return;
      await p.waitForTimeout(730);
      await p.screenshot({path:join(dir,stock+'-'+lang+'-'+name+'.jpg'),quality:89});
    }
    const check=async page=>{
      await el('#railDeck[data-page="'+page+'"]').waitFor({timeout:20000});
      const overflow=await p.evaluate(()=>[...document.querySelectorAll('#railDeck,#railDeck header,.dk-options,.dk-foot,.dk-view')]
        .filter(o=>o.scrollWidth>o.clientWidth+1).map(o=>o.className||o.id));
      assert.deepEqual(overflow,[]);
    };
    async function press(name,page=name){
      await tap('#railDeck [data-action="'+name+'"]');
      if(page)await check(page);
    }
    await p.addInitScript(()=>localStorage.setItem('cabTut_thsr','1'));
    await p.goto(base+(lang==='zh'?'':'/'+lang)+'/thsr/?train='+stock,{waitUntil:'domcontentloaded'});
    await tap('#ovRide');
    await p.waitForFunction(()=>S.phase==='run'&&S.passenger&&R3?.carriage?.group.visible,null,{timeout:65000});
    await el('#loading').waitFor({state:'hidden'});
    await snap('seat');
    if(stock==='t700')assert.ok(await p.evaluate(()=>{
      const card=document.querySelector('.tourcap');
      return !card||card.hidden||card.offsetHeight<.4*document.querySelector('.stage').offsetHeight;
    }),'The station caption must not cover most of the window');
    await tap('#hsrExplore');await check('hall');
    const time=await p.evaluate(()=>S.t);
    await snap('hall');
    if(stock==='t700'&&lang==='zh'){
      const rect=await el('#railDeck canvas').boundingBox();
      await p.touchscreen.tap(rect.x+rect.width*.28,rect.y+rect.height*.49);
      await check('vend');
    }else await press('vend');
    await snap('vend');
    await press('drink1','collect');await snap('collect');
    if(stock==='t700'&&lang==='zh'){
      // The can must be selectable in the 3D pickup tray, too.
      await p.waitForTimeout(650);
      const rect=await el('#railDeck canvas').boundingBox();
      await p.touchscreen.tap(rect.x+rect.width*.51,rect.y+rect.height*.55);
      await check('enjoy');
    }else await press('enjoy');
    assert.equal(new URL(await el('.dk-foot a').getAttribute('href')).hostname,'vending-machine.sectools.tw');
    assert.equal(await el('.dk-foot a').getAttribute('target'),'_blank');
    await snap('enjoy');
    await press('hall');await press('wc');await snap('wc');
    await press('enter');await snap('open');
    await press('inside');await snap('inside');
    for(const k of ['water','dry','flush']){
      await press(k);await check('inside');
    }
    await press('hall');await press('hammer');await snap('tool');
    await press('confirm');
    await p.keyboard.press('Escape');await check('hall');
    assert.equal(await p.evaluate(()=>S.t),time);
    await press('seat',null);
    await el('#railDeck').waitFor({state:'detached'});
    await p.waitForFunction(t=>S.t>t&&S.passenger&&!S.paused&&document.querySelector('.stage #view'),time);
    const facility=k=>el('[data-facility="'+k+'"]');
    await facility('drink').waitFor();
    assert.equal(await facility('tray').getAttribute('aria-pressed'),'true');
    await p.waitForFunction(()=>R3.carriage.layout.cabinControls.targets().drink.visible);
    async function tapItem(key){
      const pos=await p.evaluate(key=>{
        const o=R3.carriage.layout.cabinControls.targets()[key];
        const pt=o.localToWorld(new THREE.Vector3()).project(R3.cam);
        const rect=$('view').getBoundingClientRect();
        return [rect.x+(pt.x+1)*.5*rect.width,rect.y+(1-pt.y)*.5*rect.height];
      },key);
      await p.touchscreen.tap(...pos);
    }
    await snap('tea');
    await facility('lamp').tap();
    assert.equal(await facility('lamp').getAttribute('aria-pressed'),'true');
    await snap('reading');
    await tapItem('drink');
    await p.waitForFunction(()=>/2\/3/.test($('toast').textContent));
    await facility('shade').tap();
    assert.equal(await facility('shade').getAttribute('aria-pressed'),'true');
    await p.waitForFunction(()=>Math.abs(S.lookNow-S.look)<.02&&R3.carriage.group.getObjectByName('thsr-sunshade').scale.y>.97);
    await snap('shade');
    await tapItem('shade');
    assert.equal(await facility('shade').getAttribute('aria-pressed'),'false');
    await facility('tray').tap();
    assert.equal(await facility('tray').getAttribute('aria-pressed'),'false');
    for(let i=0;i<2;i++)await facility('drink').tap();
    assert.equal(await facility('drink').isVisible(),false);
    await facility('close').tap();
    await p.setViewportSize(stock==='t700'?desk:phone);
    await tap('#hsrExplore');await check('hall');
    await snap('other');
    await p.setViewportSize({width:640,height:360});await check('hall');await snap('landscape');
    await p.setViewportSize(stock==='t700'?phone:desk);
    await press('hammer');await press('confirm');await snap('confirm');await press('escort');
    await p.keyboard.press('Escape');
    await el('[data-action="exit"]').waitFor();await snap('police');
    await press('exit',null);
    await el('#ovRide').waitFor();
    assert.ok(await p.evaluate(()=>S.phase==='title'&&!S.passenger&&!document.querySelector('#railDeck')&&!!document.querySelector('.stage #view')));
    await tap('#ovGo');
    await p.waitForFunction(()=>S.phase==='run'&&!S.tour&&!S.paused);
    await tap('#bRide');
    await p.waitForFunction(()=>S.passenger&&R3.carriage.group.visible);
    await snap('manual');
    await tap('#hsrSeat');
    for(const k of ['tray','shade','lamp'])assert.equal(await facility(k).getAttribute('aria-pressed'),'false');
    await facility('close').tap();
    await tap('#hsrExplore');await check('hall');
    await p.keyboard.press('Escape');
    await el('#railDeck').waitFor({state:'detached'});
    await tap('#bRide');
    await p.waitForFunction(()=>!S.deckOpen&&!S.paused&&!S.passenger&&!R3.carriage.group.visible);
    assert.deepEqual(errors,[]);
    console.log(stock,lang,'THSR car 5, vending, WC, warning, dismissal, canvas release and restart OK');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
