'use strict';
const $=id=>document.getElementById(id);
const stages=[
  {name:'緩行',bpm:90,gap:8,duration:9,count:10},
  {name:'尖峰',bpm:108,gap:6,duration:8,count:16},
  {name:'末班衝刺',bpm:126,gap:4,duration:7,count:22}
];
const names=['燈塔','北港','南町','機場'], letters='ABCD';
const colors=['#65eade','#ffd46f','#ff9076','#bab0ff'];
const lang=document.documentElement.lang;
const local=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
const retryLabel=local('重試同一班表','Retry schedule','同じダイヤで再挑戦');
const sound=createScore(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const map=$('map'),ctx=map.getContext('2d'),back=document.createElement('canvas');
let W,H,D,paths,nodes,stage=0,mode='intro',beat=0,last=0,muted=false,pausedFrom,hold=false;
let points,orders,trains,sent,depart,good,combo,score,perfect,mistakes,bursts,noticeEnd,preset;
const clamp=(a,min,max)=>Math.min(max,Math.max(min,a));
const config=()=>stages[stage];
const soundtrack=createTrack();
const tempo=()=>soundtrack.selected()?100:config().bpm;
const buttons=[];
function el(type,parent,cls){
  const item=document.createElement(type);parent.append(item);
  if(cls)item.className=cls;
  return item;
}
const stops=names.map((n,i)=>{
  const stop=el('div',$('stations'),'stop');
  stop.innerHTML='<b>'+letters[i]+'</b>'+n;
  stop.style.setProperty('--c',colors[i]);return stop;
});
for(let i=0;i<3;i++){
  const point=el('button',$('points')),key=el('button',$('switches'));
  point.textContent=i+1;
  point.onclick=key.onclick=()=>flip(i);
  buttons.push({point,key});
}
const bars=Array.from({length:16},()=>el('i',$('beats')));
// A single destination board sits outside the map so it never hides a junction.
const guide=document.createElement('div');
guide.id='routeGuide';guide.dataset.original='';
guide.innerHTML=`<div class="cabLine">
  <svg viewBox="0 0 48 25" aria-hidden="true">
    <path stroke="#568090" d="M1 22.5H48M1 24.5H48"/>
    <path fill="currentColor" d="M1 3h31q6 0 9 6l4 7q1 4-4 4H1z"/>
    <path fill="#102135" d="M1 6h10v6H1zm13 0h5v13h-5zm8 0h6v6h-6zm9 0h6l4 7H31zM1 15h11v2H1zm20 0h16v2H21z"/>
    <rect x="39" y="15" width="4" height="2" fill="#fff"/>
    <g fill="#9aafc3" stroke="#081625"><circle cx="7" cy="20" r="2.4"/><circle cx="29" cy="20" r="2.4"/><circle cx="35" cy="20" r="2.4"/></g>
  </svg><b id="target"></b></div>
  <span id="advice" aria-live="polite"></span><span id="until"></span><span id="misses"></span>`;
$('city').before(guide);
const retry=document.createElement('button');
retry.id='retry';retry.value='retry';retry.textContent=retryLabel;
$('exit').after(retry);
const pathName=(i,value)=>i===0?['AB','CD'][value]:letters[(i-1)*2+value];
const previewDest=()=>2*points[0]+points[points[0]+1];
function updateText(id,text){
  if($(id).textContent!==text)$(id).textContent=text;
}
function interlocks(){
  buttons.forEach(({point,key},i)=>{
    const busy=locked(i);
    if(point.classList.contains('busy')===busy)return;
    for(const b of [point,key]){
      b.classList.toggle('busy',busy);
      b.setAttribute('aria-disabled',String(busy));
    }
  });
}
function guideRoute(){
  let dest=0,hint=-1,advice='',until='';
  if(mode==='intro'){
    dest=previewDest();
    advice=local('試點 1 換線，2、3 選站','Try 1 for line, 2 or 3 for stop','1 で分岐、2・3 で駅を選択');
    until=local('首班 A','First A','始発 A');
  }else{
    // Reserve a switch for its nearest train. Never ask for a change that would
    // send a preceding train down the wrong branch, even at the shortest gap.
    let next=null,change=null,seen=0;
    for(const t of trains){
      if(t.to!=null||t.fork!=null&&t.fork!==(t.dest>>1))continue;
      const fork=t.fork==null,i=fork?0:t.fork+1;
      if(seen&(1<<i))continue;
      seen|=1<<i;
      const value=fork?t.dest>>1:t.dest%2,at=t.at+config().duration*(fork?1:2);
      const action={i,value,at,dest:t.dest};
      if(!next||at<next.at)next=action;
      if(points[i]!==value&&(!change||at<change.at))change=action;
    }
    const action=stage===0&&change||next;
    if(action){
      const {i,value,at}=action,n=i+1,remaining=Math.ceil(at-beat);
      dest=action.dest;
      until=local(remaining+' 拍',remaining+(remaining===1?' beat':' beats'),remaining+' 拍');
      if(stage!==0)advice=local('即將通過道岔 '+n,'Next switch '+n,'次はポイント '+n);
      else if(points[i]===value)advice=local('道岔 '+n+' 已對準','Switch '+n+' set','ポイント '+n+' 設定済み');
      else if(locked(i))advice=local('道岔 '+n+' 通過中','Switch '+n+' locked','ポイント '+n+' 通過中');
      else{
        const path=pathName(i,value);
        hint=i;
        advice=local('點 '+n+' 切到 '+path,'Tap '+n+' for '+path,n+' を押して '+path+' へ');
      }
    }else{
      dest=trains[0]?.dest??orders[sent];
      advice=trains.length?local('列車進站中','Approaching station','まもなく到着')
        :hold?local('發車暫停中','Departures held','発車保留中'):local('準備發車','Ready to depart','発車待ち');
    }
  }
  if(guide.dataset.dest!==String(dest)){
    guide.dataset.dest=dest;
    guide.style.setProperty('--route',colors[dest]||'#a3bbca');
    updateText('target',letters[dest]||'–');
  }
  updateText('advice',advice);
  updateText('until',until);
  updateText('misses',mode==='intro'?'':local('錯站 ','Miss ','誤着 ')+mistakes+'/3');
  if(guide.dataset.hint!==String(hint)){
    guide.dataset.hint=hint;
    buttons.forEach(({point,key},i)=>{
      for(const b of [point,key])b.classList.toggle('suggest',i===hint);
    });
  }
}
function best(){
  try{return Number(localStorage.getItem('dispatch-v1-'+stage))||0}catch{return 0}
}
function reset(replay=false){
  mode='intro';beat=0;points=replay?preset.slice():[0,0,1];sent=0;depart=0;hold=false;
  const c=config();
  if(!replay)orders=[0,3,1,2];
  while(orders.length<c.count){
    const last=orders.at(-1);
    orders.push((last+1+Math.floor(Math.random()*3))%4);
  }
  trains=[];bursts=[];good=combo=score=perfect=mistakes=noticeEnd=0;
  $('setup').hidden=false;$('run').hidden=true;$('pause').disabled=true;
  $('record').textContent=c.count+' 班 · 每 '+c.gap+' 拍發車 · 最佳 '+best();
  $('service').textContent=c.name+' · '+c.count+' 班';
  $('bpm').textContent=tempo();
  $('cue').textContent='';$('tip').textContent=local('把列車送到同字母的車站。踩準節拍切換可加分，錯站三次結束。','Match trains to station letters. Switch on the beat for a bonus. Three misses end the shift.','同じ文字の駅へ誘導。拍に合わせて切り替えると加点。誤着3回で終了。');
  document.querySelectorAll('.choices button').forEach((b,i)=>b.setAttribute('aria-pressed',i===stage));
  interlocks();sync();guideRoute();paint();wake();
}
function sync(){
  $('arrived').textContent=good+' / '+orders.length;
  $('score').textContent=String(score).padStart(5,'0');$('chain').textContent=combo;
  const q=$('queue');q.replaceChildren();
  orders.slice(sent,sent+3).forEach(dest=>{
    const b=el('b',q);b.textContent=letters[dest];b.style.setProperty('--c',colors[dest]);
  });
  if(!q.children.length)q.textContent='已發完';
  $('hold').disabled=sent>=orders.length;
  const dispatchLabel={en:['Hold','Release'],ja:['発車待ち','発車再開']}[document.documentElement.lang]||['暫停發車','恢復發車'];
  $('hold').textContent=dispatchLabel[Number(hold)];
  $('hold').setAttribute('aria-pressed',hold);
  buttons.forEach(({point,key},i)=>{
    const path=pathName(i,points[i]),n=i+1;
    key.innerHTML='<b>'+n+'</b>'+path;
    const label=local('道岔 '+n+'，目前通往 '+path+'，按下切換','Switch '+n+' to '+path+', tap to change','ポイント '+n+' は '+path+' 方面、押して切り替え');
    for(const b of [key,point]){b.setAttribute('aria-label',label);b.title=label;}
  });
}
function start(){
  if(mode==='intro')preset=points.slice();
  else{soundtrack.close();sound.stop();reset(true)}
  mode='run';beat=0;bursts=[];noticeEnd=0;sound.start(0);if(soundtrack.selected())soundtrack.open();last=performance.now();
  $('setup').hidden=true;$('run').hidden=false;$('pause').disabled=false;
  $('tip').textContent=matchMedia('(pointer: coarse)').matches
    ?local('點地圖或下方數字切換道岔。暫停發車後，在途列車會繼續行駛。','Tap a switch on the map or below it. Hold only stops new departures.','地図か下の数字をタップ。発車を保留しても走行中の列車は進みます。')
    :'按 1、2、3 切換道岔，空白鍵暫停發車，P 暫停遊戲。';
  advance(0);paint();wake();
}
function tell(text,duration=1.6){
  $('cue').textContent=text;noticeEnd=beat+duration;
}
function burst(node,color,word=''){
  bursts.push({node,color,word,at:beat});
}
function locked(i){
  const travel=config().duration;
  return trains.some(t=>{
    const n=(beat-t.at)/travel;
    return (i===0||i===1+t.fork)&&n>= (i?2:1)&&n<(i?2:1)+.22;
  });
}
function flip(i){
  if(mode==='paused'||mode==='end')return;
  if(locked(i)){tell('列車通過中，請稍候',.8);return}
  points[i]^=1;
  // Only the final alignment used by a train is eligible for the rhythm bonus.
  const exact=Math.abs(Math.round(beat)-beat)<.19;
  for(const t of trains){
    if(i===0&&t.fork==null)t.sync1=exact;
    if(i===1+t.fork&&t.fork!=null&&t.to==null)t.sync2=exact;
  }
  if(mode==='run')burst(i+1,'#77fff1');
  sound.fx(exact?'sync':'flip',i);
  if(mode==='intro'){
    paint();
  }
  sync();guideRoute();
}
function advance(delta){
  if(mode!=='run')return;
  beat+=delta;
  const c=config();
  if(beat>=noticeEnd)updateText('cue','');
  if(!hold&&sent<orders.length&&beat>=depart){
    trains.push({at:depart,dest:orders[sent++],fork:null,to:null});
    depart+=c.gap;sync();burst(0,'#b1f9ff');
  }
  for(const t of trains){
    const part=(beat-t.at)/c.duration;
    if(part>=1&&t.fork==null){
      t.fork=points[0];burst(1,colors[t.dest]);sound.fx('flip',0);
    }
    if(part>=2&&t.to==null){
      t.to=t.fork*2+points[1+t.fork];burst(2+t.fork,colors[t.dest]);sound.fx('flip',1+t.fork);
    }
    if(part<3)continue;
    if(t.to===t.dest){
      const bonus=t.sync1||t.sync2;
      if(bonus)perfect++;
      const add=100+10*Math.min(10,combo++)+(bonus?30:0);
      score+=add;good++;sound.fx('hit',t.dest);
      burst(4+t.dest,colors[t.dest],'+'+add);
      tell((bonus?'踩拍 · ':'')+names[t.dest]+' 到站  +'+add);
    }else{
      combo=0;mistakes++;sound.fx('miss');burst(4+t.to,'#ff8067',local('錯站','Miss','誤着'));
      tell(letters[t.dest]+' 車誤入 '+letters[t.to]+' 站 · '+mistakes+' / 3',2.4);
    }
    t.done=true;sync();
  }
  trains=trains.filter(t=>!t.done);
  interlocks();guideRoute();
  if(mistakes>=3||good+mistakes===orders.length)finish();
}
function finish(){
  mode='end';soundtrack.close();sound.fx(mistakes>=3?'miss':'end');
  const record=best();
  try{if(score>record)localStorage.setItem('dispatch-v1-'+stage,String(score))}catch{}
  dialog(mistakes>=3?'本班停駛':'夜班完成',
    '<p>'+config().name+' · 正確到站 '+good+' 班 · 錯站 '+mistakes+' 班</p><p>踩拍加分 '+perfect+' 次</p><strong>'+score+' 分'+(score>record?'　刷新紀錄':'')+'</strong>',retryLabel);
}
function dialog(title,body,ok){
  $('title').textContent=title;$('summary').innerHTML=body;$('ok').textContent=ok;
  $('exit').hidden=pausedFrom==='intro'&&mode!=='end';
  retry.hidden=mode!=='paused'||pausedFrom!=='run';
  $('modal').returnValue='';$('modal').showModal();
}
function pause(help=false){
  if(mode!=='run'&&!(help&&mode==='intro'))return;
  pausedFrom=mode;mode='paused';soundtrack.pause();sound.stop();
  dialog(help?'調度手冊':'調度暫停',help?
    '<p>看車頭的字母與顏色，讓列車到同字母車站。亮線是道岔目前的方向。</p><p><strong>1</strong> 分上下線。上線用 <strong>2</strong> 選 A 或 B，下線用 <strong>3</strong> 選 C 或 D。直接點地圖上的數字也可以。</p><p>列車通過時道岔會短暫鎖定。來不及時可暫停發車，在途列車仍會行駛。</p><p>正確到站得 100 分，連續到站有加成。踩準節拍完成換軌再加 30 分。錯站三次結束。</p>':
    '<p>列車和音樂已同步暫停。<br>目前 '+score+' 分，還有 '+(orders.length-good-mistakes)+' 班待送達。</p>',
    pausedFrom==='intro'?'知道了':'繼續調度');
}
$('modal').onclose=()=>{
  if($('modal').returnValue==='exit'||mode==='end'&&!$('modal').returnValue){soundtrack.close();sound.stop();reset();return}
  if(mode==='end'||$('modal').returnValue==='retry'){start();return}
  mode=pausedFrom;
  if(mode==='run'){soundtrack.resume();sound.start(beat);last=performance.now()}
  wake();
};
$('hold').onclick=()=>{
  if(mode!=='run')return;
  hold=!hold;if(!hold)depart=Math.max(depart,Math.ceil(beat));
  tell(hold?'已停止發車，線上列車繼續行駛':'恢復發車');
  sound.fx('hold');sync();guideRoute();
};
$('play').onclick=start;$('pause').onclick=()=>pause();$('help').onclick=()=>pause(true);
$('sound').onclick=()=>{
  muted=!muted;soundtrack.volume();sound.mute(muted,beat);
  $('sound').textContent=muted?'音樂 關':'音樂 開';$('sound').setAttribute('aria-pressed',!muted);
};
document.querySelectorAll('.choices button').forEach((b,i)=>b.onclick=()=>{stage=i;reset()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else wake()});
document.addEventListener('keydown',e=>{
  if(e.target.matches?.('select,input,textarea')||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if($('modal').open){
    if(e.key.toLowerCase()==='p'&&mode==='paused')$('modal').close('resume');
    return;
  }
  if(mode!=='run')return;
  if(e.code==='Space'&&e.target.matches?.('button:focus-visible'))return;
  if(['1','2','3'].includes(e.key))flip(+e.key-1);
  else if(e.code==='Space')$('hold').click();
  else if(e.key.toLowerCase()==='p'||e.key==='Escape')pause();
  else return;
  e.preventDefault();
});

// The street grid and harbour are painted once per viewport.
function city(x){
  let seed=321;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const scale=Math.max(.62,W/1160);
  x.fillStyle='#071829';x.fillRect(0,0,W,H);
  x.save();x.translate(W*.35,H*.44);x.rotate(-.29);x.scale(scale,scale);
  // Cull in screen space but consume exactly the same random stream. Resizing
  // or rotating the phone must not change any building, window or reflection.
  const cos=Math.cos(.29)*scale,sin=Math.sin(.29)*scale;
  for(let i=-24;i<26;i++)for(let j=-26;j<24;j++){
    const u=i*76,v=j*58;
    const px=W*.35+cos*u+sin*v,py=H*.44-sin*u+cos*v;
    if(px>W+4*scale||py>H+25*scale||px< -92*scale||py< -60*scale){
      random();
      for(let k=0;k<6;k++){
        if(random()<.17)continue;
        random();random();random();
        for(let n=0;n<4;n++)if(random()<.27)random();
      }
      continue;
    }
    x.fillStyle='#162d40';x.fillRect(u,v,74,56);
    x.fillStyle=random()<.12?'#103333':'#0e2031';x.fillRect(u+3,v+3,68,50);
    for(let k=0;k<6;k++){
      if(random()<.17)continue;
      const a=u+6+k%3*21,b=v+7+Math.floor(k/3)*22,w=10+random()*9,h=8+random()*12;
      x.fillStyle='#071726';x.fillRect(a+3,b+4,w,h);
      x.fillStyle=['#19304a','#20374c','#13293b','#1b3645'][Math.floor(random()*4)];x.fillRect(a,b,w,h);
      x.fillStyle='#385068';x.fillRect(a,b,w,1);x.fillRect(a,b,1,h);
      x.fillStyle='#0e2234';x.fillRect(a+3,b+3,w*.38,h*.4);
      for(let n=0;n<4;n++)if(random()<.27){
        x.fillStyle=random()<.45?'#efbd708c':'#71d8eb88';x.fillRect(a+n*3,b+h,2,1.2);
      }
    }
    if(i%4===0||j%4===0){
      x.fillStyle='#ffc6769c';x.fillRect(u-2,v+4,1.7,1.7);x.fillRect(u-2,v+28,1.7,1.7);
    }
  }
  x.restore();
  const river=new Path2D();
  river.moveTo(W*.69,-30);river.bezierCurveTo(W*.82,H*.24,W*.28,H*.31,W*.49,H*.63);
  river.bezierCurveTo(W*.65,H*.86,W*.37,H*.83,W*.31,H+50);
  for(const [w,c] of [[95,'#36516a'],[89,'#122335'],[78,'#306383'],[74,'#082944'],[55,'#07243c']]){
    x.lineWidth=w*scale;x.strokeStyle=c;x.stroke(river);
  }
  for(let i=0;i<780;i++){
    const a=random()*W,b=random()*H;
    if(x.isPointInStroke(river,a*D,b*D)){
      x.fillStyle='#5aa7c144';x.fillRect(a,b,random()*10+1,.9);
    }
  }
  // Terminal landmarks are fixed to the map, clear of the playable switches.
  if(W>650&&H>300){
    x.save();x.translate(W*.89,H*.76);x.rotate(-.32);
    x.fillStyle='#182e42';x.fillRect(-86,-13,189,28);
    x.fillStyle='#8196a2';
    for(let i=-75;i<95;i+=12)x.fillRect(i,0,6,1);
    for(let i=-9;i<11;i+=3)for(const u of [-76,82])x.fillRect(u,i,10,1);
    x.fillStyle='#edb771';
    for(let i=-84;i<103;i+=10)for(const v of [-11,12])x.fillRect(i,v,2,2);
    x.restore();
    x.save();x.translate(W*.8,H*.28);x.rotate(.31);
    for(let i=0;i<6;i++){
      x.fillStyle=['#963e48','#685e49','#326785'][i%3];x.fillRect(i*10,-15,8,27);
      x.fillStyle='#b7c1cc77';x.fillRect(i*10,-15,1,27);
    }
    x.restore();
  }
  // The harbour light sits on its own breakwater. Its lamp is the origin of
  // the sweeping beam drawn in paint(), and stays visible with reduced motion.
  if(H>=210){
    x.save();x.translate(W*.33,H*.16);
    const r=clamp(Math.min(W/770,H/465),.62,1.3);
    x.scale(r,r);
    x.save();x.translate(-6,30);x.rotate(-.22);
    x.fillStyle='#0a1926';x.fillRect(-36,-6,63,12);
    x.fillStyle='#536777';x.fillRect(-36,-6,63,3);
    for(let k=-32;k<26;k+=9){x.fillStyle='#ffbe68';x.fillRect(k,-6,2,2)}
    x.restore();
    x.fillStyle='#0d1c2d';x.beginPath();x.moveTo(-6,30);x.lineTo(9,30);x.lineTo(29,43);x.lineTo(12,43);x.fill();
    x.fillStyle='#abc0cc';x.beginPath();x.moveTo(-4,5);x.lineTo(4,5);x.lineTo(8,28);x.lineTo(-8,28);x.fill();
    x.fillStyle='#cd5845';x.fillRect(-5,10,10,5);x.fillRect(-7,20,14,5);
    x.fillStyle='#12233977';x.fillRect(1,6,4,22);
    x.fillStyle='#9bbbbd';x.fillRect(-7,4,14,2);
    x.fillStyle='#ed7852';x.beginPath();x.moveTo(0,-10);x.lineTo(6,-4);x.lineTo(-6,-4);x.fill();
    x.restore();
  }
  const haze=x.createRadialGradient(W*.5,H*.46,0,W*.5,H*.46,Math.max(W*.62,H*.78));
  haze.addColorStop(0,'#05101e14');haze.addColorStop(1,'#020a17c7');
  x.fillStyle=haze;x.fillRect(0,0,W,H);
}
function track(a,b){
  const [x,y]=nodes[a],[u,v]=nodes[b],dx=u-x;
  const line=new Path2D();line.moveTo(x,y);
  line.bezierCurveTo(x+dx*.47,y,u-dx*.47,v,u,v);
  const point=t=>{
    t=clamp(t,0,1);
    const z=1-t;
    return [x+dx*(1.41*z*z*t+1.59*z*t*t+t*t*t),y+(v-y)*t*t*(3-2*t)];
  };
  return {line,point};
}
function layout(){
  const width=map.clientWidth,height=map.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
  if(!width||!height||width===W&&height===H&&D===dpr)return;
  W=width;H=height;D=dpr;
  back.width=map.width=Math.round(W*D);back.height=map.height=Math.round(H*D);
  ctx.setTransform(D,0,0,D,0,0);
  const x=back.getContext('2d');x.scale(D,D);city(x);
  const small=W<650;
  nodes=[[.068,.5],[.3,.5],[.56,.258],[.56,.742],[.83,.115],[.83,.388],[.83,.612],[.83,.885]].map(([u,v])=>[W*(small&&u===.83?.79:u),H*v]);
  paths=[[0,1],[1,2],[1,3],[2,4],[2,5],[3,6],[3,7]].map(([a,b])=>track(a,b));
  x.lineCap='round';
  for(const [width,color] of [[22,'#010a16b3'],[17,'#45566c'],[14,'#101b2c'],[8,'#364b60'],[5,'#0f1b26']]){
    x.lineWidth=width*(small?.69:1);x.strokeStyle=color;
    for(const p of paths)x.stroke(p.line);
  }
  for(const p of paths){
    x.strokeStyle='#708ca8a0';x.lineWidth=small?5:9;x.setLineDash([1,6]);x.stroke(p.line);
  }
  x.setLineDash([]);
  for(const [i,s] of stops.entries()){
    s.style.left=(small?91:92)+'%';s.style.top=nodes[i+4][1]+'px';
  }
  buttons.forEach(({point},i)=>{
    point.style.left=nodes[i+1][0]+'px';point.style.top=nodes[i+1][1]+'px';
  });
  const [u,v]=nodes[0];
  x.fillStyle='#c1d6ec';x.font='600 '+(small?11:14)+'px system-ui';x.textAlign='center';
  x.fillText(({en:'Depot',ja:'車庫'})[document.documentElement.lang]||'機廠',u,v+34);
  for(let i=-1;i<2;i++){
    x.fillStyle='#324b5e';x.fillRect(u-17,v+i*8-3,35,6);x.fillStyle='#83b9c4';x.fillRect(u-17,v+i*8-3,35,1);
  }
  paint();
  $('loading').hidden=true;$('setup').inert=false;
  wake();
}
function dot(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function train(t,part){
  const fork=t.fork??points[0],to=t.to??(fork*2+points[fork+1]);
  const segments=[paths[0],paths[1+fork],paths[3+to]];
  const at=n=>segments[clamp(Math.floor(n),0,2)].point(n>=3?1:n%1);
  const col=colors[t.dest],size=clamp(W/1090,.55,1.2);
  ctx.save();ctx.shadowColor=col;ctx.shadowBlur=10;
  for(let k=3;k>=0;k--){
    const p=part-k*.067;if(p<=0)continue;
    const [x,y]=at(p),[a,b]=at(p+.01);
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b-y,a-x));ctx.scale(size,size);
    if(!k&&!reduce.matches){
      const light=ctx.createLinearGradient(7,0,35,0);
      light.addColorStop(0,'#ffefb988');light.addColorStop(1,'#ffeeb500');
      ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(7,-3);ctx.lineTo(35,-9);ctx.lineTo(35,9);ctx.lineTo(7,3);ctx.fill();
    }
    ctx.fillStyle=k?col:'#fff';ctx.beginPath();ctx.roundRect(-8,-5,16,10,k?2:[2,5,5,2]);ctx.fill();
    ctx.shadowBlur=0;ctx.fillStyle='#12314c';
    ctx.fillRect(-6,-3,2,6);ctx.fillRect(-2,-3,2,6);ctx.fillRect(2,-3,k?2:4,6);
    ctx.fillStyle=k?'#cde9eb':col;ctx.fillRect(-7,4,13,1);
    if(k===3){ctx.fillStyle='#ff6961';ctx.fillRect(-9,-4,2,2);ctx.fillRect(-9,2,2,2)}
    ctx.restore();
  }
  const [x,y]=at(part),v=Math.max(14,y-(H<250?20:29));
  ctx.shadowBlur=0;dot(x,v,14,'#091625');dot(x,v,12,col);
  ctx.fillStyle='#061422';ctx.font='bold 16px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(letters[t.dest],x,v+.5);ctx.restore();
}
function paint(){
  if(!paths)return;
  ctx.drawImage(back,0,0,W,H);
  const levels=reduce.matches||soundtrack.selected()?null:sound.spectrum();
  const glow=levels?levels[1]/255:reduce.matches?0:Math.pow(1-beat%1,4)*.7;
  if(!reduce.matches){
    ctx.save();
    ctx.translate(W*.33,H*.16);ctx.rotate(-.27+Math.sin(beat*.21)*.59);
    const beam=ctx.createLinearGradient(0,0,-W*.25,0);
    beam.addColorStop(0,'#b1fff24a');beam.addColorStop(1,'#b7f8ed00');
    ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(0,0);
    ctx.lineTo(-W*.25,-H*.09);ctx.lineTo(-W*.25,H*.09);ctx.fill();
    ctx.restore();
  }
  dot(W*.33,H*.16,5,'#559f9a');dot(W*.33,H*.16,2.5,'#ccfffe');
  const preview=mode==='intro'||mode==='paused'&&pausedFrom==='intro',destination=previewDest();
  const pulse=reduce.matches?0:(1-beat%1)**3;
  const selected=preview?[0,1+points[0],3+destination]:[0,1+points[0],3+points[1],5+points[2]];
  ctx.lineCap='round';
  for(let i=0;i<paths.length;i++){
    const p=paths[i],lit=selected.includes(i),col=i<3?preview?colors[destination]:'#65eade':colors[i-3];
    ctx.save();
    if(lit){
      ctx.shadowColor=col;ctx.shadowBlur=11+6*pulse+9*glow;
      ctx.lineWidth=5;ctx.strokeStyle=col;ctx.stroke(p.line);
      ctx.shadowBlur=0;ctx.lineWidth=1.5;ctx.strokeStyle='#ffffffd9';ctx.stroke(p.line);
      if(!reduce.matches)for(let j=0;j<4;j++)dot(...p.point(((beat/6+j)/4)%1),2.5,'#fff');
    }else{
      ctx.lineWidth=2;ctx.strokeStyle=col+'75';ctx.stroke(p.line);
    }
    ctx.restore();
  }
  for(let i=0;i<4;i++){
    const [x,y]=nodes[4+i],c=colors[i];
    dot(x,y,13+pulse*6,c+'31');dot(x,y,10,c);dot(x,y,6,'#061220');dot(x,y,3,c);
  }
  dot(...nodes[0],7,hold?'#ff705a':'#adf3eb');
  if(preview)train({dest:destination},2.52);
  else for(const t of trains)train(t,(beat-t.at)/config().duration);
  bursts=bursts.filter(b=>beat-b.at<1.5);
  for(const b of bursts){
    const [x,y]=nodes[b.node],t=(beat-b.at)/1.5;
    ctx.save();ctx.globalAlpha=1-t;
    if(!reduce.matches){
      ctx.strokeStyle=b.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,12+42*t,0,7);ctx.stroke();
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,r=16+(j%3+2)*t*20;
        dot(x+Math.cos(a)*r,y+Math.sin(a)*r,2,b.color);
      }
    }
    ctx.font='bold 18px monospace';ctx.fillStyle=b.color;ctx.textAlign='right';ctx.fillText(b.word,x-15,y-13-t*15);ctx.restore();
  }
  bars.forEach((b,i)=>{
    const active=i===Math.floor(beat*2)%16;
    b.classList.toggle('on',active);
    const height=levels&&!active?4+Math.round(levels[Math.floor(1.35**i)]*.082)+'px':'';
    if(b.style.height!==height)b.style.height=height;
  });
}
// Keep the running clock on every frame. A preview has no input timing
// requirements, and paused, hidden and reduced-motion menus can sleep.
let pending=0,inView=true;
function wake(){
  if(pending||!paths||document.hidden)return;
  if(mode==='run'||mode==='intro'&&!reduce.matches&&inView)
    pending=requestAnimationFrame(frame);
}
function frame(now){
  pending=0;
  if(document.hidden)return;
  if(mode==='run'){
    const elapsed=clamp((now-last)/1000,0,.25);last=now;
    const sec=60/tempo();
    if(soundtrack.selected())advance(soundtrack.seconds()/sec);
    else {advance(elapsed/sec);sound.tick(beat,sec,stage)}
    if(inView)paint();
  }else if(mode==='intro'&&!reduce.matches&&inView&&now-last>=32){
    beat+=clamp((now-last)/1000,0,.25)*tempo()/60;last=now;
    paint();
  }
  wake();
}
reduce.addEventListener('change',()=>{paint();wake()});
if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting;wake();
}).observe(map);
$('mapStatus').textContent=local('正在繪製港都線與道岔','Drawing tracks and switches','港都線と分岐を描画中');
reset();new ResizeObserver(layout).observe(map);
