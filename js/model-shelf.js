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
  thsr:'台灣高鐵 台湾高鉄 台灣高速鐵路 Taiwan High Speed Rail THSR',
  'metro-o-O01-O21':'台北捷運 台北MRT 北捷 Taipei MRT 中和新蘆線 Zhonghe–Xinlu',
  'metro-r-R22-R28':'台北捷運 台北MRT 北捷 Taipei MRT 淡水信義線 Tamsui–Xinyi',
  enoden:'江之電 江ノ電 江ノ島電鉄 Enoden',
  yamanote:'山手線 Yamanote',chuo:'中央線快速 Chūō',keiyo:'京葉線 Keiyō',
  keikyu:'京急本線 京浜急行 Keikyū',shinkansen:'東海道新幹線 Tōkaidō Shinkansen',
};
// The simulator uses e1000 for Enoden's 1000 series, not TRA's E1000.
const terms=models.map(m=>[m.code,m.name,m.line,routes[m.line]||'',m.dest,m.note].map(search));
const read=key=>{
  try{
    const values=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(values))return new Set(values.filter(id=>typeof id==='string'&&/^[a-z0-9]+$/.test(id)));
  }catch{}
  return new Set();
};
let saved={},current,filtered=[],filter='all',timer,stage,loadId=0;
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
  $('next').disabled=$('prev').disabled=!filtered.length||filtered.length===1&&filtered[0]===current;
}
function fallback(){
  clearTimeout(window.viewerWait);
  $('scene').setAttribute('aria-busy','false');
  $('scene').classList.add('still');$('scene').classList.remove('ready');
  $('hint').textContent=t('靜態模型預覽','Static preview','静止画プレビュー');
}
async function choose(m,update=true){
  if(!m)return;
  if(m===current&&!$('scene').classList.contains('still'))return;
  const token=++loadId;
  current=m;
  const index=models.indexOf(m);
  const country=m.country==='jp'?t('日本','Japan','日本'):t('台灣','Taiwan','台湾');
  $('serial').textContent=(m.country==='jp'?'JP':'TW')+'  /  '+String(index+1).padStart(2,'0')+' — '+models.length;
  $('country').textContent=country;
  $('code').textContent=m.code;$('label').textContent=m.name;$('note').textContent=m.note;
  $('viewer').style.setProperty('--paint',m.accent);
  $('play').href=m.play;$('guide').href=m.guide;
  $('guide').textContent=m.mapped?t('看車型介紹','Train guide','車両紹介'):t('看實車照片','Real photos','実車の写真');
  $('guide').target=m.mapped?'_self':'_blank';$('guide').rel='noopener';
  if(update){
    const url=new URL(location.href);
    url.searchParams.set('train',m.key);
    url.hash='';history.replaceState(null,'',url);
  }
  sync();
  const poster=cards[index].querySelector('img');
  $('still').src=poster.src;$('still').alt=m.code+' '+m.name;
  $('scene').classList.remove('ready','still');
  $('scene').setAttribute('aria-busy','true');
  $('building').textContent=t('組裝 '+m.code+' 模型','Building '+m.code,m.code+' を組み立て中');
  clearTimeout(window.viewerWait);
  window.viewerWait=setTimeout(fallback,12000);
  try{
    if(!stage)stage=window.modelStage($('scene'),fallback);
    await stage.show(m);
    if(token===loadId)clearTimeout(window.viewerWait);
  }catch(error){
    if(token===loadId)fallback();
  }
}
function step(d){
  const index=filtered.indexOf(current);
  choose(filtered[index<0?d>0?0:filtered.length-1:(index+d+filtered.length)%filtered.length]);
}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
cards.forEach((a,i)=>a.onclick=e=>{
  if(e.metaKey||e.altKey||e.shiftKey||e.ctrlKey||e.button)return;
  e.preventDefault();choose(models[i]);
  const viewer=$('viewer');
  if(viewer.getBoundingClientRect().top<0)viewer.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  if(e.detail===0)$('save').focus({preventScroll:true});
});
tabs.forEach(btn=>btn.onclick=()=>{filter=btn.dataset.filter;sync();});
$('search').oninput=sync;
$('search').onkeydown=e=>{if(e.key==='Enter'&&filtered.length){cards[models.indexOf(filtered[0])].click();}};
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
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('train',current.key);
  const title=current.code+' · '+current.name;
  try{
    if(navigator.share)return await navigator.share({title,url:url.href});
  }catch(e){if(e.name==='AbortError')return;}
  try{await navigator.clipboard.writeText(url.href);message(t('已複製這款車的連結','Train link copied','車両のリンクをコピーしました'));}
  catch{window.prompt(t('複製連結','Copy link','リンクをコピー'),url.href);}
};
document.querySelector('.rail-lang select').onchange=event=>{
  const url=new URL(event.target.value,location.origin);
  url.searchParams.set('train',current.key);location.assign(url.href);
};
const initial=new URLSearchParams(location.search).get('train');
choose(models.find(m=>m.key===initial)||models[0],false);
})();
