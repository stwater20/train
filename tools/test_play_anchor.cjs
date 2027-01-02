// Mirror the live site's delayed mobile anchor without requesting any ads.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const dir=process.argv[3],base='http://127.0.0.1:'+Number(process.argv[2]||8926);
if(dir)require('node:fs').mkdirSync(dir,{recursive:true});
async function run(engine){
  const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW'});
  p.setDefaultTimeout(12000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  async function shot(name){
    if(dir)await p.screenshot({path:dir+'/'+engine.name()+'-'+name+'.png',scale:'css'});
  }
  async function check(selector){
    await p.waitForFunction(q=>{
      const el=document.querySelector(q),r=el?.getBoundingClientRect();
      return r?.height&&r.top>=0&&r.bottom<=innerHeight-150;
    },selector);
  }
  try{
    for(const [lang,width,height] of [['en/',320,568],['ja/',375,667],['',390,844]]){
      await p.setViewportSize({width,height});
      await p.goto(base+'/'+lang+'n-gauge/');
      await p.waitForSelector('#ngFilm.ready');
      await p.evaluate(()=>{
        const ad=document.createElement('ins');
        ad.className='adsbygoogle';ad.dataset.anchorStatus='displayed';
        ad.style.cssText='display:block;position:fixed;inset:auto 0 0;height:124px;background:#fff;z-index:99999';
        document.body.append(ad);document.body.style.paddingBottom='149px';
      });
      await check('.ngMore');await check('.ngCopy [data-ng=model]');
      await p.waitForTimeout(800);await shot('hero-'+width);
    }
    await p.tap('.ngMore');await p.waitForFunction(()=>scrollY>0);
    await p.locator('.ngMode:has([data-ng=expo])').tap();await p.waitForSelector('#mxCanvas[aria-busy=false]');
    await check('#modelExpo');await shot('expo');
    await p.tap('#mxClose');
    await p.tap('.ngCopy [data-ng=model]');
    const game=p.frameLocator('#ngGame');
    await game.locator('#modelCanvas[aria-busy=false]').waitFor();
    await check('#ngGame');await shot('drive');
    await p.evaluate(()=>location.hash='google_vignette');
    await p.waitForTimeout(100);
    assert.equal(await p.locator('#ngGame').count(),1);
    await p.evaluate(()=>{
      document.querySelector('ins').style.inset='0 0 auto';
      document.body.style.padding='149px 0 0';
    });
    await p.waitForFunction(()=>document.getElementById('ngGame').getBoundingClientRect().top>=150);
    await shot('top');
    await p.evaluate(()=>{
      document.querySelector('ins').remove();
      document.body.style.padding='';
    });
    await p.waitForFunction(()=>document.getElementById('ngGame').getBoundingClientRect().height===innerHeight);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'3 languages, 124px bottom and top anchors, exhibition, driving and resize');
  }finally{await b.close();}
}
(async()=>{for(const e of [chromium,webkit])await run(e);})().catch(e=>{console.error(e);process.exitCode=1});
