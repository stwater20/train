// The opening uses the game's live railway geometry. No socket or control
// of someone else's train is needed to watch the short trip.
const $=id=>document.getElementById(id),hero=$('ngOpening'),speaker=$('ngAudio');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let view,game,film=0,frame=0,visible=true,origin,scene,previous,train,advance;
let music,wheels,sound=false,expo,visiting=false;
function audio(on){
  sound=on;
  if(on&&!music){
    music=new Audio('/live/play/audio/valley.mp3');music.volume=.44;
    wheels=new Audio('/live/play/audio/wheels.mp3');wheels.volume=.18;
    music.loop=wheels.loop=true;
  }
  for(const player of [music,wheels])if(player){
    if(on&&visible&&!game&&!document.hidden)player.play().catch(()=>{if(sound)audio(false);});
    else player.pause();
  }
  speaker.setAttribute('aria-pressed',String(on));
  speaker.querySelector('span').textContent=on?speaker.dataset.on:speaker.dataset.off;
}
speaker.onclick=()=>audio(!sound);
function stop(){
  film++;cancelAnimationFrame(frame);
  if(!view)return;
  const canvas=$('ngFilm');canvas.classList.remove('ready');
  view.dispose();view=null;
  canvas.replaceWith(canvas.cloneNode(false));
}
function roll(now){
  if(!view||!visible||game||document.hidden)return;
  if(!origin)origin=now;
  const elapsed=(now-origin)/1000;
  if(previous!==undefined&&now-previous<32){frame=requestAnimationFrame(roll);return;}
  previous=now;
  const wide=innerWidth>innerHeight,shot=elapsed<5.8?0:elapsed<10.6?1:2;
  if(scene!==shot){
    scene=shot;
    view.camera(shot===1?'side':'orbit');
    view.light(shot===1?2:1);
  }
  const t=elapsed;
  view.frame({
    angle:shot===0?.73-t*.047:shot===1?.34+(t-6)*.075:.18+(t-10.6)*.03,
    elevation:shot===0?.67-.033*t:shot===1?.245:.44+.11*Math.sin(t*.19),
    zoom:shot===0?.9+t*.034:shot===1?.91:1+.08*Math.cos(t*.31),
    lift:wide?.012:-.115,offset:wide?.193:0
  });
  if(now-train.time>460){
    advance(train,now);view.update(train);
  }
  frame=requestAnimationFrame(roll);
}
function sync(){
  if(view){
    const idle=!visible||!!game||document.hidden;
    view.suspend(idle);cancelAnimationFrame(frame);
    if(!idle){train.time=performance.now();view.update(train);frame=requestAnimationFrame(roll);}
  }
  audio(sound);
}
async function play(replay=false){
  if(game||visiting||reduced.matches&&!replay)return;
  const id=++film;
  try{
    const [{createModelView},{createLayout,editLayout,advanceLayout}]=await Promise.all([
      import('/live/play/model-view.mjs?v=2027010407'),import('/live/play/layout.mjs?v=2027010404')
    ]);
    if(id!==film||game)return;
    const canvas=$('ngFilm');
    view??=createModelView(canvas,{asset:s=>s,choose(){},action(){},readout(){},failed(failed){canvas.classList.toggle('ready',!failed);},sound(){}});
    train=createLayout(performance.now());train.driver='demo';
    for(const [action,options] of [
      ['double',{}],['structure',{index:78,kind:'bridge'}],['structure',{index:37,kind:'tunnel'}],
      ['decor',{index:55,kind:'home',expected:null}],['decor',{index:54,kind:'trees',expected:null}],
      ['decor',{index:40,kind:'station',expected:null}],['auto',{index:66}]
    ])editLayout(train,'demo',{action,...options});
    train.index=76;train.progress=.8;train.speed=.78;train.target=32;train.level=1;
    advance=advanceLayout;scene=origin=previous=undefined;
    view.camera('orbit');view.update(train);sync();
    requestAnimationFrame(()=>{if(view&&id===film)canvas.classList.add('ready');});
  }catch(error){if(id!==film||game||document.hidden||reduced.matches&&!replay)return;stop();console.warn('N gauge opening unavailable',error);}
}
$('ngReplay').onclick=()=>{if(music)music.currentTime=0;play(true);};
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(hero);
document.addEventListener('visibilitychange',sync);
reduced.addEventListener('change',()=>{if(reduced.matches)stop();else play();});
function enter(hash,activity='',push=false){
  if(game)return;
  stop();audio(false);
  if(push)history.pushState({table:true},'',activity?'#'+activity:hash);
  game=document.createElement('iframe');
  game.id='ngGame';game.title=document.querySelector('h1').textContent;
  game.allow='fullscreen; clipboard-write; web-share';
  game.src='/live/play/?n-gauge=1'+(activity?'&activity='+encodeURIComponent(activity):'')+hash;
  document.documentElement.classList.add('playing');
  document.body.append(game);game.focus();
}
function exit(){
  if(!game)return;
  game.remove();game=null;
  document.documentElement.classList.remove('playing');
  // Let the mobile browser release the iframe context before recreating the film.
  const id=film;setTimeout(()=>{if(id===film&&!game&&!document.hidden)play();},250);
}
// A visitor needs only the published layout. Don't open the public lobby or
// a driving connection until the visitor explicitly asks to build a copy.
async function visit(code){
  if(game)exit();
  visiting=true;stop();audio(false);
  const id=film;
  try{
    if(!expo){
      const {createExpo}=await import('/live/play/model-expo.mjs?v=2027010407');
      if(id!==film||!visiting)return;
      const host=document.createElement('div');
      document.body.append(host);
      host.addEventListener('modelreturn',()=>{
        if(!visiting)return;
        visiting=false;
        history.replaceState(null,'',location.pathname+location.search);
        setTimeout(()=>{if(!game&&!visiting)play();},250);
      });
      expo=createExpo(host,{copy:data=>enter('#model='+data,'',true)});
    }
    expo.open(code);
  }catch(err){
    visiting=false;console.warn('Exhibition unavailable',err);play();
  }
}
function route(){
  const h=location.hash;
  // A temporary interstitial fragment isn't a request to leave the table.
  if(h==='#google_vignette')return;
  if(h==='#expo'||h.startsWith('#exhibit=')){
    visit(h==='#expo'?undefined:h.slice(9));return;
  }
  if(visiting){visiting=false;expo?.close();if(!game)play();}
  if(/^#model(?:-room=[a-f0-9]{32}|=N[1-4][\w-]{1,1500})?$/.test(h))enter(h);
  else if(/^#(cab|precision|yard|collection|dcc)$/.test(h))enter('#model',h.slice(1));
  else exit();
}
window.addEventListener('message',e=>{
  if(!game||e.origin!==location.origin||e.source!==game.contentWindow)return;
  if(e.data?.type==='rail-model-exit'){
    if(history.state?.table)history.back();
    else{history.replaceState(null,'',location.pathname+location.search);exit();}
  }else if(e.data?.type==='rail-model-open'&&/^#model(?:-room=[a-f0-9]{32})?$/.test(e.data.hash)){
    history.replaceState(history.state,'',e.data.hash);
  }
});
window.addEventListener('pagehide',()=>{film++;cancelAnimationFrame(frame);music?.pause();wheels?.pause();});
window.addEventListener('pageshow',e=>{if(e.persisted){if(!game&&!view)play();sync();}});
window.addEventListener('popstate',route);
window.addEventListener('hashchange',route);
for(const b of document.querySelectorAll('[data-ng]')){
  b.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(b.dataset.ng==='expo'){history.pushState(null,'','#expo');visit();}
    else enter('#model',b.dataset.ng==='model'?'':b.dataset.ng,true);
  };
}
document.querySelector('.ngMore').onclick=()=>{
  $('guide').scrollIntoView({block:'start'});
};

// The same top/bottom anchors used by the live map can slide in after the
// first frame. Fit the game to the available viewport, including the handle.
function fitScreen(){
  const root=document.documentElement;
  let top=0,bottom=0;
  for(const anchor of document.querySelectorAll('ins[data-anchor-status]')){
    const r=anchor.getBoundingClientRect();
    if(!r.width||!r.height||r.height>innerHeight*.8)continue;
    if(r.top+r.height/2>innerHeight/2){
      if(r.top<=innerHeight+4)bottom=Math.max(bottom,innerHeight-r.top+26);
    }else if(r.bottom>=-4)top=Math.max(top,r.bottom+26);
  }
  const padding=parseFloat(getComputedStyle(document.body).paddingTop)||0;
  for(const [key,value] of [['top',top],['bottom',bottom],['offset',Math.max(0,top-padding)]]){
    const size=Math.ceil(value)+'px';
    if(root.style.getPropertyValue('--ng-'+key)!==size)root.style.setProperty('--ng-'+key,size);
  }
}
{
  const watched=new WeakSet();
  let frameId,settled;
  function resize(){
    cancelAnimationFrame(frameId);
    frameId=requestAnimationFrame(fitScreen);
    clearTimeout(settled);
    settled=setTimeout(fitScreen,800);
  }
  const anchors=new MutationObserver(resize);
  function observe(){
    for(const el of document.querySelectorAll('ins.adsbygoogle,ins[data-anchor-status]')){
      if(watched.has(el))continue;
      watched.add(el);
      anchors.observe(el,{attributes:true,attributeFilter:['style','data-anchor-status','class']});
      el.addEventListener('transitionend',resize);
    }
    resize();
  }
  const insertions=new MutationObserver(observe);
  for(const el of [document.documentElement,document.body])insertions.observe(el,{childList:true});
  anchors.observe(document.body,{attributes:true,attributeFilter:['style']});
  window.addEventListener('resize',resize);
  window.addEventListener('pageshow',resize);
  observe();
}
route();if(!game)play();
