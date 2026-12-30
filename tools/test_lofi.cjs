// node tools/test_lofi.cjs http://127.0.0.1:8191 [screenshots]
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.argv[2]||'http://127.0.0.1:8191', out=process.argv[3];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    for(const [width,height,lang] of [[1440,900,''],[390,844,''],[320,568,'ja/'],[844,390,'en/'],[1280,720,'en/']]){
      const p=await b.newPage({viewport:{width,height},isMobile:width<900,hasTouch:true,reducedMotion:width===320?'reduce':'no-preference',serviceWorkers:'block'});
      const errors=[],loads=[];
      p.setDefaultTimeout(25000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',r=>{
        const u=r.request().url();
        if(width===844&&u.includes('lofi-cinema.js'))return r.abort();
        if(u.includes('/music/')||u.includes('youtube'))loads.push(u);
        if(u.startsWith(base+'/'))return r.continue();
        if(u.startsWith('https://api.met.no/'))return r.fulfill({json:{properties:{timeseries:[{time:new Date(Math.floor(Date.now()/3600000)*3600000).toISOString(),data:{instant:{details:{air_temperature:19}}}}]}}});
        if(u.includes('youtube'))return r.fulfill({body:'Mock'});
        return r.abort();
      });
      const snap=k=>out&&p.screenshot({path:out+'/'+width+k+'.jpg',quality:92});
      await p.goto(base+'/'+lang+'lofi/');
      await p.waitForFunction(()=>document.querySelector('#temp').textContent.includes('19'));
      await p.waitForSelector('html[data-scene=bay]');
      await p.waitForTimeout(150);await snap('');
      assert.equal(loads.length,0);
      await p.click('#watch');
      assert.equal(await p.locator('#nightTicket').getAttribute('href'),'/'+lang+'zero/');
      await p.keyboard.press('Escape');
      assert(await p.locator('#nightTicket').isHidden());
      assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth && [...document.images].every(i=>i.naturalWidth>100)));
      if(width!==844){
        await p.waitForSelector('html[data-render=rail] #rail3d');
        await p.selectOption('#camera','rear'); await p.selectOption('#camera','auto');
      }
      const scene=()=>p.locator(width===844?'#coach':'#backdrop').evaluate(e=>e.style.transform);
      const a=await scene();await p.waitForTimeout(200);
      assert.equal(a===await scene(),width===320);
      if(width!==320)await p.locator('#motion').click();
      const v=await scene();await p.waitForTimeout(220);assert.equal(v,await scene());
      for(const s of ['valley','snow','bay']){
        await p.selectOption('#theme',s);
        await p.waitForSelector('html[data-scene='+s+']');
        assert.equal(new URL(p.url()).searchParams.get('scene'),s);
        assert.equal(await p.evaluate(()=>localStorage.getItem('loungeScene')),s);
        assert(await p.evaluate(()=>document.querySelector('#screen').getBoundingClientRect().right<=innerWidth
          && [...document.images].every(i=>i.naturalWidth>100)));
        assert.equal(await p.locator('#coach img').getAttribute('src'),'/art/lofi/'+(s==='valley'?'green':'train')+'.webp');
        await snap(s);
      }
      await p.selectOption('#city','tokyo');
      assert.match(await p.textContent('#station'),/東京|Tokyo/);
      await p.click('#play');await p.waitForSelector('#play[aria-pressed=true]');
      await p.selectOption('#mix','youtube');await snap('yt');
      await p.fill('#ytURL','https://youtu.be/uoe7EuVtslY?si=discard');
      await p.click('#ytForm button');await p.waitForSelector('iframe');
      await snap('iframe');
      assert((await p.locator('iframe').boundingBox()).height>=200);
      await p.click('#ytClose');
      assert.equal(await p.locator('iframe').count(),0);
      if(width===1440){
        await p.click('#screen');
        await p.waitForSelector('#screen[aria-pressed=true]');
        await p.keyboard.press('Tab');
        await p.click('#screen');
        await p.waitForSelector('#screen[aria-pressed=false]');
      }
      if(width===390){
        await p.goto(base+'/lofi/?scene=snow');await p.waitForSelector('html[data-scene=snow]');
        await p.goto(base+'/lofi/');await p.waitForSelector('html[data-scene=snow]');
        await p.route('**/valley.webp',r=>r.abort());
        await p.selectOption('#theme','valley');
        await p.waitForSelector('#sceneryMsg button');
        assert.equal(await p.locator('html').getAttribute('data-scene'),'snow');
        await p.unroute('**/valley.webp');
        await p.click('#sceneryMsg button');await p.waitForSelector('html[data-scene=valley]');
      }
      assert.deepEqual(errors,[]);
      await p.close();
      console.log(lang,width,'OK');
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
