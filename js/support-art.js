// The support ticket uses the original route paintings and their native coordinates.
'use strict';
const supportFoil = (() => {
  if (typeof Path2D !== 'function') return null;
  const {sin,cos,PI} = Math, turn = 2*PI;
  const shapes = new Map();
  function path(d) {
    if (!shapes.has(d)) shapes.set(d,new Path2D(d));
    return shapes.get(d);
  }
  function glow(c,x,y,rx,ry,color,opacity) {
    if (opacity<=0 || rx<=0 || ry<=0) return;
    c.save();
    c.translate(x,y);
    c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(.32,color+'77');
    g.addColorStop(1,color+'00');
    c.globalAlpha*=opacity;
    c.fillStyle=g;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function star(c,x,y,r,color) {
    if (r<=0) return;
    glow(c,x,y,r*1.8,r*1.8,color,.51);
    c.save();
    c.translate(x,y);
    c.scale(r,r);
    c.fillStyle='#fffbed';
    c.fill(path('M0 -1Q.06 -.08 .72 0Q.06 .08 0 1Q-.06 .08 -.72 0Q-.06 -.08 0 -1Z'));
    c.restore();
  }

  // 花東線 • The egrets climb out of the paddies as a shaft of sunlight crosses the valley.
  function egret(c,x,y,scale,beat) {
    c.save();
    c.translate(x,y);
    c.rotate(-.09);
    c.scale(scale,scale);
    function wing(far) {
      const lift=sin(beat+(far ? .36 : 0));
      c.save();
      c.translate(far?8:0,-3);
      c.transform(far ? .84 : 1,0,far ? .29 : -.18,.11+lift*(far ? .79 : 1),0,0);
      c.fillStyle=far?'#acc8de':'#fffef2';
      c.fill(path('M-8 1Q-2 -19 -12 -32Q-39 -44 -42 -68L-35 -57L-38 -71L-29 -55L-30 -68Q-23 -53 -6 -44Q15 -37 12 -3Z'));
      c.fillStyle=far?'#7e9fbe':'#c8dfef';
      c.fill(path('M-4 0Q7 -27 -8 -39L-23 -50Q-1 -41 5 -33Q11 -23 10 -5Z'));
      c.restore();
    }
    wing(true);
    c.strokeStyle='#284467';
    c.lineWidth=1.8;
    c.stroke(path('M-4 1L-58 8M-8 3L-54 12'));
    c.fillStyle='#ccdfec';
    c.fill(path('M-38 5Q-10 -12 22 -6Q32 5 2 7L-19 5Z'));
    c.fillStyle='#fffef0';
    c.fill(path('M-34 4Q-7 -11 17 -6Q21 -8 16 -12Q10 -21 31 -20Q39 -22 41 -15L33 -13Q15 -17 24 -10Q34 1 5 4Z'));
    c.fillStyle='#faa630';
    c.fill(path('M39 -18L60 -13L38 -14Z'));
    c.fillStyle='#1e3655';c.fillRect(35,-18,2.5,2.5);
    wing(false);
    c.restore();
  }

  function hualien(c,t,art) {
    c.save();
    c.clip(art.outsideTrain,'evenodd');
    const sky=c.createLinearGradient(0,0,0,724);
    sky.addColorStop(0,'#00327669');sky.addColorStop(.55,'#083a5e2b');
    sky.addColorStop(.79,'#ffee8700');sky.addColorStop(1,'#0a49395c');
    c.fillStyle=sky;c.fillRect(0,0,2172,724);
    c.globalCompositeOperation='screen';
    const sx=425+53*sin(t*.32);
    glow(c,sx,54,438,390,'#ffb232',.95);
    glow(c,sx,54,105,105,'#fff0ae',.98);
    star(c,sx,54,32+9*sin(t*.83),'#ffe796');
    // Fan of light, feathered at the edges and broken up by drifting clouds.
    for(let i=0;i<9;i++){
      c.save();
      c.translate(sx,54);
      c.rotate(-.94+i*.17+.065*sin(t*.51+i));
      const ray=c.createLinearGradient(-38,0,38,0);
      ray.addColorStop(0,'#ffda7500');ray.addColorStop(.5,'#ffedb7');ray.addColorStop(1,'#ffda7500');
      c.globalAlpha=.15+.11*cos(t*.81+i);
      c.fillStyle=ray;
      c.fillRect(-38,0,76,960);
      c.restore();
    }
    glow(c,565+300*sin(t*.48),524,384,84,'#ffe478',.39);
    c.globalCompositeOperation='source-over';
    for(let i=0;i<3;i++){
      const f=(t/14+.45-i*.087)%1;
      const x=-88+1470*f;
      const y=542-257*f+i*43-21*sin(6*f+i)+7*cos(3.2*t+i);
      c.globalAlpha=Math.min(1,(1-f)*6);
      egret(c,x,y,[1.3,.86,.62][i],t*(3.55+i*.24)+i*2.8+1.1);
    }
    c.restore();

    // Sunlight follows the yellow smile on the EMU800, then catches the chrome roof.
    const u=(t/6+.37)%1, x=1200+440*u;
    const shine=c.createLinearGradient(x-68,0,x+68,0);
    shine.addColorStop(0,'#ffda5500');shine.addColorStop(.5,'#ffffe6');shine.addColorStop(1,'#ffda5500');
    c.globalCompositeOperation='screen';c.strokeStyle=shine;c.lineWidth=7;
    c.stroke(path('M1250 273Q1261 465 1399 465Q1538 465 1563 257'));
    star(c,1260+310*u,218-15*sin(PI*u),24*sin(PI*u)**6,'#ffda81');

    // Silky seeds lift from the verge at different distances.
    for(let i=0;i<23;i++){
      const f=(t/(6+i%4)+i*.618)%1;
      const dx=1160-1020*f+85*sin(f*6+i), dy=742-(145+i*59%307)*f+26*cos(t+i*3);
      const r=1+(i%7)*.39;
      c.globalAlpha=sin(f*PI)**.6;
      glow(c,dx,dy,r*5,r*5,'#ffcc3d',.77);
      c.save();
      c.translate(dx,dy);c.rotate(.5*sin(i+t*1.4)+.56);
      c.scale(r,r);
      c.strokeStyle='#fffece';c.lineWidth=.64;
      c.stroke(path('M0 5V0L-4 -2M-3 -3L0 0L-1 -4M1 -4L0 0L3 -3M0 0L4 -2'));
      c.restore();
    }
  }

  // 平溪老街。近處的天燈從巷口升起，可看見竹圈、紙褶和隨風偏轉的火芯。
  function pingxi(c,t,art) {
    c.save(); c.clip(art.outsideTrain,'evenodd'); art.scenery(c);
    const shade=path('M-30 43Q-57 -29 -36 -54Q0 -69 36 -54Q57 -29 30 43Q0 54 -30 43Z');
    const ribs=path('M-30 43Q-6 31 30 43M-30 43Q0 54 30 43M-17 -59Q-27 -41 -14 38M17 -59Q27 -41 14 38');
    for (const [x,y,r] of [[397,311,44],[661,344,32],[882,363,24],[1000,378,18],[1835,397,15],[1925,385,19],[2032,367,23]]) {
      const lit=.64+.18*sin(t*1.45+x*.018);
      glow(c,x,y,r*3.7,r*3.5,'#ff5818',lit*.58);
      glow(c,x,y,r*.95,r,'#ffea76',lit);
    }
    glow(c,1575,110,42,42,'#ff831c',.6+.13*sin(2*t));
    glow(c,1575,117,11,15,'#ffe595',.8);
    for (const [from,drift,size,period,start] of [[1208,-92,.54,21,.26],[1660,94,.89,18,.56],[1089,-265,1.43,16,.46]]) {
      const q=(start+t/period)%1, y=468-604*q;
      const x=from+drift*q+21*sin(q*10+size), k=size*(.57+.51*sin(q*2.6));
      const alpha=Math.min(1,q*8), heat=.84+.12*sin(t*3+size)+.04*sin(t*5);
      glow(c,from,506,130*size,26*size,'#ff8428',.47*(1-q)**3*alpha);
      c.save(); c.translate(x,y); c.rotate(.11*sin(t*1.35+size)-drift*.00033); c.scale(k,k);
      glow(c,0,15,141,134,'#ff5b18',alpha*.68*heat);
      const paper=c.createRadialGradient(0,32,2,0,19,82);
      for (const [at,color] of [[0,'#fff9a7'],[.27,'#ffbe39'],[.64,'#fa5320'],[1,'#b71532']]) paper.addColorStop(at,color);
      c.globalAlpha=alpha; c.fillStyle=paper; c.fill(shade);
      c.strokeStyle='#ffbb58'; c.lineWidth=1.6; c.stroke(shade);
      c.fillStyle='#840c282b';
      c.fill(path('M-36 -54Q-58 -29 -30 43L-14 38Q-34 -36 -17 -59Z M36 -54Q58 -29 30 43L14 38Q34 -36 17 -59Z'));
      c.strokeStyle='#ffea9e99'; c.lineWidth=1.2; c.stroke(ribs);
      c.fillStyle='#ad2520'; c.beginPath(); c.ellipse(0,43,29,5.5,0,0,turn); c.fill(); c.stroke();
      c.fillStyle='#ffcb37'; c.fillRect(-11,39,22,6);
      glow(c,0,37,46,47,'#ffcf32',alpha*heat);
      c.translate(0,44); c.rotate(.2*sin(t*4)); c.scale(1,heat);
      c.fillStyle='#ffffcd'; c.fill(path('M-8 -2Q-9 -9 2 -27C-2 -15 15 -11 7 -2Q1 3 -8 -2Z'));
      c.restore();
    }
    c.restore();
  }

  // 阿里山。杉林的光隙緩慢移動，斜陽穿過雲海，大瓣山櫻從鏡頭前翻過。
  function alishan(c,t,art) {
    c.save(); c.clip(art.outsideTrain,'evenodd'); art.scenery(c);
    c.globalCompositeOperation='screen';
    glow(c,104,130,241,105,'#ffab36',.57+.14*sin(.72*t));
    for (const [x,y,angle,length,width] of [[58,126,.3,505,84],[58,126,.61,408,34],[58,126,.73,374,72],
                                             [993,-50,2.1,350,58],[1052,-50,2.08,411,23],[1101,-50,2.13,368,78]]) {
      c.save(); c.translate(x,y); c.rotate(angle+.05*sin(t*.46+x));
      const sun=c.createLinearGradient(0,0,length,0);
      sun.addColorStop(0,'#fff2b0fc'); sun.addColorStop(.55,'#ffefa2a1'); sun.addColorStop(1,'#ffdc7a00');
      c.fillStyle=sun;
      for (const spread of [.63,.83,1]) {
        c.globalAlpha=.19+.06*cos(width+t*.76);
        c.beginPath(); c.moveTo(0,0); c.lineTo(length,-width*spread); c.lineTo(length,width*spread); c.fill();
      }
      c.restore();
    }
    for (let i=0;i<6;i++) {
      const phase=i*2.4+t*.44;
      glow(c,188+i*65+52*cos(phase),295-i*11+15*sin(phase),155,29,'#ffefec',.31);
    }
    c.restore();
    const petal=path('M-14 0C-7 -10 6 -13 14 -4L10 0L14 4Q5 15 -14 0Z');
    const silk=c.createLinearGradient(-8,-8,5,8);
    silk.addColorStop(0,'#ee4076'); silk.addColorStop(.5,'#ffadba'); silk.addColorStop(1,'#fff3eb');
    for (let i=0;i<21;i++) {
      const q=(t/(7+i%5)+i*.618+.08)%1, angle=turn*q+i*1.9;
      const x=1320-1396*q+39*sin(angle*2), y=85+193*sin(q*PI)+82*sin(angle*1.72)+39*cos(t*1.3+i);
      const near=i%3===0, size=near?1.23:.45+.18*cos(i);
      c.save(); c.translate(x,y); c.rotate(angle*2+sin(t*1.64+i));
      c.scale(size,size*cos(angle*3+t*.84));
      c.fillStyle=silk; c.fill(petal); c.lineWidth=.9; c.strokeStyle='#fff3e8ca'; c.stroke(petal);
      if (near) {
        c.fillStyle='#fff5de9f'; c.fill(path('M-14 0Q-7 -10 10 0Q-2 -3 -14 0Z'));
      }
      c.restore();
    }
  }

  // 江之電。碎光沿著潮線流動，兩隻鳳蝶在紫陽花上方緩飛、停棲。
  function enoden(c,t,art) {
    c.save(); art.scenery(c);
    c.save();
    c.clip(path('M0 261H510V303L389 344L345 382L221 399L120 354L0 331Z'));
    c.globalCompositeOperation='screen';
    for (let j=0;j<4;j++) {
      const q=(t/10+j/4)%1, x=335-125*q+19*cos(9*q), y=260+122*q;
      glow(c,x,y,88+54*q,10+13*q,'#61fbff',.91*sin(PI*q));
      for (let i=0;i<9;i++) {
        const u=x+85*cos(i*4.2+j), v=y+7*sin(i*3.4+t), pulse=(.5+.5*sin(i*5+t*2.65))**3*sin(PI*q);
        glow(c,u,v,8+24*pulse,2.4,'#d8ffff',pulse);
        if (pulse>.26) star(c,u,v,19*(pulse-.26),'#92ffff');
      }
    }
    c.restore();
    const wing=path('M0 -2C8 -18 34 -36 43 -32Q40 -11 26 -5Q39 -1 30 8Q31 14 23 13L19 24L18 13Q9 17 6 9Z');
    const band=path('M3 -3Q16 -19 36 -26Q32 -14 21 -7L13 -5L25 -2Q27 6 19 10L12 9Z');
    const veins=path('M2 -2L41 -30M3 -2L37 -17M3 -2L29 -10M3 -1L27 3M3 0L20 11');
    const blue=c.createLinearGradient(0,-26,18,12);
    blue.addColorStop(0,'#1357cc'); blue.addColorStop(.52,'#56f8fb'); blue.addColorStop(1,'#6961f9');
    for (const [x,y,size,phase] of [[1078,262,.61,3.1],[936,313,1,.15]]) {
      const a=phase+t*(.56+size*.27), fly=(1+cos(a))*.5, flap=cos(t*(6+size*2)+phase*.37);
      c.save(); c.translate(x+42*sin(a)+12*sin(a*3),y-95*fly+13*cos(a*4));
      c.rotate(.5*sin(a*2)-.41); c.scale(size,size);
      for (const side of [-1,1]) {
        c.save(); c.scale(side*(.55+.36*flap+.08*side*sin(a)),1);
        c.fillStyle='#102259'; c.fill(wing); c.strokeStyle='#aedfff'; c.lineWidth=.9; c.stroke(wing);
        c.fillStyle=blue; c.fill(band); c.strokeStyle='#14316aa8'; c.lineWidth=.9; c.stroke(veins);
        c.fillStyle='#fffbe3';
        for (const [u,v] of [[38,-24],[35,-18],[31,-13],[29,2],[26,9],[13,12]]) {
          c.beginPath(); c.arc(u,v,1.25,0,turn); c.fill();
        }
        c.restore();
      }
      c.fillStyle='#0a1843'; c.beginPath(); c.ellipse(0,1,2.1,11,0,0,turn); c.fill();
      c.strokeStyle='#172850'; c.lineWidth=1; c.stroke(path('M0 -7Q0 -13 7 -16M0 -7Q0 -13 -7 -16'));
      c.restore();
    }
    c.restore();
  }

  // 700T — a swallow-shaped kite flies over the paddies. The tether stays
  // fixed at the farm road as the two silk tails sweep downwind.
  function thsr(c,t,art) {
    c.save();
    c.clip(art.outsideTrain,'evenodd');
    c.clip(path('M226 728L340 608 760 579 819 602 237 739Z'));
    for(let row=0;row<4;row++){
      const x0=342-row*19;
      c.beginPath();
      for(let i=0;i<58;i++){
        const x=x0+i*8+3*sin(i*27),w=sin(x*.022-t*2.55+row*.45);
        const y=639+row*21-(x-330)*(.036+row*.041)+7*cos(15*i+row);
        const dx=11+10*w+4*sin(i*9+t*1.3),dy=26+6*cos(i*22+row)+3*w;
        c.moveTo(x,y);
        c.quadraticCurveTo(x+2,y-dy*.87,x+dx,y-dy);
        c.quadraticCurveTo(x+8,y-dy*.73,x,y);
        c.moveTo(x+dx-2,y-dy+3);
        c.quadraticCurveTo(x+dx+3,y-dy-13,x+dx+13,y-dy-6);
        c.quadraticCurveTo(x+dx+5,y-dy-6,x+dx-2,y-dy+3);
      }
      const rice=c.createLinearGradient(x0,0,x0+440,0);
      for(let j=0;j<=12;j++){
        const light=.5+.5*sin((x0+j*37)*.022-t*2.55+row*.45);
        rice.addColorStop(j/12,'hsl('+(59-light*15)+' 89% '+(40+light*37)+'%)');
      }
      c.fillStyle=rice;c.fill();
    }
    c.restore();
    const x=512+110*sin(t*.59)+24*cos(t*1.33),y=338+36*sin(t*1.27)+11*cos(t*2);
    c.save();
    c.strokeStyle='#fff9d8ce';c.lineWidth=1.8;
    c.beginPath();c.moveTo(347,588);c.quadraticCurveTo(x-53+18*sin(t),482,x,y);c.stroke();
    c.translate(x,y);c.rotate(-.24+.28*cos(t*.59)+.07*sin(2.52*t));
    c.scale(.93+.07*cos(t*1.45),1);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.fillStyle='#173150';
      c.fill(path('M-1 -46Q10 -46 13 -24Q38 -38 82 -42C70 -8 49 14 22 12L35 54 5 31H-1Z'));
      c.fillStyle='#ef4125';
      c.fill(path('M5 -14Q25 -28 74 -37Q60 -6 25 3L6 0Z M7 5L17 10 29 44 8 27Z'));
      c.fillStyle='#ffce46';
      c.fill(path('M13 -9Q36 -26 67 -31Q44 -14 13 -9Z M12 12L21 31 12 25Z'));
      c.fillStyle='#fff7d5';
      c.fill(path('M0 -33Q12 -32 9 -21L0 -17 M9 -3Q41 -4 62 -22Q47 -1 25 5Z'));
      c.fillStyle='#16324c';c.fillRect(4,-29,4,5);
      c.restore();
      c.fillStyle=side>0?'#ef4125':'#ffce46';
      c.beginPath();
      for(const edge of [1,-1])for(let j=0;j<=24;j++){
        const u=(edge>0?j:24-j)/24;
        const bend=sin(11*u-t*4+side)*17+sin(6*u-t*2)*15;
        c.lineTo(side*34+u*(176+side*24),52+u*(105+bend+side*13)+edge*(5-4*u));
      }
      c.fill();
    }
    c.restore();
    star(c,1190,323,17+11*cos(2.3*t),'#ffdc8d');
  }

  // N700ST — the setting sun disappears behind the actual mountain ridge.
  // The cloud fragments cross its face and break up the flooded paddy's reflection.
  function n700st(c,t,art) {
    const x=583+17*sin(t*.21),y=263+11*sin(t*.33);
    c.save();
    c.clip(art.outsideTrain,'evenodd');
    c.globalCompositeOperation='screen';
    glow(c,x,y,326,166,'#ff7627',.8);
    glow(c,x,y,127,114,'#ffb72c',.91);
    c.save();
    c.clip(path('M260 100H910V315L832 306 786 306 737 292 691 288 652 288 616 282 570 275 545 278 512 264 473 252 460 245 424 237 389 246 360 243 260 258Z'));
    c.fillStyle='#fff6bd';c.beginPath();c.arc(x,y,54,0,turn);c.fill();
    c.globalCompositeOperation='source-over';
    for(let i=0;i<5;i++){
      c.save();
      const drift=(i*163+t*(17+i*4))%565;
      c.globalAlpha=Math.min(1,drift/90,(565-drift)/90);
      c.translate(359+drift,218+i*11);
      c.scale(.6+i*.17,.66+i*.14);
      const cloud=c.createLinearGradient(-95,0,92,0);
      cloud.addColorStop(0,'#ff873300');cloud.addColorStop(.48,'#f97c43b5');cloud.addColorStop(1,'#ffc95a00');
      c.fillStyle=cloud;
      c.fill(path('M-96 1Q-71 -3 -44 -1Q-26 -7 -14 -4Q-1 -12 20 -5Q46 -6 94 0Q13 4 -96 1'));
      c.restore();
    }
    c.restore();
    for(let i=0;i<4;i++){
      c.save();c.translate(x,y);c.rotate((i-1.8)*.52+.14*sin(t*.71+i));
      const sun=c.createLinearGradient(0,0,0,302);
      sun.addColorStop(0,'#ffd7638c');sun.addColorStop(1,'#ff7f2200');
      c.fillStyle=sun;
      c.globalAlpha=.16;
      for(let j=0;j<6;j++){
        c.scale(.82,1);
        c.fill(path('M-6 0L-103 302H92L5 0Z'));
      }
      c.restore();
    }
    for(const [u,v] of [[191,516],[257,523],[348,539],[413,527],[567,437],[601,441]]){
      glow(c,u,v,21,15,'#ff8534',.67+.21*sin(t+u));
      c.fillStyle='#ffe0a6';c.fillRect(u-2,v-3,5,7);
    }
    c.clip(path('M648 592L746 570 743 600Z M76 609L283 572 313 575 222 617Z'));
    for(let i=0;i<32;i++){
      const u=(i%2?703:228)+32*sin(i*37+t*.83),v=(i%2?580:591)+14*sin(i*4+t*1.6);
      glow(c,u,v,41+21*cos(t*2+i),4,'#ffc850',.91);
    }
    c.restore();
    c.save();c.clip(art.glass);c.globalCompositeOperation='screen';
    glow(c,1193+35*sin(t*.82),382,87,54,'#ff922b',.82);
    c.restore();
  }

  // Tokyo N700S — light chases the twin blue pinstripes, folds over the
  // nose's lower crease, then separates along the two polished rail heads.
  function shinkansen(c,t,art) {
    function glint(d,x,length,color,weight) {
      const g=c.createLinearGradient(x-length*.18,0,x+length,0);
      g.addColorStop(0,color+'00');g.addColorStop(.12,color);g.addColorStop(.18,'#ffffff');
      g.addColorStop(.32,color);g.addColorStop(1,color+'00');
      c.strokeStyle=g;
      for(const [size,opacity] of [[4,.22],[1.8,.53],[.7,1]]){
        c.lineWidth=weight*size;c.globalAlpha=opacity;c.stroke(path(d));
      }
    }
    const front=2200-((t*.235+.34)%1)*2060;
    // The curved windshield catches three slivers of sky as the blue stripe lights up.
    c.save();c.clip(art.glass);
    c.transform(1,0,-.87,1,front+188,145);
    const glintBand=c.createLinearGradient(0,0,0,160);
    glintBand.addColorStop(0,'#b8f5ff26');glintBand.addColorStop(1,'#86ebffce');
    c.fillStyle=glintBand;
    c.fillRect(0,0,47,165);c.fillRect(57,0,6,165);c.fillRect(90,0,13,165);
    c.restore();
    c.save();c.clip(art.body);c.lineCap='round';
    glint('M1245 431C1390 389 1523 338 1594 342Q1620 343 1650 364L2176 389',front,515,'#28d9ff',14);
    glint('M1375 399Q1537 362 1588 376Q1606 379 1645 399L2176 397',front+97,256,'#b9faff',4);
    glint('M718 500Q735 578 1120 557Q1277 557 1404 490L1980 426',front-38,470,'#429eff',10);
    glint('M732 469Q803 389 1126 313C1207 220 1298 158 1430 153',front+52,347,'#ffe090',7);
    c.restore();
    c.save();c.clip(art.outsideTrain,'evenodd');art.scenery(c);c.globalCompositeOperation='screen';
    for(let i=0;i<2;i++){
      const p=(t*.39+.52+i*.22)%1,x=2180-2320*p*p;
      const y=i?851-.197*x:730-.135*x;
      glint(i?'M602 732L2172 423':'M0 730L1100 581',x,295+380*p,'#ffae38',5+6*p);
      c.globalAlpha=1;
      if(i||x<1070)glow(c,x,y,94,25,'#ffcc67',.89);
    }
    c.restore();
  }

  // 關渡大橋 • A wave of colour runs along each span, broken into ripples in the river.
  function tamsui(c,t,art) {
    c.save();
    c.clip(art.outsideTrain,'evenodd');
    art.scenery(c);
    const twilight=c.createLinearGradient(0,0,0,284);
    twilight.addColorStop(0,'#28126cab');twilight.addColorStop(.41,'#b532794d');
    twilight.addColorStop(.71,'#39207675');twilight.addColorStop(1,'#1615546b');
    c.fillStyle=twilight;c.fillRect(0,0,1254,414);
    c.globalCompositeOperation='screen';
    glow(c,329,123,243,110,'#ff7873',.58);
    for(const [left,right,rise] of [[69,184,44],[203,401,61]]){
      for(let j=0;j<=32;j++){
        const f=j/32, x=left+(right-left)*f;
        const y=220-x*.031-rise*4*f*(1-f);
        const k=sin(x*.016-t*.94), color=k>0?'#ffb647':'#73d4ff';
        c.globalAlpha=.55+.45*Math.abs(k);
        glow(c,x,y,9,9,color,.85);
        c.fillStyle=color;c.fillRect(x-1,y-1,2,2);
        if(j%3===0){
          c.globalAlpha*=.68;c.fillRect(x,y,1,220-x*.031-y);
          star(c,x,y,8*Math.abs(k)**12,color);
        }
      }
    }
    c.clip(path('M76 280L289 281L303 262H391L411 284H459L465 331L327 349L216 375L93 344Z'));
    for(let i=0;i<135;i++){
      const x=122+i*147%336+3*sin(i+t*1.7),y=275+i*73%69+3*cos(i*2+t*1.4);
      const k=sin(x*.016-t*.94);
      c.globalAlpha=(.35+.31*cos(t*2.7+i))*(1-(y-275)/95);
      c.fillStyle=k>0?'#ffac54':'#68ecff';
      c.fillRect(x,y,4+i%14,1.5);
    }
    c.restore();
    c.clip(art.glass);
    c.globalCompositeOperation='screen';
    for(let i=0;i<6;i++){
      const x=425+(86*i+t*65)%430;
      glow(c,x,157,30,72,sin(x*.016-t*.94)>0?'#ffa54c':'#42caff',.31);
    }
  }

  // 桃園機場 • A sunshower clears over the terminal. Water collects on the cab windows.
  function airport(c,t,art) {
    c.save();
    c.clip(art.outsideTrain,'evenodd');
    art.scenery(c);
    const cloud=c.createLinearGradient(0,0,910,170);
    cloud.addColorStop(0,'#15337988');cloud.addColorStop(.48,'#366fcf50');cloud.addColorStop(1,'#beeaff00');
    c.fillStyle=cloud;c.fillRect(0,0,1254,414);
    // The arc fades into mist behind the terminal roof, clear of the viaduct.
    const y=410+8*sin(t*.42),r=362;
    const bow=c.createRadialGradient(600,y,r-22,600,y,r+25);
    for(const [f,col] of [[0,'#b870ff00'],[.22,'#c99aff'],[.35,'#79caff'],[.49,'#83ffe7'],
                           [.6,'#f8ff87'],[.72,'#ffb93b'],[.8,'#ff6b74'],[1,'#ff9f7c00']])bow.addColorStop(f,col);
    c.save();
    c.clip(path('M0 0H1254V188L903 173L636 160L384 188 383 167 342 167 342 199H0Z'));
    c.fillStyle=bow;
    for(let i=0;i<25;i++){
      c.globalAlpha=(.47+.13*cos(t*.6))*Math.min(1,(25-i)/11);
      c.fillRect(0,i*8,1254,8);
    }
    c.restore();
    c.globalCompositeOperation='screen';
    glow(c,341,188,108,79,'#ffecb3',.8);
    c.globalAlpha=.6;
    c.strokeStyle='#e0f4ff8c';c.lineWidth=1;
    c.beginPath();
    for(let j=0;j<92;j++){
      const d=.5+j%6*.15;
      const x=1260-(j*241+t*62*d)%1270, y=(j*79+t*236*d)%455-18;
      c.moveTo(x,y);c.lineTo(x-4*d,y+16*d);
    }
    c.stroke();
    c.restore();
    c.clip(art.glass);
    // Small beads merge into longer trails near the bottom of the glass.
    for(let j=0;j<76;j++){
      const f=(t/(4+j%11)+j*.381)%1, x=475+j*181%310-9*f, y=44+172*f*f;
      const d=(.9+j%5*.46)*sin(f*PI);
      c.fillStyle='#133c5cb0';c.beginPath();c.ellipse(x,y,d,d*1.55,.1,0,turn);c.fill();
      c.fillStyle='#e6feff';c.beginPath();c.arc(x+.2*d,y-.53*d,d*.57,0,turn);c.fill();
      if(j%12===0)star(c,x,y,8*sin(f*PI)**12,'#96e7ff');
    }
  }

  function yamanote(c,t,art) {
    // Two meteors cross the opening above Skytree, clear of the full moon.
    c.save();
    c.clip(art.outsideTrain,'evenodd');
    art.scenery(c);
    c.globalCompositeOperation='lighter';
    for (const [delay,x,y,dx,dy,tint] of [[1.1,779,-28,601,248,'#73daff'],[4.9,984,-54,318,225,'#ffc780']]) {
      const u=(t+delay)%7.8/2.2;
      if (u>=1) continue;
      const power=sin(PI*u);
      c.save();
      c.translate(x-dx*u,y+dy*u);
      c.rotate(-Math.atan2(dy,dx));
      const tail=c.createLinearGradient(0,0,246,0);
      tail.addColorStop(0,'#fffceb'); tail.addColorStop(.23,tint+'be'); tail.addColorStop(1,tint+'00');
      c.globalAlpha=.96*power; c.fillStyle=tail;
      c.fill(path('M0 -3L246 0L0 3Z M18 6L145 4L27 8Z'));
      for (let i=1;i<14;i++) {
        const d=(i*23+u*120)%180;
        c.globalAlpha=power*(1-d/180);
        c.fillRect(d,sin(i*17)*(5+d*.09),6,2.5);
      }
      c.globalAlpha=power;
      glow(c,0,0,34,23,tint,1);
      c.fillStyle='#fffeeb';
      c.beginPath(); c.arc(0,0,5,0,turn); c.fill();
      c.restore();
    }
    c.restore();
    // Office blocks slide across the glass behind the two wiper blades.
    c.save();
    c.clip(art.glass);
    c.clip(path('M930 170H1280V322H930Z M986 322L1057 227L1063 227L995 322Z M1146 322L1226 220L1233 220L1156 322Z'),'evenodd');
    c.globalCompositeOperation='screen';
    c.transform(1,-.056,-.12,1,948,318);
    for (let i=0;i<12;i++) {
      const x=(i*42+t*57)%504-75, y=-35-(i*29)%66;
      const tint=['#60d3fa','#ffa95c','#94f899','#ffe2a5'][i%4];
      glow(c,x+16,y+20,34,66,tint,.22);
      c.fillStyle=tint+'96'; c.fillRect(x,y,32,2);
      for (let j=0;j<4;j++) for (let k=1;k*9<-y;k++) {
        if ((17*i+5*j+3*k)%9<4) c.fillRect(x+8*j,y+9*k,5,3.8);
      }
    }
    c.restore();
  }

  function chuo(c,t,art) {
    // A whole blossom turns on its way down, lands and joins the flower rafts.
    c.save();
    art.scenery(c);
    const petal=path('M0 0C-7 -2 -10 -18 -3 -19L0 -16L3 -19C10 -18 7 -2 0 0Z');
    function bloom(x,y,scale,angle,tilt) {
      c.save(); c.translate(x,y); c.scale(scale,scale*tilt); c.rotate(angle);
      for (let j=0;j<5;j++) {
        c.rotate(turn/5);
        c.fillStyle=j%2?'#ffcedd':'#fff4ec'; c.fill(petal);
        c.fillStyle='#ff789d'; c.fill(path('M0 0Q-4 -4 0 -11Q4 -4 0 0'));
      }
      c.fillStyle='#ffbe59'; c.beginPath(); c.arc(0,0,3,0,turn); c.fill();
      c.restore();
    }
    const age=(t+3.9)%7;
    if (age<3.5) {
      const p=age/3.5;
      c.globalAlpha=Math.min(1,6*p);
      bloom(797-235*p+39*sin(p*turn),351+204*p+17*sin(p*turn),1.35-.45*p,4*p,.75+.24*sin(3*turn*p));
      c.globalAlpha=1;
    }
    c.clip(path('M0 654L399 491L392 472L528 479L818 632L350 724H0Z'));
    if (age>=3.5) {
      const p=age-3.5;
      for (let j=0;j<2;j++) {
        const d=p-j*.32;
        if (d<0||d>2.2) continue;
        c.strokeStyle='#fff8d6'; c.lineWidth=2.8; c.globalAlpha=.84*(1-d/2.2);
        c.beginPath(); c.ellipse(562,555,9+48*d,2+10*d,0,.2,PI*1.82); c.stroke();
      }
      c.globalAlpha=Math.min(1,3.5-p);
      bloom(562-p*21,555+18*p,.9+.08*p,4+p*.55,.75);
    }
    for (let i=0;i<8;i++) {
      const u=(i/8+t/15)%1, d=u*(.6+.4*u);
      const x=466+d*(344*sin(i*4)-195)+25*sin(8*d+i), y=476+291*d;
      const z=.2+1.25*d;
      c.globalAlpha=Math.min(1,u*10);
      c.save(); c.translate(x,y); c.scale(z,z*.6); c.rotate(.26*sin(t*.8+i));
      for (let j=0;j<20;j++) {
        c.save();
        c.translate(128*sin(j*13+i)+12*cos(t+j),27*cos(j*7+i)+5*sin(t+j));
        c.rotate(j+.8*t); c.scale(.5,.62);
        c.fillStyle=j%3?'#ff9fbd':'#fff4fa'; c.fill(petal); c.restore();
      }
      bloom(0,0,1,i+.6*t,1); c.restore();
    }
    c.restore();
  }

  function keiyo(c,t,art) {
    // Stagger three shells above the bay. Drag shortens the sparks as they cool.
    c.save();
    c.clip(art.outsideTrain,'evenodd');
    art.scenery(c);
    glow(c,235,29,510,220,'#291b59',.72);
    c.lineCap='round'; c.globalCompositeOperation='lighter';
    for (const [offset,x,y,r,tint] of [[3.5,122,74,73,'#ff875a'],[1.13,357,69,62,'#78caff'],[5.8,204,46,41,'#ff6ebc']]) {
      const age=(t+offset)%7.2;
      if (age>2.8) continue;
      c.globalAlpha=1;
      if (age<.55) {
        const p=age/.55, h=y+(164-y)*(1-p)**2;
        glow(c,x,h,6,18,tint,p*.9);
        c.fillStyle='#fff6d3'; c.globalAlpha=p; c.fillRect(x-1,h,2,6);
        continue;
      }
      const u=(age-.55)/2.25, power=Math.min(1,.36+u*6)*(1-u*u);
      glow(c,x,y,r*1.45,r*1.45,tint,.33*power);
      for (let i=0;i<36;i++) {
        const angle=i*turn/36+.046*sin(i*41);
        const v=r*(i%3 ? .94 : .59)*(1+cos(i*9)*.088);
        const dx=cos(angle)*v, dy=sin(angle)*v;
        const life=power*(.75+.23*sin(i+7*u));
        c.beginPath();
        for (let j=0;j<=4;j++) {
          const p=Math.max(0,u-j*.047), d=1-(1-p)**4;
          c.lineTo(dx*d+x,dy*d+y+r*.64*p*p);
        }
        c.globalAlpha=life*.83; c.strokeStyle=tint; c.lineWidth=2.2; c.stroke();
        const d=1-(1-u)**4;
        c.fillStyle='#fff6d2'; c.globalAlpha=life;
        c.fillRect(dx*d+x-1.3,dy*d+y+r*.64*u*u-1.3,2.6,2.6);
      }
      // Broken reflections shimmer on the water above the railing.
      c.fillStyle=tint;
      for (let j=0;j<15;j++) {
        const width=7+24*(.5+.5*cos(t*3+6.7*j));
        c.globalAlpha=power*(.66-.03*j);
        c.fillRect(x+12*sin(2*t+j*39)-width/2,251+j*3.6+sin(t*3+j),width,1.9);
      }
    }
    c.restore();
  }

  // 京急本線 • Glass wind bell with a goldfish and a paper strip that trails the swing.
  function keikyu(c,t,art) {
    art.scenery(c);
    c.save();
    const a=.14*sin(t*2.75)+.05*sin(t*4.1+.8);
    c.translate(226,-8);
    c.rotate(a);
    c.lineWidth=2.8;
    c.strokeStyle='#c6331f';c.beginPath();c.moveTo(0,0);c.lineTo(0,66);c.stroke();
    c.translate(0,74);
    const dome=path('M-32 20C-56 -4 -26 -42 0 -40C29 -42 54 -4 32 20Q0 29 -32 20Z');
    const glass=c.createRadialGradient(-15,-20,2,0,-9,45);
    glass.addColorStop(0,'#e3ffffda');glass.addColorStop(.56,'#bcf9ff7a');
    glass.addColorStop(.86,'#18719eb0');glass.addColorStop(1,'#00407ac9');
    c.fillStyle=glass;c.fill(dome);
    c.strokeStyle='#d4fbff';c.lineWidth=1.8;c.stroke(dome);
    c.fillStyle='#f04727';
    c.fill(path('M13 -5C16 6 -5 6 -11 -2Q-19 6 -26 -1L-17 -5L-24 -14Q-14 -14 -10 -5Q7 -17 13 -5Z'));
    c.fillStyle='#482d35';c.beginPath();c.arc(8,-6,1.7,0,turn);c.fill();
    c.fillStyle='#fff';c.fill(path('M-32 -11Q-30 -26 -12 -33Q-27 -22 -28 -12ZM12 -29Q32 -22 33 -6L30 -8Q27 -22 12 -29'));
    c.beginPath();c.ellipse(0,20,32,5,0,0,turn);c.stroke();
    star(c,-26,-23,9+6*sin(3*t),'#fff6cb');
    c.rotate(.38*sin(2.75*t-.8)-.23);
    c.strokeStyle='#502721';c.lineWidth=1.5;c.beginPath();c.moveTo(0,8);c.lineTo(0,58);c.stroke();
    c.fillStyle='#e59935';c.beginPath();c.arc(0,22,5,0,turn);c.fill();
    c.translate(0,55);
    c.rotate(.23*sin(3*t-1.8));
    c.transform(.78+.22*sin(2*t),.04,.12*sin(4*t),1,0,0);
    const strip=path('M-13 0H13V72H-13Z');
    c.fillStyle='#087d9c';c.fill(strip);c.strokeStyle='#efffea';c.stroke(strip);
    c.clip(strip);
    c.fillStyle='#ffe9ab';c.beginPath();c.arc(0,16,5,0,turn);c.fill();
    c.lineWidth=1;
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      c.beginPath();c.arc(i%2?10:-7,47+11*i,10+j*3,PI,turn);c.stroke();
    }
    c.restore();
    const red=.5+.5*cos(PI*t);
    for(const [x,y,p] of [[1155,140,red],[1171,186,1-red]]){
      const lens=c.createRadialGradient(x-2,y-3,0,x,y,10);
      lens.addColorStop(0,'#542531');lens.addColorStop(1,'#0e1321');
      c.fillStyle=lens;c.beginPath();c.arc(x,y,10,0,turn);c.fill();
      c.fillStyle='#fd4635';c.globalAlpha=.86*p;c.fill();
      c.fillStyle='#ffaaa0';c.fillRect(x-4,y-5,3,2);
      c.globalAlpha=1;
      glow(c,x,y,31,31,'#ff4321',.7*p);
    }
  }

  // 羽田空港 • A jet passes above a sheet of shimmering water and spray lifts off the rocks.
  function haneda(c,t,art) {
    c.clip(art.outsideTrain,'evenodd');
    art.scenery(c);
    c.globalCompositeOperation='screen';
    const k=((t+5.7)%29)/29, px=1156-1275*k, py=279-338*k;
    glow(c,px,py,88,31,'#ffe9ac',.35);
    const p=415+290*sin(t*.4);
    c.save();
    c.clip(path('M0 443H1005V507L754 555L585 605L360 653L0 672Z'));
    glow(c,p,493,290,89,'#ffc356',.58);
    for(let i=0;i<175;i++){
      const x=i*577%992+10*cos(i+t*.7),y=449+i*113%206+3*sin(t*1.5+i);
      const intensity=(.5+.5*cos(i*4+t*(1.2+i%5*.3)))**4;
      c.globalAlpha=(.26+.74*Math.exp(-((x-p)**2)/52000))*intensity;
      c.fillStyle='#ffedb3';c.fillRect(x,y,9+i%23,3);
      if(i%8===0)star(c,x,y,16+6*sin(i*3),'#ffda90');
    }
    c.restore();
    for(const [x,y,r,delay] of [[574,615,90,.32],[783,558,109,.17],[870,535,62,.62]]){
      const f=(t/5.8+delay)%1;
      const crest=sin(PI*f)**3;
      glow(c,x,y,r*.78,r*.27,'#defaff',crest*.93);
      c.save();
      c.translate(x,y);c.rotate(-.33);c.scale(r/100,crest*r/100);
      const foam=c.createLinearGradient(0,0,0,-67);
      foam.addColorStop(0,'#87e2ff00');foam.addColorStop(.44,'#bef4ffb8');foam.addColorStop(1,'#fffde8');
      c.fillStyle=foam;
      c.fill(path('M-82 2Q-42 -6 -57 -23Q-39 -15 -33 -11Q-24 -24 -43 -48Q-16 -31 -17 -17Q-6 -42 -14 -53Q-18 -62 -38 -63Q4 -68 14 -26Q30 -48 35 -38Q17 -30 21 -11Q27 -21 61 -22Q46 -13 64 0Z'));
      c.restore();
      for(let i=0;i<85;i++){
        const q=(f+.19*sin(i*39))%1;
        if(q<0) continue;
        const speed=.09+.87*(.5+.5*cos(i*2.1))**3;
        const u=x+r*(sin(i*4.6)*(.18+.58*q)-q*.31);
        const v=y-r*speed*4*q*(1-q)-(u-x)*.24;
        c.globalAlpha=.87*sin(q*PI);
        c.fillStyle=i%3?'#fffdec':'#9ff7ff';
        c.beginPath();c.ellipse(u,v,1+i%3,1+i%4,q*2,0,turn);c.fill();
      }
      c.globalAlpha=1;
    }
    c.globalAlpha=1;
    star(c,px-34,py-8,23*(.5+.5*sin(t*1.9))**3,'#ffe4a1');
  }

  const scenes={hualien,pingxi,alishan,thsr,n700st,tamsui,airport,enoden,shinkansen,
    yamanote,chuo,keiyo,keikyu,haneda};
  return art => {
    const draw=scenes[art.variant==='n700st' ? 'n700st' : art.key];
    if (!draw) return null;
    return (c,t) => {
      c.save();
      draw(c,t,art);
      c.restore();
      // Keep the train's own headlight positions, size and direction.
      c.globalCompositeOperation='screen';
      for (const [x,y,r,stretch=1,angle=0] of art.lamps) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        const width=Math.min(art.w*.038,r*5)*Math.sqrt(stretch);
        glow(c,0,0,width,r*4,'#ffb561',.42);
        glow(c,0,0,width*1.45,r*.27,'#ffe3ab',.54);
        c.restore();
      }
    };
  };
})();
