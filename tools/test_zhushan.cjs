// node tools/test_zhushan.cjs [origin] [optional screenshot directory] [--3d]
// Use a separate browser profile. Only the weather die is fixed for these runs.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const real=process.argv.includes('--3d');
const [base='http://127.0.0.1:8367',out]=process.argv.slice(2).filter(a=>a!=='--3d');
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block',acceptDownloads:true});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/shader error|ReferenceError|TypeError/i.test(m.text()))errors.push(m.text().slice(0,160));});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    const get=s=>page.locator(s);
    const snap=async name=>{if(out)await page.screenshot({path:out+'/'+name+'.png'});};
    const count=()=>page.evaluate(()=>load('cabZhushanMisses',0));
    async function visit(path,engine=false){
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#ovGo');
      await page.evaluate(engine=>{
        sfxOn=voiceOn=false;
        if(!engine){frame=()=>{};prepareCab=async()=>true;}
        const start=window.zhushan?.depart;
        if(!start)return;
        window.roll=.999;
        window.zhushan.depart=()=>{
          const random=Math.random;
          try{Math.random=()=>window.roll;start();}
          finally{Math.random=random;}
        };
      },engine);
    }
    async function begin(selector,engine=false){
      await get(selector).click();
      await page.waitForFunction(()=>S.phase==='run'&&!loadingCab,{},{timeout:55000});
      if(engine){
        await page.waitForSelector('#loading',{state:'hidden',timeout:45000});
        assert.equal(await page.evaluate(()=>{frame=()=>{};return !!R3&&!!R3x.alpine;}),true);
        console.log('3D scenery loaded');
      }
    }
    async function arrive(auto=false,miss=false){
      await page.evaluate(({auto,miss})=>{
        if(auto){
          for(let i=0;i<51000&&S.phase==='run';i++){tourDrive();step(1/30);}
          return;
        }
        // Exercise the real door interlock, dwell, scoring and terminal check.
        for(let i=S.next;i<STATIONS.length&&S.phase==='run';i++){
          const station=STATIONS[i];
          S.pos=station.pos+(miss&&i===STATIONS.length-1?16:0);
          S.t=station.arr;S.v=0;S.notch=S.eff=-4;
          S.depOK=true;S.depHold=0;
          if(S.pos===station.pos)action();
          for(let n=0;n<400&&S.phase==='run'&&S.next===i;n++)step(.05);
        }
      },{auto,miss});
      assert.equal(await page.evaluate(()=>S.phase),'end');
      if(!miss)assert.ok(await get('#sunriseFilm').isVisible());
    }
    async function film(sunny){
      const before=await page.evaluate(()=>[S.score,S.t,S.log.length,localStorage.getItem('cabZhushanMisses')]);
      assert.equal(await page.evaluate(()=>S.sunrise.clear),sunny);
      const label=sunny?'sun':'cloud';
      const start=Date.now();
      await get('#sunriseFilm').click();
      await get('#zhushanLookout[open]').waitFor();
      console.log('Opened',label,Date.now()-start,'ms');
      await page.waitForFunction(()=>+$('zsTime').value>0);
      await get('#zsPause').click();
      const sample=async t=>page.evaluate(t=>{
        const input=$('zsTime');input.value=t;input.dispatchEvent(new Event('input'));
        const c=$('zhushanLookout').querySelector('canvas'),g=c.getContext('2d');
        const p=g.getImageData(Math.floor(c.width*.45),Math.floor(c.height*.14),Math.floor(c.width*.1),Math.floor(c.height*.3)).data;
        let bright=0;
        for(let i=0;i<p.length;i+=4)if(p[i]>248&&p[i+1]>224&&p[i+2]>130)bright++;
        return bright;
      },t);
      const early=await sample(0),late=await sample(19);
      console.log('Bright pixels:',early,late);
      assert.ok(early<100);
      assert.equal(late>500,sunny);
      await snap(label+'-film');
      if(out&&sunny){
        for(const t of [5,9,15,18,24]){
          await sample(t);
          const jpeg=await page.evaluate(()=>$('zhushanLookout').querySelector('canvas').toDataURL('image/jpeg',.97).split(',')[1]);
          fs.writeFileSync(out+'/zhushan-'+t+'.jpg',Buffer.from(jpeg,'base64'));
        }
      }
      const [download]=await Promise.all([page.waitForEvent('download'),get('#zsPhoto').click()]);
      assert.equal(download.suggestedFilename(),'Zhushan-'+(sunny?'sunrise':'clouds')+'.png');
      assert.equal(await get('#zsMagic').isVisible(),!sunny);
      if(!sunny){
        assert.equal(await get('#zsScore').getAttribute('src'),null);
        await get('#zsMagic').click();
        await page.waitForFunction(()=>+$('zsTime').value<2);
        assert.equal(await get('#zsMagic').isVisible(),false);
        assert.equal(await get('#zsMusic').getAttribute('aria-pressed'),'false','respect disabled game audio');
        await get('#zsMusic').click();
        await page.waitForFunction(()=>!$('zsScore').paused&&$('zsScore').currentTime>.1);
        await get('#zsPause').click();
        assert.equal(await page.evaluate(()=>$('zsScore').paused),true);
        await sample(8.7);await snap('meteor');
        assert.ok(await sample(16) > 500,'the meteor must become a sun');
        assert.ok(await page.evaluate(()=>Math.abs($('zsScore').currentTime-16)<.1));
        assert.equal(await page.evaluate(()=>S.sunrise.clear),false);
        assert.equal(await count(),1);
        const [picture]=await Promise.all([page.waitForEvent('download'),get('#zsPhoto').click()]);
        assert.equal(picture.suggestedFilename(),'Zhushan-magic.png');
        await get('#zsReplay').click();
        await page.waitForFunction(()=>!$('zsScore').paused&&$('zsScore').currentTime<2);
        await get('#zsMusic').click();
        assert.equal(await page.evaluate(()=>$('zsScore').paused),true);
        await get('#zsExit').click();
        await get('#zhushanLookout').waitFor({state:'detached'});
        await get('#sunriseFilm').click();
        await get('#zsMagic').waitFor();
      }
      await get('#zsReplay').click();
      await page.waitForFunction(()=>+$('zsTime').value<5);
      await get('#zsPause').click();
      assert.equal(await sample(19),late);
      await page.keyboard.press('Escape');
      await get('#zhushanLookout').waitFor({state:'detached'});
      assert.deepEqual(await page.evaluate(()=>[S.score,S.t,S.log.length,localStorage.getItem('cabZhushanMisses')]),before);
      await get('#sunriseFilm').click();
      await get('#zsExit').click();
      await get('#zhushanLookout').waitFor({state:'detached'});
      assert.deepEqual(await page.evaluate(()=>[S.score,S.t,S.log.length,localStorage.getItem('cabZhushanMisses')]),before);
    }
    const forecast=async pct=>assert.equal(await get('#sunriseForecast b').textContent(),pct+'%');
    // Start with a saved cloudy trip. A preview is always clear and never
    // consumes the stored chance. Replay, closing and refreshing are safe.
    const goto=path=>page.goto(base+path,{waitUntil:'domcontentloaded'});
    await goto('/alishan/?weather=dawn');
    assert.equal(await get('#zhushanInvite').count(),0);
    await page.evaluate(()=>save('cabZhushanMisses',1));
    await goto('/alishan/?weather=dawn&cinema=sunrise');
    await get('#zhushanLookout[open]').waitFor();
    assert.equal(await get('#zsExit').innerText(),'前往日出列車');
    await page.waitForFunction(()=>+$('zsTime').value>0);
    await get('#zsPause').click();
    assert.ok(await page.evaluate(()=>S.phase==='title'&&!S.sunrise&&!R3));
    await snap('preview');
    await get('#zsExit').click();
    await get('#zhushanLookout').waitFor({state:'detached'});
    assert.equal(page.url(),base+'/alishan/?weather=dawn');
    await forecast(80);assert.equal(await count(),1);
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await get('#zhushanLookout').count(),0);
    // A browser that requires a gesture still offers the entire musical cue.
    await page.addInitScript(()=>{
      if(new URLSearchParams(location.search).get('cinema')!=='magic')return;
      const play=HTMLMediaElement.prototype.play;
      let first=true;
      HTMLMediaElement.prototype.play=function(){
        if(this.id==='zsScore'&&first){
          first=false;
          return Promise.reject(new DOMException('Gesture required','NotAllowedError'));
        }
        return play.call(this);
      };
    });
    await goto('/alishan/?weather=dawn&cinema=magic');
    await get('#zsListen').click();
    await page.waitForFunction(()=>!$('zsScore').paused&&$('zsScore').currentTime>.2);
    assert.ok(await page.evaluate(()=>Math.abs($('zsScore').duration-26)<.1&&Math.abs($('zsScore').currentTime-$('zsTime').value)<.3));
    await get('#zsExit').click();
    await get('#zhushanLookout').waitFor({state:'detached'});
    assert.equal(await count(),1);
    console.log('Gesture fallback and magic preview with synchronised music passed.');
    await goto('/?vs=450A');
    assert.equal(await get('#zhushanInvite').count(),0);
    // Check the real first visit in each edition, including two phone layouts.
    for(const [prefix,width,height] of [['',1280,720],['en/',320,568],['ja/',844,390],['',390,844]]){
      await page.evaluate(()=>localStorage.removeItem('cabZhushanInvite'));
      await page.setViewportSize({width,height});
      await goto('/'+prefix);
      await get('#zhushanInvite[open]').waitFor();
      await get('#zhushanInvite img').evaluate(img=>img.decode());
      assert.ok(await get('#zhushanInvite').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight+1));
      assert.equal(await get('#zhushanInvite .zs-board').getAttribute('href'),'/'+prefix+'alishan/?weather=dawn');
      await snap('invite-'+width);
      if(width===390){
        await get('#zhushanInvite .zs-board').click();
        await page.waitForURL(base+'/alishan/?weather=dawn');
        await forecast(80);
      }else if(width===320)await page.keyboard.press('Escape');
      else await get('#zhushanInvite button').click();
      await get('#zhushanInvite').waitFor({state:'detached'});
      await page.goto(base+'/',{waitUntil:'load'});
      await get('.lobby').waitFor();
      assert.equal(await get('#zhushanInvite').count(),0);
      if(width===844)await snap('landscape-lobby');
      await get('.pick-line').click();await get('#lobbyDialog[open]').waitFor();
    }
    console.log('Direct preview, saved chance, one-time home invitation, deep links and boarding passed.');
    await page.setViewportSize({width:1280,height:720});
    await page.evaluate(()=>localStorage.removeItem('cabZhushanMisses'));
    await visit('/alishan/?weather=dawn',real);await forecast(60);
    await snap('departure');
    await get('[data-dialog=env]').click();
    await get('.lobby-choice[data-env=mist]').click();
    assert.equal(await get('#sunriseForecast').count(),0);
    await get('[data-dialog=env]').click();
    await get('.lobby-choice[data-env=dawn]').click();
    await forecast(60);await begin('#ovGo',real);
    assert.equal(await count(),0);
    await arrive();
    assert.equal(await count(),1);
    assert.ok(await page.evaluate(()=>!!load('cabAch',{}).sunrise),'SL-31 still unlocks on schedule');
    await snap('cloud-card');
    await film(false);
    assert.equal(await get('#sunriseNext b').textContent(),'80%');
    await begin('#ovGo');
    await arrive(false,true);assert.equal(await count(),1);
    assert.equal(await get('#sunriseFilm').count(),0);
    await page.setViewportSize({width:390,height:844});
    await visit('/en/alishan/?trip=sunrise&weather=dawn');await forecast(80);
    await begin('#ovRide');await arrive(true);assert.equal(await count(),2);
    await snap('en-cloud-card');
    await get('#ovTitle').click();await forecast(100);
    await snap('en-forecast');
    await visit('/ja/alishan/?weather=dawn');await forecast(100);
    await begin('#ovFilm');
    await page.evaluate(()=>{
      const was=S.sunrise;
      $('filmStation').value='1';$('filmStation').onchange();
      if(S.sunrise!==was)throw Error('Weather changed during seek');
    });
    await arrive(true);assert.equal(await count(),0);await snap('ja-sun-card');
    await film(true);
    await get('#ovTitle').click();await forecast(60);
    await page.setViewportSize({width:1600,height:900});
    await visit('/alishan/?weather=dawn');await forecast(60);
    await page.evaluate(()=>window.roll=.59);
    await begin('#ovTour');await arrive(true);
    await snap('sun-card');await film(true);
    assert.equal(await count(),0);
    await visit('/alishan/?trip=shenmu&weather=dawn');
    assert.equal(await get('#sunriseForecast').count(),0);
    await begin('#ovTour');await arrive(true,true);
    assert.equal(await get('#sunriseFilm').count(),0);
    await visit('/alishan/?weather=dawn');
    assert.equal(await page.evaluate(async()=>{await startGame(false,{mode:'practice',stop:2});return !!S.sunrise;}),false);
    await visit('/alishan/?weather=clear');
    assert.equal(await get('#sunriseForecast').count(),0);
    await begin('#ovGo');await arrive(false,true);
    assert.equal(await get('#sunriseFilm').count(),0);
    assert.equal(await count(),0);
    assert.deepEqual(errors,[]);
    console.log('Zhushan departures, streak, routes, driving, passenger, cinema, playback, photos and exclusions passed.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
