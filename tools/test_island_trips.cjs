// node tools/test_island_trips.cjs [port] [--all]
// Drive the route actually opened by each Taiwanese itinerary. No saved game or live data is needed.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const start=Date.now();
  const base='http://127.0.0.1:'+Number(process.argv[2]||8157);
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',err=>errors.push(page.url()+' '+err.message));
    await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
    const visit=path=>page.goto(base+path,{waitUntil:'domcontentloaded'});
    await visit('/alishan/?trip=beimen');
    const trips=await page.evaluate(()=>ISLAND_DATA);
    assert.equal(trips.length,77);
    assert.equal(new Set(trips.map(t=>t.id)).size,trips.length);
    let total=0;
    for(const trip of trips){
      const url='/'+trip.base+'/?trip='+trip.id;
      if(page.url()!==base+url)await visit(url);
      try{
        const result=await page.evaluate(({trip,all})=>{
          const issues=[];
          const check=(ok,msg)=>{if(!ok)issues.push(msg);};
          if(ROUTE.key!==trip.base||ROUTE.journey?.id!==trip.id)throw Error('wrong route');
          check(STATIONS.length===trip.stations.length,'station count');
          for(const [i,st] of STATIONS.entries()){
            const [name,,metres,height]=trip.stations[i];
            check(st.pos===metres-trip.stations[0][2]&&st.name===name,'station or distance '+i);
            check(Math.abs(altitude(st.pos)-height)<=1,'altitude '+name+' '+altitude(st.pos)+' vs '+height);
            check(gradeAt(st.pos)===0,'sloping platform '+name);
          }
          check(ROUTE.desc.split(' · ')[0]===(END/1000).toFixed(2)+' km','cab distance for '+trip.id);
          if(trip.chain!=='yilan'&&trip.chain!=='north'){
            const spots=TOUR_POI[ROUTE.key],shot=spots.find(p=>p[4]?.lens);
            check(spots.length>1&&shot,'missing scenic camera');
            if(shot){
              const [at,side,name,text,{at:jump,lens}]=shot;
              check(at===jump&&at>0&&at<END&&name&&text&&['L','R','F'].includes(side),'invalid scenic cue');
              const subway=ROUTE.journey.zones?.find(([s,e,k])=>k==='underground'&&at>=s&&at<=e);
              if(subway){
                check(lens.length===7&&lens.every(Number.isFinite)&&railTunnel(at)&&railTunnel(at+lens[0])
                  &&lens[1]<-2&&lens[1]>-4.6&&lens[2]>2&&lens[2]<5,'underground camera clearance');
              }else check(lens.length===7&&lens.every(Number.isFinite)&&!railTunnel(at)&&!railTunnel(at+lens[0]),'blocked scenic camera');
            }
            if(AL){
              const count=({bamboo:8,ravine:8,ridge:3,historic:3})[trip.kind]||0;
              check((ROUTE.tunnels?.length||0)===count,'mountain tunnel count');
              for(const [start,end] of ROUTE.tunnels||[]){
                check(start>0&&end<END&&end>start,'invalid mountain tunnel');
                check(railAtmosphere.inside(start+1)&&railTunnel(end-1)&&!railAtmosphere.inside(end+1),'inconsistent portal');
              }
            }
          }
          if(trip.chain==='yilan'||trip.chain==='north'){
            const count={yilanWest:3,yilanHills:8,yilanCoast:8,yilanPlain:0,yilanLuodong:0,yilanSuao:0,northNanao:7,northHeping:2,northChongde:4,northHualien:0}[trip.id];
            check(ROUTE.tunnels.length===count,'Yilan tunnels');
            check(ROUTE.double&&ROUTE.electric&&ROUTE.visElevate,'Yilan track profile');
            for(const [a,b] of ROUTE.tunnels){
              check(railTunnel(a+1)&&railTunnel(b-1)&&!railTunnel(a-1)&&!railTunnel(b+1),'portal '+a);
              check(!STATIONS.some(st=>platformEnd(st)>=a&&platformEntry(st)<=b),'platform in bore '+a);
            }
            for(const c of CROSSINGS){
              check(!railTunnel(c)&&!STATIONS.some(st=>platformEnd(st)>=c-4&&platformEntry(st)<=c+4),'level crossing '+c);
            }
            check(TOUR_POI[ROUTE.key].length>=3,'window commentary');
            for(const [at,side] of TOUR_POI[ROUTE.key])check(!railTunnel(at)&&at>0&&at<END&&['L','F','R'].includes(side),'view at '+at);
          }
          if(trip.id==='northNanao'){
            check(STATIONS.map(st=>st.pos).join(',')==='0,5200,10900,18900','North Link mileage');
            check(!CROSSINGS.length&&loopLat(5040)===8.4,'Yongle tracks');
            check(loopLat(7000)>9&&loopLat(10500)===4.2,'parallel bores and double track');
            check(gradeAt(3420)>0&&gradeAt(9500)<0&&kAt(17820)>0,'North Link terrain');
          }
          if(trip.id==='northHeping'){
            check(STATIONS.map(st=>st.pos).join(',')==='0,3700,16600,21000','Heping distances');
            check(STATIONS.map(platformRight).join(',')==='false,false,true,false','Hanben island');
            check(CROSSINGS.join(',')==='382','Nan’ao crossing K19+282');
            check(ROUTE.tunnels.map(([a,b])=>b-a).join(',')==='1634,10307','Wuta and Guanyin tunnel lengths');
            for(const [a,b] of ROUTE.tunnels)for(let s=a;s<=b;s+=10)
              check(loopLat(s)===LOOP_LAT,'double bore '+s);
            const han=STATIONS[2];
            for(let s=platformEntry(han);s<=platformEnd(han);s++)
              check(loopLat(s)===han.trackSpacing&&!kAt(s),'Hanben platform clearance '+s);
            check(hepingRivers.every(([a,b])=>a<b&&![a+1,b-1].some(railTunnel)),'clear bridge sites');
            check(TOUR_POI[ROUTE.key].length===13,'Heping views');
          }
          if(trip.id==='northHualien'){
            check(STATIONS.map(st=>st.pos).join(',')==='0,5300,10600,17100,21700','Chongde to Hualien distances');
            check(STATIONS.map(st=>Number(platformRight(st))).join('')==='00110','island platform doors');
            check(TOUR_POI[ROUTE.key].length===13,'Liwu viewpoints');
            check(CROSSINGS.length===12&&huabeiLeftRail(18392)===-4.48,'port crossing');
            for(const st of STATIONS)for(let s=platformEntry(st);s<=platformEnd(st);s+=2){
              check(Math.abs(loopLat(s)-(st.trackSpacing||LOOP_LAT))<.001,'island track spacing '+s);
              check(gradeAt(s)===0&&kAt(s)===0,'straight platform '+s);
            }
            for(const [i,[a,b]] of huabeiRivers.entries()){
              check(CROSSINGS.every(c=>c+5<a||c-5>b),'road on bridge '+a);
              for(const s of [a,(a+b)/2,b])check(gradeAt(s)===0&&Math.abs(loopLat(s)-(i===1?14:LOOP_LAT))<.001,'bridge clearance '+s);
            }
          }
          if(trip.id==='northChongde'){
            check(STATIONS.map(st=>st.pos).join(',')==='0,7900,17900','Heren and Chongde distances');
            check(STATIONS.map(st=>st.platformLength).join(',')==='280,300,230','Chongde platform lengths');
            check(STATIONS.every(st=>!platformRight(st))&&!CROSSINGS.length,'left doors and no level crossings');
            check(ROUTE.tunnels.map(([a,b])=>b-a).join(',')==='3095,2411,2106,2682','Heping and cliff tunnel lengths');
            const bores=ROUTE.journey.parallelBores;
            check(bores.length===ROUTE.tunnels.length,'paired tunnel count');
            for(const [i,[a,b]] of ROUTE.tunnels.entries()){
              const [u,v]=bores[i];
              check(u<v&&Math.max(a,u)<Math.min(b,v),'paired portals '+i);
              for(let s=Math.min(a,u);s<=Math.max(b,v);s+=10)
                check(Math.abs(loopLat(s)-(i?9.6:LOOP_LAT))<.001,'track spacing in tunnel '+s);
            }
            for(const st of STATIONS)for(let s=platformEntry(st);s<=platformEnd(st);s++)
              check(loopLat(s)===LOOP_LAT&&gradeAt(s)===0,'station clearance '+s);
            check(chongdeRivers.length===5,'five river crossings');
            for(const [i,[a,b]] of chongdeRivers.entries()){
              check(a<b&&[...ROUTE.tunnels,...bores].every(([u,v])=>b<u||a>v),'bridge outside both bores '+a);
              check([a,(a+b)/2,b].every(s=>Math.abs(loopLat(s)-(i<2?LOOP_LAT:9.6))<.001),'bridge track spacing '+a);
            }
            check(TOUR_POI[ROUTE.key].length===13,'Chongde views');
          }
          if(trip.id==='yilanPlain'){
            check(STATIONS.map(st=>st.pos).join(',')==='0,2200,6300,11000,14700','plain distances');
            check(CROSSINGS.length===17&&CROSSINGS[0]===318&&CROSSINGS.at(-1)===14247,'plain crossings');
            check(TOUR_POI[ROUTE.key].length===6,'plain views');
          }
          if(trip.id==='yilanLuodong'){
            check(STATIONS.map(st=>st.pos).join(',')==='0,5800,7000,8800','Luodong distances');
            check(CROSSINGS.join(',')==='455,5894,7176','Luodong crossing positions');
            check(Math.abs(gradeAt(940)-8.971)<.01&&gradeAt(4600)===0&&Math.abs(gradeAt(5230)+8.337)<.01,'viaduct profile');
            check(kAt(455)<0&&kAt(4650)===0,'crossing bend and straight river span');
            check(STATIONS.map(platformRight).join(',')==='false,true,true,false','island doors');
            for(const st of STATIONS.slice(1,3)){
              for(let s=platformEntry(st);s<=platformEnd(st);s++)check(loopLat(s)===st.trackSpacing&&gradeAt(s)===0,'island clearance '+s);
            }
            check(loopLat(4640)===LOOP_LAT&&loopLat(7176)===LOOP_LAT,'bridge and gate clearances');
            check(TOUR_POI[ROUTE.key].length===8,'Luodong views');
          }
          if(trip.id==='yilanSuao'){
            check(STATIONS.map(st=>st.pos).join(',')==='0,5000,10100,13400','Su’ao distances');
            check(STATIONS.map(st=>st.name).join(',')==='羅東,冬山,蘇澳新,蘇澳','Xinma suspended');
            check(CROSSINGS.join(',')==='338,569,2814,10749,12678','grade crossings');
            check(gradeAt(3150)>0&&gradeAt(4530)===0&&gradeAt(8959)===-10&&gradeAt(8960)===2.3,'Dongshan viaduct');
            check(kAt(8290)<0&&kAt(9210)>0&&kAt(12000)<0,'Xinma and port curves');
            for(let p=platformEntry(STATIONS[1]);p<=platformEnd(STATIONS[1]);p++){
              check(kAt(p)===0&&gradeAt(p)===0&&suaoLoopWidth(p)===11.4,'station clearance '+p);
            }
            check(TOUR_POI[ROUTE.key].length===14,'Su’ao views');
          }
          if(trip.id==='shenao'){
            check(SHENAO&&END===4700&&STATIONS[1].pos===4300,'Shenao distances');
            check(platformRight(STATIONS[0])&&!platformRight(STATIONS[1])&&!platformRight(STATIONS[2]),'platform side');
            check(CROSSINGS.join(',')==='1543,1780','crossing chainages');
            check(railTunnel(2300)&&railTunnel(4360)&&!railTunnel(4250)&&!railTunnel(4600),'tunnel boundaries');
            check(platformEnd(STATIONS[1])<ROUTE.tunnels[1][0],'museum platform ends before the tunnel');
            check(Math.abs(kAt(1200)-1/201)<.00002,'interchange bend');
            check(visElev(END)<-40&&Math.cos(fr(END).th)<-.85,'downhill and return toward coast');
          }
          for(const [i,b] of BLOCKS.entries()){
            check(b.pos>(BLOCKS[i-1]?.pos??0)&&b.pos<END&&b.pos<b.end,'block '+i);
            const sig=signalAhead(b.pos-.05,null);
            check(sig.pos===b.pos&&sig.aspect==='G','open signal '+i);
            check(signalAhead(b.pos-.05,{front:b.pos+1,length:40}).aspect==='R','occupied signal '+i);
          }
          check(signalAhead(END,null).aspect===null,'signal past terminus');
          for(const {s,e,v} of LIMITS)check(s>=0&&s<e&&e<=END&&v>0&&v<=LINE_MAX,'limit at '+s);
          for(const part of [...GRADES,...CURVES])check(part.s>=0&&part.s<part.e&&part.e<=END&&Number.isFinite(part.k??part.g),'track at '+part.s);
          sfxOn=false;voiceOn=false;renderLever=()=>{};
          endGame=()=>{S.phase='end';};
          const runs=[];
          for(const train of all?TRAINS[ROUTE.key]:TRAINS[ROUTE.key].slice(0,1)){
            configureTrain(train);
            for(const weather of all?[ROUTE.envs[0],AL?'mist':'rain']:[ROUTE.envs[0]]){
              ENV=ENVS[weather];
              setDiff('pro');
              S=fresh();S.phase='run';S.tour=true;
              beginService({mode:'tour'});driveStart();
              const tag=train.key+'/'+weather;
              for(const [i,st] of STATIONS.entries())if(i){
                check(st.arr>STATIONS[i-1].dep&&st.dep>=st.arr,'timetable '+st.name);
              }
              const deadline=(STATIONS.at(-1).arr*2+240)*30;
              for(let frame=0;frame<deadline&&S.phase==='run';frame++){
                tourDrive();
                step(1/30);
                if(!Number.isFinite(S.pos+S.v+S.t))throw Error(tag+' nonfinite movement');
                if(frame===900&&S.pos<1){issues.push(tag+' failed to start');break;}
              }
              check(S.phase==='end'&&Math.abs(S.pos-END)<1.5,tag+' ended '+S.phase+' at '+S.pos+'/'+END);
              check(S.log.length===STATIONS.length-1&&S.log.every((s,i)=>!s.miss&&s.name===STATIONS[i+1].name&&Math.abs(s.err)<=1.5&&Number.isFinite(s.late)),tag+' stops '+JSON.stringify(S.log));
              check(!S.spad&&!S.pens.spad,tag+' passed stop signal');
              if(trip.id==='northHeping'||trip.id==='northChongde'||trip.id==='northHualien')
                check(Math.abs(S.log.at(-1).late)<=5,tag+' pacing through consecutive North-Link limits');
              runs.push({tag,time:Math.round(S.t),scheduled:STATIONS.at(-1).arr,late:S.log.map(s=>Math.round(s.late)),maxError:Math.max(...S.log.map(s=>Math.abs(s.err))).toFixed(2)});
            }
          }
          return {issues,runs,blocks:BLOCKS.length};
        },{trip,all:process.argv.includes('--all')});
        for(const r of result.runs)console.log(trip.id,r.tag,r.time+'/'+r.scheduled+'s','stops',r.late.length,'blocks',result.blocks,'late',r.late.join(','),'max error',r.maxError);
        total+=result.runs.length;
        errors.push(...result.issues.map(msg=>trip.id+' '+msg));
      }catch(e){errors.push(trip.id+' '+e.message);}
    }
    console.log(total+' runs in '+((Date.now()-start)/1000).toFixed(1)+'s');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
