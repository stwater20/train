// node tools/test_play_import.cjs [local play server port] [screenshot directory]
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {chromium,webkit}=require('playwright');
const url='http://127.0.0.1:'+Number(process.argv[2]||8787)+'/live/play/#model=';
const dir=process.argv[3];
if(dir)mkdirSync(dir,{recursive:true});

async function run(engine,code){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    const p=await browser.newPage({viewport:{width:320,height:568},deviceScaleFactor:2,isMobile:true,
      hasTouch:true,locale:'zh-TW',serviceWorkers:'block'});
    p.setDefaultTimeout(12000);
    const errors=[],edits=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('websocket',s=>s.on('framesent',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='layout'&&!['join','leave'].includes(m.action))edits.push(m.action);
    }));
    const items=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('rail-table-work-v1/'))
      .map(k=>JSON.parse(localStorage.getItem(k))));
    const shot=async label=>{
      const body=p.locator('#modelSave .msBody');
      assert.equal(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true,label+' overflow');
      if(dir)await p.screenshot({path:dir+'/'+engine.name()+'-'+label+'.png',scale:'css'});
    };
    const name='山中湖 <試走> 07';
    const preview=p.locator('#modelIncoming');
    const first=preview.locator('button').first();
    await p.goto(url+code);
    await first.waitFor();
    assert.equal(await first.textContent(),'存到作品庫');
    assert.equal(await first.getAttribute('data-op'),'import');
    assert.equal(await preview.locator('[data-op=load]').textContent(),'在新室開啟');
    assert.equal(await p.isVisible('#modelSaveNow'),false);
    assert.equal(await p.isVisible('#modelShareNow'),false);
    await shot('preview');
    await p.fill('#modelImportName','  '+name+'  ');
    await p.evaluate(()=>{
      // A denied write must not dismiss the preview or discard the name.
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k.startsWith('rail-table-work-v1/')){
          Storage.prototype.setItem=original;
          throw new DOMException('Full','QuotaExceededError');
        }
        return original.call(this,k,v);
      };
    });
    await first.tap();
    assert.match(await p.innerText('#modelSaveStatus'),/儲存失敗/);
    assert.equal((await p.inputValue('#modelImportName')).trim(),name);
    await p.press('#modelImportName','Enter');
    await p.waitForSelector('#modelSaveList article');
    assert.equal(await p.innerText('#modelSaveList strong'),name);
    assert.equal(await preview.locator('article').count(),0);
    assert.deepEqual((await items()).map(({name,code})=>({name,code})),[{name,code}]);
    await shot('saved');
    await p.tap('#modelDeskSummary');
    await p.fill('#modelSaveName','本來的桌面');
    await p.tap('#modelSaveNow');
    const original=(await items()).find(i=>i.name==='本來的桌面');
    assert.ok(original&&original.code!==code,'current board must be separate from imported work');
    await p.setViewportSize({width:568,height:320});
    await p.goto('about:blank');
    await p.goto(url+'valley');
    await first.waitFor();
    await shot('landscape');
    await first.tap();
    assert.equal((await items()).length,3);
    assert.match(await p.innerText('#modelSaveList'),/花谷夜行/);
    assert.deepEqual(edits,[]);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'PASS named blueprint copy, denied storage, current board, example');
  }finally{await browser.close();}
}
(async()=>{
  const {createLayout,editLayout,MAX_ROWS}=await import('../live/play/layout.mjs');
  const {encodeBlueprint}=await import('../live/play/blueprint.mjs');
  const board=createLayout(0);
  for(let rows=12;rows<=MAX_ROWS;rows+=4)
    assert.equal(editLayout(board,'builder',{action:'expand',rows,revision:board.revision,loop:true}),undefined);
  const code=encodeBlueprint(board);
  for(const engine of [chromium,webkit])await run(engine,code);
})().catch(e=>{console.error(e);process.exitCode=1;});
