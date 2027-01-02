// node tools/test_metro_voice.cjs [local base URL]
// Capture utterances from a complete simulated run without playing audio.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:8126').replace(/\/$/,'');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.utterances=[];
      speechSynthesis.speak=u=>{
        if(u.text.trim())utterances.push([u.lang.split(/[-_]/)[0],u.text]);
      };
      speechSynthesis.cancel=()=>{};
    });
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==base||route.request().method()!=='GET')return route.abort();
      return route.continue();
    });
    for(const lang of ['zh','en','ja']){
      const dir=lang==='zh'?'':'/'+lang;
      for(const [from,to] of [['R14','R16'],['R09','R11'],['C13','C15'],['C1','C36']]){
        await page.goto(base+dir+'/metro/drive/?line='+from[0].toLowerCase()+'&start='+from+'&end='+to,{waitUntil:'domcontentloaded'});
        await page.waitForSelector('.metro-gate');
        const {spoken,stops}=await page.evaluate(()=>{
          sfxOn=false;
          endGame=()=>{S.phase='end';};
          S=fresh();S.phase='run';S.tour=true;
          beginService({mode:'tour'});driveStart();extrasStart();
          for(let i=0;i<60*600&&S.phase==='run';i++){
            tourDrive();step(1/60);extrasTick(1/60);
          }
          return {spoken:utterances,stops:S.log.map(s=>s.name)};
        });
        assert.equal(stops.length,2,lang+' missed stop');
        const check=(language,...patterns)=>{
          const texts=spoken.filter(([code])=>code===language).map(([,text])=>text);
          for(const pattern of patterns)assert.ok(texts.some(t=>pattern.test(t)),lang+' '+pattern+' '+texts.join(' / '));
        };
        if(from==='C13'){
          check('zh',/高雄輕軌順行列車.*哈瑪星/,/轉乘捷運橘線/);
          if(lang==='ja')check('ja',/時計回り.*哈瑪星/,/MRT橘線/);
          else check('en',/clockwise.*Hamasen/,/MRT Orange Line/);
        }else if(from==='C1'){
          check('zh',/高雄輕軌逆行列車.*輕軌機廠/);
          if(lang==='ja')check('ja',/反時計回り.*輕軌機廠/);
          else check('en',/counterclockwise.*LRT Depot/);
        }else if(from==='R14'){
          check('zh',/歡迎搭乘淡水信義線.*士林.*劍潭/,/劍潭站快到了/,/^劍潭。/,/車門即將關閉/,/下一站，士林/,/抵達終點站士林/);
          if(lang==='ja')check('ja',/まもなく劍潭/,/ドアが閉まります/,/次は終点、士林/);
          else check('en',/bound for Shilin.*Jiantan/,/arriving at Jiantan/,/This is Jiantan/,/doors are closing/,/next station is Shilin/);
        }else{
          check('zh',/台北車站快到了/,/轉乘板南線、桃園機場捷運/);
          if(lang==='ja')check('ja',/まもなく台北駅/);
          else check('en',/arriving at Taipei Main Station/,/Change here for Bannan Line and Taoyuan Airport MRT/);
        }
        console.log(lang,from+'–'+to,spoken.length,'utterances');
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
