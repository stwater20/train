// node tools/make_express_posters.cjs — reuse a still frame for route cards and the no-motion fallback.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({locale:'ja-JP'});
    await page.addScriptTag({path:path.resolve(__dirname,'../js/rail-scene.js')});
    for(const key of ['haneda','chuo','yamanote','shinkansen']){
      const data=await page.evaluate(key=>{
        const canvas=document.createElement('canvas');
        canvas.width=1500;canvas.height=500;
        const draw=railArtwork({naturalWidth:canvas.width,naturalHeight:canvas.height},key);
        draw(canvas.getContext('2d'),'morning',5);
        return canvas.toDataURL('image/webp',.93);
      },key);
      fs.writeFileSync(path.resolve(__dirname,'../art/'+key+'.webp'),Buffer.from(data.split(',')[1],'base64'));
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
