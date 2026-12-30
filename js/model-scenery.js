/* The exhibition windows and the moving layers behind the model share no
   WebGL resources. Repaint the large backdrop only when its crop changes. */
'use strict';
(() => {
const {sin,cos,PI}=Math;
function noise(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function gradient(c,y,h,stops){
  const g=c.createLinearGradient(0,y,0,y+h);
  stops.forEach(([p,color])=>g.addColorStop(p,color));
  return g;
}
function disc(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function buffer(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function gallery(c,w,h,line,light,clouds){
  const day=light==='sun',night=light==='moon';
  const city=line.startsWith('metro')||['yamanote','keikyu','keiyo','chuo'].includes(line);
  const coast=line==='enoden';
  const rand=noise([...line].reduce((n,x)=>n*37+x.charCodeAt(0),73));
  const far=buffer(w,Math.ceil(h*.62)),g=far.getContext('2d');
  const colors=night?['#051432','#163e79','#947fa1']:
    day?['#569ccf','#9fddf0','#ffebba']:['#3c518a','#dc7e89','#ffcf86'];
  g.fillStyle=gradient(g,0,h*.5,[[0,colors[0]],[.57,colors[1]],[1,colors[2]]]);
  g.fillRect(0,0,w,h);
  if(clouds){
    g.globalCompositeOperation=day?'source-over':'soft-light';
    g.globalAlpha=day?.8:night?.25:.8;
    g.drawImage(clouds,0,-.08*h,w,h*.57);
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
    g.fillStyle=gradient(g,0,h*.51,[[0,'#fffdf000'],[.6,colors[1]+'55'],[1,colors[2]]]);
    g.fillRect(0,0,w,h*.51);
  }
  if(night)for(let i=0;i<170;i++)disc(g,rand()*w,h*.41*rand(),.3+1.2*rand(),'#d2eeffbd');
  const sx=w*(coast?.32:.246),sy=h*(night?.216:day?.236:.291);
  glow(g,sx,sy,h*.45,night?'#85bffff0':day?'#fffac9f2':'#ff9a43f7');
  glow(g,sx,sy,h*.2,night?'#badfffab':'#ffe996ff');
  disc(g,sx,sy,h*(night?.042:.055),night?'#e7faff':'#fffde8');
  // Many small facets break up the silhouette. The nearby wooded ridges
  // are warmer in direct light and cooler in the shadow of the valley.
  const ridges=night?['#3b4e83','#223c69','#14274d','#101e39']:
    day?['#89b5c8','#679aa7','#41777e','#214f61']:['#cc7b79','#935777','#593e68','#2c3258'];
  for(let layer=0;layer<4;layer++){
    const pitch=rand()*8;
    let jitter=0;
    g.fillStyle=ridges[layer];
    for(let x=0;x<w;x+=2){
      const u=x/w;
      jitter=.965*jitter+(rand()-.5)*.007;
      let f=.33+layer*.055+.052*sin(10*u+pitch)+.017*sin(31*u+pitch)+.009*sin(91*u)+jitter;
      if(!layer&&line==='shinkansen')f=.5-.34*Math.max(0,1-4*Math.abs(u-.58))**1.7+jitter*.1;
      if(coast)f+=.16*Math.sin(PI*u);
      const y=f*h;
      g.fillRect(x,y,2,h-y);
      if(layer===3&&!city){
        const r=h*(.008+.048*rand());
        g.beginPath();g.moveTo(x-r*.33,y+2);g.lineTo(x,y-r);g.lineTo(x+r*.33,y+2);g.fill();
      }
    }
    glow(g,sx,sy,h*.52,night?'#93bfff1a':'#ffedbd4c');
  }
  if(coast){
    g.fillStyle=night?'#234672':day?'#49abbf':'#bb7670';
    g.fillRect(0,h*.51,w,h*.16);
    for(let i=0;i<210;i++){
      g.fillStyle=i%2?'#ffe2b7ad':'#27507b6a';
      g.fillRect(w*rand(),h*(.51+.09*rand()),rand()*w*.055,2);
    }
  }
  if(city){
    for(let j=0;j<2;j++)for(let x=-4;x<w;){
      const aw=w*(.013+.046*rand()),y=h*(.29+.19*rand()+j*.087);
      g.fillStyle=(day?['#7999ae','#43657f']:['#2a345f','#162744'])[j];
      g.fillRect(x,y,aw,h*.6-y);g.fillRect(x+aw*.22,y-h*.015,aw*.41,h*.018);
      g.fillStyle=day?'#f4fbff64':'#ffd685bc';
      for(let a=x+2;a<x+aw;a+=w*.006)for(let b=y+5;b<h*.6;b+=h*.019)
        if(rand()>.63)g.fillRect(a,b,w*.003,h*.007);
      x+=aw+rand()*4;
    }
  }
  for(let i=0;i<(day?36:124);i++){
    const x=w*rand(),y=h*(.435+.14*rand()+sin(x*.023)*.015);
    const color=rand()>.25?'#ffbe65':'#94e9ff';
    glow(g,x,y,h*.034,color+(day?'56':'a6'));
    disc(g,x,y,h*(.002+rand()*.008),day?'#fff8da88':color);
  }
  const frame=night?'#0b162c':'#1a3549';
  // Steel mullions, backlit glazing and soft reflections on the lacquer.
  for(const f of [.059,.47,.925]){
    const x=w*f;
    g.fillStyle=frame;g.fillRect(x,0,.014*w,h);
    g.fillStyle='#adccdd88';g.fillRect(x+.014*w,0,.004*w,h);
  }
  for(const side of [-1,1]){
    g.strokeStyle=frame;g.lineWidth=w*.009;g.beginPath();
    g.moveTo(w*(side===1?1:0),h*.37);g.lineTo(w*(side===1?.835:.165),0);g.stroke();
  }
  c.save();c.filter='blur('+Math.max(1.6,h*.0046)+'px)';
  c.drawImage(far,-6,-6,w+12,far.height+12);c.restore();
  c.fillStyle=frame;c.fillRect(0,h*.567,w,h*.06);
  c.fillStyle='#acd5ff64';c.fillRect(0,h*.57,w,h*.003);
  c.fillStyle='#ffcb79';c.fillRect(0,h*.59,w,h*.003);
  const floor=day?['#7494a6','#425f72','#29465a','#10283b']:
    night?['#204476','#152a4d','#112544','#080f23']:['#a66b70','#57445d','#392e4a','#131a31'];
  c.fillStyle=gradient(c,h*.6,h*.4,[[0,floor[0]],[.055,floor[1]],[.48,floor[2]],[1,floor[3]]]);
  c.fillRect(0,.6*h,w,.4*h);
  c.save();c.translate(w*.5,h*.662);c.scale(1,.245);
  glow(c,-w*.22,0,h*.7,day?'#e8f7f496':night?'#74abff75':'#ffbc7677');
  for(const r of [.511,.519,.545]){
    c.beginPath();c.arc(0,0,w*r,0,PI);c.strokeStyle=r===.511?'#0f223887':'#e6bc744f';c.lineWidth=1.8;c.stroke();
  }
  for(let i=0;i<100;i++){
    const r=i*PI/100; c.strokeStyle=i%5?'#c9d9e249':'#ffcf83a1';c.lineWidth=1.3;
    c.beginPath();c.moveTo(cos(r)*.522*w,sin(r)*.522*w);
    const len=w*(i%5?.527:.541);c.lineTo(cos(r)*len,sin(r)*len);c.stroke();
  }
  c.restore();
  for(let i=0;i<w*h/120;i++){
    c.fillStyle=i%2?'#fefad809':'#05091307';
    c.fillRect(rand()*w,(.6+.4*rand())*h,rand()*w*.025,1);
  }
  c.save();c.globalCompositeOperation='screen';
  glow(c,sx,sy,.36*h,night?'#8bd7ff4b':'#ffe9a86b');
  c.translate(sx,sy);c.rotate(1.11);c.scale(1,.23);
  glow(c,h*.18,0,h*.69,night?'#7ab9ec18':'#ffe29b44');c.restore();
}

window.modelScenery=function(panel){
  const get=id=>panel.querySelector('#'+id);
  const land=get('land'),weather=get('weather'),optics=get('optics'),display=get('display');
  const sky=land.getContext('2d'),air=weather.getContext('2d'),lens=optics.getContext('2d');
  const haze=buffer(1,1),bloom=haze.getContext('2d');
  const images=new Map();
  const moods={sun:'valley',dusk:'bay',moon:'snow'};
  let hd,light,route,image,skyLight,crop,clock=0,offset=0,vertical=0,serial=0;
  // Filter the bright part at a quarter resolution. No readback or shader
  // recompilation when changing a train, and no WebGL work for idle dust.
  function focus(){
    const w=haze.width,h=haze.height;
    bloom.clearRect(0,0,w,h);
    bloom.filter=light==='sun'||light==='softbox'?'brightness(.88) contrast(240%)':'brightness(1.1) contrast(285%)';
    bloom.drawImage(display,0,0,w,h);
    bloom.filter='none';
  }
  function paint(){
    const w=land.width,h=land.height;
    if(!w||!h||!route)return;
    if(light==='softbox'){
      crop=null;
      sky.fillStyle=gradient(sky,0,h,[[0,'#d4dfe7'],[.45,'#f6f9fa'],[.76,'#e7ebed'],[1,'#c4cfd7']]);
      sky.fillRect(0,0,w,h);
      glow(sky,w*.3,h*.3,w*.69,'#fffcf1c9');
      return;
    }
    if(hd&&image){
      const height=Math.max(h*1.065,w*.61),width=height*image.width/image.height;
      const x=(w-width)*.5+Math.min((width-w)*.49,w*.048)*offset;
      const y=(h-height)*.37+Math.min((height-h)*.35,h*.045)*vertical;
      crop={x,y,w:width,h:height};
      sky.drawImage(image,x,y,width,height);
    }else{
      crop=null;
      gallery(sky,w,h,route,light,hd?null:image);
    }
    const shade=sky.createRadialGradient(w*.48,h*.46,h*.18,w*.5,h*.52,Math.hypot(w,h)*.58);
    shade.addColorStop(0,'#04132a00');shade.addColorStop(.72,'#03132b1a');shade.addColorStop(1,'#041129a0');
    sky.fillStyle=shade;sky.fillRect(0,0,w,h);
  }
  function size(w,h){
    if(land.width===w&&land.height===h)return;
    land.width=optics.width=weather.width=w;
    land.height=optics.height=weather.height=h;
    haze.width=Math.ceil(w/4);haze.height=Math.ceil(h/4);
    paint();
  }
  function move(yaw,pitch,travel){
    if(!hd)return;
    const x=sin(yaw-1.08)*.66+.33*sin(travel*.017);
    const y=sin(pitch-.18)*1.6;
    if(Math.abs(x-offset)<.002&&Math.abs(y-vertical)<.002)return;
    offset=x;vertical=y;paint();
  }
  function effects(t){
    clock=t;
    const w=land.width,h=land.height;
    const snow=hd&&light==='moon',day=light==='sun';
    if(skyLight&&crop)skyLight(t,crop);
    else air.clearRect(0,0,w,h);
    lens.clearRect(0,0,w,h);
    lens.save();lens.globalCompositeOperation='screen';
    lens.globalAlpha=light==='softbox'?.047:day?.14:.27;
    lens.filter='blur('+Math.max(2,h*.008)+'px)';
    lens.drawImage(haze,0,0,w,h);
    lens.filter='none';lens.globalAlpha=1;
    // Snow, pollen or floating dust are in the camera plane, separate from
    // the far shore, the moving viaduct and the vehicle.
    const rand=noise(857);
    for(let i=0;i<(light==='softbox'?0:snow?162:hd?55:32);i++){
      const u=rand(),v=rand(),depth=rand(),speed=.4+depth*.6;
      const x=((u+t*speed*(snow?.018:.012)+.035*sin(i+t*.53))%1+1)%1;
      const y=((v+t*speed*(snow?.104:-.023)+.014*sin(i+t))%1+1)%1;
      const r=(.0012+.0029*depth*depth)*h;
      const alpha=.36+.28*sin(i+t*1.3);
      if(snow&&depth>.88)glow(lens,x*w,y*h,r*3,'#ddf5ff85');
      if(!snow&&depth>.73)glow(lens,x*w,y*h,r*6,day?'#ffe69a44':'#ffb24464');
      lens.fillStyle=snow?'#d6eeff':day?'#fffad6':'#ffcf7e';
      lens.globalAlpha=snow?.74:alpha;
      if(hd)lens.fillRect(Math.round(x*w),Math.round(y*h),r*1.42,r*1.42);
      else disc(lens,x*w,y*h,r,lens.fillStyle);
    }
    lens.restore();
  }
  async function change(row,outdoor,time){
    const ticket=++serial;
    const url=outdoor?'/art/lofi/'+moods[time]+'.webp':'/art/hualien/sky.webp';
    if(time!=='softbox'&&!images.has(url)){
      const img=new Image();img.src=url;
      images.set(url,img.decode().then(()=>img).catch(()=>{images.delete(url);return null;}));
    }
    const [art,skyModule]=await Promise.all([time==='softbox'?null:images.get(url),outdoor?
      import('./lofi-sky.js?v=2026123006').catch(()=>null):null]);
    if(ticket!==serial)return;
    hd=outdoor;route=row.line;light=time;image=art;
    skyLight=skyModule?.skyLight(weather,moods[time]);
    offset=vertical=0;paint();effects(clock);
  }
  return {size,change,focus,move,effects};
};
})();
