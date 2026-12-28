// Usage: node tools/test_metro.cjs [port] [line,line] with a local static server and Playwright.
// 給路線代碼時只跑那幾條的行車，方便分組同時執行；不給就跑全部。
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:'+Number(process.argv[2]||8000);
const only=process.argv[3]?.split(',');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const errors=[];
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844}});
    page.on('pageerror',e=>{ errors.push(e); console.error(e); });
    const go=async url=>page.goto(base+url,{waitUntil:'domcontentloaded'});
    for(const path of ['/?lang=zh','/en/','/ja/']){
      await go(path);
      const credit=page.locator('.lobby footer .site-credit:last-child');
      assert.equal(await credit.textContent({timeout:6000}),'SecTools.tw');
      assert.match(await credit.getAttribute('href'),/^https:\/\/sectools\.tw\/\?.*utm_campaign=lobby/);
      assert.equal(await page.locator('.metro-entry a').getAttribute('href'),path.split('?')[0]+'metro/');
    }
    await go('/metro/');
    const lines=await page.evaluate(()=>METRO.lines);
    assert.equal(await page.locator('.line-card').count(),Object.keys(lines).length);
    assert.equal(await page.locator('.line-list li').count(),Object.keys(lines).length);
    await go('/metro/r/');
    await page.fill('#lookup','陽光橋');
    await page.locator('#results a').first().click();
    assert.equal(await page.locator('h1').innerText(),'小碧潭站');
    assert.match(await page.locator('.local h2').innerText(),/陽光橋/);
    assert.match(await page.locator('footer .site-credit').getAttribute('href'),/utm_content=metro%2Fstation%2Fg03a/);
    await page.fill('#lookup','A1');
    await page.locator('#results a').first().click();
    assert.equal(await page.textContent('h1'),'台北車站');
    assert.equal(await page.locator('.directions').count(),3);
    assert.match(await page.locator('.adjacent:visible').innerText(),/三重/);
    await page.locator('[data-line="bl"]').click();
    assert.match(await page.locator('.adjacent:visible').innerText(),/善導寺/);
    await page.locator('[data-line="a"]').click();
    assert.equal(await page.locator('.directions:visible').count(),1);
    assert.match(await page.locator('.adjacent:visible').innerText(),/三重/);
    await page.fill('#destination','A12');
    await page.click('#planner .action');
    assert.equal(await page.locator('#itinerary .trip-go a.action').getAttribute('href'),'/metro/drive/?line=a&start=A1&end=A12');
    const planning=await page.evaluate(()=>{
      const network=routeGraph();
      const to=(a,b)=>planMetro(network,a,b)?.map(edge=>edge.to);
      return {
        count:network.size,
        disconnected:[...network.keys()].filter(name=>!to('台北車站',name)),
        branches:to('迴龍','蘆洲'),coast:to('崁頂','淡水漁人碼頭'),
        walk:to('新埔','新埔民生'),planned:!!to('台北車站','八堵')
      };
    });
    assert.deepEqual(planning,{count:170,disconnected:[],branches:['O12','O54'],coast:['V09','V26'],walk:['Y17'],planned:false});
    await go('/metro/station/sb22/');
    assert.equal(await page.locator('#planner').count(),0);
    assert.equal(await page.locator('.local').count(),0);
    assert.match(await page.title(),/尚未通車/);
    await go('/metro/o/');
    await page.locator('[data-service="1"]').click();
    await page.locator('.swap').last().click();
    await page.locator('.action').last().click();
    await page.waitForSelector('.metro-gate',{timeout:8000});
    assert.deepEqual(await page.evaluate(()=>[STATIONS[0].code,STATIONS.at(-1).code]),['O54','O01']);
    assert.equal(await page.evaluate(()=>metroRoute(ROUTES.tamsui,'?line=o&start=O54&end=O21').invalid),true);
    const designs=new Map();
    let trips=0;
    if(only) assert.ok(only.every(key=>lines[key]),'unknown line: '+only);
    if(!only||only.includes('br')){
      // 同一站切換語言，保留原來的月台建築、海報圖版及沿線地標。
      let original;
      for(const lang of ['/','/en/','/ja/']){
        await go(lang+'metro/drive/?line=br&start=BR01&end=BR20');
        const appearance=await page.evaluate(()=>STATIONS.map((st,i)=>{
          const {form,seed,sheet,tile}=metroArchitecture(st,i);
          return [st.code,form,seed,sheet,tile];
        }));
        assert.equal(appearance[0][1],'garden');
        assert.equal(appearance.at(-1)[1],'wing');
        if(original)assert.deepEqual(appearance,original,lang);
        original=appearance;
      }
    }
    for(const [key,line] of Object.entries(lines)){
      if(only&&!only.includes(key)) continue;
      for(const path of line.services){
        for(const codes of [path,[...path].reverse()]){
          const query=new URLSearchParams({line:key,start:codes[0],end:codes.at(-1)});
          await go('/metro/drive/?'+query);
          await page.waitForSelector('.metro-gate',{timeout:6000});
          assert.equal(await page.locator('.metro-gate .station-feature').count(),line.planned?0:1);
          const rates=await page.evaluate(()=>[TRAIN.acc,TRAIN.svc,TRAIN.eb].map(v=>Math.round(v*100)));
          const expected={a:[110,100,130],br:[100,100,235],v:[114,120,280],k:[114,120,280]};
          assert.deepEqual(rates,expected[key]||[100,100,130],key);
          const res=await page.evaluate(()=>{
            sfxOn=false; voiceOn=false; renderLever=()=>{};
            endGame=()=>{S.phase='end';};
            S=fresh(); S.phase='run'; S.tour=true;
            beginService({mode:'tour'}); driveStart();
            for(let frame=0;frame<60*4500&&S.phase==='run';frame++){
              tourDrive(); step(1/60);
            }
            const platforms=STATIONS.map((st,i)=>{
              const {title,tile,sheet,form,bay,height,theme}=metroArchitecture(st,i);
              return {code:st.code,ad:!!title,art:sheet+'-'+tile,form,bay,height,theme};
            });
            return {platforms,codes:STATIONS.map(s=>s.code),stops:S.log.length,done:S.phase==='end',
              missed:S.log.filter(r=>r.miss||Math.abs(r.err)>1.5),url:shareUrl(),pos:S.pos};
          });
          assert.equal(res.url,'https://train.sectools.tw/metro/drive/?'+query);
          assert.deepEqual(res.codes,codes);
          for(const platform of res.platforms){
            assert.equal(platform.ad,!line.planned);
            assert.match(platform.art,/^(metro|landmark)-[0-8]$/);
            const id=key+'-'+platform.code;
            if(designs.has(id)) assert.deepEqual(platform,designs.get(id),'platform changed on return trip');
            designs.set(id,platform);
          }
          assert.ok(res.done&&res.stops===codes.length-1&&!res.missed.length,JSON.stringify(res));
          trips++;
        }
      }
      console.log(key+' OK');
    }
    assert.deepEqual(errors,[]);
    if(!only) assert.ok(new Set([...designs.values()].map(p=>p.form)).size>=7);
    console.log(designs.size+' line stops, '+trips+' full trips, including both directions');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
