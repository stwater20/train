// node tools/test_taiwan_trips.cjs [origin] [screenshot folder]
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const base=(process.argv[2]||'http://127.0.0.1:8157').replace(/\/$/,'');
const folder=process.argv[3];
const north=['northNanao','northHeping','northChongde','northHualien'];
const yilan=['yilanWest','yilanHills','yilanCoast','yilanPlain','yilanLuodong','yilanSuao'];
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({locale:'zh-TW',hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url())});
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    p.setDefaultTimeout(9000);
    const snap=async name=>{if(folder)await p.screenshot({path:join(folder,name+'.jpg')})};
    const fits=async where=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),where);
    for(const [lang,width] of [['',390],['en/',320],['ja/',1024]]){
      const root=base+'/'+lang;
      const url=id=>root+'taiwan/'+id.toLowerCase()+'/';
      await p.setViewportSize({width,height:836});
      await p.goto(root+'taiwan/');
      const native=await p.locator('.segment[data-native]').evaluateAll(cards=>cards.map(a=>a.href));
      assert.deepEqual(native.sort(),[root+'hualien/?extended=1',root+'pingxi/']);
      for(const [key,path] of [['Jingtong','pingxi/'],['Zhixue','hualien/?extended=1'],['玉里','taiwan/wuhe/']]){
        await p.locator('#tripQuery').fill(key);
        assert.ok(await p.locator('.segment:visible').evaluateAll(as=>as.map(a=>a.href)).then(list=>list.includes(root+path)));
      }
      await p.locator('#tripQuery').press('Escape');
      assert.equal(await p.locator('.segment:visible').count(),79);
      const routes=await p.locator('.segment:not([data-native])').evaluateAll(cards=>Promise.all(cards.map(async a=>{
        const img=a.querySelector('img');
        img.loading='eager';await img.decode();
        return [a.id,a.href,img.naturalWidth];
      })));
      assert.equal(new Set(routes.map(r=>r[0])).size,77);
      assert.equal(await p.locator('#main a').count(),7);
      await fits('directory'+width);
      await snap('catalogue'+width);
      if(!lang){
        await p.setViewportSize({width:1280,height:880});await snap('catalogue1280');
        await p.setViewportSize({width,height:836});
      }
      for(const [id,href,w] of routes){
        assert(w>=390);
        assert.equal(href,url(id));
        await p.goto(href,{waitUntil:'domcontentloaded'});
        await p.waitForSelector('.pick-line');
        await fits(id);
        const info=await p.evaluate(()=>{
          const q=selector=>document.querySelector(selector);
          const trip=ROUTE.journey, story=L(...trip.desc);
          const shared=new URL(shareUrl({vs:'123A'}));
          const replay=new URL(shareUrl({},{replay:true}));
          return {
            id:window.FORCE_TRIP,
            title:document.title===q('meta[property="og:title"]').content,
            canonical:new URL(q('link[rel=canonical]').href).pathname,
            poster:new URL(q('.journey .landscape img').src).pathname,
            editions:[...document.querySelectorAll('.edition-links a')].map(a=>a.pathname),
            shared:[shared.pathname,shared.searchParams.get('vs'),shared.searchParams.has('trip')],
            replay:[replay.pathname,replay.searchParams.get('trip')],
            parent:trip.base,
            practice:q('.lobby .ride-entries p').textContent,
            preview:q('.lobby .ride-book img').getAttribute('src'),
            distances:[...document.querySelectorAll('.lobby .ride-entries li b')].map(b=>parseFloat(b.textContent)),
            legs:STATIONS.slice(1).map((st,i)=>(st.pos-STATIONS[i].pos)/1000),
            summary:q('.travel-summary').textContent===q('.about > p').textContent,
            storyCount:q('.lobby main').textContent.split(story).length-1,
            tips:q('.lobby-note .route-note').textContent===q('.about .route-note').textContent
          };
        });
        const path=new URL(href).pathname;
        assert.equal(info.id,id);
        assert(info.title&&info.summary&&info.tips,path);
        assert.equal(info.storyCount,1,path);
        assert.ok(info.practice.length>24,path);
        assert.equal(info.preview,'/art/rides/film-'+id+'.webp');
        assert.deepEqual(info.distances,info.legs,path);
        assert.equal(info.canonical,path);
        assert.equal(info.poster,'/art/taiwan/'+id+'.webp');
        assert.deepEqual(info.editions,['/','/en/','/ja/'].map(s=>s+'taiwan/'+id.toLowerCase()+'/'));
        assert.deepEqual(info.shared,[path,'123A',false]);
        assert.deepEqual(info.replay,['/'+lang+info.parent+'/',id]);
        const trip=await p.evaluate(()=>{
          const t=ROUTE.journey;
          const next=document.createElement('div');next.innerHTML=tripContinuation();
          return [t.id,recordRoute,document.querySelector('.line-title h1').textContent,ROUTE.name,next.querySelector('a').href,t.next];
        });
        assert.equal(trip[0],id);
        assert.equal(trip[1],'trip-'+id);
        assert.equal(trip[2],trip[3]);
        assert.equal(trip[4],trip[5]?routes.find(r=>r[0]===trip[5])[1]:root+'taiwan/');
        if(id==='yilanPlain')assert.equal(trip[4],url('yilanLuodong'));
        if(id==='yilanLuodong')assert.equal(trip[4],url('yilanSuao'));
        if(id==='northHeping')assert.equal(trip[4],url('northChongde'));
        if(id==='northChongde')assert.equal(trip[4],url('northHualien'));
        if(id==='yilanSuao'||id==='northHualien')assert.equal(trip[4],root+'taiwan/');
        if(id.startsWith('yilan')||id.startsWith('north')){
          const shelf=p.locator('.line-shelf [data-journey]');
          assert.deepEqual(await shelf.evaluateAll(nodes=>nodes.map(a=>a.href)),
            (id.startsWith('north')?north:yilan).map(url));
          assert.equal(await p.locator('.line-shelf [aria-current]').getAttribute('data-journey'),id);
          assert.equal(await p.locator('.line-shelf [aria-current]').count(),1);
          if(id==='yilanHills')await snap(id+width);
        }
        if(id==='mianyue'||id==='chishang')await snap(id+width);
      }
      await p.goto(root,{waitUntil:'domcontentloaded'});
      await p.locator('.pick-line').click();
      assert.equal(await p.locator('.journey-links,.scenery-notice').count(),0);
      assert.equal(await p.locator('.trip-directory').evaluate(a=>a.href),root+'taiwan/');
      await p.locator('#lineSearch').fill('Fenqihu');
      await p.locator('.trip-matches a').first().waitFor();
      assert.equal(await p.locator('.trip-matches a').count(),2);
      for(const [query,keys] of [['Yilan Line',yilan],['North-Link Line',north]]){
        await p.locator('#lineSearch').fill(query);
        await p.waitForFunction(n=>document.querySelectorAll('.trip-matches a').length===n,keys.length);
        assert.deepEqual(await p.locator('.trip-matches a').evaluateAll(list=>list.map(a=>a.href)),
          keys.map(url));
      }
      await p.locator('#lineSearch').fill('TEMU2000');
      await p.locator('.trip-matches a[href$="?train=puyuma"]').first().waitFor();
      assert.deepEqual(await p.locator('.trip-matches a').evaluateAll(list=>list.map(a=>a.href).sort()),
        (await p.evaluate(()=>ISLAND_DATA.filter(t=>t.intercity||['coast','south','chishang','yilanWest'].includes(t.id)).map(t=>t.id))).map(key=>url(key)+'?train=puyuma').sort());
      console.log(root+' directory, trip links, language, stages and route search OK');
    }
    // Legacy links still open the exact trip and stock, without showing
    // the parent line's introduction. Changing edition upgrades the address.
    await p.goto(base+'/pingxi/?trip=south&train=puyuma&vs=765A',{waitUntil:'domcontentloaded'});
    const journey=()=>p.evaluate(()=>[ROUTE.journey.id,TRAIN.key,CHALLENGE.score]);
    assert.deepEqual(await journey(),['south','puyuma',765]);
    assert.equal(await p.locator('.lobby .line-intro,.lobby .route-note').count(),0);
    await p.locator('#lobbyLang').selectOption('ja');
    await p.waitForURL(base+'/ja/taiwan/south/?vs=765A&train=puyuma');
    assert.deepEqual(await journey(),['south','puyuma',765]);
    await p.goto(base+'/taiwan/yilanplain/?trip=northNanao',{waitUntil:'domcontentloaded'});
    assert.equal(await p.evaluate(()=>ROUTE.journey.id),'yilanPlain');
    await p.goto(base+'/alishan/?lang=en&trip=beimen&vs=765A',{waitUntil:'commit'});
    await p.waitForURL(base+'/en/taiwan/beimen/?vs=765A');
    assert.equal(await p.evaluate(()=>ROUTE.journey.id),'beimen');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
