// Both touch and keyboard feed the same prediction loop. No packets while idle.
export function walkControls(pad,motion,active,redraw){
  const keys=new Set();
  let x=0,y=0,pointer=null,last=0,frame=0,lookUntil=0;
  function next(){
    if(!frame&&active())frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!active())return;
    const dt=last?Math.max(.001,Math.min(.08,(now-last)/1000)):1/60;
    last=now;
    const down=(...names)=>Number(names.some(name=>keys.has(name)));
    const input={
      forward:Math.max(-1,Math.min(1,y+down('w','arrowup')-down('s','arrowdown'))),
      right:Math.max(-1,Math.min(1,x+down('d')-down('a'))),
      turn:down('arrowleft','q')-down('arrowright'),
      run:keys.has('shift')||Math.hypot(x,y)>.94
    };
    motion.advance(input,dt,now);
    redraw();
    if(keys.size||pointer!==null||now<lookUntil)next();
    else {motion.flush();last=0;}
  }
  function key(k,pressed){
    if(!['w','a','s','d','q','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return false;
    if(pressed&&active()){keys.add(k);next();return true;}
    keys.delete(k);
    return false;
  }
  function rotate(dx){
    if(!active()||!dx)return;
    lookUntil=performance.now()+100;
    motion.rotate(dx);
    next();
  }
  const thumb=pad.querySelector('i');
  function slide(e){
    if(e.pointerId!==pointer)return;
    const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
    const scale=Math.max(r.width*.34,Math.hypot(dx,dy));
    x=dx/scale;y=-dy/scale;
    if(Math.abs(x)<.09)x=0;
    if(Math.abs(y)<.09)y=0;
    thumb.style.transform='translate('+x*r.width*.32+'px,'+(-y*r.height*.32)+'px)';
    next();
  }
  function release(){
    pointer=null;x=y=0;thumb.style.transform='';
  }
  function stop(){
    keys.clear();release();last=lookUntil=0;
    if(frame){cancelAnimationFrame(frame);frame=0;}
    motion.flush();
  }
  pad.addEventListener('pointerdown',e=>{
    if(pointer!==null||!active())return;
    e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);slide(e);
  });
  pad.addEventListener('pointermove',slide);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    pad.addEventListener(type,e=>{if(e.pointerId===pointer)release();});
  window.addEventListener('keyup',e=>key(e.key.toLowerCase(),false));
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  return {stop,key,rotate};
}
