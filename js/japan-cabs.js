// 384 × 384 車端貼圖。依車型配置前照燈、尾燈與行先，前後端共用燈座。
function paintJapanCab({x,W=384,H=384,key,display,tail=false,colour,paint,body,rect}){
  const keikyu=['kk600','kk800','kk1000','kk2100'].includes(key);
  const enoden=['e10','e300','e500','e1000'].includes(key);
  if(!keikyu&&!enoden&&!['e233','e233chuo','e235','k201','k205','k209'].includes(key))return false;
  const ink='#101821',white='#f3f3ef',nickel='#a6afb3';
  const box=(c,...points)=>rect(x,c,...points);
  const both=fn=>{fn(-1);fn(1);};
  function grad(y,h,...stops){
    const fill=x.createLinearGradient(0,y,0,y+h);
    stops.forEach((c,i)=>fill.addColorStop(i/(stops.length-1),c));
    return fill;
  }
  function line(c,w,...pts){
    x.beginPath();x.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)x.lineTo(pts[i],pts[i+1]);
    x.lineWidth=w;x.strokeStyle=c;x.stroke();
  }
  function text(str,c,a,b,size,max,style='bold'){
    x.fillStyle=c;x.font=style+' '+size+'px sans-serif';
    x.textAlign='center';x.textBaseline='middle';x.fillText(str,a,b,max);
  }
  function sign(a,b,w,h,str=display,c='#eeeede'){
    box('#0b1218',a-2,b-2,w+4,h+4,5);
    box('#192634',a,b,w,h,4);
    text(str,c,a+w/2,b+h*.54,Math.round(h*.77),w-7);
  }
  function glass(a,b,w,h,r=5){
    box('#0d161c',a-3,b-3,w+6,h+6,r+2);
    x.save();x.beginPath();x.roundRect(a,b,w,h,r);x.clip();
    box(grad(b,h,'#0b1a27','#253f51','#354f5c','#132431'),a,b,w,h);
    box('#19282f99',a,b+h*.82,w,h*.18);
    line('#cde5ff32',2,a,b+h*.82,a+w,b+h*.82);
    // 駕駛台上緣、遮陽簾與側窗反射。
    if(w>200){
      box('#111f30a8',a,b,w,h*.19);
      box('#6398b454',a,b+h*.19,w,2);
      box('#15202cd9',a+w*.57,b+h*.73,w*.31,h*.14,5);
      box('#8197a146',a+w*.59,b+h*.74,w*.26,2);
      box('#18253472',a+w*.89,b,w*.012,h);
    }
    x.translate(a,b);x.transform(1,0,-.39,1,0,0);
    for(const [off,width] of [[.33,.03],[.4,.18],[.96,.08]])box('#caedff16',off*w,0,width*w,h);
    x.restore();
  }
  function wiper(a,b,dx,dy,angle=0){
    line('#a1b6bf',1.8,a,b-2,a+dx,b+dy-2);
    line('#10181e',4,a,b,a+dx,b+dy);
    x.save();x.translate(a+dx,b+dy);x.rotate(angle);
    line('#0b1318',4,-28,0,41,0);x.restore();
    box('#33404b',a-5,b-3,10,6,2);
  }
  // 各燈座在車頭、車尾的位置相同。熄燈時仍保留燈罩和反射。
  function lamp(a,b,w,h=w,red=false,r=h/2){
    const on=red===tail;
    box('#0a1118',a-w/2-5,b-h/2-5,w+10,h+10,r+5);
    box(grad(b-h/2,h,'#c3c8c9','#525958','#929a9c'),a-w/2-3,b-h/2-3,w+6,h+6,r+3);
    box(red?'#4b1f29':'#3e4b51',a-w/2,b-h/2,w,h,r);
    if(on){
      x.save();x.shadowBlur=9;x.shadowColor=red?'#ff3525':'#ffefb2';
      box(red?'#ff4436':'#fffbd9',a-w/2,b-h/2,w,h,r);x.restore();
    }
    box(on?'#fff9':'#d6e9f94d',a-.26*w,b-.31*h,w*.52,h*.17,2);
  }
  const alloy=grad(0,384,'#cfd4d7','#f0f0ef','#bfc6ca','#8c979d');
  function jrModern(){
    const loop=key==='e235',chuo=key==='e233chuo';
    if(loop){
      // 山手線的黃綠色外框和漸層網點。
      box(colour,0,0,384,384);
      box('#5d8426',14,11,356,352,53);
      box(ink,17,9,350,335,48);
      box(colour,16,286,352,64,19);
      for(let row=0;row<12;row++){
        const size=6.7-Math.abs(5.5-row)*1.01;
        for(let i=0;i<29;i++){
          const cx=24+i*12+row%2*6, cy=253+row*6;
          box(row<6?colour:ink,cx-size/2,cy-size/2,size,size);
        }
      }
      box('#9acf43',35,343,314,4,2);
      box('#415059',19,61,346,4,2);
      glass(25,71,334,144,6);
      sign(105,22,174,32);box(colour,105,55,174,2);
      both(s=>{
        lamp(192+s*120,35,15,13,false,3);
        lamp(192+s*120,51,15,5,true,1);
      });
    }else{
      // E233 系中央線兩側橘色，京葉線中間紅色。
      box(white,0,0,384,384);
      box(chuo?colour:white,0,260,384,57);
      x.save();x.beginPath();x.moveTo(14,0);x.lineTo(370,0);
      x.lineTo(337,317);x.lineTo(47,317);x.closePath();x.clip();
      box('#0a1118',0,0,384,260);glass(13,75,358,149);
      box(chuo?white:colour,0,260,384,57);x.restore();
      both(s=>{
        lamp(192+s*121,46,15,15,false,chuo?3:7);
        lamp(192+s*88,46,14,16,true,2);
      });
      sign(120,28,144,36);
      text('JR',white,319,248,16,25,'italic bold');
      box(alloy,0,317,384,67);box('#d4dadd',9,352,366,4);
    }
    wiper(215,222,-72,-27);wiper(297,222,-72,-27);
  }
  function keiyo(){
    const blue=key==='k201';
    if(key==='k209'){
      box(white,0,0,384,384);
      box(ink,15,20,354,238,30);glass(21,85,342,146,13);
      sign(114,34,156,36);
      wiper(183,220,-74,-34);wiper(288,220,-74,-34);
      box(colour,0,270,384,46);text('JR',white,327,294,22,34,'italic bold');
      box(ink,19,323,346,41,11);
      both(s=>{
        lamp(192+s*104,344,22,15,false,3);lamp(192+s*134,344,19,14,true,2);
      });
      return;
    }
    // 京葉線 205 系採用新製車圓燈車頭，201 系為青 22 號全車塗裝。
    box(blue?colour:alloy,0,0,384,384);
    box(ink,10,14,364,219,23);
    glass(20,36,99,141,11);
    glass(135,blue?97:36,229,blue?80:141,10);
    sign(blue?249:151,36,blue?109:150,36);
    wiper(195,177,27,-35,-1.57);wiper(316,177,-27,-35,-1.57);
    text('JR',white,310,207,34,59,'italic bold');
    if(blue){
      for(let i=0;i<10;i++)line('#195876',2,103+i*18,249,113+i*18,265);
      line('#155778',3,90,266,293,266);
      both(s=>{lamp(187+s*31,56,24);lamp(192+s*153,341,17,17,true);});
    }else{
      box(colour,0,259,384,57);
      box(nickel,113,241,158,6,2);
      both(s=>{lamp(192+s*143,288,28);lamp(192+s*143,340,18,18,true);});
    }
  }
  function keikyuFront(){
    const local=key==='kk800',modern=key==='kk1000';
    box(paint,0,0,384,384);
    box(local?white:body,14,26,356,254,22);
    if(local){
      // 800 形的單燈夾在兩塊方向幕之間，正面沒有貫通門。
      sign(28,42,111,46,'普通');sign(245,42,111,46);
      box('#161e23',148,35,88,60,9);lamp(192,65,26,18,false,4);
      glass(27,105,330,119,13);
      wiper(101,239,-36,-45,-1.57);wiper(291,239,36,-45,-1.57);
      both(s=>lamp(192+s*155,301,20,11,true,3));
      for(let i=0;i<2;i++)box('#690e1e',27,347+i*10,330,3);
      return;
    }
    box('#0c131a',14,24,356,189,26);
    box('#0c131a',14,159,356,66);
    const top=modern?89:38;
    glass(27,top,104,214-top);glass(148,top,210,214-top);
    line('#596165',2,20,213,20,345,139,345,139,34);
    sign(88,41,208,35);
    wiper(75,218,25,-40,-1);wiper(326,214,-72,-14);
    const series=key.slice(2);
    text(series,ink,286,247,42,137,'italic bold');
    for(let i=0;i<4;i++)box(body,211,235+i*7,145,2);
    both(s=>{
      lamp(192+s*147,59,modern?16:23,16,false,modern?7:4);
      lamp(192+s*(modern?124:120),308,modern?27:47,modern?10:17,true,8);
    });
  }
  function enodenFront(){
    box(body,0,0,384,384);
    if(key==='e300'){
      box(paint,0,0,384,77);box(paint,0,246,384,138);
      glass(28,101,71,125,3);glass(119,101,146,125,3);glass(285,101,71,125,3);
      wiper(197,231,-41,-37);
      // 305 號朝藤澤，355 號朝鎌倉。
      const towardsKamakura=/鎌倉|Kamakura/i.test(display);
      sign(129,253,126,30);text(towardsKamakura!==tail?'355':'305',white,192,324,23,73);
      both(s=>{lamp(192+s*115,303,25);lamp(192+s*115,340,18,11,true,1);});
      return;
    }
    if(key==='e10'){
      const gold='#e9be50';
      box(paint,0,0,384,68);box(paint,0,243,384,141);
      box(gold,0,238,384,11);box(gold,0,361,384,4);
      glass(8,72,25,147,11);glass(351,72,25,147,11);
      glass(50,64,284,154,17);
      x.beginPath();x.moveTo(44,81);x.quadraticCurveTo(192,33,340,81);
      x.lineTo(340,48);x.lineTo(44,48);x.fillStyle=paint;x.fill();
      x.beginPath();x.moveTo(44,81);x.quadraticCurveTo(192,33,340,81);
      x.strokeStyle=gold;x.lineWidth=4;x.stroke();
      sign(109,10,166,35);wiper(127,234,67,-26);
      box(body,34,258,316,90,18);box(paint,37,261,310,84,16);
      both(s=>{
        for(const v of [-1,1]){
          x.save();x.translate(192+s*149,303+v*39);x.scale(-s,-v);
          x.beginPath();x.moveTo(0,14);x.quadraticCurveTo(16,12,13,0);
          x.moveTo(1,1);x.quadraticCurveTo(9,0,7,9);
          x.lineWidth=3;x.strokeStyle=body;x.stroke();x.restore();
        }
        lamp(192+s*101,314,16,16,true);
      });
      lamp(192,289,31);return;
    }
    const classic=key==='e1000';
    if(classic){
      box(paint,0,236,384,18);box(paint,0,271,384,81);
    }else{
      box('#418e86',0,0,384,43);
      box(grad(245,139,'#268278','#0e5145','#063b30'),0,245,384,139);
      box('#d0b864',0,258,384,4);
    }
    glass(16,50,352,166,15);
    both(s=>box('#111d25',190+s*(classic?97:47),51,4,164));
    sign(139,57,106,33);
    wiper(167,230,classic?-45:57,classic?-54:-26);
    both(s=>{
      if(classic)box('#172c29',192+s*142-43,298,86,53,3);
      lamp(192+s*(classic?128:100),324,classic?30:23);
      lamp(192+s*(classic?166:137),classic?324:335,classic?13:12,classic?19:12,true,classic?2:6);
    });
  }
  x.save();
  x.scale(W/384,H/384);
  if(keikyu)keikyuFront();
  else if(enoden)enodenFront();
  else if(key.startsWith('k'))keiyo();
  else jrModern();
  const shade=x.createLinearGradient(0,0,384,0);
  for(const [offset,c] of [[0,'#08182555'],[.055,'#ffeaca25'],[.15,'#fff0'],[.85,'#fff0'],[.95,'#e1f7ff2a'],[1,'#09203555']])shade.addColorStop(offset,c);
  box(shade,0,0,384,384);
  x.restore();
  return true;
}
