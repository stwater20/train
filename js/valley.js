'use strict';
// Hualien–Fengtian, positive offsets west of the southbound line. Place
// the main roads and groups of buildings relative to the playable track.
// The grades, road widths and individual buildings are scenic estimates.
// © OpenStreetMap contributors https://www.openstreetmap.org/copyright
// https://mnya.tw/yo/word/2068.html (Route 9, east and west of the railway)
// https://brightedyu.com/chasing-the-steam-train/ (Yongji Bridge)
// https://jp-shitman.blogspot.com/2016/08/blog-post.html (Tianpu halt)
function valleyClearance(s){
  return valleyLift(s)>0||valleyRivers.some(([a,b])=>s>=a-4&&s<=b+4);
}
function valleyGround(api){
  const {M,S0,S1}=api;
  const rice=R3x.valleyArt?.paddy?.()??plainRice(M);
  // Field boundaries are staggered. Keep irrigation plots out of the
  // city, the two yards, the river islands and the station forecourts.
  const zones=[
    [S0,3870,330,330],[3870,4870,60,28],[4870,6410,83,18],
    [6410,7880,48,16],[7880,10220,330,330],[10220,11440,22,19],
    [11440,11860,48,22],[11860,12865,125,48],[12865,14430,33,19],
    [14430,15168,16,20],[15168,15520,24,64],[15520,16620,21,14],
    [16620,17610,115,145],[17610,18200,47,113],[18200,19480,18,76],
    [19480,S1,43,110]
  ];
  const ground=R3x.valleyArt?.kit?.surface(`
    vec3 surfaceColor(float d){
      float grass=valueNoise(p.xz*.048)+.24*valueNoise(p.xz*.18);
      float flecks=valueNoise(p.xz*.92);
      float grain=valueNoise(p.xz*3.5);
      float verge=1.-smoothstep(7.,14.,abs(road.x));
      vec3 bank=mix(vec3(.18,.32,.155),vec3(.66,.65,.27),grass*.67+.27*grain);
      vec3 soil=vec3(.48,.46,.36)*(.62+.43*grain+.21*grass);
      float cover=max(verge,smoothstep(.24,.72,grass+.12*flecks));
      vec3 c=mix(soil,bank,cover)*(.71+.25*flecks+.32*grain);
      return c*(.69+.31*smoothstep(2.6,4.86,abs(road.x)));
    }
  `)||M.grass;
  if(ground!==M.grass)ground.userData.trackUV=true;
  function patch(a,b,l,r,mat){
    if(b<=a||r<=l)return;
    // Shared lateral samples along boundaries prevent cracks in the bends.
    const xs=[l,...[-225,-95,-38,-12,0,12,38,95,225].filter(x=>x>l&&x<r),r];
    yilanStrip(api,a,b,7,s=>xs.map(x=>[x,-.11-valleyLift(s),0]),mat);
  }
  for(const [start,end,l,r] of zones){
    let a=start;
    for(const [lo,hi] of [...valleyRivers,[S1,S1]]){
      if(hi<=a)continue;
      const b=Math.min(lo,end,S1);
      patch(a,b,-330,-l,rice);
      patch(a,b,-l,r,ground);
      patch(a,b,r,330,rice);
      a=hi;
      if(a>=Math.min(end,S1))break;
    }
  }
}
function zhixueFoot(s){
  return 272-226*smooth(10680,12140,s)*(1-smooth(12480,13628,s));
}
async function valleyLandscape(api,progress){
  yilanStations(api);
  await progress(.19);
  northTrack(api);
  await progress(.35);
  api.cliff=R3x.valleyArt?.islandRidge||api.M.grass;
  api.channelWater=valleyBridges(api);
  // The close foothill above Zhixue comes forward from the original
  // 200 m relief grid. Keep the open view down the Mugua riverbed.
  yilanStrip(api,10114,14034,12,s=>{
    const x=zhixueFoot(s);
    const crest=(1+.18*Math.sin(s*.012)+.11*Math.sin(s*.031)+.05*Math.cos(s*.063))*
      smooth(10114,10680,s)*(1-smooth(13628,14034,s));
    return [[x,-2],[x+21,8*crest],[x+58,21*crest],[x+105,38*crest],
      [x+171,59*crest],[x+264,74*crest],[x+371,39*crest],[x+425,-13]];
  },api.cliff);
  // Hide the seam between the fine terrain and the 200 m relief grid.
  // The river mouths stay low. Keep the distant ridge behind the floodplain.
  for(const side of [-1,1])yilanStrip(api,PMIN+38,PMAX-38,16,s=>{
    const bank=1-.77*smooth(8650,8810,s)*(1-smooth(10010,10220,s));
    const h=bank*(16+4*Math.sin(s*.024)+2*Math.sin(s*.063)+3*rnd(s+.51*side));
    const level=-valleyLift(s);
    return [[296,-22],[337,level+h*.51],[381,h],[436,h*.79],[610,h*1.19],[812,-35]]
      .map(([x,y])=>[side*x,y,0]);
  },api.cliff);
  await progress(.47);
  northTowns(api);
}

function valleyTowns(api,{lot,pad,road,home,asphalt,concrete,pools}){
  const {T,M,tree,shrub}=api,last=PMAX-42;
  const white=0xefece0,steel=0x495760,tin=0x778a8e;
  const garden=(s,x,h)=>tree(s,x,-.22-valleyLift(s),h,Math.round(23*s+x));
  const crossing=(s,d=12)=>CROSSINGS.some(c=>Math.abs(c-s)<d)||[16520,16677,17765].some(c=>Math.abs(c-s)<d+3);
  const slope=(s,a,b)=>clamp((s-a)/(b-a),0,1);
  // Ji'an's narrow road verge opens into the divided valley highway.
  // These offsets also keep houses and windbreaks off the carriageways.
  const highway=[
    [[4420,-172],[5110,-23],[6210,-20],[7220,-21],[7880,-24]],
    [[10220,-86],[12100,-92],[13900,-97],[14900,-110]],
    [[16100,290],[16640,169],[17220,124],[17780,35],[18600,34],[19800,52],[20900,52]]
  ];
  function center(points,s){
    for(let i=1;i<points.length;i++){
      const [a,x]=points[i-1],[b,y]=points[i];
      if(s<=b)return x+(y-x)*slope(s,a,b);
    }
    return points.at(-1)[1];
  }
  function route9(points){
    const a=points[0][0],b=Math.min(points.at(-1)[0],last);
    const strip=(left,right,y,material)=>yilanStrip(api,a,b,7,s=>{
      const x=center(points,s),h=y-valleyLift(s);
      return [[x+left,h,0],[x+right,h,0]];
    },material);
    strip(-9.8,9.8,-.066,asphalt);
    strip(-.55,.55,-.026,concrete);
    for(const side of [-1,1])for(const offset of [4.28,8.65])
      strip(side*offset-.085,side*offset+.085,-.025,M.white);
    for(let s=a+21;s<b;s+=32){
      if(crossing(s,17))continue;
      const x=center(points,s),f=lot(s,x,-valleyLift(s));
      f(0,0,3.93,.18,.18,8,tin,'taper');
      for(const dir of [-1,1]){
        f.bar([0,0,7.6],[0,dir*2.65,8.21],.092,steel);
        f(0,dir*2.73,8.14,.39,1.03,.18,0xffdaa1,'arch');
      }
      pools.push([s,x,18,18,.012-valleyLift(s)]);
      if(rnd(s)>.45){
        const lane=rnd(s+69)>.5?-1:1;
        const v=lot(s,x+lane*2.67,-valleyLift(s));
        const color=[white,0x426082,0x787b75,0xbe4831][Math.floor(4*rnd(s+25))];
        v(0,0,.65,4.52,1.81,.86,color);
        v(0,0,1.2,2.86,1.68,.57,steel);
        v(0,0,1.49,2.68,1.72,.1,color);
        for(const i of [-1,1])for(const j of [-1,1])v(1.38*i,.85*j,.29,.65,.23,.65,0x28272a,'round',Math.PI/2);
      }
    }
  }
  highway.forEach(route9);
  // Cross streets continue from both ends of the crossing ramps.
  for(const c of CROSSINGS){
    const f=lot(c,0);
    for(const dir of [-1,1]){
      const end=dir<0&&c>4900&&c<7900?30:c<4000?88:57;
      f(0,dir*((end+22)*.5),-.04,8,end-21.9,.18,0x636467);
      for(const side of [-1,1])f(3.48*side,dir*((end+22)*.5),.061,.14,end-22,.02,white);
    }
  }
  // Winches, caps and rooflines face the running line. The higher skyline
  // thins out south of Ji'an. Long unbuilt intervals are intentional.
  function street(a,b,x,step,floors,density=1){
    for(let k=0,s=a;s<Math.min(b,last);s+=step,k++){
      if(crossing(s,15)||rnd(s+21)>density)continue;
      const w=Math.min(step-3,10+rnd(s+31)*8),p=s+Math.min(step-w-1,6)*rnd(s+18);
      const lat=x+Math.sign(x)*rnd(s+24)*3;
      if(highway.some(line=>s>=line[0][0]-12&&s<=line.at(-1)[0]+12&&Math.abs(center(line,s)-lat)<23))continue;
      const n=Math.max(1,Math.ceil(floors*(.27+.73*rnd(s+47))));
      // Concrete apron and low garden wall between the shop and the field.
      const f=lot(p,lat,-valleyLift(p));
      f(0,-1,-.18,w+2.1,19,.35,0xaba99c);
      if(k%4===0)garden(p-w/2-1,lat-Math.sign(lat)*8.5,5+5*rnd(p));
      home(p,lat,n,w,n===1&&k%4!==0);
    }
  }
  for(const dir of [-1,1]){
    street(-425,959,dir*(dir<0?91:122),23,6,.91);
    street(1002,1460,dir*48,17,4);
    street(1530,2230,dir*58,20,5,.86);
    street(920,2460,dir*117,31,6,.83);
    street(2280,2455,dir*54,18,3);
    street(2585,3900,dir*82,24,4,.83);
    street(3940,4820,dir*64,37,2,.41);
    street(16630,17640,dir*69,23,3,.94);
    street(16672,17540,dir*102,25,3,.67);
    street(17680,18050,dir*56,28,2,.71);
  }
  street(1055,1345,-21,22,3,.66);
  street(1885,2180,21,18,3,.9);
  street(2600,2890,-25,21,3,.83);
  street(3010,3700,-45,21,3,.85);
  street(3620,4020,46,19,2,.76);
  street(4850,7470,-47,30,2,.61);
  street(10405,11445,-53,40,2,.53);
  street(11500,11920,-23,28,2,.63);
  street(11700,13160,-64,22,3,.94);
  street(12890,14500,-30,25,2,.39);
  street(14670,15440,49,24,2,.62);
  street(18250,20420,89,29,3,.74);
  street(19480,20430,-35,28,2,.46);
  road(100,838,-48,5);
  road(1030,1450,30,4);
  road(1540,2180,-39,4);
  road(2645,3810,54,4);
  road(11463,12251,-43,3.65);
  road(12331,12920,-43,3.65);
  road(14415,15223,34,3.75);
  // Station neighbourhoods face the local streets, leaving the island
  // platforms and the station entrances unobstructed.
  for(const [a,b,x] of [[-314,118,141],[410,929,-107],[1040,1460,83],
    [1550,2016,-90],[2630,2950,103],[3120,3810,-107],[3010,3840,107],
    [12014,12775,-119],[16624,17462,-143],[19637,20144,116]]){
    street(a,b,x,23,3,.78);
  }
  // Small lanes and service yards between the station aprons and shops.
  for(const [a,b,x] of [[-395,855,108],[1008,1452,-74],[1525,2228,77],
    [2592,3750,-62],[3900,4210,32],[5190,5820,-63],[6390,7620,-65],
    [10425,11270,-40],[13005,14380,-43],[18253,19852,73]]){
    if(a<last)road(a,Math.min(b,last),x,3.6);
  }
  for(const [a,b,x] of [[-232,368,-73],[-258,550,101],[1232,1445,-17],
    [1580,1810,-14],[225,898,92],[1554,2221,35],[2290,2450,39],
    [2600,2850,31],[3040,3540,-69],[3580,3950,-29],[4820,5000,36],
    [10320,11134,-67],[11512,12637,-78],[11450,11925,48],[12131,12658,40],
    [12823,14421,-77],[15193,15302,64],[16700,17419,-52],[16700,17419,55],
    [18230,19201,52],[19518,20020,64]]){
    for(let s=a;s<Math.min(b,last);s+=12){
      if(!crossing(s)&&rnd(s)>.15)garden(s,x+3*Math.sin(s*.1),5+7*rnd(7+s));
    }
  }
  valleyCity(api,lot,garden);
  valleyFields(api,{lot,pad,home,garden,crossing,concrete,last});
}
function valleyCity(api,lot,garden){
  const {shrub}=api,white=0xefece0,steel=0x546262,beige=0xd3cfc0,post=0xb5b1a5;
  // Narrow service apron on the east of the Hualien platforms. Set the
  // car bays back from the outside track and keep access to the hall open.
  const apron=lot(-13,-31);
  apron(0,0,-.13,213,25.2,.23,0x777776);
  for(const side of [-1,1]){
    apron(0,12.04*side,.042,213,.48,.22,beige);
    apron(0,3.89*side,.014,211,.14,.025,white);
    for(let n=0;n<67;n++){
      const a=n*3.04-101,k=77*n+side;
      apron(a,7.44*side,.03,.073,5.92,.027,white);
      if(n%11===0){
        apron(a+1.5,7.56*side,.14,2.89,6,.29,beige);
        garden(a-11.5,-31-7.56*side,5.5+3*rnd(k));
        continue;
      }
      if(rnd(k)<.38)continue;
      const body=[white,white,0x484d59,0x5988a3,0xb7b7ad,0xd29836][Math.floor(rnd(k+18)*6)];
      const x=side*7.76,b=a+1.51;
      apron(b,x,.61,1.87,4.38,.96,body);
      apron(b,x,1.25,1.78,2.71,.6,0x394c55);
      apron(b,x,1.57,1.75,2.37,.12,body);
      for(const t of [-1,1])apron(b+t*.64,x-side*2.2,.78,.34,.066,.15,0xf2e4c6);
    }
  }
  for(let i=0;i<7;i++){
    const a=-97+i*32;
    apron(a,11,3.87,.16,.17,7.86,steel);
    apron(a,10.38,7.84,.33,1.53,.16,0xffedc1,'arch');
    for(const x of [-16,-45])garden(a-13,x,6+2*rnd(a+x));
  }
  for(let s=-105;s<116;s+=7){
    shrub(s,-16,-.12,3.56,1.43,s*7);
    apron(s+13,-14.6,.41,7.11,.28,.95,post);
    apron(s+13,-14.6,.94,7.13,.36,.13,beige);
  }
  // Yongji Bridge, the view south of the yard. Model the long skew deck
  // in one tangent space so the mesh fence, footway and pier caps meet.
  const f=lot(1486,0),pt=(x,y)=>[x*.18,x,y];
  f.bar(pt(-180,9.03),pt(180,9.03),1.17,post,'box',11.7);
  f.bar(pt(-180,9.7),pt(180,9.7),.25,0x606364,'box',11.86);
  for(const dir of [-1,1]){
    for(let i=0;i<5;i++){
      const x=dir*(15+35*i);
      f(...pt(x,3.84),3.46,2.23,8.61,post);
      f(...pt(x,7.71),9.7,2.48,1.65,post);
      f(...pt(x,2.8),3.67,2.5,.23,steel);
    }
    for(const y of [10.14,11.01,11.94]){
      const a=pt(-180,y),b=pt(180,y);a[0]+=dir*5.37;b[0]+=dir*5.37;
      f.bar(a,b,y<10.5?.51:.078,y<10.5?beige:0x547f78);
    }
    for(let x=-178;x<179;x+=3.6){
      f(x*.18+dir*5.37,x,10.85,.12,.12,2.3,0x54847d);
    }
  }
  // Central divider and safety screen at the viewing side of the bridge.
  for(const k of [-1,1])f.bar([.18*-178+.1*k,-178,9.85],[.18*178+.1*k,178,9.85],.065,0xe2a847);
  // Earth-tone retaining walls and railway boundary mesh. Leave gaps at
  // each crossing, at the canal and on the inside of the station throats.
  function fence(a,b,x){
    for(let s=a+4;s<b;s+=8){
      const g=lot(s,x);
      g(0,0,.38,8.18,.29,.91,post);
      g(0,0,.91,8.08,.34,.17,beige);
      g(0,0,1.71,8.16,.067,.09,steel);
      for(let k=-4;k<4;k+=2)g(k,0,1.3,.075,.09,.88,steel);
      if(rnd(s)>.3)shrub(s+3,x+Math.sign(x),-.12,2.9,1.78,s);
    }
  }
  for(const [a,b,x] of [[161,969,-23],[536,965,65],[1013,2208,-8],[1031,2200,9],
    [2265,2490,-10],[2265,2490,9],[2560,2810,-9],[2860,3100,13],
    [4010,4230,9],[5095,5850,-8],[5900,6330,-8],[6380,7850,-8],
    [11420,11923,-9],[12905,13360,-10],[14600,15146,10],[19467,19960,-11]]){
    if(a<PMAX-55)fence(a,b,x);
  }
  // The memorial shelter and ticket windows lie beside the old Tianpu
  // alignment. There is no additional stop or working track here.
  const halt=lot(2354,23),cedar=0x864636;
  halt(0,0,.02,24,13,.22,0xc1b9aa);
  halt(0,-8,-.02,71,3.09,.23,0xb2a799);
  for(let i=0;i<6;i++){
    halt(i*1.38-3.45,-3.77,.57,.092,1.05,.92,0x584b49);
    halt(i*1.38-3.45,-3.77,1.04,.163,1.15,.067,0x8e6040);
  }
  halt(0,1,1.74,11.96,3.03,3.23,0xe8e0c9);
  for(const d of [-1,1]){
    halt(0,1+d*1.13,3.83,13.52,2.59,.19,0x694338,'box',-d*.31);
    for(const k of [-5.7,-2.21,2.21,5.7])halt(k,1+d*1.52,1.64,.25,.21,3.36,cedar);
    for(let k=-3;k<=3;k++){
      halt(k+3*d,-.57,1.75,.69,.15,1.64,steel);
      halt(k+3*d,-.66,.87,.92,.26,.14,cedar);
    }
  }
  halt(0,-2.44,1.46,3.49,.16,1.59,beige);
  halt.board(0,-2.55,1.56,3.03,1.1,'田 浦','#f4eed9','#333031');
  for(const x of [18,31])for(const i of [-1,1])garden(2354+16*i,x,7);
  // Layers of smaller trees between the city blocks; a low planted verge
  // is visible through both the driver's side windows and the carriage.
  for(const [a,b,x] of [[-126,819,-65],[-176,951,96],[120,952,-31],[490,946,77],
    [1015,1340,-33],[1380,2225,-23],[1095,1830,18],[2040,2218,-52],
    [2271,2475,-23],[2575,2817,26],[2880,3798,-34],[3198,4025,30]]){
    for(let s=a;s<b;s+=8){
      if(crossingOrBridge(s))continue;
      garden(s,x+.94*Math.sin(s*.32)*4,6+6*rnd(s+11));
    }
  }
  function crossingOrBridge(s){return Math.abs(s-1486)<27||CROSSINGS.some(c=>Math.abs(s-c)<13);}
}

// The areca fronds arch away from the crown. The centre rib, paired pinnae
// and leaf sheaths follow the form shown by the Taipei Botanical Garden.
// https://tpbg.tfri.gov.tw/PlantContent.php?rid=848
function valleyFronds({T,tex,batch},fronds){
  if(!fronds.length)return;
  const leaf=tex(384,160,(c,w,h)=>{
    const mid=h/2;
    for(const d of [-1,1])for(let j=0;j<46;j++){
      const x=12+7.75*j,t=j/46,len=18+51*Math.sin(Math.PI*t)**.65;
      const y=mid+d*len*(.84+.19*rnd(x*8+d));
      const end=Math.min(w,x+23+16*rnd(x*13+d));
      c.fillStyle=['#8da254','#c1c980','#67854c','#a2bd5e'][Math.floor(rnd(x*4+d)*4)];
      c.beginPath();c.moveTo(x,mid);
      c.quadraticCurveTo(x+5,mid+d*len*.63,end,y);
      c.quadraticCurveTo(x+16,mid+d*len*.36,x+10,mid);c.fill();
    }
    c.fillStyle='#b8bd6e';c.beginPath();c.moveTo(0,mid-5);c.lineTo(w,mid);
    c.lineTo(0,mid+5);c.fill();
  });
  const frond=new T.PlaneGeometry(1,1,5,2),pos=frond.attributes.position;
  for(let i=0;i<pos.count;i++){
    const t=pos.getX(i)+.5,z=pos.getY(i);
    pos.setXYZ(i,t,1.05*t-1.22*t*t-.27*Math.abs(z),z);
  }
  frond.computeVertexNormals();
  batch(frond,new T.MeshLambertMaterial({map:leaf,side:T.DoubleSide,alphaTest:.3,
    emissive:0x101707,emissiveMap:leaf}),fronds,460);
}

function valleyFields(api,{lot,pad,garden,crossing,concrete,last}){
  const {shrub}=api;
  // Keep riparian scrub low below the bridge parapets. The broad island
  // between floodway and main channel is wooded on its higher terraces.
  for(let s=9161;s<9549;s+=11)for(const x of [13,28,48,94,149,222,274,-21,-188,-243,-293]){
    const k=s+x;
    if(rnd(k)>.22)garden(s+6*rnd(k+1),x+10*rnd(k+2)-5,4+rnd(k+3)*8);
    else shrub(s,x,-.16,4,2.3,k);
  }
  for(const [a,b] of [[8480,8779],[10029,10242]]){
    for(let s=a;s<b;s+=13)for(const x of [16,31,83,126,260,-19,-263]){
      garden(s,x+9*rnd(s+x),4+rnd(s+x+1)*9);
    }
  }
  // Plant windbreaks perpendicular to the tracks as well as along the
  // roads, leaving long views to the western mountains across the fields.
  for(const [start,end,level] of [[-300,2458,1],[2581,5070,.69],[5080,7855,.41],
    [10285,14875,.42],[14910,15328,.45],[15900,16560,.32],[16628,17788,.58],[17808,20500,.36]]){
    for(let s=start;s<Math.min(end,last);s+=13){
      for(const dir of [-1,1]){
        if(s>14900&&s<16560&&dir<0)continue;
        const k=s*2+dir;
        for(const d of [144,180,232,277]){
          if(rnd(k+d)>level)continue;
          if(dir>0&&(s>15800&&s<17300||s>11100&&s<13300))continue;
          garden(s+rnd(k+d+3)*8,dir*(d+38*rnd(k+d+1)),8+11*rnd(k+d+24));
        }
      }
    }
  }
  for(const [a,b,x,gap] of [[3765,4228,17,11],[4285,4895,-28,17],[4320,5010,11,24],
    [5120,6375,-33,19],[6430,7800,-33,21],[6510,7270,47,31],[7540,8050,17,15],
    [10260,11187,-17,14],[10540,11250,51,18],[11330,11920,10,12],
    [11989,12655,34,16],[12894,13310,13,22],[13010,13860,-62,15],
    [14166,15096,-41,23],[14570,15066,21,9],[15192,15330,-16,11],
    [15480,15662,-22,13],[15915,16603,-23,17],[16205,16610,42,13],
    [16639,17460,-41,11],[16715,17442,44,16],[17560,18210,-16,11],
    [18242,19398,-45,18],[18245,19425,17,22],[19470,20140,-19,17]]){
    for(let s=a;s<Math.min(b,last);s+=gap){
      if(crossing(s,16))continue;
      const lat=x+rnd(s)*4-2;
      garden(s,lat,6.4+5*rnd(s+81));
      if(rnd(s)>.36)shrub(s-3,lat,-.13-valleyLift(s),3.37,2.14,s*19);
    }
  }
  // The cut edge below the wooded spur at Zhixue has a dense, irregular
  // lower canopy. Follow the actual mesh across the bend, avoiding the
  // passing loop and the platform side of the station.
  for(let s=11270;s<13418;s+=6.8){
    if(crossing(s,15))continue;
    const x=zhixueFoot(s),k=31*s;
    garden(s,x+1+6*rnd(k),8+9*rnd(k+1));
    if(rnd(k+2)>.2)garden(s+3,x-5-4*rnd(k+3),5+6*rnd(k+4));
    if(rnd(k+5)>.32)shrub(s,x-9,-.14,4.9,2.7+rnd(k+6),k);
  }
  // Short, broken lines of bushes along the station throat and garden
  // edges. Leave a sightline through the fields to the hill behind them.
  for(const [a,b,x] of [[12665,12872,29],[12682,12844,-32],[12650,14411,-15]]){
    for(let s=a;s<b;s+=4.4){
      if(crossing(s,12))continue;
      const k=17*s,lat=x+2.4*Math.sin(s*.092);
      if(rnd(k)>.77)garden(s,lat,4.9+3.8*rnd(k+1));
      if(rnd(k+2)>.16)shrub(s,lat+1.8*rnd(k+3),-.1,2.8,1.13+1.53*rnd(k+4),k);
    }
  }
  const plants=R3x.valleyArt?.kit;
  if(plants){
    for(let s=12662;s<12898;s+=2.71){
      if(crossing(s,11))continue;
      for(const side of [-1,1]){
        const k=side*13*s;
        const edge=side>0?valleyRightRail(s)+7:valleyLeftRail(s)-7;
        plants.grass(plants.understory,s,edge+side*rnd(k)*2.7,-.08,4.14,.64+rnd(k+21)*.94,k);
      }
    }
  }
  // Irrigation ditches, concrete head walls, planting rows and pump sheds.
  // Keep the irrigation water darker than the river. Narrow concrete
  // channels lose the sky reflection at the lip and in deeper pockets.
  // https://www.ia.gov.tw/zh-TW/media/StoryContent?a=109&id=477&listid=109&p=4
  // https://www.iahli.nat.gov.tw/fapi/AttFile?id=28484#page=80
  const flow=plants?.surface(`
    vec3 surfaceColor(float d){
      float eddy=valueNoise(vec2(road.x*3.8,road.y*1.34-time*1.18));
      float ripple=sin(road.y*5.7+eddy*8.-time*4.1);
      float sun=smoothstep(.64,.93,eddy+.13*ripple);
      float edge=smoothstep(.0,.33,1.31-abs(road.x));
      float shade=smoothstep(.1,.72,valueNoise(vec2(.04,road.y*.16)));
      vec3 c=mix(vec3(.14,.31,.27),vec3(.45,.64,.64),eddy);
      c+=vec3(.38,.36,.31)*sun*(1.-smoothstep(32.,95.,d));
      return c*(.39+.61*edge)*(.57+.43*shade);
    }
  `);
  if(flow)flow.userData.trackUV=true;
  const lining=plants?.surface(`
    vec3 surfaceColor(float d){
      float moss=valueNoise(p.xz*1.3);
      float patina=valueNoise(p.xz*12.3);
      vec3 stone=mix(vec3(.42,.41,.35),vec3(.72,.70,.64),moss*.63+patina*.37);
      float lip=smoothstep(.34,.53,road.x)*(1.-smoothstep(.61,.83,road.x));
      return mix(stone*vec3(.47,.53,.38),stone,lip)*(.68+.32*smoothstep(.015,.09,abs(road.x-.5)));
    }
  `)??concrete;
  if(lining!==concrete)lining.userData.trackUV=true;
  for(const [a,b,x] of [[4330,5028,16],[5118,5837,13],[5910,6315,13],[6425,7740,13],
    [10310,11252,16],[11385,11875,19],[12960,14455,16],[14498,15098,-13],[18245,19353,-15]]){
    if(b>last)continue;
    if(flow)yilanStrip(api,a,b,6,()=>[
      [x-1.38,-.058,0,-1.38],[x+1.38,-.058,0,1.38]
    ],flow);
    else pad(a,b,x-1.38,x+1.38,-.058,api.channelWater);
    for(const d of [-1,1])for(let s=a+3;s<b;s+=3.4){
      if((s-a)%77>11&&(s-a)%77<23||crossing(s,10))continue;
      const k=s*41+d,lat=x+d*(2.72+.31*rnd(k));
      if(rnd(k+1)>.68)shrub(s,lat,-.045,1.16+.25*rnd(k+2),.68+rnd(k+3)*.68,k);
      if(plants)plants.grass(plants.understory,s,lat,-.08,4.23,.69+rnd(k+4)*.65,k);
    }
    for(const k of [-1,1])yilanStrip(api,a,b,6,()=>[
      [x+k*1.27,-.12,0,0],[x+k*1.27,.13,0,.42],[x+k*1.61,.13,0,.65],[x+k*1.66,-.12,0,1]
    ],lining);
    for(let s=a+16;s<b;s+=77){
      if(crossing(s,12)||s+4>b)continue;
      const f=lot(s,x);
      f(0,0,.11,3.86,3.72,.22,0xaaa596);
      for(const d of [-1,1]){
        f(d*1.85,0,.23,.12,3.65,.08,0xd3ccbb);
        f(0,d*1.58,-.08,4.04,.48,.43,0x717364);
      }
      if((s-a-16)%308===0||rnd(s)<.12){
        const steel=0x50655d;
        // Screw lift beside a crossing slab. Leave the slab clear for access.
        for(const d of [-1,1]){
          f(2.86,d*1.47,.53,.63,.54,1.3,0x918f7f);
          f(2.86,d*1.47,1.22,.74,.62,.17,0xbdbcb0);
          f(2.86,d*1.21,.86,.19,.12,1.96,steel);
          f.bar([2.83,1.19*d,1.41],[2.83,.68*d,1.85],.074,steel);
        }
        f(2.86,0,1.86,.24,2.71,.15,steel);
        f(2.86,0,1.29,.075,.075,2.17,0x8a8778);
        f(2.86,0,.11,.18,2.44,.36,0x486a64);
        f(2.86,0,1.99,.31,.42,.17,0x716655);
        f(2.86,0,2.11,.12,.72,.07,0xd6a141);
        f(2.86,.32,2.25,.08,.08,.32,0x554a38);
      }
    }
  }
  const fronds=[];
  for(const [s,x] of [[4757,49],[5210,39],[5705,52],[6722,36],[7260,44],[7640,33],
    [10474,46],[11120,31],[11780,61],[13071,52],[13681,30],[14124,56],[14906,-57],[18972,-35]]){
    if(s>last)continue;
    const f=lot(s,x);
    f(0,0,-.08,19.21,14.3,.23,0xaca88e);
    f(0,0,1.94,10,7.8,4,0xd5cbb0);
    for(const d of [-1,1]){
      f(0,d*2.09,4.4,11.55,4.48,.19,rnd(s)<.56?0x805443:0x506978,'box',-d*.23);
      f(2.4*d,-3.97,1.78,3.75,.14,3.45,0x585443);
      f(2.4*d,-4.1,3.05,2.69,.18,.8,0x778e90);
    }
    // Seam cap, shaded roller doors and the narrow strip of ventilators.
    f(0,0,4.94,11.69,.32,.17,0x787c73);
    f(0,-4.29,3.87,11.63,.17,.19,0x747469);
    f(0,-3.99,.28,10,.24,.53,0x7d7b69);
    for(const d of [-1,1]){
      f(4.78*d,-4.08,1.98,.13,.14,3.87,0xb8b9a9);
      f(2.4*d,-4.14,3.1,.16,.16,.71,0x474d49);
      for(let j=0;j<7;j++)f(2.4*d,-4.06,.61+.29*j,3.71,.09,.046,0x827c6c);
      f(d*5.06,0,2.45,.13,3.88,1.18,0x39434a);
      f(d*5.19,0,1.78,.41,4,.14,0xaead99);
      for(const j of [-1,0,1])f(d*5.16,1.02*j,2.47,.11,.12,1.17,0x858c84);
    }
    for(let j=0;j<6;j++){
      const h=7+5*rnd(s+j);
      const at=s+12+j*2.2,lat=x+Math.sign(x)*3,trunk=lot(at,lat);
      trunk(0,0,h/2-.13,.21,.22,h+.28,0x887d67,'taper');
      trunk(0,0,h-.57,.19,.18,1.32,0x7c883d,'round');
      for(let p=0;p<9;p++){
        const t=p*2.4+rnd(s+j)*6.28;
        fronds.push({s:at,lat,h,ry:t,az:-.52+.16*p,
          sx:2.17+.52*rnd(s+j*37+p),sy:1.94,sz:1.15,c:p<4?0x9ca55d:0xc8d792});
      }
    }
  }
  valleyFronds(api,fronds);
  for(const s of [4110,4930,5380,5670,6164,6500,6960,7500,10440,10900,11550,12460,13206,13846,14320,14715,18553,19220]){
    if(s>last)continue;
    const sign=s>14500?-1:1;
    for(let i=0;i<13;i++){
      const x=sign*(28+7*i);
      if(s>14450&&s<15200&&x<-72||s===12460&&x>42)break;
      garden(s+11*Math.sin(i*.23)+rnd(i+s)*5,x,5+7*rnd(s+i+21));
    }
  }
}
