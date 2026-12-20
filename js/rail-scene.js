/* 出發大廳的路線動畫。圖層座標沿用各張海報的原始畫布，手機、桌面共用同一個裁切。 */
'use strict';

function createRailScene(root,key){
  const image=root.querySelector('img'), canvas=root.querySelector('canvas');
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx || typeof Path2D==='undefined'||typeof IntersectionObserver==='undefined') return null;
  const {sin,cos,PI}=Math, tau=2*PI;
  const rand=i=>{const x=sin(i*83.183+43)*18497.1;return x-Math.floor(x);};
  const cycle=(x,n)=>x-n*Math.floor(x/n);
  const fade=x=>Math.min(1,Math.max(0,x));
  const ease=x=>1-(1-fade(x))**3;
  const vector=key==='shinkansen'||key==='haneda';
  // 軌道消失點、車身、擋風玻璃與前景遮擋物。電桿與花叢不隨車身位移。
  const masks={
    enoden:{
      rail:[1140,222,.054],
      body:'M509 310L519 97Q522 67 575 58L574 43H619L621 27H695L701 38H760L790 50L811 61L859 72L911 106L1080 179L1142 202V246L1100 274L850 374L789 402H581L553 384L552 336L509 332Z',
      glass:'M521 121L562 115L557 214L516 216Z M578 114L662 106L659 209L573 213Z M682 107L757 104V209L681 210Z',
      front:'M890 414L928 375L976 361L1000 327L1020 318L1045 309L1057 283L1086 268L1175 233V414Z',
      sky:[0,505,122]
    },
    hualien:{
      rail:[2120,417,.063],
      body:'M1180 345L1196 225Q1205 172 1284 163L1286 150L1312 151L1312 142L1382 139L1407 148L1437 138L1503 137L1507 146L1534 146L1617 185L1648 214L1790 265L1900 316L1945 332L2042 374L2058 383L2068 469L1802 566L1610 616L1245 615Q1183 579 1180 416Z',
      glass:'M1224 244Q1226 230 1245 231L1518 224Q1526 224 1523 240L1495 330Q1494 337 1479 338L1234 343Q1217 344 1221 322Z',
      front:'M2057 295H2131V490L2057 522Z',
      sky:[430,1195,236]
    },
    alishan:{
      rail:[1180,257,.046],
      body:'M498 302L500 263L496 253L504 161L511 155H528L535 130L557 129L550 81Q553 54 644 48L652 35L668 43L682 43V26L693 26V44Q761 41 802 78L825 92L827 131L887 153Q915 155 921 175L954 175L1160 219L1183 225V262L1110 298L754 391L505 376Z',
      glass:'M574 87L644 77L647 128H572Z M677 76L749 76L751 125L679 129Z',
      sky:[0,361,144]
    },
    tamsui:{
      rail:[1250,203,.047],
      body:'M465 218Q467 120 505 51Q519 18 605 16Q707 8 761 24L816 41L864 88L968 122L1078 156L1254 174V223L805 364L780 380L609 384L600 394L569 393L563 379L505 378L486 319L465 316Z',
      glass:'M488 167L507 77L531 74L518 172Z M527 172L540 74L687 73L676 179L543 177Z M689 178L699 73L738 72L736 169Z',
      sky:[0,477,112]
    },
    airport:{
      rail:[1245,222,.05],
      body:'M459 212Q466 135 494 66Q508 24 586 17Q706 4 747 26L841 65L856 94L914 117L1103 175L1254 211V247L752 376L580 386L515 382L489 359L469 356Z',
      glass:'M478 172L496 81L534 74L511 182Z M521 182L546 74L677 69L655 179Z M666 180L686 71L733 74L716 172Z'
    },
    keiyo:{
      rail:[1210,217,.044],
      body:'M477 226L485 65Q487 32 581 31L664 24L748 33L813 52L822 68L950 122L1063 165L1216 205V236L1041 283L743 389L523 393L494 382L493 316L483 265Z',
      glass:'M494 94L732 89L719 178L497 175Z',
      front:'M1049 120H1063L1069 315H1054Z M1134 130H1143L1147 263H1137Z',
      sky:[0,474,105]
    },
    keikyu:{
      rail:[1170,254,.044],
      body:'M457 306L465 111Q468 45 497 41Q555 20 614 24L693 21L732 29L778 51L846 68L871 99L914 125L1103 211L1167 232V268L814 374L744 388H509L472 368L466 311Z',
      glass:'M478 94L542 89L537 187L478 190Z M556 89L731 82L727 185L555 192Z',
      front:'M1142 184H1192V285H1142Z',
      sky:[194,453,71]
    }
  };
  const line=masks[key];
  if(!line&&!vector) return null;
  let w,h,sky,scenery,flowers,weather,trees,cars;
  const cache=new Map();
  function path(d){
    if(!cache.has(d)) cache.set(d,new Path2D(d));
    return cache.get(d);
  }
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
  function train(t){
    const [vx,vy,advance]=line.rail;
    const zoom=1+advance*ease(t/7);
    ctx.save();
    const suspension=ease(t/3)*(sin(t*2.54)*.64+sin(t*5.3)*.31);
    ctx.translate(vx,vy+suspension);
    ctx.scale(zoom,zoom);
    ctx.translate(-vx,-vy);
    ctx.clip(path(line.body));
    ctx.drawImage(image,0,0);
    if(key==='keiyo'){
      // 把立在高架橋邊的電桿留在固定圖層。
      ctx.drawImage(image,1039,154,10,127,1049,156,14,127);
      ctx.drawImage(image,1128,174,6,94,1134,175,8,94);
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
      case 'alishan': hillFog(t);break;
      case 'tamsui':
        traffic(t);water(t,82,469,285,44);
        boat(t,cycle(328+t*18,605)-20,314,.9,true);
        break;
      case 'keiyo':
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

  // 兩張橫向構圖沿用原 SVG 的車頭與車身，遠近景分速向右移動。
  function buildings(air){
    return layer(920,265,c=>{
      for(let i=0;i<20;i++){
        const x=46*i,y=8+Math.floor(rand(i+2)*109);
        c.fillStyle=(air?['#6a6276','#686379','#4b516c']:['#4d7083','#54738a','#385670'])[i%3];
        c.fillRect(x,y,42,265-y);c.fillRect(x+6,y-6,13,8);
        c.fillStyle=air?'#eec9aa':'#a0bcc1';c.fillRect(x+41,y+3,5,265-y);
        for(let j=0;j<20;j++)for(let k=0;k<3;k++){
          c.fillStyle='#23324d8c';c.fillRect(x+3+k*13,y+6+12*j,10,7);
          if(rand(i*42+j*3+k)<.4){
            c.fillStyle='#ffd48c';c.fillRect(x+3+k*13,y+6+12*j,5,2);
          }
        }
      }
    });
  }
  function skyline(t,air,speed){
    // 遠處的天際線在鐵塔後，近處的屋頂遮住塔腳。
    ctx.save();
    ctx.globalAlpha=.45;
    for(let x=cycle(t*speed*.021,920)-920;x<w;x+=920)ctx.drawImage(scenery,x,167,920,243);
    ctx.restore();
    ctx.save();
    ctx.translate(cycle(t*speed*.035+(air?1240:990),1710)-100,0);
    if(air){
      ctx.translate(-405,0);
      paint('M377 390l12 -258 -18 -22v-14h72v14l-18 22 12 258zM389 96l4 -12h25l5 12M404 84V45h3v39','#34455a');
      paint('M378 101h57l-5 9h-47zM419 134l9 184h-10z','#fbe5ad');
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
    }
    ctx.restore();
    for(let x=cycle(t*speed*.095,920)-920;x<w;x+=920)ctx.drawImage(scenery,x,220);
  }
  // 依車身側面輪廓繪製獨立車層，保留台車和車輪下方的透明空間。
  function expressCars(air){
    return layer(1000,143,c=>{
      c.translate(0,16);
      const fill=(ink,d)=>{c.fillStyle=ink;c.fill(path(d));};
      const box=(ink,x,y,b,h,r=0)=>{
        c.fillStyle=ink;
        if(r&&c.roundRect){c.beginPath();c.roundRect(x,y,b,h,r);c.fill();}
        else c.fillRect(x,y,b,h);
      };
      const metal=c.createLinearGradient(0,0,0,98);
      metal.addColorStop(0,'#fffdf2');metal.addColorStop(.48,'#edf2ee');metal.addColorStop(1,'#8faec0');
      const glass=c.createLinearGradient(0,7,0,66);
      glass.addColorStop(0,air?'#18293c':'#082240');glass.addColorStop(.8,'#30526b');glass.addColorStop(1,'#1b384b');
      const shadow='#16273a';
      for(let i=air?18:216;i<1000;i+=310){
        box('#28344a',i,89,298,18,3);
        for(const x of [i+24,i+257]){
          box('#121c2b',x-18,98,56,12,4);
          for(const k of [x-8,x+26]){
            box('#0e1726',k-9,98,18,18,9);
            box('#455262',k-5,102,10,10,5);
          }
        }
        for(let j=0;j<6;j++)box('#435063',i+82+j*8,100,5,5);
      }
      if(air){
        fill('#c8c1ae','M1 4L39 -6H1000V9H0Z');
        for(let i=54;i<1000;i+=155){
          box('#626c75',i,-12,75,8,2);
          for(let j=0;j<10;j++)box('#9b9f9e',i+3+j*7,-10,4,4);
        }
        box('#af2836',0,0,1000,99,7);
        box('#faefcf',0,22,1000,40);
        box('#862234',0,90,1000,9);
        box('#dc393c',0,0,167,99,10);
        box(shadow,9,7,148,63,10);
        box(glass,12,10,142,57,9);
        fill('#57758a','M16 14H69L16 57ZM76 14H87L32 63H18Z');
        box('#e8a655',66,13,39,4);
        box('#162332',74,24,3,43);
        for(const x of [17,119]){
          box('#772637',x,74,31,12,3);box('#fff7d0',x+2,76,27,7,2);
        }
        box('#242e3f',66,92,33,19,3);
      }else{
        fill(metal,'M5 75Q90 54 154 45C255 30 260 1 383 0H1000V99H52Q-18 99 5 75Z');
        fill(glass,'M198 42Q265 3 344 7L319 31L227 47Z');
        fill('#688898','M214 40Q271 10 320 11L282 32Z');
        fill('#1a4c80','M16 81L349 59H1000V68H336ZM91 83L349 72H1000V75H354Z');
        fill('#fffad6','M102 62L167 51L151 60L103 67Z');
        fill('#536876','M43 99H1000V105H121Z');
      }
      for(let i=air?168:348;i<1000;i+=310){
        box(air?shadow:'#677988',i,0,4,100);
        for(let j=0;j<10;j++){
          const x=i+12+30*j;
          if(j===0||j===9){
            c.strokeStyle=air?'#762332':'#6f899d';c.lineWidth=1.6;c.strokeRect(x-3,12,27,79);
          }
          box(glass,x,air?26:21,21,air?30:26,5);
          if(air)box('#ffe5a3',x+3,29,14,2);
        }
      }
    });
  }
  function express(t){
    const air=key==='haneda',speed=air?116:212;
    const bg=ctx.createLinearGradient(0,0,0,325);
    bg.addColorStop(0,air?'#57728b':'#32678d');bg.addColorStop(1,air?'#f9bfa0':'#badae1');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    wash(ctx,1000,174,340,air?'#ffc38a':'#ffe7ae');
    ctx.fillStyle=air?'#ffe190':'#f9ecbf';ctx.beginPath();ctx.arc(1000,174,102,0,tau);ctx.fill();
    for(let i=0;i<8;i++){
      ctx.save();ctx.translate(cycle(i*300+t*(2+i*.44),2080)-310,30+rand(i+8)*172);
      paint('M0 0l213 -9 34 -7 155 -3 77 5 -188 4 -57 9Z','#fff7e46e');
      ctx.restore();
    }
    if(air){
      const p=cycle(t+8,20)/20;
      ctx.save();ctx.translate(60+1510*p,163-144*p);ctx.rotate(-.18);
      paint('M0 5l4 -3 39 4 16 -3 -49 -33 13 -1L88 1l41 -1q25 3 17 8l-62 5 -65 24 -9 -1 47 -24 -45 -2 -21 -21 8 -1 17 15ZM53 -8h16v6H53zM53 20h16v5H53z','#203749');ctx.restore();
    }
    skyline(t,air,speed);
    ctx.save();
    const dx=(air?170:245)*(1-ease(t/7));
    const cab=air?568:538;
    ctx.transform(1,.0524,0,1,cab+dx,327+(cab+dx)*.0524-116+.5*sin(4*t));
    ctx.drawImage(cars,0,-16);
    ctx.restore();
    ctx.save();ctx.transform(1,.0524,0,1,0,327);
    ctx.fillStyle='#0d1d2c';ctx.fillRect(0,0,1500,190);
    ctx.fillStyle='#a2907e';
    for(let x=cycle(speed*t,34)-34;x<1500;x+=34)ctx.fillRect(x,0,19,7);
    ctx.fillStyle='#d2c2af';ctx.fillRect(0,10,1500,5);
    ctx.fillStyle='#394556';for(const y of [18,40,68])ctx.fillRect(0,y,1500,8);
    ctx.strokeStyle='#101724';ctx.lineWidth=16;
    for(let x=cycle(speed*t,190)-190;x<1500;x+=190){
      ctx.beginPath();ctx.moveTo(x,14);ctx.lineTo(x+95,109);ctx.lineTo(x+190,14);ctx.stroke();
    }
    ctx.restore();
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

  function init(){
    canvas.width=w=image.naturalWidth;canvas.height=h=image.naturalHeight;
    if(line?.sky)sky=skyLayer(line.sky);
    if(vector){
      scenery=buildings(key==='haneda');
      cars=expressCars(key==='haneda');
    }
    if(key==='airport')scenery=prepareAirport();
    if(key==='enoden')flowers=blossom('blue');
    if(key==='alishan')flowers=blossom('pink');
    if(!vector)trees=treeLine();
    if(key==='hualien')flowers=blossom('gold');
  }
  function draw(){
    weather=root.parentNode.dataset.env;
    if(vector)express(time);else landscape(time);
    if(weather==='rain') rain(time);
  }

  // 一張海報只用一個時鐘。離開畫面或暫停時凍結，回來時接續原來的位置。
  let time=0,last=0,paused=true,inView=false;
  const visible=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;last=0;});
  visible.observe(root);
  function tick(now){
    if(paused||!inView||document.hidden||!image.complete||!image.naturalWidth) return;
    if(last&&now-last<1000/30-1) return;
    if(!w) init();
    if(last) time+=Math.min(now-last,100)/1000;
    last=now;
    draw();
    canvas.hidden=false;
  }
  function dispose(){
    visible.disconnect();
    canvas.hidden=true;
    canvas.width=canvas.height=0;
  }
  return {tick,dispose,pause(on){paused=on;last=0;},refresh(){if(w&&paused) draw();}};
}
