// Reference images and estimated controls in docs/kanto-fleet.md.
// Each dial uses its own texture so a change in BC never redraws the dashboard.
const box=(c,x,y,w,h,r,color)=>{
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
};
const dot=(c,x,y,r,color)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
};
const blend=(c,y,h,...colors)=>{
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
};
const text=(c,s,x,y,size,color,w=340)=>{
  c.textBaseline='middle';c.textAlign='center';c.font='bold '+size+'px sans-serif';
  c.fillStyle=color;c.fillText(s,x,y,w);
};
const steel='#bbc7c6',black='#0e161d',rim='#39434b',pale='#ecf3ed';
function plan(k){
  if(k==='n700s')return {body:'#a4a8a9',dual:true,bullet:true,
    faces:[['bc',-619,111,118],['atc',-218,141,188],['route',218,139,178],['train',557,125,157]],
    handles:[-447,32]};
  if(k.startsWith('kk')){
    const old=k==='kk800';
    return {body:old?'#81584a':'#878589',cover:old?'#362d2a':'#343337',keikyu:true,old,
      faces:[['status',-496,120,132],['speed',-228,120,168],['bc',107,120,155],
        old?['clock',-56,145,100]:['train',454,125,161]],handles:[old?432:-56]};
  }
  if(k==='k201'||k==='k205')return {body:'#749187',cover:'#273d39',dual:true,
    faces:[['bc',-230,122,163],['speed',-29,123,174],['status',277,123,135]],handles:[-482,500]};
  const screen=k==='e235'||k.startsWith('e233');
  return {body:k==='e235'?'#aeb8bd':'#919ca1',cover:'#292c32',screen,jr:true,
    faces:[['bc',-367,121,148],['speed',-180,121,170],['clock',22,166,85],
      ['train',284,123,161],['status',651,124,91]],handles:[-593]};
}
function fastener(c,x,y){
  dot(c,x,y+1,5,'#ffffff42');dot(c,x,y,5,'#0c1014');
  dot(c,x,y,3.6,blend(c,y-4,8,'#dadcda','#5b656b'));
  box(c,x-2.5,y-.9,5,1.8,0,'#222930');
}
function grille(c,x,y,w,h){
  box(c,x-w/2-3,y-h/2-4,w+6,h+8,4,'#090f1540');
  for(let a=-w/2;a<=w/2;a+=9)for(let b=-h/2;b<=h/2;b+=9){
    dot(c,x+a,y+b+1,3,'#ffffff28');dot(c,x+a,y+b,3,'#080b10');
  }
}
function button(c,x,y,r,color){
  dot(c,x+2,y+3,r+4,'#06090c80');
  dot(c,x,y,r+4,blend(c,y-r,2*r,steel,rim,'#0a0f13',steel));
  dot(c,x,y,r+1,'#070b0f');dot(c,x,y,r-1,color);
  dot(c,x,y,r-1,blend(c,y-r,2*r,'#fff8','#fff0','#0005'));
  dot(c,x-r*.34,y-r*.52,r*.2,'#ffffff70');
}
// N700S public cab view, https://www.traicy.com/posts/20201112188172/
// The real hood wraps around the seat. Flatten the three glass surfaces
// facing the camera to preserve legibility in the short mobile viewport.
function bulletFascia(c,p){
  const silver=blend(c,-66,172,'#363c46','#d3d2c9','#777b7e','#43484d');
  const shell=blend(c,-272,262,'#e2e4df','#a9aeb3','#6a717a','#34383e');
  const cowl=(d,col)=>{
    c.beginPath();
    c.moveTo(-875+d,8);c.lineTo(-770+d,-189);
    c.bezierCurveTo(-738+d,-261+d,-665,-259+d,-496,-263+d);
    c.bezierCurveTo(-245,-272+d,440,-270+d,672-d,-229+d);
    c.quadraticCurveTo(752-d,-216+d,771-d,-170);
    c.lineTo(832-d,8);c.closePath();c.fillStyle=col;c.fill();
  };
  cowl(0,shell);
  cowl(8,blend(c,-259,238,'#787b7b','#454a4c','#24282c'));
  cowl(13,blend(c,-249,240,'#0a0b0f','#17181b','#2a2b2f','#101316'));
  // Non-reflective black display surrounds, angled end bays.
  box(c,-422,-248,429,232,9,blend(c,-255,230,'#101115','#232527','#0a0a0c'));
  box(c,13,-244,387,245,3,blend(c,-217,225,'#232427','#413f41','#191b1c'));
  box(c,407,-215,292,219,3,blend(c,-213,211,'#18191d','#343436','#101014'));
  for(const [kind,x,y,h] of p.faces){
    if(kind==='bc')continue;
    const w=h*384/224;
    box(c,x-w/2-8,-y-h/2-7,w+16,h+17,5,blend(c,-227,191,'#020407','#676965','#adb2ae'));
    box(c,x-w/2-6,-y-h/2-5,w+12,h+13,4,'#06080a');
    for(const side of [-1,1])for(const dy of [-1,1])fastener(c,x+side*(w/2+12),-y+dy*h*.44);
  }
  for(let i=0;i<10;i++)box(c,-373+32*i,-36,28,19,1,'#323437');
  for(const x of [-521,-474]){
    box(c,x-19,-191,38,153,4,'#090b0e');
    box(c,x-13,-182,25,132,2,blend(c,-180,133,'#686960','#a7ac99','#e6e9db'));
    for(let y=0;y<18;y++)box(c,x-13,-176+y*7,y%3?6:13,1,0,'#2b3232');
  }
  const lamp=c.createRadialGradient(-619,-226,0,-619,-226,64);
  lamp.addColorStop(0,'#ffffdda6');lamp.addColorStop(.3,'#ffe9b447');lamp.addColorStop(1,'#fff8d000');
  box(c,-684,-247,130,78,18,lamp);
  box(c,-640,-228,42,16,8,'#626363');box(c,-631,-226,24,11,5,'#fffbdb');
  text(c,'BC',-620,-35,16,steel);
  // Knurled control bank, car count placard and pocket-watch clip.
  box(c,-417,-12,427,63,4,blend(c,-12,63,'#939393','#464649','#1b1d21'));
  box(c,-26,-227,47,113,5,'#080a0c');
  for(let i=0;i<6;i++)box(c,-21,-220+i*17,37,12,1,i<2?'#772b25':'#483934');
  button(c,-4,-80,25,'#14805a');
  box(c,381,-147,19,58,2,'#d1a94b');
  for(let i=0;i<5;i++)box(c,387,-139+i*10,7,6,0,'#574129');
  button(c,765,-87,23,'#00a282');
  // Window light falls across the uncluttered worktop up to the low
  // black selector beside the master controller.
  box(c,-900,0,1800,201,1,blend(c,0,190,'#46494d','#bfc1c2','#dbdbd8','#393e43'));
  const side=c.createLinearGradient(-900,0,900,0);
  ['#050917b0','#ffffff10','#faf7ef16','#02061058'].forEach((v,i)=>side.addColorStop(i/3,v));
  box(c,-900,0,1800,189,0,side);
  for(const x of [-710,-417,8,707])box(c,x,0,3,155,0,'#373e48');
  box(c,732,9,109,62,12,blend(c,9,61,'#151920','#333b41','#939897'));
  for(let y=0;y<5;y++)box(c,742,15+8*y,84,4,2,'#171b20');
  // The brake handle pivots on a recessed horizontal quadrant.
  c.save();c.translate(-446,47);c.scale(1,.39);
  c.lineWidth=63;c.beginPath();c.arc(0,0,122,Math.PI*.63,Math.PI*1.05);
  c.strokeStyle='#34373d';c.stroke();
  for(let i=0;i<10;i++){
    c.save();c.rotate(-.08-i*.095);
    box(c,-148,-2,i%4?19:29,5,1,i===9?'#ee7152':'#e3decf');c.restore();
  }
  dot(c,0,0,46,'#222830');dot(c,0,0,41,'#8e9598');dot(c,0,0,35,'#252a31');
  c.restore();
  for(const x of [-375,-294,-211,-128,-48])button(c,x,12,14,'#edeadf');
  box(c,-110,20,59,23,2,'#086544');text(c,'16両',-80,32,18,pale);
  for(const x of [44,224]){
    box(c,x-54,3,108,111,5,'#2e3135');
    box(c,x-51,5,102,107,3,silver);
    box(c,x-34,9,68,98,3,'#060911');
    for(let j=0;j<6;j++)box(c,x+37,14+j*15,9,3,1,'#252729');
  }
  box(c,206,12,36,49,8,blend(c,12,50,'#1f252d','#4d5660','#171a20'));
  box(c,188,-7,73,40,12,blend(c,-7,40,'#a4a7ad','#252932','#11161a'));
  // Housing for the cab telephone.
  box(c,-824,-27,90,118,7,'#252b31');
  box(c,-811,-33,65,115,13,blend(c,-33,121,'#a4a6a6','#eeebdd','#b3aea8'));
  box(c,-819,-32,82,32,8,'#dad9d2');box(c,-819,52,82,35,8,'#dcdad3');
  // Moulded coiled lead casts a short shadow on the desk.
  dot(c,-741,114,13,'#32373c');dot(c,-741,114,9,'#10151b');
  for(let i=0;i<21;i++){
    const x=-750+71*Math.sin(i*.144),y=64+i*2.4;
    for(const dy of [4,0]){
      c.beginPath();c.ellipse(x,y+dy,7,10,-.4,0,Math.PI*2);
      c.lineWidth=4;c.strokeStyle=dy?'#2928308c':'#e7e6d9';c.stroke();
    }
  }
}
function fascia(c,p){
  c.clearRect(0,0,1800,512);c.save();c.translate(900,308);
  if(p.bullet){bulletFascia(c,p);c.restore();return;}
  const silver=blend(c,-60,100,'#252c30',steel,'#7f8c90','#454d55','#262d35');
  const hood=blend(c,-244,232,'#090c10',p.cover,p.cover,'#15181e','#0c1014');
  const soft=p.jr||p.dual;
  box(c,-900,-76,1800,286,1,p.body);
  // Rolled hood, recessed instrument bays and a lip casting a shadow on the shelf.
  box(c,-821,-252,1642,258,p.jr?22:41,blend(c,-252,252,p.body,p.cover,'#1c2329'));
  box(c,-814,-248,1628,247,p.jr?19:35,blend(c,-248,246,soft?'#d2d6d6':'#878582',p.cover,'#141920'));
  box(c,-793,-237,1586,228,p.jr?11:28,hood);
  box(c,-783,-237,1566,37,10,blend(c,-237,37,'#030507e0','#070b1000'));
  for(const x of [-777,777]){
    for(const y of [-195,-61])fastener(c,x,y);
  }
  for(const [kind,x,y,h] of p.faces){
    if(p.screen&&(kind==='speed'||kind==='bc'))continue;
    const monitor=kind==='train';
    const w=monitor||kind==='status'?h*384/224:h;
    box(c,x-w/2-14,-y-h/2-10,w+28,h+26,8,'#080c11');
    box(c,x-w/2-12,-y-h/2-8,w+24,h+20,7,blend(c,-230,220,'#494e51','#20232b','#34373b'));
    for(const sx of [-1,1])for(const sy of [-1,1])fastener(c,x+sx*(w/2+5),-y+sy*(h/2+1));
    if(monitor){
      box(c,x-w/2-5,-y-h/2-6,w+10,h+12,4,black);
      for(let i=-4;i<=4;i++)box(c,x+i*25-9,-y+h/2+6,18,7,2,i===-4?'#7fb76c':'#54606c');
    }
  }
  if(p.screen){
    box(c,-480,-231,424,224,6,blend(c,-231,224,'#06090c','#424852'));
    box(c,-473,-223,410,205,3,black);
    box(c,-467,-217,398,192,1,'#11212c');
    for(const x of [-461,-80])for(const y of [-212,-29])fastener(c,x,y);
  }
  if(p.jr){
    button(c,22,-71,22,'#efe4af');
    grille(c,-700,-143,45,63);
    grille(c,-556,-145,36,54);
    box(c,451,-197,65,139,5,'#11171b');
    button(c,483,-165,18,'#a92e26');
    text(c,'防護無線',483,-114,12,steel);
    for(let j=0;j<3;j++)box(c,464+j*15,-99,9,22,1,j===0?'#dbdbc7':'#586066');
  }else if(p.keikyu){
    grille(c,-693,-119,54,81);
    if(p.old)grille(c,552,-114,81,63);
    else{
      // The divider to the right of the pressure gauge separates the monitor.
      box(c,235,-233,30,214,5,blend(c,-234,217,'#141419','#555458','#141419'));
      grille(c,692,-119,45,81);
      button(c,-56,-166,12,'#bbb9ac');
    }
  }else{
    for(const x of [-503,493])grille(c,x,-149,63,54);
    button(c,99,-152,17,'#e7cd99');button(c,99,-91,17,'#903522');
  }
  // Powder-coated shelf. Diffuse window light fades towards the side walls.
  box(c,-900,-22,1800,235,0,p.body);
  box(c,-900,-22,1800,235,0,blend(c,-22,235,'#05070ba8','#f6f5e90d','#ffffff33','#ffffff60','#0009','#080910a2'));
  const side=c.createLinearGradient(-900,0,900,0);
  ['#01050b65','#ffffff05','#fff6dd20','#ffffff03','#03080d70'].forEach((c,i)=>side.addColorStop(i/4,c));
  box(c,-900,-22,1800,235,0,side);
  for(const x of [-773,-386,385,762]){
    box(c,x,-20,3,136,0,'#141a2094');box(c,x+3,-19,2,136,0,'#ffffff56');
    for(const y of [-1,91])fastener(c,x+16,y);
  }
  // Two discrete banks, leaving each master controller a clear sweep.
  const switches=(x,labels)=>{
    box(c,x-11,-11,labels.length*44+19,99,6,'#10151b74');
    box(c,x-9,-10,labels.length*44+14,94,5,'#30353b');
    for(let j=0;j<labels.length;j++){
      const a=x+j*44;
      box(c,a,-5,39,82,2,'#12171a');
      box(c,a+4,0,31,36,2,'#e0e0d4');text(c,labels[j],a+19,18,12,'#20262a',30);
      box(c,a+4,43,31,31,3,silver);box(c,a+7,45,25,22,2,j===0?'#84352d':'#53585c');
      box(c,a+7,45,25,5,1,'#c5c6be');
    }
  };
  switches(p.jr?-336:p.dual?-332:-657,['灯','照明','前照','切換']);
  switches(p.jr?481:p.dual?163:p.old?606:441,['放送','連絡','確認']);
  if(p.jr){
    box(c,89,-8,263,83,5,'#494f52');box(c,94,-6,252,74,4,'#11171c');
    box(c,102,6,231,57,2,blend(c,6,57,'#838485','#acaeb3'));
    box(c,125,27,162,45,6,'#0007');box(c,259,22,36,49,6,black);
    box(c,121,17,175,21,7,blend(c,17,21,'#0f161b','#414549','#14191b','#04080b'));
    button(c,391,37,18,'#277954');
  }else{
    button(c,p.keikyu?137:7,36,20,'#ce3528');
    button(c,p.keikyu?205:74,36,13,'#ece5cd');
  }
  for(const x of p.handles){
    box(c,x-92,-13,184,145,9,'#06090f55');
    box(c,x-83,-15,166,133,8,silver);
    box(c,x-77,-10,154,124,5,'#14191e');
    box(c,x-33,-2,66,103,6,'#020408');
    for(const dir of [-1,1])for(let j=0;j<10;j++)
      box(c,x+dir*53-10,3+j*10,j===5?23:17,4,1,j===5?'#f1d796':j===0?'#b62d2c':'#c9cdd2');
  }
  box(c,-900,121,1800,79,3,blend(c,121,77,'#12161a','#383e42','#171c23','#0c0f13'));
  for(const x of [-705,-251,216,689])fastener(c,x,141);
  c.restore();
}
const gaugeAngle=(clock,f)=>clock?f*Math.PI*2-Math.PI/2:(.81+1.38*f)*Math.PI;
function printGauge(c,max,meter,lit,style,ink){
  const display=style.screen&&meter!=='clock';
  const ivory=!style.keikyu&&!style.bullet&&meter!=='clock';
  const face=display?'#a9d4ba':ivory?(lit?'#ecd9ac':'#e4e5d8'):'#12151a';
  c.translate(112,112);
  if(!display){
    dot(c,0,0,111,black);dot(c,0,0,107,blend(c,-105,210,steel,rim,black,steel));dot(c,0,0,101,black);
  }
  dot(c,0,0,97,face);
  const clock=meter==='clock',ticks=clock?60:meter==='bc'?30:max===160?80:max===120?60:50;
  for(let i=clock?1:0;i<=ticks;i++){
    const a=gaugeAngle(clock,i/ticks);
    c.save();c.rotate(a);box(c,i%5?84:76,-1,i%5?8:16,i%5?2:4,0,ink);c.restore();
    if(i%(ticks>50&&!clock?10:5)===0)text(c,clock?i/5:Math.round(max*i/ticks)/(max>5000?1000:1),
      Math.cos(a)*63,Math.sin(a)*63,clock?20:16,ink,!clock&&i===ticks?23:35);
  }
  if(!clock)text(c,meter==='bc'?'BC kPa':max>5000?'×1000 km/h':'km/h',0,-27,16,ink,93);
  c.beginPath();c.arc(0,0,95,Math.PI*1.08,Math.PI*1.88);c.fillStyle=blend(c,-95,77,'#0a121948','#c3e0ef26','#c3e0ef08');c.fill();
}
function gauge(c,paper,v,reading,max,meter,lit,style,alert){
  const clock=meter==='clock',ivory=!style.keikyu&&!style.bullet&&!clock;
  const ink=ivory?'#182326':lit?'#ffe6b1':pale;
  // The printed face is immutable between changes of stock, scale and light.
  const key=[meter,max,lit].join('/');
  if(paper.key!==key){
    const canvas=paper.canvas??=document.createElement('canvas');
    canvas.width=canvas.height=224;
    printGauge(canvas.getContext('2d'),max,meter,lit,style,ink);
    paper.key=key;
  }
  c.drawImage(paper.canvas,80,0);
  c.translate(192,112);
  function pointer(f,len,color,w){
    c.save();c.rotate(gaugeAngle(clock,f));
    c.beginPath();c.moveTo(-15,-w);c.lineTo(len,-w*.56);
    c.lineTo(len,w*.56);c.lineTo(-15,w);c.closePath();
    c.strokeStyle=ivory?'#f5f6e2':'#14181e';c.lineWidth=3;c.stroke();
    c.fillStyle=color;c.fill();c.restore();
  }
  if(clock){
    pointer(v%43200/43200,51,ink,7);pointer(v%3600/3600,80,ink,5);pointer(v%60/60,86,'#ff7860',3.6);
  }else{
    const width=v>999?88:72,top=v>999?45:32;
    box(c,-width/2,top,width,38,4,black);text(c,v,0,top+20,36,alert?'#ff724c':lit?'#ffde94':pale,width-6);
    drawInstrumentNeedle(c,0,0,gaugeAngle(false,Math.min(1,reading/max)),91,ivory?'#af2317':'#ffc559',ivory);
  }
  dot(c,0,0,10,ink);dot(c,0,0,5,'#828581');
}
// JR Central N700S instrument photograph (trafficnews.jp/photo/87362).
// The additional route and consist pages convey the game's information,
// not actual menu screens or a real ATC braking curve.
function bulletScreen(c,kind,{clock,n,speed,reading,limit,alert,dist}){
  const green='#a4fc8b',yellow='#ffcd6a',red='#ff724f',grey='#acbbce',white='#f5f7ff';
  const fill=alert?red:yellow;
  box(c,0,0,384,224,0,'#090c15');
  if(kind==='atc'){
    const scale=S.express?expressScale(limit):null,top=scale?.max??400,step=scale?.major??50;
    const target=16+352*Math.min(1,limit/top),r=scale?64:44;
    const center=Math.max(r+4,Math.min(380-r,target));
    const tab=center<162?324:60;
    c.beginPath();c.strokeStyle=alert?red:green;c.lineWidth=5;
    if(scale)c.roundRect(center-r,6,r*2,77,16);
    else c.arc(center,45,40,0,Math.PI*2);
    c.stroke();
    text(c,limit,center,48,scale?32:43,alert?red:green,2*r-14);
    text(c,'ATC',tab,25,26,grey,81);
    text(c,nLabel(n),tab,62,39,n<0?yellow:white,90);
    box(c,16,98,352,20,0,'#354357');
    const progress=352*Math.min(1,reading/top);
    box(c,16,98,progress,20,0,alert?red:white);
    const ticks=top/step;
    for(let i=0;i<=ticks*10;i++){
      const u=16+i*35.2/ticks;
      box(c,u,98,1,20,0,'#0e10183a');
      if(i%5===0)box(c,u-1,115,2,i%10?6:10,0,white);
      if(i%10===0){
        const v=i*step/10;
        text(c,v>=1000?v/1000+'k':v,u,135,18,white,Math.min(34,340/ticks));
      }
    }
    // The upper ATC triangle marks the limit. The lower edge follows speed.
    box(c,13+progress,98,6,23,1,fill);
    c.fillStyle=alert?red:green;c.beginPath();c.moveTo(target-9,86);
    c.lineTo(target+9,86);c.lineTo(target,104);c.fill();
    const start=scale?11:115;
    box(c,start,147,371-start,74,4,'#b4bfcd');
    box(c,start+3,150,365-start,68,3,'#12141a');
    if(!scale)text(c,(S.pos/1000).toFixed(1)+' km',56,187,26,grey,108);
    text(c,speed,(start+298)/2,187,scale?56:70,fill,280-start);
    text(c,'km/h',328,196,24,white,68);
  }else if(kind==='route'){
    const stop=STATIONS[S.next],end=stop?.pos??END;
    const over=dist.startsWith('+')&&!S.express&&!S.doors;
    const title=S.express?'ZERO':S.doors?L('停靠','At','停車中'):L('下一站','Next','次駅');
    box(c,0,0,384,48,0,'#202c42');
    text(c,title,66,25,27,grey,120);
    text(c,fmtClock(clock),267,26,33,white,208);
    text(c,stop?stName(stop):'—',192,84,51,white,354);
    // Bounded Tokyo–Shinagawa strip. Arrival end and live position share
    // the simulated 6.8 km chainage, even during the last few metres.
    const x=21+342*Math.max(0,Math.min(S.pos/Math.max(1,end),1));
    box(c,21,122,342,5,2,'#455372');box(c,21,122,x-21,5,2,'#94c1e9');
    for(const at of [21,363])dot(c,at,124,7,white);
    dot(c,x,124,11,over?red:yellow);dot(c,x,124,5,black);
    const label=S.doors?L('關門倒數','Closing','戸閉まで'):
      S.express?L('距車站','Distance','駅まで'):L('距停車點','To stop','停止位置');
    text(c,label,70,179,25,grey,129);
    text(c,dist,257,181,52,over?red:yellow,228);
  }else{
    box(c,0,0,384,46,0,'#273248');
    text(c,'N700S',83,25,32,white,144);
    text(c,'16両',309,25,28,white,111);
    for(let i=0;i<16;i++){
      const x=10+i*23;
      text(c,i+1,x+9,67,17,pale,21);
      box(c,x,82,20,35,2,'#e3eaf2');box(c,x,96,20,6,0,'#406192');
      box(c,x,121,20,10,0,S.doors?yellow:green);
    }
    box(c,7,144,180,69,3,'#1b2533');box(c,194,144,183,69,3,'#1b2533');
    text(c,S.doors?L('車門開','Doors open','開扉'):L('車門關','Closed','戸閉'),97,181,34,S.doors?yellow:green,162);
    text(c,alert?'ATC !':nLabel(n),285,181,46,alert?red:n<0?yellow:green,163);
  }
}
function screen(c,kind,s){
  const {clock,n,alert}=s;
  const green='#81ebb7',red='#ff744d';
  box(c,0,0,384,224,5,black);
  if(kind==='status'){
    for(let i=0;i<6;i++){
      const x=9+i%3*124,y=12+Math.floor(i/3)*103;
      const light=[!S.doors,n>0,n<0,n===0,alert,n<=-9][i];
      box(c,x,y,114,96,4,light?i>3?red:i===0?green:'#e6dda2':rim);
      text(c,['戸閉','力行','制動','切','警告','非常'][i],x+57,y+50,38,light?black:'#839091',108);
    }
  }else{
    const next=STATIONS[S.next];
    const id=TRAIN.key==='e235'?'INTEROS':TRAIN.key.startsWith('e233')?'TIMS':TRAIN.key.replace(/^kk/,'').toUpperCase();
    box(c,0,0,384,54,0,'#26516f');text(c,id,95,28,30,pale,166);
    text(c,fmtClock(clock),289,28,32,pale,172);
    const count=TRAIN.cars||ROUTE.cars||1;
    for(let i=0;i<count;i++){
      const x=12+i*360/count;
      box(c,x,69,360/count-4,41,3,'#cad8dd');box(c,x+3,74,360/count-10,18,1,'#336482');
      box(c,x,114,360/count-4,10,0,S.doors?'#f6bf67':green);
    }
    text(c,nLabel(n),47,172,36,n<0?'#f8c16c':green,73);
    text(c,next?stName(next):'—',228,171,41,pale,270);
  }
}
export function buildKantoDesk({T,tex,cam}){
  const group=new T.Group();cam.add(group);group.scale.setScalar(.001);group.position.z=-1.23;
  const hint=document.getElementById('nextStep');hint?.classList.add('enoden-hint');
  function plane(w,h,z){
    const map=tex(w,h,()=>{}),m=new T.Mesh(new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({map,alphaTest:.4,toneMapped:false}));
    m.position.z=z;group.add(m);return m;
  }
  const face=plane(1800,512,0);face.position.y=52;
  const deck=new T.Mesh(new T.BoxGeometry(4400,272,380),new T.MeshBasicMaterial({toneMapped:false}));
  deck.position.set(0,-125,-205);group.add(deck);
  const handles=Array.from({length:2},(_,i)=>{
    const pivot=new T.Group();group.add(pivot);
    const part=(geo,color,y)=>{
      const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.38,metalness:.22}));
      m.position.y=y;pivot.add(m);return m;
    };
    if(TRAIN.key==='n700s'){
      if(i===0){
        // Silver brake arm swings over the ledge from the left pivot.
        part(new T.CylinderGeometry(27,30,31,20),0x747982,3);
        const arm=part(new T.BoxGeometry(131,14,21),0xa7afb3,23);
        arm.position.x=-61;
        for(const [r,t,h,y,col] of [[22,24,57,38,0xc3c5c5],[23,23,4,65,0x999d9d],[20,22,6,70,0xeceeed]])
          part(new T.CylinderGeometry(r,t,h,24),col,y).position.x=-124;
      }else{
        part(new T.CylinderGeometry(16,21,78,22),0x252b31,30);
        part(new T.CylinderGeometry(21,18,12,22),0x899198,53);
        part(new T.CylinderGeometry(22,18,77,26),0x242832,67).rotation.z=Math.PI/2;
        part(new T.BoxGeometry(55,12,31),0x454c53,83);
      }
      return pivot;
    }
    part(new T.BoxGeometry(22,98,22),0x888f97,32);
    part(new T.CylinderGeometry(22,22,35,20),0x343a42,-12).rotation.z=Math.PI/2;
    part(new T.CylinderGeometry(15,16,134,20),0x34383e,84).rotation.z=Math.PI/2;
    part(new T.BoxGeometry(33,36,36),0x454a51,79);
    for(const d of [-1,1]){
      const ring=part(new T.CylinderGeometry(16,16,5,20),0x8a9299,84);
      ring.rotation.z=Math.PI/2;ring.position.x=d*60;
    }
    return pivot;
  });
  const faces=Array.from({length:5},()=>plane(384,224,1));
  const dials=faces.map(()=>({}));
  const ui={group,mcPivot:handles[0]};
  let key,style,lastHeight;
  ui.update=(dt,factor=1)=>{
    if(key!==TRAIN.key){
      key=TRAIN.key;style=plan(key);group.name='driver-'+key;
      fascia(face.material.map.image.getContext('2d'),style);face.material.map.needsUpdate=true;
      faces.forEach((m,i)=>{
        dials[i].key=null;
        m.visible=i<style.faces.length;
        if(!m.visible)return;
        const [kind,x,y,h]=style.faces[i];
        m.name='desk-'+kind;m.position.set(x,y,1);m.scale.setScalar(h/224);m.userData.stamp=null;
      });
      handles.forEach((p,i)=>{
        p.visible=i<style.handles.length;p.position.set((style.handles[i]||0)*.94,-8,76);
        p.scale.x=style.keikyu&&!style.old?1.5:style.jr?.58:.94;
      });
    }
    const unit=1.23*Math.tan(Math.PI/9)*factor,lift=Math.max(style.bullet?.095:.062,35*unit/H);
    group.position.y=lift-unit;
    const height=Math.ceil((lift+(style.bullet?.27:.253))*H/(2*unit))+8;
    if(lastHeight!==height){lastHeight=height;hint?.style.setProperty('--enoden-panel',height+'px');}
    const n=S.phase==='run'?S.notch:-8,bc=brakePressure(),speed=Math.round(S.v*3.6),limit=currentLimit();
    const alert=S.atpOver||S.atpSig||S.spad||(style.bullet?S.v*3.6:speed)>limit+1;
    const dist=!style.bullet?'':S.doors?Math.max(0,Math.ceil(S.dwell))+' s':
      thsrInstruments.distance(STATIONS[S.next]);
    const clock=Math.floor(BASE_CLOCK+(S.t||0)),night=ENV.night?ENV.key==='night'?1:1-dawnK():ENV.key==='dusk'?.44:0;
    const lit=night>.34,max=S.express?expressScale(limit).max:style.dual?120:160;
    face.material.color.setRGB(1-.82*night,1-.81*night,1-.75*night);
    deck.material.color.set(style.body).multiplyScalar(.52-.41*night);
    for(let i=0;i<style.faces.length;i++){
      const [kind]=style.faces[i],m=faces[i],map=m.material.map,c=map.image.getContext('2d');
      const hack=window.HACK&&(kind==='speed'||kind==='atc');
      const v=kind==='speed'?speed:kind==='bc'?bc:kind==='clock'?clock:null;
      const reading=kind==='speed'||kind==='atc'?Math.round(S.v*36)/10:v;
      const stamp=hack?'hack'+clock:v!=null?[v,reading,kind==='speed'?max:0,kind==='speed'&&alert,lit].join('/'):
        style.bullet&&kind==='route'?[clock,S.next,S.doors,dist,S.express].join('/'):
        style.bullet&&kind==='atc'?[speed,reading,n,limit,alert,(S.pos/1000).toFixed(1),S.express].join('/'):
        style.bullet?[n,alert,S.doors].join('/'):
        [kind==='train'?clock:S.doors,S.next,n,alert,S.doors].join('/');
      if(m.userData.stamp===stamp)continue;
      m.userData.stamp=stamp;c.save();c.clearRect(0,0,384,224);
      if(hack)drawHackMon(c,384,224);
      else if(v!=null)gauge(c,dials[i],v,reading,kind==='bc'?600:max,kind,lit,style,kind==='speed'&&alert);
      else if(style.bullet)bulletScreen(c,kind,{clock,n,speed,reading,limit,alert,dist});
      else screen(c,kind,{clock,n,alert});
      c.restore();map.needsUpdate=true;
    }
    handles.forEach((p,i)=>{
      if(!p.visible)return;
      if(style.bullet){
        const k=Math.min(1,dt*12);
        p.position.y=-27+Math.max(0,unit-.49)*40;
        if(i===0)p.rotation.y+=(.08+Math.max(-n,0)*.095-p.rotation.y)*k;
        else p.rotation.x+=(-.52+Math.max(n,0)*.26-p.rotation.x)*k;
        return;
      }
      const a=style.dual?i?Math.max(n,0)*.129:Math.max(-n,0)*.074:n>0?n*.119:n*.071;
      p.rotation.x+=(a-p.rotation.x)*Math.min(1,dt*12);
      p.position.y=(style.keikyu?-20:2)+Math.max(0,unit-.49)*40;
    });
    ui.speed=speed;ui.bc=bc;
  };
  return ui;
}
