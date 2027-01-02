import {encodeBlueprint,decodeBlueprint} from './blueprint.mjs?v=2027010501';
import {COLS,activeRail,createLayout,editLayout,tilePose} from './layout.mjs?v=2027010501';

// Use the builder's own placement rules. A demonstration remains a local
// preview until a solo driver explicitly confirms replacing the shared table.
function valley(){
  const l=createLayout(0);
  l.driver='demo';
  const place=(action,data)=>editLayout(l,l.driver,{action,...data});
  place('double');
  place('consist',{consist:['steam','coach','coach','coach']});
  for(const [index,kind] of [[65,'bridge'],[37,'tunnel'],[46,'tunnel'],[15,'turntable']])
    place('structure',{index,kind});
  for(const [index,kind] of [[40,'station'],[39,'shop'],[54,'trees'],[55,'home'],[51,'field'],[44,'trees']])
    place('decor',{index,kind,expected:null});
  for(const index of [68,81])place('signal',{index});
  place('sensor',{index:76,expected:null});
  place('auto',{index:66});
  return encodeBlueprint(l);
}

const prefix='rail-table-work-v1/';
const date=new Intl.DateTimeFormat('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const draw=(layout)=>{
  const c=document.createElement('canvas');
  const rows=layout.tiles.length/COLS;
  c.width=24*COLS;c.height=24*rows;
  const g=c.getContext('2d');
  g.scale(24,24);
  g.fillStyle='#163f42';g.fillRect(0,0,COLS,rows);
  const edges={N:[0,-.5],E:[.5,0],S:[0,.5],W:[-.5,0]};
  layout.tiles.forEach((tile,i)=>{
    const x=i%COLS+.5,y=Math.floor(i/COLS)+.5;
    g.fillStyle=layout.decor[i]?'#79b89a':'#39605c';
    g.fillRect(x-.06,y-.06,.12,.12);
    if(!tile)return;
    const [a,b]=[...activeRail(tile)].map(k=>edges[k]);
    g.lineWidth=Math.max(.18,rows/76);g.strokeStyle=tile.length===4?'#ffaf55':'#f1e5c3';
    g.beginPath();g.moveTo(x+a[0],y+a[1]);
    g.quadraticCurveTo(x,y,x+b[0],y+b[1]);g.stroke();
    if(i===layout.sensor){
      g.beginPath();g.arc(x,y,.2,0,Math.PI*2);
      g.fillStyle='#94e7d5';g.fill();
    }
  });
  const trains=[layout,...layout.trains];
  if(layout.auto)trains.push(layout.auto);
  for(const train of trains){
    const {index,progress,exit}=train;
    const {x,z}=tilePose(index,layout.tiles[index],progress,exit);
    g.beginPath();g.arc(x+.5,z+.5,.32,0,Math.PI*2);
    g.strokeStyle='#163f42';g.lineWidth=.11;g.stroke();
    g.fillStyle=train===layout.auto?'#94e7d5':'#ff994d';g.fill();
  }
  c.setAttribute('aria-label',COLS+' × '+rows+' 格軌道配置與 '+trains.length+' 列車的位置');
  return c;
};

export function createModelSave({parent,send,notice,getState,isDriver,getRoom=()=>'',openPrivate}){
  const d=document.createElement('dialog');
  d.id='modelSave';
  d.setAttribute('aria-labelledby','modelSaveTitle');
  d.innerHTML=`
    <div class="msTop"><div><small>N SCALE　/　作品庫</small><h2 id="modelSaveTitle">我的作品</h2></div>
    <button id="modelSaveClose" aria-label="關閉我的作品" autofocus>✕</button></div>
    <div class="msBody">
      <div id="modelSaveStatus" role="status"></div>
      <input id="modelSaveLink" hidden readonly aria-label="作品連結">
      <div id="modelSaveMain">
        <div id="modelIncoming"></div>
        <details id="modelDeskActions" open>
          <summary id="modelDeskSummary">另存或分享目前桌面</summary>
          <form id="modelSaveForm">
            <input id="modelSaveName" maxlength="24" placeholder="為目前桌面取名" aria-label="作品名稱">
            <button class="msPrimary" id="modelSaveNow">存成新作</button>
          </form>
          <button id="modelShareNow">分享目前桌面</button>
          <div id="modelPrivateNotice" role="status" hidden>存檔和分享只收錄桌面與共用列車。私人列車留在各自的車庫。</div>
        </details>
        <div class="msLabel">這台裝置的作品 <span id="modelSaveCount"></span></div>
        <div id="modelSaveList"></div>
      </div>
      <div id="modelSaveConfirm" hidden>
        <div id="modelSaveTarget"></div><p id="modelSaveWarning"></p>
        <div class="msRow"><button id="modelSaveCancel">取消</button>
          <button class="msPrimary" id="modelConfirmSave"></button></div>
      </div>
    </div>`;
  parent.append(d);
  const el=id=>d.querySelector('#model'+id);
  const body=d.querySelector('.msBody');
  let shared=null,items=[],pending=null;
  function status(message){
    el('SaveStatus').textContent=message;
    el('SaveLink').hidden=true;
    if(message)body.scrollTop=0;
  }
  function read(){
    const found=[];
    try{
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(!key?.startsWith(prefix))continue;
        try{
          const s=JSON.parse(localStorage.getItem(key));
          if(typeof s.name!=='string'||!Number.isFinite(s.time)||!Number.isFinite(new Date(s.time).getTime()))continue;
          const layout=decodeBlueprint(s.code);
          if(layout)found.push({key,name:s.name.slice(0,24),time:s.time,code:s.code,layout});
        }catch{} // A damaged entry must not hide other saved work.
      }
    }catch{status('瀏覽器未開放本機儲存，仍可複製連結。');}
    return found.sort((a,b)=>b.time-a.time);
  }
  function save(code,name,copy=false){
    if(!code)return status('請等模型桌連線完成再儲存。');
    const time=Date.now();
    const key=prefix+time+'-'+Math.random().toString(36).slice(2);
    try{localStorage.setItem(key,JSON.stringify({name,time,code}));}
    catch{return status('儲存失敗，請檢查瀏覽器空間，或改用分享連結。');}
    if(copy){
      shared=null;
      el('SaveTitle').textContent='我的作品';
    }else el('SaveName').value='';
    list();
    status('已儲存「'+name+'」'+(copy?'到這台裝置。目前桌面保持原樣。':''));
  }
  async function share(code){
    if(!code)return status('尚未收到桌面資料。');
    const url=location.origin+'/live/play/#model='+code;
    try{
      await navigator.clipboard.writeText(url);
      status('作品連結已複製。朋友開啟後可先預覽。');
    }catch{
      status('長按連結即可複製。');
      const field=el('SaveLink');
      field.hidden=false;field.value=url;field.select();
    }
  }
  const allowed=()=>isDriver()&&getState()?.people.length===1;
  function confirm(work,remove){
    if(!remove&&!allowed())return status('只有獨自在桌的駕駛可以載入，仍可先存到作品庫。');
    status('');
    pending={work,remove,revision:getState()?.revision};
    el('SaveMain').hidden=true;
    el('SaveConfirm').hidden=false;
    el('SaveTarget').replaceChildren(card(work,false));
    el('SaveWarning').textContent=remove?'從這台裝置刪除這份作品？刪除後無法復原。':
      '載入後將替換目前的桌面。未儲存的變更會消失，請先將想保留的桌面存成新作。';
    const btn=el('ConfirmSave');
    btn.textContent=remove?'確定刪除':'確定替換';
    btn.classList.toggle('msDanger',remove);
    el('SaveCancel').focus();body.scrollTop=0;
  }
  function card(work,buttons=true){
    const {layout,name,code,time}=work;
    const box=document.createElement('article');
    box.className='msCard';
    const title=document.createElement('strong'),meta=document.createElement('small');
    title.textContent=name;
    const count=1+layout.trains.length+Number(!!layout.auto);
    const summary=work.example?'蒸汽客車與柴油貨列':count>1?count+' 列車':layout.consist.length+' 輛編組';
    meta.textContent=(time?date.format(time)+'　':'')+layout.tiles.filter(Boolean).length+' 格軌道 · '+summary;
    const copy=document.createElement('div');
    copy.append(title,meta);box.append(draw(layout),copy);
    if(buttons){
      const actions=document.createElement(work.key?'div':'form');
      actions.className='msActions';
      const row=document.createElement('div');row.className='msRow';
      function button(action,label,click){
        const b=document.createElement('button');
        b.type=action==='import'?'submit':'button';
        b.dataset.op=action;b.textContent=label;b.onclick=click;row.append(b);
      }
      if(!work.key){
        // The copy belongs to the incoming blueprint, even if another player
        // changes the live board while this sheet is open.
        const label=document.createElement('label'),input=document.createElement('input');
        label.textContent='副本名稱 · 只存在這台裝置';
        input.id='modelImportName';input.maxLength=24;input.autocomplete='off';
        input.placeholder=work.example?name:'朋友的作品 '+(items.length+1);
        input.value=work.draft||'';
        input.oninput=()=>work.draft=input.value;
        label.append(input);actions.append(label);
        actions.onsubmit=e=>{
          e.preventDefault();
          if(shared===work)save(code,input.value.trim()||input.placeholder,true);
        };
        button('import','存到作品庫',null);
      }
      if(openPrivate&&!getRoom()&&/^N[34]/.test(code))
        button('load','在新室開啟',()=>{close();openPrivate(work.draft?.trim()||name,code);});
      else button('load',work.key?'載入':'載入到桌面',()=>confirm(work,false));
      if(work.key){
        button('link','複製連結',()=>share(code));
        button('delete','刪除',()=>confirm(work,true));
      }
      actions.append(row);box.append(actions);
    }
    return box;
  }
  function sync(){
    el('PrivateNotice').hidden=!getState()?.trains?.some(t=>t.private);
  }
  function list(){
    pending=null;
    sync();
    items=read();
    el('SaveMain').hidden=false;
    el('SaveConfirm').hidden=true;
    el('SaveCount').textContent=items.length+' 件';
    el('Incoming').replaceChildren(...(shared?[card(shared)]:[]));
    const rows=el('SaveList');
    rows.replaceChildren(...items.map(item=>card(item)));
    if(!items.length)rows.textContent='作品只存在這個瀏覽器。複製連結，就能在其他裝置開啟。';
  }
  el('SaveForm').onsubmit=e=>{
    e.preventDefault();
    save(encodeBlueprint(getState()),el('SaveName').value.trim()||'我的模型線 '+(items.length+1));
  };
  el('ShareNow').onclick=()=>share(encodeBlueprint(getState()));
  el('SaveCancel').onclick=list;
  el('ConfirmSave').onclick=()=>{
    if(!pending)return;
    const {work,remove,revision}=pending;
    if(remove){
      try{localStorage.removeItem(work.key);}
      catch{return status('無法刪除，請檢查瀏覽器儲存設定。');}
      list();status('已從這台裝置刪除作品。');return;
    }
    if(!allowed()||getState().revision!==revision){
      list();status('桌面或人員已變動，請重新確認。');return;
    }
    close();
    send({action:'restore',code:work.code,revision});
    notice('正在載入作品…');
  };
  function close(){
    if(d.open)d.close();
    shared=pending=null;
  }
  el('SaveClose').onclick=close;
  d.oncancel=e=>{e.preventDefault();if(pending)list();else close();};
  d.onkeydown=e=>e.stopPropagation();
  d.onclick=e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  };
  function open(code){
    shared=null;status('');
    el('SaveName').value='';
    if(code!==undefined){
      const example=code==='valley';
      if(example)code=valley();
      const layout=decodeBlueprint(code);
      if(layout)shared={layout,name:example?'花谷夜行 · 雙環示範':'朋友分享的作品',code,example};
      else status('無法讀取這份作品，請確認連結是否完整。');
    }
    el('SaveTitle').textContent=shared?'建立作品副本':'我的作品';
    el('DeskActions').open=!shared;
    el('DeskSummary').hidden=!shared;
    list();
    if(!d.open)d.showModal();
    body.scrollTop=0;
  }
  return {open,close,sync,get active(){return d.open;},dispose(){close();d.remove();}};
}
