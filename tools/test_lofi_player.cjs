// node tools/test_lofi_player.cjs — isolated markup. All requests are intercepted.
// The only audio played is the site's existing local soundtrack. No YouTube access.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require('playwright');
const read = file => readFileSync(join(__dirname, '..', file));
const origin = 'https://rail.test';
function mock(lang) {
  return '' +
    '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<button id="play"><i class="playIcon"></i><i class="pauseIcon"></i></button>' +
    '<select id="mix"><option>city</option><option>hills</option><option>coast</option><option>youtube</option></select>' +
    '<label id="volumeRow"><input id="volume" type="range" value="42"></label>' +
    '<span id="song"></span><p role="status" id="musicMsg"></p>' +
    '<section hidden id="ytBox"><form id="ytForm"><input id="ytURL"><button>Submit</button></form>' +
    '<div id="ytFrame" hidden></div><a id="ytOpen" hidden>Open</a><button id="ytClose">Close</button></section>' +
    '<script type="module">import {player} from "/js/lofi-player.js";player("' + lang + '")</script>';
}
async function check(browser, lang, width, title) {
  const p = await browser.newPage({viewport:{width,height:750},hasTouch:width<600,serviceWorkers:'block'});
  p.setDefaultTimeout(7000);
  const audio=[], players=[], unexpected=[], errors=[];
  let failOnce=false;
  p.on('pageerror',e=>errors.push(String(e)));
  await p.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin===origin){
      if(url.pathname==='/')return r.fulfill({body:mock(lang),contentType:'text/html;charset=utf-8'});
      if(url.pathname==='/js/lofi-player.js')
        return r.fulfill({body:read('js/lofi-player.js'),contentType:'text/javascript;charset=utf-8'});
      if(/^\/live\/music\/(city|coast|hills)\.mp3$/.test(url.pathname)){
        audio.push(url.pathname);
        if(failOnce){failOnce=false;return r.abort();}
        return r.fulfill({body:read(url.pathname),contentType:'audio/mpeg'});
      }
    }else if(url.origin==='https://www.youtube-nocookie.com'&&r.request().resourceType()==='document'){
      players.push(url.href);
      return r.fulfill({body:'<!doctype html><title>Mock video</title>',contentType:'text/html'});
    }
    unexpected.push(url.href);return r.abort();
  });
  await p.addInitScript(()=>{
    const Player=window.Audio;
    window.sounds=[];window.overlap=false;
    window.Audio=function(){
      const a=new Player();
      a.onplaying=()=>{
        if(sounds.some(b=>a!==b&&!b.paused)||document.querySelector('iframe'))overlap=true;
      };
      sounds.push(a);
      return a;
    };
  });
  const choose=key=>p.selectOption('#mix',key);
  const click=()=>p.click('#play');
  const playing=key=>p.waitForFunction(k=>{
    const a=sounds.at(-1);
    return a?.currentSrc.endsWith('/'+k+'.mp3')&&!a.paused&&a.currentTime>0;
  },key);
  const submit=async url=>{
    await p.fill('#ytURL',url);await p.press('#ytURL','Enter');
  };
  const assertSilent=async()=>{
    assert.ok(await p.evaluate(()=>sounds.every(a=>a.paused)));
    assert.equal(await p.getAttribute('#play','aria-pressed'),'false');
    assert.equal(await p.locator('iframe').count(),0);
  };
  await p.goto(origin+'/');
  await p.waitForSelector('#play[aria-pressed=false]');
  assert.equal(await p.innerText('#song'),title);
  await choose('coast');await choose('youtube');
  await p.fill('#ytURL','https://youtu.be/Abc12_34-xy?si=private');
  assert.ok(await p.isVisible('#ytBox'));
  assert.ok(await p.isHidden('#volumeRow'));
  assert.deepEqual(players,[]);assert.deepEqual(audio,[]);
  await p.click('#ytClose');await assertSilent();
  assert.equal(await p.inputValue('#mix'),'coast');
  assert.equal(await p.inputValue('#ytURL'),'');
  await choose('city');
  assert.equal(await p.evaluate(()=>sounds.length),0);
  await click();await playing('city');
  assert.deepEqual(await p.evaluate(()=>[sounds[0].loop,sounds[0].volume]),[true,.42]);
  await p.press('#volume','Home');assert.ok(await p.evaluate(()=>sounds[0].muted));
  await p.press('#volume','End');assert.equal(await p.evaluate(()=>sounds[0].volume),1);
  await click();await assertSilent();
  await click();await playing('city');
  assert.equal(await p.evaluate(()=>sounds.length),1,'Resume should reuse the same recording');
  await choose('hills');await playing('hills');
  await choose('coast');await playing('coast');
  assert.equal(await p.getAttribute('#play','aria-pressed'),'true');
  await choose('youtube');await assertSilent();
  assert.ok(await p.evaluate(()=>sounds.every(a=>!a.hasAttribute('src'))));
  assert.equal(await p.innerText('#song'),'YouTube');
  for(const url of ['javascript:alert(1)','https://www.youtube.com.evil.test/watch?v=Abc12_34-xy',
      'https://user@youtu.be/Abc12_34-xy','https://youtu.be/invalid',
      'https://www.youtube.com/playlist?list=PL0','file://youtube.com/watch?v=Abc12_34-xy']){
    await submit(url);
    assert.equal(await p.getAttribute('#ytURL','aria-invalid'),'true');
    assert.ok(await p.innerText('#musicMsg'));await assertSilent();
  }
  assert.deepEqual(players,[]);
  for(const [url,start] of [
    ['https://youtu.be/Abc12_34-xy?si=private&t=90',90],
    ['https://www.youtube.com/shorts/Abc12_34-xy?feature=share',0],
    ['https://m.youtube.com/watch?list=list&v=Abc12_34-xy&t=1h2m3s',3723],
    ['music.youtube.com/watch?v=Abc12_34-xy#t=45s',45],
    ['https://youtube.com/live/Abc12_34-xy',0],
    ['https://www.youtube-nocookie.com/embed/Abc12_34-xy?start=9&foo=private',9]
  ]){
    const loaded=p.waitForRequest(r=>r.url().startsWith('https://www.youtube-nocookie.com/'));
    await submit(url);const request=await loaded;
    const viewer=new URL(request.url());
    assert.equal(viewer.pathname,'/embed/Abc12_34-xy');
    assert.equal(Number(viewer.searchParams.get('start')),start);
    assert.ok(!viewer.href.includes('private'));
    assert.equal(await p.locator('iframe').count(),1);
    assert.ok(await p.isVisible('#ytFrame iframe'));
    assert.equal(await p.inputValue('#ytURL'),'');
    assert.equal(await p.innerText('#musicMsg'),'');
    assert.equal(await p.getAttribute('#ytOpen','href'),
      'https://www.youtube.com/watch?v=Abc12_34-xy'+(start?'&t='+start+'s':''));
  }
  await p.click('#ytClose');await assertSilent();
  assert.equal(await p.inputValue('#mix'),'coast');
  assert.equal(await p.getAttribute('#ytOpen','href'),null);
  assert.ok(await p.isHidden('#ytBox'));
  await choose('youtube');await submit('https://youtu.be/YX-123abc_0');
  await click();await playing('coast');
  assert.equal(await p.locator('iframe').count(),0);
  if(lang==='zh'){
    await click();failOnce=true;await choose('hills');await click();
    await p.waitForFunction(()=>document.querySelector('#musicMsg').textContent.includes('無法播放'));
    await assertSilent();
    await click();await playing('hills');
    // A pending play promise must not overwrite the next selection on rejection.
    await p.evaluate(()=>{
      const button=document.getElementById('play');
      button.click();
      sounds.at(-1).play=()=>new Promise((_,reject)=>window.rejectOld=reject);
      button.click();
      const select=document.getElementById('mix');
      select.value='city';
      select.dispatchEvent(new Event('change'));
    });
    await playing('city');
    await p.evaluate(()=>window.rejectOld(new Error('superseded')));
    assert.equal(await p.innerText('#musicMsg'),'');
    assert.equal(await p.getAttribute('#play','aria-pressed'),'true');
  }
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await assertSilent();
  assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length,overlap]),[0,0,false]);
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  await p.close();
  console.log(lang,width,'local loop, pause, source changes, link validation, private embed, silent close OK');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try{
    await check(browser,'zh',390,'站前午後');
    await check(browser,'en',1280,'Station Lo-fi');
    await check(browser,'ja',320,'駅前の午後');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
