// node tools/test_express.cjs [port or origin]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const arg=process.argv[2]||'8000';
const base=/^\d+$/.test(arg)?'http://127.0.0.1:'+arg:arg.replace(/\/$/,'');

async function main(){
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(page.url()+' '+e.message));
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
    const routes=await page.evaluate(()=>{
      // Check that earning badges preserves the driver's existing collection.
      unlockAch('perfect');
      return ROUTE_KEYS;
    });
    assert.ok(routes.length>=12 && routes.includes('hualien'));
    let unlocked;
    for(const route of ['hualien',...routes.filter(k=>k!=='hualien'),'metro-br']){
      const path=route==='metro-br'?'/metro/drive/?line=br':'/'+route+'/';
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.locator('.lobby').waitFor();
      const result=await page.evaluate(async first=>{
        // Drive the production lifecycle and physics without WebGL or real time.
        frame=()=>{};
        prepareCab=async()=>true;
        sfxOn=voiceOn=false;
        const check=(ok,msg)=>{if(!ok)throw Error(ROUTE.key+' at '+S.pos+' m: '+msg);};
        const ids=['zeroPass','zeroSonic','zeroCentury'];
        const ordinary=book=>Object.entries(book).filter(([id])=>!ids.includes(id));
        const progress=()=>JSON.stringify([ordinary(ACH),ordinary(load('cabAch',{})),FLAGS,STAMPS,Object.keys(localStorage)
          .filter(k=>/^cab(Flags|Stamps|Best|XP|Runs|TrainSeen|Streak|EnvDone|EnvSeen|Tours|Duties|Practice|Precision|DutyDays)|^rail(Tape|View)_/.test(k))
          .sort().map(k=>[k,localStorage.getItem(k)])]);
        const rewards=count=>{
          const saved=load('cabAch',{});
          ids.forEach((id,i)=>{
            check(ACHS.some(a=>a.id===id),'unknown achievement '+id);
            check(i<count ? Number.isSafeInteger(ACH[id])&&ACH[id]>0 : !Object.hasOwn(ACH,id),
              'unexpected achievement state '+id+' (expected '+count+')');
            check(saved[id]===ACH[id],'achievement not persisted '+id);
          });
        };
        rewards(first?0:3);

        // Start with a regular run to catch a recording left active across restarts.
        await startGame(false,{mode:'regular'});
        const regular=()=>[currentLimit(0),...LIMITS.map(z=>currentLimit(z.s))];
        const original=regular(),before=progress();
        async function launch(request,expected){
          if(request===undefined)await startGame(false,{mode:'express'});
          else await startGame(false,{mode:'express',multiplier:request});
          check(S.phase==='run'&&S.express===true&&!S.tour&&!S.tut,'manual express did not start');
          check(S.multiplier===expected&&currentLimit()===LINE_MAX*expected,'incorrect multiplier or limit');
        }
        function finish(notch){
          const cap=LINE_MAX*S.multiplier;
          for(let i=0;i<8;i++)horn(); // ordinarily earns an achievement
          setNotch(notch);
          check(S.notch===notch,'power interlock');
          let peak=0,cruising=false;
          for(let i=0;i<60*1800 && S.phase==='run';i++){
            step(1/60);
            peak=Math.max(peak,S.v);
            check(!S.atpOver&&!S.atpSig&&!S.spad&&!S.doors,'forced stop');
            if(S.phase!=='run')break;
            check(S.eff>=0 && S.notch===notch,'unexpected braking');
            check(currentLimit()===cap,'speed restriction');
            if(first&&!cruising&&peak*3.6>=cap-1e-6){
              cruising=true;
              rewards(S.multiplier===50?1:2); // Top speed alone must not award a badge.
            }
            if(i%30===0)runBook.sample();
          }
          check(S.phase==='end'&&S.pos===END,'did not finish exactly at the terminus');
          check(!S.log.some(r=>r.miss)&&Object.values(S.pens).every(n=>n===0),'missed stop or penalty');
          check(peak>0&&Math.abs(S.maxV-peak)<1e-6,'invalid peak speed');
          check(notch===5?Math.abs(peak*3.6-cap)<1e-6:peak<343,'wrong speed for notch '+notch);
          check(progress()===before&&!S.precision&&!S.dutyCompleted,'changed ordinary progress, ranking or replay');
          return Math.round(S.maxV*3.6);
        }

        if(first){
          // Asking for 100× cannot bypass the lock. Hitting Mach 1 without
          // finishing must not unlock either the pass or the sonic achievement.
          await launch(100,50);
          setNotch(5);
          for(let i=0;i<60*30&&S.v<343;i++)step(1/60);
          check(S.phase==='run'&&S.v>=343,'could not reach Mach 1 before arrival');
          rewards(0);
          await launch(undefined,50);
          finish(1);
          rewards(1);
          await launch(100,100);
          finish(1);
          rewards(1); // Finishing below Mach 1 and below the cap earns neither speed badge.
        }
        await launch(undefined,50);
        const fifty=finish(5);
        rewards(first?2:3);
        await launch(100,100);
        const hundred=finish(5);
        rewards(3);
        const stamps=ids.map(id=>ACH[id]);

        await startGame(false,{mode:'regular'});
        check(S.phase==='run'&&!S.express&&S.pos===0&&S.v===0,'failed to reset the run');
        check(JSON.stringify(regular())===JSON.stringify(original),'regular speed restrictions not restored');
        S.v=(currentLimit()+DIFF.atp+5)/3.6;
        step(1/60);
        check(S.atpOver&&S.pens.atp>0,'regular ATP or penalties disabled');
        return {key:ROUTE.metro?'metro-'+ROUTE.metro:ROUTE.key,fifty,hundred,stamps};
      },!unlocked);
      assert.equal(result.key,route);
      assert.equal(result.hundred,2*result.fifty);
      if(!unlocked){
        unlocked=result.stamps;
        await page.reload({waitUntil:'domcontentloaded'});
        await page.locator('.lobby').waitFor();
        assert.deepEqual(await page.evaluate(()=>[ACH.zeroPass,ACH.zeroSonic,ACH.zeroCentury]),unlocked);
      }else assert.deepEqual(result.stamps,unlocked,'repeat runs must preserve unlock dates');
      assert.deepEqual(errors,[]);
      console.log(route,result.fifty+'/'+result.hundred,'km/h OK');
    }
    console.log(routes.length+1,'routes at 50× and 100×, achievements and regular restarts passed');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
