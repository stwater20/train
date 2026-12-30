'use strict';
// Chongde – Hualien. Inland is positive on the southbound line.
// TRA photo locations and the view looking back north from the Route 9 bridge:
// https://www.railway.gov.tw/tra-tip-web/tip/file/5e32f361-ff98-4df1-aee5-be8451315963
// https://www.travel-taiwan-rail.idv.tw/scenery_htm/Northlink/054n.html
// https://www.travel-taiwan-rail.idv.tw/scenery_htm/Northlink/052.html
// Offsets at Xincheng, Sanzhan and the port triangle checked against
// © OpenStreetMap contributors. The depth of the plain is compressed.
function huabeiGround(api,gravel){
  const {S0,S1,M,T}=api;
  const coast=s=>220+113*smooth(-60,1360,s);
  const sea=fr(0).y-19;
  let from=S0;
  for(const [a,b] of [...huabeiRivers,[S1,S1]]){
    yilanStrip(api,from,a,6,(s,y)=>{
      const edge=coast(s);
      const beach=(1-smooth(1170,2200,s))*(sea-y-1);
      return [[-edge-10,beach-.4,0],[-edge+20,beach*.54,0],[-edge+49,-.11,0],
        ...[-152,-84,-38,-14,0,14,38,90,220,330].map(x=>[x,-.11,0])];
    },M.grass,.18);
    from=b;
  }
  const tide=yilanTide(T,.63);
  yilanStrip(api,S0,2520,8,(s,y)=>{
    const x=coast(s);
    return [-1250,-630,-x-32,-x-8,-x+2].map(u=>[u,sea-y,0,u+x]);
  },tide);
  for(const [a,b,l,r] of [[S0,361,-22,32],[4440,5820,-15,52],[10180,10895,-8,22],
    [16772,17460,-17,35],[20600,S1,-46,60]]){
    // Follow the opening of each fan instead of laying a rectangular
    // patch of yard ballast across the approach and its windbreak.
    yilanStrip(api,a,b,6,s=>{
      const rise=a===S0?1:smooth(a,a+Math.min(290,(b-a)*.32),s);
      const fall=b===S1?1:1-smooth(b-178,b,s);
      const scale=rise*fall;
      const west=Math.max(loopLat(s)+2.12,6.3+(r-6.3)*scale);
      const east=Math.min(huabeiLeftRail(s)-2.12,-2.12+(l+2.12)*scale);
      return [[east,-.024,0],[west,-.024,0]];
    },gravel,.4);
  }

  // Rice plots on the fan stop at the raised farm lanes. Breaks leave
  // space for factory leads, dwellings and the twelve road crossings.
  const fields=plainRice(M);
  for(const [a,b,l,r] of [[517,1170,-143,-24],[1340,2090,-179,-41],[1810,2430,34,124],
    [5970,7020,-175,-28],[6750,7090,22,136],[7240,8040,28,135],[7680,8110,-164,-34],
    [8210,8540,-142,-20],[9670,10200,-194,-39],[10895,11460,-109,-19],
    [10990,11481,27,76],[11725,12033,23,104],[12180,13535,-192,-26],
    [12750,13542,21,170],[13633,14470,31,162],[13975,14800,-108,-17],
    [14970,15380,32,153],[15584,16230,-193,-33],[15458,16320,19,103],
    [17506,18120,47,162],[17990,18366,-94,-27],[18445,18731,20,154],
    [19100,19381,31,139],[19743,20177,26,142]]){
    yilanStrip(api,a,b,5,()=>[[l,-.066,0],[r,-.066,0]],fields);
  }
}

// The foothills emerge, part at the Liwu gorge, then close up behind
// Jingmei. Keep a second skyline visible behind the lower river terraces.
function huabeiFoot(s){
  const open=(a,b,c,d)=>smooth(a,b,s)*(1-smooth(c,d,s));
  return 96+84*open(-1000,-600,170,1760)+147*open(1470,2540,3900,4710)
    +84*open(4000,4930,8520,8900)+139*open(8115,8790,9320,10000)
    -38*open(9510,10160,10680,11600)+118*smooth(10880,12980,s)
    +66*smooth(13800,17100,s)+12*Math.sin(s*.008);
}
function huabeiLandscape(api){
  const {tree,shrub}=api,S0=PMIN+34,S1=PMAX-34;
  const cut=s=>huabeiRivers.some(([a,b])=>s>=a-4&&s<=b+4);
  const opening=(s,c,w)=>smooth(0,w,Math.abs(s-c));
  const fold=s=>.17*Math.sin(.0069*s)+.105*Math.sin(.0125*s)+.046*Math.cos(.037*s)+.025*Math.sin(.078*s);
  yilanStrip(api,S0,S1,8,s=>{
    const foot=huabeiFoot(s);
    const pass=opening(s,3220,1040)*opening(s,9010,550)*opening(s,18923,455);
    const depth=(1-.69*smooth(10850,15650,s))*(.76+.71*fold(s));
    const far=(.57+.52*fold(s+430))*(1-.26*smooth(10200,16400,s));
    return [[-4,-31],[1,0],[7,4],[16,9],[32,14],[48,31],[66,40],[80,68],[87,75],
      [101,84],[119,123],[149,162],[166,172],[188,123],[225,91],[267,169],
      [306,209],[360,264],[414,306],[490,244],[530,-22]].map(([w,h],i)=>{
        const phase=s+.61*w,crest=i>13;
        const height=crest?far*(.26+.74*opening(s,3190,565))*(1-.34*smooth(11800,17400,s)):
          depth*(.058+.942*pass);
        const ripple=1+.061*Math.cos(phase*.033)+.038*Math.sin(.071*s-.054*w)+.012*Math.cos(phase*.155);
        return [foot+w+(h>0?(1-ripple)*Math.min(96,h):0),h>0?h*height*ripple:h,0];
      });
  },api.cliff);
  // Close the ends of the river beds beyond the orthophoto-inspired
  // gravel bars. These terraces lie in the local bridge frame.
  for(const d of [-1,1])yilanStrip(api,2200,S1,11,s=>{
    const h=d===1?19:3+6*fold(s);
    return [[305,-34],[325,-9],[340,2],[368,h*(1+fold(s))],[412,h*.5],[495,-14]].map(([x,y])=>[x*d,y,0]);
  },api.cliff);

  function grove(s,x,h,k){
    tree(s,x,-.25,h,k);
    if(rnd(k+3)<.72)shrub(s+1,x-Math.sign(x)*2,-.14,h*.6,h*.41,k+63);
  }
  // Levee trees soften the lip of each fan when it is seen end-on
  // from the cab. Leave a clear strip beside both roads and the wires.
  for(const [a,b] of huabeiRivers.slice(0,3)){
    for(const s of [a-12,b+13])for(let x=-317;x<287;x+=7.9){
      if(Math.abs(x)<25||x>huabeiFoot(s)-6||rnd(s+x)<.14)continue;
      if((b<4000&&x>72)||(b<10000&&x<-66&&x>-181)||(a>18000&&x>129))continue;
      grove(s+rnd(x)*4,x,5+9*rnd(x+s*3),s+x);
    }
  }
  for(let s=-412;s<22190;s+=9.43){
    const foot=huabeiFoot(s),k=3*s;
    if(cut(s))continue;
    grove(s,foot-5,8+rnd(k)*11,k);
    if(s<15000&&rnd(k+8)>.24)tree(s+4,foot+7,2.6,8+rnd(k+5)*13,k+1);
    if(s<16600&&rnd(k+44)<.7)grove(s,-190-19*rnd(k+5),9+rnd(k+7)*8,k+98);
  }
  for(const [a,b,x,h] of [[369,1452,-103,8],[680,1690,-147,10],[1509,2180,148,10],
    [2227,2590,-91,8],[3819,4622,-127,13],[3827,4595,69,14],[4082,4601,-39,10],
    [4877,5670,79,9],[5790,6116,69,12],[6020,6710,-62,11],[6480,6730,-147,9],
    [6766,7039,-26,8],[7160,7370,55,7],[7710,8130,79,10],[8351,8567,-17,8],
    [9622,10240,-103,10],[12300,13045,-150,10],[12903,14107,133,11],[13780,14620,-135,10],
    [16311,16732,71,12],[16920,17650,58,10],[17481,18179,86,9],[17700,18750,-128,10],
    [18321,18728,108,11],[19136,19402,-167,10],[19137,19439,148,13],
    [19715,19902,29,8],[20042,20439,154,11],[20511,21275,121,14],
    [20511,21112,-94,12],[21276,22223,-186,14],[21863,22415,132,16],
    [-370,103,-74,10],[365,1240,40,12],[480,870,-18,7],
    [1240,1690,-65,9],[2130,2590,-32,9],[2250,2600,39,8],[3810,4420,-22,12],
    [3830,4550,27,13],[3860,4340,52,11],[4580,4860,-48,9],[5450,5750,-67,11],
    [5790,6230,-25,9],[7200,7540,-25,9],[7860,8110,19,7],[8170,8530,47,12],
    [8660,8850,-30,7],[9470,9950,37,11],[10230,10633,32,12],[10366,10434,-43,10],
    [10705,10860,-26,10],[12150,12606,32,7],[13331,13538,-50,9],[13671,13948,-33,9],
    [14531,14840,28,9],[15560,15800,-63,8],[16240,16498,-49,11],[17255,17531,43,10],
    [17940,18150,-23,9],[18621,18728,-35,10],[19080,19400,-32,11],
    [19728,19917,-30,10],[20108,20336,-159,18],[20011,20421,-174,21],
    [20200,20249,-94,18],[20480,20867,-71,10],[21110,21295,89,12],[21770,22070,-64,11]]){
    for(let s=a;s<b;s+=5.7)if(rnd(s+68)<.87)grove(s,x+5*rnd(s),h*(.63+.53*rnd(s+7)),s+31);
  }
  // Long grass at the base of the line, with sight lines through
  // the windbreaks. Leave the islands, crossing gates and yards clear.
  for(let s=410;s<20600;s+=7.8){
    if(cut(s)||CROSSINGS.some(c=>Math.abs(c-s)<14)||s>4460&&s<6700||s>10070&&s<10904||
      s>16400&&s<17474||s>19870||s>19368&&s<19772||Math.abs(s-9300)<100)continue;
    const d=rnd(s)<.5?-1:1;
    const t=d<0?(s>=17474?-4.48:0):loopLat(s);
    shrub(s,t+d*(5.8+6*rnd(s-2)),-.15,1.8+4*rnd(s+4),.7+1.9*rnd(s+1),s);
  }
}

// A dual carriageway north of Xincheng and a much narrower local road at
// the south abutment of Sanzhan. Both climb clear of the contact wires.
function huabeiOverpass(lot,s,w,skew,dual){
  const f=lot(s,0),stone=0xb3b0a7,edge=0xe4dfce,steel=0x697475;
  const deck=x=>11.4-Math.max(0,Math.abs(x)-50)*.061;
  const p=(x,z=0,h=0)=>[skew*x+z,x,deck(x)+h];
  const span=(l,r,z,h,width,depth,c)=>f.bar(p(l,z,h),p(r,z,h),width,c,'box',depth);
  for(const x of [-180,-148,-116,-84,-52,-20,23,55,87,119,151,183]){
    f(skew*x,x,(deck(x)-2)/2,dual?6:3,2.3,deck(x)-1.45,stone);
    f(skew*x,x,deck(x)-1.68,w*1.62,2.87,.96,stone,'box',0,0,Math.atan(skew));
  }
  for(let l=-234;l<234;l+=12){
    const r=l+12;
    span(l,r,0,-.77,1.04,2*w,steel);
    span(l,r,0,-.14,.32,2*w,0x595d5b);
    for(const d of [-1,1]){
      span(l,r,w*d,.07,.92,.46,edge);
      span(l,r,w*d,.94,.116,.127,steel);
      for(const x of [l,l+4,l+8])f(...p(x,w*d,.7),.12,.12,.59,steel);
      span(l,r,(w-.66)*d,.043,.04,.15,edge);
      if(dual)span(l,l+6,w*d*.48,.043,.04,.17,edge);
    }
    span(l,r,0,dual?.22:.04,dual?.52:.035,dual?.56:.14,dual?stone:0xe4b962);
  }
  for(let x=-178;x<195;x+=34){
    const d=dual?0:w;
    f(...p(x,d,3.83),.14,.14,7.52,steel,'round');
    for(const sign of dual?[-1,1]:[-1]){
      f.bar(p(x,d,6.68),p(x,d+sign*2.23,7.63),.12,steel);
      f(...p(x,d+sign*2.25,7.6),1.05,.42,.19,0xffedc4,'arch');
    }
  }
}

function huabeiTowns(api,{lot,pad,road,home,works,concrete}){
  const {tree,shrub,T}=api;
  const ditch=new T.MeshLambertMaterial({color:0x526e6b,side:T.DoubleSide});
  huabeiOverpass(lot,4652,11.6,-.1,true);
  huabeiOverpass(lot,9322,4.72,-.22,false);

  // Cement works in the foothills. The plant's stepped roofs and ducts
  // sit beyond the marshalling fan. The diagonal lead enters the loader.
  works(6200,114,1.49);
  works(6415,135,1.18);
  const mill=lot(6604,122);
  // Leave a portal for the lead. Close the far end with a loading bay.
  mill(23,0,5.54,1.4,22,11.3,0x687679);
  mill(0,0,10.9,46,22,2.44,0x8e999b);
  for(let j=0;j<5;j++)tree(6642+j*3,121+j*4,-.25,12+2*rnd(j),j+55);
  for(const d of [-1,1]){
    mill(0,d*11,5.5,46,1,11,0x9daaa8);
    mill(0,d*6,12.8,48,12.64,.44,0x576c75,'box',-d*.16);
    for(let i=-20;i<=20;i+=5)mill(i,d*11.3,6,.37,.51,12.8,0xc2bcb1);
  }
  mill(0,0,13.95,48,.74,.32,0x6d827e);
  for(const a of [-39,-55]){
    mill(a,29,15,13.5,13.5,31,0xcac4b7,'round');
    mill(a,29,31.2,14,14,.83,0x697c84,'round');
    mill(a,29,33.1,8,7,3.8,0x909995);
  }
  mill.bar([-40,29,30],[-7,2,13],2.6,0x778987,'box',2.5);
  for(const s of [6058,6382]){
    const f=lot(s,150);
    f(0,0,28,6.6,6.6,56.64,0xa8a8a0,'taper');
    for(let i=0;i<4;i++)f(0,0,55-2.7*i,4.3+i*.12,4.3+i*.12,1.4,0x9f4535,'round');
    f(0,0,56.5,.44,.44,.71,0xe25327,'light');
  }

  // Farm and village streets connect to the actual crossing approaches.
  const lanes=[[40,1250,-52,5],[1540,2510,-32,4],[3830,4480,-66,4],
    [4830,5720,-86,5.7],[6680,8760,-54,4],[9630,11447,-55,5],
    [11493,13790,-61,4.4],[13930,15491,24,3.2],[15120,16550,-62,4.6],
    [16600,17823,-73,5.3],[17620,18650,37,4.1],[19090,19355,-60,4],
    [19770,20655,67,4],[20451,21150,-59,5],[21061,22217,-123,7],[21110,22088,165,5]];
  for(const row of lanes)road(...row);
  // Narrow field lanes continue past each gate. Along the long straight
  // to Beipu they share the drainage line with the surrounding paddies.
  for(const [a,b,x] of [[7000,8680,46],[11454,13850,46],[13900,14980,-46],[15120,16533,46],
    [16655,16790,46],[17900,18554,-46],[20437,20616,-46]]){
    pad(a,b,x-1.8,x+1.8,.017,concrete);
  }
  for(const c of CROSSINGS){
    for(const d of [-1,1]){
      const street=lanes.find(([a,b,x])=>a<c&&b>c&&d*x>0);
      const w=street?Math.abs(street[2])-street[3]:46;
      const start=22;
      if(start<w){
        const f=lot(c,0);
        f(0,d*(w+start)/2,-.045,8,w-start,.21,0x626460);
        f(0,d*(w+start)/2,.074,.22,w-start,.02,0xe4c980);
        for(const sign of [-1,1])f(sign*3.63,d*(w+start)/2,.074,.12,w-start,.02,0xefeee2);
      }
    }
  }

  function row(a,b,x,step,low,high,roof=false){
    for(let s=a;s<b;s+=step){
      if(CROSSINGS.some(c=>Math.abs(c-s)<step*.66))continue;
      const k=2*s+x;
      if(rnd(k)<.13){
        tree(s,x,-.2,7+7*rnd(k+1),k);continue;
      }
      home(s,x+2.4*rnd(s),low+Math.floor((high-low+1)*rnd(k+4)),Math.min(19,step-2.7),roof&&rnd(k+6)<.7);
    }
  }
  // Tile roofs, low shops and farmhouses. Keep small breaks between
  // villages for a clear cross-valley view, especially south of Jingmei.
  for(const [a,b,x] of [[-225,90,-94],[161,464,-33],[722,974,74],[1260,1540,-69],
    [1845,2066,-59],[2149,2378,-91],[4320,4480,-86],[4786,5035,-65],[5356,5680,-105],
    [5802,6104,-133],[6785,7022,-77],[7116,7451,-37],[8207,8550,69],[9731,10016,-71],
    [10920,11372,-76],[11570,11832,-38],[11970,12155,-82],[12322,12524,48],
    [13251,13411,-83],[13704,13893,-55],[14442,14611,-74],[14963,15244,59],
    [15490,15821,-82],[16335,16500,54],[17537,17851,54],[18240,18516,-77],
    [18451,18694,58],[19116,19331,63],[19714,20004,88],[20132,20405,123]]){
    row(a,b,x,19,1,3,true);
  }
  // Irrigation ditches, lines of concrete utility poles, hoop houses.
  for(const [a,b,x] of [[538,1100,-22],[7252,8100,25],[9715,10170,-35],[10912,11468,-17],
    [12144,13537,-23],[13612,14433,29],[13983,14750,-15],[15515,16227,17],[17970,18362,-24]]){
    pad(a,b,x-1.22,x+1.22,-.042,concrete);
    pad(a,b,x-.94,x+.94,-.022,ditch);
    for(let s=a+3;s<b-37;s+=36){
      const f=lot(s,x+Math.sign(x)*2);
      f(0,0,3.8,.24,.24,8,0x9f9d91,'taper');
      f(0,0,7.33,.12,2,.13,0x5e594d);
      for(const v of [-.81,.81]){
        f(0,v,7.53,.13,.13,.33,0x394849);
        f.bar([0,v,7.61],[18,v,7.08],.037,0x384046);
        f.bar([18,v,7.08],[36,v,7.61],.037,0x384046);
      }
      if(rnd(s)>.64)tree(s,x+Math.sign(x)*6,-.1,5+4*rnd(s),s);
    }
  }
  for(const [s,x] of [[1928,79],[7360,91],[11885,51],[13110,-135],[14348,88],[15996,-103]]){
    const f=lot(s,x);
    for(let i=-1;i<=1;i++){
      const z=i*9.2;
      f(0,z,1.06,49,8,2.34,0x9faea7);
      for(const d of [-1,1]){
        f(0,z+d*2.1,2.8,50,4.43,.12,0xd3d7cf,'box',-d*.31);
        for(let j=-24;j<=24;j+=4)f(j,z+d*2.1,2.9,.074,4.44,.094,0x939e9d,'box',-d*.31);
      }
    }
  }

  // Beipu backs on to a dense row of low buildings. The approach into
  // Hualien changes from workshops to hotels beyond the station square.
  for(const [a,b,x] of [[16408,16733,-43],[16658,17456,-92],[17189,17623,-45],[17668,17940,-97],
    [17974,18218,-143],[19080,19471,-114],[20456,20777,-78],[20724,21117,-39],
    [20520,20789,56],[20838,21137,107],[21148,21335,-90],[21640,21850,-89],[21900,22230,99]]){
    row(a,b,x,16,2,4);
  }
  for(const [a,b,x] of [[20414,21192,142],[20552,21289,-126],[21194,22066,-151],
    [21191,21972,189],[21620,22032,-192],[21248,21845,-244]]){
    row(a,b,x,24,4,10);
  }
  // Recessed loading bays at the back of the Beipu freight road,
  // warehouses off the port junction and workshops north of Hualien.
  for(const [s,x,n] of [[16402,105,2],[16874,88,3],[17492,144,2],[17929,-122,2],
    [18261,-127,3],[19211,-148,2],[19940,-85,2],[20638,97,4],[20874,91,2]]){
    const f=lot(s,x);
    for(let j=0;j<n;j++){
      const z=(j-n*.5)*24;
      f(z,0,3.98,23.75,18,8.32,0xb4b4a5);
      f(z,-9.08,3.26,16,.23,6.74,0x596467);
      f(z,-10.67,6.6,19,4.3,.22,0x748791,'box',.11);
      for(const d of [-1,1]){
        f(z,d*4.84,9.18,24.04,10.09,.34,0x627b89,'box',-d*.21);
        f(z+d*9.5,-9.1,3.8,.55,.5,8.2,0xd7cbb8);
      }
    }
  }
  for(let s=20530;s<21780;s+=12){
    if(s<21260||s>21630){
      tree(s,-27-rnd(s)*6,-.1,8+5*rnd(s),s);
      shrub(s,-23,0,4,3,s+6);
    }
    if(s<21262)tree(s,75+rnd(s+16)*9,-.13,7+6*rnd(s+4),s+21);
  }
}
function huabeiViews(){
  const points=[
    [290,36,6,L('崇德出發','Leaving Chongde','崇徳を出発'),
      L('出了崇德，右側山壁逐漸後退。接下來一路到花蓮，列車都在露天行駛。','The mountain pulls away on the right. The line stays out in the open all the way to Hualien.','崇徳を出ると右手の山肌が遠ざかります。ここから花蓮までトンネルはありません。'),[47,-18,9,-50,25,7,32]],
    [3178,118,9,L('立霧溪與太魯閣大橋','Liwu River and Taroko Bridge','立霧渓と太魯閣大橋'),
      L('往右看。立霧溪在山口攤開一片淺色礫灘，青色拱橋從河床上方斜跨過去。','Look right across the gravel bars. The pale blue arches of Taroko Bridge cross the Liwu at an angle.','右の窓に立霧渓の白い河原が広がります。斜めに渡る水色のアーチが太魯閣大橋です。'),[39,-38,10,-18,33,8,31]],
    [4549,13,3,L('新城站北口','North of Xincheng','新城駅の北側'),
      L('右邊多出一股道，往新城的水泥貨場延伸。過了公路橋就能看見月台。','An extra track branches off to the right for the cement yard. The platforms are just beyond the road bridge.','右側にセメント貨車の入換線が現れます。道路橋をくぐると新城のホームです。'),[86,-43,14,-102,38,12,22]],
    [5194,-36,7,L('新城（太魯閣）站','Xincheng (Taroko) Station','新城（太魯閣）駅'),
      L('從站前看，深色入口旁是一排白色摺板。兩種屋頂在大廳上方接在一起。','From the forecourt, follow the white folds of the roof to the dark station entrance.','駅前から見ると、黒い入口の横に白い折り板の屋根が連なっています。'),[25,-84,7,-6,-26,6.5,42]],
    [6471,92,15,L('山腳的水泥支線','Cement works siding','山裾のセメント専用線'),
      L('新城出站後，右側的貨運支線彎向山腳。圓筒倉旁有斜斜的輸送廊道。','A freight siding curves right towards the hills. Look for the sloping conveyor beside the cylindrical silos.','新城を出た貨物線は右の山裾へ。円筒形のサイロに斜めのコンベヤーがつながります。'),[46,-24,9,-33,41,10,40]],
    [9093,14,2,L('三棧溪的兩座鐵橋','Twin crossings at Sanzhan','三棧渓の二つの鉄道橋'),
      L('對向軌道在北岸拉開距離。往右下方看，溪水從兩座橋之間露出來。','The northbound track swings away on the approach. Look down to the right for water between the two decks.','北岸で反対側の線路が離れます。右下には二つの橋の間から水面が見えます。'),[60,-32,10,-48,21,5,37]],
    [10546,6,3,L('景美島式月台','Jingmei island platform','景美駅の島式ホーム'),
      L('兩股正線之間夾著一座月台。留意雨棚邊的站名，從右往左讀。','An island platform sits between the running tracks. Read the characters on the canopy from right to left.','上下線に挟まれた島式ホーム。上屋の駅名は右から左へ読みます。'),[21,4,3.1,-21,6.2,3.4,32]],
    [13101,63,4,L('景美以南的水田','Paddies south of Jingmei','景美の南の水田'),
      L('這一段幾乎筆直。陽光從雲隙照下來，田埂之間有一格一格的藍天。','On this long straight, look for patches of blue sky reflected between the raised banks of the paddies.','長い直線を走ります。あぜ道で区切られた水田の一枚一枚に空が映ります。'),[54,-43,10,-74,48,6,26]],
    [16965,28,6,L('北埔貨場','Beipu freight yard','北埔の貨物ヤード'),
      L('在右側的貨車上方找一座橘色門式起重機。吊架底下有貨櫃車等著裝卸。','Spot the orange gantry on the right. A truck waits beneath it beside the freight wagons.','右手の貨車の上にオレンジ色の門型クレーン。下には荷役を待つトラックがいます。'),[-43,52,14,15,14,3,40]],
    [18392,-13,2,L('佳林村平交道','Jialin Village crossing','佳林村踏切'),
      L('平交道橫過三股軌道，左邊還有一條通往花蓮港的貨運線。','The road crosses three tracks here. The line on the left carries freight to Hualien Port.','道路が三本の線路を横切ります。左の線路は花蓮港へ続く貨物線です。'),[33,-21,7,-18,1.5,3,40]],
    [18963,-11,1,L('美崙溪三線橋','Three tracks over the Meilun','美崙渓を渡る三線'),
      L('過了平交道，三條線並排跨過美崙溪。從左窗能看見港線的橋面。','All three tracks cross the Meilun together. The harbour line runs just outside the left window.','踏切の先で三線が並んで美崙渓を渡ります。左の車窓には港へ向かう線路が見えます。'),[80,-45,15,-45,36,4,34]],
    [19920,-21,3,L('往花蓮港的岔路','Junction for Hualien Port','花蓮港への分岐'),
      L('留意左邊的鋼軌。港線往海側彎去，我們沿著正線進花蓮。','Watch the rails on the left peel away towards the coast. Our train stays on the main line into Hualien.','左の線路が海の方へ曲がります。列車は本線を進んで花蓮駅へ。'),[1,0,3,42,-4,2.7,47]],
    [21482,-39,10,L('花蓮站的木傘','Hualien’s timber canopies','花蓮駅の木の傘'),
      L('從東站前抬頭看，木梁在柱頂向外展開。穿過傘下的通廊，就能走到月台上方。','Look up from the east plaza. Timber ribs fan out above the columns at the entrance to the concourse.','東口の広場から見上げると、柱の先で木の梁が傘のように開いています。'),[27,-92,5,1,-37,9,39]]
  ];
  return points.map(([at,x,h,title,copy,lens])=>[at,x<0?'L':'R',title,copy,{at,x,h,lens}]);
}
