// 本機伺服器啟動後執行 node tools/test_trips.cjs [port]。只在獨立瀏覽器環境內跑物理與計分。
'use strict';

const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function main(){
  const base='http://127.0.0.1:'+Number(process.argv[2]||8000);
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({locale:'zh-TW'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
    const routes=await page.evaluate(()=>ROUTE_KEYS);
    assert.ok(routes.length);
    for(const key of routes){
      await page.goto(base+'/'+key+'/',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.lobby');
      const result=await page.evaluate(()=>{
        for(const selector of ['.lobby-logo','#cabHome']){
          if(document.querySelector(selector)?.pathname!==pagePath(LANG))
            throw Error('Missing home link on '+ROUTE.key);
        }
        if(!document.querySelector('.line-card[data-route="'+ROUTE.key+'"]'))
          throw Error('Missing route in lobby: '+ROUTE.key);
        const n=1+END/10;
        if(!corridor||[corridor.bearing,corridor.left,corridor.right].some(a=>a.length!==n))
          throw Error('Incomplete corridor for '+ROUTE.key);
        for(let i=0;i<n;i++){
          const expected=corridor.bearing[i]/1000;
          if(!Number.isFinite(expected)||Math.abs(fr(i*10).th-expected)>.0001)
            throw Error('Track and survey disagree at '+i*10);
        }
        for(const [s,x,h,w] of [...corridor.lots,...(corridor.far||[])]){
          if(s<0||s>END||!Number.isFinite(x)||!(h>0&&w>0))throw Error('Invalid building at '+s);
        }
        if(ROUTE.key==='hualien'){
          if(STATIONS.map(t=>t.pos).join()!=='0,3400,12400,15300,17200'||CROSSINGS.length!==9)throw Error('Incorrect valley distances');
          if(!(fr(8900).y>60&&fr(12400).y<50&&LINE_MAX===110))throw Error('Valley profile missing');
          if(!(kAt(2300)>.001&&kAt(8700)<-.001))throw Error('Missing Ji’an or Mugua bend');
        }
        const notes=TOUR_POI[ROUTE.key];
        if(!notes.every(([s],i)=>s>=0&&s<=END&&(!i||notes[i-1][0]<s)))throw Error('Tour notes out of order');
        // 快轉物理，跳過音效、操縱桿重繪與結束畫面。每次換線都重新載入。
        for(const [i,st] of STATIONS.entries()){
          const art=stationDesign(st,i);
          if(!art.title||!Number.isInteger(art.tile)||art.tile<0||art.tile>8) throw Error('Missing poster for '+st.name);
        }
        sfxOn=false;
        voiceOn=false;
        renderLever=()=>{};
        endGame=()=>{S.phase='end';};
        const runs=[];
        function start(mode,stop){
          S=fresh();
          S.phase='run';
          S.tour=mode==='tour';
          beginService({mode,stop});
          driveStart();
        }
        for(const train of TRAINS[ROUTE.key]){
          configureTrain(train); // exercise physics for locked stock too
          if(ROUTE.key==='hualien'){
            const table={emu500:[2.88,2.84,3.12],emu800:[2.52,4.32,4.68],emu900:[2.52,4.32,4.68],emu3000:[2.52,3.6,4.32],
              chu:[1.368,2.448,3.348],ppush:[1.872,2.988,3.816],puyuma:[2.448,3.528,4.248],taroko:[2.304,3.42,4.14]};
            const rates=[tractionAt(TRAIN,1),brakingAt(TRAIN,8,false),brakingAt(TRAIN,9,false)];
            if(rates.some((v,i)=>Math.abs(v*3.6-table[train.key][i])>.0001))throw Error('Invalid rates '+train.key);
            start('tour'); S.v=15;
            ENV=ENVS.morning;
            const dry=brakeDistance(4);
            ENV=ENVS.rain;
            if(!(brakeDistance(4)>dry&&brakeDistance(9)<brakeDistance(8)))throw Error('Brake prediction '+train.key);
          }
          for(const weather of ['morning','rain']){
            ENV=ENVS[weather];
            setDiff(weather==='rain'||DJP||THSR?'pro':'easy');
            start('tour');
            for(let frame=0;frame<(THSR?12000:1800)*60&&S.phase==='run';frame++){
              tourDrive();
              step(1/60);
            }
            if((DJP||THSR)&&S.log.some(r=>r.trank==='延誤')){
              throw Error('Unreachable timetable '+train.key+'/'+weather+' '+JSON.stringify(S.log.map(r=>[r.name,Math.round(r.late)])));
            }
            const ok=S.phase==='end'&&S.log.length===stopCount&&
              S.log.every(r=>!r.miss&&Math.abs(r.err)<=1.5);
            runs.push({train:train.key,weather,ok,position:S.pos});
          }
        }
        start('peak');
        S.pos=STATIONS[1].pos;
        const side=seatSide();
        action();
        action(-side);
        action(-side);
        const denied=!S.doors&&!S.log.length&&S.pens.side===Math.round(10*DIFF.penK);
        action(side);
        const boarded=S.doors&&S.log.length===1&&S.job.confirmed===0&&S.job.load<=S.job.capacity;

        if(ROUTE.mrt){
          setNotch(3);
          if(S.notch>0)throw Error('Power with doors open');
          S.dwell=.005;
          step(1/60);
          setNotch(3);
          if(S.notch!==3||S.depHold||!S.depOK||S.depPen)throw Error('Metro departure held after closing doors');
          start('regular');
          if(!S.depOK||currentLimit(LIMITS[0].e)!==LINE_MAX)throw Error('Metro cab limit not released');
          start('works');
          const z=workZones[0];
          if(currentLimit(z.e-.1)!==z.v||currentLimit(z.e)!==LINE_MAX)throw Error('Metro work zone limit');
        }else if(ROUTE.key==='hualien'){
          start('regular');
          if(['G','Y','R'].map(aspect=>CALLS.sig(aspect).zh).join('/')!=='閉塞 All Right！/閉塞注意！/閉塞險阻！')throw Error('Block call mismatch');
          if(S.depOK||!inSpeedZone(LIMITS[0],LIMITS[0].e+1))throw Error('Railway departure or rear clearance');
        }

        const bonuses=[];
        for(let i=0;i<2;i++){
          start('eco');
          S.job.coast=coastTarget;
          S.log=STATIONS.slice(1).map(()=>({err:.5}));
          finishService();
          bonuses.push(S.job.result.xp);
        }
        start('practice',1);
        S.pos=STATIONS[1].pos+.25;
        S.v=0;
        action();
        const practice=S.phase==='practiceEnd'&&load('cabPractice',{})[practiceKey(1)]===.25&&
          load('cabRuns',0)===0&&load('cabXP',0)===0;
        return {key:ROUTE.key,runs,denied,boarded,bonuses,practice};
      });
      assert.equal(result.key,key);
      assert.deepEqual(result.runs.filter(r=>!r.ok),[],key);
      assert.ok(result.denied&&result.boarded&&result.practice,key);
      assert.deepEqual(result.bonuses,[180,0],key);
      console.log(key,result.runs.length,'trips OK');
    }
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
  }
}
main().catch(err=>{console.error(err);process.exitCode=1;});
