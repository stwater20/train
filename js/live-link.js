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
  if(!['drive','ride','film'].includes(mode)||!/^\d{1,5}$/.test(at)||+at>=86400||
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
  return {mode,src,run,index,at:+at,part:+part/1000,replay:p.get('replay')==='1'};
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
  const {mode,run,src,index,at,part,replay}=trip, auto=mode!=='drive';
  const title=src==='trtc'?ROUTE.name:(THSR?L('高鐵','THSR','台湾高鉄'):L('臺鐵','TRA','台湾鉄道'))+' '+run;
  const label=mode==='ride'?L('搭乘列車','Ride','乗車'):auto?L('電影模式','Cinema','シネマ'):L('開始駕駛','Drive','運転開始');
  const segment=stName(STATIONS[index])+' → '+stName(STATIONS[index+1]);
  const dialog=document.createElement('dialog');
  dialog.id='liveBoarding';
  dialog.className='card';
  dialog.style.cssText='width:min(460px,92vw);max-height:88dvh;overflow:auto;color:var(--ink);margin:auto';
  dialog.setAttribute('aria-labelledby','liveHeading');
  const map=LANG_PATH[LANG]+'live/'+(replay?'?t='+fmtClock(at).slice(0,5):'')+
    (src==='trtc'?'#st-trtc-'+STATIONS[0].code:'#'+src+'-'+run);
  const source=replay?L('時刻表回放','Timetable playback','時刻表再生'):L('地圖推估','Map estimate','地図の推定位置');
  dialog.innerHTML=`
    <p class="eyebrow">${source} · ${fmtClock(at)} · ${title}</p>
    <h2 id="liveHeading">${segment}</h2>
    <progress style="width:100%;accent-color:var(--amber)" max="1000" value="${Math.round(part*1000)}" aria-label="${segment}"></progress>
    <p>${L('從推估位置出發，使用遊戲車型與各站停靠時刻。途中不再同步實車，這趟不會計入成績。','Start at the estimated position using a simulated train and all-stops timetable. No further live updates or career rewards.','推定位置からゲームの車両・各駅停車ダイヤで出発します。以降の実車との同期や成績の記録はありません。')}</p>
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
    S.sig=signalAhead(S.pos,null);
    S.t=Math.round(a.dep+(b.arr-a.dep)*part);
    BASE_CLOCK=(at-S.t+86400)%86400;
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
  ovCard.innerHTML=`<p class="eyebrow">${S.liveTrip.title} · ${fmtClock(BASE_CLOCK+S.t)}</p>
    <h2>${L('模擬行程結束','Simulation complete','シミュレーション終了')}</h2>
    <p>${L('此段體驗不計入成績。','This run did not affect your career.','この体験は成績に反映されません。')}</p>
    <div class="btnrow"><a class="btn" href="${lobbyURL(LANG)}">${L('回首頁','Home','ホーム')}</a>
    <a class="btn door" href="${S.liveTrip.map}">${L('回到地圖','Back to map','地図に戻る')}</a></div>
    ${supportHTML()}`;
}
