// node tools/test_run_share.cjs [origin] [optional screenshot directory]
// Local navigation only. Clipboard and system share are in-memory test doubles.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8157').origin;
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({locale:'zh-TW',hasTouch:true,serviceWorkers:'block'});
    const receipt=await browser.newPage({serviceWorkers:'block'}),errors=[];
    for(const p of [page,receipt]){
      p.setDefaultTimeout(4000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    }
    await page.addInitScript(()=>{
      window.copied=[];window.sent=[];
      Object.defineProperty(navigator,'share',{value:async data=>sent.push(data),configurable:true});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>copied.push(s)},configurable:true});
    });
    const el=s=>page.locator(s), click=s=>el(s).click();
    const snap=async name=>{if(process.argv[3])await page.screenshot({path:process.argv[3]+'/'+name+'.jpg',quality:90})};
    const stored=()=>page.evaluate(()=>JSON.stringify([ACH,localStorage]));
    async function open(path,width,height){
      await page.setViewportSize({width,height});
      await page.goto(origin+path,{waitUntil:'domcontentloaded'});
      await el('.lobby').waitFor();
      await page.evaluate(()=>{
        frame=()=>{};prepareCab=async()=>true;sfxOn=voiceOn=false;
      });
    }
    async function verify(kind,lang,before){
      const url=new URL(await el('#runShare .rs-preview').getAttribute('href'));
      assert.equal(url.origin,'https://train.sectools.tw');
      assert.equal(url.pathname+url.search,'/share/?lang='+lang);
      assert.match(url.hash,/^#v1\.[A-Za-z0-9_-]+$/);
      const item=JSON.parse(Buffer.from(url.hash.slice(4),'base64url').toString('utf8'));
      assert.equal(item.kind,kind);
      assert.ok(item.badges.length<=3);
      assert.equal(await page.evaluate(()=>sent.length+copied.length),0);
      assert.ok(await el('#runShare').evaluate(d=>d.scrollWidth<=d.clientWidth&&d.getBoundingClientRect().bottom<=innerHeight+1));
      assert.ok(await el('.rs-copy').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight),'copy action off screen');
      await snap(kind+'-'+lang);
      await click('.rs-copy');await click('.rs-native');
      assert.deepEqual(await page.evaluate(()=>[copied[0],sent[0].url]),[url.href,url.href]);
      assert.equal(await stored(),before);
      await receipt.goto(origin+url.pathname+url.search+url.hash);
      assert.ok(await receipt.locator('#record').isVisible(),kind+' rejected on receiving page: '+JSON.stringify(item));
      assert.equal(await receipt.locator('#awards .rail-badge').count(),item.badges.length);
      assert.equal(await receipt.locator('#badgeDisplay .rail-badge').count(),kind==='badge'?item.badges.length:0);
      if(kind==='badge')assert.equal(await receipt.locator('#challenge').getAttribute('href'),(lang==='zh'?'/':'/'+lang+'/')+'?badges=all');
      if(process.argv[3])await receipt.screenshot({path:process.argv[3]+'/ticket-'+kind+'.jpg',quality:90});
      await page.keyboard.press('Escape');
      await el('#runShare').waitFor({state:'detached'});
      return item;
    }
    await open('/hualien/',390,844);
    await page.evaluate(()=>{
      Object.assign(ACH,{grad:40,first:30,perfect:20,zeroPass:10});
      openLobbyDialog('collect');
    });
    await click('[data-log="1"]');
    await snap('share-log');
    const initial=await stored();
    await click('#shareBadges');
    assert.equal(await el('[data-earned]').count(),4);
    assert.ok(await el('.rs-copy').isDisabled());
    for(const id of ['grad','zeroPass','first'])await click('[data-earned="'+id+'"]');
    assert.ok(await el('[data-earned="perfect"]').isDisabled());
    await click('[data-earned="first"]');await click('[data-earned="perfect"]');
    const badges=await verify('badge','zh',initial);
    assert.deepEqual(badges.badges.map(a=>a.id),['grad','zeroPass','perfect']);
    assert.deepEqual(Object.keys(badges).sort(),['badges','kind']);
    assert.ok(await el('#lobbyDialog').isVisible());
    await open('/ja/enoden/?vs=123B&utm_source=test',320,630);
    const result=await page.evaluate(async()=>{
      await startGame(false,{mode:'express',multiplier:50});
      setNotch(5);
      for(let i=0;i<3600&&S.phase==='run';i++)step(1/60);
      return [S.multiplier,Math.round(S.t*100),Math.round(S.maxV*3.6),Math.round(END)];
    });
    const zeroSave=await stored();
    await click('#zeroShare');
    const zero=await verify('zero','ja',zeroSave);
    assert.deepEqual([zero.power,zero.time,zero.speed,zero.meters],result);
    assert.equal(zero.path,'/ja/enoden/');
    await open('/en/thsr/?train=n700st&vs=456A&utm_source=test',1170,770);
    const [grade,score]=await page.evaluate(async()=>{
      await startGame(false,{mode:'regular'});
      Object.assign(S,{score:890,t:4580.58,maxV:80,pos:END});
      endGame();
      return [ovCard.querySelector('.grade b').textContent,Math.round(S.score)];
    });
    const runSave=await stored();
    await click('#shareRun');
    const run=await verify('run','en',runSave);
    assert.deepEqual([run.grade,run.score,run.time,run.speed,run.path],[grade,score,458058,288,'/en/thsr/?train=n700st']);
    await click('#ovShare');
    await el('#shareBox').waitFor();
    assert.match(await el('#shLine').getAttribute('href'),/share/);
    await open('/taiwan/yilanwest/?train=puyuma',390,844);
    await page.evaluate(async()=>{
      await startGame(false,{mode:'regular'});
      Object.assign(S,{score:360,t:1570.6,maxV:20,pos:END});
      endGame();
    });
    const coastSave=await stored();
    await click('#shareRun');
    const coast=await verify('run','zh',coastSave);
    assert.equal(coast.path,'/pingxi/?trip=yilanWest&train=puyuma');
    await open('/metro/drive/?line=g&start=G01&end=G03',568,320);
    const metroScore=await page.evaluate(async()=>{
      await startGame(false,{mode:'regular'});
      Object.assign(S,{score:-90,t:212.8,maxV:16,pos:END});
      endGame();
      return Math.round(S.score);
    });
    const metroSave=await stored();
    await click('#shareRun');
    const metro=await verify('run','zh',metroSave);
    assert.equal(metro.path,'/metro/drive/?line=g&start=G01&end=G03');
    assert.ok(metro.score<0);assert.equal(metro.score,metroScore);
    await page.evaluate(()=>{
      Object.defineProperty(navigator,'share',{value:undefined});
      navigator.clipboard.writeText=async()=>{throw Error('denied');};
    });
    await click('#shareRun');await click('.rs-copy');
    assert.ok(await el('.rs-native').isHidden());
    assert.ok(await el('.rs-manual').evaluate(input=>input.selectionEnd===input.value.length));
    assert.deepEqual(errors,[]);
    console.log('Run, Train Zero and badge links, limits, native sharing, clipboard fallback, legacy share and privacy passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
