'use strict';
(() => {
  const pair=document.getElementById('pair');
  const japan=document.body.classList.contains('japan-fleet');
  const lang=document.documentElement.lang;
  const t=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
  const prefix=['en','ja'].includes(lang)?'/'+lang:'';
  const home=prefix+'/trains/'+(japan?'japan/':'');
  const key='rail-models-'+(japan?'jp':'tw');
  const load=()=>{
    try{
      const values=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(values))return new Set(values.filter(v=>typeof v==='string'&&/^[a-z0-9]+$/.test(v)));
    }catch{}
    return new Set();
  };
  let saved=load(),refresh=()=>{};
  const index=!!pair||!!document.getElementById('finder');
  const bar=document.createElement('div'),notice=document.createElement('span');
  bar.className='collection-tools';bar.dataset.original='';
  const savedLink=document.createElement(index?'button':'a');
  notice.setAttribute('role','status');
  const onlySaved=()=>index&&savedLink.getAttribute('aria-pressed')==='true';
  function clearSavedView(){
    savedLink.setAttribute('aria-pressed','false');
    if(location.hash==='#saved')history.replaceState(null,'',location.pathname+location.search);
  }
  function showSaved(active){
    if(active)savedLink.setAttribute('aria-pressed','true');
    else clearSavedView();
    refresh();
  }
  if(index){
    savedLink.type='button';
    savedLink.setAttribute('aria-pressed',String(location.hash==='#saved'));
    savedLink.onclick=()=>showSaved(!onlySaved());
    (document.querySelector('#finder')||document.querySelector('#fleet .filters')).after(bar);
  }else{
    savedLink.href=home+'#saved';
    if(japan)document.querySelector('.profile header')?.append(bar);
    else document.querySelector('.record-top')?.append(bar);
  }
  bar.append(savedLink,notice);
  function mark(button){
    const active=saved.has(button.dataset.saveModel);
    button.setAttribute('aria-pressed',String(active));
    button.textContent=active?t('已收藏','Saved','登録済み'):t('收藏','Save','お気に入り');
    button.setAttribute('aria-label',button.textContent+' '+button.title);
  }
  function attach(container,id,title){
    if(!container||!id)return;
    const button=document.createElement('button');
    button.type='button';button.dataset.saveModel=id;button.dataset.original='';button.title=title;
    button.onclick=()=>{
      const values=load();
      if(values.has(id))values.delete(id);else values.add(id);
      try{localStorage.setItem(key,JSON.stringify([...values]));}
      catch{
        notice.textContent=t('無法儲存收藏，請允許網站儲存資料。','Allow site storage to save trains.','保存にはサイトのデータ保存を許可してください。');
        button.after(notice);
        return;
      }
      sync();
      if(onlySaved()&&!saved.has(id))savedLink.focus({preventScroll:true});
    };
    mark(button);container.append(button);
  }
  function sync(){
    saved=load();
    notice.textContent='';
    savedLink.textContent=t('我的收藏','Saved trains','お気に入り')+' · '+saved.size;
    document.querySelectorAll('[data-save-model]').forEach(mark);
    if(onlySaved())refresh();
  }
  window.addEventListener('storage',e=>{if(e.key===key||!e.key)sync();});
  window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
  sync();
  if(!index){
    const id=japan?document.querySelector('.profile a[href*="#v"]')?.hash.slice(2):location.pathname.split('/').filter(Boolean).pop();
    attach(bar,id,document.querySelector('h1').textContent);
    const choices=document.querySelector('.car-choices');
    if(choices){
      const cars=document.querySelectorAll('.car-strip span');
      const notes=document.querySelectorAll('.car-info p');
      function select(button){
        const active=button.dataset.cars.split(' ');
        cars.forEach(car=>car.classList.toggle('equipped',active.includes(car.textContent)));
        [...choices.children].forEach((item,i)=>{
          item.setAttribute('aria-pressed',String(item===button));
          notes[i].hidden=item!==button;
        });
      }
      for(const button of choices.children)button.onclick=()=>select(button);
      select(choices.firstElementChild);
      choices.hidden=false;
    }
    return;
  }
  if(japan){
    window.railShelf={attach,onlySaved,has:id=>saved.has(String(id)),count:()=>saved.size,
      reset:clearSavedView,
      listen:fn=>{refresh=fn;if(onlySaved()){bar.scrollIntoView({block:'center'});refresh();}}};
    return;
  }
  const selects=[...document.querySelectorAll('#compare select')];
  const names=[...selects[0].options].map(o=>o.value);
  const group=[...document.querySelectorAll('[data-group]')];
  const vehicles=[...document.querySelectorAll('.vehicle')];
  const input=document.getElementById('filter');
  const theme=document.getElementById('theme');
  const clear=document.createElement('button');
  clear.type='button';
  clear.textContent=t('清除篩選','Clear filters','絞り込みを解除');
  clear.onclick=()=>{
    input.value='';
    if(theme)theme.value='';
    clearSavedView();
    group.find(b=>b.dataset.group==='all').click();
    input.focus();
  };
  bar.append(clear);
  const normalize=s=>s.normalize('NFKC').toLowerCase().replaceAll('臺','台').replace(/[\s-]+/g,'');
  const terms=vehicles.map(card=>normalize([card.dataset.key,card.querySelector('a').textContent,
    card.dataset.alias,card.dataset.key==='e1000'?'PP':''].join(' ')));
  for(const card of vehicles)attach(card,card.dataset.key,card.querySelector('h3').textContent);
  refresh=filter;
  function filter(){
    const active=group.find(b=>b.getAttribute('aria-pressed')==='true').dataset.group;
    const q=normalize(input.value);
    clear.hidden=!q&&!theme?.value&&active==='all'&&!onlySaved();
    let count=0;
    for(const [i,card] of vehicles.entries()){
      card.hidden=(onlySaved()&&!saved.has(card.dataset.key))||(active!=='all'&&active!==card.dataset.system)
        ||(theme?.value&&!card.dataset.tags.split(' ').includes(theme.value))||!terms[i].includes(q);
      if(!card.hidden)count++;
    }
    document.getElementById('total').textContent=count?t('共 '+count+' 款',count+(count===1?' train':' trains'),count+'車種'):onlySaved()&&!saved.size?
      t('還沒有收藏。再按一次「我的收藏」，就能回到圖鑑挑選車型。','No saved trains yet. Tap Saved trains again to browse.','お気に入りはまだありません。もう一度押すと図鑑に戻ります。'):
      t('沒有相符的車，請更換主題或搜尋條件。','No matches. Try a different theme or search.','該当する車両がありません。テーマや検索条件を変更してください。');
  }
  if(theme)theme.onchange=filter;
  group.forEach(b=>b.onclick=()=>{group.forEach(x=>x.setAttribute('aria-pressed',x===b));filter()});
  input.oninput=filter;
  function draw(){
    pair.replaceChildren(...selects.map(s=>document.getElementById('spec-'+s.value).content.cloneNode(true)));
    for (const [i,s] of selects.entries()) for(const o of s.options)o.disabled=o.value===selects[1-i].value;
  }
  function fromHash(){
    const [first,a,b]=location.hash.slice(1).split('-');
    if(first==='compare'&&names.includes(a)&&names.includes(b)&&a!==b){
      selects[0].value=a;selects[1].value=b;
      document.getElementById('compare').scrollIntoView();
    }
    draw();
  }
  document.getElementById('sendPair').onclick=()=>window.railShare(document.title,'/trains/#compare-'+selects.map(s=>s.value).join('-'));
  selects.forEach(s=>s.onchange=()=>{
    draw();history.replaceState(null,'','#compare-'+selects.map(el=>el.value).join('-'));
  });
  window.addEventListener('hashchange',fromHash);
  filter(); fromHash();
  if(onlySaved())bar.scrollIntoView({block:'center'});
})();
