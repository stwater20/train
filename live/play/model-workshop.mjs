// The miniature catalogue uses the same names and colours as the pieces on
// the board. The consist is a local draft until the engineer couples it.
import {autoIndex} from './layout.mjs?v=2027010302';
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
export function sprite(k){
  const paint={
    electric:'<path fill="#fff2ce" d="M4 20 7 8h29v12z"/><path fill="#386072" d="M8 10h6v5H7zm10 0h14v5H18z"/><path stroke="#e05c35" d="M6 18h30"/>',
    steam:'<path fill="#2b3a3d" d="M3 20V11h4V5h5v6h11V5h12v15z"/><path d="M21 4h16M3 20h34" stroke="#efb14b"/><path fill="#ffc976" d="M26 8h5v6h-5z"/>',
    diesel:'<path fill="#e89639" d="M3 20V8h14v4h20v8z"/><path fill="#47737d" d="M6 10h7v5H6z"/><path d="M20 15h14"/>',
    coach:'<path fill="#ffeac2" d="M3 20V8h34v12z"/><path fill="#437683" d="M6 10h28v5H6z"/><path stroke="#e5763a" d="M3 18h34"/>',
    container:'<path fill="#c25a3d" d="M4 7h32v13H4z"/><path stroke="#924434" d="M9 9v9m5-9v9m6-9v9m6-9v9m5-9v9"/>',
    tank:'<rect x="3" y="8" width="34" height="12" rx="6" fill="#a6c6c4"/><path d="M16 5h8v3h-8zm-6 3v12M30 8v12"/>'
  };
  return '<svg viewBox="0 0 40 26" aria-hidden="true" stroke="#102834" fill="#23343c" stroke-width="1.6"><path d="M1 21h38"/><circle cx="9" cy="22" r="3"/><circle cx="31" cy="22" r="3"/>'+paint[k]+'</svg>';
}
export function createWorkshop({root,action,owner,notify,show,select,works,plan}){
  let state,mode,draft,saveToGarage;
  const depot=document.createElement('dialog');
  depot.id='modelDepotPanel';
  depot.setAttribute('aria-label','車輛編組');
  depot.innerHTML='<div class="mtTitle">車輛編組<button id="modelDepotClose">關閉</button></div>'+
    '<div id="modelFormation"></div><div id="modelDepotTip"></div>'+
    '<div class="mtStockList">'+Object.keys(names).map(k=>'<button data-car="'+k+'">'+sprite(k)+names[k]+'</button>').join('')+
    '</div><button id="modelCouple">套用編組</button>';
  root.append(depot);
  function refresh(){
    const ok=!!saveToGarage||owner()&&!state?.speed&&!state?.level;
    $('Formation').innerHTML=draft.map((k,i)=>'<button aria-label="'+(i?'移除':'車頭')+names[k]+'" '+(i?'':'disabled')+'>'+sprite(k)+(i?'×':'')+'</button>').join('');
    Array.from($('Formation').children).forEach((b,i)=>{if(i)b.onclick=()=>{draft.splice(i,1);refresh();};});
    $('DepotTip').textContent=ok?draft.length+' / 5 輛　點上方車廂可解聯':owner()?'請先停穩再套用編組':'駕駛可套用編組';
    $('Couple').disabled=!ok;
    for(const b of depot.querySelectorAll('[data-car]')){
      const k=b.dataset.car;
      b.setAttribute('aria-pressed',String(k===draft[0]));
      b.disabled=draft.length>=5&&['coach','container','tank'].includes(k);
    }
  }
  for(const b of depot.querySelectorAll('[data-car]'))b.onclick=()=>{
    const k=b.dataset.car;
    if(['electric','diesel','steam'].includes(k))draft[0]=k;
    else if(draft.length<5)draft.push(k);
    refresh();
  };
  function compose(consist,save){
    saveToGarage=save;
    draft=consist.slice();
    $('Couple').textContent=save?'存入我的車庫':'套用編組';
    refresh();depot.showModal();
  }
  $('Depot').onclick=()=>{if(state)compose(state.consist||['electric','coach','coach']);};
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
