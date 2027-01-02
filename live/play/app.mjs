import { preferences } from './preferences.mjs?v=2027010407';
import { createTour } from './tour.mjs?v=2027010303';
import { mission } from './mission.mjs?v=2027010105';
import { boarding,gameName } from './lobby.mjs?v=2027010112';
import { createNetwork } from './network.mjs';
import { makeMap } from './map.mjs?v=2026123001';
import { positionAt } from './line.mjs';
import { emptyCabin, changeCabin, toggles, lifetime, toyPose } from './interactions.mjs';
import { cabinEffects } from './effects.mjs?v=2027010208';
import { cabinLayout, spawnAt, spawnStation, carNumber, seatNumber } from './walk.mjs';
import { createMotion } from './motion.mjs?v=2027010112';
import { walkControls } from './controls.mjs?v=2027010112';

const $ = id => document.getElementById(id);
const all = sel => [...document.querySelectorAll(sel)];
$('theme').onclick = () => {
  const root=document.documentElement;
  const theme=root.dataset.theme==='light'?'dark':'light';
  root.dataset.theme=theme;
  document.querySelector('meta[name=theme-color]').content=theme==='light'?'#f2efe8':'#0c1016';
  try { localStorage.setItem('theme',theme); } catch {}
  window.dispatchEvent(new Event('rail-theme'));
};
const preview = window.railPreview;
const asset = path => preview?.assets[path] || path;
const systems = {
  tra: {label:'台鐵', art:'hualien', from:'6070', to:'6050'},
  thsr: {label:'高鐵', art:'thsr', from:'1030', to:'1070'},
  trtc: {label:'台北捷運', art:'tamsui', from:'BL06', to:'BL12'}
};
const metro = {R:'淡水信義線',BL:'板南線',G:'松山新店線',BR:'文湖線',O:'中和新蘆線'};
const line = id => id.match(/^[A-Z]+/)?.[0];
const compatible = (sys,a,b) => sys!=='trtc'||line(a)===line(b);
const km = distance => (distance/1000).toFixed(1)+' km';
const text = (id,value) => {if($(id).textContent!==String(value))$(id).textContent=value;};
const button = (label,action,cls='')=>{
  const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=action;
  return b;
};
let timer;
function notice(message){
  clearTimeout(timer);
  text('notice',message);$('notice').hidden=false;
  timer=setTimeout(()=>$('notice').hidden=true,2800);
}

async function loadNetwork(){
  if(preview?.net)return preview.net;
  // Abort the body read too. A connection can stall after the HTTP headers.
  for(const retry of [false,true]){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),retry?9000:5000);
    try{
      const response=await fetch('/live/net.json'+(retry?'?retry=1':''),{
        cache:retry?'reload':'no-cache',signal:controller.signal
      });
      if(!response.ok)throw Error('Missing rail network');
      const net=await response.json();
      if(!Object.keys(systems).every(key=>net?.sys?.[key]?.V?.length&&net.sys[key].E?.length&&net.st?.[key]))
        throw Error('Incomplete rail network');
      return net;
    }catch(error){
      if(retry)throw error;
      text('bootStatus','路網資料載入中斷，正在重試…');
    }finally{clearTimeout(timeout);}
  }
}

async function start(net){
  const graph=createNetwork(net);
  const stations=Object.fromEntries(Object.keys(systems).map(sys=>[sys,graph.stations(sys)]));
  // Import only public route information. Seats, crews and the decision to
  // board remain entirely under the normal multiplayer flow.
  function readMapTrip(){
    const q=new URLSearchParams(location.search);
    if(preview||window.railLAN||!['src','from','to','run'].every(k=>q.getAll(k).length===1))return null;
    const sys=q.get('src'),from=q.get('from'),to=q.get('to'),run=q.get('run');
    if(!Object.hasOwn(systems,sys)||!compatible(sys,from,to)||!graph.route(sys,from,to))return null;
    if(sys==='trtc'?line(from)!==run||!Object.hasOwn(metro,run):!/^\d{1,6}$/.test(run))return null;
    return {sys,from,to,run};
  }
  const mapTrip=readMapTrip();
  let home=!mapTrip&&!/^#join=[\w-]{36}$/.test(location.hash),station=null,selected='6070',exitTo='';
  const outside=()=>home||!!station;
  const exploring=()=>outside()||!!mine?.explore;
  if(location.hash==='#station=6050')selected='6050';
  const matchesMap=t=>!!mapTrip&&t.sys===mapTrip.sys&&t.from===mapTrip.from&&t.to===mapTrip.to;
  const st=(sys,id)=>net.st[sys][id][0];
  const title=t=>st(t.sys,t.from)+' → '+st(t.sys,t.to);
  const label=t=>t.sys==='trtc'?metro[line(t.from)]:systems[t.sys].label;
  let plan,me=null,trains=[],mine=null,send=null,picking=null;
  let ready=false,wantLeave=false,farewell='';
  let holding=0; // Until when a lost connection can still return to this seat.
  const relief=new Image();
  const map=makeMap($('atlas'),net,graph,relief,onPick,()=>setFollowing(false));
  relief.src=asset('/live/relief.webp');

  // Before departure the view is a stationary preview. Only a server-issued
  // train can appear in the fleet or be boarded by another player.
  let eye,parked,seat='cab',broken=false,hintTimer;
  const views=all('[data-view]');
  let cabin=emptyCabin(),toy='ball',clockOffset=0,hornUntil=0;
  const motion=createMotion(act);
  const system=()=>outside()?'tra':mine?.sys||plan.sys;
  const pocket=matchMedia('(max-width:760px), (max-height:540px), (pointer:coarse) and (max-width:1024px)');
  const walking=()=>!holding&&$('lobby').hidden&&!$('eye').hidden&&!tour.active&&!tour.observing&&((seat==='walk'&&motion.self?.mode==='walk')||(station&&seat==='station'&&!tour.resting))&&!$('picker').open&&!$('brief').open&&$('toolbox').hidden&&$('sheetShade').hidden;
  const controls=walkControls($('stick'),motion,walking,()=>{sound.step(motion.self);if(station||mine?.explore)syncSeat();else{job.update();eye?.wake();}});
  let rallyTimer;
  function score(){
    clearTimeout(rallyTimer);
    const relay=cabin.relay;
    const remaining=(cabin.items.find(v=>v.id===relay?.id)?.born??-Infinity)+lifetime-performance.now()-clockOffset;
    const show=remaining>0&&seat==='walk'&&!$('eye').hidden;
    $('rally').hidden=!show;
    if(!show)return;
    text('rally',(relay.count>=5?'🏆 ':'⚽ ')+'接力 '+relay.count+' / 5　踢回去');
    rallyTimer=setTimeout(()=>$('rally').hidden=true,remaining+1);
  }
  function kick(){
    const p=motion.self,now=performance.now()+clockOffset;
    const candidates=cabin.items.map(item=>{
      const pos=toyPose(item,now,system());
      return {item,d:Math.hypot(p.x-cabinLayout(system()).aisleX-pos.x,p.z-pos.z)};
    }).filter(v=>now-v.item.born<lifetime&&v.d<=4.4).sort((a,b)=>a.d-b.d);
    const best=candidates.find(v=>v.item.id===cabin.relay?.id)||candidates[0];
    if(best)interact('kick',0,best.item.id);
    else notice('走近道具再踢，或按 F 先丟一顆球');
  }
  $('rally').onclick=kick;
  function moveTo(mode,id){
    if(mine?.mode&&mode!=='walk')return;
    controls.stop();
    if(motion.self.carry&&mode!=='walk'){notice('先把手上的東西放下');return;}
    if(motion.self.mode===mode){showView(mode);return;}
    motion.change(mode,id);
    if(!mine)showView(motion.self.mode);
  }
  function sit(side){
    if(seat!=='walk')return moveTo('walk');
    const chair=motion.nearby(side);
    if(!chair){notice('附近沒有空位，往下一排走走看');return;}
    moveTo('sit',chair.id);
  }
  function gesture(gesture){
    if(!walking())return;
    if(mine||station)act({type:'gesture',gesture});
    else {motion.emote(motion.self.id,gesture,performance.now());eye?.wake();}
  }
  $('jump').onclick=()=>gesture('jump');
  $('dance').onclick=()=>gesture('dance');
  $('turn').onclick=()=>controls.rotate(Math.PI);
  const sound=cabinEffects($('fxSwitch'),asset);
  const prefs=preferences({view:()=>eye,sound,stop:controls.stop});
  const soundButton=$('partySound');
  soundButton.hidden=$('fxSwitch').hidden;
  soundButton.onclick=()=>$('fxSwitch').click();
  $('fxSwitch').addEventListener('click',()=>{
    soundButton.textContent=$('fxSwitch').textContent;
    soundButton.setAttribute('aria-pressed',$('fxSwitch').getAttribute('aria-pressed'));
  });
  const owner=()=>!!mine&&mine.driver===me?.id;
  // A train whose whole crew lost its connection may end at any moment.
  const joinable=t=>!t.arrived&&!t.closed&&!(t.away&&t.riders.every(p=>p.away));
  const job=mission({motion,train:()=>mine||station||home,owner,send:act,notice,sound,redraw:syncSeat,walk:()=>moveTo('walk'),
    pitch:()=>eye?.pitch||0,stop:()=>controls.stop(),turn:controls.rotate});
  const entry=boarding({title,label,stop:controls.stop,canJoin:joinable,retry:()=>loadEye(true),
    act:msg=>act(msg.type==='drive'?{...msg,sys:plan.sys,from:plan.from,to:plan.to}:msg),
    practice:settings=>{showView('walk');if(settings&&pocket.matches)sheet(true);},
    onVisibility:()=>{if(motion.self)syncSeat();}});
  function goHome(to){
    if(station){exitTo=to;act({type:'leave'});return;}
    $('notice').hidden=true;home=to==='home';
    sheet(false);
    resetCabin();
    if(!home){motion.change('walk');job.demo(parked);}
    showView(home?'station':'walk');
    lobbyState(!home);
  }
  const tour=createTour({controls,motion,prefs,sound,send:act,notice,view:()=>eye,refresh:syncSeat,
    party:()=>goHome('party'),home:()=>goHome('home'),
    choose:id=>{selected=id;syncSeat();},
    enter:id=>{
      if(broken)return loadEye(true);
      act({type:'dress',...tour.journal.appearance()});
      act({type:'visit',station:id});
    }});
  // Invite keys live in the fragment, never in the URL of a static page request.
  const roomsAvailable=!preview&&!window.railLAN;
  let room=roomsAvailable&&home&&location.hash.match(/^#model-room=([0-9a-f]{32})$/)?.[1]||'';
  const directModel=home&&(!!room||/^#model(?:=|$)/.test(location.hash)||location.hash==='#diorama');
  let table,openingTable=false,autoTable=false;
  // Opening a shared model link shouldn't take over an active station or cab.
  const seatFor=model=>room?'rail-play-room-seat/'+room:model?'rail-play-model-seat':'rail-play-seat';
  let seatSlot=seatFor(directModel);
  function saveSeat(model){
    const slot=seatFor(model);
    try{
      if(slot!==seatSlot&&sessionStorage.getItem(seatSlot)===seatKey)sessionStorage.removeItem(seatSlot);
      if(seatKey)sessionStorage.setItem(slot,seatKey);
    }catch{}
    seatSlot=slot;
  }
  function switchWorld(next,model){
    if(!roomsAvailable||next===room)return;
    // Ignore late frames from the old table, including its leave acknowledgement.
    const previous=socket;
    socket=null;
    previous?.close();
    ready=false;send=me=null;holding=attempt=0;autoTable=false;
    room=next;seatKey='';seatSlot=seatFor(model);
    try{seatKey=sessionStorage.getItem(seatSlot)||'';}catch{}
    history.replaceState(history.state,'',location.pathname+location.search+
      (room?'#model-room='+room:model?'#model':'#roam'));
    connect();
  }
  async function openTable(){
    if(openingTable||table?.active||!home)return;
    openingTable=true;
    controls.stop();
    try{
      if(!table){
        const {modelTable}=await import('./model-table.mjs?v=2027010503');
        table=modelTable({sound,openAudio:prefs.openAudio,asset,send:act,roomsAvailable,getRoom:()=>room,
          changeRoom:key=>switchWorld(key,true),reconnect(){
          if(socket)lost(socket);
          connect();
        },redraw(){
          if(!table.active&&room)switchWorld('',false);
          else saveSeat(table.active);
          syncSeat();
          if(!table.active&&!eye&&!broken)loadEye();
        },park:()=>eye?.park()});
      }
      if(home)table.open(ready?me?.id:null);
    }catch(error){
      console.error('Model table unavailable',error);
      if(directModel&&!$('preparing').hidden)throw error;
      if(!table&&!eye&&!broken)loadEye();
      notice('暫時無法開啟模型桌，請重試');
    }finally{openingTable=false;}
  }
  $('modelEntry').onclick=openTable;
  $('toTour').onclick=()=>goHome('home');
  function lobbyState(force=false){
    if(plan)entry.update({mine,trains,me,plan,exploring:outside(),connected:ready&&!!eye,failed:broken,onlineText:$('online').textContent,force});
  }
  $('backLobby').onclick=()=>{sheet(false);lobbyState(true);};
  $('shareTrip').addEventListener('copied',()=>notice('已複製邀請連結，貼給朋友就能上車！'));
  $('partyMenu').onclick=()=>pocket.matches?sheet(true):$('ticket').click();
  function sheet(open){
    if(open)eye?.cancelLook();
    controls.stop();tools(false);
    document.body.classList.toggle('sheet',open);
    $('sheetShade').hidden=!open;
    $('routeToggle').setAttribute('aria-expanded',String(open));
    $('map').inert=open;
    if(open){$('panel').scrollTop=0;$('closeSheet').focus({preventScroll:true});}
  }
  const onlineCount=t=>Number(!t.away)+t.riders.filter(r=>!r.away).length;
  function dock(){
    const t=mine||plan;
    if(!t)return;
    const available=trains.filter(joinable).length;
    text('dockTrip',title(t));
    text('dockInfo',mine?(mine.arrived?'已抵達':Math.round(t.speed)+' km/h · 剩 '+km(t.path.length-t.pos))+' · '+(t.explore?onlineCount(t):1+t.riders.length)+' 人':
      label(plan)+' · 選站'+(ready?' · '+$('online').textContent:' · 連線中'));
    $('quickPlay').disabled=!mine&&!ready&&!broken;
    text('quickPlay',broken?'重試 3D':mine?(t.arrived?(owner()&&t.shift?'開回程':'下車'):pilot(t)?'行車控制':'同車玩家'):!ready?'選擇班次':available?available+' 班可上車':'發車接單');
    $('routeToggle').title=mine?'列車資訊與下車':'選擇路線與玩家列車';
    if(mine?.explore&&!broken){
      text('quickPlay',t.arrived?'下車逛逛':t.docked?(owner()?'發車':'等車主發車'):pilot(t)?'行車控制':'同車玩家');
      if(t.docked)text('dockInfo','月台候車 · '+onlineCount(t)+' 人同車');
    }
    $('sitHere').hidden=!(pocket.matches||mine?.explore)||seat!=='walk'||$('eye').hidden;
    if(t.mode){
      text('dockTrip',gameName(t));
      text('dockInfo',title(t)+' · '+(1+t.riders.length)+' 人');
      if(!broken)text('quickPlay',t.arrived?'看成績':t.closed?'同車玩家':'邀朋友');
    }
  }
  $('routeToggle').onclick=()=>sheet(true);
  $('quickPlay').onclick=()=>{
    if(broken)return $('retryView').click();
    if(mine?.explore&&mine.docked)return owner()?act({type:'depart'}):sheet(true);
    if(mine?.mode){
      if(mine.arrived)return $('ticket').click();
      return mine.closed?sheet(true):$('shareTrip').click();
    }
    if(mine?.arrived)return owner()&&mine.shift?act({type:'return'}):$('leave').click();
    if(mine||!ready||trains.some(joinable))return sheet(true);
    $('drive').click();
  };
  $('sheetShade').onclick=$('closeSheet').onclick=()=>sheet(false);
  $('sitHere').onclick=()=>sit();
  const resizeMode=()=>{
    document.body.classList.toggle('pocket',pocket.matches||exploring());
    if(!pocket.matches&&!$('sheetShade').hidden)sheet(false);
    dock();
  };
  pocket.addEventListener('change',resizeMode);
  resizeMode();
  const pilot=t=>(!t.explore||motion.self?.mode==='cab')&&(t.pilot||t.driver)===me?.id;
  const toyNames={ball:'丟球',duck:'丟小鴨',box:'丟便當'};
  const actions=all('[data-use]'),throwables=all('[data-toy]');
  function tools(open){
    if(open){controls.stop();eye?.cancelLook();}
    $('toolbox').hidden=!open;
    $('toolsButton').setAttribute('aria-expanded',String(open));
  }
  function refreshTools(){
    text('toolTitle',mine?'同車共享':'車內試玩');
    text('toss',toyNames[toy]);
    for(const b of actions)if(toggles.includes(b.dataset.use))
      b.setAttribute('aria-pressed',String(cabin.props[b.dataset.use]));
    for(const b of throwables)b.setAttribute('aria-current',String(b.dataset.toy===toy));
  }
  function feedback(action,by){
    if(action==='horn')hornUntil=performance.now()+710;
    sound(action,cabin.items.at(-1)?.kind);
    const p=cabin.props;
    const phrase={
      horn:'按了喇叭',wiper:p.wiper?'打開雨刷':'關了雨刷',
      disco:p.disco?'開啟派對燈':'關了派對燈',light:p.light?'開燈了':'把燈關了',
      shadeL:p.shadeL?'拉下左窗簾':'拉起左窗簾',shadeR:p.shadeR?'拉下右窗簾':'拉起右窗簾',
      tray:p.tray?'放下了餐桌':'收起了餐桌',clear:'收拾了車廂',
      throw:({duck:'丟出小黃鴨',ball:'丟出海灘球',box:'把便當丟了出去'})[cabin.items.at(-1)?.kind],
      kick:'把道具踢回去了'
    }[action];
    if(phrase&&by&&by!==me?.name)notice(by+'  '+phrase+(['throw','kick'].includes(action)&&seat==='cab'?'，切到車廂看看！':''));
  }
  function interact(action,x=0,itemId,look){
    tools(false);
    if(action==='spot'&&(station||mine?.explore))return tour.inspect(itemId,look);
    if(station&&action==='landmark')return tour.hit(itemId);
    if(mine?.mode==='hide'&&action==='shove')return job.action('tag',undefined,itemId);
    if(mine?.mode&&!['shift','shove'].includes(action))return;
    if(action==='shift')return job.hit(itemId);
    if(action==='shove')return job.action('shove',undefined,itemId);
    if(action==='sit'){moveTo('sit',itemId);return;}
    if(action==='power'||action==='brake'){
      if(!mine){
        if(action==='power')$('drive').click();
        else notice('列車已停妥');
      }else if(!pilot(mine))notice('把手由司機操作，試試喇叭和雨刷！');
      else if(!mine.arrived)act({type:'power',level:action==='brake'?0:Math.min(3,mine.level+1)});
      return;
    }
    const message={type:'interact',action};
    if(action==='throw')Object.assign(message,{kind:toy,x:Math.max(-1,Math.min(1,x))});
    if(action==='kick')message.itemId=itemId;
    if(mine){
      if(action==='throw'||action==='kick')motion.flush();
      act(message);
    }
    else{
      const reason=changeCabin(cabin,message,performance.now(),plan.sys,motion.self.mode==='cab'?null:motion.self,'local');
      if(reason){notice(reason);return;}
      feedback(action);
      refreshTools();score();
      syncSeat();
    }
  }
  function useTool(action){
    if(seat==='cab'&&['tray','throw','shadeL','shadeR'].includes(action))moveTo('walk');
    interact(action,Math.random()*2-1);
  }
  $('toolsButton').onclick=()=>tools($('toolbox').hidden);
  $('closeTools').onclick=()=>tools(false);
  $('toss').onclick=()=>useTool('throw');
  for(const b of throwables)b.onclick=()=>{toy=b.dataset.toy;refreshTools();useTool('throw');};
  for(const b of actions)b.onclick=()=>useTool(b.dataset.use);
  function resetCabin(serverTime){
    controls.stop();
    cabin=emptyCabin();clockOffset=hornUntil=0;
    const room=mine||station;
    const self=room?.people?.find(p=>p.id===me.id);
    const previewPose=home?{...spawnStation(),mode:'station'}:{...spawnAt(system(),0),mode:'cab'};
    motion.reset(system(),self||{...previewPose,seat:null,id:'local',seq:0},!!room);
    if(room){
      clockOffset=serverTime-performance.now();
      motion.snapshot(room.people||[],performance.now(),serverTime);
    }
    tools(false);refreshTools();
  }
  function syncSeat(){
    job.update();
    const landscape=tour.update({home,station,mine,trains,selected,broken,connected:ready&&!!eye});
    const p=motion.self;
    if(!table?.active)sound.scene(home?'title':station?'station':mine?.explore?'train':'party',mine?.speed||0,
      station&&(p.y<0||p.x< -6),landscape.weather==='rain',!!station&&landscape.trainDue>performance.now());
    eye?.set({...(mine||parked),...landscape,props:cabin.props,items:cabin.items,clockOffset,hornUntil,self:motion.self,others:motion.others},
      tour.observing?'watch':seat,!$('eye').hidden&&!entry.visible&&!table?.active,trains);
  }
  function textHeader(){
    document.querySelector('header h1').textContent=exploring()?'鐵道漫遊':'列車大亂鬥';
    $('eye').setAttribute('aria-label',outside()?'鐵道月台，拖曳環顧，用搖桿或 WASD 移動':'第一人稱列車視野，拖曳環顧，雙擊回正');
  }
  function showView(mode){
    controls.stop();
    tools(false);
    const open=mode!=='map'&&!broken;
    if(open)seat=mode;
    document.body.classList.toggle('touring',exploring());
    document.body.classList.toggle('outside',outside());
    document.body.classList.toggle('tripCover',home);
    document.body.classList.toggle('pocket',pocket.matches||exploring());
    document.body.classList.toggle('fp',open);
    textHeader();
    document.body.classList.toggle('inTrip',!!mine);
    document.body.classList.toggle('party',!!mine?.mode);
    $('partyMenu').hidden=!mine?.mode||!open;
    $('eye').hidden=!open;
    $('onFoot').hidden=!open||!(seat==='walk'||station);
    score();
    map.visible(!open);
    for(const b of views){
      const v=b.dataset.view;
      if(v==='cab')b.hidden=!!mine&&!mine.shift&&!mine.explore&&mine.driver!==me.id;
      if(v==='walk')b.textContent=seat==='sit'?(open?'起身 '+seatNumber(motion.self.seat):'回座位'):seat==='walk'?(open?'車廂':'回車廂'):'進車廂';
      if(v==='left'||v==='right')b.hidden=seat!=='walk';
      b.setAttribute('aria-pressed',String(b.dataset.view===(open?seat:'map')));
      b.disabled=broken&&b.dataset.view!=='map';
    }
    clearTimeout(hintTimer);
    $('lookHint').hidden=!open||!!mine||seat==='walk';
    if(open){
      hidePick();
      eye?.reset();
      text('lookHint',!eye?'準備駕駛室…':seat==='walk'?'拖曳轉頭，搖桿或 WASD 走動':seat==='cab'?'點「進車廂」試玩送餐':'點起身回到走道');
      if(eye)hintTimer=setTimeout(()=>$('lookHint').hidden=true,4800);
    }
    dock();syncSeat();
  }
  function viewFailed(error){
    console.warn('Train view unavailable',error);
    broken=true;
    showView('map');
    $('retryView').hidden=false;
    lobbyState();
    if(entry.visible)entry.status('3D 車廂載入失敗。請重試，或從選站進入地圖。');
    notice(outside()?'3D 畫面暫時無法顯示，請重試。':'3D 車廂暫時無法顯示，仍可使用地圖。');
  }
  async function loadEye(retry=false){
    const button=$('retryView');
    button.disabled=true;
    try{
      const {createView}=await import('./first-person.mjs?v=2027010201');
      if(retry){
        // Keep the socket, trip, and inputs alive even after a GPU reset.
        eye?.dispose();
        eye=null;
        const canvas=$('eye');
        canvas.replaceWith(canvas.cloneNode(false));
      }
      eye=createView($('eye'),net,asset,viewFailed,interact,controls.rotate,notice);
      prefs.apply();
      broken=false;
      entry.status('');
      lobbyState();
      button.hidden=true;
      if(retry){
        sheet(false);
        showView(motion.self.mode);
        notice('已重新開啟 3D 視角');
      }else if(!$('eye').hidden)showView(seat);
    }catch(error){viewFailed(error);}
    finally{button.disabled=false;}
  }
  $('retryView').onclick=()=>{sheet(false);loadEye(true);};
  for(const b of views)b.onclick=()=>{
    const v=b.dataset.view;
    if(v==='map')showView('map');
    else if(v==='walk'&&seat==='sit'&&$('eye').hidden)showView('sit');
    else if(v==='left'||v==='right')sit(v==='left'?-1:1);
    else moveTo(v);
  };

  function setFollowing(on){
    $('follow').setAttribute('aria-pressed',String(on));
  }
  function follow(){
    map.follow(mine.id);setFollowing(true);
  }
  $('plus').onclick=()=>map.zoom(1.65);
  $('minus').onclick=()=>map.zoom(1/1.65);
  $('reset').onclick=()=>{map.fitAll();hidePick();};
  $('follow').onclick=()=>$('follow').getAttribute('aria-pressed')==='true'?map.follow(null):follow();
  function hidePick(){
    picking=null;$('pick').hidden=true;
    map.show(mine||plan);
  }
  $('hidePick').onclick=hidePick;
  function onPick(hit){
    if(!hit){hidePick();return;}
    const {train,st:stop}=hit;
    if(!train&&mine){notice(stop.name+' · '+systems[stop.sys].label);return;}
    const actions=$('pickActions');
    actions.replaceChildren();$('pick').hidden=false;
    if(train){
      picking=train.id;
      text('pickTitle',title(train));
      map.show(train);
      actions.append(button('看路線',()=>map.fitPath(train.path)));
      if(!mine&&joinable(train))actions.append(button('搭這班車',()=>board(train.id)));
      else if(mine?.id===train.id)actions.append(button('跟車',()=>{hidePick();follow();}));
    }else{
      picking=null;map.show(plan);
      text('pickTitle',stop.name+' · '+(stop.sys==='trtc'?stop.id:systems[stop.sys].label));
      for(const [key,caption] of [['from','設為起點'],['to','設為終點']]){
        actions.append(button(caption,()=>choose(key,stop,stop.sys)));
      }
    }
  }

  function banner(t){
    const art=systems[t.sys].art;
    if($('cover').dataset.art!==art){
      $('cover').dataset.art=art;
      $('cover').src=asset('/art/'+art+'.webp');
    }
    text('service',label(t)+'  ·  '+(mine?'行駛中':matchesMap(t)?mapTrip.run+' 模擬班次':'直達'));
    text('trip',title(t));
  }
  function choose(key,station,sys){
    const other=key==='from'?'to':'from';
    const changeSystem=plan.sys!==sys;
    const source=changeSystem?systems[sys]:plan;
    let otherId=source[other];
    if(otherId===station.id)otherId=source[key];
    if(!compatible(sys,station.id,otherId)){
      const ends=stations[sys].filter(s=>s.id!==station.id&&compatible(sys,s.id,station.id));
      otherId=ends.at(key==='from'?-1:0).id;
    }
    select(sys,key==='from'?station.id:otherId,key==='to'?station.id:otherId);
    hidePick();
    if(sys==='trtc'||changeSystem)map.fitPath(plan.path);
  }
  function select(sys,from=systems[sys].from,to=systems[sys].to){
    const path=graph.route(sys,from,to);
    if(!path){notice('這兩站之間沒有相通的軌道');return;}
    plan={sys,from,to,path};
    resetCabin();
    parked={...plan,id:"practice",start:0,pos:0,received:0,speed:0,level:0,pace:1,riders:[]};
    if(!home){motion.change('walk');job.demo(parked);}
    Object.assign(systems[sys],{from,to});
    for(const b of all('[data-sys]'))b.setAttribute('aria-pressed',String(b.dataset.sys===sys));
    for(const key of ['from','to']){
      const name=st(sys,plan[key]);
      $(key).querySelector('strong').textContent=name;
      $(key).title=(sys==='trtc'?plan[key]+' ':'')+name;
    }
    text('length',km(path.length)+' · '+(sys==='trtc'?label(plan):'直達終點'));
    banner(plan);map.show(plan);
    seat=home?'station':'walk';
    showView(home?'station':$('eye').hidden?'map':'walk');
    $('drive').disabled=!ready;
    $('ride').disabled=!ready;
    lobbyState();
  }
  for(const b of all('[data-sys]')){
    b.onclick=()=>{
      select(b.dataset.sys);hidePick();
      if(plan.sys==='trtc')map.fitPath(plan.path);else map.fitAll();
    };
  }
  $('swapBtn').onclick=()=>{select(plan.sys,plan.to,plan.from);hidePick();};
  $('viewRoute').onclick=()=>{sheet(false);showView('map');hidePick();map.fitPath(plan.path);};
  function showChoices(key){
    const {sys}=plan;
    const normalize=s=>s.replaceAll('台','臺').toLowerCase().trim();
    const list=stations[sys].filter(s=>key==='from'||(s.id!==plan.from&&compatible(sys,plan.from,s.id)));
    const update=()=>{
      const q=normalize($('search').value);
      const results=list.filter(s=>normalize(s.id+' '+s.name+' '+net.st[sys][s.id][1]).includes(q));
      $('options').replaceChildren();
      for(const s of results){
        const b=button(s.name,()=>{$('picker').close();choose(key,s,sys);});
        b.setAttribute('aria-pressed',String(plan[key]===s.id));
        const code=document.createElement('small');code.textContent=sys==='trtc'?metro[line(s.id)]+' · '+s.id:s.id;
        b.append(code);$('options').append(b);
      }
      if(!results.length)text('options','找不到車站，請試試其他站名。');
      $('options').scrollTop=0;
    };
    $('search').value='';$('search').oninput=update;
    text('pickerTitle',(sys==='trtc'&&key==='to'?label(plan):systems[sys].label)+' · '+(key==='from'?'出發站':'終點站'));
    update();$('picker').showModal();$('search').focus();
  }
  for(const key of ['from','to'])$(key).onclick=()=>showChoices(key);
  $('closePicker').onclick=()=>$('picker').close();
  $('picker').onclick=e=>{
    if(e.target!==$('picker'))return;
    const {left,right,top,bottom}=$('picker').getBoundingClientRect();
    if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)$('picker').close();
  };
  $('search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('options').querySelector('button')?.click();};

  function act(message){
    if(!ready||!send){if(!holding)notice('等待多人伺服器連線');return;}
    send(message);
  }
  $('drive').onclick=()=>act({type:'drive',sys:plan.sys,from:plan.from,to:plan.to,mission:'bento',risk:job.risk});
  $('ride').onclick=()=>act({type:'drive',sys:plan.sys,from:plan.from,to:plan.to});
  function board(id){act({type:'board',id});}
  $('leave').onclick=()=>{
    if(!mine)return;
    if(!mine.mode&&!mine.explore&&mine.driver===me.id&&mine.riders.length&&!mine.arrived&&!confirm('結束駕駛後，同車的乘客也會下車。確定要結束嗎？'))return;
    wantLeave=true;act({type:'leave'});
  };
  let crewKey;
  function crew(){
    const guests=owner()?mine.riders:[];
    $('crewBtn').hidden=!guests.length;
    if(!guests.length){if($('crew').open)$('crew').close();return;}
    // Keep the button under the finger while the train is moving.
    const key=guests.map(p=>p.id+p.away).join();
    if(key===crewKey)return;
    crewKey=key;
    $('crewList').replaceChildren(...guests.map(p=>{
      const row=document.createElement('div'),name=document.createElement('b');
      row.className='row';
      name.textContent=p.name+(p.away?' · 重新連線中':'');
      const out=button('請下車',()=>{
        if(confirm('請 '+p.name+' 下車？對方不能再搭這班車。'))act({type:'kick',id:p.id});
      });
      out.setAttribute('aria-label','請 '+p.name+' 下車');
      row.append(name,out);
      return row;
    }));
  }
  $('crewBtn').onclick=()=>{controls.stop();$('crew').showModal();};
  $('closeCrew').onclick=()=>$('crew').close();
  for(const b of all('[data-level]'))b.onclick=()=>act({type:'power',level:Number(b.dataset.level)});
  $('pace').onclick=()=>act({type:'pace',pace:mine.pace===1?3:mine.pace===3?12:1});
  function keyboard(e){
    if(entry.visible||home||tour.active)return;
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||$('picker').open||$('brief').open||$('crew').open)return;
    const key=e.key.toLowerCase();
    if(!$('sheetShade').hidden){if(key==='escape')sheet(false);return;}
    if(tour.observing){if(key==='escape')tour.leaveCab();return;}
    if(station){
      if(e.repeat)return;
      if(key==='m')tour.guide();
      else if(key==='escape')eye?.reset();
      else if(key==='e')tour.interact();
      else if(key==='r')controls.rotate(Math.PI);
      else if(walking()&&controls.key(key,true))e.preventDefault();
      return;
    }
    if(key==='m'&&!broken&&!mine?.mode){
      if(!e.repeat)showView($('eye').hidden?seat:'map');
      return;
    }
    if($('eye').hidden)return;
    if(key==='escape'){tools(false);eye?.reset();return;}
    if(!$('toolbox').hidden)return;
    if(!e.repeat&&job.key(key)){e.preventDefault();return;}
    if(walking()&&controls.key(key,true)){e.preventDefault();return;}
    if(key==='e'||key==='v'){
      if(e.repeat)return;
      if(key==='e'&&seat==='walk')sit();
      else if(key==='v'&&seat==='walk'&&(!mine||mine.shift||mine.explore||mine.driver===me.id))moveTo('cab');
      else moveTo('walk');
      return;
    }
    if(seat==='walk'&&[' ','g','r','k'].includes(key)){
      e.preventDefault();
      if(!e.repeat){
        if(key==='k')kick();
        else if(key==='r')controls.rotate(Math.PI);
        else gesture(key===' '?'jump':'dance');
      }
      return;
    }
    if(key==='f'||key==='h'){
      if(!e.repeat){
        if(key==='f'&&motion.self.carry)job.action('throw');
        else useTool(key==='f'?'throw':'horn');
      }
      return;
    }
    if(key==='home')eye?.reset();
    else if(key==='arrowleft'||key==='arrowright')eye?.pan(key==='arrowleft'?.07:-.07,0);
    else if(seat==='cab'&&mine&&pilot(mine)&&!mine.arrived){
      const up=key==='w'||key==='arrowup',down=key==='s'||key==='arrowdown';
      if(!up&&!down&&!(key===' '&&e.target.tagName!=='BUTTON'))return;
      e.preventDefault();
      if(!e.repeat)act({type:'power',level:up?Math.min(3,mine.level+1):down?Math.max(0,mine.level-1):0});
    }
  }
  window.addEventListener('keydown',keyboard);
  const reactions={};
  // HUD actions also use data-icon, but only the four social reactions
  // belong on the react channel. Do not overwrite pass/throw/drop handlers.
  for(const b of all('#reactions [data-icon]')){
    reactions[b.dataset.icon]=b.textContent;
    b.onclick=()=>act({type:'react',icon:b.dataset.icon});
  }
  let fleetKey;
  function fleet(){
    // Retain focused controls when only speeds and positions change.
    const key=[ready,mine?.id,...trains.map(t=>t.id+':'+joinable(t)+':'+t.arrived+':'+t.riders.length)].join('|');
    if(key===fleetKey)return;
    fleetKey=key;
    text('count',trains.length);$('fleet').replaceChildren();
    $('empty').hidden=!!trains.length||!ready;
    const available=!mine&&trains.some(joinable);
    $('panel').classList.toggle('hasDepartures',available);
    text('boardHint',mine?'點選查看路線':available?'上車一起送餐':'點選列車看路線');
    const listed=available?[...trains].sort((a,b)=>joinable(b)-joinable(a)||matchesMap(b)-matchesMap(a)):trains;
    for(const t of listed){
      const row=document.createElement('div');row.className='trainRow '+t.sys;
      const b=button('',()=>{sheet(false);showView('map');onPick({train:trains.find(x=>x.id===t.id)});map.fitPath(t.path);},'fleetInfo');
      b.innerHTML='<svg aria-hidden="true"><use href="#rail"/></svg><span><b></b><small></small></span>';
      b.querySelector('b').textContent=title(t);
      const tripType=t.arrived?'已抵達':gameName(t);
      b.querySelector('small').textContent=t.name+' · '+(1+t.riders.length)+' 人'+(tripType?' · '+tripType:'');
      row.append(b);
      if(!mine&&joinable(t))row.append(button(matchesMap(t)?'同程上車':'上車',()=>board(t.id),'join'));
      if(mine?.id===t.id)row.append(button('跟車',()=>{sheet(false);showView('map');hidePick();follow();},'join'));
      $('fleet').append(row);
    }
  }
  function instruments(){
    const t=mine,driving=pilot(t);
    const next=t.path.stops.findIndex(s=>s.pos>t.pos+.01);
    text('role',(driving?'你是司機員':'你是乘客')+(t.arrived?' · 已抵達':' · '+(t.explore?onlineCount(t):1+t.riders.length)+' 人同車'));
    text('leave',t.explore?(t.arrived||t.docked?'回到月台':'離開旅程'):owner()?'結束車次':'下車');
    crew();
    text('speed',Math.round(t.speed));
    const remaining=Math.max(0,t.path.length-t.pos);
    text('remaining',t.arrived?'已抵達 '+st(t.sys,t.to):'剩 '+(remaining<1000?Math.ceil(remaining)+' m':km(remaining)));
    $('progress').value=t.pos/t.path.length;
    const last=next<0?t.path.stops.at(-1):t.path.stops[Math.max(0,next-1)];
    text('passed',last.name);
    text('ahead',next<0?'終點站':(next===t.path.stops.length-1?'終點 ':'下一站經過 ')+t.path.stops[next].name);
    $('controls').hidden=!driving||t.arrived||!!t.docked;
    text('pace',t.pace+'×');
    $('pace').disabled=!driving||t.arrived;
    $('pace').title=driving?'切換全車時間倍率 1×、3×、12×':'由司機調整時間倍率';
    for(const b of all('[data-level]'))b.setAttribute('aria-pressed',String(Number(b.dataset.level)===t.level));
    const crowd=everyone(t),engineer=t.pilot||t.driver;
    const teammates=crowd.filter(p=>p.id!==engineer).map(p=>{
      const person=t.people?.find(v=>v.id===p.id);
      return (p.id===me.id?'你':p.name)+(p.away?' · 重新連線中':person?' · '+carNumber(person.z)+' 車':'');
    });
    text('company',t.explore?'旅客與司機都可能是真人，點人觀察。':'司機 '+(driving?'你':crowd.find(p=>p.id===engineer)?.name)+(teammates.length?'　同車 '+teammates.join('、'):'　等待其他玩家上車'));
    text('service',label(t)+' · '+(t.arrived?'已抵達':!t.speed&&!t.level?'停車中':'行駛中'));
    $('shareTrip').hidden=!!t.closed||t.arrived||!!preview;
    $('pace').hidden=!!t.mode||!!t.docked;
    if(t.mode){
      $('controls').hidden=true;
      text('role',gameName(t)+' · '+crowd.length+' 人');
      text('leave','下車');
      text('company',crowd.map(p=>p.name+(p.id===me.id?'（你）':p.away?'（斷線）':'')).join('、'));
    }
  }
  const everyone=t=>[{id:t.driver,name:t.name,away:t.away},...t.riders];
  function connections(before,after){
    const was=new Map(everyone(before).map(p=>[p.id,p.away]));
    const names=away=>everyone(after).filter(p=>was.has(p.id)&&!p.away===!away&&!was.get(p.id)===!!away)
      .map(p=>p.name).join('、');
    const gone=names(true),back=names(false);
    return gone?gone+' 斷線了，座位保留 30 秒':back&&back+' 回來了';
  }
  function updateWorld(msg){
    const now=performance.now(),old=mine,priorStation=station;
    const prior=new Map(trains.map(t=>[t.id,t]));
    trains=[];
    for(const t of msg.trains){
      const prev=prior.get(t.id);
      const path=prev?.path||graph.route(t.sys,t.from,t.to);
      if(!path){notice('路網版本不同，請重新整理');continue;}
      const start=prev?positionAt(prev,now):t.pos;
      trains.push({...t,path,start:t.arrived?t.pos:start,received:now});
    }
    mine=trains.find(t=>t.driver===me?.id||t.riders.some(p=>p.id===me?.id));
    station=msg.station||null;
    if(station||mine)home=false;
    if(station)selected=station.id;
    if(!station&&!mine&&(priorStation||old?.explore))home=exitTo!=='party';
    text('online',msg.online+' 人在線');
    map.trains(trains);
    if(picking&&!trains.some(t=>t.id===picking&&!t.arrived))hidePick();
    if(mine?.id!==old?.id||station?.id!==priorStation?.id){
      sheet(false);
      resetCabin(msg.time);
      if(!mine&&!outside()){motion.change('walk');job.demo(parked);}
      hidePick();$('picker').close();
      $('setup').hidden=$('planner').hidden=!!mine;
      $('aboard').hidden=$('follow').hidden=!mine;
      $('panel').classList.toggle('riding',!!mine);
      $('panel').scrollTop=0;
      banner(mine||plan);
      showView(motion.self.mode);
      if(mine){
        follow();
        if(mine.explore){
          if(!priorStation)act({type:'dress',...tour.journal.appearance()});
          if(mine.docked)notice(owner()?'可以等朋友上車，準備好就發車':'已上車，等車主發車');
        }else if(!mine.mode)notice(mine.shift?(mine.shift.more?'送到標記的座位，沿途還有新訂單！':'拿餐車上的便當，送到標記的座位！'):'已上車，拖搖桿或用 WASD 走動');
      }else{
        map.fitAll();
        crew();
        if(!station&&priorStation)$('notice').hidden=true;
        if(station){
          if(old?.arrived)notice('歡迎來到'+st('tra',station.id)+'，紀念車票已收入手帳');
          else if(!old)notice('左手移動、右手轉頭，雙點回正。點旅客找真人！');
        }else if(!priorStation&&!old?.explore&&(ready||farewell))notice(farewell||(wantLeave?'已離開列車':'車主已離開，這班車已結束'));
        wantLeave=false;farewell='';
      }
    }else if(mine||station||home||trains.length||prior.size){
      const room=mine||station;
      if(room)clockOffset=msg.time-now;
      if(room?.people&&motion.snapshot(room.people,now,msg.time)){
        if(!$('eye').hidden)showView(motion.self.mode);
        else seat=motion.self.mode;
      }
      else syncSeat();
    }
    if(mine){
      instruments();
      if(mine.explore&&mine.arrived&&!old?.arrived)tour.journal.ticket(mine.from,mine.to);
      if(!mine.mode&&mine.arrived&&!old?.arrived)notice('抵達 '+st(mine.sys,mine.to)+'，謝謝搭乘！');
      else if(old?.id===mine.id&&old.driver!==mine.driver)
        notice(owner()?'你已接手這班列車！':mine.name+' 接手成為車主');
      else if(old?.id===mine.id&&connections(old,mine))notice(connections(old,mine));
      else if(old&&old.riders.length<mine.riders.length)notice(seat==='cab'?'有乘客上車了，按 V 去車廂見面！':'有乘客上車了！');
    }
    fleet();dock();lobbyState(exitTo==='party'&&!station);
    if(!station)exitTo='';
  }
  let seatKey='';
  try{seatKey=sessionStorage.getItem(seatSlot)||'';}catch{}
  function relink(){
    const left=Math.ceil((holding-Date.now())/1000);
    $('relink').hidden=!holding;
    if(holding)text('relink','連線中斷，正在重新連線。座位保留 '+Math.max(0,left)+' 秒');
  }
  function receive(msg){
    if(msg.type==='layout'){table?.receive(msg.layout);return;}
    if(table?.active&&msg.type==='error'){table.error(msg.message);return;}
    if(msg.type==='hello'){
      if(!!room!==!!msg.privateRoom){
        // Do not let a legacy server put a private edit on the public board.
        socket?.close();
        table?.notify('模型室正在更新，請稍後重新連線。',true);
        return;
      }
      if(holding&&msg.resumed)notice('連線恢復，回到原本的座位');
      else if(holding)farewell='原本的座位已經讓出，請重新上車';
      holding=0;relink();
      motion.resync();
      tour.resume(msg.spotScore);
      me=msg;tour.journal.sync(me);ready=true;seatKey=msg.key||'';
      if(table?.active)table.connect(me.id);
      else if(msg.layout&&location.hash==='#roam')act({type:'layout',action:'leave'});
      else if(msg.layout&&!openingTable)autoTable=true;
      saveSeat(table?.active||autoTable||openingTable);
      text('who',me.name);$('offline').hidden=true;$('drive').disabled=$('ride').disabled=false;
      $('connection').classList.add('ready');$('connection').disabled=true;
    }else if(msg.type==='state'){
      updateWorld(msg);
      if(autoTable){autoTable=false;if(home)openTable();}
    }
    else if(msg.type==='spotted'||msg.type==='seen')tour.result(msg);
    else if(msg.type==='kicked')farewell='車主請你下車了，換一班車吧';
    else if(msg.type==='shift'&&mine&&msg.id===mine.id){
      const now=performance.now();
      clockOffset=msg.time-now;
      mine.shift=msg.shift;mine.people=msg.people;
      motion.snapshot(msg.people,now,msg.time);
      syncSeat();
    }
    else if(msg.type==='person'&&msg.id===(mine||station)?.id){
      if(motion.accept(msg.person,performance.now(),msg.time)){
        if(!$('eye').hidden)showView(motion.self.mode);
        else seat=motion.self.mode;
      }
      syncSeat();
    }
    else if(msg.type==='gesture'&&msg.id===(mine||station)?.id){
      motion.emote(msg.actor,msg.gesture,performance.now());eye?.wake();
    }
    else if(msg.type==='cabin'&&mine&&msg.id===mine.id){
      clockOffset=msg.time-performance.now();
      cabin={props:msg.props,items:msg.items,relay:msg.relay};
      if(['throw','kick'].includes(msg.action))motion.emote(msg.actor,msg.action,performance.now());
      if(msg.action)feedback(msg.action,msg.by);
      if(msg.relay?.count===5&&msg.action==='kick')notice('🏆 接力成功！再挑戰十次');
      refreshTools();score();syncSeat();
    }
    else if(msg.type==='error'){wantLeave=false;if(entry.visible)entry.status(msg.message);else notice(msg.message);}
    else if(msg.type==='react'&&msg.id===(mine||station)?.id){
      motion.emote(msg.actor,msg.icon,performance.now());eye?.wake();
      notice(msg.name+'  '+reactions[msg.icon]);
    }
  }
  if(mapTrip){
    select(mapTrip.sys,mapTrip.from,mapTrip.to);
    notice('已帶入 '+mapTrip.run+' 的起訖站，可發車或加入同程玩家');
    document.querySelector('.real').href='/live/#'+(mapTrip.sys==='trtc'?'st-trtc-'+mapTrip.from:mapTrip.sys+'-'+mapTrip.run);
  }else select('tra');
  fleet();showView(home?'station':'walk');
  const local=window.railLAN===true||['localhost','127.0.0.1'].includes(location.hostname);
  if(local){
    // The isolated local server serves only the game, not the whole site.
    document.querySelector('.brand').removeAttribute('href');
    $('homeRail').hidden=true;
    document.querySelector('.real').hidden=true;
  }
  const endpoint=local
    ?(location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws':'wss://rail-play.sectools.tw/ws';
  let retry,attempt=0,socket,lastReply=0,paused=false;
  // On a model deep link, don't allocate a second WebGL scene under the table.
  if(directModel){
    window.railBoot.loadingModel();
    await openTable();
  }else loadEye();
  if(preview){
    send=preview.connect(receive,{
      plan:()=>({sys:plan.sys,from:plan.from,to:plan.to,mission:'bento',risk:job.risk}),
      active:()=>walking()||seat==='sit'&&!$('eye').hidden,
      key:(key,down)=>down?keyboard({key,target:$('eye'),preventDefault(){}}):controls.key(key,false),
      stop:controls.stop
    });
    return;
  }
  function lobby(){
    holding=0;relink();
    me=null;
    updateWorld({online:0,trains:[]});
  }
  // Keep the carriage on screen while the seat is held. The train is still
  // running on the server and the next connection continues from there.
  function lost(ws){
    if(ws!==socket)return;
    table?.disconnect();
    socket=null;ready=false;send=null;wantLeave=false;
    ws.close();
    if(paused)return;
    if((mine||station)&&!holding){holding=Date.now()+30000;controls.stop();}
    relink();
    if(!holding)lobby();
    $('drive').disabled=true;dock();
    text('who','');text('online','重新連線');$('connection').disabled=false;
    $('ride').disabled=true;lobbyState();syncSeat();
    $('connection').classList.remove('ready');$('offline').hidden=false;
    text('offline','多人連線中斷，正在重試。你仍可查看路網與規劃路線。');
    retry=setTimeout(connect,(holding?1000:Math.min(30000,1500*2**attempt++))+Math.random()*600);
  }
  function connect(){
    clearTimeout(retry);
    if(paused||socket||table?.solo)return;
    text('online','連線中');$('connection').disabled=true;
    const query=new URLSearchParams();
    if(room)query.set('room',room);
    if(seatKey)query.set('seat',seatKey);
    const ws=socket=new WebSocket(endpoint+(room||seatKey?'?'+query:''));
    lastReply=Date.now();
    ws.onmessage=e=>{
      if(ws!==socket)return;
      lastReply=Date.now();attempt=0;receive(JSON.parse(e.data));
    };
    ws.onclose=e=>{
      if(ws!==socket)return;
      if(e.code!==4001)return lost(ws);
      // The same seat is now open in another tab. Do not fight over it.
      table?.disconnect(true);
      socket=null;ready=false;send=null;seatKey='';
      farewell='已在另一個分頁繼續這趟車';
      lobby();
      $('drive').disabled=true;$('connection').disabled=false;
      $('connection').classList.remove('ready');text('online','重新連線');
      notice('已在另一個分頁繼續這趟車');
    };
    send=m=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(m));};
  }
  setInterval(()=>{
    if(paused)return;
    if(holding){
      relink();
      if(Date.now()>=holding){farewell='離線太久，座位已經讓出';lobby();}
    }
    if(!socket||document.hidden&&!holding)return;
    // A running train reports twice a second. Eight quiet seconds mean the
    // phone has lost its network, long before the browser closes the socket.
    const quiet=Date.now()-lastReply;
    if(quiet>(holding?6000:mine&&(mine.speed||mine.level)?8000:55000))lost(socket);
  },1000);
  setInterval(()=>{if(socket&&!paused&&ready)send({type:'ping'});},20000);
  $('connection').onclick=connect;
  const wake=()=>{if(!document.hidden){lastReply=Math.max(lastReply,Date.now()-5000);if(!socket)connect();}};
  window.addEventListener('online',wake);
  document.addEventListener('visibilitychange',wake);
  window.addEventListener('pagehide',()=>{
    table?.disconnect();
    paused=true;ready=false;me=null;holding=0;relink();socket?.close();socket=null;
    updateWorld({online:0,trains:[]});$('drive').disabled=true;
  });
  window.addEventListener('pageshow',()=>{if(paused){paused=false;connect();}});
  connect();
}
async function boot(){
  window.railBoot.start();
  let net;
  try{
    net=await loadNetwork();
    await start(net);
    window.railBoot.ready();
  }catch(error){
    console.error(error);
    window.railBoot.fail(net?'遊戲啟動失敗，請重新載入。':'路網資料載入失敗，請確認網路連線。');
  }
}
boot();
