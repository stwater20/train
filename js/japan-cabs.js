// 車端座標 384 × 384。實車照見 art/rolling-stock 及圖鑑 k201、k205、k209。
// 發光點在繪製燈具時一起登記，使車尾與車頭即使共用燈罩也各自點燈。
function paintJapanCab({x,W=384,H=384,key,display='',tail=false,colour,paint,body,rect,emit,yellow=false,service='普通',signs}){
  const keikyu=['kk600','kk800','kk1000','kk2100'].includes(key);
  const enoden=['e10','e300','e500','e1000'].includes(key);
  if(!keikyu&&!enoden&&!['e233','e233chuo','e235','k201','k205','k209'].includes(key))return false;
  const ink='#0c1117',white='#f8f8f2';
  const box=(...args)=>rect(x,...args);
  const pair=(offset,fn)=>{fn(192-offset,-1);fn(192+offset,1);};
  const path=d=>typeof d==='string'?new Path2D(d):d;
  function draw(c,d,width=0){
    if(width){x.strokeStyle=c;x.lineWidth=width;x.stroke(path(d));}
    else{x.fillStyle=c;x.fill(path(d));}
  }
  function clip(d,fn){x.save();x.clip(path(d));fn();x.restore();}
  function panel(a,b,w,h,r){
    const p=new Path2D();p.roundRect(a,b,w,h,r);return p;
  }
  function grad(a,b,u,v,...stops){
    const fill=x.createLinearGradient(a,b,u,v);
    stops.forEach((c,i)=>fill.addColorStop(i/(stops.length-1),c));
    return fill;
  }
  const vertical=(y,h,...stops)=>grad(0,y,0,y+h,...stops);
  const metal=(y,h)=>vertical(y,h,'#656f76','#dce2dc','#7c8585','#343c42','#aeb5b6');
  function line(c,w,a,b,u,v){
    x.beginPath();x.moveTo(a,b);x.lineTo(u,v);x.lineWidth=w;x.strokeStyle=c;x.stroke();
  }
  function text(str,c,a,b,size,max,style='bold'){
    x.fillStyle=c;x.font=style+' '+size+'px sans-serif';
    x.textAlign='center';x.textBaseline='middle';x.fillText(str,a,b,max);
  }
  // Run the reflected skyline and overhead equipment across adjacent panes.
  // The driver's desk stays on the right as viewed from outside the train.
  function glazing(d,y,b,tint='#476579'){
    const p=path(d),h=b-y;
    draw('#ebf2f579',p,7);draw(ink,p,5);
    clip(p,()=>{
      box(vertical(y,h,'#0a141f','#192b3c',tint,'#1b303f','#0b151f'),0,y,384,h);
      x.translate(0,y);x.scale(1,h/160);
      box('#0c1d2b88',0,0,384,28);
      if(enoden){
        draw('#091d2087','M0 88Q21 57 43 65T87 80L106 79L116 87L133 88L147 99L193 102Q255 95 289 107Q324 79 384 71V160H0Z');
        draw('#e1eed754','M93 96L189 111L251 110M131 101L171 105M211 108L292 107',1);
      }else{
        draw('#0c1d2b66','M0 101L17 87H31V77H58V86H71V48H90V88H105V74H118V96L180 112L201 99L262 87L304 105V86H317V70H359V83H384V160H0Z');
        draw('#12253499','M19 0L32 160M29 0L36 160M24 52L118 24L77 34L33 98M29 88L118 71',1.3);
      }
      draw('#93b6c839','M24 146V40H121V146M36 138V54H108V138M136 141V51H189V141M213 97V54H237V97',1.6);
      box('#121c26b0',115,0,14,160);
      box('#101c26ce',270,64,45,67,8);
      box('#0c151f',209,119,148,26,5);
      line('#738d9596',2,216,120,353,120);
      box('#0e1922',0,143,384,18);
      line('#b9dfed32',1.8,0,144,384,144);
      draw('#b2e5f80e','M0 42Q162 3 384 37V111Q187 87 0 123Z');
      draw('#9dd0d71c','M332 0L292 160H358L382 0ZM153 0L118 160H127L163 0Z');
      x.save();
      if(keikyu)x.transform(-1,0,-.55,1,407,0);
      else if(enoden)x.translate(14,-38);
      draw('#000d1a75','M-4 139Q115 100 231 -7M-4 147Q138 93 240 -7M169 165Q281 103 388 58M194 167Q271 131 384 73M31 16L374 105',1.15);
      x.restore();
      draw('#d5f2ff44','M0 25Q168 9 384 29',1);
      box(vertical(0,160,'#03081ab3','#0c1c2429','#0915201c','#060a15a8'),0,0,384,160);
    });
    draw('#10151ba6',p,1.2);
  }
  function wiper(a,b,u,v,angle,len=77){
    x.save();
    line('#04071196',5,a+2,b+3,u+2,v+3);
    line('#0a0e13',4,a,b,u,v);
    line('#909896',1,a,b-1,u,v-1);
    line('#0b1014',1.6,a-5,b,u-1,v-3);
    x.translate(u,v);x.rotate(angle);
    line('#11171b',3,-len*.49,0,len*.51,0);
    line('#a6b1b1',.8,-len*.49,-1,len*.51,-1);
    draw('#0f161a','M-22 0L-8 -3H8L22 0',1.5);
    x.restore();
    box(ink,a-5,b-3,10,7,2);box('#8b9493',a-2,b-2,4,4,2);
  }
  function sign(a,b,w,h,str=display,fg='#e2e8eb',bg='#0b131a'){
    if(key!=='e300'&&str!=='K4')signs?.push([a,b,w,h]);
    box(ink,a-1,b-1,w+2,h+2,3);
    box(bg,a,b,w,h,2);
    text(str,fg,a+w/2,b+h*.53,h*.76,w-5);
    box(vertical(b,h,'#adc9fc22','#8ca9d508','#0003'),a,b,w,h,2);
  }
  // 鍍鉻燈圈、反光杯與燈芯分層，未亮的尾燈保留深紅色玻璃。
  function lamp(a,b,w,h=w,red=false,r=h/2){
    const on=red===tail,u=a-w/2,v=b-h/2;
    box('#02060bba',u-2.3,v-1.8,w+4.6,h+5.5,r+2.3);
    box(metal(v-1,h+2),u-1.5,v-1.5,w+3,h+3,r+1.5);
    const lens=x.createRadialGradient(a,b-h*.06,0,a,b,Math.max(w,h)*.55);
    const colors=on?(red?['#ffc6a6','#ff523a','#ec1418','#850b16']:['#fff','#fffef4','#ffedc0','#a57746']):
      red?['#53151e','#2c0f1c','#450c19','#130f18']:['#333f49','#182126','#798789','#1b2731'];
    colors.forEach((c,i)=>lens.addColorStop(i/3,c));
    box(lens,u,v,w,h,r);
    clip(panel(u,v,w,h,r),()=>{
      for(let col=0;col<w;col+=3.4)box(on?'#91472f25':'#e0eacf20',u+col,v,.65,h);
      if(!on)box('#020c1db0',u,v,w,h*.36);
      else box(red?'#ff5d37a0':'#fffef4b5',a-w*.21,b-h*.21,w*.42,h*.42,2);
      line(on?'#ffffffc9':'#cee6f299',1.2,u+w*.15,v+h*.31,u+w*.68,v+h*.17);
    });
    if(on)emit?.(a,b,Math.min(w,h)*.55,red);
  }
  function ledTail(a,b,w,h){
    box('#0a0d14',a-w/2-1,b-h/2-1,w+2,h+2,1.5);
    box(tail?'#dd1611':'#241722',a-w/2,b-h/2,w,h,1);
    if(!tail)return;
    for(let i=-1;i<=1;i++)for(let j=-3;j<=3;j++){
      box('#ffb388',a+i*3-1,b+j*2.5-1,2,2);
    }
    emit?.(a,b,w*.56,true);
  }
  function badge(a,b,w){
    x.save();x.translate(a,b);x.scale(w/54,w/54);
    draw(white,'M0 13H6V17Q6 22 13 22T20 17V0H43C55 0 58 16 46 18L54 28H45L32 12H43C49 12 49 6 43 6H27V18Q27 28 13 28T0 18Z');
    x.restore();
  }
  function sill(b,w){
    box('#111b2399',192-w/2,b,w,5,1);
    line('#b4bec5aa',1,192-w/2,b,192+w/2,b);
    pair(w*.38,a=>box('#121920',a-3,b-1,6,6,1));
  }
  function jrModern(){
    const loop=key==='e235',chuo=key==='e233chuo';
    if(loop){
      // E235-0 的尾燈在行先 LED 兩端，和上方兩組白燈分開。
      box(colour,0,0,384,384);
      box(vertical(318,66,'#d8f89888','#4567298f','#a4dc4930','#192b139c'),0,318,384,66);
      const frame=panel(12,9,360,343,[49,49,45,45]);
      draw('#ebf8b994',frame,4);
      clip(frame,()=>{
        box(vertical(318,35,'#48602c','#3c5f19','#7abb2e','#6c9c2d'),0,0,384,384);
        box(ink,0,0,384,323);
        box(colour,0,268,384,55);
        // Complementary half-tones meet on the same square grid.
        for(let j=0;j<16;j++){
          const size=.8+Math.min(j,15-j)*.53;
          for(let i=0;i<42;i++){
            const a=9+i*9+((j<8?j:j+1)%2)*4.5,b=234.25+j*4.5;
            box(j<8?colour:ink,a-size/2,b-size/2,size,size);
          }
        }
        line('#c9fa9285',2,0,322,384,322);
        glazing(panel(20,64,344,143,8),64,207,'#29484e');
        box('#1a262e',0,52,384,5);line('#9bb3c869',1,8,53,376,53);
        sign(111,19,162,27,display,'#d8eaff');
        line(colour,2,117,45,267,45);
        pair(124,a=>lamp(a,34,15,14,false,2));
        pair(88,a=>ledTail(a,33,11,22));
        text('09','#b6ced4',43,194,12,28);
        sill(224,206);
      });
    }else{
      // E233-0／5000：中央線橘色在兩側，京葉線紅色在中間。
      box(white,0,0,384,384);
      box(chuo?colour:white,0,254,384,56);
      const face='M16 21Q192 -19 368 21Q366 103 340 310H44Q18 103 16 21Z';
      clip(face,()=>{
        box(vertical(0,254,'#222833','#050d19','#0c111b','#161b1e'),0,0,384,254);
        box(chuo?white:colour,0,254,384,56);
        glazing(panel(21,66,342,119,4),66,185,chuo?'#16577a':'#577789');
        box('#04143d96',18,66,348,19);
        if(!chuo)box(vertical(70,25,'#29436c','#7b9fac8c'),122,70,228,25);
        text(chuo?'T4':'502','#cde1de',59,176,12,31);
        sign(118,24,52,28,chuo?'快速':'各駅停車',white,chuo?'#a33225':'#174b8b');
        sign(171,24,93,28,display);
        pair(123,a=>lamp(a,38,15,14,false,chuo?3:7));
        pair(87,a=>ledTail(a,38,12,19));
        sill(213,310);
        text('EAST JAPAN RAILWAY COMPANY',white,262,246,6,96);
        badge(316,232,24);
      });
      box(vertical(310,74,'#b9bec2','#91979b','#acb2b5','#6e767b','#474d53'),0,310,384,74);
      box(metal(342,7),23,342,338,7,2);
      if(chuo)pair(162,a=>box(metal(349,30),a-7,349,14,30,2));
    }
    const dy=loop?14:0;
    wiper(226,212+dy,154,194+dy,.017,102);
    wiper(307,212+dy,238,194+dy,.017,99);
    line('#606d71',1.6,308,211+dy,346,152+dy);
  }
  function keiyo(){
    const blue=key==='k201';
    box(blue?colour:white,0,0,384,384);
    if(key==='k209'){
      const mask='M22 48Q22 23 43 21Q192 -1 341 21Q362 23 362 48V209Q362 242 333 242H51Q22 242 22 209Z';
      draw(ink,mask);
      draw('#52616b','M25 46Q25 24 43 23Q192 1 341 23Q359 24 359 46',2);
      sign(139,24,106,31,display,'#ffc282');
      glazing(panel(27,71,330,134,5),71,205);
      box(vertical(73,42,'#0a2148','#18356633'),28,73,328,42);
      text('34','#bccfe8',64,88,15,30);
      wiper(211,221,152,194,.04,104);wiper(302,221,225,194,.04,91);
      box(colour,0,254,384,46);badge(314,268,29);
      const housing='M30 306H354Q365 306 362 316L357 336Q355 343 347 343H37Q29 343 27 336L22 316Q19 306 30 306Z';
      draw('#bac2c4',housing,4);draw(ink,housing);
      pair(105,(a,s)=>{
        box('#272a2c',a-19,310,39,29,3);
        lamp(a,324,22,18,false,4);lamp(a+s*34,324,19,15,true,3);
      });
      box(metal(349,5),29,349,326,5);
      return;
    }
    if(blue){
      // 201 系 K4：青 22 號通體塗裝，中央兩顆高燈與低位外側尾燈。
      draw('#d7f0ff77','M10 44Q10 24 36 21Q192 -2 348 21Q374 24 374 44V230Q374 240 364 240H20Q10 240 10 230Z',4);
      draw('#192127','M10 44Q10 24 36 21Q192 -2 348 21Q374 24 374 44V230Q374 240 364 240H20Q10 240 10 230Z');
      glazing('M22 52Q22 38 34 37L105 26Q122 23 122 40V179H22Z',26,179,'#586a70');
      glazing(panel(143,99,219,80,8),99,179,'#586a70');
      sign(41,105,36,22,'K4',ink,white);
      sign(260,39,97,39,display,white,'#26312f');
      pair(32,a=>lamp(a,47,24));
      wiper(200,187,176,153,1.56,55);wiper(310,187,277,153,1.56,55);
      badge(279,197,49);
      sill(252,210);sill(345,84);
      pair(152,a=>{
        line('#184658',3,a-10,309,a+10,309);
        line('#c7f3ff99',1,a-10,307,a+10,307);
        lamp(a,344,21,21,true);
      });
      box(metal(365,12),337,365,14,12,2);
      return;
    }
    // 205 系京葉線新製車。左右燈座均嵌在紅帶內，紅色尾燈朝外。
    const mask='M17 49Q17 24 41 22Q192 -4 343 22Q367 24 367 49V238Q367 256 351 258Q192 285 33 258Q17 256 17 238Z';
    draw('#95999d',mask,4);draw(ink,mask);
    glazing('M25 50Q25 30 45 29L122 20V192H25Z',21,192,'#536b72');
    glazing('M143 20Q251 13 336 29Q359 30 359 51V192H143Z',20,192,'#536b72');
    box('#161e26a6',26,23,96,65);
    sign(147,34,35,36,'普通',white,'#a62837');
    sign(184,34,80,36);
    wiper(190,205,223,165,1.56,66);wiper(305,205,273,165,1.56,66);
    badge(274,215,52);sill(224,142);
    box(colour,16,290,352,41,6);
    pair(116,(a,s)=>{
      box('#53162594',a-43,290,86,41,6);box(colour,a-42,291,84,39,5);
      lamp(a-s*18,310,21);lamp(a+s*18,310,17,17,true);
    });
  }
  function keikyuFront(){
    const local=key==='kk800',steel=key==='kk1000'&&!yellow,express=key==='kk2100';
    const destination=/羽田|Haneda/.test(display)?'羽田空港':display;
    const up=/品川|京急蒲田|Shinagawa|Kamata/i.test(display)!==tail;
    const number=local?(up?'820-6':'820-1'):steel?(up?'501-6':'501-1'):
      yellow?(up?'064':'057'):express?(up?'80':'73'):(up?'608-8':'608-1');
    box(paint,0,0,384,384);
    if(local){
      // 800 形：無貫通門。兩塊卷幕、中央單燈、獨立外凸尾燈。
      const frame='M23 62Q23 45 39 42Q192 19 345 42Q361 45 361 62V246Q361 260 347 260H37Q23 260 23 246Z';
      draw('#4c111d',frame,3);draw(white,frame);
      sign(36,51,105,40,'普通',white,'#263139');
      sign(243,51,105,40,destination,ink,white);
      box(ink,150,43,84,48,10);lamp(192,67,24,18,false,3);
      glazing(panel(33,104,318,113,11),104,217,'#455460');
      wiper(122,236,73,176,1.53,77);wiper(277,236,326,176,1.6,77);
      text(number,'#777c7e',80,246,17,63);
      pair(144,a=>{
        box('#670e1a',a-15,279,30,32,7);
        box(paint,a-14,278,28,27,6);lamp(a,292,17,10,true,2);
      });
      for(const y of [350,363]){
        box('#68111c',28,y,328,4,2);line('#ffd9b961',1.3,28,y-1,356,y-1);
      }
      return;
    }
    // 1057 編成為鋁合金車，沿用大面玻璃和長燈座；1501 為不鏽鋼車。
    const mask='M13 62Q13 38 44 32Q192 9 340 32Q371 38 371 62V228H13Z';
    draw('#601a20a8',mask,3);draw(ink,mask);
    if(steel){
      glazing(panel(25,90,99,124,2),90,214);
      glazing(panel(145,90,215,124,2),90,214);
      box('#233b5acd',151,91,205,50);
      line('#becfe6b8',2,151,140,355,140);
      draw('#efefe255','M318 91H347Q317 138 313 214H292Q300 140 318 91Z');
      sign(92,42,78,33,'普通');sign(174,42,134,33,destination);
      wiper(68,225,106,160,1.55,89);
      wiper(240,222,305,204,-.07,91);
      pair(145,a=>{
        box('#36373b',a-16,51,32,25,5);
        lamp(a,64,14,19,false,6);
      });
    }else{
      glazing('M25 69Q25 48 49 47L124 38V222H25Z',39,222,'#293e51');
      glazing('M146 37Q246 32 337 47Q361 50 361 69V222H146Z',37,222,'#2d495b');
      box('#0a1323ad',28,55,96,46);box('#0a1323ad',147,46,211,55);
      sign(151,49,54,30,service,white,service==='快特'?'#01523d':'#17253f');
      sign(210,49,94,30,destination);
      wiper(322,219,346,203,-.06,35);
      pair(145,a=>lamp(a,65,23,17,false,4));
    }
    const ivory=steel?'M13 228H371Q365 285 339 285H45Q19 285 13 228Z':
      'M13 228H371V274Q371 285 360 285H24Q13 285 13 274Z';
    draw(body,ivory);
    draw('#fffed554','M23 51V360H137V22',1.6);
    draw('#16121b','M22 52V358H136V23',1.25);
    text(number,'#242a30',83,271,steel?16:18,80,'italic bold');
    // 京急的斜體車系字樣有三道橫向鏤空，非車號。
    x.save();x.translate(281,255);x.transform(1,0,-.27,1,0,0);
    const size=steel?37:49;
    x.font='900 '+size+'px sans-serif';x.textAlign='center';x.textBaseline='middle';
    x.strokeStyle='#111219';x.lineWidth=1.8;x.strokeText(key.slice(2),0,0,steel?101:127);
    text(key.slice(2),'#111219',0,0,size,steel?101:127,'900');
    for(const y of [-9,0,9])box(body,-74,y,148,steel?1.65:2.3);
    x.restore();
    pair(122,(a,s)=>{
      const w=steel?32:59,h=steel?13:23;
      box('#56131478',a-w/2-4,322-h/2-4,w+8,h+8,h);
      box(paint,a-w/2-3,322-h/2-3,w+6,h+6,h);
      box(ink,a-w/2,322-h/2,w,h,h/2);
      lamp(a+s*w*.14,322,w*.48,h*.68,true,h*.24);
      box(service==='快特'&&!tail?'#ffc784':'#636568',a-s*w*.29-2,322-h*.28,4,h*.56,1);
    });
  }
  function enodenFront(){
    const kamakura=/鎌倉|Kamakura/i.test(display)!==tail;
    box(body,0,0,384,384);
    if(key==='e300'){
      // 305 編成的方向板為藤澤至鎌倉的區間板，355 號朝鎌倉。
      box(paint,0,0,384,77);box(paint,0,247,384,137);
      box('#041b1877',0,73,384,3);
      for(const [a,w] of [[23,83],[119,146],[278,83]]){
        box('#614423',a-3,93,w+6,142);
        box('#efe2c8',a,96,w,139);
        glazing(panel(a+6,103,w-12,124,1),103,227,'#7c7364');
        line('#f0e1c4',2,a,231,a+w,231);
      }
      wiper(189,234,144,201,.63,58);
      pair(185,a=>{
        for(const y of [87,151,218]){
          box('#75543b',a-5,y,10,5,1);line('#f4daab',1,a-5,y,a+5,y);
        }
      });
      box('#11291e96',131,253,122,30,3);
      sign(134,251,116,25,'藤沢－鎌倉',white,'#232339');
      text(kamakura?'355':'305','#132d2a',192,318,23,67);
      text(kamakura?'355':'305',white,192,316,23,67);
      pair(116,a=>{
        box(metal(279,36),a-17,280,34,36,16);
        lamp(a,297,25);
        box('#0d1c17',a-13,321,26,23,2);
        lamp(a,332,20,12,true,2);
      });
      return;
    }
    if(key==='e10'){
      // 10 形車頂行先箱、弓形窗、金邊花飾、單一高位圓燈。
      const gold='#e9bf4d';
      box(paint,0,0,384,49);box(paint,0,240,384,144);
      box('#10244e',0,228,384,14);
      box(gold,0,230,384,10);box(gold,0,358,384,5);
      glazing(panel(5,61,25,152,9),61,213);
      glazing(panel(354,61,25,152,9),61,213);
      glazing('M50 72Q192 29 334 72V215H50Z',53,215,'#2b494b');
      const arch='M40 73Q192 23 344 73V32H40Z';
      draw(paint,arch);draw(gold,'M40 73Q192 23 344 73',3);
      box('#0d193a',102,3,180,45,3);
      sign(116,6,152,26,display,white,'#14151c');
      text(/鎌倉|Kamakura/i.test(display)?'KAMAKURA':'FUJISAWA',white,192,38,11,139);
      wiper(133,235,196,207,-.09,87);
      draw(body,panel(36,251,312,94,18),2.8);
      for(const v of [-1,1])pair(150,(a,s)=>{
        x.save();x.translate(a,298+v*41);x.scale(-s,-v);
        draw(body,'M-1 17C-7 10 7 6 5 15Q5 20 2 16M17 -1C10 -7 6 7 15 5Q20 5 16 2M3 3L13 13',2.2);
        draw(body,'M5 5Q-5 -5 12 4L21 12Q9 9 5 5M5 5Q-5 -5 4 12L12 21Q9 9 5 5');
        x.restore();
      });
      pair(106,a=>{
        box('#0711229e',a-18,291,34,43,18);
        box(metal(293,32),a-15,293,30,31,15);
        lamp(a,308,19,19,true);
      });
      box('#06133196',165,257,49,58,23);
      box(metal(255,46),169,255,46,46,23);
      lamp(192,278,32);
      return;
    }
    if(key==='e1000'){
      // 淺橄欖色雙帶，左右折角玻璃，外側方尾燈在凹座內。
      box(paint,0,238,384,24);box(paint,0,278,384,72);
      glazing('M22 77Q22 63 39 58Q192 22 345 58Q362 63 362 77V210Q362 225 348 225H36Q22 225 22 210Z',42,225,'#3f5b4d');
      pair(91,a=>{
        box('#0f1b1fc9',a-2,49,5,176);
        line('#a6bcb395',1.5,a+2,51,a+2,225);
      });
      box('#07181870',104,60,177,66);
      box('#e0f0dc26',287,65,72,156,6);
      sign(130,56,124,32,display,'#ddeddc','#142323');
      wiper(183,231,132,180,.71,68);
      box('#34432e5e',107,295,70,30);
      box(paint,108,296,68,28);
      text(kamakura?'1051':'1001','#575954',142,311,20,61);
      pair(149,(a,s)=>{
        box(vertical(305,45,'#172018','#554f3e','#857c54'),a-34,305,68,45,2);
        lamp(a-s*12,327,29);
        lamp(a+s*19,327,13,19,true,1);
      });
      return;
    }
    box('#549187',0,0,384,43);
    box(vertical(242,142,'#338877','#297966','#1a5946','#104434','#093321'),0,242,384,142);
    box('#daba66',0,254,384,5);
    glazing('M25 75Q25 60 40 60Q192 48 344 60Q359 60 359 75V202Q359 218 344 218H40Q25 218 25 202Z',55,218,'#357373');
    box('#04162188',36,63,314,36,6);
    sign(139,66,106,28,display,'#efdea5','#142b2f');
    wiper(128,243,212,199,.018,115);
    text(kamakura?'551':'501',white,280,281,23,66);
    box('#082f2075',0,297,384,87);
    pair(99,(a,s)=>{
      box('#06211a',a-19,301,38,38,16);
      lamp(a,320,22);lamp(a+s*35,334,12,12,true);
    });
  }
  x.save();
  x.scale(W/384,H/384);x.lineJoin='round';x.lineCap='round';
  if(keikyu)keikyuFront();
  else if(enoden)enodenFront();
  else if(key.startsWith('k'))keiyo();
  else jrModern();
  // Broad ambient reflection only. The curved shell and edge shading are in picture-train.
  box(vertical(0,384,'#070b1244','#ddefff0a','#fff0','#ffdba10c','#0f152536'),0,0,384,384);
  x.restore();
  return true;
}
