// The miniature catalogue uses the same names and colours as the pieces on
// the board. The consist is a local draft until the engineer couples it.
import {autoIndex,MAX_CARS} from './layout.mjs?v=2027010501';
import {collectionBoxes} from './model-boxes.mjs?v=2027010404';
const $=key=>document.getElementById('model'+key);
const symbols={
  Scene:['造景','M3 20h18M6 20v-7M2 13l4-10 4 10H2m9 7V9l5-4 5 4v11m-6 0v-6h3v6'],
  Works:['作品','M2 6h8l2 3h10v11H2zM2 8V4h8l2 2h8v3'],
  Depot:['編組','M3 16V6h7v10H3zm11 0V6h7v10h-7zM10 12h4M5 19h3m8 0h3'],
  Dispatch:['調度','M9 15h6q2 0 2-3V5q0-3-3-3h-4Q7 2 7 5v7q0 3 2 3zm3 0v6m-4 0h8M11 6h2m-2 5h2'],
  Engineering:['工程','M2 20V8l5-4h10l5 4v12M2 12h20M6 12v8m12-8v8M7 4v8l5-8 5 8V4'],
  home:['住宅','M2 11 12 3l10 8M5 9v12h14V9m-9 12v-7h4v7'],
  shop:['商店','M4 20v-9m16 0v9H4m2-16h12l4 6H2zm3 1-2 5m8-5 2 5M8 20v-6h4v6'],
  trees:['樹林','M2 17l6-14 6 14H2m6 0v4m5-10 4-8 5 13h-6m1 0v5'],
  station:['車站','M2 9l10-6 10 6H2m3 0v10m14 0v10V9M2 20h20M9 12h6v4H9z'],
  field:['稻田','M2 20h20M5 17 8 6h8l3 11m-7 0V6M7 10h10m-11 4h12'],
  clear:['移除','M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4 0v-7'],
  bridge:['高架橋','M1 17l6-6h10l6 6m-16-6v9m10-9v9M2 12l5-5h10l5 5'],
  tunnel:['隧道','M3 21V12a9 9 0 1 1 18 0v9h-4v-9a5 5 0 0 0-10 0v9H3m7-1 2-5 2 5'],
  turntable:['轉車台','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM4 16 16 4M8 20 20 8'],
  rotate:['轉向','M4 9a8 8 0 1 1 1 9M4 3v6h6'],
  Double:['複線','M2 9q0-4 4-4h12q4 0 4 4v6q0 4-4 4H6q-4 0-4-4zM6 9h12v6H6z'],
  signal:['號誌','M8 14V3h8v11H8m4 0v7m-4 0h8M12 6h.1m-.1 5h.1'],
  auto:["放貨車",'M4 16V6q0-3 8-3t8 3v10H4m0-6h16m-8 1V4M7 19l-3 3m13-3 3 3m-11-2h6'],
  Express:['自動發車','M3 3v18l12-9zM20 3v18'],
  back:['返回','M3 12h18M10 5l-7 7 7 7']
};
function part(name){
  const [title,d]=symbols[name];
  return '<button id="model'+name+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg><small>'+title+'</small></button>';
}
const groups={
  Scene:['home','shop','trees','station','field','clear'],
  Engineering:['Double','bridge','tunnel','turntable','rotate'],
  Dispatch:['Express','auto','signal']
};
const tips={home:'點空地蓋住宅',shop:'點空地蓋商店',trees:'點空地種樹',station:'點鐵軌旁的空地',field:'點空地開闢稻田',
  clear:'點自製景物移除',bridge:'點三格直軌的中間',tunnel:'點直軌裝卸隧道',turntable:'點直軌裝卸轉車台',
  rotate:'空台或單輛停穩後轉向',signal:'點直軌切換自動、紅燈、拆除',auto:'點空軌放自動貨車'};
export const cabinet=['Depot','Scene','Engineering','Dispatch','Works'].map(part).join('');
export const trays=Object.entries(groups).map(([k,tools])=>
  '<div class="mtRack mtTray" id="model'+k+'Rack" hidden>'+part('back').replace('modelback','modelBack'+k)+tools.map(part).join('')+'</div>').join('');

const names={electric:'電車',steam:'蒸汽',diesel:'柴油',coach:'客車',container:'貨櫃',tank:'油罐'};
const engines=['electric','steam','diesel'],wagons=['coach','container','tank'];
const hex=n=>'#'+n.toString(16).padStart(6,'0');
// A car is shown in the same livery in the garage, the draft and the parts tray.
export function sprite(k,color){
  const livery=collectionBoxes[color-1]?.livery;
  const body=livery?hex(livery.body):k==='steam'?'#364950':k==='diesel'?'#eda342':'#fff1d5';
  const stripe=livery?hex(livery.accent):k==='steam'?'#ffc564':'#e56132';
  const roof=livery?hex(livery.roof):'#8da1a0';
  const paint={
    electric:'<path fill="'+body+'" d="M4 23v-6l4-8h48v14z"/><path fill="'+roof+'" d="M8 9l3-2h43l2 2z"/><path d="m28 7 6-4h7m-7 0 5 4" stroke="#b3c8c4"/><path fill="#365364" d="M9 12h8v5H7zM22 12h8v5h-8zM34 12h8v5h-8zM46 12h6v5h-6z"/><path stroke="'+stripe+'" stroke-width="2.5" d="M6 20h49"/>',
    steam:'<path fill="'+body+'" d="M5 23V12h5V5h5v7h8V8h6v4h7V6h19v17Z"/><path d="M35 5h21M5 19h49M9 5h7" stroke="'+stripe+'" stroke-width="2"/><path fill="#ffdb8a" d="M41 9h9v7h-9z"/><path fill="#43535a" d="M19 23a5 5 0 1 0 10 0a5 5 0 1 0-10 0M30 23a5 5 0 1 0 10 0a5 5 0 1 0-10 0"/><path d="M13 24h22" stroke="#bfc9c4"/>',
    diesel:'<path fill="'+body+'" d="M4 23V13h6V7h19v6h27v10Z"/><path fill="'+roof+'" d="M8 5h23v3H8z"/><path fill="#3d646f" d="M13 10h5v5h-5zM21 10h5v5h-5z"/><path d="M34 16h15M34 18h15"/><path stroke="'+stripe+'" stroke-width="2" d="M5 21h49"/>',
    coach:'<path fill="'+body+'" d="M3 23V9h54v14z"/><path fill="'+roof+'" d="M3 9q2-3 5-3h44q3 0 5 3z"/><path fill="#436677" d="M7 12h6v5H7zM17 12h6v5h-6zM27 12h6v5h-6zM37 12h6v5h-6zM47 12h6v5h-6z"/><path stroke="'+stripe+'" stroke-width="2.5" d="M4 20h52"/>',
    container:'<path fill="#cb623f" d="M4 7h25v16H4z"/><path fill="#a14b43" d="M31 7h25v16H31z"/><path stroke="#773839" d="M9 10v10m5-10v10m5-10v10m5-10v10m12-10v10m5-10v10m5-10v10m5-10v10"/><path stroke="#ffc587" d="M6 9h21m6 0h21"/>',
    tank:'<path fill="#829f9d" d="M24 4h12v6H24z"/><rect x="4" y="8" width="52" height="15" rx="7.5" fill="#aacbc8"/><path d="M10 11h40" stroke="#e1f4e8" stroke-width="2"/><path d="M15 8v15M45 8v15M26 10v12m7-12v12m-7-9h7m-7 4h7"/>'
  };
  return '<svg viewBox="0 0 60 32" aria-hidden="true"><g fill="#26353c" stroke="#10242b" stroke-width="1.4"><path d="M1 23h58v2H1z"/>'+
    [9,16,44,51].map(x=>'<circle cx="'+x+'" cy="26" r="3.4" stroke="#809695"/>').join('')+paint[k]+'</g></svg>';
}
export function createWorkshop({root,action,owner,notify,show,select,works,plan,sound}){
  let state,mode,draft,saveToGarage,color,nextCar;
  const depot=document.createElement('dialog');
  depot.id='modelDepotPanel';
  depot.setAttribute('aria-labelledby','modelDepotTitle');
  const choices=(text,list)=>'<div class="mtStockList" role="group" aria-label="'+text+'">'+
    list.map(k=>'<button data-car="'+k+'"><span>'+names[k]+'</span></button>').join('')+'</div>';
  depot.innerHTML=`
    <div class="mtTitle"><strong id="modelDepotTitle"></strong><span id="modelDepotCount" aria-live="polite"></span><button id="modelDepotClose">關閉</button></div>
    <div class="mtDraft">
      <div id="modelFormation" role="group" aria-label="編組預覽"></div>
      <div class="mtLength" role="group" aria-label="調整列車長度">
        <button id="modelShorter" aria-label="移除最後一輛">−</button>
        ${[3,6,8,MAX_CARS].map(n=>'<button data-cars="'+n+'">'+n+' 輛</button>').join('')}
        <button id="modelLonger">＋</button>
      </div>
      <p id="modelDepotTip" role="status"></p>
    </div>
    <div class="mtParts">
      <strong>換車頭</strong>${choices('更換車頭',engines)}
      <strong>加車廂</strong>${choices('加掛車廂',wagons)}
      <button id="modelCouple"></button>
    </div>`;
  root.append(depot);
  function refresh(){
    const ok=!!saveToGarage||owner()&&!state?.speed&&!state?.level;
    const n=draft.length,full=n>=MAX_CARS;
    $('DepotCount').textContent=n+' / '+MAX_CARS+' 輛';
    $('Formation').innerHTML=Array.from({length:MAX_CARS},(_,i)=>{
      const k=draft[i],number=String(i+1).padStart(2,'0');
      if(!k)return '<span aria-hidden="true">'+number+'</span>';
      const label=i?'移除第 '+(i+1)+' 輛'+names[k]:names[k]+'車頭';
      return '<button aria-label="'+label+'" '+(i?'data-remove="'+i+'"':'disabled')+'><small>'+number+
        (i?'<b>×</b>':'')+'</small>'+sprite(k,color)+'</button>';
    }).join('');
    $('DepotTip').textContent=ok?(full?'已滿編，點車廂可解聯。':'點車廂可解聯，＋ 加掛'+names[nextCar]+'。'):
      owner()?'請先停穩再套用編組。':'只有駕駛能套用編組。';
    $('Couple').disabled=!ok;
    $('Shorter').disabled=n===1;
    $('Longer').disabled=full;
    $('Longer').setAttribute('aria-label','加掛一輛'+names[nextCar]);
    for(const b of depot.querySelectorAll('[data-cars]'))b.setAttribute('aria-pressed',String(+b.dataset.cars===n));
    for(const b of depot.querySelectorAll('[data-car]')){
      const k=b.dataset.car;
      if(engines.includes(k))b.setAttribute('aria-pressed',String(k===draft[0]));
      else b.disabled=full;
    }
  }
  function resize(n){
    while(draft.length<n)draft.push(nextCar);
    draft.length=n;
    sound('click');refresh();
  }
  $('Formation').onclick=e=>{
    const b=e.target.closest('[data-remove]');
    if(!b)return;
    const i=+b.dataset.remove;
    draft.splice(i,1);sound('click');refresh();
    if(e.detail===0)($('Formation').children[Math.min(i,draft.length-1)]?.closest('[data-remove]')||$('Longer')).focus();
  };
  $('Shorter').onclick=()=>resize(draft.length-1);
  $('Longer').onclick=()=>resize(draft.length+1);
  for(const b of depot.querySelectorAll('[data-cars]'))b.onclick=()=>resize(+b.dataset.cars);
  for(const b of depot.querySelectorAll('[data-car]'))b.onclick=()=>{
    const k=b.dataset.car;
    if(engines.includes(k))draft[0]=k;
    else{nextCar=k;draft.push(k);}
    sound('click');refresh();
  };
  function compose(consist,save,paint){
    saveToGarage=save;
    color=paint;
    draft=consist.slice();
    nextCar=draft[1]?draft.at(-1):'coach';
    $('DepotTitle').textContent=save?'新增編組':'編組 '+String((state?.key??0)+1).padStart(2,'0')+' 號';
    $('Couple').textContent=save?'存入我的車庫':'套用到桌上列車';
    for(const b of depot.querySelectorAll('[data-car]')){
      const k=b.dataset.car;
      b.innerHTML=sprite(k,color)+'<span>'+(engines.includes(k)?'':'＋')+names[k]+'</span>';
    }
    refresh();depot.showModal();
  }
  $('Depot').onclick=()=>{if(state)compose(state.consist,null,state.paint);};
  $('DepotClose').onclick=()=>depot.close();
  depot.onkeydown=e=>e.stopPropagation();
  $('Couple').onclick=()=>{
    depot.close();
    if(saveToGarage)saveToGarage(draft.slice());
    else action('consist',{consist:draft.slice()});
  };
  $('Works').onclick=works;
  for(const [name,items] of Object.entries(groups)){
    $(name).onclick=()=>show(name);
    $('Back'+name).onclick=()=>show('Gear');
    for(const k of items)if(tips[k])$(k).onclick=()=>select(k);
  }
  $('Double').onclick=plan;
  $('Express').onclick=()=>{
    if(!owner()||!state)return;
    if(state.auto)return action('autoOff');
    const index=autoIndex(state);
    if(index<0)return notify('請先鋪設能容納自動貨車的軌道');
    action('auto',{index});
  };
  return {
    compose,close(){depot.close();},
    paint(l,tab,key,planning){
      const old=state;state=l;mode=tab;
      if(depot.open&&saveToGarage&&!l?.myId)depot.close();
      if(depot.open&&!saveToGarage&&(old?.driver!==l?.driver||!!(old?.speed||old?.level)!==!!(l?.speed||l?.level)))refresh();
      for(const [name,items] of Object.entries(groups)){
        $(name+'Rack').hidden=tab!==name||planning;
        for(const k of items)if(tips[k])$(k).setAttribute('aria-pressed',String(key===k));
      }
      $('Express').disabled=!owner();
      $('Express').querySelector('small').textContent=l?.auto?'收回列車':'自動發車';
      $('auto').disabled=!owner()||!!l?.auto;
      if(!planning&&Object.hasOwn(groups,mode)){
        $('Tip').textContent=tips[key]||(mode==='Scene'?'選景物，再點空地':mode==='Engineering'?'再點同格可拆卸':
          l?.auto?(l.auto.waiting?'自動貨車等候放行':l.auto.blocked?'自動貨車已停駛':'自動貨車行駛中'):'自動選位或手動放車');
      }
    },
    choose(index,key){
      if(!state||!Object.hasOwn(tips,key))return false;
      if(mode==='Scene')action('decor',{index,kind:key==='clear'?'':key,expected:state.decor?.[index]??null});
      else if(mode==='Engineering'&&key!=='rotate')action('structure',{index,kind:key});
      else action(key,{index});
      return true;
    }
  };
}
