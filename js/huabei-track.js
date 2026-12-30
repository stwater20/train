'use strict';
// North-Link, Chongde to Hualien. Dimensions fitted to the stop marks;
// the port triangle and industrial leads are shortened scenery.
// © OpenStreetMap contributors: station fans, island tracks and port line.
// https://www.openstreetmap.org/#map=16/24.12756/121.64086
// https://www.openstreetmap.org/#map=16/24.09041/121.61095
// https://www.openstreetmap.org/#map=16/24.03253/121.60166
// https://www.openstreetmap.org/#map=16/23.99265/121.60131
function huabeiPassing(s){
  // Separate decks at Sanzhan Stream, then one broad island at Jingmei.
  const spread=(a,b,c,d)=>smooth(a,b,s)*(1-smooth(c,d,s));
  return (14-LOOP_LAT)*spread(8660,8840,10700,10855)
    +(11.2-LOOP_LAT)*spread(16590,16740,17195,17355);
}
// The branch to the harbour leaves the east side at the north signal
// station. Both legs are clear of the road at Fengcun.
function huabeiPort(s){
  return -4.48*smooth(16777,16840,s)-.00138*Math.max(0,s-19900)**2;
}
function huabeiArrival(s){
  return -4.48*(1-smooth(20370,20437,s))-.0036*Math.max(0,20422-s)**2;
}
function huabeiLeftRail(s){
  const road=(a,b,r,f,w)=>-w*smooth(a,a+r,s)*(1-smooth(b-f,b,s));
  if(s<398)return road(-443,398,134,148,11.2)+road(-308,249,57,57,4.48)+road(-251,192,57,57,4.48);
  if(s<5560)return road(4730,5560,161,151,11.2);
  if(s<10874)return road(10237,10874,73,67,4.48);
  if(s<=20216)return huabeiPort(s)+road(16843,17454,61,61,4.48)+road(16904,17393,61,61,4.48);
  if(s<20224)return 0;
  if(s<20437)return huabeiArrival(s);
  return road(21002,22148,132,166,11.2);
}
function huabeiMast(s){
  // The hall at Hualien crosses the wires between these two portals.
  if(s>21430&&s<21509)return s<21460?21454:21510;
  // Avoid hiding the permanent speed boards at the south throat of
  // Xincheng and on the curve before the paired Sanzhan decks.
  if(Math.abs(s-5600)<5||Math.abs(s-8710)<5)return s+7;
  const crossing=CROSSINGS.find(c=>Math.abs(c-s)<10);
  return crossing===undefined?s:crossing+(s<crossing?-10:10);
}

function huabeiTrack({player,other,loop,ladder,lot,rake,serviceWalk}){
  // Xincheng. Two island loops and the western cement marshalling roads.
  // https://jp-shitman.blogspot.com/2013/07/blog-post_21.html
  loop(4730,5560,-11.2,161,151,player);
  const west=loop(4460,5955,11.2,146,148,other);
  const works=loop(4614,6630,4.48,59,0,west,false,s=>
    west(s)+4.48*smooth(4614,4673,s)+11.2*smooth(5807,5955,s)
      +.000139*Math.max(0,s-5750)**2);
  ladder(works,6,1,4676,5766,49,1);
  serviceWalk(4900,5436,26.6);
  rake(4978,33.32,14,true);
  rake(5141,42.28,11,true);

  // At Jingmei the two lightly used outer roads flank the single island.
  // https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=32
  loop(10237,10874,-4.48,73,67,player,false);
  loop(10203,10871,4.48,73,67,other,false);

  // Beipu. Keep the ladders south of the village crossing. The third
  // electrified road is the port line, on the sea side of both bridges.
  // https://culture-tourism.hualien.gov.tw/review_dt.php?id=19
  const port=loop(16777,20216,-4.48,63,0,player,true,huabeiPort);
  ladder(port,2,-1,16843,17454,61);
  ladder(other,3,1,16783,17405,49);
  beipuFreight(lot);
  // Equipment cabinets between the running roads and the diverging branch.
  for(const at of [20069,20313]){
    const c=lot(at,-7.6);
    c(0,0,.21,5.22,1.66,.46,0x999d9a);
    for(let i=-1;i<=1;i++){
      const z=i*1.63;
      c(z,0,1.24,1.51,.89,1.78,0xc5cabf);
      c(z,0,2.17,1.64,.99,.12,0x676c67);
      for(const d of [-1,1]){
        c(z+d*.35,-.451,1.24,.67,.038,1.56,0xa8b1b0);
        for(let k=0;k<4;k++)c(z+d*.35,-.478,.65+k*.082,.46,.05,.038,0x565f60);
      }
    }
  }

  // The other leg of the triangle curves towards the station's east
  // throat. The opposite ends continue out of view behind the trees.
  loop(20224,20437,-4.48,0,67,player,true,huabeiArrival);

  // Hualien. Two through tracks between the first two islands. Beyond
  // the third island are the storage tracks, parallel to the west exit.
  loop(21002,22148,-11.2,132,166,player);
  const through=loop(20499,22626,4.48,53,64,other);
  const twoA=loop(20556,22558,4.48,55,56,through);
  const twoB=loop(20615,22498,11.2,126,132,twoA);
  const threeA=loop(20745,22362,4.48,52,56,twoB);
  const threeB=loop(20802,22302,11.2,130,130,threeA);
  ladder(threeB,8,1,20938,22165,48,1);
  serviceWalk(21270,21740,51.24);
  rake(21356,53.48,12,true);
  rake(21500,66.92,10,false,true);
}

// Hecheng siding. Orange two-axle yard tractor, ribbed container flats,
// and the lift straddling the transfer lane beside the outermost track.
// https://www.travel-taiwan-rail.idv.tw/scenery_htm/Northlink/052.html
function beipuFreight(lot){
  const frame=0x41484a,black=0x242a2c,steel=0x718081,cream=0xeae6d7;
  const paint=0xdb5d25,rust=0xac4221,amber=0xd58947,glass=0x28424d;
  const x=24.64,z=16994;
  function axle(f,a){
    for(const d of [-1,1]){
      f(a,d*.54,RT+.38,.79,.79,.14,black,'round',Math.PI/2);
      f(a,d*.76,RT+.38,.22,.22,.36,steel,'round',Math.PI/2);
    }
  }
  function container(f,u,b,y,c){
    f(u,b,y,12.12,2.4,2.59,c);
    for(const d of [-1,1]){
      for(let i=-14;i<=14;i++)f(u+i*.39,b+d*1.204,y,.117,.072,2.38,c);
      for(const k of [-1,1]){
        f(u+5.97*k,b+1.18*d,y,.22,.135,2.65,c);
        f(u,b+1.19*d,y+1.23*k,12.1,.088,.124,c);
        f(u+6.08*d,b+.54*k,y,.051,.055,2.38,steel);
      }
      f(u-5.35,b+d*1.25,y+.62,.54,.046,.39,cream);
    }
  }
  const car=lot(z,x);
  for(const d of [-1,1]){
    axle(car,d*1.34);
    car(0,d*1.13,1.28,5.72,.21,.4,black);
    car(2.87*d,0,1.29,.18,2.52,.56,black);
    for(let i=-2;i<=2;i++)car(2.975*d,i*.48,1.29,.047,.245,.7,paint,'box',d*.62);
    car(3.06*d,0,1.25,.24,.34,.26,frame);
    car(1.53,d*.89,2.25,2.98,.094,1.51,paint);
    for(let i=0;i<6;i++)car(1.48,d*.95,1.88+i*.142,1.08,.06,.053,rust);
    car(-1.14,d*1.196,2.95,1.22,.045,.95,glass);
    car(-1.89,d*1.196,2.95,.13,.073,1.08,rust);
    car(-2.48,d*.62,2.99,.073,.96,.83,glass);
    car(-2.51,d*.84,2.35,.11,.3,.21,cream);
    for(const a of [-2.4,-.12,2.59])car(a,d*1.19,1.91,.055,.055,.96,cream);
    car(1.23,d*1.19,2.38,2.8,.063,.063,cream);
  }
  car(0,0,1.49,5.76,2.48,.2,frame);
  car(-1.26,0,2.59,2.39,2.38,2.13,paint);
  car(-1.26,0,3.71,2.62,2.57,.18,rust);
  car(1.32,0,2.18,2.81,1.79,1.51,paint);
  car(2.74,0,2.21,.086,1.47,1.04,black);
  for(let i=-5;i<=5;i++)car(2.804,i*.123,2.21,.047,.039,1.06,rust);
  car(.64,0,3.19,.16,.16,1.11,frame,'round');
  for(let i=0;i<8;i++){
    const f=lot(z+10.1+i*13.57,x);
    f(0,0,1.46,13.26,2.6,.28,frame);
    f(0,0,1.25,13.62,1.27,.18,black);
    for(const d of [-1,1]){
      axle(f,4.77*d-.79);axle(f,4.77*d+.79);
      f(4.77*d,0,1.12,2.59,1.74,.37,black);
    }
    if(i!==4)container(f,0,0,2.9,[0xb25339,0xe3ded0,0x347374,0x64778a][i%4]);
  }
  const f=lot(16957,26.8);
  f(0,3.68,.136,128,11,.31,0x777b79);
  for(const d of [-1,1]){
    f(d*3.55,0,8.76,.42,10.28,.66,amber);
    f(0,d*4.46,8.36,7.62,.53,.64,rust);
    for(const k of [-1,1]){
      const a=3.55*d,b=4.46*k;
      f(a,b,4.45,.41,.49,8.54,amber);
      f(a,b,.75,1.53,.63,.91,frame);
      f.bar([a,b,5.24],[a-1.71*d,b,8.35],.17,rust);
      f.bar([a,b,7.41],[a,b-1.12*k,8.47],.15,rust);
      f(a-.77*d,1.69*k,7.53,.057,.063,2.41,black);
    }
    f(2.82*d,0,6.38,.33,3.78,.43,amber);
    f(0,d*1.28,6.16,7.12,.34,.33,amber);
    f(3.54*d,0,9.37,.78,4.2,.61,rust);
  }
  f(3.55,.76,10.13,1.35,1.61,1.36,amber);
  f(3.52,.76,10.27,1.41,1.68,.76,glass);
  f(3.55,.76,10.98,1.78,2.11,.19,rust);
  for(let i=0;i<21;i++)f(-3.61,4.98,1.47+i*.363,.59,.072,.058,amber);
  for(const a of [-3.89,-3.33])f(a,4.98,4.93,.063,.067,7.32,rust);
  // A road tractor parked beside the wagon road below the spreader.
  // Keep wheels, box and apron flush with one another.
  const cab=0x2d8260,truck=1.08;
  f(1.12,truck,1.18,15.45,2.23,.35,frame);
  f(7.41,truck,2.41,2.56,2.36,2.28,cab);
  f(7.43,truck,2.79,2.65,2.39,.97,glass);
  f(7.4,truck,3.55,2.71,2.46,.14,cab);
  f(8.74,truck,1.88,.13,1.65,.57,frame);
  f(8.75,truck,1.18,.29,2.38,.35,cream);
  for(const d of [-1,1]){
    f(8.78,truck+.99*d,1.53,.13,.37,.25,cream);
    f(7.2,truck+d*1.2,2.8,.15,.082,1.28,cab);
    for(const a of [-5.46,-4.19,-2.92,3.87,5.12,7.55]){
      f(a,truck+d*.99,.79,1.02,1.02,.44,black,'round',Math.PI/2);
      f(a,truck+d*1.23,.79,.53,.53,.09,steel,'round',Math.PI/2);
    }
    f(0,truck+d*1.12,1.46,12.41,.19,.19,amber);
  }
  container(f,-.16,truck,2.87,0xe1ded1);
  container(f,-15,3.2,1.63,0xbba58a);
  container(f,21,3.2,1.63,0x8b3b2e);
}
