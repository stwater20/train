/* Train Zero · the last crossing. Drawn locally, independent of the 3D scene. */
'use strict';
window.showZeroFinale=(()=>{
  const duration=14500;
  const tau=Math.PI*2;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>x*x*(3-2*x);
  const layer=(w,h)=>{
    const c=document.createElement('canvas');
    c.width=Math.ceil(w); c.height=Math.ceil(h);
    return c.getContext('2d');
  };
  function wash(g,h,stops){
    const color=g.createLinearGradient(0,0,0,h);
    for(const [y,tint] of stops)color.addColorStop(y,tint);
    return color;
  }
  function glow(g,x,y,r,color){
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,color);a.addColorStop(1,'transparent');
    g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function disc(g,x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  function stroke(g,color,width,...points){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function pencil(seed){
    let state=seed;
    return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  }

  // A repeatable set of ridgelines and wind-swept cirrus. The sky is painted
  // only when the canvas changes size, never in the animation loop.
  function backdrop(w,h,sun,sea,rail){
    const g=layer(w,h),rand=pencil(131),unit=h/600;
    const noise=Float32Array.from({length:65536},rand);
    function sample(x,y){
      const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);
      const k=(i+j*256)&65535;
      return (noise[k]*(1-u)+noise[(k+1)&65535]*u)*(1-v)+
        (noise[(k+256)&65535]*(1-u)+noise[(k+257)&65535]*u)*v;
    }
    g.fillStyle=wash(g,h,[
      [0,'#101b3e'],[.14,'#394474'],[.27,'#976891'],[.39,'#fc9274'],
      [.48,'#ffbf71'],[.54,'#ffdf94'],[.545,'#e38a68'],[.61,'#aa5067'],[.76,'#533c60'],[1,'#0d1b2d']
    ]);
    g.fillRect(0,0,w,h);
    for(let i=0;i<Math.round(w*.13);i++){
      const x=rand()*w,y=rand()*.32*h;
      g.globalAlpha=rand()*(1-y/(h*.32));
      disc(g,x,y,(.35+rand()*.8)*unit,'#fff9de');
    }
    g.globalAlpha=1;
    // Render the cloud banks at half resolution for softer, broken edges.
    const res=Math.min(1,860/w,380/sea);
    const clouds=layer(w*res,sea*res),cw=clouds.canvas.width,ch=clouds.canvas.height;
    const image=clouds.createImageData(cw,ch);
    const data=image.data;
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
      const u=x/ch,v=y/ch;
      const a=u*5,b=v*24+1.2*sample(u*3,v*3)+.58*u;
      const n=.5*sample(a,b)+.26*sample(2*a,2*b)+.15*sample(5*a,4*b)+.09*sample(12*a,11*b);
      const dx=(x/res-sun)/h;
      const t=clamp((n-.49)*6)*(.6+.4*sample(u,v*7))*clamp(1.7-v*1.5);
      const warm=clamp((n-.5)*-6+v+.4-.24*Math.abs(dx));
      const k=(y*cw+x)*4;
      data[k]=54+197*warm;data[k+1]=36+106*warm;
      data[k+2]=89+47*warm;data[k+3]=t*185;
    }
    clouds.putImageData(image,0,0);
    g.drawImage(clouds.canvas,0,0,w,sea);
    const sy=h*.425,r=Math.min(h*.083,w*.089);
    g.globalCompositeOperation='screen';
    glow(g,sun,sy,r*5,'#ff7123');
    glow(g,sun,sy,r*2.1,'#ffac36');
    disc(g,sun,sy,r,'#fff9da');
    g.globalCompositeOperation='source-over';
    for(let i=0;i<46;i++){
      const x=rand()*w,y=(.28+rand()*.22)*h;
      g.fillStyle=rand()<.55?'#fff2c740':'#f4877657';
      g.fillRect(x,y,rand()*h*.35,(.2+rand()*1.6)*unit);
    }
    // Overlapping promontories and a village on the far shore.
    for(let band=0;band<4;band++){
      const base=sea-(3-band)*h*.018;
      const color=['#b96974','#844961','#58365a','#30264b'][band];
      const far=(3-band)*.016;
      g.beginPath();g.moveTo(-1,base);
      for(let x=0;x<=w+1;x+=1){
        const u=x/h,v=band*27;
        const ridge=sample(u*2.7,v)*.54+sample(u*7,v)*.28+sample(u*19,v)*.13+sample(u*66,v)*.05;
        const dip=clamp(Math.abs(x-sun)/h*3.6+.1-band*.08);
        g.lineTo(x,base-h*((.18+far)*ridge*dip+far*.12)-rand()*.003*h);
      }
      g.lineTo(w+1,sea);g.lineTo(-1,sea);g.closePath();g.fillStyle=color;g.fill();
      if(band!==3)continue;
      for(let x=0;x<w;){
        const bw=(2+rand()*11)*unit,top=base-(4+rand()**2*22)*unit;
        if(Math.abs(x-sun)>h*.15){
          g.fillStyle='#171a35';g.fillRect(x,top,bw,base-top);
          for(let j=0;j<4;j++)if(rand()>.38){
            g.fillStyle=rand()>.2?'#ffc073':'#ffecc5';
            g.fillRect(x+rand()*bw,top+rand()*(base-top),unit*1.4,unit);
          }
        }
        x+=bw+rand()*2;
      }
      g.fillStyle=color;g.fillRect(0,sea-2*unit,w,unit*3);
    }
    // The lit path across the sea grows wider towards the viewer.
    for(let i=0;i<w*2.5;i++){
      const t=rand(),x=rand()*w,y=sea+t*(h-sea);
      const lit=clamp(1-Math.abs(x-sun)/((.055+.23*t)*h));
      const len=(.6+rand()*18)*(t+.2)*unit;
      g.fillStyle=lit>rand()?(rand()>.6?'#ffb04a80':'#ffef9e95'):
        (rand()>.4?'#e4abca38':'#14234355');
      g.fillRect(x,y,len,(.5+t*1.5)*unit);
    }
    // Soft traces of the arches below the deck.
    g.fillStyle=wash(g,h,[[0,'transparent'],[.81,'transparent'],[1,'#090f2499']]);
    g.fillRect(0,rail,w,h-rail);
    return g.canvas;
  }

  function viaduct(w,h,rail,car){
    const g=layer(w,h),unit=car/40,span=unit*217,left=-span*.63;
    const y=rail+18*unit;
    g.fillStyle='#111727';g.fillRect(0,rail+unit,w,17.5*unit);
    for(let x=left;x<w;x+=span){
      g.save();g.translate(x,y);g.scale(unit,unit);
      for(const [inset,tint] of [[0,'#663c45'],[5,'#141929']]){
        g.fillStyle=tint;g.beginPath();g.moveTo(-1,-2);
        g.lineTo(-1,77);g.lineTo(13+inset,77);
        g.bezierCurveTo(15+inset,-12,201,-12,203,77);
        g.lineTo(218,77);g.lineTo(218,-2);g.closePath();g.fill();
      }
      g.fillStyle='#0d1526';g.fillRect(-13,71,26,57);g.fillRect(-16,69,32,6);
      g.fillStyle='#412838';g.fillRect(9,76,4,47);
      g.fillStyle='#19172bab';g.fillRect(-20,125,42,5);
      for(let i=0;i<7;i++)g.fillRect(-15+Math.sin(i*3)*7,130+i*5,34,3);
      g.restore();
    }
    g.fillStyle='#e4a36c';g.fillRect(0,rail,w,1.8*unit);
    g.fillStyle='#654154';g.fillRect(0,rail+6*unit,w,1.6*unit);
    g.fillStyle='#272236';g.fillRect(0,rail+10*unit,w,4*unit);
    return g.canvas;
  }

  // A fictional ivory-and-vermilion streamline train, matching the Zero ticket.
  // Each coach has its own windows, trucks and door bays, drawn once.
  function consist(car){
    const unit=car/40,rand=pencil(71),pitch=242,cars=7;
    const g=layer((cars*pitch+120)*unit,80*unit);
    g.scale(unit,unit);g.translate(0,74);
    for(let i=0;i<cars;i++){
      const lead=i===cars-1,tail=i===0;
      g.save();g.translate(60+pitch*i,0);
      if(tail){g.translate(pitch,0);g.scale(-1,1);}
      g.fillStyle='#101627';g.fillRect(0,-18,238,14);
      for(const x of [32,196]){
        g.fillRect(x-19,-7,39,5);
        for(const wheel of [x-12,x+12]){
          disc(g,wheel,-5,5,'#0a1020');disc(g,wheel,-5,2,'#563e48');
        }
      }
      const roof=g.createLinearGradient(0,-41,0,-6);
      for(const [p,c] of [[0,'#fff3cf'],[.13,'#dfac95'],[.55,'#e7c19a'],[1,'#906476']])roof.addColorStop(p,c);
      g.fillStyle=roof;
      g.beginPath();g.moveTo(1,-9);g.lineTo(1,-37);g.quadraticCurveTo(1,-40,4,-40);
      if(lead||tail){
        g.lineTo(175,-40);g.bezierCurveTo(208,-40,221,-29,246,-24);
        g.bezierCurveTo(273,-19,299,-17,299,-11);g.lineTo(287,-6);g.lineTo(223,-6);
      }else{g.lineTo(237,-40);g.lineTo(240,-37);}
      g.lineTo(240,-9);g.closePath();g.fill();
      g.fillStyle='#d34b2c';g.fillRect(1,-18,235,3.5);
      g.fillStyle='#38324a';g.fillRect(2,-34,lead||tail?160:235,13);
      for(let x=25;x<=(lead||tail?150:212);x+=13){
        const tint=rand();
        g.fillStyle=tint>.8?'#fa9c49':tint<.1?'#76505b':'#ffe2a1';
        g.fillRect(x,-32,10,8);
        if(rand()>.3)disc(g,x+5,-24,2.4,'#704441');
      }
      for(const x of (lead||tail?[6,164]:[6,219])){
        g.strokeStyle='#705068';g.lineWidth=1;g.strokeRect(x,-37,14,26);
        g.fillStyle='#f4a558';g.fillRect(x+3,-32,8,8);
      }
      if(lead||tail){
        g.fillStyle='#27304a';g.beginPath();g.moveTo(196,-38);
        g.quadraticCurveTo(215,-37,241,-25);g.lineTo(206,-26);g.closePath();g.fill();
        g.fillStyle='#d34b2c';g.beginPath();g.moveTo(235,-18);g.lineTo(293,-11);
        g.lineTo(235,-14);g.closePath();g.fill();
        g.fillStyle=lead?'#fffbdc':'#ff4633';g.fillRect(258,-20,13,2.5);
        glow(g,266,-19,20,lead?'#ffeb8b9c':'#ff3715ad');
      }
      if(i===1||i===5){
        stroke(g,'#17172a',1.8,87,-40,105,-52,83,-62,92,-65);
        stroke(g,'#17172a',2.4,82,-65,101,-65);
        g.fillStyle='#2c273d';g.fillRect(73,-43,31,3);
      }
      g.restore();
    }
    return g.canvas;
  }

  function foreground(w,h,rail,car){
    const g=layer(w,h),rand=pencil(167),unit=car/40,span=unit*395;
    g.fillStyle='#11172a';
    for(let x=-span*.52;x<=w+span;x+=span){
      g.save();g.translate(x,rail);g.scale(unit,unit);
      g.fillRect(-3,-98,6,111);g.fillRect(-7,-5,14,17);
      g.fillRect(-5,-96,30,2.5);
      stroke(g,'#151726',2,0,-87,22,-95);
      stroke(g,'#1d1727',1.6,0,-74,11,-65,26,-65);
      stroke(g,'#131425',1.4,0,-96,16,-68,6,-69);
      g.fillRect(17,-96,5,6);
      g.strokeStyle='#141525';g.lineWidth=1.1;
      g.beginPath();g.moveTo(20,-90);g.quadraticCurveTo(217,-60,415,-90);g.stroke();
      stroke(g,'#151322',1.1,20,-65,415,-65);
      for(let k=1;k<7;k++){
        const x=20+395*(k/7);
        stroke(g,'#231725ac',.7,x,-90+60*k*(7-k)/49,x,-65);
      }
      g.restore();
    }
    for(let x=0;x<w;x+=17*unit)g.fillRect(x,rail-6*unit,unit,7*unit);
    g.fillRect(0,rail-7*unit,w,unit);
    // Foliage framing the water; render branches in the plane of the bank.
    function twig(x,y,r,angle,n){
      const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
      stroke(g,'#071325',Math.max(1,r*.073),x,y,x+dx,y+dy);
      if(n<3)for(let i=0;i<10;i++){
        const p=rand();
        g.fillStyle=n===2?'#0e192b':'#081425';g.beginPath();
        g.ellipse(x+dx*p+(rand()-.5)*r*.6,y+dy*p+(rand()-.5)*r*.6,r*.23,r*.09,rand()*tau,0,tau);g.fill();
      }
      if(!n)return;
      twig(x+dx,y+dy,r*.71,angle+.38+rand()*.34,n-1);
      twig(x+dx*.75,y+dy*.75,r*.67,angle-.55+rand()*.3,n-1);
    }
    for(let i=0;i<24;i++){
      const edge=i%2===0;
      const pos=(i/24)**1.6;
      const size=Math.min(h,w*.43);
      twig((edge?0:w)+(edge?1:-1)*pos*w*.165,h+2,size*(.065+.205*rand()*(1-pos)),-Math.PI*.5+rand()-.5,5);
    }
    return g.canvas;
  }

  function makeShot(canvas){
    const g=canvas.getContext('2d',{alpha:false});
    if(!g)return null;
    const box=canvas.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,2,2048/Math.max(1,box.width),1120/Math.max(1,box.height));
    const w=canvas.width=Math.max(1,Math.round(box.width*dpr));
    const h=canvas.height=Math.max(1,Math.round(box.height*dpr));
    if(w<2||h<2)return null;
    const sun=w*.746,sea=h*.54,rail=h*.656;
    const car=Math.min(h*.08,Math.max(Math.min(h*.065,w*.069),w*.019));
    const sky=backdrop(w,h,sun,sea,rail),bridge=viaduct(w,h,rail,car);
    const train=consist(car),near=foreground(w,h,rail,car);
    const rand=pencil(347);
    const ripples=Array.from({length:94},()=>[rand()-.5,rand(),rand()*tau]);
    const birds=Array.from({length:7},(_,i)=>[i*.034,rand()*.058,rand()*tau]);
    return t=>{
      g.drawImage(sky,0,0);
      for(const [x,y,f] of ripples){
        const wave=(1+Math.sin(f+29*t))*.5;
        g.fillStyle='rgba(255,242,172,'+wave*.8+')';
        const path=(.14+y*.2)*h;
        g.fillRect(sun+path*x+wave*h*.008,sea+y*h*.36,h*(.005+.04*y*wave),Math.max(1,h*.0024));
      }
      for(const [dx,dy,f] of birds){
        const x=w*(.91-t*.39-dx),y=h*(.28+dy+Math.sin(f+t*5)*.015);
        const s=h*.011,flap=Math.sin(f+t*68);
        g.strokeStyle='#24213a';g.lineWidth=Math.max(1,s*.18);
        g.beginPath();g.moveTo(x-s,y+s*.6*flap);
        g.quadraticCurveTo(x-s*.2,y-s*.4,x,y);
        g.quadraticCurveTo(x+s*.2,y-s*.4,x+s,y+s*.6*flap);g.stroke();
      }
      g.drawImage(bridge,0,0);
      const nose=(t*1.23-.03)*w;
      const tx=nose-train.width,ty=rail-74*car/40;
      // Amber reflections beyond the base of the piers.
      if(nose>0){
        const base=rail+car*3.66;
        g.fillStyle='#ffc66a47';
        for(let i=0;i<98;i++){
          const p=i/98;
          g.fillRect(nose-p*train.width,base+Math.sin(36*t+i*9)*car*.18,car*.45,car*.066);
        }
      }
      g.drawImage(train,tx,ty);
      if(nose>0&&nose<w){
        g.globalCompositeOperation='screen';
        glow(g,nose-car*.85,rail-car*.61,car*1.1,'#ffb249b8');
        g.globalCompositeOperation='source-over';
      }
      g.drawImage(near,0,0);
    };
  }

  let active;
  return function showZeroFinale({container,route,origin,destination,train,elapsed,speed,effects,onDone}){
    active?.(false);
    const previous=container.className;
    const film=document.createElement('section');
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const title=L('零號列車','Train Zero','零号列車');
    film.className='zf-film';
    film.setAttribute('role','dialog');
    film.setAttribute('aria-modal','true');
    film.setAttribute('aria-label',title+' ×10,000');
    film.innerHTML=`
      <div class="zf-top">
        <b><svg viewBox="0 0 48 24" aria-hidden="true"><path d="M5 5h18c7 0 10 5 15 7l8 4-3 2H3M8 9h18M0 13h19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>SecTools.tw</b>
        <button class="zf-skip" type="button">${L('跳過','Skip','スキップ')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 10 7-10 7Zm13 0v14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
      </div>
      <div class="zf-scene">
        <canvas aria-hidden="true"></canvas>
        <div class="zf-title">
          <div class="zf-overline">${title} <span>×10,000</span></div>
          <div class="zf-captions">
            <div class="zf-arrival"><small>${L('終點','Last stop','終点')}</small> <span data-zf="destination"></span></div>
            <div class="zf-thanks">${L('謝謝你，司機員。','Thank you, driver.','運転士さん、ありがとう。')}</div>
          </div>
        </div>
      </div>
      <div class="zf-bottom">
        <div class="zf-journey">
          <div class="zf-stops"><b data-zf="origin"></b><i aria-hidden="true"></i><b data-zf="destination"></b></div>
          <div class="zf-stock"><span data-zf="route"></span> · <span data-zf="train"></span></div>
        </div>
        <div class="zf-record"><span>${L('全程用時','Elapsed','所要時間')}</span><b data-zf="elapsed"></b></div>
        <div class="zf-record"><span>${L('最高時速','Top speed','最高速度')}</span><b data-zf="speed"></b> <small>km/h</small></div>
        <div class="zf-credits">
          <div><span>${L('本班司機員','Driver','運転士')}</span><b>${L('你','You','あなた')}</b></div>
          <div><span>${L('作者','By','作者')}</span><b>陳勝舢　蔡宗霖</b></div>
        </div>
      </div>
      <div class="zf-progress" aria-hidden="true"></div>`;
    const data={route,origin,destination,train,elapsed,speed};
    for(const field of film.querySelectorAll('[data-zf]')){
      field.textContent=data[field.dataset.zf]??'';
    }
    const canvas=film.querySelector('canvas'),skip=film.querySelector('button');
    const progress=film.querySelector('.zf-progress');
    const started=performance.now();
    let frame=0,timer,finished=false,shot,previousTime=0,resizeFrame=0;
    container.className='zf-host';
    container.replaceChildren(film);
    function end(notify=true){
      if(finished)return;
      finished=true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(resizeFrame);
      window.removeEventListener('keydown',keydown,true);
      window.removeEventListener('resize',resize);
      motion.removeEventListener('change',prepare);
      skip.removeEventListener('click',end);
      shot=null;
      canvas.width=canvas.height=0;
      if(!container.contains(film))notify=false;
      film.remove();
      if(container.className==='zf-host')container.className=previous;
      active=null;
      if(notify)onDone();
    }
    function keydown(e){
      if(e.metaKey||e.altKey||e.ctrlKey)return;
      if(e.key==='Tab'){
        e.preventDefault();skip.focus({preventScroll:true});return;
      }
      if(e.key==='Escape'||e.key==='Enter'||e.key===' '){
        e.preventDefault();e.stopPropagation();
        if(!e.repeat)end();
      }
    }
    function render(now){
      if(!film.isConnected)return end(false);
      const t=clamp((now-started)/duration);
      if(t===1)return end();
      if(now-previousTime>=1000/30-.5){
        previousTime=now;
        shot?.(t);
        progress.style.transform='scaleX('+t+')';
      }
      frame=requestAnimationFrame(render);
    }
    function prepare(){
      if(finished)return;
      cancelAnimationFrame(frame);
      const animated=effects&&!motion.matches;
      film.classList.toggle('zf-moving',animated);
      if(animated)render(performance.now());
      else shot?.(.68);
    }
    function redraw(){
      if(finished)return;
      shot=makeShot(canvas);
      prepare();
    }
    function resize(){
      cancelAnimationFrame(resizeFrame);
      resizeFrame=requestAnimationFrame(redraw);
    }
    active=end;
    timer=setTimeout(end,duration);
    skip.addEventListener('click',end);
    window.addEventListener('keydown',keydown,true);
    window.addEventListener('resize',resize);
    motion.addEventListener('change',prepare);
    film.tabIndex=-1;
    film.focus({preventScroll:true});
    redraw();
    return end;
  };
})();
