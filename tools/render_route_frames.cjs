// node tools/render_route_frames.cjs
// Use a frame of the actual departure animation for cards that show cab
// equipment. Both the route shelf and the loading preview use this frame.
'use strict';
const {chromium}=require('playwright');
const {readFileSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const art=join(__dirname,'../art');
const frames={tamsui:[.52,.5,.96],airport:[.52,.5,.96],haneda:[.58,.53,.86],keikyu:[.52,.52,.96]};
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    await page.addScriptTag({path:join(__dirname,'../js/rail-scene.js')});
    for(const [key,camera] of Object.entries(frames)){
      const source=readFileSync(join(art,key+'.webp')).toString('base64');
      const frame=await page.evaluate(async({key,source,camera:[cx,cy,zoom]})=>{
        const image=new Image();
        image.src='data:image/webp;base64,'+source;
        await image.decode();
        if(!lobbyFitting(key))throw Error('No cab equipment on '+key);
        const canvas=document.createElement('canvas');
        canvas.width=240;canvas.height=156;
        const ctx=canvas.getContext('2d',{alpha:false});
        const scale=canvas.height/(image.naturalHeight*zoom);
        ctx.imageSmoothingQuality='high';
        ctx.setTransform(scale,0,0,scale,120-cx*image.naturalWidth*scale,78-cy*image.naturalHeight*scale);
        railArtwork(image,key)(ctx,'clear',0);
        return canvas.toDataURL('image/webp',.91);
      },{key,camera,source});
      assert(frame.startsWith('data:image/webp;base64,')&&frame.length>6000,key);
      const file=join(art,'thumbs',key+'.webp');
      writeFileSync(file,Buffer.from(frame.split(',')[1],'base64'));
      console.log(file);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
