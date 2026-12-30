// Side elevation. Keep the train scale uniform when the chat gets wider or taller.
window.drawStickerValley = function (ctx, width, height, timeSeconds, night) {
  if (!width || !height) return;
  ctx.save();
  const scale = Math.min(width / 400, height / 239);
  const w = width / scale, h = height / scale, t = timeSeconds;
  ctx.scale(scale, scale);
  const pick = (day, dusk) => night ? dusk : day;
  const ink = pick('#34596a', '#18263d'), gold = pick('#ffffe6', '#ffca7b');
  const fill = c => { ctx.fillStyle = c; ctx.fill(); };
  const rect = (x,y,a,b,c) => { ctx.fillStyle = c; ctx.fillRect(x,y,a,b); };
  function oval(x,y,a,b,c) {
    ctx.beginPath(); ctx.ellipse(x,y,a,b,0,0,Math.PI*2); fill(c);
  }
  function line(x,y,u,v,c,d=1) {
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v);
    ctx.strokeStyle = c; ctx.lineWidth = d; ctx.stroke();
  }
  function wash(y,z,...colors) {
    const g = ctx.createLinearGradient(0,y,0,z);
    colors.forEach((c,i) => g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function light(x,y,r,c) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c); g.addColorStop(1,c.slice(0,7)+'00');
    rect(x-r,y-r,2*r,2*r,g);
  }
  // Deterministic details stay still as the clouds drift.
  let seed = 149;
  function random() { seed = (seed*16807)%2147483647; return seed/2147483647; }
  const sky = night ? wash(0,h*.62,'#192e54','#5c5f93','#e28a86','#ffca78')
                    : wash(0,h*.62,'#89cbe8','#bde8f1','#fff4cf');
  rect(0,0,w,h,sky);
  const sx = .235*w, sy = .4*h;
  light(sx,sy,96,pick('#fff9bebb','#ffae43f0'));
  oval(sx,sy,17,17,pick('#fffeea','#fff5c8'));
  if (night) for (let i=0;i<32;i++) {
    const r = .25+random()*.66;
    oval(w*random(),h*.24*random(),r,r,'#fff5cfbc');
  }
  for (let i=0;i<9;i++) {
    const x = (i*93+t*(1+i%3*.56))%(w+180)-90;
    const y = h*(.10+random()*.23), r = 7+random()*12;
    const cloud = wash(y-r,y+4,pick('#fffef4','#fcb6a1'),pick('#fffeefb8','#db909c82'));
    for (let j=-2;j<=2;j++) oval(x+j*r,y-random()*5,r*1.31,r*(.96-.35*Math.abs(j)),cloud);
    oval(x,y+3,4*r,3,pick('#fffdf0b5','#ffceb466'));
  }
  const rail = h - Math.min(h*.18,54), field = rail-42;
  // Mist in the saddle between the two ridges catches the sun.
  const ridges = night ? ['#ac7281','#705578','#494569','#323953']
                       : ['#a1c9cd','#7cadb9','#559ca0','#337f79'];
  ridges.forEach((color,i) => {
    ctx.beginPath(); ctx.moveTo(-2,field+8);
    for (let x=-2;x<=w+5;x+=5) {
      const u = x/w, rise = Math.min(1,Math.abs(u-.25)*4);
      const contour = 7*Math.sin(x/32+i)+4*Math.sin(x/12+2*i)+random()*4;
      const peak = (3-i)*(.05*h + rise*.075*h);
      ctx.lineTo(x,field-peak-contour-3);
    }
    ctx.lineTo(w+5,field+9); ctx.closePath();
    fill(wash(field-100,field+9,color,pick('#b0d8c6','#aa7776')));
  });
  light(sx,sy+10,67,pick('#fff2b349','#ffb35591'));
  rect(0,field,w,h-field,pick('#acc766','#706076'));
  const plots = night ? ['#826478','#504961','#59475b','#956c73','#d88e75']
                      : ['#c6d965','#83b55e','#e2d56a','#7db68a','#add9c5'];
  for (let i=0;i<8;i++) {
    const y=field+i*9;
    for (let x=-54;x<w;x+=78) {
      const u=x+(i%2)*39;
      rect(u,y,77,8,plots[Math.floor(random()*plots.length)]);
      line(u,y+7,u+77,y+7,pick('#689565','#3f465c'));
    }
  }
  for (let x=0;x<w;x+=7) {
    const y=field+2+random()*5, r=3+random()*7;
    oval(x,y-r*.5,r,r*.85,pick('#538660','#333854'));
    if (random()<.36) {
      rect(x,y-6,13,7,pick('#fff0c6','#69536a'));
      rect(x+2,y-4,3,3,pick('#53747b','#ffda87'));
      rect(x+8,y-4,3,3,pick('#53747b','#ffe7ab'));
      line(x-1,y-6,x+14,y-6,pick('#bc6c49','#443752'),3);
    }
  }
  // Bridge deck, diagonal bracing, piers and overhead power.
  const steel = pick('#4b7579','#333753');
  rect(0,rail+17,w,h-rail-17,wash(rail+17,h,pick('#8bc7be','#8b6a85'),pick('#6da6a7','#4f516d')));
  for (let i=0;i<36;i++) rect(random()*w,rail+18+random()*(h-rail-18),3+random()*19,1,'#ffecd733');
  for (let x=-24;x<w;x+=104) {
    rect(x+4,rail+16,10,40,steel); rect(x,rail+16,18,6,ink);
    for (let j=0;j<8;j++) line(x+j*13,rail+(j%2?15:6),x+(j+1)*13,rail+(j%2?6:15),steel,2);
  }
  rect(0,rail+14,w,3,ink); rect(0,rail+1,w,6,steel); rect(0,rail,w,2,ink);
  rect(0,rail+2,w,1,pick('#d5dfbd','#e48872'));
  for (let x=-105;x<w;x+=140) {
    rect(x,rail-57,2,57,steel); line(x,rail-51,x+16,rail-51,ink);
    line(x,rail-41,x+13,rail-51,ink);
    ctx.beginPath(); ctx.moveTo(x+16,rail-51); ctx.quadraticCurveTo(x+86,rail-40,x+156,rail-51);
    ctx.lineWidth=.8; ctx.strokeStyle=steel; ctx.stroke();
  }
  line(0,rail-39,w,rail-39,steel,.7);
  const cars=5, pitch=104, span=w+cars*pitch+40;
  const front = w+36-((w*.75+36+t*33)%span);
  const paint=wash(-25,-3,'#fef9e5','#d3e1e9','#acbcca');
  for (let i=0;i<cars;i++) {
    const x=front+pitch*i;
    if (x>w+36 || x<-pitch) continue;
    ctx.save(); ctx.translate(x,rail);
    if (i===cars-1) {ctx.translate(102,0); ctx.scale(-1,1);}
    const cab=i===0 || i===cars-1;
    rect(3,-7,96,4,ink);
    if (!cab) {rect(-3,-18,4,12,ink); rect(102,-18,3,12,ink);}
    for (const wheel of [11,20,82,91]) oval(wheel,-3,3,3,'#1d2f40');
    rect(21,-27,21,3,steel); rect(65,-27,17,3,steel);
    if (i===1 || i===3) {
      line(56,-25,45,-32,ink,1.5); line(45,-32,57,-39,ink,1.5);
      line(51,-39,63,-39,ink,1.5);
    }
    ctx.beginPath(); ctx.moveTo(1,-5); ctx.lineTo(1,cab?-11:-23);
    ctx.quadraticCurveTo(cab?5:1,-25,cab?15:4,-25);
    ctx.lineTo(99,-25); ctx.quadraticCurveTo(102,-25,102,-22);
    ctx.lineTo(102,-5); ctx.closePath(); fill(paint);
    rect(2,-12,100,5,pick('#315a8c','#df6938')); rect(2,-8,100,2,'#ecc055');
    if (cab) {
      ctx.beginPath(); ctx.moveTo(3,-13); ctx.lineTo(9,-22); ctx.lineTo(14,-22); ctx.lineTo(14,-13); fill(ink);
    }
    for (let j=cab?1:0;j<9;j++) {
      const u=5+10.7*j;
      if (j===1 || j===7) rect(u,-22,8,16,'#859ba8');
      rect(u,-21,8,8,ink); rect(u+1,-20,6,6,pick('#739eb0',j%3?'#ffda84':'#fff2ba'));
    }
    if (cab) {
      const lamp=i===0?'#fffac7':'#ff674c';
      oval(3,-10,1.9,1.6,lamp); light(3,-10,night?12:5,lamp+'ba');
    }
    ctx.restore();
  }
  ctx.restore();
};
