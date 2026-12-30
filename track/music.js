// The music is optional. It never touches the effects context or save file.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const lang=({en:1,ja:2})[document.documentElement.lang]||0;
  const t=(...items)=>items[lang];
  const tracks={
    hills:t('越過山稜','Over the Ridge','山稜を越えて'),
    city:t('站前午後','Station Lo-fi','駅前の午後'),
    coast:t('海線末班','Coastal Night','海辺の終電')
  };
  const key='forest-rails-music-v1';
  let preferred;
  try{preferred=JSON.parse(localStorage.getItem(key))}catch{}
  const trigger=$('music'),section=$('musicPanel');
  const label=t('配樂','Music','音楽');
  const volumeText=t('音量','Volume','音量');
  const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  trigger.title=label;
  trigger.setAttribute('aria-label',label);
  trigger.innerHTML=icon('M9 17V6l11-3v12M9 10l11-3M9 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 15a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0')+'<span>'+label+'</span>';
  section.setAttribute('aria-label',label);
  const selectText=t('選擇配樂','Select track','曲を選ぶ');
  section.innerHTML='<div class="musicHead"><strong>'+t('森町配樂','Forest Rails music','森町の音楽')+
    '</strong><button type="button" id="musicClose" aria-label="'+t('關閉','Close','閉じる')+'">'+icon('M6 6l12 12M6 18 18 6')+'</button></div>'+
    '<div class="musicControl"><button type="button" id="musicPlay"></button><select id="musicSelect" aria-label="'+selectText+'"></select></div>'+
    '<label class="musicGain">'+volumeText+'<input type="range" id="musicVolume" min="0" max="100"><span id="musicReadout"></span></label>'+
    '<p id="musicNote" role="status"></p>';
  const select=$('musicSelect'),volume=$('musicVolume'),play=$('musicPlay'),note=$('musicNote');
  for(const [id,title] of Object.entries(tracks))select.add(new Option(title,id));
  if(Object.hasOwn(tracks,preferred?.track))select.value=preferred.track;
  volume.value=Number.isFinite(preferred?.volume)?preferred.volume:30;
  let node=null,request=0,active=false,resume=false,slow;
  function save(){
    try{localStorage.setItem(key,JSON.stringify({track:select.value,volume:+volume.value}))}catch{}
  }
  function adjust(){
    $('musicReadout').textContent=volume.value+'%';
    if(node){
      node.volume=+volume.value/100;
      node.muted=+volume.value===0;
    }
  }
  volume.oninput=()=>{adjust();save()};
  function state(playing){
    clearTimeout(slow);note.textContent='';
    active=playing;
    trigger.classList.toggle('playing',playing);
    const action=playing?t('暫停配樂','Pause music','音楽を一時停止'):t('播放配樂','Play music','音楽を再生');
    play.setAttribute('aria-pressed',String(playing));
    play.setAttribute('aria-label',action);play.title=action;
    play.innerHTML=icon(playing?'M8 5v14M16 5v14':'M7 4v16l13-8z');
  }
  function stop(release=false){
    request++;state(false);
    if(!node)return;
    node.pause();
    if(release){
      const old=node;node=null;
      old.removeAttribute('src');old.load();
    }
  }
  function fail(){
    stop(true);
    note.textContent=t('配樂載入失敗，請再按播放。','Could not load music. Press Play to retry.','読み込めません。再生ボタンで再試行してください。');
  }
  async function start(){
    if(document.hidden)return;
    if(!node){
      const sound=node=new Audio();
      sound.loop=true;sound.preload='none';
      sound.addEventListener('error',()=>{if(sound===node)fail()});
      sound.addEventListener('pause',()=>{if(sound===node&&sound.paused)state(false)});
      sound.src='/live/music/'+select.value+'.mp3';
      adjust();
    }
    const token=++request;
    state(true);
    slow=setTimeout(()=>{note.textContent=t('正在載入配樂…','Loading music…','音楽を読み込み中…')},450);
    try{await node.play();if(request===token)state(!node.paused)}
    catch{if(request===token)fail()}
  }
  play.onclick=()=>{if(active)stop();else start()};
  select.onchange=()=>{
    const continuing=active;stop(true);save();
    if(continuing)start();
  };
  function show(open){
    section.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
    if(open)play.focus({preventScroll:true});
  }
  trigger.onclick=()=>show(section.hidden);
  $('musicClose').onclick=()=>{show(false);trigger.focus({preventScroll:true})};
  function outside(e){
    if(!section.hidden&&!section.contains(e.target)&&!trigger.contains(e.target))show(false);
  }
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('focusin',outside);
  document.addEventListener('keydown',e=>{
    if(section.hidden)return;
    if(e.key==='Escape'){
      e.preventDefault();e.stopPropagation();$('musicClose').click();
    }else if(section.contains(e.target))e.stopPropagation();
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      resume=active;
      if(active)stop();
    }else if(resume){resume=false;start()}
  });
  window.addEventListener('pagehide',()=>{resume=false;stop(true)});
  adjust();state(false);trigger.hidden=false;
})();
