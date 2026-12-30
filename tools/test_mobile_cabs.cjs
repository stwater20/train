// node tools/test_mobile_cabs.cjs [origin] [optional screenshot directory] [optional route keys...]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const shots=process.argv[3],requested=process.argv.slice(4);
if(shots)mkdirSync(shots,{recursive:true});

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const p=await browser.newPage({locale:'zh-TW',isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(p.url()+' '+e.message));
    p.on('console',msg=>{
      if(msg.type()==='error' && !msg.text().includes('ERR_FAILED'))console.error(p.url(),msg.text());
    });
    let engine;
    await p.route('**/*',async r=>{
      const url=r.request().url();
      if(url.startsWith(base+'/'))return r.continue();
      if(!url.includes('/npm/three@'))return r.abort();
      if(process.env.THREE_JS)return r.fulfill({path:process.env.THREE_JS,contentType:'application/javascript'});
      // Playwright routing disables HTTP caching. Share a single engine download.
      engine??=r.fetch();
      return r.fulfill({response:await engine});
    });
    await p.goto(base+'/',{waitUntil:'domcontentloaded'});
    const routes=requested.length?requested:await p.evaluate(()=>ROUTE_KEYS);
    if(!requested.length){
      await p.goto(base+'/metro/drive/?line=br',{waitUntil:'domcontentloaded'});
      routes.push(...await p.evaluate(()=>Object.keys(METRO.lines).map(k=>'metro-'+k)));
    }
    let count=0;
    for(const route of routes){
      const path=route.startsWith('metro-')?'/metro/drive/?line='+route.slice(6):'/'+route+'/';
      await p.goto(base+path,{waitUntil:'domcontentloaded'});
      await p.locator('.lobby').waitFor();
      const models=await p.evaluate(async()=>{
        frame=()=>{};voiceOn=sfxOn=false;
        await startGame(false,{mode:'regular'});
        if(!R3)throw Error(ROUTE.key+' '+$('cabError').textContent);
        Object.assign(S,{v:5,pos:70,t:24,depOK:true,obs:null,notch:0,eff:0,score:11999});
        toastEl.setAttribute('data-off','');
        return TRAINS[ROUTE.key].map(t=>t.key);
      });
      for(const [width,height] of [[390,844],[844,390],[320,568],[667,375],[568,320]]){
        await p.setViewportSize({width,height});
        const report=await p.evaluate(()=>{
          const rows=[];
          for(const train of TRAINS[ROUTE.key]){
            // Test locked rolling stock in memory only. Use the real cab, camera,
            // controls, canvas size and CSS in each orientation.
            configureTrain(train);setCabDescription();hud(lastHud+100);resize();render(.05);
            const issues=[];
            const check=(value,msg)=>{if(!value)issues.push(msg);};
            const desk=isN700ST()?R3.cam.getObjectByName('N700ST-cab'):R3.cabUI.group;
            check(desk.visible && desk.name===(isN700ST()?'N700ST-cab':'driver-'+train.key),'desk');
            const box=el=>el.getBoundingClientRect();
            const canvas=box(cv),hudTop=box(document.querySelector('.hud')).top;
            check(Math.abs(canvas.width/canvas.height-R3.cam.aspect)<.015,'camera aspect');
            check(canvas.height>100 && canvas.bottom<=hudTop+1,'HUD over window '+Math.round(canvas.bottom-hudTop));
            check(Math.abs(box(fx).height-canvas.height)<1 && Math.abs(box(fx).top-canvas.top)<1,'frame');
            const sourceLink=ROUTE.metro?null:box(document.querySelector('.rail-source'));
            if(sourceLink)check(sourceLink.bottom<=canvas.bottom+1,'attribution');
            const keys=['bUp','bDown','bN','bHorn','bDoor','bEB'].map(id=>$(id));
            const controls=box(document.querySelector('.console'));
            check(box($('score')).right<=innerWidth && box($('cabHome')).left>=0,'header');
            for(const k of keys){
              const b=box(k);
              check(b.width>=30 && b.height>=28 && b.bottom<=innerHeight+1 && b.right<=innerWidth+1 && b.left>=0,k.id+' bounds');
              check(b.right<=controls.right && b.bottom<=controls.bottom && k.scrollWidth<=k.clientWidth+1,k.id+' overflow');
              check(k.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),k.id+' covered');
            }
            const ratios=[];
            let edge=0,lower=0;
            const visible=[],ray=new THREE.Raycaster();
            nextTick();
            const hint=box(document.querySelector('.nx-go'));
            if(hint.width)check(hint.top>=canvas.top-1&&hint.right<=canvas.right+1,'driving hint out of view');
            desk.traverseVisible(m=>{if(m.isMesh)visible.push(m);});
            desk.traverseVisible(m=>{
              if(!m.isMesh||m.geometry.type!=='PlaneGeometry')return;
              const source=m.material.map?.image;
              if(!source||!(source.width===384&&source.height===224||source.width===640&&source.height===384))return;
              const {width:w,height:h}=m.geometry.parameters;
              const project=(x,y)=>m.localToWorld(new THREE.Vector3(x*w,y*h,0)).project(R3.cam);
              // Project two equal texture-space radii to catch squeezing that
              // DOM measurements and checking group.scale alone cannot detect.
              const a=project(.25,0).sub(project(-.25,0));
              const b=project(0,.25).sub(project(0,-.25));
              const pixels=v=>Math.hypot(v.x*W,v.y*H);
              ratios.push(pixels(a)/pixels(b)*source.height/source.width);
              // The top of a screen can sit behind the 3D visor even when
              // all four corners project inside the windscreen.
              ray.setFromCamera(project(0,.46),R3.cam);
              check(ray.intersectObjects(visible,false)[0]?.object===m,'obscured monitor '+ratios.length);
              for(const x of [-.5,.5])for(const y of [-.5,.5]){
                const pt=project(x,y);
                if(hint.width)check(hint.bottom<canvas.top+canvas.height*(1-pt.y)/2,'driving hint covers screen');
                edge=Math.max(edge,Math.abs(pt.x));lower=Math.max(lower,-pt.y);
                if(sourceLink && canvas.left+canvas.width*(1+pt.x)/2<sourceLink.right)
                  check(canvas.top+canvas.height*(1-pt.y)/2<=sourceLink.top+1,'monitor under attribution');
              }
            });
            check(ratios.length>=3,'missing monitors');
            check(edge<.94 && lower<.94,'screen clipping '+edge.toFixed(3)+' '+lower.toFixed(3));
            check(ratios.every(r=>r>.94&&r<1.06),'distorted dial '+ratios[0]?.toFixed(3));
            rows.push({key:train.key,ratios:ratios.map(r=>+r.toFixed(3)),issues});
          }
          return rows;
        });
        assert.deepEqual(report.map(r=>r.key),models);
        for(const r of report)for(const s of r.issues)errors.push(route+'/'+r.key+' '+width+' '+s);
        count+=report.length;
        console.log(route,width,report.map(r=>r.key+' '+r.ratios[0]+(r.issues.length?' '+r.issues.join(','):'')).join(' | '));
        if(shots)await p.screenshot({path:join(shots,route.replaceAll('/','-')+'-'+width+'.png')});
      }
    }
    assert.deepEqual(errors,[]);
    console.log(count+' mobile cab layouts passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
