// Regenerate locally from the repo's own meshes. No external image requests.
// NODE_PATH=... node tools/render_models.cjs http://127.0.0.1:8161 [train keys...]
const {chromium}=require('playwright');
const {join}=require('node:path');
const {writeFileSync,mkdirSync}=require('node:fs');
const assert=require('node:assert/strict');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8161').origin;
const requested=process.argv.slice(3);
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const dir=join(__dirname,'../art/models');mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:800},serviceWorkers:'block'});
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin!==origin||r.request().resourceType()==='image')return r.abort();
      if(u.pathname==='/js/model-shelf.js')return r.fulfill({contentType:'application/javascript',body:''});
      return r.continue();
    });
    page.on('pageerror',e=>console.error(e));
    await page.goto(origin+'/trains/models/');
    await page.addStyleTag({content:'#scene{width:960px;height:540px} #viewer{display:block}'});
    const keys=await page.evaluate(()=>{
      const panel=document.getElementById('scene');
      const c=document.getElementById('display');
      const create=c.getContext.bind(c);
      c.getContext=(type,opts)=>create(type,{...opts,preserveDrawingBuffer:true});
      window.stage=modelStage(panel,undefined,{poster:true});
      window.rows=JSON.parse(document.getElementById('modelData').textContent);
      return rows.map(r=>r.key);
    });
    for(const key of requested)assert(keys.includes(key),'Unknown gallery model '+key);
    for(const key of requested.length?requested:keys){
      const [poster,og]=await page.evaluate(async key=>{
        await stage.show(rows.find(r=>r.key===key));
        const c=document.querySelector('#display');
        const preview=c.toDataURL('image/webp',.92);
        if(key!=='emu800')return [preview];
        const dest=document.createElement('canvas');dest.width=1200;dest.height=630;
        const ctx=dest.getContext('2d');
        ctx.drawImage(document.getElementById('land'),0,0,1200,630);
        ctx.shadowColor='#21374050';ctx.shadowBlur=16;ctx.shadowOffsetY=20;
        ctx.drawImage(c,58,15,1084,610);
        return [preview,dest.toDataURL('image/jpeg',.94)];
      },key);
      assert(poster.startsWith('data:image/webp;base64,')&&poster.length>9000,key);
      writeFileSync(join(dir,key+'.webp'),Buffer.from(poster.split(',')[1],'base64'));
      if(og)writeFileSync(join(__dirname,'../og/models.jpg'),Buffer.from(og.split(',')[1],'base64'));
      console.log(key,poster.length);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
