// node tools/test_metro_boarding.cjs [local base URL] [optional screenshot directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const host=(process.argv[2]||'http://127.0.0.1:8123').replace(/\/$/,'');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1240,height:810},hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    await page.route('**/*',r=>r.request().url().startsWith(host+'/')?r.continue():r.abort());
    for(const [lang,off,on] of [['','下車','上車'],['/en','Get off','Get on'],['/ja','降りる','乗る']]){
      await page.setViewportSize({width:lang==='/en'?1060:1240,height:810});
      await page.goto(host+lang+'/metro/drive/?line=bl&start=BL10&end=BL13',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.metro-gate');
      await page.evaluate(()=>{sfxOn=voiceOn=false;});
      await page.click('#ovGo');
      await page.waitForFunction(()=>S.phase==='run'&&!loadingCab&&R3);
      const board=page.locator('#bBoard');
      assert(await board.isHidden());
      for(const passenger of [false,true]){
        if(passenger)await page.setViewportSize({width:390,height:844});
        await page.evaluate(p=>{
          if(p)setPassenger(true);
          S.pos=STATIONS[S.next].pos; S.v=0; S.curF=0; S.t=STATIONS[S.next].arr;action();
          S.t+=1;positionView(0);
        },passenger);
        await board.waitFor();
        assert.equal(await board.textContent(),off);
        const checkHit=()=>board.evaluate(b=>{
          const box=b.getBoundingClientRect();
          return b.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2));
        });
        assert.equal(await page.evaluate(()=>document.body.classList.contains('imm')),!passenger&&lang!=='/en');
        assert(await checkHit(),'Get off is obscured');
        const before=await page.evaluate(()=>[S.next,S.seat,S.look,S.score,S.pos]);
        if(passenger)await board.tap();else await board.click();
        await page.waitForFunction(()=>S.onPlatform&&R3.cam.near===.06);
        assert.equal(await board.textContent(),on);
        assert(await page.locator('.stage .hud').isHidden());
        assert(await checkHit(),'Get on is obscured');
        const angle=await page.evaluate(()=>{
          const {t,dwell,pos}=S;
          for(let i=0;i<600;i++)step(1/60);
          if(S.t!==t||S.dwell!==dwell||S.pos!==pos||!S.doors)throw Error('train moved');
          const eye=R3.carriage.group.worldToLocal(R3.cam.position.clone());
          if(eye.x*seatSide()<3||!R3.carriage.group.visible||R3.cabUI.group.visible)throw Error('wrong platform view');
          return R3.cam.quaternion.toArray();
        });
        if(process.argv[3]&&!lang)await page.screenshot({path:process.argv[3]+'/boarding-'+passenger+'.png'});
        const box=await page.locator('#view').boundingBox();
        await page.mouse.move(box.x+box.width*.35,box.y+box.height*.4);
        await page.mouse.down();
        await page.mouse.move(box.x+box.width*.6,box.y+box.height*.55);
        await page.mouse.up();
        await page.waitForFunction(q=>R3.cam.quaternion.toArray().some((v,i)=>Math.abs(v-q[i])>.01),angle);
        if(passenger)await board.tap();else if(lang)await page.keyboard.press('b');else await board.click();
        await page.waitForFunction(()=>!S.onPlatform&&R3.cam.near!==.06);
        assert.deepEqual(await page.evaluate(()=>[S.next,S.seat,S.look,S.score,S.pos]),before);
        assert.equal(await page.evaluate(()=>S.passenger),passenger);
        await page.evaluate(()=>{S.dwell=.01;step(.02);});
        await page.waitForSelector('#bBoard',{state:'hidden'});
      }
      await page.evaluate(()=>{endGame();});
      assert(await page.evaluate(()=>!S.onPlatform&&!document.body.classList.contains('on-platform')));
      console.log(lang||'/zh','boarding OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
