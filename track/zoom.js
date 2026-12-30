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
  ui.setAttribute('aria-label',t('地圖視角','Camera controls','カメラ操作'));
  const buttons=[
    ['out',t('縮小','Zoom out','縮小'),'M5 12h14'],
    ['fit',t('重設視角並顯示全圖','Reset camera and fit map','視点をリセットして全体表示'),'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'],
    ['in',t('放大','Zoom in','拡大'),'M5 12h14M12 5v14'],
    ['pan',t('拖移地圖','Pan map','地図を移動'),'M12 3v18M3 12h18M9 6l3-3 3 3m3 3 3 3-3 3m-3 3-3 3-3-3m-3-3-3-3 3-3'],
    ['orbit',t('旋轉視角，左右環繞、上下俯仰','Orbit camera. Drag sideways or tilt vertically','カメラ回転。左右で旋回、上下で角度調整'),'M8 16C-1 14 0 8 12 8s13 6 3 8m3-4-3 4 4 2M12 3v10']
  ];
  ui.innerHTML=buttons.map(([key,label,d])=>'<button type="button" data-zoom="'+key+'" title="'+label+'" aria-label="'+label+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'+(key==='orbit'?'<b>360°</b>':'')+'</button>').join('');
  const [out,fit,plus,pan,orbit]=ui.children;
  const guide=document.createElement('div');
  guide.id='orbitTip';guide.hidden=true;
  board.parentNode.append(ui,guide);
  const rad=Math.PI/180;
  let k=1,x=0,y=0,yaw=0,pitch=0,frame=0,mode='',drag='',previous,twist=0,rotating=false,hide;
  const clamp=(v,r)=>Math.min(r,Math.max(-r,v));
  const fingers=new Map();
  function feedback(text){
    guide.hidden=false;guide.textContent=text;
    clearTimeout(hide);
    hide=setTimeout(()=>{guide.hidden=true},text.includes('°')?1100:3000);
  }
  function buttonsState(){
    out.disabled=k<=1;plus.disabled=k>=3;
    pan.hidden=k<=1;orbit.hidden=scene.flat;
    if((k<=1&&mode==='pan')||(scene.flat&&mode==='orbit'))mode='';
    pan.setAttribute('aria-pressed',String(mode==='pan'));
    orbit.setAttribute('aria-pressed',String(mode==='orbit'));
    board.classList.toggle('panning',mode==='pan');
    board.classList.toggle('orbiting',mode==='orbit');
    const label=buttons[1][1]+' · '+Math.round(k*100)+'%';
    fit.title=label;fit.setAttribute('aria-label',label);
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(()=>{
      frame=0;buttonsState();scene.resize();
    });
  }
  function change(factor,center,dx=0,dy=0){
    const rect=board.getBoundingClientRect(),next=Math.max(1,Math.min(3,k*factor));
    const u=center?center.x-rect.left-rect.width/2:0,v=center?center.y-rect.top-rect.height/2:0;
    x=clamp(u+(x+dx-u)*next/k,rect.width*(next-1)/2);
    y=clamp(v+(y+dy-v)*next/k,rect.height*(next-1)/2);
    k=next;schedule();
  }
  const elevation=Math.atan2(33,Math.hypot(6.4,20));
  function turn(dx,dy){
    if(scene.flat)return;
    yaw+=dx;
    pitch=Math.max(6*rad,Math.min(Math.PI/2,elevation+pitch+dy))-elevation;
    feedback(((Math.round(yaw/rad)%360+360)%360)+'°　↕ '+Math.round((pitch+elevation)/rad)+'°');
    schedule();
  }
  function reset(){
    k=1;x=y=yaw=pitch=twist=0;mode=drag='';fingers.clear();
    clearTimeout(hide);guide.hidden=true;buttonsState();
  }
  out.onclick=()=>change(1/1.35);plus.onclick=()=>change(1.35);
  fit.onclick=()=>{reset();schedule()};
  pan.onclick=()=>{mode=mode==='pan'?'':'pan';guide.hidden=true;buttonsState()};
  orbit.onclick=()=>{
    mode=mode==='orbit'?'':'orbit';buttonsState();
    feedback(mode?t('左右旋轉，上下調整仰角。再按一次可鋪軌','Drag to orbit or tilt. Tap again to build.','左右で旋回、上下で角度調整。もう一度押して線路を敷く'):
      t('已結束旋轉','Orbit off','回転を終了'));
  };
  function middle(){
    const [a,b=a]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(b.y-a.y,b.x-a.x)};
  }
  const swallow=e=>{e.preventDefault();e.stopImmediatePropagation()};
  board.addEventListener('contextmenu',e=>{if(!scene.flat)e.preventDefault()});
  board.addEventListener('pointerdown',e=>{
    const right=e.button===2&&!scene.flat;
    if(e.button!==0&&!right)return;
    fingers.set(e.pointerId,e);
    board.setPointerCapture(e.pointerId);
    previous=middle();
    if(mode||right||fingers.size>1||drag){
      drag=fingers.size>1?'multi':right?'orbit':mode;
      twist=0;rotating=false;swallow(e);
      board.dispatchEvent(new Event('cancelrail'));
    }
  },true);
  board.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return;
    fingers.set(e.pointerId,e);
    if(!drag)return;
    swallow(e);
    const p=middle(),dx=p.x-previous.x,dy=p.y-previous.y;
    if(drag==='orbit'){
      turn(-dx*2*Math.PI/Math.max(320,board.clientWidth),dy*2.1/Math.max(230,board.clientHeight));
    }else if(fingers.size>1){
      // A small dead band distinguishes a twist from a two-finger pan.
      // Continue swallowing the other finger on release, so it can't lay rail.
      const angle=p.a-previous.a,delta=Math.atan2(Math.sin(angle),Math.cos(angle));
      twist+=delta;
      if(!scene.flat&&!rotating&&Math.abs(twist)>10*rad)rotating=true;
      if(rotating)turn(delta,0);
      change(p.r/previous.r,p,dx,dy);
    }else if(drag==='pan')change(1,p,dx,dy);
    previous=p;
  },true);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(event,e=>{
    if(!fingers.delete(e.pointerId))return;
    if(drag)swallow(e);
    if(fingers.size)previous=middle();else drag='';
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
    const delta={q:[-15,0],e:[15,0],w:[0,6],s:[0,-6]}[e.key.toLowerCase()];
    if(delta&&!scene.flat){e.preventDefault();turn(delta[0]*rad,delta[1]*rad)}
  });
  board.addEventListener('flatmap',reset);
  window.boardZoom={
    read(w,h){
      x=clamp(x,w*(k-1)/2);y=clamp(y,h*(k-1)/2);
      return {k,x,y,yaw,pitch};
    },
    reset
  };
  reset();
})();
