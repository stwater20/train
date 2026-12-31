// Keep one link and one poller, including when a route change redraws the lobby.
(() => {
  const template=document.getElementById('playEntry');
  const link=(template?.content||document).querySelector('.play-entry');
  if (!link) return;
  if (template) {
    const card=document.getElementById('ovCard'), row=link.parentElement;
    const mount=()=>{
      const games=card.querySelector('main > .play-shelf');
      if (games && games.nextElementSibling!==row) games.after(row);
    };
    new MutationObserver(mount).observe(card,{childList:true});
    mount();
  }
  const label=link.querySelector('small'), fallback=label.textContent;
  const format={
    zh:(n,c,full)=>n+' 人在線 · '+(full?'目前已滿':c?c+' 班可上車':'開第一班車'),
    en:(n,c,full)=>n+' online · '+(full?'Full':c?c+' to join':'Start a train')+' · 中文',
    ja:(n,c,full)=>n+' 人接続中 · '+(full?'満員':c?c+' 本に乗車可':'出発しよう')+' · 中文'
  }[link.dataset.language];
  let visible=false, timer, request;
  async function refresh(){
    clearTimeout(timer);
    request?.abort();
    if (!visible || document.hidden) return;
    const controller=request=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),5000);
    try {
      const response=await fetch('https://rail-play.sectools.tw/status',{signal:controller.signal});
      if (!response.ok) throw Error();
      const {online,available,full}=await response.json();
      if (![online,available].every(n=>Number.isInteger(n)&&n>=0)) throw Error();
      label.textContent=format(online,available,full);
      link.classList.toggle('can-join',available>0&&!full);
    } catch {
      if (request!==controller) return;
      label.textContent=fallback;
      link.classList.remove('can-join');
    } finally {
      clearTimeout(timeout);
      if (request===controller && visible && !document.hidden) timer=setTimeout(refresh,30000);
    }
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    refresh();
  }).observe(link);
  document.addEventListener('visibilitychange',refresh);
})();
