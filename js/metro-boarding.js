/* A stop in the running simulation. Keep the current seat and train state
   intact, including the remaining door-open time and the station score. */
'use strict';
window.metroBoarding=(()=>{
  const canvas=document.getElementById('view');
  const bar=document.createElement('div'),button=document.createElement('button'),hint=document.createElement('span');
  bar.id='metroBoarding';bar.hidden=true;
  button.type='button';button.id='bBoard';button.setAttribute('aria-keyshortcuts','B');
  bar.append(hint,button);canvas.after(bar);
  let drag,station,side,yaw,pitch,stock,label;
  const available=()=>S.phase==='run'&&!S.film&&!S.express&&!S.replay&&!S.coachHold&&
    S.doors&&S.v<=.01&&S.t-S.boarded[S.next]>=.85&&S.dwell>.85;

  function controls(out){
    document.body.classList.toggle('on-platform',out);
    if(out){
      label=canvas.getAttribute('aria-label');
      canvas.setAttribute('aria-label',L('月台上，拖曳或用方向鍵環視','On the platform. Drag or use arrows to look around','ホーム上。ドラッグまたは矢印キーで見回す'));
    }else if(label){
      canvas.setAttribute('aria-label',label);
      label=null;
    }
    hint.hidden=!out;
    hint.textContent=L('拖曳環視 · 列車等候中','Drag to look · Train waiting','ドラッグで見回す・停車中');
    button.textContent=out?L('上車','Get on','乗る'):L('下車','Get off','降りる');
    button.title=button.textContent+' (B)';
    for(const el of document.querySelectorAll('.controls,#bRide,#seatBar,.tourbar [data-yaw]'))el.inert=out;
  }
  function reset(){
    if(!bar.hidden)bar.hidden=true;
    if(!station)return;
    if(stock)for(const g of stock)g.visible=false;
    if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
    station=drag=stock=null;
    S.onPlatform=false;
    controls(false);
  }
  function toggle(){
    if(S.paused||!available())return;
    if(S.onPlatform){reset();return;}
    station=STATIONS[S.next];
    side=platformRight(station)?1:-1;
    yaw=-side*1.27;pitch=-.13;
    S.onPlatform=true;
    controls(true);
  }
  button.onclick=toggle;
  canvas.addEventListener('pointerdown',e=>{
    if(!station||S.paused||!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id||S.paused)return;
    yaw=drag.yaw+(drag.x-e.clientX)*3.25/canvas.clientWidth;
    pitch=clamp(drag.pitch+(e.clientY-drag.y)*2/canvas.clientHeight,-1.25,1.16);
  });
  canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null;});
  window.addEventListener('keydown',e=>{
    if(bar.hidden||S.paused||e.ctrlKey||e.altKey||e.metaKey||document.getElementById('photoModal'))return;
    const k=e.key.toLowerCase();
    if(k==='b'||(e.target===button&&(k===' '||k==='enter'))){
      if(!e.repeat)toggle();
    }else if(!station)return;
    else if(k==='a'||k==='arrowleft')yaw-=.14;
    else if(k==='d'||k==='arrowright')yaw+=.14;
    else if(k==='arrowup'||k==='arrowdown')pitch=clamp(pitch+(k==='arrowup'?.1:-.1),-1.25,1.16);
    else if(!['w','s','v','f','e','n',' ','enter','h','c','j','l'].includes(k))return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);

  function frame(){
    if(!available()||station&&(station!==STATIONS[S.next]||!S.onPlatform)){reset();return;}
    if(bar.hidden&&!S.paused&&!station)controls(false);
    if(bar.hidden!==S.paused)bar.hidden=S.paused;
    if(!station)return;
    const {cam,carriage,sky,stars}=R3;
    R3.cabUI.group.visible=false;
    // The leading saloon has real sliding leaves. Align the visual model
    // with the platform gates without modifying the scored stopping error.
    const center=station.pos-14;
    place(carriage.group,center,0,PT);
    if(!stock){
      stock=R3.platformTrain??=R3.makeTrain(TRAIN.key);
      const len=R3.LIVERY.len;
      stock.forEach((g,i)=>{
        g.visible=i>0;
        if(i)place(g,center-9.65-(i-.5)*len,0,0);
      });
    }
    const door=center-carriage.layout.doorZ;
    const f=fr(door-.66),x=side*4.55;
    cam.position.set(f.x+x*f.rx,f.y+PT+1.61,f.z+x*f.rz);
    cam.rotation.set(pitch,-f.th-yaw,0,'YXZ');
    const fov=clamp(2*Math.atan(1.15/cam.aspect)*180/Math.PI,64,89);
    if(cam.near!==.06||cam.fov!==fov){cam.near=.06;cam.fov=fov;cam.updateProjectionMatrix();}
    sky.position.copy(cam.position);stars.position.copy(cam.position);
  }
  return {frame,reset};
})();
