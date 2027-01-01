(() => {
'use strict';
const $=id=>document.getElementById(id);
const R=window.TrackRules, B=window.BoardScene, modal=$('modal'), surface=$('scene');
if(!R||!B){mapLoad.fail();return;}
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let loading=false, frame=0, timer=0;
const lang=['zh-Hant','en','ja'].indexOf(document.documentElement.lang);
const t=(zh,en,ja)=>[zh,en,ja][lang];
const names=[t('花東春日','Spring valley','花東の春'),t('夏日海岸','Summer coast','海辺の夏'),t('山林秋色','Autumn hills','山の秋'),t('暮色列車','Twilight','夕暮れ')];
const paths={
  levels:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 3v.2',
  sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8m3-11q6 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',
  redo:'M15 5l6 6-6 6m5-6H10q-7 0-7 8',
  clear:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',
  hint:'M9 17C9 14 5 14 5 9a7 7 0 1 1 14 0c0 5-4 5-4 8zM10 21h4',
  pax:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-1a7 6 0 0 1 14 0v1M17 5a4 4 0 0 1 0 7m1 3q4 1 4 6',
  rail:'M9 3 5 21M15 3l4 18M6 6h12M5 11h14M3 17h18',
  bridge:'M2 14h20M5 7v12M19 7v12M2 12l3-5q7 10 14 0l3 5M12 12v2',
  play:'M6 4v16l13-8z',pause:'M8 5v14M16 5v14',close:'M5 5l14 14M19 5 5 19'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const pad=n=>String(n).padStart(2,'0');
const sec=n=>Number(n.toFixed(2))+t(' 秒',' s',' 秒');
const levelText=t('選關','Levels','ステージ'), helpText=t('玩法','How to play','遊び方'), undoText=t('復原','Undo','戻す');
const shareText=t('分享關卡','Share level','シェア');
const errors={
  adjacent:t('從軌道末端往上下左右鋪設','Extend the track one tile at a time.','線路の端から上下左右に敷こう'),
  blocked:t('山林和建築不能鋪軌','Go around buildings and trees.','建物や森は避けよう'),
  rails:t('鐵軌已用完，試試更短的路線','Out of rails. Try a shorter path.','線路が足りません。近道を探そう'),
  bridges:t('橋梁不足，換個地方過河','No bridges left. Try another crossing.','橋が足りません。渡る場所を変えよう'),
  finished:t('已連到終點，按發車或往回改線','Track complete. Depart or edit the route.','終点に到着。出発するか線路を直そう'),
  passengers:t('還有乘客在等車。把鐵軌接到有數字的月台。','Too few passengers. Connect the numbered platforms.','乗客が足りません。数字のある駅を通ろう。'),
  timeout:t('超過時間了。減少彎道或換一座橋試試。','Time ran out. Try fewer bends or a different crossing.','時間切れです。カーブや橋を減らしてみよう。'),
  incomplete:t('鐵軌還沒接到終點。','The tracks stop short of the terminus.','線路が終点に届いていません。')
};
function label(id,key,text,show=true) {
  const e=$(id);
  e.innerHTML=icon(key)+(show?'<span>'+text+'</span>':'');
  e.title=text;e.setAttribute('aria-label',text);
}
label('levels','levels',levelText);label('help','help',helpText,false);
label('undo','undo',undoText);label('redo','redo',t('重做','Redo','やり直す'));
label('clear','clear',t('重鋪','Reset','リセット'));
label('hint','hint',t('提示','Hint','ヒント'));
surface.tabIndex=0;surface.setAttribute('role','group');
surface.setAttribute('aria-label',t('鋪軌地圖，方向鍵鋪軌，退格鍵復原','Track map. Arrows to build, Backspace to undo.','線路マップ。矢印で敷設、Backspace で戻す'));
let level,index,path,plan,elapsed=0,running=false,rate=1,redo=[],lastTick=0,audio,toastId,gesture;
let paused=false, state, hinting=false;
const saveKey='forest-rails-v1';
let saved={};
try{saved=JSON.parse(localStorage.getItem(saveKey))||{};}catch{}
if(typeof saved!=='object'||Array.isArray(saved))saved={};
const records=R.levels.map((l,i)=>{
  const r=saved.records?.[i];
  return r&&[1,2,3].includes(r.stars)&&Number.isFinite(r.best)&&r.best>0&&r.best<=l.limit?r:{stars:0,best:null};
});
const score=()=>records.reduce((n,r)=>n+r.stars,0);
const layouts=R.levels.map((level,i)=>{
  const p=saved.layouts?.[i];
  return Array.isArray(p)&&p.length<=level.rails+1&&R.plan(level,p).valid?p:null;
});
let sound=saved.sound!==false;
function save(){
  layouts[index]=path;
  try{localStorage.setItem(saveKey,JSON.stringify({records,sound,index,layouts}));}
  catch{ if(!saved.warned){toast(t('無法儲存，這次進度只保留在分頁','Progress kept in this tab only.','このタブでのみ保存できます'));saved.warned=true;} }
}
function toast(msg){
  clearTimeout(toastId);$('toast').textContent=msg;$('toast').hidden=!msg;
  if(msg)toastId=setTimeout(()=>$('toast').hidden=true,2100);
}
// Short synthesized switch clicks, whistle and station bell. No audio requests.
function fx(kind){
  if(!sound||!window.AudioContext)return;
  try {
    audio ||= new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const [start,end,duration,volume]=({
      rail:[380,100,.064,.052],undo:[240,72,.06,.045],depart:[520,740,.42,.045],
      board:[1040,960,.28,.049],won:[720,1440,.55,.06],lost:[260,110,.44,.07]
    })[kind];
    const time=audio.currentTime, o=audio.createOscillator(),g=audio.createGain();
    o.type=duration<.1?'triangle':'sine';
    o.frequency.setValueAtTime(start,time);o.frequency.exponentialRampToValueAtTime(end,time+duration*.6);
    g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(volume,time+.009);
    g.gain.exponentialRampToValueAtTime(.0001,time+duration);
    o.connect(g).connect(audio.destination);o.start(time);o.stop(time+duration+.01);
  }catch{}
}
function soundButton(){
  label('sound',sound?'sound':'mute',t('音效','Sound','効果音'),false);
  $('sound').setAttribute('aria-pressed',String(sound));
}
$('sound').onclick=()=>{sound=!sound;soundButton();save();fx('rail');};
soundButton();
function open(title,html){
  paused=running;
  modal.innerHTML='<div class="heading"><h2 id="modalTitle">'+title+'</h2><button id="dismiss" aria-label="'+t('關閉','Close','閉じる')+'">'+icon('close')+'</button></div>'+html;
  $('dismiss').onclick=()=>modal.close();
  if(!modal.open)modal.showModal();
}
modal.onclose=()=>{paused=false;lastTick=performance.now();schedule();};
const name=i=>R.levels[i].name[lang];
function levelPicker(){
  let html='';
  names.forEach((chapter,k)=>{
    html+='<small>0'+(k+1)+'　'+chapter+'</small><div class="grid">';
    for(let i=k*4;i<k*4+4;i++){
      html+='<button data-level="'+i+'" title="'+name(i)+'" aria-label="'+name(i)+' '+records[i].stars+'★" aria-current="'+(index===i)+'">'+pad(i+1)+'<span>'+stars(records[i].stars)+'</span></button>';
    }
    html+='</div>';
  });
  open(levelText+'　★ '+score()+' / 48',html+'<p>'+t('關卡採原創地形，星等儲存在這台裝置。','Fictional maps. Stars are saved on this device.','地形は架空です。星はこの端末に保存されます。')+'</p>');
  modal.querySelectorAll('[data-level]').forEach(el=>el.onclick=()=>{
    const next=+el.dataset.level;
    modal.close();
    if(next!==index)load(next);
  });
}
$('levels').onclick=levelPicker;
function goals() {
  return '<p>★　'+t('接到至少 '+level.goal+' 人，在 '+sec(level.limit)+'內到站。','Bring at least '+level.goal+' riders in '+sec(level.limit)+'.',level.goal+' 人以上乗せて '+sec(level.limit)+'以内に到着。')+
    '<br>★★　'+t('限時內接齊 '+plan.total+' 人。','Bring all '+plan.total+' riders on time.',plan.total+' 人全員を時間内に運ぶ。')+
    '<br>★★★　'+t('全員搭乘，'+sec(level.par)+'內到達。','All aboard within '+sec(level.par)+'.','全員を '+sec(level.par)+'以内に運ぶ。')+'</p>';
}
$('stars').onclick=()=>{
  open(name(index),goals()+'<p>'+t('最佳成績','Personal best','自己ベスト')+'　'+stars(records[index].stars)+'　'+(records[index].best?sec(records[index].best):'—')+'</p><div class="actions"><button id="share">'+shareText+'</button><button id="pick" class="primary">'+levelText+'</button></div>');
  $('share').onclick=share;$('pick').onclick=levelPicker;
};
$('help').onclick=()=>{
  const lessons=[
    t('按 360° 後拖曳，左右環繞、上下調整角度。再按一次回到鋪軌。也可以用滑鼠右鍵拖曳、雙指旋轉，或按 Q、E 旋轉和 W、S 俯仰。','Tap 360° and drag to orbit or tilt. Tap again to build. Right-drag, twist with two fingers, or press Q/E and W/S.','360° で回転。左右にドラッグで旋回、上下で角度調整。もう一度押すと線路を敷けます。右ドラッグ、2 本指の回転、Q・E と W・S にも対応。'),
    t('雙指縮放或移動地圖。點過地圖後，也可以用 + 放大、− 縮小、0 顯示全圖。','Pinch to zoom and drag with two fingers to pan. With the map focused, press + or − to zoom and 0 to fit.','ピンチで拡大・縮小、2 本指で移動。地図を選択した状態で + と − で拡大・縮小、0 で全体表示。'),
    t('從紅色火車開始，拖曳或點相鄰格鋪軌。經過數字月台接客，接到方格旗終點。','Drag from the red train or tap adjacent tiles. Visit numbered platforms and finish at the chequered flag.','赤い列車からドラッグするか、隣のマスをタップ。数字の駅で乗客を乗せ、旗のある終点を目指そう。'),
    t('點已鋪的格子就退回該處。山林和建物要繞開，跨一格水需要一座橋。','Tap existing track to trim it. Avoid trees and buildings. Each water tile uses one bridge.','敷いた線路をタップしてそこまで戻れます。山や建物は避け、水のマスごとに橋が1つ必要です。'),
    t('規劃不限時，發車後才計時。轉彎、過橋與上下車會花時間。加速播放不改變成績。','Plan freely. The clock starts at departure. Curves, bridges and boarding take time. Playback speed does not change the score.','計画は時間無制限。出発後はカーブ、橋、乗車に時間がかかります。倍速でも記録は変わりません。'),
    t('方向鍵鋪軌，Backspace 復原，空白鍵發車或暫停。','Arrows build, Backspace undoes, Space starts or pauses.','矢印で敷設、Backspace で戻す、スペースで発車・一時停止。')
  ];
  open(helpText,lessons.map(s=>'<p>'+s+'</p>').join('')+goals());
};
async function share(){
  const url=location.origin+location.pathname+'?level='+(index+1);
  const best=records[index];
  const text=document.title.split('｜')[0]+' · '+name(index)+(best.stars?' '+stars(best.stars)+' '+sec(best.best):'');
  try{
    if(navigator.share)await navigator.share({title:document.title,text,url});
    else {await navigator.clipboard.writeText(text+' '+url);$('share').textContent=t('已複製','Copied','コピー済み');}
  }catch(e){
    if(e.name==='AbortError'||!modal.open)return;
    const input=$('shareUrl')||document.createElement('input');input.id='shareUrl';input.readOnly=true;input.value=url;
    modal.append(input);input.select();
  }
}
$('language').onchange=e=>{location.href=e.target.value+'?level='+(index+1);};
function stats(){
  const labels=[['pax',t('乘客','Riders','乗客')],['rail',t('鐵軌','Rails','線路')],['bridge',t('橋梁','Bridges','橋')]];
  $('stats').innerHTML=labels.map(([k,label])=>'<div>'+icon(k)+label+'<strong><span id="'+k+'"></span> <em>/ '+({rail:level.rails,pax:plan.total,bridge:level.bridges})[k]+'</em></strong></div>').join('');
}
function clock(){
  const n=running?Math.max(0,level.limit-elapsed):plan.duration;
  const time=running?n.toFixed(1)+t(' 秒',' s',' 秒'):sec(n);
  if($('clock').textContent!==time)$('clock').textContent=time;
  $('time').classList.toggle('over',running?n<2:n>level.limit);
  $('time').querySelector('i').style.transform='scaleX('+Math.min(1,n/level.limit)+')';
}
function guide(){
  const need=level.goal-plan.passengers;
  if(running)return t('行駛中，靠站時會自動接客。','In transit. Passengers board automatically.','運転中。駅で自動的に乗車します。');
  if(plan.finished){
    if(need>0)return t('還差 '+need+' 人。改線接客後再出發。','You need '+need+' more riders. Edit your route.','乗客があと '+need+' 人必要です。線路を直そう。');
    if(plan.duration>level.limit)return errors.timeout;
    if(plan.passengers<plan.total)return t('已達最低人數。再接齊剩餘乘客能多拿一星。','Ready. Pick up everyone for an extra star.','発車できます。全員を乗せれば星が増えます。');
    return t('可以發車了！全員在 '+sec(level.par)+'內到站可得三星。','Ready! Bring everyone in '+sec(level.par)+' for three stars.','発車できます。全員を '+sec(level.par)+'以内に運べば三つ星。');
  }
  if(path.length===1&&index>0)return t('接到至少 '+level.goal+' 人再到終點。彎道和橋梁會增加行車時間。','Pick up at least '+level.goal+' riders. Curves and bridges take longer.',level.goal+' 人以上乗せて終点へ。カーブや橋は時間がかかります。');
  if(path.length===1)return t('從紅色火車往外拖，經過數字月台接客，再接到終點。','Drag from the train via numbered stops to the flag.','赤い列車から数字の駅を通り、終点まで線路を引こう。');
  if(need>0)return t('還要接 '+need+' 人。點已鋪好的軌道可退回該格。','Pick up '+need+' more. Tap a rail to trim the route.','あと '+need+' 人。線路をタップしてそこまで戻れます。');
  return t('已排好接客路線，再把鐵軌鋪到終點。','Now connect the route to the flag.','乗車ルート完成。終点までつなごう。');
}
function refresh(){
  $('pax').textContent=running?state.passengers:plan.passengers;
  $('rail').textContent=plan.rails;
  $('bridge').textContent=level.bridges?plan.bridges:'—';
  $('bridge').nextElementSibling.hidden=!level.bridges;
  $('stars').textContent=stars(records[index].stars);
  $('stars').setAttribute('aria-label',t('星等目標','Star goals','星の条件')+' '+records[index].stars+'/3');
  $('guide').textContent=guide();
  $('guide').classList.toggle('error',!running&&plan.finished&&(plan.passengers<level.goal||plan.duration>level.limit));
  $('undo').disabled=$('clear').disabled=running||path.length<=1;
  $('redo').disabled=running||!redo.length;
  $('hint').disabled=running;
  $('speed').textContent=rate+'×';
  $('speed').title=t('播放速度','Playback speed','再生速度');
  label('go',running?'pause':'play',running?t('暫停','Pause','一時停止'):t('發車','Depart','発車'));
  $('go').disabled=!running&&!plan.finished;
  $('timeLabel').textContent=(running?t('剩餘時間','Remaining','残り時間'):t('預計用時','Estimate','予想時間'))+' / '+sec(level.limit);
  clock();
}
function rebuild(){
  plan=R.plan(level,path);state={phase:'plan',progress:0,stopped:true,picked:[],passengers:0,path};
  if($('stats').dataset.index!==String(index)){
    stats();
    $('stats').dataset.index=String(index);
  }
  B.track(path);B.render(state,performance.now());
  toast('');hinting=false;refresh();save();
}
function explainFlat(){
  toast(t('3D 顯示無法使用，已切換為平面地圖。','3D unavailable. Playing on the overhead map.','3D 表示が使えないため、平面マップに切り替えました。'));
}
surface.addEventListener('flatmap',()=>{if(!loading)explainFlat();});
// Yield a paint before geometry creation and shader compilation. No artificial wait.
const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
async function load(i){
  if(loading)return;
  loading=true;
  const panel=$('loading'), nav=document.querySelector('nav');
  nav.inert=$('view').inert=$('ticket').inert=true;
  panel.hidden=false;
  if(i!==index)redo=[];
  index=i;level=R.levels[i];running=paused=false;elapsed=0;gesture=null;
  document.body.dataset.theme=level.theme;
  path=layouts[i]||[R.start(level)];
  $('chapter').textContent='NO. '+pad(i+1)+'　/　'+names[i>>2];
  $('title').textContent=name(i);
  $('destination').textContent=pad(i+1)+'　'+name(i);
  panel.dataset.phase='build';
  $('step').textContent=t('正在建立地圖','Building the map','マップを作成中');
  try{
    history.replaceState(null,'',location.pathname+'?level='+(index+1));
    await paint();
    B.set(level,t('起','GO','発'),t('終','END','終'));
    panel.dataset.phase='draw';
    $('step').textContent=t('正在繪製車站與軌道','Drawing stations and tracks','駅と線路を描画中');
    await paint();
    rebuild();
    mapLoad.ready();
    nav.inert=$('view').inert=$('ticket').inert=false;
    loading=false;
    if(B.flat)explainFlat();
    schedule();
  }catch(error){
    console.error(error);
    mapLoad.fail();
  }
}
function build(cell,batch=false){
  if(running)return;
  const out=R.extend(level,path,cell);
  if(out.error){if(errors[out.error])toast(errors[out.error]);return false;}
  if(out.path.length===path.length)return true;
  if(out.path.length<path.length){
    redo.push(...path.slice(out.path.length).reverse());
  }else{
    if(String(redo.at(-1))===String(cell))redo.pop();else redo=[];
  }
  if(!batch)fx(out.path.length<path.length?'undo':'rail');
  path=out.path;
  if(!batch)rebuild();
  return true;
}
$('undo').onclick=()=>{if(path.length>1)build(path.at(-2));};
$('redo').onclick=()=>{if(redo.length)build(redo.at(-1));};
$('clear').onclick=()=>build(path[0]);
$('speed').onclick=()=>{rate=rate===1?2:1;refresh();};
$('hint').onclick=()=>{
  const cell=R.hint(level,path);
  if(!cell)return toast(t('三星路線已完成！','Three-star route ready!','三つ星ルート完成！'));
  hinting=true;B.point(cell,true);
  toast(path.some(c=>String(c)===String(cell))?t('退回金色格子，再試另一條路','Go back to the gold tile.','金色のマスまで戻ろう'):t('往金色格子鋪軌','Build on the gold tile.','金色のマスに敷こう'));
};
function pause(){
  if(!running||modal.open)return;
  open(t('暫停行駛','Paused','一時停止'),'<p>'+name(index)+'　'+sec(level.limit-elapsed)+'</p><div class="actions"><button id="retry">'+t('改路線','Edit route','線路を変更')+'</button><button id="resume" class="primary">'+t('繼續','Resume','再開')+'</button></div>');
  $('resume').onclick=()=>modal.close();
  $('retry').onclick=()=>{running=false;modal.close();rebuild();};
}
function finish(){
  running=false;
  const won=state.phase==='won',r=records[index];
  if(won&&(state.stars>r.stars||state.stars===r.stars&&plan.duration<r.best)){
    records[index]={stars:state.stars,best:plan.duration};save();
  }
  fx(won?'won':'lost');
  const last=index===R.levels.length-1;
  const title=won?(score()===48?t('全線三星！','All 48 stars!','全線三つ星！'):t('準時到站','On time!','定刻到着')):t('再試一次','Try again','もう一度');
  const info=won?t('接到 '+state.passengers+' 人','Picked up '+state.passengers,'乗客 '+state.passengers+' 人')+'　·　'+sec(plan.duration)+'　·　★ '+score()+'/48':errors[state.reason]||errors.incomplete;
  open(title,'<div class="medal">'+stars(state.stars)+'</div><p>'+info+'</p>'+goals()+
    '<div class="actions"><button id="retry" class="'+(won?'':'primary')+'">'+t('改路線','Edit route','線路を変更')+'</button>'+(won?'<button id="share">'+shareText+'</button><button class="primary" id="next">'+(last?levelText:t('下一關','Next','次へ'))+'</button>':'<button id="againHint">'+t('看提示','Hint','ヒント')+'</button>')+'</div>');
  // Closing the receipt leaves the same track available for editing.
  const done=index;
  modal.addEventListener('close',()=>{if(index===done&&!running)rebuild();},{once:true});
  $('retry').onclick=()=>modal.close();
  if(won){
    $('share').onclick=share;
    $('next').onclick=()=>{if(last){levelPicker();}else{modal.close();load(index+1);}};
  }else $('againHint').onclick=()=>{modal.addEventListener('close',()=>$('hint').click(),{once:true});modal.close();};
}
$('go').onclick=()=>{
  if(running)return pause();
  if(!plan.finished)return;
  gesture=null;elapsed=0;lastTick=performance.now();running=true;paused=false;
  state=R.sample(level,path,0,plan);B.point(null,true);B.point(null);hinting=false;toast('');
  fx('depart');refresh();schedule();
};
function schedule(){
  if(timer)clearTimeout(timer);
  if(frame)cancelAnimationFrame(frame);
  timer=frame=0;
  if(loading||modal.open||paused||document.hidden)return;
  if(running)frame=requestAnimationFrame(loop);
  else if(!motion.matches&&!B.flat)timer=setTimeout(()=>{frame=requestAnimationFrame(loop);},68);
}
function loop(now){
  frame=timer=0;
  if(!loading&&!modal.open&&!paused&&!document.hidden){
    if(running){
      window.railFX?.sample(now);
      elapsed+=Math.max(0,now-lastTick)*rate/1000;
      const prev=state;
      state=R.sample(level,path,elapsed,plan);state.path=path;
      if(state.passengers!==prev.passengers){
        $('pax').textContent=state.passengers;fx('board');
      }
      if(prev.stopped!==state.stopped){
        $('guide').textContent=state.stopped?t('乘客上車中…','Boarding…','乗車中…'):guide();
      }
      clock();B.render(state,now);
      if(state.phase!=='run')finish();
    }else B.render(state,now);
  }
  lastTick=now;
  schedule();
}
const round=c=>c.map(Math.round);
const inside=([x,z])=>x>=0&&z>=0&&x<level.rows[0].length&&z<level.rows.length;
// Sampling the pointer segment keeps fast swipes continuous even at low frame rates.
surface.onpointerdown=e=>{
  if(e.button!==0||running||gesture)return;
  e.preventDefault();surface.focus({preventScroll:true});surface.setPointerCapture(e.pointerId);
  const pos=B.coords(e),cell=round(pos);
  gesture={pos,id:e.pointerId,last:cell,active:false,cut:path.findIndex(c=>String(c)===String(cell))};
  // A second finger may be starting a pinch. Commit a touch on release or drag.
  if(gesture.cut<0&&e.pointerType==='touch')gesture.pending=true;
  else if(gesture.cut<0)gesture.active=build(cell);
  else if(gesture.cut===path.length-1)gesture.active=true;
};
surface.onpointermove=e=>{
  if(running)return;
  const pos=B.coords(e),cell=round(pos);
  if(!gesture){if(!hinting)B.point(inside(cell)?cell:null);return;}
  if(gesture.id!==e.pointerId)return;
  const from=gesture.pos, dist=Math.hypot(pos[0]-from[0],pos[1]-from[1]);
  const before=path;
  if(gesture.pending){
    if(dist<.12)return;
    gesture.pending=false;
    gesture.active=build(gesture.last,true);
  }
  const n=Math.ceil(dist*5);gesture.pos=pos;
  for(let i=1;i<=n;i++){
    const p=round([from[0]+(pos[0]-from[0])*i/n,from[1]+(pos[1]-from[1])*i/n]);
    if(String(p)===String(gesture.last))continue;
    gesture.last=p;
    if(!inside(p))continue;
    if(!gesture.active&&gesture.cut>=0){
      // A drag starting on existing track can retrace or branch off it.
      build(path[gesture.cut],true);gesture.active=true;
    }
    const tip=path.at(-1);
    if(Math.abs(tip[0]-p[0])+Math.abs(tip[1]-p[1])===1){
      if(build(p,true))gesture.active=true;
    }
  }
  // A single touch event can cross many cells. Commit only its final layout.
  if(path!==before){fx(path.length<before.length?'undo':'rail');rebuild();}
};
surface.onpointerup=e=>{
  if(gesture?.id!==e.pointerId)return;
  if(gesture.pending)build(gesture.last);
  else if(!gesture.active&&gesture.cut>=0)build(path[gesture.cut]);
  gesture=null;B.point(null);
};
surface.onpointercancel=surface.onlostpointercapture=()=>{gesture=null;B.point(null);};
surface.addEventListener('cancelrail',surface.onpointercancel);
surface.onpointerleave=()=>B.point(null);
document.addEventListener('keydown',e=>{
  if(loading||modal.open||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('select,input'))return;
  if(e.key==='Escape'){pause();return;}
  if(e.code==='Space'&&!e.target.matches('button,a')){
    e.preventDefault();if(!e.repeat)$('go').click();return;
  }
  if(running)return;
  const step=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key];
  if(step){e.preventDefault();surface.focus({preventScroll:true});build(step.map((v,i)=>v+path.at(-1)[i]));}
  if(e.key==='Backspace'){e.preventDefault();$('undo').click();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();schedule();});
motion.addEventListener('change',schedule);
const requested=Number(new URLSearchParams(location.search).get('level'))-1;
const first=Number.isInteger(requested)&&R.levels[requested]?requested:
    Number.isInteger(saved.index)&&R.levels[saved.index]?saved.index:0;
load(first);
})();
