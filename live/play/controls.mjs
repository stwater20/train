// Both touch and keyboard feed the same prediction loop. No packets while idle.
export function walkControls(pad,motion,active,redraw){
  const keys=new Set();
  let route=[],blocked=0,walking=false;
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
    const p=motion.self,point=route[0];
    if(point){
      const dx=point.x-p.x,dz=point.z-p.z,dist=Math.hypot(dx,dz);
      const angle=(dist>.18?Math.atan2(-dx,-dz):point.yaw??p.yaw)-p.yaw;
      const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
      // A packet represents one direction for its entire duration. Flush at
      // transitions so turning in place cannot erase the last few steps.
      const move=dist>.18&&Math.abs(turn)<.55;
      if(move!==walking)motion.flush(now);
      walking=move;
      if(turn)motion.rotate(Math.sign(turn)*Math.min(dt*3.1,Math.abs(turn)));
      if(dist<=.18){
        if(Math.abs(turn)<.06){
          if(point.pause>0)point.pause-=dt;
          else {route.shift();blocked=0;}
        }
      }else if(move){
        // Stay on the centre line even while the camera finishes its turn.
        const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
        // Floating-point projection can exceed 1 by an ulp on a straight
        // segment. Match the same strict limits as keyboard and touch input.
        input.forward=Math.max(-1,Math.min(1,(-dx*sin-dz*cos)/dist));
        input.right=Math.max(-1,Math.min(1,(dx*cos-dz*sin)/dist));
        input.run=!point.stroll;
        if(point.stroll){input.forward*=.74;input.right*=.74;}
        const d=Math.round(dist*20);
        blocked=point.last===d?blocked+dt:0;
        point.last=d;
        if(blocked>1.5)route=[];
      }
    }
    motion.advance(input,dt,now);
    redraw();
    if(route.length||keys.size||pointer!==null||now<lookUntil)next();
    else {motion.flush();last=0;}
  }
  function key(k,pressed){
    if(!['w','a','s','d','q','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return false;
    if(pressed&&active()){route=[];keys.add(k);next();return true;}
    keys.delete(k);
    return false;
  }
  function rotate(dx){
    if(!active()||!dx&&!route.length)return;
    route=[];lookUntil=performance.now()+100;
    if(dx)motion.rotate(dx);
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
    route=[];walking=false;keys.clear();release();last=lookUntil=0;
    if(frame){cancelAnimationFrame(frame);frame=0;}
    motion.flush();
  }
  pad.addEventListener('pointerdown',e=>{
    if(pointer!==null||!active())return;
    e.preventDefault();route=[];pointer=e.pointerId;pad.setPointerCapture(pointer);slide(e);
  });
  pad.addEventListener('pointermove',slide);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    pad.addEventListener(type,e=>{if(e.pointerId===pointer)release();});
  window.addEventListener('keyup',e=>key(e.key.toLowerCase(),false));
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  return {stop,key,rotate,get guiding(){return !!route.length;},
    follow(points){stop();blocked=0;route=points;next();}};
}
