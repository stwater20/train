// node tools/test_intercity.cjs [base URL] [optional screenshot folder]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8157',out=process.argv[3];
const trains=[
  ['puyuma','puyuma',8,8,'普悠瑪'],['e1000','ppush',14,12,'推拉式自強'],
  ['emu3000','emu3000',12,12,'自強號 3000'],['chukuang','chu',9,8,'莒光'],
  ['taroko','taroko',8,8,'太魯閣']
];
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
  p.setDefaultTimeout(6500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const visit=async path=>{await p.goto(base+path,{waitUntil:'domcontentloaded'});await p.waitForSelector('#depotTicket')};
  const snap=async name=>{
    if(!out)return;
    await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:out+'/depot-'+name+'.jpg',quality:90,animations:'disabled'});
  };
  for(const [lang,w] of [['',390],['',1280],['/en',320],['/ja',375],['/en',768]]){
    await p.setViewportSize({width:w,height:w===320?648:844});
    await visit(lang+'/hualien/?train=puyuma');
    assert.equal(await p.evaluate(()=>TRAIN.key),'puyuma');
    await p.waitForSelector('.landscape img[src*="puyuma-valley"]');
    await p.waitForSelector('.landscape canvas:not([hidden])');
    await snap(w);
    await p.click('#depotTicket');
    await p.waitForFunction(()=>[...document.querySelectorAll('.depot img')].every(i=>i.naturalWidth>0));
    await snap(w+'-choices');
    assert.equal(await p.locator('.depot .lobby-choice').count(),8);
    assert.equal(await p.locator('.depot [aria-pressed=true]').getAttribute('data-train'),'puyuma');
    assert.deepEqual(await p.evaluate(()=>Array.from(document.querySelectorAll('#lobbyDialog,.depot,.depot .lobby-choice,#depotTicket'))
      .filter(s=>s.scrollWidth>s.clientWidth+1).map(s=>s.className)),[]);
    await p.click('.depot [data-train=emu500]');
    assert(await p.isVisible('#unlock-emu500'));
    await p.click('.depot [data-train=ppush]');
    assert.equal(await p.evaluate(()=>TRAIN.key),'ppush');
    await p.waitForSelector('.landscape img[src*="ppush-valley"]');
    assert.equal(new URL(p.url()).searchParams.get('train'),'e1000');
    assert(await p.evaluate(()=>[...document.querySelectorAll('.edition-links a')].every(a=>a.search.includes('train=e1000'))));
    console.log(w,'px menu, preview, lock and selection OK');
  }
  // Exercise both locked local previews without changing player progress.
  const prints=await p.evaluate(async()=>{
    const results=[],seen=new Set();
    for(const {key} of TRAINS.hualien){
      const source=new Image();
      source.src=painting(key==='emu800'?'hualien':'depot/'+key+'-valley');
      await source.decode();
      const draw=railArtwork(source,'hualien',key);
      if(!draw)throw new Error('Missing artwork: '+key);
      const c=document.createElement('canvas');
      c.width=540;c.height=180;
      const ctx=c.getContext('2d',{alpha:false});
      ctx.scale(540/source.naturalWidth,180/source.naturalHeight);
      const weather=new Set();
      for(const env of ['morning','rain','night']){
        draw(ctx,env,5);
        const frame=c.toDataURL();
        if(env==='morning')seen.add(frame);
        weather.add(frame);
      }
      results.push([source.naturalWidth,source.naturalHeight,weather.size]);
    }
    return {results,unique:seen.size};
  });
  assert.equal(prints.unique,8);
  for(const dims of prints.results)assert.deepEqual(dims,[2172,724,3]);
  console.log('8 train illustrations and 24 weather previews OK');
  for(const path of ['/hualien/?','/pingxi/?trip=coast&','/pingxi/?trip=south&','/pingxi/?trip=chishang&','/taiwan/yilanwest/?']){
    await visit(path+'train=chukuang');
    for(const [slug,key,cars,coaches,announcement] of trains){
      await p.click('#depotTicket');
      await p.click('.depot [data-train='+key+']');
      const data=await p.evaluate(()=>{
        S=fresh();beginService({mode:'regular'});S.v=27;
        return [TRAIN.key,ROUTE.cars,S.job.passengerCars,ANN.welcome().zh,new URL(shareUrl()).searchParams.get('train'),
          TRAIN_LEN,currentLimit(2090),currentLimit(8380),bodyTilt(2300)];
      });
      assert.deepEqual(data.slice(0,3),[key,cars,coaches]);
      assert(data[3].includes(announcement),data[3]);
      assert.equal(data[4],slug);
      if(path==='/hualien/?'){
        const tilts=['puyuma','taroko'].includes(key);
        assert.deepEqual(data.slice(6,8),tilts?[115,105]:[90,80]);
        assert.equal(!!data[8],tilts);
      }
    }
    console.log(path,'all five formations, announcements and URL round-trip OK');
  }
  await p.click('.pick-line');
  await p.fill('#lineSearch','TEMU2000');
  assert.equal(await p.locator('.trip-matches a[href*="train=puyuma"]').count(),4);
  assert.equal(await p.locator('.pick-row:not([hidden])').count(),1);
  await p.fill('#lineSearch','E1000');
  assert.equal(await p.locator('.pick-row:not([hidden])').getAttribute('data-line'),'hualien');
  await p.fill('#lineSearch','DR1000');
  assert.equal(await p.locator('.pick-row:not([hidden])').getAttribute('data-line'),'pingxi');
  for(const lang of ['','/en','/ja'])for(const [slug,key] of trains){
    await p.goto(base+lang+'/trains/'+slug+'/',{waitUntil:'domcontentloaded'});
    const link=p.locator('.fleet-drive');
    assert.equal(await link.getAttribute('href'),lang+'/hualien/?train='+slug);
    await link.click();await p.waitForSelector('#depotTicket');
    assert.equal(await p.evaluate(()=>TRAIN.key),key);
  }
  assert.deepEqual(errors,[]);
  console.log('Search and 15 guide links OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
