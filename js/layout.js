/* layout.js — 駕駛版面：沉浸式（電腦大視窗的預設）或原版。
   沉浸式讓前窗鋪滿整個視窗，3D 駕駛台往上抬，下緣留給一條操作列。樣式都在 css/immersive.css 的 body.imm 底下。
   儀表、把手與按鈕是同一套 DOM，開車途中也能切換。觀光、零號列車、電影與小視窗維持原本版面。 */
'use strict';
let LAYOUT='immersive'; // 自己切回原版的人才會有 classic 紀錄
try{ if(localStorage.getItem('cabLayout')==='classic') LAYOUT='classic'; }catch(e){}
const IMM_MQ=matchMedia('(min-width:1100px) and (min-height:600px)'); // 要和 css/immersive.css 的條件一致
const IMM_BAR=96; // 操作列高度加上下留白（px），3D 駕駛台依這個高度往上抬
const immUsable=()=>{ const c=document.body.classList; return IMM_MQ.matches && c.contains('playing') && !['tour','zero-run','screening'].some(k=>c.contains(k)); };
const immOn=()=>LAYOUT==='immersive' && immUsable();
function applyLayout(){
  const on=immOn(), c=document.body.classList;
  if(c.contains('imm')!==on) c.toggle('imm',on);
  const b=document.getElementById('bView'); if(!b) return;
  if(b.hidden===immUsable()) b.hidden=!immUsable();
  const t=on?L('切回原版版面','Classic layout','標準レイアウトに戻す'):L('切換成沉浸式版面','Immersive layout','没入型レイアウトに切り替え');
  if(b.title!==t+'（I）'){ b.title=t+'（I）'; b.setAttribute('aria-label',t); b.setAttribute('aria-pressed',on); }
}
function setLayout(k){
  LAYOUT=k==='classic'?'classic':'immersive';
  try{ localStorage.setItem('cabLayout',LAYOUT); }catch(e){}
  applyLayout();
  if(document.body.classList.contains('playing')){ resize(); fitStopNames(); }
}
function toggleLayout(){
  setLayout(LAYOUT==='immersive'?'classic':'immersive');
  toast(LAYOUT==='immersive'?L('沉浸式版面，按 I 切回原版','Immersive layout. Press I to go back','没入型レイアウト。I で元に戻ります'):L('原版版面，按 I 切回沉浸式','Classic layout. Press I for immersive','標準レイアウト。I で没入型に戻ります'));
}
/* 每一格在 render3d.js 放好駕駛台之後呼叫：把螢幕抬到操作列上方，並回報螢幕上緣給 CSS 用。 */
// The classic layout puts its hint in the same grid row as the glass.
// Measure the actual screen tops once per desk and viewport. The Japanese
// custom desks already account for their own overhead sunshades.
let hintDesk,hintW,hintH,hintFov;
function clearInstruments(cam){
  if(JP||KK||KY||!H)return;
  const desk=isN700ST()?cam.getObjectByName('N700ST-cab'):R3.cabUI.group;
  if(!desk||desk===hintDesk&&W===hintW&&H===hintH&&cam.fov===hintFov)return;
  const hint=document.getElementById('nextStep');
  if(!hint)return;
  let clearance=0;
  const point=new THREE.Vector3();
  desk.traverseVisible(m=>{
    if(m.geometry?.type!=='PlaneGeometry')return;
    const image=m.material.map?.image;
    if(!image||!(image.width===384&&image.height===224||image.width===640&&image.height===384))return;
    for(const side of [-.5,.5]){
      const {width,height}=m.geometry.parameters;
      m.localToWorld(point.set(width*side,height*.5,0));
      cam.worldToLocal(point).applyMatrix4(cam.projectionMatrix);
      clearance=Math.max(clearance,(1+point.y)*H/2);
    }
  });
  if(!clearance)return;
  hintDesk=desk;hintW=W;hintH=H;hintFov=cam.fov;
  hint.classList.add('desk-hint');
  hint.style.setProperty('--desk-top',Math.ceil(clearance)+Math.min(17,Math.ceil(H*.058))+'px');
}
let immDesk=0;
function liftCab(cam){
  if(!immOn())return clearInstruments(cam);
  const deck=isN700ST()?cam.getObjectByName('N700ST-cab'):R3.cabUI.group; if(!deck) return;
  const unit=2*1.25*Math.tan(cam.fov*Math.PI/360)/H; // 駕駛台螢幕約在鏡頭前 1.25，換算 1 px 的高度
  deck.position.y+=(IMM_BAR-H*.03)*unit;
  const top=Math.round(IMM_BAR+.27/unit);
  if(Math.abs(top-immDesk)>1){ immDesk=top; document.body.style.setProperty('--imm-desk',top+'px'); }
}
/* 「設定」裡的選項 */
function layoutPickHTML(){
  return `<div class="pickrow layoutrow"><span class="lab">${L('駕駛版面','Driving layout','運転画面')}</span><div class="toggles"><label class="toggle"><input type="checkbox" id="layoutTog"${LAYOUT==='immersive'?' checked':''}> ${L('沉浸式版面（電腦大視窗）','Immersive layout (large windows)','没入型レイアウト（大画面のみ）')}</label></div>
    <small class="layoutnote">${L('前窗鋪滿整個視窗。取消勾選就是原版，開車時也能按 I 切換。','The view fills the window. Untick for the classic layout, or press I while driving.','前面窓を全面に表示します。オフにすると標準画面。運転中は I でも切り替えられます。')}</small></div>`;
}
function bindLayoutPick(){
  const t=document.getElementById('layoutTog'); if(t) t.onchange=()=>setLayout(t.checked?'immersive':'classic');
}
new MutationObserver(applyLayout).observe(document.body,{attributes:true,attributeFilter:['class']});
IMM_MQ.addEventListener?.('change',applyLayout);
document.getElementById('bView')?.addEventListener('click',e=>{ toggleLayout(); e.currentTarget.blur(); });
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||e.key.toLowerCase()!=='i') return;
  if(S.phase!=='run'||S.paused||S.coachHold||loadingCab||curOv||document.getElementById('photoModal')||!immUsable()) return;
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  e.preventDefault(); toggleLayout();
});
applyLayout();
