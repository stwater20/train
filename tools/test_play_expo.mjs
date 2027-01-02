// node --test tools/test_play_expo.mjs
// EXPO_UI=1 adds touch, desktop and WebGL checks with Playwright + Chrome + WebKit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {exhibits,exhibitRun,exhibitionLink,readExhibitAlbum} from '../live/play/model-expo.mjs';
import {encodeBlueprint,decodeBlueprint} from '../live/play/blueprint.mjs';
import {createLayout,advanceLayout,manualTrains,validateLayout,editLayout} from '../live/play/layout.mjs';

test('each themed railway runs for two minutes, stops at its station and keeps the original intact',()=>{
  assert.equal(exhibits.length,3);
  assert.equal(new Set(exhibits.map(item=>item.light)).size,3);
  for(const {name,code} of exhibits){
    const l=exhibitRun(code),fleet=manualTrains(l);
    assert.ok(fleet.length>=2);
    const traveled=fleet.map(()=>new Set());
    let stop=false;
    for(let now=0;now<=120000;now+=250){
      advanceLayout(l,now);
      assert.equal(validateLayout(l),'',name);
      manualTrains(l).forEach((train,i)=>{
        assert.ok(!train.blocked&&!train.waiting,name);
        if(train.dwellUntil>now)stop=true;
        traveled[i].add(train.index);
      });
    }
    assert.ok(stop&&traveled.every(set=>set.size>8),name);
    assert.equal(encodeBlueprint(decodeBlueprint(code)),code);
  }
});
test('snapshot has no seat, private train, editor, location query or room fragment',()=>{
  const l=createLayout(0);
  Object.assign(l,{driver:'secret',people:[{name:'secret',id:'secret'}]});
  assert.equal(editLayout(l,'private',{action:'spawn',engine:'steam',index:17}),undefined);
  const code=encodeBlueprint(l);
  assert.equal(code,encodeBlueprint(createLayout()));
  const url=exhibitionLink('https://train.sectools.tw/live/play/?seat=secret&room=secret#room=secret',code);
  assert.equal(url,'https://train.sectools.tw/n-gauge/#exhibit='+code);
  assert.equal(exhibitionLink('null',code),url);
  const preview=exhibitRun(code);
  assert.equal(preview.driver,null);
  assert.deepEqual(preview.people,[]);
  assert.deepEqual(preview.trains,[]);
  assert.equal(l.trains[0].driver,'private');
  assert.equal(l.driver,'secret');
  assert.equal(exhibitionLink('https://train.sectools.tw/',code+'&room=secret'),null);
});
test('album imports canonical snapshots only, clamps duplicates and strips all extra fields',()=>{
  const {code}=exhibits[0];
  const entry={code,date:20,room:'private',name:'personal',seat:'id'};
  const raw=JSON.stringify({favorites:[entry,{code},null,{code:'N2???'}],published:[null]});
  assert.deepEqual(readExhibitAlbum(raw),{favorites:[{code,date:20}],published:[]});
  assert.deepEqual(readExhibitAlbum('{'),{favorites:[],published:[]});
  assert.equal(exhibitRun('N1'),null);
});
test('open rails are static while valid 40-row tables still run and serialize',()=>{
  const l=createLayout();
  l.tiles[13]=0;
  assert.equal(exhibitRun(encodeBlueprint(l)).level,0);
  const long=createLayout();
  long.tiles.length=480;long.tiles.fill(0,96);
  long.decor[479]='station';
  const code=encodeBlueprint(long);
  assert.ok(code.startsWith('N4'));
  assert.equal(exhibitRun(code).decor[479],'station');
  assert.ok(exhibitRun(code).level);
});

if(process.env.EXPO_UI){
  const {chromium,webkit}=createRequire(import.meta.url)('playwright');
  for(const engine of [chromium,webkit])test('exhibition in '+engine.name(),async t=>{
    const browser=await engine.launch(engine===chromium?{channel:'chrome',args:['--enable-unsafe-swiftshader']}:{});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'||m.text().includes('unavailable'))errors.push(m.text());});
    await page.route('**/*',route=>{
      const {pathname:path,protocol}=new URL(route.request().url());
      if(protocol==='blob:')return route.continue();
      if(path==='/')return route.fulfill({contentType:'text/html',body:`
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <link rel="stylesheet" href="style.css">
        <link rel="stylesheet" href="model-table.css">
        <link rel="stylesheet" href="model-expo.css">
        <script type="importmap">{"imports":{"three":"./vendor/three-0.160.0.module.min.js"}}</script>
        <dialog id="modelTable"></dialog>
        <script type="module">
          import {createExpo} from './model-expo.mjs';
          import {createLayout,editLayout} from './layout.mjs';
          const l=createLayout(0);
          l.driver='owner';l.people.push({id:'owner',name:'secret'});
          editLayout(l,'private',{action:'spawn',index:17,engine:'steam'});
          window.actions=[];
          modelTable.showModal();
          modelTable.addEventListener('modelreturn',()=>actions.push('back'));
          window.expo=createExpo(modelTable,{getState:()=>l,copy:code=>actions.push(code)});
          expo.open(location.hash.split('=')[1]);
        </script>`});
      const art=/^\/art\/hualien\/[a-z]+\.webp$/.test(path);
      if(!art&&!/^\/(vendor\/)?[\w.-]+\.(css|mjs|js)$/.test(path))return route.abort();
      const file=new URL(art?'..'+path:'../live/play'+path,import.meta.url);
      return route.fulfill({contentType:art?'image/webp':path.endsWith('.css')?'text/css':'text/javascript',
        body:readFileSync(file)});
    });
    const tap=selector=>page.locator(selector).tap();
    const ready=async()=>{
      await page.waitForFunction(()=>document.querySelector('#mxCanvas[aria-busy=false]')||
        document.querySelector('#mxMessage')?.textContent.includes('3D'));
      assert.deepEqual(errors,[]);
      await page.locator('#mxCanvas').waitFor();
    };
    const inspect=async label=>{
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      if(process.env.EXPO_SHOTS)await page.screenshot({path:process.env.EXPO_SHOTS+'/'+label+engine.name()+'.png'});
      const clipped=await page.locator('#modelExpo').evaluate(d=>[d,...d.querySelectorAll('button,.mxScroll')].filter(n=>
        n.offsetWidth&&(n.scrollWidth>n.clientWidth+2||n===d&&n.scrollHeight>n.clientHeight+2)).map(n=>n.id||n.textContent));
      assert.deepEqual(clipped,[],label);
      assert.deepEqual(errors,[]);
    };
    await page.goto('http://localhost/?room=secret&seat=private');
    await ready();
    await inspect('first');
    await tap('#mxNext');
    await tap('[data-lens="cab"]');
    await inspect('cab');
    await tap('#mxSwitch');
    await page.waitForFunction(()=>document.getElementById('mxMeter').textContent.startsWith('02'));
    await tap('[data-lens="table"]');
    await inspect('plan');
    await tap('#mxNext');
    await tap('#mxFavorite');
    await page.setViewportSize({width:390,height:844});
    await inspect('night');
    await tap('#mxPhoto');
    await page.waitForFunction(()=>document.getElementById('mxImage').naturalWidth>0,null,{timeout:4000}).catch(async e=>{
      const status=await page.evaluate(()=>[document.getElementById('mxImage').src.slice(0,8),
        document.getElementById('mxMessage').textContent,document.querySelector('.mxVeil').hidden]);
      assert.fail(e.message+' '+JSON.stringify([errors,status]));
    });
    const colors=await page.locator('#mxImage').evaluate(img=>{
      const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
      g.drawImage(img,0,0,100,100);
      return new Set(new Uint32Array(g.getImageData(12,12,76,60).data.buffer)).size;
    });
    assert.ok(colors>100,'no empty WebGL postcards');
    await inspect('print');
    await tap('#mxBack');
    await tap('#mxPublish');
    await tap('#mxConfirm');
    const url=await page.inputValue('#mxUrl'),code=encodeBlueprint(createLayout());
    assert.equal(url,'http://localhost/n-gauge/#exhibit='+code);
    await inspect('share');
    await tap('#mxBack');
    await tap('#mxAlbum');
    await inspect('book');
    await tap('[data-tab="favorites"]');
    assert.equal(await page.locator('#mxIndex .mxCard').count(),1);
    await tap('[data-tab="published"]');
    await tap('#mxIndex .mxCard');
    await page.setViewportSize({width:1280,height:800});
    await inspect('desktop');
    await tap('#mxCopy');
    assert.deepEqual(await page.evaluate(()=>actions),['back',code]);
    await page.goto('http://localhost/?visit=1#exhibit='+code);
    await ready();
    await page.setViewportSize({width:568,height:320});
    await inspect('horizontal');
    await tap('#mxShare');
    assert.equal(await page.inputValue('#mxUrl'),url);
    await tap('#mxBack');
    await tap('#mxAlbum');await tap('[data-tab="favorites"]');
    assert.equal(await page.locator('#mxIndex .mxCard').count(),1);
    await tap('#mxBack');await tap('#mxClose');
    assert.deepEqual(await page.evaluate(()=>actions),['back']);
    assert.deepEqual(errors,[]);

    // A phone without a working WebGL context should still be able to view
    // the plan, export a postcard, save the exhibit and leave the dialog.
    await page.route('**/model-view.mjs*',route=>route.fulfill({contentType:'text/javascript',
      body:"export function createModelView(){throw new Error('test context disabled')}"}));
    await page.goto('http://localhost/?noGL=1#exhibit='+code);
    await page.waitForFunction(()=>document.getElementById('mxMessage').textContent.includes('3D'));
    assert.ok(await page.isVisible('#mxMap'));
    assert.ok(await page.isDisabled('[data-lens="cab"]'));
    await tap('#mxFavorite');
    await tap('#mxPhoto');
    await page.waitForFunction(()=>document.getElementById('mxImage').naturalWidth>0);
    await tap('#mxBack');await tap('#mxClose');
    assert.deepEqual(await page.evaluate(()=>actions),['back']);
    assert.equal(errors.length,1);
    assert.match(errors[0],/test context disabled/);
  });
}
