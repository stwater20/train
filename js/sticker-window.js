// The view from a window seat on the last stretch of the coast.
window.drawStickerWindow = function (ctx,width,height,timeSeconds) {
  if (!(width>0 && height>0)) return;
  ctx.save();
  const w=240*width/height,t=timeSeconds||0, horizon=129, west=.36*w;
  ctx.scale(height/240,height/240);
  const {sin,cos,PI}=Math;
  const mod=(x,n)=>x-n*Math.floor(x/n);
  let seed=303;
  function rnd(){seed=seed*16807%2147483647;return seed/2147483647;}
  function rect(x,y,a,b,c){ctx.fillStyle=c;ctx.fillRect(x,y,a,b);}
  function oval(x,y,a,b,c){
    ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,PI*2);ctx.fillStyle=c;ctx.fill();
  }
  function stroke(color,size){
    ctx.lineWidth=size;ctx.strokeStyle=color;ctx.stroke();
  }
  function line(x,y,u,v,c,d=1){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);stroke(c,d);
  }
  function shape(c,...points){
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();ctx.fillStyle=c;ctx.fill();
  }
  function wash(y0,y1,...colors){
    const g=ctx.createLinearGradient(0,y0,0,y1);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function glow(x,y,r,c){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');
    rect(x-r,y-r,r*2,r*2,g);
  }
  // A last rim of apricot on the western horizon, fading into the blue hour.
  const dusk=.5-.5*cos(t*.056);
  rect(0,0,w,horizon+2,wash(0,131,'#193462','#5469a0','#a482ab','#f19991','#ffc17f'));
  glow(west,132,w*.51,'#ff997774');
  glow(west,132,101,'#ffdd8dfa');
  ctx.globalAlpha=dusk*.8;
  rect(0,0,w,horizon+2,wash(0,126,'#0e2249','#29457d','#695d98','#b16b93'));
  ctx.globalAlpha=1;
  for(let i=0;i<w*.095;i++){
    const x=w*rnd(),y=70*rnd(),r=rnd()*.62+.23;
    ctx.globalAlpha=(1-y/95)*(.64+.22*sin(x+t*1.8));
    oval(x,y,r,r,'#fff8dd');
  }
  ctx.globalAlpha=1;
  const moon=.695*w;
  glow(moon,41,37,'#ffe3a647');
  ctx.beginPath();ctx.arc(moon,41,11.4,-1.11,2.84);
  ctx.bezierCurveTo(moon-1,50,moon+9,41,moon+5.05,30.79);
  ctx.fillStyle='#fff1bc';ctx.fill();
  // Windswept cloudlets with a sunlit lower edge.
  for(let i=0;i<14;i++){
    const x=mod((i*.613+.14)*w-t*.68,w+250)-125,y=42+63*rnd(),r=21+63*rnd();
    const lift=rnd()*8+2;
    ctx.beginPath();ctx.moveTo(x-r,y+1);
    ctx.quadraticCurveTo(x-r*.48,y-lift*.3,x-r*.37,y-lift*.6);
    ctx.quadraticCurveTo(x-r*.18,y-lift*1.3,x+r*.04,y-lift*.67);
    ctx.bezierCurveTo(x+r*.25,y-lift,x+r*.43,y-lift*.22,x+r,y-2);
    ctx.lineTo(x+r*.18,y-.2);ctx.lineTo(x-r*.07,y+1);
    ctx.fillStyle=wash(y-lift,y+1,'#755d952e','#bc7e9c88','#ffb288ad');ctx.fill();
    line(x-r*.71,y+2,x+r*.21,y+.8,'#ffce978b',.8);
    line(x+r*.04,y+4,x+r*.38,y+3.1,'#ffcb9d73',.6);
  }
  // Distant headlands. Leave a channel open to the west.
  for(let k=0;k<3;k++){
    const depth=[53,44,32][k];
    ctx.beginPath();ctx.moveTo(-3,130);
    for(let x=-3;x<w+4;x+=3){
      const u=x+t*(.4+.36*k),d=Math.min(1,Math.abs(x-west)/(w*.37));
      const ridge=depth*(.52+.21*sin(u/47+k*1.8)+.12*sin(u/18-k)+.044*sin(u/6)+rnd()*.052);
      ctx.lineTo(x,horizon-(Math.min(1,d*1.38)*ridge+5-k*3)+k*3);
    }
    ctx.lineTo(w+4,130);ctx.closePath();
    ctx.fillStyle=wash(80,130,['#835f92','#564f83','#343d6c'][k],['#da8790','#9a6887','#46496d'][k]);ctx.fill();
  }
  ctx.globalAlpha=1-.45*dusk;glow(west,127,68,'#ffcc82cb');ctx.globalAlpha=1;
  // Wind ripples and the broken reflection of the sunset.
  rect(0,horizon,w,100,wash(horizon,218,'#a580a3','#746e9a','#475e88','#224565'));
  ctx.save();ctx.translate(west,131);ctx.scale(Math.max(w/530,1),.63);
  glow(0,0,133,'#ff977dd0');glow(0,0,58,'#ffdc8cdd');ctx.restore();
  ctx.globalAlpha=.55*dusk;rect(0,129,w,90,'#193b6b');ctx.globalAlpha=1;
  for(let i=0;i<w*.32;i++){
    const y=rnd(),x=mod(rnd()*(w+28)-t*(2+6*y),w+28)-28;
    rect(x,horizon+y*68,2+18*rnd(),.45+y*.72,i%3?'#fdc3b535':'#30285349');
  }
  for(let i=0;i<72;i++){
    const z=rnd(),x=west+(rnd()+rnd()-1)*(21+z*67)+2*sin(t*1.6+i);
    ctx.globalAlpha=(1-z*.91)*(.7+.25*sin(t*2+i*3));
    rect(x,129+z*59,1+rnd()*14,.45+rnd(),'#fff1a3');
  }
  ctx.globalAlpha=1;
  // Fishing launch on the way home.
  const boat=mod(w*.47-t*3.2+23,w+76)-38,by=155+sin(t*2)*.45;
  rect(boat-15,by+1,46,1,'#ffc79f89');rect(boat+10,by-1,35,.6,'#fae0bd98');
  shape('#323353',boat-16,by-4,boat+13,by-3,boat+11,by,boat-11,by);
  rect(boat-7,by-9,11,5,'#d99982');rect(boat-9,by-10,15,1,'#403454');
  rect(boat-6,by-8,4,2,'#fff19e');rect(boat,by-8,3,2,'#ffcd77');
  line(boat+5,by-4,boat+5,by-18,'#353252',.9);
  line(boat+5,by-16,boat+12,by-4,'#353252',.45);
  glow(boat-4,by-7,9,'#ffb249aa');
  for(let i=0;i<5;i++)rect(boat-5+sin(t*2+i)*2,by+2+i*2,3,.7,'#ffc7799c');

  // A harbour wall, the red light at the entrance and rows of moored boats.
  const pier=mod(.73*w+320-t*6.8,w+341)-320;
  rect(pier,145,285,4,'#383854');rect(pier,144,285,1,'#f7a77e');
  shape('#f9c3a2',pier+9,145,pier+12,124,pier+18,124,pier+21,145);
  shape('#a9575b',pier+14,145,pier+17,124,pier+18,124,pier+21,145);
  rect(pier+10,130,10,5,'#ca4c50');rect(pier+10,121,10,4,'#563b5d');
  rect(pier+12,117,6,4,'#ffcf79');rect(pier+11,116,8,1,'#563b5d');
  glow(pier+15,119,14,'#ff754cac');
  for(let i=0;i<12;i++){
    const x=pier+40+i*20+3*sin(i*9),mast=9+rnd()*14;
    if(i%4===2)continue;
    if(i%3!==1){
      line(x,144,x,144-mast,'#453852',.8);
      line(x,146-mast,x+7,142,'#453852',.5);
    }
    shape('#403855',x-9,141,x+8,141,x+5,144,x-6,144);
    rect(x-6,137+i%3,8,4,'#645473');
    rect(x-4,138+i%3,4,2,i%3?'#ffd88a':'#ffae73');
  }
  for(let j=0;j<7;j++){
    const x=pier+15+j*31;
    for(let i=0;i<9;i++)rect(x-3+sin(t*1.9+i+j)*3,149+i*2,2+rnd()*5,.8,'#ffb36b9e');
  }
  // Rooftops of the fishing village, separated by glimpses of water.
  function house(x,y,size,n){
    // Keep the window pattern stable as each building enters the viewport.
    if(x<-68 || x>w+8){for(let i=0;i<6;i++)rnd();return;}
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    const wall=['#b97268','#835b6d','#9c7885','#70647f'][n%4];
    rect(0,0,57,43,wall);rect(38,0,19,43,'#514b68');
    rect(0,0,57,7,'#332e494d');
    shape('#292d4a',-5,1,7,-14,46,-14,62,1);
    shape('#414363',-5,1,7,-14,46,-14,34,1);
    shape('#775975',39,1,46,-11,58,1);
    for(let i=0;i<9;i++)line(7+4.3*i,-13,-3+4.3*i,0,'#697194',.42);
    line(5,-14,47,-14,'#ef9880',1.35);line(-6,1,39,1,'#2e2f48',2.4);
    for(let i=0;i<2;i++){
      for(let j=0;j<3;j++){
        const u=4+18*j,v=7+16*i,on=rnd()<.68+.22*dusk;
        rect(u,v,13,11,'#362f4a');
        if(on){
          rect(u+1,v+1,11,9,i?'#ffc070':'#ffdf8e');
          rect(u+1,v+1,11,2,'#fff3b3');
          glow(u+7,v+6,13,'#ff974144');
        }
        rect(u+6,v,1,11,'#594053');
      }
    }
    rect(-2,19,42,2,'#32304b');
    if(n%2){
      line(14,-14,14,-33,'#35304b',.9);
      line(5,-30,24,-32,'#35304b',.85);
      for(let i=0;i<4;i++)line(7+i*4,-33,9+i*4,-29,'#35304b',.7);
    }
    ctx.restore();
  }
  const block=552;
  for(let origin=mod(-t*32+w*.21,block)-block;origin<w+230;origin+=block){
    seed=73;
    for(let i=0;i<7;i++)house(origin-222+i*33,166+rnd()*15,.64,i);
    for(let i=0;i<4;i++)house(origin-179+i*49,170+rnd()*16,.9+.12*(i%2),i+3);
    const lamp=origin-17;
    line(lamp,199,lamp,157,'#2e324b',1.7);
    line(lamp,157,lamp+10,154,'#2e324b',1.2);
    rect(lamp+6,154,6,1.8,'#fffcca');glow(lamp+9,155,17,'#ffbc53aa');
  }
  // Trackside greenery and warm sidelights.
  seed=202;
  for(let x=mod(-t*61,260)-260;x<w+16;x+=260){
    seed=202;
    for(let i=0;i<26;i++){
      const a=x+i*10,y=204-12*Math.pow(cos(i*PI/13),6)-rnd()*5;
      if(a<-14||a>w+14)continue;
      oval(a,y+8,13,12,'#303550');oval(a+4,y+10,9,10,'#172c43');
    }
  }
  rect(0,209,w,31,'#15273e');
  const ink='#19263c';
  // Wires sag across an entire span. Posts pass much faster than the village.
  const span=724;
  for(let x=mod(.112*w-117*t,span)-span;x<w+18;x+=span){
    for(const y of [10,13,57]){
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+span/2,y+23,x+span,y);stroke('#22273faa',y===10?1:.62);
    }
    if(x<-30)continue;
    rect(x-3,-2,7,221,ink);rect(x-3,-2,1,215,'#a16a63');
    rect(x-13,13,27,2,ink);rect(x-9,56,17,2,ink);
    line(x,30,x+12,14,ink,1.5);
    for(const a of [-10,8])rect(x+a,7,3,6,ink);
    rect(x+3,66,9,19,'#2a314b');rect(x+4,65,8,1,'#ca8474');
    for(let i=0;i<4;i++)rect(x-3,169+i*6,7,3,'#cb8753');
  }
  for(let x=mod(-t*142,62)-62;x<w;x+=62){
    rect(x,194,4,22,'#182239');rect(x,194,1,18,'#805863');
    rect(x,192,5,3,'#e6ad80');
  }
  rect(0,194,w,3,'#273049');rect(0,194,w,.7,'#d19076');
  rect(0,203,w,1.5,'#152238');
  for(let x=mod(-t*172,29)-29;x<w;x+=29)rect(x,212,8,28,'#32324a');
  for(const y of [213,230]){
    rect(0,y,w,6,'#0f192d');rect(0,y,w,1.7,'#866f80');rect(0,y,w,.65,'#ffd5ab');
  }
  // Faint carriage lights on the glass stay with the observer.
  const edge=ctx.createLinearGradient(0,0,w,0);
  [[0,.19],[.065,0],[.935,0],[1,.19]].forEach(([p,a])=>edge.addColorStop(p,'rgba(9,18,41,'+a+')'));
  rect(0,0,w,240,edge);
  shape('#fff5dc13',0,0,w*.15,0,w*.065,240,0,240);
  shape('#ffedce0d',w*.16,0,w*.19,0,w*.105,240,w*.075,240);
  shape('#fff3d618',w*.76,14,w*.94,5,w*.95,9,w*.76,17);
  line(w*.76,16,w*.94,7,'#fff8d925',1.5);
  rect(0,196,w,44,wash(196,240,'#0a102400','#080f2099'));
  ctx.restore();
};
