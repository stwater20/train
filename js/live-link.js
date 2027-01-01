/* One snapshot from /live/. The simulator never polls the train feed or accepts
   scores, train unlocks, arbitrary coordinates or physics from the URL. */
'use strict';
function liveSnapshot(search){
  const p=new URLSearchParams(search);
  const keys=['live','src','run','from','to','part','at','replay'];
  if(ROUTE.metro)keys.push('line','start','end');
  if(TRA_LINE&&ROUTE.extended){
    if(p.get('extended')!=='1'||p.get('from')!=='6220'||p.get('to')!=='6210')return null;
    keys.push('extended');
  }
  if(!keys.every(k=>p.getAll(k).length===1)||[...p.keys()].some(k=>!keys.includes(k)&&!/^utm_|^_gl$/.test(k)))return null;
  const mode=p.get('live'), src=p.get('src'), run=p.get('run');
  const from=p.get('from'), to=p.get('to'), at=p.get('at'), part=p.get('part');
  if(!['drive','ride','film','challenge'].includes(mode)||!/^\d{1,5}$/.test(at)||+at>=86400||
    !/^\d{1,3}$/.test(part)||!/^([01])$/.test(p.get('replay')))return null;
  let index;
  if(ROUTE.metro){
    if(src!=='trtc'||ROUTE.invalid||ROUTE.planned||!/^(BR|BL|R|G|O)$/.test(run)||
      ![run.toLowerCase(),...(run==='R'?['r22a']:run==='G'?['g03a']:[])].includes(ROUTE.metro)||
      STATIONS[0].code!==from||STATIONS[1]?.code!==to||p.get('end')!==STATIONS.at(-1).code)return null;
    index=0;
  }else{
    const stops=THSR&&src==='thsr'?['0990','1000','1010','1020','1030','1035','1040','1043','1047','1050','1060','1070']:
      ROUTE.key==='hualien'&&src==='tra'?['7000','6250','6240','6230','6220',...(ROUTE.extended?['6210']:[])]:null;
    if(!stops||!/^\d{1,6}$/.test(run))return null;
    index=stops.indexOf(from);
    if(index<0||stops[index+1]!==to||!STATIONS[index+1])return null;
  }
  const trip={mode,src,run,index,at:+at,part:+part/1000,replay:p.get('replay')==='1'};
  if(mode==='challenge'){
    // Only the timing from the same tab's map can create a one-stop event.
    // A pasted URL never supplies a target, a score or a record.
    let ticket;
    try{ticket=JSON.parse(sessionStorage.getItem('live-race-ticket'));}catch{return null;}
    if(src==='trtc'||!ticket||ticket.day!==liveRaceDay()||
      ticket.signature!==[src,run,from,to,part,at,p.get('replay')].join('/'))return null;
    const {duration,elapsed}=ticket;
    if(!Number.isInteger(duration)||duration<60||duration>7200||
       !Number.isInteger(elapsed)||elapsed<0||elapsed>duration-30||
       Math.abs(liveRaceFraction(elapsed/duration)-trip.part)>.002)return null;
    trip.race={duration,elapsed,day:ticket.day};
  }
  return trip;
}

// Mirror the map's easing on this one timetable leg. The simulated clock
// drives both markers: pausing or fast-forwarding never changes the gap.
const liveRaceDay=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
const liveRaceFraction=f=>f-.55*Math.sin(2*Math.PI*f)/(2*Math.PI);
function liveRaceHud(race){
  const a=STATIONS[S.next-1].pos,b=STATIONS[S.next].pos;
  const t=clamp(1-(race.target-S.t)/race.duration,0,1);
  const pos=a+(b-a)*liveRaceFraction(t);
  const gap=Math.round(S.pos-pos),abs=Math.abs(gap);
  const text=(gap>0?'+':gap<0?'−':'')+(abs<1000?abs+'m':(abs/1000).toFixed(1)+'km');
  const score=$('score');
  if(score.textContent!==text)score.textContent=text;
  if(race.marker?.isConnected)race.marker.style.left=100*pos/END+'%';
}
function liveRaceResult(trip){
  const log=S.log[0],race=trip.race;
  race.marker?.remove();
  $('score').previousElementSibling.textContent=race.oldLabel;
  if(!log||log.miss)return '<p>'+L('未停靠，這次沒有得分。','No station stop. No score.','停車できなかったため、今回は得点なしです。')+'</p>';
  const seconds=Math.round(log.late),penalty=Math.round(Object.values(S.pens).reduce((a,b)=>a+b,0));
  const accuracy=Math.max(0,50-Math.round(Math.abs(log.err)*5));
  const timing=Math.max(0,50-Math.abs(seconds));
  const score=Math.max(0,accuracy+timing-penalty);
  let best;
  try{
    const old=JSON.parse(localStorage.getItem('live-race-best')||'null');
    best=old?.day===race.day && Number.isInteger(old.score) && old.score>score && old.score<=100?old:{day:race.day,run:trip.run,src:trip.src,score};
    localStorage.setItem('live-race-best',JSON.stringify(best));
  }catch{best=null;}
  const gap=seconds===0?L('準點','On time','定刻'):
    seconds>0?L('晚 ','Late by ','遅れ ')+seconds+' s':L('早 ','Early by ','早着 ')+(-seconds)+' s';
  return `<p class="eyebrow">${L('今日班次挑戰','Today’s timetable challenge','本日のダイヤチャレンジ')}</p>
    <h2 id="liveRaceScore">${score} / 100</h2>
    <p>${gap} · ${fmtErr(log.err)}<br>${L('準點','Timing','定時')} ${timing} / 50 · ${L('停準','Precision','停止精度')} ${accuracy} / 50 · ${L('扣分','Penalties','減点')} ${penalty}</p>
    ${best?'<p>'+L('今日最高','Today’s best','本日最高')+' '+best.score+' / 100</p>':''}`;
}

// Opt-in forecast for fixed rail regions, never the passenger's location. The
// URL, train number and journey time are not sent. Cache failures too.
async function liveRain(snapshot){
  const city=PINGXI?'25.03,121.77':TRA_LINE?'23.96,121.57':!THSR||snapshot.index<3?'25.04,121.52':
    snapshot.index<5?'24.80,120.97':snapshot.index<8?'24.14,120.68':'22.99,120.21';
  const [lat,lon]=city.split(','), key='railRain:'+city, now=Date.now();
  try{
    const cached=JSON.parse(localStorage.getItem(key));
    if(cached?.expires>now&&[true,false,null].includes(cached.wet))return cached.wet;
  }catch{}
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),2600);
  let wet=null, expires=now+15*60000;
  try{
    const response=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+lat+'&lon='+lon,
      {credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,redirect:'error'});
    if(!response.ok)throw new Error();
    const rows=(await response.json()).properties.timeseries;
    const row=rows.find(r=>Math.abs(Date.parse(r.time)-now)<3600000);
    const mm=row?.data?.next_1_hours?.details?.precipitation_amount;
    if(!Number.isFinite(mm)||mm<0)throw new Error();
    wet=mm>0;
    expires=Math.max(now+3600000,Date.parse(response.headers.get('expires'))||0);
  }catch{}finally{clearTimeout(timer);}
  try{localStorage.setItem(key,JSON.stringify({wet,expires}));}catch{}
  return wet;
}

function startLiveLink(){
  if(!new URLSearchParams(location.search).has('live')||S.phase!=='title'||loadingCab||OG_MODE)return;
  const trip=liveSnapshot(location.search);
  if(!trip){
    toast(L('班次或路段無效，請重新選車','Invalid train or section. Select a train again.','列車または区間が無効です。もう一度お選びください。'));
    return;
  }
  const {mode,run,src,index,at,part,replay,race}=trip, auto=mode==='ride'||mode==='film';
  const title=src==='trtc'?ROUTE.name:(THSR?L('高鐵','THSR','台湾高鉄'):L('臺鐵','TRA','台湾鉄道'))+' '+run;
  const label=race?L('開始挑戰','Start challenge','挑戦開始'):mode==='ride'?L('搭乘列車','Ride','乗車'):auto?L('電影模式','Cinema','シネマ'):L('開始駕駛','Drive','運転開始');
  const segment=stName(STATIONS[index])+' → '+stName(STATIONS[index+1]);
  const dialog=document.createElement('dialog');
  dialog.id='liveBoarding';
  dialog.className='card';
  dialog.style.cssText='width:min(460px,92vw);max-height:88dvh;overflow:auto;color:var(--ink);margin:auto';
  dialog.setAttribute('aria-labelledby','liveHeading');
  const map=LANG_PATH[LANG]+'live/'+(replay?'?t='+fmtClock(at).slice(0,5):'')+
    (src==='trtc'?'#st-trtc-'+STATIONS[0].code:'#'+src+'-'+run);
  const source=race?L('今日班次挑戰','Today’s timetable challenge','本日のダイヤチャレンジ'):replay?L('時刻表回放','Timetable playback','時刻表再生'):L('地圖推估','Map estimate','地図の推定位置');
  dialog.innerHTML=`
    <p class="eyebrow">${source} · ${fmtClock(at)} · ${title}</p>
    <h2 id="liveHeading">${segment}</h2>
    <progress style="width:100%;accent-color:var(--amber)" max="1000" value="${Math.round(part*1000)}" aria-label="${segment}"></progress>
    ${race?`<p><strong>${L('目標到站','Target arrival','目標到着')} ${fmtClock((at+race.duration-race.elapsed)%86400)}</strong></p>
    <p>${L('依今日班表與出發時可用的誤點估算對手進度，途中不再同步。差距為正代表領先。請在下一站停妥開門，準點和停準各占 50 分，違規扣分。成績單獨保存在本機。','Race a timetable estimate frozen at entry, including available delays. A positive distance means you lead. Open the doors at the next stop. Timing and precision are worth 50 each, minus penalties. Separate local score.','当日の時刻表と開始時の遅れに基づく推定位置と競います。＋は先行。次の駅で停車し、ドアを開けます。定時と停止精度が各50点、違反は減点。記録は端末内に別途保存します。')}</p>`:`<p>${L('從推估位置出發，使用遊戲車型與各站停靠時刻。途中不再同步實車，這趟不會計入成績。','Start at the estimated position using a simulated train and all-stops timetable. No further live updates or career rewards.','推定位置からゲームの車両・各駅停車ダイヤで出発します。以降の実車との同期や成績の記録はありません。')}</p>`}
    ${replay?'':`<label><input type="checkbox" id="liveForecast"> ${L('套用沿線地區降雨預報','Use the regional rain forecast','沿線地域の降雨予報を反映')}</label>
    <small>${L('開啟後以沿線城市查詢，氣象服務會接收 IP，不使用你的定位。','The provider receives your IP and a fixed city on the route, never your GPS location.','有効にすると気象サービスにIPと沿線の都市を送信します。現在地は取得しません。')}
    <a href="https://api.met.no/doc/locationforecast/HowTO" target="_blank" rel="noopener noreferrer">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></small>`}
    <div class="btnrow"><a class="btn" href="${map}">${L('回到地圖','Back to map','地図に戻る')}</a>
    <button class="btn door big" type="button" id="liveStart">${label}</button></div>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.showModal();
  const button=$('liveStart');
  button.focus();
  button.onclick=async()=>{
    if(button.disabled||loadingCab||S.phase!=='title')return;
    if(race && race.day!==liveRaceDay()){
      button.disabled=true;
      button.textContent=L('日期已變，請回地圖重新選車','New day. Return to the map.','日付が変わりました。地図で再選択してください。');
      return;
    }
    button.disabled=true;
    const forecast=!!$('liveForecast')?.checked;
    button.textContent=L('準備中…','Preparing…','準備中…');
    const rain=forecast?await liveRain(trip):null;
    if(!dialog.open||S.phase!=='title'||loadingCab)return;
    dialog.close();
    const previous=ENV, oldClock=BASE_CLOCK;
    const time=at<5*3600||at>=19*3600?'night':at>=17*3600?'dusk':'morning';
    ENV=rain?ENVS.rain:ENVS[time];
    await startGame(false,{mode:auto?'tour':'regular',ride:mode==='ride',film:mode==='film',liveLink:true});
    if(!S.liveLink){ENV=previous;return;}
    const a=STATIONS[index], b=STATIONS[index+1];
    S.liveTrip={...trip,title,map};
    if(auto){
      // Tour exit returns to the same lobby without a reload. Restore its
      // time, weather and train label before another ordinary run.
      $('tourExit').addEventListener('click',()=>{
        if(S.film)scenic.end();
        ENV=previous;
        BASE_CLOCK=oldClock;
        buildSchedule(DIFF.timeK,TRAIN,ENV);
        applyEnv();
        setCabDescription();
      },{once:true,capture:true});
    }
    S.next=index+1;
    S.pos=a.pos+(b.pos-a.pos)*part;
    S.lead=null;
    // Don't report an impact with a random event behind the starting
    // position. Keep the one-stop trial repeatable on each retry.
    if(race || S.obs && S.obs.c<S.pos+820)S.obs=null;
    S.sig=signalAhead(S.pos,null);
    S.t=Math.round(a.dep+(b.arr-a.dep)*part);
    BASE_CLOCK=(at-S.t+86400)%86400;
    if(race){
      race.target=S.t+race.duration-race.elapsed;
      const meter=$('score').previousElementSibling;
      race.oldLabel=meter.textContent;
      meter.textContent=L('差距','Gap','差');
      race.marker=document.createElement('div');
      race.marker.id='liveRaceMarker';
      race.marker.title=L('班次推估位置','Timetable position','推定位置');
      race.marker.style.cssText='position:absolute;top:50%;width:9px;height:9px;background:#60e1dc;border:1px solid #091f29;border-radius:50%;transform:translate(-50%,-50%);z-index:2;pointer-events:none';
      $('route').querySelector('.rail').append(race.marker);
      liveRaceHud(race);
    }
    if(part>0){
      S.depOK=true;
      S.depHold=0;
      S.notch=S.eff=0;
      // Conservative coasting entry, accounting for the next platform and
      // lower speed codes. Never infer a real train's speed from a snapshot.
      let v=Math.min(currentLimit()*.75/3.6,Math.sqrt(.48*(b.pos-S.pos)),Math.sqrt(.8*(S.pos-a.pos)));
      for(const zone of LIMITS)if(zone.s>S.pos)v=Math.min(v,Math.sqrt((zone.v/3.6)**2+.48*(zone.s-S.pos)));
      S.v=v;
      renderLever();
    }
    if(S.film&&$('filmStation')){
      $('filmStation').value=String(index);
      $('filmStation').hidden=true;
      if($('filmTrip'))$('filmTrip').hidden=true;
      if($('filmLoop'))$('filmLoop').checked=false;
      document.querySelector('.scenic .film-info b').textContent=title+' · '+source;
    }
    $('hSub').title=$('hSub').textContent=title+' · '+segment+' · '+source;
    const status=forecast&&rain===null?L('無法取得預報，依時段模擬','Forecast unavailable. Using time of day.','予報を取得できないため、時間帯を反映します。'):
      rain?L('預報有雨','Rain forecast','雨予報'):source;
    toast(title+' · '+status);
  };
}

function finishLiveLink(){
  tutStop();
  if(S.tour)tourStop();
  setPlaying(false);S.phase='end';S.doors=false;
  ov.hidden=false;curOv='liveEnd';
  ov.classList.remove('is-title');document.body.classList.remove('menu');
  ovCard.className='card';
  const race=S.liveTrip.race;
  ovCard.innerHTML=`<p class="eyebrow">${S.liveTrip.title} · ${fmtClock(BASE_CLOCK+S.t)}</p>
    ${race?liveRaceResult(S.liveTrip):`<h2>${L('模擬行程結束','Simulation complete','シミュレーション終了')}</h2>
    <p>${L('此段體驗不計入成績。','This run did not affect your career.','この体験は成績に反映されません。')}</p>`}
    <div class="btnrow"><a class="btn" href="${lobbyURL(LANG)}">${L('回首頁','Home','ホーム')}</a>
    ${race&&race.day===liveRaceDay()?`<button type="button" class="btn" id="liveRaceRetry">${L('再試一次','Retry','再挑戦')}</button>`:''}
    <a class="btn door" href="${S.liveTrip.map}">${L('回到地圖','Back to map','地図に戻る')}</a></div>
    ${supportHTML()}`;
  if($('liveRaceRetry'))$('liveRaceRetry').onclick=()=>location.reload();
}
