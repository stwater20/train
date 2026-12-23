/* greetings.js — 節慶賀圖獨立頁 /greetings/（tools/greetings.py 產生）。
   插畫以 ComfyUI（FLUX.2 klein 4B，Apache 2.0）繪製，雪、燈光、波光與煙火即時疊上。
   所有動作的週期都能整除 LOOP，首尾相接。 */
'use strict';
const greetings=(()=>{
const LANG={en:'en',ja:'ja'}[document.documentElement.lang]||'zh';
const L=(zh,en,ja)=>LANG==='en'?en:LANG==='ja'?ja:zh;
const LOOP=8,TAU=Math.PI*2;
const rnd=seed=>()=>{seed=seed*16807%2147483647;return seed/2147483647;};
// 遮罩：R 燈泡、G 水面（無水的場景為窗光）、B 煙火前方的山與列車
const FRAG=`precision highp float;
uniform sampler2D img,mask,sky;uniform float t,sun,wat,hor;uniform vec2 sunAt,crop,size,focus;varying vec2 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  float a=t*6.2831853;
  vec2 p=(v-.5)*crop/(1.03+.02*sin(a))+focus+vec2(.004*sin(a),.003*cos(a));
  vec3 m=texture2D(mask,p).rgb;float room=m.g*(1.-wat);m.g*=wat;
  vec2 q=p;
  float front=m.b*step(.001,hor);
  q.x+=(m.b-front)*.0035*sin(a*2.+p.x*9.);
  q.y+=m.g*(.0022*sin(a*3.+p.y*190.+p.x*22.)+.0014*sin(a*5.-p.y*310.));
  q.x+=m.g*.0016*sin(a*4.+p.y*240.);
  vec3 c=texture2D(img,q).rgb;
  float l=texture2D(mask,q).r;
  float n=noise(q*size/24.)*14.,tw=.5+.27*sin(a*3.+n)+.23*sin(a*5.-n*1.7);
  c*=1.-l*.42*(1.-tw);
  c+=l*tw*vec3(.24,.15,.05);
  float w=noise(q*size/210.)*5.;w=.5+.3*sin(a+w)+.2*sin(a*3.+w*1.3);
  c*=1.+room*(w-.5)*.3;c+=room*w*vec3(.07,.04,.01);
  float spark=step(.93,hash(floor(q*size/3.)+floor(mod(t*48.,48.)/4.)));
  c+=m.g*spark*smoothstep(.45,.95,dot(c,vec3(.33)))*.42;
  float d=distance(p*size,sunAt*size)/size.y;
  c+=sun*(.86+.14*sin(a*2.))*vec3(1.,.72,.38)*exp(-d*d*9.)*.34;
  if(hor>0.){
    c+=texture2D(sky,v).rgb*(1.-front);
    float dep=(p.y-hor);vec2 z=vec2(v.x+.012*sin(a*4.+p.y*170.)*(1.+dep*5.),v.y-dep*2.1-.012+.01*sin(a*3.+p.x*60.));
    c+=m.g*texture2D(sky,z).rgb*(.5+.5*sin(p.y*420.+a*5.))*.55*exp(-dep*3.);
  }
  gl_FragColor=vec4(c,1.);
}`;
const VERT='attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const loadImage=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(src));i.src=src;});
const SCENES={
  xmas:{fx:['snow'],center:true,edge:'#12264d',text:()=>[
    L('聖誕快樂','Merry Christmas','メリークリスマス'),
    L('願你的每一班車，都開往溫暖的地方','May every train carry you somewhere warm','どの列車も、あたたかい場所へ向かいますように')]},
  newyear:{back:['fireworks'],water:true,horizon:.562,sun:[.219,.51],edge:'#1a1446',tall:{horizon:.677,sun:[.183,.634]},text:year=>[
    L(`${year} 新年快樂`,`Happy New Year ${year}`,`謹賀新年 ${year}`),
    L('迎著第一道曙光，準點出發','Right on time for the first sunrise','初日の出とともに、定刻発車')]},
  lunar:{fx:['lanterns','foil'],focus:.6,x:.655,edge:'#4a1420',
    hooks:[[.5,.377,.1],[.534,.325,.125],[.572,.268,.155],[.614,.2,.19]],
    tall:{hooks:[[.32,.522,.085],[.267,.458,.108],[.209,.388,.138],[.145,.31,.175]]},text:()=>[
    L('羊年大吉','Year of the Goat','春節おめでとう'),
    L('新春返鄉，一路平安','Happy Lunar New Year. Safe travels home','ひつじ年、よい旅になりますように')]}
};
const FONT={zh:'"Huninn","PingFang TC","Microsoft JhengHei",sans-serif',en:'"Fredoka","Arial Rounded MT Bold",system-ui,sans-serif',ja:'"Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif'};
const FAMILY={zh:'Huninn',en:'Fredoka:wght@500;600',ja:'Zen+Maru+Gothic:wght@700;900'};
// 只取用到的字，字型檔約 10 KB。
function lettering(name,year){
  const [head,sub]=SCENES[name].text(year),en=LANG==='en',ja=LANG==='ja',n=[...head].length;
  const link=document.createElement('link');
  link.rel='stylesheet';
  link.href=`https://fonts.googleapis.com/css2?family=${FAMILY[LANG]}&text=${encodeURIComponent([...new Set(head+sub)].join(''))}&display=swap`;
  const T={head,sub,font:FONT[LANG],weight:en?600:ja?900:400,subWeight:en?500:ja?700:400,size:en?(n>16?98:112):n>7?104:138,sp:en?1:6,
    subSize:LANG==='zh'?40:36,subSp:en?0:2,bold:LANG==='zh'?.02:.001,center:SCENES[name].center,x:SCENES[name].x,edge:SCENES[name].edge};
  T.ready=new Promise(done=>{setTimeout(done,2500);link.onerror=done;
    link.onload=()=>Promise.all([document.fonts.load(`${T.weight} 40px ${T.font}`,head),document.fonts.load(`${T.subWeight} 40px ${T.font}`,sub)]).then(done,done);});
  document.head.append(link);
  return T;
}
function painter(canvas,scene,img,mask,text){
  const W=canvas.width,H=canvas.height,c=canvas.getContext('2d'),glc=document.createElement('canvas');
  glc.width=W;glc.height=H;
  const gl=glc.getContext('webgl',{preserveDrawingBuffer:true});
  const r=(W/H)/(img.width/img.height),cx=Math.min(1,r),cy=Math.min(1,1/r),fy=Math.min(1-cy/2,Math.max(cy/2,scene.focus??.5));
  // 插畫座標（0–1）換成畫布座標，跟著鏡頭緩慢推移
  const place=(x,y,t)=>{const z=gl?1.03+.02*Math.sin(t*TAU):1,o=gl?1:0;return [((x-.5-.004*o*Math.sin(t*TAU))*z/cx+.5)*W,((y-fy-.003*o*Math.cos(t*TAU))*z/cy+.5)*H,z/cy*H];};
  const fx=(scene.fx||[]).map(k=>FX[k](W,H,scene,place));
    if(!gl)return time=>{ // 沒有 WebGL：靜態插畫照樣有雪、金箔與文字
    const w=img.width*cx,h=img.height*cy,t=(time/LOOP)%1;
    c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(img,(img.width-w)/2,img.height*fy-h/2,w,h,0,0,W,H);
    for(const f of fx){c.save();f(c,t);c.restore();}
    if(text)drawText(c,W,H,text);
  };
  const pr=gl.createProgram();
  for(const [k,s] of [[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){
    const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(pr,o);
  }
  gl.linkProgram(pr);gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(pr,'a'),2,gl.FLOAT,false,0,0);
  const sky=document.createElement('canvas'),sw=Math.min(W,1920),sh=Math.round(H*sw/W),back=(scene.back||[]).map(k=>FX[k](sw,sh));sky.width=back.length?sw:1;sky.height=back.length?sh:1;const sc=sky.getContext('2d');
  [img,mask,sky].forEach((im,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);
    for(const [a,b] of [['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+a],gl[b]);});
  const u=n=>gl.getUniformLocation(pr,n);
  gl.uniform1i(u('img'),0);gl.uniform1i(u('mask'),1);gl.uniform1i(u('sky'),2);gl.uniform1f(u('hor'),back.length?scene.horizon:0);gl.uniform1f(u('sun'),scene.sun?1:0);gl.uniform1f(u('wat'),scene.water?1:0);
  gl.uniform2f(u('sunAt'),...(scene.sun||[0,0]));gl.uniform2f(u('size'),img.width,img.height);
  gl.uniform2f(u('crop'),cx,cy);gl.uniform2f(u('focus'),.5,fy);
  return time=>{
    const t=(time/LOOP)%1;
    if(back.length){sc.globalCompositeOperation='source-over';sc.fillStyle='#000';sc.fillRect(0,0,sw,sh);for(const f of back){sc.save();f(sc,t);sc.restore();}gl.activeTexture(gl.TEXTURE2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,sky);}
    gl.uniform1f(u('t'),t);gl.drawArrays(gl.TRIANGLES,0,3);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(glc,0,0);
    for(const f of fx){c.save();f(c,t);c.restore();}
    if(text)drawText(c,W,H,text,t);
  };
}
const FX={
  // 掛在屋簷下的燈籠：以掛勾為軸心搖擺，前後錯開；[x, y, 高度] 為插畫座標
  lanterns(W,H,scene,place){
    const im=scene.sprite,k=im.width/im.height;
    return (c,t)=>scene.hooks.forEach(([x,y,s],i)=>{
      const [X,Y,full]=place(x,y,t),h=s*full,w=h*k,a=.055*Math.sin(t*TAU*2-i*.9)+.02*Math.sin(t*TAU*3+i*2.1);
      c.save();c.translate(X,Y);c.rotate(a);
      c.drawImage(im,-w/2,0,w,h);
      const R=h*.62,g=c.createRadialGradient(0,h*.36,0,0,h*.36,R),glow=.2+.07*Math.sin(t*TAU*3+i*1.7);
      g.addColorStop(0,`rgba(255,170,80,${glow})`);g.addColorStop(1,'rgba(255,90,30,0)');
      c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(-R,h*.36-R,R*2,R*2);
      c.restore();
    });
  },
  snow(W,H){
    const r=rnd(77),u=Math.min(W,H)/864,L=[[210,1.3,1,.6],[120,2.5,2,.82],[34,5.2,3,.78]].flatMap(([n,s,k,a])=>Array.from({length:Math.round(n*W/H/1.6)},()=>({x:r(),y:r(),s:s*(.7+r()*.7)*u,k,a,p:r()*TAU,w:(6+r()*18)*u})));
    return (c,t)=>{for(const f of L){
      const y=((f.y+t*f.k)%1)*1.08*H-.04*H,x=((f.x*W+Math.sin(t*TAU*f.k+f.p)*f.w)+W)%W;
      const g=c.createRadialGradient(x,y,0,x,y,f.s*1.6);g.addColorStop(0,`rgba(255,255,255,${f.a})`);g.addColorStop(.5,`rgba(246,250,255,${f.a*.7})`);g.addColorStop(1,'rgba(240,247,255,0)');
      c.fillStyle=g;c.fillRect(x-f.s*2,y-f.s*2,f.s*4,f.s*4);}};
  },
  fireworks(W,H){
    const r=rnd(2027),tall=H>W,h0=tall?W*.8:H,
      B=[[.66,.17,.02,44,8],[.8,.1,.13,338,20],[.55,.33,.26,196,210],[.72,.24,.38,30,48],[.88,.13,.5,275,320],[.6,.12,.61,48,40],[.78,.2,.73,165,190],[.5,.2,.86,350,16]]
      .map(([x,y,at,h,h2])=>({x:tall?.12+(x-.5)*2:x,y:tall?.3+y*.62:y,at,R:(.15+r()*.07)*h0,
        P:[[130,1],[70,.62],[34,.3]].flatMap(([n,q],s)=>Array.from({length:n},(_,k)=>({a:k/n*TAU+r()*.09,v:q*(.86+r()*.2),h:s===1?h2:h,d:r(),s})))}));
    return (c,t)=>{c.globalCompositeOperation='lighter';c.lineCap='round';
      for(const b of B){const q=((t-b.at+1)%1)/.42;if(q>1)continue;const X=b.x*W,Y=b.y*H;
        if(q<.16){const e=q/.16,y=Y+(H*.32)*(1-e)**2;const g=c.createLinearGradient(X,y,X,y+h0*.07*(1-e*.6));g.addColorStop(0,'rgba(255,232,170,.95)');g.addColorStop(1,'rgba(255,170,80,0)');c.strokeStyle=g;c.lineWidth=h0*.0032;c.beginPath();c.moveTo(X,y);c.lineTo(X,y+h0*.07*(1-e*.6));c.stroke();continue;}
        const e=(q-.16)/.84,o=1-(1-e)**2.7,f=Math.min(1,(1-e)*1.9)**1.3,drop=h0*.07*e*e;
        const G=b.R*(1.5+e*.4),g=c.createRadialGradient(X,Y,0,X,Y,G);g.addColorStop(0,`hsla(${b.P[0].h},95%,66%,${.34*(1-e)**2})`);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(X-G,Y-G,G*2,G*2);
        for(const p of b.P){const d=b.R*p.v,z=1-(1-Math.max(0,e*.62-.05))**2.7,ca=Math.cos(p.a),sa=Math.sin(p.a),x=X+ca*d*o,y=Y+sa*d*o+drop,x0=X+ca*d*z,y0=Y+sa*d*z+drop*.4,
            tw=e>.5?.45+.55*Math.sin(p.d*97+e*64):1,al=f*tw*Math.min(1,.12+o*1.5);
          const l=c.createLinearGradient(x0,y0,x,y);l.addColorStop(0,`hsla(${p.h},100%,52%,0)`);l.addColorStop(1,`hsla(${p.h+p.d*16},100%,${62+p.d*10}%,${al})`);
          c.strokeStyle=l;c.lineWidth=h0*(.003+.0014*p.d);c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.stroke();
          c.fillStyle=`hsla(${p.h+p.d*16},100%,86%,${al*.95})`;c.beginPath();c.arc(x,y,h0*(.0014+.0011*p.d),0,TAU);c.fill();}
        if(e<.12){const k=1-e/.12,g=c.createRadialGradient(X,Y,0,X,Y,b.R*.5);g.addColorStop(0,`rgba(255,240,205,${k*.42})`);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(X-b.R,Y-b.R,b.R*2,b.R*2);}}};
  },
  foil(W,H){
    const r=rnd(88),u=Math.min(W,H)/864,P=Array.from({length:Math.round(64*W/H/1.6)},()=>({x:r(),y:r(),s:(3.4+r()*5.5)*u,k:1+(r()>.7),p:r()*TAU,w:(18+r()*40)*u,n:2+Math.floor(r()*4),pink:r()<.3}));
    return (c,t)=>{for(const f of P){const y=((f.y+t*f.k)%1)*1.1*H-.05*H,x=f.x*W+Math.sin(t*TAU+f.p)*f.w,s=Math.sin(t*TAU*f.n+f.p),l=Math.abs(s);
      c.save();c.translate(x,y);c.rotate(t*TAU+f.p);c.scale(1,.22+.78*l);
      if(f.pink){c.fillStyle=`rgba(255,${176+l*50|0},${196+l*36|0},.92)`;c.beginPath();c.ellipse(0,0,f.s,f.s*.72,0,0,TAU);c.fill();}
      else{c.fillStyle=`hsla(43,96%,${48+l*36}%,.95)`;c.fillRect(-f.s*.7,-f.s*.7,f.s*1.4,f.s*1.4);}
      c.restore();}};
  }
};
// 每個字各自描邊、微微歪斜並輕輕跳動；中日文逐字，英文逐字母。
function drawText(c,W,H,T,t=.2){
  const tall=H>W,mid=tall||T.center,u=tall?W/1080:H/1080,x=mid?W/2:W*(T.x??.055),y=H*(T.y??(tall?.09:.055));
  c.textBaseline='alphabetic';c.lineJoin='round';
  const row=(s,size,dy,weight,font,sp,fill,edge,bob)=>{
    c.font=`${weight} ${size*u}px ${font}`;c.textAlign='left';
    const room=mid?W*.92:W*.97-x,wide=c.measureText(s).width+(s.length-1)*sp*u;
    if(wide>room){size*=room/wide;c.font=`${weight} ${size*u}px ${font}`;}
    const g=[...s],w=g.map(k=>c.measureText(k).width+sp*u),full=w.reduce((a,b)=>a+b,0)-sp*u;
    let q=mid?x-full/2:x;const P=g.map((k,i)=>{const o={k,x:q+(w[i]-sp*u)/2,w:w[i]};q+=w[i];return o;});
    c.textAlign='center';
    const each=f=>P.forEach((o,i)=>{if(o.k===' ')return;c.save();c.translate(o.x,y+dy*u+bob*u*(Math.sin(t*TAU*2-i*.8)*.5+(i%2?.5:-.5)));c.rotate(bob?(i%2?1:-1)*.035+Math.sin(t*TAU*2-i*.8)*.012:0);f(o);c.restore();});
    if(edge){c.shadowColor='rgba(4,12,34,.55)';c.shadowBlur=18*u;c.shadowOffsetY=6*u;c.strokeStyle=T.edge||'#12264d';c.lineWidth=edge*u;each(o=>c.strokeText(o.k,0,0));}
    c.shadowColor='transparent';c.fillStyle=c.strokeStyle=fill;c.lineWidth=size*u*(T.bold??.022);each(o=>{c.strokeText(o.k,0,0);c.fillText(o.k,0,0);});
  };
  row(T.head,T.size,T.headY||104,T.weight||400,T.font,T.sp,T.fill||'#fffdf5',T.size*.17,T.bob??7);
  row(T.sub,T.subSize,T.subY||178,T.subWeight||400,T.subFont||T.font,T.subSp,T.color||'#ffe39d',T.subSize*.26,0);
  if(T.url)row(T.url,25,T.urlY||224,500,'"Avenir Next",system-ui,sans-serif',1.5,'#fff',7,0);
}
// 沒有指定卡片時，依台灣日期挑最近的節慶。
function season(now=new Date()){
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const year=+date.slice(0,4),day=date.slice(5),newYear=year+(day>'06-30');
  const name=day>='12-27'||day<='01-05'?'newyear':date>='2027-01-06'&&date<='2027-02-20'?'lunar':'xmas';
  return {name,newYear};
}
function start(){
  const $=s=>document.querySelector(s),stage=$('#stage'),pause=$('#pause'),share=$('#share'),status=$('#shared');
  const still=matchMedia('(prefers-reduced-motion: reduce)'),tall=matchMedia('(max-width:700px)'),today=season();
  const cache={},art=k=>cache[k]||=loadImage(new URL(`/art/greetings/${k}.webp?v=1`,location.origin).href);
  let name,text,canvas,draw=null,paused=still.matches,seen=true,frame=0,last=0,clock=1.6,turn=0;
  const label=()=>{
    pause.textContent=paused?L('播放動畫','Play','再生'):L('暫停動畫','Pause','一時停止');
    pause.setAttribute('aria-pressed',paused);
  };
  const tick=now=>{
    frame=0;
    if(paused||!seen||document.hidden||!draw)return;
    if(now-last>30){clock+=Math.min(.1,(now-last)/1000);last=now;draw(clock);}
    frame=requestAnimationFrame(tick);
  };
  const run=()=>{if(!frame)frame=requestAnimationFrame(now=>{last=now;tick(now);});};
  // 換卡片或換方向都重畫一張新畫布，畫好才淡入，舊的那張這時才移除。
  async function paint(){
    const mine=++turn,scene=SCENES[name],file=name+(tall.matches?'-tall':'');
    text=cards[name]||=lettering(name,today.newYear);
    stage.setAttribute('aria-label',`${text.head} — ${text.sub}`);
    stage.setAttribute('aria-busy','true');
    const [img,mask,sprite]=await Promise.all([art(file),art(file+'-mask'),scene.hooks&&art('lantern'),text.ready]);
    if(mine!==turn)return;
    const box=stage.getBoundingClientRect(),next=document.createElement('canvas');
    next.width=Math.round(Math.min(1920,box.width*Math.min(2,devicePixelRatio||1)));
    next.height=Math.round(next.width*box.height/box.width);
    draw=painter(next,{...scene,...(tall.matches?scene.tall:{}),sprite},img,mask,text);
    draw(clock);
    const old=canvas;canvas=next;
    stage.append(next);
    next.getBoundingClientRect();next.classList.add('shown');
    setTimeout(()=>{old?.remove();stage.querySelector('img')?.remove();},still.matches?0:500);
    stage.removeAttribute('aria-busy');
    run();
  }
  const cards={};
  function show(key,push){
    name=key;
    document.querySelectorAll('.cards a').forEach(a=>a.dataset.card===key?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
    status.textContent='';
    if(push)history.replaceState(null,'','?card='+key);
    return paint();
  }
  document.querySelector('.cards').onclick=e=>{
    const a=e.target.closest('a');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();
    if(a.dataset.card!==name)show(a.dataset.card,true);
    stage.scrollIntoView({block:'nearest',behavior:still.matches?'auto':'smooth'});
  };
  pause.onclick=()=>{paused=!paused;label();run();};
  share.onclick=async()=>{
    const url=location.origin+location.pathname+'?card='+name,data={title:text.head,text:`${text.head} ${text.sub}`,url};
    if(navigator.share){try{await navigator.share(data);}catch{}return;}
    try{await navigator.clipboard.writeText(url);status.textContent=L('連結已複製，可以貼給朋友了。','Link copied. Paste it to a friend.','リンクをコピーしました。');}
    catch{status.textContent=url;}
  };
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;run();},{threshold:.1}).observe(stage);
  document.addEventListener('visibilitychange',run);
  still.addEventListener('change',()=>{paused=still.matches;label();run();});
  tall.addEventListener('change',paint);
  document.querySelectorAll('[data-year]').forEach(el=>{el.textContent=today.newYear;});
  label();
  document.querySelector('.tools').hidden=false;
  const asked=new URLSearchParams(location.search).get('card');
  show(Object.hasOwn(SCENES,asked)?asked:today.name).catch(()=>stage.removeAttribute('aria-busy')); // 載入失敗時保留靜態插畫
}
if(document.querySelector('#stage'))start();
return {painter,lettering,SCENES,loadImage,season};
})();
