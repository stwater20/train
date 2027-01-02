// node tools/test_model_halls.cjs [local origin] [optional photo directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const [origin='http://127.0.0.1:8161',out]=process.argv.slice(2);
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
if(out)mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1380,height:920},reducedMotion:'reduce',serviceWorkers:'block'});
    const errors=[];
    page.setDefaultTimeout(60000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await page.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async data=>{window.lastShare=data;}}));
    const el=id=>page.locator('#'+id);
    const click=id=>el(id).click();
    const ready=()=>page.locator('#scene.ready[aria-busy=false]').waitFor();
    const pressed=async(id,yes)=>assert.equal(await el(id).getAttribute('aria-pressed'),String(yes),id);
    const capture=async name=>{
      const done=page.waitForEvent('download');
      await click('capture');
      const shot=await done;
      assert.equal(shot.suggestedFilename(),name+'.png');
      const image=readFileSync(await shot.path());
      assert.equal(image.toString('ascii',1,4),'PNG');
      assert.equal(image.readUInt32BE(16),2400);
      assert(image.length>100000,'Empty photo');
      if(out)await shot.saveAs(join(out,name+'.png'));
    };
    await page.goto(origin+'/trains/models/?train=t700');
    await ready();
    await pressed('studio',true);await pressed('headlights',false);await pressed('interior',false);
    await click('cab');
    for(let i=0;i<4;i++)await el('display').press('ArrowRight');
    await pressed('cab',true);
    await click('headlights');
    await pressed('interior',false);
    assert.equal(new URL(page.url()).searchParams.get('lamps'),'10');
    await capture('t700-3d-softbox');
    // Trigger several changes in one event loop. Never pair the new
    // filename with the previous background while the sky is decoding.
    const locked=await page.evaluate(()=>{
      for(const key of ['dusk','sun','moon'])document.getElementById(key).click();
      return document.getElementById('capture').disabled;
    });
    assert(locked);
    await ready();await pressed('moon',true);
    assert(await el('capture').isEnabled());
    assert(await el('land').evaluate(c=>{
      const [r,g,b]=c.getContext('2d').getImageData(5,5,1,1).data;
      return (r+g+b)/3<145;
    }),'Night sky did not replace the light tent');
    await click('softbox');await ready();
    await click('headlights');
    await click('hd');await ready();
    await pressed('hd',true);await pressed('sun',true);await pressed('headlights',true);
    assert(await el('softbox').isHidden());
    await click('spin');await pressed('spin',true);
    await el('display').press('ArrowLeft');await pressed('spin',false);
    await click('home');
    await click('moon');await ready();await pressed('interior',true);await pressed('headlights',true);
    await click('headlights');await pressed('headlights',false);await pressed('interior',true);
    await click('share');
    const url=await page.evaluate(()=>lastShare.url);
    assert.equal(url,origin+'/trains/models/?train=t700&view=hd&light=moon&lamps=01');
    await page.goto(url);await ready();
    await pressed('hd',true);await pressed('moon',true);await pressed('headlights',false);await pressed('interior',true);
    await click('headlights');
    await capture('t700-hd-moon');
    await click('expand');await page.locator('#theatre[open] #scene').waitFor();
    await click('nextFull');await ready();
    assert.equal(await el('code').textContent(),'N700ST');
    await page.keyboard.press('Escape');await page.locator('#viewer #scene').waitFor();
    await click('dusk');await click('plus');
    assert(await el('display').evaluate(c=>c.classList.contains('magnified')));
    await click('studio');await ready();
    await pressed('dusk',true);await pressed('interior',true);
    await page.setViewportSize({width:320,height:760});
    await click('hd');await ready();await click('cab');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log('Both galleries, close-up, lamp circuits, movement, share, mobile layout and PNG capture OK');

    // Check geometry and both lighting circuits across the whole collection.
    const tested=await page.evaluate(async()=>{
      const rows=JSON.parse(document.querySelector('#modelData').textContent);
      for(const row of rows){
        const {car,lights}=await buildModelCar(row);
        const modules=['danhai','ankeng','urbos'].includes(row.key)?5:row.key==='hinoki'?2:1;
        if(car.children.length!==modules)throw Error(row.key+' missing vehicles');
        if(row.line==='alishan'&&!car.getObjectByName('crew-window'))throw Error(row.key+' cab lights missing');
        const bounds=new THREE.Box3().setFromObject(car,true);
        if(!Number.isFinite(bounds.max.y)||bounds.min.y<-.055||bounds.min.y>.05)
          throw Error(row.key+' wheel height '+bounds.min.y);
        const lenses=[],halo=[],head=[],interior=[],resources=new Set();
        car.traverse(o=>{
          if(!o.isMesh)return;
          const m=o.material;
          resources.add(o.geometry);resources.add(m);
          for(const value of Object.values(m))if(value?.isTexture)resources.add(value);
          if(m.emissiveMap){
            (m.userData.saloon?interior:head).push(m);
          }
          if(o.name==='projector-glass')lenses.push(m);
          if(o.name==='lens-scatter'&&o.parent.name!=='chu-coupled-end')halo.push(o);
        });
        if(!lenses.length||!halo.length||!head.length||!interior.length)throw Error(row.key+' missing lights');
        for(const [n,h,i] of [[1,false,false],[0,false,true],[0,true,false],[1,true,true]]){
          lights(n,h,i);
          if(!lenses.every(m=>m.uniforms.power.value===+h)||!halo.every(m=>m.visible===h)||
              !head.every(m=>(m.emissiveIntensity>0)===h)||!interior.every(m=>(m.emissiveIntensity>0)===i))
            throw Error(row.key+' mixed lighting circuits');
        }
        for(const resource of resources)resource.dispose();
      }
      return rows.length;
    });
    assert.equal(tested,40);assert.deepEqual(errors,[]);
    console.log(tested+' models, rail contact and all four power combinations OK');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
