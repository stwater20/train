// node tools/test_end_cards.cjs [base URL] [optional screenshot directory/]
// 五種結算畫面都有小額贊助提醒，重玩按鈕可用，淺色與深色模式的文字都看得清楚。
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const cards=[
  ['end','/enoden/','light',390],['end','/en/pingxi/','dark',1280],['tour','/ja/pingxi/','light',390],
  ['practice','/hualien/','light',390],['live','/hualien/','light',320],['express','/thsr/','light',390],['end','/metro/drive/','light',390]];
const again={end:'#ovGo',tour:'#tourAgain',practice:'#repeatPractice',live:'.btn.door',express:'#ovGo'};
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const check=async([kind,path,colorScheme,width])=>{
    const page=await browser.newPage({viewport:{width,height:844},colorScheme,locale:'zh-TW',serviceWorkers:'block'});
    const errors=[],where=[kind,path,colorScheme].join(' ');
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')||r.request().url().includes('/npm/three@')?r.continue():r.abort());
    await page.goto(base+path,{waitUntil:'load'});
    await page.evaluate(async kind=>{
      sfxOn=voiceOn=false;frame=()=>{};
      if(kind==='tour')await startTour(false,false);
      else await startGame(false,{mode:{practice:'practice',express:'express'}[kind]||'regular',stop:1});
      if(kind==='live'){S.liveTrip={title:'4123',map:'/live/'};S.liveLink=true;}
      if(kind==='practice'){
        S.pos=STATIONS[1].pos;S.v=0;
        for(let i=0;i<60;i++)step(.05);
        action();
        for(let i=0;i<200&&S.phase==='run';i++)step(.05);
      }else if(kind==='express'){
        for(let i=0;i<200000&&S.phase==='run';i++){if(S.notch!==5)setNotch(5);step(.05);}
      }else endGame();
    },kind);
    const gift=page.locator('#ovCard .promo.gift');
    assert.equal(await gift.count(),1,where);
    assert.equal(await gift.getAttribute('href'),'https://sectools.tw'+(path.startsWith('/en/')?'/en':'')+'/support');
    assert.equal(await gift.getAttribute('target'),'_blank');
    // The first-run badge scales beyond its resting width during the stamp animation.
    if(kind==='express')await page.locator('#ovCard .zero-awards').evaluateAll(badges=>
      Promise.all(badges.flatMap(b=>b.getAnimations().map(a=>a.finished))));
    const seen=await page.evaluate(selector=>{
      const card=document.querySelector('#ovCard'),light=c=>{
        const v=c.match(/[\d.]+/g).slice(0,3).map(n=>(n/=255)<=.03928?n/12.92:((n+.055)/1.055)**2.4);
        return .2126*v[0]+.7152*v[1]+.0722*v[2];
      };
      const back=light(getComputedStyle(card).backgroundColor);
      const faint=[...card.querySelectorAll('p:not(.eyebrow),.promo small,.promo.gh b')].filter(el=>el.offsetParent&&el.textContent.trim()).filter(el=>{
        const a=light(getComputedStyle(el).color);
        return (Math.max(a,back)+.05)/(Math.min(a,back)+.05)<(el.matches('b')?3:4.5);
      }).map(el=>el.textContent.trim().slice(0,30));
      const order=card.querySelector(selector).compareDocumentPosition(card.querySelector('.promo.gift'));
      return {faint,after:!!(order&Node.DOCUMENT_POSITION_FOLLOWING),overflow:card.scrollWidth>card.clientWidth+1||document.documentElement.scrollWidth>innerWidth};
    },again[kind]);
    assert.deepEqual(seen,{faint:[],after:true,overflow:false},where);
    if(process.argv[3]){await gift.scrollIntoViewIfNeeded();await page.screenshot({path:process.argv[3]+kind+'-'+width+'.png'});}
    assert.deepEqual(errors,[],where);
    await page.close();
    console.log(where,'OK');
  };
  try{
    for(let i=0;i<cards.length;i+=4)await Promise.all(cards.slice(i,i+4).map(check));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
