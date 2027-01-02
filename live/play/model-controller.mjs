// The model railway accessories share the same rails, locomotive and driver as
// the cab. A kit stays local until the builder confirms its footprint.
import {createWorkshop,cabinet,trays} from './model-workshop.mjs?v=2027010501';
import {TURNOUTS,doublePlan,doubleReason,sidingPlan,sidingReason,occupied} from './layout.mjs?v=2027010501';

const $=id=>document.getElementById('model'+id);
const text=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v;};
const press=(id,yes)=>$(id).setAttribute('aria-pressed',String(!!yes));
const art={
  Track:'M9 3 5 21m10-18 4 18M7 6h10M5 11h14M4 16h16M2 21h20',
  Points:'M7 21V3M7 18C7 10 18 10 18 3M4 7h6M4 13h6M4 19h6M13 6l6 3',
  Gear:'M2 7h20v13H2zM8 7V4h8v3M2 12h20M10 11v3h4v-3',
  Control:'M5 19a10 10 0 1 1 14 0M16 7l-4 5M4 12h2m6-8v2m6 6h2M8 20h8M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  rotate:'M4 9a8.5 8.5 0 1 1 1 9M4 3v6h6',
  flip:'M12 3v18M8 7 2 17h6zM16 7l6 10h-6z',
  switch:'M4 19h16v3H4zM9 19l6-10M18 6a3.4 3.4 0 1 0-6.8 0A3.4 3.4 0 0 0 18 6ZM4 11l-2-3 4-1M3 8a15 15 0 0 1 6-4',
  sensor:'M5 4C1 8 1 13 5 17M19 4c4 4 4 9 0 13M8 7q-4 3 0 7m8-7q4 3 0 7M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM12 12v8M8 21h8',
  siding:'M1 7h22M4 7c4 0 1 10 6 10h4c5 0 2-10 6-10M1 4v6m22-6v6',
  arrow:'M4 12h16m-5-5 5 5-5 5'
};
function svg(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+art[name]+'"/></svg>';
}
export const tabs='<div class="mtTabs" role="group" aria-label="模型零件與行車">'+
  [['Track','軌道'],['Points','道岔'],['Gear','工坊'],['Control','控制']].map(([id,title])=>
    '<button id="modelTab'+id+'">'+svg(id)+title+'</button>').join('')+'</div>';

function train(freight){
  return '<svg class="mtStock" viewBox="0 0 68 28" aria-hidden="true"><g stroke="#081e27" stroke-width="1.5" fill="#1b3644">'+
    '<path d="M1 21h66"/>'+[9,20,47,58].map(x=>'<circle r="3.2" cy="22" cx="'+x+'"/>').join('')+
    (freight?'<path fill="#e79a3b" d="M3 19V7h12v5h13v7z"/><path fill="#5bb7cf" d="M6 9h6v5H6z"/><path fill="#c85c42" d="M34 6h30v13H34z"/><path d="M38 9v7m5-7v7m5-7v7m5-7v7m5-7v7" stroke="#853b2e"/>':
    '<path fill="#fff0c9" d="M3 19 5 8q0-4 6-4h20v15zm31 0V4h25q5 0 5 6v9z"/><path fill="#327381" d="M6 8h6v5H6zm10 0h11v5H16zm22 0h10v5H38zm14 0h9v5h-9z"/><path stroke="#e06634" stroke-width="3" d="M4 17h26m5 0h28"/>')+
    '</g></svg>';
}
export const accessories=`
  <div class="mtRack mtPoints" id="modelPointsRack" hidden>
    <button id="modelSiding">${svg('siding')}<small>待避線</small></button>
    <button id="modelSwitch">${svg('switch')}<small>扳道岔</small></button>
    <button id="modelPoint"><span id="modelPointShape"></span><small>鋪單岔</small></button>
    <button id="modelRotate" aria-label="順時針轉九十度">${svg('rotate')}<small>旋轉</small></button>
    <button id="modelHand" aria-label="切換左右開道岔">${svg('flip')}<small>左右</small></button>
  </div>
  <div id="modelPlan" class="mtRack" hidden>
    <button id="modelUndoPlan">取消</button>
    <button id="modelBuild">${svg('siding')}裝上待避線</button>
  </div>
  <div class="mtRack" id="modelGearRack" hidden>
    <button id="modelSensor">${svg('sensor')}<small>感應器</small></button>
    <button id="modelPassenger">${train(false)}<small>客車</small></button>
    <button id="modelFreight">${train(true)}<small>貨車</small></button>
    ${cabinet}
  </div>
  ${trays}
  <div id="modelControlRack" hidden>
    <div class="mtRegulator">
      <div class="mtLCD"><small>設定時速</small><strong id="modelSet">0</strong><small>km/h</small></div>
      <div id="modelDial" tabindex="0" role="slider" aria-label="速度旋鈕，順時針加速" aria-valuemin="0" aria-valuemax="86" aria-valuenow="0">
        <i class="mtTick"></i><i class="mtRotor"></i>
      </div>
    </div>
    <button id="modelRouteSwitch" aria-label="道岔遙控開關">
      <span id="modelRouteLabel">道岔</span><i class="mtRocker"></i>
    </button>
  </div>`;

// The dead zone around the axle keeps taps at the centre from causing
// full power. The end stops cannot wrap across the gap at six o'clock.
function rotary(change){
  const dial=$('Dial');
  let pointer=null,value=0,timer,planned,committed=0;
  function turn(n){
    value=Math.max(0,Math.min(86,n));
    dial.style.setProperty('--angle',(-136+272*value/86)+'deg');
    dial.setAttribute('aria-valuenow',value);
    text('Set',value);
  }
  function flush(){
    clearTimeout(timer);timer=null;
    if(planned!=null&&planned!==committed){
      committed=planned;change(planned);
    }
    planned=null;
  }
  function read(e,initial=false){
    const r=dial.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    if(Math.hypot(x,y)<r.width*.13)return;
    let angle=Math.atan2(x,-y)*180/Math.PI;
    if(!initial&&angle>115&&value<12)angle=-136;
    if(!initial&&angle< -115&&value>74)angle=136;
    turn(Math.round((angle+136)*86/272));
    planned=value;
    timer??=setTimeout(flush,110);
  }
  dial.onpointerdown=e=>{
    if(e.button||pointer!=null||dial.getAttribute('aria-disabled')==='true')return;
    pointer=e.pointerId;dial.setPointerCapture(pointer);
    read(e,true);
  };
  dial.onpointermove=e=>{if(e.pointerId===pointer)read(e);};
  dial.onpointerup=e=>{if(e.pointerId===pointer){read(e);flush();pointer=null;}};
  const cancel=()=>{clearTimeout(timer);timer=pointer=planned=null;};
  dial.onlostpointercapture=e=>{if(e.pointerId===pointer)cancel();};
  dial.onkeydown=e=>{
    if(dial.getAttribute('aria-disabled')==='true')return;
    const n={ArrowRight:value+1,ArrowUp:value+1,ArrowLeft:value-1,ArrowDown:value-1,Home:0,End:86}[e.key];
    if(!Number.isFinite(n))return;
    e.preventDefault();e.stopPropagation();turn(n);planned=value;flush();
  };
  return {cancel,update(n,enabled){
    dial.setAttribute('aria-disabled',String(!enabled));dial.tabIndex=enabled?0:-1;
    if(!enabled)cancel();
    if(pointer===null){turn(n);committed=value;}
  }};
}

const modes=['Track','Points','Gear','Control'];
const edges='NESW';
function turnoutShape(tile){
  const c=edges.indexOf(tile[0]),b=edges.indexOf(tile[2]);
  const sign=(b-c+4)%4===1?1:-1;
  return '<svg class="mtRail" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate('+(c*90)+' 12 12) translate(12 0) scale('+sign+' 1)"><path d="M-5 4H5M-5 11H4M-5 18H5"/><path d="M-2 1V23M2 1V23M-2 0A14 14 0 0 0 12 14M2 0A10 10 0 0 0 12 10"/></g></svg>';
}
export function createBench({root,action,tool,preview,notify,owner,sound,works,focusCell}){
  let mode='Track',layout,selected,planning=false,rotation=3,side=1,remote=null;
  let afterPlan=null,pendingReturn=null;
  function cancelReturn(){afterPlan=pendingReturn=null;}
  // A slow room update must not reopen the garage over the player's next action.
  for(const type of ['pointerdown','keydown'])root.addEventListener(type,()=>{pendingReturn=null;},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelReturn();});
  function planDouble(done){
    if(!layout)return;
    const reason=doubleReason(layout);
    if(reason)return notify(reason);
    plan('double');
    afterPlan=done;
  }
  const shop=createWorkshop({root,action,owner,notify,show,select,works,sound,plan:()=>planDouble()});
  const point=()=>TURNOUTS.find(t=>t[0]===edges[rotation]&&t[2]===edges[(rotation+side+4)%4]);
  const dial=rotary(speed=>{action('throttle',{speed});sound('detent');});
  const focused=()=>layout?.tiles[remote]?.length===4?remote:
    layout?.tiles.findIndex(tile=>tile.length===4)??-1;
  function tip(message){text('Tip',message);}
  function paint(){
    const l=layout,driver=owner(),moving=l&&(l.speed||l.level),i=focused();
    for(const tab of modes){
      press('Tab'+tab,mode===tab||(tab==='Gear'&&!modes.includes(mode)));
      $(tab+'Rack').hidden=tab!==mode||planning;
    }
    shop.paint(l,mode,selected,planning);
    $('Plan').hidden=!planning;
    $('Switch').disabled=i<0;
    $('Siding').disabled=!!l?.siding;
    $('Siding').querySelector('small').textContent=l?.siding?'已安裝':'待避線';
    press('Switch',selected==='switch');
    press('Point',TURNOUTS.includes(selected));
    press('Sensor',selected==='sensor');
    const consist=l?.consist?.join();
    press('Passenger',consist==='electric,coach,coach');
    press('Freight',consist==='diesel,container,tank');
    press('Depot',!!l&&consist!=='electric,coach,coach'&&consist!=='diesel,container,tank');
    $('Passenger').disabled=$('Freight').disabled=!driver||!!moving;
    dial.update(l?.target||0,driver);
    const thrown=i>=0&&l.tiles[i][3]==='1';
    press('RouteSwitch',thrown);
    const pair=l?.siding&&(i===15||i===20);
    const locked=i>=0&&(occupied(l,i)||(pair&&occupied(l,i===15?20:15)));
    $('RouteSwitch').disabled=i<0||locked;
    text('RouteLabel',i<0?'無道岔':locked?'鎖定':thrown?(pair?'待避線':'分岔'):'主線');
    if(planning)tip(planning==='double'?'預覽 20 格 · 第二環線':'預覽 8 格 · 確認安裝');
    else if(mode==='Points'){
      if(selected==='switch')tip('點道岔切換路線');
      else tip('點格子鋪單岔');
    }else if(mode==='Gear'){
      tip(selected==='sensor'?(l?.sensor!=null?'點原位置拆除或移裝':'點直軌 · 停 4 秒'):driver?(moving?'停穩後可換車':'停穩可換車或裝感應器'):'可裝停車感應器');
    }else if(mode==='Control')tip(driver?'轉動旋鈕調速':'同乘中 · 可扳道岔');
  }
  function plan(on){
    cancelReturn();
    planning=on;
    if(on)$('Build').innerHTML=svg('siding')+(on==='double'?'裝上第二環線':'裝上待避線');
    preview(on==='double'?doublePlan():on?sidingPlan():null);
    paint();
  }
  function select(k){
    selected=k;
    tool(k);
    paint();
  }
  function show(tab){
    cancelReturn();
    if(planning)plan(false);
    if(tab!=='Control')dial.cancel();
    mode=tab;
    root.dataset.rack=mode;
    select(mode==='Track'?'smart':mode==='Points'?(focused()>=0?'switch':point()):'inspect');
  }
  for(const name of modes)$('Tab'+name).onclick=()=>show(name);
  function setPoint(){
    $('PointShape').innerHTML=turnoutShape(point());
    select(point());
  }
  $('PointShape').innerHTML=turnoutShape(point());
  $('Point').onclick=setPoint;
  $('Rotate').onclick=()=>{rotation=(rotation+1)%4;setPoint();};
  $('Hand').onclick=()=>{side*=-1;setPoint();};
  $('Switch').onclick=()=>select('switch');
  $('Siding').onclick=()=>{
    if(!layout)return;
    const missing=layout.tiles.slice(15,21).findIndex(tile=>tile!=='EW');
    if(!layout.siding&&missing>=0&&focusCell){
      focusCell(15+missing);
      return notify('請將標記處改回'+(root.classList.contains('mtTurn')?'直軌':'橫軌')+'，再裝待避線');
    }
    const reason=sidingReason(layout);
    if(reason)return notify(reason);
    plan('siding');
  };
  $('UndoPlan').onclick=()=>plan(false);
  $('Build').onclick=()=>{
    if(!layout||!planning)return;
    const revision=layout.revision,kind=planning,done=afterPlan;
    plan(false);
    if(kind==='double')show('Dispatch');
    else select('switch');
    if(done)pendingReturn={revision,done};
    action(kind,{revision});
  };
  $('Sensor').onclick=()=>select(selected==='sensor'?'inspect':'sensor');
  for(const freight of [false,true])$(freight?'Freight':'Passenger').onclick=()=>{
    if(layout&&owner())action('stock',{freight});
  };
  function flip(index){
    if(index<0||!layout)return;
    remote=index;
    action('switch',{index,expected:layout.tiles[index]});
  }
  $('RouteSwitch').onclick=()=>flip(focused());
  return {
    compose:shop.compose,
    double(done){show('Gear');planDouble(done);},
    cancelReturn,
    get tab(){return mode;},
    choose(index,key){
      if(planning||shop.choose(index,key))return true;
      const rail=layout.tiles[index];
      if(key==='sensor'){
        if(rail!=='NS'&&rail!=='EW')notify('請選一段直軌安裝感應器');
        else {action('sensor',{index,expected:layout.sensor??null});select('inspect');}
        return true;
      }
      if(key==='erase'||key==='place')return false;
      if(rail.length===4&&!TURNOUTS.includes(key)){
        flip(index);return true;
      }
      if(key==='switch'){notify('點亮起的道岔，切換直行或分岔');return true;}
      return key==='inspect';
    },
    show,
    sync(l){
      const old=layout;
      layout=l;
      if(!l?.myId||l.myId!==old?.myId)cancelReturn();
      if(!l){
        shop.close();dial.cancel();remote=null;planning=false;mode='Track';
        root.dataset.rack=mode;paint();return;
      }
      if(planning&&old?.revision!==l.revision){
        plan(false);
        notify('軌道已更新，請重新預覽');
      }
      if(l.siding&&!old?.siding)remote=15;
      const switched=old?old.tiles.findIndex((tile,i)=>tile.length===4&&l.tiles[i].length===4&&
        tile.slice(0,3)===l.tiles[i].slice(0,3)&&tile!==l.tiles[i]):-1;
      if(switched>=0){
        sound('points');
        notify(l.tiles[switched][3]==='0'?'道岔已切至主線':l.siding&&(switched===15||switched===20)?'道岔已切至待避線':'道岔已切至分岔');
      }else if(old&&l.siding&&!old.siding){
        sound('stamp');notify('待避線已裝好，點任一道岔切換');
      }else if(old&&l.sensor!==old.sensor){
        sound('click');notify(l.sensor!=null?'列車會在感應器停 4 秒':'已拆下感應器');
      }else if(old&&old.key===l.key&&l.consist?.join()!==old.consist?.join()){
        sound('stamp');notify('已換上'+l.consist.length+' 輛編組');
      }else if(old&&!!old.auto!==!!l.auto){
        sound('stamp');notify(l.auto?'自動貨車已上軌，可用號誌調度':'已收回自動貨車');
      }else if(old&&old.revision!==l.revision){
        sound('click');
        const index=Object.keys({...old.signals,...l.signals}).find(i=>old.signals?.[i]!==l.signals?.[i]);
        if(index)notify(l.signals[index]==='red'?'紅燈停車，再點拆除':l.signals[index]?'自動閉塞，再點轉紅燈':'已移除號誌');
      }
      if(mode==='Points'&&selected==='switch'&&focused()<0)select(point());
      paint();
      if(pendingReturn&&pendingReturn.revision!==l.revision){
        const {revision,done}=pendingReturn;
        cancelReturn();
        if(l.revision===revision+1&&doublePlan().every(({index,tile})=>l.tiles[index]===tile)&&
           root.open&&!document.hidden&&!root.querySelector('dialog[open],#modelPanel:not([hidden])'))done();
      }
    },
    stop(){cancelReturn();dial.cancel();}
  };
}
