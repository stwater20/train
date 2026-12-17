'use strict';
const motion=document.querySelector('#motion');
function pause(value){
  document.body.classList.toggle('paused',value);
  motion.textContent=value?'播放動畫':'暫停動畫';
}
pause(matchMedia('(prefers-reduced-motion: reduce)').matches);
motion.hidden=false;
motion.onclick=()=>pause(!document.body.classList.contains('paused'));
for(let i=0;i<110;i++){
  const star=document.createElement('b');
  star.style.cssText='left:'+100*Math.random()+'%;top:'+100*Math.random()+'%;width:'+(1+Math.random()*2)+'px;aspect-ratio:1;animation-delay:-'+6*Math.random()+'s';
  document.querySelector('.stars').append(star);
  const ripple=document.createElementNS('http://www.w3.org/2000/svg','path');
  ripple.setAttribute('d','M'+Math.floor(Math.random()*1200)+' '+Math.floor(318+60*Math.random())+'h'+Math.floor(2+Math.random()*22));
  ripple.style.animationDelay=-6*Math.random()+'s';
  document.querySelector('#ripples').append(ripple);
}
