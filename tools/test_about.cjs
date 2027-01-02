// node tools/test_about.cjs http://127.0.0.1:8191 [screenshot-directory]
// Never contact YouTube. Test the click boundary using a stand-in iframe.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {join} = require('node:path');
const {existsSync} = require('node:fs');
const [origin='http://127.0.0.1:8191',out] = process.argv.slice(2);
if(!['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname))throw Error('Local tests only');
(async()=>{
  const b = await chromium.launch({channel:'chrome'});
  try {
    for(const lang of ['zh','en','ja']){
      const prefix=lang==='zh'?'':'/'+lang;
      const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      const outside=[],errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
      p.setDefaultTimeout(6500);
      await p.route('**/*',r=>{
        if(r.request().url().startsWith(origin+'/'))return r.continue();
        outside.push(r.request().url());
        return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Test player</title>'});
      });
      await p.goto(origin+prefix+'/about/');
      await p.locator('.enhanced').waitFor();
      await p.locator('.lead.playing').waitFor();
      const film=p.locator('.lead video');
      await p.waitForFunction(()=>document.querySelector('.lead video.ready')?.currentTime>0);
      assert.ok(await film.evaluate(v=>v.muted&&v.loop&&v.currentSrc.endsWith('kanda-848.mp4')));
      await p.tap('#motion');
      assert.ok(await film.evaluate(v=>v.paused));
      assert.ok(await p.locator('body.paused').count());
      const motion=selector=>p.locator(selector).first().evaluate(el=>getComputedStyle(el).animationPlayState);
      assert.equal(await motion('.motes i'),'paused');
      await p.tap('#motion');
      assert.equal(await p.locator('body.paused').count(),0);
      assert.equal(await motion('.motes i'),'running');
      const snap=async key=>{if(out)await p.screenshot({path:join(out,lang+'-'+key+'.jpg'),quality:93});};
      const widths=[320,360,375,390,430,568,710,768,1160,1440];
      for(const width of widths){
        await p.setViewportSize({width,height:844});
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,lang+' '+width);
        assert.ok(await p.locator('h1 strong').evaluate(el=>el.clientHeight<1.1*parseFloat(getComputedStyle(el).lineHeight)),lang+' headline '+width);
        if(width<=710){
          const layout=await p.evaluate(()=>{
            const box=el=>el.getBoundingClientRect();
            const gutter=box(document.querySelector('header')).left;
            const blocks=[...document.querySelectorAll('.lead .intro,.reading,footer')];
            const nav=[...document.querySelectorAll('.lead nav a')].map(box);
            return {
              prose:getComputedStyle(document.querySelector('#views p')).textAlign!=='justify',
              aligned:gutter>=16 && blocks.every(el=>Math.abs(box(el).left-gutter)<1 && Math.abs(innerWidth-box(el).right-gutter)<1),
              caption:box(document.querySelector('.lead figcaption')).bottom < box(document.querySelector('.lead .intro')).top,
              actions:nav.length===4 && nav.every(r=>r.height>=44 && Math.abs(r.top-nav[0].top)<2),
              cab:['img','video'].every(tag=>{const el=document.querySelector('.lead '+tag);return box(el).width===innerWidth&&box(el).height>=315&&getComputedStyle(el).objectFit==='cover'})
            };
          });
          assert.deepEqual(layout,{prose:true,aligned:true,caption:true,actions:true,cab:true},lang+' phone layout '+width+' '+JSON.stringify(layout));
        }
        if([320,390,1440].includes(width))await snap('about'+width);
      }
      const links=await p.locator('a[href^="/"]').evaluateAll(as=>as.map(a=>new URL(a.href).pathname));
      for(const path of links){
        assert.ok(path.startsWith(prefix+'/'),path);
        assert.ok(existsSync(join(__dirname,'..',path,'index.html')),path);
      }
      const credit = p.locator('#credits');
      assert.equal(await credit.locator('.byline').count(),1);
      const line = await credit.locator('.byline').textContent();
      assert.ok(line.includes('蔡宗霖') && line.includes(lang==='en'?'Sheng-Shan Chen':'陳勝舢') && line.includes('© 2026–2027'));
      const hrefs = await credit.locator('a').evaluateAll(items=>items.map(a=>a.getAttribute('href')));
      for(const target of [prefix+'/report/',prefix+'/privacy/',prefix+'/thanks/','https://github.com/stwater20/train',
        'https://www.twitch.tv/xiexiegoodboy','https://sectools.tw/tools','https://sectools.tw'+(lang==='en'?'/en':'')+'/support']){
        assert.ok(hrefs.includes(target),target);
      }
      assert.equal(await p.locator('footer a[data-site-version]').count(),1);
      assert.equal(await p.locator('#practice .ride').getAttribute('href'),prefix+'/hualien/');
      assert.equal(await p.locator('#practice kbd').count(),4);
      assert.equal(await p.locator('#explore .ride').getAttribute('href'),prefix+'/games/');
      await p.setViewportSize({width:390,height:844});
      for(const button of await p.locator('.contact button').all()) {
        await button.tap();
        assert.equal(await p.locator('.stills figure:visible').count(),1);
        await p.locator('.stills figure:visible img').evaluate(im=>im.decode());
      }
      const cross=p.locator('.crossing');
      await cross.evaluate(el=>el.scrollIntoView({block:'center'}));
      await p.locator('.crossing.playing').waitFor();
      assert.equal(await motion('.motes i'),'paused');
      assert.equal(await motion('.trainpass'),'running');
      assert.ok(await film.evaluate(v=>v.paused));
      if(out)await cross.screenshot({path:join(out,lang+'-bridge.jpg'),quality:94});
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.locator('body.paused').waitFor();
      assert.equal(await motion('.trainpass'),'paused');
      await p.tap('nav a[href="#evolution"]');
      for(let i=0;i<5;i++){
        const frame=p.locator('.frames figure:visible');
        assert.equal(await frame.getAttribute('id'),'pair'+(i+1));
        await frame.locator('img').evaluateAll(images=>Promise.all(images.map(im=>im.decode())));
        await frame.locator('.pair-status').waitFor({state:'hidden'});
        if(!i)await snap('album');
        await frame.locator('input').focus();
        await p.keyboard.press('ArrowRight');
        assert.equal(await frame.evaluate(f=>f.style.getPropertyValue('--split')),'51%');
        for(const pos of ['0','100','50']){
          await frame.locator('[data-pos="'+pos+'"]').tap();
          assert.equal(await frame.locator('input').inputValue(),pos);
        }
        await p.tap('[data-step="1"]');
      }
      await p.tap('nav a[href="#shorts"]');
      await p.locator('.reel img').evaluateAll(images=>Promise.all(images.map(im=>im.decode())));
      await snap('shorts');
      assert.deepEqual(outside,[]);
      assert.equal(await p.locator('iframe').count(),0);
      for(const id of ['uoe7EuVtslY','Msi_5xJDEtM']){
        const expected='https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1';
        await Promise.all([p.waitForRequest(expected), p.tap('[data-short="'+id+'"]')]);
        await p.locator('iframe[src="'+expected+'"]').waitFor();
        assert.equal(outside.at(-1),expected);
        assert.equal(await p.locator('a[href="https://www.youtube.com/shorts/'+id+'"]').count(),1);
      }
      assert.equal(outside.length,2);
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.goto(origin+prefix+'/about/');
      await p.locator('.lead.playing').waitFor();
      assert.ok(await film.evaluate(v=>!v.src&&v.paused));
      assert.ok(await p.locator('.lead img').evaluate(i=>i.naturalWidth>0));
      await p.route('**/art/about/*.mp4',route=>route.abort());
      await p.tap('#motion');
      await p.waitForFunction(()=>!!document.querySelector('.lead video').error);
      assert.equal(await p.locator('.lead video.ready').count(),0);
      assert.ok(await p.locator('.lead img').evaluate(i=>i.naturalWidth>0));
      assert.deepEqual(errors,[]);
      await p.close();
      console.log(lang,widths.length,'widths, links, scenes, comparisons and 2 on-demand players passed');
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
