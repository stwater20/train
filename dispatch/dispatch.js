'use strict';
const $=id=>document.getElementById(id);
const letters='ABCD';
const colors=['#65eade','#ffd46f','#ff9076','#bab0ff'];
const lang=document.documentElement.lang;
const local=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
const stages=nightShifts(local),radio=stationRadio(local),notice=stationNotice(local);
const retryLabel=local('重試同一班表','Retry schedule','同じダイヤで再挑戦');
const sound=createScore(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const map=$('map'),ctx=map.getContext('2d'),back=document.createElement('canvas');
let W,H,D,paths,nodes,stage=0,mode='intro',beat=0,last=0,muted=false,pausedFrom,hold=false;
let longest=0;
let points,orders,trains,sent,depart,good,combo,score,perfect,mistakes,bursts,noticeEnd,preset;
const clamp=(a,min,max)=>Math.min(max,Math.max(min,a));
const config=()=>stages[stage];
const missLimit=()=>config().noMiss?1:3;
const soundtrack=createTrack();
const tempo=()=>soundtrack.selected()?100:config().bpm;
const buttons=[];
function el(type,parent,cls){
  const item=document.createElement(type);parent.append(item);
  if(cls)item.className=cls;
  return item;
}
const stops=Array.from(letters,(letter,i)=>{
  const stop=el('div',$('stations'),'stop');
  stop.dataset.original='';
  el('b',stop).textContent=letter;
  el('span',stop);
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
const nextLevel=el('button',$('modal').querySelector('.actions'),'start');
nextLevel.value='next';nextLevel.hidden=true;
nextLevel.textContent=local('下一關','Next level','次のステージ');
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
  updateText('misses',mode==='intro'?'':local('錯站 ','Miss ','誤着 ')+mistakes+'/'+missLimit());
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
  radio.cancel();notice.close();longest=0;nextLevel.hidden=true;
  mode='intro';beat=0;points=replay?preset.slice():[0,0,1];sent=0;depart=0;hold=false;
  const c=config();
  if(!replay)orders=[0,3,1,2];
  while(orders.length<c.count){
    const last=orders.at(-1);
    orders.push((last+1+Math.floor(Math.random()*3))%4);
  }
  trains=[];bursts=[];good=combo=score=perfect=mistakes=noticeEnd=0;
  $('setup').hidden=false;$('run').hidden=true;$('pause').disabled=true;
  const line=document.querySelector('.sector span');
  line.dataset.original='';
  line.textContent=c.line;
  stops.forEach((s,i)=>{s.lastChild.textContent=c.stops[i]});
  const gap=c.cycle?Math.min(...c.cycle)+'–'+Math.max(...c.cycle):String(c.gap);
  guide.dataset.goal=c.goal;
  $('record').textContent=c.goal+' · '+local('最佳 ','Best ','ベスト ')+best();
  $('service').textContent=local(c.count+' 班 · 間隔 '+gap+' 拍',c.count+' trains · '+gap+' beats',c.count+'本 · '+gap+'拍間隔');
  for(const id of ['record','service'])$(id).dataset.original='';
  $('bpm').textContent=tempo();
  $('cue').dataset.original='';$('cue').textContent='';
  $('tip').textContent=local('把列車送到同字母的車站。踩準節拍切換可加分。','Match trains to station letters. Switch on the beat for a bonus.','同じ文字の駅へ誘導。拍に合わせて切り替えると加点。');
  document.querySelectorAll('.choices button').forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===stage);
    b.dataset.original='';b.textContent=stages[i].name;
    b.title=stages[i].line+' · '+stages[i].goal;
    b.dataset.medal=medal(i);
  });
  interlocks();sync();guideRoute();layout(true);wake();
}
function sync(){
  $('arrived').textContent=good+' / '+orders.length;
  $('score').textContent=String(score).padStart(5,'0');$('chain').textContent=combo;
  const q=$('queue');q.replaceChildren();
  orders.slice(sent,sent+3).forEach(dest=>{
    const b=el('b',q);b.textContent=letters[dest];b.style.setProperty('--c',colors[dest]);
  });
  if(!q.children.length)q.textContent=local('已發完','All sent','発車済み');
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
function medal(index){
  try{return localStorage.getItem('dispatch-clear-'+index)==='1'?'1':'0'}catch{return '0'}
}
function start(){
  const replay=mode!=='intro';
  if(mode==='intro')preset=points.slice();
  else{soundtrack.close();sound.stop();reset(true)}
  mode='run';beat=0;bursts=[];noticeEnd=0;sound.start(0);if(soundtrack.selected())soundtrack.open();last=performance.now();
  $('setup').hidden=true;$('run').hidden=false;$('pause').disabled=false;
  $('tip').textContent=matchMedia('(pointer: coarse)').matches
    ?local('點地圖或下方數字切換道岔。暫停發車後，在途列車會繼續行駛。','Tap a switch on the map or below it. Hold only stops new departures.','地図か下の数字をタップ。発車を保留しても走行中の列車は進みます。')
    :local('按 1、2、3 切換道岔，空白鍵暫停發車，P 暫停遊戲。','1–3 switch tracks. Space holds departures. P pauses the game.','1〜3で分岐を切り替え、スペースで発車保留、Pで一時停止。');
  notice.reset(replay);advance(0);paint();wake();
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
  if(locked(i)){tell(local('列車通過中，請稍候','Switch locked','列車通過中'),.8);return}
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
    depart+=c.cycle?c.cycle[(sent-1)%c.cycle.length]:c.gap;
    sync();burst(0,'#b1f9ff');
    const dest=orders[sent-1];
    if(!muted)radio.call(letters[dest],c.stops[dest]);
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
      score+=add;good++;longest=Math.max(longest,combo);sound.fx('hit',t.dest);
      burst(4+t.dest,colors[t.dest],'+'+add);
      const name=c.stops[t.dest];
      tell((bonus?local('踩拍 · ','On beat · ','リズム · '):'')+local(name+' 到站',name,name+' 到着')+'  +'+add);
    }else{
      combo=0;mistakes++;sound.fx('miss');burst(4+t.to,'#ff8067',local('錯站','Miss','誤着'));
      tell(letters[t.dest]+local(' 車誤入 ',' missed · ',' が誤着 ')+letters[t.to]+' · '+mistakes+' / '+missLimit(),2.4);
    }
    t.done=true;sync();
    if(good+mistakes===Math.ceil(c.count/2))notice.halfway();
    if(mistakes>=missLimit())break;
  }
  trains=trains.filter(t=>!t.done);
  interlocks();guideRoute();
  if(c.streak||c.rhythm)updateText('service',c.streak?local('最佳連續 ','Streak ','連続 ')+longest+'/'+c.streak:local('踩拍 ','On beat ','リズム ')+perfect+'/'+c.rhythm);
  if(mistakes>=missLimit()||good+mistakes===orders.length)finish();
}
function finish(){
  radio.cancel();notice.close();
  const c=config(),complete=mistakes<missLimit()&&longest>=(c.streak||0)&&perfect>=(c.rhythm||0);
  mode='end';soundtrack.close();sound.fx(complete?'end':'miss');
  if(complete)try{localStorage.setItem('dispatch-clear-'+stage,'1')}catch{}
  nextLevel.hidden=!complete||stage===stages.length-1;
  const record=best();
  try{if(score>record)localStorage.setItem('dispatch-v1-'+stage,String(score))}catch{}
  dialog(complete?local('夜班完成','Shift complete','勤務完了'):local('挑戰未完成','Try again','目標未達'),
    '<p>'+c.line+' · '+c.goal+'</p><p>'+local('正確到站 ','Arrivals ','正着 ')+good+' / '+c.count+' · '+local('錯站 ','Misses ','誤着 ')+mistakes+'</p><p>'+local('最長連續 ','Best streak ','最多連続 ')+longest+' · '+local('踩拍 ','On beat ','リズム ')+perfect+'</p><strong>'+score+local(' 分',' pts','点')+(score>record?local('　刷新紀錄',' · Record','　新記録'):'')+'</strong>',retryLabel);
}
function dialog(title,body,ok){
  $('title').textContent=title;$('summary').innerHTML=body;$('ok').textContent=ok;
  $('exit').hidden=pausedFrom==='intro'&&mode!=='end';
  retry.hidden=mode!=='paused'||pausedFrom!=='run';
  $('modal').returnValue='';$('modal').showModal();
}
function pause(help=false){
  if(mode!=='run'&&!(help&&mode==='intro'))return;
  radio.cancel();notice.close();pausedFrom=mode;mode='paused';soundtrack.pause();sound.stop();
  const remaining=orders.length-good-mistakes;
  const instructions=[
    local('看車頭的字母和顏色，送到同字母的車站。亮線代表目前的走向。','Match the letter on each train to its station. Lit tracks show the route.','列車に付いた文字と同じ駅へ誘導。光る線が現在の進路です。'),
    local('點道岔 1 切換上下線。上線用 2 選 A 或 B，下線用 3 選 C 或 D。','Tap 1 to choose a branch. Tap 2 for A or B on the upper branch, 3 for C or D below.','1 で上下の路線を選択。上は 2 で A・B、下は 3 で C・D を選びます。'),
    local('列車通過時道岔會短暫鎖定。暫停發車不會影響在途列車。','Switches lock while trains pass. Holding departures leaves trains on the map running.','通過中のポイントは操作できません。発車を保留しても走行中の列車は進みます。'),
    local('正確到站得 100 分，連續到站有加成。踩拍切換多得 30 分。','Each arrival earns 100 points, plus a streak bonus. Switch on the beat for 30 more.','正着で100点、連続正着でさらに加点。拍に合わせた切り替えで30点追加。'),
    config().noMiss?local('錯站一次就結束。','One miss ends this shift.','誤着1回で終了。'):local('錯站三次就結束。','Three misses end the shift.','誤着3回で終了。')
  ];
  const status=local('目前 '+score+' 分，還有 '+remaining+' 班待送達。',score+' pts · '+remaining+' trains remaining',score+'点 · 残り'+remaining+'本');
  dialog(help?local('調度手冊','How to play','遊び方'):local('調度暫停','Shift paused','一時停止'),
    '<strong>'+config().line+' · '+config().goal+'</strong><p>'+(help?instructions.join('</p><p>'):status)+'</p>',
    pausedFrom==='intro'?local('知道了','Got it','閉じる'):local('繼續調度','Resume','再開'));
}
$('modal').onclose=()=>{
  if(mode==='end'&&$('modal').returnValue==='next'&&stage+1<stages.length){
    sound.stop();stage++;reset();$('play').focus();return;
  }
  if($('modal').returnValue==='exit'||mode==='end'&&!$('modal').returnValue){soundtrack.close();sound.stop();reset();return}
  if(mode==='end'||$('modal').returnValue==='retry'){start();return}
  mode=pausedFrom;
  if(mode==='run'){soundtrack.resume();sound.start(beat);last=performance.now()}
  wake();
};
$('hold').onclick=()=>{
  if(mode!=='run')return;
  hold=!hold;if(!hold)depart=Math.max(depart,Math.ceil(beat));
  tell(hold?local('暫停發車，在途列車繼續行駛','Departures on hold','発車を保留中'):local('恢復發車','Departures resumed','発車再開'));
  sound.fx('hold');sync();guideRoute();
};
$('play').onclick=start;$('pause').onclick=()=>pause();$('help').onclick=()=>pause(true);
$('sound').onclick=()=>{
  muted=!muted;if(muted)radio.cancel();soundtrack.volume();sound.mute(muted,beat);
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

let scenery;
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
function layout(force=false){
  const width=map.clientWidth,height=map.clientHeight,dpr=Math.min(window.railFX?.level===0?1.5:2,devicePixelRatio||1);
  if(!width||!height||force!==true&&width===W&&height===H&&D===dpr)return;
  W=width;H=height;D=dpr;
  back.width=map.width=Math.round(W*D);back.height=map.height=Math.round(H*D);
  ctx.setTransform(D,0,0,D,0,0);
  const x=back.getContext('2d');x.scale(D,D);
  const small=W<650;
  const positions=config().nodes||[[.068,.5],[.3,.5],[.56,.258],[.56,.742],[.83,.115],[.83,.388],[.83,.612],[.83,.885]];
  nodes=positions.map(([u,v])=>[W*(small&&u===.83?.79:u),H*v]);
  paths=[[0,1],[1,2],[1,3],[2,4],[2,5],[3,6],[3,7]].map(([a,b])=>track(a,b));
  scenery=window.dispatchDiorama({back:x,width:W,height:H,paths,nodes,theme:config().theme||'harbour',colors,letters});
  for(const [i,s] of stops.entries()){
    s.style.left=(small?91:92)+'%';s.style.top=nodes[i+4][1]+'px';
  }
  buttons.forEach(({point},i)=>{
    point.style.left=nodes[i+1][0]+'px';point.style.top=nodes[i+1][1]+'px';
  });
  const [u,v]=nodes[0];
  x.fillStyle='#fff6e4';x.font='600 '+(small?11:14)+'px system-ui';x.textAlign='center';
  x.shadowColor='#030918';x.shadowBlur=4;x.lineWidth=3;x.strokeStyle='#07162a';
  const depot=({en:'Depot',ja:'車庫'})[document.documentElement.lang]||'機廠';
  x.strokeText(depot,u,v+30);x.fillText(depot,u,v+30);
  paint();
  $('loading').hidden=true;$('setup').inert=false;
  wake();
}
function dot(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function train(t,part){
  const fork=t.fork??points[0],to=t.to??(fork*2+points[fork+1]);
  scenery.train(ctx,t.dest,fork,to,part);
}
function paint(){
  if(!paths)return;
  ctx.drawImage(back,0,0,W,H);
  const levels=reduce.matches||soundtrack.selected()?null:sound.spectrum();
  const glow=levels?levels[1]/255:reduce.matches?0:Math.pow(1-beat%1,4)*.7;
  const preview=mode==='intro'||mode==='paused'&&pausedFrom==='intro',destination=previewDest();
  const selected=preview?[0,1+points[0],3+destination]:[0,1+points[0],3+points[1],5+points[2]];
  const clock=reduce.matches?0:beat;
  scenery.ambience(ctx,clock,reduce.matches);
  scenery.pathLights(ctx,selected,preview,destination,glow,clock,reduce.matches);
  dot(...nodes[0],6,hold?'#ff705a':'#adf3eb');
  if(preview)train({dest:destination},(2.61+clock*.138)%3);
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
    window.railFX?.sample(now);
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
window.addEventListener('railfxchange',()=>layout());
if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting;wake();
}).observe(map);
$('mapStatus').textContent=local('正在繪製港都線與道岔','Drawing tracks and switches','港都線と分岐を描画中');
reset();new ResizeObserver(layout).observe(map);
