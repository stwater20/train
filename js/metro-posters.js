/* Shared artwork for the backlit posters. The real services are printed on
   the signs. No external image, font, network request or per-frame work. */
'use strict';
function metroPoster(ctx,w,h,site,font){
  const c=ctx, flight=site==='airplane';
  const ink=flight?'#102e50':'#073e43', red=flight?'#cb4033':'#d92e1c', cream='#fff7df';
  const path=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d));};
  const box=(x,y,a,b,col,r=0)=>{
    c.fillStyle=col;
    if(r&&c.roundRect){c.beginPath();c.roundRect(x,y,a,b,r);c.fill();}
    else c.fillRect(x,y,a,b);
  };
  const oval=(x,y,a,b,col)=>{
    c.beginPath();c.ellipse(x,y,a,b,0,0,2*Math.PI);c.fillStyle=col;c.fill();
  };
  const shade=(x,y,u,v,...colors)=>{
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  };
  function text(str,x,y,size,color,limit,face=font,weight=800){
    c.font=weight+' '+size+'px '+face;c.fillStyle=color;c.fillText(str,x,y,limit);
  }
  function skies(){
    box(0,0,1152,480,shade(0,0,0,377,'#71c4dc','#bce6e6','#ffe7bd','#ffb286'));
    oval(929,183,128,128,shade(0,62,0,308,'#ff7650','#ffb062'));
    // A white speed trail leads the eye from the lettering to the aircraft.
    path('M381 298 L749 175 L751 184 Z M501 275 L753 187 L754 191 Z','#fffbebcc');
    path('M427 333 Q565 298 621 304 Q670 310 727 282 L820 219 L930 293 L1152 252 V413 H427Z','#729bb0');
    path('M557 341 Q725 316 871 187 L924 187 Q1020 282 1152 302 V403 H557Z',
      shade(825,195,882,337,'#8b7999','#525984','#223e68'));
    path('M871 187 L924 187 Q959 222 1001 249 L950 232 L966 251 L919 216 L933 247 L904 222 L884 263 L889 225 L843 269 L862 231 L809 258 L838 224 L807 238Z','#fff6dc');
    path('M887 191 L923 187 Q955 220 1001 249 L950 232 L966 251 L919 216 L933 247 L904 222 L902 201Z','#ffc7a5');
    path('M549 326 Q727 320 793 290 L768 309 L856 284 L820 307 L918 290 L863 319 L1031 308 L1152 324 V362 H549Z','#49668a');
    for(const [x,y,s] of [[1114,170,1],[733,257,.55],[1038,283,.75],[596,83,.52]]){
      c.save();c.translate(x,y);c.scale(s,s);
      path('M-108 8 Q-66 3 -52 0 Q-43 -13 -21 -8 Q3 -48 30 -13 Q62 -17 72 0 L119 6Z','#fff9e9da');c.restore();
    }
    box(0,333,1152,147,shade(0,333,0,476,'#54a8b4','#2a637d',ink));
    for(let i=0;i<46;i++)box(640+(i*91)%515,339+(i*17)%108,12+i%7*8,2,i%3?'#b8e6dd65':'#ffddb899');
    path('M1152 292 L1098 321 L1060 317 L962 351 L882 368 L991 381 L1152 369Z','#233e5d');
    path('M1152 372 L1074 385 L1090 392 L963 404 L892 410 L853 431 L767 449 L691 480 H1152Z',ink);
    box(0,0,760,333,shade(0,0,730,0,'#fff3d6','#ffefd4','#ffefd4e6','#fff2d500'));
    path('M0 331 H530 Q618 329 697 356 L845 391 L663 413 L747 449 L633 480 H0Z',ink);
    // Swept wings, nacelle, reflected belly and a row of cabin windows.
    c.save();c.translate(833,145);c.rotate(-.24);
    path('M-19 -15 L-146 -102 L-128 -108 L-110 -103 L64 -15Z','#759ab1');
    path('M-20 -15 L-146 -102 L-114 -101 L64 -15Z','#e1edf2');
    path('M-198 -6 L-228 -99 L-196 -97 L-126 -6Z',ink);
    path('M-211 -94 L-196 -97 L-126 -6 L-148 -10Z','#d74639');
    oval(-193,-63,11,11,cream);
    path('M-231 -14 Q-172 -19 121 -22 Q163 -24 182 -10 Q214 -2 214 9 Q212 23 139 25 L-126 24 Q-195 8 -231 -14Z',
      shade(0,-22,0,26,'#ffffff','#fffdf2','#d5e3e9','#7293ae'));
    path('M-229 -14 Q-150 12 91 12 L122 17 Q-136 27 -192 6Z','#d93d34');
    path('M153 -15 L166 -15 L178 -8 L160 -7Z M145 -15 H150 L156 -7 H145Z',ink);
    for(let j=-132;j<139;j+=10)if(Math.abs(j-18)>7)box(j,-6,5,7,ink,2);
    path('M-175 -7 L-249 -29 L-257 -27 L-210 0 L-156 6Z','#d4e4ea');
    path('M41 5 L-91 84 L-128 87 L-40 6Z','#8aa4b7');
    path('M40 4 L-91 79 L-128 87 L-46 5Z','#f9f9ee');
    path('M-128 87 L-117 77 L-93 75 L-99 81Z',red);
    path('M30 15 L73 16 L83 39 L49 38Z','#7e94a4');
    box(31,29,67,33,shade(0,29,0,62,'#385878',ink,'#18324a'),14);
    oval(94,45,11,17,'#e6e6d9');oval(95,45,8,14,'#15263b');oval(96,45,2,4,'#a9c6d1');
    c.restore();
  }
  function drinks(){
    box(0,0,1152,480,cream);
    oval(1019,237,338,338,'#f7ad36');
    oval(998,223,262,262,'#ffcf55');
    path('M0 339 H680 Q790 338 931 319 L1152 290 V480 H0Z',ink);
    oval(914,426,225,24,'#032f33');
    // Three illuminated display shelves. Shear the cabinet front to expose
    // the enamel side, coin slot and recessed collection tray.
    c.save();c.translate(803,42);c.transform(1,.044,0,1,0,0);
    path('M-67 22 L0 0 V383 L-67 350Z','#961d21');
    path('M-58 30 L-17 18 V360 L-58 339Z','#b52020');
    box(-3,0,286,384,shade(0,0,276,0,'#e9291b','#fa4828','#d22219'),9);
    box(8,5,265,3,'#ff9268');
    box(12,20,253,216,'#8c211f',7);
    box(16,24,245,208,'#f5fef1',4);
    const inks=['#ff7135','#4ba480','#0c6aa2','#e8b131','#d53037','#144562','#66bedd'];
    for(let row=0;row<3;row++){
      const y=26+row*68;
      box(18,y,241,47,shade(0,y,0,y+47,'#b3e1df','#fffdeb','#def2e6'));
      box(17,y+46,243,6,'#9dc6ce');box(17,y+52,243,15,'#174357');
      for(let i=0;i<8;i++){
        const x=24+i*29, col=inks[(i+3*row)%7], bottle=(i+row)%3===0;
        if(bottle){box(x+5,y+4,11,11,col,2);box(x+3,y+3,15,5,ink,2);}
        box(x,y+(bottle?12:16),21,bottle?34:30,col,4);
        box(x,y+23,21,12,cream);oval(x+10,y+29,5,5,col);
        box(x+2,y+17,3,25,'#ffffff65');
        box(x+1,y+56,19,7,'#66ecf8',4);box(x+4,y+57,13,3,'#e5fbff',1);
      }
    }
    box(15,250,111,43,'#fff7db',5);text('COLD',29,282,29,red,88,'Arial');
    box(154,247,106,58,'#751e20',6);box(158,251,98,49,'#253c42',5);
    box(165,258,45,18,'#091c20');text('100',172,272,15,'#85ffb8',31,'monospace');
    box(165,285,46,6,'#b5c4c1');oval(235,270,13,13,'#d0d7c8');box(233,260,4,20,ink);
    box(39,318,194,46,'#831b19',8);box(43,321,186,38,'#172d38',6);
    box(49,324,174,23,'#33545a',3);box(49,324,174,4,'#56818a');c.restore();
    // Foil rims, printed labels and condensation on the foreground soda.
    c.save();c.translate(720,310);c.rotate(-.25);
    box(-68,-111,136,222,'#55baba',17);
    box(-68,-90,136,172,'#fff9dc');
    oval(0,-31,39,39,'#f45a32');
    path('M-68 5 L-47 -16 L-22 7 L10 -24 L30 -5 L45 -15 L68 4 V81 H-68Z',ink);
    path('M-68 22 Q-44 36 -22 22 T24 22 T68 22 V81 H-68Z','#188e97');
    text('汽 水',-50,69,39,cream,102);
    box(-68,-104,136,206,shade(-68,0,68,0,'#05394960','#ffffff55','#ffffff00','#ffffff17','#04384180'),12);
    for(const y of [-109,109]){
      box(-58,y-4,116,9,shade(-58,0,58,0,'#a4b9bd','#ffffff','#72969b','#eff3e5'),4);
    }
    for(const [x,y] of [[-46,-61],[47,12],[39,21],[-50,46],[40,-32],[-35,-46]])oval(x,y,3,4,'#ffffffbf');
    c.restore();
    c.save();c.translate(649,89);c.rotate(.3);
    oval(0,5,43,39,'#9b5527');oval(0,0,43,39,'#e48d24');oval(0,0,37,33,'#ffdb65');
    text('100',-29,10,31,'#995328',59,'Arial');c.restore();
    for(const [x,y] of [[729,168],[591,305],[1099,57]]){
      c.save();c.translate(x,y);path('M0 -22 L5 -5 L17 0 L5 5 L0 22 L-5 5 L-17 0 L-5 -5Z',x===591?red:cream);c.restore();
    }
  }
  c.save();c.scale(w/1152,h/480);c.textAlign='left';c.textBaseline='alphabetic';
  c.beginPath();c.rect(0,0,1152,480);c.clip();
  if(flight)skies();else drinks();
  box(65,62,56,7,red);
  text(flight?'3D FLIGHT SIMULATOR':'3D VENDING MACHINE SIMULATOR',137,75,25,ink,440,'Arial',700);
  text(flight?'飛向日本':'販賣機模擬器',57,221,flight?125:87,ink,flight?501:531);
  text(flight?'從松山、桃園起飛，飛越富士山':'投一枚硬幣，做一罐自己的汽水',64,291,34,ink,527,font,600);
  text(flight?'airplane.sectools.tw':'vending-machine.sectools.tw',64,425,flight?56:44,cream,flight?606:571,'Arial');
  c.restore();
}
