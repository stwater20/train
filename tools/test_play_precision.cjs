// Run against a clean local server with the port and an optional screenshot folder.
const {chromium,webkit}=require('playwright');
const {mkdirSync}=require('node:fs');
const assert=require('node:assert/strict');
const dir=process.argv[3];
const url='http://127.0.0.1:'+Number(process.argv[2]||8896)+'/live/play/#model';
if(dir)mkdirSync(dir,{recursive:true});

async function run(engine){
  const browser=await ({chromium,webkit})[engine].launch(engine==='chromium'?{channel:'chrome'}:{});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-TW',deviceScaleFactor:2,serviceWorkers:'block'});
  const errors=[];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  p.on('console',m=>{if(m.type()==='error'||/Shader Error|GL_INVALID|WebGL.*CONTEXT_LOST/i.test(m.text())){console.error(m.text().slice(0,240));errors.push(m.text());}});
  const tap=id=>p.tap('#mp'+id);
  const img=async name=>{if(dir)await p.screenshot({path:dir+'/'+engine+'-'+name+'.png',scale:'css'});};
  const open=async()=>{
    await p.waitForSelector('#modelCanvas[aria-busy=false]');
    await p.tap('#modelMenu');await p.tap('#modelPrecisionEntry');await p.waitForSelector('#mpAdd');
  };
  async function check(name,w,h){
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(280);await img(name);
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#modelPrecision,.mpDeck,.mpBar,.mpLine,#mpRack button')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.className)),[]);
  }
  try{
    await p.goto(url);await open();
    await check('starter',390,844);
    await tap('Drive');
    assert.equal(await p.inputValue('#mpCars'),'1');
    assert.ok(await p.isDisabled('#mpCars'));
    await tap('Park');
    for(let i=1;i<=13;i++){
      if(i===5)await check('curve',320,568);
      await tap('Add');
    }
    assert.match(await p.textContent('#mpInfo'),/14 段 · 已接通/);
    await check('oval',390,844);
    await tap('Drive');await check('ride',390,844);
    assert.equal(await p.inputValue('#mpCars'),'3');
    await p.selectOption('#mpCars','12');
    assert.equal(await p.getAttribute('#mpCanvas','data-cars'),'12');
    await tap('Fit');await check('twelve',320,568);
    assert.ok((await p.locator('#mpCars').boundingBox()).height>=44);
    assert.ok(await p.isHidden('#mpGuide'));
    await p.selectOption('#mpCars','1');
    assert.equal(await p.getAttribute('#mpCanvas','data-cars'),'1');
    await p.selectOption('#mpCars','8');
    await tap('Pause');await tap('View');await check('horizontal',568,320);
    await tap('Park');await tap('Undo');await check('last',568,320);
    await tap('Add');await tap('List');
    await p.fill('#mpBody [name="S248"]','6');
    await p.tap('#mpBody form button');
    await tap('Exit');
    await p.reload();await open();
    assert.match(await p.textContent('#mpInfo'),/14 段 · 已接通/);
    await tap('Drive');assert.equal(await p.inputValue('#mpCars'),'8');
    await tap('Park');
    await tap('Preset');await p.getByText('空白工作台',{exact:true}).tap();
    await p.locator('#mpCanvas').tap();
    await tap('Turnout');await tap('Add');
    assert.match(await p.textContent('#mpInfo'),/1 段 · 3 接頭/);
    await check('turnout',1280,780);
    await tap('Exit');await p.waitForSelector('#modelMenu');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'guided build, running, undo, stock, persistence, free turnout');
  }catch(e){await img('failure');throw e;}finally{await browser.close();}
}
(async()=>{for(const e of ['chromium','webkit'])await run(e);})().catch(e=>{console.error(e);process.exitCode=1;});
