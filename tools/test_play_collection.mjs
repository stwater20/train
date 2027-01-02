// node --test tools/test_play_collection.mjs
// COLLECTION_UI=1 adds touch and desktop checks with Playwright + Chrome + WebKit.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createLayout,editLayout,focusLayout} from '../live/play/layout.mjs';
import {collectionBoxes,readCollection,collectionTrain,takeCar,newController,adjustController,advanceController}
  from '../live/play/model-collection.mjs';

test('every box and custom wagon order can be placed on the normal table',()=>{
  for(const box of collectionBoxes){
    const full=box.cars.map((_,i)=>i);
    for(const chosen of [[0],full,[0,...full.slice(1).reverse()]]){
      const l=createLayout(0);l.driver='a';
      const train=collectionTrain(box,chosen);
      assert.equal(editLayout(l,'a',{action:'consist',consist:train.consist}),undefined);
      assert.deepEqual(l.consist,chosen.map(i=>box.cars[i]));
      for(const value of Object.values(train.livery))assert.ok(Number.isInteger(value)&&value>=0&&value<=0xffffff);
    }
    assert.equal(collectionTrain(box,[]),null);
    assert.equal(collectionTrain(box,[1,0]),null);
    assert.equal(collectionTrain(box,[0,1,1]),null);
  }
});
test('taking a coach first includes the engine, returning the engine empties the track',()=>{
  let slots=takeCar([],2);
  assert.deepEqual(slots,[0,2]);
  slots=takeCar(slots,1);
  assert.deepEqual(slots,[0,2,1]);
  assert.deepEqual(takeCar(slots,2),[0,1]);
  assert.deepEqual(takeCar(slots,0),[]);
});
test('box saves accept distinct slots and recover from invalid data independently',()=>{
  const data=JSON.stringify({selected:2,trays:[[0,2,1],[1],[0,3,3],[0,99]]});
  assert.deepEqual(readCollection(data),{selected:2,trays:[[0,2,1],[],[],[]]});
  for(const bad of ['{','null','[]','{"selected":-2,"trays":false}'])
    assert.deepEqual(readCollection(bad),{selected:0,trays:[[],[],[],[]]});
});
test('DC inertia, coasting, direction interlock, lights and emergency braking',()=>{
  const s=newController();
  assert.equal(adjustController(s,'volts',NaN),false);
  adjustController(s,'volts',1);
  assert.ok(!advanceController(s,1,3));
  adjustController(s,'volts',18);
  assert.equal(s.volts,12);
  assert.equal(adjustController(s,'reverse'),false);
  advanceController(s,1,3);
  assert.ok(s.speed>0&&s.speed<26);
  assert.equal(advanceController(s,8,3),true);
  assert.equal(s.speed,86);
  adjustController(s,'lights');
  assert.ok(s.lights);
  adjustController(s,'volts',0);
  advanceController(s,1,3);
  assert.equal(s.speed,81);
  assert.equal(adjustController(s,'reverse'),false);
  adjustController(s,'brake');
  assert.equal(advanceController(s,2,3),false);
  assert.equal(s.speed,0);
  const mark=s.travel;
  assert.equal(adjustController(s,'reverse'),true);
  adjustController(s,'volts',6);
  advanceController(s,1,3);
  assert.ok(s.travel<mark);
});

if(process.env.COLLECTION_UI){
  const {chromium,webkit}=createRequire(import.meta.url)('playwright');
  for(const engine of [chromium,webkit])test('collection UI '+engine.name(),async t=>{
    const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
    t.after(()=>browser.close());
    for(const [width,height] of [[320,568],[390,844],[1280,800]]){
      const page=await browser.newPage({isMobile:width<800,hasTouch:true,viewport:{width,height}});
      page.setDefaultTimeout(4000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
        const path=new URL(route.request().url()).pathname;
        if(path==='/')return route.fulfill({contentType:'text/html',body:`
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <link rel="stylesheet" href="style.css">
          <link rel="stylesheet" href="model-table.css">
          <link rel="stylesheet" href="model-collection.css">
          <dialog id="modelTable"></dialog>
          <script type="module">
            import {createCollection} from './model-collection.mjs';
            modelTable.showModal();
            window.actions=[];
            modelTable.addEventListener('modelreturn',()=>actions.push('back'));
            window.lab=createCollection(modelTable,{sound:s=>actions.push(s),use:t=>actions.push(t)});
            lab.open();
          </script>`});
        if(!/^\/[a-z-]+\.(css|mjs)$/.test(path))return route.abort();
        return route.fulfill({contentType:path.endsWith('css')?'text/css':'text/javascript',
          body:readFileSync(new URL('../live/play'+path,import.meta.url))});
      });
      const tap=selector=>page.locator(selector).tap();
      const check=async step=>{
        const bounds=await page.locator('#modelCollection .mcBody').evaluate(el=>
          [el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
        if(process.env.COLLECTION_SHOTS&&engine===chromium){
          await page.waitForTimeout(400);
          await page.screenshot({path:process.env.COLLECTION_SHOTS+'/'+step+width+'.png'});
        }
        assert.ok(bounds[0]<=1&&bounds[1]<=2,step+' '+width+' overflow '+bounds);
      };
      await page.goto('http://localhost/');
      await check('shelf');
      await tap('[data-box="2"]');
      await tap('#mcOpenBox');
      await check('open');
      await tap('#mcAll');
      await tap('#mcSave');
      await tap('#mcTest');
      await check('drive');
      if(width===390){
        for(const [w,h] of [[568,320],[667,375],[844,390]]){
          await page.setViewportSize({width:w,height:h});
          await check('landscape'+w+'-');
          const car=await page.locator('.mcBench').boundingBox();
          const dial=await page.locator('#mcDial').boundingBox();
          assert.ok(car.x+car.width<=dial.x&&car.y+car.height>dial.y);
        }
      }
      await tap('#mcLamp');
      await tap('#mcHorn');
      await tap('#mcDial');
      await page.keyboard.press('End');
      await page.waitForFunction(()=>Number(document.querySelector('#mcSpeed').textContent)>1);
      await tap('#mcReverse');
      assert.match(await page.textContent('#mcInfo'),/停穩/);
      await tap('#mcBrake');
      await page.waitForFunction(()=>document.querySelector('#mcInfo').textContent.startsWith('已停穩'));
      await tap('#mcReverse');
      assert.match(await page.textContent('#mcReverse'),/倒車/);
      await tap('#mcUse');
      if(width===390)await page.setViewportSize({width,height});
      const a=await page.evaluate(()=>actions);
      assert.ok(a.includes('horn'));
      assert.equal(a.at(-2),'back');
      assert.deepEqual(a.at(-1),collectionTrain(collectionBoxes[2],[0,1,2,3,4]));
      await page.reload();
      await tap('#mcRecall');
      assert.equal(await page.locator('#mcInspect button').count(),5);
      await tap('#mcBack');await tap('#mcBack');
      await tap('[data-box="3"]');await tap('#mcCover');
      await tap('#mcTray button:nth-child(3)');
      await tap('#mcTest');
      await check('steam');
      await tap('#mcClose');
      assert.equal(await page.evaluate(()=>actions.at(-1)),'back');
      assert.deepEqual(errors,[]);
      await page.close();
    }
  });
}

test('box paint follows the private driver and never becomes public stock',()=>{
  for(const [i,box] of collectionBoxes.entries()){
    const l=createLayout(0);l.driver='a';
    const m={action:'spawn',consist:box.cars,index:17,private:true,swap:true,paint:i+1};
    for(const value of [0,5,'1',[],1.4])assert.ok(editLayout(l,'a',{...m,paint:value}));
    assert.ok(editLayout(l,'a',{...m,private:false}));
    assert.equal(editLayout(l,'a',m),undefined);
    assert.equal(focusLayout(l,1).paint,i+1);
    assert.equal(focusLayout(l,1).trains[0].paint,undefined);
  }
});
