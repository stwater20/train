// node tools/test_live_clusters.cjs http://127.0.0.1:8159 [screenshots/] --offline
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require('playwright');
const {base,screenshots,offline,setupOffline} = require('./live_test_fixtures.cjs');
assert.ok(offline,'Only runs with --offline');
(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    for (const [width,prefix,hint] of [[390,'',''],[1360,'','放大'],[1360,'/en','Click to zoom'],[1360,'/ja','拡大']]) {
      const page = await browser.newPage({viewport:{width,height:844},locale:'zh-TW',
        reducedMotion:'reduce',hasTouch:width===390,serviceWorkers:'block'});
      const errors = [];
      page.on('pageerror',e=>{errors.push(e.message); console.error(e.message);});
      await setupOffline(page);
      // Keep all inspection code out of the served script.
      const script = readFileSync(join(__dirname,'../js/live.js'),'utf8').replace(
        'map.on(\'dragstart\'', 'window.checkMap=()=>({map,markers,shown,follow,hit,path,unproj,paintJourney,select}); map.on(\'dragstart\'');
      await page.route(new URL(base).origin+'/js/live.js*',r=>r.fulfill({body:script,contentType:'application/javascript'}));
      await page.goto(base+prefix+'/live/?t=10:00&x=0',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.checkMap?.().markers.some(m=>m.group));
      await page.locator('#loading').waitFor({state:'hidden'});
      await page.waitForFunction(()=>Number(document.querySelector('#sThsr').textContent)>0);
      const snap = async name => {
        if(screenshots) await page.screenshot({path:join(screenshots,name+'-'+width+prefix.slice(1)+'.jpg'),quality:95});
      };
      await snap('clusters');
      const initial = await page.evaluate(()=>{
        const {map,markers,shown,hit} = checkMap();
        const point = m => ({x:m.x,y:m.y});
        const represented = markers.flatMap(m=>m.group || [m.t]);
        if(new Set(represented).size!==represented.length || !represented.every(t=>shown.includes(t))) throw Error('Duplicate or hidden trains');
        if(represented.length!==shown.length || !markers.some(m=>!m.group)) throw Error('Sparse trains missing');
        for(const [sys,id] of [['tra','sTra'],['thsr','sThsr']]){
          if(represented.filter(t=>t.sys===sys).length!==Number(document.getElementById(id).textContent)) throw Error('Total mismatch '+sys);
        }
        if(markers.some(m=>hit(m.x,m.y)!==m)) throw Error('Hit target mismatch');
        const m = markers.find(m=>m.group && m.y>220 && m.y<600);
        return {zoom:map.getZoom(),p:point(m),count:markers.length,total:represented.length,group:m.group.length};
      });
      console.log(width,initial);
      assert.ok(initial.total>initial.count);
      if(width>390){
        await page.mouse.move(initial.p.x,initial.p.y);
        await page.waitForFunction(text=>checkMap().map.getCanvas().title.includes(text),hint,{timeout:5000});
        if(prefix){ assert.deepEqual(errors,[]); await page.close(); continue; }
      }
      const tap = ({x,y})=> width===390 ? page.touchscreen.tap(x,y) : page.mouse.click(x,y);
      await tap(initial.p);
      await page.waitForFunction(z=>checkMap().map.getZoom()>z && !checkMap().map.isMoving(),initial.zoom);
      assert.ok(!await page.evaluate(()=>!!checkMap().follow));
      await page.waitForFunction(n=>checkMap().markers.some(m=>!m.group || m.group.length<n),initial.group);
      await snap('expanded');
      // Test single targets at street scale, even if the chosen region needs more zoom steps.
      await page.evaluate(()=>{const {map}=checkMap();map.jumpTo({zoom:11.5});});
      await page.waitForFunction(()=>{
        const {markers,map,unproj}=checkMap();
        return markers.length && markers.every(m=>{
          const pt=map.project(unproj(m.t.x,m.t.y));
          return Math.hypot(pt.x-m.x,pt.y-m.y)<.01;
        });
      });
      await page.waitForFunction(()=>checkMap().markers.length && !checkMap().markers.some(m=>m.group));
      const single = await page.evaluate(()=>{
        const {markers}=checkMap();
        const m=markers.find(m=>m.t.moving && m.y>160 && m.y<660 && m.x>innerWidth*.3 && m.x<innerWidth-58);
        return m && {x:m.x,y:m.y,no:m.t.no};
      });
      assert.ok(single,'Expected a visible moving train');
      console.log('Single',single);
      await tap(single);
      await page.waitForFunction(no=>checkMap().follow?.no===no,single.no,{timeout:5000});
      await page.evaluate(()=>{
        const {map,follow:t,path,unproj,paintJourney,select} = checkMap();
        const data=()=>map.getSource('journey').serialize().data.features;
        const lines=data()[0].geometry.coordinates;
        const i=t.pr.i, seg=path(t.sys,t.stops[i].id,t.stops[i+1].id);
        if(lines.length!==1 || String(lines[0][0])!==String(unproj(t.x,t.y)) ||
          String(lines[0].at(-1))!==String(unproj(...seg.pts.at(-1)))) throw Error('Incorrect next-stop segment');
        const atStop={...t,moving:false,x:seg.pts[0][0],y:seg.pts[0][1],pr:{i,f:-1}};
        paintJourney(atStop);
        if(data()[0].geometry.coordinates[0].length!==seg.pts.length) throw Error('Wrong segment at station');
        const oldBeat = window.liveBeat;
        window.liveBeat={on:true,dj:true};
        paintJourney(t,true);
        if(data()[0].geometry.coordinates.length!==t.stops.length-1)throw Error('DJ route truncated');
        window.liveBeat=oldBeat;
        paintJourney(t,true);
        if(data()[0].geometry.coordinates.length!==1)throw Error('DJ route persisted');
        paintJourney({...t,pr:{i:t.stops.length-1,f:-1},moving:false});
        if(data().length)throw Error('Line after final stop');
        select(null);
        if(data().length)throw Error('Line after deselection');
      });
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
