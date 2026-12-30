/* No. 00. Paint only inside the windshield, on the same clock as traction.
   Fixed samples keep the cab stable on pause and never consume gameplay RNG. */
'use strict';
const zeroSky=(()=>{
  const tau=2*Math.PI;
  const unit=n=>n-Math.floor(n);
  const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
  const dust=Array.from({length:126},(_,i)=>[unit(i*.61803),unit(i*.754877),unit(i*.392137)]);
  function tint(g,stops){
    for(const [k,c] of stops)g.addColorStop(k,c);
    return g;
  }
  function flight(c,w,h,t){
    const q=ease((t-.25)/3.6);
    c.save();
    // An airliner crossing the horizon with sunlight along its wings.
    c.translate(w*(1.16-q*1.36),h*(.32-.19*q-.06*Math.sin(Math.PI*q)));
    const scale=Math.min(w/920,h/310)*(.44+.65*Math.sin(Math.PI*q));
    c.scale(scale,scale);c.rotate(.13-.22*q);
    for(const y of [-11,11]){
      const g=c.createLinearGradient(9,y,335,y);
      g.addColorStop(0,'#fff4cebb');g.addColorStop(1,'#deeeff00');
      c.fillStyle=g;c.beginPath();c.moveTo(12,y);c.lineTo(335,y-7);c.lineTo(335,y+9);c.fill();
    }
    c.fillStyle='#557592';c.beginPath();
    c.moveTo(-20,0);c.lineTo(20,-33);c.lineTo(26,-33);c.lineTo(5,0);c.fill();
    const hull=c.createLinearGradient(0,-6,0,7);
    c.fillStyle=tint(hull,[[0,'#fff6dd'],[.32,'#ffdf9c'],[.42,'#d8e3ef'],[.68,'#829abc'],[1,'#233a5c']]);
    c.beginPath();c.moveTo(-58,0);c.quadraticCurveTo(-55,-7,-40,-7);
    c.lineTo(36,-5);c.lineTo(50,-22);c.lineTo(57,-22);c.lineTo(54,-5);c.lineTo(62,0);
    c.quadraticCurveTo(30,8,-38,6);c.quadraticCurveTo(-58,6,-58,0);c.fill();
    c.fillStyle='#25445c';c.fillRect(-52,-4,7,2);
    for(let i=-40;i<32;i+=5)c.fillRect(i,-2,2,2);
    c.fillStyle='#b9d9ee';c.beginPath();c.moveTo(-18,1);c.lineTo(18,33);c.lineTo(25,33);c.lineTo(6,0);c.fill();
    c.fillStyle='#496785';c.fillRect(-11,10,15,6);
    c.fillStyle='#fdf8cd';c.fillRect(-11,10,15,2);c.fillRect(17,32,8,1);
    c.restore();
  }
  function draw(c,w,h,level){
    const t=S.t, ev=S.crossing, age=ev?t-ev.at:0;
    const burst=ev?ease(age/.65)*ease((4-age)/.72):0;
    const wave=zeroTrain.wavePhase();
    const power=ease(level*1.22);
    const deep=ease((Math.log10(Math.max(1,S.v/343))+.16)/2.45);
    const sky=Math.max(burst*.95,deep*.9);
    const x=w*(.5-Math.max(-.12,Math.min(.12,(R3x.yaw||0)*.81))), y=h*.452;
    const l=Math.min(w*.046,h*.135)+2, b=Math.max(6,h*.03)+2;
    c.save(); c.beginPath();
    if(c.roundRect)c.roundRect(l,b,w-2*l,h*.67-b,isN700ST()?Math.min(w*.15,h*.25):14);
    else c.rect(l,b,w-2*l,h*.67-b);
    c.clip();
    if(sky>.008){
      c.globalAlpha=sky;
      // A curved atmospheric limb. The track, lower glazing and gauges stay clear.
      const R=1.48*w, cy=R+h*.265;
      const g=c.createRadialGradient(x,cy,0,x,cy,R+h*.27);
      const band=(d,col)=>g.addColorStop((R+h*d)/(R+h*.27),col);
      band(-.22,'#5279ab00');band(-.09,'#6ac7f537');band(-.03,'#81d9ff7d');
      band(-.009,'#ffddb6b0');band(.005,'#ffe5bcf2');band(.027,'#5183c3');
      band(.077,'#173874');band(.18,'#081731');band(.27,'#060f25');
      c.fillStyle=g;c.fillRect(0,0,w,h*.52);
      c.fillStyle='#fff5de';
      for(const [u,v,z] of dust){
        const f=unit(u+t*(.001+.002*z)), j=.035+v*.225;
        if(j>.24+(f-.5)**2*.4)continue;
        c.globalAlpha=sky*(.3+.68*z);
        c.fillRect(f*w,j*h,.5+z*w*.001,.6+z*w*.0008);
      }
      if(ev?.key==='aurora'){
        c.globalCompositeOperation='screen';
        for(let i=0;i<90;i++){
          const s=i/90,top=h*(.18+.046*Math.sin(s*9+t*1.3)+.015*Math.sin(s*26-t));
          c.globalAlpha=(.16+.45*Math.sin(s*3)**2)*burst;
          c.fillStyle=tint(c.createLinearGradient(0,0,0,top),[[0,'#8238ab00'],[.56,'#804fbd55'],[.92,'#47edcfce'],[1,'#bbffdc00']]);
          c.fillRect(w*s,0,w/85,top);
        }
        c.globalCompositeOperation='source-over';
      }
      if(ev?.key==='meteor'||S.multiplier===10000){
        for(let i=0;i<10;i++){
          const [u,v,z]=dust[i+1],p=unit(t*(.44+.38*z)+u),a=w*(1.16*v-p*.36),d=h*(.06+.22*p+.04*u);
          c.globalAlpha=(ev?.key==='meteor'?burst:sky)*Math.sin(p*Math.PI);
          c.strokeStyle=tint(c.createLinearGradient(a,d,a+w*.118,d-h*.087),[[0,'#fff9cc'],[.12,'#ffab6dcc'],[1,'#de9b7400']]);
          c.lineWidth=.9+w*.0012*z;
          c.beginPath();c.moveTo(a,d);c.lineTo(a+w*.118,d-h*.087);c.stroke();
          c.fillStyle='#fffce2';c.fillRect(a-1,d-1,3,2);
        }
      }
      if(ev?.key==='jet'){c.globalAlpha=burst;flight(c,w,h,age);}
    }
    // Pinpoints close to the glass stretch outward with perspective.
    c.globalCompositeOperation='screen';
    for(let i=0;i<(w<740?34:63);i++){
      const [u,v,z]=dust[i],p=unit(t*(.67+z*.7)+u),a=tau*v;
      const r=.13+.58*p*p, k=.015+.125*power*p*p;
      const dx=Math.cos(a)*w,dy=Math.sin(a)*h*.72;
      const fade=ease((.61-(y+dy*r)/h)*10);
      if(!fade)continue;
      c.globalAlpha=fade*power*p*.65;
      c.strokeStyle=i%6?'#ceeaff':'#ffbe81'; c.lineWidth=.55+.9*z;
      c.beginPath();c.moveTo(x+dx*r,y+dy*r);c.lineTo(x+dx*(r+k),y+dy*(r+k));c.stroke();
    }
    const seam=S.endless?(t-S.seamAt)/.87:2;
    const pulse=wave>=0?wave:seam;
    if(pulse>=0&&pulse<1){
      const width=w*(.08+.62*pulse),g=c.createRadialGradient(0,0,0,0,0,width);
      c.translate(x,y);c.scale(1,.7);
      c.globalAlpha=Math.sin(pulse*Math.PI)*(wave>=0?.85:.54);
      c.fillStyle=tint(g,[[0,'#8cb1ff00'],[.63,'#85d4ff00'],[.82,'#9cefff4a'],[.895,'#fff6d6ad'],[.92,'#90dcff45'],[1,'#ffefd200']]);
      c.fillRect(-width,-width,width*2,width*2);
      for(const [u,v,z] of dust){
        const a=u*tau,r=width*(.81+.17*v);
        c.strokeStyle=z>.4?'#f9fdff77':'#89baff55';c.lineWidth=width*.012*v;
        c.beginPath();c.arc(0,0,r,a,a+z*.16);c.stroke();
      }
    }
    c.restore();
  }
  return {draw};
})();
