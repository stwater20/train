/* 短程高鐵練習沿用全線里程、坡度與車內限速。每次重新進站只重設這一趟的紀錄。 */
'use strict';
function createThsrApproach(){
  const tokaido=ROUTE.key==='shinkansen';
  const title=tokaido?L('品川進站挑戰','Shinagawa challenge','品川停車チャレンジ'):
    L('300 km/h 進站挑戰','300 km/h challenge','300 km/h 停車チャレンジ');
  const target=3;
  // With the driving hints, seconds from takeover to opening the doors on dry and wet rails.
  // Three takeovers on the same short Tokyo–Shinagawa leg. Use its own
  // local speed codes, including the 75 km/h section near the platform.
  const courses=(tokaido?[
    [1,.9,[89,93],L('對準停車標','Stop marker','停止位置合わせ')],
    [1,2.5,[150,155],L('高輪進站','Takanawa','高輪から進入')],
    [1,5.3,[267,272],L('都心縱走','City run','都心を縦断')]
  ]:[
    [3,12,[293,318],L('台地埤塘','Plateau ponds','台地のため池')],
    [4,14,[315,338],L('出隧道後的下坡','Downhill out of the tunnel','トンネルを抜けて下り坂')],
    [5,16,[340,362],L('丘陵隧道群','Tunnels in the hills','丘陵の連続トンネル')],
    [6,13,[304,328],L('下坡進入市區','Downhill into town','市街地への下り坂')],
    [7,12,[283,304],L('上坡收動力','Coasting uphill','上り坂で惰行')],
    [8,13,[302,327],L('跨河拱橋','River arches','川を渡るアーチ橋')],
    [9,17,[353,376],L('跨河長直線','Long river crossing','川を渡る長い直線')],
    [10,12,[290,316],L('嘉南平原','Chianan Plain','嘉南平原')],
    [11,16,[374,392],L('終點站穹頂','Terminal canopy','終着駅の大屋根')]
  ]).map(([stop,km,seconds,scene],index)=>{
    const station=STATIONS[stop], start=station.pos-km*1000;
    const limits=LIMITS.filter(z=>z.s>start&&z.s<station.pos&&z.v<sectionLimit(z.s-1,LIMITS,LINE_MAX));
    const initial=tokaido&&index===0?65:sectionLimit(start,LIMITS,LINE_MAX);
    return {id:tokaido?index+1:stop,stop,start,km,seconds,scene,limits,initial,name:stName(station)};
  });
  const featured=tokaido?courses:courses.filter(c=>[3,8,11].includes(c.stop));
  const selection=all=>all?courses:featured;
  const runTime=c=>c.seconds[ENV.rain?1:0];
  function duration(){
    const minutes=courses.map(c=>Math.round(runTime(c)/60));
    const range=Math.min(...minutes)+'–'+Math.max(...minutes);
    return L('約 '+range+' 分鐘',range+' min','約'+range+'分');
  }
  const key=c=>practiceKey(c.stop)+'/atc'+(tokaido?'-'+c.id:'');
  const best=(book,c)=>{
    const n=book[key(c)];
    return Number.isFinite(n)&&n>=0&&n<=15?n:null;
  };
  const pb=L('最佳誤差','Best error','最小誤差');
  const speeds=c=>c.limits.map(z=>z.v).join(' → ')+(tokaido?'':' km/h');
  const brief=c=>c.name+' · ATC '+speeds(c)+' · ±'+target+' m';
  const launch=c=>startGame(false,{mode:'practice',stop:c.stop,approach:c});
  const print=c=>`<img src="${new URL('art/thsr/'+(tokaido?'shinagawa-'+c.id:STATIONS[c.stop].en.toLowerCase())+'.svg'+artVersion,siteRoot).href}" alt="" width="240" height="144">`;

  function button(){
    return `<button type="button" class="hsr-launch" data-dialog="approach" aria-haspopup="dialog">
      <svg class="hsr-symbol" width="42" height="27" viewBox="0 0 42 27" fill="none" aria-hidden="true">
        <path d="M2 3H18V8H30V16H38V24" stroke="#ed731e" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M1 6C14 6 24 13 37 24H1Z" fill="currentColor" opacity=".13"/>
        <path d="M1 6C14 6 24 13 37 24" stroke="currentColor" stroke-width="2.5"/>
        <circle cx="37" cy="24" r="2.8" fill="currentColor"/>
      </svg>
      <b>${title}</b><small><span>${tokaido?L('3 關','3 levels','3コース'):L('9 站','9 stops','9駅')} · </span><span id="approachTime">${duration()}</span></small>${liIcon('right')}
    </button>`;
  }
  function panel(){
    if(tokaido)return `<div class="hsr-conditions"><b>N700S · ${L('東京往品川','Tokyo to Shinagawa','東京発 品川着')}</b><span>${ENV.name} · ${DIFF.name}</span></div>
      <p class="hsr-brief">${L('從三個地點接手。依 ATC 提示減速，停在品川站標線前後 3 公尺內再開門。全程未超速才記錄最佳誤差，練習不計經驗值。',
      'Choose a starting point. Follow the ATC limits and open the doors within 3 m of the mark. No speeding for a personal best. No XP.',
      '3か所から運転開始。ATCの制限を守り、品川の停止位置の前後3 m以内でドアを開けます。速度超過なしでベストを記録。XP対象外です。')}</p>
      <div class="hsr-list hsr-shinagawa">${rows(courses)}</div>`;
    return `<div class="hsr-stock" role="group" aria-label="${lobbyLabel.train}">
      ${TRAINS.thsr.map(t=>`<button type="button" data-hsr-train="${t.key}" aria-pressed="${t===TRAIN}">
        <img width="90" height="48" src="${painting('models/'+t.key)}" alt="">${t.name}${t.key==='n700st'?`<small>${L('試駕版','Preview','試乗版')}</small>`:''}${liIcon('check')}</button>`).join('')}
    </div>
    <p class="hsr-brief">${L('依 ATC 限速減速，停在標線前後 3 公尺內再開門。全程未超速才記錄最佳誤差，練習不計經驗值。',
      'Follow ATC limits and open the doors within 3 m of the mark. No speeding for a personal best. No XP.',
      'ATCの制限を守り、目標の前後3 m以内で停車してドアを開けます。速度超過なしでベストを記録。XP対象外です。')}</p>
    <div class="hsr-conditions">
      <div class="hsr-tabs" role="group" aria-label="${L('選擇停靠站','Choose a stop','停車駅を選択')}">
        <button type="button" data-stops="featured" aria-pressed="true">${L('精選','Picks','おすすめ')}</button>
        <button type="button" data-stops="all" aria-pressed="false">${L('全 9 站','All 9','全9駅')}</button>
      </div>
      <span>${ENV.name} · ${DIFF.name}</span>
    </div>
    <div class="hsr-list">${rows(featured)}</div>`;
  }
  function rows(list){
    return list.map(c=>`<button class="hsr-course" type="button" data-approach="${c.id}">
      ${print(c)}
      <span class="hsr-route">
        <span><b>${tokaido?c.scene:c.name}</b> <small class="hsr-distance">${c.km} km · ${Math.round(runTime(c)/60)} ${L('分','min','分')}</small></span>
        <small class="${tokaido?'hsr-speed-start':'hsr-scene'}">${tokaido?L('接手時速 ','Start at ','開始速度 ')+c.initial+' km/h':c.scene}</small>
        <span class="hsr-limits">ATC ${speeds(c)}</span>
        <small class="hsr-best" hidden></small>
      </span>${liIcon('play')}
    </button>`).join('');
  }
  function bind(area,dialog){
    const trains=area.querySelectorAll('[data-hsr-train]'), tabs=area.querySelectorAll('[data-stops]');
    const list=area.querySelector('.hsr-list');
    let all=false;
    const book=load('cabPractice',{});
    function refresh(){
      for(const b of trains)b.setAttribute('aria-pressed',b.dataset.hsrTrain===TRAIN.key);
      list.querySelectorAll('[data-approach]').forEach((b,i)=>{
        const value=best(book,selection(all)[i]), label=b.querySelector('.hsr-best');
        label.hidden=value==null;
        label.textContent=value==null?'':pb+' '+value.toFixed(2)+' m';
      });
    }
    for(const b of trains)b.onclick=()=>{
      if(b.dataset.hsrTrain===TRAIN.key)return;
      pickTrain(TRAINS.thsr.find(t=>t.key===b.dataset.hsrTrain));
      updateDeparture();
      refresh();
    };
    for(const b of tabs)b.onclick=()=>{
      if(b.getAttribute('aria-pressed')==='true')return;
      all=b.dataset.stops==='all';
      for(const tab of tabs)tab.setAttribute('aria-pressed',tab===b);
      list.toggleAttribute('data-all',all);
      list.innerHTML=rows(selection(all));
      refresh();
    };
    list.onclick=e=>{
      const b=e.target.closest('[data-approach]');
      if(!b)return;
      const c=selection(all).find(c=>c.id===Number(b.dataset.approach));
      if(c){dialog.close();launch({...c,all});}
    };
    refresh();
  }
  function begin(course){
    S.job.approach=course;
    S.job.passed=[];
    S.pos=course.start;
    S.v=course.initial/3.6;
    S.job.trace=[{pos:S.pos,kmh:course.initial,n:0}];
    // Use the same 12-second margin as the full THSR timetable.
    S.t=STATIONS[course.stop].arr-runTime(course)-12;
  }
  function step(prev){
    const j=S.job, kmh=S.v*3.6, limit=currentLimit();
    // Match the simulator's 1 km/h warning tolerance, including between ATC changes.
    const firstOver=!j.excess&&kmh>limit+1;
    if(firstOver)j.excess={limit,kmh,pos:S.pos};
    const z=j.approach.limits[j.passed.length];
    const crossing=z&&prev<z.s&&S.pos>=z.s;
    if(crossing)j.passed.push(kmh);
    // Sample in metres, not frames. Keep exact control points for review.
    const last=j.trace.at(-1), left=STATIONS[j.approach.stop].pos-S.pos;
    if(firstOver||crossing||S.pos-last.pos>=(left<100?2:50)||
      (last.n!==S.eff&&(S.pos-last.pos>=5||j.brakeAt===left)))
      j.trace.push({pos:S.pos,kmh,n:S.eff});
  }
  function cue(left){
    if(!nextUsable()||S.v<.3)return '';
    if(S.eff<0){
      if(left<300&&S.acc<-.05)
        return L('預估 ','Est. ','予測 ')+fmtErr(S.v*S.v/(-2*S.acc)-left);
      return L('減速中','Braking','減速中');
    }
    // Invert the same braking threshold used by the next-action button.
    // A later ATC step or the stop itself can require an earlier brake.
    const a=nxServiceDecel(brakingAt(TRAIN,1,rainLevel()))*nxBrakeStart;
    let gap=Infinity;
    for(const t of nxTargets()){
      if(t.d>left||t.v>=S.v||t.v&&.3+(S.v-t.v)*.4<a)continue;
      gap=Math.min(gap,t.d-S.v*nxBrakeLag()-(S.v*S.v-t.v*t.v)/(2*a));
    }
    if(!Number.isFinite(gap))return '';
    if(gap<=0)return L('開始煞車','Brake now','ブレーキ開始');
    return L('約 '+nxDist(gap)+' 後起煞','Brake in ~'+nxDist(gap),'制動まで約'+nxDist(gap));
  }
  function hud(){
    const {approach:c,passed,excess}=S.job, z=c.limits[passed.length];
    const left=STATIONS[c.stop].pos-S.pos;
    const status=z?nxDist(z.s-S.pos)+' → '+z.v+' km/h':L('停車目標','Stop target','停止目標')+' ±'+target+' m';
    const strip=$('tripStrip'), value='ATC|'+c.name+'|'+passed.length+'|'+!!excess;
    if(strip.dataset.value!==value){
      strip.dataset.value=value;
      strip.classList.remove('active');
      strip.innerHTML=`<b class="hsr-stage${excess?' hsr-over':''}">${excess?L('曾超速','Over limit','超過あり'):`<span>ATC </span>${passed.length}/${c.limits.length}`}</b><span></span><strong></strong>${liIcon('right')}`;
    }
    const hint=cue(left);
    if(strip.children[1].textContent!==status)strip.children[1].textContent=status;
    if(strip.children[2].textContent!==hint)strip.children[2].textContent=hint;
  }
  // One trace for the current run only. The personal best remains a scalar
  // so neither loading the game nor playing another run stores telemetry.
  function chart(){
    const {approach:c,trace,excess,brakeAt}=S.job;
    const end=STATIONS[c.stop].pos;
    const x=p=>clamp((p-c.start)/c.km,0,1000).toFixed(2);
    const y=v=>(315-v*300/LINE_MAX).toFixed(2);
    const path=trace.map(({pos,kmh})=>x(pos)+' '+y(kmh)).join(' L');
    const steps=[...new Set(LIMITS.flatMap(z=>[z.s,z.e]).filter(p=>p>c.start&&p<end))].sort((a,b)=>a-b)
      .map(p=>'H'+x(p)+' V'+y(sectionLimit(p,LIMITS,LINE_MAX))).join(' ');
    const focus=excess?.pos??(brakeAt!=null?end-brakeAt:trace.at(-1).pos);
    const index=brakeAt==null&&!excess?trace.length-1:Math.max(0,trace.findIndex(pt=>pt.pos>=focus));
    return `<figure class="hsr-chart">
      <figcaption>
        <b>${L('拖曳回看','Drag to review','ドラッグで確認')}</b>
        <span>${L('車速','Speed','速度')}</span><span>ATC</span>
      </figcaption>
      <div class="hsr-scope">
        <svg aria-hidden="true" viewBox="0 0 1000 315" preserveAspectRatio="none">
          <path class="hsr-grid" d="M0 15H1000M0 115H1000M0 215H1000M0 315H1000"/>
          <path class="hsr-fill" d="M${path}V315H0Z"/>
          <path class="hsr-speed" d="M${path}"/>
          <path class="hsr-atc" d="M0 ${y(sectionLimit(c.start,LIMITS,LINE_MAX))}${steps}H1000"/>
          ${excess?`<path class="hsr-fault" d="M${x(excess.pos)} 0V315"/>`:''}
        </svg>
        <i aria-hidden="true"></i>
        <input type="range" id="hsrReview" min="0" max="${trace.length-1}" step="1" value="${index}"
          aria-label="${L('拖曳查看車速與檔位','Scrub speed and notch history','速度とノッチを確認')}">
      </div>
      <output for="hsrReview"></output>
    </figure>`;
  }
  function bindChart(){
    const {approach:c,trace}=S.job;
    const range=$('hsrReview'), scope=range.parentElement, graph=range.closest('figure'), output=graph.querySelector('output');
    const read=index=>{
      const {pos,kmh,n}=trace[index], left=STATIONS[c.stop].pos-pos;
      const where=left>=0?L('距站 ','To stop ','残り ')+nxDist(left):fmtErr(-left);
      const value=where+' · '+kmh.toFixed(1)+' km/h · '+nLabel(n);
      output.textContent=value;
      range.setAttribute('aria-valuetext',value);
      graph.style.setProperty('--at',clamp((pos-c.start)/c.km/10,0,100)+'%');
      graph.style.setProperty('--speed',(315-kmh*300/LINE_MAX)/3.15+'%');
    };
    // Samples are denser close to the marker. Map finger position by
    // distance, but allow keyboard arrows to visit every recorded sample.
    const seek=e=>{
      const box=range.getBoundingClientRect(), pos=c.start+(e.clientX-box.left)/box.width*c.km*1000;
      let i=trace.findIndex(pt=>pt.pos>=pos);
      if(i<0)i=trace.length-1;
      if(i>0&&pos-trace[i-1].pos<trace[i].pos-pos)i--;
      range.value=i;
      read(i);
    };
    range.oninput=()=>read(range.valueAsNumber);
    // The range handles keyboard and assistive input only. Its native touch
    // behaviour would overwrite distance-based seeks with linear indices.
    scope.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      e.preventDefault();
      range.focus({preventScroll:true});
      scope.setPointerCapture(e.pointerId);
      seek(e);
    };
    scope.onpointermove=e=>{if(scope.hasPointerCapture(e.pointerId))seek(e);};
    read(range.valueAsNumber);
  }
  function report(final=false){
    const {approach:c,passed,excess}=S.job;
    return `<div class="hsr-report"><b>${TRAIN.name} · ${c.name} · ATC</b>
      <div class="hsr-checkpoints">${c.limits.map((z,i)=>{
        const speed=passed[i], state=speed==null?'':speed>z.v+1?'miss':'hit';
        return `<span class="${state}"><small>${z.v} km/h</small><b>${state?(state==='hit'?'✓ ':'× ')+speed.toFixed(1):'—'}</b></span>`;
      }).join('')}</div>
      ${excess?`<small class="hsr-over">${L('首次超速','First overspeed','最初の速度超過')} · ${nxDist(STATIONS[c.stop].pos-excess.pos)} · ${excess.kmh.toFixed(1)} / ${excess.limit} km/h</small>`:''}
      ${final?chart():''}
    </div>`;
  }
  function finish(r){
    const {approach:c,passed,excess,brakeAt}=S.job;
    S.job.trace.push({pos:S.pos,kmh:S.v*3.6,n:S.eff});
    const clean=!r.miss&&!excess&&passed.length===c.limits.length;
    const hit=clean&&Math.abs(r.err)<=target;
    const book=load('cabPractice',{}), prev=best(book,c);
    if(clean&&(prev==null||Math.abs(r.err)<prev)){
      book[key(c)]=Math.abs(r.err);
      save('cabPractice',book);
    }
    const record=best(book,c), list=selection(c.all), i=list.findIndex(x=>x.id===c.id), next=list[i+1];
    const heading=r.miss?L('過站','Missed stop','通過'):hit?L('挑戰成功','On target','チャレンジ成功'):L('再試一次','Try again','再挑戦');
    const tip=excess?L('下次提早減速，在限速切換前降到目標速度。','Brake sooner to reach the next limit before it changes.','次の制限速度に入る前に減速しましょう。'):
      r.miss||r.err>target?L('試著早一點煞車。','Brake a little earlier.','少し早めにブレーキを。'):
      r.err< -target?L('接近停車標時，試著鬆一檔煞車。','Ease off a notch near the stop board.','停止位置の手前でブレーキを一段緩めましょう。'):
      L('全程遵守速限，停車誤差在 3 公尺內。','Within 3 m, with no speeding.','速度超過なし、停止誤差3 m以内です。');
    ovCard.innerHTML=`<header class="hsr-postcard"><div><p class="eyebrow">${title}</p><h2>${heading}</h2></div>${print(c)}</header>
      ${report(true)}${stopPlot(r,target)}<p>${tip}</p>
      <div class="hsr-conditions"><span>${L('首次煞車','First brake','制動開始')} · ${brakeAt==null?'—':Math.round(brakeAt)+' m'}</span>
        <span>${pb} · ${record==null?'—':record.toFixed(2)+' m'}</span></div>
      <div class="hsr-actions">
        <button class="btn door big" id="repeatPractice">${L('再開一次','Retry','もう一度')} · ${c.name}</button>
        ${next?`<button class="btn" id="nextPractice">${L('下一關','Next','次へ')} · ${tokaido?next.scene:next.name}</button>`:''}
      </div>
      <button class="btn" id="ovTitle">${lobbyLabel.go}</button>${supportHTML()}`;
    bindChart();
    $('repeatPractice').onclick=()=>launch(c);
    if(next)$('nextPractice').onclick=()=>launch({...next,all:c.all});
    $('ovTitle').onclick=()=>{S=fresh();showOverlay('title');};
    $('repeatPractice').focus({preventScroll:true});
  }
  return {title,duration,button,panel,bind,brief,begin,step,hud,report,finish};
}
