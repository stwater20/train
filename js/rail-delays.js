/* 台鐵誤點排行榜。凌晨的回報可能屬於前一日發車的列車。 */
'use strict';
(() => {
// A cached page may predate the language bundle. Keep its original controls usable.
const railLocale=window.railLocale||{lang:'zh-Hant',tr:x=>x,path:x=>x};
  const $=id=>document.getElementById(id);
  const {readReports,dailyRows,unpack,tTra,escapeText:esc,reportPlace,localTime,hm,
    savedTrains,saveTrain,listKey,serviceDate,rank,fresh,overnightRows,beforeDawn,previousDate}=window.railData;
  const names=JSON.parse($('stationNames').textContent);
  const chips=[...document.querySelectorAll('.filters button')];
  const input=$('findDelay');
  const normalize=s=>String(s).trim().replaceAll('臺','台').replace(/(?:車?站|駅|\s+station)$/i,'').toLowerCase();
  const say=(zh,en,ja)=>railLocale.lang==='en'?en:railLocale.lang==='ja'?ja:zh;
  const order=document.createElement('div'),fallback=document.createElement('div');
  order.id='stationOrder';order.hidden=true;order.dataset.original='';
  order.innerHTML='<strong></strong><div><button type="button">'+say('按誤點時間','By delay','遅れ順')+'</button><button type="button">'+say('即將到站','Upcoming','到着順')+'</button></div>';
  $('resultCount').dataset.original='';
  $('boardEmpty').before(order);
  fallback.id='boardLinks';fallback.hidden=true;fallback.dataset.original='';
  fallback.innerHTML='<a href="'+railLocale.path('/status/#services')+'">'+say('查看資料服務狀態','Data service status','データ配信状況')+'</a><a href="https://www.railway.gov.tw/">'+say('至臺鐵官網查詢','Check the TRA website','台鉄公式サイトで確認')+'</a>';
  $('boardAlert').after(fallback);
  let byArrival=false;
  let previous=new Map(), nightUnavailable=false;
  order.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{byArrival=!!i;changeFilter();});
  const emptyBoard=()=>({rows:new Map(),stamp:0});
  let filter='1', board=emptyBoard(), error='', quota=false, schedule=new Map(), day='', schedulePending=false;
  let nextPoll=0, nextDayTry=0, requestPending=false, timer, failures=0;
  const bookmark='<svg width="18" height="21" viewBox="0 0 18 21" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M3 2h12v17l-6-4-6 4z"/></svg>';

  // One station index for the picker, shortcut buttons and shared hashes.
  // Station choices only re-sort the board already on this page.
  const stations=new Map(),choices=$('arrivalStops'),picker=document.createElement('select');
  const stationEntries=Object.entries(names).map(([id,name])=>{
    const label=railLocale.tr(name);
    stations.set(normalize(name),id);
    stations.set(normalize(label),id);
    return {id,name,label};
  });
  const shortcutIDs=['1000','3300','4400','7000'];
  function chooseStation(id){
    byArrival=!!id;
    filter='1';
    input.value=id?railLocale.tr(names[id]):'';
    changeFilter();
  }
  if(choices){
    const label=say('查到站時間','Station arrivals','駅別到着予定');
    picker.setAttribute('aria-label',label);
    picker.add(new Option(say('全台誤點榜','Nationwide','全駅の遅れ'),''));
    if(railLocale.lang==='en')stationEntries.sort((a,b)=>a.label.localeCompare(b.label,'en'));
    for(const {id,label} of stationEntries)picker.add(new Option(label,id));
    picker.onchange=()=>chooseStation(picker.value);
    const heading=document.createElement('label');
    heading.append(label,picker);
    choices.append(heading);
    for(const id of shortcutIDs){
      if(!names[id])continue;
      const button=document.createElement('button');
      button.type='button';button.dataset.station=id;button.textContent=railLocale.tr(names[id]);
      button.onclick=()=>chooseStation(id);
      choices.append(button);
    }
    choices.hidden=false;
  }
  function changeFilter() {
    const params=new URLSearchParams();
    if(filter!=='1') params.set('min',filter);
    if(input.value.trim()){
      // Arrival links survive a language change by storing the canonical stop.
      const stop=byArrival&&stations.get(normalize(input.value));
      params.set('q',stop?names[stop]:input.value.trim());
    }
    if(byArrival) params.set('order','arrival');
    history.replaceState(null,'',location.pathname+(params.size?'#'+params:''));
    draw();
  }
  function fromHash(){
    const p=new URLSearchParams(location.hash.slice(1));
    filter=chips.find(b=>b.dataset.min===p.get('min'))?.dataset.min||'1';
    input.value=(p.get('q')||'').slice(0,30);
    const id=stations.get(normalize(input.value));
    byArrival=p.get('order')==='arrival'&&!!id;
    if(byArrival)input.value=railLocale.tr(names[id]);
    draw();
  }
  function nextTime(t,r,stop){
    if (!t||!r) return {};
    const at=t.stops.findIndex(s=>s.id===r.at);
    // A passing report can be for a station skipped by an express.
    const clock=Math.floor((r.time-Date.parse(day+'T00:00:00+08:00'))/1000);
    const idx=stop>=0?stop:at>=0&&r.status!=null ? at+(r.status===0?0:1)
      : t.stops.findIndex(s=>s.arr+r.delay*60>=clock);
    const s=t.stops[idx];
    if (!s) return {};
    const departure=idx===0;
    const time=departure?s.dep:s.arr;
    const label=esc(s.name);
    if(at>=0 && (idx<at || (idx===at && r.status===2))) return {text:label+'已過站'};
    if(at===idx && r.status===1) return {text:label+'停靠中',eta:0};
    const estimate=time+r.delay*60;
    const next=estimate>=86400 && time<86400?'翌日':'';
    // Keep midnight crossings in order by measuring from the time of each report.
    const eta=r.time+(estimate-clock)*1000;
    return {eta:eta>=Date.now()-59999?eta:null,text:label+(departure?'發車':'到站')+' '+(r.delay?'<s>'+hm(time)+'</s> ':'')+
      '<b>估 '+next+hm(estimate)+'</b>'};
  }
  function draw() {
    const saved=new Set(savedTrains()), q=normalize(input.value).replace(/次$/,'');
    const valid=fresh(board.stamp);
    const rows=valid?rank(board.rows):[];
    const empty=!rows.length;
    $('boardTime').textContent=!empty?'資料時間 '+localTime(board.stamp):
      board.stale||board.stamp&&!valid?'資料已過期':error?'即時資料中斷':valid?'尚無近期車次回報':'正在讀取臺鐵列車動態…';
    const early=beforeDawn();
    const message=error||(!empty && !schedule.size && !schedulePending?'今日時刻表暫時無法取得，先顯示車次與回報站。':
      early && byArrival && nightUnavailable ? say('前一日班表暫時無法取得，可能漏列跨日列車。','Some overnight trains may be missing.','前日発の列車が表示されない場合があります。'):'');
    $('boardAlert').textContent=message;
    if(error&&quota){
      const a=document.createElement('a');
      a.href='https://sectools.tw/support';a.target='_blank';a.rel='noopener';
      a.textContent=say('小額贊助資料費用','Help fund the data','データ費用を少額で応援');
      $('boardAlert').append(' ',a);
    }
    $('boardAlert').hidden=!message;
    fallback.hidden=!(message||board.stale||board.stamp&&!valid);
    for (const [id,value,unit] of [['reported',rows.length,'班'],['over3',rows.filter(r=>r.delay>=3).length,'班'],
        ['over10',rows.filter(r=>r.delay>=10).length,'班'],['longest',rows[0]?.delay,'分']]) {
      $(id).innerHTML=empty?'—':value+'<small>'+unit+'</small>';
    }
    for(const b of chips)b.setAttribute('aria-pressed',String(filter===b.dataset.min));
    const onlySaved=filter==='saved', byNo=/^\d+$/.test(q);
    const id=stations.get(q),station=names[id];
    const upcoming=!!station&&byArrival;
    order.hidden=!station;
    if(choices){
      picker.value=upcoming?id:'';
      choices.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(upcoming&&b.dataset.station===id)));
    }
    chips[0].textContent=upcoming?say('含準點','All reports','定刻含む'):say('全部誤點','All delays','全遅延');
    if(station){
      order.querySelector('strong').textContent=railLocale.tr(station);
      order.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===upcoming)));
    }
    const visible=onlySaved?rows.filter(r=>saved.has(r.no)):rows.filter(r=>r.delay>=+filter || ((byNo||upcoming) && filter==='1'));
    if(onlySaved) for(const no of saved) if(!rows.some(r=>r.no===no)) visible.push({no});
    const list=$('delayList');
    const active=list.contains(document.activeElement)?document.activeElement:null;
    const html=[];
    for(const r of visible){
      const today=schedule.get(r.no), prior=early && previous.get(r.no);
      // An overnight report cannot describe a departure later this evening.
      const t=early && r.time && (!today || today.stops[0].dep>=14400) ? prior : today;
      const type=tTra(t||r)[1]||'臺鐵', on=saved.has(r.no);
      const matches=(s,exact=false)=>s && [s,railLocale.tr(s)].some(v=>exact?normalize(v)===q:normalize(v).includes(q));
      const stop=q&&t?t.stops.findIndex(s=>matches(s.name,true)):-1;
      if(q && !(byNo?r.no.includes(q):stop>=0 || [type,t?.detail,t?.from,t?.head,!t&&r.atName].some(s=>matches(s)) || t?.stops.some(s=>matches(s.name))))continue;
      const reported=r.delay!=null;
      const {text:estimate,eta}=reported?nextTime(t,r,stop):{};
      if(upcoming&&(stop<0||eta==null))continue;
      const info=(t?esc(t.from)+' 至 '+esc(t.head):'') || (reported?esc(reportPlace(r)):'');
      const minutes=!reported?'無回報':r.delay?'晚 <strong>'+r.delay+'</strong> 分':'準點';
      const place=reported && t?esc(reportPlace(r)):'';
      const details=[place,estimate].filter(Boolean).join(' · ');
      const train='<span class="rank">'+(upcoming?'':r.rank||'—')+'</span><span class="name"><b>'+esc(type)+' '+r.no+' 次</b><small>'+info+'</small></span>'+
        '<span class="where">'+details+'</span><span class="minutes '+(r.delay>=10?'red':r.delay?'amber':'')+'">'+minutes+'</span>';
      const link='<a class="run" href="/live/#tra-'+r.no+(t?.previous?'@'+previousDate():'')+'">'+train+'</a>';
      html.push({eta,link:'<li data-no="'+r.no+'">'+link+'<button type="button" class="bookmark" aria-pressed="'+on+'" aria-label="收藏 '+r.no+' 次" title="'+(on?'移除收藏':'收藏這班車')+'">'+bookmark+'</button></li>'});
    }
    if(upcoming)html.sort((a,b)=>a.eta-b.eta);
    const markup=html.map(item=>item.link).join('');
    if(markup!==rendered) {
      rendered=markup;
      const selected=active?.closest('li').dataset.no;
      list.innerHTML=markup;
      if(selected) list.querySelector('li[data-no="'+selected+'"] '+(active.matches('button')?'button':'a'))?.focus({preventScroll:true});
    }
    const title=upcoming?say('到站順序','Arrival order','到着順'):onlySaved?say('收藏車次','Saved trains','保存した列車'):byNo&&filter==='1'?
      say('車次查詢','Matches','列車検索'):say('誤點車次','Delayed trains','遅延中の列車');
    $('resultCount').textContent=title+say('　'+html.length+' 班',' · '+html.length,'　'+html.length+' 本');
    const hint=$('boardEmpty');
    hint.hidden=!!html.length;
    hint.textContent=onlySaved&&!saved.size?'點車次旁的書籤收藏。也能在地圖上選擇臺鐵列車，按「收藏」。':
      empty?(board.stamp||error||board.stale?'目前沒有可用的回報，稍後會自動更新。':'正在讀取車次…'):
      upcoming&&!schedule.size?(schedulePending?say('正在比對停靠站…','Matching stops…','停車駅を確認中…'):
        say('缺少今日時刻表，無法判斷哪些車還沒到站。','Today’s timetable is missing. Arrival order is unavailable.','本日の時刻表がないため、到着予定を判定できません。')):
      upcoming?say('目前沒有符合條件的待到列車。','No upcoming trains match these filters.','条件に合う到着予定の列車はありません。'):
      q?'沒有符合的車次，試試其他站名或縮短車號。':filter==='1'?'目前有回報的車次都準點。':'目前沒有符合此條件的誤點車次。';
  }

  async function timetable(){
    if(document.hidden || schedulePending || Date.now()<nextDayTry ||
       (day===serviceDate() && schedule.size && !(nightUnavailable && beforeDawn())))return;
    schedulePending=true;
    try {
      const date=serviceDate();
      const [night,today]=await Promise.allSettled([overnightRows('tra'),dailyRows('tra')]);
      if (date!==serviceDate())return;
      const index=(rows,prior)=>new Map(unpack('tra',rows,id=>names[id]||id,prior).map(t=>[t.no,t]));
      day=date;
      nightUnavailable=night.status==='rejected';
      if (night.value) previous=index(night.value,true);
      if (today.status==='rejected')throw today.reason;
      schedule=index(today.value,false);
      nextDayTry=nightUnavailable ? Date.now()+300000 : 0;
    } catch(e) {nextDayTry=Math.max(Date.now()+300000,e.retryAt||0);}
    finally {schedulePending=false;draw();}
  }
  function scheduleUpdate(){
    clearTimeout(timer);
    if(document.hidden)return;
    let due=nextPoll;
    // 即使暫時斷線或限流，也在舊回報失效時撤下數字。
    const now=Date.now();
    for(const r of board.rows.values()) if(r.time+300000>now) due=Math.min(due,r.time+300000);
    timer=setTimeout(poll,Math.min(2147483647,Math.max(500,due-now)));
  }
  async function poll(){
    clearTimeout(timer);
    if(document.hidden || requestPending)return;
    if(day && day!==serviceDate()){day='';schedule.clear();previous.clear();nextDayTry=0;}
    if(Date.now()<nextPoll){draw();scheduleUpdate();return;}
    requestPending=true;
    let retryAt=0;
    try {
      if(!navigator.onLine)throw new Error('offline');
      board=await readReports();
      error='';failures=0;
      if(board.rows.size || savedTrains().length)timetable();
    } catch(e) {
      retryAt=e.retryAt||0;
      quota=!!e.limit&&e.reason!=='rate';
      error=quota?say('即時資料查詢量已達上限，誤點回報暫停更新，恢復後會自動重試。','Live data has reached its query limit. Delay reports will resume automatically.','運行データの利用上限に達したため、遅延情報の更新を休止しています。自動的に再開します。')
        :e.limit?'資料服務暫時達到流量上限，稍後會自動重試。':'暫時無法更新，僅保留五分鐘內的回報。';
      failures+=1;
    } finally {
      nextPoll=Math.max(retryAt,Date.now()+Math.min(300000,60000*2**Math.min(failures,3)));
      requestPending=false;
      draw();scheduleUpdate();
    }
  }
  chips.forEach(b=>b.onclick=()=>{filter=b.dataset.min;changeFilter();});
  input.oninput=()=>{byArrival=false;changeFilter();};
  $('delayList').onclick=e=>{
    const button=e.target.closest('button.bookmark');
    if(!button)return;
    const no=button.closest('li').dataset.no;
    if(!saveTrain(no)){$('saveNote').textContent='無法儲存收藏，請允許瀏覽器儲存網站資料。';return;}
    $('saveNote').textContent='';
    draw();
  };
  window.addEventListener('hashchange',fromHash);
  window.addEventListener('storage',e=>{if(e.key===listKey)draw();});
  window.addEventListener('pageshow',e=>{if(e.persisted)poll();});
  window.addEventListener('online',()=>{if(failures)nextPoll=0;poll();});
  document.addEventListener('visibilitychange',poll);
  let rendered='';
  fromHash();poll();
})();
