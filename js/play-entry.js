// Reuse the cards and one status request when a route change redraws the lobby.
(() => {
  const template=document.getElementById('playEntry');
  const links=template?template.content.querySelectorAll('.play-mode'):document.querySelectorAll('.play-entry');
  if (!links.length) return;
  if (template) {
    const card=document.getElementById('ovCard'), stamps=template.content.querySelector('.stamps-entry');
    const modes=Array.from(links,link=>gameTile(link,link.getAttribute('href').endsWith('/n-gauge/')?'n-gauge':'roam'));
    const album=gameTile(stamps,'stamps');
    const mount=()=>{
      const games=card.querySelector('main > .play-shelf > div');
      if (games && games!==modes[0].parentElement) {
        games.prepend(...modes);
        games.append(album);
      }
    };
    new MutationObserver(mount).observe(card,{childList:true});
    mount();
  }
  // /status reports both games together, not the population of either mode.
  const format={
    zh:(n,full)=>template?'全服 '+n+(full?' 人 · 已滿':' 人在線'):n+' 人在線'+(full?' · 已滿':''),
    en:(n,full)=>n+' online'+(template?' in total':'')+(full?' · Full':''),
    ja:(n,full)=>(template?'全体で ':'')+n+' 人接続中'+(full?'・満員':'')
  }[links[0].dataset.language];
  function show(text,joinable){
    for (const link of links) {
      link.querySelector('.play-presence').textContent=text;
      link.classList.toggle('can-join',joinable);
    }
  }
  const visible=new Set();
  let timer, request;
  async function refresh(){
    clearTimeout(timer);
    request?.abort();
    if (!visible.size || document.hidden) return;
    const controller=request=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),5000);
    try {
      const response=await fetch('https://rail-play.sectools.tw/status',{signal:controller.signal});
      if (!response.ok) throw Error();
      const {online,available,full}=await response.json();
      if (request!==controller) return;
      if (![online,available].every(n=>Number.isInteger(n)&&n>=0)) throw Error();
      show(online?format(online,full):'',online>0&&available>0&&!full);
    } catch {
      if (request!==controller) return;
      show('',false);
    } finally {
      clearTimeout(timeout);
      if (request===controller && visible.size && !document.hidden) timer=setTimeout(refresh,30000);
    }
  }
  const observer=new IntersectionObserver(entries=>{
    const wasVisible=visible.size>0;
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
    }
    if (wasVisible!==(visible.size>0)) refresh();
  });
  for (const link of links) observer.observe(link);
  document.addEventListener('visibilitychange',refresh);
})();
