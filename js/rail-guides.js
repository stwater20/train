// Examples on the plates are independent of the live practice desk.
(() => {
  const $=id=>document.getElementById(id);
  const lang=document.documentElement.lang;
  const t=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
  const here=document.querySelector('nav [aria-current]');
  if(here){
    const nav=here.parentElement;
    if(nav.scrollWidth>nav.clientWidth){
      const offset=here.getBoundingClientRect().left-nav.getBoundingClientRect().left;
      nav.scrollLeft=offset+(here.offsetWidth-nav.clientWidth)/2;
    }
  }

  if($('measure')){
    const filter=document.querySelector('.country-filter');
    filter.hidden=false;
    for(const choice of filter.querySelectorAll('button')){
      choice.onclick=()=>{
        const area=choice.dataset.area;
        for(const b of filter.querySelectorAll('button'))b.setAttribute('aria-pressed',String(choice===b));
        document.querySelectorAll('.pair,.bag-results').forEach(pair=>{
          pair.classList.toggle('single',area!=='all');
          pair.firstElementChild.hidden=area==='jp';
          pair.lastElementChild.hidden=area==='tw';
        });
      };
    }
    const lab=$('measure'),fields=[...lab.querySelectorAll('input')];
    lab.hidden=false;
    function check(){
      const ok=fields.every(f=>f.validity.valid&&Number.isSafeInteger(Math.round(f.valueAsNumber*10)));
      const tw=$('bag-tw'),jp=$('bag-jp');
      tw.parentElement.className=jp.parentElement.className='';
      if(!ok){
        $('size-total').textContent='— cm';
        tw.textContent=jp.textContent=t('請填入正數，最多一位小數。','Enter positive values with up to one decimal place.','正の数を小数第1位まで入力してください。');
        return;
      }
      // Compare in tenths so 160.0 cm stays on the small side of the boundary.
      const [a,b,c,weight]=fields.map(f=>Math.round(f.valueAsNumber*10));
      const total=a+b+c,longest=Math.max(a,b,c);
      $('size-total').textContent=total/10+' cm';
      function result(node,limits,booking){
        const issues=limits.filter(([x])=>x).map(([,message])=>message);
        if(issues.length){
          node.parentElement.className='exceeded';
          node.textContent=t('超出限制','Over the limit','上限超過')+' · '+issues.join(' / ');
        }else if(booking){
          node.parentElement.className='reserve';
          node.textContent=t('超過 160 cm，請先預約附特大行李空間的座位。','Over 160 cm. Reserve a seat with oversized baggage space.','160cm超。特大荷物スペース付き座席などを予約してください。');
        }else{
          node.parentElement.className='within';
          node.textContent=t('尺寸和重量符合，這件行李不用預約。','Within size and weight limits. No luggage reservation needed.','サイズ・重量とも規定内。荷物の予約は不要です。');
        }
      }
      const edge=t('最長邊','Longest side','最長辺'),sum=t('三邊合計','Combined','3辺合計'),mass=t('重量','Weight','重さ');
      result(tw,[[longest>1500,edge+' > 150 cm'],[total>2200,sum+' > 220 cm'],[weight>400,mass+' > 40 kg']]);
      result(jp,[[longest>2000,edge+' > 200 cm'],[total>2500,sum+' > 250 cm'],[weight>300,mass+' > 30 kg']],total>1600);
    }
    lab.oninput=check;
    for(const b of lab.querySelectorAll('[data-size]')){
      b.onclick=()=>{fields.forEach((f,i)=>f.value=b.dataset.size.split(',')[i]);check();};
    }
    $('bag-clear').onclick=()=>{fields.forEach(f=>f.value='');check();fields[0].focus();};
    check();
    return;
  }

  if($('role-round')){
    const round=$('role-round'),next=$('role-next'),feedback=$('role-feedback');
    round.hidden=false;
    const jobs=[
      t('駕駛','Driver','運転士'),t('列車長','Conductor','車掌'),
      t('站務人員','Station staff','駅係員'),t('行車調度員','Dispatcher','指令員')
    ];
    const cases=[
      [1,t('台灣高鐵開車後，有人巡視車廂、查驗車票。這是誰的工作？','On a THSR train, who walks through the cars checking tickets?','台湾高鉄で車内を巡回し、きっぷを確認するのは誰？'),
        t('列車長也協助旅客、照顧車上安全。','The conductor also assists passengers and looks after onboard safety.','車掌は乗客への案内や車内の安全確認も行います。')],
      [3,t('JR 東日本的班次受到影響，誰負責協調多班列車的運轉？','A disruption affects several JR East trains. Who coordinates their movements?','JR東日本のダイヤが乱れました。複数の列車の運転を調整するのは誰？'),
        t('指令員掌握多班車的運行情況，協調調度。','Dispatchers coordinate traffic across multiple trains.','指令員が各列車の状況を確認し、運転を調整します。')],
      [2,t('品川站內，旅客找不到往山手線的月台。可以先找誰？','At Shinagawa, who can help a passenger find the Yamanote Line platform?','品川駅で山手線のホームがわかりません。駅で誰に聞けばいい？'),
        t('站內引導是駅係員的工作之一。','Helping people find their way is part of station staff duties.','構内の案内も駅係員の仕事です。')],
      [0,t('列車接近月台，誰在駕駛室裡控制車速，對準停車標？','As the train arrives, who controls its speed and stops at the marker?','ホームに入るとき、運転台で速度を調整し、目標位置で停車させるのは誰？'),
        t('日本叫運転士，台鐵通常稱為司機員。','The driver is called 運転士 in Japan and 司機員 at TRA.','日本では運転士、台湾鉄路では司機員と呼びます。')]
    ];
    let index=0,score=0;
    function ask(){
      const [key,prompt,why]=cases[index];
      $('round-no').textContent=(index+1)+' / '+cases.length;
      $('role-prompt').textContent=prompt;
      next.hidden=true;feedback.textContent='';
      const options=jobs.map((job,i)=>{
        const choice=document.createElement('button');
        choice.type='button';choice.textContent=job;
        choice.onclick=()=>{
          if(i===key)score++;
          for(const [j,b] of options.entries()){
            b.disabled=true;
            b.classList.toggle('correct',j===key);
            if(i!==key&&j===i)b.classList.add('miss');
          }
          const done=index===cases.length-1;
          const lead=i===key?t('答對了！','Correct! ','正解です。'):t('答案是','Answer · ','正解は');
          feedback.textContent=lead+(i===key?'':jobs[key]+' · ')+why+(done?'　'+t('答對 ','Score ','正解 ')+score+' / '+cases.length:'');
          next.textContent=done?t('再試一次','Try again','もう一度'):t('下一題','Next','次の問題');
          next.hidden=false;next.focus({preventScroll:true});
        };
        return choice;
      });
      $('role-answers').replaceChildren(...options);
    }
    next.onclick=()=>{
      index=(index+1)%cases.length;if(index===0)score=0;
      ask();$('role-prompt').focus({preventScroll:true});
    };
    ask();

    // Read only. Match the XP formula in extras.js without loading the game.
    const preview=document.querySelector('.rank-preview'),levels=[...document.querySelectorAll('.ranks li[data-xp]')];
    const levelFor=x=>levels.filter(l=>Number(l.dataset.xp)<=x).at(-1);
    const format=x=>x.toLocaleString(lang)+' XP';
    preview.hidden=false;
    function update(){
      let xp=0;
      try{
        const value=JSON.parse(localStorage.getItem('cabXP'));
        if(Number.isSafeInteger(value)&&value>0)xp=value;
      }catch{}
      const current=levelFor(xp),next=current.nextElementSibling;
      for(const l of levels)l.classList.toggle('current',l===current);
      const rank=l=>l.querySelector('b').textContent;
      $('driver-rank').textContent=rank(current);
      $('driver-xp').textContent=format(xp);
      const meter=preview.querySelector('progress');
      meter.max=next?+next.dataset.xp-current.dataset.xp:1;
      meter.value=next?xp-current.dataset.xp:1;
      function gap(value,goal){
        if(!goal)return t('已達遊戲最高職級','Highest game rank reached','ゲーム内の最高ランクです');
        const left=format(+goal.dataset.xp-value);
        return t('距離「'+rank(goal)+'」還差 '+left,left+' to '+rank(goal),rank(goal)+' まであと '+left);
      }
      $('driver-gap').textContent=gap(xp,next);
      const score=$('xp-score').valueAsNumber,stars=Number($('xp-stars').value);
      const gain=Math.max(20,Math.round(score*Number($('xp-mode').value)))+60*stars;
      if(!Number.isSafeInteger(score)||!Number.isSafeInteger(xp+gain)){
        $('xp-result').textContent=t('請輸入有效的整數得分。','Enter a valid whole-number score.','スコアを整数で入力してください。');return;
      }
      const future=levelFor(xp+gain);
      $('xp-result').textContent='+'+format(gain)+' · '+(current===future?gap(xp+gain,next):
        t('預計升至「'+rank(future)+'」','Projected rank · '+rank(future),rank(future)+' に昇格する見込みです'));
    }
    preview.oninput=update;
    window.addEventListener('pageshow',update);
    window.addEventListener('storage',e=>{if(e.key==='cabXP'||e.key===null)update();});
    update();return;
  }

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
  const challenge=document.querySelector('.stop-trial');
  const train=challenge.querySelector('.stop-rail i'),marker=challenge.querySelector('.stop-rail b');
  let remaining=100,active=false;
  challenge.hidden=false;
  function showTrial(){
    // Positions are measured to the nose. Leave some track beyond the mark.
    const pct=d=>Math.max(0,Math.min(100,(110-d)*.8))+'%';
    train.style.left=pct(remaining);
    const d=Math.abs(remaining).toFixed(1)+' m';
    $('trial-distance').textContent=(remaining<0?'+':'')+d;
    const b2=speed**2/(2*3.6*5.2);
    marker.hidden=!active;
    marker.style.left=pct(b2);
    $('brake-range').textContent=active?t('B2 煞停約 ','B2 stop ≈ ','B2 停止距離 約 ')+b2.toFixed(1)+' m':'';
    if(!active||speed&&remaining>=-15)return;
    active=false;marker.hidden=true;$('brake-range').textContent='';
    const short=remaining>0;
    const position=short?t('提前 ','Short by ','手前 '):t('超過 ','Over by ','超過 ');
    const feedback=Math.abs(remaining)<=1?t('停準了！誤差 ','On target! Error ','成功！誤差 ')+d:
      remaining< -15?t('已越過停車標 15 公尺。再試一次，提早煞車。','Past the marker by 15 m. Try braking earlier.','停止目標を15 m通過。次は早めにブレーキを。'):
      position+d+t(short?'，下次晚一點煞車。':'，下次早一點煞車。',short?'. Try braking later.':'. Try braking earlier.',short?'。次は少し遅めに。':'。次は少し早めに。');
    $('trial-result').textContent=feedback;
  }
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
    const prev=speed,accel=force()||-.7;
    speed=Math.max(0,speed+dt*accel);
    if(active){
      const moving=speed?dt:prev/-accel;
      remaining-=(prev+speed)*moving/7.2;
      showTrial();
      if(remaining< -15){open=false;speed=0;emergency=false;braking=false;handle.value=0;}
    }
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
  function reset(trial){
    cancelAnimationFrame(frame);
    frame=0;open=!trial;speed=trial?40:0;emergency=false;braking=false;
    active=trial;remaining=100;
    $('trial-result').textContent='';
    $('trial-go').textContent=trial?t('重新進站','Retry','やり直す'):t('開始進站','Start approach','進入開始');
    showTrial();
    setNotch(0);
  }
  $('restart').onclick=()=>reset(false);
  $('trial-go').onclick=()=>{
    reset(true);
    const desk=challenge.closest('.desk');
    desk.scrollIntoView({block:desk.offsetHeight>window.innerHeight?'start':'nearest'});
  };
  showTrial();
  render();
})();
