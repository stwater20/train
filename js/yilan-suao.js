'use strict';
// Luodong to Su'ao. The two bridge scenes each own the terrain between
// their abutments. Offsets are relative to the rail bed, not sea level.
function suaoLevel(s){
  if(s<2840||s>=8840)return -.1;
  if(s<3840)return -.1-(s-2840)*.0094;
  if(s<7790)return -9.5;
  if(s<7940)return -9.5+3.62*smooth(7790,7940,s);
  if(s<8300)return -5.88+1.78*smooth(7940,8300,s);
  return -4.1+4*smooth(8300,8840,s);
}
function suaoGround(api){
  const {T,M,S0,S1,ribbon}=api;
  const rice=plainRice(M),yard=M.ballast.clone();
  yard.color=new T.Color(0xa19882);
  // Do not project distant relief across the S bends near the terminus.
  // The near field stays in the Frenet frame. The far hills are rounded
  // separately, well inside the radius of the tightest bend.
  for(const [a,b,mat,width] of [[S0,980,M.grass,23],[980,3900,rice,13],[5900,7940,rice,11],
      [8300,9750,M.grass,15],[9750,10560,M.grass,49],[10560,12920,M.grass,12],[12920,S1,M.grass,28]]){
    yilanStrip(api,a,b,6,s=>[-210,-151,-96,-42,-15,0,10,36,95,146,210].map(x=>[x,suaoLevel(s),0]),mat,.22);
    if(a<3900||a===5900){
      for(const d of [-1,1])yilanStrip(api,a,b,11,s=>[210,290,390,525,735].map(x=>[x*d,suaoLevel(s)-.07,0]),mat,.22);
    }
    if(a>=5900&&a<8300)continue;
    if(b<=2840||a>=8840)ribbon(a,b,5,[[-width,-.042],[width,-.042]],a>=9750&&width>20?yard:M.grass,{u:.31,v:.31});
  }
  // Packed shoulders on both approach embankments. Retaining walls
  // broaden to take the non-electrified track at the eastern edge.
  for(const [a,b] of [[2840,3270],[8300,8840]])yilanStrip(api,a,b,3,s=>{
    const east=a===2840?-3.82:-12.5;
    return [[east-6,suaoLevel(s)],[east,-.031],[8.02,-.031],[14,suaoLevel(s)]];
  },M.grass,.24);
  ribbon(8840,9750,4,[[-13,-.026],[11,-.026]],yard,{u:.47,v:.47});
  // Keep roads and points on one continuous pad at Luodong and Su'aoxin.
  for(const [a,b,x,z] of [[S0,304,-11.8,8],[9460,9750,-25,34],[9750,10242,-26,44],
    [10242,10600,-22,42],[12872,13544,-13,26],[13556,13604,-1.9,21]])
    ribbon(a,b,5,[[x,-.019],[z,-.019]],yard,{u:.47,v:.47});
}
function suaoLandscape(api){
  yilanStations(api);
  yilanLuodong(api);
  dongshanRiver(api);
  wulaokengRiver(api);
  suaoTrack(api);
  suaoApproaches(api);
  suaoCountry(api);
}
function suaoApproaches(api){
  const {T,M,box,ribbon}=api;
  const concrete=new T.MeshLambertMaterial({color:0xc4c0b7,side:T.DoubleSide});
  const wing=new T.MeshLambertMaterial({color:0x92958f,side:T.DoubleSide});
  const {lot,flush}=touristLots(api);
  for(const [a,b] of [[3270,3900],[5900,7940]]){
    const west=8.02,left=s=>-3.82-4.6*smooth(7600,7760,s),slab=s=>[
      [left(s),-.45],[left(s),-.03],[west,-.03],[west,-.45]];
    const mark=R3x.yilanTiles.length;
    yilanStrip(api,a,b,4,slab,concrete);
    for(const [mesh] of R3x.yilanTiles.slice(mark))mesh.castShadow=true;
    yilanStrip(api,a,b,4,s=>[[left(s),-.45],[left(s)+1.64,-.93],[left(s)+2.12,-2.15],
      [west-2.12,-2.15],[west-1.64,-.93],[west,-.45]],wing);
    for(const d of [-1,1]){
      const section=(points,mat)=>yilanStrip(api,a,b,4,s=>points.map(([w,h])=>[(d<0?left(s):west)-d*w,h]),mat);
      section([[0,-.47],[0,.39],[.32,.39],[.32,0]],concrete);
      for(const h of [.69,1.04])section([[.11,h],[.11,h+.064]],M.mast);
      for(let q=a;q<b;q+=3)box(q,d<0?left(q)+.12:west-.12,.7,.07,.75,.076,0x667d73);
    }
    for(let s=a+14;s<b-6;s+=27){
      if([3331,6070,6720,7320].some(q=>Math.abs(q-s)<14))continue;
      const width=west-left(s),ground=suaoLevel(s),f=lot(s,(left(s)+west)*.5);
      f(0,0,-2.3,2.6,width-2.75,.91,0x90928c);
      f(0,0,(ground-2.5)/2,2.4,3.56,-ground-2.47,0xaaa89f);
      f(0,0,ground+.23,3.1,4.1,.54,0x8c8f86);
      for(const d of [-1,1])f.bar([0,0,-4.31],[0,d*(width/2-2),-2.47],.92,0xa4a39c,'box',1.92);
    }
  }
  // The industrial lead starts at ground level and reaches the bridge
  // on its own ramp beside the viaduct.
  yilanStrip(api,7370,7760,4,s=>{
    const x=suaoWorksAxis(s),h=suaoLevel(s);
    return [[x-3.2,h],[x-2,-.035],[x+2,-.035],[x+3.2,h]];
  },wing);
  box(3270,2.1,-2.17,11.9,4.27,1.2,0x959892);
  flush();
}

// The town ends just south of Luodong. Irrigation, scattered farmsteads
// and the elevated approach give way to a narrow wooded valley at Xinma.
function suaoCountry(api){
  const {T,M,tree,shrub,tex,facade,batch}=api;
  const {lot,flush}=touristLots(api),pools=[],blocks=new Map();
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const concrete=paint(0xa49f92),asphalt=paint(0x626362),stripe=paint(0xe5ca78);
  const canal=yilanRiverMaterial(T,tex),ridge=R3x.valleyArt.islandRidge;
  const cream=0xf1e7ce,iron=0x38474a,gray=0xa4a099,tin=0x697b7c;
  const walls=[0xd5b8a4,0xa58e7e,0xe5d7bf,0xc1ada1,0x948e82,0xb88773,0xa0a8a8];
  const roofs=[0x92523c,0x687b7b,0x667485,0x8a6448,0x638373,0x728b96];
  const pick=(arr,k)=>arr[Math.floor(rnd(k)*arr.length)];
  const lanes=[3331,6070,6720,7320];
  const junction=(s,t=11)=>CROSSINGS.some(c=>Math.abs(s-c)<t)||lanes.some(c=>Math.abs(s-c)<t);
  function strip(a,b,x1,x2,h,m){
    yilanStrip(api,a,b,5,s=>[[x1,suaoLevel(s)+h,0],[x2,suaoLevel(s)+h,0]],m);
  }
  function street(a,b,x,w){
    strip(a,b,x-w,x+w,.146,asphalt);
    strip(a,b,x-.071,x+.071,.182,stripe);
    for(const d of [-1,1])strip(a,b,x+d*(w-.33),x+d*(w-.21),.183,M.white);
    for(let s=a+9;s<b;s+=41){
      if(junction(s,9))continue;
      const f=lot(s,x,suaoLevel(s));
      f(0,w-.09,3.64,.16,.16,7.2,tin,'round');
      f.bar([0,w,7.12],[0,w-2,7.78],.094,iron);
      f(0,w-2,7.69,.39,.94,.21,0xffe8b6,'arch');
      pools.push([s,x,12,w*2.1,suaoLevel(s)+.213,0xffd5a4]);
    }
  }
  function house(s,x,levels,w,tiled=false){
    if(junction(s,w/2+8))return;
    const seed=s*3+x,h=3.22*levels,base=suaoLevel(s),f=lot(s,x,base),depth=10+4*rnd(seed);
    const c=pick(roofs,seed+17),edge=-depth/2,far=Math.abs(x)>89;
    if(!blocks.has(levels))blocks.set(levels,[]);
    blocks.get(levels).push({s,lat:x,h:base+h/2-.24,sx:depth,sy:h+.56,sz:w,c:pick(walls,seed+3)});
    if(tiled){
      for(const d of [-1,1])f(0,d*depth*.25,h+depth*.066,w+.89,depth*.56+.5,.21,c,'box',-d*.27);
      f(0,0,h+.136*depth,w+1,.28,.33,0x804938);
    }else{
      f(0,0,h+.1,w+.25,depth+.26,.24,0xd0c7b4);
      f(.1*w,.11*depth,h+1.11,w*.51,depth*.6,2.1,c);
      if(!far){
        f(.12*w,.12*depth,h+2.18,w*.59,depth*.65,.22,gray);
        f(-w*.32,-2,h+1.3,1.53,1.53,2.2,0xb1bcb9,'round');
        for(const z of [.34,1.4,2.37])f(-w*.32,-2,h+z,1.59,1.59,.068,tin,'round');
        for(let i=1;i<levels;i++){
          f(0,edge-.65,i*3.22,w,1.48,.21,cream);
          f(0,edge-1.31,i*3.22+.59,w,.12,.93,0xabada5);
          f(0,edge-1.32,i*3.22+1.14,w,.17,.11,iron);
        }
      }
    }
    if(far)return;
    f(0,edge-1,3.12,w+.4,2.67,.17,c,'box',.12);
    for(const d of [-1,1])f(d*(w/2-.27),edge-1.94,1.44,.24,.24,3.03,gray);
    if(tiled||levels<2)return;
    f(.38*w,edge-1.35,5.23,1.07,1.7,3.4,pick([0x993c31,0x36545f,0x42685b],seed+6));
    for(let j=0;j<3;j++)f(.38*w,edge-2.23,4.31+j*.89,.58,.08,.36,0xffdc90,'arch');
  }

  // The high, distant western skyline drops behind the river bridge.
  yilanStrip(api,PMIN+24,7770,16,s=>{
    const h=(.72+.14*Math.sin(s*.004)+.056*Math.sin(.024*s)+.024*Math.cos(.067*s))*(1-smooth(7230,7770,s));
    return [[350,-16,0],[463,38*h,0],[577,h*31,0],[703,h*99,0],[826,h*100,0],[1050,h*142,0],[1190,h*182,0]];
  },ridge);
  for(const d of [-1,1]){
    // The inside of a bend must remain within its radius. Sample both
    // the hillside and trees against the same transverse profile.
    function profile(s){
      const rise=smooth(d<0?7850:6780,8770,s),yard=smooth(9250,9720,s)*(1-smooth(10300,10660,s));
      let foot=46+13*Math.cos(s*.009+d)+8*Math.sin(s*.019-d)+99*yard;
      if(s>10550&&d>0)foot+=98*smooth(10550,10920,s)*(1-smooth(11070,11180,s));
      if(s>12500)foot+=75*smooth(12500,13130,s);
      return [foot+(1-rise)*143,rise*(.76+.18*Math.sin(.008*s+d)+.11*Math.cos(.019*s)+.045*Math.sin(.079*s))];
    }
    yilanStrip(api,6530,13898,8,s=>{
      const [x,h]=profile(s),base=suaoLevel(s);
      return [[d*x,base-1,0],[d*(x+23),base+13*h,0],[d*(x+45),base+16*h,0],
        [d*(x+86),base+39*h,0],[d*(x+121),base+41*h,0],[d*287,base+91*h,0],
        [d*304,base+102*h,0],[d*318,base-15,0]];
    },ridge);
    for(let s=8430;s<13610;s+=11){
      const [x,h]=profile(s),k=s*d,ox=rnd(k+4)*23;
      tree(s,d*(x+ox),suaoLevel(s)+13*ox*h/23-1.2,7+11*rnd(k),k);
      if(!junction(s)&&rnd(k-12)<.67)tree(s,d*(x-4),suaoLevel(s)-.44,5+rnd(k+98)*9,k+91);
    }
  }
  // The carriageway through each crossing is supplied by render3d.
  // Add the approach markings and striped clearance frames on both sides.
  for(const s of [...CROSSINGS,...lanes.slice(1)]){
    const level=CROSSINGS.includes(s),f=lot(s,0);
    for(const d of [-1,1]){
      const x=level?22*d:0,end=(s<7940?195:s===10749&&d>0?22.6:51)*d;
      strip(s-4,s+4,x,end,.14,asphalt);
      strip(s-.078,s+.078,x,end,.207,stripe);
      if(!level)continue;
      const dx=d<0?-10.3:13;
      for(const t of [-1,1]){
        f(4.46*t,dx,2.82,.2,.21,5.74,iron);
        for(let j=0;j<7;j++)f(4.46*t,dx,.17+.336*j,.25,.26,.332,j%2?iron:0xedbb40);
        f(0,dx,5.72+.34*t,9.13,.16,.111,tin);
        f(t*2.06,dx,5.68,.93,.47,.55,0x272827);
        for(const i of [-1,1])f(t*2.06+i*.21,dx+d*.25,5.71,.29,.05,.29,0xb62d1a);
      }
      for(let j=0;j<14;j++)f.bar([-4.46+j*.638,dx,j%2?6.02:5.41],[-3.822+j*.638,dx,j%2?5.41:6.02],.074,tin);
      f(0,dx,5.69,2.76,.24,.51,iron);
      for(let j=-3;j<=3;j++)f(.34*j,dx+.133*d,5.69,.215,.04,.23,0xf4bc58);
    }
  }
  for(const d of [-1,1]){
    street(-540,964,d*55,5.6);
    for(let s=-524;s<960;s+=15){
      const k=s*d;
      if(s>171||s< -267)house(s,d*(27+rnd(k)*3),2+Math.floor(rnd(k+17)*3),13);
      house(s,d*(72+rnd(k)*4),3+Math.floor(rnd(k+77)*3),14);
      if((s+524)%45===0)house(s,d*(112+65*rnd(k+73)),3+Math.floor(5*rnd(k+1)),23);
      if(!junction(s)&&(s>147||s< -278))tree(s,d*(14+2*rnd(k)), -.1,6+rnd(k-18)*6,k);
    }
    for(let s=315;s<967;s+=5){
      if(junction(s,8))continue;
      const f=lot(s,d<0?-5.6:9.52);
      f(0,0,.76,5.05,.22,1.61,0x908a7b);f(0,0,1.58,5.1,.32,.14,0xb8b4a6);
      f(0,0,.82,.36,.39,1.93,gray);
      if(rnd(s*d)>.32)shrub(s,d<0?-7:11,-.1,3.5,2.3+2*rnd(s),s*d);
    }
  }
  for(const [a,b] of [[965,2809],[2819,3896],[5900,7310],[7330,7915]]){
    strip(a,b,11.6,21.2,.108,M.grass);
    strip(a,b,28.5,31,.081,M.grass);
    street(a,b,25,3.47);
    if(a<7330){
      strip(a,b,-21,-17,.144,canal);
      for(const x of [-17,-21])strip(a,b,x-.24,x+.24,.292,concrete);
      strip(a,b,-16.51,-12,.138,concrete);
    }
    for(let s=a+40;s<b-12;s+=94){
      if(junction(s,20))continue;
      const d=rnd(s)<.5?-1:1;
      if(d===1||s<7310){
        const x=d*(43+rnd(s-11)*83);
        strip(s-16,s+10,x-12,x+12,.112,M.grass);
        house(s,x,rnd(s+5)<.72?1:2,16,true);
        strip(s+10,s+13,d*22,d*168,.153,concrete);
        tree(s-13,x+9,suaoLevel(s-13),9,s);
      }
      if(s<7060&&rnd(s+28)>.32)house(s,-31,2+Math.floor(rnd(s)*2),14);
    }
    for(let s=a+5;s<b;s+=9){
      if(junction(s))continue;
      const y=suaoLevel(s),x=15+3*rnd(s);
      if(rnd(s*7)>.43)tree(s,x,y,5+6*rnd(s+71),s);
      if(s<7310)shrub(s,-10.6,y,2.52,1.27+rnd(s+3)*2,s);
      if(rnd(s+17)<.59)tree(s,(rnd(s+35)>.43?1:-1)*(133+rnd(s-44)*70),y,7+rnd(s+2)*10,s+88);
    }
  }
  // Raised field edges bordering the north approach.
  for(const [a,b] of [[965,2809],[2819,3319],[3344,3896],[5900,7310]]){
    strip(a,b,-11.92,-6,.112,M.grass);
    for(let q=a+21;q<b;q+=47){
      if(junction(q))continue;
      const d=rnd(q)>.5?1:-1;
      strip(q,q+.72,d<0?-22:31,d*166,.113,M.grass);
    }
  }
  // The road between the diverging lines turns along the embankment.
  street(10745,10881,19,3.5);
  // Canal crossing under the elevated deck. The towpath is set back
  // from the water on the south bank.
  strip(3324,3338,-170,155,.298,canal);
  for(const x of [3324,3338])strip(x-.43,x+.43,-174,155,.412,concrete);
  strip(3339,3342,-170,155,.34,concrete);
  // Raised loading apron at the works. The third road is unwired.
  const wharf=lot(7418,-29.6);
  wharf(0,13.82,-4.43,83,23.17,10.36,0x958f83);
  wharf(0,13.82,.78,83,23.22,.23,0xcac6b0);
  wharf(-28,13,6.13,20,14,10.61,0x9bafae);
  wharf(-28,12,11.52,21,18,.38,tin);
  for(let i=0;i<5;i++){
    const a=i*9-11;
    wharf(a,13,8.22,7,7,15.1,0xb8c5bc,'round');
    wharf(a,13,16.39,7.23,7.23,1.42,0x667b77,'taper');
    for(let j=0;j<4;j++)wharf(a,13,2.6+j*4.08,7.19,7.19,.16,tin,'round');
    wharf(a,7,4.41,.32,.35,7.3,iron);
    wharf.bar([a,7,8],[a,11,8],.38,tin);
  }
  wharf(1,7,8.11,68,.57,.51,0xb69b76);
  for(let s=7472;s<7860;s+=49){
    const f=lot(s,-59,suaoLevel(s)),z=8+rnd(s)*5;
    f(0,0,z/2,41,35,z,0xb1b5a9);
    for(const d of [-1,1])f(0,9*d,z+1.22,42,18.52,.51,tin,'box',-d*.14);
    for(let i=-5;i<=5;i++)f(i*3.6,-17.62,z-2.21,3.21,.15,1.55,0x485960);
    for(let i=-2;i<=2;i++)tree(s+i*9,-33,suaoLevel(s),8+4*rnd(s+i),s+i);
  }

  // Along the Xinma curve the industrial road merges on the left.
  // The masonry toe and sloped rock face sit outside the catenary.
  function wall(a,b,x,h){
    const d=Math.sign(x);
    yilanStrip(api,a,b,4,s=>{
      const top=h+.15*Math.cos(s*.046),y=suaoLevel(s);
      return [[x,y-.22],[x+d*.17,y+top],[x+d*.61,y+top],[x+d*.73,y]];
    },concrete);
    for(let s=a+2;s<b;s+=4.4){
      if(junction(s,6))continue;
      const f=lot(s,x,suaoLevel(s));
      f(0,.19,h/2,.31,.62,h+.25,gray);
      f(0,.21,h+.16,4.51,.6,.16,0x827e70);
      if(rnd(s)>.29)shrub(s,x+1.8*d,suaoLevel(s),2.45+rnd(s)*2,1.7+rnd(s+4)*h,s);
    }
  }
  wall(8843,9503,-14.54,1.42);
  wall(8744,9490,9.41,1.17);
  street(8365,9576,-24,3.58);
  for(let s=8391;s<9600;s+=17){
    const d=rnd(s+9)>.45?-1:1;
    if(s<9320&&rnd(s*7)<.68)house(s,-37,1+Math.floor(3*rnd(s+14)),14,rnd(s)<.51);
    if(s<9475){
      tree(s,d<0?-17.5:17,suaoLevel(s),5+8*rnd(s-12),s);
      tree(s,29+rnd(s)*12,suaoLevel(s),7+rnd(s-1)*8,s+23);
    }
  }
  // Low town between the two stations, with an opening for the North-Link.
  for(const [a,b,x] of [[10582,10741,-24],[10757,12669,-23],[12687,13112,-28],[11197,12664,23]]){
    street(a,b,x,3.4);
    const d=Math.sign(x);
    for(let s=a+8;s<b-9;s+=16){
      if(junction(s,10))continue;
      if(rnd(s*4)<.61)house(s,x+d*13,1+Math.floor(3*rnd(s)),13,rnd(s+28)<.23);
      if((s<12562||x<0)&&rnd(s+1)<.55)tree(s,x-d*7.5,-.12,6+7*rnd(s+4),s);
    }
  }
  for(const [a,b,x] of [[10590,10742,-6.7],[10756,12670,-6.6],[12686,12951,-6.5],
     [11006,12669,10.4],[12687,12883,11.1]])wall(a,b,x,1.64);
  for(let s=10584;s<12922;s+=7){
    if(junction(s,9))continue;
    const d=s<10910||s>12562||rnd(s)>.55?-1:1;
    if(rnd(s*7)>.35)tree(s,d<0?-12:14,-.11,4.6+6.4*rnd(s+62),s*9);
    if(s<11035)tree(s,24+.000214*(s-10422)**2,-.11,8+10*rnd(s*3),s*5);
    if(s>10892&&s<11042)tree(s,14+rnd(s)*18,-.11,8+13*rnd(s+9),s+39);
  }
  // Only the Su'ao branch is playable. The diverging tracks disappear
  // behind a wooded shoulder instead of ending in view of the cab.
  yilanStrip(api,11046,11194,4,s=>{
    const peak=29*smooth(11046,11090,s)*(1-smooth(11117,11194,s));
    return [[21,-1,0],[57,.42*peak-.21,0],[99,peak-.14,0],[151,.74*peak-.16,0],[178,-1,0]];
  },ridge);
  for(let s=11055;s<11189;s+=7){
    for(const x of [30,48,60])tree(s,x+rnd(s+x)*7,0,10+rnd(s*4+x)*10,s+x);
  }
  // Final channel and town frontage, clear of the terminal fan.
  strip(12562,12670,13.3,17.7,.124,canal);
  strip(12686,12870,13.3,17.7,.124,canal);
  for(const x of [13.3,17.7])for(const [a,b] of [[12562,12669],[12686,12870]])strip(a,b,x-.23,x+.23,.31,concrete);
  for(let s=12705;s<13535;s+=19){
    house(s,46+5*rnd(s),2+Math.floor(3*rnd(s+6)),16);
    tree(s,34,-.15,6+6*rnd(s+2),s);
    if(s>13079)house(s,-88,3+Math.floor(rnd(s+3)*4),16);
  }
  for(const [levels,rows] of blocks)batch(new T.BoxGeometry(),facade(levels),rows,690,true);
  flush();
  yilanPools(api,pools);
}
