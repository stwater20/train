'use strict';
(() => {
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
})();
