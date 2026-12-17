'use strict';

const motion=document.querySelector('#motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function setPaused(paused){
  document.body.classList.toggle('paused',paused);
  document.body.classList.toggle('playing',!paused);
  motion.textContent=paused?'播放動畫':'暫停動畫';
}
setPaused(reduced.matches);
motion.hidden=false;
motion.onclick=()=>setPaused(!document.body.classList.contains('paused'));
reduced.addEventListener('change',e=>setPaused(e.matches));

const readLetter=document.querySelector('button.open');
readLetter.hidden=false;
readLetter.onclick=()=>{
  const port=document.getElementById('port');
  port.focus({preventScroll:true});
  port.scrollIntoView({block:'start'});
};

const progress=document.querySelector('.progress');
function updateProgress(){
  const length=document.documentElement.scrollHeight-innerHeight;
  progress.style.setProperty('--read',Math.max(0,Math.min(1,scrollY/(length||1))));
}
addEventListener('scroll',updateProgress,{passive:true});
addEventListener('resize',updateProgress);
updateProgress();

const stamp=document.querySelector('#stamp');
function showStamp(stamped){
  stamp.setAttribute('aria-pressed',String(stamped));
  stamp.setAttribute('aria-label',stamped?'已蓋章，點一下重新取票':'蓋紀念章');
}
showStamp(false);
stamp.hidden=false;
stamp.onclick=()=>showStamp(stamp.getAttribute('aria-pressed')!=='true');

// Keep the skyline and the lights in the same places on every visit.
let seed=173;
function random(max){
  seed=seed*16807%2147483647;
  return seed/2147483647*max;
}
function dots(selector,count,area,duration){
  const sky=document.querySelector(selector);
  for(let i=0;i<count;i++){
    const dot=document.createElement('i');
    const size=1+random(selector==='.stars'?1.6:3);
    Object.assign(dot.style,{
      width:size+'px',height:size+'px',left:random(area)+'%',
      animationDuration:duration+random(duration)+'s',animationDelay:-random(duration*2)+'s'
    });
    if(selector==='.stars'){
      dot.style.top=random(94)+'%';
      if(parseFloat(dot.style.left)>20 && parseFloat(dot.style.left)<80)dot.style.filter='opacity(.2)';
    }
    sky.append(dot);
  }
}
dots('.motes',32,54,11);
dots('.stars',94,100,3);

function svg(parent,tag,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  parent.append(node);
  return node;
}
function skyline(selector,ground,scale,color){
  const group=document.querySelector(selector);
  for(let x=0;x<1440;){
    const width=Math.round((22+random(42))*scale);
    const height=Math.round((24+random(96))*scale);
    const y=ground-height;
    svg(group,'rect',{x,y,width,height,fill:color});
    for(let row=y+6;row<ground-5;row+=11){
      for(let col=x+4;col<x+width-6;col+=10){
        if(random(1)<.4)svg(group,'rect',{x:col,y:row,width:5,height:3,fill:random(1)<.76?'#ffd790':'#b7e2ff',opacity:.3+random(.65)});
      }
    }
    x+=width+Math.round(random(4));
  }
}
skyline('#portLights',281,.39,'#243950');
skyline('#town',305,1.1,'#122a44');

const sea=document.querySelector('#ripples');
for(let layer=0;layer<5;layer++){
  const waves=svg(sea,'g',{style:'animation-delay:-'+layer*.7+'s'});
  for(let i=0;i<39;i++){
    const depth=random(1);
    const gold=i<11;
    const x=gold?850+(random(1)-.5)*(60+depth*110):random(1440);
    svg(waves,'path',{d:'M'+x+' '+(284+depth*109)+'h'+(3+random(36)),stroke:gold?'#ffdda0':'#92c8de',
      'stroke-width':1+depth*2,opacity:(1-depth)*.78});
  }
}

// Hold each illustration at its opening composition until it enters the viewport.
if('IntersectionObserver' in window){
  const scenes=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target.classList.toggle('offscreen',!entry.isIntersecting);
  });
  document.querySelectorAll('figure,.motes,.stars').forEach(scene=>scenes.observe(scene));
}
