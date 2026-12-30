// Distant light pass. Coordinates are in the paintings' shared 1050 × 591
// reference space. Projection follows the camera crop, including on phones.
const {sin,cos,PI}=Math;
function brush(w,h,paint){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  paint(c.getContext('2d'));
  return c;
}
function bloom(rgb){
  return brush(96,96,c=>{
    const light=c.createRadialGradient(48,48,0,48,48,48);
    for(const [u,a] of [[0,1],[.13,.81],[.35,.41],[.65,.11],[1,0]])
      light.addColorStop(u,'rgba('+rgb+','+a+')');
    c.fillStyle=light;c.fillRect(0,0,96,96);
  });
}
// Vertical threads with a thin, bright lower hem. A whole curtain needs one
// reusable brush, no filter or per-pixel compositing at frame time.
function curtain(purple){
  return brush(4,128,c=>{
    const light=c.createLinearGradient(0,0,0,128);
    const ramp=purple?
      ['#8b66ff00','#9969ff1f','#636dff50','#6bafff77','#5cbfff2a','#5cf2ff00']:
      ['#405fff00','#4161f51a','#00cca453','#21ffaeaa','#4fffe931','#63e7ff00'];
    [0,.27,.6,.79,.83,1].forEach((u,i)=>light.addColorStop(u,ramp[i]));
    c.fillStyle=light;c.fillRect(0,0,4,128);
  });
}
const snowLights=[[91,325],[128,340],[208,320],[248,344],[424,327],[423,343],[524,343],
  [621,329],[679,345],[735,318],[831,342],[917,328],[974,276],[975,343]];
const bayLights=[[94,334],[120,340],[156,335],[180,320],[208,337],[230,338],[258,335],
  [288,336],[323,338],[350,339],[387,341],[980,298]];
export function skyLight(canvas,scene){
  const g=canvas.getContext('2d');
  const winter=scene==='snow',summer=scene==='valley';
  const amber=bloom('255,155,45'),gold=bloom('255,220,121'),silver=bloom('163,214,255');
  const white=bloom('255,250,231'),green=winter&&bloom('36,241,192');
  const veil=winter&&curtain(false),violet=winter&&curtain(true);
  const smoke=winter&&bloom('189,203,248');
  const shafts=summer&&brush(480,270,c=>{
    // Leave soft gaps in the sunbeams where the cloud is denser.
    const rays=c.createImageData(480,270);
    for(let y=0;y<270;y++)for(let x=0;x<480;x++){
      const v=y/270,u=(x-304*(1-v))/(149+270*v);
      if(u<0||u>1)continue;
      const beam=.54+.21*sin(u*40)+.17*sin(u*81)+.08*sin(u*18);
      const f=sin(PI*u)*sin(PI*v);
      const i=(480*y+x)*4;
      rays.data[i]=255;rays.data[i+1]=239;rays.data[i+2]=180;
      rays.data[i+3]=Math.round(91*beam*beam*f*f);
    }
    c.putImageData(rays,0,0);
  });
  const boat=scene==='bay'&&brush(64,35,c=>{
    const lines=(color,...boxes)=>{
      c.fillStyle=color;
      for(const box of boxes)c.fillRect(...box);
    };
    lines('#263147',[3,22,57,5],[9,27,45,4],[14,31,34,2],[15,14,21,8],[22,2,2,13],[34,18,16,4]);
    lines('#a35d61',[6,26,48,2],[16,13,20,1],[13,11,22,2],[24,4,7,1]);
    lines('#ffc181',[16,16,4,3],[22,16,4,3],[28,16,4,3],[21,1,3,2],[7,21,3,1],[54,20,6,2]);
  });
  function glow(img,x,y,w,h,a){
    g.globalAlpha=a;
    g.drawImage(img,x-w,y-h,w*2,h*2);
  }
  function shore(t){
    const lamps=winter?snowLights:bayLights;
    for(let i=0;i<lamps.length;i++){
      const [x,y]=lamps[i],a=.54+.11*sin(i*13+t*.83);
      glow(amber,x,y,winter?43:18,winter?25:13,a);
      glow(gold,x,y,winter?18:5,winter?7:5,a*.61);
    }
    // The reflections break into small horizontal strokes, each band
    // anchored to a separate light. Fade the ends instead of jumping.
    function glitter(x,y,w,h,colour,n,phase){
      g.fillStyle=colour;
      for(let i=0;i<n;i++){
        const u=(i*.618+t*.086)%1, s=i*73.75+phase;
        const dx=(sin(s)+cos(i*.84+t*.58))*.47;
        g.globalAlpha=(.23+.22*sin(s+t*1.82))*sin(u*PI);
        const span=(2+u*7)*(1+.52*sin(s+u*28));
        g.fillRect(x+w*dx-span*.5,y+h*u,span,.75+u*.74);
      }
    }
    if(winter){
      for(const x of [107,245,423,682,833,974])glitter(x,382,25,73,'#ffcf77',18,x);
      glow(green,602,416,106,42,.13+.07*cos(t*.53));
      glitter(607,382,43,90,'#70ffd8',36,133);
      glitter(919,382,28,74,'#eaffff',42,72);
    }else{
      for(const x of [93,121,225,323,946])glitter(x,355,14,62,'#ffba63',12,x);
      glitter(737,349,67,208,'#ffcc83',112,0);
      glitter(726,350,143,95,'#ff9e73',54,28);
    }
  }
  function aurora(t,left,right){
    // Follow the diagonal ridge with two overlapping travelling folds.
    // The taller curtain crosses the artwork's existing lights at the pass.
    const step=Math.max(1,Math.ceil(2/g.getTransform().a));
    for(let x=Math.max(0,Math.floor(left/step)*step);x<Math.min(1050,right);x+=step){
      const v=x*.011-t*.31,f=sin(v+.9*sin(1.32*v+t*.45));
      const band=140-x*.082+31*f+20*sin(x*.009+t*.23);
      const brightness=.5+.5*sin(x*.028-t*.78+.6*f);
      const thread=.79+.11*sin(x*.47+t*.11+3*f)+.095*sin(x*1.933+f);
      const strength=thread*(.46+.54*brightness)*Math.min(1,x/190);
      const height=96+54*brightness+23*f;
      g.globalAlpha=strength;
      g.drawImage(veil,x,band-height*.79,step+.3,height);
      const echo=band-32+17*sin(x*.021+t*.38);
      g.globalAlpha=strength*.78;
      g.drawImage(violet,x,echo-94,step+.3,118);
    }
    glow(green,615+103*sin(t*.37),112-20*sin(t*.37),241,74,.26);
    glow(silver,955,93,92,92,.43);
    glow(white,955,93,31,31,.57);
    // Chimney smoke, carried across the pines by a light breeze.
    for(const x of [428,697])for(let i=0;i<14;i++){
      const v=(i/14+t*.131+x)%1,r=3+v*14;
      glow(smoke,x+24*v*v+v*4*sin(i+t*.55),301-v*51,r,r*.86,.18*(1-v));
    }
  }
  function lighthouse(t){
    glow(amber,734,331,203,84,.34+.05*cos(t*.41));
    glow(gold,734,328,87,22,.49);
    glow(amber,728,378,110,53,.16);
    glow(gold,956,65,55,55,.18);
    // The beacon sweeps across the mouth of the bay before rotating inland.
    const phase=t*.38+.14,reach=cos(phase);
    g.save();g.translate(961,270);g.scale(-reach,1);
    g.rotate(.12+.16*sin(phase));
    const cone=g.createLinearGradient(0,0,334,0);
    cone.addColorStop(0,'#fff8c3');cone.addColorStop(.4,'#ffe9a976');cone.addColorStop(1,'#ffebb100');
    g.fillStyle=cone;
    for(let i=1;i<=7;i++){
      g.globalAlpha=.086*Math.abs(reach);
      g.beginPath();g.moveTo(0,-1);g.lineTo(334,-i*3.7);
      g.lineTo(334,i*3.7);g.lineTo(0,1);g.fill();
    }
    g.restore();
    glow(gold,961,270,29,26,.76);
    glow(white,961,270,15,6,.54+.32*sin(phase));
    const x=(810+t*6)%1190-70,y=368+1.2*sin(t*1.13);
    g.globalAlpha=1;g.drawImage(boat,x,y,47,26);
    glow(amber,x+18,y+13,16,8,.53);
    glow(gold,x+16,y+1,6,5,.8);
    g.fillStyle='#ffce99';
    for(let i=0;i<18;i++){
      const f=(i+t*2.2)%18;
      g.globalAlpha=.39*(1-f/18);
      g.fillRect(x+18+sin(i+t)*6,y+26+1.74*f,4,1.4);
    }
    g.fillStyle='#aacbdb';
    for(let i=0;i<22;i++){
      const f=(i+t*3.8)%22;
      g.globalAlpha=.45*(1-f/22);
      g.fillRect(x-2.6*f,y+24+f*.5+sin(i+t),9,1);
    }
  }
  function mist(t){
    const dx=28*sin(t*.19);
    g.globalAlpha=.82+.16*sin(t*.29);
    g.drawImage(shafts,-55+dx,-42,1050,555);
    glow(gold,708+dx,134,306,216,.24);
    glow(white,466+dx,296,222,35,.23);
    for(let i=0;i<9;i++){
      const x=105+i*99+19*sin(t*.13+i);
      const y=200+97*sin(x*.003);
      glow(silver,x,y,115,24,.18+.10*sin(t*.27+i));
    }
    // Sunlight and passing cloud shadows on the rice paddies.
    g.fillStyle='#122d64';
    for(let i=0;i<2;i++){
      const x=390+366*sin(t*.084+3*i);
      const shade=g.createRadialGradient(x,0,0,x,0,187);
      shade.addColorStop(0,'#12366345');shade.addColorStop(1,'#12366300');
      g.save();g.translate(0,353+i*42);g.scale(1,.28);
      g.globalAlpha=.85;g.fillStyle=shade;g.fillRect(x-187,-187,374,374);g.restore();
    }
    g.fillStyle='#fffce4';
    for(let i=0;i<69;i++){
      g.globalAlpha=.65*Math.max(0,sin(i+t*1.3))**5;
      g.fillRect(20+i*117.6%1014,433+i*49%27,3+i%8,1.5);
    }
    for(let i=0;i<17;i++){
      const f=(t*.68+i*.157)%1;
      g.globalAlpha=.45*sin(f*PI);g.fillRect(122+(i*3%9)+f*4,247+f*36,1.5,7);
    }
    // A loose V of egrets gliding out of the valley, with individual wing beats.
    const x=(568+t*21)%1250-96;
    g.strokeStyle='#fffdea';g.lineWidth=1.65;g.globalAlpha=.96;
    for(let i=0;i<7;i++){
      const wing=4.1*sin(t*4.45+i*1.75);
      const a=x-i*16, b=217+19*sin(t*.29+i*.15)+(i%2?1:-1)*i*4;
      g.beginPath();g.moveTo(a-7,b-wing);g.quadraticCurveTo(a-4,b-3,a,b);
      g.quadraticCurveTo(a+4,b-3,a+7,b-wing);g.stroke();
    }
  }
  return function draw(t,{x,y,w,h}){
    const W=canvas.width;
    g.clearRect(0,0,W,canvas.height);
    if(!(w>0&&h>0))return;
    g.save();
    g.setTransform(w/1050,0,0,h/591,x,y);
    if(summer)mist(t);
    else{
      shore(t);
      if(winter)aurora(t,-1050*x/w,1050*(W-x)/w);
      else lighthouse(t);
      g.fillStyle='#fffee4';
      for(let i=0;i<50;i++){
        const xx=i*183.7%1024, yy=10+i*43%109;
        const a=(.5+.5*cos(t*(.58+i%3*.14)+i*3.72))**3;
        if(a<.1)continue;
        glow(silver,xx,yy,4,4,a*.55);
        g.globalAlpha=a*.8;g.fillRect(xx,yy,1.3,1.3);
      }
    }
    g.restore();
  };
}
