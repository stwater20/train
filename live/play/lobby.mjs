// Rooms are the same public trains displayed on the railway map. An invitation
// identifies one train, never a socket, a passenger, or a reconnect key.
const games={
  rush:['末班車大作戰','1–4 人 · 90 秒','把便當送給揮手的乘客，送滿 6 份過關！和朋友接力，搶救下車前的最後急單。'],
  survival:['車廂生存戰','1–4 人 · 60 秒','每人三顆心。衝擊前扶穩，強烈衝擊要跑到別節車廂，撐到最後就能贏。'],
  versus:['便當爭奪戰','2–4 人 · 90 秒','分成橘、藍兩隊搶送便當。拋投、接力、急單都有加分，時間到看哪隊分數高！'],
  hide:['列車捉迷藏','2–4 人 · 60 秒','先給你 10 秒找地方躲。鬼靠近才能看見你，別被抓到！再玩一局就換人當鬼。'],
  ride:['自由搭車','自由行程','開車看風景、選個靠窗座位，或穿過三節車廂找朋友。從下方站名可以更換路線。']
};
export const gameName=t=>t.explore?'鐵道漫遊':t.mode?games[t.mode]?.[0]:t.pilot?(t.risk?'尖峰加單':'便當快送'):'自由搭車';
const $=id=>document.getElementById(id);
const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s;};
const online=t=>Number(!t.away)+t.riders.filter(p=>!p.away).length;
const minPlayers=mode=>mode==='versus'||mode==='hide'?2:1;
export function boarding({title,label,act,stop,practice,canJoin,onVisibility,retry}){
  let mode='rush', current, ready=false, broken=false, roomKey='';
  let invited=location.hash.match(/^#join=([\w-]{36})$/)?.[1];
  const panel=$('lobby');
  const status=message=>{
    $('entryError').hidden=!message;
    set('entryError',message);
  };
  function open(value){
    if(panel.hidden===!value)return;
    panel.hidden=!value;
    stop();
    document.querySelector('main').inert=value;
    document.querySelector('header').inert=value;
    if(!value)status('');
    onVisibility();
  }
  function page(list=false){
    $('rooms').hidden=!list||!!current;
    $('selectGame').hidden=list||!!current;
    $('waitingRoom').hidden=!current;
    $('roomLink').hidden=true;
    panel.scrollTop=0;
    status('');
  }
  function choose(next){
    mode=next;
    const [name,size,intro]=games[mode];
    set('gameName',name);set('gameIntro',intro);set('gameSize',size);
    for(const b of document.querySelectorAll('[data-game]'))b.setAttribute('aria-pressed',String(mode===b.dataset.game));
    $('gather').hidden=minPlayers(mode)>1||mode==='ride';
    $('playNow').firstElementChild.textContent=broken?'重試 3D':mode==='ride'?'自由發車':minPlayers(mode)>1?'開房等朋友':'立即開玩';
  }
  function inviteCard(button,t,invite=false){
    button.replaceChildren();
    const span=document.createElement('span'),info=document.createElement('small'),join=document.createElement('strong');
    span.textContent=gameName(t)+' · '+(t.gather?'等人中':title(t));
    info.textContent=t.name+' · '+online(t)+(t.mode?' / 4':'')+' 人';
    join.textContent=invite?'接受邀請':'上車';
    span.append(info);button.append(span,join);
    button.onclick=()=>{if(broken)return retry();act({type:'board',id:t.id});};
  }
  function update({mine,trains,me,plan,connected,failed,onlineText,exploring,force=false}){
    const old=current;
    current=mine;
    ready=connected;
    if(broken!==failed){broken=failed;choose(mode);}
    if(mine && old?.id!==mine.id){
      if(mine.mode)choose(mine.mode);
      set('shareTrip','複製邀請');
    }
    if(exploring){open(false);return;}
    $('toTour').hidden=!!mine;
    if(mine?.gather){
      if(!old?.gather){page();open(true);}
    }else if(mine){
      open(false);
      invited=null;
    }else if(old||force){
      page();open(true);
    }
    if(panel.hidden)return;
    set('lobbyStatus',onlineText||'連線中');
    $('lobbyStatus').classList.toggle('online',ready);
    if(mine){
      const people=[{name:mine.name,id:mine.driver,away:mine.away},...mine.riders];
      set('roomMode',gameName(mine));
      set('roomRoute',title(mine)+' · '+online(mine)+' / 4 人');
      const host=mine.driver===me?.id;
      const enough=online(mine)>=minPlayers(mine.mode);
      $('begin').disabled=!ready||!host||!enough;
      set('begin',!host?'等房主出發':enough?'全員出發':'還缺 1 人');
      const key=people.map(p=>p.id+p.away).join();
      if(key===roomKey)return;
      roomKey=key;
      $('guests').replaceChildren();
      for(let i=0;i<4;i++){
        const person=people[i],span=document.createElement('span');
        if(person){
          span.textContent=person.name;
          const role=document.createElement('small');
          role.textContent=(i===0?'房主':'隊員')+(person.id===me?.id?' · 你':person.away?' · 斷線保位':'');
          span.append(role);
        }else{span.textContent='等待上車';span.className='empty';}
        $('guests').append(span);
      }
      return;
    }
    $('playNow').disabled=!ready&&!broken;
    $('gather').disabled=!ready||broken;
    set('plannedTrip',label(plan)+' · '+title(plan));
    const available=trains.filter(canJoin).sort((a,b)=>Number(b.gather)-Number(a.gather));
    set('roomTotal','加入班次'+(available.length?' · '+available.length:''));
    const key=[ready,...available.map(t=>t.id+':'+online(t)+':'+t.gather+':'+t.driver)].join('|');
    if(key===roomKey)return;
    roomKey=key;
    $('roomList').replaceChildren();
    if(!available.length)set('roomList',ready?'目前沒有可加入的班次，先開一班邀朋友吧！':'連線中…');
    for(const t of available){
      const b=document.createElement('button');
      inviteCard(b,t);$('roomList').append(b);
    }
    const t=available.find(t=>t.id===invited);
    $('invitation').hidden=!t;
    if(t){inviteCard($('invitation'),t,true);choose(t.mode||'ride');}
    else if(invited&&ready){status('受邀班次已出發、結束或客滿。');invited=null;}
  }
  async function share(){
    if(!current)return;
    const url=new URL(location.href);
    url.search='';url.hash='join='+current.id;
    try{
      await navigator.clipboard.writeText(url.href);
      if(!panel.hidden)status('已複製邀請連結，貼給朋友就能上車！');
      else {
        set('shareTrip','已複製邀請');
        $('shareTrip').dispatchEvent(new Event('copied'));
      }
    }catch{
      if(panel.hidden)window.prompt('複製這個連結邀請朋友',url.href);
      else{
        $('roomLink').hidden=false;$('roomLink').value=url.href;$('roomLink').select();
      }
    }
  }
  function launch(gather){
    if(broken)return retry();
    if(!ready)return;
    if(mode==='ride')$('ride').click();
    else act({type:'drive',mode,gather:gather||minPlayers(mode)>1});
  }
  for(const b of document.querySelectorAll('[data-game]'))b.onclick=()=>choose(b.dataset.game);
  $('gather').onclick=()=>launch(true);
  $('playNow').onclick=()=>launch(false);
  $('invite').onclick=$('shareTrip').onclick=share;
  $('abandon').onclick=()=>$('leave').click();
  $('begin').onclick=()=>act({type:'begin'});
  $('openRooms').onclick=()=>page(true);
  document.querySelector('.lobbyBack').onclick=()=>page(false);
  $('practice').onclick=()=>{open(false);practice(false);};
  $('chooseLine').onclick=()=>{open(false);practice(true);};
  $('gather').disabled=true;
  document.querySelector('main').inert=true;
  document.querySelector('header').inert=true;
  choose(mode);
  return {update,status,get visible(){return !panel.hidden;}};
}
