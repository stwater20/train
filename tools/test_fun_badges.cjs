// node tools/test_fun_badges.cjs [origin]
// Freeze the simulation clock between actions. Use the real cab, photo editor and stop scoring.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8123').origin;
const ids=['wakeUpCall','musicalSeats','freeWash','bubbleTea','clockOut','copyStop'];

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1280,height:800}});
    const errors=[];
    page.setDefaultTimeout(25000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    async function open(prefix){
      await page.goto(origin+prefix+'/hualien/',{waitUntil:'domcontentloaded'});
      await page.locator('.lobby').waitFor();
      assert.deepEqual(errors,[]);
      await page.evaluate(()=>{
        frame=()=>{};
        sfxOn=voiceOn=false;
      });
    }
    await open('');
    const earned=()=>page.evaluate(()=>ACHS.filter(a=>a.funny&&ACH[a.id]).map(a=>a.id));
    // Typing in the album search or backup password must never toggle terminal mode.
    await page.evaluate(()=>{
      for(const tag of ['input','textarea','div']){
        const el=document.createElement(tag);
        if(tag==='div')el.contentEditable='true';
        document.body.append(el);
        for(const key of 'sectools')el.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
        el.remove();
      }
    });
    assert.ok(await page.evaluate(()=>!HACK&&!ACH.hacker&&!localStorage.getItem('cabHack')));
    await page.evaluate(()=>{
      ENV=ENVS.rain;
      for(const flag of ['practice','tour','tut','replay','express','liveLink','paused']){
        S={...fresh(),phase:'run',passenger:true,comfort:100,[flag]:true};
        eggStart();
        if(flag==='tut')S.tut=false; // The TRA tutorial exits into free driving.
        horn();eggPhoto('d22');
        selectSeat(3);selectSeat(3);selectSeat(3);selectSeat(3);
        S.log=[{err:.2},{err:.2}];eggStop(.2);
      }
    });
    assert.deepEqual(await earned(),[]);
    const start=()=>page.evaluate(async()=>{
      ENV=ENVS.morning;
      await startGame(false,{mode:'regular'});
      if(!R3||S.phase!=='run')throw Error('Could not start cab');
    });
    await start();
    const swap=()=>page.click('#seatBar [data-seat="3"]');
    await page.keyboard.press('v');await swap();await swap();
    await start(); // The previous two swaps must not carry over to another run.
    await page.keyboard.press('h');await page.keyboard.press('h');
    await page.keyboard.press('v');await swap();await swap();
    assert.deepEqual(await earned(),['wakeUpCall']);
    await swap();await page.keyboard.press('v');
    assert.deepEqual(await earned(),ids.slice(0,2));
    async function photo(remove){
      await page.keyboard.press('k');
      const sticker=page.locator('[data-sticker="d22"]');
      await sticker.click();
      await page.locator('[data-sticker="d22"][aria-pressed="true"]').waitFor();
      if(remove)await page.click('#pmRemove');
      await page.click('#pmClose');
    }
    await photo(true);
    assert.deepEqual(await earned(),ids.slice(0,2));
    await page.evaluate(()=>{S.pos=5;ENV=ENVS.showers;S.t=60;});
    await photo(false);
    assert.deepEqual(await earned(),ids.slice(0,3));
    await start();
    await photo(false);
    assert.deepEqual(await earned(),[...ids.slice(0,3),'clockOut']);
    const scored=await page.evaluate(()=>{
      const steps=[];
      for(const err of [.21,-.21,.21,.24]){
        const st=STATIONS[S.next];
        Object.assign(S,{pos:st.pos+err,t:st.arr,comfort:S.next===1?97:98});
        action();
        if(!S.doors)throw Error('Missed stop '+S.next);
        steps.push([!!ACH.bubbleTea,!!ACH.copyStop]);
        for(let n=0;n<900&&S.doors;n++)step(.05);
      }
      return [steps,S.phase,lastNew];
    });
    assert.deepEqual(scored[0],[[false,false],[true,false],[true,false],[true,true]]);
    assert.equal(scored[1],'end');
    assert.ok(['clockOut','copyStop','bubbleTea'].every(id=>scored[2].includes(id)));
    const names=[];
    for(const prefix of ['','/en','/ja']){
      await open(prefix);
      assert.deepEqual(await earned(),ids);
      const list=await page.evaluate(()=>ACHS.filter(a=>a.funny));
      assert.equal(list.filter(a=>a.hidden&&a.hint).length,2);
      assert.ok(list.every(a=>a.desc&&a.desc.length<=180&&a.name&&a.name.length<=100));
      names.push(list.map(a=>a.name));
    }
    for(let i=0;i<ids.length;i++)assert.equal(new Set(names.map(n=>n[i])).size,3);
    assert.deepEqual(errors,[]);
    console.log('Six funny badges, excluded modes, stickers, stop accuracy and three-language saves OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
