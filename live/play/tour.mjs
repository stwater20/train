import {createJournal} from './journal.mjs?v=2027010111';

const $=id=>document.getElementById(id);
const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
const names={'6070':'池上','6050':'關山'};
const next=id=>id==='6070'?'6050':'6070';
const icons={
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v11q0 2-2 2H4q-2 0-2-2V8q0-2 1-2ZM17 13a5 5 0 1 0-10 0 5 5 0 0 0 10 0ZM18 9h.5',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM17 7l-3 7-7 3 3-7Z',
  sunshine:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  walk:'M15 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5 13l2-4 5-1 4 4h4m-8-4-2 6 5 3 1 5m-6-8-2 5-4 3',
  stamp:'M3 17h18v4H3ZM6 17q0-4 4-5V9a4 4 0 1 1 4 0v3q4 1 4 5',
  pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0ZM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  mountain:'M2 20 10 6l7 14ZM7 12l3 2 2-2m1 0 3-4 6 12h-5M18 4h.05',
  shirt:'M8 3 1 7l3 6 3-1v9h10v-9l3 1 3-6-7-4a4 4 0 0 1-8 0Z',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  stairs:'M2 18h5v-4h5v-4h5V6h5M3 5v5h5M3 10l7-7'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+(icons[name]?'<path d="'+icons[name]+'"/>':'<use href="#'+name+'"/>')+'</svg>';
const button=(id,symbol,caption)=>'<button id="'+id+'" title="'+caption+'" aria-label="'+caption+'">'+icon(symbol)+'</button>';
const point=(x,z,yaw)=>({x,z,yaw});
const left=Math.PI/2;
const places={
  stamp:['紀念章台','stamp',point(-2.75,19,left)],
  hall:['候車室','clock',point(-10.45,-1.3,0)],
  shop:['池上便當舖','lunch',point(-8.3,3,left)],
  passage:['月台地下道','stairs',point(2.5,-24,-left)],
  vista:['稻田展望台','mountain',point(11,11,-left)],
  train:['乘車處','rail',point(-3.2,1,-left)]
};

// Each route uses the same ramps and walking input as the player. A floor
// check distinguishes the underpass from the platform directly above it.
export function directions(p,key){
  const path=[],target=places[key][2],east=key==='vista',cross=key==='passage';
  if(Math.hypot(p.x-target.x,p.z-target.z)<.5&&(p.y<0)===cross)return [{...target}];
  const add=(x,z)=>{
    const last=path.at(-1)||p;
    if(Math.hypot(last.x-x,last.z-z)>.18)path.push(point(x,z));
  };
  const ramp=east?10.4:-4.3;
  if(p.y<0){
    const side=p.x>3?10.4:-4.3;
    if(p.z>-22.25){
      if(side!==ramp||cross)add(side,-24);
    }
    if(!cross){
      if(p.z<=-22.25||side!==ramp)add(ramp,-24);
      add(ramp,-7);
    }
  }else{
    const fromEast=p.x>0,aisle=fromEast?(p.x>10.4?12.8:8.25):-2;
    if(p.x< -6){
      if(p.z< -4.2)add(p.x,-3.65);
      if(p.z>5.5&&p.x< -12.5)add(-11.65,p.z);
      add(-8,1);
    }
    // Above the tunnel stay on the same side of the ramp wall until
    // reaching its upper landing. This also handles a cancelled guide.
    if(p.z< -8){add(aisle,p.z);add(aisle,-6.95);}
    if(!fromEast&&p.x>=-6&&p.z>8&&p.x< -3.5)add(-2,p.z);
    if(fromEast&&p.x>12.65&&p.z>11.5)add(10.4,p.z);
    if(fromEast!==east||cross){
      const side=fromEast?10.4:-4.3;
      add(aisle,-6.95);add(side,-6.95);add(side,-24);
      if(!cross){add(ramp,-24);add(ramp,-7);}
    }
  }
  if(!cross){
    if(east)add(10.4,11);
    else if(key==='shop'||key==='hall'){
      if(p.x>=-6||p.y<0)add(-2,1);
      add(-8,1);
    }else {
      if(p.x< -6)add(-2,1);
      if(key==='stamp')add(-2,target.z);
    }
  }
  path.push({...target});
  return path;
}

export function createTour({controls,motion,send,notice,refresh,view,party,home,enter,choose}){
  const journal=createJournal({send,stop:controls.stop,notice});
  let mode='',id='6070',train=null,weather='clear',light='day',trainDue=0;
  let rest=false,zoom=false,near='',destination='',pending=null,lastPlace='',stamp=false;
  const hud=document.createElement('div');
  hud.id='tour';hud.hidden=true;
  hud.innerHTML=`
    <div id="front">
      <div class="tripLogo">
        <small><i></i> TAIWAN RAILWAY <i></i></small>
        <strong>鐵道漫遊</strong>
        <span>花東縱谷　・　池上 — 關山</span>
      </div>
      <div class="tripStart">
        <div class="chooseStop" aria-label="出發站" role="group">
          <button data-stop="6070" aria-pressed="true">池上<small>CHISHANG</small></button>
          <button data-stop="6050" aria-pressed="false">關山<small>GUANSHAN</small></button>
        </div>
        <button id="startTrip" class="board">${icon('walk')}<span id="startLabel">準備月台中…</span>${icon('arrow')}</button>
        <div class="tripLinks"><button id="homeBook">${icon('book')}旅行手帳</button><button id="partyLink">${icon('flags')}派對遊戲</button></div>
      </div>
    </div>
    <div id="topTrip">
      <button id="stationGuide">${icon('compass')}<span><b id="stopName"></b><small id="stopCount"></small></span>${icon('chevron')}</button>
      <div class="tripTools">
        ${button('tourSky','sunshine','時間和天氣')}
        ${button('tripBook','book','旅行手帳')}
        ${button('takePhoto','camera','拍照存入相簿')}
        ${button('tripMenu','menu','旅行選單')}
      </div>
    </div>
    <div id="stationActions">
      <button id="nearby" hidden></button>
      <div><button id="salute">${icon('people')}揮手</button><button id="goTrain" class="board">${icon('rail')}<span></span></button></div>
    </div>
    <button id="inviteRide">${icon('copy')}邀朋友上車</button>
    <button id="cancelWalk" hidden>${icon('close')}<span id="walkLabel"></span></button>`;
  $('map').append(hud);
  const panel=document.createElement('dialog');
  panel.id='tourPanel';
  panel.innerHTML='<div class="row"><h2></h2>'+button('closeTour','close','關閉')+'</div><div id="tourOptions"></div>';
  document.body.append(panel);
  const options=$('tourOptions');
  function menu(title){
    controls.stop();refresh();
    panel.querySelector('h2').textContent=title;
    options.replaceChildren();
    if(!panel.open)panel.showModal();
  }
  function option(symbol,caption,action,detail=''){
    const b=document.createElement('button');
    b.innerHTML=icon(symbol)+'<span></span><small></small>'+icon('arrow');
    b.querySelector('span').textContent=caption;
    b.querySelector('small').textContent=detail;
    b.onclick=()=>{panel.close();action();};
    options.append(b);
    return b;
  }
  $('closeTour').onclick=()=>panel.close();
  panel.onclick=e=>{
    if(e.target!==panel)return;
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
  };
  const shopName=()=>id==='6070'?'池上便當舖':'關山米舖';
  const label=k=>k==='shop'?shopName():places[k][0];
  function guide(){
    menu(names[id]+'站 · 散步導覽');
    options.insertAdjacentHTML('beforeend','<p>選一處帶路，途中拖動搖桿或轉頭就能自己走。</p>');
    for(const [key,[,symbol]] of Object.entries(places)){
      option(symbol,label(key),()=>walkTo(key),key==='vista'?'第二月台':key==='passage'?'往第二月台':key==='train'?'往'+names[next(id)]:'第一月台').dataset.place=key;
    }
  }
  function walkTo(key){
    rest=zoom=false;destination=key;
    view().reset();
    controls.follow(directions(motion.self,key));refresh();
  }
  function sky(){
    menu('窗外風景');
    for(const [key,name] of [['day','白天'],['sunset','黃昏'],['night','夜晚']]){
      option('sunshine',name,()=>{light=key;refresh();},light===key?'使用中':'').dataset.light=key;
    }
    for(const [key,name] of [['clear','無雨'],['rain','下雨']]){
      option('mountain',name,()=>{weather=key;refresh();},weather===key?'使用中':'').dataset.weather=key;
    }
  }
  async function inviteStation(){
    const url=new URL(location.href);
    url.search='';url.hash='station='+id;
    try{await navigator.clipboard.writeText(url.href);notice('已複製'+names[id]+'站連結，貼給朋友就能在月台碰面');}
    catch{window.prompt('複製連結邀朋友到月台',url.href);}
  }
  function more(){
    menu('旅行選單');
    option('shirt','換裝',()=>journal.open('wardrobe'));
    option('camera','相簿',()=>journal.open('album'));
    option('book','旅行手帳',()=>journal.open());
    option('sunshine','時間和天氣',sky);
    if(mode==='station'){
      if(!window.railPreview)option('copy','邀朋友到'+names[id]+'站',inviteStation);
      if(train)option('rail','自己開一班車',startTrain);
      option('compass','回到出發畫面',home).id='tripHome';
      option('flags','派對遊戲',party);
    }else option('rail','列車資訊與下車',()=>$('routeToggle').click());
  }
  function shop(){
    menu(shopName());
    const rice=id==='6050';
    options.insertAdjacentHTML('beforeend',`<div class="tripSnack ${rice?'rice':''}"><div></div><span></span><i></i></div>
      <h3>${rice?'現捏紫蘇飯糰':'木片排骨便當'}</h3>
      <p>${rice?'剛起鍋的米飯拌上紫蘇，外面裹一圈脆海苔。':'掀開木片盒蓋，滷香和熱氣一起冒上來。排骨底下還藏了一片醃蘿蔔。'}</p>`);
    option('lunch','坐下來嚐嚐',()=>{rest=true;notice(rice?'海苔還是脆的！':'最後一口飯也沾滿了滷汁。');refresh();});
  }
  function interact(){
    if(rest||zoom){rest=zoom=false;view().reset();refresh();return;}
    if(near==='stamp'){
      if(!journal.stamp(id))journal.open();
      stamp=true;
    }
    if(near==='hall'||near==='bench'){rest=near;controls.stop();view().reset();}
    if(near==='shop')shop();
    if(near==='passage')walkTo(motion.self.x<2.5?'vista':'train');
    if(near==='vista'){view().reset();zoom=true;}
    refresh();
  }
  function startTrain(){
    controls.stop();
    send({type:'drive',sys:'tra',from:id,to:next(id),explore:true});
  }
  function board(){
    if(!train)startTrain();
    else {controls.stop();send({type:'board',id:train.id});}
  }
  function stations(t){
    const p=motion.self;
    const d=(x,z)=>Math.hypot(x-p.x,z-p.z);
    const key=p.y<0?p.y< -3.6?'passage':'':d(-5,19)<2.6?'stamp':d(-5,25.5)<2.6?'bench':p.x< -7.5&&Math.abs(p.z-3)<2.35?'shop':
      d(-10.5,-5)<4.1?'hall':d(13.3,11)<2.65?'vista':'';
    if(key!==lastPlace){
      if(['shop','hall','passage','vista'].includes(key))journal.visit(id,key,label(key));
      lastPlace=key;
    }
    near=key;
    const guiding=controls.guiding;
    const action=rest?'起身':zoom?'收起望遠鏡':({stamp:stamp?'查看紀念章':'蓋紀念章',shop:'看看'+shopName(),bench:'坐下看火車',hall:'坐下候車',passage:p.x<2.5?'走去展望台':'走去乘車處',vista:'用望遠鏡看稻田'})[key];
    hud.toggleAttribute('data-rest',!!rest||zoom);
    $('nearby').hidden=!action||guiding;
    if(action)text('nearby',action);
    $('cancelWalk').hidden=!guiding;
    if(guiding)text('walkLabel','前往'+label(destination)+' · 停止');
    text('stopName',names[id]+'站');
    text('stopCount','導覽 · '+t.people.length+' 人');
    const waiting=trainDue>performance.now();
    $('goTrain').disabled=waiting;
    const caption=waiting?'列車進站中':train?'一起上車':'上車往'+names[next(id)];
    const s=$('goTrain').lastElementChild;
    if(s.textContent!==caption)s.textContent=caption;
  }
  function update({home,station,mine,trains,connected,broken,selected}){
    const stage=home?'home':station?'station':mine?.explore?'aboard':'';
    hud.hidden=!stage;
    const changed=mode!==stage||stage==='station'&&id!==station.id;
    if(changed){
      panel.close();lastPlace=near='';rest=zoom=stamp=false;
      clearTimeout(pending);
      mode=stage;hud.dataset.stage=stage;
      if(stage==='station'){
        id=station.id;
        trainDue=performance.now()+(matchMedia('(prefers-reduced-motion: reduce)').matches?0:4000);
        pending=setTimeout(refresh,4050);
      }else trainDue=0;
    }
    if(!mode)return {};
    $('front').hidden=mode!=='home';
    $('topTrip').hidden=mode==='home';
    $('stationActions').hidden=$('stationGuide').hidden=mode!=='station'||broken;
    $('inviteRide').hidden=!mine?.explore||!mine.docked||!!window.railPreview;
    $('cancelWalk').hidden=mode!=='station'||!controls.guiding;
    $('takePhoto').hidden=$('eye').hidden;
    if(broken&&!home&&station){
      $('stationActions').hidden=false;
      $('goTrain').disabled=false;
      $('goTrain').lastElementChild.textContent='重試 3D 畫面';
      $('salute').hidden=$('nearby').hidden=true;
      return {};
    }
    $('salute').hidden=false;
    if(home){
      id=selected;
      for(const b of hud.querySelectorAll('[data-stop]'))b.setAttribute('aria-pressed',String(b.dataset.stop===id));
      $('startTrip').disabled=!connected&&!broken;
      text('startLabel',broken?'重試 3D 畫面':connected?'走進'+names[id]+'站':view()?'正在連線…':'準備月台中…');
    }else{
      if(changed)journal.sync(motion.self);
      if(station){
        train=trains.find(t=>t.explore&&t.docked&&!t.closed&&t.from===id&&!t.away);
        stations(station);
      }
    }
    return {light,weather,rest,zoom,trainDue,village:mine?null:id,
      pitch:zoom?-.078:near==='stamp'&&destination==='stamp'&&!controls.guiding?-.24:undefined};
  }
  for(const b of hud.querySelectorAll('[data-stop]'))b.onclick=()=>choose(b.dataset.stop);
  $('startTrip').onclick=()=>enter(id);
  $('partyLink').onclick=party;
  $('tripMenu').onclick=more;
  $('tripBook').onclick=$('homeBook').onclick=()=>journal.open();
  $('tourSky').onclick=sky;
  $('goTrain').onclick=()=>$('eye').hidden?$('retryView').click():board();
  $('stationGuide').onclick=guide;
  $('cancelWalk').onclick=()=>{controls.stop();refresh();};
  $('salute').onclick=()=>send({type:'react',icon:'wave'});
  $('inviteRide').onclick=()=>$('shareTrip').click();
  $('nearby').onclick=interact;
  $('takePhoto').onclick=async()=>{
    const photo=view()?.capture();
    if(!photo){notice('等畫面準備好再拍一次');return;}
    hud.animate([{background:'#ffffffb8'},{background:'transparent'}],{duration:300});
    const caption=mode==='station'?names[id]+'站'+(places[near]?' · '+label(near):''):'花東縱谷線';
    await journal.photo(photo,caption);
  };
  return {journal,update,guide,get active(){return panel.open||journal.active;},
    hit(key){
      if(key==='train')board();
      else if(key===near)interact();
      else if(places[key])walkTo(key);
    },
    get resting(){return rest||zoom;},interact};
}
