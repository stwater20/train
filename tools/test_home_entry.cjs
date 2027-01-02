// node tools/test_home_entry.cjs [origin] — run against the generated site.
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const playLink='a[href="/live/play/"]';
const labels={
  zh:['鐵道漫遊',/拼軌.*混入人群.*真人/,/多人連線/],
  en:['Railway Roam',/Build tracks.*blend in.*real players/,/Multiplayer.*Chinese/],
  ja:['鉄道漫遊',/線路.*人混み.*プレイヤー/,/マルチプレイ.*中国語版/]
};
const homeLabels={
  zh:['N 規鐵道',/鋪軌.*自己的列車/,/月台.*真人/,/全服 12 人在線/],
  en:['N Gauge Railway',/track.*your own train/,/crowd.*players/,/12 online in total/],
  ja:['Nゲージ鉄道',/線路.*自分の列車/,/人混み.*プレイヤー/,/全体で 12 人接続中/]
};

async function run(){
  const browser=process.env.ENGINE==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(8000);
    const errors=[],maps=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{
      const map=new URL(r.url()).pathname.match(/\/js\/rail-map\/(\w+)\.js$/);
      if(map)maps.push(map[1]);
    });
    const active={online:12,available:3,full:false};
    let status=active, polls=0;
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(url==='https://rail-play.sectools.tw/status'){
        polls++;
        return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:status});
      }
      return url.startsWith(base+'/')?r.continue():r.abort();
    });
    await page.addInitScript(()=>{
      localStorage.setItem('home-intro-seen','1');
      localStorage.setItem('cabRoute',JSON.stringify('pingxi'));
      sessionStorage.setItem('live-opening-seen','1');
      // Remain on the same document for repeated taps and keyboard activation.
      window.liveEvents=[];
      window.zaraz={track:(...args)=>{window.liveEvents.push(args);return Promise.resolve()}};
      document.addEventListener('click',e=>{
        if(e.target.closest('a[data-live-entry]'))e.preventDefault();
      });
      // The Live panel runs normally without downloading maps or external tiles.
      if(location.pathname.endsWith('/live/'))window.maplibregl={
        Map:class {
          on(event,fn){if(event==='load')fn()}
          once(event,fn){if(event==='style.load')fn()}
          off(){} resize(){} setSky(){} getLayer(){} getSource(){} addSource(){} addLayer(){}
          fitBounds(){} easeTo(){} jumpTo(){} setPadding(){} getBearing(){return 0} getPitch(){return 0}
          getZoom(){return 5} getCenter(){return {lng:121.6,lat:25.05,toArray:()=>[121.6,25.05]}}
          project(){return {x:-100,y:-100}}
        },
        LngLatBounds:class {extend(){}}
      };
    });
    async function checkEntry(entry,lang,path='/live/play/'){
      const [roam,both,mode]=labels[lang];
      const [model,build,find,presence]=homeLabels[lang];
      const gauge=path.endsWith('/n-gauge/'), home=path!=='/live/play/';
      const title=gauge?model:roam;
      const game=gauge?build:home?find:both;
      assert.equal(await page.locator(playLink).count(),home?0:1);
      assert.equal(await entry.getAttribute('hreflang'),gauge&&lang!=='zh'?lang:'zh-Hant');
      assert.equal(await entry.getAttribute('data-language'),lang);
      assert.equal(await entry.evaluate(a=>a.href),base+path);
      assert.equal(await entry.locator('strong').textContent(),title);
      const description=await entry.locator('small').textContent();
      assert.match(description,game);
      for(const [width,height] of [[1366,844],[320,568],[844,390],[390,844]]){
        await page.setViewportSize({width,height});
        if(page.url().includes('/live/')){
          // Let the map's matchMedia listeners reset the bottom sheet on rotation.
          await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
          if(await page.getAttribute('#fold','aria-expanded')==='false')await page.tap('#fold');
          if(!await page.locator('#overviewMore').evaluate(el=>el.open))await page.tap('#overviewMore > summary');
        }
        await entry.scrollIntoViewIfNeeded();
        await entry.locator('.play-presence').filter({hasText:home?presence:/^12 /}).waitFor();
        assert.ok(await entry.evaluate(a=>a.classList.contains('can-join')));
        if(home)await entry.locator('img').evaluate(img=>img.decode());
        assert.match(await entry.locator('.play-meta').textContent(),mode);
        assert.ok(await entry.evaluate(a=>{
          const r=a.getBoundingClientRect();
          return r.left>=0 && r.right<=innerWidth+1 && r.height>=44 &&
            [...a.querySelectorAll('.play-copy, strong, small, .play-meta, b'),a]
              .every(n=>n.scrollWidth<=n.clientWidth+1 && n.scrollHeight<=n.clientHeight+1);
        }),page.url()+' '+width);
        await entry.tap({trial:true});
      }
      // Refresh the visible card as if returning from another browser tab.
      status={online:128,available:0,full:true};
      const before=polls;
      await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      await entry.locator('.play-presence').filter({hasText:'128'}).waitFor();
      assert.equal(await entry.evaluate(a=>a.classList.contains('can-join')),false);
      assert.equal(polls,before+1,'only one request for both games');
      assert.equal(await entry.locator('small').textContent(),description);
      status={online:0,available:0,full:false};
      await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      await entry.locator('.play-presence:empty').waitFor({state:'attached'});
      assert.equal(await entry.locator('small').textContent(),description);
      assert.match(await entry.locator('.play-meta').textContent(),mode);
      status=active;
      await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    }
    async function visit(path,line){
      maps.length=0;
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.locator('.lobby .journey').waitFor();
      assert.equal(await page.locator('.journey').getAttribute('data-line'),line,path);
      assert.equal(await page.evaluate(()=>ROUTE.key),line,path);
    }
    for(const [prefix,lang,width] of [['/','zh',1366],['/en/','en',320],['/ja/','ja',390]]){
      await page.setViewportSize({width,height:844});
      await visit(prefix,'hualien');
      await page.waitForFunction(()=>window.liveEvents.length>0);
      assert.deepEqual(await page.evaluate(()=>window.liveEvents),[['train_home_live_quick_view']]);
      assert.deepEqual(maps,['hualien'],prefix);
      assert.equal(await page.locator('#routeArt').getAttribute('data-line'),'hualien');
      assert.equal(await page.locator('.line-card[aria-current]').getAttribute('data-route'),'hualien');
      assert.equal(await page.evaluate(()=>corridor===RAIL_MAP.hualien&&!!corridor?.bearing.length),true);
      const games=page.locator('.play-shelf > div > article > a.game-launch');
      const entry=games.first();
      const stamps=page.locator('.play-shelf article:last-child .stamps-entry');
      await stamps.waitFor();
      assert.equal(await games.count(),9);
      assert.equal(await page.locator('.play-mode').count(),2);
      assert.equal(await stamps.getAttribute('href'),prefix+'stamps/');
      const original=await entry.elementHandle();
      await page.evaluate(()=>showLobby());
      await entry.waitFor();
      assert.equal(await entry.evaluate((node,old)=>node===old,original),true);
      assert.equal(await stamps.count(),1);
      assert.equal(await stamps.evaluate(a=>a.scrollWidth<=a.clientWidth+1),true);
      assert.equal(await page.locator('#travelTitle + .lobby-entries + .play-shelf').count(),1);
      await page.locator('.home-map').tap();
      await page.locator('.home-map').press('Enter');
      await page.locator('.live-entry').scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>window.liveEvents.some(([event])=>event==='train_home_live_card_view'));
      await page.locator('.live-entry').tap();
      await page.locator('.live-entry').tap();
      assert.deepEqual(await page.evaluate(()=>window.liveEvents),[
        ['train_home_live_quick_view'],['train_home_live_quick_click'],
        ['train_home_live_card_view'],['train_home_live_card_click']
      ]);
      await checkEntry(entry,lang,prefix+'n-gauge/');
      await checkEntry(games.nth(1),lang,'/live/play/#roam');
      await visit(prefix+'enoden/?vs=652A','enoden');
      assert.equal(await page.locator('[data-live-entry]').count(),0);
      assert.deepEqual(await page.evaluate(()=>window.liveEvents),[]);
      assert.deepEqual(maps,['enoden']);
      assert.match(await page.locator('.challenge').textContent(),/652/);
      assert.equal(await page.evaluate(()=>new URL(shareUrl()).pathname),prefix+'enoden/');
      await page.setViewportSize({width:320,height:568});
      await page.goto(base+prefix+'live/#taipei',{waitUntil:'domcontentloaded'});
      await checkEntry(page.locator('#overviewMore a.play-entry'),lang);
    }
    await visit('/?extended=1&vs=730S','hualien');
    assert.ok(await page.locator('.home-map').evaluate(el=>
      el.getBoundingClientRect().top>=document.querySelector('.challenge').getBoundingClientRect().bottom));
    assert.equal(await page.evaluate(()=>ROUTE.extended&&CHALLENGE.score===730),true);
    await visit('/pingxi/?trip=northNanao','pingxi');
    assert.equal(await page.evaluate(()=>ROUTE.journey.id),'northNanao');
    await visit('/thsr/?train=n700st','thsr');
    assert.equal(await page.evaluate(()=>TRAIN.key),'n700st');
    assert.deepEqual(errors,[]);
    console.log('Home routes and shared trips OK. Both game cards and the Live banner passed in all 3 languages at 320, 390, 844 and 1366 px, including active, full and empty status.');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
