'use strict';
// All scenes and both direct YouTube links remain usable without scripting.
(() => {
  const strip=document.querySelector('.contact');
  const choices=[...strip.querySelectorAll('button')];
  function choose(current) {
    for(const button of choices) {
      const selected=button===current;
      const figure=document.getElementById(button.getAttribute('aria-controls'));
      button.setAttribute('aria-pressed',String(selected));
      figure.hidden=!selected;
      if(selected)figure.querySelector('img').loading='eager';
    }
  }
  for (const button of choices) button.addEventListener('click',()=>choose(button));
  choose(choices[0]);
  strip.classList.add('enhanced');

  for(const note of document.querySelectorAll('.pair-status')) {
    const images=[...note.parentNode.querySelectorAll('img')];
    function report() {
      const failed=images.some(img=>img.complete&&!img.naturalWidth);
      note.hidden=!failed&&images.every(img=>img.complete);
      note.textContent=failed?note.dataset.failed:note.dataset.loading;
    }
    for(const img of images) {
      img.addEventListener('load',report);
      img.addEventListener('error',report);
    }
    report();
  }

  for (const cover of document.querySelectorAll('[data-short]')) {
    cover.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button) return;
      event.preventDefault();
      const frame=document.createElement('iframe');
      frame.title=cover.closest('figure').querySelector('h3').textContent;
      frame.allow='encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src='https://www.youtube-nocookie.com/embed/'+cover.dataset.short+'?playsinline=1';
      cover.replaceWith(frame);
      frame.focus({preventScroll:true});
    });
  }

  const bar=document.querySelector('.reading-progress');
  let scheduled=false;
  function updateRead() {
    if(scheduled) return;
    scheduled=true;
    requestAnimationFrame(()=>{
      const length=Math.max(1,document.documentElement.scrollHeight-innerHeight);
      bar.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/length))+')';
      scheduled=false;
    });
  }
  updateRead();
  addEventListener('scroll',updateRead,{passive:true});
  addEventListener('resize',updateRead);
  if(window.ResizeObserver)new ResizeObserver(updateRead).observe(document.body);

  // No perpetual rendering loop. Animate only the artwork currently in view.
  if(!window.IntersectionObserver)return;
  const glow=document.querySelector('.motes');
  for(let i=0;i<(innerWidth<740?12:22);i++) {
    const mote=document.createElement('i');
    mote.style.left=(i*27%94)+'%';
    mote.style.animationDuration=(9+i%7)+'s';
    mote.style.animationDelay=-(i*13.73%10)+'s';
    glow.append(mote);
  }
  const motion=document.getElementById('motion'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const film=document.querySelector('.lead video');
  let paused=reduced.matches||!!navigator.connection?.saveData;
  let playing=false;
  film.addEventListener('playing',()=>film.classList.add('ready'));
  film.addEventListener('error',()=>film.classList.remove('ready'));
  function roll(active) {
    if(active===playing)return;
    playing=active;
    if(!active){film.pause();return;}
    if(!film.src) {
      film.muted=true;
      film.src=matchMedia('(max-width:710px)').matches||navigator.connection?.saveData
        ?film.dataset.small:film.dataset.wide;
    }
    film.play().catch(error=>{
      // iOS Low Power Mode can require an explicit tap to start muted video.
      if(playing&&error.name==='NotAllowedError'){paused=true;sync();}
    });
  }
  function sync() {
    // The short practice-ticket animation plays once without covering the text.
    motion.hidden=!document.querySelector('.sketch.playing:not(.segment)');
    motion.classList.toggle('play',paused);
    motion.setAttribute('aria-label',paused?motion.dataset.play:motion.dataset.pause);
    document.body.classList.toggle('paused',paused||document.hidden);
    if(!paused)document.body.classList.add('animate');
    roll(!paused&&!document.hidden&&!!film.closest('.playing'));
  }
  const observer=new IntersectionObserver(changes=>{
    for(const change of changes)change.target.classList.toggle('playing',change.intersectionRatio>=.1);
    sync();
  },{threshold:.1});
  for(const sketch of document.querySelectorAll('.sketch'))observer.observe(sketch);
  motion.addEventListener('click',()=>{paused=!paused;sync()});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener?.('change',()=>{paused=reduced.matches;sync()});
})();
