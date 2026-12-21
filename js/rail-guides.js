// Examples on the plates are independent of the live practice desk.
(() => {
  const $=id=>document.getElementById(id);
  const lang=document.documentElement.lang;
  const t=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
  document.querySelectorAll('.plate').forEach(plate=>{
    const buttons=plate.querySelectorAll('.cases button');
    buttons.forEach((button,i)=>{
      button.onclick=()=>{
        plate.dataset.state=i;
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        plate.querySelector('.result').textContent=button.dataset.note;
      };
    });
  });
  // A caption and its pin point to the same plate even when the index wraps.
  document.querySelectorAll('.marker').forEach(pin=>{
    const caption=document.querySelector('.map-links a[href="'+pin.hash+'"]');
    for(const [link,other] of [[pin,caption],[caption,pin]]){
      for(const event of ['pointerenter','pointerleave','focus','blur']){
        link.addEventListener(event,()=>other.classList.toggle('lit',link.matches(':hover,:focus-visible')));
      }
    }
  });

  // Compressed game time. B2, B6 and EB match the comparison plot starting at 40 km/h.
  const handle=$('handle'),door=$('door'),status=$('readout'),eb=$('eb');
  const steps=document.querySelectorAll('[data-step]'),meter=document.querySelector('.meter');
  let speed=0, open=true, braking=false, emergency=false, last=0, frame=0;
  const force=()=>emergency?-26:braking?-9:+handle.value*2.6;
  function render(now=performance.now()){
    const n=+handle.value;
    const label=emergency?'EB':n<0?'B'+(-n):n?'P'+n:'N';
    if(handle.getAttribute('aria-valuetext')!==label){
      $('notch').textContent=label;
      handle.setAttribute('aria-valuetext',label);
    }
    $('needle').setAttribute('transform','rotate('+(2*speed-120)+' 140 140)');
    const reading=String(Math.ceil(speed));
    if($('speed').textContent!==reading){
      $('speed').textContent=reading;
      meter.setAttribute('aria-valuenow',reading);
    }
    $('atp').classList.toggle('active',braking);
    $('closed').classList.toggle('on',!open);
    const pressure='BC '+Math.round(Math.max(0,-force())/26*440)+' kPa';
    if($('bc').textContent!==pressure)$('bc').textContent=pressure;
    door.disabled=speed>0||n!==0;
    const doorLabel=open?t('關門','Close doors','ドアを閉める'):t('開門','Open doors','ドアを開ける');
    if(door.textContent!==doorLabel)door.textContent=doorLabel;
    eb.disabled=speed<=0||emergency;
    handle.disabled=emergency;
    steps.forEach(b=>b.disabled=emergency);
    const note=open?t('車門開啟，請先關門。','Doors open. Close them to start.','ドアを閉めてください。'):
      emergency?t('緊急煞車中，列車停穩後自動回到 N。','Emergency braking. The handle returns to N at rest.','非常ブレーキ作動中。停車後にNに戻ります。'):
      braking?t('ATP 制動中，請回到 N。','ATP braking. Return to N.','ATP作動中。Nに戻してください。'):
      n>0?t('動力中，試著回到 N。','Power on. Try coasting at N.','力行中。Nで惰行してみましょう。'):
      n<0?t('煞車中，停妥後回到 N。','Braking. Select N when stopped.','制動中。停車後にNへ。'):
      speed?t('惰行中，按煞車減速。','Coasting. Brake to slow down.','惰行中。ブレーキで減速します。'):
      t('車門已關，按動力起步。','Doors closed. Apply power.','ドア閉。力行で発車します。');
    if(status.textContent!==note)status.textContent=note;
    if(!frame&&(speed>0||n>0&&!braking)){
      last=now;
      frame=requestAnimationFrame(tick);
    }
  }
  function tick(now){
    const dt=Math.max(0,Math.min(.1,(now-last)/1000));
    speed=Math.max(0,speed+dt*(force()||-.7));
    if(speed>60&&!emergency)braking=true;
    if(speed<55&&+handle.value<=0)braking=false;
    if(!speed&&emergency){emergency=false;handle.value=0;}
    frame=0;
    render(now);
  }
  function setNotch(n){
    handle.value=open?0:n;
    if(speed<55&&+handle.value<=0)braking=false;
    render();
  }
  door.onclick=()=>{open=!open;setNotch(0)};
  handle.oninput=()=>setNotch(handle.value);
  steps.forEach(b=>{
    b.onclick=()=>setNotch(+b.dataset.step ? +handle.value + +b.dataset.step : 0);
  });
  eb.onclick=()=>{
    emergency=true; braking=false; handle.value=handle.min;
    render();
  };
  $('restart').onclick=()=>{
    cancelAnimationFrame(frame);
    frame=0; open=true; speed=0; emergency=false; braking=false;
    setNotch(0);
  };
  render();
})();
