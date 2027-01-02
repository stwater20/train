'use strict';
(() => {
  // Both museums publish a static timeline. Use its localised headings as the index.
  const chapters=[...document.querySelectorAll('article[id^="year-"]')];
  const japan=document.body.classList.contains('japan-museum');
  const lang=document.documentElement.lang;
  const local=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
  const prefix=['en','ja'].includes(lang)?'/'+lang:'';
  const key='museum-year-'+(japan?'jp':'tw');
  const dates=chapters.map(el=>Number(el.id.slice(5)));
  const tool=document.createElement('div'),jump=document.createElement('select');
  const bookmark=document.createElement('button'),resume=document.createElement('a'),other=document.createElement('a');
  const alert=document.createElement('span');
  tool.className='year-tools';
  tool.dataset.original='';
  jump.setAttribute('aria-label',local('跳至歷史事件','Jump to a historical event','出来事を選択'));
  bookmark.type='button';alert.setAttribute('role','status');
  other.textContent=japan?local('台灣相近年代','Taiwan in this era','同時代の台湾'):local('日本相近年代','Japan in this era','同時代の日本');
  chapters.forEach((article,i)=>{
    const text=article.querySelector('h2,h3').textContent.replace(/^\d{4}/,'').trim();
    jump.add(new Option(dates[i]+' · '+text,article.id));
  });
  tool.append(jump,bookmark,other,resume,alert);
  chapters[0].before(tool);
  function update(index){
    jump.selectedIndex=index;
    other.href=prefix+'/museum/'+(japan?'':'japan/')+'#near-'+dates[index];
    let mark;
    try{mark=localStorage.getItem(key);}catch{}
    const selected=mark===jump.value;
    bookmark.setAttribute('aria-pressed',String(selected));
    bookmark.textContent=selected?local('已記下','Saved','保存済み'):local('記下年份','Save year','年を保存');
    const saved=chapters.findIndex(el=>el.id===mark);
    resume.hidden=saved<0||selected;
    if(saved>=0){
      resume.href='#'+mark;
      resume.textContent=local('回到 ','Back to ','しおり ')+dates[saved];
    }
  }
  bookmark.onclick=()=>{
    try{
      if(localStorage.getItem(key)===jump.value)localStorage.removeItem(key);
      else localStorage.setItem(key,jump.value);
      alert.textContent='';
      update(jump.selectedIndex);
    }catch{
      alert.textContent=local('請允許網站儲存資料。','Allow site storage to save your place.','サイトのデータ保存を許可してください。');
    }
  };
  jump.onchange=()=>{location.hash=jump.value;};
  const near=/^#near-(\d{4})$/.exec(location.hash);
  if(near){
    const year=Number(near[1]);
    const closest=dates.reduce((a,b)=>Math.abs(b-year)<Math.abs(a-year)?b:a);
    location.replace('#year-'+closest);
  }
  function visible(){
    // There may be too little footer left to place the last chapter at the top.
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)return chapters.length-1;
    const top=Math.max(0,tool.getBoundingClientRect().bottom)+22;
    const at=chapters.findIndex(el=>el.getBoundingClientRect().bottom>top);
    return at===-1?chapters.length-1:at;
  }
  let tick=0;
  function follow(){
    if(!tick)tick=requestAnimationFrame(()=>{
      tick=0;
      const index=visible();
      if(jump.selectedIndex!==index)update(index);
    });
  }
  update(visible());
  window.addEventListener('scroll',follow,{passive:true});
  window.addEventListener('resize',follow);
  window.addEventListener('pageshow',()=>update(visible()));
  window.addEventListener('storage',e=>{if(!e.key||e.key===key)update(visible());});
  if(japan)return;
  const features=document.getElementById('features');
  function openFeature(){
    const entries=[...features.querySelectorAll('article')];
    const target=entries.find(entry=>'#'+entry.id===location.hash);
    if(!target && features.querySelector('[aria-current]'))return;
    const active=target||entries[0];
    for(const entry of entries)entry.hidden=entry!==active;
    for(const link of features.querySelectorAll('nav a')){
      if(link.hash==='#'+active.id)link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    if(target)features.scrollIntoView();
  }
  window.addEventListener('hashchange',openFeature);
  openFeature();
  // An existing fragment may be selected again without firing hashchange.
  for(const link of features.querySelectorAll('nav a')){
    link.onclick=e=>{
      if(link.hash===location.hash){e.preventDefault();openFeature();}
    };
  }
  const siding=document.getElementById('siding'),bridge=features.querySelector('.bridge');
  const bays=features.querySelectorAll('[data-bay]');
  let reverse=false;
  function rotate(){
    const bay=Number(siding.value);
    const angle=(bay-6.5)*8.25+(reverse?180:0);
    bridge.style.transform='rotate('+angle+'deg)';
    features.querySelector('output').value=bay;
    bays.forEach(el=>el.classList.toggle('selected',Number(el.dataset.bay)===bay));
  }
  siding.oninput=rotate;
  bays.forEach(el=>el.onclick=()=>{siding.value=el.dataset.bay;rotate();});
  document.getElementById('reverse').onclick=()=>{reverse=!reverse;rotate();};
  siding.parentElement.hidden=false;
  rotate();
  for(const control of features.querySelectorAll('.view-choice')){
    const frame=control.parentElement;
    [...control.children].forEach((button,i)=>button.onclick=()=>{
      for(const option of control.children)option.setAttribute('aria-pressed',String(option===button));
      if(frame.querySelector('.fare-paper')){
        frame.querySelector('.fare-face').hidden=i===1;
        frame.querySelector('.fare-back').hidden=i===0;
      }else frame.classList.toggle('widened',i===1);
    });
    control.hidden=false;
  }
  const era=document.getElementById('era');
  const prev=document.getElementById('prevEra'), next=document.getElementById('nextEra');
  const steps=[...document.querySelectorAll('[data-caption]')];
  function pick(index,share) {
    if(index<0||index>=steps.length)return;
    era.selectedIndex=index;
    prev.disabled=!index;
    next.disabled=index===steps.length-1;
    for(const [i,el] of steps.entries())el.hidden=i!==index;
    for(const el of document.querySelectorAll('[data-step],[data-connect],[data-stop]')){
      const n=Number(el.dataset.step??el.dataset.connect??el.dataset.stop);
      el.classList.toggle('past',n<=index);
      el.classList.toggle('current',n===index&&el.hasAttribute('data-step'));
    }
    if(share)history.replaceState(null,'','#'+steps[index].id);
  }
  function restore(){
    const i=steps.findIndex(el=>'#'+el.id===location.hash);
    if(i<0)return;
    pick(i,false);
    document.querySelector('.map-exhibit').scrollIntoView({block:'center'});
  }
  document.getElementById('sendEra').onclick=()=>window.railShare(document.title,'/museum/#'+steps[era.selectedIndex].id);
  era.onchange=()=>pick(era.selectedIndex,true);
  prev.onclick=()=>pick(era.selectedIndex-1,true);
  next.onclick=()=>pick(era.selectedIndex+1,true);
  window.addEventListener('hashchange',restore);
  pick(0,false);restore();
  // A browser following a shared fragment after parsing can align just the
  // caption at the top, leaving the whole island above the mobile viewport.
  if(location.hash.startsWith('#map-')){
    window.addEventListener('load',()=>requestAnimationFrame(restore),{once:true});
  }
})();
