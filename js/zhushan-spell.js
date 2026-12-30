/* The lookout's second ending. Everything, including sparks and the comet
   trail, is sampled from movie time so a scrub reproduces the same frame. */
export function createSpell(g,{texture,box,glow,ramp,random,pixelLine}){
  const tau=2*Math.PI;
  const ink='#1e153d',gold='#ffbb55',lit='#fff4ad',purple='#745ade';
  const star=(c,x,y,r,color)=>{
    for(let j=-r;j<=r;j++){
      const d=Math.round(r*.64*Math.pow(1-Math.abs(j)/r,3));
      box(c,x-d,y+j,2*d+1,1,color);
    }
  };
  // Draw a little three-quarter-view stargazer on a 52 x 64 pixel grid.
  const c=texture(52,64);
  const b=(x,y,w,h,k)=>box(c,x,y,w,h,k);
  function bands(y,rows,palette){
    for(const row of rows){
      let x=row[0];
      for(let i=1;i<row.length;i++){
        const width=row[i];
        if(width)b(x,y,width,1,palette[i-1]);
        x+=width;
      }
      y++;
    }
  }
  for(const x of [17,29]){
    b(x,53,6,10,ink);b(x+1,56,4,4,'#904557');b(x+1,59,6,4,ink);
    b(x+1,60,5,2,'#b86154');b(x+1,60,2,1,gold);
  }
  // Flaring coat, cape and the little gold clasps along the hem.
  for(let j=0;j<18;j++){
    const l=18-Math.floor(j*.69),r=31+Math.floor(j*.35);
    b(l-2,40+j,r-l+4,1,ink);
    b(l,40+j,r-l,1,'#453080');b(l+2,40+j,6,1,purple);
    b(21,40+j,7,1,'#5443ad');b(28,40+j,r-28,1,'#ae68ce');
    b(28,40+j,2,1,gold);b(r-2,40+j,2,1,'#ffb598');
    if(j===15)b(l,40+j,r-l,1,gold);
  }
  b(10,58,24,1,ink);b(6,55,2,2,gold);
  star(c,19,51,3,lit);
  b(11,42,8,8,ink);b(12,44,6,5,purple);b(14,47,5,2,gold);b(15,49,4,3,'#ffbf91');
  b(33,42,8,5,ink);b(34,42,6,3,purple);b(38,41,2,4,gold);
  // Honey-coloured curls, cheeks and big glassy eyes under the brim.
  b(10,23,29,17,ink);b(12,29,28,9,ink);b(15,34,20,8,ink);
  b(11,26,26,12,'#b84e46');b(13,25,25,12,'#ffac48');
  b(16,31,22,7,'#ffc093');b(20,37,15,3,'#ffd799');b(21,31,16,7,'#ffe0ac');
  for(const x of [22,33]){
    b(x,31,3,5,ink);b(x-1,31,4,1,ink);b(x,34,3,2,'#463776');
    b(x+1,32,1,1,'#fff');b(x+1,35,1,1,'#62cbec');
  }
  b(19,36,4,2,'#ff8170');b(35,36,3,2,'#ff8170');
  b(28,36,3,1,'#a94856');b(29,37,1,1,'#fa6c63');
  for(const [x,y,n] of [[9,29,8],[12,32,10],[16,28,8],[20,25,6],[25,26,5],[28,26,3],[36,25,6]]){
    b(x,y,4,n,'#c36143');b(x+1,y,3,n-1,'#ffad44');b(x+2,y+1,2,Math.max(1,n-4),'#ffe790');
  }
  b(14,40,20,4,'#922956');b(17,40,17,2,'#fa5360');
  b(18,40,11,1,'#ffbd66');star(c,28,43,3,lit);
  // Crooked, gold-trimmed violet hat with a fallen star on the tip.
  const cap=[ink,'#432675','#7755cf','#a88ffe','#5e43ae','#ffc58d',ink];
  bands(0,[
    [11,9],[9,2,2,2,4,3,2,1],[7,2,3,4,5,4,2,1],[6,2,3,6,6,5,2,1],
    [5,2,4,8,6,6,2,1],[4,2,4,9,6,7,2,1],[4,2,3,10,7,7,2,1],
    [4,2,2,4,3,14,2,1],[4,3,0,0,0,0,0,1]
  ],cap);
  for(let j=0;j<15;j++){
    const x=17-Math.floor(.56*j),w=14+Math.round(1.05*j),y=6+j;
    b(x-2,y,w+4,1,ink);b(x,y,w,1,'#493087');
    b(x+2,y,5,1,purple);b(x+7,y,w-10,1,'#8d69eb');
    b(x+w-5,y,4,1,'#bba5ff');b(x+w-1,y,2,1,'#ffd89c');
  }
  // The space beneath the hooked tip is open to the sky.
  c.clearRect(8,8,6,2);b(7,7,8,1,ink);b(5,8,1,5,gold);star(c,5,13,4,gold);star(c,5,13,2,lit);
  star(c,24,11,4,lit);star(c,17,14,2,'#ede0ff');
  b(10,17,28,5,ink);b(11,17,26,4,'#b44559');b(12,18,26,2,'#ff955b');
  b(26,16,7,7,ink);b(27,17,5,5,gold);b(28,18,3,3,'#46e2d5');b(29,18,2,1,lit);
  b(5,21,38,6,ink);b(1,23,46,3,ink);b(7,25,34,3,ink);
  b(3,23,42,2,'#7049b6');b(8,22,33,2,'#a586ff');b(7,22,36,1,gold);
  b(37,22,6,1,lit);b(2,24,4,1,gold);b(42,24,4,1,'#ffd486');
  const rng=random(827);
  const flakes=Array.from({length:64},()=>[rng()*tau,rng(),rng(),rng()]);
  function mage(x,t,reduce){
    const time=reduce?0:t;
    const rise=ramp(1,2,t);
    const jump=reduce?0:6*Math.sin(Math.PI*rise)+2*Math.sin(time*2.6);
    const cast=ramp(2.2,4.5,t)*(1-ramp(6,8,t));
    const angle=.03+.66*cast+.09*Math.sin(time*1.8);
    g.save();g.translate(x,-jump);g.scale(1.63,1.63);
    // A scarf flies behind the caster as the wind picks up.
    for(let i=0;i<16;i++){
      const y=-23-i*.32+2*Math.sin(i*.32+time*3);
      box(g,-8-i,y,1,4,'#e74168');box(g,-8-i,y,1,1,'#ffa277');
    }
    g.drawImage(c.canvas,-26,-63);
    if(!reduce&&time%3.7>3.55)for(const i of [-4,7]){
      box(g,i,-32,3,5,'#ffd59b');box(g,i,-30,3,1,ink);
    }
    g.save();g.translate(14,-20);g.rotate(angle);
    box(g,-2,-26,4,42,ink);box(g,-1,-26,2,40,'#c86741');box(g,0,-24,1,36,gold);
    box(g,-2,-19,4,3,gold);box(g,-2,10,4,2,gold);g.restore();
    box(g,11,-22,6,5,ink);box(g,12,-22,4,4,'#ffc79a');
    const tx=14+26*Math.sin(angle),ty=-20-26*Math.cos(angle);
    glow(g,tx,ty,14,'#80eeff',.78);star(g,tx,ty,9,ink);star(g,tx,ty,8,gold);star(g,tx,ty,5,lit);
    star(g,tx,ty,3,'#fff');g.restore();
    return {x:x+1.63*tx,y:1.63*ty-jump};
  }
  function transform(x,t,reduce){
    const k=ramp(.1,1.24,t)*(1-ramp(1.28,2.4,t));
    const power=ramp(0,.6,t)*(1-ramp(5.5,8,t));
    if(!power)return;
    g.save();g.translate(x,0);
    glow(g,0,-44,93,'#996bff',power*.7);
    g.save();g.scale(1,.25);g.rotate(reduce?0:t*.68);
    g.globalAlpha=.87*power;g.lineWidth=1.5;g.strokeStyle='#83edff';
    for(const r of [39,46]){g.beginPath();g.arc(0,0,r,0,tau);g.stroke();}
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      pixelLine(g,39*Math.cos(a),39*Math.sin(a),39*Math.cos(a+tau*3/8),39*Math.sin(a+tau*3/8),lit);
    }
    g.restore();
    glow(g,0,-57,85,'#80fff9',k);glow(g,0,-61,55,'#ffcbfa',k);
    for(const [a,b,s] of flakes){
      const phase=reduce?b:(b+t*.36)%1;
      g.globalAlpha=power*Math.sin(phase*Math.PI);
      star(g,Math.cos(a+phase*tau)*(32+10*s),-phase*136,1+Math.floor(s*4),s<.5?'#9ef6ff':'#ffed9f');
    }
    g.restore();
  }
  // The curved flight and the glowing trail share a path. The final
  // point meets the rising disc just above the same mountain saddle.
  function meteor(t,w,h,start,target,reduce){
    if(t<2.6||t>16)return;
    const size=Math.min(h,w*1.42);
    const f=ramp(2.6,5.4,t);
    const travel=Math.max(0,Math.min(1,(t-5.45)/6.3));
    const path=u=>({
      x:start.x+(target.x-start.x)*u+Math.sin(u*Math.PI)*Math.min(w*.33,h*.54),
      y:start.y+(target.y-start.y)*u-Math.sin(u*Math.PI)*h*(reduce ? .14 : .38)
    });
    const pos=path(travel);
    const r=size*.038*f*(1+.21*Math.sin(travel*Math.PI));
    const burst=ramp(11,11.9,t)*(1-ramp(12,14.3,t));
    const trail=1-ramp(11.7,12.55,t);
    g.save();
    if(travel>0&&trail){
      // Molten core, gold fire, and a cool streak of ionised dust.
      g.lineCap='round';
      for(const [width,color] of [[2.4,'#a75bff44'],[1.5,'#ff762d'],[.91,'#ffe06b'],[.42,'#fffde0']]){
        g.strokeStyle=color;
        let prev=pos;
        for(let k=1;k<=34;k++){
          const q=k/34,u=travel-q*.27;
          if(u<0)break;
          const p=path(u);
          g.globalAlpha=trail*(1-q);g.lineWidth=Math.max(.4,r*width*(1-q));
          g.beginPath();g.moveTo(prev.x,prev.y);g.lineTo(p.x,p.y);g.stroke();
          prev=p;
        }
      }
      for(const [a,b,s] of flakes){
        const q=reduce?b:(b+t*.67)%1;
        if(travel<q*.34)continue;
        const p=path(travel-q*.34);
        g.globalAlpha=trail*(1-q);
        star(g,p.x+Math.sin(a)*r*(1+q),p.y+Math.cos(a)*r*(1+q),1+Math.floor(s*3),s>.35?'#ffe78b':'#debaff');
      }
    }
    g.globalAlpha=1;
    if(r>0&&t<12){
      glow(g,pos.x,pos.y,r*3.6,'#ff5f22',.91);
      glow(g,pos.x,pos.y,r*1.9,'#ffb932',.98);
      g.save();g.translate(pos.x,pos.y);g.scale(r/12,r/12);g.rotate(reduce?0:t*1.5);
      const stone=['#fff295','#ff9d35','#b53736','#4f2144','#742b3d'];
      for(let j=0;j<5;j++){
        g.fillStyle=stone[j];g.beginPath();
        for(let i=0;i<12;i++){
          const a=i*tau/12,d=12-j*1.23+Math.sin(i*13.2+j*.4)*1.3;
          g.lineTo(Math.cos(a)*d,Math.sin(a)*d);
        }
        g.closePath();g.fill();
      }
      pixelLine(g,-7,-6,-2,1,'#ff9f36',2);pixelLine(g,-2,2,4,0,'#ff692d',2);
      pixelLine(g,4,1,7,6,'#ffc532',1);pixelLine(g,4,1,5,-6,'#ff8731');
      box(g,-5,4,4,2,'#301d39');box(g,0,-5,3,2,'#bd4c3b');g.restore();
    }
    if(burst>0){
      glow(g,target.x,target.y,size*.35,'#ffc758',burst*.84);
      glow(g,target.x,target.y,size*.18,'#fff2ab',burst);
      star(g,target.x,target.y,1+Math.round(size*.09*burst),'#fffbe2');
    }
    const spread=ramp(11.45,16,t);
    if(spread>0&&spread<1){
      g.strokeStyle='#fff1a0';g.globalAlpha=(1-spread)*.7;
      g.beginPath();g.arc(target.x,target.y,spread*size*.31,0,tau);g.stroke();
      for(const [a,b,s] of flakes){
        const d=spread*size*(.13+.35*b);
        g.globalAlpha=(1-spread)*.9;
        star(g,target.x+Math.cos(a)*d,target.y+Math.sin(a)*d+spread*spread*size*.12,1+Math.round(s*3),s>.4?lit:'#ffbc78');
      }
    }
    g.restore();
  }
  return {mage,transform,meteor};
}
