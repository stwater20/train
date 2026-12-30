/* At the lookout. Pixel scenery is built once, then projected at different
   depths. The light, moving cloud banks and sun all follow the same playhead. */
import {createSpell} from './zhushan-spell.js?v=2026123081';
const lengthSec=26, tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t, sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
const ramp=(a,b,x)=>ease(sat((x-a)/(b-a)));
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function noiseField(){
  const rnd=random(356);
  const a=Float32Array.from({length:65536},rnd);
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),k=(i+256*j)&65535;
    const s=ease(x-i),t=ease(y-j);
    return mix(mix(a[k],a[(k+1)&65535],s),mix(a[(k+256)&65535],a[(k+257)&65535],s),t);
  };
}
const noise=noiseField();
function texture(w,h,staticLayer=true){
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);
  // Large numbers of one-pixel details are cheaper to rasterise once on
  // the CPU than to submit individually to a mobile GPU.
  return canvas.getContext('2d',{willReadFrequently:staticLayer});
}
function rgb(a,b,t){
  const channel=s=>Math.round(mix((a>>s)&255,(b>>s)&255,t));
  return 'rgb('+channel(16)+','+channel(8)+','+channel(0)+')';
}
function wash(g,h,stops){
  const fill=g.createLinearGradient(0,0,0,h);
  for(const [p,c] of stops)fill.addColorStop(p,c);
  return fill;
}
function glow(g,x,y,r,c,alpha){
  if(alpha<=0)return;
  const a=g.createRadialGradient(x,y,0,x,y,r);
  a.addColorStop(0,c);a.addColorStop(.28,c+'99');a.addColorStop(.65,c+'32');a.addColorStop(1,c+'00');
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=alpha;
  g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
}
function box(g,x,y,w,h,c){
  g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function pixelLine(g,x,y,u,v,c,weight=1){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
  for(let i=0;i<=n;i++)box(g,mix(x,u,i/n),mix(y,v,i/n),weight,weight,c);
}

// One texture per cloud shelf. Sample the density a little higher and farther
// east to pick out backlit edges and the shadows under the next billow.
function cloudLayer(w,h,level,sky,overcast){
  const field=new Float32Array(w*h);
  const off=level*17.6;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/h,v=y/h;
    const bend=noise(u*1.8,v*2+off);
    const a=u*(sky?2.4:3.6)+off,b=v*(sky?9:5)+bend*.84+.18*Math.sin(u*3+off);
    const f=.47*noise(a,b)+.26*noise(a*2.2,b*1.9)+.15*noise(a*4.5,b*4.3)+
      .08*noise(a*9.1,b*9.3)+.04*noise(a*19,b*18);
    const lift=sky?0:(v-.35)*1.18;
    field[x+y*w]=f+lift;
  }
  const g=texture(w,h),data=g.createImageData(w,h),pixels=data.data;
  const cut=sky?(overcast?.36:.545):.50;
  const a=sky?(overcast?[56,64,103]:[89,58,108]):[57,70,122];
  const b=sky?(overcast?[192,186,196]:[255,178,128]):[255,225,202];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const v=y/h,i=x+w*y,f=field[i],dir=Math.tanh((w*.5-x)/h);
    if(f<cut-.075)continue;
    const sample=r=>field[Math.max(0,y-r)*w+x+Math.round(dir*r*.85)];
    const rim=2.3*(f-sample(2))+1.08*(f-sample(6))+.47*(f-sample(15));
    const lit=sat((sky?.4:.37)+rim*.92+(sky?.5-v:.35-v)*.46);
    const edge=1-ramp(cut-.01,cut+.105,f);
    const k=Math.round(sat(lit*.91+edge*.25)*10)/10;
    const opacity=ramp(cut-.075,cut+.04,f)*ramp(0,.17,v)*(1-ramp(.66,1,v));
    for(let j=0;j<3;j++)pixels[4*i+j]=mix(a[j],b[j],k);
    pixels[4*i+3]=255*opacity;
  }
  g.putImageData(data,0,0);
  return g.canvas;
}

// A broken ridge at the centre lets the first sliver of sun appear before
// the neighbouring summits light up. Strata follow the local slope.
function range(w,h,layer){
  const g=texture(w,h),rnd=random(184+layer);
  const side=layer%2?-1:1;
  const tops=[],seed=layer*13+8;
  for(let x=0;x<w;x++){
    const u=(x-w/2)/h;
    const f=noise(u*4,seed)*.58+noise(u*11,seed)*.25+noise(u*29,seed)*.10+
      noise(u*71,seed)*.05+noise(u*138,seed)*.02;
    const peak=Math.max(0,1-Math.abs(u-[.235,-.36,.51,-.67,.78][layer])*(layer<2?5:3.8));
    const lift=[.101,.152,.063,.085,.062][layer]*peak;
    const slope=layer<2?.03:Math.max(0,Math.abs(u)-.14)*.26*(u*side<0?.55:1);
    const y=[.47,.512,.594,.703,.831][layer]-lift-slope-(f-.5)*.19;
    tops.push(Math.round(h*y));
  }
  const shadow=[0x91677d,0x6e5071,0x45416a,0x233053,0x13243d][layer];
  const light=[0xfbaa7e,0xda8a83,0x976987,0x536086,0x27506a][layer];
  const tint=[0xffc495,0xf3ab9d,0xc9a4bc,0x949bc5,0x6682a6][layer];
  const data=g.createImageData(w,h),pixels=data.data;
  const colors=Array.from({length:12},(_,i)=>[16,8,0].map(s=>mix((shadow>>s)&255,(light>>s)&255,i/11)));
  for(let x=0;x<w;x++){
    const y=tops[x],dir=Math.tanh((w*.5-x)/(h*.112));
    for(let d=0;d<h-y;d++){
      let color=colors[0];
      if(d<h*.18){
        const u=x+dir*d*.47+(noise(x*.048,d*.038+seed)-.5)*10;
        const j=Math.round(u),base=tops[j]??y;
        const grade=((tops[Math.round(u+dir*6)]??base)-base)/6;
        const fold=.58*noise(u*.078,seed+d*.018)+.27*noise(u*.22,seed+d*.045)+.15*rnd();
        const face=sat(.23+.47*grade+(fold-.45)*1.25+(d<2?.14:0));
        const k=face*(1-ramp(2,h*.18,d));
        color=colors[Math.round(k*11)];
      }
      const i=4*(x+(y+d)*w);
      pixels[i]=color[0];pixels[i+1]=color[1];pixels[i+2]=color[2];pixels[i+3]=255;
    }
  }
  g.putImageData(data,0,0);
  for(let i=0;i<w;i++)if(rnd()>.39)box(g,i,tops[i],1,1,rgb(light,tint,rnd()*.65));
  g.globalCompositeOperation='source-atop';
  box(g,0,0,w,h,wash(g,h,[[0,'#bbcaff00'],[.415+layer*.08,'#caa9bc00'],
    [.58+layer*.08,layer<2?'#ffb597a6':'#a598b88a'],[1,'#485880c4']]));
  return {canvas:g.canvas,crest:tops[Math.floor(w/2)]};
}

// Two irregular curtains of conifers sit between the camera and the valley.
// The needles nearest the opening catch a copper rim.
function cedar(g,x,y,height,spread,dir,rnd,lit){
  const bark=lit?'#201b33':'#132038';
  const colors=lit?['#141a32','#19223a','#26354a','#394553','#805251','#ec9260']:
    ['#122039','#172843','#213956','#294962','#405674','#795877'];
  const lean=(rnd()-.5)*height*.085;
  const trunk=Math.max(1,Math.floor(height*.024));
  pixelLine(g,x,y,x+lean,y-height,bark,trunk);
  pixelLine(g,x+trunk*.65*dir,y,x+lean,y-height*.94,colors[3]);
  for(let i=0;i<height*.65;i++){
    const p=(height*.65-i)/(height*.65);
    const mid=x+lean*(1-p),v=y-height*(1-p),sign=rnd()<.5?-1:1;
    const len=(.28+.86*rnd())*spread*Math.pow(p,.53);
    const drop=len*(rnd()*.41+.09);
    const k=sign===dir&&rnd()>.42?1:0;
    for(let j=0;j<len;j++){
      const u=j/len,bx=mid+sign*j,by=v+drop*(1-(1-u)**2)-u*u*len*.13;
      const l=1+Math.floor((.34+rnd())*Math.min(height*.054,8)*(1-u*.74));
      box(g,bx,by,1,l,colors[rnd()<.72?k:k+1]);
      if(rnd()<.37)box(g,bx,by-1,2,1,colors[k+2]);
      if(sign===dir&&u>.69&&rnd()<.34)box(g,bx,by-1,1,1,colors[rnd()>.67?5:4]);
    }
  }
}
function treeline(w,h,near){
  const g=texture(w,h),rnd=random(near?541:341);
  for(const side of [-1,1]){
    const edge=side===-1?0:w;
    const count=near?6:Math.ceil(w*.25);
    for(let i=0;i<count;i++){
      const u=near?(i+rnd())/count:rnd();
      const x=edge-side*u*w*(near?.16:.51);
      const height=h*(near?mix(.86,.23,u):(.03+rnd()*.15));
      const y=h*(near?.9+.19*rnd():.655+.27*u+.03*noise(x*.04,76));
      if(!near)box(g,x,y,5,h,'#122039');
      cedar(g,x,y,height,height*(near?.19:.20),-side,rnd,near);
    }
  }
  return g.canvas;
}

// Close branches pass the frame before the first light reaches the deck.
function canopy(w,h){
  const g=texture(w,h),rnd=random(431),span=Math.min(w*.29,h*.48);
  for(const side of [-1,1]){
    const edge=side===1?0:w;
    const reach=span*(side===1?1:.76);
    for(let branch=0;branch<4;branch++){
      const length=reach*(1-.225*branch);
      const y0=h*(branch*.084-.035);
      let last=y0;
      for(let j=0;j<length;j++){
        const k=j/length,x=edge+side*j;
        const y=y0+h*(k*.14+.02*Math.sin(k*3.8+branch*4)+.015*noise(k*8,branch));
        pixelLine(g,x-side,last,x,y,'#101226',Math.ceil(1+7*(1-k)));
        last=y;
        if(rnd()>.28)continue;
        const up=rnd()>.5?-1:1,dist=(.48+rnd())*(1-k*.65)*h*.079;
        for(let i=0;i<dist;i++){
          const u=x+i*side,v=y+up*i*.65+Math.sin(i/dist*3)*3;
          box(g,u,v,2,2,'#101429');
          const n=(rnd()*.84+.24)*Math.min(11,(dist-i)*.63);
          pixelLine(g,u,v,u+n*.72*side,v+n*up,'#10172b',2);
          pixelLine(g,u,v,u+n*.64*side,v-n*.36*up,'#1a2237',1);
          if(rnd()<.24)box(g,u+n*.72*side,v+n*up,1,1,up>0?'#bd6e42':'#2b374e');
        }
      }
    }
  }
  return g.canvas;
}

// Back-facing hikers, drawn one texel at a time. Each coat, knitted cap,
// pack, boot and buckle has a separate strip of reflected sky and rim light.
function hiker(red){
  const g=texture(38,62);
  const coat=red?['#35203b','#692341','#ab3444','#df5644','#ff9354']:
    ['#232344','#293659','#26536a','#417c8c','#8cb8af'];
  const cap=red?['#572b3a','#a95835','#ef953b','#ffda72','#fff3ad']:
    ['#541d37','#8c2938','#ce4439','#fd7752','#ffcc76'];
  const rim='#ffd484',ink='#131729';
  const b=(x,y,w,h,c)=>box(g,x,y,w,h,c);
  // Weight on the outside foot.
  for(const x of [10,20]){
    const shift=x<15?-1:1;
    b(x+shift,54,8,6,ink);b(x+2*shift,57,9,3,ink);
    b(x+shift,55,7,2,'#6d4341');b(x+shift,54,5,1,'#ae6652');
    b(x,37,7,18,ink);b(x+1,39,5,14,'#242338');
    b(x+5,44,1,8,'#474358');b(x+2,49,4,1,'#32304a');
    b(x+6,50,1,4,'#b27658');
  }
  b(8,22,22,21,ink);b(10,20,18,24,ink);
  b(8,25,22,16,coat[1]);b(10,22,19,20,coat[2]);
  b(12,21,14,20,coat[3]);b(10,38,17,2,coat[1]);
  b(9,40,20,2,coat[2]);b(27,38,2,4,coat[4]);
  for(const x of [6,27]){
    b(x,24,6,14,ink);b(x-1,29,7,7,ink);
    b(x,27,5,10,coat[1]);b(x+1,24,4,11,coat[2]);
    b(x+1,24,4,3,coat[3]);b(x,31,4,1,coat[0]);
    b(x,35,5,2,coat[3]);b(x+2,37,3,2,ink);
    b(x+4,25,1,8,coat[4]);b(x+5,27,1,6,rim);
  }
  // Hood and scarf.
  b(9,17,20,9,coat[0]);b(8,20,22,4,coat[2]);
  b(13,21,12,6,coat[3]);b(15,25,8,3,coat[1]);
  b(9,18,20,4,cap[0]);b(10,20,20,2,cap[1]);b(22,21,7,1,cap[3]);
  // Pack with flap, seams and double leather straps.
  const pack=red?['#282031','#513039','#834336','#be693c']:['#241f34','#433347','#6c4542','#ac6745'];
  b(11,24,15,16,ink);b(10,27,17,11,ink);
  b(12,25,13,14,pack[1]);b(13,25,11,12,pack[2]);
  b(11,26,15,5,pack[1]);b(12,26,13,3,pack[3]);
  b(13,29,11,1,pack[2]);b(14,32,9,5,pack[1]);b(15,33,7,3,pack[2]);
  b(14,32,9,1,pack[3]);b(25,27,1,9,coat[4]);
  for(const x of [14,21]){
    b(x,26,2,6,pack[0]);b(x,29,2,2,'#e6ac63');b(x,29,1,1,rim);
  }
  // Tousled hair, wool ribbing and pompom.
  b(11,10,17,10,ink);b(10,13,19,5,'#352134');
  b(13,15,13,4,'#492837');b(26,13,3,4,'#f2a064');
  if(red)for(let i=0;i<5;i++)b(11+i*2,14,2,6+i%3,'#372035');
  b(11,6,16,8,cap[0]);b(13,4,12,8,cap[1]);b(15,3,9,7,cap[2]);
  b(12,7,15,5,cap[2]);b(16,5,10,3,cap[2]);b(22,5,3,3,cap[3]);
  b(17,1,5,4,cap[2]);b(18,0,4,2,cap[3]);b(21,1,2,2,cap[4]);
  b(10,10,19,5,cap[0]);b(11,10,18,4,cap[2]);b(11,10,17,1,cap[3]);
  for(let x=12;x<28;x+=3)b(x,11,1,3,cap[1]);
  b(27,9,2,5,cap[3]);b(28,10,1,4,cap[4]);b(26,7,1,3,cap[4]);
  return g.canvas;
}

function timber(w,h){
  const g=texture(w,h),rnd=random(204);
  const ledge=80,top=ledge-52;
  // Planked floor in perspective, including weathered grain and nail heads.
  box(g,0,ledge,w,h-ledge,wash(g,h,[[0,'#1b172d'],[ledge/h,'#815459'],[(ledge+68)/h,'#392b42'],[1,'#181a30']]));
  for(let i=0;i<w*1.5;i++){
    const x=rnd()*w,y=ledge+rnd()*(h-ledge);
    box(g,x,y,2+rnd()*32,1,rnd()<.5?'#1d182f44':'#ffb06924');
  }
  for(let y=ledge,depth=3,row=0;y<h;depth*=1.23,row++){
    box(g,0,y,w,1,'#21182c');box(g,0,y+1,w,1,'#ed946350');
    for(let x=(row%3)*53-80;x<w;x+=163){
      const u=(x-w*.5)*depth/145;
      pixelLine(g,x,y,x+u,y+depth,'#22192b');
      box(g,x+4,y+2,1,1,'#ffe3987a');box(g,x-4,y+2,1,1,'#190f2b');
    }
    y+=depth;
  }
  for(let x=w/2-15*Math.ceil(w/30);x<w+10;x+=15){
    const u=x+(w/2-x)*.018;
    pixelLine(g,x,top+5,u,ledge,'#19172c',3);
    pixelLine(g,x,top+7,u,ledge,'#6f4341');
  }
  for(const y of [top+5,ledge-10]){
    box(g,0,y,w,5,'#281d30');box(g,0,y,w,1,'#a95d44');box(g,0,y+2,w,1,'#543241');
  }
  box(g,0,top-2,w,7,'#20182b');box(g,0,top-1,w,3,'#84403c');box(g,0,top-2,w,1,'#ffbd68');
  for(let i=0;i<w*.18;i++)box(g,rnd()*w,top-1,2+10*rnd(),1,'#b56849');
  for(const sign of [-1,1])for(let d=58;d<w/2+15;d+=114){
    const x=Math.round(w/2)+sign*d;
    box(g,x-5,top-3,11,59,'#1a162a');box(g,x-4,top,9,52,'#3a2533');
    box(g,x-3,top,5,51,'#492d37');box(g,x-sign*5,top-2,1,56,'#b06348');
    for(let j=0;j<10;j++)box(g,x-3+rnd()*6,top+1+rnd()*31,1,4+rnd()*16,'#2419328c');
    box(g,x-7,top-5,15,5,'#22192b');box(g,x-6,top-6,13,2,'#6e4142');box(g,x-5,top-6,11,1,'#ffb662');
    box(g,x-6,ledge-9,13,13,'#19172a');box(g,x-6,ledge-8,12,1,'#64404a');
    for(const y of [top+5,ledge-4]){box(g,x-1,y,3,3,'#13152a');box(g,x,y,2,1,'#9a6755');}
  }
  return g.canvas;
}

function lantern(g,x,y,alpha){
  box(g,x-6,y-16,13,16,'#1d182b');box(g,x-4,y-14,9,12,'#9a4235');
  box(g,x-3,y-13,7,10,'#ff9836');box(g,x-2,y-13,5,10,'#ffe388');
  box(g,x-1,y-12,3,8,'#fffce2');box(g,x-5,y-9,11,1,'#c45b31');
  box(g,x-8,y-17,17,3,'#16162b');box(g,x-6,y-19,13,2,'#3f2a37');
  box(g,x-4,y-20,9,1,'#b37250');
  glow(g,x,y-8,35,'#ff7029',alpha*.68);
  glow(g,x,y-8,12,'#ffbc45',alpha);
}
function signboard(g,x,y){
  const rnd=random(208);
  box(g,x-4,y+3,9,2-y,'#221b2a');box(g,x-4,y+5,2,-y,'#99634c');
  box(g,x-34,y-1,68,35,'#1b1325');box(g,x-33,y,66,32,'#97573b');
  box(g,x-32,y+1,64,30,'#4f2930');box(g,x-33,y,65,1,'#ffbf66');
  for(let i=0;i<85;i++)box(g,x-31+rnd()*53,y+2+rnd()*27,rnd()*8,1,'#ec874525');
  for(const sign of [-1,1]){
    box(g,x+sign*29,y+15,2,2,'#1a1824');box(g,x+sign*29,y+15,1,1,'#ffc883');
  }
  // Hand-letter the station name to keep the same pixels in all locales.
  const c='#ffeab6';
  const glyphs=[
    ['0100011111','0010010001','1111010001','0001010001','0010011111','0111001010','1010101010','0010001010','0010010011'],
    ['000010000','000010000','000010000','100010001','100010001','100010001','100010001','111111111','100000001']
  ];
  glyphs.forEach((glyph,i)=>glyph.forEach((row,j)=>[...row].forEach((b,k)=>{
    if(b==='1')box(g,x-21+24*i+2*k,y+4+2*j,2,2,c);
  })));
  const altitude=['111001111100111','000000000010100','101101111001001','111100111001111','010110010010111'];
  altitude.forEach((bits,i)=>[...bits].forEach((b,j)=>{
    if(b==='1')box(g,x-14+i*4+j%3,y+25+Math.floor(j/3),1,1,'#ffcd92');
  }));
  box(g,x+9,y+26,5,1,'#ffcd92');
  for(let i=0;i<=4;i+=2)box(g,x+9+i,y+27,1,3,'#ffcd92');
}

function landscape(view,clear){
  // The sky is graded in display pixels. The ridges, people and rail keep
  // a fixed pixel pitch, even on a Retina display or after a rotation.
  const ratio=view.width/view.height;
  const h=Math.round(Math.min(562,Math.max(245,Math.min(1024/ratio,ratio<.95?518:400))));
  const w=Math.round(h*ratio),mid=w/2,wide=w+124;
  const g=texture(w*2,h*2,false),sky=g.canvas,rnd=random(2451);
  g.scale(2,2);
  const cloud=(y,size,level,high=false)=>{
    const height=Math.round(h*size);
    return {img:cloudLayer(wide,height,level,high,!clear),y:h*y};
  };
  const high=cloud(-.08,.59,3,true), streak=cloud(.23,.32,7,true);
  const banks=[cloud(.422,.27,8),cloud(.49,.32,9),cloud(.557,.37,2)];
  const ridges=Array.from({length:5},(_,i)=>range(wide,h,i));
  const trees=treeline(w,h,false),pines=treeline(w,h,true),boughs=canopy(w,h);
  const floor=timber(wide,330),people=[hiker(false),hiker(true)];
  const stars=Array.from({length:Math.round(w*.29)},()=>[rnd()*w,rnd()*.42*h,rnd(),rnd()*tau]);
  const dust=Array.from({length:56},()=>[rnd()*w,rnd(),rnd()*6,rnd()]);
  const beams=Array.from({length:25},()=>[(rnd()-.5)*2.85,.01+rnd()*.109,.09+rnd()*.09]);
  const horizon=ridges[0].crest;
  const context=view.getContext('2d',{alpha:false});
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place=(img,x,y,alpha=1)=>{
    g.globalAlpha=alpha;g.drawImage(img,x,y);g.globalAlpha=1;
  };
  const spell=clear?null:createSpell(g,{texture,box,glow,ramp,random,pixelLine});
  function draw(t,magic){
    const sun=clear?1:magic?ramp(11.1,12.7,t):0;
    const veil=clear?0:magic?1-ramp(9.8,13.8,t):1;
    const p=t/lengthSec,light=ramp(0,.84,p),heat=sun*ramp(.24,.68,p),lift=ramp(.08,1,p);
    const travel=reduce?0:ramp(0,1,p);
    const pan=reduce?0:Math.sin((p-.66)*2.4);
    const time=reduce?6:t, sx=Math.round(mid+pan*1.1);
    const sy=horizon+h*(.088-.239*lift),r=Math.max(1,Math.round(Math.min(.056*h,.094*w)*sun));
    const dawn=(night,warm,mist)=>{
      const channel=s=>Math.round(mix((warm>>s)&255,(mist>>s)&255,veil));
      return rgb(night,(channel(16)<<16)|(channel(8)<<8)|channel(0),light);
    };
    g.imageSmoothingEnabled=false;
    // Twilight, the Belt of Venus and the golden band on the eastern horizon.
    box(g,0,0,w,h,wash(g,h,[
      [0,dawn(0x080f2b,0x305e95,0x273e66)],[.13,dawn(0x152655,0x8979ae,0x5c698f)],
      [.275,dawn(0x514379,0xff9c89,0xa292a4)],[.39,dawn(0xba6075,0xffce74,0xf0ada0)],
      [.48,dawn(0xfb976d,0xffefab,0xffcfaa)],[.68,'#fcd7b5'],[1,'#ad7592']
    ]));
    for(const [x,y,b,a] of stars){
      g.globalAlpha=(.56+.4*Math.sin(a+time*1.8))*(1-ramp(0,.47,p))*(1-ramp(.17,.43,y/h));
      box(g,x,y,1,1,'#fff9e2');
      if(b>.965){g.globalAlpha*=.52;box(g,x-1,y,3,1,'#ffe3ba');box(g,x,y-1,1,3,'#ffe3ba');}
    }
    g.globalAlpha=1;
    glow(g,sx,h*.48,h*.58,'#ff6838',.44+.35*light);
    place(high.img,-64+time*.58,high.y,(.62+.26*veil)*(.52+light*.48));
    if(sun){
      glow(g,sx,sy,h*.31,'#ff7924',.64*sun+.3*heat);
      glow(g,sx,sy,h*.14,'#ffb22a',.85*sun);
      const ray=g.createRadialGradient(sx,sy,0,sx,sy,.54*h);
      ray.addColorStop(0,'#fff4b6');ray.addColorStop(.54,'#ffd89283');ray.addColorStop(1,'#ffcc7f00');
      for(const [a,width,alpha] of beams){
        const angle=a+.025*Math.sin(time*.15+a*8);
        g.globalAlpha=heat*alpha;g.fillStyle=ray;g.beginPath();g.moveTo(sx,sy);
        g.lineTo(sx+h*Math.sin(angle),sy-h*Math.cos(angle));
        g.lineTo(sx+h*Math.sin(angle+width),sy-h*Math.cos(angle+width));g.fill();
      }
      g.globalAlpha=1;
      for(let i=-r;i<=r;i++){
        const size=Math.round(Math.sqrt(r*r-i*i));
        box(g,sx-size,sy+i,size*2+1,1,rgb(0xfffff2,0xffec98,(i+r)/(2*r)));
      }
    }
    place(streak.img,-48-time*.78,streak.y,.19+.75*veil);
    if(veil)place(high.img,-73+time*1.3,h*.14,.81*veil);
    // Each bank of mist passes in front of one ridge and behind the next.
    for(let i=0;i<ridges.length;i++){
      place(ridges[i].canvas,-62+pan*[1,2,4,8,12][i],0);
      if(i===1||i===2||i===3){
        const bank=banks[i-1];
        place(bank.img,-65+(i===2?-1:1)*time*(.36+i*.51),bank.y,.92+.08*veil);
      }
    }
    if(veil){
      place(banks[1].img,-20-time*1.5,h*.32,.86*veil);
      place(banks[0].img,-67+time*1.28,h*.405,.82*veil);
    }
    // Shadow colour falls away from blue through mauve to warm haze.
    g.globalAlpha=mix(.57-.56*light,.53-.31*light,veil);
    box(g,0,0,w,h,rgb(0x111d4b,0x25355a,veil));g.globalAlpha=1;
    glow(g,sx,horizon,h*.4,'#ef9478',veil*.39);
    glow(g,sx,horizon,h*.4,'#ff5a1a',sun*(.28+.53*heat));
    if(sun){
      const edge=ramp(horizon+r,horizon-r,sy);
      glow(g,sx,h*.556,h*.24,'#ffbc59',edge*.43);
      glow(g,sx,Math.min(horizon,sy),r*2.7,'#ff8226',edge*.74);
      glow(g,sx,Math.min(horizon,sy),r*1.54,'#ffcb55',edge*.93);
      const first=ramp(horizon+r,horizon,sy)*(1-ramp(horizon,horizon-r*1.7,sy));
      glow(g,sx,horizon,r*1.45,'#fff7a3',first*.88);
      g.save();g.translate(sx,horizon);g.scale(1,.052);
      glow(g,0,0,h*.44,'#ffcb73',first);g.restore();
    }
    // Swifts follow shallow arcs. Each alternates between flapping and gliding.
    for(let i=0;i<6;i++){
      const s=(time-10-i*.54)/13;
      if(s<0||s>1)continue;
      const x=w*(1.03-1.06*s),y=h*(.34-.18*Math.sin(Math.PI*s)+.036*Math.sin(6*s+i*3.1));
      const wing=Math.sin(time*7+i)*1.3-1.6;
      pixelLine(g,x-3,y+wing,x,y,'#422a47');pixelLine(g,x,y,x+2,y+wing,'#422a47');
    }
    // The dolly moves closer to the deck than to the trees beyond it.
    g.drawImage(trees,-6+5*pan,0,w+12,h);
    glow(g,sx,h*.6,h*.34,'#ff8736',.24*heat+.09*veil);
    const zoom=1+travel*.14;
    g.drawImage(pines,-w*.08+pan*.035*w,-travel*h*.04,w*1.16,h*1.05);
    const m=Math.min(1.09,h/400,w/286);
    const z=m*zoom, foot=h*(.81+travel*.094);
    const centre=mid+pan*Math.min(32,w*.066);
    g.save();g.translate(centre,foot);g.scale(z,z);
    // Extend the rail beyond both edges in wide shots.
    const scale=Math.max(1,(w+110)/(wide*z));
    g.drawImage(floor,-wide*scale/2,-80,wide*scale,330);
    if(sun){
      // Project the gaps between the posts onto the boards below.
      g.fillStyle=wash(g,110,[[0,'#ffaa58'],[1,'#ee794400']]);
      for(let i=-10;i<=10;i++){
        g.globalAlpha=.54*heat*(1-ramp(2,10,Math.abs(i)));
        const x=(i*15+2)*scale;
        g.beginPath();g.moveTo(x,2);g.lineTo(x+10*scale,2);
        g.lineTo((x+10*scale)*1.6,110);g.lineTo(x*1.6,110);g.fill();
      }
      g.globalAlpha=1;
    }
    const leftSpace=mid/(m*1.14);
    const couple=leftSpace>(clear?180:224);
    for(const sign of [-1,1]){
      if(!couple&&sign===-1)continue;
      const x=Math.round(58*scale*sign);
      lantern(g,x,-58,.94-.52*light);
    }
    if(leftSpace>194)signboard(g,137,-60);
    else signboard(g,Math.min(106,leftSpace-47),-48);
    // Shadows stretch towards the camera as the sun edges over the summit.
    const person=(x,i,size)=>{
      const base=i?2:5;
      const lean=Math.round(Math.sin(time*1.65+i)*.56);
      g.fillStyle='#14132c8c';g.beginPath();
      g.moveTo(x-9,base);g.lineTo(x+11,base);g.lineTo(x+14+x*.4,75);g.lineTo(x-22+x*.4,75);g.fill();
      for(let j=0;j<20;j++){
        const y=base-size*.70+.36*j+2*Math.sin(j*.28-time*2.1);
        box(g,x-size*.13-j,y,1,5-j*.1,i?'#c64736':'#98304a');
        box(g,x-size*.13-j,y,1,1,i?'#ff934c':'#f45c39');
      }
      g.drawImage(people[i],Math.round(x-size*.31),Math.round(base-size+lean),Math.round(size*.62),size);
    };
    const x=-Math.round(couple?Math.min(clear?122:158,leftSpace*(clear ? .56 : .64)):leftSpace*.54);
    const change=magic?ramp(.6,2,t):0;
    if(couple)person(x-22-16*change,0,94);
    const hero=x+(couple?15+12*change:0);
    let wand;
    if(magic&&t>=1.24)wand=spell.mage(hero,t,reduce);
    else person(hero,1,81);
    if(magic)spell.transform(hero,t,reduce);
    g.restore();
    if(wand)spell.meteor(t,w,h,{x:centre+z*wand.x,y:foot+z*wand.y},{x:sx,y:horizon},reduce);
    box(g,0,0,w,h,wash(g,h,[[0,'#0e132729'],[.22,'#0e132700'],[.62,'#0e132700'],[1,'#080e275c']]));
    const rim=.32*heat+.08*light*veil;
    glow(g,sx,h*.77,h*.38,'#ff6b28',rim);
    const spread=1+travel*.24;
    g.drawImage(boughs,mid*(1-spread)+Math.sin(time*.52),-h*(.032+.044*travel),w*spread,h);
    for(const [x,y,f,s] of dust){
      const a=.65-.30*veil;
      g.globalAlpha=a*(.55+.44*Math.sin(f+time*.92));
      box(g,(x+time*(.5+s)+w)%w,h*(.7+.28*y)+Math.sin(f+time*.62)*5-time*.42,1,1,'#ffda92');
    }
    g.globalAlpha=1;
    context.imageSmoothingEnabled=false;
    context.drawImage(sky,0,0,view.width,view.height);
    // A gentle optical veil at native resolution softens only the highlights.
    const unit=view.height/h;
    if(sun)glow(context,sx*unit,sy*unit,r*unit*2.4,'#ffb45f',heat*.24);
    const vignette=context.createRadialGradient(view.width/2,view.height*.45,view.height*.17,view.width/2,view.height*.45,Math.hypot(view.width,view.height)*.57);
    vignette.addColorStop(0,'#070a2200');vignette.addColorStop(.65,'#070a221d');vignette.addColorStop(1,'#02062085');
    box(context,0,0,view.width,view.height,vignette);
  }
  return draw;
}

// Use the train's effects bus and noise buffer for wind through the cedars.
function mountainWind(){
  if(typeof AU==='undefined'||!AU.ready||!AU.pink||!sfxOn)return;
  const c=AU.master.context;
  const wind=c.createBufferSource(),air=c.createBiquadFilter(),volume=c.createGain();
  wind.buffer=AU.pink;wind.loop=true;
  air.type='bandpass';air.Q.value=.62;
  volume.gain.value=0;
  wind.connect(air).connect(volume).connect(AU.master);
  wind.start();
  return {
    play(t){
      const breeze=.5+.32*Math.sin(t*1.15)+.18*Math.sin(t*2.71);
      air.frequency.setTargetAtTime(370+520*breeze,c.currentTime,.35);
      volume.gain.setTargetAtTime(.036+.065*breeze,c.currentTime,.34);
    },
    pause(){volume.gain.setTargetAtTime(0,c.currentTime,.035);},
    close(){this.pause();wind.stop(c.currentTime+.2);}
  };
}

// Separate from the driver's replay. Nothing here runs the train clock,
// writes a score or rebuilds the end card when the visitor steps back.
export function openLookout(clear,{preview=false,magic=false}={}){
  const dialog=document.createElement('dialog');
  dialog.id='zhushanLookout';
  const title=L('祝山觀日平台','Zhushan Lookout','祝山展望台');
  const back=preview?L('前往日出列車','Sunrise Train','ご来光列車へ'):L('回到結算','Back to results','結果に戻る');
  const seek=L('播放進度','Playback position','再生位置');
  const photo=L('儲存風景照','Save photo','写真を保存');
  const replay=L('重播','Replay','もう一度');
  const scoreName=L('祝山初光','First Light at Zhushan','祝山の初光');
  const spellLabel=L('變身魔法師，丟隕石變太陽','Cast a meteor into a sun','魔法使いに変身して隕石を太陽に');
  const spellDescription=L('小魔法師揮動星杖，隕石越過雲海，化成一輪金色太陽。','A little wizard sends a meteor over the clouds and turns it into a golden sun.','小さな魔法使いが星の杖を振り、雲海の上の隕石を金色の太陽に変えます。');
  dialog.setAttribute('aria-label',title+' · '+L('電影模式','Cinema','シネマ'));
  dialog.innerHTML=`<canvas role="img" aria-label="${magic?spellDescription:clear?
    L('太陽越過玉山群峰，照亮雲海和木造觀日平台。','The sun rises over the Yushan peaks, lighting the clouds and the wooden lookout.','玉山の山並みから昇る朝日が、雲海と木の展望台を照らします。'):
    L('日出藏在厚雲後，山谷間流動的雲海漸漸亮起。','Daylight reaches the cloud-filled valley while the sun stays hidden.','雲に隠れた朝日が、谷を流れる雲海を淡く照らします。')}"></canvas>
    <div class="zs-top"><div><small>ZHUSHAN · 2,451 M</small>${title}</div>
      <button id="zsExit" type="button">${back}</button></div>
    <audio id="zsScore" preload="none"></audio>
    <div class="zs-extra">
      <button id="zsMagic" type="button" hidden>${liIcon('star')}${spellLabel}</button>
      <button id="zsListen" type="button" hidden></button>
    </div>
    <div class="zs-bar">
      <button id="zsPause" type="button" autofocus></button>
      <button id="zsReplay" type="button" title="${replay}" aria-label="${replay}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 0 5"/></svg></button>
      <input type="range" id="zsTime" min="0" max="${lengthSec}" value="0" step="0.1" aria-label="${seek}">
      <output for="zsTime" aria-live="off"></output>
      <button id="zsMusic" type="button" hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>
          <path class="zs-slash" d="M3 3l18 18"/>
        </svg></button>
      <button id="zsPhoto" type="button" title="${photo}" aria-label="${photo}">${liIcon('camera')}</button>
    </div>`;
  document.body.append(dialog);
  const view=dialog.querySelector('canvas'),output=dialog.querySelector('output');
  const button=$('zsPause'),bar=$('zsTime');
  const score=$('zsScore'),music=$('zsMusic'),listen=$('zsListen'),cast=$('zsMagic');
  const musicKey='cabZhushanMusic';
  let enabled=sfxOn&&load(musicKey,true),blocked=false,attempt=0,scoreFile,objectURL;
  let t=0,last=0,playing=true,frame=0,idle=0,draw,wind;
  function musicUI(){
    cast.hidden=clear||magic;
    music.hidden=!cast.hidden;
    music.setAttribute('aria-pressed',String(enabled&&!blocked));
    const label=enabled&&!blocked?L('關閉配樂','Mute score','音楽をオフ'):L('開啟配樂','Play score','音楽をオン');
    music.title=label+' · '+scoreName;
    music.setAttribute('aria-label',music.title);
    listen.hidden=!blocked;
    listen.textContent=!scoreFile?L('重新載入配樂','Retry music','音楽を再読み込み'):
      L('♫ 有聲重播《祝山初光》','♫ Replay with music','♫ 音楽付きで再生');
  }
  async function syncScore(){
    const id=++attempt;
    if(!enabled||blocked||!playing||document.hidden||(!clear&&!magic)){
      score.pause();return;
    }
    try{
      if(!score.src||score.error){
        // A complete local blob stays seekable even on static hosts without
        // byte ranges. Never reset a stream to zero trying to seek ahead.
        const url=new URL('../live/music/zhushan-first-light.mp3',import.meta.url);
        scoreFile??=fetch(url).then(response=>{
          if(!response.ok)throw Error('Score unavailable');
          return response.blob();
        });
        const file=await scoreFile;
        if(id!==attempt||!dialog.open)return;
        if(objectURL)URL.revokeObjectURL(objectURL);
        score.src=objectURL=URL.createObjectURL(file);
      }
      score.currentTime=t;
      await score.play();
    }catch(error){
      if(id!==attempt||!dialog.open||error.name==='AbortError')return;
      // A direct URL can open without a user gesture. Keep the film going
      // and let a single tap replay it with sound from the opening note.
      if(error.name!=='NotAllowedError')scoreFile=null;
      blocked=true;musicUI();
    }
  }
  function restart(){t=0;play(true);}
  cast.onclick=()=>{
    magic=true;view.setAttribute('aria-label',spellDescription);
    musicUI();button.focus();restart();
  };
  listen.onclick=()=>{
    enabled=true;blocked=false;musicUI();button.focus();restart();
  };
  music.onclick=()=>{
    enabled=blocked||!enabled;blocked=false;
    save(musicKey,enabled);musicUI();syncScore();reveal();
  };
  function paint(){
    draw(t,magic);
    if(playing&&!document.hidden){
      // A direct link can start before the first gesture enables web audio.
      if(!wind&&typeof AU!=='undefined'&&AU.ready&&sfxOn)wind=mountainWind();
      wind?.play(t);
    }
    bar.value=t;
    output.textContent=fmtDur(Math.floor(t));
  }
  function resize(){
    const w=dialog.clientWidth,h=dialog.clientHeight;
    const scale=Math.min(devicePixelRatio,2,Math.sqrt(3700000/(w*h)));
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if(!width||!height||draw&&width===view.width&&height===view.height)return;
    view.width=width;view.height=height;
    draw=landscape(view,clear);paint();
  }
  function reveal(){
    dialog.classList.remove('quiet');clearTimeout(idle);
    if(playing)idle=setTimeout(()=>dialog.classList.add('quiet'),3000);
  }
  function tick(now){
    frame=0;
    if(!playing||document.hidden)return;
    if(!last||now-last>=1000/30-1){
      if(last)t=Math.min(lengthSec,t+(now-last)/1000);
      last=now;
      // Movie time also controls the score after a buffer delay or a seek.
      if(!score.paused&&!score.seeking&&score.readyState>=2&&Math.abs(score.currentTime-t)>.18)score.currentTime=t;
      paint();
    }
    if(t>=lengthSec)play(false);
    else frame=requestAnimationFrame(tick);
  }
  function play(on){
    playing=on;last=0;
    cancelAnimationFrame(frame);
    if(on&&!document.hidden){
      if(t>=lengthSec)t=0;
      frame=requestAnimationFrame(tick);
    }else wind?.pause();
    syncScore();
    button.innerHTML=liIcon(on?'pause':'play');
    button.title=on?L('暫停','Pause','一時停止'):t>=lengthSec?replay:L('播放','Play','再生');
    button.setAttribute('aria-label',button.title);
    reveal();
  }
  const visibility=()=>{if(playing)play(true);};
  const observer=new ResizeObserver(resize);
  dialog.onclose=()=>{
    attempt++;score.pause();score.removeAttribute('src');score.load();
    if(objectURL)URL.revokeObjectURL(objectURL);
    wind?.close();
    clearTimeout(idle);cancelAnimationFrame(frame);observer.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    S.viewingSunrise=false;
    dialog.remove();$('sunriseFilm')?.focus({preventScroll:true});
  };
  dialog.onkeydown=e=>{
    reveal();e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();dialog.close();}
    if(e.key.toLowerCase()==='p'||(e.key===' '&&e.target.tagName!=='BUTTON')){
      e.preventDefault();if(!e.repeat)play(!playing);
    }
  };
  dialog.onpointermove=dialog.onpointerdown=dialog.onfocusin=reveal;
  $('zsExit').onclick=()=>dialog.close();
  button.onclick=()=>play(!playing);
  $('zsReplay').onclick=restart;
  bar.oninput=()=>{
    t=Number(bar.value);last=0;paint();
    if(score.src&&score.readyState>=1)score.currentTime=t;
    if(t>=lengthSec||!playing)play(false);
  };
  $('zsPhoto').onclick=()=>{
    const link=document.createElement('a');
    link.download='Zhushan-'+(magic?'magic':clear?'sunrise':'clouds')+'.png';
    link.href=view.toDataURL();link.click();
  };
  try{
    dialog.showModal();
    S.viewingSunrise=true;
    resize();observer.observe(dialog);
    document.addEventListener('visibilitychange',visibility);
    musicUI();play(true);
    return dialog;
  }catch(error){dialog.close();dialog.remove();throw error;}
}
