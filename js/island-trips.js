'use strict';
// Distances use the published stops. Grades between level platforms, track
// geometry, block spacing and running times are for the simulator.
function islandRoute(base,id){
  const trip=ISLAND_DATA.find(t=>t.id===id&&t.base===base.key);
  if(!trip)return base;
  if(trip.network)Object.assign(trip,TRA_SECTIONS[id]);
  const forest=trip.base==='alishan',mountain=forest&&trip.kind!=='plain';
  const electric=trip.electric??(!forest&&!['shenao','neiwan','jiji'].includes(id));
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
  const subway=trip.zones?.filter(z=>z[2]==='underground').map(([a,b])=>[a,b])||[];
  const tunnels=trip.network?[...trip.tunnels,...subway].sort((a,b)=>a[0]-b[0]):trip.tunnels;
  const canCross=s=>trip.zones.some(([a,b,k])=>s>a+40&&s<b-40&&
    ['field','orchard','town'].includes(k))&&!tunnels.some(([a,b])=>s>a-55&&s<b+55);
  // Paired bends keep the corridor inside the mountain mesh.
  for(let i=1;i<n;i++){
    const a=stations[i-1].pos,b=stations[i].pos,run=b-a;
    const flat=trip.network?Math.min(350,Math.round(run*.43)):134;
    const g=1000*(trip.stations[i][3]-trip.stations[i-1][3])/(run-flat-56);
    const mid=2*Math.round((a+b)/4), ripple=forest?Math.min(7,Math.max(0,56-Math.abs(g))):electric?4:8;
    const start=a+56,stop=b-flat;
    grades.push({s:start,e:mid,g:g+ripple},{s:mid,e:stop,g:g-ripple*(mid-start)/(stop-mid)});
    limits.push({s:a,e:a+Math.min(165,run*.25),v:forest?18:electric?55:35});
    if(i===n-1)limits.push({s:b-Math.min(225,run*.28),e:b,v:forest?15:electric?45:30});
    if(!trip.network&&!trip.double&&i<n-1)loops.push({s:b-(forest?145:250),e:b+90,st:i});
    const stride=mountain?335:680;
    if(trip.headings){
      // Soften the track graph near junctions, keep a platform's length
      // straight, and smoothly return to the scenic corridor at each stop.
      const angles=trip.headings[i-1];
      let yaw=0;
      for(let j=0;j<angles.length-1;j++){
        const s=a+j*120;
        if(j===0||s>b-(trip.network?450:310))continue;
        const ideal=.9*Math.tanh(angles[j+1]/1050)*Math.min(1,(b-s-(trip.network?440:300))/470);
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
    if(trip.network){
      if(run>1850){
        const s=[.58,.32,.74].map(t=>Math.round(a+t*run)).find(canCross);
        if(s)crossings.push(s);
      }
    }else if(!trip.crossings&&!mountain&&run>1800&&!['south','shalun','liujia'].includes(id))crossings.push(Math.round(a+run*.58));
    if(!forest)for(let s=a+1130;s<b-550;s+=1550)blocks.push(s);
  }
  if(trip.crossings)crossings.push(...trip.crossings);
  if(trip.network&&!trip.double){
    // Merge second-track runs with station passing loops. Avoid a turnout
    // inside a platform or spawning a waiting train in a through section.
    let last=-700;
    for(const [a,b] of trip.single?.length?trip.single:[[0,end]]){
      if(a>0)loops.push({s:last,e:a,through:true});
      last=b;
    }
    if(last<end)loops.push({s:last,e:end+1000,through:true});
    stations.forEach(({pos},st)=>loops.push({s:pos-410,e:pos+140,st,through:st===0||st===n-1}));
    loops.sort((a,b)=>a.s-b.s);
    for(let i=1;i<loops.length;){
      const left=loops[i-1],right=loops[i];
      if(right.s>left.e+150){i++;continue;}
      left.e=Math.max(left.e,right.e);
      left.through=true;
      loops.splice(i,1);
    }
  }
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
    ...(mountain?{tunnels:forestTunnels(trip.kind)}:{}),
    ...(id==='shenao'?{visElevate:true,tunnels:[[2267,2377],[4317,4419]]}:{}),
    ...(trip.double||trip.network?{visElevate:true,tunnels,double:trip.double}:{}),
    loops,blocks,crossings,elev0:trip.stations[0][3],elevScale:1,electric,
    cars:electric?8:4,trainLen:electric?164.3:base.trainLen,platLen:forest?83:trip.intercity||['coast','south','chishang'].includes(id)?310:electric?200:110,
    envs:forest?(id==='sunrise'?['dawn','clear','mist']:['clear','mist','dawn']):base.envs};
}
function tripContinuation(){
  const trip=ROUTE.journey;
  if(!trip)return '';
  const next=ISLAND_DATA.find(t=>t.id===trip.next);
  const href=next?lobbyURL(LANG,next.base,next.id):lobbyURL(LANG,'taiwan');
  const label=next?L('接著開往 ','Continue to ','次の区間へ　')+next.stations.at(-1)[LANG==='en'?1:0]:
    L('選擇下一段旅程','Choose another trip','次の旅を選ぶ');
  const links=[`<a href="${href}">${label}</a>`];
  if(!next&&trip.group==='tra'){
    for(const target of ISLAND_DATA.filter(t=>t.stations[0][0]===trip.stations.at(-1)[0]&&t.base==='pingxi')){
      const name=L(...target.name)+' · '+target.stations.at(-1)[LANG==='en'?1:0];
      links.push(`<a href="${lobbyURL(LANG,target.base,target.id)}">${name}</a>`);
    }
    if(trip.id==='northHualien')links.push(`<a href="${lobbyURL(LANG,'hualien')}?extended=1">${L('花東線 · 豐田','Hualien Line · Fengtian','花東線 · 豊田')}</a>`);
  }
  return `<p class="trip-next">${links.join('')}</p>`;
}

// Each camera sits at a fixed point in track coordinates. The passenger
// cue faces the subject, which can be opposite the side of the camera.
function islandView(id){
  const shots={
    beimen:[1541,'L',[14,6.3,4,-17,-6,2.3,40],L('北門月台','Beimen platform','北門のホーム'),
      L('留意木欄盡頭，兩股軌道在出站後逐漸靠攏。','Watch the rails converge beyond the wooden railing.','木の柵の先で二本の線路が寄り添います。')],
    dulishan:[9635,'F',[14,6.3,4,-17,-6,2.3,40],L('獨立山隧道群','Dulishan tunnels','独立山のトンネル群'),
      L('剛出洞口，竹林間又露出下一段彎道。','The next bend comes into view through bamboo as the train emerges.','トンネルを抜けると竹林の間に次のカーブが見えます。')],
    jiaoliping:[3940,'R',[9,-3.1,2.5,-17,3,2.8,34],L('梨園寮山腰','Above the valley at Liyuanliao','梨園寮の山腹'),
      L('彎道外側，遠山一層層退進霧裡。','Look past the curve to the ridges fading into mist.','カーブの外側に霞む山並みが重なります。')],
    fenqihu:[3993,'F',[14,6.3,4,-17,-6,2.3,40],L('出隧道，入山林','Out of the mountain','森に開く坑口'),
      L('穿過連續隧道，沿線木欄在林間接上鐵道。','Wooden rails flank the track after the last of the tunnels.','連続トンネルを抜けると木の柵が線路に沿って続きます。')],
    shizilu:[1038,'L',[21,9,12,-22,-11,3,39],L('奮起湖茶坡','Tea on the hillside','十字路の茶畑'),
      L('順著茶樹的行列往上看，林影落在一畦畦茶園上。','Follow the rows of tea uphill into the shade of the forest.','斜面の茶の畝に木立の影が落ちています。')],
    erwanping:[4539,'R',[14,6.3,4,-17,-6,2.3,40],L('往二萬平的山谷','Erwanping valley','二万平の谷'),
      L('木欄外的山坡陡然落下，谷地從樹梢間露出。','Beyond the railing the slope drops away to reveal the valley.','木柵の向こうは急斜面。木々の間から谷がのぞきます。')],
    summit:[2698,'R',[14,6.3,4,-17,-6,2.3,40],L('神木站前彎道','The bend at Shenmu','神木駅の手前'),
      L('看第二股鋼軌順著山彎伸向站場。','A second track follows the curve into the station.','もう一本の線路がカーブに沿って駅へ入ります。')],
    zhaoping:[780,'L',[21,9,12,-22,-11,3,39],L('沼平花徑','Zhaoping blossoms','沼平の花道'),
      L('林木間的粉色花冠沿著軌道一路排開。','Pink blossoms line the way through the evergreens.','常緑樹の間に桜色の花が連なります。')],
    shenmu:[1520,'R',[21,9,12,-22,-11,3,39],L('神木林下坡','Downhill through the giant trees','巨木の森の下り坂'),
      L('從車窗看近處的巨大樹根，再抬頭找樹冠。','Look for the flared roots of the giant trees, then follow the trunks up to the canopy.','窓のすぐそばに巨木の根元。幹をたどって梢を探してみましょう。')],
    sunrise:[1555,'R',[9,-3.1,2.5,-17,3,2.8,34],L('祝山曙色','First light at Zhushan','祝山の夜明け'),
      L('選擇黎明出發，隔著木欄看山稜逐漸亮起。','Depart at dawn to watch the ridgeline brighten beyond the railing.','夜明けに出発すると、柵の向こうの稜線が明るくなっていきます。')],
    mianyue:[3472,'F',[14,6.3,4,-17,-6,2.3,40],L('眠月木橋想像','Mianyue bridge, imagined','眠月の木橋を想う'),
      L('這段歷史想像行程，讓列車再次沿著木橋穿過山林。','This imagined historic run takes the train back across a timber bridge.','往時をイメージした列車が森の木橋を渡ります。')],
    shuishan:[971,'F',[21,9,12,-22,-11,3,39],L('水山運材棧橋','Shuishan logging trestle','水山の運材橋'),
      L('兩旁木板向前延伸，棧橋另一頭就是杉林。','Wooden planks lead across the trestle into the cedar grove.','両脇の板が続く桟橋の先は杉林です。')],
    shenao:[4640,'L',[27,10,6,-38,-12,4,32],L('八斗子海岸','Badouzi waterfront','八斗子の海岸'),
      L('海面就在月台另一邊，沿欄杆望向海岬。','Look across the platform railings towards the headland.','ホームの柵の向こうに海が広がり、岬が見えます。')],
    neiwan:[11017,'R',[27,10,6,-38,-12,4,32],L('內灣溪畔','Along the stream at Neiwan','内湾の川辺'),
      L('水岸就在窗下，沿著溪流找找遠處的吊橋。','Follow the stream past the trees to find the suspension bridge.','川沿いの木々の向こうに吊り橋を探してみましょう。')],
    liujia:[8662,'R',[28,-9,7,-38,11,4,32],L('六家高架橋旁','Beside the viaduct at Liujia','六家の高架橋'),
      L('橋墩從窗外掠過，樓房在空隙間斷續出現。','The gaps between bridge piers offer fleeting views of the town.','橋脚の隙間から街並みが見え隠れします。')],
    coast:[839,'R',[28,-9,7,-38,11,4,32],L('新埔海堤','Xinpu seawall','新埔の海辺'),
      L('一側是田地，另一側越過海堤就能看見海。','Fields border one side of the railway and the sea lies beyond the seawall on the other.','片側に田畑、反対側には堤防の向こうに海が見えます。')],
    chengzhui:[715,'L',[27,10,6,-38,-12,4,32],L('成追線交會處','The viaduct on the Chengzhui Line','成追線の高架橋'),
      L('從電車線下方看過去，高架橋逐漸靠向軌道。','Look beneath the wires as the viaduct draws alongside.','架線の向こうから高架橋が線路に近づいてきます。')],
    jiji:[9350,'L',[27,10,6,-38,-12,4,32],L('車埕貯木池','Checheng log pond','車埕の貯木池'),
      L('水面上浮著一排排木材，池邊就是車埕站。','Rows of logs float on the pond by Checheng Station.','車埕駅のそばの池に丸太が並んで浮かんでいます。')],
    shalun:[4961,'R',[36,-20,22,-44,21,4,39],L('沙崙田間高架','Over the Shalun fields','沙崙の田園と高架橋'),
      L('隔著一畦畦農田，看高架橋從遠處靠近。','A viaduct approaches across the patchwork of fields.','田畑の向こうから高架橋が近づいてきます。')],
    south:[4640,'R',[36,-20,22,-44,21,4,39],L('太平洋岸','Along the Pacific','太平洋沿い'),
      L('堤岸跟著海岸線彎曲，車窗另一側是山腳的田地。','The sea wall curves with the coast. Fields stretch to the foothills on the other side.','海沿いに堤防が続き、反対側には山裾の田畑が広がります。')],
    chishang:[640,'L',[36,20,22,-44,-21,4,39],L('池上田埂','The paddies of Chishang','池上の水田'),
      L('留意田埂間一小段一小段的水面，倒映著天空。','Look for the sky reflected in pools between the rice fields.','畦の間の小さな水面に空が映ります。')]
  };
  const trip=ROUTE.journey;
  if(trip?.network){
    const [at,side]=trip.shot,sign=side==='R'?1:-1;
    const kind=trip.zones.find(([s,e])=>s<=at&&at<e)[2];
    const city=['city','town','industrial'].includes(kind);
    const bridge=['river','estuary','coast','viaduct'].includes(kind);
    // Lens positions follow the local track frame. A bank, portal or
    // orchard often needs a different elevation from an open floodplain.
    const views={
      keelung:[34,-11,5.6,-20,0,2,36],xizhi:[52,15,15,-12,0,1,40],
      nangang:[29,-7,3.8,-15,0,2,37],shanjia:[29,12,6,-22,0,2,43],
      fengming:[20,-4.4,3.4,-8,0,2.2,36],fugang:[32,-6.9,5.1,-13,0,2,41],
      zhubei:[58,-45,7,-40,0,2,43],miaoli:[25,8,7,-11,0,1.6,47],
      sanyi:[65,40,19,-39,0,2,38],taichung:[31,-8.3,6,-15,0,2.1,43],
      wuri:[34,17,5.2,-29,0,2,37],dajia:[25,-12,4,-15,0,2,42],
      dadu:[55,34,7,-35,0,2,36],zhuoshui:[47,-18,5,-29,0,2.4,42],
      houbi:[31,-7,3.7,-12,0,2,36],zengwen:[31,12,7,-13,0,2,42],
      nanke:[40,17,9,-28,0,2,44],baoan:[26,10,6,-20,0,1.7,42],
      gaoping:[60,-34,14,-35,0,3,45],zhutian:[45,17,12,-18,0,2.2,46],
      jiadong:[30,-14,5,-17,0,2.2,40],fangye:[32,9,6,-13,0,2,40],
      duoliang:[31,13,7,-24,0,2,43],zhiben:[38,22,14,-23,0,1.3,45],
      linrong:[28,12,4.6,-19,0,2.3,40],wuhe:[63,-35,9,-45,0,1.6,40],
      shanli:[42,17,6,-19,0,2,40],ershui:[24,-4.5,4,-9,0,2.4,38],
    };
    const lens=views[id]||(kind==='underground'?[32,-3.35,2.8,-6,0,1.9,50]:
      id==='kecheng'?[56,53,12,-50,0,3,47]:
      bridge?[46,sign*27,12,-29,0,2.7,43]:
      city?[27,-6,4.4,-12,0,2,41]:[35,sign*10,6.2,-17,0,2.4,42]);
    const label=trip.stations.filter(s=>s[2]-trip.stations[0][2]<=at).at(-1);
    return [at,side,label[LANG==='en'?1:0]+' · '+L('沿線風景','Trackside','沿線風景'),L(...trip.cue),{at,lens}];
  }
  const shot=shots[id];
  if(!shot)return null;
  const [at,side,lens,name,note]=shot;
  return [at,side,name,note,{at,lens}];
}

// These are the modelled portals, shared by the scenery, lighting and cameras.
function forestTunnels(kind){
  const starts={bamboo:[9530,9920,10390,10890,11430,11970,12430,12780],
    ravine:[630,1080,1440,1820,2250,2670,3160,3700],ridge:[3140,5020,7320],historic:[2880,5010,7300]};
  return (starts[kind]||[]).map((s,i)=>[s,s+(kind==='ridge'?458:88+i%3*47)]);
}
