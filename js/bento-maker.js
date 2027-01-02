import {prepareArt, drawTray, drawOption, postcard} from './bento-art.js?v=2027010204';

const $=id=>document.getElementById(id);
const t=(zh,en,ja)=>({en,ja})[document.documentElement.lang]||zh;
const tabs=[...document.querySelectorAll('[data-tab]')];
const groups=[...document.querySelectorAll('[data-group]')];
const items=Object.fromEntries(groups.map(g=>[g.dataset.group,[...g.querySelectorAll('[data-id]')]]));
const labels=new Map(Object.values(items).flat().map(b=>[b.dataset.id,b.textContent]));
const ids=group=>items[group].map(b=>b.dataset.id);
const start={box:'wood',rice:null,main:null,side:[]};
const undo=[];
const dialog=document.querySelector('dialog');
let recipe, tab=0, download;
// Shorter prefixes preserve work in progress without adding unchosen ingredients.
const encode=r=>['v1',r.box,r.rice,r.main,...r.side].filter(Boolean).join('.');
function decode(hash=location.hash) {
  const [version,box,rice=null,main=null,...side]=hash.slice(1,100).split('.');
  if(hash.length>99 || version!=='v1' || !ids('box').includes(box)
    || (rice!==null && !ids('rice').includes(rice)) || (main!==null && !ids('main').includes(main))
    || side.length>3 || new Set(side).size!==side.length
    || !side.every(id=>ids('side').includes(id))) return start;
  return {box,rice,main,side};
}

function switchGroup(i) {
  const last=recipe?.main?3:recipe?.rice?2:1;
  tab=Math.min(i,last);
  tabs.forEach((button,j)=>{
    button.disabled=!recipe || j>last;
    button.setAttribute('aria-pressed',tab===j);
    groups[j].hidden=tab!==j;
  });
  $('next').querySelector('span').textContent=tab===3?t('清空配菜','Clear sides','おかずを外す'):t('下一步・','Next · ','次へ・')+tabs[tab+1].textContent;
  $('next').querySelector('svg').style.display=tab===3?'none':'';
  $('next').disabled=!recipe || (tab===3?!recipe.side.length:tab===last);
  if(!recipe) return;
  // Choosing a container always shows the empty shell. Retain the meal for edits and sharing.
  const view=tab===0?{...start,box:recipe.box}:recipe;
  const {name,summary}=renderMeal(view,$('tray'));
  $('name').textContent=name;
  $('summary').textContent=tab===0 && recipe.rice
    ?t('換盒會保留選好的餐點。','Your food stays selected when you change boxes.','箱を替えても選んだ中身は残ります。')
    :summary;
}

function renderMeal(r,canvas) {
  const box=labels.get(r.box), main=labels.get(r.main);
  const name=main?t(main+'便當',main+' bento',main+'弁当'):box;
  const summary=r.rice?[r.rice,...r.side].map(key=>labels.get(key)).join(' · '):
    t('先挑盒型，再選一種飯。','Choose a box, then pick your rice.','箱を選んだら、ごはんを選びましょう。');
  canvas.setAttribute('aria-label',main?[name,box,summary].join(' · '):[box,summary].join(' · '));
  drawTray(canvas,{
    box:r.box,rice:ids('rice').indexOf(r.rice),main:ids('main').indexOf(r.main),
    side:r.side.map(id=>ids('side').indexOf(id))
  });
  return {name,summary};
}

function show(r,save=true,step=tab) {
  recipe=r;
  for(const [group,buttons] of Object.entries(items)) {
    const selection=group==='side'?r.side:[r[group]];
    for(const button of buttons) button.setAttribute('aria-pressed',selection.includes(button.dataset.id));
  }
  $('undo').disabled=undo.length===0;
  $('restart').disabled=!r.rice;
  $('view-meal').hidden=!r.main;
  $('slots').textContent=r.side.length+' / 3';
  $('share').disabled=!r.main;
  switchGroup(step);
  if(save) history.replaceState(null,'','#'+encode(r));
}

function change(r,step=tab) {
  if(encode(r)===encode(recipe)) return;
  undo.push({recipe,tab});
  if(undo.length>50) undo.shift();
  show(r,true,step);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $('tray').animate([{transform:'scale(.982)'},{transform:'scale(1.008)'},{transform:'none'}],{duration:245});
  }
}

function pick(group,id) {
  if(group!=='side') return change({...recipe,[group]:id});
  const side=recipe.side.includes(id)?recipe.side.filter(s=>s!==id):[...recipe.side.slice(-2),id];
  change({...recipe,side});
}

function randomize() {
  const any=list=>list[Math.floor(Math.random()*list.length)];
  const side=[];
  while(side.length<3) side.push(any(ids('side').filter(id=>!side.includes(id))));
  change({box:any(ids('box')),rice:any(ids('rice')),main:any(ids('main').filter(id=>id!==recipe.main)),side},3);
}

function openCard() {
  const url=new URL(location.href);
  url.search='';
  url.hash=encode(recipe);
  $('link').value=url.href;
  $('message').textContent='';
  $('send').hidden=!navigator.share;
  const tray=$('tray').cloneNode(false);
  const {name,summary}=renderMeal(recipe,tray);
  postcard($('card'),tray,name,summary,labels.get(recipe.box));
  $('card').setAttribute('aria-label',tray.getAttribute('aria-label'));
  $('send').dataset.title=name;
  // Make the file locally. No user data or image needs to reach a server.
  $('download').removeAttribute('href');
  $('card').toBlob(blob=>{
    if(!dialog.open || !blob) return;
    if(download) URL.revokeObjectURL(download);
    download=URL.createObjectURL(blob);
    $('download').href=download;
  });
  dialog.showModal();
}

function manualCopy() {
  $('link').focus();
  $('link').select();
  $('message').textContent=t('請複製上方選取的連結。','Copy the selected link above.','選択したリンクをコピーしてください。');
}

$('copy').onclick=async()=>{
  try {
    await navigator.clipboard.writeText($('link').value);
    $('message').textContent=t('已複製便當連結！','Bento link copied!','リンクをコピーしました！');
  } catch {manualCopy()}
};
$('link').onclick=()=>$('link').select();
$('send').onclick=async()=>{
  const title=$('send').dataset.title;
  try {await navigator.share({title,text:title,url:$('link').value})}
  catch(error) {if(error.name!=='AbortError') manualCopy()}
};
$('close').onclick=()=>dialog.close();
dialog.onclose=()=>{
  if(download) URL.revokeObjectURL(download);
  download=null;
};
$('share').onclick=openCard;
$('random').onclick=randomize;
function focusTray() {
  const preview=document.querySelector('.preview');
  preview.focus({preventScroll:true});
  preview.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
$('view-meal').onclick=()=>{
  // Leave the empty-box picker before showing the assembled meal.
  if(tab===0) switchGroup(3);
  focusTray();
};
$('restart').onclick=()=>{
  change({...start,box:recipe.box},0);
  focusTray();
};
$('undo').onclick=()=>{
  const previous=undo.pop();
  if(previous) show(previous.recipe,true,previous.tab);
};
$('next').onclick=()=>{
  if(tab===3) change({...recipe,side:[]});
  else {
    switchGroup(tab+1);
    tabs[tab].focus({preventScroll:true});
  }
};
tabs.forEach((b,i)=>b.onclick=()=>switchGroup(i));
switchGroup(0);

async function init() {
  await prepareArt();
  for(const [group,buttons] of Object.entries(items)) {
    buttons.forEach((button,index)=>{
      const id=button.dataset.id;
      drawOption(button.querySelector('canvas'),group,id,index);
      button.onclick=()=>pick(group,id);
    });
  }
  const restore=()=>{
    dialog.close();
    undo.length=0;
    const r=decode();
    show(r,!!location.hash,r.main?3:r.rice?2:0);
  };
  restore();
  window.addEventListener('hashchange',restore);
  // Use the same recipe URLs as shared links. A normal tap keeps the player's undo history.
  for(const example of document.querySelectorAll('.example-bento')) {
    example.addEventListener('click',event=>{
      if(event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const sample=decode(example.hash);
      if(!sample.main) return;
      event.preventDefault();
      if(encode(sample)===encode(recipe)) switchGroup(3);
      else change(sample,3);
      focusTray();
    });
  }
  $('loading').hidden=true;
  $('random').disabled=false;
}
init().catch(error=>{
  console.error(error);
  $('loading').textContent=t('食材載入失敗，請重新整理。','Ingredients did not load. Please refresh.','読み込みに失敗しました。再読み込みしてください。');
});
