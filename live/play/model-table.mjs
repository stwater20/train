import {createModelView,openEnds} from './model-view.mjs?v=2027010302';
import {createModelSave} from './model-save.mjs?v=2027010302';
import {createGarage} from './model-garage.mjs?v=2027010302';
import {TILES,focusLayout,trainForDriver,manualTrains,occupied} from './layout.mjs?v=2027010302';
import {tabs,accessories,createBench} from './model-controller.mjs?v=2027010302';

const $=id=>document.getElementById(id);
const icons={
  camera:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  exit:'M20 12H4m7-7-7 7 7 7',
  menu:'M3 6h18M3 12h18M3 18h18',
  share:'M12 15V2m-4 4 4-4 4 4M7 10H4v11h16V10h-3',
  people:'M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21v-3q0-4 7-4t7 4v3M17 4a3 3 0 0 1 0 6m1 4q4 0 4 4v2',
  cab:'M3 20V6q0-3 9-3t9 3v14H3Zm1-13h16M4 15h16m-8 0V7M7 18h1m8 0h1',
  track:'M9 3 5 21m10-18 4 18M6 6h12M5 10h14M4 15h16M2 20h20',
  place:'M6 21 9 17m9 4-3-4M5 14V6q0-3 7-3t7 3v8q0 3-3 3H8q-3 0-3-3ZM5 7h14M5 12h14M9 14h.3m5.4 0h.3',
  erase:'M9 20h12M9 20l-6-6 11-11 7 7-10 10ZM8 9l7 7',
  reverse:'M4 8h16l-4-4m4 12H4l4 4',
  power:'m6 6 6 6-6 6m7-12 6 6-6 6',
  brake:'M5 5h14v14H5z',
  horn:'M3 9h5l7-5v16l-7-5H3zm16-2q5 5 0 10',
  close:'M5 5l14 14M19 5 5 19',
  plus:'M12 4v16M4 12h16',minus:'M4 12h16',
  fit:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5'
};
const icon=key=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>';
const button=(key,id,title)=>'<button id="model'+id+'" aria-label="'+title+'" title="'+title+'">'+icon(key)+'</button>';
const label={EW:'橫軌',NS:'直軌',NE:'右上彎',ES:'右下彎',SW:'左下彎',WN:'左上彎',erase:'拆軌',place:'移車'};
function rails(key){
  const straight=key==='EW'||key==='NS';
  const shape=straight?'<path d="M5 6v12M12 6v12M19 6v12"/><path d="M1 9h22M1 15h22"/>':
    '<path d="M6 4 18 1.3M11.3 12.7l8.5-8.5M20 18l2.7-12"/><path d="M9 0a15 15 0 0 0 15 15M15 0a9 9 0 0 0 9 9"/>';
  const a={EW:0,NS:90,NE:0,ES:90,SW:180,WN:270}[key];
  return '<svg viewBox="0 0 24 24" class="mtRail" aria-hidden="true"><g transform="rotate('+a+' 12 12)">'+shape+'</g></svg>';
}
function caption(id,value){
  if($(id).textContent!==String(value))$(id).textContent=value;
}

export function modelTable({sound,asset,send,redraw,park}){
  const d=document.createElement('dialog');
  d.id='modelTable';
  d.setAttribute('aria-label','N 規模型桌');
  const tools=[...TILES,'erase','place'];
  d.innerHTML=`
    <div class="mtHead">
      ${button('exit','Leave','返回鐵道漫遊')}
      <div class="mtLogo"><strong>縱谷模型線</strong><small>N SCALE　/　模型桌</small></div>
      <div class="mtZoom">${button('minus','Out','縮小')}${button('fit','Fit','全桌')}${button('place','Follow','近看列車')}${button('plus','In','放大')}</div>
      <button id="modelView" title="切換微縮視角">${icon('camera')}跟拍</button>
      <div class="mtCinema">
        <button id="modelTableView">俯視</button>
        <button id="modelOrbit">微縮</button>
        <button id="modelSide">沿線</button>
        <button id="modelSubject" hidden>主車</button>
      </div>
      <button id="modelLight" title="切換光影">${icon('sun')}<span>夕照</span></button>
      <button class="mtPeople" id="modelGarage" aria-label="開啟列車庫" aria-haspopup="dialog">車庫<span id="modelPeople">…</span></button>
      ${button('share','Share','複製同桌連結')}${button('menu','Menu','模型桌選單')}
    </div>
    <div class="mtStage"><canvas id="modelCanvas" aria-label="模型桌，選零件再點格子鋪軌，雙指縮放"></canvas>
      <div class="mtToast" role="status" hidden id="modelToast"></div>
    </div>
    <div class="mtFoot">
      <div class="mtBuild">
        ${tabs}
        <div class="mtStatus"><strong id="modelRoute">連線中…</strong><span id="modelTip"></span></div>
        <div id="modelTrackRack" class="mtRack" role="group" aria-label="選擇軌道或工具">${tools.map((key,i)=>
          '<button data-tool="'+key+'" aria-label="'+label[key]+'" title="'+label[key]+'">'+(i<6?rails(key):icon(key)+'<small>'+label[key]+'</small>')+'</button>').join('')}</div>
        ${accessories}
      </div>
      <div class="mtDrive">
        <button id="modelCab" aria-pressed="false">${icon('cab')}<span>進車內</span></button>
        <button class="mtMeter" id="modelMeter" aria-label="開關調速旋鈕"><b id="modelSpeed">0</b><small>km/h</small><span id="modelGear">停車</span></button>
        <button id="modelReverse">${icon('reverse')}換向</button>
        ${button('horn','Horn','鳴笛')}
        <button id="modelBrake">${icon('brake')}煞停</button>
        <button id="modelPower">${icon('power')}<span id="modelPowerLabel">出發</span></button>
        <button id="modelClaim">接手駕駛</button>
        <button id="modelRiding">選車駕駛</button>
      </div>
    </div>
    <div id="modelPanel" hidden>
      <div class="mtPaper">
        <div class="mtTitle">模型桌選單${button('close','Close','關閉選單')}</div>
        <p id="modelCrew"></p>
        <p><b>列車庫</b>　點空軌放上自己的車，或接手停妥的共用車。車頭金色號碼是你在開的車。大家都能鋪軌、扳道岔。</p>
        <p>選一段軌道，再點格子鋪上。橙色圓圈是未接通的軌端。雙指縮放後，用一指移動桌面。</p>
        <p><b>道岔</b>　選待避線，確認亮起的路段，再按安裝。點道岔可切換行車方向，列車通過時會鎖定。</p>
        <button id="modelOpenGarage">列車庫 · 放車和換車</button>
        <button id="modelMyWorks">我的作品 · 存檔與分享</button>
        <button id="modelExample">示範作品 · 花谷夜行</button>
        <button id="modelInvite">複製同桌連結</button>
        <button id="modelTime">切換光影 · 夕照</button>
        <p><b>跟拍</b>　選微縮或沿線鏡頭，滑動環看，雙指縮放。點太陽可以切換光線，俯視回到施工模式。</p>
        <p><b>工坊</b>　編組可混搭一輛車頭和最多四節車廂。造景可佈置空地，工程可在直軌加蓋橋樑、隧道或轉車台。</p>
        <p><b>調度</b>　在工坊選「工程 → 複線」後自動發車，也可讓自動貨車與大家共用路線。點直軌裝號誌，再點亮紅燈，第三次移除。感應器可自動停站 4 秒。</p>
        <p><b>控制</b>　時速表可叫出旋鈕，也能操作道岔。進車內再點控制桿開車，拖曳看窗外，輕點前窗回正。</p>
        <button id="modelRelease">停車並交棒</button>
        <button id="modelReset">恢復示範環線</button>
        <button id="confirmReset" hidden>確定清除目前軌道並恢復環線</button>
        <input id="modelLink" readonly hidden aria-label="同桌連結">
      </div>
    </div>`;
  document.body.append(d);
  let view,layout,me,selected='EW',cab=false,timer,lost=false;
  let light=1,second=false,incoming,restoreRevision=null,board,watch=0,placing;
  const owner=()=>!!me&&me===layout?.driver;
  const controls=new Set(['place','stock','consist','power','reverse','throttle','release','store','auto','autoOff']);
  const action=(action,more={})=>{
    if(me&&!lost)send({type:'layout',action,...(controls.has(action)&&{key:layout?.key??0}),...more});
  };
  function notify(message,sticky=false){
    clearTimeout(timer);
    caption('modelToast',message);
    $('modelToast').hidden=false;
    if(!sticky)timer=setTimeout(()=>$('modelToast').hidden=true,2500);
  }
  const library=createModelSave({parent:d,notice:notify,getState:()=>board,isDriver:owner,
    send:({action:name,...data})=>{restoreRevision=layout?.revision;action(name,data);}});
  const bench=createBench({root:d,works:()=>library.open(),action,owner,sound,notify,tool:select,preview:plan=>view?.preview(plan)});
  const garage=createGarage({root:d,action,compose:bench.compose,notice:notify,place(options){
    camera('table');
    placing=options;
    select('spawn');
    notify('點空軌放車 · 選其他工具可取消');
  },ride(key){
    watch=key;
    showTrain();
    camera('cab');
  }});
  function showTrain(){
    const mine=trainForDriver(board,me);
    if(mine)watch=mine.key??0;
    const next=focusLayout(board,watch);
    watch=next.key??0;
    if((layout?.key??0)!==watch){
      bench.stop();second=false;view?.train(false);
    }
    layout={...next,myId:me};
    bench.sync(layout);
    update();
    view?.update(layout);
    if(library.active)library.sync();
    sound.scene('train',layout.speed*40);
  }
  function panel(open){
    $('modelPanel').hidden=!open;
    for(const el of d.querySelectorAll('.mtHead,.mtFoot,.mtStage'))el.inert=open;
    if(open)$('modelClose').focus();
    $('confirmReset').hidden=true;
    $('modelLink').hidden=true;
    $('modelReset').hidden=!owner()||layout.people.length>1;
    $('modelMenu').setAttribute('aria-expanded',String(open));
  }
  function readout(speed,L){
    caption('modelSpeed',speed);
    const seconds=Math.ceil((L.dwellUntil-L.time)/1000);
    drivingState(L);
    caption('modelGear',seconds>0?'停站 '+seconds+' s':L.waiting==='train'?'等前車':L.waiting?'紅燈':L.blocked?'斷軌':L.level?(L.reverse?'倒車':'前進')+' '+L.level:speed?'煞車':L.reverse?'倒車待命':'停車');
  }
  function select(key){
    if(placing&&key!=='spawn'){
      placing=null;
      $('modelToast').hidden=true;
    }
    selected=key;
    view?.tool(key);
    for(const b of d.querySelectorAll('[data-tool]')){
      b.setAttribute('aria-pressed',String(b.dataset.tool===key));
      const i=tools.indexOf(b.dataset.tool);
      if(i<6){
        const k=d.classList.contains('mtTurn')?tools[[1,0,3,4,5,2][i]]:b.dataset.tool;
        b.title=label[k];b.setAttribute('aria-label',b.title);
      }
    }
    if(key==='spawn')caption('modelTip',placing?.private?'點空軌放私人車':'點空軌放共用車');
    if(tools.includes(key))caption('modelTip',key==='erase'?'點軌道拆除':key==='place'?'點軌道放車':'點格子鋪軌・雙指縮放');
  }
  let lastDriveState=-1;
  function drivingState(L){
    const moving=!!(L?.speed||L?.level);
    const code=(L?.target||0)*4+2*Number(moving)+Number(!!L?.dwellUntil);
    if(lastDriveState===code)return;
    lastDriveState=code;
    $('modelPower').disabled=L?.target===86||!!L?.dwellUntil;
    caption('modelPowerLabel',L?.dwellUntil?'停站':L?.target===86?'全速':L?.level?'加速':'出發');
    $('modelReverse').disabled=moving;
  }
  function update(){
    const L=layout,drive=owner();
    $('modelPeople').textContent=me&&L?L.people.length+' 人':'…';
    $('modelPower').hidden=$('modelBrake').hidden=$('modelReverse').hidden=!drive;
    drivingState(L);
    $('modelRelease').hidden=!drive||L?.private;
    $('modelGarage').disabled=!me||!L;
    $('modelGarage').title=drive?'車庫 · 你正在開 '+(watch+1)+' 號車':'開啟列車庫';
    $('modelReset').hidden=!drive||L.people.length!==1||!$('confirmReset').hidden;
    if(!drive||L.people.length!==1)$('confirmReset').hidden=true;
    $('modelClaim').hidden=!me||!L||!!L.driver;
    $('modelRiding').hidden=drive||!L?.driver;
    const driver=L?.people.find(p=>p.id===L.driver)?.name;
    $('modelRiding').title='你正在同乘 '+(watch+1)+' 號車，點此選車駕駛';
    caption('modelCrew',drive?'你在開 '+(watch+1)+' 號'+(L.private?'私人車，停穩後到車庫收車':'共用車，停妥後可以交棒'):driver?driver+' 正在駕駛，你可以選車、鋪軌或同乘':'這列車空著，按「接手駕駛」就能開車');
    d.querySelector('[data-tool="place"]').disabled=!drive;
    if(!drive&&selected==='place')select('EW');
    if(!L)return;
    if(!L.auto)second=false;
    $('modelSubject').hidden=!L.auto;
    caption('modelSubject',second?'副車':L.trains?.length?(watch+1)+' 號':'主車');
    const gaps=openEnds(L.tiles).length;
    const n=L.tiles.filter(Boolean).length;
    caption('modelRoute',n+' 格 · '+(gaps?gaps+' 處斷軌':n?'全線接通':'選軌道'));
    $('modelRoute').classList.toggle('gap',gaps>0);
  }
  function choose(index,key){
    if(lost||!layout)return;
    if(placing){
      if(!board.tiles[index]||occupied(board,index))return notify('請點沒有車的軌道，選其他工具可取消');
      action('spawn',{index,...placing});
      return;
    }
    if(key!=null&&bench.tab==='Track'&&TILES.includes(selected)){
      const t=manualTrains(board).find(t=>(t.key??0)===key);
      if(t&&!t.driver&&!t.private&&!owner())action('claim',{key});
      else garage.open(key);
      return;
    }
    if(bench.choose(index,selected))return;
    const expected=layout.tiles[index];
    if(selected==='place'){
      if(!expected)return notify('先鋪上軌道才能放車');
      action('place',{index});select('EW');
    }else{
      const tile=selected==='erase'?0:selected;
      if(tile===expected)return;
      action('track',{tile,expected,index});
    }
    sound('click');
  }
  function camera(mode){
    const value=mode==='cab';
    if(!view)return;
    if(!lost&&layout)$('modelToast').hidden=true;
    cab=value;
    d.dataset.camera=mode;
    $('modelSubject').setAttribute('aria-label','切換跟拍列車');
    d.classList.toggle('mtCinemaOn',mode!=='table');
    for(const [k,id] of [['orbit','modelOrbit'],['side','modelSide']])$(id).setAttribute('aria-pressed',String(mode===k));
    d.classList.toggle('mtCab',value);
    $('modelCab').setAttribute('aria-pressed',String(cab));
    $('modelCab').innerHTML=cab?icon('track')+'<span>回桌面</span>':icon('cab')+'<span>進車內</span>';
    $('modelCanvas').setAttribute('aria-label',cab?'駕駛室，拖曳環顧，輕點前窗回正':'模型桌，選零件再點格子鋪軌，雙指縮放');
    if(mode==='table'||cab){second=false;view.train(false);caption('modelSubject',layout?.trains?.length?(watch+1)+' 號':'主車');}
    if(mode==='side'||mode==='orbit')$('modelCanvas').setAttribute('aria-label','滑動環看列車，雙指縮放');
    view.camera(mode);
    d.classList.remove('mtTuning');
    bench.show('Track');
  }
  const cabView=value=>camera(value?'cab':'table');
  $('modelView').onclick=$('modelOrbit').onclick=()=>camera('orbit');
  $('modelTableView').onclick=()=>camera('table');
  $('modelSide').onclick=()=>camera('side');
  $('modelSubject').onclick=()=>{
    second=!second;view?.train(second);
    const who=layout.trains?.length?(watch+1)+' 號':'主車';
    caption('modelSubject',second?'副車':who);
    notify(second?'跟拍自動貨車 · 下方控制 '+who:'跟拍 '+who);
  };
  function setLight(v){
    light=v;view?.light(light);d.dataset.light=v;
    const title=['晴日','夕照','夜色'][v];
    $('modelLight').querySelector('span').textContent=title;
    caption('modelTime','切換光影 · '+title);
  }
  $('modelLight').onclick=$('modelTime').onclick=()=>{setLight((light+1)%3);panel(false);};
  $('modelMeter').onclick=()=>{
    const show=bench.tab!=='Control';
    d.classList.toggle('mtTuning',d.classList.contains('mtCinemaOn')&&show);
    bench.show(show?'Control':'Track');
  };
  function control(name){
    if(name==='horn'){view?.horn();sound('horn');return;}
    if(!owner())return notify('由駕駛操作，目前可以同乘看風景');
    if(name==='reverse')action('reverse');
    if(name==='power'&&!$('modelPower').disabled)action('power',{level:layout.target<26?1:layout.target<54?2:3});
    if(name==='brake'){bench.stop();action('power',{level:0});}
    sound(name);
  }
  function connect(id){
    me=id;lost=false;
    notify('正在連上模型桌…',true);
    action('join',{v:4});
  }
  function disconnect(taken=false){
    if(!d.open)return;
    lost=true;me=null;garage.sync(null,null);select('EW');
    if(layout){
      const park=t=>({...t,speed:0,level:0,target:0,dwellUntil:0});
      layout={...park(layout),myId:null,trains:(layout.trains||[]).map(park),auto:layout.auto?park(layout.auto):null};
      view?.update(layout);bench.sync(layout);
      sound.scene('train',0);update();
    }
    notify(taken?'已在另一個分頁繼續，請回首頁':'連線中斷，重連中…',true);
  }
  function receive(next){
    if(!next||!d.open||!me)return;
    if(!layout||$('modelToast').textContent==='正在連上模型桌…')$('modelToast').hidden=true;
    const previous=layout;
    board=next;
    const mine=trainForDriver(board,me);
    const switched=mine&&previous&&(previous.driver!==me||(previous.key??0)!==(mine.key??0));
    if(switched&&placing)select('EW');
    garage.sync(board,me);
    showTrain();
    if(switched)notify('你在開 '+(watch+1)+' 號'+(mine.private?'私人車':'共用車')+' · 按出發');
    else if(previous?.driver===me&&!mine)notify(previous.private?'已收車，編組保留在車庫':previous.key&&!board.trains.some(t=>t.key===previous.key)?'已收車':'已交車，朋友可以接手');
    else if(layout.blocked&&!previous?.blocked)notify('前方斷軌，接上鐵軌或換向再出發');
    else if(previous?.blocked&&!layout.blocked&&previous.revision!==layout.revision)notify('已接通，可以出發');
    else if(previous?.driver&&previous.driver!==me&&!layout.driver)notify('駕駛座空出來了，可以接手開車');
    if(incoming!==undefined){
      library.open(incoming);incoming=undefined;
    }
    if(restoreRevision!=null&&restoreRevision!==next.revision){
      restoreRevision=null;notify('已載入作品');bench.show('Track');
    }
  }
  function close(){
    if(!d.open)return;
    library.close();restoreRevision=null;action('leave');
    me=layout=board=placing=null;watch=0;garage.sync(null,null);bench.sync(null);
    clearTimeout(timer);
    view?.dispose();view=null;
    d.close();
    if(['#model','#diorama'].includes(location.hash))history.replaceState(history.state,'',location.pathname+location.search);
    redraw();
  }
  function open(id){
    if(d.open)return;
    incoming=location.hash.startsWith('#model=')?location.hash.slice(7):undefined;
    d.showModal();
    d.classList.remove('mtCab','mtTuning');
    panel(false);
    redraw();park();
    const canvas=$('modelCanvas').cloneNode(false);
    $('modelCanvas').replaceWith(canvas);
    try{
      view=createModelView(canvas,{asset,choose,action:control,readout,sound,failed(failed){
        if(failed)notify('3D 畫面中斷，正在恢復…',true);
        else notify('已恢復畫面');
      }});
    }catch(error){
      close();throw error;
    }
    selected='EW';setLight(light);camera(location.hash==='#diorama'?'orbit':'table');update();connect(id);
    if(!window.railPreview&&location.hash!=='#model'&&location.hash!=='#diorama')history.replaceState(history.state,'','#model');
  }
  $('modelLeave').onclick=close;
  $('modelMenu').onclick=()=>panel(true);
  $('modelClose').onclick=()=>panel(false);
  $('modelPanel').onclick=e=>{if(e.target===$('modelPanel'))panel(false);};
  $('modelShare').onclick=async()=>{
    const url=location.origin+'/live/play/#model';
    try{await navigator.clipboard.writeText(url);notify('已複製連結，朋友開啟就能同桌');}
    catch{panel(true);$('modelLink').hidden=false;$('modelLink').value=url;$('modelLink').select();}
  };
  $('modelExample').onclick=()=>{panel(false);library.open('valley');};
  $('modelMyWorks').onclick=()=>{panel(false);library.open();};
  $('modelInvite').onclick=()=>{panel(false);$('modelShare').click();};
  $('modelInvite').hidden=$('modelShare').hidden=!!window.railPreview;
  $('modelRelease').onclick=()=>{action('release');panel(false);};
  $('modelClaim').onclick=()=>{action('claim',{key:watch});panel(false);};
  $('modelGarage').onclick=$('modelRiding').onclick=()=>garage.open();
  $('modelOpenGarage').onclick=()=>{panel(false);garage.open();};
  $('modelReset').onclick=()=>{$('modelReset').hidden=true;$('confirmReset').hidden=false;};
  $('confirmReset').onclick=()=>{action('reset');bench.show('Track');panel(false);};
  $('modelCab').onclick=()=>cabView(!cab);
  $('modelPower').onclick=()=>control('power');
  $('modelBrake').onclick=()=>control('brake');
  $('modelReverse').onclick=()=>control('reverse');
  $('modelHorn').onclick=()=>control('horn');
  $('modelFollow').onclick=()=>view?.follow();
  $('modelIn').onclick=()=>view?.zoom(1.4);
  $('modelOut').onclick=()=>view?.zoom(1/1.4);
  $('modelFit').onclick=()=>view?.zoom(0);
  for(const b of d.querySelectorAll('[data-tool]'))b.onclick=()=>select(b.dataset.tool);
  new MutationObserver(()=>select(selected)).observe(d,{attributes:true,attributeFilter:['class']});
  d.oncancel=e=>{
    e.preventDefault();
    if(garage.active||library.active)return;
    if(!$('modelPanel').hidden)panel(false);
    else if(placing)select('EW');
    else if(d.classList.contains('mtCinemaOn'))cabView(false);
    else close();
  };
  d.onkeydown=e=>{
    if(e.target===$('modelDial')||e.repeat||!$('modelPanel').hidden)return;
    const key={ArrowUp:'power',ArrowDown:'brake',h:'horn',r:'reverse'}[e.key];
    if(typeof key==='string'){e.preventDefault();control(key);}
  };
  return {open,connect,receive,disconnect,notify,get active(){return d.open;}};
}
