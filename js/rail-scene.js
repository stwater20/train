/* 出發大廳的路線動畫。圖層座標沿用各張海報的原始畫布，手機、桌面共用同一個裁切。 */
'use strict';

// 主圖和天氣選單的縮圖共用畫稿。繪製不推進時間，以便暫停和靜態預覽。
function railArtwork(image,key){
  const w=image.naturalWidth,h=image.naturalHeight;
  let ctx;
  const {sin,cos,PI}=Math, tau=2*PI;
  const rand=i=>{const x=sin(i*83.183+43)*18497.1;return x-Math.floor(x);};
  const cycle=(x,n)=>x-n*Math.floor(x/n);
  const fade=x=>Math.min(1,Math.max(0,x));
  const ease=x=>1-(1-fade(x))**3;
  const city=key==='yamanote'||key==='chuo';
  const vector=city||key==='shinkansen'||key==='haneda';
  // panes 每列是車窗帶左右端的 x、上緣 y、下緣 y、立柱傾斜量及各扇玻璃的左右界。
  // 車身、玻璃與燈具共用軌道消失點。電桿與花叢不隨車身位移。
  const masks={
    enoden:{
      rail:[1140,222,.054],
      moon:[439,62], lamps:[[542,280,13],[705,278,13]],
      panes:[
        [812,978,127,185,220,238,0,[812,827,832,848,857,866,873,882,894,907,912,925,930,941,949,953,957,960,965,972,974,978]],
        [992,1137,190,218,239,239,0,[992,998,1001,1010,1015,1019,1026,1030,1033,1039,1042,1045,1048,1054,1064,1069,1072,1075,1078,1082,1086,1090,1097,1103,1111,1116,1121,1126,1131,1136]]
      ],
      body:'M509 310L519 97Q522 67 575 58L574 43H619L621 27H695L701 38H760L790 50L811 61L859 72L911 106L1080 179L1142 202V246L1100 274L850 374L789 402H581L553 384L552 336L509 332Z',
      glass:'M521 121L562 115L557 214L516 216Z M578 114L662 106L659 209L573 213Z M682 107L757 104V209L681 210Z',
      front:'M890 414L928 375L976 361L1000 327L1020 318L1045 309L1057 283L1086 268L1175 233V414Z',
      sky:[0,505,122]
    },
    hualien:{
      rail:[2120,417,.063],
      moon:[964,105], lamps:[[1291,203,9],[1309,201,13],[1461,197,9],[1476,195,13]],
      panes:[
        [1645,1909,290,380,379,414,1,[1645,1652,1662,1669,1700,1726,1735,1757,1777,1782,1788,1793,1810,1825,1832,1845,1858,1862,1866,1869,1880,1889,1894,1903]],
        [1920,2060,384,413,414,428,0,[1922,1928,1937,1943,1947,1953,1958,1962,1968,1974,1980,1986,1999,2004,2008,2013,2022,2026,2030,2034,2040,2045,2053,2057]]
      ],
      body:'M1180 345L1196 225Q1205 172 1284 163L1286 150L1312 151L1312 142L1382 139L1407 148L1437 138L1503 137L1507 146L1534 146L1617 185L1648 214L1790 265L1900 316L1945 332L2042 374L2058 383L2068 469L1802 566L1610 616L1245 615Q1183 579 1180 416Z',
      glass:'M1224 244Q1226 230 1245 231L1518 224Q1526 224 1523 240L1495 330Q1494 337 1479 338L1234 343Q1217 344 1221 322Z',
      front:'M2057 295H2131V490L2057 522Z',
      sky:[430,1195,236]
    },
    alishan:{
      rail:[1180,257,.046],
      lamps:[[550,224,13],[708,222,13],[656,46,4]],
      panes:[
        [933,1015,190,211,236,244,0,[933,938,947,960,966,977,983,992,997,1005,1010,1015]],
        [1039,1182,217,239,248,253,0,[1039,1043,1048,1054,1058,1064,1068,1074,1078,1083,1087,1091,1109,1114,1118,1122,1126,1130,1134,1138,1142,1146,1150,1153,1164,1168,1172,1176]]
      ],
      body:'M498 302L500 263L496 253L504 161L511 155H528L535 130L557 129L550 81Q553 54 644 48L652 35L668 43L682 43V26L693 26V44Q761 41 802 78L825 92L827 131L887 153Q915 155 921 175L954 175L1160 219L1183 225V262L1110 298L754 391L505 376Z',
      glass:'M574 87L644 77L647 128H572Z M677 76L749 76L751 125L679 129Z',
      sky:[0,361,144]
    },
    tamsui:{
      rail:[1250,203,.047],
      moon:[409,43], lamps:[[513,243,10],[699,243,10]],
      panes:[
        [837,976,118,161,191,201,5,[837,844,854,860,879,905,914,932,942,947,951,956,964,975]],
        [989,1238,164,192,202,204,2,[989,993,1000,1005,1011,1019,1023,1027,1033,1037,1044,1048,1055,1061,1066,1070,1076,1080,1085,1090,1098,1102,1106,1111,1124,1129,1133,1138,1147,1151,1159,1163,1172,1177,1183,1187,1194,1198,1205,1210,1217,1221,1228,1232]]
      ],
      body:'M465 218Q467 120 505 51Q519 18 605 16Q707 8 761 24L816 41L864 88L968 122L1078 156L1254 174V223L805 364L780 380L609 384L600 394L569 393L563 379L505 378L486 319L465 316Z',
      glass:'M488 167L507 77L531 74L518 172Z M527 172L540 74L687 73L676 179L543 177Z M689 178L699 73L738 72L736 169Z',
      sky:[0,477,112]
    },
    airport:{
      rail:[1245,222,.05],
      moon:[402,72], lamps:[[482,235,5],[501,242,10],[682,242,10],[704,235,6]],
      panes:[
        [818,980,111,165,189,208,3,[818,825,837,843,861,888,896,917,924,939,947,951,955,959,966,977]],
        [998,1238,170,215,209,228,1,[998,1004,1010,1014,1018,1021,1025,1033,1039,1044,1049,1055,1061,1066,1071,1076,1087,1091,1096,1100,1104,1109,1112,1116,1120,1124,1131,1136,1142,1146,1155,1160,1167,1170,1180,1184,1191,1195,1203,1207,1214,1218,1226,1230]]
      ],
      body:'M459 212Q466 135 494 66Q508 24 586 17Q706 4 747 26L841 65L856 94L914 117L1103 175L1254 211V247L752 376L580 386L515 382L489 359L469 356Z',
      glass:'M478 172L496 81L534 74L511 182Z M521 182L546 74L677 69L655 179Z M666 180L686 71L733 74L716 172Z'
    },
    keiyo:{
      rail:[1210,217,.044],
      moon:[416,69], lamps:[[536,62,7],[555,61,7],[708,54,8]],
      panes:[
        [830,1048,114,183,206,216,0,[831,837,842,848,871,882,884,895,912,916,920,924,936,950,961,964,967,970,975,984,994,997,1001,1004,1010,1016,1022,1029,1034,1038,1042,1046]],
        [1060,1210,187,207,217,220,0,[1067,1070,1076,1080,1086,1090,1096,1100,1105,1109,1114,1118,1124,1128,1131,1134,1148,1151,1156,1159,1164,1168,1173,1176,1180,1183,1187,1190,1196,1199]]
      ],
      body:'M477 226L485 65Q487 32 581 31L664 24L748 33L813 52L822 68L950 122L1063 165L1216 205V236L1041 283L743 389L523 393L494 382L493 316L483 265Z',
      glass:'M494 94L732 89L719 178L497 175Z',
      front:'M1049 120H1063L1069 315H1054Z M1134 130H1143L1147 263H1137Z',
      sky:[0,474,105]
    },
    keikyu:{
      rail:[1170,254,.044],
      moon:[395,63], lamps:[[524,69,13],[706,63,13],[496,268,6],[696,267,6]],
      panes:[
        [794,975,117,180,207,231,0,[794,801,812,816,822,826,848,861,865,881,885,898,910,914,919,923,938,947,950,961,970,974]],
        [986,1167,185,231,234,248,0,[986,990,998,1005,1007,1012,1018,1022,1031,1037,1039,1043,1056,1060,1062,1065,1080,1085,1094,1098,1100,1103,1110,1114,1121,1125,1130,1134,1140,1144,1150,1154,1160,1163]]
      ],
      body:'M457 306L465 111Q468 45 497 41Q555 20 614 24L693 21L732 29L778 51L846 68L871 99L914 125L1103 211L1167 232V268L814 374L744 388H509L472 368L466 311Z',
      glass:'M478 94L542 89L537 187L478 190Z M556 89L731 82L727 185L555 192Z',
      front:'M1142 184H1192V285H1142Z',
      sky:[194,453,71]
    }
  };
  const line=masks[key];
  if(!line&&!vector) return null;
  let sky,scenery,flowers,weather,trees,cars,nightCity,nightCars;
  const cache=new Map();
  function path(d){
    if(!cache.has(d)) cache.set(d,new Path2D(d));
    return cache.get(d);
  }
  function outside(d){
    const shape=new Path2D(path(d));
    shape.rect(-w,-h,3*w,3*h);
    return shape;
  }
  const outsideTrain=line&&outside(line.body),behindPoles=line?.front&&outside(line.front);
  function paint(d,color){ctx.fillStyle=color;ctx.fill(path(d));}
  function layer(width,height,draw){
    const el=document.createElement('canvas');
    el.width=width;el.height=height;
    draw(el.getContext('2d'));
    return el;
  }
  function wash(c,x,y,r,ink){
    const fill=c.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,ink);fill.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=fill;c.fillRect(x-r,y-r,r*2,r*2);
  }
  // 車體、前景和天空共用環境光。真正的光源（車燈、室內燈、街燈）在這一層之後繪製。
  const light={
    night: ['#212657','#4d68a4','#273b62','#0b1333a6','#67395b4d','#00183361',1],
    dusk:  ['#855b9b','#ffab64','#83486e','#4b225936','#ff652f66','#35183554',.58],
    golden:['#96a9d2','#ffdb85','#d78755','#51437413','#ff9f383f','#6b25241f',.14],
    first: ['#3d4676','#e9a09e','#494372','#1a1d5d88','#f97c774d','#192d5366',.8],
    dawn:  ['#45477e','#fda065','#434968','#2d1d6266','#ff914b40','#261c434d',.8],
    mist:  ['#abbfc4','#cedcd8','#8ca2a4','#a4b6c670','#dae6e77a','#73a4ae50',.3],
    rain:  ['#758fa1','#acc5d5','#567391','#3d627e63','#aec8cd4d','#0f354b40',.44]
  };
  function atmosphere(){
    const colors=light[weather];
    if(!colors) return;
    ctx.save();
    if(weather==='rain'||weather==='mist'){
      ctx.globalCompositeOperation='saturation';
      ctx.fillStyle='#808080a6';ctx.fillRect(0,0,w,h);
    }
    for(const i of [0,3]){
      ctx.globalCompositeOperation=i?'screen':'multiply';
      const g=ctx.createLinearGradient(0,0,0,h);
      g.addColorStop(0,colors[i]);g.addColorStop(.47,colors[i+1]);g.addColorStop(1,colors[i+2]);
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }
    const [x,y]=line.moon||[58,126];
    const scale=h/414;
    if(weather==='night'){
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      wash(ctx,0,0,98,'#92bff58a');wash(ctx,0,0,34,'#fbdb9b72');
      ctx.fillStyle='#fff6d8';ctx.beginPath();ctx.arc(0,0,15,0,tau);ctx.fill();
      ctx.restore();
      for(let i=0;i<42;i++){
        ctx.fillStyle=i%4?'#d5ecff80':'#ffefd7';
        ctx.fillRect(x+scale*(rand(i)*218-180),rand(i+31)*y*1.4,scale,scale);
      }
    }else if(['golden','dusk','first','dawn'].includes(weather)){
      wash(ctx,x-30*scale,(key==='alishan'?127:148)*scale,178*scale,weather==='golden'?'#ffcf75a6':'#ff915287');
    }
    ctx.restore();
  }

  function lamp(x,y,r){
    const halo=ctx.createRadialGradient(x,y,0,x,y,5*r);
    halo.addColorStop(0,'#fff');halo.addColorStop(.14,'#fffee3');
    halo.addColorStop(.21,'#ffc96ea6');halo.addColorStop(.44,'#ff982f52');
    halo.addColorStop(1,'#ff992400');
    ctx.fillStyle=halo;ctx.fillRect(x-5*r,y-5*r,10*r,10*r);
  }
  function droplets(t,x,y,width,height){
    for(let i=0;i<128;i++){
      const p=cycle(t/(2.5+rand(i)*6)+rand(i+31),1);
      const tail=i%5===0;
      const r=(.65+rand(i+63)*1.4)*width/245;
      const dx=x+rand(i+97)*width+sin(6*p+i)*r;
      const dy=y+height*(tail?p:rand(i+51)+.07*p*p);
      ctx.globalAlpha=fade(p*8)*fade((1-p)*8);
      if(tail){
        ctx.fillStyle='#c9e8f447';ctx.fillRect(dx-r*.35,dy-11*r,r*.7,r*11);
      }
      ctx.fillStyle='#122531a8';ctx.beginPath();ctx.ellipse(dx,dy,r,r*1.2,0,0,tau);ctx.fill();
      ctx.fillStyle='#f0fcffcf';ctx.fillRect(dx-r*.6,dy,r*1.2,r*.6);
    }
  }

  // 把斜向的側窗投影成一條水平帶。日間的倒影和夜間的燈管都限制在窗框以內。
  const windowRows=line?.panes.map(([left,right,top,end,bottom,low,lean,edges])=>{
    const slope=(end-top)/(right-left),skew=lean/(bottom-top);
    const panes=new Path2D();
    for(let i=0;i<edges.length;i+=2){
      const x=edges[i]-left, width=edges[i+1]-edges[i];
      const height=bottom-top+(low-end-bottom+top)*(x+width/2)/(right-left);
      panes.rect(x,0,width,height);
    }
    return {left,top,width:right-left,height:bottom-top,slope,skew,panes};
  });
  function windows(t,strength){
    for(const {left,top,width,height,slope,skew,panes} of windowRows){
      ctx.save();ctx.transform(1,slope,skew,1,left,top);
      ctx.clip(panes);
      if(strength){
        const cabin=ctx.createLinearGradient(0,0,0,height);
        cabin.addColorStop(0,'#a94f21');cabin.addColorStop(.2,'#ffca71');
        cabin.addColorStop(.64,'#f08c36a0');cabin.addColorStop(1,'#48202b51');
        ctx.globalAlpha=strength;ctx.fillStyle=cabin;ctx.fillRect(0,0,width,height);
        ctx.fillStyle='#fffad0';ctx.fillRect(0,height*.13,width,3);
        ctx.fillStyle='#461e284f';
        for(let j=9;j<width;j+=17)ctx.fillRect(j,8,2,height);
      }
      ctx.globalAlpha=.18-.1*strength;
      ctx.transform(1,0,-.44,1,cycle(t*53,165),0);
      for(let j=-165;j<width+70;j+=165){
        ctx.fillStyle='#e3f8ff';ctx.fillRect(j,0,27,120);ctx.fillRect(j+33,0,6,120);
        ctx.fillStyle='#162635';ctx.fillRect(j+102,0,8,120);
      }
      ctx.restore();
    }
  }
  function coachLight(t){
    const strength=light[weather]?.[6]||0;
    ctx.save();
    if(behindPoles)ctx.clip(behindPoles,'evenodd');
    followTrain(t);
    windows(t,strength);
    if(weather==='rain'){
      ctx.save();ctx.clip(path(line.glass));
      if(key==='hualien')droplets(t,1220,221,310,122);
      else droplets(t,458,68,298,148);
      ctx.restore();
    }
    if(strength){
      ctx.globalCompositeOperation='screen';ctx.globalAlpha=Math.min(1,strength+.35);
      for(const point of line.lamps)lamp(...point);
    }
    ctx.restore();
  }
  function skyLayer([x,end,bottom]){
    const width=end-x;
    return layer(width,bottom,c=>{
      c.drawImage(image,-x,0);
      c.globalCompositeOperation='destination-in';
      const shade=c.createLinearGradient(0,0,0,bottom);
      shade.addColorStop(0,'black');shade.addColorStop(.52,'black');shade.addColorStop(1,'transparent');
      c.fillStyle=shade;c.fillRect(0,0,width,bottom);
      const edge=c.createLinearGradient(0,0,width,0);
      for(const i of [0,.12,.84,1])edge.addColorStop(i,i===0||i===1?'transparent':'black');
      c.fillStyle=edge;c.fillRect(0,0,width,bottom);
    });
  }
  function clouds(t){
    const [x,end]=line.sky;
    const p=cycle(t,30)/30;
    ctx.save();
    ctx.globalAlpha=1-ease((p-.69)/.31);
    ctx.drawImage(sky,x-p*(end-x)*.18,0);
    ctx.restore();
  }

  function treeLine(){
    return layer(540,92,c=>{
      for(let i=-10;i<190;i++){
        const j=cycle(i,180);
        const y=48+12*sin(j*PI/10)+8*cos(j*PI/6)+16*rand(j);
        c.fillStyle=rand(j)>.65?'#143442':'#0a2936';
        c.fillRect(i*3,y,8,92-y);
        c.beginPath();c.ellipse(i*3+4,y,7,10,rand(j+3),0,tau);c.fill();
      }
    });
  }
  // 近景跟車。列車沿各線透視軸靠近後，鏡頭跟上車頭。玻璃裡的遠山、樹梢和電桿以不同速度經過。
  function followTrain(t){
    const [vx,vy,advance]=line.rail;
    const zoom=1+advance*ease(t/7);
    const suspension=ease(t/3)*(sin(t*2.54)*.64+sin(t*5.3)*.31);
    ctx.translate(vx,vy+suspension);
    ctx.scale(zoom,zoom);
    ctx.translate(-vx,-vy);
  }
  function train(t){
    ctx.save();followTrain(t);
    ctx.clip(path(line.body));
    ctx.drawImage(image,0,0);
    if(key==='keiyo'){
      // 把立在高架橋邊的電桿留在固定圖層。
      ctx.drawImage(image,1039,154,10,127,1049,156,14,127);
      ctx.drawImage(image,1128,174,6,94,1134,175,8,94);
    }
    // 過樹蔭時，陰影由車頭移向後方車廂。邊緣很寬，避免產生閃光。
    if(['morning','clear','golden','dusk'].includes(weather)){
      const span=w*.23, x=w*(.22+cycle(t*.093,1)*1.12);
      const shade=ctx.createLinearGradient(x,0,x+span,span*.33);
      for(const [p,a] of [[0,0],[.24,.12],[.3,.16],[.53,.09],[.69,.14],[1,0]]){
        shade.addColorStop(p,'rgba(10,38,68,'+a+')');
      }
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    }
    ctx.save();
    ctx.clip(path(line.glass));
    const f=w/1254;
    ctx.scale(f,f);
    const y={alishan:131,hualien:201,enoden:217}[key]||190;
    ctx.globalAlpha=.18;
    const x=cycle(t*23,320);
    for(let j=-1;j<2;j++)ctx.drawImage(scenery||image,130,0,306,133,306+x+320*j,y-136,320,144);
    const dx=cycle(t*59,540);
    ctx.globalAlpha=.29;
    ctx.drawImage(trees,dx-160,y-82);
    ctx.drawImage(trees,dx+380,y-82);
    ctx.fillStyle='#0e3444';
    ctx.transform(1,0,-.13,1,380+cycle(t*101,550),0);
    ctx.fillRect(0,0,5,240);
    ctx.fillRect(-54,y-83,96,2);
    ctx.restore();
    ctx.restore();
    if(line.front){
      ctx.save();ctx.clip(path(line.front));ctx.drawImage(image,0,0);ctx.restore();
    }
  }

  // 水面波紋隨景深放大。幾道浪依序推向消波塊，碎成水花。
  function water(t,left,right,top,depth){
    ctx.save();
    ctx.lineCap='round';
    for(let i=0;i<115;i++){
      const d=rand(13+i);
      const x=left+cycle(rand(i+73)*(right-left)+t*(3+9*d),right-left);
      const y=top+d*depth+1.4*sin(2*t+i);
      const half=2+d*(5+16*rand(i+4));
      ctx.strokeStyle=i%4?'#fffdea':'#1b6599';
      ctx.lineWidth=.45+d*1.4;
      ctx.globalAlpha=(.32+.2*sin(t*1.9+i))*fade((right-x)/24);
      ctx.beginPath();ctx.moveTo(x-half,y+.7);
      ctx.quadraticCurveTo(x,y-1,x+half,y);ctx.stroke();
    }
    if(weather==='rain'){
      ctx.strokeStyle='#f5fdff';ctx.lineWidth=.9;
      for(let i=0;i<45;i++){
        const p=cycle(t*1.3+rand(i+18),1),size=(.2+p)*7;
        const x=left+(right-left)*rand(i+22),y=top+depth*rand(i+71);
        ctx.globalAlpha=.62*(1-p);ctx.beginPath();
        ctx.ellipse(x,y,size,size*.21,0,0,tau);ctx.stroke();
      }
    }
    ctx.restore();
  }
  function surf(t){
    ctx.save();
    ctx.clip(path('M0 292L510 276V304L456 314L392 343L345 382L245 408H0Z'));
    for(let j=0;j<3;j++){
      const k=cycle(t/7+j/3,1), y=298+89*k;
      ctx.globalAlpha=sin(k*PI)*.72;
      ctx.beginPath();
      for(let i=0;i<85;i++){
        const x=i*7+22*k;
        const py=y-((x-200)**2)*.00057+2*sin(i*.58-t*2)+2*sin(i*.19+t)+rand(i)*2;
        ctx.lineTo(x,py);
        ctx.fillStyle='#fffef6';
        ctx.fillRect(x-3,py+2+rand(i+30)*6,1+rand(i+75)*9,1.4);
        ctx.fillRect(x,py-2*rand(i+17),2+rand(i)*7,rand(i)*4);
      }
      ctx.strokeStyle='#207e9e75';ctx.lineWidth=6;ctx.stroke();
      ctx.strokeStyle='#fffef6';ctx.lineWidth=2.6;ctx.stroke();
    }
    ctx.restore();
    for(const [x,y,delay] of [[472,310,1],[407,332,0],[368,358,.4]]){
      const p=cycle(t+delay,7/3)*3/7;
      const size=sin(PI*p);
      ctx.save();ctx.translate(x,y);ctx.globalAlpha=size*.84;
      wash(ctx,1,-size*4,17*size+.1,'#fff');
      ctx.fillStyle='#fff';
      for(let i=0;i<24;i++){
        const px=(rand(i)-.48)*p*45;
        const py=-(9+rand(i+10)*21)*4*p*(1-p);
        ctx.beginPath();ctx.arc(px,py,.6+rand(i)*1.2,0,tau);ctx.fill();
      }
      ctx.restore();
    }
  }
  function boat(t,x,y,scale,ferry){
    ctx.save();ctx.translate(x,y+sin(t*2)*.85);ctx.scale(scale,scale);
    ctx.fillStyle='#fffceb';
    for(let i=0;i<21;i++){
      ctx.globalAlpha=.72*(1-i/21);
      ctx.fillRect(-16-i*3,1+i*.23+sin(t*4+i),7+4*cos(i+t*3),1.2);
      ctx.fillRect(-11-i*2,3+i*.42+sin(t*3+i),5,1);
    }
    ctx.globalAlpha=1;
    ctx.rotate(.035*sin(t*2+.5));
    if(ferry){
      paint('M-38 -8L42 -11L33 0H-33Z','#294c67');
      paint('M-38 -8L41 -11L39 -7L-36 -4Z M-28 -10V-19H13L23 -10Z M-11 -19L-8 -25H4L11 -19Z','#fff3dc');
      paint('M-30 -21H14L18 -18H-30Z M-39 -5L39 -8L36 -5L-35 -2Z','#bd433c');
      ctx.fillStyle='#25556e';
      for(let j=0;j<6;j++)ctx.fillRect(j*7-26,-17,5,5);
    }else{
      paint('M-23 -6L24 -7L15 0H-15Z','#2e546b');
      paint('M-24 -6L24 -8L21 -5L-21 -3Z M0 -5V-54H1.3V-5Z','#f5edd5');
      paint('M-2 -51Q-6 -29 -20 -10L-2 -12ZM3 -43L19 -12L3 -11Z','#fffef5');
      paint('M-3 -47L-3 -11L-11 -10Z M3 -42V-11L6 -12Z','#cee3eb');
      if(key==='enoden')paint('M-6 -37L-2 -37V-32H-8Z M-10 -28L-2 -28V-24H-13Z M3 -34L8 -34L10 -30H3Z','#d86d45');
      paint('M-2 -54H-12L-2 -50ZM5 -30L11 -26L6 -25Z','#d6824f');
    }
    ctx.restore();
  }

  // 近景植物先繪成小圖層；花與葉繞各自的枝梗擺動。
  function blossom(type){
    return layer(174,170,c=>{
      c.translate(87,85);
      const blue=type==='blue', gold=type==='gold';
      if(blue){
        for(let i=0;i<6;i++){
          c.rotate(1.04);
          c.fillStyle=i%2?'#608725':'#246437';
          c.fill(new Path2D('M6 0Q37 -46 81 -25Q62 14 6 0'));
          c.strokeStyle='#92b447';c.lineWidth=2;c.stroke(new Path2D('M9 0L76 -24'));
        }
      }
      const palette=blue?['#243d92','#3455bd','#5984de','#90b8fb','#b4cfff','#e3ebff']:
        gold?['#d88422','#f29717','#ffc214','#ffdc4c','#fff093','#fffadc']:
             ['#ad4666','#dc718b','#ff9cb3','#ffbfcc','#ffdae3','#fff6ee'];
      const count=blue?57:1;
      for(let j=0;j<count;j++){
        const a=2.4*j,r=blue?52*Math.sqrt(1-j/count):0;
        c.save();c.translate(cos(a)*r,sin(a)*r*.86);
        const shade=blue?Math.floor(1.3+.6*rand(j+71)-.016*sin(a)*r):2;
        const petals=blue?4:gold?9:5;
        const petal=blue?'M0 0Q-8 -4 -6 -11Q1 -16 6 -10Q7 -5 0 0':
          'M0 2Q-31 -35 -13 -53L0 -49L10 -56Q31 -41 0 2';
        for(let k=0;k<petals;k++){
          c.rotate(tau/petals);
          const n=shade+Math.floor(rand(j*17+k)*3);
          c.fillStyle=palette[n];c.fill(new Path2D(petal));
          c.fillStyle=palette[Math.min(5,n+1)];
          c.fill(new Path2D(blue?'M-5 -10Q-1 -15 6 -10L3 -9Z':'M-14 -48L-1 -46L9 -52L2 -26Z'));
        }
        c.fillStyle=gold?'#c57112':'#ffe498';c.beginPath();c.arc(0,0,blue?2:11,0,tau);c.fill();
        if(!blue)for(let k=0;k<15;k++){
          c.rotate(2.4);c.fillStyle=k%2?'#fff0a1':'#ffcb41';c.fillRect(k*.9,0,3,3);
        }
        c.restore();
      }
    });
  }
  function blossoms(t,points){
    points.forEach(([x,y,size,angle],i)=>{
      const swing=.075*sin(t*2.1+i*.8)+.047*sin(t*3.5+i);
      ctx.save();ctx.translate(x,y+size);ctx.rotate(angle+swing);ctx.scale(size/87,size/87);
      ctx.drawImage(flowers,-87,-172);ctx.restore();
    });
  }
  function reeds(t,x,y,scale){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    for(let i=0;i<36;i++){
      const base=rand(i)*372, height=27+rand(101+i)*72;
      const wind=.5+.15*sin(t*2.4+i*.24)+.075*sin(t*3.8+base*.012);
      const tip=base+wind*height;
      ctx.fillStyle=['#6f962d','#a3b432','#ced755','#73872b'][i%4];
      ctx.beginPath();ctx.moveTo(base,0);ctx.quadraticCurveTo(base+8,-height*.82,tip,-height);
      ctx.quadraticCurveTo(base+13,-height*.68,base+5,0);ctx.fill();
      if(i%5===0){
        ctx.save();ctx.translate(tip,-height);ctx.rotate(wind-.68);
        paint('M-8 7Q5 -17 52 -18Q22 -14 -8 7','#fff3ce');
        paint('M0 4Q20 -10 43 -11Q25 -6 0 4','#ecc48e');ctx.restore();
      }
    }
    ctx.restore();
  }
  function inWind(t,petal){
    const f=w/1254;
    ctx.save();ctx.scale(f,f);
    for(let i=0;i<(petal?22:11);i++){
      const k=cycle(t/(5+5*rand(i))+rand(i+5),1);
      const front=i%3===1;
      const x=1150-720*rand(i+43)-k*(front?325:195)+29*sin(11*k+i);
      const y=petal?-13+474*k+19*cos(10*k+i):411-85*sin(k*PI)+36*cos(i+9*k);
      const scale=(front?1.2:.66)*(.55+rand(i+44)*.7);
      ctx.save();
      ctx.globalAlpha=fade(8*k)*fade((1-k)*8)*.96;
      ctx.translate(x,y);ctx.rotate(i+k*9);ctx.scale(scale,scale*cos(i+k*14));
      if(petal){
        paint('M-7 1Q-4 -6 5 -4L4 -1L7 -1Q6 6 -7 1','#ffb2c3');
        paint('M-7 1Q-4 -6 5 -4L4 -1Z','#ffe5df');
      }else{
        paint('M-9 0Q0 -8 10 0Q0 6 -9 0','#9bba3e');
        paint('M-9 0Q0 -8 10 0Z','#e4e683');
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function gulls(t,waterfront){
    const f=w/1254;
    ctx.save();ctx.scale(f,f);
    const p=cycle(t+5,22)/22;
    ctx.globalAlpha=fade(9*p)*fade((1-p)*7);
    for(let i=0;i<4;i++){
      const x=740-562*p+50*sin(4*i);
      const y=(waterfront?115:205)-84*sin(PI*p)+i*10+6*sin(2*t+i);
      const wing=sin(t*5+2*i)*(.5+.5*cos(t*1.5+i));
      ctx.save();ctx.translate(x,y);ctx.scale(1.24-i*.16,1.24-i*.16);
      ctx.lineWidth=1.3;ctx.strokeStyle='#48607f';
      ctx.beginPath();ctx.moveTo(-14,-4+9*wing);
      ctx.quadraticCurveTo(-7,-7+3*wing,0,0);ctx.quadraticCurveTo(4,-5-2*wing,14,-5+7*wing);
      ctx.lineTo(2,2);ctx.closePath();ctx.stroke();ctx.fillStyle='#fff9e9';ctx.fill();
      ctx.fillStyle='#e4a341';ctx.fillRect(-6,0,4,1);ctx.restore();
    }
    ctx.restore();
  }
  function hillFog(t){
    ctx.save();ctx.scale(1,.25);
    for(let i=0;i<15;i++){
      const x=cycle(i*61+t*(8+3*rand(i)),805)-174;
      const y=888+rand(i+8)*268+26*sin(.4*t+i);
      wash(ctx,x,y,116+50*rand(i+9),'rgba(253,245,236,.38)');
    }
    ctx.restore();
  }
  function jets(t){
    // 桃園機場原畫中的飛機，起飛時從車頂後方進入畫面。
    const p=cycle(t+2.9,13)/13;
    ctx.save();
    ctx.translate(736+670*p,112-129*p);
    ctx.rotate(-.03*p);ctx.scale(-.51-.56*p,.51+.56*p);
    ctx.translate(-187,-72);
    ctx.clip(path('M100 45Q100 38 125 43L191 67L251 59H262L215 72L243 81L266 67H274L261 89L285 91L262 94L269 100H253L200 90L188 93L180 84L160 85L148 80V73L121 60L118 67L113 65L112 57Z'));
    ctx.drawImage(image,0,0);ctx.restore();
  }
  function prepareAirport(){
    // 以相鄰的晴空作為飛機後方的遠景，邊緣漸淡。
    const skyPatch=layer(249,86,c=>{
      c.drawImage(image,91,3,215,34,0,0,249,86);
      c.globalCompositeOperation='destination-in';
      for(const fade of [c.createLinearGradient(0,0,249,0),c.createLinearGradient(0,0,0,86)]){
        fade.addColorStop(0,'transparent');fade.addColorStop(.12,'black');
        fade.addColorStop(.92,'black');fade.addColorStop(1,'transparent');
        c.fillStyle=fade;c.fillRect(0,0,249,86);
      }
    });
    return layer(1254,414,c=>{
      c.drawImage(image,0,0);
      c.drawImage(skyPatch,67,25);
    });
  }
  function traffic(t){
    for(let j=0;j<7;j++){
      const x=cycle(49*t+j*81,502);
      ctx.save();ctx.translate(x,216-x*.028);ctx.rotate(-.028);
      ctx.fillStyle=['#fff6e2','#db803a','#e8eff4'][j%3];ctx.fillRect(0,-6,14,6);
      ctx.fillStyle='#466b89';ctx.fillRect(1,-5,9,3);ctx.fillRect(11,-5,2,3);ctx.restore();
    }
  }

  // 岸上的燈固定在地標，水上的碎光則隨各處的浪往前移。
  function reflections(t,x,y,length,color){
    ctx.fillStyle=color;
    for(let i=0;i<19;i++){
      const f=i/19,phase=6*f+t*1.7+x;
      const span=(1+rand(i+13)*6)*(1+f);
      const dx=(2+f*8)*sin(phase)*cos(2*phase+i);
      const dy=f*length+sin(phase*.75+i)*1.25;
      ctx.fillRect(x+dx-span/2,y+dy,span,1+f*.64);
    }
  }
  function settlement(x,y,width,rows,n,rise=0){
    for(let j=0;j<n;j++){
      const k=rand(j+17),dx=x+width*k,dy=y-rise*k-4*Math.floor(rand(j+195)*rows);
      ctx.fillStyle=['#ffb36e','#ffe7ab','#96daf2','#ffd486'][j%4];
      ctx.fillRect(dx,dy,1+rand(j+7)*2.5,1.4);
    }
  }
  function bayWheel(t,lit){
    ctx.save();ctx.translate(248,166);ctx.scale(.858,1);
    ctx.strokeStyle=lit?'#fc93be':'#8a515d';ctx.lineWidth=1.3;
    ctx.beginPath();ctx.arc(0,0,60,0,tau);ctx.stroke();
    for(let i=0;i<36;i++){
      const a=t*.073+tau*i/36;
      const x=61*cos(a),y=61*sin(a);
      if(i%3===0){
        ctx.beginPath();ctx.moveTo(4*cos(a),4*sin(a));ctx.lineTo(x,y);ctx.stroke();
      }
      // 吊艙保持水平，只有和輪緣的接點繞軸旋轉。
      ctx.fillStyle=lit?(i%3?'#ff86b9':'#ffd9af'):'#ae4b46';
      ctx.beginPath();ctx.arc(x,y,3,0,tau);ctx.fill();
      ctx.fillStyle=lit?'#ffe7b4':'#ffe3cc';ctx.fillRect(x-1.8,y-1.4,3.6,1.6);
    }
    ctx.restore();
  }
  function localLights(t){
    if(!['night','dusk','first','golden'].includes(weather))return;
    ctx.save();
    const view=ctx.getTransform();
    followTrain(t);
    ctx.clip(outsideTrain,'evenodd');
    ctx.setTransform(view);
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=light[weather][6];
    if(key==='enoden'){
      settlement(135,256,335,3,110);
      lamp(263,201,3.5);
      for(const x of [263,340,391,457]){
        lamp(x,253,2.8);
        reflections(t,x,261,x>420?38:61,x===391?'#92d3ffc2':'#ffb25bcb');
      }
      settlement(1136,148,43,6,11,22);
    }else if(key==='tamsui'){
      settlement(242,210,196,4,57,7);settlement(1057,129,43,6,17,9);
      settlement(1118,155,133,5,28,12);
      ctx.strokeStyle='#ff926a';ctx.lineWidth=2.3;
      ctx.stroke(path('M69 218Q124 130 184 216M203 214Q300 85 401 207'));
      for(let j=0;j<20;j++){
        const p=j/19;
        lamp(203+p*198,214-7*p-248*p*(1-p),1.8);
      }
      for(let j=0;j<7;j++){
        const x=cycle(49*t+j*81,502)+14;
        lamp(x,214-x*.028,1.65);
      }
      for(const x of [193,260,334,406])reflections(t,x,284,49,'#ffac71ae');
    }else if(key==='keiyo'){
      for(const x of [54,88,167,316,376,422,459])settlement(x-10,213,19,x===422?15:8,28);
      settlement(165,245,299,2,86);
      bayWheel(t,true);
      for(const x of [230,269,337,422])reflections(t,x,251,51,x>310?'#ffc165b8':'#ff83c1c4');
    }else if(key==='hualien'){
      settlement(413,470,677,2,109,30);
      for(const [x,y] of [[539,525],[553,524],[862,517],[907,510],[920,510],[1049,485],[1062,483],[1074,482]]){
        lamp(x,y,3.7);
      }
    }else if(key==='airport'){
      settlement(85,251,350,4,126);
      for(let j=0;j<32;j++)lamp(65+j*12,277,.97);
      ctx.fillStyle='#ffda98';ctx.fillRect(343,172,34,2);
      lamp(361,158,2.5);
    }else if(key==='keikyu'){
      settlement(318,198,31,30,49);settlement(393,206,26,13,26);
      settlement(336,245,98,3,45);
      wash(ctx,1155,140,22,'#ff3724ca');
      ctx.fillStyle='#ff4434';ctx.beginPath();ctx.arc(1155,140,8,0,tau);ctx.fill();
      reflections(t,406,252,15,'#ffbf728c');
    }
    ctx.restore();
  }

  function landscape(t){
    ctx.drawImage(scenery||image,0,0);
    if(sky) clouds(t);
    const clear=!['night','rain','mist'].includes(weather);
    switch(key){
      case 'enoden':
        water(t,115,507,264,57);surf(t);
        boat(t,cycle(362+t*11,590),286,.75,false);
        boat(t,cycle(135+t*7,590),271,.44,false);
        if(clear)gulls(t,true);
        break;
      case 'alishan':
        hillFog(t);
        if(weather==='mist'){
          ctx.save();ctx.translate(198,-192);ctx.scale(1.7,1.74);hillFog(t*.82);ctx.restore();
          ctx.save();ctx.translate(-68,-20);ctx.scale(1.7,1.52);hillFog(t+11);ctx.restore();
        }
        break;
      case 'tamsui':
        traffic(t);water(t,82,469,285,44);
        boat(t,cycle(328+t*18,605)-20,314,.9,true);
        break;
      case 'keiyo':
        bayWheel(t,false);
        water(t,116,475,258,45);
        boat(t,cycle(359+t*11,610),287,.8,false);
        if(clear)gulls(t,true);
        break;
      case 'keikyu':
        water(t,345,455,254,14);
        boat(t,310+cycle(t*11+85,200),263,.39,true);
        break;
      case 'airport': jets(t);break;
      case 'hualien': if(clear)gulls(t,false);break;
    }
    train(t);
    if(key==='enoden')blossoms(t,[[953,401,58,-.22],[1040,357,54,.32],[1189,317,65,.25]]);
    if(key==='hualien'){
      reeds(t,634,738,1.44);reeds(t,1680,735,1.8);
      blossoms(t,[[881,688,44,-.3],[992,636,38,.36],[1785,680,64,.22],[1950,623,48,.36]]);
    }
    if(key==='alishan'||key==='keikyu'){
      if(key==='alishan')blossoms(t,[[1016,393,40,.48],[1091,379,42,-.24],[1163,357,47,.32]]);
      inWind(t,true);
    }else if(key!=='keiyo') inWind(t,false);
  }

  // 日本都會路線的遠近景分速向右移動。
  function buildings(air,night=false){
    return layer(920,265,c=>{
      for(let i=0;i<20;i++){
        const x=46*i,y=8+Math.floor(rand(i+2)*109);
        c.fillStyle=(night?['#152547','#23365e','#1a294f']:air?['#6a6276','#686379','#4b516c']:['#4d7083','#54738a','#385670'])[i%3];
        c.fillRect(x,y,42,265-y);c.fillRect(x+6,y-6,13,8);
        c.fillStyle=night?'#465482':air?'#eec9aa':'#a0bcc1';c.fillRect(x+41,y+3,5,265-y);
        for(let j=0;j<20;j++)for(let k=0;k<3;k++){
          c.fillStyle='#23324d8c';c.fillRect(x+3+k*13,y+6+12*j,10,7);
          if(rand(i*42+j*3+k)<.4){
            c.fillStyle=night&&j%3===0?'#9ad6ff':'#ffd48c';c.fillRect(x+3+k*13,y+6+12*j,night?8:5,night?4:2);
          }
        }
      }
    });
  }
  function skyline(t,air,speed){
    // 遠處的天際線在鐵塔後，近處的屋頂遮住塔腳。
    const night=weather==='night'||weather==='first';
    const towers=night?(nightCity??=buildings(air,true)):scenery;
    ctx.save();
    ctx.globalAlpha=.45;
    for(let x=cycle(t*speed*.021,920)-920;x<w;x+=920)ctx.drawImage(towers,x,167,920,243);
    ctx.restore();
    ctx.save();
    ctx.translate(cycle(t*speed*.035+(air?1240:990),1710)-100,0);
    if(air){
      ctx.translate(-405,0);
      paint('M377 390l12 -258 -18 -22v-14h72v14l-18 22 12 258zM389 96l4 -12h25l5 12M404 84V45h3v39','#34455a');
      paint('M378 101h57l-5 9h-47zM419 134l9 184h-10z','#fbe5ad');
      if(night){lamp(405,44,3);wash(ctx,406,104,57,'#ffad589c');}
    }else{
      ctx.translate(0,26);
      paint('M0 0L4 74H-4Z M-7 72H7L10 131H-10Z','#b8492b');
      paint('M-2 21H2V30H-2Z M-3 43H3V54H-3Z M-8 91H8V106H-8Z','#ffecd0');
      for(const sign of [-1,1]){
        ctx.save();ctx.scale(sign,1);
        paint('M8 125L18 169L80 324H57L13 176L3 125Z','#ae4736');
        paint('M11 143H7L9 156H15Z M28 196H19L23 209H34Z','#ffdfbc');
        ctx.strokeStyle='#ac503c';ctx.lineWidth=2.2;
        ctx.stroke(path('M6 122L-13 143L14 165L-26 184L30 203L-37 221L45 245L-62 277'));
        ctx.restore();
      }
      paint('M-14 70H14V79H-14Z M-25 160H25V176H-25Z','#943c2f');
      paint('M-12 72H12V76H-12Z M-23 163H23V171H-23Z','#ffe5b2');
      ctx.strokeStyle='#ac503c';ctx.lineWidth=6;ctx.stroke(path('M-59 294Q0 175 59 294'));
      if(night){
        ctx.strokeStyle='#ffad49';ctx.lineWidth=3;
        ctx.stroke(path('M0 4V107L14 160L49 247M0 107L-14 160L-49 247'));
        lamp(0,5,3);wash(ctx,0,164,92,'#ff611f88');wash(ctx,0,75,44,'#ff872f9e');
      }
    }
    ctx.restore();
    for(let x=cycle(t*speed*.095,920)-920;x<w;x+=920)ctx.drawImage(towers,x,220);
  }
  const skies={
    night:['#070f31','#31477c','#c3dcff','#fffae3',33,96],
    dusk:['#584f89','#ff955f','#ff7355','#ffdfa0',86,189],
    golden:['#6587b2','#ffcd86','#ffb05b','#fff3bd',84,138],
    first:['#1e2a5d','#ee9c8f','#ff7984','#ffe1a8',51,222],
    rain:['#466380','#bdd2db']
  };
  function express(t){
    const air=city||key==='haneda',speed=city?(key==='yamanote'?91:132):air?116:212;
    const night=weather==='night',lit=night||weather==='first';
    const [top,horizon,glow,disk,r,y]=skies[weather]||
      (air?['#57728b','#f9bfa0','#ffc38a','#ffe190',102,174]:['#32678d','#badae1','#ffe7ae','#f9ecbf',102,174]);
    const bg=ctx.createLinearGradient(0,0,0,325);
    bg.addColorStop(0,top);bg.addColorStop(1,horizon);
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    if(night){
      ctx.fillStyle='#d5e9ffad';
      for(let j=0;j<145;j++)ctx.fillRect(rand(j)*w,rand(j+1)*180,j%3?1:2,1.5);
    }
    if(disk){
      wash(ctx,1000,y,r*3.5,glow);
      ctx.fillStyle=disk;ctx.beginPath();ctx.arc(1000,y,r,0,tau);ctx.fill();
    }
    for(let i=0;i<8;i++){
      ctx.save();ctx.translate(cycle(i*300+t*(2+i*.44),2080)-310,30+rand(i+8)*172);
      paint('M0 0l213 -9 34 -7 155 -3 77 5 -188 4 -57 9Z',lit?'#9ab6f135':'#fff7e46e');
      ctx.restore();
    }
    if(key==='haneda'){
      const p=cycle(t+8,20)/20;
      ctx.save();ctx.translate(1510*p-256,142-122*p);ctx.rotate(-.18);
      paint('M0 5l4 -3 39 4 16 -3 -49 -33 13 -1L88 1l41 -1q25 3 17 8l-62 5 -65 24 -9 -1 47 -24 -45 -2 -21 -21 8 -1 17 15ZM53 -8h16v6H53zM53 20h16v5H53z','#203749');ctx.restore();
    }
    skyline(t,key==='haneda',speed);
    if(city){
      // Low-rise trackside streets and the leafy embankment at Ochanomizu.
      for(let i=0;i<29;i++){
        const x=cycle(t*speed*.39+62*i,1798)-100, y=275+rand(i+2)*52;
        if(key==='chuo'){
          ctx.fillStyle=night?'#0c1f30':'#244559';ctx.fillRect(x,320,65,170);
          for(let k=0;k<4;k++){
            const radius=28+rand(i*4+k)*27;
            ctx.fillStyle=(night?['#162b3e','#102c38','#122433','#092133']:['#879254','#688458','#396961','#2d5457'])[k];
            ctx.beginPath();ctx.arc(x+k*8,y+22*k,radius,0,tau);ctx.fill();
          }
        }else{
          ctx.fillStyle=night?'#081d2a':'#32485a';ctx.fillRect(x,y,64,205);
          ctx.fillRect(x+6,y-13,21,13);ctx.fillRect(x+22,y-25,2,15);
          ctx.fillStyle=night?'#2b3446':'#67808a';ctx.fillRect(x,y,63,2);
          for(let j=0;j<4;j++)for(let k=0;k<5;k++){
            ctx.fillStyle=rand(45*i+4*k+j)<.42?(night?'#ffd491':'#a6bac0'):'#203549';
            ctx.fillRect(x+5+j*14,y+6+18*k,10,10);
          }
        }
      }
    }
    const cab=(air?612:526)+(air?96:134)*(1-ease(t/5));
    const rail=x=>385-(x-769)*(air?.1:.082);
    const floor=rail(cab+(air?147:434));
    const trainY=floor-221+.36*sin(4*t);
    const stock=lit?(nightCars??=expressStock(key,true)):cars;
    // Catenary and poles are behind the train. The contact wire follows the shoe.
    const shoe=stock.shoe;
    const wireY=trainY+shoe.y;
    ctx.save();
    ctx.translate(0,wireY-(cab+shoe.x)*.052);
    ctx.transform(1,.052,0,1,0,0);
    ctx.strokeStyle=lit?'#172138':'#364456';
    ctx.fillStyle=ctx.strokeStyle;
    for(let x=cycle(t*speed*.8,570)-570;x<w;x+=570){
      ctx.fillRect(x,-90,10,440);ctx.fillRect(x-8,-39,111,5);
      ctx.lineWidth=2.4;
      ctx.beginPath();ctx.moveTo(x,-13);ctx.lineTo(x+52,-38);ctx.lineTo(x+95,-1);
      ctx.moveTo(x,-64);ctx.quadraticCurveTo(x+300,9,x+570,-64);ctx.stroke();
      for(let j=1;j<7;j++)ctx.fillRect(x+81*j,-64+146*j/7*(1-j/7),1,64-146*j/7*(1-j/7));
    }
    ctx.fillRect(0,-1,w,2);ctx.restore();
    // Sleepers, tapered rails and a dark contact shadow under the bogies.
    ctx.save();ctx.translate(0,rail(0));ctx.transform(1,air?-.1:-.082,0,1,0,0);
    ctx.fillStyle=lit?'#152039':'#475060';ctx.fillRect(0,-36,w,190);
    ctx.fillStyle=lit?'#545061':'#9d8875';
    for(let x=cycle(speed*t,44)-60;x<w+65;x+=44){
      ctx.beginPath();ctx.moveTo(x,-35);ctx.lineTo(x+24,-35);ctx.lineTo(x+69,13);ctx.lineTo(x+42,13);ctx.fill();
    }
    ctx.fillStyle='#101a2b';ctx.fillRect(0,-31,w,7);
    ctx.fillStyle='#d9cabb';ctx.fillRect(0,-31,w,2);
    const shadow=ctx.createLinearGradient(cab-9,0,cab+124,0);
    shadow.addColorStop(0,'#0a162700');shadow.addColorStop(1,'#080f20ef');
    ctx.fillStyle=shadow;ctx.fillRect(cab-9,-36,w,44);
    ctx.restore();
    ctx.save();ctx.translate(cab,trainY);
    ctx.drawImage(stock.sheet,0,-94,1030,330);
    if(lit||weather==='dusk'||weather==='rain'){
      ctx.save();ctx.globalCompositeOperation='screen';
      for(const [x,y,r] of stock.lamps){
        ctx.save();ctx.translate(x,y);
        if(!air){ctx.rotate(-.22);ctx.scale(3,1);}
        lamp(0,0,r);ctx.restore();
      }
      ctx.restore();
    }
    ctx.clip(stock.windshield);
    const shine=cycle(t*speed*.87,620)-175;
    ctx.save();ctx.fillStyle='#d9f8ff26';ctx.transform(1,0,-.75,1,shine,0);
    ctx.fillRect(0,0,11,120);ctx.fillRect(18,0,3,120);
    ctx.restore();
    if(weather==='rain')droplets(t,air?10:180,29,air?130:200,83);
    ctx.restore();
    ctx.save();ctx.translate(0,rail(0));ctx.transform(1,air?-.1:-.082,0,1,0,0);
    ctx.fillStyle='#111e31';ctx.fillRect(0,0,w,230);
    ctx.fillStyle=lit?'#8183a0':'#edd4b3';ctx.fillRect(0,-1,w,3);
    ctx.fillStyle='#545962';ctx.fillRect(0,5,w,6);
    ctx.fillStyle=lit?'#202949':'#354657';ctx.fillRect(0,23,w,112);
    ctx.fillStyle=lit?'#536183':'#879396';ctx.fillRect(0,22,w,4);
    for(let x=cycle(speed*t,184)-184;x<w;x+=184){
      ctx.fillStyle='#102033';ctx.fillRect(x,26,12,120);
      ctx.fillStyle='#657581';ctx.fillRect(x,26,3,117);
      ctx.fillStyle='#9da3a4';ctx.fillRect(x+5,36,3,3);
      ctx.lineWidth=9;ctx.strokeStyle='#18293b';
      ctx.beginPath();ctx.moveTo(x,135);ctx.lineTo(x+178,31);ctx.stroke();
    }
    ctx.restore();
    if(weather==='rain'){ctx.fillStyle='#5a788d59';ctx.fillRect(0,0,w,h);}
  }

  function rain(t){
    ctx.save();ctx.strokeStyle='#e2f2ff88';ctx.lineWidth=1.15;
    ctx.beginPath();
    for(let i=0;i<300;i++){
      const speed=h*(.95+rand(i)*.62);
      const x=cycle(rand(i+3)*w-t*speed*.27,w+16);
      const y=cycle(rand(i+13)*h+t*speed,h+30)-30;
      const len=6+18*rand(i+6);
      ctx.moveTo(x,y);ctx.lineTo(x-len*.27,y+len);
    }
    ctx.stroke();ctx.restore();
  }

  if(line?.sky)sky=skyLayer(line.sky);
  if(vector){
    scenery=buildings(key==='haneda');
    cars=expressStock(key,false);
  }else trees=treeLine();
  if(key==='airport')scenery=prepareAirport();
  if(key==='enoden')flowers=blossom('blue');
  if(key==='alishan')flowers=blossom('pink');
  if(key==='hualien')flowers=blossom('gold');
  return function draw(target,env,time){
    ctx=target;
    weather=env;
    if(vector) express(time);
    else{
      landscape(time);
      atmosphere();
      localLights(time);
      coachLight(time);
    }
    if(weather==='rain') rain(time);
    ctx=null;
  };
}

function createRailScene(root,key){
  const image=root.querySelector('img'),canvas=root.querySelector('canvas');
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx||typeof Path2D==='undefined'||typeof IntersectionObserver==='undefined')return null;
  // 一張海報只用一個時鐘。離開畫面或暫停時凍結，回來時接續原來的位置。
  let time=0,last=0,paused=true,inView=false,draw,painted;
  const visible=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;last=0;});
  visible.observe(root);
  function tick(now){
    if(!inView||document.hidden||!image.complete||!image.naturalWidth) return;
    const env=root.parentNode.dataset.env;
    if(paused&&painted===env) return;
    if(!draw){
      draw=railArtwork(image,key);
      if(!draw){visible.disconnect();return;}
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    }
    if(last&&now-last<1000/30-1&&env===painted) return;
    if(last) time+=Math.min(now-last,100)/1000;
    last=paused?0:now;
    draw(ctx,env,time);
    painted=env;
    canvas.hidden=false;
  }
  function previews(panel){
    if(!image.complete){
      image.addEventListener('load',()=>previews(panel),{once:true});
      return;
    }
    if(!image.naturalWidth||!panel.isConnected)return;
    // 直接畫在小畫布上，無須複製或暫時改動正在播放的主圖。
    const cards=panel.querySelectorAll('[data-env] canvas');
    if(!cards.length)return;
    try{
      const render=draw||railArtwork(image,key);
      if(!render)return;
      for(const card of cards){
        const c=card.getContext('2d',{alpha:false});
        if(!c)return;
        const scale=card.height/image.naturalHeight;
        const center=key==='hualien'?.61:key==='shinkansen'?.58:.51;
        c.setTransform(scale,0,0,scale,card.width/2-center*scale*image.naturalWidth,0);
        render(c,card.parentNode.dataset.env,5);
      }
      for(const card of cards)card.hidden=false;
    }catch(error){
      console.warn('Weather previews unavailable',error);
    }
  }
  function dispose(){
    visible.disconnect();
    canvas.hidden=true;
    canvas.width=canvas.height=0;
  }
  return {tick,dispose,previews,pause(on){paused=on;last=0;}};
}

// 京急 1000、E235、E233、N700S。沿用主圖的座標系，窗、門、轉向架和軌道投向同一個消失點。
// 車身只在切換日夜時繪製一次，運行時另畫燈暈、雨滴和架空線倒影。
function expressStock(key,lit){
  const kk=key==='haneda', loop=key==='yamanote', bullet=key==='shinkansen';
  const sheet=document.createElement('canvas');
  sheet.width=2060;sheet.height=660;
  const c=sheet.getContext('2d');
  c.scale(2,2);c.translate(0,94);
  c.lineJoin=c.lineCap='round';
  const ink='#112031', steel='#596876', paper='#fff5da';
  const paint=(color,d)=>{c.fillStyle=color;c.fill(new Path2D(d));};
  const line=(color,width,d)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d));};
  const grad=(x,y,u,v,...colors)=>{
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  const rect=(color,x,y,w,h,r=0)=>{
    c.fillStyle=color;
    if(r && c.roundRect){c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
    else c.fillRect(x,y,w,h);
  };
  function oval(color,x,y,a,b=a){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();
  }
  function text(str,color,x,y,size,width,italic=false){
    c.save();c.translate(x,y);
    c.transform(1,y<55?-.042:.058,italic?-.29:0,1,0,0);
    c.font='900 '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    c.fillStyle=color;c.fillText(str,0,0,width);c.restore();
  }
  const body=grad(0,2,0,186,'#fefef2','#b7c6c9','#dee6e5','#90a5ac','#a3b4bd','#516880');
  const red=grad(0,0,0,181,'#ff7553','#d52836','#b00e2b','#fa4540','#cd1c30','#7b1127');
  const glass=grad(0,32,8,111,'#101b2b','#29435a','#55748a','#284055','#182838');
  const stripe=loop?'#99c83a':'#f36319';
  const win=lit?grad(0,36,0,108,'#d59144','#fffbd9','#ffda88','#c98645'):glass;
  const lamps=[];
  let windshield,shoe={x:645,y:-56};
  // Project longitudinal distances instead of repeating equally spaced windows.
  const x0=bullet?434:147, eye=79, depth=bullet?1740:1430;
  const scale=u=>depth/(u+depth);
  const X=u=>x0+u*scale(u), Y=(u,y)=>eye+(y-eye)*scale(u);
  function panel(color,u,y,w,h,r=0){
    const x=X(u),b=X(u+w),top=Y(u,y),end=Y(u+w,y),foot=Y(u,y+h),last=Y(u+w,y+h);
    const k=Math.min(r*scale(u),(b-x)*.4,(foot-top)*.4);
    c.fillStyle=color;c.beginPath();
    c.moveTo(x+k,top);c.lineTo(b-k,end);c.quadraticCurveTo(b,end,b,end+k);
    c.lineTo(b,last-k);c.quadraticCurveTo(b,last,b-k,last);
    c.lineTo(x+k,foot);c.quadraticCurveTo(x,foot,x,foot-k);
    c.lineTo(x,top+k);c.quadraticCurveTo(x,top,x+k,top);c.fill();
  }
  function pane(u,y,w,h){
    panel('#ffffff9e',u-1,y-1,w+2,h+3,4);
    panel(ink,u,y,w,h,4);
    panel(win,u+2,y+2,w-4,h-4,3);
    panel(lit?'#fffeeb':'#ffdfa9ae',u+4,y+5,w-8,2);
    const left=X(u+3), top=Y(u+3,y+3), right=X(u+w-4);
    c.fillStyle=lit?'#713b382b':'#bbdded38';
    c.beginPath();c.moveTo(left,top);c.lineTo(right,top);
    c.lineTo(left,Y(u+3,y+h-10));c.fill();
    if(w>33){
      panel(lit?'#835a4b':'#172e3a',u+w/2-1,y+1,2.2,h-2);
      panel('#92b2be81',u+2,y+14,w-4,1.3);
    }
  }
  function truck(u){
    for(const axle of [u+10,u+77]){
      const x=X(axle),y=Y(axle,201),k=scale(axle);
      oval('#141925',x,y,15*k,20*k);oval('#384151',x,y,10*k,15*k);
      oval('#131a27',x,y,6*k,10*k);
    }
    panel('#131926',u-6,176,103,25,5);
    panel('#343c4c',u-3,185,97,14,5);
    panel('#1a2433',u+25,189,39,14,3);
    for(const axle of [u+10,u+77]){
      panel(steel,axle-8,189,17,14,3);
      panel(ink,axle-5,191,10,9,2);
      panel('#94959a',axle-4,191,8,2);
    }
  }
  function roof(u,span){
    panel('#263543',u+7,1,span-12,9);
    for(const i of [u+96,u+span-196]){
      panel('#434f5b',i,-9,102,13,4);
      panel('#b2afa4',i+2,-10,98,3);
      for(let j=0;j<13;j++) panel('#798693',i+5+j*7,-6,4,6);
    }
    if(u===0){
      panel(steel,27,-10,7,14);panel('#e1dcd2',19,-12,25,5,2);
    }else if(u===span){
      const x=X(u+66),y=Y(u,3);
      shoe={x:x+.73*28,y:y-.73*97};
      c.save();c.translate(x,y);c.scale(.73,.73);
      for(const p of [8,55]){
        rect(ink,p,-15,5,16);for(const v of [-12,-8,-4])rect('#767f82',p-3,v,12,3);
      }
      line(ink,5,'M0 -15H67M9 -17L70 -53L27 -96');
      line(ink,2,'M38 -16L73 -53L38 -92M29 -93L-6 -96L-17 -91M18 -97H53L63 -93');
      line('#d0d4c6',1.4,'M12 -16L70 -51M-4 -98H51');c.restore();
    }
  }
  function commuter(u,span){
    roof(u,span);
    panel('#141c29',u,152,span,37);
    for(const v of [u+42,u+span-126])truck(v);
    for(let v=u+148;v<u+span-186;v+=76){
      panel('#2c3849',v,178,71,25,2);panel('#111c2b',v+3,184,64,16);
      for(let i=0;i<10;i++)panel('#485261',v+6+i*6,186,3,11);
    }
    panel(ink,u-1,17,span+1,145,4);
    panel(kk?red:body,u+1,3,span-11,173,6);
    panel(kk?'#9c1424':'#697b82',u+1,12,span-11,3);
    panel('#fffbd5ab',u+1,15,span-11,2);
    if(kk)panel('#fff4de',u+1,40,span-11,67);
    else if(!loop){
      panel('#f5661c',u+1,103,span-11,20);
      panel('#f27322',u+1,25,span-11,6);
    }
    // Faint skyline reflection below the windows.
    for(let j=0;j<14;j++){
      const v=u+8+j*41;
      panel(j%3===1?'#f4dec710':'#17273c0b',v,125+j%4*4,39,42-j%4*4);
    }
    panel('#fff7d755',u+2,108,span-13,1.5);
    panel('#18213960',u+2,163,span-12,12);
    panel('#eee1ceaa',u+2,162,span-12,2);
    if(!u){
      panel(kk?'#701927':steel,13,20,38,141,2);
      panel(kk?red:body,15,22,34,137,2);
      pane(18,38,28,64);panel('#b4bfbd',40,110,4,14);
      panel('#101b2e',23,166,26,4);
    }
    if(u)pane(u+6,43,43,58);
    pane(u+span-60,43,44,58);
    const doors=kk?3:4, start=u+(u?56:73),gap=(u+span-114-start)/(doors-1);
    for(let j=0;j<doors;j++){
      const v=start+j*gap;
      panel(kk?'#6c1924':'#455965',v,36,47,128,3);
      panel(loop?stripe:kk?red:body,v+1.4,38,44,124,2);
      if(kk)panel('#fdf3e0',v+1.4,40,44,67);
      if(!kk&&!loop)panel(stripe,v+1.4,103,44,20);
      panel(ink,v+22.6,38,1.6,125);
      for(const leaf of [v+4,v+26]) pane(leaf,46,17,54);
      panel('#ddd2b1',v+2,159,43,3);
      if(j===doors-1)continue;
      const space=gap-61;
      if(loop)panel(stripe,v+49,9,space+8,7);
      pane(v+53,43,space,58);
      if(kk)for(const k of [.25,.75])panel(ink,v+53+space*k,44,2.4,56);
      panel(lit?'#9f6a489b':'#000f255e',v+55,87,space-4,12);
      panel('#f0daaa82',v+55,48,space-5,1.5);
      panel('#fffbe764',v+54,105,space-4,1);
      if(!j){
        panel(ink,v+64,20,57,14,2);
        panel('#f39442',v+68,24,14,6);panel('#ffc66e',v+85,24,32,5);
      }
    }
    panel('#111927',u+span-8,21,7,139);
    panel('#767477',u+span-6,21,1,139);
  }
  function lampAt(x,y,r){
    oval('#080f16',x,y,r+1.6,r+2);oval('#ffd386',x,y,r,r+.5);
    oval('#fffde1',x,y,r*.79,r*.85);lamps.push([x,y,r]);
  }
  function wiper(x,y,up){
    c.save();c.translate(x,y);if(!up)c.scale(-1,1);
    line('#0c151e',2.2,'M0 0L18 -24M7 -15L29 -34');
    line('#b7c7bc',.7,'M1 0L18 -24');oval(steel,0,0,2);
    c.restore();
  }
  function apron(){
    paint('#131e2e','M10 133L151 158L154 196L119 210L28 194L11 177Z');
    paint(grad(0,141,145,190,'#e9e6d7','#a4b1b7','#dde3e4','#8599a9'),
      'M6 149L43 152V181L95 187V159L145 162L140 198L129 209L24 194L12 185Z');
    paint('#5c7184','M128 164L145 166L138 198L129 208L115 205Z');
    paint('#384755','M39 159L99 165L92 174L42 169ZM51 174H87V182H51Z');
    paint('#111b25','M57 151L79 153L83 167L72 173L54 171L49 162Z');
    rect('#66717b',53,156,21,8,2);rect('#252835',55,160,14,7,2);
    line('#aaafa8',1.7,'M44 165Q44 179 57 180M83 177L93 178V168');
    line(ink,1.2,'M21 155L27 187M119 171L115 197');
    for(const x of [19,115])rect('#3d5364',x,x===19?162:173,5,6,1);
  }
  function keikyu(){
    apron();
    paint(red,'M4 42Q6 19 21 15Q79 2 133 4Q152 4 155 21V173L90 165L89 158L54 154L52 161L5 155Q0 154 1 138Z');
    paint('#ff8a63','M5 38Q8 17 33 14L122 5Q143 3 148 11Q139 7 117 8L25 19Q11 21 5 38Z');
    paint('#90112d','M139 13L151 20V172L139 170Z');
    paint(paper,'M6 91L145 93Q142 129 129 129L18 121Q8 120 6 91Z');
    paint('#091421','M6 40Q8 26 23 24Q79 15 127 16Q144 17 145 33L144 101L6 97Z');
    windshield='M10 47L139 43L138 96L9 93Z';
    paint(glass,windshield);
    paint('#c1e1e53b','M11 48L89 45L25 93H10ZM99 45H110L43 94H33Z');
    paint('#294658','M64 46L83 45L84 92L66 92Z');
    paint('#ffe9b638','M92 45L127 44L138 53V66Z');
    line('#101b27',4,'M49 22L48 97M98 19L99 98');
    paint('#070f1c50','M11 52L49 50V61H11ZM52 49L138 46V56H52Z');
    line('#5d3941',1,'M48 98V156H10L9 118');
    line('#f6bd95',.9,'M49 99V156');
    rect('#0e1b24',20,30,97,12,3);
    text('急行','#ff755d',38,40,11,24);
    text('羽田空港','#fff7da',67,39,11,49);
    text('1000','#121e2a',85,122,22,48,true);
    text('601','#202837',20,116,11,23,true);
    line('#ffecc7',1,'M20 121L129 129');
    line('#78172a',1,'M142 101L143 165');
    line('#ff937b',1,'M6 125V153L48 157');
    for(const x of [13,110]){
      const y=x===13?129:137;
      rect('#5a0e22',x-1,y,26,12,5);rect('#17202a',x,y+1,24,10,4);
      rect('#ecb78b',x+3,y+3,5,6,1.5);rect('#9f282b',x+10,y+3,11,5,2);
    }
    wiper(24,96,true);wiper(106,98,true);
    lampAt(17,39,5.6);lampAt(132,32,6.6);
  }
  function yamanote(){
    apron();
    paint(body,'M5 40Q5 23 24 16L122 4Q147 1 155 18L152 166L132 176L17 162Q5 160 5 146Z');
    paint(grad(3,15,130,178,'#bbdd5f','#90ba27','#b4da48','#658c16'),
      'M1 40Q1 20 22 17L120 7Q143 5 144 27V155Q143 173 128 173L17 161Q1 158 1 142Z');
    paint('#111b24','M8 43Q8 26 25 24L118 15Q135 13 136 31V144Q136 162 121 161L22 152Q8 151 8 136Z');
    windshield='M13 52L130 48V108L13 105Z';
    paint(glass,windshield);
    paint('#86acbb73','M14 53L98 50L35 105H13ZM111 49L128 48L61 106H48Z');
    line('#17232b',2,'M62 52V106');
    text('山手線','#f5fff5',45,43,15,57);
    text('内回り','#d4efa4',50,122,10,42);
    for(let i=0;i<24;i++){
      for(let j=0;j<7;j++){
        const a=Math.min(4.8,(j+1)*.74);
        rect(stripe,14+i*4.83,122+j*4.25+i*.36,a,a);
      }
    }
    wiper(29,107,true);wiper(94,109,true);
    for(const x of [20,121]){
      const y=x===20?37:28;
      rect('#829393',x-6,y-7,14,18,3);rect('#0b1522',x-5,y-6,12,16,2);
      lampAt(x+1,y,4.3);rect('#b6463b',x-3,y+6,8,2);
    }
  }
  function chuo(){
    apron();
    paint(body,'M4 93L12 34Q14 16 27 15L127 4Q149 3 154 18L155 173L115 177L17 162Q3 156 4 134Z');
    paint('#232f38','M6 99L15 34Q16 20 28 19L125 10Q141 11 143 23L145 108L131 122L20 116Z');
    paint('#0a1621','M12 99L20 35Q20 24 30 23L123 15Q136 15 138 28L141 103L126 113L23 108Z');
    windshield='M19 48L136 43L138 102L14 98Z';
    paint(glass,windshield);
    paint('#8eb1c966','M19 48L116 44L54 100L14 98ZM125 44L137 44L75 100H62Z');
    paint('#304456','M14 92L44 90L49 100H14ZM80 101L91 92L132 93L137 103Z');
    line('#141b23',2,'M75 47L74 100');
    paint(stripe,'M3 109L15 118L132 124L151 107V129L132 146L16 138L3 130Z');
    paint('#fff9ea','M4 106L15 114L131 120L149 104V109L131 125L14 119L4 111Z');
    text('快速','#ff8654',42,40,11,24);text('高 尾','#f6f5e5',73,39,14,34);
    wiper(34,101,true);wiper(97,104,true);
    for(const x of [28,120]){
      const y=x===28?36:28;
      rect('#78838b',x-7,y-5,16,11,3);
      lampAt(x-2,y,3.5);lampAt(x+5,y,3.5);
    }
    line('#8294a0',1.2,'M19 150L120 159');
    rect(steel,30,149,14,3);rect(steel,108,156,14,3);
  }
  function shinkansen(){
    // The long nose and the near-side chine meet below a wraparound windshield.
    const blue='#12417f';
    for(let i=0;i<3;i++){
      const u=i*760;
      panel('#253445',u,139,763,62);
      truck(u+50);truck(u+625);
      panel(body,u,2,760,189);
      panel('#154687',u,115,760,15);panel('#154687',u,137,760,4);
      panel('#516576',u,165,760,27);panel('#b1c3ca',u,164,760,3);
      panel('#1d3345',u+754,8,6,175);
      for(let j=0;j<15;j++)pane(u+82+40*j,59,21,37);
      for(const v of [u+15,u+690]){
        panel('#637a8b',v,32,33,123,6);panel(body,v+1.5,33,30,121,5);
        panel(blue,v,115,33,15);panel(blue,v,137,33,4);pane(v+9,55,16,45);
      }
      panel(ink,u+74,29,65,19,3);panel('#ff9652',u+78,35,16,6);panel('#ffe6bb',u+97,35,36,6);
    }
    panel('#52677c',-15,165,83,27);
    const skin=grad(0,40,14,208,'#fffef2','#e2eef5','#fcfffb','#b7cfdf','#7595aa','#40586f');
    paint('#263951','M36 170Q84 215 308 213L445 196V142Z');
    paint(skin,'M4 152Q10 127 71 115C121 105 172 99 216 73C270 43 306 5 411 2H435V192L218 207Q62 200 19 180Q-3 171 4 152Z');
    paint('#fffdf0','M7 148Q36 126 111 115C198 104 246 60 280 47Q223 96 172 111Q50 128 7 148Z');
    paint('#829fb3','M14 176Q111 196 227 190L435 162V192L219 208Q45 196 14 176Z');
    paint('#486278','M52 189L225 200L435 179V192L219 208Q111 204 52 189Z');
    paint(blue,'M26 169Q95 174 185 157L435 115V130L202 166Q99 182 26 169ZM121 180L435 137V141Z');
    line('#fcfafa',1.2,'M152 165L435 119');
    paint('#94aebc','M334 174L431 161L468 160V165L333 181Z');
    windshield='M186 96C233 59 271 33 299 29L378 22L358 61L292 74L253 96Q239 100 186 96Z';
    paint(ink,windshield);
    paint(glass,'M198 92Q263 42 293 35L336 31L289 69L252 91Z');
    paint('#6e95b4','M214 88L284 38L313 34L274 63ZM315 62L351 30H368L353 56Z');
    line('#bfd1db',2,'M295 34L243 93M298 70L344 27');
    paint('#415a72','M34 144Q49 129 90 123L132 119L102 139L38 149Z');
    paint('#f9fcf4','M47 141Q53 133 90 126L118 124L99 136Z');
    line('#f6d27c',2,'M46 142L100 135');
    lamps.push([83,134,9]);
    line('#5a7791',1,'M158 116Q153 146 182 157L199 197M370 99L380 75L419 66V144');
    line('#e5f4fe',3,'M183 158L435 112');
    // Keep the skirt continuous from the tapered nose to the first door.
    paint('#52677c','M397 172L456 166L456 191L395 195Z');
    paint('#a0bbcc','M373 22Q407 15 434 18V28H389Z');
  }
  if(bullet)shinkansen();
  else{
    const span=kk?595:666;
    for(let i=3;i>=0;i--)commuter(i*span,span);
    if(kk)keikyu();else if(loop)yamanote();else chuo();
  }
  if(lit){
    c.globalCompositeOperation='source-atop';
    rect(grad(0,0,0,226,'#1838636e','#0b295024','#0e20458f'),0,-94,1030,330);
  }
  return {sheet,lamps,shoe,windshield:new Path2D(windshield)};
}
