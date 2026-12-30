/* Train 00 · an isolated, non-scoring arcade service. All positions still
   use the selected line's actual game metres, with speed in metres/second. */
'use strict';
const zeroTrain=(()=>{
  const name=L('零號列車','Train Zero','零号列車');
  const boostLabel=L('超頻','Boost','ブースト');
  let limit,top;
  const powers=[10,25,50,100,500,1000,10000];
  const gates={100:'zeroPass',500:'zeroCentury',1000:'zeroCentury',10000:'zeroKilo'};
  const unlocked=p=>!gates[p]||!!ACH[gates[p]];
  const powerFor=p=>powers.includes(p)&&unlocked(p)?p:50;
  const titles={
    10:L('晨光初發','DAYBREAK','始発列車'),25:L('追風疾行','SLIPSTREAM','疾風疾走'),
    50:L('超頻啟動','OVERDRIVE','超速起動'),100:L('極限突破','LIMIT BREAK','限界突破'),
    500:L('流星飛馳','STARFALL','流星飛行'),1000:L('星際快車','STARBOUND','銀河急行'),
    10000:L('最終列車','LAST TRAIN','最終列車')
  };
  let multiplier=ACH.zeroKilo?10000:ACH.zeroCentury?1000:ACH.zeroPass?100:50;
  let music=false,loop=false;
  const format=t=>{
    const cs=Math.round(t*100);
    return pad(Math.floor(cs/6000))+':'+pad(Math.floor(cs/100)%60)+'.'+pad(cs%100);
  };
  const speed=v=>Math.round(v*3.6);
  const cap=()=>(LINE_MAX*multiplier).toLocaleString('en-US');
  const ride=()=>startGame(false,{mode:'express',multiplier,endless:loop});
  const intro=L('點「超頻」或按空白鍵直上 P5，途中各站直接通過。再按一次回到 N 檔滑行。',
    'Tap Boost or press Space for P5. Fly through every station. Tap again to coast in neutral.',
    'ブーストまたはスペースキーで P5 へ。途中駅はすべて通過します。もう一度押すと N で惰行します。');
  const unranked=L('無敵模式只計專屬成就，不影響正式成績與職級。','Only Train Zero badges count. No penalties, scores or XP.','無敵モード。専用実績のみ。成績・経験値には影響しません。');
  const endName=stName(STATIONS.at(-1));
  let effects=!reduceMotion.matches;
  const fxLevel=()=>effects&&!reduceMotion.matches&&S.express&&S.phase==='run'&&!S.passenger&&!S.intrusion?.left&&top?Math.min(1,S.v/top):0;
  const fxLabel=()=>L('特效','FX','演出')+' '+(effects?'ON':'OFF');
  const savedLabels=new Map();
  // Separate motion from sound and camera shake. A 15,000 km/h motor pitch
  // and a speed-squared banking angle are unusable at arcade speeds.
  const sensorySpeed=()=>Math.min(S.v,18+40*Math.sqrt(S.v/top));
  const ship=`<svg viewBox="0 0 160 42" aria-hidden="true" fill="none">
    <path stroke="#5ad9ce" stroke-width="2" d="M6 10h62M33 16h44M16 27h56M1 33h33M40 37h99"/>
    <g transform="translate(10 0)">
      <path fill="#f7efdc" d="M48 5h43c11 0 17 4 25 10l26 11c7 4 3 7-4 7H34Z"/>
      <path fill="#17475a" d="M43 14h51l9 7H39Zm52-6c9 0 14 4 20 9h-10Z"/>
      <path stroke="#164253" d="M53 13v10m7-10v10m7-10v10m7-10v10m7-10v10m7-10v10"/>
      <path fill="#ec7939" d="M37 25h68l27 5H35Z"/><path fill="#ffd676" d="M125 24h6l7 4h-7Z"/>
    </g></svg>`;
  const button=()=>`<button type="button" id="ovExpress" aria-haspopup="dialog">
    ${ship}<b>${name}</b><span>${L('無敵模式','Invincible','無敵モード')}</span><strong>×${multiplier}</strong></button>`;
  const routeText=()=>`<div class="zero-path"><span>${stName(STATIONS[0])}</span><i></i><span>${endName}</span></div>`;
  const cover=()=>`<div class="zero-cover"><div><small>NO. 00 &nbsp; / &nbsp; ${REGION} ${LINE_NO}</small><h2 id="zeroName">${name}</h2></div>${ship}</div>`;
  const fxButton=()=>`<button type="button" id="zeroFX" aria-pressed="${effects}">${fxLabel()}</button>`;
  function toggleFX(){
    effects=!effects;
    const b=$('zeroFX');
    if(b){b.textContent=fxLabel();b.setAttribute('aria-pressed',effects);}
    if(S.express && savedLabels.size)$('bCall').firstChild.textContent=fxLabel();
    if(!effects)dismiss();
  }
  const times=p=>'×'+p.toLocaleString('en-US');
  function gateHint(){
    if(!ACH.zeroPass)return L('以 ×50 跑完全程，解鎖 ×100。','Finish at ×50 to open ×100.','×50 を完走すると ×100 が解放されます。');
    if(!ACH.zeroCentury)return L('以 ×100 達到極速並完賽，解鎖 ×500 和 ×1,000。','Max out ×100 and finish to open ×500 and ×1,000.','×100 で最高速を出し完走すると ×500・×1,000 が解放されます。');
    if(!ACH.zeroKilo)return L('以 ×1,000 達到極速並完賽，解鎖最終列車。','Max out ×1,000 and finish to open the Last Train.','×1,000 で最高速を出し完走すると最終列車が解放されます。');
    return L('全部倍率已開放。','All speeds unlocked.','全倍率解放済み。');
  }
  const infinite=L('無盡模式','Endless mode','エンドレス');
  const infiniteHint=L('過終點自動接回起站，保留速度。暫停後可結算。','Keep your speed and loop the line. Pause to end your run.','終点を越えると速度を保ったまま始発駅へ。中断画面で精算できます。');
  const circuit=n=>L('第 '+n+' 圈','Lap '+n,n+' 周目');
  const journey=()=>S.endless?S.laps*END+S.pos:END;
  const distance=()=> (journey()/1000).toFixed(2)+' km';
  const eventTitles={
    jet:L('空域交會','Into the sky','空の回廊'),
    meteor:L('流星雨','Meteor shower','流星群'),
    aurora:L('極光之夜','Aurora','オーロラ')
  };
  const loopReceipt=()=>S.endless?`<div class="zero-spec"><b>∞ ${infinite}</b><span>${L('完成 '+S.laps+' 圈',S.laps+' laps completed',S.laps+' 周完走')}</span></div>`:'';
  const souvenirs=()=>S.visits.length?`<div class="zero-stamps">${S.visits.map(key=>key==='jet'?
    `<a href="https://airplane.sectools.tw/" target="_blank" rel="noopener noreferrer"><b>✈ &nbsp; ${L('登機證','Boarding pass','搭乗券')} &nbsp; 00</b><span>${L('開啟飛行遊戲','Play flight simulator','飛行機に乗る')}</span></a>`:
    `<span>${eventTitles[key]}</span>`).join('')}</div>`:'';
  function setTicket(d){
    d.dataset.tier=multiplier;
    d.querySelectorAll('[data-power]').forEach(x=>x.setAttribute('aria-pressed',Number(x.dataset.power)===multiplier));
    $('zeroCap').textContent=cap()+' km/h';
    $('zeroService').textContent=titles[multiplier];
    $('zeroHint').textContent=$('zeroLoop').checked?infiniteHint:multiplier===10000?
      L('保持 P5，慢鏡衝上萬倍，直接進入電影謝幕。','Hold P5 in slow motion. At ×10,000 the credits roll.','P5 を維持し、スローで ×10,000 に達すると終幕へ。'):
      (multiplier>=500?L('慢鏡加速。','Slow motion. ','スロー演出。'):'')+gateHint();
    $('zeroGo').textContent=L('發車','Depart','発車')+' '+times(multiplier);
  }
  function open(startLoop){
    if(startLoop===true)loop=true;
    if($('zeroPass'))return;
    multiplier=powerFor(multiplier);
    const d=document.createElement('dialog');
    d.id='zeroPass';d.className='zero-card';d.setAttribute('aria-labelledby','zeroName');
    d.innerHTML=cover()+`<div class="zero-body">${routeText()}
      <div class="zero-spec"><span>${LINE_NAME} · ${L('極速','Top speed','最高速度')}</span><b id="zeroCap">${cap()} km/h</b></div>
      <div class="zero-selection"><b id="zeroService"></b><span>${L('速度倍率','Speed multiplier','速度倍率')}</span></div>
      <div class="zero-options" role="group" aria-label="${L('速度倍率','Speed multiplier','速度倍率')}">
        ${powers.map(p=>`<button type="button" data-power="${p}" title="${titles[p]}" ${unlocked(p)?'':'disabled'}>${times(p)}</button>`).join('')}
      </div>
      <div class="zero-loop"><label><input type="checkbox" id="zeroLoop" ${loop?'checked':''}>∞ &nbsp;${infinite}</label>
        <a href="${LANG_PATH[LANG]}zero/">${L('列車故事與玩法','Story & guide','物語と遊び方')}</a></div>
      <div id="zeroHint" role="status"></div>
      <div class="zero-song"><input type="checkbox" id="zeroMusic" ${music?'checked':''}><label for="zeroMusic"><b>YouTube · BASS BOOSTED #29</b><small>GC Official · ${L('發車時載入','Load on departure','発車時に読み込み')}</small></label>
        <a href="https://www.youtube.com/watch?v=${videoId}" target="_blank" rel="noopener noreferrer">${L('聽原曲','Listen','原曲へ')}</a></div>
      <p>${intro}</p><p class="zero-note">${unranked}</p>
      <div class="zero-buttons"><button type="button" id="zeroBack">${L('返回','Back','戻る')}</button>${fxButton()}
        <button type="button" class="zero-go" id="zeroGo" autofocus>${L('發車','Depart','発車')} ×${multiplier}</button></div></div>`;
    // Inside the lobby so existing keyboard handlers yield to the modal.
    ovCard.append(d);
    d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close();};
    $('zeroBack').onclick=()=>d.close(); $('zeroFX').onclick=toggleFX;
    setTicket(d);
    d.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>{
      multiplier=powerFor(Number(b.dataset.power));
      setTicket(d);
    });
    $('zeroLoop').onchange=()=>setTicket(d);
    $('zeroGo').onclick=()=>{loop=$('zeroLoop').checked;music=$('zeroMusic').checked;d.close();ride();};
    d.showModal();
  }
  let player,ready=false,resume=false,watchdog;
  const videoId='7G7umMPwlO4';
  function shutdownMusic(){
    clearTimeout(watchdog);
    ready=resume=false;
    const deck=$('zeroDeck');
    deck?.remove();document.body.classList.remove('zero-music');
    player?.destroy?.();player=null;
  }
  function pauseMusic(paused){
    if(!ready)return;
    if(paused){
      resume=[1,3].includes(player.getPlayerState?.());
      if(resume)player.pauseVideo();
    }else if(resume){resume=false;player.playVideo();}
  }
  async function startMusic(){
    const deck=document.createElement('aside');
    deck.id='zeroDeck';
    const tap=L('點影片播放','Tap to play','タップで再生');
    const failed=L('請到 YouTube 播放','Open on YouTube','YouTube で再生');
    deck.innerHTML=`<div class="zero-video"></div><div class="zero-caption">
      <a href="https://www.youtube.com/watch?v=${videoId}" target="_blank" rel="noopener noreferrer">YouTube</a>
      <span role="status">${L('載入中…','Loading…','読込中…')}</span>
      <button type="button" aria-label="${L('關閉配樂','Close music','音楽を閉じる')}">×</button></div>`;
    document.querySelector('.app').append(deck);document.body.classList.add('zero-music');
    const status=deck.querySelector('span');
    let failedEmbed=false;
    const label=text=>{if(deck.isConnected&&!failedEmbed)status.textContent=text;};
    function fallback(){
      if(!deck.isConnected||failedEmbed)return;
      label(failed);
      failedEmbed=true;
      clearTimeout(watchdog);
      ready=resume=false;
      player?.destroy?.();player=null;
      deck.querySelector('.zero-video').remove();
      document.body.classList.remove('zero-music');
      deck.classList.add('zero-link');
      deck.querySelector('a').textContent='BASS BOOSTED #29';
      document.querySelector('.stage').append(deck);
    }
    deck.querySelector('button').onclick=()=>{music=false;shutdownMusic();};
    try{
      await loadTrainYouTube();
      if(!deck.isConnected)return;
      const mount=document.createElement('div');deck.firstElementChild.append(mount);
      watchdog=setTimeout(fallback,14000);
      player=new YT.Player(mount,{
        videoId,width:'100%',height:'100%',
        playerVars:{autoplay:0,playsinline:1,controls:1,origin:location.origin,rel:0},
        events:{
          onReady({target}){
            if(!deck.isConnected||failedEmbed)return;
            clearTimeout(watchdog);ready=true;
            target.getIframe?.()?.setAttribute('title','GC Official · BASS BOOSTED #29');
            label(tap);resume=S.paused;
            if(!resume)target.playVideo();
          },
          onStateChange({target,data}){
            if(!deck.isConnected||failedEmbed)return;
            if(data===1&&S.paused){resume=true;target.pauseVideo();return;}
            if(data===1||data===2||data===0)label('BASS BOOSTED #29');
          },
          onAutoplayBlocked:()=>label(tap),
          onError:fallback
        }
      });
    }catch{fallback();}
  }
  function dismiss(){ $('zeroLaunch')?.remove(); }
  function ignite(){
    dismiss();
    if(!effects || reduceMotion.matches)return;
    const node=document.createElement('button');
    node.type='button';node.id='zeroLaunch';
    node.setAttribute('aria-label',L('跳過啟動動畫','Skip launch sequence','起動演出をスキップ'));
    node.innerHTML=`<span class="zero-fence"></span>
      <span class="zero-sys">NO.00 &nbsp; / &nbsp; ${REGION}–${LINE_NO}　 <i>DRIVE SYSTEM</i></span>
      <span class="zero-code"><b>${titles[S.multiplier]}</b>
        <strong>×${S.multiplier}</strong></span>
      <span class="zero-ready"><i></i> ${cap()} KM/H　/　${L('出擊準備完成','READY','発進準備完了')}</span>
      <span class="zero-fence"></span>`;
    document.querySelector('.stage').append(node);
    node.onclick=()=>node.remove();
    node.onanimationend=e=>{if(e.target===node)node.remove();};
  }
  function display(on){
    document.body.classList.toggle('zero-run',!!on);
    if(!on){
      dismiss();$('zeroAlert')?.remove();shutdownMusic();
      document.body.classList.remove('zero-century');delete document.body.dataset.zeroPower;
      for(const [node,value] of savedLabels)node.nodeValue=value;
      savedLabels.clear();
      return;
    }
    document.body.classList.toggle('zero-century',S.multiplier>=100);
    document.body.dataset.zeroPower=S.multiplier;
    const relabel=(node,value)=>{
      if(!savedLabels.has(node))savedLabels.set(node,node.nodeValue);
      node.nodeValue=value;
    };
    relabel(el.score.previousElementSibling.firstChild,L('極速','Peak','最高'));
    relabel(el.clock.previousElementSibling.firstChild,L('用時','Time','経過'));
    relabel(el.dist.previousElementSibling.firstChild,L('距終點','To finish','終点まで'));
    relabel(el.sched.previousElementSibling.firstChild,L('通過站數','Stations passed','通過駅数'));
    relabel($('bCall').firstChild,fxLabel());
    relabel(el.bDoor.firstChild,boostLabel);
    relabel(el.err.parentElement.firstChild,L('超頻輸出 ','Boost ','出力 '));
    relabel(document.querySelector('.accbar .lab').firstChild,L('牽引力','Traction','牽引力'));
    el.hNL.hidden=true;el.pred.hidden=el.hPred.hidden=true;
    el.ptr.hidden=false;el.ptr.style.left='0%';
    el.hErrBox.classList.remove('on');el.hErrBox.removeAttribute('data-wait');
    el.hErrBox.dataset.aspect='G';
    el.bDoor.classList.remove('boarding','ready');
    for(const k of [el.speed,el.hSpd,el.limit,el.hDist,el.slack,el.hSlack])k.classList.remove('warn');
    el.limitSub.classList.remove('cleared','counting');
    el.slip.hidden=true;
    $('tripStrip').classList.remove('active');
    delete $('tripStrip').dataset.value;
    $('tripStrip').innerHTML=`<b>${S.endless?'∞ '+circuit(1):name}</b><span id="zeroStatus"></span><i id="zeroBar"></i><strong>×${S.multiplier}</strong>`;
  }
  function start(endless=false){
    loop=endless===true;
    limit=currentLimit();top=limit/3.6;multiplier=S.multiplier;
    if(music)startMusic();
    Object.assign(S,{lead:null,sig:signalAhead(0,null),depOK:true,obs:null,notch:0,eff:0,maxV:0,launched:false,
      wave:-10,charge:0,intrusion:null,endless:loop,laps:0,seamAt:-10,visits:[],crossing:null,pending:null});
    cueClear(); renderLever();
    toastEl.setAttribute('data-off','');
    lastStop=-1;lastHud=-100;hud(0);
    ignite();
  }
  // One draw per departure. The fictional interlock only affects this
  // arcade run, never the vehicle's permanent settings or network.
  const eventDuration=8;
  function intrusionPanel(){
    const panel=document.createElement('aside');
    panel.id='zeroAlert';
    panel.innerHTML=`<div class="zero-alarm">
      <span>SIM / 00</span>
      <strong role="status">${L('駭客入侵','Signal hijacked','信号乗っ取り')}</strong>
      <time>8.0 s</time>
      <small>${L('異常指令，請手動接管','Override the remote command','手動操作に切り替えてください')}</small>
      <button class="zero-reclaim" type="button">${L('切至 N 檔','Select N','N に戻す')}</button>
      <i aria-hidden="true"></i>
    </div>`;
    panel.querySelector('button').onclick=()=>setNotch(S.intrusion.isolated?5:0);
    document.querySelector('.stage').append(panel);
  }
  function resolveIntrusion(result){
    const event=S.intrusion;
    event.left=0;
    event.result=result;
    event.resolvedAt=S.t;
    $('zeroAlert')?.remove();
  }
  function handleNotch(n){
    const event=S.intrusion;
    if(!event?.left)return;
    if(n<0)resolveIntrusion('brake');
    else if(n===0 && !event.isolated){
      event.isolated=true;
      const panel=$('zeroAlert');
      panel.classList.add('isolated');
      panel.querySelector('strong').textContent=L('指令已隔離','Signal isolated','信号を遮断');
      panel.querySelector('small').textContent=L('接回牽引控制','Restore traction','力行を再開してください');
      panel.querySelector('button').textContent=L('超頻 P5','Boost P5','ブースト P5');
    }else if(n===5&&event.isolated)resolveIntrusion('manual');
  }
  function intrusionTick(dt){
    const event=S.intrusion;
    if(!event || event.result)return;
    if(event.left===undefined){
      if(S.pos<END*.2||S.notch<0)return;
      event.left=eventDuration;
      intrusionPanel();
    }
    event.left-=dt;
    if(event.left<=0){resolveIntrusion('auto');return;}
    const panel=$('zeroAlert');
    const clock=panel.querySelector('time');
    const label=(Math.ceil(event.left*10)/10).toFixed(1)+' s';
    if(label!==clock.textContent){
      clock.textContent=label;
      panel.style.setProperty('--remaining',event.left/eventDuration);
    }
  }
  function eventStatus(){
    const event=S.intrusion;
    if(event?.left)return event.isolated?L('接管 · P5','Restore · P5','復帰 · P5'):L('隔離 · N','Isolate · N','遮断 · N');
    if(event?.result && S.t-event.resolvedAt<1.6){
      if(event.result==='manual')return L('接管成功','Control restored','復帰成功');
      if(event.result==='brake')return L('煞車優先','Braking','ブレーキ優先');
      return L('自動復原','Auto recovery','自動復帰');
    }
  }
  function boost(){
    if(S.intrusion?.left)return setNotch(S.intrusion.isolated?5:0);
    if(S.notch===5)setNotch(0);
    else setNotch(5);
  }
  function sound(sonic){
    if(!sfxOn || !AU.ready || actx?.state!=='running')return;
    const t=actx.currentTime;
    if(sonic){
      // Two pressure transients and a fading air release, through the
      // game's master compressor. Leave the optional soundtrack alone.
      for(const delay of [0,.105]){
        const at=t+delay,low=actx.createOscillator(),gain=actx.createGain();
        low.frequency.setValueAtTime(delay?103:142,at);
        low.frequency.exponentialRampToValueAtTime(38,at+.28);
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime(delay ? .105 : .19,at+.009);
        gain.gain.exponentialRampToValueAtTime(.0001,at+.48);
        low.connect(gain).connect(AU.master);low.start(at);low.stop(at+.49);
      }
      const air=actx.createBufferSource(),filter=actx.createBiquadFilter(),amp=actx.createGain();
      air.buffer=AU.pink;
      filter.type='lowpass';filter.frequency.setValueAtTime(2200,t);
      filter.frequency.exponentialRampToValueAtTime(140,t+.58);
      amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.37,t+.015);
      amp.gain.exponentialRampToValueAtTime(.0001,t+.79);
      air.connect(filter).connect(amp).connect(AU.master);air.start(t,0,.8);
      return;
    }
    for(const offset of [0,7]){
      const osc=actx.createOscillator(),amp=actx.createGain(),ratio=2**(offset/12);
      osc.type='triangle';
      osc.frequency.setValueAtTime(55*ratio,t);
      osc.frequency.exponentialRampToValueAtTime(220*ratio,t+.38);
      amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.043,t+.04);
      amp.gain.exponentialRampToValueAtTime(.0001,t+.56);
      osc.connect(amp).connect(AU.master);osc.start(t);osc.stop(t+.58);
    }
  }
  function drawEncounter(launch){
    // A single departure roll preserves the interlock odds. Future laps
    // draw scenery only, with time for the previous crossing to clear.
    const roll=Math.random();
    if(launch&&roll<.001){ S.intrusion={}; return; }
    S.pending=roll<.041?'jet':roll<.071?'meteor':roll<.101?'aurora':null;
  }
  function step(dt){
    if(S.paused||S.phase!=='run')return;
    if(!S.launched){
      if(S.notch<=0)return;
      dismiss();
      S.launched=true;
      drawEncounter(true);
    }
    intrusionTick(dt);
    // Eight seconds to react even on short routes at ×100. The traction
    // circuit coasts in slow motion. Brakes always bypass the interlock.
    const isolated=!!S.intrusion?.left;
    if(isolated)dt*=.025;
    const n=isolated?0:S.notch,prev=S.v;
    S.eff=n;
    S.t+=dt;
    // The first four detents allow slower sightseeing. At P5 spool up
    // smoothly and reach the full speed even on a short metro branch.
    if(n===5){
      if(!S.charge&&prev<top)sound(false);
      const duration=S.multiplier>=500?6:Math.min(8,2.35*END/top);
      S.charge=Math.min(1,Math.max(S.charge,Math.cbrt(prev/top))+dt/duration);
      S.v=top*S.charge**3;
    }else{
      S.charge=0;
      if(n>0)S.v=Math.max(prev,Math.min(LINE_MAX*(2**(n-1))/3.6,prev+dt*n*LINE_MAX/12));
      else if(n===0)S.v=Math.max(0,prev-dt*(.8+prev*.045));
      else S.v=Math.max(0,prev-dt*top*(n===-9?1.3:-n/24));
    }
    S.acc=(S.v-prev)/dt;
    S.curF=n>0?TRAIN.acc*n/5:n<0?-brakingAt(TRAIN,-n,0):0;
    S.maxV=Math.max(S.maxV,S.v);
    if(prev<343&&S.v>=343&&S.t-S.wave>1.5){ S.wave=S.t; sound(true); }
    // Stretch the scenery at very high powers. The final shot reserves the
    // end of the track for full charge, even after coasting or braking.
    if(!S.endless && S.multiplier===10000 && n===5){
      const a=Math.cbrt(prev/top), b=S.charge;
      S.pos=b>=1?END:Math.min(END,S.pos+(END-S.pos)*(b*b-a*a)/(1-a*a));
    }else{
      const pace=v=>S.multiplier<500?v:v/(1+6*v/END);
      S.pos+=(pace(prev)+pace(S.v))*.5*dt;
    }
    if(S.crossing&&S.t-S.crossing.at>4)S.crossing=null;
    if(S.pending&&!S.crossing&&S.v>=343&&S.pos>=.12*END){
      S.crossing={key:S.pending,at:S.t};
      if(!S.visits.includes(S.pending))S.visits.push(S.pending);
      S.pending=null;
    }
    if(S.endless&&S.pos>=END){
      S.laps+=Math.floor(S.pos/END); S.pos%=END;
      S.next=1; lastStop=-1; S.seamAt=S.t;
      if(!S.crossing)drawEncounter(false);
    }else S.pos=Math.min(END,S.pos);
    S.sig=signalAhead(S.pos,null);
    while(S.next<stopCount && S.pos>=STATIONS[S.next].pos){
      S.next++;
    }
    if(!S.endless&&S.pos>=END)finish();
  }
  function hud(){
    const v=speed(S.v),ratio=S.v/top,next=STATIONS[S.next],frac=S.pos/END;
    const km=dist=>dist>=10000?(dist/1000).toFixed(1)+' km':Math.ceil(dist)+' m';
    const passing=L('下一站','Next','次駅'),toEnd=L('距終點','To finish','終点まで');
    const passed=(S.next-1)+' / '+(stopCount-1);
    const status=eventStatus()||(S.crossing?eventTitles[S.crossing.key]:!S.launched?L('按超頻發車','Tap Boost','ブーストで発車'):
      S.t-S.wave<1.1?L('突破音速','Sonic boom','音速突破'):
      S.endless?distance():
      v<limit&&S.multiplier>=500?'×'+Math.floor(v/LINE_MAX)+' · '+(S.v/343).toFixed(1)+' M':
      v>=limit?L('極速巡航','Top speed','最高速'):
      nLabel(S.eff)+' · '+(S.v/343).toFixed(2)+' MACH');
    el.clock.textContent=S.t>=3600?Math.floor(S.t/3600)+'h '+pad(Math.floor(S.t/60)%60)+'m':format(S.t).slice(0,7); el.score.textContent=speed(S.maxV);
    el.hSpd.textContent=el.speed.textContent=v;
    el.limit.textContent=el.hLim.textContent=limit;
    el.limitSub.textContent='×'+S.multiplier+' · km/h';
    el.nextLab.textContent=el.hNextLab.textContent=passing;
    el.next.textContent=el.hNext.textContent=stName(next);
    el.nextEn.textContent=next.en||'';
    el.hDistLab.textContent=toEnd;
    el.hDist.textContent=el.dist.textContent=km(END-S.pos);
    el.distSub.textContent=endName;
    el.sig.className='lamp G';el.sig.lastChild.textContent=L('淨空','Clear','開通');
    el.sigSub.textContent=L('全線通過','Nonstop','全駅通過');
    el.ahead.textContent=stName(next)+' · '+km(next.pos-S.pos);
    el.sched.textContent=passed;
    el.slack.textContent=S.endless?distance():L('中途不停站','Nonstop','途中通過');
    el.err.textContent=Math.round(ratio*100)+'%';
    el.ptr.style.left=100*ratio+'%';
    el.hEtaLab.textContent=L('進度','Progress','進捗');
    el.hEta.textContent=(frac*100).toFixed(1)+'%';el.hSlack.textContent='';
    el.hErrBox.dataset.info=(S.v/343).toFixed(2)+' M';
    el.door.textContent=L('車門 關','Closed','閉扉');
    el.bc.textContent='BC '+brakePressure()+' kPa';
    el.pn.textContent=el.hNotch.textContent=nLabel(S.eff);
    el.hNotch.className='hud-notch '+(S.eff>0?'p':S.eff<0?'b':'n');
    el.atp.textContent='NO. 00';el.grade.textContent='×'+S.multiplier;
    el.acc.style.left=S.eff<0?60+S.eff/9*60+'%':'60%';
    el.acc.style.width=(S.eff>0?8*S.eff:-S.eff/9*60)+'%';
    el.acc.style.background=S.eff<0?'var(--brake)':'var(--power)';
    el.bDoor.firstChild.textContent=S.intrusion?.left&&!S.intrusion.isolated?L('切至 N 檔','Select N','N に戻す'):
      S.notch===5&&!S.intrusion?.left?L('滑行 N','Coast N','惰行 N'):boostLabel+' P5';
    if(S.endless)$('tripStrip').firstElementChild.textContent='∞ '+circuit(S.laps+1);
    $('zeroStatus').textContent=status;
    $('zeroStatus').classList.toggle('sonic',S.t-S.wave<1.1);
    $('zeroBar').style.setProperty('--charge',Math.round(100*ratio)+'%');
    el.done.style.width=el.mark.style.left=frac*100+'%';
    if(lastStop!==S.next){
      stnEls.forEach((e,i)=>{e.classList.toggle('done',i<S.next);e.classList.toggle('next',i===S.next);});
      fitStopNames();lastStop=S.next;
    }
    renderLever();
  }
  // Simulation time stops with the train. A negative phase bypasses
  // all additional rendering, including when motion is reduced.
  function wavePhase(){
    const phase=(S.t-S.wave)/.68;
    return effects&&!reduceMotion.matches&&S.phase==='run'&&phase<1&&!S.passenger&&!S.intrusion?.left?phase:-1;
  }
  function leave(){
    setPlaying(false);S=fresh();showOverlay('title');
  }
  function pause(){
    ovCard.className='card zero-card';
    ovCard.innerHTML=cover()+`<div class="zero-body">${routeText()}
      <div class="zero-spec"><span>${format(S.t)}</span><b>${speed(S.v)} km/h</b></div>
      ${loopReceipt()}${souvenirs()}
      ${S.endless?`<button id="zeroFinish">${L('結束旅程','Finish run','運転を終了')} · ${distance()}</button>`:''}
      <p>${intro}</p><p class="zero-note">${unranked}</p>
      <div class="zero-buttons"><button id="ovTitle">${lobbyLabel.go}</button>${fxButton()}
      <button id="ovGo" class="zero-go">${L('繼續','Resume','再開')}</button></div></div>`;
    $('zeroFX').onclick=toggleFX;$('ovTitle').onclick=leave;$('ovGo').onclick=togglePause;
    if(S.endless)$('zeroFinish').onclick=()=>{S.paused=false;finish();};
  }
  function finish(){
    S.phase='end';setPlaying(false);
    const completed=!S.endless||S.laps>0;
    const first=completed&&S.multiplier===50&&unlockAch('zeroPass');
    if(completed&&S.maxV>=343)unlockAch('zeroSonic');
    if(completed&&S.intrusion?.result==='manual')unlockAch('zeroOverride');
    const full=completed&&S.maxV>=top-.000001;
    const century=full&&S.multiplier===100&&unlockAch('zeroCentury');
    const kilo=full&&S.multiplier===1000&&unlockAch('zeroKilo');
    const ending=full&&S.multiplier===10000;
    if(ending)unlockAch('zeroFinale');
    const next=first?100:century?500:kilo?10000:null;
    if(next)multiplier=next;
    const earned=ACHS.filter(a=>a.zero&&lastNew.includes(a.id));
    const elapsed=format(S.t),peak=speed(S.maxV).toLocaleString('en-US');
    ov.hidden=false;ov.classList.remove('is-title');curOv='expressEnd';ov.scrollTop=0;
    function film(){
      showZeroFinale({container:ovCard,route:LINE_NAME,origin:stName(STATIONS[0]),destination:endName,
        train:TRAIN.name,elapsed,speed:peak,effects:effects&&!reduceMotion.matches,onDone:receipt});
    }
    function receipt(){
      ovCard.className='card zero-card';
      ovCard.innerHTML=cover()+`<div class="zero-body">${routeText()}
        <div class="zero-spec"><span>${LINE_NAME} · ${distance()}</span><b>${times(S.multiplier)}</b></div>
        ${loopReceipt()}${souvenirs()}
        <div class="zero-record"><div>${L('全程用時','Elapsed','所要時間')}<b>${elapsed}</b></div>
        <div>${L('最高時速','Top speed','最高速度')} · km/h<b>${peak}</b></div></div>
        <div class="zero-spec"><b>${(S.maxV/343).toFixed(2)} MACH</b><span>SecTools.tw</span></div>
        ${earned.length?`<div class="zero-awards">${next?`<strong>${century?'×500 · ×1,000':times(next)} ${L('已解鎖','unlocked','解放')}</strong>`:''}
          <span>${L('解鎖成就','Badges earned','実績解除')} · ${earned.map(a=>a.name).join(' ／ ')}</span>
          <div class="pin-row">${earned.map(a=>`<button type="button" data-pin="${a.id}" aria-label="${a.name}" aria-haspopup="dialog">${railBadge(a,true,true)}</button>`).join('')}</div></div>`:''}
        <p class="zero-note">${unranked}</p>
        <div class="zero-buttons zero-secondary">
          <button id="zeroChange">${L('換倍率','Change speed','倍率変更')}</button>
          ${ending?`<button id="zeroAgain">${L('重看片尾','Replay credits','終幕をもう一度')}</button>`:''}
          <button id="zeroShare">${L('分享戰績','Share run','記録をシェア')}</button>
        </div>
        <div class="zero-buttons"><button id="ovTitle">${lobbyLabel.go}</button>
        <button class="zero-go" id="ovGo">${next?L('挑戰','Try','挑戦'):L('再衝一趟','Ride again','もう一度')} ${times(multiplier)}</button></div>${supportHTML()}</div>`;
      if(ending)$('zeroAgain').onclick=film;
      $('zeroChange').onclick=()=>{leave();open();};
      $('zeroShare').onclick=()=>showRailShare('zero');
      $('ovTitle').onclick=leave;$('ovGo').onclick=ride;$('ovGo').focus({preventScroll:true});
    }
    if(ending)film();else receipt();
  }
  return {pauseMusic,button,open,display,start,step,hud,powerFor,fxLevel,wavePhase,handleNotch,boost,toggleFX,pause,sensorySpeed};
})();
