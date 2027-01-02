import {collectionBoxes} from './model-boxes.mjs?v=2027010404';
import {createModelRooms} from './model-rooms.mjs?v=2027010501';
import {smartTrack,findParking} from './model-assist.mjs?v=2027010501';
import {createTrackCheck} from './model-track-check.mjs?v=2027010502';
import {createModelView} from './model-view.mjs?v=2027010502';
import {inspectTrack} from './model-inspect.mjs?v=2027010502';
import {createModelSave} from './model-save.mjs?v=2027010501';
import {createGarage} from './model-garage.mjs?v=2027010502';
import {TILES,MAX_ROWS,sidingPlan,focusLayout,trainForDriver,manualTrains,occupied} from './layout.mjs?v=2027010501';
import {tabs,accessories,createBench} from './model-controller.mjs?v=2027010502';

const $=id=>document.getElementById(id);
const icons={
  garage:'M3 21V8l9-5 9 5v13M7 21V10h10v11M7 14h10M7 18h10',
  hills:'M2 19 9 7l6 12zm11-5 4-6 5 11h-7M17 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  spark:'M3 15h4a9 9 0 0 0 9-9M3 20h4A14 14 0 0 0 21 6M6 3v8M2 7h8M17 17v5M14.5 19.5h5',
  camera:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  leave:'M10 3H4v18h6M8 12h13m-5-5 5 5-5 5',
  exit:'M20 12H4m7-7-7 7 7 7',
  menu:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  share:'M12 15V2m-4 4 4-4 4 4M7 10H4v11h16V10h-3',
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
  shrink:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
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

export function modelTable({sound,openAudio,asset,send,redraw,park,reconnect,roomsAvailable=false,getRoom=()=>'',changeRoom}){
  const d=document.createElement('dialog');
  d.id='modelTable';
  d.setAttribute('aria-label','N 規鐵道');
  const tools=[...TILES,'erase','place'];
  const card=(id,key,title,sub)=>'<button id="model'+id+'">'+
    (roomsAvailable?'<img loading="lazy" alt="" src="/art/n-gauge/'+key+'.jpg">':'')+
    '<b>'+title+'</b><small>'+sub+'</small></button>';
  d.innerHTML=`
    <div class="mtHead">
      ${button('exit','Leave','返回鐵道漫遊')}
      ${roomsAvailable?'<button class="mtLogo" id="modelRooms" aria-haspopup="dialog"><strong><span id="modelRoomName">我的模型室</span></strong><small id="modelPeople">連線中</small></button>':'<div class="mtLogo"><strong>N 規鐵道</strong><small id="modelPeople">連線中</small></div>'}
      <div class="mtZoom">${button('minus','Out','縮小')}${button('fit','Fit','全桌')}${button('place','Follow','近看列車')}${button('plus','In','放大')}</div>
      <button id="modelView" title="切換微縮視角">${icon('camera')}跟拍</button>
      <button id="modelLight" title="切換光影">${icon('sun')}<span>夕照</span></button>
      <button id="modelGarage" aria-label="開啟列車庫" aria-haspopup="dialog">${icon('garage')}車庫</button>
      ${button('share','Share','複製同桌連結')}<button id="modelMenu" aria-label="玩法與設定" aria-expanded="false">${icon('menu')}玩法</button>
    </div>
    <div class="mtStage"><canvas id="modelCanvas" aria-label="模型桌，選零件再點格子鋪軌，雙指縮放"></canvas>
      <div class="mtToast" role="status" hidden id="modelToast"></div>
      <button id="modelFocus" aria-pressed="false" hidden></button>
      <button id="modelWhole" aria-pressed="false" hidden></button>
      <button id="modelReconnect" hidden>重新連線</button>
    </div>
    <div class="mtFoot">
      <div class="mtCinema" role="group" aria-label="鋪軌與視角">
        <button id="modelTableView">${icon('track')}鋪軌</button>
        <button id="modelLandscape">${icon('hills')}造景</button>
        <button id="modelOrbit">${icon('camera')}跟拍</button>
        <button id="modelSide">${icon('hills')}沿線</button>
        <button id="modelSubject" hidden>主車</button>
      </div>
      <div class="mtBuild">
        ${tabs}
        <div class="mtStatus"><button id="modelRoute" aria-haspopup="dialog" title="軌道檢查">連線中…</button><span id="modelTip"></span><button id="modelUndo" hidden>復原</button></div>
        <div id="modelTrackRack" class="mtRack" role="group" aria-label="選擇軌道或工具">
          <button data-tool="smart">${icon('spark')}<small>自動接軌</small></button>
          <button id="modelManual">${icon('track')}<small>選軌型</small></button>
          ${tools.map((key,i)=>
          '<button '+(i<6?'class="mtPiece" ':'')+'data-tool="'+key+'" aria-label="'+label[key]+'" title="'+label[key]+'">'+(i<6?rails(key):icon(key)+'<small>'+label[key]+'</small>')+'</button>').join('')}</div>
        ${accessories}
      </div>
      <div class="mtDrive">
        <button id="modelCab" aria-pressed="false">${icon('cab')}<span>駕駛室</span></button>
        <button class="mtMeter" id="modelMeter" aria-label="開關調速旋鈕"><b id="modelSpeed">0</b><small>km/h</small><span id="modelGear">停車</span></button>
        <button id="modelReverse">${icon('reverse')}換向</button>
        <button id="modelHorn">${icon('horn')}鳴笛</button>
        <button id="modelBrake">${icon('brake')}煞停</button>
        <button id="modelPower">${icon('power')}<span id="modelPowerLabel">發車</span></button>
        <button id="modelClaim">接手駕駛</button>
        <button id="modelRiding">選車駕駛</button>
      </div>
    </div>
    <div id="modelPanel" hidden>
      <div class="mtPaper">
        <div class="mtTitle">玩法與設定${button('close','Close','關閉選單')}</div>
        <p id="modelCrew"></p>
        <button id="modelOpenRooms" hidden>我的模型室 · 擴建、分區與邀請</button>
        <button id="modelInspect" aria-haspopup="dialog">${icon('track')}<span>軌道檢查 · 尋找斷軌與修補</span></button>
        <div class="mtShowcase">
          ${card('OpenGarage','cab','列車庫','放車或換車')}
          ${card('CollectionEntry','collection','收藏車盒','開箱與試車')}
          ${card('PrecisionEntry','precision','精密鋪軌','拼裝 9 mm 環線')}
          ${card('YardEntry','yard','禾風調車場','連掛與解聯')}
          ${card('DCCEntry','dcc','DCC 控制室','雙車自動運轉')}
          ${card('ExpoEntry','expo','鐵道模型展','展出與參觀')}
        </div>
        <div class="mtTools">
          <button id="modelMyWorks">我的作品</button>
          <button id="modelAudio">${icon('horn')}音量設定</button>
          <button id="modelInvite">複製同桌連結</button>
          <button id="modelTime">切換光影 · 夕照</button>
          <button id="modelExample">示範 · 花谷夜行</button>
          <button id="modelRelease">停車並交棒</button>
        </div>
        <details><summary>操作說明</summary>
        <p><b>開車</b>　按發車，或到車庫選自己的車。車頭金色號碼是你在開的車。按駕駛室看前方，滑動畫面環顧。</p>
        <p><b>鋪軌</b>　點軌道末端的下一格，自動接軌。想轉彎就用「選軌型」。點橙色軌端接軌，或按「檢查」找出缺口。雙指縮放後，用一指移動桌面。</p>
        <p><b>道岔</b>　選待避線，確認亮起的路段，再按安裝。點道岔可切換行車方向，列車通過時會鎖定。</p>
        <p><b>工坊</b>　停穩後到「車庫」選「改這列」，含車頭最多 12 輛。造景可佈置空地，工程可在直軌加蓋橋樑、隧道或轉車台。</p>
        <p><b>調度</b>　在工坊選「工程 → 複線」後自動發車，也可讓自動貨車與大家共用路線。點直軌裝號誌，再點亮紅燈，第三次移除。感應器可自動停站 4 秒。</p>
        <p><b>控制</b>　時速表可叫出旋鈕，也能操作道岔。進車內再點控制桿開車，拖曳看窗外，雙指放大遠景，輕點前窗回正。右上角可展開駕駛畫面。</p></details>
        <button id="modelReset">恢復示範環線</button>
        <button id="confirmReset" hidden>確定清除目前軌道並恢復環線</button>
        <button id="modelExitRoom">離開模型桌 · 返回鐵道漫遊</button>
        <input id="modelLink" readonly hidden aria-label="同桌連結">
      </div>
    </div>`;
  document.body.append(d);
  // Put instructions between the zoom and view controls when the device is
  // sideways. Keeping a single live label also handles rotation mid-build.
  const shortScreen=matchMedia('(orientation:landscape) and (max-height:490px)');
  function placeTip(){
    if(shortScreen.matches)$('modelView').before($('modelTip'));
    else d.querySelector('.mtStatus').append($('modelTip'));
  }
  shortScreen.addEventListener('change',placeTip);placeTip();
  let view,layout,me,selected='smart',cab=false,timer,lost=false,returnView='orbit',retryTimer;
  let light=1,second=false,incoming,restoreRevision=null,board,watch=0,placing;
  const owner=()=>!!me&&me===layout?.driver;
  const controls=new Set(['place','stock','consist','power','reverse','throttle','release','store','auto','autoOff']);
  // A single-cell edit can be reversed while its acknowledged revision is
  // still current. Never replace a collaborator's later edit or silently
  // discard a sensor, signal or the interlocking state of a passing loop.
  let undo,pendingEdit;
  function undoState(edit){
    undo=edit;
    $('modelUndo').hidden=!edit;
  }
  $('modelUndo').onclick=()=>{
    if(!undo||board?.revision!==undo.revision||lost)return undoState(null);
    action('track',undo);
    undoState(null);
  };
  const action=(action,more={})=>{
    if(!me||lost)return;
    if(action==='track'&&board&&more.revision==null){
      const {index,tile,expected}=more;
      const safe=board.sensor!==index&&!board.signals[index]&&
        !(board.siding&&sidingPlan().some(p=>p.index===index));
      pendingEdit=safe?{index,expected:tile,tile:expected,revision:board.revision+1}:null;
    }
    send({type:'layout',action,...(controls.has(action)&&{key:layout?.key??0}),...more});
  };
  function notify(message,sticky=false){
    clearTimeout(timer);
    caption('modelToast',message);
    $('modelToast').hidden=false;
    if(!sticky)timer=setTimeout(()=>$('modelToast').hidden=true,2500);
  }
  const embedded=window.parent!==window&&new URLSearchParams(location.search).has('n-gauge');
  let launch=embedded?new URLSearchParams(location.search).get('activity'):'';
  const localEntry={precision:'Precision',yard:'Yard',collection:'Collection',dcc:'DCC'};
  let solo=Object.hasOwn(localEntry,launch),pendingBox,seed,expanding,copying=false;
  const rooms=roomsAvailable?createModelRooms({parent:d,getRoom,getState:()=>board,online:()=>!!(me&&board&&!lost),notify,
    jump(start){camera('table');view?.focusBlock(start);},
    enter(key,code){
      close(true);changeRoom(key);seed=code;open(null);
    },
    expand(request){expanding=request;action('expand',request);}
  }):null;
  if(rooms){
    $('modelOpenRooms').hidden=false;
    $('modelRooms').onclick=$('modelOpenRooms').onclick=()=>{panel(false);rooms.open();};
  }
  const library=createModelSave({parent:d,getRoom,openPrivate:rooms?.make,notice:notify,getState:()=>board,isDriver:owner,
    send:({action:name,...data})=>{restoreRevision=layout?.revision;action(name,data);}});
  const inspection=createTrackCheck({root:d,icon,action,planLoop,getBoard:()=>lost?null:board,
    locate(index){camera('table');view?.focusCell(index);}});
  $('modelRoute').onclick=$('modelInspect').onclick=()=>{
    panel(false);
    if(!board||lost)return notify('請等模型桌連線完成');
    inspection.open();
  };
  const bench=createBench({root:d,focusCell:index=>view?.focusCell(index),works:()=>library.open(),action,owner,sound,notify,tool:select,preview:plan=>view?.preview(plan)});
  const garage=createGarage({root:d,action,collection:()=>$('modelCollectionEntry').click(),compose:bench.compose,notice:notify,planLoop,place(options,index){
    if(index!=null){
      camera('orbit');
      action('spawn',{index,...options});
      return;
    }
    camera('table');
    placing=options;
    select('spawn');
    notify('點空軌放車 · 選其他工具可取消');
  },ride(key){
    watch=key;
    showTrain();
    camera('cab');
  }});
  function planLoop(done){camera('table');bench.double(done);}
  function showTrain(){
    const mine=trainForDriver(board,me);
    if(mine)watch=mine.key??0;
    const next=focusLayout(board,watch);
    watch=next.key??0;
    if((layout?.key??0)!==watch){
      bench.stop();second=false;view?.train(false);overview(false);
    }
    layout={...next,myId:me};
    bench.sync(layout);
    update();
    view?.update(layout);
    if(library.active)library.sync();
    if(!d.dataset.activity)sound.scene('train',Math.max(layout.speed,layout.auto?.speed||0)*40);
  }
  function panel(open){
    $('modelPanel').hidden=!open;
    for(const el of d.querySelectorAll('.mtHead,.mtFoot,.mtStage'))el.inert=open;
    if(open){d.querySelector('.mtPaper').scrollTop=0;$('modelClose').focus({preventScroll:true});}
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
      if(i>=0&&i<6){
        const k=d.classList.contains('mtTurn')?tools[[1,0,3,4,5,2][i]]:b.dataset.tool;
        b.title=label[k];b.setAttribute('aria-label',b.title);
      }
    }
    const manual=TILES.includes(key);
    $('modelTrackRack').classList.toggle('mtManual',manual);
    $('modelManual').querySelector('small').textContent=manual?'返回':'選軌型';
    if(key==='smart')caption('modelTip','自動接軌 · 點軌端旁的空格');
    if(key==='spawn')caption('modelTip',placing?.private?'點空軌放私人車':'點空軌放共用車');
    if(tools.includes(key))caption('modelTip',key==='erase'?'點軌道拆除':key==='place'?'點軌道放車':d.querySelector('[data-tool="'+key+'"]').title+' · 點格子鋪軌');
  }
  let lastDriveState=-1;
  function drivingState(L){
    const moving=!!(L?.speed||L?.level);
    const code=(L?.target||0)*4+2*Number(moving)+Number(!!L?.dwellUntil);
    if(lastDriveState===code)return;
    lastDriveState=code;
    $('modelPower').disabled=L?.target===86||!!L?.dwellUntil;
    caption('modelPowerLabel',L?.dwellUntil?'停站':L?.target===86?'全速':L?.level?'加速':'發車');
    $('modelReverse').disabled=moving;
  }
  let whole=false;
  function overview(value){
    const n=(second?layout?.auto:layout)?.consist?.length||0;
    $('modelWhole').hidden=n<4||d.dataset.camera!=='orbit'||d.classList.contains('mtTuning');
    value=!!value&&!$('modelWhole').hidden;
    if(whole!==value){
      whole=value;
      view?.whole(value);
      $('modelWhole').setAttribute('aria-pressed',String(value));
    }
    caption('modelWhole',(value?'近看車頭':'看全列')+' · '+n+' 輛');
  }
  $('modelWhole').onclick=()=>overview(!whole);
  let routeRevision;
  function update(){
    overview(whole);
    const L=layout,drive=owner();
    caption('modelPeople',me&&L?(rooms?(getRoom()?'私人 ':'公開 '):'')+(drive?'駕駛':L.driver?'同乘':'空車')+(watch+1)+' · '+L.people.length+'人':'連線中');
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
    caption('modelCrew',drive?'你在開 '+(watch+1)+' 號'+(L.private?'私人車，停穩後到車庫收車':'共用車，停妥後可以交棒'):driver?driver+' 正在駕駛，從車庫放車就能自己開':'這列車空著，按「接手駕駛」就能開車');
    d.querySelector('[data-tool="place"]').disabled=!drive;
    if(!drive&&selected==='place')select('smart');
    if(!L)return;
    if(!L.auto)second=false;
    $('modelSubject').hidden=!L.auto;
    caption('modelSubject',second?'副車':L.trains?.length?(watch+1)+' 號':'主車');
    if(routeRevision!==L.revision){
      routeRevision=L.revision;
      const {gaps,loops}=inspectTrack(L.tiles);
      const red=Object.values(L.signals).filter(mode=>mode==='red').length;
      const summary=gaps.length?gaps.length+' 軌端':red?red+' 紅燈':loops?loops+' 環線':'未成環';
      caption('modelRoute',summary+' · 檢查');
      $('modelRoute').classList.toggle('gap',!!gaps.length||!!red||!loops);
      $('modelInspect').querySelector('span').textContent='軌道檢查 · '+summary;
    }
  }
  function choose(index,key){
    if(lost||!layout)return;
    if(placing){
      if(!board.tiles[index]||occupied(board,index))return notify('請點沒有車的軌道，選其他工具可取消');
      action('spawn',{index,...placing});
      return;
    }
    if(key!=null&&bench.tab==='Track'&&(selected==='smart'||TILES.includes(selected))){
      const t=manualTrains(board).find(t=>(t.key??0)===key);
      if(t&&!t.driver&&!t.private&&!owner())action('claim',{key});
      else garage.open(key);
      return;
    }
    if(bench.choose(index,selected))return;
    const expected=layout.tiles[index];
    if(selected==='place'){
      if(!expected)return notify('先鋪上軌道才能放車');
      action('place',{index});select('smart');
    }else{
      if(selected==='smart'&&expected)return notify('這裡已有軌道，點旁邊的空格接軌');
      const tile=selected==='smart'?smartTrack(layout.tiles,index):selected==='erase'?0:selected;
      if(tile==null)return notify('無法自動接通，按「選軌型」手動鋪軌');
      if(tile===expected)return;
      action('track',{tile,expected,index});
    }
    sound('click');
  }
  const backToTrain=()=>embedded||!!getRoom();
  let cabFullscreen=false;
  function focusCab(enabled){
    const b=$('modelFocus');
    if(enabled){
      d.classList.remove('mtTuning');bench.show('Track');
      if(document.fullscreenEnabled&&!document.fullscreenElement){
        cabFullscreen=true;
        document.documentElement.requestFullscreen().catch(()=>{cabFullscreen=false;});
      }
    }else if(cabFullscreen){
      if(document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});
      cabFullscreen=false;
    }
    d.classList.toggle('mtFocus',enabled);
    b.setAttribute('aria-pressed',String(enabled));
    b.title=enabled?'還原駕駛畫面':'展開駕駛畫面';
    b.setAttribute('aria-label',b.title);
    b.innerHTML=icon(enabled?'shrink':'fit');
  }
  $('modelFocus').onclick=()=>focusCab(!d.classList.contains('mtFocus'));
  document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement&&d.classList.contains('mtFocus'))focusCab(false);
  });
  function camera(mode){
    const value=mode==='cab';
    if(!view)return;
    if(!lost&&layout)$('modelToast').hidden=true;
    if(value&&!cab)returnView=d.dataset.camera;
    cab=value;
    focusCab(false);$('modelFocus').hidden=!cab;
    d.dataset.camera=mode;
    const back=mode==='table'&&backToTrain();
    $('modelLeave').innerHTML=icon(back?'exit':'leave');
    $('modelLeave').title=back?'返回跟拍':embedded?'返回 N 規鐵道':'離開模型桌，返回鐵道漫遊';
    $('modelLeave').setAttribute('aria-label',$('modelLeave').title);
    $('modelSubject').setAttribute('aria-label','切換跟拍列車');
    d.classList.toggle('mtCinemaOn',mode!=='table');
    for(const [k,id] of [['orbit','modelOrbit'],['side','modelSide']])$(id).setAttribute('aria-pressed',String(mode===k));
    d.classList.toggle('mtCab',value);
    $('modelCab').setAttribute('aria-pressed',String(cab));
    // Keep the cab control in thumb reach even while the editing tray is open.
    const cabButton=$('modelCab');
    if(mode==='table')d.querySelector('.mtDrive').prepend(cabButton);
    else $('modelSubject').before(cabButton);
    cabButton.innerHTML=icon('cab')+'<span>'+(cab?'回車外':'駕駛室')+'</span>';
    $('modelCanvas').setAttribute('aria-label',cab?'駕駛室，拖曳環顧，雙指縮放，輕點前窗回正':'模型桌，選零件再點格子鋪軌，雙指縮放');
    if(mode==='table'||cab){second=false;view.train(false);caption('modelSubject',layout?.trains?.length?(watch+1)+' 號':'主車');}
    if(mode==='side'||mode==='orbit')$('modelCanvas').setAttribute('aria-label','滑動環看列車，雙指縮放');
    view.camera(mode);overview(false);
    d.classList.remove('mtTuning');
    bench.show('Track');
  }
  const cabView=value=>camera(value?'cab':cab?returnView:'table');
  $('modelView').onclick=$('modelOrbit').onclick=()=>camera('orbit');
  $('modelTableView').onclick=()=>camera('table');
  $('modelLandscape').onclick=()=>{camera('table');bench.show('Scene');};
  $('modelSide').onclick=()=>camera('side');
  $('modelSubject').onclick=()=>{
    second=!second;view?.train(second);overview(false);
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
    overview(false);bench.show(show?'Control':'Track');
  };
  function control(name){
    if(name==='horn'){view?.horn();sound('horn');return;}
    if(!owner())return notify(layout?.driver?'同乘中 · 到車庫放車就能自己開':'按「接手駕駛」就能發車');
    if(name==='reverse')action('reverse');
    if(name==='power'&&!$('modelPower').disabled)action('power',{level:layout.target<26?1:layout.target<54?2:3});
    if(name==='brake'){bench.stop();action('power',{level:0});}
    sound(name);
  }
  // A socket can stay open without delivering the first layout. Keep a way
  // back to the server without leaving the game or discarding the garage.
  function waiting(){
    if(retryTimer||window.railPreview)return;
    retryTimer=setTimeout(()=>{
      $('modelReconnect').hidden=false;
      notify('還沒收到列車位置，請確認網路連線。',true);
    },10000);
  }
  function clearWait(){
    clearTimeout(retryTimer);retryTimer=null;
    $('modelReconnect').hidden=true;
  }
  $('modelReconnect').onclick=()=>{clearWait();waiting();reconnect();};
  function connect(id){
    me=id;lost=false;
    waiting();
    notify('正在連上模型桌…',true);
    action('join',{v:4,maxRows:MAX_ROWS});
  }
  function disconnect(taken=false){
    if(!d.open||solo)return;
    if(taken)clearWait();else waiting();
    inspection.close();undoState(null);pendingEdit=null;
    lost=true;me=null;rooms?.refresh();garage.sync(null,null);select('smart');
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
    if(!layout||retryTimer)$('modelToast').hidden=true;
    clearWait();
    const previous=layout;
    if(board?.revision!==next.revision){
      undoState(pendingEdit?.revision===next.revision&&next.tiles[pendingEdit.index]===pendingEdit.expected?pendingEdit:null);
      pendingEdit=null;
    }
    board=next;inspection.sync(next);
    const mine=trainForDriver(board,me);
    const switched=mine&&previous&&(previous.driver!==me||(previous.key??0)!==(mine.key??0));
    if(switched&&placing)select('smart');
    garage.sync(board,me);
    showTrain();
    if(previous&&next.tiles.length>previous.tiles.length&&!expanding&&!restoreRevision)
      notify('朋友已加裝新桌板 · 選單可跳到新區');
    if(!previous){
      rooms?.arrived();
      if(!mine&&next.driver&&incoming===undefined)notify('同乘中 · 到車庫放車就能自己開');
      if(embedded){
        window.parent.postMessage({type:'rail-model-open',hash:location.hash},location.origin);
        if(launch==='cab')camera('cab');
        launch='';
        if(pendingBox){
          const box=pendingBox;pendingBox=null;
          deployBox(...box);
        }
      }
      if(seed){
        if(next.revision===0&&next.people.length===1&&owner()){
          copying=true;restoreRevision=next.revision;
          action('restore',{code:seed,revision:next.revision});
        }else library.open(seed);
        seed=null;
      }
    }
    if(previous?.revision!==next.revision||previous?.people.length!==next.people.length||!previous.myId)rooms?.refresh();
    if(expanding&&previous&&next.tiles.length===expanding.rows*12){
      expanding=null;
      camera('table');view?.focusExtension();
      notify('新桌板已接好 · 點全桌看完整路線');
    }else if(switched)notify(mine.paint?collectionBoxes[mine.paint-1].name+' · '+(watch+1)+' 號私人車 · 按發車':'你在開 '+(watch+1)+' 號'+(mine.private?'私人車':'共用車')+' · 按發車');
    else if(previous?.driver===me&&!mine)notify(previous.private?'已收車，編組保留在車庫':previous.key&&!board.trains.some(t=>t.key===previous.key)?'已收車':'已交車，朋友可以接手');
    else if(layout.blocked&&!previous?.blocked)notify('前方斷軌 · 到玩法選軌道檢查');
    else if(layout.waiting==='signal'&&previous?.waiting!=='signal')notify('紅燈停車 · 到玩法選軌道檢查');
    else if(previous?.blocked&&!layout.blocked&&previous.revision!==layout.revision)notify('已接通，可以發車');
    else if(previous?.driver&&previous.driver!==me&&!layout.driver)notify('駕駛座空出來了，可以接手開車');
    if(incoming!==undefined){
      library.open(incoming);incoming=undefined;
    }
    if(restoreRevision!=null&&restoreRevision!==next.revision){
      restoreRevision=null;notify(copying?'已建立私人模型室 · 自動保存':'已載入作品');copying=false;bench.show('Track');
    }
  }
  function close(switching=false){
    if(!d.open)return;
    inspection.close();undoState(null);pendingEdit=null;focusCab(false);routeRevision=undefined;
    rooms?.close();expanding=seed=null;copying=false;
    clearWait();
    library.close();restoreRevision=null;action('leave');
    me=layout=board=placing=null;watch=0;garage.sync(null,null);bench.sync(null);
    clearTimeout(timer);
    view?.dispose();view=null;
    d.close();
    if(switching===true)return;
    if(embedded){window.parent.postMessage({type:'rail-model-exit'},location.origin);return;}
    if(['#model','#diorama'].includes(location.hash))history.replaceState(history.state,'',location.pathname+location.search);
    redraw();
  }
  function open(id){
    if(d.open)return;
    rooms?.title();
    if(embedded)$('modelExitRoom').textContent='離開模型桌 · 回到 N 規鐵道';
    caption('modelInvite',getRoom()?'邀請朋友到私人模型室':'複製同桌連結');
    incoming=location.hash.startsWith('#model=')?location.hash.slice(7):undefined;
    d.showModal();
    d.focus();
    d.classList.remove('mtCab','mtTuning');
    panel(false);
    redraw();park();
    const canvas=$('modelCanvas').cloneNode(false);
    canvas.setAttribute('aria-busy','true');
    $('modelCanvas').replaceWith(canvas);
    try{
      view=createModelView(canvas,{asset,choose,action:control,readout,sound,failed(failed){
        if(failed)notify('3D 畫面中斷，正在恢復…',true);
        else notify('已恢復畫面');
      }});
    }catch(error){
      close(!!getRoom());throw error;
    }
    setLight(light);camera(incoming===undefined?'orbit':'table');update();
    // Opening a workbench directly should never occupy a multiplayer seat.
    if(solo)$('model'+localEntry[launch]+'Entry').click();
    else connect(id);
    if(!window.railPreview&&!getRoom()&&location.hash!=='#model'&&location.hash!=='#diorama')history.replaceState(history.state,'','#model');
  }
  $('modelLeave').onclick=()=>d.dataset.camera==='table'&&backToTrain()?camera('orbit'):close();
  $('modelExitRoom').onclick=()=>{panel(false);close();};
  const activities=new Map();
  d.addEventListener('modelreturn',()=>{
    d.removeAttribute('data-activity');
    if(solo){
      solo=false;launch='';
      connect(null);reconnect();
    }
    view?.suspend(false);
    if(layout)sound.scene('train',Math.max(layout.speed,layout.auto?.speed||0)*40);
  });
  async function activity(id,load){
    if(d.dataset.activity)return;
    panel(false);bench.stop();
    d.dataset.activity=id;
    view?.suspend(true);sound.scene('train',0);
    try{
      if(!activities.has(id))activities.set(id,await load());
      if(d.open)activities.get(id).open();
      else d.dispatchEvent(new Event('modelreturn'));
    }catch(error){
      console.error(error);d.dispatchEvent(new Event('modelreturn'));notify('暫時無法開啟，請重新整理後再試。');
    }
  }
  $('modelPrecisionEntry').onclick=()=>activity('precision',async()=>
    (await import('./model-precision.mjs?v=2027010501')).createPrecision(d,{sound,notify}));
  $('modelYardEntry').onclick=()=>activity('yard',async()=>
    (await import('./model-yard.mjs?v=2027010403')).createYard(d));
  function deployBox({name,consist},paint){
    if(!board&&!me&&!lost){
      pendingBox=[{name,consist},paint];notify('正帶列車前往模型桌…',true);return;
    }
    if(lost||!board||!me)return notify('請等模型桌連線完成，再從收藏車盒放車。');
    const mine=trainForDriver(board,me);
    if(mine?.speed||mine?.level||mine?.private){
      garage.open(null,{name,consist,paint});
      return;
    }
    const index=findParking(board,me,consist);
    if(index==null)return notify('目前空軌不足，請延長軌道或改短編組');
    camera('orbit');action('spawn',{index,paint,private:true,swap:!!mine,consist});
    notify(name+' · 正在放車');
  }
  $('modelCollectionEntry').onclick=()=>activity('collection',async()=>{
    const {createCollection}=await import('./model-collection.mjs?v=2027010404');
    return createCollection(d,{sound,use:train=>deployBox(train,1+collectionBoxes.findIndex(box=>box.name===train.name))});
  });
  $('modelDCCEntry').onclick=()=>activity('dcc',async()=>
    (await import('./model-dcc.mjs?v=2027010501')).createDCC(d,{asset,sound,notify}));
  $('modelExpoEntry').onclick=()=>activity('expo',async()=>
    (await import('./model-expo.mjs?v=2027010502')).createExpo(d,{asset,sound,notify,getState:()=>board,copy:code=>library.open(code)}));
  $('modelMenu').onclick=()=>panel(true);
  $('modelAudio').onclick=openAudio;
  $('modelClose').onclick=()=>panel(false);
  $('modelPanel').onclick=e=>{if(e.target===$('modelPanel'))panel(false);};
  $('modelShare').onclick=async()=>{
    if(getRoom())return rooms.open();
    const url=location.origin+(embedded?'/n-gauge/#model':'/live/play/#model');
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
  $('modelManual').onclick=()=>select(TILES.includes(selected)?'smart':d.classList.contains('mtTurn')?'NS':'EW');
  for(const b of d.querySelectorAll('[data-tool]'))b.onclick=()=>select(b.dataset.tool);
  new MutationObserver(()=>select(selected)).observe(d,{attributes:true,attributeFilter:['class']});
  d.oncancel=e=>{
    e.preventDefault();
    if(garage.active||library.active||inspection.active)return;
    if(d.classList.contains('mtFocus'))return focusCab(false);
    if(!$('modelPanel').hidden)panel(false);
    else if(placing)select('smart');
    else if(d.classList.contains('mtCinemaOn'))cabView(false);
    else close();
  };
  d.onkeydown=e=>{
    if(e.target===$('modelDial')||e.repeat||!$('modelPanel').hidden)return;
    const key={ArrowUp:'power',ArrowDown:'brake',h:'horn',r:'reverse'}[e.key];
    if(typeof key==='string'){e.preventDefault();control(key);}
  };
  return {open,connect,receive,disconnect,notify,error(message){pendingEdit=null;bench.cancelReturn();if(inspection.error(message))return;copying=false;expanding=restoreRevision=null;notify(message);},get solo(){return solo;},get active(){return d.open;}};
}
