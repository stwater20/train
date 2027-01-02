'use strict';
(() => {
const $=id=>document.getElementById(id);
const lang=document.documentElement.lang;
const t=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
// Recover the interaction hint if deferred scripts arrived after the timeout.
if($('scene').classList.contains('still'))$('hint').textContent=t('拖曳旋轉模型','Drag to rotate','ドラッグで回転');
const models=JSON.parse($('modelData').textContent);
const cards=[...document.querySelectorAll('.model')],tabs=[...document.querySelectorAll('[data-filter]')];
const keyFor=m=>m.mapped?'rail-models-'+m.country:'rail-models-display';
const keys=[...new Set(models.map(keyFor))];
// Ignore Latin accents (Tōkaidō) without dropping Japanese voicing marks.
const search=s=>s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .normalize('NFC').replace(/\s+/g,'').replace(/臺/g,'台');
const routes={
  hualien:'花東線 台鐵 台鉄 TRA Hualien',
  alishan:'林鐵 阿里山森林鐵路 祝山線 阿里山森林鉄道 Alishan Zhushan',
  pingxi:'平溪線 平渓線 台鐵 台鉄 TRA Pingxi',
  airport:'機捷 機場捷運 桃園捷運 空港MRT Taoyuan Airport MRT',
  tamsui:'台北捷運 台北MRT 北捷 淡水信義線 Taipei MRT Tamsui–Xinyi',
  thsr:'高鐵 高鉄 高速鐵路 High Speed Rail',
  'metro-br-BR01-BR24':'台北捷運 台北MRT 北捷 文湖線 Taipei MRT Wenhu',
  'metro-bl-BL01-BL23':'台北捷運 台北MRT 北捷 板南線 Taipei MRT Bannan',
  'metro-o-O01-O21':'台北捷運 台北MRT 北捷 Taipei MRT 中和新蘆線 Zhonghe–Xinlu',
  'metro-r-R22-R28':'台北捷運 台北MRT 北捷 Taipei MRT 淡水信義線 Tamsui–Xinyi',
  'metro-y-Y07-Y20':'新北捷運 環狀線 中運量 環状線 Circular Line New Taipei MRT',
  'metro-v-V01-V11':'新北捷運 淡海輕軌 Danhai LRT ライトレール',
  'metro-k-K01-K09':'新北捷運 安坑輕軌 Ankeng LRT ライトレール',
  'metro-c-C8-C14':'高雄捷運 高捷 高雄輕軌 高雄環狀輕軌 Kaohsiung LRT 高雄ライトレール',
  enoden:'江之電 江ノ電 江ノ島電鉄 Enoden',
  yamanote:'山手線 Yamanote',chuo:'中央線快速 Chūō',keiyo:'京葉線 Keiyō',
  keikyu:'京急本線 京浜急行 Keikyū',shinkansen:'東海道新幹線 Tōkaidō Shinkansen',
};
// The simulator uses e1000 for Enoden's 1000 series, not TRA's E1000.
const terms=models.map(m=>[m.code,m.code.replace(/-/g,''),m.name,m.line,routes[m.line]||'',m.dest,m.note,
  m.profile.title,m.profile.skill].map(search));
const read=key=>{
  try{
    const values=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(values))return new Set(values.filter(id=>typeof id==='string'&&/^[a-z0-9]+$/.test(id)));
  }catch{}
  return new Set();
};
let saved={},current,filtered=[],filter='all',timer,stage,loadId=0,lightingId=0,saving=false;
function cameraState(){
  $('capture').disabled=saving||$('scene').getAttribute('aria-busy')==='true';
}
const params=new URLSearchParams(location.search);
let hd=params.get('view')==='hd';
let battle=params.get('view')==='battle';
let light=['sun','dusk','moon'].includes(params.get('light'))?params.get('light'):hd?'sun':'softbox';
let studioLight=hd?'softbox':light;
const ambient=()=>light==='dusk'||light==='moon';
let lamps=/^[01]{2}$/.test(params.get('lamps'))?params.get('lamps'):null;
function lighting(){
  const power=[...lamps||''].map(x=>x==='1');
  const head=power[0]??ambient(),inside=power[1]??ambient();
  $('headlights').setAttribute('aria-pressed',String(head));
  $('interior').setAttribute('aria-pressed',String(inside));
  return {head,inside};
}
function exhibitURL(url,m=current){
  const q=url.searchParams;
  q.set('train',m.key);
  if(battle||hd)q.set('view',battle?'battle':'hd');else q.delete('view');
  if(light!==(hd?'sun':'softbox'))q.set('light',light);else q.delete('light');
  if(lamps)q.set('lamps',lamps);else q.delete('lamps');
  url.hash='';
  return url;
}
function updateURL(){
  history.replaceState(null,'',exhibitURL(new URL(location.href)));
  for(const [i,card] of cards.entries())card.href=exhibitURL(new URL(location.pathname,location.origin),models[i]);
}
function switches(){
  $('scene').dataset.hall=hd?'hd':'studio';
  $('scene').dataset.light=light;
  $('softbox').hidden=hd;
  $('softbox').setAttribute('aria-pressed',String(light==='softbox'));
  $('studio').setAttribute('aria-pressed',String(!battle&&!hd));
  $('hd').setAttribute('aria-pressed',String(!battle&&hd));
  $('battle').setAttribute('aria-pressed',String(battle));
  document.body.classList.toggle('profiles',battle);
  $('scene').hidden=$('note').hidden=document.querySelector('.specs').hidden=battle;
  $('legend').hidden=$('abilities').hidden=$('references').hidden=!battle;
  const labels=hd?[t('夏日縱谷','Valley','田園'),t('夕照海灣','Sunset bay','夕凪'),t('極光雪夜','Aurora','雪の夜')]:
    [t('晴天','Day','昼'),t('夕照','Dusk','夕方'),t('夜間','Night','夜')];
  ['sun','dusk','moon'].forEach((id,i)=>{
    const b=$(id);
    b.setAttribute('aria-pressed',String(light===id));
    b.title=labels[i];b.setAttribute('aria-label',labels[i]);
    b.querySelector('span').textContent=labels[i];
  });
}
const has=m=>saved[keyFor(m)].has(m.id);
function message(text){
  clearTimeout(timer);$('notice').textContent=text;
  timer=setTimeout(()=>$('notice').textContent='',3000);
}
function sync(){
  saved=Object.fromEntries(keys.map(k=>[k,read(k)]));
  const yes=has(current);
  $('save').setAttribute('aria-pressed',String(yes));
  const text=yes?t('已收藏','Saved','登録済み'):t('收藏','Save','お気に入り');
  $('save').querySelector('span').textContent=text;
  $('save').title=text;$('save').setAttribute('aria-label',text);
  const q=search($('search').value);
  const matches=terms.map(fields=>fields.some(field=>field.includes(q)));
  const match=(m,k)=>k==='all'||k===m.country||k==='saved'&&has(m);
  filtered=[];
  models.forEach((m,i)=>{
    const a=cards[i];
    a.hidden=!match(m,filter)||!matches[i];
    if(!a.hidden)filtered.push(m);
    a.setAttribute('aria-current',String(current===m));
    a.classList.toggle('saved',has(m));
  });
  for(const btn of tabs){
    const k=btn.dataset.filter;
    btn.setAttribute('aria-pressed',String(k===filter));
    btn.querySelector('small').textContent=models.filter((m,i)=>match(m,k)&&matches[i]).length;
  }
  $('empty').hidden=!!filtered.length;
  $('empty').querySelector('p').textContent=filter==='saved'&&!q?
    t('還沒有收藏。選一款車，按下書籤就能收進這裡。','Choose a train and press Save to keep it here.','気になる車両の「お気に入り」を押すと、ここに並びます。'):
    t('找不到相符的車型。','No matching trains.','該当する車両はありません。');
  $('nextFull').disabled=$('prevFull').disabled=$('next').disabled=$('prev').disabled=!filtered.length||filtered.length===1&&filtered[0]===current;
}
function fallback(){
  clearTimeout(window.viewerWait);
  $('scene').setAttribute('aria-busy','false');
  $('scene').classList.add('still');$('scene').classList.remove('ready');
  $('hint').textContent=t('靜態模型預覽','Static preview','静止画プレビュー');
}
// The profile is a read-only view of the selected train. It also works on
// devices with no WebGL context, without loading a model or starting scenery.
function showProfile(m){
  const p=m.profile;
  const role=['thsr','shinkansen'].includes(m.line)?t('高速系','High speed','高速型'):
    m.line==='alishan'?t('山岳系','Mountain','山岳型'):
    m.line==='enoden'?t('海岸系','Coastal','海岸型'):
    m.line==='airport'?t('空港系','Airport','空港型'):
    m.line==='pingxi'?t('支線系','Branch line','支線型'):
    ['danhai','ankeng','urbos'].includes(m.key)?t('輕軌系','Light rail','ライトレール'):
    m.line==='tamsui'||m.line.startsWith('metro-')?t('捷運系','Metro','都市型'):
    m.line==='hualien'&&!['emu500','emu800','emu900'].includes(m.key)?t('城際系','Intercity','都市間型'):
    t('通勤系','Commuter','通勤型');
  $('role').textContent=role;
  $('epithet').textContent=p.title;
  $('talent').textContent=p.skill;
  $('talentText').textContent=p.story;
  $('heroTrain').src=m.plate;
  $('heroTrain').alt=m.code+' '+m.name;
  $('speed').textContent=p.speed;
  $('load').textContent=p.load.toLocaleString('en-US');
  $('loadUnit').textContent=p.unit;
  $('detail').textContent=p.detail;
  for(const [field,{grade,cuts}] of Object.entries(p.ratings)){
    const label=p[field+'Label'];
    $(field+'Label').textContent=label;
    const rank=$(field+'Grade');
    rank.textContent=grade;
    rank.classList.toggle('ex',grade==='EX');
    const cells=$(field+'Cuts').cells;
    cells[0].textContent=label;
    cuts.forEach((cut,i)=>cells[i+1].textContent=cut.toLocaleString('en-US'));
  }
  $('routeEnd').textContent=m.dest;
  $('routeEnd').lang=$('destination').lang;
  $('cars').textContent=$('formation').textContent;
  $('trainLength').textContent=m.length+' m';
  const rubber=m.key==='c370';
  $('gaugeLabel').textContent=rubber?t('走行方式','Running gear','走行方式'):t('軌距','Gauge','軌間');
  $('track').textContent=rubber?t('膠輪','Tyres','ゴムタイヤ'):$('gauge').textContent;
  const notes={
    density:t('全列約載客量含站位，以每平方公尺 5 人估算。','Includes standing passengers at 5 per m².','立席は1㎡あたり5人で算出。'),
    pair:t('定員含站位，按兩輛連接車計。遊戲另掛一組。','Capacity includes standees in one articulated pair. The game couples two pairs.','立席を含む連接車2両分の定員。ゲームでは2組を連結。'),
    cypress:t('以柴油機車牽引的檜木客車為例，每輛 36 席，另有 46 個站位。','Diesel haulage with cypress coaches, each with 36 seats and 46 standing places.','ディーゼル機関車が牽くヒノキ客車の例。1両に座席36人、立席46人。'),
    cypressSeats:t('以曾由 SL-31 牽引的檜木客車為例，座位不含站位。','Seating only, using a cypress coach hauled by SL-31 as the example.','SL-31が牽引したヒノキ客車の例。立席は含みません。'),
  };
  $('scopeNote').textContent=notes[p.scope]||'';
  $('sourceLinks').replaceChildren(...p.sources.map((url,i)=>{
    const a=document.createElement('a');
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    a.textContent=(i+1)+' · '+a.hostname.replace(/^www\./,'');
    return a;
  }));
  const panel=$('legend');
  panel.classList.remove('reveal');
  void panel.offsetWidth;
  panel.classList.add('reveal');
}
async function choose(m,update=true,refresh=false){
  if(!m)return;
  if(!refresh&&m===current&&!$('scene').classList.contains('still'))return;
  const token=++loadId;
  ++lightingId;
  current=m;
  const index=models.indexOf(m);
  const country=m.country==='jp'?t('日本','Japan','日本'):t('台灣','Taiwan','台湾');
  $('serial').textContent=String(index+1).padStart(2,'0')+' / '+models.length;
  $('country').textContent=country;
  $('code').textContent=m.code;$('label').textContent=m.name;$('note').textContent=m.note;
  $('caption').textContent=m.code+'  ·  '+m.name;
  $('destination').textContent=m.dest;
  $('destination').lang=m.country==='jp'?'ja':'zh-Hant';
  $('formation').textContent=m.cars+t(' 輛','','両');
  $('gauge').textContent=Math.round(m.gauge*1000)+' mm';
  $('viewer').style.setProperty('--paint',m.accent);
  $('play').href=m.play;$('guide').href=m.guide;
  const album=m.guide.startsWith('https://');
  $('guide').querySelector('span').textContent=m.mapped?t('車型介紹','Train guide','車両紹介'):
    album?t('實車照片','Real photos','実車の写真'):t('路線介紹','Line guide','路線案内');
  $('guide').target=album?'_blank':'_self';$('guide').rel='noopener noreferrer';
  if(update||hd||battle)updateURL();
  switches();
  sync();
  if(battle){
    clearTimeout(window.viewerWait);
    $('scene').setAttribute('aria-busy','false');
    showProfile(m);
    return;
  }
  const poster=cards[index].querySelector('img');
  $('still').src=poster.src;$('still').alt=m.code+' '+m.name;
  $('scene').classList.remove('ready','still');
  $('scene').setAttribute('aria-busy','true');
  $('building').textContent=t('組裝 '+m.code+' 模型','Building '+m.code,m.code+' を組み立て中');
  clearTimeout(window.viewerWait);
  window.viewerWait=setTimeout(fallback,12000);
  try{
    if(!stage){
      const loaded=await window.loadModelRenderer();
      if(token!==loadId)return;
      if(!loaded)return fallback();
      // Let the selected poster and hall controls paint before WebGL setup.
      if(!document.hidden)await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      if(token!==loadId)return;
      stage=window.modelStage($('scene'),fallback);
    }
    await stage.show(m,{hd,light,...lighting()});
    if(token===loadId){
      clearTimeout(window.viewerWait);
      cameraState();
    }
  }catch(error){
    if(token===loadId)fallback();
  }
}
function step(d){
  const index=filtered.indexOf(current);
  choose(filtered[index<0?d>0?0:filtered.length-1:(index+d+filtered.length)%filtered.length]);
}
$('prevFull').onclick=$('prev').onclick=()=>step(-1);
$('nextFull').onclick=$('next').onclick=()=>step(1);
for(const id of ['studio','hd','battle'])$(id).onclick=()=>{
  if($(id).getAttribute('aria-pressed')==='true')return;
  battle=id==='battle';
  if(!battle&&hd!==(id==='hd')){
    if(!hd)studioLight=light;
    hd=id==='hd';
    if(hd&&light==='softbox')light='sun';
    if(!hd&&light==='sun')light=studioLight==='softbox'?'softbox':'sun';
  }
  choose(current,true,true);
};
document.addEventListener('keydown',e=>{
  if(!battle||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,select,textarea,summary'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    step(e.key==='ArrowRight'?1:-1);
  }
});
let finger;
$('legend').onpointerdown=e=>{
  if(e.pointerType==='touch')finger=e.isPrimary?[e.clientX,e.clientY]:null;
};
$('legend').onpointercancel=()=>{finger=null;};
$('legend').onpointerup=e=>{
  if(!finger)return;
  const dx=e.clientX-finger[0],dy=e.clientY-finger[1];
  finger=null;
  if(Math.abs(dx)>Math.max(45,Math.abs(dy)*1.5))step(dx<0?1:-1);
};
for(const id of ['softbox','sun','dusk','moon'])$(id).onclick=async()=>{
  if(light===id)return;
  const change=++lightingId;
  light=id;lamps=null;switches();updateURL();
  $('scene').setAttribute('aria-busy','true');
  $('building').textContent=t('切換光線','Changing light','照明を変更中');
  cameraState();
  try{
    await stage.illuminate(light,lighting());
    if(change===lightingId)$('scene').setAttribute('aria-busy','false');
  }catch{
    if(change===lightingId)fallback();
  }finally{
    if(change===lightingId)cameraState();
  }
};
for(const id of ['headlights','interior'])$(id).onclick=()=>{
  const {head,inside}=lighting();
  lamps=String(+(id==='headlights'?!head:head))+String(+(id==='interior'?!inside:inside));
  updateURL();stage.lights(lighting());
};
const theatre=$('theatre');
const expandLabel=$('expand').title;
function enlarge(full){
  if(full){
    theatre.append($('scene'),$('notice'));
    theatre.showModal();
  }else{
    theatre.close();
    $('viewer').prepend($('scene'));
    document.body.append($('notice'));
  }
  const label=full?t('收合展示區','Exit large view','元の表示に戻す'):expandLabel;
  $('expand').title=label;$('expand').setAttribute('aria-label',label);
  document.documentElement.classList.toggle('enlarged',full);
  $('expand').focus({preventScroll:true});
}
$('expand').onclick=()=>enlarge(!theatre.open);
theatre.oncancel=e=>{e.preventDefault();enlarge(false);};
$('capture').onclick=async()=>{
  const name=current.key+'-'+(hd?'hd':'3d')+'-'+light+'.png';
  saving=true;cameraState();
  try{
    const blob=await stage.photo();
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch{
    message(t('無法建立照片，請再試一次。','Could not create the photo. Please try again.','写真を作成できませんでした。もう一度お試しください。'));
  }finally{saving=false;cameraState();}
};
cards.forEach((a,i)=>a.onclick=e=>{
  if(e.metaKey||e.altKey||e.shiftKey||e.ctrlKey||e.button)return;
  e.preventDefault();choose(models[i]);
  const viewer=$('viewer');
  if(viewer.getBoundingClientRect().top<0)viewer.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  if(e.detail===0)$('save').focus({preventScroll:true});
});
tabs.forEach(btn=>btn.onclick=()=>{filter=btn.dataset.filter;sync();});
$('search').oninput=sync;
$('search').onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing||!filtered.length)return;
  // Choosing a card moves keyboard focus to Save. Consume this Enter first
  // so the browser does not also toggle the newly focused button.
  e.preventDefault();
  cards[models.indexOf(filtered[0])].click();
};
$('empty').querySelector('button').onclick=()=>{$('search').value='';filter='all';sync();tabs[0].focus();};
$('save').onclick=()=>{
  const key=keyFor(current),values=read(key);
  if(values.has(current.id))values.delete(current.id);else values.add(current.id);
  try{localStorage.setItem(key,JSON.stringify([...values]));}
  catch{return message(t('未能儲存，請允許瀏覽器儲存網站資料。','Allow site storage to save favourites.','保存するにはサイトデータの保存を許可してください。'));}
  sync();
  if(models.some(m=>m!==current&&m.id===current.id&&keyFor(m)===key))
    message(t('同一車系的兩款塗裝共用收藏。','Both liveries share this favourite.','同じ形式の2色は一緒に登録されます。'));
};
addEventListener('storage',e=>{if(!e.key||keys.includes(e.key))sync();});
addEventListener('pageshow',e=>{if(e.persisted)sync();});
$('share').onclick=async()=>{
  const url=exhibitURL(new URL(location.pathname,location.origin));
  const title=current.code+' · '+current.name;
  try{
    if(navigator.share)return await navigator.share({title,url:url.href});
  }catch(e){if(e.name==='AbortError')return;}
  try{await navigator.clipboard.writeText(url.href);message(t('已複製這款車的連結','Train link copied','車両のリンクをコピーしました'));}
  catch{window.prompt(t('複製連結','Copy link','リンクをコピー'),url.href);}
};
document.querySelector('.rail-lang select').onchange=event=>{
  const url=new URL(event.target.value,location.origin);
  location.assign(exhibitURL(url).href);
};
const initial=params.get('train');
choose(models.find(m=>m.key===initial)||models[0],false);
})();
