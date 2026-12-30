// 捷運導覽的介面：票價與時間比對官方資料、路線規劃、路網圖、收藏、三種語言。
// 用法：node tools/test_metro_ui.cjs http://127.0.0.1:8000（要 Playwright 與 Chrome）
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const base=(process.argv[2]||'http://127.0.0.1:8000').replace(/\/$/,'');
const official=JSON.parse(readFileSync(join(__dirname,'data/trtc.json'),'utf8'));
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const errors=[];
  const open=async(path,options={})=>{
    const context=await browser.newContext({locale:'zh-TW',viewport:{width:1280,height:900},reducedMotion:'reduce',...options});
    if(options.now) await context.addInitScript(at=>{ const real=Date.now, gap=Date.parse(at)-real(); Date.now=()=>real()+gap; },options.now);
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(path+' '+e));
    const assets=[];
    const required=r=>r.url().startsWith(base+'/')&&['script','stylesheet'].includes(r.resourceType());
    page.on('requestfailed',r=>{
      if(required(r))assets.push(r.url()+' '+r.failure()?.errorText);
    });
    page.on('response',r=>{
      if(required(r.request())&&r.status()>=400)assets.push(r.url()+' HTTP '+r.status());
    });
    const response=await page.goto(base+path);
    assert.ok(response.ok(),path+' HTTP '+response.status());
    assert.deepEqual(assets,[],path+' required assets');
    return page;
  };
  const total=page=>page.locator('.trip-total b').innerText();
  const checks={
    async 票價與時間(){
      const page=await open('/metro/');
      const got=await page.evaluate(pairs=>pairs.map(key=>metroFare(...key.split('|'))),Object.keys(official.fares));
      Object.entries(official.fares).forEach(([key,[full,half]],i)=>assert.deepEqual(got[i],{full,half},key));
      // 站間票價頁由 Python 產生，兩邊的時間要一樣（同一條直達路線）
      const rides=await page.evaluate(()=>{
        const graph=routeGraph();
        return ['淡水|台北車站','新北投|北投','台北車站|象山','北投|大安'].map(k=>{ const t=planMetro(graph,...k.split('|')); return [k,t.length,tripFacts(t).minutes]; });
      });
      for(const [key,legs,minutes] of rides){
        assert.equal(legs,1,key);
        const [a,b]=key.split('|').map(n=>({淡水:'r28',台北車站:'r10',新北投:'r22a',北投:'r22',象山:'r02',大安:'br09'})[n]);
        const html=await (await page.request.get(base+`/metro/fare/${a}-${b}/`)).text(), other=await (await page.request.get(base+`/metro/fare/${b}-${a}/`)).text();
        assert.match(html+other,new RegExp('約 '+minutes+'<small> 分鐘'),key);
      }
      // 沒有公開逐站時間的路線不給數字
      assert.deepEqual(await page.evaluate(()=>{ const f=tripFacts(planMetro(routeGraph(),'台北車站','機場第一航廈')); return [f.minutes,f.fare,f.stops]; }),[null,null,11]);
      // 市區短程不改搭機捷：三重到迴龍都要有官方票價，機捷直達留在「少轉乘」
      assert.deepEqual(await page.evaluate(()=>{ const g=routeGraph(); return [['三重',25],['迴龍',35]].map(([n,f])=>tripFacts(planMetro(g,'台北車站',n)).fare?.full===f)
        .concat(planMetro(g,'台北車站','三重',2400).map(l=>l.key).join()==='a'); }),[true,true,true]);
      const walk=await page.evaluate(()=>tripFacts(planMetro(routeGraph(),'板新','善導寺')));
      assert.equal(walk.fare,null,'環狀線不套用台北捷運票價');
      assert.ok(walk.minutes>0);
      // 大坪林的轉乘步行官方沒列：照樣給行車時間，但要註明
      assert.deepEqual(await page.evaluate(()=>{ const f=tripFacts(planMetro(routeGraph(),'淡水','景平')); return [f.minutes>50,f.missing]; }),[true,['大坪林']]);
      return Object.keys(official.fares).length+' fares';
    },
    async 分享搭法(){
      const page=await open('/metro/?line=constructor',{now:'2026-12-20T04:00:00Z'});
      await page.click('#destination');
      await page.keyboard.press('ArrowUp');
      assert.equal(await page.getAttribute('#choices li:last-child','aria-selected'),'true');
      await page.fill('#destination','三重');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('.trip-tabs button').count(),2);
      const selected='.trip-tabs [aria-pressed=true]';
      await page.click('.trip-tabs [data-mode=few]');
      assert.equal(await page.getAttribute(selected,'data-mode'),'few');
      assert.equal(new URL(page.url()).searchParams.get('mode'),'few');
      assert.match(await page.innerText(selected),/不用轉乘/);
      await page.reload();
      assert.equal(await page.getAttribute(selected,'data-mode'),'few');
      await page.selectOption('.rail-lang select','/en/metro/');
      await page.waitForURL('**/en/metro/?*');
      assert.match(await page.innerText(selected),/Fewer changes/);
      assert.equal(await page.locator('.trip-legs .ride').count(),1);
      await page.fill('#destination','missing_station');
      await page.waitForURL('**/en/metro/');
      assert.equal(new URL(page.url()).search,'');
      assert.equal(await page.locator('.trip').count(),0);
      return 'keyboard, fewer changes, reload, language, stale links';
    },
    async 規劃(){
      const page=await open('/metro/');
      assert.equal(await page.inputValue('#origin'),'台北車站','一開始就有起點');
      await page.click('#origin');
      assert.ok(await page.locator('#choices li').count()>=5,'常用車站');
      await page.fill('#origin','動物');
      await page.keyboard.press('Enter');
      assert.equal(await page.inputValue('#origin'),'動物園');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'destination');
      await page.keyboard.type('O54');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.trip');
      const there=await total(page);
      assert.match(page.url(),/\?from=br01&to=o54/);
      assert.equal(await page.locator('.trip-legs .ride').count(),3);
      await page.locator('.trip-legs summary').first().click();
      assert.equal(await page.locator('.trip-legs details[open] li').count(),9);
      await page.click('#planner .swap');
      assert.equal(await page.inputValue('#origin'),'蘆洲');
      assert.equal(await total(page),there,'去回時間相同');
      await page.fill('#destination','象山');
      assert.equal(await page.isHidden('#choices'),true,'full name should close the list');
      await page.fill('#destination','沒有這站');
      assert.equal(await page.locator('#choices .none').count(),1);
      await page.keyboard.press('Enter');
      assert.match(await page.innerText('#itinerary'),/請選擇營運中的捷運站/);
      await page.fill('#destination','八堵');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Enter');
      assert.match(await page.innerText('#itinerary'),/營運中/,'規劃中的車站不能當終點');
      // 換過的起點下次還在；景點也能當終點
      await page.goto(base+'/metro/');
      assert.equal(await page.inputValue('#origin'),'蘆洲');
      await page.fill('#destination','故宮');
      await page.keyboard.press('Enter');
      assert.equal(await page.inputValue('#destination'),'士林');
      await page.click('.trip-actions >> text=改從這站出發');
      assert.deepEqual([await page.inputValue('#origin'),await page.inputValue('#destination')],['士林','']);
      // 重新整理網址、切換語言都保留路線
      await page.goto(base+'/metro/?from=r28&to=br24');
      await page.waitForSelector('.trip');
      const minutes=await total(page);
      await page.selectOption('.rail-lang select','/en/metro/');
      await page.waitForURL('**/en/metro/?from=r28&to=br24');
      assert.equal(await total(page),minutes);
      assert.match(await page.textContent('.trip h2'),/Tamsui → Taipei Nangang Exhibition Center/);
      assert.doesNotMatch(await page.innerText('#itinerary'),/[一-鿿]/);
      await page.goto(base+'/ja/metro/?from=r28&to=br24');
      assert.equal(await total(page),minutes);
      return 'keyboard, swap, bad input, shared link, three languages';
    },
    async 路網圖(){
      const page=await open('/metro/');
      const stop=name=>page.locator('.atlas a.stop',{has:page.locator('.name',{hasText:new RegExp('^'+name+'$')})});
      const number=name=>stop(name).locator('.num').textContent();
      const tap=async(name,off=0)=>{ const b=await stop(name).locator('.hit').boundingBox(); await page.mouse.click(b.x+b.width/2+off,b.y+b.height/2); };
      const view=()=>page.evaluate(()=>document.querySelector('.atlas svg:not(.ico)').getAttribute('viewBox'));
      assert.equal(await page.locator('.atlas a.stop').count(),await page.evaluate(()=>metroPlaces.size));
      assert.equal(await page.locator('.atlas .here .name').textContent(),'台北車站');
      // 圖上的數字等於官方票價，也等於面板查到的
      assert.equal(await number('大安'),String(official.fares['台北車站|大安']?.[0]??official.fares['大安|台北車站'][0]));
      assert.equal(await stop('幸福').getAttribute('class').then(c=>c.includes('count')),false,'沒有官方票價的站不標數字');
      await tap('大安',9);
      assert.equal(await page.inputValue('#destination'),'大安','點偏一點也算');
      assert.match(await page.innerText('.trip-facts'),new RegExp('全票 '+await number('大安')+' 元'));
      assert.match(await page.locator('.trip .action').getAttribute('href'),/\/metro\/drive\/\?line=\w+&start=\w+&end=\w+/);
      assert.ok(await page.locator('.atlas .trip-line path').count()>=2);
      await page.click('[data-count="time"]');
      assert.equal(await number('大安'),await total(page));
      assert.equal(await stop('幸福').getAttribute('class').then(c=>c.includes('count')),true,'環狀線有時間');
      const still0=await view();
      await tap('東門');
      await page.waitForTimeout(400);
      assert.equal(await view(),still0,'看得到的站不移動地圖');
      await page.click('.shut');
      assert.equal(await page.locator('.atlas svg.focus').count(),0);
      assert.equal(new URL(page.url()).search,'');
      const before=await view(), frame=await page.locator('.atlas').boundingBox();
      await page.mouse.move(frame.x+520,frame.y+420); await page.mouse.down(); await page.mouse.move(frame.x+640,frame.y+480,{steps:5}); await page.mouse.up();
      assert.notEqual(await view(),before,'拖曳會移動');
      assert.equal(await page.inputValue('#destination'),'','拖曳不算點車站');
      const y=await page.evaluate(()=>scrollY), still=await view();
      await page.mouse.wheel(0,120); await page.waitForTimeout(250);
      assert.equal(await view(),still,'一般滾輪留給頁面');
      assert.ok(await page.evaluate(()=>scrollY)>y);
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      await page.click('[data-zoom="full"]');
      assert.deepEqual(await page.locator('#map').evaluate(n=>[n.clientWidth,n.clientHeight]),[1280,900]);
      await page.locator('.atlas').press('Escape');
      assert.equal(await page.locator('#map.full').count(),0);
      // 下緣的路線列：在圖上標出來，再點一次取消
      await page.click('.line-card[data-line="y"]');
      assert.match(await page.innerText('.line-info'),/環狀線[\s\S]*14 站[\s\S]*開這條線/);
      assert.match(page.url(),/\?line=y$/);
      assert.equal(await page.locator('.atlas .stop.on').count(),14);
      await page.click('.line-card[data-line="y"]');
      assert.equal(await page.locator('.atlas svg.focus').count(),0);
      // 規劃中的車站只說明，不排搭法；從車站頁來的連結把那一站當起點
      await page.goto(base+'/metro/?at=sb22');
      assert.match(await page.innerText('.spot-info'),/八堵[\s\S]*尚未通車/);
      assert.equal(await page.locator('.spot-info .action').count(),0);
      await page.goto(base+'/metro/?at=a12');
      assert.equal(await page.inputValue('#origin'),'機場第一航廈');
      assert.equal(await page.locator('.atlas .count').count(),0);
      assert.equal(await page.locator('.atlas-count button:disabled').count(),2);
      // 每一站輪流當起點：站名不壓到別的站名、圓圈與「你在這裡」的牌子
      for(const lang of ['','/en','/ja']){
        await page.goto(base+lang+'/metro/');
        const clash=await page.evaluate(()=>{
          const at=(n,k)=>parseFloat(n.style.getPropertyValue(k)), half=document.querySelector('.atlas .pin rect').getAttribute('width')/2, bad=[];
          for(const from of metroPlaces.values()){
            if(!from.open) continue;
            Object.assign(window.metroView,{from,trip:null,line:null,at:null});
            document.dispatchEvent(new CustomEvent('metro:view'));
            const all=[...document.querySelectorAll('.atlas .stop')].map(a=>{
              const n=a.querySelector('.name'), q=n.getBBox(), d=a.querySelector('.dot'), num=k=>Number(d.getAttribute(k));
              return {n:n.textContent,here:a.classList.contains('here'),l:q.x+at(n,'--x'),t:q.y+at(n,'--y')+2,w:q.width,h:q.height-4,x:num('cx'),y:num('cy'),r:num('r')};
            });
            all.forEach((a,i)=>all.forEach((b,j)=>{
              if(i===j) return;
              const over=j>i&&a.l<b.l+b.w-2&&b.l<a.l+a.w-2&&a.t<b.t+b.h-2&&b.t<a.t+a.h-2;
              const x=Math.max(a.l,Math.min(b.x,a.l+a.w)), y=Math.max(a.t,Math.min(b.y,a.t+a.h));
              const mark=b.here?Math.abs(x-b.x)<half&&Math.abs(y-b.y)<10:Math.hypot(x-b.x,y-b.y)<b.r;
              if(over||mark) bad.push(from.name+'：'+a.n+' / '+b.n);
            }));
          }
          return bad;
        });
        assert.deepEqual(clash,[],lang||'zh');
      }
      return 'fares, minutes, one tap, drag, full screen, lines, planned, labels';
    },
    async 末班車(){
      const say=(page,to)=>page.evaluate(name=>{ document.dispatchEvent(new CustomEvent('metro:pick',{detail:{name}})); return document.querySelector('.trip-facts .late')?.innerText.replace(/\s+/g,' ')??null; },to);
      const dim=page=>page.locator('.atlas .late .name').allTextContents();
      // 白天只寫時刻，不變暗；直達是官方末班車，轉乘是往回推的時間；沒有官方時刻的路線不寫
      const day=await open('/metro/?at=r10',{now:'2026-12-28T14:00:00+08:00'});
      assert.deepEqual([await say(day,'淡水'),await say(day,'動物園'),await say(day,'機場第一航廈')],['末班車 '+official.ends['R10|R28'][1],'最晚 00:12 上車',null]);
      assert.deepEqual(await dim(day),[]);
      // 每一對車站：最晚的走法不會比建議的早，也不會晚過起站任何一班末班車
      const odd=await day.evaluate(()=>{
        const bad=[];
        for(const a of metroPlaces.values()) if(a.open) for(const [name,legs] of tripsFrom(metroNetwork(),a.name)){
          const by=legs.length?latestFor(legs):null;
          if(by==null) continue;
          const late=lastTrip(a.name,name);
          if(late.by<by||by>legEnds(legs[0]).last||late.by>legEnds(late.trip[0]).last||by<22*60) bad.push(a.name+' '+name);
        }
        return bad;
      });
      assert.deepEqual(odd,[]);
      const night=await open('/metro/?at=r10',{now:'2026-12-29T00:20:00+08:00'});
      const gone=await dim(night);
      assert.ok(gone.includes('動物園')&&gone.includes('小碧潭')&&!gone.includes('淡水')&&!gone.includes('幸福'),gone.join());
      assert.match(await night.innerText('.atlas-count p'),/現在 00:20，變暗的站/);
      assert.match(await say(night,'淡水'),/^末班車 00:36 剩 1[56] 分$/);
      assert.match(await say(night,'動物園'),/^末班車已過 首班 06:00$/);
      // 建議的搭法趕不上，先給還到得了的走法
      const other=await open('/metro/?at=br10',{now:'2026-12-28T23:50:00+08:00'});
      assert.match(await say(other,'南港軟體園區'),/^末班車 00:35/);
      // 使用者在別的時區也用台灣時間；收班後不整張變暗；跨年夜整晚行駛
      const shut=await open('/metro/?at=r10',{now:'2026-12-29T02:30:00+08:00',timezoneId:'America/New_York'});
      assert.deepEqual(await dim(shut),[]);
      assert.match(await shut.innerText('.atlas-count p'),/末班車都開走了，首班車 06:00/);
      const eve=await open('/metro/?at=r10',{now:'2027-01-01T00:40:00+08:00'});
      assert.deepEqual([await say(eve,'淡水'),await dim(eve)],['跨年夜整晚有車',[]]);
      const board=await open('/metro/station/r10/',{now:'2026-12-29T00:40:00+08:00'});
      assert.deepEqual((await board.locator('#line-r .ends').allInnerTexts()).map(t=>t.replace(/\s+/g,' ')),['首班 06:00 末班 00:36 已過','首班 06:00 末班 00:45 剩 5 分']);
      return 'official times, working back, dimmed stops, time zone, New Year';
    },
    async 路線動畫(){
      const page=await open('/metro/?at=r10',{reducedMotion:'no-preference'});
      const tap=name=>page.evaluate(n=>document.dispatchEvent(new CustomEvent('metro:pick',{detail:{name:n}})),name);
      await tap('動物園');
      await page.waitForSelector('.atlas .runner');
      assert.ok(await page.locator('.atlas .ahead').count()>5);
      assert.equal(await total(page),'27','讀屏與複製的數字一直是總時間');
      const seen=await page.evaluate(async()=>{ const out=[]; while(document.querySelector('.runner')){ out.push(Number(document.querySelector('.trip-total b').dataset.now)); await new Promise(requestAnimationFrame); } return out; });
      assert.ok(seen.every((n,i)=>!i||n>=seen[i-1])&&seen.at(-1)<=27&&new Set(seen).size>5,seen.join());
      // 跑到一半點別站：前一段收乾淨
      await tap('淡水'); await page.waitForTimeout(200); await tap('板橋');
      await page.waitForFunction(()=>!document.querySelector('.runner'),null,{timeout:6000});
      assert.equal(await page.locator('.atlas .ahead, .trip-total b[data-now]').count(),0);
      assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.trip-line path')].every(p=>!p.style.visibility&&!p.style.strokeDasharray)),true);
      const calm=await open('/metro/?from=r10&to=br01');
      assert.equal(await calm.locator('.atlas .runner').count(),0,'減少動態效果時直接顯示結果');
      return 'one run, minutes count up, interrupt, reduced motion';
    },
    async 車站與路線頁(){
      const page=await open('/metro/station/br10/');
      assert.equal(await page.inputValue('#origin'),'忠孝復興');
      await page.click('#keep');
      assert.equal(await page.getAttribute('#keep','aria-pressed'),'true');
      await page.locator('.hints button').first().click();
      await page.waitForSelector('.trip');
      await page.goto(base+'/metro/');
      const hints=await page.locator('.hints button').allInnerTexts();
      assert.match(hints[0],/忠孝復興 → /); assert.ok(hints.includes('忠孝復興'),'收藏的車站');
      await page.goto(base+'/metro/bl/');
      const eta=code=>page.locator(`.track li[data-code="${code}"] .eta`).innerText();
      assert.equal(await eta('BL01'),'出發');
      assert.match(await eta('BL12'),/約 \d+ 分\n\d+ 元/);
      await page.selectOption('#origins select','BL12');
      assert.equal(await eta('BL12'),'出發');
      assert.match(await eta('BL13'),/約 \d 分\n20 元/);
      await page.goto(base+'/metro/y/');
      assert.match(await eta('Y20'),/^約 \d+ 分$/,'環狀線只有時間');
      await page.goto(base+'/metro/a/');
      assert.equal(await page.locator('#origins, .eta').count(),0,'機捷沒有逐站時間');
      await page.goto(base+'/en/metro/station/r07/');
      await page.fill('#lookup','taipei main');
      await page.keyboard.press('Enter');
      await page.waitForURL('**/en/metro/station/r10/');
      return 'saved station, line times, search';
    },
    async 手機(){
      let n=0;
      const small=await open('/en/metro/?from=r10&to=o15',{viewport:{width:320,height:568},hasTouch:true,isMobile:true});
      assert.ok(await small.evaluate(()=>document.querySelector('.trip .action').getBoundingClientRect().bottom<=innerHeight));
      await small.click('.unfold');
      assert.ok(await small.evaluate(()=>document.querySelector('#itinerary').scrollWidth<=document.querySelector('#itinerary').clientWidth));
      await small.context().close();
      n++;
      for(const path of ['/metro/','/metro/?from=v26&to=a22','/metro/o/','/metro/station/r10/','/metro/fare/','/en/metro/','/ja/metro/station/a12/']){
        for(const width of [360,390,768]){
          const page=await open(path,{viewport:{width,height:800},hasTouch:true});
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' '+width+' 橫向捲動');
          assert.equal(Math.round(await page.evaluate(()=>{ scrollTo({top:600,behavior:'instant'}); return document.querySelector('header').getBoundingClientRect().top; })),0,'頁首留在上面');
          n++;
          await page.context().close();
        }
      }
      // 起訖、地圖、路線列都在第一個畫面；結果先給重點，展開才看逐站
      const page=await open('/metro/',{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      assert.ok(await page.evaluate(()=>document.querySelector('.line-row').getBoundingClientRect().bottom<=innerHeight));
      assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.atlas svg:not(.ico)')).touchAction),'pan-y','單指上下滑留給頁面');
      await page.evaluate(()=>document.dispatchEvent(new CustomEvent('metro:pick',{detail:{name:'淡水'}})));
      assert.equal(await page.locator('.trip .action').isVisible(),true);
      assert.equal(await page.locator('.trip-legs').isVisible(),false);
      await page.click('.unfold');
      assert.equal(await page.locator('.trip-legs').isVisible(),true);
      // 正式站的錨定廣告由外部程式插入，用同樣屬性的假廣告：路線列與黃色按鈕都要留在廣告外面
      const above=(q,size)=>page.waitForFunction(([q,size])=>document.querySelector(q).getBoundingClientRect().bottom<=innerHeight-size,[q,size],{timeout:4000});
      await page.evaluate(()=>{
        const ad=document.createElement('ins');
        ad.id='fakeAd'; ad.className='adsbygoogle'; ad.dataset.anchorStatus='displayed';
        ad.style.cssText='display:block;position:fixed;left:0;right:0;bottom:0;height:330px;z-index:2147483647';
        document.documentElement.append(ad);
      });
      await above('.trip .action',330);
      await page.evaluate(()=>document.querySelector('.shut').click());
      await above('.line-row',330);
      await page.evaluate(()=>{ document.querySelector('#fakeAd').style.display='none'; });
      await page.waitForFunction(()=>!document.querySelector('.has-ad'),null,{timeout:4000});
      const wide=await open('/metro/?from=r10&to=br01',{viewport:{width:1280,height:800}});
      await wide.evaluate(()=>{
        const ad=document.createElement('ins');
        ad.className='adsbygoogle'; ad.dataset.anchorStatus='displayed';
        ad.style.cssText='display:block;position:fixed;left:0;right:0;bottom:0;height:245px;z-index:2147483647';
        document.documentElement.append(ad);
      });
      await wide.waitForFunction(()=>document.querySelector('.trip .action').getBoundingClientRect().bottom<=document.querySelector('.desk').getBoundingClientRect().bottom&&document.querySelector('.line-row').getBoundingClientRect().bottom<=innerHeight-245,null,{timeout:4000});
      return n+' small layouts';
    }
  };
  try{
    // Eight cold browser contexts at once can overflow the local static
    // server's accept queue, dropping scripts before the tests even begin.
    for(const [name,run] of Object.entries(checks)){
      try{ console.log(name+'：'+await run()); }
      catch(error){ errors.push(name+' '+error.stack); }
      finally{ await Promise.all(browser.contexts().map(context=>context.close())); }
    }
    assert.deepEqual(errors,[]);
    console.log('metro guide UI passed');
  }finally{ await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
