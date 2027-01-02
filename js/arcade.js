(() => {
  'use strict';
  // Only reveal a new frame after it has decoded. The anchors also work without JS.
  function reel(stage) {
    const initial=stage.querySelector('img');
    if(!initial.naturalWidth){
      initial.classList.add('waiting');
      initial.addEventListener('load',()=>initial.classList.remove('waiting'),{once:true});
    }
    let request=0;
    return async (url,fx)=>{
      const id=++request;
      const shot=new Image();
      shot.draggable=false;
      shot.src=url;
      try{await shot.decode();}
      catch{return id===request?'error':null;}
      if(id!==request)return null;
      const previous=stage.querySelector('img:not(.leaving)');
      const light=stage.querySelector('.effect');
      const effect=light.cloneNode(false);
      effect.dataset.fx=fx;
      previous.replaceWith(shot);
      light.replaceWith(effect);
      if(previous.animate&&previous.naturalWidth&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
        // Fade the old frame out over the new one, even on a rapid second tap.
        shot.after(previous);
        previous.setAttribute('aria-hidden','true');
        previous.classList.add('leaving');
        const fade=previous.animate([{opacity:1},{opacity:0}],{duration:280,fill:'both'});
        fade.onfinish=()=>previous.remove();
      }
      return shot;
    };
  }

  const picture=document.querySelector('.picture');
  if(picture) {
    const screen=picture.querySelector('.screen');
    const show=reel(screen);
    const options=Array.from(picture.querySelectorAll('.frames a'));
    const viewer=picture.querySelector('.viewer');
    const full=viewer.querySelector('img');
    const status=picture.querySelector('.problem');
    const first=screen.querySelector('img');
    const failed=()=>{if(first.isConnected)status.textContent=status.dataset.failed;};
    first.addEventListener('error',failed,{once:true});
    if(first.complete&&!first.naturalWidth)failed();
    let current=0, desired=0;

    function updateViewer() {
      const label=options[current].textContent;
      full.alt=label;
      full.src=screen.href;
      viewer.querySelector('output').textContent=`${current+1} / ${options.length}　${label}`;
    }
    async function choose(i) {
      desired=(i+options.length)%options.length;
      const next=options[desired];
      status.textContent='';
      screen.setAttribute('aria-busy','true');
      const shot=await show(next.href,next.dataset.effect);
      if(!shot)return;
      screen.removeAttribute('aria-busy');
      if(shot==='error'){
        desired=current;
        if(viewer.open)viewer.close();
        status.textContent=status.dataset.failed;
        return;
      }
      current=desired;
      screen.href=next.href;
      shot.alt=next.textContent;
      for(const link of options)link.setAttribute('aria-current',String(link===next));
      const thumbnail=next.querySelector('img');
      if(thumbnail.complete&&!thumbnail.naturalWidth)thumbnail.src=next.href;
      if(viewer.open)updateViewer();
    }
    const plain=event=>!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey;
    options.forEach((link,i)=>link.onclick=event=>{
      if(!plain(event))return;
      event.preventDefault();
      choose(i);
    });
    picture.addEventListener('keydown',event=>{
      if(!plain(event)||!['ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();
      choose(desired+(event.key==='ArrowLeft'?-1:1));
      if(options.includes(event.target))options[desired].focus({preventScroll:true});
    });
    if(viewer.showModal) {
      screen.onclick=event=>{
        if(!plain(event))return;
        event.preventDefault();
        updateViewer();
        viewer.showModal();
      };
      viewer.querySelector('.close').onclick=()=>viewer.close();
      viewer.onclick=event=>{if(event.target===viewer)viewer.close();};
      for(const button of viewer.querySelectorAll('[data-delta]')) {
        button.onclick=()=>choose(desired+Number(button.dataset.delta));
      }
    }
    // Preserve vertical page scrolling and pinch zoom. A swipe must not open the lightbox.
    for(const surface of [screen,full]){
      let origin;
      surface.addEventListener('touchstart',event=>{
        origin=event.touches.length===1?event.touches[0]:null;
      },{passive:true});
      surface.addEventListener('touchcancel',()=>{origin=null;});
      surface.addEventListener('touchend',event=>{
        if(!origin||event.touches.length)return;
        const dx=event.changedTouches[0].clientX-origin.clientX;
        const dy=event.changedTouches[0].clientY-origin.clientY;
        origin=null;
        if(Math.abs(dx)>Math.max(35,Math.abs(dy)*1.5)){
          if(event.cancelable)event.preventDefault();
          choose(desired+(dx<0?1:-1));
        }
      },{passive:false});
    }
  }


  const filters=document.querySelector('.filters');
  if (filters) {
    const buttons=Array.from(filters.querySelectorAll('[data-mode]'));
    const list=document.querySelectorAll('.collection article');
    const show=reel(document.querySelector('.scene'));
    const feature=document.querySelector('.featured');
    const select=async button=>{
      const {mode,shot,fx,link,title}=button.dataset;
      for(const card of list)card.hidden=mode!=='all' && card.dataset.category!==mode;
      for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
      const image=await show(shot,fx);
      if(image&&image!=='error'){
        image.alt='';
        feature.href=link;
        feature.querySelector('span').textContent=title;
      }
    };
    for(const btn of buttons)btn.onclick=()=>select(btn);
    filters.hidden=false;
  }

  const share=document.querySelector('[data-share]');
  if(!share)return;
  const dialog=document.querySelector('.share-link'), input=dialog.querySelector('input'), note=document.querySelector('.notice');
  let clear;
  dialog.querySelector('button').onclick=()=>dialog.close();
  input.onclick=()=>input.select();
  share.hidden=false;
  share.onclick=async()=>{
    const url=input.value;
    if (navigator.share) {
      try { await navigator.share({title:document.title,url}); return; }
      catch(error){ if(error.name==='AbortError')return; }
    }
    try{
      await navigator.clipboard.writeText(url);
      note.textContent=({en:'Link copied',ja:'リンクをコピーしました'})[document.documentElement.lang]||'已複製遊戲首頁連結';
      clearTimeout(clear);
      clear=setTimeout(()=>{note.textContent='';},2400);
    }catch{
      if(dialog.showModal){dialog.showModal(); input.select();}
      else window.prompt(document.title,url);
    }
  };
})();
