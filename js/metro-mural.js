/* 月台陶板畫。以車站頁的 slug 編排，轉乘站的不同站碼共用同一幅。
   每列依序是色版、前景、左中右三景。圖案取意自車站導覽，並非實景地圖。 */
'use strict';
const metroMuralScenes={
  // 文湖線
  br01:'松 林 纜車 熊貓 茶山', br02:'青 河 山城 列車 林蔭', br03:'晨 林 樹叢 山城 公寓',
  br04:'藤 街 校舍 醫院 公寓', br05:'青 林 茶山 隧道 樹叢', br06:'松 河 山巒 白鷺 大樹',
  br07:'夜 街 騎樓 夜市 塔樓', br08:'青 街 商辦 校舍 大樹', br09:'暮 街 商辦 列車 塔樓',
  br10:'藤 街 百貨 商辦 百貨', br11:'夜 街 塔樓 列車 商辦', br12:'金 街 校舍 公寓 商辦',
  br13:'青 街 商辦 飛機 塔台', br14:'松 河 校舍 林蔭 山城', br15:'夜 街 塔樓 摩天輪 百貨',
  br16:'金 街 商辦 市集 公寓', br17:'青 街 辦公塔 商辦 林蔭', br18:'松 河 柳樹 涼亭 白鷺',
  br19:'朱 街 市集 騎樓 山城', br20:'青 河 柳樹 錦帶橋 涼亭', br21:'晨 林 公寓 林蔭 山城',
  br22:'藤 街 山城 市集 百貨', br23:'青 河 商辦 列車 辦公塔', br24:'藤 街 商辦 展館 辦公塔',
  // 淡水信義線與新北投支線
  r01:'朱 林 山巒 廟宇 公寓', r02:'暮 林 大樹 一〇一 山巒', r03:'青 街 商辦 一〇一 展館',
  r04:'夜 街 百貨 夜市 一〇一', r06:'松 林 大樹 白鷺 花叢', r07:'金 街 市集 茶壺 老街',
  r08:'青 林 宮殿 紀念堂 宮殿', r09:'晨 林 醫院 涼亭 大樹', r10:'朱 街 辦公塔 車站 快車',
  r11:'藤 林 老街 騎樓 大樹', r12:'晨 街 公寓 市集 騎樓', r13:'暮 街 商辦 隧道 列車',
  r14:'晨 林 花叢 展館 大樹', r15:'夜 街 山巒 龍舟站 夜市', r16:'松 林 花叢 宮殿 山巒',
  r17:'金 林 騎樓 大樹 山城', r18:'青 林 公寓 大樹 醫院', r19:'暮 街 醫院 夜市 山城',
  r20:'金 林 山巒 古厝 大樹', r21:'松 田 柳樹 公寓 白鷺', r22:'晨 林 列車 溫泉 山巒',
  r23:'藤 林 車庫 列車 山巒', r24:'松 林 大樹 山巒 茶山', r25:'暮 河 白鷺 紅橋 廟宇',
  r26:'金 河 柳樹 帆船 山城', r27:'青 河 山巒 白鷺 紅樹', r28:'暮 河 老街 帆船 山巒',
  r22a:'金 河 大樹 溫泉 茶壺',
  // 松山新店線與小碧潭支線
  g01:'松 河 山城 吊橋 柳樹', g02:'青 街 公寓 商辦 山城', g03:'朱 林 列車 隧道 山城',
  g04:'藤 河 百貨 白鷺 柳樹', g05:'夜 街 山巒 夜市 公寓', g06:'青 河 公寓 柳樹 白鷺',
  g07:'松 街 校舍 市集 大樹', g08:'夜 街 辦公塔 夜市 校舍', g09:'朱 街 騎樓 校舍 商辦',
  g11:'金 林 大樹 城門 花叢', g12:'暮 街 百貨 紅樓 夜市', g13:'朱 街 老街 北門 商辦',
  g15:'藤 街 辦公塔 塔樓 商辦', g17:'夜 街 商辦 巨蛋 塔樓', g18:'晨 街 商辦 市集 騎樓',
  g19:'夜 街 夜市 廟宇 紅橋', g03a:'青 河 列車 拱橋 林蔭',
  // 中和新蘆線
  o01:'暮 街 夜市 茶壺 騎樓', o02:'金 街 公寓 列車 商辦', o03:'松 林 大樹 校舍 公寓',
  o04:'晨 街 老街 茶壺 市集', o07:'青 街 百貨 廠房 塔樓', o09:'朱 街 商辦 廟宇 大樹',
  o10:'暮 街 騎樓 市集 辦公塔', o12:'金 河 大橋 老街 茶壺', o13:'夜 河 大橋 夜市 騎樓',
  o14:'晨 街 校舍 球場 商辦', o15:'松 林 列車 白鷺 商辦', o16:'金 林 老街 廟宇 大樹',
  o17:'暮 河 商辦 列車 大橋', o18:'朱 河 老街 廟宇 騎樓', o19:'暮 街 林蔭 校舍 夜市',
  o20:'晨 街 商辦 騎樓 公寓', o21:'青 街 公寓 山城 列車', o50:'夜 街 校舍 夜市 大樹',
  o51:'青 林 公寓 校舍 騎樓', o52:'藤 街 校舍 百貨 商辦', o53:'暮 街 老街 廟宇 市集',
  o54:'朱 街 公寓 車庫 列車',
  // 板南線
  bl01:'青 林 隧道 列車 公寓', bl02:'松 街 山巒 公寓 大橋', bl03:'金 街 騎樓 商辦 公寓',
  bl04:'藤 街 公寓 百貨 騎樓', bl05:'青 街 大樹 醫院 校舍', bl06:'暮 街 涼亭 夜市 廟宇',
  bl07:'夜 街 塔樓 快車 辦公塔', bl08:'青 街 商辦 騎樓 百貨', bl09:'暮 河 柳樹 大橋 公寓',
  bl10:'朱 街 老街 廟宇 夜市', bl13:'金 街 廟宇 市集 廠房', bl16:'晨 街 百貨 林蔭 騎樓',
  bl17:'金 林 廠房 宮殿 巨蛋', bl18:'藤 街 塔樓 百貨 一〇一', bl19:'松 街 公寓 市集 山巒',
  bl20:'朱 街 百貨 市集 老街', bl21:'金 林 山城 商辦 公寓', bl22:'青 街 商辦 快車 塔樓',
  // 環狀線
  y08:'朱 林 古厝 列車 大樹', y09:'青 河 公寓 大橋 林蔭', y10:'藤 街 公寓 列車 山城',
  y12:'金 街 百貨 騎樓 辦公塔', y13:'青 河 廠房 白鷺 商辦', y14:'晨 街 商辦 列車 公寓',
  y15:'暮 街 公寓 塔樓 辦公塔', y17:'松 街 列車 騎樓 百貨', y19:'晨 街 公寓 花叢 百貨',
  y20:'藤 林 廠房 列車 飛機',
  // 淡海與安坑輕軌
  v02:'青 林 樹叢 輕軌 山巒', v03:'金 林 公寓 山城 輕軌', v04:'朱 林 山巒 校舍 林蔭',
  v05:'松 林 山城 茶山 輕軌', v06:'晨 林 公寓 輕軌 林蔭', v07:'青 街 林蔭 商辦 輕軌',
  v08:'藤 林 輕軌 公寓 山巒', v09:'暮 河 輕軌 帆船 公寓', v10:'松 林 商辦 公寓 輕軌',
  v11:'金 林 山巒 輕軌 車庫', v28:'青 河 校舍 帆船 林蔭', v27:'藤 河 白鷺 帆船 紅樹',
  v26:'暮 河 帆船 情人橋 白鷺',
  k01:'晨 林 山巒 輕軌 山城', k02:'朱 林 輕軌 山城 花叢', k03:'松 林 公寓 山城 大樹',
  k04:'金 林 山城 醫院 輕軌', k05:'晨 林 茶山 校舍 山城', k06:'青 河 山城 輕軌 柳樹',
  k07:'金 河 花叢 拱橋 白鷺', k08:'藤 河 校舍 輕軌 大橋',
  // 高雄環狀輕軌
  c1:'松 林 輕軌 車庫 公寓', c2:'金 街 市集 輕軌 騎樓', c3:'青 街 輕軌 大橋 商辦',
  c4:'夜 街 廠房 百貨 摩天輪', c5:'暮 街 百貨 摩天輪 輕軌', c6:'藤 街 塔樓 商辦 八五樓',
  c7:'晨 街 林蔭 辦公塔 八五樓', c8:'青 河 帆船 八五樓 展館', c9:'暮 河 八五樓 帆船 塔樓',
  c10:'金 河 帆船 大橋 八五樓', c11:'夜 河 帆船 拱橋 輕軌', c12:'朱 河 倉庫 帆船 商辦',
  c13:'晨 河 白鷺 倉庫 帆船', c14:'金 林 車站 列車 倉庫', c15:'松 林 林蔭 山巒 展館',
  c16:'朱 街 山城 廟宇 騎樓', c17:'藤 林 山巒 輕軌 公寓', c18:'青 林 車站 林蔭 輕軌',
  c19:'晨 街 輕軌 樹叢 公寓', c20:'藤 林 列車 展館 輕軌', c21a:'晨 林 展館 林蔭 輕軌',
  c21:'松 林 林蔭 輕軌 林蔭', c22:'青 林 林蔭 醫院 辦公塔', c23:'暮 林 校舍 大樹 輕軌',
  c24:'藤 河 花叢 塔樓 拱橋', c25:'朱 林 校舍 輕軌 辦公塔', c26:'青 街 騎樓 公寓 輕軌',
  c27:'金 街 夜市 輕軌 市集', c28:'松 街 輕軌 校舍 廠房', c29:'朱 街 公寓 校舍 騎樓',
  c30:'青 林 列車 展館 大樹', c31:'晨 街 校舍 醫院 輕軌', c32:'暮 林 大樹 花叢 輕軌',
  c33:'松 街 輕軌 公寓 商辦', c34:'金 林 輕軌 校舍 林蔭', c35:'晨 林 林蔭 公寓 輕軌',
  c36:'青 街 公寓 輕軌 市集', c37:'暮 林 廠房 車庫 輕軌',
  // 三鶯線
  lb02:'晨 林 公寓 古厝 山巒', lb03:'松 河 樹叢 山巒 白鷺', lb04:'金 河 古厝 老街 山巒',
  lb05:'青 河 山城 林蔭 騎樓', lb06:'朱 河 老街 廟宇 老街', lb07:'松 林 公寓 林蔭 校舍',
  lb08:'金 街 快車 陶瓶 老街', lb09:'朱 街 老街 陶瓶 茶壺', lb10:'青 街 校舍 公寓 陶瓶',
  lb11:'松 林 柳樹 花叢 公寓', lb12:'藤 街 陶瓶 列車 車庫',
  // 桃園機場捷運
  a4:'暮 街 辦公塔 商辦 塔樓', a5:'朱 街 列車 公寓 老街', a6:'金 林 廠房 列車 山城',
  a7:'松 林 校舍 球場 大樹', a8:'藤 街 公寓 醫院 百貨', a9:'晨 街 公寓 百貨 林蔭',
  a10:'松 田 茶山 古厝 白鷺', a11:'朱 田 古厝 花叢 飛機', a12:'藤 街 塔台 航廈 飛機',
  a13:'暮 街 航廈 飛機 塔台', a14a:'夜 街 飛機 辦公塔 航廈', a15:'金 田 飛機 古厝 塔台',
  a16:'青 田 柳樹 白鷺 古厝', a17:'晨 河 柳樹 展館 大樹', a18:'藤 街 百貨 快車 塔樓',
  a19:'夜 林 塔樓 棒球 球場', a20:'青 田 列車 隧道 公寓', a21:'夜 街 公寓 夜市 百貨',
  a22:'松 河 公寓 柳樹 騎樓',
  // 基隆捷運規劃段
  sb33:'金 河 商辦 大橋 山巒', 'sb13-sb34':'松 河 大樹 列車 公寓', sb14:'青 街 快車 商辦 辦公塔',
  sb15:'晨 街 山城 商辦 騎樓', sb16:'金 林 山城 樹叢 列車', sb17:'松 林 列車 山城 山巒',
  sb18:'藤 林 商辦 廠房 快車', sb19:'青 河 大樹 公寓 山城', sb20:'暮 河 山巒 廠房 大橋',
  sb21:'朱 街 車庫 快車 公寓', sb22:'青 林 山巒 快車 隧道'
};

// 天頂、天際、紙白、日、遠山、半色、墨、套色
const metroMuralInks={
  松:['#7dbdb3','#ffe8b6','#fff3ca','#f8a15b','#9ab99a','#41887a','#103e45','#eb754c'],
  晨:['#94c2d2','#ffdcbf','#fff0da','#ff8273','#c69c9a','#587d89','#2b455e','#dc5857'],
  暮:['#bc6570','#ffd080','#ffe9bc','#fff6d7','#ca7962','#805676','#302f53','#ff8c4b'],
  青:['#448bb3','#f9eac4','#fff4d0','#fca644','#71acb2','#28788d','#123d60','#ed6a3e'],
  藤:['#6e73ac','#ffd7bd','#fff0d7','#fff0b8','#b995ad','#5f6ca0','#2d3460','#ef846d'],
  夜:['#142344','#9a7194','#ffefc8','#ffde81','#665b81','#2f5271','#101f38','#f46554'],
  金:['#f39e59','#ffecb2','#fff5d3','#fff2c7','#dc9a66','#99714c','#253e47','#bb4938'],
  朱:['#db7254','#ffd8a7','#ffeec6','#ffefc1','#d6906c','#965553','#402e38','#e54429']
};

function metroMural(ctx,w,h,st,design){
  const [palette,land,...motifs]=(metroMuralScenes[st.slug]||'青 林 大樹 列車 山巒').split(' ');
  const [sky,haze,paper,sun,far,mid,ink,red]=metroMuralInks[palette];
  const night=palette==='夜',seed=design.seed;
  // 三景各自使用局部座標，地平線在 y=166。只有紙紋、山稜、樹冠與燈火使用固定種子。
  ctx.save();
  ctx.scale(w/768,h/224);
  function rect(color,x,y,width,height){
    ctx.fillStyle=color;ctx.fillRect(x,y,width,height);
  }
  function oval(color,x,y,rx,ry=rx,angle=0){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
  }
  function line(color,width,...p){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);
    ctx.stroke();
  }
  function path(color,d,width=0){
    const p=new Path2D(d);
    if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(p);}
    else{ctx.fillStyle=color;ctx.fill(p);}
  }
  function at(x,y,scale,draw){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);draw();ctx.restore();
  }

  const gradient=ctx.createLinearGradient(0,0,0,148);
  gradient.addColorStop(0,sky);gradient.addColorStop(.81,haze);gradient.addColorStop(1,paper);
  rect(gradient,0,0,768,224);
  const sx=seed%2?250:519,sy=65+seed%26;
  oval(sun,sx,sy,52);
  if(night) for(let i=0;i<44;i++)oval(paper,rnd(seed+i)*768,rnd(seed-i)*75,.44+rnd(i)*.95);
  for(let i=0;i<13;i++){
    const x=rnd(seed+25*i)*800-50,y=23+rnd(seed+23*i)*84;
    rect(paper+'69',x,y,24+rnd(seed+i)*83,2.3);
    rect(paper+'50',x-20,y+4,43,1.3);
  }
  for(let j=0;j<3;j++){
    const x=768-sx-32+j*15,y=40-j*6;
    line(ink,1.8,x-8,y-3,x-3,y-2,x,y+1,x+3,y-3,x+8,y-5);
  }
  for(let j=0;j<2;j++){
    ctx.beginPath();ctx.moveTo(0,172);
    for(let i=0;i<=96;i++){
      const a=seed%61+i*.12+j*3;
      ctx.lineTo(i*8,96+37*j+16*Math.sin(a)+9*Math.sin(a*2.6)+rnd(seed+i)*6);
    }
    ctx.lineTo(768,172);ctx.fillStyle=j?mid:far;ctx.fill();
  }
  if(land==='街'){
    for(let i=0;i<55;i++){
      const y=96+56*rnd(seed+i);
      rect(mid,14*i,y,15,166-y);
      rect(ink+'42',14*i,y+2,5,164-y);
    }
  }
  for(let i=0;i<65;i++)oval(ink,12*i,168,14,6+13*rnd(seed+i));

  function tree(x,y,r,c){
    line(ink,4,x,y,x,y-r*1.8,x+r*.29,y-r*2.36);
    line(ink,2.5,x,y-r*.7,x-r*.6,y-r*1.67);
    oval(c,x,y-r*2,r,r*.84);
    for(let i=0;i<9;i++){
      const a=i*.69;
      oval(c,x+Math.cos(a)*r*.75,y-2*r+Math.sin(a)*r*.62,r*(.28+rnd(seed+i)*.22));
    }
    for(let i=0;i<6;i++)oval((i%3?paper:far)+'91',x+r*(rnd(seed+i*7)-.6),y-r*(2+rnd(seed+i*13)*.84),r*.15,r*.062,i%2?.5:-.5);
  }
  function building(x,width,height,base,face,rows,cols){
    const y=base-height;
    rect(face,x,y,width,height);rect(ink,x+width*.79,y,width*.21,height);
    rect(ink,x-2,y,width+4,3);rect(paper,x,y+3,width*.75,1.7);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const dx=width*.71/cols,dy=(height-9)/rows;
      rect(rnd(seed+13*i+j+x)>(night?.42:.78)?paper:ink,x+4+i*dx,y+7+j*dy,dx*.67,dy*.55);
    }
  }
  function eaves(x,y,size,c){
    at(x,y,size,()=>{
      path(c,'M-110 -18 Q-76 -2 -41 -26 L-32 -37 H32 L41 -26 Q76 -2 110 -18 L94 1 H-94Z');
      path(ink,'M-110 -18 Q-79 1 0 -13 Q79 1 110 -18 L94 3 H-94Z');
      line(paper,2,-93,-8,-60,-6,0,-13,60,-6,93,-8);
      rect(red,-91,3,182,6);
      for(let j=-4;j<=4;j++)rect(paper,j*20-2,4,4,3);
    });
  }
  function stalls(market){
    for(let i=-1;i<=1;i++){
      const x=i*76,y=market?101-Math.abs(i)*14:96+Math.abs(i)*12;
      rect(ink,x-38,y,76,166-y);rect(market?paper:far,x-32,y+7,64,139-y);
      rect(mid,x-32,149,64,12);
      for(let k=0;k<7;k++){
        rect(k%2?paper:red,x-38+k*11,y,11,15);
        oval(k%2?paper:red,x-32.5+k*11,y+15,5.5);
        oval(k%2?red:ink,x-28+k*9,139,4);
      }
    }
  }
  function rail(tram){
    if(!tram){
      for(const x of [-89,66]){
        rect(ink,x,123,17,44);rect(far,x,127,5,39);
        line(ink,7,x-7,127,x+8,139,x+24,127);
      }
      rect(ink,-143,113,286,15);rect(far,-143,115,286,5);
    }
    at(0,tram?160:111,1,()=>{
      for(let i=-1;i<=1;i++){
        const x=i*74;
        rect(paper,x-36,-39,72,36);rect(ink,x-36,-29,72,16);
        rect(tram?red:mid,x-36,-13,72,7);
        for(let j=-2;j<=2;j++)rect(j===-2||j===2?mid:far,x+j*14-5,-26,10,10);
        for(const a of [-22,22])oval(ink,x+a,-3,5);
        rect(ink,x-20,-43,40,4);
      }
      path(ink,'M110 -38 L122 -11 L121 -4 H110Z');
      if(tram&&st.code[0]!=='C')line(ink,3,-18,-43,4,-63,-15,-76,12,-76);
    });
  }
  function motif(name){
    switch(name){
      case '大樹': case '樹叢': case '林蔭': case '紅樹':{
        const r=name==='大樹'?45:name==='林蔭'?34:27;
        for(let i=-2;i<=2;i++){
          const x=i*46;
          const size=name==='林蔭'?.8+.12*i:name==='樹叢'?.6+rnd(seed+i)*.61:1-.21*Math.abs(i);
          tree(x,167,r*size,i%2?mid:ink);
          if(name==='紅樹')for(let k=-2;k<=2;k++)line(ink,3,x,137,x+k*12,167);
        }
        break;
      }
      case '柳樹':
        path(ink,'M-67 168 Q-49 137 -58 91 Q-73 40 -36 53 Q14 36 84 70 Q-61 25 -42 99 Q-26 128 -48 168Z');
        for(let i=-2;i<=2;i++)oval(ink,i*34-9,46+i*i*5,37,24-i*3);
        for(let i=0;i<23;i++){
          const x=-98+i*8,y=42+12*Math.cos(i*.27),length=41+39*rnd(seed+i);
          path(ink,'M'+x+' '+y+'q-17 38 3 '+length,2);
          for(let j=0;j<5;j++)oval(i%3===0?mid:ink,x-5+j*j*.38,y+(j+.5)*length/5,3,11,.42-j*.21);
        }
        break;
      case '花叢':
        for(let i=0;i<12;i++){
          const x=i*18-98,y=74+rnd(seed+i)*75;
          line(ink,3,x,y,x+10,166);
          oval(ink,x+2,y+24,5,14,-.92);
          for(let j=0;j<6;j++)oval(i%3?red:paper,x+Math.sin(j*1.047)*9,y+Math.cos(j*1.047)*9,7);
          oval(i%3?paper:ink,x,y,5);
        }
        break;
      case '山巒': case '茶山': case '山城': case '隧道':
        path(mid,'M-137 155 L-33 71 L-5 77 L38 38 L77 80 L97 76 L146 166 H-137Z');
        path(ink,'M-137 166 L-33 71 L-65 134 L38 38 L12 107 L67 90 L131 166Z');
        if(name==='山城')for(let i=-2;i<=2;i++){
          const h=95-Math.abs(i)*21;
          building(i*38-18,39,h,166,i%2?far:red,Math.ceil(h/18),2);
        }
        if(name==='茶山')for(let i=0;i<6;i++)path(i%2?mid:far,'M-122 '+(133+i*7)+'q119 -74 244 12',4);
        if(name==='隧道'){
          path(paper,'M-61 168 V127 A61 61 0 0 1 61 127 V168Z');
          path(ink,'M-50 168 V127 A50 50 0 0 1 50 127 V168Z');
          line(red,4,-47,166,-7,125,9,125,47,166);
        }
        break;
      case '白鷺':
        path(paper,'M-112 91 Q-54 81 -24 110 Q-23 92 -45 56 L-58 22 Q-8 31 9 80 Q44 21 75 14 Q60 58 20 94 Q53 90 62 73 Q71 58 83 69 L108 74 L80 76 Q44 127 -21 121Z');
        path(ink,'M-112 91 L-34 108 L-69 112Z M82 69 L108 74 L80 76Z');
        oval(ink,77,72,2);
        for(let i=0;i<4;i++)line(mid,1.8,-46+i*8,38+i*4,-21+i*7,82);
        break;
      case '熊貓':
        for(const side of [-1,1]){
          line(ink,6,side*106,168,side*77,31);
          for(let i=0;i<5;i++){
            const x=85+5*i,y=40+i*23;
            oval(ink,side*(x+10),y,6,20,-side*.86);
            oval(mid,side*(x-10),y-5,5,18,side*.66);
          }
          oval(ink,side*49,66,23);
        }
        oval(ink,0,159,75,43);oval(paper,0,103,66,57);
        for(const side of [-1,1]){
          oval(ink,side*29,103,14,21,-side*.56);oval(paper,side*24,97,4);
        }
        oval(ink,0,122,10,6);
        path(ink,'M-11 132 Q0 143 11 132',3);
        break;
      case '纜車':
        line(ink,3,-152,117,261,-35);
        for(const x of [-59,63])at(x,61-x*.368,x>0?1.2:.86,()=>{
          rect(ink,-2,0,4,23);
          path(red,'M-20 19 H20 L30 44 L23 69 H-23 L-30 44Z');
          rect(ink,-21,27,42,25);rect(paper,-17,30,13,17);rect(paper,0,30,17,17);
        });
        break;
      case '公寓': case '商辦': case '辦公塔': case '塔樓': case '醫院':{
        const tall=name==='塔樓'||name==='辦公塔',tower=name==='塔樓';
        for(let i=-1;i<=1;i++){
          const h=(i?i<0?82:62:tall?142:108)+(i?rnd(seed+i)*24:0);
          building(i*67-33,66,h,166,i?far:name==='醫院'?paper:mid,Math.floor(h/16),tower?2:4);
        }
        if(tower)rect(ink,-20,15,40,12);
        if(name==='辦公塔')for(let i=-2;i<=2;i++)rect(paper,i*10,26,2,140);
        if(name==='醫院'){rect(ink,-5,27,10,34);rect(ink,-17,39,34,10);}
        break;
      }
      case '百貨': case '廠房': case '展館': case '車庫': case '航廈':
        building(-99,198,72,166,mid,2,9);
        if(name==='廠房'){
          rect(ink,-88,37,19,60);rect(red,-88,46,19,8);
          for(let j=-3;j<3;j++)path(red,'M'+(j*33)+' 94l33 -23v23Z');
        }else if(name==='車庫'){
          for(let j=-1;j<=1;j++){
            rect(ink,j*65-27,106,54,60);rect(far,j*65-18,130,36,32);
            rect(ink,j*65-13,135,26,12);rect(red,j*65-18,152,36,4);
          }
        }else if(name==='百貨'){
          building(-69,146,57,94,far,2,6);
          for(let j=-1;j<=1;j++)rect(j?red:paper,j*45-22,105,37,51);
        }else{
          path(ink,name==='展館'?'M-114 99L-82 55H72L114 99Z':'M-112 64Q0 121 112 64L102 98H-102Z');
          for(let j=-4;j<=4;j++)line(paper,3,j*23,97,j*21,166);
        }
        break;
      case '校舍':
        building(-98,196,69,166,red,2,8);
        building(-33,66,103,166,red,3,3);
        path(ink,'M-44 65L0 34L44 65Z');
        oval(paper,0,74,15);line(ink,2,0,64,0,74,8,78);
        break;
      case '八五樓':
        line(ink,3,0,8,0,44);
        path(ink,'M-54 166V88L-24 69V34H24V69L54 88V166H17V111H-17V166Z');
        rect(mid,-17,35,34,64);
        for(const x of [-47,-37,-27,27,37,47])rect(mid,x-3,90,6,76);
        for(let y=44;y<90;y+=7)rect(paper,-14,y,28,2);
        for(let y=96;y<166;y+=8)for(const x of [-49,20])rect(far,x,y,29,2);
        building(-97,40,53,166,far,3,3);building(55,39,39,166,red,2,3);
        break;
      case '倉庫':
        for(const x of [-53,53]){
          rect(red,x-50,97,100,69);
          path(ink,'M'+(x-55)+' 99l55 -32l55 32Z');
          for(let k=-1;k<=1;k++){
            rect(ink,x+30*k-11,108,22,47);
            rect(paper,x+30*k-9,111,18,7);
          }
          line(paper,4,x-50,125,x+49,125);
        }
        break;
      case '一〇一':
        rect(ink,-17,131,34,35);rect(ink,-2,4,4,22);rect(ink,-9,19,18,13);
        for(let i=0;i<8;i++)at(0,29+13*i,1,()=>{
          path(ink,'M-24 0H24L18 14H-18Z');path(mid,'M-24 0H4V14H-18Z');
          rect(paper,-23,0,46,2);line(far,2,-17,3,-14,12);
        });
        building(-90,56,62,166,far,3,3);building(31,54,44,166,red,2,4);
        break;
      case '摩天輪':
        line(ink,10,-38,167,0,88,38,167);
        oval(ink,0,88,10);
        for(let j=0;j<20;j++){
          const a=j*Math.PI/10,x=66*Math.sin(a),y=66*Math.cos(a);
          line(j%2?far:paper,1.5,0,88,x,88+y,66*Math.sin(a+.314),88+66*Math.cos(a+.314));
          oval(j%3?red:paper,x,89+y,7);rect(ink,x-5,87+y,10,4);
        }
        break;
      case '夜市': case '市集':
        stalls(name==='市集');
        path(ink,'M-136 17Q0 88 136 17',2.5);
        for(let i=-4;i<=4;i++){
          const x=i*27,y=60-i*i*1.38;
          oval(i%2?red:paper,x,y,11,15);rect(ink,x-6,y-16,12,4);rect(ink,x-6,y+13,12,4);
          line(red,2,x,y+16,x,y+23);
        }
        break;
      case '老街': case '騎樓': case '古厝':
        for(let i=-1;i<=1;i++){
          const x=i*69,y=(name==='古厝'?112:75)+Math.abs(i)*15;
          building(x-34,68,166-y,166,i?mid:red,2,3);
          if(name==='古厝')line(ink,8,x-36,y,x,y-21,x+36,y);
          if(name==='老街'){
            oval(red,x,y,20);oval(paper,x,y-7,8);
            path(ink,'M'+(x-23)+' 166v-15a23 23 0 0 1 46 0v15Z');
          }else rect(paper,x-35,y+29,68,7);
        }
        break;
      case '宮殿': case '紀念堂': case '廟宇': case '涼亭': case '城門': case '北門':{
        const hall=name==='紀念堂',gate=name==='城門'||name==='北門',small=name==='涼亭';
        const wall=hall?paper:small?mid:red;
        if(!small){
          rect(wall,-76,87,152,79);rect(ink,-83,89,166,13);
          for(let j=-3;j<=3;j++)rect(hall?far:paper,22*j-3,102,6,64);
          if(hall||gate){
            rect(wall,-99,124,198,42);rect(ink,-100,117,200,8);
            path(ink,'M-22 168V139A22 22 0 0 1 22 139V168Z');
          }
        }else for(const x of [-60,-36,36,60])rect(ink,x,99,6,67);
        if(name==='北門'){
          building(-62,124,63,112,red,2,5);rect(ink,-70,43,140,11);
        }else{
          eaves(0,small?101:89,small?.77:1,small?red:hall?mid:ink);
          if(!small){
            rect(wall,-41,48,82,14);
            eaves(0,52,.66,hall?mid:red);
          }
          if(name==='廟宇'){
            for(const x of [-84,84])eaves(x,119,.45,red);
            rect(ink,-28,99,56,16);rect(paper,-24,102,48,2);
            for(const x of [-44,0,44]){
              rect(ink,x-13,121,26,45);
              rect(red,x-8,128,16,38);
              oval(paper,x,138,3);
            }
          }
        }
        break;
      }
      case '紅樓':
        building(-84,168,111,166,red,3,7);
        path(ink,'M-99 61L-43 25H43L99 61Z');
        path(red,'M-39 166V58L0 23L39 58V166Z');
        oval(paper,0,67,17);oval(ink,0,67,11);
        path(ink,'M-21 166V122A21 21 0 0 1 21 122V166Z');
        break;
      case '車站':
        building(-106,212,89,166,paper,3,11);
        path(red,'M-119 98L-85 49H85L119 98Z');
        line(ink,7,-119,98,119,98);
        for(let j=-5;j<=5;j++)line(ink,4,j*17,106,j*17,166);
        oval(ink,0,81,17);oval(paper,0,81,14);line(ink,3,0,70,0,81,-7,85);
        break;
      case '溫泉':
        building(-107,214,51,166,red,1,8);building(-67,134,43,115,paper,1,4);
        path(ink,'M-111 115L-75 64L0 47L73 64L111 115H75L64 77L0 65L-64 77L-75 115Z');
        for(const x of [-43,-4,35])path(paper,'M'+x+' 55c27 -24 -22 -21 4 -47',5);
        break;
      case '茶壺': case '陶瓶':{
        const pot=name==='茶壺';
        if(pot)path(ink,'M-38 140Q-112 164 -102 100Q-96 77 -38 106 M38 136Q83 126 94 78',14);
        path(red,pot?'M-65 99H65Q80 158 39 167H-39Q-80 158 -65 99Z':'M-37 29H37Q16 78 46 93Q74 123 33 166H-33Q-74 123 -46 93Q-16 78 -37 29Z');
        rect(ink,pot?-67:-39,pot?91:25,pot?134:78,9);
        if(pot){oval(ink,0,92,46,12);oval(red,0,76,10);}
        for(let j=0;j<3;j++)path(paper,'M-51 '+(109+j*10)+'q49 27 102 0',3);
        break;
      }
      case '巨蛋': case '球場':
        if(name==='巨蛋'){
          oval(ink,0,141,111,84);oval(far,0,137,101,77);
          for(let j=-3;j<=3;j++)line(mid,3,0,60,j*30,136);
        }else for(const x of [-84,84]){
          rect(ink,x,56,6,81);
          for(let j=0;j<12;j++)oval(paper,x+(j%4)*11-14,33+Math.floor(j/4)*11,5);
        }
        rect(ink,-110,119,220,47);rect(red,-107,122,214,8);
        for(let i=-6;i<=6;i++)rect(paper,i*16-6,135,12,19);
        break;
      case '棒球':
        oval(paper,0,93,63);
        for(const x of [-1,1]){
          path(red,'M'+(x*38)+' 43q'+(-x*41)+' 51 0 100',3);
          for(let j=-4;j<=4;j++)line(red,3,x*(10+j*j),93+j*10,x*(24+j*j),89+j*10);
        }
        break;
      case '飛機':
        path(paper,'M-116 72L-88 68L-67 81L-18 70L-77 31L-52 25L16 62L91 47Q125 50 99 61L23 81L-19 143L-41 148L-10 90L-77 99Z');
        path(ink,'M-116 72L-88 68L-67 81L-85 86Z M101 48L92 54L83 54L91 47Z');
        line(red,3,-73,91,79,55);
        break;
      case '塔台':
        building(-100,192,33,166,far,1,10);
        path(paper,'M-25 166L-15 72L-45 30H45L15 72L25 166Z');
        path(ink,'M-45 30H45L32 54H-32Z');rect(red,-23,60,46,8);
        line(ink,3,0,11,0,30);
        for(let j=-2;j<=2;j++)line(mid,3,j*15,35,j*10,51);
        break;
      case '帆船':
        path(paper,'M-7 24L-6 139H-84Q-69 110 -7 24Z');path(red,'M2 59L72 139H2Z');
        path(ink,'M-97 145H99L74 166H-72Z');rect(ink,-5,27,5,121);
        break;
      case '列車': case '輕軌': rail(name==='輕軌');break;
      case '快車':
        path(paper,'M-126 94H18Q47 93 78 113L116 138Q136 159 68 159H-126Z');
        path(ink,'M26 103Q68 98 99 133L59 127Z');
        rect(red,-126,138,187,8);rect(ink,-126,159,254,9);
        for(let j=0;j<8;j++)rect(ink,-122+j*17,110,11,14);
        break;
      case '錦帶橋': case '拱橋': case '紅橋':{
        const c=name==='紅橋'?red:paper;
        const steep=name==='錦帶橋';
        path(ink,steep?'M-116 167Q0 -30 116 167':'M-131 167Q0 11 131 167',16);
        path(c,steep?'M-116 167Q0 -30 116 167':'M-131 167Q0 11 131 167',10);
        for(let j=-8;j<=8;j++){
          const x=j*(steep?14:16),y=(steep?68:89)+j*j*(steep?1.44:1.14);
          line(c,3,x,y,x,y-20);
          if(!steep)line(c,2,x,y,x,159);
        }
        path(c,steep?'M-116 151Q0 -46 116 151':'M-131 151Q0 -5 131 151',3);
        if(!steep)rect(c,-128,151,256,8);
        break;
      }
      case '龍舟站': case '吊橋': case '情人橋': case '大橋':
        if(name==='情人橋'){
          for(let j=0;j<13;j++)line(paper,2,51-j*4,20+j*5,-125+j*21,135);
          line(ink,11,-43,166,52,19);line(paper,6,-43,166,52,19);
        }else if(name==='大橋'){
          for(let j=-2;j<=2;j++)line(paper,4,j*52-26,130,j*52,94,j*52+26,130);
          rect(ink,-130,91,260,7);
        }else{
          for(const x of [-82,82])rect(ink,x-5,38,10,128);
          path(paper,'M-142 134L-82 39Q0 151 82 39L142 134',5);
          for(let j=-6;j<=6;j++)line(paper,2,j*12,94-j*j*1.19,j*12,134);
          if(name==='龍舟站')path(red,'M-138 48Q0 162 138 48L108 128H-108Z');
        }
        rect(ink,-140,130,280,13);rect(paper,-140,130,280,4);
        for(const x of [-84,84])rect(ink,x-5,139,10,27);
        break;
    }
  }
  motifs.forEach((name,i)=>{
    const x=[116,384,652][i],s=i===1?1:.88;
    at(x,166*(1-s),s,()=>motif(name));
  });
  rect(ink,0,166,768,58);
  if(land==='河'){
    rect(mid,0,166,768,58);
    for(let i=0;i<96;i++){
      const x=768*rnd(seed+i),y=166+58*rnd(seed-i);
      rect(i%4?ink:far,x,y,rnd(seed+i*4)*78+2,1+rnd(seed-i*7)*3);
      if(i<24)rect(i%3?paper:sun,sx-55+rnd(seed+i*7)*81,y,6+rnd(i)*50,1.8);
    }
    if(motifs.includes('錦帶橋'))path(paper+'9c','M268 166Q384 252 500 166',7);
  }else if(land==='街'){
    for(let i=0;i<4;i++)rect(i%2?red:far,0,169+i*6,768,i+1);
    for(let j=0;j<15;j++)line(mid,4,j*61,196,j*71-70,224);
  }else if(land==='田'){
    for(let j=0;j<24;j++)line(j%3?far:red,5,230+j*14,168,j*40-96,224);
  }else{
    path(mid,'M0 168Q135 211 375 182T768 189V224H0Z');
    path(far,'M0 192Q200 151 456 205T768 188V225H0Z');
  }
  // 近景枝葉掩住兩端，深色浪線沿牆延伸。
  for(const side of [-1,1]){
    ctx.save();ctx.translate(side===1?0:768,0);ctx.scale(side,1);
    path(ink,'M0 173Q101 191 177 224H0Z');
    for(let i=0;i<16;i++){
      const x=i*8,y=179+i*2.7;
      oval(i%3?ink:mid,x,y,7,14+rnd(seed+i)*27,rnd(seed-i)*1.8-.6);
    }
    ctx.restore();
  }
  for(let i=0;i<380;i++){
    rect(i%2?paper+'37':ink+'24',768*rnd(seed+i*11),224*rnd(seed-i*13),1+rnd(i)*3,1);
  }
  ctx.restore();
}
