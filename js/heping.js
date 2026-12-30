'use strict';
// Nan’ao–Heping, facing south. The sea is on the left. Use the same
// water datum on both banks and carry the beach's edge in the UVs so
// the foam rolls with the pebbles even where the foot of the hill turns.
// TRA North-Link anniversary album, pp. 25–28, and THB Suhua, pp. 81,106–110.
function hepingShore(s){
  return 85+103*smooth(15660,16420,s)-100*smooth(16740,17640,s)
    +117*smooth(17820,18390,s)+7*Math.sin(.015*s)*(1-smooth(17800,18350,s));
}
function hepingGround(api){
  const {T,M,S0,S1,tex}=api;
  const tide=yilanTide(T),sea=fr(19040).y-11.8;
  const pebbles=tex(384,384,(c,w,h)=>{
    c.fillStyle='#827e70';c.fillRect(0,0,w,h);
    for(let i=0;i<9500;i++){
      const x=w*rnd(3*i),y=h*rnd(3*i+1),r=1+rnd(i+7)*4.1;
      c.fillStyle=['#a8a59a','#64665d','#c7c0aa','#928c82','#706e68'][i%5];
      c.beginPath();c.ellipse(x,y,r,.53*r,rnd(3*i+2),0,2*Math.PI);c.fill();
    }
  },true);
  const beach=new T.MeshLambertMaterial({map:pebbles,side:T.DoubleSide});
  let start=S0;
  for(const [a,b] of [...hepingRivers,[S1,S1]]){
    yilanStrip(api,start,a,7,s=>{
      const coast=s>=15000&&s<18440;
      const x=coast?hepingShore(s)-31:207;
      return [-x,-.8*x,-.5*x,-25,0,18,65,115,228,326].map(u=>[u,-.11,0]);
    },M.grass,.23);
    start=b;
  }
  yilanStrip(api,15000,18440,5,(s,y)=>{
    const x=hepingShore(s),h=sea-y;
    return [[-x-4,h-.7,0],[-x,h+.08,0],[10-x,h+.71,0],[20-x,h+1.72,0],[31-x,-.1,0],[32-x,-.16,0]];
  },beach,.097);
  // Far plane deliberately extends beyond the local terrain. Linked
  // control rows keep it out of the yard and underneath the port quay.
  yilanStrip(api,14970,S1,15,(s,y)=>{
    const x=hepingShore(s);
    return [-1720,-830,-459,-306,-x-31,-x-9,-x+1].map(u=>[u,sea-y,0,u+x]);
  },tide);
}
function hepingFoot(s,d){
  // Leave room for the independent road viaducts, sidings and cuts.
  const keys=[[-700,205,154],[320,189,148],[986,159,126],[1300,184,164],[1583,23,24],
    [3217,25,26],[3460,155,74],[3730,184,69],[3980,214,107],[4200,204,192],
    [4540,156,175],[4860,81,105],[5197,21,23],[15504,17,24],[15650,0,72],
    [16130,0,121],[16550,0,104],[17150,0,75],[17410,0,54],[17965,0,103],
    [18425,0,171],[19380,0,260],[19900,0,239],[20600,0,274],[22000,0,187]];
  const col=d<0?1:2;
  const i=keys.findIndex(k=>k[0]>=s);
  if(i<=0)return keys[i===0?0:keys.length-1][col];
  const a=keys[i-1],b=keys[i];
  return a[col]+(b[col]-a[col])*smooth(a[0],b[0],s);
}
function hepingLandscape(api){
  const {M,tree,shrub}=api;
  for(const d of [-1,1]){
    for(const [a,b] of [[PMIN+34,1810],[2940,5450],[15220,d<0?15650:PMAX-34]]){
      yilanStrip(api,a,b,7,s=>{
        const x=hepingFoot(s,d)+(s>15504&&d<0?48*smooth(15504,15650,s):0),t=s+d*x*.62;
        const sharp=.96+.23*Math.cos(.0063*t)+.125*Math.sin(.015*t+d)+.059*Math.cos(.036*s);
        const scale=sharp*(d<0?.74:1.09)*(s>15000&&d<0?1-smooth(15504,15650,s):1);
        return [[-4,-21],[0,-.42],[8,6],[18,13],[37,38],[53,39],[74,68],[88,67],
          [108,90],[137,135],[157,139],[183,167],[215,142],[235,68],[244,-13]].map(([v,h])=>
            [d*(x+v),h>0?h*scale*(1+.048*Math.sin(s*.079+v*.087)+.012*Math.sin(s*.19+v*.22))-.4:h,0]);
      },R3x.valleyArt.islandRidge);
      for(let s=a+3;s<b;s+=7.9){
        if(railTunnel(s)||hepingRivers.some(([a,b])=>s>a-5&&s<b+5))continue;
        const foot=hepingFoot(s,d),k=d*s;
        if(foot<24||s>15504&&d<0)continue;
        tree(s,(foot-2.3)*d,-.25,8+12*rnd(k+10),k);
        if(rnd(k+37)<.65)tree(s+3,(foot+7)*d,2,9+9*rnd(k+2),k+5);
        shrub(s+1,(foot-4)*d,-.26,4+3*rnd(k+17),4+3*rnd(k+1),k+28);
      }
    }
  }
  // Retaining walls with a thin horizontal coping and visible drains.
  for(const [a,b,d,x,h] of [[3218,3310,1,21,2.4],
    [4940,5196,1,11,3.4],[15505,15680,1,18,4.2],[17370,17550,1,17,2.3]]){
    const u=d*x;
    yilanStrip(api,a,b,5,s=>[[u,-.15],[u+.58*d,h],[u+1.16*d,h],[u+1.6*d,-.18]],M.concrete,.19);
    yilanStrip(api,a,b,5,s=>[[u+d,h-.06],[u+8*d,-.13]],M.grass,.16);
    for(let s=a+2;s<b;s+=4.7){
      api.box(s,u+d*.19,h*.5,.64,h+.15,.26,0x87857c);
      api.box(s,u+.79*d,h+.065,.94,.19,4.74,0xb8b5a6);
      shrub(s,u+3*d,h*.47,2.1+rnd(s),1.6+rnd(s+71),s);
    }
  }
}
function hepingTowns(api,town){
  const {T,M,tree,shrub,tex}=api;
  const {lot,home,road,pad,concrete}=town;
  const field=plainRice(M),water=yilanRiverMaterial(T,tex);
  // Carry the irrigation channel and the road behind the white arcade
  // across the stage boundary. Leave K19+282 open on both sides.
  road(-328,1176,86,5.2);
  for(const [l,r] of [[-179,-22],[22,81]]){
    pad(378,386,l,r,.06,M.asphalt);
    pad(381.88,382.12,l,r,.07,M.yellow);
    for(const q of [378.42,385.58])pad(q-.08,q+.08,l,r,.08,M.white);
    for(let x=l+6;x<r-6;x+=9.7){
      tree(392,x,-.26,5+rnd(x+57)*6,x+93);
      shrub(389,x,-.12,3.7,1.4+rnd(x+2),x);
    }
  }
  for(const x of [-13,14])for(let s=285;s<360;s+=4.6){
    shrub(s,x*1.65,-.13,3.6,2+rnd(s),s);
    if(rnd(s)<.26)tree(s-2,x*1.83,-.35,6+5*rnd(s+9),s);
  }
  for(let s=-316;s<1120;s+=15){
    if(s>355&&s<410)continue;
    if((s<-213||s>12)&&s<644)home(s,47,2+Math.floor(rnd(s+18900)*2),13);
    if(s<890)home(s,101,2+Math.floor(rnd(s+19073)*3),14);
    if(s>77&&rnd(s+51)<.42)tree(s,35,-.1,6+6*rnd(s+21),s);
  }
  for(const [a,b,d,near,far] of [[-319,369,-1,42,177],[395,1195,-1,32,143],[680,1180,1,20,75],
    [3500,4025,-1,36,112],[4600,4840,-1,19,68],[4580,4912,1,24,73]]){
    pad(a,b,near*d,far*d,.014,field);
    pad(a,b,(near-1)*d,(near-4)*d,.032,water);
    pad(a,b,(near-5)*d,(near-10)*d,.039,concrete);
    for(const x of [near-1,near-4])pad(a,b,x*d-.19,x*d+.19,.17,concrete);
    for(let q=a+31;q<b-17;q+=68){
      pad(q,q+1.1,near*d,far*d,.063,concrete);
      if(far>100&&rnd(q)<.47){
        home(q+8,d*(near+28),1,13,true);
        tree(q-3,d*(near+21),0,8+rnd(q)*3,q);
      }
    }
  }
  for(let s=3440;s<4020;s+=4.5){
    if(s<3540||s>3640)shrub(s,29,-.21,3.5,2+1.12*rnd(s),s);
    if((s<3540||s>3640)&&rnd(s)<.45)tree(s,24,-.18,6+7*rnd(s+9),s);
  }
  road(3440,4059,-123,3.95);
  for(let s=3460;s<4030;s+=21)home(s,-142,1+Math.floor(2*rnd(s+3)),16,true);
  for(const [a,b,x] of [[420,1200,-8],[661,1205,12],[3435,4020,-21],[4560,4875,12],
    [4580,5110,-8],[15542,15598,-11],[15670,17210,-28],[17350,18418,-10],[19755,20210,12]]){
    for(let s=a;s<b;s+=2.95){
      const off=x+Math.sign(x)*1.9*rnd(s-14);
      if(rnd(s)<.76)shrub(s,off,-.16,1.4+1.6*rnd(s),1+1.33*rnd(s+24),s);
      if(rnd(s+2)<.086)tree(s,off*1.22,-.14,4+rnd(s+49)*4,s+1);
    }
  }
  // The valley walls close in at both new portals. Interrupt the
  // maintenance paths with drains, small ferns and exposed rock.
  for(const [a,b,d,x] of [[3330,3408,-1,22],[4930,5189,-1,7],[4940,5189,1,10],
    [15511,15662,-1,6],[15518,15630,1,15],[17355,17570,1,13]]){
    pad(a,b,d*(x-1),d*(x-.24),.05,concrete);
    for(let s=a;s<b;s+=2.68){
      const k=s*d,offset=x+1+2.5*rnd(k);
      const f=lot(s,offset*d);
      if(rnd(k+8)>.35)f(0,0,-.12,1.22,1.61,.5+rnd(k),0x68685e,'rock',rnd(k+41),0,k);
      if(d<0&&s>15511&&s<15580)shrub(s,d*(x+5),-.35,2.6+2*rnd(k),2.14+1.6*rnd(k-2),k*3);
      if(rnd(k+5)<.82)shrub(s,x*d,-.27,1.85+rnd(k+8),1.2+rnd(k+75),k+34);
      if(rnd(k+22)<.25)tree(s,d*(x+14),-.36,4+6*rnd(k+3),k+3);
    }
  }
  hepingBeach(api,town);
  hepingWorks(api,town);
}
// The Hanben terrace, the pebble berm, and two lines of windbreak.
function hepingBeach(api,town){
  const {M,tree,shrub}=api,{lot,road,home,pad,concrete}=town;
  const level=fr(19040).y-11.8;
  road(15690,17112,76,4.1);
  for(let s=16094;s<17084;s+=18){
    if(Math.abs(s-16482)<80)continue;
    if(rnd(s)>.6&&s<16830)home(s,63,1+Math.floor(rnd(s+61)*2),14,true);
    else tree(s,62,-.16,6+rnd(s+70)*6,s);
  }
  for(let s=15590;s<18438;s+=4.6){
    const x=hepingShore(s),k=rnd(s*3),h=level-fr(s).y;
    // Low stones and pockets of sand below the line of casuarinas.
    const v=lot(s,-x+9,h);
    for(let j=0;j<3;j++){
      const m=k+1.3*rnd(s+j+22);
      v(j*1.6,-4+rnd(s+j)*11,.39,1.3*m,1.8*m,m,
        [0x787c77,0x999788,0x686f71,0x8a8277][Math.floor(rnd(s-j+3)*4)],'rock',k*.41,.28*k,s);
    }
    if(x>110&&s<17450||s>18140){
      if(k>.11)shrub(s+2,39-x,-.38,4.9+3*k,1.6+3.7*k,s);
      if(k<.34)tree(s,45-x,-.29,7+5*rnd(7*s),s);
    }else if(k<.38)shrub(s,36-x,-.2,3.2,1.42+1.4*k,s);
  }
  // The upper lip of the embankment catches the late sun as the
  // main lines curve away from the siding. Keep the sea view open.
  for(const [a,b] of [[15668,17034],[17034,18114],[18114,18440]]){
    const path=(x,y)=>s=>[x-hepingShore(s),y,0];
    for(const [l,r,h,m] of [[33,38,.01,concrete],[36,38,.043,M.grass]]){
      const left=path(l,h),right=path(r,h);
      yilanStrip(api,a,b,5,s=>[left(s),right(s)],m,.26);
    }
    for(let s=a+2;s<b-5;s+=4.2){
      const x=hepingShore(s),v=lot(s,33-x);
      v(0,0,.5,.14,.14,1.08,0xbab8a8);
      v.bar([0,0,.75],[4.25,hepingShore(s+4.25)-x,.75],.11,0xacada2,'box',.24);
    }
  }
  // Low groves and gravel access to the sea on the broad part of the fan.
  pad(15852,16938,-52,-39,.01,concrete);
  for(let s=15864;s<16928;s+=19.6){
    if(s>16440&&s<16490)continue;
    const x=-57-11*rnd(s+45);
    if(rnd(s)<.75)tree(s,x,-.21,5+rnd(s+2)*8,s);
    for(let j=0;j<3;j++)shrub(s+j*4.6,x-2,-.21,5.3,2+2*rnd(s+j),s+j);
  }
  // Patches of salt-tolerant scrub, with breaks for the station path,
  // the overpass and the sightline from a seated passenger.
  for(let q=15660;q<18414;q+=13.1){
    const edge=hepingShore(q)-42;
    const near=q<17038?69:21;
    if(edge<near||q>16410&&q<16520)continue;
    const x=near+(edge-near)*rnd(q);
    for(let j=0;j<5;j++){
      const a=q+j*3.5,u=x+6*Math.sin(q*.22+j*.4);
      shrub(a,-u,-.31,3+4*rnd(a+5),1.4+2*rnd(a),a);
    }
    if(q<17280&&rnd(q+4)<.27)tree(q,-x,-.22,6+5*rnd(q),q);
  }
  for(let s=17590;s<18368;s+=14){
    const x=hepingFoot(s,1);
    if(s>17740)tree(s,17+18*rnd(3*s),-.23,6+rnd(s)*7,s);
    shrub(s,x*.66,0,6+3*rnd(s+43),4+rnd(s-4),s);
  }
}
// Port and cement works. Aerial reference, Ocean Conservation Administration,
// Ocean Ripple 17, p.27. Distances across the port are compressed in game.
function hepingWorks(api,town){
  const {M,tree,shrub}=api,{lot,pad,home,road,pools,concrete}=town;
  const white=0xe4e0cd,wall=0xbcbcaf,shadow=0x7d8580,gray=0x536368;
  const glass=0x315568,iron=0x364246,red=0xa4513e,aqua=0x678f94;
  const sea=fr(19040).y-11.8;
  const base=s=>sea-fr(s).y;
  pad(19720,20670,45,225,.012,concrete);
  pad(19795,20830,-160,-60,.021,concrete);
  road(19820,21600,-52,4.1);
  road(20150,21720,111,5.2);
  // A straight quay and the lower return at the foot of the seawall.
  for(let s=19791;s<21220;s+=30){
    const f=lot(s,-202);
    f(0,0,-6,30.1,12,12,shadow);
    f(0,0,.06,30.1,13,.45,wall);
    for(const z of [-11,0,11]){
      f(z,5,-2,1.4,4.3,7,gray);
      f(z,6,.5,1.55,1.05,.82,0xf5bf62);
    }
  }
  // A ship is moored parallel to the loading arm, its red boot stripe
  // just above the water. Stagger hatch covers and deck cranes.
  const ship=lot(20352,-234,base(20352));
  for(let i=-10;i<=10;i++){
    const w=26-(i<0?.36:.84)*Math.max(0,Math.abs(i)-6)**2;
    ship(i*8,0,.19,8.2,w,3.05,red);
    ship(i*8,0,4.21,8.21,w+.73,5.5,0x283d48);
    ship(i*8,0,7.03,8.21,w+.99,.36,0xae6a49);
  }
  ship(-63,0,13.3,16,18,12.4,white);
  ship(-60,0,20,17,24,2.1,glass);
  ship(-60,0,21.12,17.8,25,.61,white);
  ship(-63,0,24,.5,.5,7.3,iron);
  ship(-70,0,21.8,4,5,5.3,red);
  ship(-70,0,24.3,4.1,5.1,1.2,iron);
  for(let z=-36;z<66;z+=25){
    ship(z,0,7.8,20,19,1.7,shadow);
    ship(z+12,0,13,2.54,2.54,13,0xe1c78e,'round');
    ship.bar([z+12,0,18],[z-7,0,23],1.27,0xe6ca91);
    ship.bar([z-7,0,23],[z+12,0,22],.18,iron);
  }
  // North end of the plant, pitched storage roofs and stacked silos.
  for(const [s,x,len,w,h] of [[19932,146,233,45,18],[19957,198,206,41,20],
    [20114,171,68,79,29],[20439,135,98,40,14],[20550,186,87,34,17]]){
    const f=lot(s,x);
    f(0,0,h*.5,len,w,h,wall);
    for(const d of [-1,1]){
      f(0,d*w*.25,h+.137*w,len+1.6,w*.59,.68,white,'box',-d*.49);
      f(0,d*w*.51,h-.97,len,.75,1.4,glass);
      for(let i=-len*.47;i<len*.49;i+=9){
        f(i,d*w*.5,h*.5,.53,.85,h,shadow);
        f(i,d*w*.25,h+.137*w+.36,.21,w*.59,.17,wall,'box',-d*.49);
      }
    }
    for(const d of [-1,1]){
      // Fill the triangular gable and add louvres above the end doors.
      for(let i=0;i<14;i++)
        f(d*len*.5,0,h+w*.019*(i+.42),.55,w*(1-i/14),w*.021,wall);
      f(d*(len*.5+.4),0,h*.37,.57,7.5,h*.75,gray);
      for(let i=0;i<5;i++)f(d*(len*.5+.45),0,h+2+i*.57,.39,9,.32,shadow);
    }
    f(0,0,h+.27*w,len+1.62,1.24,1,shadow);
  }
  for(const start of [20009,20214]){
    const f=lot(start,87);
    for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
      const h=start===20009?32:43,x=j*19;
      f(i*19,x,h/2,18.6,18.6,h,white,'round');
      for(const y of [2,h-6,h-.7])f(i*19,x,y,18.89,18.89,1.24,y===h-6?aqua:shadow,'round');
      f(i*19,x,h+.6,3,4,1.92,wall);
    }
    const cap=start===20009?32:43;
    for(const i of [-1,1]){
      f(i*41,-8,cap*.5,1.8,2.25,cap,shadow);
      for(let j=0;j<cap;j+=4)f(i*41,-8,j,3.6,3,.31,wall);
    }
    f(0,9.5,cap+3.8,101,6,5,white);
    for(let i=-45;i<=45;i+=6)f(i,6.35,cap+4.3,3.2,.4,1.1,glass);
  }
  // Preheater tower with open bracing, ducts, and a safety beacon.
  for(const [s,x,h] of [[20185,160,79],[20309,178,64]]){
    const f=lot(s,x);
    for(const d of [-1,1]){
      for(const z of [-13,13])f(z,12*d,h*.5,2,2,h,white);
      f(0,5*d,h*.48,8,8,h*.91,aqua,'round');
      for(let i=0;i<h-7;i+=9){
        f(0,d*12,i,29,2,1,wall);
        f.bar([-13,d*12,i],[13,d*12,i+9],.75,shadow);
        f.bar([13,d*12,i],[-13,d*12,i+9],.75,shadow);
      }
    }
    f(0,0,h,31,29,5.4,white);
    f(0,0,h+2,31.4,29.5,.57,red);
    f(0,0,h+5,.58,.58,6.2,red);
    f(0,0,h+8,1.13,1.13,1.12,0xff5521,'light');
    f(-28,1,.58*h,6.1,6.1,1.16*h,wall,'round');
    for(let k=0;k<3;k++)f(-28,1,1.15*h-5.6*k,6.28,6.28,2.76,red,'round');
    f.bar([-28,1,h*.75],[-12,1,h*.75],3.33,iron,'round');
  }
  // Covered conveyors run uninterrupted from the yards to the ship
  // loaders. Leave the full width of both main lines clear underneath.
  for(const [s,h] of [[19988,13.8],[20201,17.5]]){
    const f=lot(s,0);
    f(0,-70,h,5,301,3.24,wall);
    f(0,-70,h+1.66,5.7,302,.49,white);
    f(0,-70,h-1.84,5.27,302,.61,gray);
    for(const x of [-192,-148,-105,-64,-30,25,62]){
      for(const z of [-2,2])f(z,x,h*.5,1.05,1.24,h,shadow);
      for(const d of [-1,1])f.bar([0,x,5],[0,x+6*d,h-2],.74,shadow);
    }
    for(let i=-210;i<75;i+=8)f(0,i,h,5.37,.25,3.81,shadow);
    f(0,-182,h*.5,12,13,h+6,wall);
    f(0,-182,h+1,12.8,13.8,2.56,glass);
    f(0,-182,h+3.12,14,15,.75,white);
    f.bar([0,-180,h+2],[0,-235,h+11],2.9,white,'box',3.2);
    f.bar([0,-181,h+17],[0,-223,h+9],.43,gray);
    f(0,-181,h+10,1.61,1.63,17,aqua);
    pools.push([s,-182,22,16,.35]);
  }
  // At the loading apron, break up the concrete with low sheds, parked
  // trailers and rows of equipment. Lamps light their own pools at night.
  for(let s=19839;s<20780;s+=34){
    const f=lot(s,-95);
    if(Math.abs(s-19988)<22||Math.abs(s-20201)<22)continue;
    f(0,-27,6,.18,.17,12,gray,'round');
    f(0,-27,12,.46,3.1,.32,white);
    f(0,-28.3,11.91,.52,.85,.3,0xffe4ae,'light');
    pools.push([s,-67,15,17,.18]);
    if(rnd(s)>.61){
      f(0,29,5.4,26,31,11,wall);
      f(0,29,11.1,27,32,.6,aqua);
      for(let j=-1;j<=1;j++)f(j*8,13.43,5.1,6,.22,8.9,shadow);
    }else for(const i of [-1,1]){
      const a=i*6;
      f(a,0,1.12,2.6,14,.56,iron);
      f(a,-5.44,2.28,2.7,2.75,2.16,i<0?aqua:white);
      f(a,-6.84,2.63,2.44,.08,.88,glass);
      f(a,1.42,2.39,2.52,10.29,2.34,white,'round',Math.PI/2);
      for(const q of [-5,-2,4,5])for(const d of [-1,1])
        f(a+1.23*d,q,.67,.41,1.15,1.15,iron,'round',0,Math.PI/2);
    }
  }
  // Open plaza beside the station, with the fan of pale ribs on the
  // visitor pavilion framed by lower flat-roofed houses to the south.
  pad(20760,21004,122,179,.026,concrete);
  const hall=lot(20881,157);
  hall(0,0,4.1,39,30,8.3,glass,'round');
  for(let i=0;i<27;i++){
    const a=i*Math.PI*2/27,x=Math.sin(a),z=Math.cos(a);
    hall.bar([18*z,14*x,.1],[22*z,18*x,10],.86,white);
  }
  hall(0,0,10,45,37,.7,wall,'round');
  hall(0,0,10.5,43,34,.8,white,'round');
  for(let s=20697;s<21614;s+=18){
    if(s>21022||s<20780)home(s,138,1+Math.floor(rnd(s)*3),15,true);
    if(rnd(s+1)<.64)tree(s,121,-.15,7+rnd(s)*6,s);
  }
  for(const x of [-40,-80,58,100]){
    for(let s=19674;s<21590;s+=7.5){
      if(x>0&&s>20765&&s<21010||x>0&&s<20520||x===-80&&s<20370)continue;
      if(rnd(s*3+x)<.56)tree(s,x,-.32,6+6*rnd(s+x),s+x);
      shrub(s,x+2,0,3.5+3*rnd(s),1.64+1.7*rnd(s+5),s);
    }
  }
}

function hepingViews(){
  const points=[
    [382,0,4,L('南澳平交道','Nan’ao crossing','南澳踏切'),
      L('列車離開南澳，穿過田埂間的平交道，朝南澳北溪轉彎。','Beyond the crossing the tracks curve towards the north fork of the Nan’ao River.','南澳を出て田んぼの中の踏切を過ぎると、線路は南澳北渓に向かって曲がります。'),[48,26,8,-20,-10,2,42]],
    [862,-24,5,L('南澳田間','Nan’ao paddies','南澳の田園'),
      L('水圳沿著鐵路延伸。往左看，水田一路鋪到山腳。','Follow the irrigation canal on the left to the paddies below the hills.','左の水路に沿って、山のふもとまで田んぼが広がります。'),[56,-37,13,-22,21,6,43]],
    [1434,-28,5,L('南澳北溪橋','Nan’ao North River bridge','南澳北渓橋'),
      L('橋的另一頭就是新武塔隧道，兩股軌道從同一個洞口進山。','Both tracks run straight from the bridge into the same portal of Xin Wuta Tunnel.','橋を渡り終えるとすぐに、複線のまま新武塔トンネルに入ります。'),[55,48,13,-41,-34,8,35]],
    [3583,24,6,L('武塔的山谷','Wuta valley','武塔の谷'),
      L('淡綠色天橋跨過月台，遠處是武塔村和南澳南溪的河谷。','A pale green footbridge spans the platforms, with Wuta village beyond.','薄緑色の跨線橋の向こうに武塔の集落と南澳南渓の谷が見えます。'),[-38,26,20,0,4,4,44]],
    [4310,27,3,L('南澳南溪','Nan’ao South River','南澳南渓'),
      L('從武塔開出後，鐵路橫過寬闊的礫石河床。','South of Wuta the rails span a broad shingle riverbed.','武塔を出ると、白い石の広い河原を渡ります。'),[45,-47,8,-49,64,3,36]],
    [5112,0,4,L('新觀音隧道北口','Into Xin Guanyin','新観音トンネル北口'),
      L('前方的隧道長 10,307 公尺。重見天光，就是漢本海岸了。','The next 10,307 metres are underground. Daylight returns at the Hanben coast.','ここから10,307 mのトンネルです。次に日が差し込むのは漢本の海辺です。'),[-34,13,9,86,-12,7,32]],
    [15563,-13,4,L('再見天光','Back into daylight','再び陽の下へ'),
      L('車頭已經出洞，回頭看，後面的車廂還在山裡。','Watch the rear cars emerge from the mountain behind the cab.','先頭車が日の光を浴びる頃も、後ろの車両はまだ山の中です。'),[28,-12,6,-51,13,4,28]],
    [16483,38,4,L('漢本站房','Hanben station','漢本駅舎'),
      L('米色門廊後面是一整片墨綠色的牆，從車站往東就是太平洋。','Deep green tiles frame the pale entrance. The Pacific lies just east of the station.','淡い色の玄関を囲む深緑のタイル。駅の東には太平洋が広がります。'),[-11,73,9,0,41,3,43]],
    [17462,-19,4,L('漢本海岸','Hanben coast','漢本海岸'),
      L('離開貨運側線，從左窗越過防風林看太平洋。','As the sidings fall away, look left over the windbreak to the Pacific.','貨物側線を過ぎると、左の防風林の向こうに太平洋が見えます。'),[41,19,13,-23,-19,3,37]],
    [19040,-36,6,L('和平溪出海口','Heping estuary','和平渓の河口'),
      L('在和平溪上從宜蘭進入花蓮。公路高架橋旁，白色電塔從河床上伸起。','Cross from Yilan into Hualien. A white transmission tower rises beside the road viaduct.','和平渓を渡って宜蘭県から花蓮県へ。高架橋のそばに白い送電鉄塔が立っています。'),[56,62,13,-20,-37,2,35]],
    [20285,35,7,L('山與港之間','Between mill and port','工場と港の間'),
      L('右邊的水泥筒倉排成兩列，輸送廊道越過鐵軌，通向左側港區。','Covered conveyors cross the tracks from the silos on the right to the port on the left.','右のサイロから左の港へ、屋根付きのコンベヤーが線路をまたぎます。'),[91,-176,61,-128,62,4,41]],
    [20680,0,4,L('和平站場','Heping yard','和平の構内'),
      L('進站前留意正線兩側的道岔，遠處還能看到高聳的廠房。','Follow the points on either side of the main tracks as the towers recede behind the train.','本線の両側に分岐器が続き、車両の後ろには工場の塔が見えます。'),[70,-22,9,-32,40,3,38]],
    [20883,64,6,L('和平車站','Heping station','和平駅'),
      L('淡粉色的站房前，一排白色廊柱引向入口。這趟列車開到和平。','White columns lead to the entrance of the pink station building. Our ride ends at Heping.','薄桃色の駅舎の前に白い柱が並びます。今回の旅は和平までです。'),[-15,108,12,5,68,5,40]]
  ];
  return points.map(([at,x,h,title,copy,lens])=>[at,x<0?'L':x>0?'R':'F',title,copy,{at,x,h,lens}]);
}
