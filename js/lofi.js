import {skyLight} from './lofi-sky.js?v=2026123006';
import {weather} from './lofi-weather.js?v=2026123005';
import {player} from './lofi-player.js?v=2026123005';

const $=id=>document.getElementById(id);
const lang=document.documentElement.dataset.lang;
const t=(zh,en,ja)=>({zh,en,ja})[lang];
const station=$('city'),read=weather($('temp'),lang);
let date,time;
function clock(){
  const now=new Date();
  $('time').textContent=time.format(now);
  $('time').dateTime=now.toISOString();
  $('date').textContent=date.format(now);
}
function select(){
  const city=station.value, timeZone=['tokyo','kamakura'].includes(city)?'Asia/Tokyo':'Asia/Taipei';
  time=new Intl.DateTimeFormat('en-GB',{timeZone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
  date=new Intl.DateTimeFormat(document.documentElement.lang,{timeZone,month:'long',day:'numeric',weekday:'long'});
  $('station').textContent=station.selectedOptions[0].textContent;
  clock();read(city);
  try{localStorage.setItem('loungeStation',city)}catch{}
}
try{
  const saved=localStorage.getItem('loungeStation');
  if([...station.options].some(o=>o.value===saved))station.value=saved;
}catch{}
station.addEventListener('change',select);
select();
// The clock hides a ticket. It never navigates or changes the music on its own.
const ticket=$('nightTicket');
function ticketOpen(show){
  ticket.hidden=!show;
  $('watch').setAttribute('aria-expanded',String(show));
}
$('watch').onclick=()=>ticketOpen(ticket.hidden);
document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('#nightTicket,#watch'))ticketOpen(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!ticket.hidden){ticketOpen(false);$('watch').focus()}
});
let minute;
function update(){
  clearTimeout(minute);
  if(document.hidden)return;
  clock();minute=setTimeout(update,60100-Date.now()%60000);
}
update();
player(lang);

// The viewer travels alongside the leading car. Bridge spans, near trees
// and distant reflections each move on a separate plane.
const tide=$('tide').getContext('2d'),near=$('near').getContext('2d');
const coach=$('coach'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
const root=document.documentElement, theme=$('theme');
let scene,request=0,stage,sky;
const canvas=$('rail3d'),camera=$('camera');

function fallback(){
  stage?.dispose();stage=null;
  camera.parentElement.hidden=true;
  root.dataset.render='flat';
  $('backdrop').removeAttribute('style');
  size();
}
async function upgrade(){
  try{
    const [{cinema}]=await Promise.all([import('./lofi-cinema.js?v=2027010121'),import('../track/vendor/three.r149.min.js')]);
    stage=cinema(window.THREE,canvas);
    if(scene)buildStage();
  }catch(error){console.warn('Railway scene unavailable',error.message);fallback()}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
canvas.addEventListener('webglcontextrestored',upgrade);
camera.addEventListener('change',()=>{
  $('angleName').textContent=camera.selectedOptions[0].textContent;

  if(scene)draw();
});
function buildStage(){
  if(stage)try{
    stage.change(scene,coach.firstChild);
    root.dataset.render='rail';camera.parentElement.hidden=false;
  }catch(error){console.warn('Railway scene unavailable',error.message);fallback()}
  size();
}
let W,H,scale,deck,length,span,speed,height,far,bank,elapsed=0,raf=0,last=0,paused=reduce.matches;
function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);return c;
}
function bridge(g,w,h){
  const fill=(c,x,y,a,b)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
  const girder=Math.round(w*.125),post=Math.round(w*.115);
  if(scene==='valley'){
    // Ballast and a grass-covered embankment, in place of the steel bridge.
    fill('#497135',0,0,w,h);
    fill('#a68b6b',0,0,w,girder);
    fill('#5f574f',0,0,w,5);
    for(let i=0;i<w;i+=8)fill('#392d2b',i,2,5,4);
    for(let i=0;i<w*4;i++)fill(['#776964','#ccae80','#655f53'][i%3],i*13.9%w,6+i*9.3%(girder-5),3,2);
    for(let i=0;i<w;i++){
      const y=girder*(.8+.11*Math.cos(i*19/w)+.08*Math.sin(i*3));
      fill('#6b9334',i,y,3,h);
      fill('#baca43',i,y,3,3);
      fill('#355b20',i,y+5+(i*19%13),2,h);
    }
    fill('#f5deb9',0,0,w,1);
    return;
  }
  fill('#222037',0,0,w,4);
  fill('#eda97f',0,0,w,1);
  for(let x=0;x<w;x+=9)fill('#41344a',x,3,5,3);
  fill('#100f25',0,6,w,girder);
  for(let x=0;x<w;x+=7)fill('#212242',x,8,5,girder-6);
  for(let i=0;i<8;i++){
    const x=Math.round(i*w/8);
    fill('#39324a',x,6,3,girder);
    fill('#735065',x,7,1,girder-1);
    fill('#bc806e',x,9,1,1);
    fill('#12152c',x+3,8,2,girder-3);
  }
  fill('#7f5360',0,5,w,2);fill('#4f4057',0,4,w,1);
  fill('#362b43',0,girder+5,w,2);
  const a=w/2-post/2;
  fill('#11152a',a-6,girder+7,post+12,9);
  fill('#382e45',a-5,girder+9,post+10,3);
  fill('#141a32',a,girder+16,post,h);
  fill('#473147',a+post-3,girder+17,3,h);
  fill('#362b41',a-3,girder+16,post+6,2);
  // A small inspection balcony and red safety reflectors on each span.
  for(let x=a-8;x<a+post+8;x+=8)fill('#16162c',x,-0,2,6);
  fill('#ef845b',a+post*.5-1,8,3,2);
  if(scene==='snow'){
    fill('#c1daff',0,0,w,3);
    fill('#7088c5',0,3,w,2);
    fill('#adc7f2',a-5,girder+7,post+10,2);
  }
}

function foliage(g,w,h){
  const palette=scene==='snow'?['#cde5ff','#9bb9ed','#6586c9','#354788','#aac8ff']:
    scene==='valley'?['#cad851','#82af34','#447b34','#214826','#fbd449']:
    ['#33435a','#172a43','#0c1b32','#09172d','#544054'];
  let seed=815;
  const rand=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296);
  for(let i=0;i<56;i++){
    const x=rand()*w,y=h*(.39+.26*Math.sin(12*x/w)+rand()*.25);
    const r=h*(.08+rand()*.19);
    for(let j=0;j<37;j++){
      const dx=(rand()-.5)*r*2,dy=rand()*r-.44*r;
      g.fillStyle=palette[j<5?0:j<16?1:2];
      g.fillRect(Math.round(x+dx),Math.round(y+dy+dx*dx/r*.4),Math.ceil(rand()*5)+2,h);
    }
  }
  for(let i=0;i<90;i++){
    const x=rand()*w, y=rand()*h*.57;
    g.fillStyle=palette[3];g.fillRect(x,h-y,6,h);
    if(i%4===0){
      g.fillStyle=palette[4];g.fillRect(x,h-y,2,2);
    }
  }
}

function size(){
  if(!scene)return;
  const w=innerWidth,h=innerHeight;
  scale=Math.min(1.1,1440/w,960/h);
  W=Math.round(w*scale);H=Math.round(h*scale);
  for(const g of [near,tide]){
    g.canvas.width=W;g.canvas.height=H;g.imageSmoothingEnabled=false;
  }
  deck=Math.round(H*(h<510?.71:.805));
  length=Math.round(Math.min(W*1.43,Math.max(H*.90,Math.min(H*1.08,W*.62))));
  height=length/3;
  span=Math.max(100,Math.round(length*.36));
  speed=length*.137;
  if(stage){sky=skyLight(tide.canvas,scene);stage.resize(w,h);draw();return}
  far=texture(span,H-deck,bridge);
  bank=texture(Math.max(W,560),Math.ceil(H*.127),foliage);
  coach.style.width=(length/scale)+'px';
  draw();
}
// Small flocks bank above the paddies. The seeds are deterministic, so
// pausing also freezes feathers and snowflakes in their current positions.
function summer(){
  const x=(elapsed*W*.024+W*.55)%(W+130)-65;
  tide.lineWidth=1.7;tide.strokeStyle='#f8fff5';
  for(let i=0;i<5;i++){
    const xx=x-i*14, yy=H*(.38+Math.sin(i+elapsed*.4)*.029);
    const tip=4*Math.sin(elapsed*4.2+i);
    tide.beginPath();tide.moveTo(xx-7,yy-tip);tide.quadraticCurveTo(xx-3,yy-3,xx,yy);
    tide.quadraticCurveTo(xx+3,yy-3,xx+7,yy-tip);tide.stroke();
  }
  near.fillStyle='#fff7a8';
  for(let i=0;i<36;i++){
    const x=W-((elapsed*speed*.55+i*72.7)%W);
    near.globalAlpha=.37+.27*Math.sin(elapsed+i);
    near.fillRect(x,H*(.76+.14*Math.sin(i*8.7)) + Math.sin(i+elapsed*.7)*11,2,2);
  }
  near.globalAlpha=1;
}
function flurry(g,front){
  const count=Math.ceil(W*H/(front?11400:5500));
  g.fillStyle='#f3f8ff';
  for(let i=0;i<count;i++){
    const k=(i*47%97)/97,rate=(front?39:14)*(1+k);
    const x=W-(i*119.6+elapsed*rate*.81)%W+Math.sin(1.7*i+elapsed)*5;
    const y=(i*73.4+elapsed*rate)%H;
    const r=front?1+2*k:1.25;
    g.globalAlpha=front?.72:.38;
    g.fillRect(x,y,r,r);
  }
  g.globalAlpha=1;
}
function landscape(t,yaw){
  const img=$('backdrop');
  const zoom=Math.max(W/img.naturalWidth,H/img.naturalHeight)*1.075;
  const w=img.naturalWidth*zoom,h=img.naturalHeight*zoom;
  const x=(W-w)*((scene==='valley'?.46:W<H?.92:.7)+.035*Math.sin(t*.12)+.0006*yaw);
  const y=(H-h)*(.51+.08*Math.sin(t*.112));
  if(stage){
    img.style.width=w/scale+'px';img.style.height=h/scale+'px';
    img.style.transform='translate3d('+x/scale+'px,'+y/scale+'px,0)';
    sky(t,{x,y,w,h});
  }
}

function draw(){
  if(stage){
    try{
      const yaw=stage.draw(elapsed,camera.value);
      landscape(elapsed,yaw);
      near.clearRect(0,0,W,H);
      if(scene==='snow'){flurry(near,false);flurry(near,true)}
      if(scene==='valley'){
        near.fillStyle='#fff5ad';
        for(let i=0;i<48;i++){
          near.globalAlpha=.4+.29*Math.sin(elapsed+i);
          near.fillRect(W-((elapsed*speed*.55+i*72.7)%W),H*(.75+.17*Math.sin(i*8.7))+Math.sin(i+elapsed*.7)*11,2,2);
        }
        near.globalAlpha=1;
      }
    }catch(error){console.warn('Railway scene unavailable',error.message);fallback()}
    return;
  }
  const x=W*(.80+.044*Math.sin(elapsed*.142)) - length*.989;
  const y=deck-height*(scene==='valley'?553:558)/724+Math.sin(elapsed*6)*Math.min(.5,scale*.6);
  coach.style.transform='translate3d('+(x/scale)+'px,'+(y/scale)+'px,0)';
  tide.clearRect(0,0,W,H);
  near.clearRect(0,0,W,H);
  if(scene==='valley')summer();
  else reflections(x);
  for(let i=-((elapsed*speed)%span);i<W;i+=span)tide.drawImage(far,Math.floor(i),deck);
  trackside();
  if(scene==='snow'){
    flurry(tide,false);
    flurry(near,true);
  }
}
function reflections(x){
  // The waves extend from the horizon to the near edge of the pier.
  for(let i=0;i<122;i++){
    const r=((i*811)%127)/127;
    const xx=(i*483.17+elapsed*(1+r*4))%W;
    const yy=H*(.607+r*r*.39)+Math.sin(i+elapsed)*.8;
    tide.fillStyle=i%5===0?'#ffd191':'#a7d2f4';
    tide.globalAlpha=.14+.12*Math.sin(i*4.2+elapsed*1.21);
    tide.fillRect(Math.floor(xx),Math.floor(yy),Math.round(1+(i%12)*r),1);
  }
  for(let i=1;i<35;i++){
    tide.globalAlpha=.24+.20*Math.sin(elapsed*.65+i*2.7);
    tide.fillStyle='#fffbe2';tide.fillRect(i*401%W,Math.round(H*(i*73%31)*.009),i%2+1,1);
  }
  // Short streaks of reflected carriage lights beneath the track.
  for(let i=0;i<72;i++){
    const s=Math.sin(elapsed+i*3);
    tide.globalAlpha=.13+.09*s;
    tide.fillStyle='#ffac53';
    tide.fillRect(x+(i*13%72)*length/72+4*s,deck+H*(.05+.13*(i*41%43)/43),4+length*.016,1.5);
  }
  tide.globalAlpha=1;
}
function trackside(){
  const postGap=span*4.9;
  for(let x=postGap*.13-(elapsed*speed*1.08)%postGap;x<W;x+=postGap){
    if(x<0)continue;
    const top=deck-length*.094;
    near.fillStyle=scene==='valley'?'#756346':'#0b1428';near.fillRect(Math.round(x),top,3,length*.113);
    near.fillRect(x-5,top-6,14,18);
    near.fillStyle='#938298';near.fillRect(x-4,top-5,12,16);
    near.fillStyle='#372d44';near.fillRect(x-3,top-4,10,14);
    near.fillStyle='#f4c085';near.fillRect(x-1,top-2,6,2);near.fillRect(x-1,top+3,6,2);
  }
  for(let x=-(elapsed*speed*1.72%bank.width);x<W;x+=bank.width)near.drawImage(bank,Math.floor(x),H-bank.height);
}
function animate(now){
  window.railFX?.sample(now,'lofi');
  const fps=[20,25,30][window.railFX?.level??1];
  if(!last||now-last>1000/fps-1){
    if(last)elapsed+=Math.min(.12,(now-last)/1000);
    last=now;draw();
  }
  raf=requestAnimationFrame(animate);
}
function motion(){
  cancelAnimationFrame(raf);last=0;
  const label=paused?t('播放動畫','Play animation','アニメーションを再生'):t('暫停動畫','Pause animation','アニメーションを一時停止');
  const b=$('motion');b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(paused));
  if(scene&&!paused&&!document.hidden)raf=requestAnimationFrame(animate);
}
$('motion').onclick=()=>{paused=!paused;motion()};
reduce.addEventListener('change',e=>{paused=e.matches;motion()});
addEventListener('resize',size);
async function loadArt(name){
  const img=new Image();
  img.alt='';img.fetchPriority='high';
  img.src='/art/lofi/'+name+'.webp';
  await img.decode();
  return img;
}
let notice;
async function changeScene(next,link){
  const id=++request,msg=$('sceneryMsg');
  clearTimeout(notice);msg.textContent='';
  theme.value=next;
  $('viewName').textContent=theme.selectedOptions[0].textContent;
  notice=setTimeout(()=>{msg.textContent=t('正在載入風景…','Loading scenery…','風景を読み込み中…')},450);
  try{
    const [land,train]=await Promise.all([loadArt(next),loadArt(next==='valley'?'green':'train')]);
    if(id!==request)return;
    clearTimeout(notice);msg.textContent='';
    land.id='backdrop';
    $('backdrop').replaceWith(land);coach.replaceChildren(train);
    scene=next;root.dataset.scene=next;buildStage();motion();
  }catch{
    if(id!==request)return;
    clearTimeout(notice);
    if(!scene&&next!=='bay')return changeScene('bay',true);
    if(scene){
      theme.value=scene;$('viewName').textContent=theme.selectedOptions[0].textContent;
    }
    msg.textContent=t('風景未能載入，請點此重試','Could not load scenery. Tap to retry.','風景を読み込めません。再試行');
    const retry=document.createElement('button');
    retry.textContent=msg.textContent;retry.onclick=()=>changeScene(next,true);
    msg.replaceChildren(retry);
    return;
  }
  try{localStorage.setItem('loungeScene',next)}catch{}
  if(link){
    const url=new URL(location.href);
    url.searchParams.set('scene',next);
    history.replaceState(history.state,'',url);
  }
}
theme.addEventListener('change',()=>changeScene(theme.value,true));
const scenes=[...theme.options].map(o=>o.value);
const requested=new URL(location.href).searchParams.get('scene');
let saved;
try{saved=localStorage.getItem('loungeScene')}catch{}
changeScene([requested,saved,'bay'].find(s=>scenes.includes(s)),false);
upgrade();

let sleep,keyboard=false;
addEventListener('pointerdown',()=>{keyboard=false});
addEventListener('keydown',e=>{if(e.key==='Tab')keyboard=true});
function reveal(){
  document.body.classList.remove('idle');clearTimeout(sleep);
  sleep=setTimeout(()=>{
    if(!$('ytBox').hidden||document.activeElement?.matches(':focus-visible')&&keyboard)return;
    document.body.classList.add('idle');
  },5500);
}
for(const name of ['keydown','pointerdown','pointermove','change','focusin','focusout'])addEventListener(name,reveal,{passive:true});
reveal();

function full(){
  const on=!!(document.fullscreenElement||document.webkitFullscreenElement||root.classList.contains('focus'));
  $('screen').setAttribute('aria-pressed',String(on));
  $('screen').title=on?t('離開全螢幕','Exit full screen','全画面を終了'):t('全螢幕','Full screen','全画面');
  $('screen').setAttribute('aria-label',$('screen').title);
  reveal();
}
$('screen').onclick=async()=>{
  try{
    if(root.classList.contains('focus'))root.classList.remove('focus');
    else if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.webkitFullscreenElement)document.webkitExitFullscreen();
    else if(root.requestFullscreen)await root.requestFullscreen();
    else if(root.webkitRequestFullscreen)root.webkitRequestFullscreen();
    else root.classList.add('focus');
  }catch{root.classList.add('focus')}
  full();
  if(root.classList.contains('focus'))document.body.classList.add('idle');
};
document.addEventListener('fullscreenchange',full);
document.addEventListener('webkitfullscreenchange',full);
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&root.classList.contains('focus')){root.classList.remove('focus');full()}
});
let keep=false,lock;
async function wake(){
  $('awake').setAttribute('aria-pressed',String(keep));
  if(!keep){await lock?.release().catch(()=>{});return}
  if(document.hidden||lock&&!lock.released)return;
  try{
    lock=await navigator.wakeLock.request('screen');
    if(!keep)await lock.release();
    lock.addEventListener('release',()=>{
      if(!document.hidden&&keep){keep=false;wake()}
    });
  }catch{keep=false;$('awake').setAttribute('aria-pressed','false')}
}
if(navigator.wakeLock){
  $('awake').hidden=false;
  $('awake').onclick=()=>{keep=!keep;wake()};
}
document.addEventListener('visibilitychange',()=>{update();motion();wake();reveal()});
addEventListener('pagehide',()=>lock?.release().catch(()=>{}));
