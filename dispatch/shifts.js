'use strict';
// Positions are proportional, starting with the depot, then three switches
// and platforms A–D. Trains in the same shift retain their order and speed.
function nightShifts(t){
  const network=(start,first,upper,lower,ends)=>[[.068,start],first,upper,lower,...ends.map(y=>[.83,y])];
  const clear=t('錯站少於 3 班','Fewer than 3 misses','誤着2本以内');
  return [
    {name:t('緩行','Local','各停'),theme:'harbour',line:t('港都線','Harbour','港町線'),bpm:90,gap:8,duration:9,count:10,goal:clear,
      stops:t(['燈塔','北港','南町','機場'],['Beacon','Port','South','Airport'],['灯台','北港','南町','空港'])},
    {name:t('尖峰','Rush','急行'),theme:'city',line:t('新都線','City','都市線'),bpm:108,gap:6,duration:8,count:16,goal:clear,
      stops:t(['市府','中央','西門','學園'],['Hall','Central','Gate','College'],['市役所','中央','西門','学園']),
      nodes:network(.72,[.285,.55],[.53,.21],[.58,.71],[.115,.36,.58,.88])},
    {name:t('末班衝刺','Last train','終電'),theme:'harbour',line:t('海岸線','Coast','海岸線'),bpm:126,gap:4,duration:7,count:22,goal:clear,
      stops:t(['岬角','船塢','漁市','沙灣'],['Cape','Dock','Market','Bay'],['岬','造船所','魚市場','砂浜']),
      nodes:network(.29,[.265,.39],[.55,.31],[.51,.74],[.125,.4,.66,.89])},
    {name:t('林間接駁','Forest','森の駅'),theme:'forest',line:t('森町線','Woods','森林線'),bpm:96,gap:7,cycle:[7,5,6,8],duration:8,count:14,streak:6,
      stops:t(['杉林','山莊','溪谷','木場'],['Cedar','Lodge','Creek','Mill'],['杉林','山荘','渓谷','木場']),
      goal:t('連續 6 班正確到站','6 arrivals in a row','6本連続で正着'),
      nodes:network(.63,[.32,.46],[.59,.26],[.52,.64],[.115,.36,.61,.86])},
    {name:t('雪原快線','Snow','雪原'),theme:'snow',line:t('白峰線','Summit','白峰線'),bpm:103,gap:6,cycle:[6,4,6,8],duration:8,count:16,rhythm:4,
      stops:t(['白峰','雪松','冰湖','溫泉'],['Peak','Pines','Lake','Onsen'],['白峰','雪松','氷湖','温泉']),
      goal:t('4 班拿到踩拍加分','4 arrivals on beat','4本でリズム加点'),
      nodes:network(.27,[.315,.49],[.51,.28],[.6,.72],[.135,.4,.65,.9])},
    {name:t('午夜特急','Midnight','夜行'),theme:'city',line:t('環城線','Central','環状線'),bpm:124,gap:4,cycle:[4,5,4,3,4,5],duration:7,count:24,noMiss:true,
      stops:t(['星橋','劇院','公園','新城'],['Bridge','Opera','Park','Uptown'],['星橋','劇場','公園','新都心']),
      goal:t('全程零錯站','No misses','誤着ゼロ'),
      nodes:network(.51,[.26,.59],[.55,.31],[.545,.76],[.12,.405,.61,.875])}
  ];
}

function stationRadio(t){
  const out=window.speechSynthesis,host=document.querySelector('.tracks');
  if(!out?.getVoices||!out.speak||!out.cancel||!window.SpeechSynthesisUtterance)return {cancel(){},call(){}};
  const language=t('zh-TW','en-US','ja-JP');
  const label=document.createElement('label'),list=document.createElement('select');
  label.className='radio-voice';label.dataset.original='';
  list.id='radioVoice';
  label.append(t('語音','Voice','音声'),list);host.appendChild(label);
  let choice='',voices=[],speaking=false;
  const key='dispatchVoice-'+language;
  try{choice=localStorage.getItem(key)||''}catch{}
  function populate(){
    voices=out.getVoices().filter(v=>v.lang.toLowerCase().startsWith(language.slice(0,2)));
    list.replaceChildren(new Option(t('關閉','Off','オフ'),''),new Option(t('系統預設','Default','標準'),'default'));
    for(const v of voices)list.add(new Option(v.name+' · '+v.lang,v.voiceURI));
    list.value=voices.some(v=>v.voiceURI===choice)?choice:choice?'default':'';
  }
  populate();out.addEventListener?.('voiceschanged',populate);
  function cancel(){if(speaking){out.cancel();speaking=false}}
  function call(letter,name){
    if(!list.value||document.hidden)return;
    cancel();
    const u=new SpeechSynthesisUtterance(t('開往 '+letter+'，'+name+'站', 'To '+letter+', '+name,letter+'、'+name+'駅行き'));
    u.lang=language;u.rate=1.08;u.volume=.68;
    const voice=voices.find(v=>v.voiceURI===list.value);
    if(voice)u.voice=voice;
    u.onend=u.onerror=()=>{if(!out.speaking)speaking=false};
    try{speaking=true;out.speak(u)}catch{speaking=false}
  }
  list.onchange=()=>{
    cancel();choice=list.value;
    try{localStorage.setItem(key,choice)}catch{}
    if(choice&&!muted)call('A',config().stops[0]);
    list.blur();
  };
  return {cancel,call};
}

// One draw per fresh timetable. No tracking or external resources are
// requested. Only replace the static footer hint, never a live instruction.
function stationNotice(t){
  const tip=document.getElementById('tip');
  const link=document.createElement('a');
  link.id='stationNotice';link.hidden=true;
  link.href='https://gacha-sho.sectools.tw/';
  link.target='_blank';link.rel='noopener noreferrer';
  link.textContent=t('站內推廣 · 資安扭蛋機，試試你的防詐眼力','Promotion · Try the security capsule game','サイト内広告 · セキュリティガチャに挑戦');
  tip.after(link);
  let chosen=false,timer;
  function close(){clearTimeout(timer);link.hidden=true;tip.hidden=false}
  link.addEventListener('blur',close);
  return {
    reset(replay){
      close();chosen=!replay&&Math.random()<.01;
    },
    halfway(){
      if(!chosen||document.hidden)return;
      chosen=false;tip.hidden=true;link.hidden=false;
      timer=setTimeout(()=>{if(document.activeElement!==link)close()},7500);
    },
    close
  };
}
