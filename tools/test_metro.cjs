// Usage: node tools/test_metro.cjs [port] [line,line] with a local static server and Playwright.
// 給路線代碼時只跑那幾條的行車，方便分組同時執行；不給就跑全部。
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:'+Number(process.argv[2]||8000);
const only=process.argv[3]?.split(',');

async function checkStationArt(page,go){
  const designs=new Map();
  let original;
  for(const lang of ['zh','en','ja']){
    await go((lang==='zh'?'/':'/'+lang+'/')+'metro/drive/?line=br&start=BR01&end=BR20');
    const {stops,places,scenes,stations}=await page.evaluate(()=>{
      const stations=[],drawn=new Set(),images=new Map();
      const canvas=document.createElement('canvas');
      canvas.width=384;canvas.height=112;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      function checkMural(st,style){
        if(drawn.has(st.slug))return;
        drawn.add(st.slug);
        ctx.clearRect(0,0,canvas.width,canvas.height);
        metroMural(ctx,canvas.width,canvas.height,st,style);
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const colors=new Set();
        for(let i=0;i<pixels.length;i+=4){
          if(pixels[i+3]!==255)throw Error('unpainted mural: '+st.slug);
          if(colors.size<8)colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2]);
        }
        if(colors.size<8)throw Error('empty mural: '+st.slug);
        // Compare renders from this run only. The artwork can change freely.
        const image=canvas.toDataURL();
        if(images.has(image))throw Error('duplicate mural: '+st.slug+' and '+images.get(image));
        images.set(image,st.slug);
      }
      // Architecture reads the active line. Keep each route change synchronous
      // and restore the actual trip before the next animation frame.
      const active=ROUTE;
      try{
        for(const [line,route] of Object.entries(METRO.lines)){
          for(const path of route.services)for(const codes of [path,[...path].reverse()]){
            ROUTE=metroRoute(ROUTES.tamsui,new URLSearchParams({line,start:codes[0],end:codes.at(-1),...route.loop&&{dir:codes===path?'cw':'ccw'}}));
            const bays=metroBoardingBays(ROUTE);
            if(bays.some(({d,car},i)=>d<2||d>ROUTE.trainLen||
              (i>0&&d-bays[i-1].d<3.8)||Boolean(car)!==ROUTE.thirdRail))
              throw Error('invalid platform boarding position: '+line);
            if(ROUTE.thirdRail&&new Set(bays.map(b=>b.car)).size!==ROUTE.cars)
              throw Error('missing platform car number: '+line);
            ROUTE.stations.forEach((st,i)=>{
              const {title,...style}=metroArchitecture(st,i);
              stations.push({line,forward:ROUTE.forward,code:st.code,slug:st.slug,local:metroSceneName(st),
                island:st.island,platform:st.plat,underground:st.underground,...style});
              checkMural(st,style);
            });
          }
        }
      }finally{ROUTE=active;}
      return {stops:METRO.stops,places:metroPlaces,scenes:metroMuralScenes,stations};
    });
    const slugs=new Set(Object.values(stops).map(([,slug])=>slug));
    assert.deepEqual(new Set(Object.keys(places)),slugs,lang+' station names');
    assert.deepEqual(new Set(Object.keys(scenes)),slugs,lang+' mural coverage');
    assert.equal(new Set(Object.values(scenes)).size,slugs.size,'duplicate mural composition');
    assert.deepEqual(new Set(stations.map(st=>st.code)),new Set(Object.keys(stops)),lang+' route coverage');
    if(lang==='ja')assert.equal(stops.R10[0],'台北駅');
    if(original)assert.deepEqual({places,scenes},original,lang+' station data');
    else original={places,scenes};
    for(const st of stations){
      const [name,slug]=stops[st.code],id=st.line+'-'+st.code+(st.forward?'':'-reverse');
      assert.equal(st.slug,slug,id);
      assert.equal(st.local,places[slug][0],id);
      if(lang!=='ja')assert.equal(name,places[slug][lang==='en'?1:0],id);
      assert.ok(Number.isInteger(st.seed),id);
      if(designs.has(id))assert.deepEqual(st,designs.get(id),lang+' station changed: '+id);
      else designs.set(id,st);
    }
  }
  assert.equal(designs.get('br-BR01').form,'garden');
  assert.equal(designs.get('br-BR20').form,'wing');
  assert.equal(designs.get('r-R10').form,'vault');
  assert.equal(designs.get('r-R10').island,true);
  assert.equal(designs.get('bl-BL12').platform,'L');
  assert.equal(designs.get('br-BR20').platform,'R');
  assert.equal(designs.get('br-BR24').underground,false);
  assert.equal(designs.get('a-A7').underground,true);
  assert.deepEqual(await page.evaluate(()=>[true,false].flatMap(forward=>[
    metroPlatformNumber('bl','BL12',forward),metroPlatformNumber('r','R10',forward)
  ])),[3,1,4,2]);
  console.log(Object.keys(original.scenes).length+' distinct station murals and bilingual signs in zh/en/ja');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const errors=[];
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844}});
    page.on('pageerror',e=>{ errors.push(e); console.error(e); });
    const go=async url=>page.goto(base+url,{waitUntil:'domcontentloaded'});
    for(const path of ['/?lang=zh','/en/','/ja/']){
      await go(path);
      const credit=page.locator('.lobby footer .site-credit a:first-child');
      assert.equal(await credit.locator('b').textContent({timeout:6000}),'SecTools.tw');
      assert.match(await credit.getAttribute('href'),/^https:\/\/sectools\.tw\/\?.*utm_campaign=lobby/);
      assert.equal(await page.locator('.metro-entry a').getAttribute('href'),path.split('?')[0]+'metro/');
    }
    await go('/metro/');
    const {lines,stops}=await page.evaluate(()=>METRO);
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
        southern:[...network.keys()].filter(name=>!to('台北車站',name)),
        isolated:[...network.keys()].filter(name=>!to('台北車站',name)&&!to('籬仔內',name)),
        branches:to('迴龍','蘆洲'),coast:to('崁頂','淡水漁人碼頭'),
        walk:to('新埔','新埔民生'),planned:!!to('台北車站','八堵')
      };
    });
    const openStops=Object.values(lines).filter(l=>!l.planned).flatMap(l=>l.services.flat());
    const count=new Set(openStops.map(code=>stops[code][1])).size;
    assert.deepEqual(planning,{count,southern:lines.c.services[0].map(c=>stops[c][0]),isolated:[],branches:['O12','O54'],coast:['V09','V26'],walk:['Y17'],planned:false});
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
    if(!only||only.includes('br'))await checkStationArt(page,go);
    for(const [key,line] of Object.entries(lines)){
      if(only&&!only.includes(key)) continue;
      for(const path of line.services){
        const full=line.loop?[...path,path[0]]:path;
        for(const codes of [full,[...full].reverse()]){
          const query=new URLSearchParams({line:key,start:codes[0],end:codes.at(-1)});
          if(line.loop)query.set('dir',codes===full?'cw':'ccw');
          await go('/metro/drive/?'+query);
          await page.waitForSelector('.metro-gate',{timeout:6000});
          assert.equal(await page.locator('.metro-gate .station-feature').count(),line.planned?0:1);
          const rates=await page.evaluate(()=>[TRAIN.acc,TRAIN.svc,TRAIN.eb].map(v=>Math.round(v*100)));
          const expected={a:[110,100,130],br:[100,100,235],v:[114,120,280],k:[114,120,280],c:[110,120,280]};
          assert.deepEqual(rates,expected[key]||[100,100,130],key);
          const res=await page.evaluate(()=>{
            sfxOn=false; voiceOn=false; renderLever=()=>{};
            endGame=()=>{S.phase='end';};
            S=fresh(); S.phase='run'; S.tour=true;
            beginService({mode:'tour'}); driveStart();
            for(let frame=0;frame<60*6000&&S.phase==='run';frame++){
              tourDrive(); step(1/60);
            }
            const platforms=STATIONS.map((st,i)=>{
              const spacing=st.returnX??-4.2;
              for(const s of [st.pos-PL+21,st.pos,st.pos+29]){
                if(Math.abs(metroReturnTrack(s)-spacing)>1e-6)throw Error('platform clearance '+st.code);
              }
              if(platformRight(st)!==(st.banks.find(b=>b.boarding).side===1))throw Error('boarding side '+st.code);
              const {title,tile,sheet,form,bay,height,theme,seed}=metroArchitecture(st,i);
              return {code:st.code,ad:!!title,art:sheet+'-'+tile,form,bay,height,theme,seed};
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
