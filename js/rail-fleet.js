'use strict';
(() => {
  const pair=document.getElementById('pair');
  if (!pair) return;
  const selects=[...document.querySelectorAll('#compare select')];
  const names=[...selects[0].options].map(o=>o.value);
  const group=[...document.querySelectorAll('[data-group]')];
  const vehicles=[...document.querySelectorAll('.vehicle')];
  const input=document.getElementById('filter');
  function filter(){
    const active=group.find(b=>b.getAttribute('aria-pressed')==='true').dataset.group;
    const normalize=s=>s.trim().toLowerCase().replaceAll('臺','台').replace(/\s+/g,'');
    const q=normalize(input.value);
    let count=0;
    for(const card of vehicles){
      const text=card.dataset.key+card.querySelector('a').textContent+(card.dataset.key==='e1000'?'PP':'');
      card.hidden=(active!=='all'&&active!==card.dataset.system)||!normalize(text).includes(q);
      if(!card.hidden)count++;
    }
    document.getElementById('total').textContent=count?'共 '+count+' 款':'沒有相符的車，試著輸入「自強」或「700T」。';
  }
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
})();
