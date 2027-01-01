// All journal entries belong to this browser. Only the three outfit indices
// travel over the room socket. Full-resolution photos stay out of localStorage.

const stations={
  '6070':{name:'池上',english:'CHISHANG',shop:'池上便當舖'},
  '6050':{name:'關山',english:'GUANSHAN',shop:'關山米舖'}
};
const route=['6070','6050'];
const stops=station=>({hall:'候車室',shop:stations[station].shop,passage:'月台地下道',vista:'稻田展望台'});
const pad=n=>String(n).padStart(2,'0');
function date(at){
  const t=new Date(at);
  return t.getFullYear()+'.'+pad(t.getMonth()+1)+'.'+pad(t.getDate());
}
const key='rail-journey-v1';
const looks={outfit:['湖水綠','朱柿紅','桔梗紫','稻穗黃'],hat:['不戴帽','棒球帽','毛線帽','草帽'],bag:['輕裝','登山包','郵差包','相機']};
const initial={outfit:0,hat:3,bag:1};
function dress(value){
  const out={};
  for(const field of Object.keys(looks)){
    const n=value?.[field];
    out[field]=Number.isInteger(n)&&n>=0&&n<4?n:initial[field];
  }
  return out;
}
function restore(){
  let data;
  try{data=JSON.parse(localStorage.getItem(key));}catch{}
  return {
    stamps:data?.stamps||{},visits:data?.visits||{},
    tickets:Array.isArray(data?.tickets)?data.tickets.filter(t=>stations[t?.from]&&stations[t?.to]):[],
    look:dress(data?.look)
  };
}
const symbols={
  close:'M5 5l14 14M19 5 5 19',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  wardrobe:'M8 3 1 7l3 6 3-1v9h10v-9l3 1 3-6-7-4a4 4 0 0 1-8 0Z',
  album:'M3 6h4l2-3h6l2 3h4q1 0 1 2v11q0 2-2 2H4q-2 0-2-2V8q0-2 1-2Zm14 7a5 5 0 1 0-10 0 5 5 0 0 0 10 0ZM18.5 9h.6',
  pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0ZM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  check:'m4 12 5 5L20 6',
  rail:'M4 4q0-2 8-2t8 2v12q0 2-2 2H6q-2 0-2-2ZM4 11h16M12 3v8M7 14h1m8 0h1M8 18l-3 4m11-4 3 4',
  rotate:'M18 3l4 5-5 3m5-3C19 3 3 4 2 10m4 11-4-5 5-3m-5 3c3 5 19 4 20-2',
  export:'M12 3v13l-4-4m4 4 4-4M4 16v4h16v-4',
  delete:'M3 6h18M9 5V3h6v2M6 6l1 15h10l1-15M10 10v7m4-7v7',
  back:'M20 12H4l7-7M4 12l7 7',
  none:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM6 18 18 6',
  cap:'M3 14Q3 4 12 4q8 0 8 10ZM3 14l2 3q6-1 10 2 5 2 7-2l-3-3M12 4Q8 6 8 14',
  knit:'M4 15Q4 6 12 6t8 9M3 15h18v5H3Zm9-9V3m-2 1a2 2 0 1 1 4 0 2 2 0 0 1-4 0ZM9 9l-1 5m7-5 1 5',
  straw:'M5 14l2-8q5-2 10 0l2 8q8 3 0 5-7 1-14 0-8-2 0-5Zm0 0q7 3 14 0M6 11q6 3 12 0',
  pack:'M5 20V8q0-4 7-4t7 4v12q-7 2-14 0ZM10 4V2h4v2M8 20v-7h8v7M5 10h14M2 12v6m20-6v6',
  satchel:'M3 7h18v13H3ZM3 7l3 7h12l3-7M11 13h2v3h-2ZM7 7q0-5 5-5t5 5'
};
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[id]}"/></svg>`;

// A curved inscription and a different scene cut into each station seal.
function seal(station,uid){
  const s=stations[station],rice=station==='6070';
  const art=rice?`
    <circle cx="94" cy="66" r="10" fill="currentColor" stroke="none"/>
    <path d="M30 87 58 59l15 13 8-6 22 16 11-12 16 16M33 92q48-19 94 0M44 98q36-14 72 0M59 101l18-10m4 9 2-10m16 11-10-10"/>
    <path d="M34 87V64m-6 13 6 5 8-7m-8-2 8-8m78 22V59m-6 13 6 5 9-7"/>
    <g fill="currentColor" stroke="none"><ellipse cx="33" cy="62" rx="6" ry="14" transform="rotate(14 33 62)"/>
      <ellipse cx="121" cy="61" rx="7" ry="12" transform="rotate(-23 121 61)"/></g>
    <g stroke-width="1.6"><path d="M57 104 79 93l27 11M34 92l18 9m75-10-17 9M51 55l6-3 7 3m7-7 5-3 4 2"/></g>`:`
    <path d="M30 83 56 54l9 7L83 41l20 24 11-6 16 23M68 58l11-3 7 5 6-6m-56 32q13-11 25-13m32 0q17-2 30 10"/>
    <g fill="currentColor" stroke="none"><path d="M41 66 32 83h18zm75-5-9 18h17zm-11 3L97 78h15z"/><circle cx="84" cy="67" r="4"/></g>
    <g stroke-width="2.6"><circle cx="63" cy="93" r="10"/><circle cx="96" cy="93" r="10"/>
    <path d="m63 93 8-13 8 13H63m16 0 13-13H71l-2-4h-5m32 17-5-17h7m-22 5 4-8 9 4m-9-4-3 9 6 6m-6-4-6 6M32 91h13m68 1h15"/></g>`;
  return `<svg class="jSeal" viewBox="0 0 160 160" role="img" aria-label="${s.name}車站紀念章">
    <defs><path id="${uid}" d="M19 80a61 61 0 0 1 122 0"/></defs>
    <g transform="rotate(${rice?-8:7} 80 80)">
    <g fill="none" stroke="currentColor" stroke-width="3">
      <circle cx="80" cy="80" r="75" stroke-width="4"/>
      <circle cx="80" cy="80" r="70.5" stroke-width="1.3" stroke-dasharray="5.5 1 12 1.5"/>
      <path d="M26 59A58 58 0 0 1 134 59M24 97a58 58 0 0 0 112 0" stroke-width="1.7"/>
      ${art}
      <path d="M46 113h9m49 0h10M51 119h5m48 0h5" stroke-width="2"/>
    </g>
    <g text-anchor="middle" stroke="none" fill="currentColor" font-weight="900">
      <text font-size="10.3" letter-spacing="2"><textPath href="#${uid}" startOffset="50%">★ ${s.english} STATION ★</textPath></text>
      <text x="80" y="127" font-size="23" letter-spacing="2">${s.name}</text>
      <text x="80" y="145" font-size="8.2" letter-spacing="2.3">◆ ${station} ◆</text>
    </g></g>
  </svg>`;
}

function stub(t){
  const a=stations[t.from],b=stations[t.to];
  return `<div class="jStub" aria-label="${a.name}往${b.name}紀念車票">
    <div class="jFare">
      <div>${icon('rail')}<span>縱谷線</span><small>TRAVEL TICKET</small></div>
      <div><strong>${a.name}<small>${a.english}</small></strong>
        <svg class="jArrow" viewBox="0 0 58 16" aria-label="往"><path d="M1 10h55l-9-6"/></svg>
        <strong>${b.name}<small>${b.english}</small></strong></div>
      <div><time>${date(t.at)}</time><span>普通車 · 全票</span></div>
    </div>
    <div class="jGate"><span>月台</span><strong>1</strong><i></i><small>${t.from}</small></div>
  </div>`;
}

function renderBook(el,data){
  const n=route.filter(code=>data.stamps[code]).length;
  const [ticket,...past]=data.tickets;
  const ticketView=ticket?stub(ticket):`<div class="jBlankTicket">${icon('rail')}<span>搭乘列車，收藏第一張紀念車票</span></div>`;
  const history=past.length?`<details><summary>先前的車票 · ${past.length} 張</summary>
    ${past.map(stub).join('')}</details>`:'';
  const headings=route.map(code=>{
    const stamp=data.stamps[code],name=stations[code].name;
    const places=Object.entries(stops(code));
    const spots=places.map(([key,title])=>{
      const visited=data.visits[code+'/'+key];
      return `<li class="${visited?'jVisited':''}"><i aria-label="${visited?'已造訪':'未造訪'}">${visited?icon('check'):''}</i>${title}</li>`;
    }).join('');
    return `<article class="jStation${stamp?' jStamped':''}">
      ${seal(code,'station-'+code)}
      <h3>${name}站</h3><time>${stamp?date(stamp):'尚未蓋章'}</time>
      <ul>${spots}</ul>
    </article>`;
  }).join('');
  el.innerHTML=`${ticketView}${history}
    <div class="jHeading"><h3>車站紀念章</h3><span>${n} / 2</span></div>
    <div class="jStations">${headings}</div>
    <p class="jFoot">旅行紀錄與照片只存在這個瀏覽器</p>`;
}

const scenery=`<svg class="jBackdrop" viewBox="0 0 400 245" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="jSky" x2="0" y2="1">
    <stop stop-color="#a6d9d8"/><stop offset=".58" stop-color="#fff4cf"/>
  </linearGradient></defs>
  <rect width="400" height="245" fill="url(#jSky)"/>
  <circle cx="242" cy="56" r="31" fill="#fff9df"/>
  <path fill="#fffef1" d="M23 57h116q-18-5-30-6Q82 22 65 47q-10-4-16 6Zm251 15h89q-12-5-20-4-20-26-33-3-12-2-17 3Z"/>
  <path d="M114 39q5-1 7 4 3-6 8-6m0 11q4-1 6 3 3-5 6-4" fill="none" stroke="#597c79"/>
  <path fill="#97bcb0" d="M0 86 42 70 75 92 111 62 148 94 168 90 211 116 264 88 276 93 310 81 400 113V160H0Z"/>
  <path fill="#5f988a" d="M0 82 41 91 86 121 113 114 144 130 187 145 262 106 283 109 344 64 400 92V166H0Z"/>
  <path fill="#41796f" d="M0 103 38 97 104 135 152 139 193 158 259 133 293 137 346 111 368 112 400 94V167H0Z"/>
  <path fill="#87a966" d="M0 136 41 146 116 150 165 156 303 142 400 130V166H0Z"/>
  <path fill="#ecd374" d="M0 157H400V245H0Z"/>
  <path fill="#c8ba60" d="M0 163 170 160 0 178ZM400 163 194 160 400 179ZM0 192 180 164 0 207ZM400 196 252 171 400 209Z"/>
  <path fill="#fce6ab" d="M141 245h109l-50-74 26-10-42 10Z"/>
  <path fill="#3e6252" d="M87 153v-51h3v51zm-5-48h14v3H82zm242 48v-34h2v34zm-3-32h8v2h-8z"/>
  <path d="M0 93q60 25 88 13 101 49 237 16 36 9 75 1" fill="none" stroke="#486958" stroke-width=".85"/>
  <path fill="#ffefd0" d="M263 150v-10h22v10zm26 0v-7h17v7z"/>
  <path fill="#c5633b" d="M258 141l8-7h15l8 7zm29 2 5-5h11l6 5z"/>
  <path fill="#46805a" d="M250 151q-1-64 11-3 12 6-11 3m-4-2q-6-40-8 2zm-131 3q-1-36 10-7 10-8 17 6Z"/>
</svg>`;

function wardrobeControls(){
  const art={hat:['none','cap','knit','straw'],bag:['none','pack','satchel','album']};
  const rows={outfit:'外套',hat:'帽子',bag:'隨身物'};
  return Object.entries(looks).map(([field,values])=>`
    <fieldset><legend>${rows[field]}</legend><div>
      ${values.map((label,i)=>`<button data-field="${field}" data-value="${i}" aria-pressed="false">
        ${art[field]?icon(art[field][i]):'<i class="jSwatch"></i>'}<span>${label}</span>
      </button>`).join('')}
    </div></fieldset>`).join('');
}

// Render the actual rig, once per change or drag. Reuse a single small
// context so reopening the book cannot evict the full-screen game context.
function fittingRoom(el){
  let scene,camera,renderer,avatar,angle=.32,start,from,key='',request=0;
  const canvas=el.querySelector('canvas');
  const fallback=el.querySelector('.jSample');
  const render=()=>{
    if(!avatar||!renderer)return;
    avatar.group.rotation.y=angle;
    renderer.render(scene,camera);
  };
  function clear(){
    request++;
    if(!avatar)return;
    avatar.group.traverse(o=>{
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    avatar.group.removeFromParent();
    avatar=null;
    key='';
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();fallback.hidden=false;canvas.hidden=true;
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    canvas.hidden=false;fallback.hidden=true;render();
  });
  async function change(person,look,field){
    const token=++request;
    const id=person?.id||'local';
    const next=[id,look.outfit,look.hat,look.bag].join('/');
    if(key===next)return;
    fallback.innerHTML=icon('wardrobe');
    fallback.dataset.outfit=look.outfit;
    try{
      const [T,{createAvatar}]=await Promise.all([import('three'),import('./avatars.mjs?v=2027010111')]);
      if(token!==request)return;
      if(!renderer){
        scene=new T.Scene();
        camera=new T.OrthographicCamera(-.69,.69,1.81,-.08,.1,10);
        camera.position.z=-4;
        camera.lookAt(0,0,0);
        renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
        renderer.setSize(352,482,false);
      }
      clear();
      avatar=createAvatar({id,name:'旅人',...look});
      avatar.label.visible=false;
      avatar.update({gesture:'wave'},0,0);
      scene.add(avatar.group);
      if(field==='bag'||!field)angle=field&&look.bag===1?Math.PI*.78:.32;
      else if(Math.cos(angle)<0)angle=.32;
      render();
      key=next;
    }catch{
      if(token!==request&&!renderer)return;
      canvas.hidden=true;fallback.hidden=false;
    }
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);start=e.clientX;from=angle;
  };
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return;
    angle=from-(e.clientX-start)*.028;render();
  };
  el.querySelector('.jTurn').onclick=()=>{angle+=Math.PI;render();};
  return {change,clear};
}

// Store light thumbnails separately, so opening the album does not decode
// every full-size capture. Both records are written or removed atomically.
function photoStore(){
  let opening;
  function connect(){
    if(!opening)opening=new Promise((resolve,reject)=>{
      const req=indexedDB.open('rail-journey-photos',1);
      req.onupgradeneeded=()=>{
        req.result.createObjectStore('cards',{keyPath:'id'});
        req.result.createObjectStore('originals');
      };
      req.onsuccess=()=>{
        const db=req.result;
        db.onversionchange=()=>{db.close();opening=null;};
        resolve(db);
      };
      req.onerror=()=>reject(req.error);
    }).catch(e=>{opening=null;throw e;});
    return opening;
  }
  async function access(stores,write,work){
    const db=await connect();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(stores,write?'readwrite':'readonly');
      const req=work(tx);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  return {
    add(card,blob){return access(['cards','originals'],true,tx=>{
      tx.objectStore('cards').add(card);
      return tx.objectStore('originals').add(blob,card.id);
    });},
    remove(id){return access(['cards','originals'],true,tx=>{
      tx.objectStore('cards').delete(id);
      return tx.objectStore('originals').delete(id);
    });},
    list(){return access('cards',false,tx=>tx.objectStore('cards').getAll());},
    get(id){return access('originals',false,tx=>tx.objectStore('originals').get(id));}
  };
}
async function snapshot(dataURL,caption){
  const format=/^data:(image\/(?:jpeg|png|webp));base64,/i.exec(dataURL);
  if(!format)throw new Error('Unknown image format');
  const bytes=atob(dataURL.slice(format[0].length));
  const buffer=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)buffer[i]=bytes.charCodeAt(i);
  // Some WebKit private stores cannot commit Blobs. Typed arrays use the
  // structured-clone path on both engines. Rebuild a Blob only for export.
  const original={buffer,type:format[1]};
  const image=new Image();
  image.src=dataURL;
  await image.decode();
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,390/Math.max(image.width,image.height));
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  const at=Date.now(),id=at+'-'+Math.random().toString(36).slice(2);
  return {original,card:{id,at,caption:String(caption||'縱谷漫遊'),thumb:canvas.toDataURL('image/jpeg',.82)}};
}
function album(el,notice){
  const store=photoStore(),temporary=new Map();
  let imageURL,task=0,viewing=false;
  function clear(){
    task++;
    viewing=false;
    if(imageURL){URL.revokeObjectURL(imageURL);imageURL=null;}
    el.replaceChildren();
  }
  async function detail(card){
    clear();viewing=true;
    const current=task;
    let original=temporary.get(card.id)?.original;
    if(!original){
      try{original=await store.get(card.id);}catch{}
    }
    if(current!==task)return;
    if(!original){notice('這張照片已無法開啟');return list();}
    const blob=new Blob([original.buffer],{type:original.type});
    imageURL=URL.createObjectURL(blob);
    el.innerHTML=`<div class="jPhoto">
      <button class="jBack">${icon('back')}回相簿</button>
      <figure><img alt=""><figcaption></figcaption></figure>
      <div class="jPhotoButtons">
        <a class="jPrimary">${icon('export')}下載照片</a><button class="jDelete">${icon('delete')}刪除</button>
      </div>
      <div class="jConfirm" hidden>
        <strong>刪除這張照片？</strong><span>刪除後無法復原。</span>
        <div><button class="jCancel">取消</button><button class="jErase">確認刪除</button></div>
      </div></div>`;
    const img=el.querySelector('img'),a=el.querySelector('a');
    img.src=a.href=imageURL;
    img.alt=card.caption;
    a.download='縱谷旅行-'+card.at+'.'+(blob.type==='image/jpeg'?'jpg':blob.type.split('/')[1]);
    el.querySelector('figcaption').textContent=card.caption+'  ·  '+date(card.at);
    el.querySelector('.jBack').onclick=list;
    const confirm=el.querySelector('.jConfirm'),buttons=el.querySelector('.jPhotoButtons');
    function ask(deleting){
      confirm.hidden=!deleting;
      buttons.hidden=deleting;
      el.querySelector(deleting?'.jCancel':'.jDelete').focus();
    }
    el.querySelector('.jDelete').onclick=()=>ask(true);
    el.querySelector('.jCancel').onclick=()=>ask(false);
    el.querySelector('.jErase').onclick=async()=>{
      try{
        if(!temporary.delete(card.id))await store.remove(card.id);
        if(task===current)list();
      }catch{
        if(task===current){
          ask(false);
          el.querySelector('figcaption').textContent='暫時無法刪除，請再試一次。';
        }
      }
    };
    el.scrollTop=0;
  }
  async function list(){
    clear();
    const current=task;
    let cards=[],blocked=false;
    try{cards=await store.list();}catch{blocked=true;}
    if(task!==current)return;
    for(const {card} of temporary.values())cards.push(card);
    cards.sort((a,b)=>b.at-a.at);
    el.innerHTML=`<div class="jHeading"><h3>旅途相簿</h3><span>${cards.length} 張</span></div>
      <div class="jGrid"></div><p class="jFoot">${blocked||temporary.size?
        '瀏覽器儲存空間無法使用，請先下載未儲存的照片。':'照片只保存在這個瀏覽器'}</p>`;
    const grid=el.querySelector('.jGrid');
    if(!cards.length){
      grid.innerHTML=`<div class="jEmpty">${icon('album')}<strong>沿途風景，等你入鏡</strong>
        <span>在旅途中點相機，拍下第一張照片。</span></div>`;
    }
    for(const card of cards){
      const button=document.createElement('button');
      const img=new Image(),text=document.createElement('span'),time=document.createElement('time');
      img.loading='lazy';img.src=card.thumb;img.alt='';
      text.textContent=card.caption;
      time.textContent=temporary.has(card.id)?'未儲存 · 請下載':date(card.at);
      button.append(img,text,time);
      button.onclick=()=>detail(card);
      grid.append(button);
    }
  }
  async function photo(dataURL,caption){
    let item;
    try{item=await snapshot(dataURL,caption);}
    catch{notice('沒有拍到照片，請再試一次');return false;}
    try{
      await store.add(item.card,item.original);
      notice('已存入旅途相簿');
    }catch{
      temporary.set(item.card.id,item);
      notice('無法永久儲存，請在關閉分頁前到相簿下載');
    }
    if(!el.hidden&&!viewing)list();
    return !temporary.has(item.card.id);
  }
  return {photo,clear,list,back(){if(!viewing)return false;list();return true;}};
}

export function createJournal({send,stop,notice}){
  const data=restore();
  let person,draft,toastTimer,activePage;
  function save(){
    try{localStorage.setItem(key,JSON.stringify(data));return true;}
    catch{return false;}
  }
  const dialog=document.createElement('dialog');
  dialog.id='journal';
  dialog.setAttribute('aria-labelledby','journalTitle');
  dialog.innerHTML=`<div class="jCover">
    <div class="jBar"><div class="jLogo">${icon('rail')}</div>
      <div><h2 id="journalTitle">縱谷旅行手帳</h2><small>TAITUNG · TRAVEL JOURNAL</small></div>
      <button id="journalClose" aria-label="關閉旅行手帳">${icon('close')}</button>
    </div>
    <nav aria-label="手帳分頁">
      <button id="journalBook" data-page="book" aria-controls="jBook">${icon('book')}足跡</button>
      <button id="journalWardrobe" data-page="wardrobe" aria-controls="jWardrobe">${icon('wardrobe')}穿搭</button>
      <button id="journalAlbum" data-page="album" aria-controls="jAlbum">${icon('album')}相簿</button>
    </nav>
    <section id="jBook" class="jPaper" aria-labelledby="journalBook" hidden></section>
    <section id="jWardrobe" class="jPaper" aria-labelledby="journalWardrobe" hidden>
      <div class="jPortrait">
        ${scenery}
        <span class="jName"></span>
        <canvas role="img" aria-label="造型預覽，可左右拖曳旋轉"></canvas>
        <div class="jSample" hidden></div>
        <button class="jTurn" aria-label="轉身看背面">${icon('rotate')}</button>
      </div>
      <div class="jChoices">${wardrobeControls()}
        <button class="jPrimary" id="journalSave">${icon('check')}換上這一套</button>
      </div>
    </section>
    <section id="jAlbum" class="jPaper" aria-labelledby="journalAlbum" hidden></section>
  </div>`;
  const toast=document.createElement('div');
  toast.id='journalToast';
  toast.setAttribute('role','status');
  toast.hidden=true;
  document.body.append(dialog,toast);
  const pages={book:dialog.querySelector('#jBook'),wardrobe:dialog.querySelector('#jWardrobe'),album:dialog.querySelector('#jAlbum')};
  const photos=album(pages.album,notice),fitting=fittingRoom(pages.wardrobe);
  const choices=dialog.querySelectorAll('button[data-field]');
  const tabs=dialog.querySelectorAll('button[data-page]');
  function preview(field){
    for(const b of choices)b.setAttribute('aria-pressed',String(+b.dataset.value===draft[b.dataset.field]));
    dialog.querySelector('.jName').textContent=person?.name||'旅行者';
    fitting.change(person,draft,field);
  }
  function show(tab){
    if(!Object.hasOwn(pages,tab))tab='book';
    activePage=tab;
    for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.page===tab));
    for(const [name,page] of Object.entries(pages))page.hidden=name!==tab;
    if(tab==='book')renderBook(pages.book,data);
    if(tab==='wardrobe')preview();
    else fitting.clear();
    if(tab==='album')photos.list();
    else photos.clear();
    pages[tab].scrollTop=0;
  }
  function open(tab='book'){
    stop();
    toast.hidden=true;
    if(!dialog.open)draft={...data.look};
    show(tab);
    if(!dialog.open)dialog.showModal();
  }
  dialog.querySelector('#journalClose').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('cancel',e=>{
    if(activePage==='album'&&photos.back())e.preventDefault();
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    activePage=null;fitting.clear();photos.clear();
  });
  for(const b of tabs)b.onclick=()=>show(b.dataset.page);
  for(const b of choices)b.onclick=()=>{
    draft[b.dataset.field]=+b.dataset.value;
    preview(b.dataset.field);
  };
  dialog.querySelector('#journalSave').onclick=()=>{
    data.look=dress(draft);
    const saved=save();
    dialog.close();
    send({type:'dress',...data.look});
    notice(saved?'換好新裝，出發！':'這套穿搭只能保留到分頁關閉');
  };
  function collected(code,title,reason,stamp){
    const saved=save();
    if(activePage==='book')renderBook(pages.book,data);
    if(!saved){notice('目前無法儲存，旅行紀錄會保留到分頁關閉');return;}
    if(dialog.open)return;
    clearTimeout(toastTimer);
    toast.innerHTML=`${stamp?seal(code,'toast-'+code):icon('pin')}<div><small></small><strong></strong></div>`;
    toast.querySelector('small').textContent=reason;
    toast.querySelector('strong').textContent=title;
    toast.hidden=false;
    toastTimer=setTimeout(()=>{toast.hidden=true;},2300);
  }
  return {
    open,
    stamp(station){
      if(!stations[station]||data.stamps[station])return false;
      data.stamps[station]=Date.now();
      collected(station,stations[station].name+'車站','收集到紀念章',true);
      return true;
    },
    visit(station,key,name){
      const id=station+'/'+key;
      if(!stations[station]||!Object.hasOwn(stops(station),key)||data.visits[id])return false;
      data.visits[id]=Date.now();
      collected(station,name||stops(station)[key],stations[station].name+'站 · 新足跡',false);
      return true;
    },
    ticket(from,to){
      if(!stations[from]||!stations[to]||String(from)===String(to))return false;
      const at=Date.now();
      // One souvenir ticket per direction per day, even after a reconnect.
      if(data.tickets.some(t=>t.from===from&&t.to===to&&date(t.at)===date(at)))return false;
      data.tickets.unshift({from,to,at});
      if(!save())notice('車票會保留到分頁關閉');
      if(activePage==='book')renderBook(pages.book,data);
      return true;
    },
    photo:photos.photo,
    sync(self){
      if(person?.id===self?.id&&person?.name===self?.name)return;
      person=self?{id:self.id,name:self.name}:null;
      if(activePage==='wardrobe')preview();
    },
    get active(){return dialog.open;},
    appearance(){return {...data.look};}
  };
}
