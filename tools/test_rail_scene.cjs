// node tools/test_rail_scene.cjs http://127.0.0.1:8128
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
const lines=['enoden','hualien','pingxi','keikyu','tamsui','airport','alishan','keiyo','haneda','shinkansen','yamanote','chuo','thsr'];
async function checkRouteShelf(browser){
  const p=await browser.newPage({locale:'zh-TW',isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const client=await p.context().newCDPSession(p);
  const send=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  const shelf=p.locator('.line-shelf');
  const offset=()=>shelf.evaluate(el=>el.scrollLeft);
  const swipe=async direction=>{
    const rect=await shelf.boundingBox();
    const y=rect.y+rect.height*.42;
    const finger=step=>[{x:rect.x+rect.width*(.5+direction*(.29-.058*step)),y}];
    await send('touchStart',finger(0));
    for(let n=1;n<=10;n++)await send('touchMove',finger(n));
    await send('touchEnd',[]);
    await p.waitForTimeout(550); // Allow native momentum and scroll snap to settle.
  };
  for(const [width,height] of [[320,568],[390,844],[844,390]]){
    await p.setViewportSize({width,height});
    await p.goto(base+'/',{waitUntil:'domcontentloaded'});
    if(await p.locator('#skipHomeIntro').isVisible()) await p.locator('#skipHomeIntro').tap();
    await shelf.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await p.locator('.shelf-position:visible').waitFor({timeout:5000});
    const before=await offset(),url=p.url();
    await swipe(1);
    const moved=await offset();
    assert(moved>before+50,'Cannot swipe to later lines at '+width);
    assert(await p.locator('.shelf-position i').evaluate(el=>el.getBoundingClientRect().left>el.parentElement.getBoundingClientRect().left));
    await swipe(-1);
    assert(await offset()<moved-50,'Cannot swipe back at '+width);
    assert.equal(p.url(),url,'A swipe must not open a route');
    console.log(width+'px touch route shelf OK');
  }
  await client.detach();await p.close();
}
async function run(){
  const browser=await chromium.launch({channel:'chrome'});
  try{
    await checkRouteShelf(browser);
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    page.setDefaultTimeout(10000);
    const canvas=page.locator('.landscape canvas');
    const hero=page.locator('.journey');
    const toggle=page.locator('#sceneMotion');
    const pixels=()=>canvas.evaluate(c=>c.toDataURL('image/jpeg',.74));
    const changed=async(before,expected)=>{
      await page.waitForTimeout(380);
      assert.equal((await pixels())!==before,expected,page.url());
    };
    const weather=page.locator('[data-dialog=env]');
    const select=async env=>{
      await page.locator('.lobby-choice[data-env="'+env+'"]').click();
      assert.equal(await hero.getAttribute('data-env'),env);
      assert.equal(await page.evaluate(()=>ENV.clock===BASE_CLOCK),true);
    };
    for(const line of lines){
      await page.goto(base+'/'+line+'/',{waitUntil:'domcontentloaded'});
      await canvas.waitFor();
      assert.equal(await hero.getAttribute('data-line'),line);
      if(['airport','tamsui','haneda','keikyu'].includes(line)){
        const fallback=await page.locator('.landscape').evaluate(el=>({
          preview:getComputedStyle(el).backgroundImage,
          source:getComputedStyle(el.querySelector('img')).opacity
        }));
        assert(fallback.preview.includes('/art/thumbs/'+line+'.webp')&&fallback.source==='0',line+' raw poster during load');
      }
      if(await page.evaluate(()=>japanRoute||hasIntercity)){
        const rows=await page.evaluate(async()=>{
          const menu=document.createElement('div');
          menu.innerHTML=optionsHTML('train');
          const picks=[...menu.querySelectorAll('[data-train]')];
          if(picks.length!==TRAINS[ROUTE.key].length)throw Error('Incomplete train selector');
          return Promise.all(picks.map(async pick=>{
            const img=pick.querySelector('img');
            await img.decode();
            return [pick.dataset.train,new URL(img.src).pathname];
          }));
        });
        for(const [key,path] of rows)assert.equal(path,'/art/models/'+key+'.webp',line+' '+key+' train picker');
      }
      const layout = () => page.evaluate(() => {
        const rect = q => document.querySelector(q).getBoundingClientRect();
        return rect('.line-row').top >= rect('.journey').bottom - 1 &&
          !document.querySelector('.lobby-journal,.scenery-notice,.journey-links') &&
          getComputedStyle(document.querySelector('.nav-map'),'::before').content === 'none' &&
          document.querySelectorAll('.lobby-entries a').length === 4 &&
          document.querySelectorAll('.rail-pages a').length === 8;
      });
      assert.ok(await layout(),line+' desktop catalogue');
      const footer=page.locator('.lobby footer');
      assert.equal(await footer.locator('.project-star').getAttribute('href'),'https://github.com/stwater20/train');
      assert.equal(await footer.locator('.project-gift').getAttribute('href'),'https://sectools.tw/support');
      assert.equal(await footer.locator('a[href$="/privacy-policy"]').count(),1);
      assert.equal(await page.title().then(t=>t.endsWith('SecTools.tw')),true);
      if(line==='enoden')await page.locator('.lobby-note .route-note a').first().waitFor();
      if(line==='thsr'){
        // 700T has a curved windshield. Neither reflections nor the second pair
        // of headlights should land on the white panel beside the cab.
        const sample=await canvas.evaluate(c=>{
          const img=c.parentNode.querySelector('img');
          const out=document.createElement('canvas');
          out.width=img.naturalWidth;out.height=img.naturalHeight;
          const g=out.getContext('2d',{willReadFrequently:true});
          const draw=railArtwork(img,'thsr');
          draw(g,'night',0);
          const lamp=(x,y)=>g.getImageData(x,y,1,1).data[0];
          const lights=[[957,449],[972,453],[1111,455],[1135,451]].map(p=>lamp(...p));
          const paint=lamp(1256,460);
          // The camera has settled and the shadow is past the cab at both times.
          const area=(x,y,w,h)=>g.getImageData(x,y,w,h).data;
          draw(g,'morning',7);
          const panel=area(1240,380,55,50),glass=area(1100,350,72,40);
          draw(g,'morning',9.7);
          const delta=(a,b)=>a.reduce((m,v,i)=>Math.max(m,Math.abs(v-b[i])),0);
          return {size:[out.width,out.height],lights,paint,body:delta(panel,area(1240,380,55,50)),glass:delta(glass,area(1100,350,72,40))};
        });
        assert.deepEqual(sample.size,[1672,941]);
        assert.ok(Math.min(...sample.lights)>sample.paint+60,'Headlights displaced from 700T lamp housings');
        assert.ok(sample.body<=1&&sample.glass>1&&sample.glass<25,'Unmasked or harsh 700T reflection '+JSON.stringify(sample));
      }
      if(['haneda','chuo','yamanote','shinkansen'].includes(line)){
        // The scene used to paint a different, schematic train over the poster when motion started.
        const delta=await canvas.evaluate(c=>{
          const img=c.parentNode.querySelector('img');
          if(img.naturalWidth!==2172||img.naturalHeight!==724)throw Error('Artwork no longer fits the masks');
          const thumb=document.createElement('canvas');
          thumb.width=180;thumb.height=60;
          const g=thumb.getContext('2d',{willReadFrequently:true});
          const sample=source=>{
            g.drawImage(source,0,0,180,60);
            return g.getImageData(0,0,180,60).data;
          };
          const art=sample(img),frame=sample(c);
          return art.reduce((total,v,i)=>total+Math.abs(v-frame[i]),0)/art.length;
        });
        assert.ok(delta<15,line+' initial frame differs from the lobby illustration: '+delta);
      }
      await changed(await pixels(),true);
      const loops=await page.locator('.lobby').evaluate(n=>n.getAnimations({subtree:true})
        .filter(a=>a.playState==='running'&&a.effect.getTiming().iterations===Infinity).length);
      assert.equal(loops,0,'Unexpected looping decoration on '+line);
      await toggle.click();
      await changed(await pixels(),false);
      await page.setViewportSize({width:390,height:844});
      assert.ok(await layout(),line+' mobile catalogue');
      const clip=await canvas.boundingBox();
      assert.equal(clip.width,390);
      assert.ok(clip.height>=190);
      const badge=await page.locator('.line-code').boundingBox();
      assert.ok(badge.y>=clip.y+clip.height-5,'Route label covers artwork on '+line);
      // The valley canvas matches the device density on ResizeObserver's
      // next frame. Sample the paused *mobile* canvas after it has settled.
      await canvas.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const still=await pixels();
      await weather.click();
      const options=page.locator('#lobbyPanel [data-env] canvas');
      const count={alishan:5,pingxi:8}[line]||7;
      assert.equal(await options.count(),count);
      assert.equal(await options.evaluateAll(els=>new Set(els.filter(el=>!el.hidden)
        .map(el=>el.toDataURL())).size),count,'Missing or duplicate weather previews on '+line);
      const locked=page.locator('#lobbyPanel [data-env=golden]');
      assert.equal(await locked.getAttribute('data-locked'),'true');
      await locked.click();
      assert.equal(await locked.getAttribute('aria-expanded'),'true');
      assert(await page.locator('.lock-details:visible progress').isVisible());
      assert.ok(await pixels()===still,line+' preview changed the live artwork');
      await select(line==='alishan'?'mist':'night');
      await changed(still,true);
      await changed(await pixels(),false);
      await toggle.click();
      await changed(await pixels(),true);
      await page.setViewportSize({width:1426,height:900});
      console.log(line,'motion & pause OK');
    }
    await page.goto(base+'/enoden/?weather=rain');
    await canvas.waitFor();
    assert.equal(await hero.getAttribute('data-env'),'rain');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.cabEnv_enoden)),'night');
    await page.goto(base+'/enoden/?weather=first');
    await canvas.waitFor();
    assert.equal(await hero.getAttribute('data-env'),'night','Locked weather bypassed by link');
    await page.evaluate(()=>{
      Object.defineProperty(navigator,'share',{value:async data=>window.invite=data.url});
    });
    await page.locator('#ovShareSite').click();
    assert.equal(new URL(await page.evaluate(()=>window.invite)).searchParams.get('weather'),'night');
    await weather.click();
    await select('rain');
    assert.equal(new URL(page.url()).searchParams.has('weather'),false);
    await hero.scrollIntoViewIfNeeded();
    await page.waitForTimeout(260);
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await changed(await pixels(),false);
    await hero.scrollIntoViewIfNeeded();
    await changed(await pixels(),true);
    await toggle.click();
    await page.goto(base+'/ja/enoden/');
    await canvas.waitFor();
    assert.equal(await hero.getAttribute('data-env'),'rain');
    await changed(await pixels(),false);
    await toggle.click();
    await canvas.waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('.motion-off').waitFor();
    await changed(await pixels(),false);
    await page.goto(base+'/en/hualien/');
    await canvas.waitFor();
    assert.equal(await hero.getAttribute('data-env'),'night');
    await changed(await pixels(),false);
    await toggle.click();
    await canvas.waitFor();
    await changed(await pixels(),true);
    assert.deepEqual(errors,[]);
    console.log('Weather, offscreen, reduced motion, persistence and languages OK');
  }finally{await browser.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1});
