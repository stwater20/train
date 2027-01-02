/* The duty desk never uploads journeys or photographs. The daily rotation uses
   Taiwan time so a shared duty has the same assignment in every locale. */
'use strict';
const runBook=(()=>{
  const dayKey=()=>Math.floor((Date.now()+8*3600000)/86400000);
  const date=d=>new Date(d*86400000).toISOString().slice(0,10);
  const names=[L('大雨慢行','Rain restriction','大雨徐行'),L('前車延誤','Delayed train ahead','先行列車遅延'),L('途中臨停','Unscheduled stop','臨時停車')];
  const tabs=[L('每日勤務','Daily duty','本日の乗務'),L('停車榜','Precision','停止精度'),L('行車回放','Replay','運転記録'),L('攝影圖鑑','Photos','写真帳')];
  ACHS.push(
    {id:'firstDuty',icon:'📅',name:L('今日值勤','On duty','本日の乗務'),desc:L('完成一趟每日勤務，全站停靠並完成事件處置','Handle the incident and serve every stop on a daily duty','本日の乗務で全駅に停車し、事象に対応する')},
    {id:'weekDuty',icon:'📆',name:L('一週輪班','Seven shifts','一週間の乗務'),desc:L('連續七天完成每日勤務','Complete seven daily duties in a row','7日連続で本日の乗務を達成する'),prog:()=>[Math.min(7,streak()),7]},
    {id:'fengtian',icon:'🌾',name:L('縱谷稻浪','Valley rice fields','縦谷の田園'),desc:L('手動駕駛花東延駛班次，全站停靠至豐田','Drive to Fengtian, serving every station','花東線の延長運転で豊田まで全駅に停車する')},
    {id:'komagome',icon:'🌸',name:L('駒込之春','Spring in Komagome','駒込の春'),desc:L('手動駕駛山手線延駛班次，全站停靠至駒込','Drive to Komagome, serving every station','山手線の延長運転で駒込まで全駅に停車する')}
  );
  const dayList=()=>load('cabDutyDays',[]).filter(n=>Number.isSafeInteger(n)&&n>0&&n<=dayKey());
  const routeId=()=>recordRoute+(ROUTE.extended?'+':'');
  const href=(key,ext=false)=>lobbyURL(LANG,key)+(ext?'?extended=1':'');
  function assignment(){
    const day=dayKey();
    const routes=ROUTE_KEYS.filter(k=>!ROUTES[k].metro);
    const key=routes[day%routes.length],route=ROUTES[key];
    const weather=route.envs.filter(k=>!['golden','first','dawn'].includes(k));
    const trains=lineFleets[key].filter(t=>!t.req);
    const cycle=Math.floor(day/routes.length);
    const event=(day+cycle)%3;
    return {day,key,route,event,train:trains[cycle%trains.length],env:event===0?(weather.includes('rain')?'rain':'showers'):weather[(cycle+day)%weather.length]};
  }
  const done=()=>dayList().includes(dayKey());
  function streak(){
    const set=new Set(dayList());let n=0;
    for(let i=dayKey()-(done()?0:1);set.has(i);i--)n++;
    return n;
  }
  function desk(){
    const a=assignment();
    const ext={hualien:L('豐田','Fengtian','豊田'),yamanote:L('駒込','Komagome','駒込')}[ROUTE.key];
    const short=ROUTE.key==='hualien'?L('壽豐','Shoufeng','寿豊'):L('日暮里','Nippori','日暮里');
    return `<nav class="duty-desk platform" aria-label="${lobbyLabel.book}">
      <button data-dialog="book" data-tab="0">${liIcon('duty')}<span><b>${tabs[0]}${done()?' ✓':''}</b><small>${a.route.name} · ${names[a.event]}</small></span></button>
      ${ext?`<a href="${href(ROUTE.key,!ROUTE.extended)}">${ROUTE.extended?L('短程至 ','Short run to ','短距離 ')+short:L('延駛至 ','Continue to ','延長運転 ')+ext}</a>`:''}
      ${tabs.slice(1).map((t,i)=>`<button data-dialog="book" data-tab="${i+1}">${t}</button>`).join('')}
    </nav>`;
  }
  function daily(){
    const a=assignment(),r=a.route,local=a.key===recordRoute&&!ROUTE.extended;
    // An electrified branch uses an EMU, but the daily trip leaves on the original Pingxi line.
    const trainName=r.key==='pingxi'&&ROUTE.journey&&ROUTE.electric?r.train:a.train.name;
    const last=r.extended?r.stations[r.key==='hualien'?4:6]:r.stations.at(-1);
    return `<section class="daily-ticket">
      <small>${date(a.day)} · UTC+8</small><h3>${r.name}</h3>
      <strong>${stName(r.stations[0])} <i></i> ${stName(last)}</strong>
      <p>${trainName} · ${ENVS[a.env].name}</p>
      <b>${names[a.event]}</b><p>${brief(a.event)}</p>
      <button class="book-go" id="startDaily">${done()?L('再挑戰','Try again','再挑戦'):local?L('開始勤務','Start duty','乗務開始'):L('前往發車站','Go to departure','出発駅へ')}</button>
      <small>${L('全站停靠並完成處置，累計連續勤務天數。','Serve every stop and handle the incident to extend your streak.','全駅に停車し、事象に対応すると連続乗務に加算。')}</small>
    </section>
    <p>${L('連續勤務','Duty streak','連続乗務')} · ${streak()} ${L('天','days','日')}　${done()?L('今日已完成','Completed today','本日達成'):''}</p>
    ${rankHTML(load('cabXP',0))}
    <details><summary>${L('在本線練習異常事件','Incident drills on this line','この路線で異常時訓練')}</summary>
    ${names.map((name,i)=>`<button class="drill" data-event="${i}"><b>${name}</b><span>${brief(i)}</span></button>`).join('')}</details>`;
  }
  function brief(i){
    return [
      L('收到大雨慢行指令，依照臨時限速通過管制路段。','Observe the temporary speed restriction in heavy rain.','大雨による臨時の速度制限を守ってください。'),
      L('前車尚未出清。依行控指示在車站等候，放行後再起步。','Hold at the station until the train ahead clears and control releases you.','先行列車の遅れにより駅で停車。運転再開の合図を待ちます。'),
      L('在指定區間停車，等待行控確認後再開。','Stop inside the indicated zone. Wait for clearance before moving.','指定区間内に停車し、運転再開の合図を待ちます。')
    ][i];
  }
  // A single incident per shift, disclosed before departure. Temporary limits
  // are part of the shared ATP, braking hints and speedometer calculation.
  function plan(options){
    const event=options.incident;
    if(!names[event]||S.tour||S.liveLink||S.practice||S.tut)return;
    const distance=STATIONS[1].pos;
    const start=Math.round(distance*.47),end=Math.round(distance*.74);
    const extra=THSR?70:35;
    const act=S.incident={event,start,end,done:false,failed:false};
    S.day=options.day;
    S.obs=null;
    if(event===0){
      const v=Math.max(10,Math.floor(LINE_MAX*.53/5)*5);
      act.limit={s:start,e:end,v};
      S.job.limits=[...LIMITS,act.limit].sort((a,b)=>a.s-b.s);
    }
    if(event===1){
      act.station=STATIONS.length>2?1:0;
      if(!act.station){S.depOK=false;S.depHold=18;act.until=S.t+18;}
    }
    for(let i=event===1&&act.station?2:1;i<STATIONS.length;i++){
      STATIONS[i].arr+=event===1?18:extra;
      STATIONS[i].dep+=event===1?18:extra;
    }
  }
  function incident(dt){
    const a=S.incident;
    if(!a||a.done||a.failed)return;
    const clear=()=>{a.done=true;toast(L('行控確認，恢復正常行車','Dispatch cleared. Resume normal operation.','運転再開。通常運転に戻ります。'),'good');};
    if(a.event===0){
      if(inSpeedZone(a.limit,S.pos)&&S.v*3.6>a.limit.v+1)a.failed=true;
      if(S.pos>=limitEnd(a.limit)){
        if(TRA_LINE)a.done=true; // The cab shows the effective limit, including any remaining curve.
        else clear();
      }
    }else if(a.event===1){
      if(a.station&&S.next>a.station){if(a.until)clear();else a.failed=true;}
      else if(a.station&&S.next===a.station&&S.doors&&!a.until){
        S.dwell+=18;a.until=S.t+S.dwell;
        toast(brief(1));
      }else if(!a.station){
        if(S.t>=a.until){S.depOK=true;clear();}
        else{S.notch=S.eff=-4;S.curF=0;}
      }
    }else if(a.until){
      S.notch=-4;
      if(S.t>=a.until)clear();
    }else if(S.pos>a.end){
      a.failed=true;penal(60,'miss',L('未依指令臨停','Missed the stop order','臨時停車区間を通過'));
    }else if(S.pos>=a.start&&S.v<.01){
      a.until=S.t+8;S.notch=-4;toast(L('已停穩，等候 8 秒','Hold for 8 seconds','8秒間停車'));
    }else if(!a.warned&&a.start-S.pos<brakeDistance(5)+120){
      a.warned=true;toast(L('前方臨停區，準備煞車','Prepare to stop in the holding zone','臨時停車区間に備え制動'));
    }
  }
  function status(){
    const a=S.incident;
    if(a.failed)return L('未達成','Missed','未達成');
    if(a.done)return L('已解除','Cleared','解除済み');
    if(a.until)return L('等候 ','Wait ','待機 ')+Math.max(0,Math.ceil(a.until-S.t))+' s';
    if(a.event===1)return stName(STATIONS[a.station])+L(' 延長停靠',' extended stop',' 延長停車');
    const before=S.pos<a.start;
    return (a.limit?a.limit.v+' km/h':L('臨停','Stop','停車'))+' · '+(before?L('前方 ','in ','あと '):L('剩餘 ','left ','残り '))+Math.max(0,Math.ceil((before?a.start:a.limit?limitEnd(a.limit):a.end)-S.pos))+' m';
  }

  // The ranking is local, split by route variant and difficulty. Never present
  // editable browser values as a verified online leaderboard.
  const rankKey=()=>'cabPrecision_'+routeId()+'_'+DIFF.key;
  const ranks=()=>load(rankKey(),[]).filter(r=>r&&Number.isFinite(r.error)&&Number.isFinite(r.comfort)&&Number.isInteger(r.day)&&r.day>=0&&r.day<=dayKey()&&TRAINS[ROUTE.key].some(t=>t.key===r.train)).slice(0,10);
  function precision(){
    return `<h3>${recordTitle} · ${DIFF.name}</h3><p>${L('本機前十名，依全站平均停車誤差排名，同分比較舒適度。漏停、教學、回放與單站練習不列入。','Local top ten by mean absolute error at all stops. Comfort breaks ties. Incomplete trips, lessons, replays and practice are excluded.','全駅の平均絶対誤差による端末内トップ10。同点時は快適度順。通過・教習・再生・練習は対象外。')}</p>
    <ol class="accuracy">${ranks().map((r,i)=>`<li><b>${i+1}</b><span>${date(r.day)}<small>${TRAINS[ROUTE.key].find(t=>t.key===r.train).name}</small></span><b>${r.error.toFixed(2)} m</b><span>${r.comfort} / 100</span></li>`).join('')}</ol>
    <button class="book-go" data-dialog="practice">${serviceLabels.practice}</button>`;
  }
  function finish(){
    if(!record)return;
    sample(true);
    const complete=S.log.length===STATIONS.length-1&&S.log.every(r=>!r.miss&&Number.isFinite(r.err));
    if(complete){
      const error=S.log.reduce((s,r)=>s+Math.abs(r.err),0)/S.log.length;
      const entry={day:dayKey(),train:TRAIN.key,comfort:Math.round(S.comfort),error};
      const top=[...ranks(),entry].sort((a,b)=>a.error-b.error||b.comfort-a.comfort).slice(0,10);
      save(rankKey(),top);S.precision={error,rank:top.indexOf(entry)+1};
      if(ROUTE.extended)unlockAch(ROUTE.key==='hualien'?'fengtian':'komagome');
      if(S.day&&S.incident?.done&&!S.incident.failed){
        const days=[...new Set([...dayList(),S.day])].sort((a,b)=>a-b).slice(-366);
        save('cabDutyDays',days);S.dutyCompleted=true;
        unlockAch('firstDuty');
        if(streak()>=7)unlockAch('weekDuty');
      }
    }
    persist();record.completed=true;
  }
  function summary(){
    if(!record?.completed)return '';
    const result=S.precision;
    return `<section class="run-result">${result?`<b>${tabs[1]} · ${result.error.toFixed(2)} m ${result.rank?'#'+result.rank:''}</b>`:''}
      ${S.incident?`<span>${names[S.incident.event]} · ${S.dutyCompleted?L('今日完成','Duty completed','本日達成'):status()}</span>`:''}
      <button class="btn" id="watchRun">${tabs[2]}</button></section>`;
  }
  function start(options){
    record=null;
    if(S.express||S.tour||S.tut||S.practice||S.liveLink||ROUTE.metro)return;
    plan(options);
    record={version:2,master:TRAIN.master?1:undefined,route:routeId(),env:ENV.key,train:TRAIN.key,samples:[],interval:.5,completed:false};
    sample(true);
  }
  let record=null,replaying=null;
  function sample(force=false){
    if(!record||record.completed||S.replay)return;
    const a=record.samples,last=a.at(-1);
    if(last&&!force&&S.t-last[0]/1000<record.interval&&S.notch===last[3]&&+S.doors===last[5]&&S.next===last[4])return;
    if(a.length>=22000){record.samples=a.filter((_,i)=>i%2===0);record.interval*=2;}
    // A lever position alone cannot recover the rising brake pressure or
    // the delayed release when power is applied. Keep signed effort too.
    const effort=Math.round(S.curF*10000);
    const row=[Math.round(S.t*1000),Math.round(S.pos*100),Math.round(S.v*100),S.notch,S.next,+S.doors,Math.round(S.dwell*100),Math.round((S.lead?.front||0)*10),Math.round(S.score),Math.round(S.comfort),effort];
    if(last&&row[0]===last[0])record.samples.pop();
    record.samples.push(row);
  }
  const tapeKey=()=>'railTape_'+routeId();
  // Leave space for progress, even after a long high-speed run or many photos.
  function storeMedia(key,value){
    let size=value.length;
    for(const other of Object.keys(localStorage)){
      if(other!==key&&/^(railTape_|railView_)/.test(other))size+=localStorage.getItem(other)?.length||0;
    }
    if(size>3600000)throw Error('Local media limit');
    localStorage.setItem(key,value);
  }
  function persist(){
    if(!record||record.completed||record.samples.length<2)return;
    try{storeMedia(tapeKey(),JSON.stringify(record));return true;}
    catch{toast(L('儲存空間不足，本趟回放僅暫留在記憶體。','Storage full. Replay available until you leave.','空き容量不足。今回の記録は一時保存のみです。'));}
  }
  function tape(){
    const r=record?.completed?record:load(tapeKey(),null);
    if(![1,2].includes(r?.version)||r.route!==routeId()||!ROUTE.envs.includes(r.env)||!Array.isArray(r.samples)||r.samples.length<2||r.samples.length>22000)return;
    const train=TRAINS[ROUTE.key].find(t=>t.key===r.train);
    if(!train||!trainUnlocked(train)||!envUnlocked(ENVS[r.env]))return;
    if(!r.samples.every((x,i)=>Array.isArray(x)&&x.length===(r.version===1?10:11)&&x.every(Number.isSafeInteger)
      &&(r.version===1||Math.abs(x[10])<=30000)
      &&x[0]>=0&&x[0]<=86400000&&(!i||x[0]>r.samples[i-1][0])&&x[1]>=0&&x[1]<=(END+100)*100&&x[2]>=0&&x[2]<=15000&&x[3]>=-9&&x[3]<=5&&x[4]>0&&x[4]<STATIONS.length&&[0,1].includes(x[5])&&x[6]>=-100&&x[6]<=12000&&Math.abs(x[7])<5000000))return;
    return r;
  }
  function playback(){
    const r=tape();
    return `<h3>${recordTitle}</h3>${r?`<p>${TRAINS[ROUTE.key].find(t=>t.key===r.train).name} · ${ENVS[r.env].name} · ${fmtDur(r.samples.at(-1)[0]/1000)}</p>
       <button class="book-go" id="watchRun">${tabs[2]}</button>`:''}
       <p>${L('每條路線保留最近一趟手動駕駛的紀錄。可在暫停時儲存，或完成全程後自動儲存。回放重現車速、檔位與停站，對向列車會重新模擬。','The latest manual drive per line is saved on completion or from pause. Speed, controls and stops are recorded. Other traffic is simulated again.','路線ごとの直近の手動運転を完走時または一時停止中に保存。速度・ノッチ・停車を再現し、対向列車は再シミュレーションします。')}</p>`;
  }
  function seek(ms){
    const rows=replaying.samples;
    const t=clamp(ms,0,rows.at(-1)[0]);
    let lo=0,hi=rows.length-1;
    while(hi-lo>1){const i=(lo+hi)>>1;if(rows[i][0]<=t)lo=i;else hi=i;}
    const b=rows[hi],a=t===b[0]?b:rows[lo],k=a===b?0:(t-a[0])/(b[0]-a[0]);
    const lerp=i=>a[i]+(b[i]-a[i])*k;
    Object.assign(S,{t:t/1000,pos:lerp(1)/100,v:lerp(2)/100,notch:a[3],eff:a[3],next:a[4],doors:!!a[5],dwell:Math.max(0,lerp(6)/100),score:a[8],comfort:a[9]});
    if(TRAIN.master&&!replaying.master&&S.notch!==-9){
      // Pre-metro recordings used the universal five/eight-step handle.
      S.notch=S.eff=metroControls.position(a[3]/(a[3]>0?5:8),TRAIN.master);
    }
    if(replaying.version===2)S.curF=clamp(lerp(10)/10000,-TRAIN.eb,TRAIN.acc);
    else{
      // Older replays only recorded the driver's notch.
      const n=S.doors&&a[3]>=0?-4:a[3];
      S.curF=n<0?-brakingAt(TRAIN,n===-9?9:-n*(TRAIN.master?.brake||8)/8,rainLevel()):tractionAt(TRAIN,S.v)*n/5;
    }
    if(S.doors)S.boarded[S.next]=S.t-1;
    if(S.lead)S.lead.front=lerp(7)/10;
    S.sig=signalAhead(S.pos,S.lead);
    $('reelTime').value=t;
    $('reelText').textContent=fmtDur(S.t)+' · '+Math.round(S.v*3.6)+' km/h · '+nLabel(S.notch);
    if(t>=rows.at(-1)[0]&&!S.paused)scenic.pause();
  }
  async function replay(){
    const r=tape();if(!r||loadingCab)return;
    const prev={train:TRAIN,env:ENV};
    configureTrain(TRAINS[ROUTE.key].find(t=>t.key===r.train));
    ENV=ENVS[r.env];BASE_CLOCK=ENV.clock;
    function restore(){
      ENV=prev.env;BASE_CLOCK=ENV.clock;configureTrain(prev.train);
      if(R3){R3.updateStopBoards();applyEnv();}
    }
    if(!R3&&!(await prepareCab())){restore();return;}
    R3.updateStopBoards();applyEnv();replaying=r;tourSpeed=1;S=fresh();
    Object.assign(S,{phase:'run',tour:true,excerpt:true,replay:true});
    hideOverlay();beginService({mode:'tour'});setPlaying(true);driveStart();tourUI();
    const bar=document.createElement('div');bar.className='run-reel';
    bar.innerHTML=`<b>${tabs[2]}</b><output id="reelText"></output><input id="reelTime" aria-label="${tabs[2]}" type="range" value="0" max="${r.samples.at(-1)[0]}" step="100">`;
    scenic.begin({replay:true,onExit(){
      bar.remove();scenic.end();replaying=null;restore();S=fresh();setPlaying(false);showOverlay('title');
    }});
    document.querySelector('.scenic').append(bar);
    $('reelTime').oninput=e=>seek(+e.target.value);
    seek(0);
    if(R3.prepareView)await R3.prepareView();
  }
  function tick(dt){
    if(!replaying||S.paused)return;
    const max=replaying.samples.at(-1)[0];
    seek(S.t*1000>=max?0:S.t*1000+dt*tourSpeed*1000);
  }


  // One postcard per listed landmark. Cap the quota so storage remains
  // available for game progress even after many shots.
  const photoKey=pos=>'railView_'+recordRoute+'_'+pos;
  const spots=()=>TOUR_POI[ROUTE.key]||[];
  const photoData=pos=>{
    try{const s=localStorage.getItem(photoKey(pos));return /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(s)?s:null;}catch{return null;}
  };
  function album(){
    const count=spots().filter(([pos])=>photoData(pos)).length;
    return `<h3>${recordTitle} · ${count} / ${spots().length}</h3>
      <p>${L('距景點 300 公尺內按相機或 K。每處保留最近一張縮圖，點照片可下載。','Take a photo within 300 m of a spot with the camera or K. Tap a thumbnail to download the latest shot.','各地点の前後300 m以内でカメラかKで撮影。最新のサムネイルを選ぶと保存できます。')}</p>
      <div class="photo-sheet">${spots().map(([pos,,name])=>{
        const data=photoData(pos);
        return `<figure>${data?`<a href="${data}" download="${recordRoute}-${pos}.jpg"><img alt="${name}" src="${data}"></a>`:`<div>${liIcon('camera')}</div>`}<figcaption>${name}<small>${(pos/1000).toFixed(2)} km</small></figcaption></figure>`;
      }).join('')}</div>`;
  }
  function photo(canvas){
    if(S.phase!=='run'||S.express||S.replay||ROUTE.metro||S.liveLink)return '';
    const stop=[...spots()].sort((a,b)=>Math.abs(a[0]-S.pos)-Math.abs(b[0]-S.pos))[0];
    if(!stop)return '';
    const delta=Math.round(Math.abs(stop[0]-S.pos));
    if(delta>300)return tabs[3]+' · '+stop[2]+' · '+delta+' m';
    const c=document.createElement('canvas');c.width=360;c.height=203;
    try{
      c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);
      storeMedia(photoKey(stop[0]),c.toDataURL('image/jpeg',.64));
      return L('已收入圖鑑','Added to album','写真帳に追加')+' · '+stop[2];
    }catch{return L('無法儲存縮圖，請下載照片。','Storage unavailable. Download this photo.','空き容量不足。写真をダウンロードしてください。');}
  }
  function panel(index){
    return `<nav class="book-tabs">${tabs.map((label,i)=>`<button data-page-id="${i}" aria-pressed="${i===index}">${label}</button>`).join('')}</nav>
      <div class="book-body">${[daily,precision,playback,album][index]()}</div>`;
  }
  function bind(area,dialog,index=0){
    area.innerHTML=panel(index);
    for(const b of area.querySelectorAll('[data-page-id]'))b.onclick=()=>{bind(area,dialog,+b.dataset.pageId);dialog.scrollTop=0;};
    const watch=area.querySelector('#watchRun');
    if(watch)watch.onclick=()=>{dialog.close();replay();};
    const dailyBtn=area.querySelector('#startDaily');
    if(dailyBtn)dailyBtn.onclick=()=>{
      const a=assignment();
      if(recordRoute!==a.key||ROUTE.extended){location.assign(href(a.key)+'?duty=today');return;}
      dialog.close();
      pickTrain(a.train);setEnv(a.env);updateDeparture();
      startGame(false,{mode:'regular',incident:a.event,day:a.day});
    };
    for(const b of area.querySelectorAll('[data-event]'))b.onclick=()=>{
      dialog.close();
      if(+b.dataset.event===0){setEnv(ROUTE.envs.includes('rain')?'rain':'showers');updateDeparture();}
      startGame(false,{mode:'regular',incident:+b.dataset.event});
    };
  }
  function pause(area){
    if(!record||S.t<1||S.tour||S.liveLink)return;
    const button=document.createElement('button');button.className='btn';
    button.textContent=L('儲存這段行車回放','Save replay so far','ここまでの運転を記録');
    button.onclick=()=>{
      sample(true);
      button.textContent=persist()?L('已儲存至行車回放','Saved to replays','記録しました'):L('儲存空間不足','Storage full','空き容量不足');
    };
    area.append(button);
  }
  return {desk,bind,start,incident,status,names,sample,finish,summary,tick,replay,pause,photo,streak};
})();

// Each leg needs one of its listed lines. Use the same permanent-line flags as
// allroutes and sall, so custom metro sections and branch trips stay separate.
const lineBadges=(()=>{
  function pass(id,icon,name,desc,keys){
    const gold=id==='dualGold';
    const legs=gold?['TW','JP'].map(region=>ROUTE_KEYS.filter(k=>LINES[k][0]===region)):keys.map(k=>[k]);
    const at=k=>{
      const t=FLAGS[(gold?'S_':'done_')+k];
      return Number.isSafeInteger(t)&&t>0?t:0;
    };
    function dates(){
      return legs.map(keys=>Math.min(...keys.map(at).filter(Boolean)));
    }
    return {id,icon,name,desc,legs,at,
      prog:()=>[legs.filter(keys=>keys.some(at)).length,legs.length],
      completedAt(){
        const times=dates();
        return times.every(Number.isFinite)?Math.max(...times):0;
      }};
  }
  return [
    pass('airLink','🎫',L('雙城登機證','Boarding pass','二都市の搭乗券'),
      L('開完桃園機場捷運和京急空港線，串起桃園與羽田。','Finish the Taoyuan Airport MRT and the Keikyu Airport Line to Haneda.','桃園空港MRTと羽田へ向かう京急空港線を完走する。'),['airport','haneda']),
    pass('bulletPair','🚅',L('台日雙高鐵','Bullet train duo','高速鉄道の競演'),
      L('開完台灣高鐵和東海道新幹線。','Finish Taiwan High Speed Rail and the Tokaido Shinkansen.','台湾高鉄と東海道新幹線を完走する。'),['thsr','shinkansen']),
    pass('mountainPair','🏮',L('山城支線','Mountain towns','山あいの支線'),
      L('開完平溪線和阿里山祝山線，從天燈故鄉爬到雲海之上。','Finish the Pingxi and Alishan lines, from sky lanterns to a sea of clouds.','平渓線と阿里山祝山線を完走し、天灯の里から雲海の上へ。'),['pingxi','alishan']),
    pass('tokyoPass','🚉',L('東京通勤族','Tokyo commuter','東京通勤定期'),
      L('開完山手線、中央線、京急本線和京葉線。','Finish the Yamanote, Chuo, Keikyu Main and Keiyo lines.','山手線、中央線、京急本線、京葉線を完走する。'),['yamanote','chuo','keikyu','keiyo']),
    pass('coastPass','🌊',L('追著海風','Chasing the sea breeze','潮風を追って'),
      L('開完花東線、淡水線和江之電。','Finish the Hualien, Tamsui and Enoden lines.','花東線、淡水線、江ノ電を完走する。'),['hualien','tamsui','enoden']),
    pass('dualGold','🌟',L('台日雙金','Double gold','台日ダブル金賞'),
      L('台灣和日本各有一條路線拿到 S 評價。','Earn an S on one line in Taiwan and one in Japan.','台湾と日本の路線でそれぞれ1回ずつS評価を取る。'))
  ];
})();

// Append after the original album so old serial numbers never change.
ACHS.push(...lineBadges,...funnyBadges);
// Honour existing saves at the date of the last qualifying leg. Never add
// retroactive awards to the current run's results or overwrite an earned date.
for(const badge of lineBadges){
  const at=badge.completedAt();
  if(at&&!ACH[badge.id]){
    ACH[badge.id]=at;
    save('cabAch',ACH);
  }
}
