// node tools/test_tra.cjs http://127.0.0.1:8128
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8128';
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.route('**/*',route=>{
      const u=route.request().url();
      return u.startsWith(base)||u.includes('three@')?route.continue():route.abort();
    });
    const load=async route=>{
      await page.goto(base+'/'+route+'/',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.lobby');
    };
    await load('hualien');
    await page.setViewportSize({width:390,height:844});
    await page.click('[data-dialog=practice]');
    const boardStart=page.locator('#practiceFromBoards');
    const distances=page.locator('[data-practice] [data-distance]');
    assert.ok(await boardStart.isChecked());
    assert.deepEqual(await distances.allTextContents(),['836','800','640','800']);
    await boardStart.uncheck();
    assert.deepEqual(await distances.allTextContents(),Array(4).fill('280'));
    await boardStart.check();
    await page.keyboard.press('Escape');
    await page.evaluate(async()=>{
      frame=()=>{};sfxOn=false;voiceOn=false;
      await startGame(true);resize();render(1/30);
    });
    await page.click('#coachGo');
    await page.click('#coachGo');
    const indication=await page.evaluate(()=>{
      for(let i=0;i<106;i++){step(1/60);tutTick();}
      render(1/30);hud(performance.now()+500);
      return [dispatchLit(),document.querySelector('#hErrBox').dataset.info];
    });
    assert.deepEqual(indication,[true,'開車燈亮']);
    await page.click('.callcue');
    assert.deepEqual(await page.evaluate(()=>{tutTick();return [S.calls.ok,T_.i];}),[1,2]);
    // Skip the run-up, but use the actual simulation, HUD and touch handler.
    assert.deepEqual(await page.evaluate(()=>{
      tutContinue();setNotch(3);tutTick();
      S.pos=180;S.v=10;tutTick();tutContinue();
      setNotch(0);tutTick();S.pos=280;tutTick();
      if(!S.coachHold || !coachEl.textContent.includes(traSpeedMarker))throw Error('wrong tutorial landmark');
      tutContinue();
      Object.assign(S,{pos:299.99,v:10,notch:0});
      hud(lastHud+120);
      const note=document.querySelector('#tripStrip .limit-note');
      const approaching=[note?.textContent,note?.offsetWidth>0,$('hLim').textContent];
      step(1/60);tutTick();hud(lastHud+120);
      return [...approaching,S.cue,S.calls.ok,!!document.querySelector('#tripStrip .limit-note'),$('hLim').textContent];
    }),['下段 110',true,'45',null,1,false,'110']);
    await page.setViewportSize({width:1060,height:730});
    const result=await page.evaluate(async()=>{
      const check=(ok,message)=>{if(!ok) throw Error(message);};
      setDiff('easy');
      await startGame(false,{mode:'regular'});
      // Independently check each post in world space, including the curve at Zhixue.
      // Each stop mark is 25 m before the far edge. The platforms at Ji'an,
      // Zhixue, Pinghe and Shoufeng span 316, 280, 120 and 280 m respectively.
      const boards=R3.scene.children.filter(o=>o.name.startsWith('tra-approach-'));
      check(boards.length===20&&!R3.scene.getObjectByName('tra-500m'),'four sets of five countdown boards');
      for(const [i,entry] of [3109,12145,15205,16945].entries()){
        const st=STATIONS[i+1];
        check(st.pos-approachDistance(i+1)===entry-545,'practice before first board '+st.name);
        for(let n=5;n>=1;n--){
          const name='tra-approach-'+st.name+'-'+n;
          const b=boards.find(o=>o.name===name);
          check(b,'missing '+name);
          const f=fr(entry-100*n), x=b.position.x-f.x,z=b.position.z-f.z;
          const lat=x*f.rx+z*f.rz;
          check(Math.abs(x*f.dx+z*f.dz)<1e-6 && Math.abs(b.position.y-f.y)<1e-6,name+' chainage');
          check(lat< -2 && lat> -2.6 && Math.abs(b.rotation.y+f.th)<1e-6,name+' clearance and facing');
        }
      }
      S.obs=null;
      const tick=n=>{for(let i=0;i<n;i++)step(1/60);};
      const sign=(name,s)=>{
        const post=R3.scene.getObjectByName(name);
        check(post,'missing '+name);
        const f=fr(s),dx=post.position.x-f.x,dz=post.position.z-f.z;
        check(Math.abs(dx*f.dx+dz*f.dz)<1e-6 && dx*f.rx+dz*f.rz< -2,name+' left of track at correct chainage');
        return post;
      };
      const discs=post=>post.children.filter(m=>m.material.map);
      check(R3.speedSigns.children.length===5 && !R3.scene.getObjectByName('tra-release-300'),'all numeric speed boards');
      for(const [s,regular,tilt] of [[300,110,120],[1930,90,115],[2560,110,120],[8220,80,105],[8910,110,120]]){
        const post=sign('tra-limit-'+s,s);
        const [lower,upper]=discs(post).sort((a,b)=>a.position.y-b.position.y);
        check(discs(post).length===2 && lower.name==='standard-'+regular && upper.name==='tilting-'+tilt,'paired curve limits '+s);
        check(lower.position.y>=2.4 && upper.position.y-lower.position.y>upper.geometry.parameters.radius+lower.geometry.parameters.radius,'visible lower disc and separate upper disc '+s);
        const pixel=(m,x)=>m.material.map.image.getContext('2d').getImageData(x,128,1,1).data;
        const [r,g,b]=pixel(upper,12);
        check(r>190 && g<110 && b<60 && pixel(upper,34)[2]>220 && pixel(lower,12)[2]>220,'orange-red rim only on upper disc '+s);
      }
      const lamp=()=>{
        render(1/30);
        return R3.dispatchLamps[0].glow.visible;
      };
      check(!S.depOK && !lamp(),'lamp off before release');
      setNotch(1);
      check(S.notch<0,'power interlock');
      tick(105);
      check(lamp() && S.depOK && S.cue.c.zh==='出發 All Right！','lamp release and call');
      check(driveCall()==='dep1' && S.calls.ok===1,'departure call');
      S.pos=STATIONS[1].pos; S.next=1; action();
      check(S.doors && !lamp(),'no lamp while boarding');
      S.dwell=.001;tick(1);
      check(!S.depOK && !usesDispatchLamp() && departureWait().includes('哨音'),'whistle stop');
      tick(210);
      check(S.depOK && driveCall()==='dep2','second release');
      // Use the game's normal unlock conditions in this isolated test profile.
      setFlag('gradeA_hualien');
      save('cabXP',RANKS[3].xp);
      const seen=[];
      for(const t of TRAINS.hualien){
        const old=R3.stopBoards[0].material[4].map;
        const changed=TRAIN.cars!==t.cars;
        pickTrain(t);
        check(TRAIN_LEN===t.length && ROUTE.cars===t.cars,'formation '+t.key);
        check(!changed || R3.stopBoards.every(b=>b.material[4].map!==old),'stop boards '+t.key);
        const end=LIMITS[0].e;
        const cap=t.tilt?120:110;
        check(currentLimit(end-.01)===45 && currentLimit(end)===cap && currentLimit(end+.01)===cap,'front crosses '+t.key);
        S=fresh();S.phase='run';beginService({mode:'regular'});driveStart();
        check(currentLimit(2090)===(t.tilt?115:90) && currentLimit(8380)===(t.tilt?105:80),'curve limits '+t.key);
        Object.assign(S,{depOK:true,pos:end-.01,notch:0,v:10,obs:null});
        hud(lastHud+100);
        check($('roLimitSub').textContent==='下段 '+cap && !S.cue,'preview '+t.key);
        tick(1);hud(lastHud+100);
        check(!S.cue && $('hLim').textContent===String(cap) && $('roLimitSub').textContent==='km/h','front limit and no release prompt '+t.key);
        // Run above the old ceiling while the rear is still well inside the slow zone.
        S.v=64/3.6;tick(70);
        check(S.pos<end+t.length && S.pens.atp===0 && S.pens.over===0 && !S.atpOver,'no stale penalty '+t.key);
        check(S.calls.tot===0 && !S.cue,'no extra calls '+t.key);
        for(const zone of LIMITS.slice(1)){
          check(currentLimit(zone.e-.01)===zone.v && currentLimit(zone.e)===cap,'curve exit '+t.key);
        }
        S=fresh();S.phase='run';beginService({mode:'works'});
        check(currentLimit(2169.99)===40 && currentLimit(2170)===(t.tilt?115:90),'work to curve '+t.key);
        S=fresh();S.phase='run';S.tour=true;beginService({mode:'tour'});driveStart();
        // Give the slower E200 a chance to reach the same occupied block.
        if(t.key==='chu')S.lead.dwell+=30;
        let atRed=0,waiting=false,slow=false;
        endGame=()=>{S.phase='end';};
        for(let i=0;i<1800*60 && S.phase==='run';i++){
          tourDrive();step(1/60);
          if(S.sig.aspect==='R'){
            if(S.v<.01 && S.sig.pos-S.pos<45){atRed++;waiting=true;}
            if(currentLimit()===45) slow=true;
          }
          check(!S.atpSig && !S.spad,'tour overran a red signal');
        }
        check(slow && waiting && S.phase==='end' && S.log.every(l=>!l.miss),'yellow, stop and proceed '+t.key);
        seen.push([t.key,CARS(),Math.round(atRed/6)/10]);
      }
      pickTrain(TRAINS.hualien[0]);
      const approach=(pos,mode='regular')=>{
        S=fresh();S.phase='run';beginService({mode});driveStart();
        Object.assign(S,{depOK:true,pos,v:8,notch:0,obs:null});
      };
      const firstEnd=limitEnd(LIMITS[0]);
      approach(firstEnd-.01);S.yellowUntil=firstEnd+20;tick(1);
      check(!S.release && !S.cue && currentLimit()===45,'caution overrides release');
      tick(180);check(!S.release && currentLimit()===110,'no false board call after yellow');
      approach(firstEnd-.01);S.job.limits=[...LIMITS,{s:firstEnd,e:700,v:35}];tick(1);
      check(!S.release && currentLimit()===35,'adjacent lower limit');
      approach(firstEnd-.01,'works');tick(1);
      check(S.cue?.c.zh==='限速 35！','imminent slow order wins');
      check(!R3.speedSigns.visible && R3.workSigns.visible,'work mode swaps the speed boards');
      const posted=at=>discs(R3.workSigns.children.find(post=>post.userData.boundary===at)).map(m=>m.name).join('/');
      check(posted(510)==='standard-35' && posted(660)==='standard-110/tilting-120','first work zone');
      check(posted(2000)==='standard-40' && posted(2170)==='standard-90/tilting-115','second work zone');
      check(!R3.workSigns.children.some(post=>post.userData.boundary===2090 || post.name.includes('release')),'no conflicting work-zone sign');
      approach(1985,'works');tick(1);hud(lastHud+100);
      check(!S.cue && currentLimit(2090)===40 && $('roAhead').textContent.includes('40'),'slow order overrides curve');
      approach(2169.99,'works');hud(lastHud+100);
      check($('roLimitSub').textContent==='下段 90','effective limit under overlap');
      tick(1);
      check(!S.cue && currentLimit()===90,'no extra call at end of temporary limit');
      S.pos=2221;tick(1); // The signal at 2640 enters the 420 m call range.
      check(S.cue?.c.zh==='閉塞 All Right！','normal signal call preserved');
      driveCall();tick(1);
      check(!S.cue,'no release call after block call');
      S.yellowUntil=S.pos+30;tick(1);
      check(!S.cue && currentLimit()===45 && !traLimitNotice(45),'caution retains priority');
      approach(limitEnd(LIMITS[1])-.01);tick(1);
      check(!R3.workSigns.visible && R3.speedSigns.visible && currentLimit()===110,'normal curve and work signs hidden');
      approach(firstEnd-.01);S.obs={state:'active',c:650};tick(1);
      check(!S.release && !S.cue,'no release during obstruction');
      approach(firstEnd-.01);S.lead.front=1400;tick(1);
      check(!S.cue && S.sig.aspect==='R','no premature call outside the signal range');
      S.pos=S.sig.pos-759;tick(1);
      check(S.cue?.c.zh==='閉塞險阻！','approaching a red takes precedence');
      S=fresh();S.phase='run';beginService({mode:'regular'});driveStart();S.depOK=true;S.obs=null;
      S.pos=13839.96;S.v=10;S.next=3;tick(1);
      const colors=()=>BLOCKS.map((b,i)=>blockAspect(i)).join('');
      check(colors().includes('GYR') && S.sig.aspect==='R' && currentLimit()===45,'caution to occupied block');
      S.pos=14875;S.v=0;tick(1);render(1/30);
      check(R3.signals.map(s=>s.aspect).join('')===colors(),'all 3D heads match occupancy');
      check(R3.leadCars.length===8&&R3.leadCars.every(c=>c.visible),'preceding consist');
      check(S.cue.c.zh==='閉塞險阻！','stop call');
      S.lead.front=S.sig.end+S.lead.length-.1;tick(1);
      check(S.sig.aspect==='R','rear still in block');
      S.lead.front+=.2;tick(1);
      check(S.sig.aspect==='Y' && S.cue.c.zh==='閉塞注意！','release and fresh call');
      S.lead.front+=1200;tick(1);
      check(S.sig.aspect==='G' && currentLimit()===45,'hold restriction to next signal');
      S.lead=newTraffic();S.v=11;tick(1);
      check(S.atpSig && S.pens.atp>0,'ATP protects occupied section');
      S.pos=14899.99;tick(1);
      check(S.spad && S.pens.spad>0,'SPAD on overrun');
      tick(1200);setNotch(3);
      check(S.v===0 && S.spad && S.notch<0,'hold while occupied');
      S.lead.front=S.redEnd+S.lead.length+1;tick(1);
      check(!S.spad && currentLimit()===45,'protected recovery');
      S=fresh();beginService({mode:'practice',stop:3});
      check(!S.lead && currentLimit()===110,'no artificial traffic in stopping practice');
      check(S.pos===14660,'start before the first Pinghe board');
      return seen;
    });
    assert.deepEqual(result.map(r=>r[1]),['8','10','12','9','14','8','8','4']);
    console.log('Consists and stopped seconds at red',result);
    await load('hualien');
    assert.deepEqual(await page.evaluate(()=>[CARS(),TRAIN_LEN]),['8',164.3]);
    for(const lang of ['en','ja']){
      await load(lang+'/hualien');
      assert.equal(await page.evaluate(()=>CALLS.dep().zh),'出發 All Right！');
      assert.ok(await page.evaluate(()=>drivingManual().includes('5 吉安')&&signName(STATIONS[2])==='志學'));
      assert.ok(await page.evaluate(()=>drivingManual().includes(traSpeedMarker)&&buildTut().some(s=>s.text.includes(traSpeedMarker))));
    }
    await load('pingxi');
    await page.evaluate(async()=>{
      frame=()=>{};voiceOn=sfxOn=false;
      await startGame(false,{mode:'regular'});
      const check=(ok,message)=>{if(!ok)throw Error(message);};
      const at=(group,position,v)=>{
        const entries=group.children.filter(post=>post.userData.boundary===position);
        check(entries.length===1 && entries[0].getObjectByName('standard-'+v),'number at '+position);
      };
      const boards=R3.speedSigns;
      at(boards,180,50);at(boards,2380,30);at(boards,2540,50);at(boards,7950,40);at(boards,10160,35);
      check(!boards.children.some(b=>b.userData.boundary>=END || b.name.includes('release')),'no end-of-line board');
      check(currentLimit(2379.99)===40 && currentLimit(2380)===30 && currentLimit(2540)===50,'consecutive zones');
      beginService({mode:'works'});
      at(R3.workSigns,3840,50);at(R3.workSigns,7150,45);
      check(currentLimit(7149.99)===30 && currentLimit(7150)===45,'work to curve');
    });
    await load('enoden');
    await page.evaluate(async()=>{
      frame=()=>{};voiceOn=sfxOn=false;
      await startGame(false,{mode:'regular'});
      const post=R3.scene.getObjectByName('jp-release-160');
      if(!post || R3.scene.getObjectByName('jp-release-3600'))throw Error('Enoden end board placement');
      const tex=post.children[1].material[4].map.image.getContext('2d');
      const white=(x,y)=>tex.getImageData(x,y,1,1).data[0]>200;
      if(!white(25,100)||!white(215,100)||white(120,40)||white(120,160))throw Error('Japanese end board orientation');
      if(!drivingManual().includes('上下黑、左右白'))throw Error('Japanese sign in manual');
      if(limitEnd(LIMITS[0])!==160+TRAIN_LEN || currentLimit(160)!==LIMITS[0].v)throw Error('Japanese rear clearance');
      S.pos=limitEnd(LIMITS[0])-.01;S.v=5;step(1/60);
      if(S.release || currentLimit()!==LINE_MAX)throw Error('TRA prompt leaked onto Enoden');
    });
    await load('haneda');
    assert.equal(await page.evaluate(()=>practiceHTML().includes('practiceFromBoards')||approachDistance(1)!==280),false);
    assert.deepEqual(await page.evaluate(()=>[DJP,CALLS.dep().ja,BLOCKS.length]),[true,'出発進行！',0]);
    await load('tamsui');
    assert.deepEqual(await page.evaluate(()=>{driveStart();return [S.depOK,BLOCKS.length];}),[true,0]);
    assert.deepEqual(errors,[]);
    console.log('TRA dispatch, calls, front-of-train speed changes, ATP, practice and route isolation OK');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
