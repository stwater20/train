'use strict';
// Distances use the published stops. Grades between level platforms, track
// geometry, block spacing and running times are for the simulator.
function islandRoute(base,id){
  const trip=ISLAND_DATA.find(t=>t.id===id&&t.base===base.key);
  if(!trip)return base;
  const forest=trip.base==='alishan',mountain=forest&&trip.kind!=='plain';
  const electric=!forest&&!['shenao','neiwan','jiji'].includes(id);
  const name=L(...trip.name),origin=trip.stations[0][2];
  const lineMax=forest?(mountain?30:40):electric?85:50;
  // Extra running seconds measured on each leg with station approaches,
  // full consist clearance and the slowest available forest locomotive.
  const margin=({beimen:[21,6,70],dulishan:[52,68],jiaoliping:[27,67],fenqihu:[34,75],
    shizilu:[27,65],erwanping:[103],summit:[24,58],zhaoping:[63],shenmu:[61],
    sunrise:[28,55],mianyue:[17,23,61],shuishan:[63],liujia:[7,3,5,6],
    shalun:[7,6],chengzhui:[13],shenao:[15,4],yilanWest:[18,14,12],yilanSuao:[2,24,60],northNanao:[32,25,36],northHeping:[38,0,29],northChongde:[9,16],northHualien:[12,9,9,35]})[id];
  const stations=trip.stations.map(([name,en,km],i)=>({
    name,en,ja:name,pos:km-origin,leg:i?Math.ceil((km-trip.stations[i-1][2])*3.6/(lineMax*.88))+31+(margin?.[i-1]??0):0
  }));
  if(trip.chain==='yilan'){
    for(const st of stations){
      if(st.name==='暖暖')st.platformLength=215; // road crossing at K1+396
      if(st.name==='猴硐')st.platformLength=200; // keep the mine entrance clear
    }
  }
  const limits=[],grades=[],curves=[],blocks=[],loops=[],crossings=[];
  const n=stations.length, end=stations[n-1].pos;
  const seed=ISLAND_DATA.indexOf(trip)+1;
  // Paired bends keep the corridor inside the mountain mesh.
  for(let i=1;i<n;i++){
    const a=stations[i-1].pos,b=stations[i].pos,run=b-a;
    const g=1000*(trip.stations[i][3]-trip.stations[i-1][3])/(run-190);
    const mid=2*Math.round((a+b)/4), ripple=forest?Math.min(7,Math.max(0,56-Math.abs(g))):electric?4:8;
    const start=a+56,stop=b-134;
    grades.push({s:start,e:mid,g:g+ripple},{s:mid,e:stop,g:g-ripple*(mid-start)/(stop-mid)});
    limits.push({s:a,e:a+Math.min(165,run*.25),v:forest?18:electric?55:35});
    if(i===n-1)limits.push({s:b-Math.min(225,run*.28),e:b,v:forest?15:electric?45:30});
    if(!trip.double&&i<n-1)loops.push({s:b-(forest?145:250),e:b+90,st:i});
    const stride=mountain?335:680;
    if(trip.headings){
      // Soften the track graph near junctions, keep a platform's length
      // straight, and smoothly return to the scenic corridor at each stop.
      const angles=trip.headings[i-1];
      let yaw=0;
      for(let j=0;j<angles.length-1;j++){
        const s=a+j*120;
        if(j===0||s>b-310)continue;
        const ideal=.9*Math.tanh(angles[j+1]/1050)*Math.min(1,(b-s-300)/470);
        const turn=Math.max(-.31,Math.min(.31,ideal-yaw));
        if(Math.abs(turn)<.003)continue;
        yaw+=turn;
        curves.push({s,e:s+120,k:turn/96,ease:24});
      }
    }else for(let s=a+122,j=0;s+stride<b-180;j++,s+=stride){
      const dir=(seed+i+j)%2?1:-1, w=mountain?78:144;
      const k=dir*(mountain?.0044:electric?.00095:.0021)*(.74+.26*Math.sin(8*s+seed));
      curves.push({s,e:s+w,k},{s:s+stride-w,e:s+stride,k:-k});
    }
    if(!trip.crossings&&!mountain&&run>1800&&!['south','shalun','liujia'].includes(id))crossings.push(Math.round(a+run*.58));
    if(!forest)for(let s=a+1130;s<b-550;s+=1550)blocks.push(s);
  }
  if(trip.crossings)crossings.push(...trip.crossings);
  if(id==='yilanLuodong'){
    // The published north ramp climbs at 8.971 per mille. The long
    // level section ends at the south abutment of the Lanyang River.
    // https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=110
    grades.length=curves.length=0;
    grades.push({s:490,e:1364,g:8.971},{s:5064,e:5624,g:-8.337});
    // Bearings from the TRA graph: leave the city heading SSW, swing
    // southeast at Xiaoshe Rd and straighten before the river crossing.
    // Retain the new bearing on long tangents, including over the bridge.
    for(const [s,e,degrees] of [[270,1040,-44.1],[3450,3860,13.15],[6010,6400,13.45]]){
      curves.push({s,e,k:degrees*Math.PI/180/(e-s-65),ease:65});
    }
    Object.assign(stations[1],{plat:'I',trackSpacing:11});
    Object.assign(stations[2],{plat:'I',trackSpacing:8.8});
  }
  if(id==='yilanSuao'){
    // Eastbound bearings derived from the TRA polyline in live/net.json.
    // Smooth the chords across the station throats. The graph contains a
    // short backtracking spur at Su'aoxin, so only take the outbound branch.
    curves.length=grades.length=limits.length=0;
    for(const [s,e,deg] of [[198,674,-14.5],[1570,2230,-13.2],[3830,4470,-15.3],
      [6640,7060,6.5],[7520,7950,-23.1],[7970,8510,-37.3],
      [8910,9570,68.9],[10165,10585,-9],[10845,11320,-26],
      [11340,11754,62],[11802,12315,-79],[12760,13083,-15]]){
      const ease=54;
      curves.push({s,e,k:deg*Math.PI/180/(e-s-ease),ease});
    }
    // Estimated vertical profile. Keep Dongshan's two islands level.
    // The change from -10 to +2.3 per mille at K89+060 follows the
    // recorded profile, not a survey of the realignment in progress.
    // https://www.railway.gov.tw/tra-tip-web/tip/file/d2a8e89f-1ab8-4355-9f5f-bf04c0a4f9af#page=34
    grades.push({s:2840,e:3840,g:9.4},{s:7790,e:8960,g:-10},
      {s:8960,e:9690,g:2.3},{s:10810,e:12410,g:-2.5});
    for(const [s,e,v] of [[0,245,55],[5030,5200,60],[7480,8550,75],[8760,9640,70],
      [10100,10580,55],[11100,12380,55],[12980,end,40]])limits.push({s,e,v});
    stations[1].platformLength=270;
    stations[2].platformLength=310;
    stations[3].platformLength=265;
  }
  if(id==='northNanao'){
    // Bearings from live/net.json, sampled along 220 m chords. Ease the
    // changes between sections, leaving the long platforms on tangents.
    curves.length=grades.length=limits.length=0;
    for(const [s,e,deg] of [[832,1456,47],[1492,1978,-57],[3110,3490,15],
      [3714,3988,19],[4194,4539,15],[5270,5710,11],[10008,10417,-14],
      [10960,11419,-26],[11502,11891,15],[11930,12332,27],
      [16629,17080,11],[17095,17482,28],[17673,18069,18],[18084,18502,24]]){
      const ease=54;
      curves.push({s,e,k:deg*Math.PI/180/(e-s-ease),ease});
    }
    for(const [s,e,g] of [[400,1400,5],[1400,4600,10],[5510,6510,6],
        [6510,10110,-10],[11380,13380,9],[13380,15980,6],[15980,18430,-8]])
      grades.push({s,e,g});
    for(const [s,e,v] of [[0,485,50],[803,2000,65],[4350,4560,70],[5210,5400,55],
        [10110,10645,65],[10950,11340,60],[11700,12360,70],[17040,18510,65],[18660,end,45]])
      limits.push({s,e,v});
    [310,280,280,245].forEach((n,i)=>stations[i].platformLength=n);
  }
  if(id==='northHeping'){
    // Chord bearings from the same TRA graph as the northern leg. Spread
    // the turn under the ridge over the length of the new Wuta bore.
    curves.length=grades.length=limits.length=0;
    for(const [s,e,deg] of [[785,1460,-31],[2030,2360,-29],[2380,2750,-14],
      [2770,3380,-46],[3870,4250,-10],[4420,5080,26],[5530,6150,6],
      [6500,7300,4],[10050,11400,11],[14600,15650,6],[15700,15920,2],
      [17480,17820,5],[18010,18390,-6]]){
      const ease=54;
      curves.push({s,e,k:deg*Math.PI/180/(e-s-ease),ease});
    }
    for(const [s,e,g] of [[440,1440,-3],[1730,3230,-2],[4200,6200,5],
        [6200,9200,3],[9200,15200,-5],[17100,19100,2],[19300,20300,2]])
      grades.push({s,e,g});
    for(const [s,e,v] of [[0,465,55],[780,1470,70],[2010,3400,65],
        [3890,5060,75],[15800,16210,70],[20250,20700,65],[20700,end,45]])
      limits.push({s,e,v});
    [245,260,260,280].forEach((n,i)=>stations[i].platformLength=n);
    Object.assign(stations[2],{plat:'I',trackSpacing:11.2});
  }
  if(id==='northChongde'){
    // Smooth TRA graph bearings across both ends of the Heren yard.
    // Curves and grades are fitted, with level platforms and bridge seats.
    curves.length=grades.length=limits.length=0;
    for(const [s,e,deg] of [[418,842,4],[1030,1440,5],[2225,2610,-10],
      [4020,4630,28],[4700,5180,3],[5980,6360,8],[7240,7550,-11],
      [7980,8450,-15],[8700,9220,17],[11320,11780,13],[13240,14140,-27],
      [15110,15750,-16],[16260,16625,-14],[16700,16910,6],[17160,17480,5]]){
      const ease=54;
      curves.push({s,e,k:deg*Math.PI/180/(e-s-ease),ease});
    }
    for(const [s,e,g] of [[300,2300,-3],[3100,4600,6],[4600,6600,-3],
      [8180,10180,5],[10300,10800,-2],[11320,13320,3],[13600,16100,-4],[16270,16770,-8]])
      grades.push({s,e,g});
    for(const [s,e,v] of [[0,530,55],[3120,3570,75],[7180,7530,70],[7980,8510,65],
      [10850,11310,75],[13230,13910,70],[16210,16910,65],[17420,end,50]])
      limits.push({s,e,v});
    [280,300,230].forEach((n,i)=>stations[i].platformLength=n);
  }
  if(id==='northHualien'){
    // Fit the TRA polyline through the Liwu plain. Keep bridge seats level
    // and all five platforms on tangents, including the curve into Hualien.
    curves.length=grades.length=limits.length=0;
    for(const [s,e,deg] of [[480,1310,-25],[1580,2310,40],[5680,6400,25],
      [7940,8710,-27],[9310,9870,-7],[10950,11450,-8],[16050,16660,-12],
      [17400,17860,-11],[18000,18460,4],[20000,20750,34]]){
      const ease=54;
      curves.push({s,e,k:deg*Math.PI/180/(e-s-ease),ease});
    }
    for(const [s,e,g] of [[300,1300,5],[1500,2500,1],[5760,7760,5],[7970,8470,4],
      [11000,13000,-3],[13900,16400,-4],[17600,18600,2],[19800,21050,-4]])
      grades.push({s,e,g});
    for(const [s,e,v] of [[0,410,55],[1580,2310,70],[4810,5600,70],[7940,8710,75],
      [16430,17400,70],[19950,20750,65],[20750,end,45]])
      limits.push({s,e,v});
    [230,315,210,335,330].forEach((n,i)=>stations[i].platformLength=n);
    Object.assign(stations[2],{plat:'I',trackSpacing:14});
    Object.assign(stations[3],{plat:'I',trackSpacing:11.2});
  }
  if(id==='shenao'){
    // Successive changes of heading from the local TRA polyline, in degrees.
    // kAt eases each arc for 40 m at either end. Keep both platforms straight.
    stations[0].plat='R';
    curves.length=loops.length=grades.length=0;
    for(const [s,e,turn] of [[164,474,14],[935,1259,80.95],[1300,1580,-35.95],
      [1650,1910,48],[2030,2250,-44],[2440,2630,21],[2750,3000,-42],
      [3190,3400,-21],[3550,4158,161],[4440,4590,-13]]){
      // At K1+200 use the radius and transition length from the 2018 investigation.
      curves.push(s===935?{s,e,k:1/201,ease:50}:{s,e,k:turn*Math.PI/180/(e-s-40)});
    }
    limits.push({s:893,e:1259,v:40});
    limits.sort((a,b)=>a.s-b.s);
    grades.push({s:500,e:1500,g:3},{s:2378,e:4138,g:-25});
    crossings.splice(0,crossings.length,1543,1780);
  }
  const coast=!!trip.coast||['shenao','coast','south'].includes(id);
  return {...base,journey:trip,mountain,coast,name,title:name,desc:(end/1000).toFixed(2)+' km',stations,limits,lineMax,curves,grades,
    ...(id==='shenao'?{visElevate:true,tunnels:[[2267,2377],[4317,4419]]}:{}),
    ...(trip.double?{visElevate:true,tunnels:trip.tunnels,double:true}:{}),
    loops,blocks,crossings,elev0:trip.stations[0][3],elevScale:1,electric,
    cars:electric?8:4,trainLen:electric?164.3:base.trainLen,platLen:forest?83:trip.intercity||['coast','south','chishang'].includes(id)?310:electric?200:110,
    envs:forest?(id==='sunrise'?['dawn','clear','mist']:['clear','mist','dawn']):base.envs};
}
function tripContinuation(){
  const trip=ROUTE.journey;
  if(!trip)return '';
  const next=ISLAND_DATA.find(t=>t.id===trip.next);
  const directory=LANG_PATH[LANG]+'taiwan/';
  const label=next?L('接著開往 ','Continue to ','次の区間へ　')+next.stations.at(-1)[LANG==='en'?1:0]:
    L('選擇下一段旅程','Choose another trip','次の旅を選ぶ');
  return `<p class="trip-next"><a href="${next?LANG_PATH[LANG]+next.base+'/?trip='+next.id:directory}">${label}</a></p>`;
}
