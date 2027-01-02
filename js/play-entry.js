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
  const presence=link.querySelector('.play-presence');
  const format={
    zh:(n,full)=>n+' 人在線'+(full?' · 已滿':''),
    en:(n,full)=>n+' online'+(full?' · Full':''),
    ja:(n,full)=>n+' 人接続中'+(full?'・満員':'')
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
      if (request!==controller) return;
      if (![online,available].every(n=>Number.isInteger(n)&&n>=0)) throw Error();
      presence.textContent=online?format(online,full):'';
      link.classList.toggle('can-join',online>0&&available>0&&!full);
    } catch {
      if (request!==controller) return;
      presence.textContent='';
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
