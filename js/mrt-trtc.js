// Taipei high-capacity cab. Original canvas drawing, dimensions in instrument space.
// DORTS, 捷運號誌系統實務 §6-3 describes a common PTI / indicator / speed module.
// https://ebook.dorts.gov.taipei/ebook/no22/files/basic-html/page107.html
// Fig. 18 (p. 204) shows the three groups of wheels and 0–90 km/h round display.
// https://data.taipei/api/dataset/0032ad33-327b-40a9-968d-3af94f335b78/resource/12299444-f7c7-45d0-bcdd-b616fe452984/download#page=16
// TRTC's red-line footage shows the two independent LED arcs and amber numerals.
// https://www.youtube.com/watch?v=mw5sLvMjgZ0 (fleet number isn't identified)
// C321 in service, PTI, amber digits and light bank: https://www.youtube.com/watch?v=oAmNxlSqMsE
// The extra numeric ATC repeater below the arc shows the game's current limit.
// The simulation supplies the vehicle type, number of cars and terminal station
// code in place of the actual PTI operator, train and destination identifiers.
function paintTrtcGauge(c,size,key,speed,limit,alert){
  if(!(size>0))return;
  c.save();
  c.clearRect(0,0,size,size);
  c.translate(size/2,size/2);
  c.scale(size/224,size/224);
  c.textAlign='center'; c.textBaseline='middle';
  const early=key==='c301'||key==='c321', orange=early?'#ffb02f':'#ffd451';
  const angle=v=>Math.PI*(.75+Math.max(0,Math.min(90,v))/60);
  const circle=(r,color)=>{
    c.beginPath(); c.arc(0,0,r,0,2*Math.PI); c.fillStyle=color; c.fill();
  };
  const label=(s,x,y,px,color)=>{
    c.fillStyle=color; c.font='bold '+px+'px Arial,sans-serif'; c.fillText(s,x,y);
  };
  const face=c.createLinearGradient(0,-110,0,110);
  face.addColorStop(0,early?'#303637':'#262c31');
  face.addColorStop(.67,'#0c0f13');
  face.addColorStop(1,'#1c2226');
  circle(112,'#070b0e'); circle(110,face);
  const start=angle(0);
  // One dash pitch per kilometre per hour. The outer red strip is the
  // permitted speed code and is also lit while the train is below the limit.
  function strip(r,v,color){
    const pitch=Math.PI*r/60;
    c.lineCap='butt'; c.setLineDash([pitch*.76,pitch*.24]);
    c.lineDashOffset=0; c.lineWidth=7;
    for(const [to,tint] of [[90,'#34393c'],[v,color]]){
      c.strokeStyle=tint; c.beginPath(); c.arc(0,0,r,start,angle(to)); c.stroke();
    }
  }
  strip(87,limit,'#ff404a');
  strip(78,speed,orange);
  c.setLineDash([]);
  for(let v=0;v<=90;v+=5){
    const t=angle(v), x=Math.cos(t), y=Math.sin(t), major=v%10===0;
    c.strokeStyle=major?'#dfe2da':'#89928e'; c.lineWidth=major?2:1.4;
    c.beginPath(); c.moveTo(x*73,y*73); c.lineTo(x*(major?68:70),y*(major?68:70)); c.stroke();
    if(major)label(v,x*59,y*59,12,'#f1f1df');
  }
  for(const n of [10,25,40,55,65,80]){
    const a=angle(n);
    label(n,99*Math.cos(a),99*Math.sin(a),12,'#eef1e5');
  }
  c.fillStyle=alert?'#f33b27':'#4c5151'; c.fillRect(-16,-43,32,10);
  c.fillStyle=alert?'#ffcc91':'#7d8480'; c.fillRect(-14,-42,28,3);
  // Seven-segment readout. Two spaces include the leading zero seen in service.
  const v=String(Math.max(0,Math.round(speed))).padStart(2,'0');
  const glyph=[63,6,91,79,102,109,125,7,127,111];
  c.fillStyle='#070808'; c.fillRect(-40,-28,80,56);
  c.save(); c.scale(Math.min(1,2/v.length),1);
  for(let j=0;j<v.length;j++){
    const x=(j-v.length/2)*35+5, mask=glyph[Number(v[j])];
    for(let n=0;n<7;n++){
      const on=mask&(1<<n), h=n===0||n===3||n===6;
      const a=x+(n===1||n===2?24:0), b=n===3?23:(n===6||n===2||n===4?0:-23);
      c.strokeStyle=on?orange:'#302815'; c.lineWidth=5.5;
      c.beginPath(); c.moveTo(a+(h?1:0),b+(h?0:1)); c.lineTo(a+(h?23:0),b+(h?0:22)); c.stroke();
    }
  }
  c.restore();
  label('KPH',0,40,14,'#d6ded7');
  c.fillStyle=alert?'#b42224':'#100c0d'; c.fillRect(-44,56,88,35);
  label('ATC',-24,74,15,alert?'#fff5e1':'#e5d7ce');
  label(Math.round(limit),15,75,29,alert?'#fffbe4':'#ff7668');
  c.restore();
}

// Early cars received separate adjustable, light-cased TSIS displays in
// 2006 (301) and 2007 (321). See figs. 4, 7 and 10 for the monitor and matrix.
// https://www-ws.gov.taipei/001/Upload/405/attachment/7592/9101911402620.pdf#page=102
// Cab photos distinguish the older central instrument modules. The C321
// photo confirms the pale left pressure gauge and a right auxiliary screen.
// https://2427junction.com/taiwantaipeic301.html (63a-12a10)
// https://2427junction.com/taiwantaipeic321.html (63a-12b11)
// C371 acceptance photo, left TSIS / central PTI & speed / right pressure dial.
// https://www-ws.gov.taipei/001/Upload/405/attachment/7592/910191135524.pdf#page=141
// C381 has a dark-framed left screen and blue softkeys. Its gauge on the right
// is obscured in the photo, so it follows the C371 layout here.
// https://2427junction.com/taiwantaipeic381.html (63a-12e20)
// https://www-ws.gov.taipei/001/Upload/405/relfile/18288/7592/4f9f0c33-869e-435c-bfd3-cd152fee80f3.pdf#page=52
// The views compress a wraparound console into three equal panels. Colours,
// pressure scale, and the auxiliary readouts are approximations for play.
function paintTrtcPanel(c,i,state){
  const {key,speed,limit,notch,bc,doors,alert,ato,next,dist,clock,cars,font,terminal}=state;
  const early=key==='c301'||key==='c321', dark=key==='c381', eb=notch==='EB';
  const ink='#10181c', white='#ebf0e5', amber='#ffd267', mint='#86efb5', red='#ff7061';
  const steel=early?'#434747':'#333c42', family=font||'sans-serif';
  const box=(x,y,w,h,color)=>{c.fillStyle=color; c.fillRect(x,y,w,h);};
  const dot=(x,y,r,color)=>{
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=color; c.fill();
  };
  const grad=(y,h,top,bottom)=>{
    const g=c.createLinearGradient(0,y,0,y+h);
    g.addColorStop(0,top); g.addColorStop(1,bottom); return g;
  };
  const text=(s,x,y,px,col,max=365)=>{
    c.font='bold '+px+'px Arial,'+family; c.fillStyle=col; c.fillText(s,x,y,max);
  };
  const inset=(x,y,w,h,col)=>{
    box(x-2,y-2,w+4,h+5,'#596268'); box(x-2,y-2,w+4,h+3,'#070b0e'); box(x,y,w,h,col);
  };
  const lamp=(s,x,y,w,h,light)=>{
    inset(x,y,w,h,light?grad(y,h,'#fff9db',light):grad(y,h,'#545d60','#394147'));
    text(s,x+w/2,y+h/2+1,Math.min(20,h*.72),light?ink:'#b2bdb8',w-7);
  };
  const bolt=(x,y)=>{
    dot(x,y,4.3,'#070c10'); dot(x,y,3.1,'#879395'); box(x-2,y-1,4,2,'#303738');
  };
  c.save();
  c.textAlign='center'; c.textBaseline='middle';
  box(0,0,384,224,grad(0,224,steel,'#151b1f'));
  box(0,0,384,2,'#687174'); box(0,221,384,3,'#090d10');
  for(const x of [9,375])for(const y of [10,214])bolt(x,y);
  function speedPanel(){
    c.save(); c.translate(160,0);
    c.beginPath(); c.arc(112,112,112,0,Math.PI*2); c.clip();
    paintTrtcGauge(c,224,key,speed,limit,alert);
    c.restore();
    lamp('ATO',16,17,65,27,ato&&mint);
    lamp('CM',88,17,65,27,!ato&&white);
    lamp('ATP',16,51,65,27,alert?red:mint);
    lamp('EB',88,51,65,27,eb&&red);
    // Three LED windows above grouped, knurled thumbwheels.
    const groups=[[16,42,'TYPE',key.slice(1)],[63,30,'CAR',String(cars).padStart(2,'0')],[98,55,'DEST',terminal||'–––']];
    for(const [x,w,title,value] of groups){
      text(title,x+w/2,94,12,white,w);
      inset(x,105,w,28,'#1c1010');
      text(value,x+w/2,120,24,'#ff6459',w-3);
      box(x,141,w,50,'#080a0c');
      for(let j=0;j<value.length;j++){
        const step=w/value.length, x0=x+step*j;
        box(x0+1,142,step-2,47,grad(142,47,'#646b6c','#20272c'));
        box(x0+1,156,step-2,18,'#15191b');
        text(value[j],x0+step/2,166,14,white,step-3);
        for(const h of [146,150,178,182])box(x0+3,h,step-6,1.6,'#101416');
      }
    }
    text('P T I',84,205,13,'#c4cfca');
  }
  function pressure(cx,cy,r){
    const black=key==='c301';
    c.save(); c.translate(cx,cy); c.scale(r/100,r/100);
    dot(0,2,100,'#06080a'); dot(0,0,97,grad(-97,194,'#aeb6b6','#48525a'));
    dot(0,0,94,'#07090b'); dot(0,0,87,grad(-87,174,black?'#414c51':'#c8c6af',black?'#13171b':'#fff8de'));
    const line=black?white:ink;
    const a=value=>Math.PI*(.75+value/400);
    for(let k=0;k<=60;k++){
      const angle=a(k*10), x=Math.cos(angle), y=Math.sin(angle);
      const major=k%10===0, inner=major?65:k%5===0?69:74;
      c.lineWidth=major?3:1.4; c.strokeStyle=line;
      c.beginPath(); c.moveTo(82*x,82*y); c.lineTo(inner*x,inner*y); c.stroke();
      if(major)text(k*10,53*x,53*y,15,line,32);
    }
    text('BC',0,-26,16,line);
    text('kPa',0,53,14,line);
    c.save(); c.rotate(a(Math.min(600,Math.max(0,bc))));
    c.fillStyle=black?'#ff725d':'#9d2416';
    c.beginPath(); c.moveTo(-19,-5); c.lineTo(77,-1.4); c.lineTo(77,1.4); c.lineTo(-19,5); c.fill();
    c.restore();
    dot(0,0,9,'#14191b'); dot(0,0,4,'#788482');
    c.restore();
  }
  function monitor(){
    const bg=early?'#8ac6dc':dark?'#0e2226':'#d5e9ef';
    const fg=dark?white:'#162f49', on=dark?'#81deda':'#239a6a', off=dark?'#253e43':'#a2cdda';
    box(9,5,366,214,grad(5,214,early?'#e0d9bb':'#505961',early?'#968f78':'#1b2329'));
    inset(21,16,342,191,bg);
    box(21,16,342,30,early?'#3d6384':'#173951');
    text('TSIS',57,32,19,white);
    text(key.toUpperCase(),143,32,21,white);
    text(clock,294,32,22,white,121);
    const n=Math.max(1,cars), step=264/n;
    const rows=[['車門',!doors],['推進',state.propelling],['煞車',bc>0]];
    for(let k=0;k<n;k++){
      const x=95+step*k;
      if(n>3&&k===3)box(x-2,49,2,123,fg);
      box(x+3,53,step-6,24,dark?'#d8e6e7':'#f5f7ee');
      text(k+1,x+step/2,66,18,'#1c3b53');
      for(let j=0;j<3;j++){
        const y=82+30*j, active=rows[j][1];
        if(j===0){
          for(let t=0;t<4;t++)box(x+3+t*(step-5)/4,y,(step-5)/4-1,23,active?on:amber);
        }else{
          box(x+3,y,step-6,23,eb&&j===2?red:active?on:off);
          if(active)box(x+step/2-6,y+10,12,3,dark?ink:white);
        }
      }
    }
    for(let j=0;j<3;j++)text(rows[j][0],57,94+j*30,19,fg,60);
    text('車號',57,65,18,fg,60);
    for(const [j,s] of ['監視','車門','推進','煞車','空調','故障'].entries()){
      const x=23+j*56.6;
      box(x,176,55,28,j===0?'#f1e9bd':'#306292');
      text(s,x+27,191,16,j===0?ink:white,51);
    }
  }
  function status(x){
    lamp('車門開',x,21,73,32,doors&&amber);
    lamp('門關妥',x+80,21,73,32,!doors&&mint);
    lamp('煞車',x,61,73,32,bc>0&&amber);
    lamp(alert&&speed<=limit?'警示':'超速',x+80,61,73,32,alert&&red);
    inset(x,108,153,51,'#0e1619');
    text(notch,x+76,136,38,eb?red:mint,140);
    text('BC',x+17,187,17,white);
    text(bc,x+76,186,30,amber,76);
    text('kPa',x+134,187,16,white);
  }
  if(i===1)speedPanel();
  else if(early&&i===0){
    // The retrofit monitor sat outboard of the pressure dial on the left.
    c.save(); c.translate(0,36); c.scale(.55,.68); monitor(); c.restore();
    text('TSIS',104,24,19,white);
    text(clock,104,202,22,white,160);
    pressure(293,112,79);
    lamp('BC',224,11,58,21,bc>0&&amber);
    lamp('EB',302,11,58,21,eb&&red);
    text(bc+' kPa',293,205,20,white,130);
  }else if(i===0)monitor();
  else if(early){
    status(18);
    // The right auxiliary display is condensed to the simulator's stop data.
    inset(185,20,179,183,'#103a70');
    box(185,20,179,31,'#79c1d8');
    text(key.toUpperCase(),275,37,22,ink);
    text(doors?'停靠站':'次站',275,70,17,'#bad8f1');
    text(next||'—',275,101,26,white,167);
    box(190,123,169,2,'#82bdd7');
    text(Number.isFinite(dist)?Math.max(0,Math.round(dist))+' m':'—',275,149,27,amber,163);
    box(185,175,179,28,eb||alert?'#a93232':'#266395');
    text(eb?'EB':alert?'ATP':ato?'ATO':'CM',275,190,22,white);
  }else{
    pressure(107,112,99);
    status(214);
  }
  c.restore();
}
