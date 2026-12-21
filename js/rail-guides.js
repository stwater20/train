// Standalone training panel. Time and brake response are compressed for a short demonstration.
(() => {
  const $=id=>document.getElementById(id);
  const lang=document.documentElement.lang;
  const t=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
  const handle=$('handle'),door=$('door'),status=$('readout');
  let speed=0, open=true, braking=false, last=0, frame=0;
  function render(){
    const n=+handle.value;
    const label=n<0?'B'+(-n):n?'P'+n:'N';
    $('notch').textContent=label;
    handle.setAttribute('aria-valuetext',label);
    $('needle').setAttribute('transform','rotate('+(2*speed-120)+' 140 140)');
    $('speed').textContent=Math.ceil(speed);
    $('atp').classList.toggle('active',braking);
    door.disabled=speed>0||n!==0;
    door.textContent=open?t('關門','Close doors','ドアを閉める'):t('開門','Open doors','ドアを開ける');
    const note=open?t('車門開啟，請先關門。','Doors open. Close them to start.','ドアを閉めてください。'):
      braking?t('ATP 制動中，請回到 N。','ATP braking. Return to N.','ATP作動中。Nに戻してください。'):
      n>0?t('動力中，試著回到 N。','Power on. Try coasting at N.','力行中。Nで惰行してみましょう。'):
      n<0?t('煞車中，停妥後回到 N。','Braking. Select N when stopped.','制動中。停車後にNへ。'):
      speed?t('惰行中，按煞車減速。','Coasting. Brake to slow down.','惰行中。ブレーキで減速します。'):
      t('車門已關，按動力起步。','Doors closed. Apply power.','ドア閉。力行で発車します。');
    if(status.textContent!==note)status.textContent=note;
    if(!frame&&(speed>0||n>0)){
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function tick(now){
    const dt=Math.max(0,Math.min(.1,(now-last)/1000)), n=+handle.value;
    last=now;
    speed=Math.max(0,speed+dt*(braking?-9:n===0?-.7:n*2.6));
    if(speed>60)braking=true;
    if(speed<55&&n<=0)braking=false;
    frame=0;
    render();
  }
  function setNotch(n){
    handle.value=open?0:n;
    render();
  }
  door.onclick=()=>{open=!open;setNotch(0)};
  handle.oninput=()=>setNotch(handle.value);
  document.querySelectorAll('[data-step]').forEach(b=>{
    b.onclick=()=>setNotch(+b.dataset.step ? +handle.value + +b.dataset.step : 0);
  });
  $('restart').onclick=()=>{open=true;speed=0;braking=false;setNotch(0)};
  render();
})();
