// One private circuit and two short-address decoders. The simulation uses the
// same arc lengths, car spacing and coordinate system as the shared tabletop.
import {createLayout,tileLength,CAR_SPACING,MAX_CARS} from './layout.mjs?v=2027010501';

const tiles=createLayout(0).tiles;
const track=[];
let circumference=0;
for(const [exit,indices] of [
  ['E',[74,75,76,77,78,79,80,81]],['N',[82,70,58,46,34]],
  ['W',[22,21,20,19,18,17,16,15,14]],['S',[13,25,37,49,61]],['E',[73]]
]){
  for(const index of indices){
    track.push({index,exit,start:circumference});
    circumference+=tileLength(tiles[index]);
  }
}
const wrap=s=>s-circumference*Math.floor(s/circumference);
const startOf=i=>track.find(p=>p.index===i).start;
export const blocks=[74,77,80,58,21,18,15,37].map(index=>({index,start:startOf(index)}));
export const stations=[{name:'花谷',index:76},{name:'北岸',index:20}].map(station=>
  ({...station,center:startOf(station.index)+.5}));
const accel=1.48,brake=3.15,margin=.1;
const front=t=>(t.cars-1)*CAR_SPACING/2;
const end=t=>front(t)+.28;
const within=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const blockAt=s=>blocks.findLastIndex(b=>b.start<=wrap(s));
const safeSteps=n=>within(n,1,126);
const safeAddress=n=>within(n,1,127);

export function dccPose(train){
  const s=wrap(train.position+front(train));
  const {index,exit,start}=track.findLast(p=>p.start<=s);
  return {index,exit,progress:s-start};
}
export function createDCCState(saved){
  const prefs=Array.isArray(saved?.trains)?saved.trains:[];
  const addresses=prefs.map(t=>t?.address);
  const valid=addresses.length===2&&addresses.every(safeAddress)&&addresses[0]!==addresses[1];
  const trains=[0,1].map(i=>{
    const p=prefs[i]||{};
    return {
      address:valid?addresses[i]:[3,8][i],light:p.light!==false,reverse:p.reverse===true,
      cruise:safeSteps(p.cruise)?p.cruise:[93,68][i],
      delay:within(p.delay,0,60)?p.delay:0,
      dwell:within(p.dwell,1,60)?p.dwell:[5,3][i],stops:within(p.stops,0,3)?p.stops:[3,2][i],
      // The sensor centres the whole train, even with an even number of cars.
      cars:within(p.cars,1,MAX_CARS)?p.cars:3,
      position:i?startOf(21)+.75:1.05,step:0,speed:0,station:null,wait:0,blocked:false
    };
  });
  return {trains,light:within(saved?.light,0,2)?saved.light:1};
}
export function dccSettings(state){
  return {light:state.light,trains:state.trains.map(({address,light,reverse,cruise,delay,dwell,stops,cars})=>
    ({address,light,reverse,cruise,delay,dwell,stops,cars}))};
}
// Walk each covered block across the origin. A 12-car consist can reserve
// several blocks even when neither end of the train is in a middle one.
function reserve(t,result,padding=0){
  const reach=end(t)+padding;
  const last=blockAt(t.position+reach);
  for(let i=blockAt(t.position-reach);;i=(i+1)%blocks.length){
    if(result[i]!=null)return false;
    result[i]=t.address;
    if(i===last)return true;
  }
}
function fits(state,t,cars){
  if(!within(cars,1,MAX_CARS))return false;
  if(cars===t.cars)return true;
  if(t.step||t.speed||t.wait)return false;
  const occupied=[];
  reserve(state.trains.find(q=>q!==t),occupied);
  return reserve({...t,cars},occupied,margin);
}
function release(t){
  t.station=null;t.wait=0;t.blocked=false;
}
export function commandDCC(state,address,action,value){
  const t=state.trains.find(train=>train.address===address);
  if(!t)return false;
  switch(action){
    case 'start':
      if(!t.step&&!t.speed)t.wait=t.delay;
      t.step=t.cruise;
      break;
    case 'speed':
      if(!within(value,0,126))return false;
      if(t.station===null)t.wait=0;
      t.step=value;
      if(value)t.cruise=value;
      else release(t);
      break;
    case 'reverse':
      if(t.speed||t.step&&!t.blocked&&!t.wait)return false;
      t.reverse=!t.reverse;t.step=0;release(t);
      break;
    case 'F0':t.light=!t.light;break;
    case 'configure':
      if(!value||!safeAddress(value.address)||state.trains.some(q=>q!==t&&q.address===value.address)||
        !safeSteps(value.cruise)||!within(value.delay,0,60)||!within(value.dwell,1,60)||!within(value.stops,0,3)||
        value.cars!==undefined&&!fits(state,t,value.cars))return false;
      t.address=value.address;t.dwell=value.dwell;t.stops=value.stops;t.cruise=value.cruise;
      t.delay=value.delay;t.cars=value.cars??t.cars;
      if(t.step)t.step=t.cruise;
      if(t.station!==null&&!(t.stops&(1<<t.station)))release(t);
      break;
    default:return false;
  }
  return true;
}
export function emergencyDCC(state){
  for(const t of state.trains){t.speed=t.step=0;release(t);}
}
export function startDCC(state){
  for(const t of state.trains)commandDCC(state,t.address,'start');
}
export function dccOccupancy(state){
  const result=blocks.map(()=>null);
  for(const t of state.trains)reserve(t,result);
  return result;
}
function move(t,other,dt){
  if(t.wait>0){
    t.wait=Math.max(0,t.wait-dt);
    if(!t.wait)release(t);
    return;
  }
  if(!t.speed&&!t.step)return;
  const dir=t.reverse?-1:1;
  // Entering a protected block backwards means stopping at its far boundary.
  const index=blockAt(other.position-dir*end(other));
  const edge=blocks[(index+(t.reverse?1:0))%blocks.length].start;
  const clear=Math.max(0,wrap((edge-t.position)*dir)-end(t)-margin);
  let limit=clear,station=null;
  for(let i=0;i<stations.length;i++){
    if(!t.step||!(t.stops&(1<<i)))continue;
    const d=wrap((stations[i].center-t.position)*dir);
    if(d>1e-7&&d<limit){limit=d;station=i;}
  }
  const target=Math.min(t.step/126*2.15,Math.sqrt(2*brake*limit));
  t.speed+=Math.max(-brake*dt,Math.min(accel*dt,target-t.speed));
  const travel=t.speed*dt;
  t.blocked=false;
  if(travel+1e-8>=limit){
    t.position=station===null?wrap(t.position+dir*limit):stations[station].center;
    t.speed=0;
    if(station!==null){t.station=station;t.wait=t.dwell;}
    else t.blocked=!!t.step;
  }else t.position=wrap(t.position+dir*travel);
}
export function stepDCC(state,seconds){
  if(!Number.isFinite(seconds)||seconds<=0)return;
  const [a,b]=state.trains;
  // Reserve immediately after each movement. Opposing trains cannot claim
  // the same empty block even if both reach its boundaries in one frame.
  while(seconds>0){
    const dt=Math.min(.02,seconds);
    move(a,b,dt);move(b,a,dt);
    seconds-=dt;
  }
}

const saveKey='rail-play-dcc/1';
const names=['區間電車','柴油貨列'];
const addr=n=>String(n).padStart(2,'0');
const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
const headlight=icon('M14 5c8 0 9 14 0 14h-2V5zM3 7h5M2 12h6m-5 5h5');
const horn=icon('M3 10h5l7-5v14l-7-5H3zM18 9q3 3 0 6m2-9q5 6 0 12');
const settings=icon('M4 6h5m4 0h7M9 4h4v4H9zM4 12h10m4 0h2m-6-2h4v4h-4zM4 18h2m4 0h10M6 16h4v4H6z');
const tab=(_,i)=>`<button class="dcTab" data-train="${i}">
  <span class="dcNum"></span><span class="dcName">${names[i]}<small></small></span>
  <span class="dcSpeed"><b>0</b><small>km/h</small></span>
</button>`;
const marker=(_,i)=>`<button class="dcMark" data-train="${i}" hidden><span></span></button>`;
export function createDCC(parent,{sound=()=>{},asset,notify=()=>{}}={}){
  const d=document.createElement('dialog');
  d.id='modelDCC';d.setAttribute('aria-label','DCC 數位控制室');
  d.innerHTML=`
    <div class="dcHead">
      <button id="dcBack" aria-label="返回模型桌">${icon('M20 12H4m7-7-7 7 7 7')}</button>
      <strong>DCC <span>控制室</span></strong>
      <button id="dcLook"></button>
      <button id="dcFollow">跟拍</button>
      <button id="dcEStop">全車緊停</button>
    </div>
    <div class="dcStage">
      <canvas id="dcCanvas" aria-label="雙車閉塞環線，點位址選車，跟拍時滑動可轉動視角"></canvas>
      ${names.map(marker).join('')}
      <div id="dcMessage" role="status" hidden></div>
    </div>
    <div class="dcRack">
      <div class="dcRail"><span>閉塞</span>${blocks.map((b,i)=>'<i>'+(i+1)+'</i>').join('')}</div>
      <div class="dcTrains">${names.map(tab).join('')}</div>
      <div class="dcDial">
        <div class="dcRead"><b id="dcTarget"></b><span id="dcStops"></span></div>
        <div class="dcRow">
          <button id="dcMinus" aria-label="減一級">−</button>
          <input id="dcThrottle" type="range" min="0" max="126" step="1" value="0">
          <button id="dcPlus" aria-label="加一級">＋</button>
        </div>
      </div>
      <div class="dcRow dcKeys">
        <button id="dcReverse"></button>
        <button id="dcF0">${headlight} F0 車燈</button>
        <button id="dcF2">${horn} F2 鳴笛</button>
        <button id="dcGo"></button>
      </div>
      <div class="dcRow dcActions">
        <button id="dcSetup">${settings} 編組與設定</button>
        <button id="dcAll"></button>
      </div>
    </div>
    <dialog id="dcOptions" aria-labelledby="dcTitle">
      <form id="dcForm">
        <strong id="dcTitle" tabindex="-1" autofocus></strong>
        <label>編組 <small id="dcLimit"></small>
          <select name="cars" aria-label="編組輛數，含車頭">
            ${Array.from({length:MAX_CARS},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+' 輛</option>').join('')}
          </select>
        </label>
        <label>短位址 <small>1–127</small><input type="number" inputmode="numeric" name="address" min="1" max="127" required></label>
        <label>巡航速度 <small>1–126 級</small><input type="number" inputmode="numeric" name="cruise" min="1" max="126" required></label>
        <label>延遲發車 <small>0–60 秒</small><input type="number" inputmode="numeric" name="delay" min="0" max="60" required></label>
        <label>停站時間 <small>1–60 秒</small><input type="number" inputmode="numeric" name="dwell" min="1" max="60" required></label>
        <fieldset>
          <legend>感應器自動停站</legend>
          ${stations.map((station,i)=>'<label><input name="stop'+i+'" type="checkbox">'+station.name+'</label>').join('')}
        </fieldset>
        <p>環線分成 8 個閉塞區間。亮色代表有車占用，整列離開後才放行下一列。</p>
        <div class="dcRow dcActions">
          <button type="button" id="dcCancel">取消</button>
          <button type="submit" id="dcSave">儲存設定</button>
        </div>
      </form>
    </dialog>`;
  parent.append(d);
  const $=id=>d.querySelector('#dc'+id),form=$('Form'),options=$('Options');
  const markers=[...d.querySelectorAll('.dcMark')],tabs=[...d.querySelectorAll('.dcTab')];
  const lights=[...d.querySelectorAll('.dcRail i')],throttle=$('Throttle');
  let state,view,selected=0,following=false,frame,idle,last,lastPanel,messageTimer,hornTimer,failed=false;
  const train=()=>state.trains[selected];
  function save(){
    try{localStorage.setItem(saveKey,JSON.stringify(dccSettings(state)));}
    catch{message('儲存空間無法使用，設定只在本次有效。');}
  }
  function message(text,time=2200){
    const el=$('Message');
    clearTimeout(messageTimer);el.textContent=text;el.hidden=!text;
    if(time)messageTimer=setTimeout(()=>{el.hidden=true;},time);
  }
  const opposed=()=>state.trains[0].reverse!==state.trains[1].reverse&&state.trains.every(t=>t.blocked&&!t.speed);
  function panel(taken){
    const t=train();
    d.dataset.train=selected;
    d.dataset.light=state.light;
    for(let i=0;i<2;i++){
      const q=state.trains[i],tab=tabs[i],marker=markers[i],label=addr(q.address);
      tab.setAttribute('aria-pressed',String(i===selected));
      marker.setAttribute('aria-pressed',String(i===selected));
      marker.setAttribute('aria-label','選擇 '+label+' '+names[i]);
      tab.querySelector('.dcNum').textContent=marker.firstChild.textContent=label;
      tab.querySelector('b').textContent=Math.round(q.speed*40);
      tab.querySelector('.dcName small').textContent=q.wait?(stations[q.station]?.name||'發車')+' '+Math.ceil(q.wait)+' 秒':
        q.blocked?(opposed()?'相向停車':'等候放行'):q.step?(q.reverse?'反向':'正向')+' '+q.step+' 級':q.speed?'減速中':'已停車';
      tab.classList.toggle('dcWaiting',q.blocked);
    }
    for(let i=0;i<lights.length;i++){
      const number=taken[i];
      lights[i].dataset.train=state.trains.findIndex(q=>q.address===number);
      lights[i].setAttribute('aria-label','第 '+(i+1)+' 區 '+(number?'位址 '+number:'空閒'));
    }
    const stationsOn=stations.filter((s,i)=>t.stops&(1<<i)).map(s=>s.name);
    $('Stops').textContent=stationsOn.length?stationsOn.join('、')+'停 '+t.dwell+' 秒':'通過各站';
    $('Target').textContent=addr(t.address)+' 號 · '+t.cars+' 輛 · '+t.step+' 級';
    throttle.setAttribute('aria-label',names[selected]+'速度級位');
    if(Number(throttle.value)!==t.step)throttle.value=t.step;
    throttle.style.setProperty('--fill',t.step/126*100+'%');
    $('Minus').disabled=t.step<=0;$('Plus').disabled=t.step>=126;
    $('Look').textContent=['白天','黃昏','夜晚'][state.light];
    $('Follow').textContent=following?'全桌':'跟拍';
    $('Reverse').textContent=t.reverse?'← 反向':'正向 →';
    $('Reverse').setAttribute('aria-pressed',String(t.reverse));
    $('F0').setAttribute('aria-pressed',String(t.light));
    $('F2').classList.toggle('dcHorn',markers[selected].classList.contains('dcHorn'));
    $('Go').textContent=opposed()?'換向發車':t.step?'停車':'發車';
    $('All').textContent=state.trains.every(q=>q.step)?'雙車停車':'雙車自動發車';
    sound.scene?.('train',options.open?0:Math.max(...state.trains.map(q=>q.speed*40)));
  }
  function wake(){
    clearTimeout(idle);
    if(d.open&&!frame&&!failed&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function refresh(){
    panel(dccOccupancy(state));wake();
  }
  function tick(now){
    frame=0;
    if(!view||document.hidden||failed)return;
    const elapsed=last?Math.min(.25,(now-last)*.001):0;last=now;
    const held=opposed();
    if(!options.open)stepDCC(state,elapsed);
    if(!held&&opposed())message('兩車相向停車 · 選一列按「換向發車」',6200);
    const taken=dccOccupancy(state);
    if(now-lastPanel>100){panel(taken);lastPanel=now;}
    const changing=view.draw(state,taken,selected,following,now);
    const rolling=state.trains.some(t=>t.speed||t.step&&!t.wait&&!t.blocked);
    if(!options.open&&(rolling||changing))wake();
    else if(!options.open&&state.trains.some(t=>t.wait))idle=setTimeout(wake,110);
    else{last=0;panel(taken);}
  }
  function command(action,value){
    if(!commandDCC(state,train().address,action,value))return false;
    refresh();return true;
  }
  function speed(value){
    command('speed',value);
    if(value&&train().blocked)message('前方區段有車，等候放行。');
  }
  for(const button of [...markers,...tabs])button.onclick=()=>{
    selected=Number(button.dataset.train);sound('detent');refresh();
  };
  throttle.oninput=()=>speed(Number(throttle.value));
  throttle.onchange=()=>{save();sound('detent');};
  $('Plus').onclick=()=>{speed(train().step+1);save();};
  $('Minus').onclick=()=>{speed(train().step-1);save();};
  $('Reverse').onclick=()=>{
    if(!command('reverse')){message('先停車，速度歸零後再換方向。');return;}
    sound('detent');save();
  };
  $('F0').onclick=()=>{command('F0');save();sound('detent');};
  $('F2').onclick=()=>{
    const b=$('F2'),m=markers[selected];
    clearTimeout(hornTimer);sound('horn');message(addr(train().address)+' 號 · 鳴笛',1050);
    markers.forEach(el=>el.classList.remove('dcHorn'));
    m.classList.add('dcHorn');b.classList.add('dcHorn');
    hornTimer=setTimeout(()=>{m.classList.remove('dcHorn');b.classList.remove('dcHorn');},730);
  };
  $('Go').onclick=()=>{
    if(opposed()){
      if(!command('reverse'))return;
      command('start');save();message(addr(train().address)+' 號已換向，路線淨空後另一列會續行。',3400);
    }else if(train().step)speed(0);
    else command('start');
    sound('detent');
  };
  $('All').onclick=()=>{
    if(state.trains.every(q=>q.step)){
      for(const t of state.trains)commandDCC(state,t.address,'speed',0);
    }else{
      startDCC(state);message('亮色區段有車占用，後車會自動停等。',3600);
    }
    sound('detent');refresh();
  };
  $('EStop').onclick=()=>{
    emergencyDCC(state);refresh();sound('detent');message('已緊急停止兩列車');
  };
  $('Look').onclick=()=>{state.light=(state.light+1)%3;refresh();save();};
  $('Follow').onclick=()=>{
    following=!following;
    if(following)message('拖曳轉動視角，雙指縮放',1700);
    else message('');
    refresh();
  };
  $('Setup').onclick=()=>{
    const t=train(),cars=form.elements.cars;
    $('Title').textContent=names[selected]+' · 位址 '+addr(t.address);
    for(const key of ['address','delay','dwell','cruise','cars'])form.elements[key].value=t[key];
    cars.disabled=!!(t.speed||t.step||t.wait);
    for(const opt of cars.options)opt.disabled=!fits(state,t,Number(opt.value));
    $('Limit').textContent=cars.disabled?'停穩後可調整':cars.options[MAX_CARS-1].disabled?'鄰車占用，長度受限':'含車頭';
    form.elements.address.setCustomValidity('');
    for(let i=0;i<stations.length;i++)form.elements['stop'+i].checked=!!(t.stops&(1<<i));
    options.showModal();options.scrollTop=0;sound.scene?.('train',0);
  };
  form.elements.address.oninput=()=>form.elements.address.setCustomValidity('');
  form.onsubmit=e=>{
    e.preventDefault();
    const data=new FormData(form);
    const config={address:Number(data.get('address')),cars:Number(form.elements.cars.value),dwell:Number(data.get('dwell')),cruise:Number(data.get('cruise')),delay:Number(data.get('delay')),
      stops:Number(data.has('stop0'))+2*Number(data.has('stop1'))};
    if(!command('configure',config)){
      form.elements.address.setCustomValidity('另一列車正在使用這個位址。');
      form.elements.address.reportValidity();return;
    }
    options.close();save();sound('detent');
  };
  $('Cancel').onclick=()=>options.close();
  options.onclose=()=>{last=0;wake();};
  function visible(){
    last=0;
    if(document.hidden)sound.scene?.('train',0);
    else wake();
  }
  function close(){
    if(!d.open)return;
    if(options.open)options.close();
    save();cancelAnimationFrame(frame);clearTimeout(idle);frame=0;
    document.removeEventListener('visibilitychange',visible);
    clearTimeout(messageTimer);clearTimeout(hornTimer);
    sound.scene?.('train',0);view?.dispose();view=null;
    d.close();parent.dispatchEvent(new Event('modelreturn'));
  }
  $('Back').onclick=close;
  d.oncancel=e=>{if(e.target===d){e.preventDefault();close();}};
  d.onkeydown=e=>{
    e.stopPropagation();
    if(options.open||e.repeat)return;
    const key={h:'F2',r:'Reverse',l:'F0',F2:'F2',Escape:null}[e.key];
    if(typeof key==='string'){e.preventDefault();$(key).click();}
  };
  async function open(){
    if(d.open)return;
    let saved;
    try{saved=JSON.parse(localStorage.getItem(saveKey));}catch{}
    state=createDCCState(saved);
    failed=false;selected=lastPanel=last=0;following=false;
    const canvas=$('Canvas').cloneNode(false);$('Canvas').replaceWith(canvas);
    for(const el of [...markers,$('F2')])el.classList.remove('dcHorn');
    markers.forEach(m=>m.hidden=true);
    d.showModal();message('準備模型室…',0);
    panel(dccOccupancy(state));
    document.addEventListener('visibilitychange',visible);
    try{
      const {createDCCView}=await import('./model-dcc-view.mjs?v=2027010501');
      if(!d.open||!canvas.isConnected)return;
      view=createDCCView(canvas,{asset,sound,markers,wake,failed(lost){
        failed=lost;last=0;message(lost?'畫面中斷，正在恢復…':'',0);
        if(lost)sound.scene?.('train',0);else wake();
      }});
      message('');wake();
    }catch(error){
      if(d.open&&canvas.isConnected){
        close();notify('DCC 畫面無法開啟，請重新整理後再試。');console.error(error);
      }
    }
  }
  return {open,close};
}
