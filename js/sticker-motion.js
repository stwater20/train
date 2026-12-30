(() => {
  const share = document.getElementById('share');
  const label = share.querySelector('span'), original = label.textContent;
  let reset;
  share.hidden = false;
  share.addEventListener('click', async () => {
    const url = new URL(document.querySelector('[rel=canonical]').href);
    url.hash = document.querySelector('.sets a[aria-current]')?.hash || '';
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: url.href });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url.href);
      label.textContent = share.dataset.copy;
      clearTimeout(reset);
      reset = setTimeout(() => {label.textContent = original;}, 2200);
    } catch {
      window.prompt(share.dataset.fallback, url.href);
    }
  });
})();

// Transparent drawing above the original artwork. Never deform the conductor.
(() => {
  function gleam(ctx,x,y,r,alpha) {
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha=alpha;
    ctx.fillStyle='#fffacd';
    ctx.beginPath();
    ctx.moveTo(0,-r);
    ctx.quadraticCurveTo(r*.08,-r*.1,r*.72,0);
    ctx.quadraticCurveTo(r*.08,r*.1,0,r);
    ctx.quadraticCurveTo(-r*.08,r*.1,-r*.72,0);
    ctx.quadraticCurveTo(-r*.08,-r*.1,0,-r);
    ctx.fill();
    ctx.restore();
  }
  function flock(ctx,w,h,t) {
    // Raise the wing tips first, then the wrists. The body follows a slower arc.
    for (let i=0;i<5;i++) {
      const p=(t/18+.31-i*.044)%1, beat=t*4.2+i*5;
      const x=(.63-p*.72)*w, y=(.14+.06*Math.sin(6*p+i*.5)+i*.025)*h;
      ctx.save();
      ctx.translate(x,y);
      const s=Math.max(.65,Math.min(1.55,w/900))*(1-.09*i);
      ctx.scale(s,s);
      ctx.rotate(.13*Math.cos(5*p+i));
      ctx.globalAlpha=Math.min(1,p*7,(1-p)*7)*.9;
      ctx.fillStyle='#fff8de';
      const tip=6*Math.cos(beat)-3, joint=3*Math.cos(beat+.65)-4;
      ctx.beginPath();
      ctx.moveTo(-12,tip);
      ctx.quadraticCurveTo(-5,joint-3,0,-1);
      ctx.quadraticCurveTo(5,joint-3,12,tip);
      ctx.quadraticCurveTo(5,joint+.9,0,2);
      ctx.quadraticCurveTo(-5,joint+.9,-12,tip);
      ctx.fill();
      ctx.restore();
    }
  }
  const portrait=matchMedia('(max-width:660px)');
  function station(ctx,w,h,t) {
    // Coordinates in the original 1672 × 941 platform illustration.
    const scale=Math.max(w/1672,h/941);
    ctx.save();
    ctx.translate((w-1672*scale)*(portrait.matches ? .84 : .72),(h-941*scale)*.05);
    ctx.scale(scale,scale);
    function glow(x,y,r,tint,opacity){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,tint);g.addColorStop(1,tint+'00');
      ctx.fillStyle=g;
      ctx.globalAlpha=opacity;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    glow(779,365,136,'#ffdb81',.23+.12*Math.sin(t*.93));
    glow(790,556,21,'#ffb74b',.5+.12*Math.sin(t*1.7));
    glow(840,648,22,'#fff9d6',.42+.1*Math.sin(t*1.7));
    // A small flock crosses the lit cloud bank, well clear of the salute.
    ctx.save();ctx.translate(255,20);flock(ctx,1110,640,t);ctx.restore();
    for (let i=0;i<32;i++){
      const progress=(i*.716+t/(10+i%8))%1;
      const x=410+(i*117%454)+progress*132;
      const y=830-progress*(280+i%6*68)+9*Math.cos(i+t);
      glow(x,y,1.5+i%5,'#fff7bc',Math.sin(progress*Math.PI)*.87);
    }
    // Sunlight flickering in the paddies, then fine seed heads in the foreground.
    ctx.fillStyle='#ffeaca';
    for(let i=0;i<38;i++){
      ctx.globalAlpha=.55*Math.max(0,Math.sin(i+t*(1.2+i%6*.27)));
      ctx.fillRect(490+Math.sin(i*3.35)*68+Math.sin(t+i)*7,723+(i*23)%56,4+i%13,1.8);
    }
    for(let i=0;i<38;i++){
      const x=210+(i*101)%518, y=983-.22*(x-210);
      const sway=Math.sin(t*1.65+x/103)*9+Math.sin(t*2.7+x/67)*4;
      const height=64+(i*13)%70;
      ctx.save();ctx.translate(x,y);
      ctx.rotate((27+sway+(i%10)*1.6)*Math.PI/180);
      ctx.globalAlpha=.74;
      ctx.strokeStyle='#d6b560';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-11,-height*.6,0,-height);ctx.stroke();
      ctx.translate(0,-height);
      ctx.fillStyle=i%2?'#ffdb95':'#ffe6b4';
      ctx.beginPath();ctx.moveTo(0,6);
      ctx.bezierCurveTo(-5,-6,2,-25,18,-35);
      ctx.quadraticCurveTo(5,-23,0,6);ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function sky(ctx,w,h,t) {
    flock(ctx,w,h,t);
    for(let i=0;i<18;i++){
      const age=(t/8+i*.27)%1;
      const x=w*(.18+.46*((i*.71)%1)+age*.06);
      gleam(ctx,x,h*(.96-.74*age),2+i%5,.8*Math.sin(Math.PI*age));
    }
  }
  const art=Array.from(document.querySelectorAll('canvas[data-art]'), canvas=>({
    canvas,ctx:canvas.getContext('2d'),type:canvas.dataset.art,
    stage:canvas.closest('.prologue'),dusk:!!canvas.closest('.work'),visible:false,elapsed:0
  })).filter(a=>a.ctx);
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const controls=document.querySelectorAll('.motion');
  let paused=reduced.matches,frame=0,previous=0;
  function draw(a){
    const {canvas,ctx,type,elapsed}=a, {clientWidth:w,clientHeight:h}=canvas;
    if (!w||!h) return;
    const ratio=Math.min(devicePixelRatio||1,2);
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;
      canvas.height=height;
    }
    ctx.setTransform(width/w,0,0,height/h,0,0);
    ctx.clearRect(0,0,w,h);
    if(type==='valley') window.drawStickerValley?.(ctx,w,h,elapsed,a.dusk);
    else if(type==='station') station(ctx,w,h,elapsed);
    else if(type==='window') window.drawStickerWindow?.(ctx,w,h,elapsed);
    else sky(ctx,w,h,elapsed);
  }
  function moving(a){
    return a.visible&&!a.stage?.classList.contains('hold');
  }
  function tick(now){
    const ms=now-previous;
    if(ms>=40) {
      previous=now;
      for(const a of art)if(moving(a)){
        a.elapsed+=Math.min(ms,90)/1000;
        draw(a);
      }
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(document.hidden)return;
    art.filter(a=>a.visible).forEach(draw);
    if(!paused&&art.some(moving)){
      previous=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function setPaused(value){
    paused=value;
    document.documentElement.classList.toggle('still-art',value);
    controls.forEach(button=>{
      button.hidden=false;
      button.classList.toggle('still',paused);
      button.title=paused?button.dataset.start:button.dataset.stop;
      button.setAttribute('aria-label',button.title);
    });
    sync();
  }
  if('IntersectionObserver' in window) {
    const view=new IntersectionObserver(entries=>{
      for(const entry of entries)art.find(a=>a.canvas===entry.target).visible=entry.isIntersecting;
      sync();
    });
    art.forEach(a=>view.observe(a.canvas));
  }else art.forEach(a=>a.visible=true);
  if('ResizeObserver' in window){
    const size=new ResizeObserver(sync);
    art.forEach(a=>size.observe(a.canvas));
  }else window.addEventListener('resize',sync);
  controls.forEach(button=>button.addEventListener('click',()=>setPaused(!paused)));
  reduced.addEventListener?.('change',()=>setPaused(reduced.matches));
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('sticker-scene',sync);
  setPaused(paused);
})();
