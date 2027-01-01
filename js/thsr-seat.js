// Passenger controls stay with this run, even when switching to the cab.
// Only the approach to the vestibule pauses the train. Seat controls do not.
export function mountAmenities(){
  const root=document.createElement('div');
  root.id='hsrAmenities';
  root.setAttribute('role','group');
  root.setAttribute('aria-label',L('車內服務','On board','車内サービス'));
  const path={
    tray:'M3 12h18v3H3zM6 15v5m12-5v5M7 12l2-7h6l2 7',
    lamp:'M5 13l3-9h8l3 9zM12 13v7m-4 0h8m1-7v3',
    shade:'M4 3h16v18H4zM5 7h14m-14 4h14M12 11v3',
    drink:'M7 6h10l1 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8zM7 3h10M6 10h12M6 17h12',
    close:'M6 6l12 12M18 6 6 18',
    aisle:'M4 21V4h16v17M9 21V9h6v12M3 21h18M8 6h8'
  };
  const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path[k]}"/></svg>`;
  const labels={
    tray:L('小桌板','Tray','テーブル'),
    shade:L('遮陽簾','Shade','日よけ'),
    lamp:L('閱讀燈','Light','読書灯'),
    drink:L('喝一口','Sip','飲む')
  };
  const enter=L('車廂探索','Explore car','車内探索');
  root.innerHTML=`<div class="hsr-seat-home">
    <button id="hsrExplore" type="button" aria-haspopup="dialog">${svg('aisle')}<span>${enter}</span></button>
    <button id="hsrSeat" type="button" aria-expanded="false" aria-controls="hsrSeatTools">${liIcon('seat')}${L('座位設備','At seat','座席設備')}</button>
  </div>
  <div id="hsrSeatTools" hidden>
    ${Object.entries(labels).map(([key,label])=>`<button type="button" data-facility="${key}"${key==='drink'?' hidden':' aria-pressed="false"'}>${svg(key)}<span>${label}</span></button>`).join('')}
    <button type="button" data-facility="close" aria-label="${L('收合座位設備','Close seat controls','座席設備を閉じる')}">${svg('close')}</button>
  </div>`;
  $('seatBar').after(root);
  const launch=$('hsrSeat'),home=root.firstElementChild,tools=$('hsrSeatTools'),explore=$('hsrExplore');
  const button=k=>tools.querySelector('[data-facility="'+k+'"]');
  let ride,model,state;
  const panel=(open,focus=true)=>{
    home.hidden=open;
    tools.hidden=!open;
    launch.setAttribute('aria-expanded',open);
    if(focus)(open?button('tray'):launch).focus({preventScroll:true});
  };
  function apply(){
    model?.set(state);
    for(const key of ['tray','shade','lamp'])button(key).setAttribute('aria-pressed',state[key]);
    button('drink').hidden=state.drink==null;
  }
  function bind(layout){
    if(ride===S&&model===layout.cabinControls)return;
    ride=S;model=layout.cabinControls;
    state={tray:false,shade:false,lamp:false,drink:null};
    launch.hidden=!model;
    panel(false,false);
    apply();
  }
  function present(key){
    if(S.seat!==3)selectSeat(3);
    const windowView=key==='shade';
    S.look=windowView?S.benchSide*R3.carriage.layout.seated.yaw:0;
    S.sitTilt=windowView?-.06:-.53;
    if(tourCapEl)tourCapEl.hidden=true;
  }
  launch.onclick=()=>{
    if(S.paused||!model)return;
    panel(true);
    present('tray');
  };
  root.onkeydown=e=>{
    if(e.key==='Escape'&&!tools.hidden){e.stopPropagation();e.preventDefault();panel(false);}
  };
  let sips=0;
  tools.onclick=e=>{
    const key=e.target.closest('[data-facility]')?.dataset.facility;
    if(!key||S.paused||!model)return;
    if(key==='close'){panel(false);return;}
    present(key);
    if(key==='drink'){
      state.tray=true;
      model.sip?.();
      if(AU.ready&&sfxOn)puff(.17,.026);
      const empty=++sips===3;
      toast(empty?L('喝完了，空罐已收好','Drink finished. Can put away.','飲み終わった缶を片付けました。'):L('還剩 ','Remaining ','残り ')+(3-sips)+'/3');
      if(empty){
        state.drink=null;
        button('tray').focus({preventScroll:true});
      }
    }else{
      state[key]=!state[key];
      if(AU.ready&&sfxOn)clack(key==='tray'?.085:.04,false);
    }
    apply();
  };
  // Use the real camera and only the selected desk. Tap is distinct from
  // dragging to look around the coach. Do no raycasting in the frame loop.
  let ray,point;
  function pick(e){
    if(!model?.targets||S.seat!==3||S.paused||S.film||S.express||!S.passenger)return;
    ray??=new THREE.Raycaster();point??=new THREE.Vector2();
    const {tray,trayIndex,shade,drink}=model.targets();
    const rect=$('view').getBoundingClientRect();
    point.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(point,R3.cam);
    const touched=o=>o?.visible&&ray.intersectObject(o,true).length>0;
    const key=state.drink!=null&&touched(drink)?'drink':
      touched(shade)?'shade':
      tray&&ray.intersectObject(tray,false).some(hit=>hit.instanceId===trayIndex)?'tray':null;
    if(key){panel(true,false);button(key).click();}
  }
  explore.onclick=async()=>{
    if(!S.passenger||S.film||S.paused||S.deckOpen)return;
    const current=S;
    explore.disabled=true;
    explore.lastElementChild.textContent=L('開門中…','Opening…','開扉中…');
    try{
      const {exploreCoach}=await import('./thsr-deck.js?v=2027010102');
      if(S===current&&S.phase==='run'&&S.passenger&&!S.paused&&!S.film){
        exploreCoach(current,()=>{
          tutStop();
          if(current.tour)tourStop();
          S=fresh();
          renderLever();
          setPlaying(false);
          showOverlay('title');
        },id=>{
          if(!model)return;
          state.drink=id;sips=0;state.tray=true;
          panel(true);present('tray');apply();
        });
      }
    }catch(err){
      console.warn('Coach unavailable',err);
      toast(L('無法開啟車廂，請再點一次','Tap again to open the car','もう一度お試しください'));
    }finally{
      explore.disabled=false;
      explore.lastElementChild.textContent=enter;
    }
  };
  return {bind,pick,collapse:()=>panel(false,false)};
}
