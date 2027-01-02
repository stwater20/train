(() => {
  'use strict';
  const filters=document.querySelector('.filters');
  if (filters) {
    const buttons=Array.from(filters.querySelectorAll('[data-mode]'));
    const list=document.querySelectorAll('.collection article');
    const select=mode=>{
      for(const card of list)card.hidden=mode!=='all' && card.dataset.category!==mode;
      for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
    };
    for(const btn of buttons)btn.onclick=()=>select(btn.dataset.mode);
    filters.hidden=false;
  }

  const share=document.querySelector('[data-share]');
  if(!share)return;
  const dialog=document.querySelector('dialog'), input=dialog.querySelector('input'), note=document.querySelector('.notice');
  let clear;
  dialog.querySelector('button').onclick=()=>dialog.close();
  input.onclick=()=>input.select();
  share.hidden=false;
  share.onclick=async()=>{
    const url=input.value;
    if (navigator.share) {
      try { await navigator.share({title:document.title,url}); return; }
      catch(error){ if(error.name==='AbortError')return; }
    }
    try{
      await navigator.clipboard.writeText(url);
      note.textContent=({en:'Link copied',ja:'リンクをコピーしました'})[document.documentElement.lang]||'已複製遊戲首頁連結';
      clearTimeout(clear);
      clear=setTimeout(()=>{note.textContent='';},2400);
    }catch{
      if(dialog.showModal){dialog.showModal(); input.select();}
      else window.prompt(document.title,url);
    }
  };
})();
