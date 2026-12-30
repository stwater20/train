/* 短程高鐵練習沿用全線里程、坡度與車內限速。每次重新進站只重設這一趟的紀錄。 */
'use strict';
function createThsrApproach(){
  const title=L('300 km/h 進站挑戰','300 km/h challenge','300 km/h 停車チャレンジ');
  const target=3;
  // With the driving hints, seconds from takeover to opening the doors on dry and wet rails.
  const courses=[
    [3,12,[293,318],L('台地埤塘','Plateau ponds','台地のため池')],
    [8,13,[302,327],L('跨河拱橋','River arches','川を渡るアーチ橋')],
    [11,16,[374,392],L('終點站穹頂','Terminal canopy','終着駅の大屋根')]
  ].map(([stop,km,seconds,scene])=>{
    const station=STATIONS[stop], start=station.pos-km*1000;
    const limits=LIMITS.filter(z=>z.s>start&&z.s<station.pos&&z.v<sectionLimit(z.s-1,LIMITS,LINE_MAX));
    return {stop,start,km,seconds,scene,limits,name:stName(station)};
  });
  const runTime=c=>c.seconds[ENV.rain?1:0];
  function duration(){
    const minutes=courses.map(c=>Math.round(runTime(c)/60));
    const range=Math.min(...minutes)+'–'+Math.max(...minutes);
    return L('約 '+range+' 分鐘',range+' min','約'+range+'分');
  }
  const key=c=>practiceKey(c.stop)+'/atc';
  const best=(book,c)=>{
    const n=book[key(c)];
    return Number.isFinite(n)&&n>=0&&n<=15?n:null;
  };
  const pb=L('最佳誤差','Best error','最小誤差');
  const speeds=c=>c.limits.map(z=>z.v).join(' → ')+' km/h';
  const brief=c=>c.name+' · ATC '+speeds(c)+' · ±'+target+' m';
  const launch=c=>startGame(false,{mode:'practice',stop:c.stop,approach:c});
  const print=c=>`<img src="${new URL('art/thsr/'+STATIONS[c.stop].en.toLowerCase()+'.svg'+artVersion,siteRoot).href}" alt="" width="240" height="144">`;

  function button(){
    return `<button type="button" class="hsr-launch" data-dialog="approach" aria-haspopup="dialog">
      ${liIcon('diff')}<b>${title}</b><small id="approachTime">${duration()}</small>${liIcon('right')}
    </button>`;
  }
  function panel(){
    return `<div class="hsr-stock" role="group" aria-label="${lobbyLabel.train}">
      ${TRAINS.thsr.map(t=>`<button type="button" data-hsr-train="${t.key}" aria-pressed="${t===TRAIN}">
        <img width="90" height="48" src="${painting('models/'+t.key)}" alt="">${t.name}${liIcon('check')}</button>`).join('')}
    </div>
    <p class="hsr-brief">${L('從 300 km/h 減速，停在標線前後 3 公尺內再開門。全程沒超速才記錄最佳誤差。練習不計經驗值。',
      'Slow from 300 km/h, stop within 3 m and open the doors. Stay within speed limits to set a personal best. No XP.',
      '時速300 kmから減速し、目標の前後3 m以内で停車してドアを開けます。速度超過なしでベストを記録。XP対象外です。')}</p>
    <div class="hsr-conditions"><b>${L('選擇停靠站','Choose a stop','停車駅を選択')}</b><span>${ENV.name} · ${DIFF.name}</span></div>
    ${courses.map(c=>`<button class="hsr-course" type="button" data-approach="${c.stop}">
      ${print(c)}
      <span class="hsr-route">
        <span><b>${c.name}</b> <small class="hsr-distance">${c.km} km</small></span>
        <small class="hsr-scene">${c.scene}</small>
        <span class="hsr-limits">ATC ${speeds(c)}</span>
        <small class="hsr-best" hidden></small>
      </span>${liIcon('play')}
    </button>`).join('')}`;
  }
  function bind(area,dialog){
    const trains=area.querySelectorAll('[data-hsr-train]'), rows=area.querySelectorAll('[data-approach]');
    const book=load('cabPractice',{});
    function refresh(){
      for(const b of trains)b.setAttribute('aria-pressed',b.dataset.hsrTrain===TRAIN.key);
      rows.forEach((b,i)=>{
        const value=best(book,courses[i]), label=b.querySelector('.hsr-best');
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
    rows.forEach((b,i)=>b.onclick=()=>{dialog.close();launch(courses[i]);});
    refresh();
  }
  function begin(course){
    S.job.approach=course;
    S.job.passed=[];
    S.pos=course.start;
    S.v=LINE_MAX/3.6;
    // Use the same 12-second margin as the full THSR timetable.
    S.t=STATIONS[course.stop].arr-runTime(course)-12;
  }
  function step(prev){
    const j=S.job, kmh=S.v*3.6, limit=currentLimit();
    // Match the simulator's 1 km/h warning tolerance, including between ATC changes.
    if(!j.excess&&kmh>limit+1)j.excess={limit,kmh};
    const z=j.approach.limits[j.passed.length];
    if(z&&prev<z.s&&S.pos>=z.s)j.passed.push(kmh);
  }
  function hud(){
    const {approach:c,passed,excess}=S.job, z=c.limits[passed.length];
    const d=z?z.s-S.pos:STATIONS[S.next].pos-S.pos;
    const dist=d>=1000?(d/1000).toFixed(1)+' km':Math.max(0,Math.ceil(d/10)*10)+' m';
    const status=z?dist+' → '+z.v+' km/h':L('停車目標','Stop target','停止目標')+' ±'+target+' m';
    const strip=$('tripStrip'), value='ATC|'+c.name+'|'+status+'|'+!!excess;
    if(strip.dataset.value===value)return;
    strip.dataset.value=value;
    strip.classList.remove('active');
    strip.innerHTML=`<b>${c.name} · ATC</b><span>${status}</span>${excess?'<b class="hsr-over">'+L('曾超速','Speed violation','速度超過あり')+'</b>':''}${liIcon('right')}`;
  }
  function report(){
    const {approach:c,passed,excess}=S.job;
    return `<div class="hsr-report"><b>${TRAIN.name} · ${c.name} · ATC</b>
      <div>${c.limits.map((z,i)=>{
        const speed=passed[i], state=speed==null?'':speed>z.v+1?'miss':'hit';
        return `<span class="${state}"><small>${z.v} km/h</small><b>${state?(state==='hit'?'✓ ':'× ')+speed.toFixed(1):'—'}</b></span>`;
      }).join('')}</div>
      ${excess?`<small class="hsr-over">${L('首次超速','First overspeed','最初の速度超過')} · ${excess.kmh.toFixed(1)} / ${excess.limit} km/h</small>`:''}
    </div>`;
  }
  function finish(r){
    const {approach:c,passed,excess,brakeAt}=S.job;
    const clean=!r.miss&&!excess&&passed.length===c.limits.length;
    const hit=clean&&Math.abs(r.err)<=target;
    const book=load('cabPractice',{}), prev=best(book,c);
    if(clean&&(prev==null||Math.abs(r.err)<prev)){
      book[key(c)]=Math.abs(r.err);
      save('cabPractice',book);
    }
    const record=best(book,c), next=courses[courses.indexOf(c)+1];
    const heading=r.miss?L('過站','Missed stop','通過'):hit?L('挑戰成功','On target','チャレンジ成功'):L('再試一次','Try again','再挑戦');
    const tip=excess?L('下次提早減速，在限速切換前降到目標速度。','Brake sooner to reach the next limit before it changes.','次の制限速度に入る前に減速しましょう。'):
      r.miss||r.err>target?L('試著早一點煞車。','Brake a little earlier.','少し早めにブレーキを。'):
      r.err< -target?L('接近停車標時，試著鬆一檔煞車。','Ease off a notch near the stop board.','停止位置の手前でブレーキを一段緩めましょう。'):
      L('全程遵守速限，停車誤差在 3 公尺內。','Within 3 m, with no speeding.','速度超過なし、停止誤差3 m以内です。');
    ovCard.innerHTML=`<header class="hsr-postcard"><div><p class="eyebrow">${title}</p><h2>${heading}</h2></div>${print(c)}</header>
      ${report()}${stopPlot(r,target)}<p>${tip}</p>
      <div class="hsr-conditions"><span>${L('首次煞車','First brake','制動開始')} · ${brakeAt==null?'—':Math.round(brakeAt)+' m'}</span>
        <span>${pb} · ${record==null?'—':record.toFixed(2)+' m'}</span></div>
      <button class="btn door big" id="repeatPractice">${L('再開一次','Retry','もう一度')} · ${c.name}</button>
      ${next?`<button class="btn" id="nextPractice">${L('下一關','Next','次へ')} · ${next.name}</button>`:''}
      <button class="btn" id="ovTitle">${lobbyLabel.go}</button>${supportHTML()}`;
    $('repeatPractice').onclick=()=>launch(c);
    if(next)$('nextPractice').onclick=()=>launch(next);
    $('ovTitle').onclick=()=>{S=fresh();showOverlay('title');};
    $('repeatPractice').focus({preventScroll:true});
  }
  return {title,duration,button,panel,bind,brief,begin,step,hud,report,finish};
}
