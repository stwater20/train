// Move the orthographic camera, never scale an already rasterised map.
// Offsets are in CSS pixels relative to the centre of the board.
(() => {
  'use strict';
  const board=document.getElementById('scene'), scene=window.BoardScene;
  if(!scene)return;
  const lang=({en:1,ja:2})[document.documentElement.lang]||0;
  const t=(...args)=>args[lang];
  const ui=document.createElement('div');
  ui.id='magnify';ui.setAttribute('role','group');
  ui.setAttribute('aria-label',t('地圖縮放','Map zoom','地図の拡大・縮小'));
  const buttons=[
    ['out',t('縮小','Zoom out','縮小'),'M5 12h14'],
    ['fit',t('顯示全圖','Fit map','全体表示'),'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'],
    ['in',t('放大','Zoom in','拡大'),'M5 12h14M12 5v14'],
    ['pan',t('拖移地圖','Pan map','地図を移動'),'M12 3v18M3 12h18M9 6l3-3 3 3m3 3 3 3-3 3m-3 3-3 3-3-3m-3-3-3-3 3-3']
  ];
  ui.innerHTML=buttons.map(([key,label,d])=>'<button type="button" data-zoom="'+key+'" title="'+label+'" aria-label="'+label+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg></button>').join('');
  const [out,fit,plus,pan]=ui.children;
  board.parentNode.append(ui);
  let k=1,x=0,y=0,frame=0,moving=false,drag=false,previous;
  const clamp=(v,r)=>Math.min(r,Math.max(-r,v));
  const fingers=new Map();
  function paint(){
    frame=0;
    out.disabled=k<=1;plus.disabled=k>=3;
    pan.hidden=k<=1;
    if(k<=1)moving=false;
    pan.setAttribute('aria-pressed',String(moving));board.classList.toggle('panning',moving);
    const label=buttons[1][1]+' · '+Math.round(k*100)+'%';
    fit.title=label;fit.setAttribute('aria-label',label);
    scene.resize();
  }
  function change(factor,center,dx=0,dy=0){
    const rect=board.getBoundingClientRect(),next=Math.max(1,Math.min(3,k*factor));
    const u=center?center.x-rect.left-rect.width/2:0,v=center?center.y-rect.top-rect.height/2:0;
    x=clamp(u+(x+dx-u)*next/k,rect.width*(next-1)/2);
    y=clamp(v+(y+dy-v)*next/k,rect.height*(next-1)/2);
    k=next;
    if(!frame)frame=requestAnimationFrame(paint);
  }
  const reset=()=>{k=1;x=y=0;moving=drag=false;fingers.clear();};
  out.onclick=()=>change(1/1.35);plus.onclick=()=>change(1.35);
  fit.onclick=()=>{reset();change(1);};
  pan.onclick=()=>{moving=!moving;pan.setAttribute('aria-pressed',String(moving));board.classList.toggle('panning',moving);};
  function middle(){
    const [a,b=a]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  const swallow=e=>{e.preventDefault();e.stopImmediatePropagation();};
  board.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    fingers.set(e.pointerId,e);
    board.setPointerCapture(e.pointerId);
    previous=middle();
    if(moving||fingers.size>1||drag){
      drag=true;swallow(e);
      board.dispatchEvent(new Event('cancelrail'));
    }
  },true);
  board.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return;
    fingers.set(e.pointerId,e);
    if(!drag)return;
    swallow(e);
    const p=middle();
    change(p.r/previous.r,p,p.x-previous.x,p.y-previous.y);
    previous=p;
  },true);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(event,e=>{
    if(!fingers.delete(e.pointerId))return;
    if(drag)swallow(e);
    if(fingers.size)previous=middle();else drag=false;
  },true);
  board.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||fingers.size)return;
    if(k===1&&e.deltaY>0)return;
    e.preventDefault();
    change(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1)*.0025,.35)),e);
  },{passive:false});
  board.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const fn={'+':plus,'=':plus,'-':out,'0':fit}[e.key];
    if(fn){e.preventDefault();fn.click();board.focus({preventScroll:true});}
  });
  window.boardZoom={
    read(w,h){
      x=clamp(x,w*(k-1)/2);y=clamp(y,h*(k-1)/2);
      return {k,x,y};
    },
    reset(){reset();out.disabled=true;plus.disabled=false;pan.hidden=true;pan.setAttribute('aria-pressed','false');
      fit.title=buttons[1][1];fit.setAttribute('aria-label',fit.title);board.classList.remove('panning');}
  };
  window.boardZoom.reset();
})();
