'use strict';
// Native ranges give the divider arrow keys, Home/End and touch scrubbing.
// Without scripting the page still shows every pair, one above the other.
for(const album of document.querySelectorAll('.album')){
  const menu=album.querySelector('select');
  const figures=[...album.querySelectorAll('figure')];
  for(const figure of figures){
    const range=figure.querySelector('input');
    const buttons=figure.querySelectorAll('[data-pos]');
    const render=()=>{
      figure.style.setProperty('--split',range.value+'%');
      for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.pos===range.value);
      range.setAttribute('aria-valuetext',buttons[0].textContent+' '+range.value+'% · '+buttons[2].textContent+' '+(100-range.value)+'%');
    };
    for(const b of buttons)b.addEventListener('click',()=>{range.value=b.dataset.pos;render();});
    range.addEventListener('input',render);
    render();
  }
  function choose(index){
    const i=(index+figures.length)%figures.length;
    menu.selectedIndex=i;
    for(const f of figures)f.hidden=f!==figures[i];
    for(const image of figures[i].querySelectorAll('img'))image.loading='eager';
  }
  menu.addEventListener('change',()=>choose(menu.selectedIndex));
  for(const arrow of album.querySelectorAll('[data-step]')){
    arrow.addEventListener('click',()=>choose(menu.selectedIndex+Number(arrow.dataset.step)));
  }
  album.classList.add('ready');
  choose(menu.selectedIndex);
}
