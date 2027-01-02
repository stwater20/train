import {COLS,ROWS,ROW_STEP,MAX_ROWS,activeRail,expandPlan} from './layout.mjs?v=2027010402';
import {encodeBlueprint} from './blueprint.mjs?v=2027010402';

const shelf='rail-play-model-rooms/1',valid=k=>/^[0-9a-f]{32}$/.test(k);
const $=id=>document.getElementById('mr'+id);
const nameOf=key=>'私房 '+key.slice(-4).toUpperCase();
const link=key=>location.origin+(window.parent!==window&&new URLSearchParams(location.search).has('n-gauge')?'/n-gauge/#model':'/live/play/#model')+(key?'-room='+key:'');
const ends={N:'5 0',E:'10 5',S:'5 10',W:'0 5'};
function miniature(board,add,loop){
  const tiles=board?.tiles||Array(COLS*ROWS).fill(0);
  const rows=tiles.length/COLS,h=10*(rows+(add?ROW_STEP:0));
  const rail=(index,tile,color)=>{
    const pair=activeRail(tile),x=index%COLS*10,y=Math.floor(index/COLS)*10;
    if(!pair)return board?.decor?.[index]?'<circle cx="'+(x+5)+'" cy="'+(y+5)+'" r="2" fill="#b1d598"/>':'';
    return '<path transform="translate('+x+' '+y+')" stroke="'+color+'" d="M'+ends[pair[0]]+' Q5 5 '+ends[pair[1]]+'"/>';
  };
  return '<svg viewBox="-2 -2 124 '+(h+4)+'" aria-hidden="true" fill="none">'+
    '<defs><pattern id="mrGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path stroke="#98d8c42e" d="M10 0H0V10"/></pattern></defs>'+
    '<rect width="120" height="'+h+'" rx="4" fill="url(#mrGrid)" stroke="#6c9994"/>'+
    (add?'<rect y="'+rows*10+'" width="120" height="40" rx="3" fill="#55eeba30" stroke="#6cdcb8" stroke-dasharray="3 2"/>':'')+
    '<g stroke-width="2.3">'+tiles.map((t,i)=>rail(i,t,'#ffda8c')).join('')+
    (add&&loop?expandPlan(rows).map(p=>rail(p.index,p.tile,'#8af4cc')).join(''):'')+'</g></svg>';
}
export function createModelRooms({parent,getRoom,getState,enter,expand,jump,online,notify}){
  const d=document.createElement('dialog');
  d.id='modelRoomPanel';
  d.setAttribute('aria-labelledby','mrTitle');
  d.innerHTML=`
    <div class="mrTop"><h2 id="mrTitle">我的模型室</h2><button id="mrClose" aria-label="關閉模型室選單"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></svg></button></div>
    <section>
      <div class="mrMap">
        <div id="mrPlan"></div>
        <div><small id="mrBadge"></small><b id="mrCurrent"></b><span id="mrSize"></span></div>
      </div>
      <p id="mrHint"></p>
      <div id="mrHome">
        <button id="mrNew" class="mrGold">＋ 建立私人模型室</button>
        <div class="mrPair" id="mrBuild"><button id="mrExpand" class="mrGold">擴建桌面</button><button id="mrRename">改暱稱</button><button id="mrJump">分區移動</button></div>
        <div id="mrPrivate">
          <button id="mrInvite">複製邀請連結</button>
          <p>持有連結的人都能進入、編輯。請只分享給信任的朋友。</p>
          <input id="mrURL" aria-label="私人邀請連結" readonly hidden>
        </div>
        <div id="mrRecent"></div>
        <button id="mrPublic">回到公開桌</button>
      </div>
      <div id="mrBlocks" hidden></div>
      <form id="mrForm" hidden>
        <label for="mrName">模型室暱稱 · 只在此裝置顯示</label>
        <input id="mrName" maxlength="20" autocomplete="off" placeholder="例如，山海小站">
        <div id="mrSeeds" class="mrPair"><button type="button" id="mrSimple">示範環線</button><button type="button" id="mrClone">複製目前桌面</button></div>
        <div class="mrPair"><button type="button" id="mrCancel">取消</button><button id="mrCreate" class="mrGold">建立並進入</button></div>
      </form>
      <div id="mrPreview" hidden>
        <div class="mrPair"><button id="mrLoop">附小環線</button><button id="mrEmpty">空白桌板</button></div>
        <div class="mrPair"><button id="mrBack">上一步</button><button class="mrGold" id="mrInstall">加裝 48 格</button></div>
      </div>
      <p id="mrStatus" role="status"></p>
    </section>`;
  parent.append(d);
  let records=[],mode='Home',loop=true,clone=false,saved=true,pinned,seen;
  const name=key=>records.find(r=>r.key===key)?.name||nameOf(key);
  function read(){
    try{
      const data=JSON.parse(localStorage.getItem(shelf)||'[]');
      if(Array.isArray(data))records=data.filter(r=>r&&typeof r.key==='string'&&valid(r.key)&&typeof r.name==='string');
    }catch{saved=false;}
  }
  read();
  function remember(key,label){
    if(saved)read();
    records=[{key,name:label||name(key)},...records.filter(r=>r.key!==key)];
    try{localStorage.setItem(shelf,JSON.stringify(records));saved=true;}catch{saved=false;}
    title();
  }
  function title(){
    const key=getRoom();
    document.getElementById('modelRoomName').textContent=key?name(key):'我的模型室';
    document.getElementById('modelRooms').title=key?'私人模型室 · '+name(key):'目前在公開桌，建立或開啟私人模型室';
  }
  function arrived(){
    const key=getRoom();
    if(key){
      remember(key);
      notify(saved?'私人模型室 · 已開啟自動保存':'無法記住這間模型室，請收藏網址',!saved);
    }else title();
  }
  function make(label,code){
    const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
    remember(key,label?.trim().slice(0,20));
    close();enter(key,code);
  }
  function recent(){
    const host=$('Recent'),key=getRoom();
    host.replaceChildren();
    const others=records.filter(r=>r.key!==key);
    if(!others.length)return;
    const h=document.createElement('h3');
    h.textContent='此裝置的模型室';
    host.append(h);
    for(const r of others){
      const b=document.createElement('button');
      b.textContent=r.name;
      b.onclick=()=>{close();enter(r.key);};
      host.append(b);
    }
  }
  function page(next){
    mode=next;
    const key=getRoom(),board=getState(),rows=(board?.tiles.length||COLS*ROWS)/COLS;
    const add=mode==='Preview',rename=mode==='Rename',newRoom=mode==='Form';
    $('Home').hidden=mode!=='Home';
    $('Form').hidden=!(rename||newRoom);
    $('Preview').hidden=!add;
    $('Blocks').hidden=mode!=='Blocks';
    $('Rename').hidden=!key;
    $('Jump').hidden=rows<=ROWS;
    $('Build').classList.toggle('mrThird',!!key&&rows>ROWS);
    if(mode==='Blocks'){
      const blocks=$('Blocks');blocks.replaceChildren();
      for(let start=0;start<rows;start+=ROW_STEP){
        const b=document.createElement('button');
        const count=board.tiles.slice(start*COLS,(start+ROW_STEP)*COLS).filter(Boolean).length;
        b.textContent=(start+1)+'–'+(start+ROW_STEP)+' 排 · '+count+' 軌';
        b.onclick=()=>{close();jump(start);};blocks.append(b);
      }
    }
    $('Title').textContent=add?'擴建桌面':newRoom?'建立私人模型室':rename?'修改暱稱':'我的模型室';
    $('Private').hidden=$('Public').hidden=!key;
    $('New').textContent=key?'＋ 再建一間':'＋ 建立私人模型室';
    $('New').classList.toggle('mrGold',!key);
    $('Expand').disabled=!online()||rows>=MAX_ROWS;
    $('Expand').textContent=rows>=MAX_ROWS?'已達上限':'擴建桌面';
    $('Status').textContent=saved?'':'無法寫入此裝置，請收藏模型室網址。';
    $('URL').hidden=true;
    $('Invite').textContent='複製邀請連結';
    $('Badge').textContent=add?'延伸 4 排':key?'私人 · 自動保存':'公開桌 · 共同遊玩';
    $('Current').textContent=add?(loop?'附小環線':'空白桌板'):key?name(key):'N 規鐵道';
    $('Plan').innerHTML=miniature(board,add,loop);
    seen=board?.revision;
    $('Size').textContent=online()?'12 × '+rows+(add?' → 12 × '+(rows+ROW_STEP):' 格  ·  '+board.people.length+' 人'):'連線中';
    $('Hint').textContent=add?'綠色是加裝範圍。原有軌道和車輛會留在原位。':rename?'暱稱不會變更邀請連結。':
      newRoom?'新桌會自動保存。你也可以複製現有軌道、造景及共用車。':
      key?'軌道、造景和共用車會自動保存。請收藏網址，換裝置也能回來。':'大家都能擴建到 12 × 40 格。公開桌最後一人離開會清空，建立模型室可自動保存。';
    if(mode==='Blocks'){
      $('Title').textContent='分區移動';$('Hint').textContent='選一段放大編輯。由桌面起點開始，每區 4 排。';
    }
    $('Seeds').hidden=rename;
    $('Create').textContent=rename?'儲存暱稱':'建立並進入';
    $('Clone').disabled=!online();
    for(const [id,on] of [['Loop',loop],['Empty',!loop],['Simple',!clone],['Clone',clone]])$(id).setAttribute('aria-pressed',String(on));
    if(mode==='Home')recent();
  }
  function open(){
    if(saved)read();
    page('Home');d.showModal();d.querySelector('section').scrollTop=0;
  }
  function close(){if(d.open)d.close();}
  $('New').onclick=()=>{clone=false;$('Name').value='';page('Form');};
  $('Rename').onclick=()=>{$('Name').value=name(getRoom());page('Rename');};
  $('Simple').onclick=$('Clone').onclick=e=>{clone=e.currentTarget===$('Clone');page('Form');};
  $('Form').onsubmit=e=>{
    e.preventDefault();
    if(mode==='Rename'){remember(getRoom(),$('Name').value.trim()||nameOf(getRoom()));return page('Home');}
    const code=clone&&encodeBlueprint(getState());
    if(clone&&!code)return $('Status').textContent='請等桌面連線完成，再複製。';
    make($('Name').value,code);
  };
  $('Close').onclick=close;
  $('Cancel').onclick=$('Back').onclick=()=>page('Home');
  $('Public').onclick=()=>{close();enter('');};
  $('Invite').onclick=async()=>{
    const url=link(getRoom());
    try{await navigator.clipboard.writeText(url);$('Status').textContent='已複製私人邀請連結';$('Invite').textContent='已複製 · 再複製一次';}
    catch{$('URL').hidden=false;$('URL').value=url;$('URL').select();}
  };
  function preview(){pinned=getState()?.revision;page('Preview');}
  $('Jump').onclick=()=>page('Blocks');
  $('Expand').onclick=()=>{loop=true;preview();};
  $('Loop').onclick=$('Empty').onclick=e=>{loop=e.currentTarget===$('Loop');preview();};
  $('Install').onclick=()=>{
    if(!online()||getState().revision!==pinned){
      page('Home');$('Status').textContent='桌面已變動或連線中斷，請重新預覽。';return;
    }
    close();expand({revision:pinned,rows:getState().tiles.length/COLS+ROW_STEP,loop});
  };
  d.onclick=e=>{
    const r=d.getBoundingClientRect();
    if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close();
  };
  d.oncancel=e=>{e.preventDefault();if(mode==='Home')close();else page('Home');};
  d.onkeydown=e=>e.stopPropagation();
  title();
  function refresh(){
    if(!d.open||mode!=='Home')return;
    const board=getState(),rows=(board?.tiles.length||COLS*ROWS)/COLS;
    $('Jump').hidden=rows<=ROWS;
    $('Build').classList.toggle('mrThird',!!getRoom()&&rows>ROWS);
    if(seen!==board?.revision){
      $('Plan').innerHTML=miniature(board,false,false);seen=board?.revision;
    }
    $('Expand').disabled=!online()||rows>=MAX_ROWS;
    $('Expand').textContent=rows>=MAX_ROWS?'已達上限':'擴建桌面';
    $('Size').textContent=online()?'12 × '+rows+' 格  ·  '+board.people.length+' 人':'連線中';
  }
  return {arrived,open,close,make,title,refresh};
}
