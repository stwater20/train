// UI and download test. Start tools/play_local.mjs first.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const fs=require('node:fs');
const root='http://127.0.0.1:'+Number(process.argv[2]||8945),dir=process.argv[3];
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(engine){
  const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'zh-TW',isMobile:true,hasTouch:true,acceptDownloads:true});
  p.setDefaultTimeout(11000);
  const g=p.frameLocator('#ngGame'),el=id=>g.locator('#mp'+id),tap=id=>el(id).tap();
  const errors=[],sockets=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('websocket',s=>sockets.push(s.url()));
  p.on('console',m=>{if(/Shader Error|GL_INVALID|CONTEXT_LOST/.test(m.text()))errors.push(m.text());});
  async function image(name){
    await p.waitForTimeout(200);
    if(dir)await p.screenshot({path:dir+'/'+engine.name()+'-'+name+'.png',scale:'css'});
  }
  async function checkSheet(button){
    const [download]=await Promise.all([p.waitForEvent('download'),tap(button)]);
    const data=fs.readFileSync(await download.path(),'utf8');
    assert.match(data,/<svg/);assert.doesNotMatch(data,/<script|foreignObject/);
    assert.match(download.suggestedFilename(),/^n-gauge-(preview-)?\d+x\d+\.svg$/);
    assert.equal(download.suggestedFilename().includes('preview'),button==='SavePlan');
    const svg=await p.evaluate(data=>{
      const doc=new DOMParser().parseFromString(data,'image/svg+xml');
      return [doc.documentElement.nodeName,doc.querySelectorAll('path').length,doc.querySelectorAll('parsererror').length];
    },data);
    assert.equal(svg[0],'svg');assert.ok(svg[1]>5);assert.equal(svg[2],0);
    if(dir)fs.writeFileSync(dir+'/'+engine.name()+'-'+button+'.svg',data);
    return data;
  }
  try{
    await p.goto(root+'/n-gauge/#precision');await tap('Planner');
    assert.match(await el('Result').innerText(),/R315/);
    await g.locator('#mpSizes [data-w="900"]').tap();
    assert.match(await el('Result').innerText(),/R249/);
    for(const [width,height] of [[390,844],[568,320],[844,390],[320,568],[1280,800]]){
      await p.setViewportSize({width,height});await image('measure-'+width);
      const issues=await el('Box').evaluate(d=>{
        const bad=[d,...d.querySelectorAll('button,input,select,#mpMeasure,#mpSettings,#mpEstimate,#mpSizes')].filter(e=>e.clientWidth&&
          (e.scrollWidth>e.clientWidth+2||e.tagName==='BUTTON'&&e.offsetHeight<44));
        return bad.map(el=>el.id||el.textContent);
      });
      assert.deepEqual(issues,[]);
      assert.ok(await el('Dismiss').isVisible());
    }
    await p.setViewportSize({width:390,height:844});
    await el('Bend').selectOption('315');assert.ok(await el('Apply').isDisabled());
    await image('tootight');await el('Bend').selectOption('0');
    await el('Width').fill('60');await el('Depth').fill('120');
    await el('Edge').fill('1.25');assert.ok(await el('Apply').isDisabled());
    await el('Edge').fill('3');
    assert.match(await el('Explain').innerText(),/90°/);
    await p.setViewportSize({width:568,height:320});await image('vertical-plan');
    assert.ok(await el('Apply').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
    await p.setViewportSize({width:390,height:844});
    const proposed=await checkSheet('SavePlan');await tap('Apply');await image('table');
    assert.match(await el('Info').innerText(),/已接通/);
    assert.match(await el('Status').innerText(),/600 mm × 1,200 mm/);
    await tap('Drive');await el('Cars').selectOption('12');await image('driving');
    await tap('Park');await tap('List');assert.equal(await checkSheet('Sheet'),proposed);await tap('Dismiss');
    await tap('Undo');assert.match(await el('Info').innerText(),/1 段/);
    await tap('List');
    for(const id of ['R249-45','L249-45'])await g.locator('#mpBody [name="'+id+'"]').fill('2');
    await g.locator('#mpBody form button').tap();
    await tap('Planner');await g.locator('#mpSizes [data-w="900"]').tap();
    assert.match(await el('Warning').innerText(),/還缺.*4/);
    assert.ok(await el('Apply').isDisabled());await image('stock');
    await tap('Stock');assert.ok(await el('Apply').isEnabled());
    await tap('Apply');
    await p.reload();await el('Planner').waitFor();
    assert.match(await el('Status').innerText(),/900 mm × 600 mm/);
    assert.match(await el('Info').innerText(),/已接通/);
    await image('saved');
    await tap('Planner');await el('Width').fill('155');await el('Depth').fill('90');
    await el('Edge').fill('7');await el('Bend').selectOption('249');
    const custom=await el('Result').innerText();
    await tap('Apply');
    for(const reload of [false,true]){
      if(reload)await p.reload();
      await tap('Planner');
      assert.equal(await el('Edge').inputValue(),'7');
      assert.equal(await el('Bend').inputValue(),'249');
      assert.equal(await el('Result').innerText(),custom);
      await tap('Dismiss');
    }
    assert.deepEqual(sockets,[]);assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'dimensions, SVG downloads, 12 cars, inventory limits, undo, saved plan and isolated play');
  }catch(e){await image('failure');console.error(errors);throw e;}finally{await b.close();}
}
(async()=>{for(const e of [chromium,webkit])await run(e);})().catch(e=>{console.error(e);process.exitCode=1});
