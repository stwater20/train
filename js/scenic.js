/* A scenic screening uses the same physics, weather, doors and stops as the tour. */
'use strict';
const scenic=(()=>{
  const stage=document.querySelector('.stage');
  const labels=[L('自動運鏡','Auto','自動'),L('前方','Ahead','前方'),L('左窗','Left','左窓'),L('右窗','Right','右窓')];
  if(THSR)labels.push(L('車外','Exterior','車外'));
  const angles=THSR?[0,4,1,2,3]:[0,1,2,3],players=new Map();
  let overlay,controls,music,mode=0,sleep,elapsed=0,player=null;
  let opening=false;
  const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(){
    if(!S.film)return;
    overlay.classList.remove('quiet');
    clearTimeout(sleep);
    if(S.paused)return;
    sleep=setTimeout(()=>{
      if(music.isEditing()||document.activeElement?.tagName==='SELECT')return;
      if(controls.matches(':focus-within')&&controls.querySelector(':focus-visible'))return;
      overlay.classList.add('quiet');
    },3400);
  }
  function pause(){
    S.paused=!S.paused;
    music.pause(S.paused);
    $('filmPause').textContent=S.paused?L('播放','Play','再生'):L('暫停','Pause','一時停止');
    show();
  }
  function angle(i){
    mode=i;
    $('filmAngle').textContent=labels[mode];
    elapsed=0;
    show();
  }
  function exit(){
    if(!S.film)return;
    $('tourExit').click();
    $('ovFilm')?.focus({preventScroll:true});
  }
  function init(){
    overlay=document.createElement('div');
    overlay.className='scenic';overlay.hidden=true;
    overlay.innerHTML=`<a class="film-mark" href="${LANG_PATH[LANG]}">SecTools.tw</a>
      <div class="film-ctrl"><button type="button" id="filmPause"></button>
      <button type="button" id="filmAngle" title="${L('切換鏡位','Change camera','カメラ切替')}"></button>
      <button type="button" id="filmRate">1×</button>
      <button type="button" id="filmExit">${L('離開','Exit','終了')}</button></div>
      <div class="film-info"><b>${ROUTE.name}</b><span id="filmTo"></span></div>`;
    stage.append(overlay);
    controls=overlay.querySelector('.film-ctrl');
    music=createScenicMusic(overlay,controls,show);
    $('filmPause').onclick=pause;
    $('filmRate').onclick=()=>{
      tourSpeed=tourSpeed===1?2:tourSpeed===2?4:1;
      $('filmRate').textContent=tourSpeed+'×';
    };
    $('filmExit').onclick=exit;
    $('filmAngle').onclick=()=>angle(angles[(angles.indexOf(mode)+1)%angles.length]);
    if(THSR){
      const select=document.createElement('select');
      select.id='filmStation';select.setAttribute('aria-label',L('從哪站觀賞','Start from station','開始駅'));
      STATIONS.slice(0,-1).forEach((st,i)=>select.add(new Option(stName(st),i)));
      controls.prepend(select);
      select.onchange=()=>{
        const i=+select.value,st=STATIONS[i];
        S=fresh();Object.assign(S,{film:true,excerpt:true,phase:'run',tour:true,next:i+1,t:st.dep,pos:st.pos});
        tourSeen={};beginService({mode:'tour'});driveStart();extrasStart();
        elapsed=0;music.pause(false);
        $('filmPause').textContent=L('暫停','Pause','一時停止');
        show();
      };
    }
    overlay.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')show()});
    overlay.addEventListener('pointerdown',show);
    overlay.addEventListener('focusin',show);
    overlay.addEventListener('focusout',()=>{if(S.film)show()});
    overlay.addEventListener('click',show);
    window.addEventListener('keydown',e=>{
      if(!S.film||e.ctrlKey||e.metaKey||e.altKey)return;
      e.stopImmediatePropagation();
      show();
      if(e.key==='Escape'&&music.dismiss()){e.preventDefault();return;}
      if(e.target.closest('input,textarea'))return;
      if(e.key==='Tab'||e.target.tagName==='SELECT'||(e.target.closest('button,a')&&['Enter',' '].includes(e.key)))return;
      e.preventDefault();
      if(e.repeat)return;
      if(e.key==='Escape')exit();
      if(e.key===' '||e.key.toLowerCase()==='p')pause();
      if(e.key==='ArrowLeft')angle(2);
      if(e.key==='ArrowRight')angle(3);
      if(e.key==='ArrowUp')angle(1);
      if(THSR&&e.key==='ArrowDown')angle(4);
      if(e.key.toLowerCase()==='a')angle(0);
    },true);
  }
  function begin(){
    if(!overlay)init();
    S.film=true;
    opening=true;
    document.body.classList.add('screening');
    overlay.hidden=false;
    $('filmRate').textContent='1×';
    $('filmPause').textContent=L('暫停','Pause','一時停止');
    if(THSR){
      $('filmStation').value='0';
      overlay.querySelector('.film-info b').textContent=ROUTE.name+' · '+TRAIN.name;
      player=players.get(TRAIN.key);
    }
    for(const child of document.querySelector('.app').children)if(child!==stage&&!child.inert){child.inert=true;child.dataset.filmInert='';}
    angle(quiet()?1:0);
    resize();
  }
  function end(){
    if(!overlay||overlay.hidden)return;
    music.end();
    overlay.hidden=true;clearTimeout(sleep);
    document.body.classList.remove('screening');
    document.querySelectorAll('.app > [data-film-inert]').forEach(x=>{x.inert=false;delete x.dataset.filmInert;});
    S.film=false;S.paused=false;
    R3.cam.zoom=1;
    if(player)player.forEach(g=>g.visible=false);
    if(THSR)for(const board of R3.stopBoards)for(const child of board.parent.children)child.visible=true;
    R3x.yaw=R3x.yawT=0;
    resize();
  }
  function view(dt){
    if(!S.film)return;
    const camera=R3.cam;
    // Start the idle timer once a slow device has drawn the first frame.
    if(opening){opening=false;requestAnimationFrame(show);}
    if(!S.paused)elapsed+=Math.min(dt||0,.1);
    const period=elapsed%58;
    const atStation=S.doors||S.v<4||STATIONS[S.next]?.pos-S.pos<130;
    const underground=THSR?R3x.highSpeed.inside(S.pos):HANEDA?airportTunnel(S.pos):AP?S.pos>4500:ROUTE.metro&&metroExposure(S.pos);
    const flying=THSR&&!mode&&!quiet()&&period>37&&period<49&&!atStation&&!underground&&
      !R3x.highSpeed.inside(S.pos+470)&&!R3x.highSpeed.inside(S.pos-500)&&!STATIONS.some(s=>Math.abs(S.pos-s.pos)<580);
    const close=THSR&&(mode===4||!mode&&isN700ST()&&!quiet()&&elapsed<11);
    const zoom=close?1+clamp((1.34-camera.aspect)*.39,0,.29):1;
    if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
    // The back of a driving marker can sit directly between lens and nose.
    if(THSR)R3.stopBoards.forEach((board,i)=>{
      const show=!close||Math.abs(STATIONS[i].pos-S.pos)>24;
      for(const child of board.parent.children)child.visible=show;
    });
    if(flying||close){
      if(!player){player=R3.makeTrain(TRAIN.key);players.set(TRAIN.key,player);}
      // On open viaducts frame the orange and black stripes from across
      // the tracks. Cut back inside the near catenary before a train passes.
      const across=close&&!quiet()&&!underground&&!R3x.highSpeed.inside(S.pos+160)&&
        !R3x.highSpeed.inside(S.pos-160)&&!STATIONS.some(st=>Math.abs(st.pos-S.pos)<480)&&
        !R3.streams.some(t=>t.front>S.pos-440&&t.front<S.pos+190);
      let lateral=-(36+(period-37)*1.3),advance=60,behind=42,height=21,aim=3;
      if(across){
        lateral=6.82;advance=6.7;behind=7.2;height=3.7;aim=2.25;
      }else if(close){
        const platform=quiet()?0:1-smooth(6,22,Math.min(...STATIONS.map(st=>Math.abs(st.pos-S.pos))));
        lateral=-2.8-platform*2.15;advance=5.3;behind=6.1;height=3.27;aim=2.36;
      }
      const center={...fr(S.pos+advance)},target=fr(S.pos-behind);
      camera.position.set(center.x+center.rx*lateral,center.y+height,center.z+center.rz*lateral);
      camera.lookAt(target.x,target.y+aim,target.z);
      player.forEach((g,i)=>{
        const s=S.pos-(g.userData.center??(i+.5)*R3.LIVERY.len);
        g.visible=true;place(g,s,0,0);
        g.rotation.order='YXZ';
        g.rotation.x=Math.atan2(visElev(s+10)-visElev(s-10),20);
      });
      R3.glare.visible=false;
    }else if(player&&player[0].visible)player.forEach(g=>g.visible=false);
    const target=mode===2?-1:mode===3?1:mode||quiet()||atStation||underground?0:
      period<11?0:period<20?-1:period<26?0:period<35?1:0;
    if(!S.paused){
      const next=target*(mode?1.31:1.05);
      R3x.yawT+= (next-(R3x.yawT||0))*(quiet()?1:1-Math.exp(-dt*1.35));
      if(quiet())R3x.yaw=R3x.yawT;
    }
    const st=STATIONS[S.next];
    if(!st)return;
    const text=stName(STATIONS[S.next-1])+'　—　'+stName(st);
    if($('filmTo').textContent!==text){
      $('filmTo').textContent=text;
      if(THSR)$('filmStation').value=String(S.next-1);
    }
  }
  return {begin,end,view,pause};
})();
