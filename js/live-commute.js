/* 通勤、轉乘與接人共用地圖已載入的當日班表與誤點。沒有另外輪詢、定位或上傳收藏。 */
(() => {
  'use strict';
  const {serviceDate,hm,toSec,tTra,fresh,localTime}=window.railData;
  const $=id=>document.getElementById(id);
  const systems=['tra','thsr'];
  const minutes=[0,2,3,5,10,15,20,25,30,40,45,60];
  const walks={tra:5,thsr:5};
  let ctx,tr,request,stamp='',savedPair=0,swap=false,lastDirection,transferKey='',pickup,target;
  const station=(sys,id)=>ctx.stationLabel(ctx.net.st[sys][id]);
  const operator=sys=>sys==='tra'?tr('臺鐵','TRA','台鉄'):tr('高鐵','THSR','台湾高鉄');
  const clock=sec=>hm(sec)+(sec>=86400?' +1':'');
  const minute=n=>tr(n+' 分',n+' min',n+'分');
  const unavailable=()=>tr('今日時刻表暫時無法取得。','Today’s timetable is unavailable.','本日の時刻表を取得できません。');
  const isToday=()=>!ctx.sim.on && !ctx.sim.sample && ctx.day()===serviceDate();
  const put=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  function el(tag,id,text) {
    const node=document.createElement(tag);
    if(id) node.id=id;
    if(tag==='button')node.type='button';
    node.dataset.original='';
    if(text)node.textContent=text;
    return node;
  }
  function trainName(t) {
    const type=t.sys==='tra' && !['en','ja'].includes(document.documentElement.lang) ? tTra(t)[1]:operator(t.sys);
    return type+' '+t.no;
  }
  function report(t) {
    const row=t.sys==='tra' && ctx.feed.tra==='ok' && ctx.live.tra.get(t.no);
    return row && fresh(row.time) ? row : null;
  }
  function source(r) {
    return !r?tr('表定','Scheduled','時刻表'):r.delay?
      tr('晚 '+minute(r.delay),minute(r.delay)+' late',minute(r.delay)+'遅れ'):tr('準點','On time','定刻');
  }
  function passed(t,r,i,arriving) {
    if(!r?.at)return false;
    const k=t.stops.findIndex(s=>s.id===r.at);
    return k>i || (k===i && (r.status===2 || (arriving && r.status===1)));
  }
  // Compare absolute seconds on the timetable's service day. Do not recycle early
  // departures as tomorrow's trains or rely on an advertised delay for boarding.
  function options(sys,a,b,begin,end,ignore) {
    const rows=[];
    if(!a||!b||a===b)return rows;
    for(const t of ctx.trains[sys]){
      if(t===ignore)continue;
      const i=t.stops.findIndex(s=>s.id===a);
      if(i<0)continue;
      const dep=t.stops[i].dep;
      if(dep<begin || dep>end)continue;
      const stop=t.stops.find((s,k)=>k>i && s.id===b);
      if(!stop || stop.arr<dep)continue;
      const r=report(t),late=60*(r?.delay||0);
      rows.push({t,stop,r,dep,arr:stop.arr,out:dep+late,eta:stop.arr+late,gone:passed(t,r,i,false)});
    }
    return rows;
  }
  const earliest=(x,y)=>x.eta-y.eta || x.out-y.out;
  function suggestions(A,B,start,filter='all') {
    return systems.flatMap(sys=>{
      if(filter!=='all' && filter!==sys)return [];
      return options(sys,A[sys],B[sys],start+60*(walks[sys]+2),start+21600);
    }).filter(x=>!x.gone).sort(earliest);
  }
  function line(x) {
    return trainName(x.t)+' · '+clock(x.out)+' → '+clock(x.eta)+' · '+source(x.r);
  }
  function track(t,stopId) {
    if(!isToday()||!ctx.trains[t.sys].includes(t))return;
    // Calling findTrain() for a future service would switch to replay.
    const toggle=$('t-'+t.sys);
    if(!toggle.checked)toggle.click();
    target={t,stopId};
    $('q').value=operator(t.sys)+' '+t.no;
    ctx.select(t);
    const origin=ctx.net.st[t.sys][t.stops[0].id];
    if(origin && ctx.curSec()<t.stops[0].dep)ctx.map?.easeTo({
      center:[origin[3],origin[4]],zoom:Math.max(ctx.map.getZoom(),11.2),duration:500
    });
  }
  function recommend(box,rows) {
    const controls=rows.slice(0,2).map((row,i)=>{
      const action=el('button');
      action.append(el('b','',i?tr('備選','Alternative','次の候補'):tr('最早抵達','Earliest arrival','最早到着')),
        el('span','',line(row)));
      action.setAttribute('aria-label',tr('追蹤','Track','追跡')+' '+line(row));
      action.onclick=()=>track(row.t,row.stop.id);
      return action;
    });
    const focus=box.contains(document.activeElement)?Array.from(box.children).indexOf(document.activeElement):-1;
    box.replaceChildren(...controls);
    if(focus>=0)controls[focus]?.focus({preventScroll:true});
  }
  function mountTrip(){
    const card=el('details','smartTrip'),summary=el('summary');
    summary.append(el('strong','smartTitle'),el('span','smartFirst'));
    summary.setAttribute('aria-live','polite');
    const settings=el('div','walkSettings');
    let stored;
    try{stored=JSON.parse(localStorage.getItem('live-platform-walk'));}catch{}
    for(const sys of systems) {
      if(minutes.includes(stored?.[sys]))walks[sys]=stored[sys];
      const label=el('label'),select=el('select','walk-'+sys);
      for(const n of minutes)select.add(new Option(minute(n),n));
      select.value=walks[sys];
      select.onchange=()=>{
        walks[sys]=Number(select.value);
        try{localStorage.setItem('live-platform-walk',JSON.stringify(walks));}catch{}
        refresh();
      };
      label.append(el('span','',operator(sys)),select);
      settings.append(label);
    }
    card.append(summary,el('small','smartRule'),settings,el('div','smartList'),el('small','smartWhy'));
    card.hidden=true;
    $('tripOut').before(card);
    card.ontoggle=()=>{
      if(card.open && !card.hidden && innerWidth<=760)showRecommendation();
    };
  }
  function showRecommendation(){
    const pane=$('trip').closest('.pane');
    pane.scrollTop+=Math.max(0,$('smartTrip').getBoundingClientRect().top-pane.getBoundingClientRect().top-7);
  }
  function updateTrip(now) {
    const card=$('smartTrip');
    card.hidden=!request||!isToday() || request.date!==ctx.day();
    if(card.hidden || ctx.tab()!=='trip')return;
    const {A,B,filter,depart}=request;
    const start=Math.max(now,depart);
    const rows=suggestions(A,B,start,filter);
    const [best,other]=rows;
    for(const sys of systems){
      const label=$('walk-'+sys).parentElement;
      label.hidden=!A[sys]||!B[sys]||A[sys]===B[sys]||!(filter==='all'||filter===sys);
      if(!label.hidden)put(label.firstChild,operator(sys)+' · '+station(sys,A[sys]));
    }
    put($('smartTitle'),tr('智慧通勤','Commute','通勤')+' · '+(best?
      tr('最早 '+clock(best.eta)+' 抵達','Earliest ETA '+clock(best.eta),clock(best.eta)+' 到着見込'):
      tr('無合適直達車','No feasible direct train','直通列車なし')));
    put($('smartFirst'),best?line(best):tr('調整到月台的時間','Change time to platform','移動時間を変更'));
    put($('smartRule'),tr(clock(start)+' 出門。到月台需多久？另留 2 分鐘。','Leave at '+clock(start)+'. Set time to platform, plus a 2 min buffer.',clock(start)+' 出発。ホームまでの時間に余裕の2分を加算。'));
    recommend($('smartList'),rows);
    const why=[];
    if(best&&other&&other.out<best.out&&other.eta>best.eta) {
      const dep=minute(Math.round((best.out-other.out)/60)),arr=minute(Math.round((other.eta-best.eta)/60));
      why.push(tr('晚 '+dep+' 出發，早 '+arr+' 到。','Leave '+dep+' later and arrive '+arr+' earlier.',dep+'遅く出て'+arr+'早く到着。'));
    }
    if(systems.some(sys=>A[sys] && B[sys] && !ctx.trains[sys].length && (filter==='all'||filter===sys)))why.push(unavailable());
    why.push(tr('只比 6 小時內表定可搭的直達車。誤點用於估算抵達時間。請確認實際上下車站。','Direct trains scheduled within 6 h. Estimates include reported delays. Check the actual stations.','6時間以内に発車予定の直通列車を比較。到着は遅延を考慮した推定です。乗降駅をご確認ください。'));
    put($('smartWhy'),why.join(' '));
  }
  function route(results,filter='all') {
    if(!ctx)return;
    request=results?{A:results.A,B:results.B,filter,depart:toSec(results.route.depart),date:ctx.day()}:null;
    refresh();
  }
  function mountHome(){
    const saved=el('section','commuteHome'),top=el('div');
    const picker=el('select','commutePair'),flip=el('button','commuteFlip',tr('反向','Reverse','逆方向'));
    picker.setAttribute('aria-label',tr('通勤路線','Commute route','通勤区間'));
    picker.onchange=()=>{savedPair=Number(picker.value);swap=false;refresh();};
    flip.onclick=()=>{swap=!swap;refresh();};
    top.append(el('b','commuteHeading'),flip);
    const link=el('button','commuteQuery');
    link.append(el('strong','commuteLeg'),el('span','commuteArrival'));
    saved.append(top,picker,link);
    saved.hidden=true;
    $('pinnedStations').before(saved);
  }
  function updateHome(now,pairs){
    const home=$('commuteHome');
    home.hidden=!pairs.length||!isToday();
    if(home.hidden || ctx.tab()!=='info')return;
    const picker=$('commutePair');
    const labels=pairs.map(pair=>pair.map(ctx.commutes.label).join(' → '));
    if(labels.some((name,i)=>picker.options[i]?.text!==name)||labels.length!==picker.length){
      savedPair=0;swap=false;
      picker.replaceChildren(...labels.map((name,i)=>new Option(name,i)));
      picker.hidden=labels.length<2;
    }
    // The saved order is the morning leg. The reverse remains one tap away.
    const afternoon=ctx.curSec()>=15*3600;
    if(lastDirection!==afternoon)swap=false;
    lastDirection=afternoon;
    const back=swap!==afternoon;
    const [A,B]=back?[...pairs[savedPair]].reverse():pairs[savedPair];
    const a=ctx.commutes.label(A),b=ctx.commutes.label(B);
    const first=suggestions(A,B,now)[0];
    put($('commuteHeading'),tr('通勤','Commute','通勤')+' · '+(back?tr('回程','Return','復路'):tr('去程','Outbound','往路')));
    put($('commuteLeg'),a+' → '+b);
    put($('commuteArrival'),first?line(first):ctx.feed.tt==='wait'?tr('載入中','Loading','読込中'):
      systems.some(k=>A[k]&&B[k]&&!ctx.trains[k].length)?unavailable():tr('6 小時內無合適直達車','No suitable direct train within 6 h','6時間以内の候補なし'));
    $('commuteQuery').onclick=()=>{
      $('tWhen').value='';
      ctx.planTrip(a,b);
      $('smartTrip').open=true;
      $('trip').closest('.pane').scrollTop=0;
      if(!$('smartTrip').hidden && innerWidth<=760)showRecommendation();
    };
  }

  // Starting from a tracked train, pick an onward destination on the station
  // board. Compare the scheduled connection with options after live updates.
  function mountTransfer(){
    const box=el('section','smartTransfer'),label=el('label');
    const dest=el('select','transferDest');
    label.append(el('span','',tr('智慧轉乘','Connect to','乗換案内')),dest);
    const note=el('div','transferAdvice');
    note.setAttribute('role','status');
    box.append(label,note,el('div','transferList'));
    box.hidden=true;
    $('connectionTime').after(box);
    dest.onchange=refresh;
    $('connectionGap').addEventListener('change',refresh);
  }
  function updateTransfer(now) {
    const {sys,id,connection}=ctx.board;
    const box=$('smartTransfer'),dest=$('transferDest'),gap=Number($('connectionGap').value);
    box.hidden=!isToday() || !connection || !systems.includes(sys) || !ctx.trains[sys].length || !gap;
    if(box.hidden){if(!connection||!sys)transferKey='';return;}
    const {train,stop}=connection;
    if(!ctx.trains[train.sys].includes(train)){box.hidden=true;return;}
    const incoming=report(train),eta=stop.arr+(incoming?.delay||0)*60;
    const key=[sys,id,train.sys,train.no,stop.id,ctx.day(),ctx.trains[sys].length].join(':');
    if(transferKey!==key){
      transferKey=key;
      const destinations=new Set();
      for(const t of ctx.trains[sys]){
        if(t===train)continue;
        const i=t.stops.findIndex(s=>s.id===id);
        if(i<0 || t.stops[i].dep<stop.arr)continue;
        for(const s of t.stops.slice(i+1))if(s.id!==id && ctx.net.st[sys][s.id])destinations.add(s.id);
      }
      const list=[...destinations].map(d=>new Option(station(sys,d),d));
      list.sort((a,b)=>a.text.localeCompare(b.text,document.documentElement.lang));
      dest.replaceChildren(new Option(tr('選擇目的地','Choose destination','目的地を選択'),''),...list);
    }
    const info=$('transferAdvice'),choices=$('transferList');
    if(!dest.value){info.textContent='';choices.replaceChildren();return;}
    const scheduled=stop.arr+gap*60;
    const ready=Math.max(now,eta+gap*60);
    const end=eta+14400;
    const rows=options(sys,id,dest.value,scheduled,end,train);
    const plan=rows.filter(x=>x.dep<=stop.arr+14400).sort((x,y)=>x.arr-y.arr||x.dep-y.dep)[0];
    const viable=rows.filter(x=>x.dep>=ready&&!x.gone).sort(earliest);
    const warning=plan && (plan.gone || plan.dep<ready);
    const parts=[];
    if(warning)parts.push(tr(plan.t.no+' 次可能趕不上。','You may miss '+plan.t.no+'.',plan.t.no+' には間に合わない可能性があります。'));
    parts.push(viable.length?tr(clock(eta)+' 到站 · '+source(incoming)+'，預留 '+minute(gap)+'。','Arrival '+clock(eta)+' · '+source(incoming)+'. Allow '+minute(gap)+'.',clock(eta)+' 着 · '+source(incoming)+'、乗換時間 '+minute(gap)+'。'):
      tr('到站後 4 小時內無符合條件的直達車。','No suitable direct train within 4 h of arrival.','到着後4時間以内に条件に合う直通列車はありません。'));
    put(info,parts.join(' '));
    info.classList.toggle('risk',!!warning);
    recommend(choices,viable);
  }

  // A pickup link identifies only a dated public service and a scheduled stop.
  // Keep identifiers in the fragment. Never share coordinates or the search.
  function canPickUp(t) {
    if(!isToday()||!systems.includes(t?.sys))return false;
    const now=ctx.curSec(),last=t.stops.length-1,r=report(t);
    if(last<1 || t.pr?.t-now>43200)return false;
    return t.stops[last].arr+(r?.delay||0)*60>now && !passed(t,r,last,true);
  }
  function mountPickup() {
    const entry=el('button','pickup',tr('接人模式 · 分享到站時間','Share pickup time','お迎え · 到着時刻を共有'));
    const quick=el('button','pickupQuick',tr('接人模式','Pickup','お迎え'));
    quick.setAttribute('aria-label',entry.textContent);
    for(const button of [entry,quick]){
      button.hidden=true;
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls','pickupDialog');
    }
    entry.onclick=quick.onclick=()=>{
      const t=ctx.follow();
      if(!canPickUp(t))return;
      startPickup({sys:t.sys,no:t.no,date:ctx.day(),id:target?.t===t?target.stopId:null});
    };
    $('fStops').after(entry);
    $('fDetails').before(quick);
    const dlg=el('dialog','pickupDialog'),header=el('header'),actions=el('footer');
    dlg.setAttribute('aria-labelledby','pickupTitle');
    const close=el('button','pickupClose','×');
    close.setAttribute('aria-label',tr('關閉','Close','閉じる'));
    close.onclick=()=>dlg.close();
    header.append(el('h2','pickupTitle',tr('接人模式','Pickup','お迎え')),close);
    const label=el('label','pickupLabel',tr('接人車站','Meet at','お迎えの駅'));
    const picker=el('select','pickupStop');
    picker.onchange=()=>{pickup.id=picker.value;updatePickup();};
    label.append(picker);
    const status=el('div','pickupStatus');
    status.setAttribute('role','status');
    status.append(el('strong','pickupETA'),el('span','pickupSource'));
    const trackBtn=el('button','pickupTrack',tr('追蹤列車','Track train','追跡'));
    const share=el('button','pickupShare',tr('分享接人連結','Share pickup link','リンクを共有'));
    trackBtn.onclick=()=>{
      const t=updatePickup();
      if(t){const id=pickup.id;dlg.close();track(t,id);}
    };
    share.onclick=()=>{
      if(!updatePickup()||share.disabled)return;
      const {date,sys,no,id}=pickup;
      const link='/live/#pickup-'+[date,sys,no,id].join('-');
      dlg.close();
      window.railShare($('pickupTitle').textContent+' · '+$('pickupTrip').textContent+' · '+station(sys,id),link);
    };
    actions.append(trackBtn,share);
    dlg.append(header,el('b','pickupTrip'),label,status,el('small','pickupPrivacy',
      tr('連結僅含乘車日期、車次和接人站，當天有效。以車站公告為準。','The link includes only the service date, train and stop. Valid today. Check station notices.','リンクには当日の運行日、列車番号、駅のみを含みます。当日限り有効。駅の案内をご確認ください。')),actions);
    dlg.onclose=()=>{
      if(dlg.open)return;
      if(location.hash.startsWith('#pickup-'))history.replaceState(null,'',location.pathname+location.search);
      pickup=null;
    };
    document.body.append(dlg);
    function link(){
      const m=location.hash.match(/^#pickup-(\d{4}-\d\d-\d\d)-(tra|thsr)-(\d{1,6})-(\d{4})$/);
      if(m)startPickup({date:m[1],sys:m[2],no:m[3],id:m[4],shared:true});
      else if(pickup?.shared)dlg.close();
    }
    addEventListener('hashchange',link);
    link();
  }
  function startPickup(spec) {
    pickup=spec;
    $('pickupStop').replaceChildren();
    if(!$('pickupDialog').open)$('pickupDialog').showModal();
    updatePickup();
  }
  function updatePickup() {
    if(!pickup || !$('pickupDialog').open)return;
    const {sys,no,date}=pickup, picker=$('pickupStop');
    const trip=$('pickupTrip'),eta=$('pickupETA'),detail=$('pickupSource');
    const heading=date+' · '+operator(sys)+' '+no;
    function stop(reason) {
      put(trip,heading);
      put(eta,reason);put(detail,'');
      $('pickupLabel').hidden=$('pickupShare').hidden=$('pickupTrack').hidden=true;
    }
    if(date!==serviceDate())return stop(tr('連結限乘車當日使用','Valid on the service date only','乗車日のみ有効です'));
    if(!isToday())return stop(tr('請先回到即時地圖','Return to live mode','ライブ表示に戻ってください'));
    const trains=ctx.trains[sys];
    if(!trains.length)return stop(ctx.feed.tt==='wait'?tr('正在載入班表…','Loading timetable…','時刻表読込中…'):unavailable());
    const t=trains.find(t=>t.no===no);
    const unknown=tr('找不到這個班次或停靠站','Train or stop not found','列車または停車駅がありません');
    if(!t)return stop(unknown);
    const now=ctx.curSec(),r=report(t),late=(r?.delay||0)*60;
    if(!picker.length){
      for(const [i,s] of t.stops.entries()){
        if(!i || !ctx.net.st[sys][s.id])continue;
        if(pickup.shared ? s.id!==pickup.id : s.arr+late<=now||passed(t,r,i,true))continue;
        picker.add(new Option(station(sys,s.id),s.id));
      }
      if(!picker.length)return stop(pickup.shared?unknown:tr('沒有後續停靠站','No upcoming stops','これからの停車駅はありません'));
      if([...picker.options].some(o=>o.value===pickup.id))picker.value=pickup.id;
      pickup.id=picker.value;
    }
    const index=t.stops.findIndex((s,i)=>i>0 && s.id===pickup.id);
    if(index===-1)return stop(unknown);
    const name=station(sys,pickup.id);
    put(trip,heading+(pickup.shared?' · '+name:''));
    const arrival=t.stops[index].arr+late,remaining=Math.ceil((arrival-now)/60);
    const arrived=passed(t,r,index,true);
    const valid=!arrived && remaining>0;
    $('pickupLabel').hidden=!!pickup.shared;
    $('pickupTrack').hidden=!pickup.shared;
    $('pickupShare').hidden=!!pickup.shared;
    $('pickupShare').disabled=!valid;
    const status=arrived?tr('已到或已過站','Arrived or passed','到着・通過済み'):
      remaining<=0?tr('已過預估時間','Past estimated time','到着予定時刻を過ぎました'):
      tr('約 '+remaining+' 分鐘後',minute(remaining)+' away','あと約 '+minute(remaining));
    put(eta,clock(arrival)+' · '+status);
    put(detail,source(r)+(r?' · '+tr('更新 ','Updated ','更新 ')+localTime(r.time):
      tr(' · 無即時誤點資料',' · No live delay data',' · リアルタイムの遅延情報なし')));
    return t;
  }
  function refresh(){stamp='';update();}
  function update() {
    if(!ctx)return;
    const pairs=ctx.commutes.pairs(),t=ctx.follow(),b=ctx.board;
    if(target?.t!==t)target=null;
    $('pickupQuick').hidden=$('pickup').hidden=!canPickUp(t);
    updatePickup();
    // Only rescan direct trains on a new minute, report or changed selection.
    const now=Math.ceil(ctx.curSec()/60)*60;
    const tick=[now,ctx.day(),ctx.sim.on,ctx.tab(),ctx.feed.tt,ctx.feed.tra,ctx.live.traAt,ctx.live.tra.size,
      ctx.trains.tra.length,ctx.trains.thsr.length,b.sys,b.id,b.connection?.train.no,b.connection?.stop.id,
      $('connectionGap').value,JSON.stringify(pairs)].join(':');
    if(stamp===tick)return;
    stamp=tick;
    updateTrip(now);
    updateHome(now,pairs);
    updateTransfer(now);
  }
  function attach(context) {
    ctx=context;tr=ctx.mapText;
    mountHome();mountTrip();mountTransfer();mountPickup();
    refresh();
  }
  window.liveCommute={attach,route,update};
})();
