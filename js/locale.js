/* All editions have their own URLs. Preserve the current station, filters, or game section. */
(() => {
  const lang=document.documentElement.lang, prefix=['en','ja'].includes(lang)?'/'+lang:'';
  const path=url=>prefix+url;
  const labels=window.railLabels||{};
  const tr=text=>Object.hasOwn(labels,text)?labels[text]:text;
  window.railLocale={lang,path,tr};
  document.addEventListener('change',event=>{
    if(!event.target.matches?.('.rail-lang select'))return;
    const url=new URL(event.target.value,location.origin);
    url.search=location.search;
    url.searchParams.delete('lang');
    url.hash=location.hash;
    try{localStorage.setItem('cabLang',url.pathname.match(/^\/(en|ja)\//)?.[1]||'zh');}catch{}
    location.assign(url);
  });
  if(!prefix||!window.railLabels)return;

  // Map, music and service widgets create short labels after the initial page loads.
  // Only touch newly rendered text, never source data, form values, map tiles or shared URLs.
  const words=Object.keys(labels).filter(x=>x.length<100).sort((a,b)=>b.length-a.length);
  const phrases=new RegExp(words.map(x=>x.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|'),'gu');
  const han=/[\u3400-\u9fff]/;
  function message(raw){
    if(!raw||!han.test(raw))return raw;
    const key=raw.trim();
    if(Object.hasOwn(labels,key))return raw.replace(key,()=>labels[key]);
    const translated=key.replace(phrases,x=>lang==='en'?' '+tr(x)+' ':tr(x));
    // Keep unrecognised operator notices and proper names verbatim.
    if(lang==='en' && han.test(translated))return raw;
    return raw.replace(key,()=>lang==='en'?translated.trim().replace(/\s+/g,' ').replace(/，/g,', ').replace(/。/g,'.').replace(/：/g,' · '):translated);
  }
  window.railLocale.message=message;
  const attrs=['aria-label','title','placeholder','alt'];
  const exclude='script,style,canvas,template,.rail-lang,.advice,#alerts,[data-original],.maplibregl-canvas-container';
  function attribute(el,key){
    const text=el.getAttribute(key);
    if(!text||!han.test(text))return;
    const output=message(text);
    if(output!==text)el.setAttribute(key,output);
  }
  function localise(node){
    if(node.nodeType===3){
      if(han.test(node.data)) {
        const result=message(node.data);
        if(result!==node.data)node.data=result;
      }
      return;
    }
    if(node.nodeType!==1||node.matches(exclude))return;
    if(node.tagName==='A' && /^\/(?:$|(?:live|delays|trains|museum|status|metro)\/)/.test(node.getAttribute('href')))node.setAttribute('href',path(node.getAttribute('href')));
    if(node.hasAttributes())for(const key of attrs)if(node.hasAttribute(key))attribute(node,key);
    for(const child of node.childNodes)localise(child);
  }
  const updates=new MutationObserver(records=>{
    for(const r of records){
      if(r.type==='attributes'){attribute(r.target,r.attributeName);continue;}
      if(!r.addedNodes.length||r.target.matches(exclude))continue;
      for(const node of r.addedNodes)localise(node);
    }
  });
  const listen=el=>updates.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:attrs});
  // The driver draws continuously. Only the metro departure screen needs translated game labels.
  if(location.pathname.endsWith('/metro/drive/')){
    const card=document.querySelector('#ovCard');
    if(card){listen(card);localise(card);}
  }else{
    if(document.querySelector('#motion'))localise(document.querySelector('#motion'));
    if(document.querySelector('#setup'))localise(document.querySelector('main'));
    listen(document.body);
  }
})();
