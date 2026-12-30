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
  const mobile=matchMedia('(max-width:660px)'), wide=matchMedia('(min-width:1600px)');
  function sea(ctx,w,h,t) {
    // Match the full-bleed image crop, including the portrait framing on phones.
    const scale=Math.max(w/1838,h/856);
    ctx.save();
    ctx.translate((w-1838*scale)*(mobile.matches ? .85 : .72),(h-856*scale)*(wide.matches ? .12 : 0));
    ctx.scale(scale,scale);
    flock(ctx,1760,856,t);
    ctx.fillStyle='#fff4bb';
    for(let i=0;i<98;i++) {
      const depth=(i*.7219)%1, y=535+depth*157;
      const x=706-60*depth+Math.sin(i*73.17)*(100+depth*145)+5*Math.sin(t*1.3+i);
      if (x>845-270*depth)continue;
      const pulse=Math.max(0,Math.sin(i+2.2*t+Math.cos(i)*t));
      ctx.globalAlpha=pulse*.88;
      ctx.fillRect(x,y,5+pulse*(i%17),.9+depth*1.7);
      if (i%9===0)gleam(ctx,x,y,pulse*13,pulse*.9);
    }
    const shine=Math.max(0,Math.cos(t*1.24))**10;
    gleam(ctx,1448,80,shine*22,shine);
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
    dusk:!!canvas.closest('.work'),visible:false,elapsed:0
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
    else if(type==='coast') sea(ctx,w,h,elapsed);
    else sky(ctx,w,h,elapsed);
  }
  function tick(now){
    const ms=now-previous;
    if(ms>=40) {
      previous=now;
      for(const a of art)if(a.visible){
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
    if(!paused&&art.some(a=>a.visible)){
      previous=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function setPaused(value){
    paused=value;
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
  setPaused(paused);
})();
