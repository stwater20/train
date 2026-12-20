// Raster export for the same browser engine used by the game tests.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
  const dir=path.resolve(__dirname,'../icons');
  const logo=fs.readFileSync(path.join(dir,'icon.svg'),'utf8');
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage();
    for(const [file,size] of [['icon-192',192],['icon-512',512],['favicon-32',32],['apple-touch-icon',180],['icon-maskable-512',512]]){
      const full=file.includes('maskable')||file.includes('apple');
      let svg=full?logo.replace('rx="15"','rx="0"'):logo;
      if(file.includes('maskable'))svg=svg.replace('<g>', '<g transform="translate(8 8) scale(.75)">');
      await p.setViewportSize({width:size,height:size});
      await p.setContent('<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>'+svg);
      await p.screenshot({path:path.join(dir,file+'.png'),omitBackground:true});
    }
  }finally{await browser.close();}
})();
