import {activeRail,COLS,doubleReason} from './layout.mjs?v=2027010501';
import {inspectTrack,repairSites} from './model-inspect.mjs?v=2027010502';

const edges={N:[0,-.5],E:[.5,0],S:[0,.5],W:[-.5,0]};
function draw(canvas,board,report,site,rotate){
  const width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,3);
  if(!width||!height)return;
  canvas.width=width*dpr;canvas.height=height*dpr;
  const rows=board.tiles.length/COLS;
  const cell=Math.min((width-16)/(rotate?rows:COLS),(height-14)/(rotate?COLS:rows));
  const g=canvas.getContext('2d');
  g.scale(dpr,dpr);
  g.translate(width/2,height/2);
  if(rotate)g.rotate(Math.PI/2);
  g.scale(cell,cell);g.translate(-COLS/2,-rows/2);
  const x=i=>i%COLS+.5,y=i=>Math.floor(i/COLS)+.5;
  g.fillStyle='#447075';
  for(let c=0;c<=COLS;c++)for(let r=0;r<=rows;r++)g.fillRect(c-.033,r-.033,.066,.066);
  function rail(index,tile,color,weight){
    const [ax,ay]=edges[tile[0]],[bx,by]=edges[tile[1]];
    const u=x(index),v=y(index);
    g.lineWidth=weight;g.strokeStyle=color;g.lineCap='round';
    g.beginPath();g.moveTo(u+ax,v+ay);
    g.quadraticCurveTo(u,v,u+bx,v+by);g.stroke();
  }
  function dot(u,v,size,color){
    g.fillStyle=color;g.beginPath();g.arc(u,v,size,0,2*Math.PI);g.fill();
  }
  board.tiles.forEach((tile,i)=>{
    if(!tile)return;
    if(tile.length===4)rail(i,tile[0]+tile[tile[3]==='1'?1:2],'#6a8f91',.13);
    rail(i,activeRail(tile),'#91e1c1',.17);
    if(tile.length===4)dot(x(i),y(i),.13,'#ffcf77');
  });
  for(const {index,side} of report.gaps){
    const [dx,dy]=edges[side];
    dot(x(index)+dx,y(index)+dy,.18,'#ff9665');
  }
  for(const [index,mode] of Object.entries(board.signals||{})){
    dot(x(index),y(index),.27,'#0b2227');
    dot(x(index),y(index),.18,mode==='red'?'#ff5b54':'#89c8ff');
  }
  if(site){
    const {index,tile}=site;
    g.fillStyle='#ffcf772c';g.strokeStyle='#ffce75';g.lineWidth=.085;
    g.beginPath();g.arc(x(index),y(index),.68,0,2*Math.PI);g.fill();g.stroke();
    if(tile){
      g.setLineDash([.13,.21]);rail(index,tile,'#ffe9ab',.13);
    }
  }
}

export function createTrackCheck({root,getBoard,action,locate,planLoop,icon}){
  const d=document.createElement('dialog');
  d.id='modelCheck';d.setAttribute('aria-labelledby','miTitle');
  d.innerHTML=`
    <div id="miHead"><b id="miTitle">軌道檢查</b><button id="miClose" aria-label="關閉軌道檢查" autofocus>${icon('close')}</button></div>
    <section id="miPlan"><canvas id="miMap" role="img" aria-label="全桌軌道圖，橙點代表未接軌端，金圈標記目前位置"></canvas>
      <div id="miStats"></div></section>
    <section id="miFind">
      <strong id="miSummary"></strong>
      <div id="miStep">
        <button id="miPrev" aria-label="上一處">${icon('exit')}</button>
        <b id="miAddress"></b><button id="miNext" aria-label="下一處">${icon('exit')}</button>
      </div>
      <p id="miReason"></p><p id="miStatus" role="status"></p>
      <div id="miActions"><button id="miLocate">放大定位</button><button id="miRepair"></button></div>
      <button id="miLoop">＋ 預覽第二環線</button>
    </section>`;
  root.append(d);
  const $=name=>d.querySelector('#mi'+name);
  let board,report,sites=[],pos=0,pending;
  const paint=()=>{if(d.open&&board)draw($('Map'),board,report,sites[pos],root.classList.contains('mtTurn'));};
  new ResizeObserver(paint).observe($('Map'));
  new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:['class']});
  function render(){
    const {gaps,straight,curves,points,loops}=report,site=sites[pos];
    const count=straight+curves+points;
    $('Stats').textContent='直軌 '+straight+'　彎軌 '+curves+'　道岔 '+points;
    $('Summary').textContent=loops+' 條可環行 · '+(gaps.length?gaps.length+' 個未接軌端':count?'軌端全接通':'尚未鋪軌');
    $('Step').hidden=!site;
    $('Prev').disabled=$('Next').disabled=sites.length<2||!!pending;
    $('Actions').hidden=!site;
    $('Reason').textContent=site?.reason||(!count?'到鋪軌畫面點空格，開始第一段鐵路。':loops?
      '綠線為目前通路。若要兩列車分開跑，可各放在一條環線上。':'檢查各處道岔的方向，讓綠線連成一圈。');
    if(site){
      const {index,tile,points,signal}=site;
      $('Address').textContent=(pos+1)+' / '+sites.length+'　'+String.fromCharCode(65+index%COLS)+(Math.floor(index/COLS)+1);
      $('Repair').hidden=!(tile||points||signal);
      $('Repair').textContent=signal?'切回自動':points?'切換道岔':tile==='EW'||tile==='NS'?'補上直線軌':'補上彎軌';
      $('Repair').disabled=$('Locate').disabled=!!pending;
    }
    $('Loop').hidden=!!doubleReason(board)||!!site;
    paint();
  }
  function sync(next){
    if(!d.open||board?.revision===next.revision)return;
    let status='';
    if(pending){
      const done=pending.signal?next.signals[pending.index]==='auto':next.tiles[pending.index]===pending.value;
      status=done?(pending.signal?'已切回自動閉塞':pending.points?'已切換道岔':'已補上軌道'):'桌面已更新，請重新確認';
      pending=null;
    }else if(board)status='桌面已更新';
    board=next;report=inspectTrack(next.tiles);sites=repairSites(next,report);
    pos=Math.min(pos,Math.max(0,sites.length-1));
    $('Status').textContent=status;
    render();
  }
  const close=()=>{d.close();board=pending=null;};
  const step=delta=>{
    pos=(pos+delta+sites.length)%sites.length;
    $('Status').textContent='';render();
  };
  $('Prev').onclick=()=>step(-1);
  $('Next').onclick=()=>step(1);
  $('Close').onclick=close;
  d.onclick=e=>{
    const r=d.getBoundingClientRect();
    if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close();
  };
  d.oncancel=e=>{e.preventDefault();close();};
  d.onkeydown=e=>e.stopPropagation();
  $('Locate').onclick=()=>{const i=sites[pos].index;close();locate(i);};
  $('Loop').onclick=()=>{close();planLoop();};
  $('Repair').onclick=()=>{
    if(pending||!board)return;
    if(getBoard()?.revision!==board.revision)return close();
    const {index,tile,points,signal}=sites[pos],expected=board.tiles[index];
    if(signal){
      pending={index,signal};$('Status').textContent='正在確認號誌…';render();
      action('signal',{index,release:true,revision:board.revision});
      return;
    }
    if(!points&&(!tile||expected!==0))return;
    pending={index,points,value:points?expected.slice(0,3)+(expected[3]==='1'?'0':'1'):tile};
    $('Status').textContent='正在確認線路…';render();
    action(points?'switch':'track',{index,expected,revision:board.revision,...(!points&&{tile})});
  };
  return {sync,close,get active(){return d.open;},
    error(message){
      if(!d.open||!pending)return false;
      pending=null;$('Status').textContent=message;render();return true;
    },
    open(){
      const next=getBoard();
      if(!next||d.open)return;
      pos=0;board=pending=null;
      d.showModal();sync(next);d.scrollTop=0;
    }};
}
