// An exhibition is an immutable, canonical blueprint. Visitors simulate the
// trains on their own device and never send driving or editing commands.
import {COLS,MAX_TRAINS,TILES,activeRail,createLayout,makeAuto,manualTrains,advanceLayout,focusLayout,
  layoutMoving,circuitRanks,layoutPose} from './layout.mjs?v=2027010404';
import {encodeBlueprint,decodeBlueprint} from './blueprint.mjs?v=2027010402';

const at=(x,z)=>x+COLS*z;
const palette=['晨光','夕照','夜景'];
const engines={electric:'電力機車',diesel:'柴油機車',steam:'蒸汽機車'};
const pad=n=>String(n).padStart(2,'0');
const albumKey='rail-model-expo-v1';
const maxEntries=48;

// Trace the corner posts of a closed line. Each cell on the route has two
// neighbours, so curves and straights use exactly the workshop tile codes.
function circuit(tiles,corners){
  const route=[];
  for(let i=0;i<corners.length;i++){
    let [x,z]=corners[i];
    const [u,v]=corners[(i+1)%corners.length];
    if(x!==u&&z!==v)throw new Error('Diagonal rail');
    const dx=Math.sign(u-x),dz=Math.sign(v-z);
    while(x!==u||z!==v){
      route.push(at(x,z));x+=dx;z+=dz;
    }
  }
  const dir=step=>step===-COLS?'N':step===COLS?'S':step===1?'E':'W';
  route.forEach((n,i)=>{
    const a=dir(route[(i+1)%route.length]-n),b=dir(route.at(i-1)-n);
    if(tiles[n])throw new Error('Overlapping lines');
    tiles[n]=TILES.find(pair=>pair.includes(a)&&pair.includes(b));
  });
}
function curate({name,story,light,rows,lines,trains,decor,structures,signals,sensor}){
  const l=createLayout(0);
  l.tiles=Array(rows*COLS).fill(0);
  for(const corners of lines)circuit(l.tiles,corners);
  trains.forEach(([x,z,exit,...consist],key)=>{
    const t={...makeAuto(at(x,z),exit,.5),level:0,target:0,driver:null,consist,
      freight:consist.some(car=>car==='container'||car==='tank')};
    if(!key)Object.assign(l,t);
    else l.trains.push({...t,key});
  });
  for(const [kind,cells] of Object.entries(decor))for(const [x,z] of cells)l.decor[at(x,z)]=kind;
  for(const [x,z,kind] of structures)l.structures[at(x,z)]=kind;
  for(const [x,z] of signals)l.signals[at(x,z)]='auto';
  l.sensor=at(...sensor);
  const code=encodeBlueprint(l);
  if(!code)throw new Error('Invalid exhibit '+name);
  return {name,story,light,code};
}
export const exhibits=[
  curate({
    name:'晨霧溪橋',light:0,rows:8,
    story:'稻田邊的早班車爬上鋼橋，對岸的貨列正從山腳轉出。',
    lines:[
      [[1,1],[10,1],[10,5],[9,5],[9,6],[1,6]],
      [[2,2],[5,2],[5,3],[8,3],[8,5],[2,5]]
    ],
    trains:[[5,6,'E','electric','coach','coach','coach'],[6,5,'W','diesel','container','tank']],
    decor:{
      field:[[3,3],[4,3],[3,4],[4,4],[7,7]],station:[[3,7],[7,4]],trees:[[6,2],[9,2],[9,4],[10,6]],
      shop:[[2,7],[6,4]],home:[[4,7],[9,3]]
    },
    structures:[[5,6,'bridge'],[10,3,'tunnel'],[3,2,'turntable']],
    signals:[[7,6],[4,5],[8,1]],sensor:[3,6]
  }),
  curate({
    name:'杉林折返彎',light:1,rows:12,
    story:'沿著杉林追一縷白煙，穿出隧道後，看夕陽照亮河谷。',
    lines:[
      [[1,1],[5,1],[5,0],[10,0],[10,4],[11,4],[11,10],[6,10],[6,11],[1,11],[1,8],[0,8],[0,4],[1,4]],
      [[2,3],[7,3],[7,2],[9,2],[9,6],[7,6],[7,8],[3,8],[3,7],[2,7]]
    ],
    trains:[[8,10,'E','steam','coach','coach'],[5,8,'W','electric','coach','coach','coach']],
    decor:{
      trees:[[0,3],[2,2],[4,2],[2,8],[2,9],[3,9],[9,7],[10,7],[10,8],[7,9],[10,11],[8,1],[8,4]],
      field:[[4,6],[5,6],[6,6],[5,7]],station:[[4,9],[6,2],[4,10]],shop:[[5,9],[8,7]],home:[[3,10],[9,8],[8,8]]
    },
    structures:[[9,10,'bridge'],[5,3,'bridge'],[1,9,'tunnel'],[10,2,'tunnel'],[9,4,'tunnel']],
    signals:[[2,4],[3,11],[11,7],[6,8]],sensor:[4,11]
  }),
  curate({
    name:'燈街夜行',light:2,rows:16,
    story:'三列車繞過兩座小鎮。換到末班客車，沿窗數一盞盞燈籠。',
    lines:[
      [[1,1],[10,1],[10,5],[8,5],[8,7],[10,7],[10,14],[1,14],[1,11],[3,11],[3,8],[1,8]],
      [[2,2],[9,2],[9,4],[7,4],[7,6],[2,6]],
      [[4,8],[9,8],[9,13],[2,13],[2,12],[4,12]]
    ],
    trains:[[4,6,'E','electric','coach','coach','coach'],[7,1,'W','diesel','coach','coach'],
      [7,13,'W','steam','tank','container']],
    decor:{
      station:[[4,7],[5,0],[4,15],[7,9]],
      shop:[[2,7],[3,7],[5,7],[6,7],[7,7],[3,3],[4,3],[6,9],[8,9],[5,12],[6,12],[8,12]],
      home:[[3,4],[4,4],[6,4],[5,9],[5,10],[6,10],[7,10],[8,10],[3,15],[5,15],[9,6]],
      trees:[[0,5],[0,6],[2,9],[2,10],[8,11],[3,5],[8,15],[10,6],[9,15],[8,3]],
      field:[[6,11],[7,11],[5,11]]
    },
    structures:[[5,1,'bridge'],[6,8,'bridge'],[6,14,'bridge'],[10,4,'tunnel'],[1,12,'tunnel'],[9,11,'turntable']],
    signals:[[2,1],[5,6],[7,13],[3,14],[10,11]],sensor:[4,6]
  })
];

export function exhibitionLink(origin,code){
  if(!decodeBlueprint(code))return null;
  // Build from the origin only. Never retain the room query, seat or old hash.
  return new URL('/n-gauge/#exhibit='+code,origin==='null'?'https://train.sectools.tw':origin).href;
}

export function exhibitRun(code){
  const l=decodeBlueprint(code);
  if(!l)return null;
  const ranks=circuitRanks(l.tiles,[]);
  const fleet=manualTrains(l);
  if(l.auto)fleet.push(l.auto);
  fleet.forEach((train,i)=>{
    // A visitor can still inspect an unfinished line without losing a train
    // over the open end. Closed circuits run using the normal block rules.
    const run=ranks[train.index]>0;
    train.level=run?1:0;
    train.target=run?[34,28,31][i%3]:0;
  });
  return l;
}
export function readExhibitAlbum(raw){
  const album={published:[],favorites:[]};
  try{
    const saved=JSON.parse(raw);
    for(const key of Object.keys(album)){
      if(!Array.isArray(saved?.[key]))continue;
      const seen=new Set();
      for(const item of saved[key].slice(0,maxEntries)){
        if(!item||seen.has(item.code)||!decodeBlueprint(item.code))continue;
        seen.add(item.code);
        album[key].push({code:item.code,date:Number.isSafeInteger(item.date)&&item.date>0&&item.date<9e12?item.date:0});
      }
    }
  }catch{/* A broken local entry should not block the authored exhibits. */}
  return album;
}
const describe=code=>exhibits.find(e=>e.code===code)||
  {code,name:'旅人展品 '+code.slice(-4),light:1,story:'一份可以自在參觀的模型桌副本，不會更動原作。'};

// Album covers are plans drawn from the actual rails. No off-screen WebGL
// contexts, network thumbnails or copies of a visitor's screenshots.
function drawPlan(canvas,l,light){
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const rows=l.tiles.length/COLS,scale=Math.min((w-16)/COLS,(h-16)/rows);
  const [ground,river,grove,tiles,ink]=[
    ['#b4c787','#489e9d','#267255','#f6c464','#253e3b'],
    ['#d1a46c','#6b9496','#37584a','#f7d488','#3e3435'],
    ['#1e4951','#387187','#4b8175','#ffc765','#122131']
  ][light];
  g.fillStyle=ground;g.fillRect(0,0,w,h);
  g.save();g.translate(w/2-(COLS-1)*scale/2,h/2-(rows-1)*scale/2);g.scale(scale,scale);
  g.strokeStyle=river;g.lineWidth=.67;g.beginPath();
  for(let z=-h/scale;z<=rows+h/scale;z+=.1)g.lineTo(5.2+Math.sin(z*1.7)*.56,z);
  g.stroke();
  for(const [s,kind] of Object.entries(l.decor)){
    const x=s%COLS,z=Math.floor(s/COLS);
    if(kind==='trees'){
      g.fillStyle=grove;g.beginPath();g.arc(x,z,.41,0,Math.PI*2);g.fill();
    }else{
      g.fillStyle=kind==='field'?tiles:kind==='station'?'#fff6d4':'#c46339';
      g.fillRect(x-.38,z-.32,.76,.64);
      g.fillStyle=ink;g.fillRect(x-.32,z-.23,.55,.09);
    }
  }
  const edges={N:[0,-.5],E:[.5,0],S:[0,.5],W:[-.5,0]};
  g.beginPath();
  l.tiles.forEach((raw,i)=>{
    if(!raw)return;
    const [a,b]=activeRail(raw),x=i%COLS,z=Math.floor(i/COLS);
    g.moveTo(x+edges[a][0],z+edges[a][1]);
    g.quadraticCurveTo(x,z,x+edges[b][0],z+edges[b][1]);
  });
  g.lineCap='round';g.strokeStyle=ink;g.lineWidth=.43;g.stroke();
  g.strokeStyle='#fff2cc';g.lineWidth=.15;g.stroke();
  const trains=manualTrains(l);
  if(l.auto)trains.push(l.auto);
  for(const t of trains){
    const p=layoutPose({...l,...t});
    g.fillStyle=ink;g.beginPath();g.arc(p.x,p.z,.52,0,Math.PI*2);g.fill();
    g.fillStyle='#ffbc4b';g.beginPath();g.arc(p.x,p.z,.36,0,Math.PI*2);g.fill();
  }
  g.restore();
}
function postcard(source,title,light){
  const c=document.createElement('canvas'),g=c.getContext('2d');
  const factor=Math.min(2,Math.max(1,1024/source.width),2048/Math.max(source.width,source.height));
  const w=Math.round(source.width*factor),h=Math.round(source.height*factor);
  const edge=Math.round(w*.031),footer=Math.round(w*.15);
  c.width=w+2*edge;c.height=h+edge+footer;
  g.fillStyle='#fff1d4';g.fillRect(0,0,c.width,c.height);
  g.fillStyle=['#366761','#825844','#1a2947'][light];g.fillRect(edge,edge,w,h);
  g.drawImage(source,edge,edge,w,h);
  g.save();g.translate(edge,edge+h);g.scale(w/1000,w/1000);
  g.fillStyle='#234446';
  g.font='700 51px "Songti TC",serif';g.fillText(title,0,67,660);
  const today=new Date();
  const date=today.getFullYear()+'.'+pad(today.getMonth()+1)+'.'+pad(today.getDate());
  g.font='600 26px system-ui';g.fillText('鐵道模型展   /   '+palette[light]+'     ·     '+date,2,114);
  g.strokeStyle='#be5533';g.fillStyle=g.strokeStyle;g.lineWidth=3;
  g.translate(923,73);g.rotate(-.13);g.textAlign='center';
  for(const r of [56,62]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  g.font='bold 53px serif';g.fillText('N',0,7);
  g.fillRect(-41,13,82,2);g.font='bold 20px system-ui';g.fillText('9 mm',0,36);
  g.restore();
  return c;
}

const symbols={
  camera:'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  heart:'M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z',
  album:'M5 3h14v18H5z M9 3v18 M12 8h4 M12 12h4',
  share:'M12 15V3 M7 8l5-5 5 5 M5 11H3v10h18V11h-2',
  copy:'M8 8h13v13H8z M16 8V3H3v13h5',
  bulb:'M10 21h4 M9 18c0-5-4-4-4-9a7 7 0 0 1 14 0c0 5-4 4-4 9z'
};
const icon=key=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[key]+'"/></svg>';
const noop=()=>{};

export function createExpo(parent,{asset=path=>path,sound=noop,notify=noop,getState,copy}){
  const d=document.createElement('dialog');
  d.id='modelExpo';d.setAttribute('aria-labelledby','mxTitle');
  d.innerHTML=`
    <div class="mxTour">
      <div class="mxBar">
        <h2 id="mxTitle" tabindex="-1">鐵道模型展</h2>
        <button id="mxAlbum">${icon('album')}展品冊</button>
        <button id="mxClose" aria-label="離開模型展">關閉</button>
      </div>
      <div class="mxStage">
        <canvas id="mxMap" width="960" height="640" aria-label="展品軌道圖"></canvas>
        <div class="mxTools">
          <button id="mxLight">${icon('bulb')}<span>晨光</span></button>
          <button id="mxPhoto">${icon('camera')}拍照</button>
        </div>
        <p id="mxMeter"></p>
        <p id="mxMessage" role="status" hidden></p>
      </div>
      <div class="mxInfo">
        <button id="mxPrev" aria-label="上一件展品">‹</button>
        <div><strong id="mxName"></strong><small id="mxStory"></small></div>
        <button id="mxNext" aria-label="下一件展品">›</button>
      </div>
      <div class="mxBottom">
        <div class="mxCamera" role="group" aria-label="觀賞視角">
          <button data-lens="orbit">跟拍</button><button data-lens="cab">車內</button>
          <button data-lens="table">俯瞰</button><button id="mxSwitch">換車</button>
        </div>
        <div class="mxLinks">
          <button id="mxFavorite">${icon('heart')}<span>收藏</span></button>
          <button id="mxShare">${icon('share')}分享</button>
          <button id="mxCopy">${icon('copy')}做副本</button>
          <button class="mxGold" id="mxPublish">展出我的桌</button>
        </div>
      </div>
    </div>
    <div class="mxVeil" hidden>
      <div class="mxSheet" role="dialog" aria-modal="true" aria-labelledby="mxSubject">
        <div class="mxBar"><h3 id="mxSubject" tabindex="-1"></h3><button id="mxBack">返回</button></div>
        <div class="mxScroll">
          <section id="mxBook" hidden>
            <div id="mxTabs" role="group" aria-label="展品分類">
              <button data-tab="curated">主題展</button>
              <button data-tab="published">我的展出</button>
              <button data-tab="favorites">我的收藏</button>
            </div>
            <div id="mxIndex"></div>
            <p class="mxTip">展出與收藏都保存在這台裝置，最多各 48 件。</p>
          </section>
          <section id="mxLink" hidden>
            <div class="mxCard"><canvas width="330" height="238" aria-hidden="true"></canvas>
              <div><strong id="mxCaption"></strong><small id="mxSize"></small></div>
            </div>
            <p id="mxPrivacy"></p>
            <button id="mxConfirm" class="mxGold">存入展品冊並產生連結</button>
            <div id="mxSharing">
              <input id="mxUrl" readonly aria-label="唯讀展覽連結">
              <div class="mxActions">
                <button id="mxClipboard" class="mxGold">複製連結</button>
                <button id="mxSend">分享給朋友</button>
              </div>
            </div>
          </section>
          <section id="mxPrint" hidden>
            <img id="mxImage" alt="鐵道模型展紀念明信片">
            <p class="mxTip">可以長按明信片儲存圖片。</p>
            <div class="mxActions"><a class="mxGold" id="mxDownload">下載明信片</a><button id="mxSendPhoto">分享照片</button></div>
          </section>
          <p id="mxNote" role="status"></p>
        </div>
      </div>
    </div>`;
  parent.append(d);
  const $=id=>d.querySelector('#mx'+id),find=q=>d.querySelector(q),all=q=>[...d.querySelectorAll(q)];
  const veil=find('.mxVeil'),tour=find('.mxTour'),lenses=all('[data-lens]');
  let album;
  try{album=readExhibitAlbum(localStorage.getItem(albumKey));}
  catch{album=readExhibitAlbum(null);}
  let open=false,current,board,light,watch,lens,source,view,revision=0;
  let last=0,timer,messageTimer,request=0,photoUrl,focusBefore,renderLost=false,photoFrame;
  const paused=()=>!open||!veil.hidden||document.hidden||renderLost;

  function message(text,stay=false){
    clearTimeout(messageTimer);
    $('Message').textContent=text;$('Message').hidden=!text;
    if(text&&!stay)messageTimer=setTimeout(()=>{$('Message').hidden=true;},3000);
  }
  function close(){
    if(!open)return;
    open=false;request++;
    clearInterval(timer);clearTimeout(messageTimer);cancelAnimationFrame(photoFrame);
    releasePhoto();view?.dispose();view=null;source?.remove();source=null;
    document.removeEventListener('visibilitychange',pause);
    if(d.open)d.close();
    parent.dispatchEvent(new CustomEvent('modelreturn'));
  }
  function update(){
    view?.update(focusLayout(board,watch));
  }
  function pause(){
    last=performance.now();
    view?.suspend(paused());
    if(!paused())update();
  }
  function tick(){
    if(paused()||!view||!layoutMoving(board))return;
    const now=performance.now();
    advanceLayout(board,board.time+Math.min(1500,now-last));last=now;
    update();
  }
  function readout(speed,l){
    const status=l.dwellUntil>l.time?'停站':l.waiting?'等待放行':!l.level&&!l.speed?'靜態展示':speed+' km/h';
    const text=pad((l.key??0)+1)+' · '+engines[l.consist[0]]+'   /   '+status;
    if($('Meter').textContent!==text)$('Meter').textContent=text;
  }
  function camera(mode){
    lens=mode;
    $('Meter').hidden=mode==='cab';
    for(const b of lenses)b.setAttribute('aria-pressed',String(b.dataset.lens===mode));
    view?.camera(mode);
    if(mode==='orbit'){
      const angle=[.51,-.61,2.69][current.light];
      view?.frame?.({angle,elevation:current.light===1?.42:.51,zoom:1.04,lift:.095,offset:0});
    }
  }
  function switchTo(key){
    if(key===undefined||key===watch)return;
    tick();watch=key;update();sound('points');
  }
  function time(value){
    light=value;d.dataset.light=value;
    $('Light').querySelector('span').textContent=palette[value];
    view?.light(value);
  }
  function enableView(ready){
    for(const b of [...lenses,$('Light')])b.disabled=!ready;
    $('Switch').disabled=!ready||!board.trains.length;
    $('Map').hidden=ready;
    if(source)source.hidden=!ready;
  }
  async function init(){
    const token=++request;
    enableView(false);
    $('Photo').disabled=true;
    try{
      const {createModelView}=await import('./model-view.mjs?v=2027010407');
      if(!open||request!==token)return;
      source=document.createElement('canvas');source.id='mxCanvas';
      source.setAttribute('aria-label','展品模型，拖曳環顧，雙指縮放');
      source.setAttribute('aria-busy','true');
      find('.mxStage').prepend(source);
      view=createModelView(source,{asset,sound,readout,choose(_i,key){switchTo(key);},
        action(name){if(name==='horn'){view.horn();sound('horn');}},
        failed(failed){
          renderLost=failed;enableView(!failed);pause();
          message(failed?'畫面中斷，暫時顯示展品軌道圖。':'展品已恢復。',failed);
        }});
      view.tool('inspect');enableView(true);
      update();camera(lens);time(light);pause();
    }catch(error){
      if(!open||request!==token)return;
      view?.dispose();view=null;source?.remove();source=null;
      enableView(false);
      message('這台裝置暫時無法顯示 3D，仍可看軌道圖和收藏。',true);
      console.warn('Model exhibition renderer unavailable',error);
    }finally{
      if(open&&request===token)$('Photo').disabled=false;
    }
  }
  function favorite(){
    const added=album.favorites.some(item=>item.code===current.code);
    $('Favorite').setAttribute('aria-pressed',String(added));
    $('Favorite').querySelector('span').textContent=added?'已收藏':'收藏';
  }
  function show(item){
    current=item;
    board=exhibitRun(item.code);
    // Make automatic stock a selectable passenger camera in this preview.
    // The saved code and the original layout still contain an automatic car.
    if(board.auto){
      board.trains.push({...board.auto,key:MAX_TRAINS});
      board.auto=null;
    }
    board.revision=++revision;
    watch=0;last=performance.now();
    const index=exhibits.indexOf(item);
    $('Name').textContent=(index===-1?'':pad(index+1)+'  /  ')+item.name;
    $('Story').textContent=item.story;
    drawPlan($('Map'),board,item.light);
    if(view)enableView(!renderLost);
    readout(0,board);favorite();update();camera('orbit');time(item.light);
    if(view&&!renderLost)message('');
  }
  function adjacent(delta){
    const index=exhibits.indexOf(current);
    const next=index<0?(delta===1?0:exhibits.length-1):(index+exhibits.length+delta)%exhibits.length;
    show(exhibits[next]);sound('click');
  }

  function sheet(section,title){
    tick();
    focusBefore=document.activeElement;
    for(const id of ['Book','Link','Print'])$(id).hidden=id!==section;
    $('Subject').textContent=title;$('Note').textContent='';
    veil.hidden=false;tour.inert=true;
    find('.mxScroll').scrollTop=0;
    $('Subject').focus({preventScroll:true});
    pause();
  }
  function releasePhoto(){
    if(!photoUrl)return;
    URL.revokeObjectURL(photoUrl);photoUrl=null;
    $('Image').removeAttribute('src');$('Download').removeAttribute('href');
    $('SendPhoto').onclick=null;
  }
  function back(){
    releasePhoto();
    tour.inert=false;veil.hidden=true;pause();
    if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
  }
  function store(){
    try{localStorage.setItem(albumKey,JSON.stringify(album));return true;}
    catch{return false;}
  }
  const temporary='瀏覽器無法儲存，展品冊只保留到這次遊戲結束。';
  function remember(key,code){
    album[key]=[{code,date:Date.now()},...album[key].filter(v=>v.code!==code)].slice(0,maxEntries);
    return store();
  }
  function card(el,l,title,date){
    const count=manualTrains(l).length+Number(!!l.auto);
    const day=date?new Date(date).toLocaleDateString('zh-TW')+' · ':'';
    el.querySelector('strong').textContent=title;
    el.querySelector('small').textContent=day+COLS+' × '+l.tiles.length/COLS+' 格 · '+count+' 列車';
  }
  function list(key){
    const curated=key==='curated';
    const items=curated?exhibits:album[key];
    $('Index').replaceChildren();$('Note').textContent='';
    for(const b of all('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===key));
    if(!items.length){
      const p=document.createElement('p');
      p.textContent=key==='favorites'?'按「收藏」，就能在這裡再次參觀喜歡的作品。':'按「展出我的桌」，把現在的模型桌留在這裡。';
      $('Index').append(p);
    }
    for(const {code,date} of items){
      const item=describe(code),l=decodeBlueprint(code);
      const row=document.createElement('div');row.className='mxRow';
      const button=document.createElement('button');button.className='mxCard';
      button.innerHTML='<canvas width="226" height="168" aria-hidden="true"></canvas><div><strong></strong><small></small></div>';
      drawPlan(button.firstChild,l,item.light);card(button,l,item.name,date);
      button.onclick=()=>{back();show(item);sound('click');};
      row.append(button);
      if(!curated){
        const remove=document.createElement('button');
        remove.textContent='移除';
        remove.setAttribute('aria-label','從展品冊移除 '+item.name);
        remove.onclick=()=>{
          if(remove.textContent==='移除'){remove.textContent='確定';return;}
          album[key]=album[key].filter(e=>e.code!==code);
          favorite();list(key);
          if(!store())$('Note').textContent=temporary;
        };
        row.append(remove);
      }
      $('Index').append(row);
    }
  }
  function link(code,publish){
    const l=decodeBlueprint(code);
    if(!l){message('等模型桌載入完成後，再試一次。');return;}
    const item=describe(code);
    sheet('Link',publish?'展出我的桌':'分享唯讀展覽');
    drawPlan($('Link').querySelector('canvas'),l,item.light);
    card(find('#mxLink .mxCard'),l,publish?'目前的模型桌':item.name);
    $('Privacy').textContent='連結只包含此刻的軌道、造景與共用車。沒有房號、私人車或玩家資料，訪客可以參觀、收藏或另做副本。';
    $('Confirm').hidden=!publish;
    $('Sharing').hidden=publish;
    $('Send').hidden=!navigator.share;
    const url=exhibitionLink(location.origin,code);
    $('Url').value=url;
    $('Confirm').onclick=()=>{
      const saved=remember('published',code);
      $('Confirm').hidden=true;$('Sharing').hidden=false;
      $('Subject').textContent='分享唯讀展覽';
      $('Note').textContent=saved?'已存入「我的展出」。只有拿到連結的人能看到這份快照。':temporary;
      sound('stamp');
    };
    $('Clipboard').onclick=async()=>{
      try{
        await navigator.clipboard.writeText(url);
        $('Note').textContent='已複製唯讀展覽連結。';
      }catch{
        $('Url').focus();$('Url').select();$('Url').setSelectionRange(0,url.length);
        $('Note').textContent='長按上方網址即可複製。';
      }
    };
    $('Send').onclick=()=>share({title:'鐵道模型展 · '+item.name,url});
  }
  async function share(data){
    try{await navigator.share(data);}
    catch(e){if(e.name!=='AbortError')$('Note').textContent=data.url?'請改用複製連結。':'請先下載明信片再分享。';}
  }
  function snap(){
    // Draw the postcard in the same animation frame as WebGL, before the
    // browser discards its back buffer. No preserveDrawingBuffer cost at rest.
    const token=request,code=current.code;
    $('Photo').disabled=true;
    const valid=()=>open&&token===request&&code===current.code&&veil.hidden;
    const failed=()=>{if(valid())message('拍照失敗，請等場景載入後再試。');};
    if(view&&!renderLost)view.light(light);
    photoFrame=requestAnimationFrame(()=>{
      $('Photo').disabled=false;
      if(!valid())return;
      try{
        const c=postcard(view&&!renderLost?source:$('Map'),current.name,light);
        c.toBlob(blob=>{
          if(!blob)return failed();
          if(!valid())return;
          const filename='鐵道模型展-'+current.name+'.png';
          photoUrl=URL.createObjectURL(blob);
          $('Image').src=$('Download').href=photoUrl;
          $('Download').download=filename;
          const files=[new File([blob],filename,{type:'image/png'})];
          $('SendPhoto').hidden=!navigator.share||!navigator.canShare?.({files});
          $('SendPhoto').onclick=()=>share({files});
          sheet('Print','紀念明信片');sound('stamp');
        });
      }catch(e){console.warn('Exhibition photo unavailable',e);failed();}
    });
  }

  $('Album').onclick=()=>{sheet('Book','展品冊');list('curated');};
  for(const button of all('[data-tab]'))button.onclick=()=>list(button.dataset.tab);
  $('Photo').onclick=snap;
  $('Favorite').onclick=()=>{
    const existed=album.favorites.some(item=>item.code===current.code);
    if(existed)album.favorites=album.favorites.filter(item=>item.code!==current.code);
    const ok=existed?store():remember('favorites',current.code);
    favorite();sound(existed?'click':'stamp');
    message(ok?(existed?'已從收藏移除。':'已加入展品冊的「我的收藏」。'):temporary);
  };
  $('Share').onclick=()=>link(current.code,false);
  if(!getState)$('Publish').hidden=true;
  $('Publish').onclick=()=>link(encodeBlueprint(getState()),true);
  $('Copy').onclick=()=>{const {code}=current;close();copy(code);};
  $('Light').onclick=()=>{time((light+1)%3);sound('click');};
  $('Prev').onclick=()=>adjacent(-1);
  $('Next').onclick=()=>adjacent(1);
  $('Switch').onclick=()=>{
    const fleet=manualTrains(board);
    const i=fleet.findIndex(t=>(t.key??0)===watch);
    switchTo(fleet[(i+1)%fleet.length].key??0);
  };
  for(const b of lenses)b.onclick=()=>{camera(b.dataset.lens);sound('click');};
  $('Back').onclick=back;
  $('Close').onclick=close;
  veil.onclick=e=>{if(e.target===veil)back();};
  d.oncancel=e=>{e.preventDefault();if(veil.hidden)close();else back();};
  d.onclose=()=>{if(!d.open)close();};
  d.addEventListener('keydown',e=>e.stopPropagation());
  return {
    open(code){
      const invalid=code!==undefined&&!decodeBlueprint(code);
      if(open){back();show(invalid||!code?exhibits[0]:describe(code));}
      else{
        open=true;renderLost=false;veil.hidden=true;tour.inert=false;
        d.showModal();$('Title').focus({preventScroll:true});
        message('');show(invalid||!code?exhibits[0]:describe(code));
        document.addEventListener('visibilitychange',pause);
        timer=setInterval(tick,700);
        init();
      }
      if(invalid)message('這份展品連結不完整，先帶你看主題展。');
    },
    close
  };
}
