/* Display tools share the map's clock, day and in-memory feeds. Only the
   history dialog makes a request, to a public aggregate (never to TDX). */
'use strict';
window.liveDesk = (() => {
  const $ = id => document.getElementById(id);
  const {fresh,escapeText:esc,tTra,localTime,savedTrains} = window.railData;
  let c, tr;
  const api = {attach,refresh(){}};
  const name = (sys,id,fallback) => c.stationLabel(c.net.st[sys][id] || [fallback || id]);
  const icon = d => '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  const clockIcon = 'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2M3 3l2 2m16-2-2 2';
  const boardIcon = 'M3 4h18v15H3zM3 9h18M10 9v10M6 14h1m7 0h4M7 19v2m10-2v2';
  const warnIcon = 'M12 3 2 20h20ZM12 10v4m0 3v.1';
  function dialog(id,title,body) {
    const el=document.createElement('dialog');
    el.id=id;
    el.className='railDialog';
    el.dataset.original='';
    el.setAttribute('aria-labelledby',id+'Title');
    el.innerHTML='<header><h2 id="'+id+'Title">'+title+'</h2><form method="dialog"><button aria-label="'+tr('關閉','Close','閉じる')+'">×</button></form></header>'+body;
    el.addEventListener('close',()=>{
      if (document.activeElement===document.body) $('toolsBtn').focus({preventScroll:true});
    });
    document.body.append(el);
    return el;
  }
  function attach(context) {
    c=context; tr=c.mapText;
    if (!$('railTools')) return;
    const titles=[
      ['openDepartures',boardIcon,tr('到站大字看板','Station display','発着ボード')],
      ['openDisruptions',warnIcon,tr('誤點地圖','Delay map','遅延マップ')],
      ['startLapse',clockIcon,tr('全日縮時','Day in a minute','一日を早送り')],
      ['liveAdventure','M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 3v18m6-14 1.4 3 3.1.3-2.3 2.2.6 3.2-2.8-1.6-2.8 1.6.6-3.2-2.3-2.2 3.1-.3Z',tr('鐵道任務','Rail missions','鉄道ミッション')]
    ];
    for(const [id,d,label] of titles) $(id).innerHTML=icon(d)+'<span>'+label+'</span>';
    ($('openTrends')||$('lateOut')).insertAdjacentHTML('beforebegin',`<div class="railInspect" data-original>
      <button type="button" id="delayLayer" aria-pressed="false">${icon(warnIcon)}${titles[1][2]}</button>
      <button type="button" id="delayForecast" aria-haspopup="dialog">${icon(clockIcon)}${tr('誤點預估','Delay outlook','遅延予測')}</button>
    </div><section id="delayAreas" data-original hidden></section>`);
    const updateBoard=stationDisplay(), updateMap=delayMap(), updateOdds=predictions();
    dayReplay();
    api.refresh=()=>{updateBoard();updateMap();updateOdds();};
  }

  function stationDisplay(){
    const wall=dialog('stationDisplay',tr('車站大字看板','Station display','発着ボード'),`
      <div class="wallControls">
        <select id="wallStation" aria-label="${tr('選擇車站','Select station','駅を選択')}"></select>
        <select id="wallMode" aria-label="${tr('到站或發車','Arrivals or departures','到着・出発')}">
          <option value="arr">${tr('到站','Arrivals','到着')}</option>
          <option value="dep">${tr('發車','Departures','出発')}</option>
        </select>
        <select id="wallDir" aria-label="${tr('方向','Direction','方面')}"></select>
      </div>
      <div class="wallInfo"><h3 id="wallName"></h3><time id="wallClock"></time></div>
      <div id="wallSource"></div>
      <div id="wallRows"></div>`);
    const station=$('wallStation'), mode=$('wallMode'), dir=$('wallDir'), rows=$('wallRows');
    const operators={tra:tr('臺鐵','TRA','台鉄'),thsr:tr('高鐵','THSR','台湾高鉄'),trtc:tr('北捷','Taipei Metro','台北MRT')};
    let last='';
    function fill(){
      if(station.length)return;
      for(const [sys,title] of Object.entries(operators)){
        const group=document.createElement('optgroup');
        group.label=title;
        for(const id of Object.keys(c.net.st[sys])) {
          const text=(sys==='trtc'?id+' ':'')+name(sys,id);
          group.append(new Option(title+' · '+text,sys+'-'+id));
        }
        station.append(group);
      }
    }
    function change(){
      const [sys,id]=station.value.split('-');
      $('wallName').textContent=name(sys,id);
      mode.hidden=dir.hidden=sys==='trtc';
      const options=sys==='thsr'?[tr('南下','Southbound','南行'),tr('北上','Northbound','北行')]:
        [tr('順行','Clockwise','順行'),tr('逆行','Anticlockwise','逆行')];
      dir.replaceChildren(new Option(tr('全部方向','Both ways','両方面'),''),...options.map((x,i)=>new Option(x,i)));
      if(!c.show[sys]&&!c.sim.on) $('t-'+sys).click();
      last='';
      update();
    }
    function open(){
      fill();
      const {sys,id}=c.board.sys?c.board:c.pins()[0]||{sys:'tra',id:'1000'};
      station.value=sys+'-'+id;
      if(!station.value) station.selectedIndex=0;
      wall.showModal();
      change();
      station.focus();
    }
    $('openDepartures').onclick=open;
    const big=document.createElement('button');
    big.type='button';big.id='bLarge';big.dataset.original='';
    big.setAttribute('aria-haspopup','dialog');
    big.title=tr('大字看板','Large display','発着ボード');
    big.setAttribute('aria-label',big.title);
    big.innerHTML=icon(boardIcon);
    $('bCount').after(big);
    big.onclick=open;
    station.onchange=change;
    mode.onchange=dir.onchange=()=>{last='';update();};
    const wait=minutes=>minutes>0?tr(minutes+' 分後','In '+minutes+' min',minutes+'分後'):tr('即將到站','Due','まもなく');
    function update() {
      if(!wall.open)return;
      const [sys,id]=station.value.split('-'), dep=mode.value==='dep', now=c.curSec(), real=Date.now();
      const replay=c.sim.on, metro=sys==='trtc';
      $('wallClock').textContent=c.hm(now);
      const key=[Math.floor(now/10),replay,c.live.traAt,c.live.tra.size,c.live.metroAt,c.feed.tt,
        c.feed.tra,c.feed.metro,c.trains[sys].length,c.day].join('/');
      if(last===key)return;
      last=key;
      const source=tr('依時刻表','Timetable','時刻表');
      const reports= !replay && c.show.tra && c.feed.tra==='ok' && fresh(c.live.traAt,real);
      const list=[];
      let info=source;
      if(metro){
        info=tr('北捷進站預估','Metro arrival estimates','台北MRT 到着予測');
        if(!replay) for(const row of c.live.metro){
          if(row.StationID!==id || (row.ServiceStatus!=null && row.ServiceStatus!==0) ||
            !Number.isFinite(row.EstimateTime)||row.EstimateTime<0||real-row.reportedAt>=180000)continue;
          const left=Math.max(0,Math.ceil((row.reportedAt+row.EstimateTime*60000-real)/60000));
          list.push({when:now+left*60,train:row.LineID||id,to:name(sys,row.DestinationStationID||row.DestinationStaionID,row.DestinationStationName?.Zh_tw),status:wait(left)});
        }
      }else if(!c.sim.sample && (replay||c.day===c.serviceDate())){
        if(sys==='tra'&&reports) info=tr('誤點更新 ','Reports at ','遅延更新 ')+localTime(c.live.traAt);
        for(const train of c.trains[sys]){
          if(dir.value!=='' && String(train.dir)!==dir.value)continue;
          const i=train.stops.findIndex(s=>s.id===id);
          if(i<0 || (dep?i===train.stops.length-1:i===0))continue;
          const r=sys==='tra'&&reports?c.live.tra.get(train.no):null;
          const report=r&&fresh(r.time,real)?r:null;
          const delay=report?.delay||0;
          const stop=train.stops[i], planned=dep?stop.dep:stop.arr;
          const when=planned+delay*60;
          if(when<now-30 || when>now+4*3600)continue;
          if(report?.at){
            const index=train.stops.findIndex(s=>s.id===report.at);
            if(index>i || (index===i && report.status===2))continue;
          }
          const type=sys==='tra'?c.railLocale.tr(tTra(train)[1]):operators.thsr;
          const status=report?(delay?tr('晚 '+delay+' 分','+'+delay+' min',delay+'分遅れ'):tr('準點','On time','定刻')):source;
          list.push({when,planned,delay,no:train.no,train:type+' '+train.no,
            to:dep?name(sys,train.stops.at(-1).id,train.head):name(sys,train.stops[0].id,train.from),status});
        }
      }
      const origin=replay?tr('時刻表回放','Replay','再生'):info;
      const heading=metro?tr('到站','Arrivals','到着'):dep?tr('發車時間及終點站','Departures and destinations','出発時刻・行先'):tr('到站時間及起站','Arrivals and origins','到着時刻・始発駅');
      $('wallSource').textContent=[metro?'':c.day,origin,heading].filter(Boolean).join(' · ');
      const active=rows.contains(document.activeElement)?document.activeElement.dataset.run:null;
      const markup=list.sort((a,b)=>a.when-b.when).slice(0,12).map(item=>{
        const tag=item.no?'button':'div';
        const tomorrow=item.when>=86400?'<sup>+1</sup>':'';
        return `<${tag} class="wallTrain"${item.no?' type="button" data-run="'+esc(item.no)+'"':''}>
          <time>${c.hm(item.when)}${tomorrow}${item.delay?'<s>'+c.hm(item.planned)+'</s>':''}</time>
          <b>${esc(item.to)}</b><span>${esc(item.train)}</span>
          <strong class="${item.delay?'wallLate':''}">${esc(item.status)}</strong></${tag}>`;
      }).join('');
      const empty=metro?tr('目前沒有進站預報','No arrival estimates','到着予測がありません'):
        (c.trains[sys].length&&!c.sim.sample)?tr('未來四小時沒有符合條件的班次','No matching trains in the next four hours','今後4時間は該当列車がありません'):
        tr('目前沒有可用班表','Timetable unavailable','時刻表を取得できません');
      rows.innerHTML=markup||'<p>'+empty+'</p>';
      if(active)Array.from(rows.children).find(x=>x.dataset.run===active)?.focus({preventScroll:true});
    }
    rows.onclick=e=>{
      const no=e.target.closest('[data-run]')?.dataset.run;
      if(!no)return;
      wall.close(); c.findTrain(no,station.value.split('-')[0]);
    };
    return update;
  }

  function predictions(){
    const popup=dialog('railForecast',tr('臺鐵誤點預估','TRA delay outlook','台鉄の遅延予測'),`
      <form id="forecastForm"><label>${tr('臺鐵車次','Train number','列車番号')}
        <input required type="text" inputmode="numeric" maxlength="6" placeholder="176"></label>
        <button type="submit">${tr('查看','Check','表示')}</button></form>
      <div id="forecastSaved"></div>
      <div id="forecastResults" role="status"></div>
      <p>${tr('取最近 30 個完整日，每個車次每天最後一筆有效回報。晚 3 分鐘以上算誤點。取樣位置和時間每天不同，無法推算特定車站的到站時間。','Based on the last valid report per train on each of the past 30 full days. Late means 3+ minutes. Sampling points vary. This does not predict arrival at a specific stop.','過去30日間の各日の最終有効報告を使用。3分以上の遅れを遅延とします。観測地点は日によって異なり、特定駅の到着予測には使えません。')}</p>`);
    const form=$('forecastForm'), field=form.querySelector('input'), results=$('forecastResults');
    let history, number, stamp, historyDay, generation=0;
    function refresh(){
      if(!popup.open || !number || history===undefined)return;
      const current=!c.sim.on && c.feed.tra==='ok'&&c.live.tra.get(number);
      const report=current&&fresh(current.time)?current:null;
      const tick=[number,report?.time,report?.delay,c.serviceDate()].join('/');
      if(tick===stamp)return;
      stamp=tick;
      const row=history?.runs?.[number];
      const state=report?(report.delay?tr('目前晚 '+report.delay+' 分','Current delay '+report.delay+' min','現在の遅れ '+report.delay+' 分'):tr('目前準點','On time now','現在定刻')):
        tr('無即時回報','No live report','現在の報告なし');
      let summary='';
      if(!history || historyDay!==c.serviceDate())summary=tr('歷史資料暫時無法取得','History unavailable','履歴を取得できません');
      else if(!row||row.days<3)summary=tr('僅有 '+(row?.days||0)+' 天紀錄，滿 3 天才提供預估。','Only '+(row?.days||0)+' sampled days. At least 3 are required.','観測は'+(row?.days||0)+'日分です。3日分から予測を表示します。');
      else{
        const risk=Math.round(100*(row.days-row.onTime)/row.days);
        const bar=tr('依歷史估算誤點機率','Historical chance of delay','過去の遅延率による推定');
        const label=tr(`取樣 ${row.days} 天，${row.onTime} 天晚不到 3 分鐘。平均晚 ${row.avg} 分。`,
          `${row.onTime} of ${row.days} sampled days under 3 min late. Average delay ${row.avg} min.`,
          `観測${row.days}日中、遅れ3分未満は${row.onTime}日。平均${row.avg}分の遅れ。`);
        summary=`<div class="forecastRate"><span>${bar}</span><b>${risk}%</b></div><progress max="100" value="${risk}" aria-label="${bar}"></progress><p>${esc(label)}</p>`;
      }
      results.innerHTML=`<div class="forecastLead"><b>${esc(number)}</b> ${state}</div>${summary}`+
        (history && historyDay===c.serviceDate()?'<small>'+esc(history.from)+' – '+esc(history.to)+'</small>':'');
    }
    function choose(no){
      number=no;field.value=no;stamp='';refresh();
    }
    form.onsubmit=e=>{
      e.preventDefault();
      const no=field.value.normalize('NFKC').trim().replace(/^0+(?=\d)/,'');
      if(!/^[1-9]\d{0,5}$/.test(no)) {
        field.setCustomValidity(tr('請輸入臺鐵車次','Enter a TRA train number','台鉄の列車番号を入力してください'));field.reportValidity();return;
      }
      choose(no);
    };
    field.oninput=()=>field.setCustomValidity('');
    $('delayForecast').onclick=async()=>{
      const token=++generation;
      const known=c.follow?.sys==='tra'?c.follow.no:null;
      const suggested=[...new Set([known,...savedTrains(),...c.live.tra.keys()].filter(no=>/^[1-9]\d{0,5}$/.test(no)))].slice(0,6);
      $('forecastSaved').replaceChildren(...suggested.map(no=>{
        const b=document.createElement('button');
        b.type='button';b.textContent=no;b.onclick=()=>{field.setCustomValidity('');choose(no);};return b;
      }));
      field.setCustomValidity('');
      history=undefined;
      historyDay=c.serviceDate();
      choose(known||number||suggested[0]||'176');
      results.textContent=tr('讀取歷史紀錄…','Loading reports…','履歴を読込中…');
      popup.showModal();
      try {
        const data=await window.railData.delayHistory?.();
        if(token!==generation)return;
        history=data||null;
      } catch {if(token!==generation)return;history=null;}
      refresh();
    };
    return refresh;
  }
  // Group by the reporting station, independent of how many markers are
  // clustered. Only trace a leg if the public report identifies its side.
  function delayMap(){
    const layer=$('delayLayer'), info=$('delayAreas'), shortcut=$('openDisruptions');
    let enabled=false, stamp='', plotted=false, areas=[];
    const source='live-delays', map=c.map;
    function plot(features){
      if(!features.length&&!plotted)return;
      if(!map.getSource('rail'))return;
      const data={type:'FeatureCollection',features};
      if(map.getSource(source)) map.getSource(source).setData(data);
      else{
        map.addSource(source,{type:'geojson',data});
        const color=['step',['get','max'],'#eaa127',10,'#ed4545'];
        map.addLayer({id:source+'-leg',source,type:'line',filter:['==',['geometry-type'],'LineString'],
          layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':color,'line-opacity':.86,
            'line-width':['interpolate',['linear'],['zoom'],6,5,13,12]}},'st');
        map.addLayer({id:source+'-station',source,type:'circle',filter:['==',['geometry-type'],'Point'],
          paint:{'circle-color':color,'circle-radius':['interpolate',['linear'],['get','n'],1,11,4,20,10,30],
            'circle-opacity':.32,'circle-stroke-color':color,'circle-stroke-width':2}},'st');
      }
      plotted=!!features.length;
      api.hasAreas=plotted;
    }
    function update(){
      if(!enabled && !plotted){info.hidden=true;stamp='';return;}
      const active=enabled && !c.sim.on && c.show.tra && c.feed.tra==='ok' && fresh(c.live.traAt) && !window.liveFilm?.active;
      const key=[enabled,active,c.sim.on,c.show.tra,c.live.traAt,c.live.tra.size,c.trains.tra.length].join('/');
      if(key===stamp)return;
      stamp=key;
      const groups=new Map(), features=[];
      if(active){
        const byNo=new Map(c.trains.tra.map(train=>[train.no,train]));
        for(const r of c.live.tra.values()){
          if(!fresh(r.time)||r.delay<3||!Object.hasOwn(c.net.st.tra,r.at))continue;
          const group=groups.get(r.at)||{id:r.at,n:0,max:0,legs:new Map()};
          group.n++;group.max=Math.max(group.max,r.delay);
          groups.set(r.at,group);
          if(r.status!==0&&r.status!==2)continue;
          const train=byNo.get(r.no);
          const i=train?.stops.findIndex(s=>s.id===r.at);
          if(!(i>=0))continue;
          const to=train.stops[i+(r.status===0?-1:1)]?.id;
          if(to && to!==r.at)group.legs.set(to,Math.max(group.legs.get(to)||0,r.delay));
        }
      }
      const sorted=[...groups.values()].sort((a,b)=>b.n-a.n||b.max-a.max);
      areas=sorted;
      for(const {id,n,max,legs} of sorted){
        const pos=c.net.st.tra[id];
        features.push({type:'Feature',properties:{id,n,max},geometry:{type:'Point',coordinates:[pos[3],pos[4]]}});
        for(const [to,delay] of legs){
          const path=c.path('tra',id,to);
          if(!path||path.pts.length<2)continue;
          features.push({type:'Feature',properties:{id,max:delay},geometry:{type:'LineString',coordinates:path.pts.map(p=>c.unproj(...p))}});
        }
      }
      plot(features.sort((a,b)=>a.properties.max-b.properties.max));
      info.hidden=!enabled;
      if(!enabled)return;
      const status=c.sim.on?tr('回放不套用誤點','Delays are hidden during replay','再生中は遅延を表示しません'):
        !c.show.tra?tr('請開啟臺鐵圖層','Enable the TRA layer','台鉄レイヤーを有効にしてください'):
        !active||!c.live.tra.size?tr('暫無即時回報','No current reports','現在の報告なし'):
        !sorted.length?tr('目前沒有可定位的誤點回報','No mapped delay reports','位置の分かる遅延報告はありません'):
        tr('各站回報班數與最長誤點','Reports and longest delay by stop','駅別の報告数・最大遅延');
      info.innerHTML='<p>'+status+'</p>';
      for(const {id,n,max} of sorted.slice(0,6)){
        const b=document.createElement('button');
        b.type='button';b.dataset.station=id;
        const value=tr(n+' 班 · 晚 '+max+' 分',n+' · +'+max+' min',n+'本 · '+max+'分遅れ');
        b.innerHTML='<span>'+esc(name('tra',id))+'</span><strong class="'+(max>=10?'wallLate':'')+'">'+value+'</strong>';
        b.onclick=()=>{
          const v=c.net.st.tra[id];
          c.closeBoard();c.select(null);
          if(innerWidth<=760)c.foldSide(true);
          map.easeTo({center:[v[3],v[4]],zoom:10.3,pitch:0,bearing:0,duration:420});
          c.note(name('tra',id)+' · '+value);
        };
        info.append(b);
      }
      if(sorted.length) info.insertAdjacentHTML('beforeend',`<p class="delayKey"><i></i>3–9 ${tr('分','min','分')}　<i></i>10+ ${tr('分','min','分')} · ${localTime(c.live.traAt)}</p>
        <small>${tr('圓圈越大，該站回報的誤點列車越多。色線是進出站列車的推估區間，不代表封線。','Larger rings mean more late trains. Lines show estimated approach or departure legs, not closures.','円の大きさは遅延列車数、線は推定走行区間です。運休情報ではありません。')}</small>`);
    }
    function toggle(){
      enabled=!enabled;
      for(const btn of [layer,shortcut])btn.setAttribute('aria-pressed',String(enabled));
      if(enabled){
        if(c.board.sys)c.closeBoard();
        if(c.follow)c.select(null);
        if(!c.show.tra)$('t-tra').click();
        c.setTab('late');
        layer.closest('.pane').scrollTop=0;
      }
      update();
    }
    layer.onclick=shortcut.onclick=toggle;
    // At country scale a cluster can completely cover its station ring.
    // Keep the worst report legible above the train canvas, with a leader
    // pointing to the actual stop. Suppress overlapping labels in dense areas.
    api.drawAreas=(ctx,w,h)=>{
      if(!plotted)return;
      const occupied=[];
      ctx.save();
      ctx.font='bold 13px system-ui';
      ctx.textAlign='center';ctx.textBaseline='middle';
      for(const {id,max} of areas){
        const v=c.net.st.tra[id], {x,y}=map.project([v[3],v[4]]);
        if(x<0||x>w||y<0||y>h)continue;
        const label='+'+max+'′', size=Math.ceil(ctx.measureText(label).width)+16;
        const left=x>w*.55?x-size-19:x+19, top=y-7;
        if(occupied.some(b=>Math.abs(top-b.top)<25&&left<b.right+3&&left+size+3>b.left))continue;
        occupied.push({left,top,right:left+size});
        ctx.fillStyle=ctx.strokeStyle=max>=10?'#b82122':'#9b4d00';
        ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(left+size/2,top+11);ctx.stroke();
        ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill();
        ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
        ctx.beginPath();
        if(ctx.roundRect)ctx.roundRect(left,top,size,22,7);
        else ctx.rect(left,top,size,22);
        ctx.fill();ctx.stroke();ctx.fillStyle='#fff';
        ctx.fillText(label,left+size/2,top+11);
      }
      ctx.restore();
    };
    api.restyle=()=>{stamp='';update();};
    api.suspend=()=>{if(plotted){plot([]);stamp='';}};
    return update;
  }
  // A service day can end after 24:00. Keep a continuous clock until the
  // last arrival, then hold the last frame until the user chooses to replay.
  function dayReplay(){
    const {sim,map}=c;
    const title=tr('一分鐘看全天班次','A day in one minute','一日の運行を1分で再生');
    const el=document.createElement('dialog');
    el.id='dayReplay';
    el.dataset.original='';
    el.setAttribute('aria-label',title);
    el.innerHTML=`<div class="dayReadout">
      <div><small id="dayDate"></small><b id="dayCount"></b></div><time id="dayTime"></time>
      </div><div class="dayControls">
        <div class="dayLimits"><small id="dayFirst"></small><small id="dayLast"></small></div>
        <input id="dayRange" type="range" aria-label="${title}">
        <div class="dayActions"><button type="button" id="dayToggle"></button>
          <button type="button" id="dayExit">${tr('回到即時','Back to live','現在に戻る')}</button></div>
      </div>`;
    document.body.append(el);
    const slider=$('dayRange'), play=$('dayToggle'), clock=$('dayTime');
    const names={tra:tr('臺鐵','TRA','台鉄'),thsr:tr('高鐵','THSR','高鉄')};
    const format=t=>c.hm(t)+(t>=86400?' +1':'');
    let view,lastTick,systems;
    function position(sec,run) {
      const {start,end}=sim.lapse;
      Object.assign(sim,{base:sec,t0:performance.now(),x:run?(end-start)/60:0});
      play.textContent=run?tr('暫停','Pause','一時停止'):sec===end?tr('再看一次','Replay','もう一度'):tr('繼續','Resume','再開');
      lastTick=-Infinity;
      display(sec);
    }
    function display(sec){
      slider.value=Math.floor(sec);
      clock.textContent=format(sec);
      slider.setAttribute('aria-valuetext',clock.textContent);
    }
    function overview(){
      if(!sim.lapse)return;
      map.resize?.();
      const size=el.clientHeight;
      const top=Math.min(size*.30,el.firstElementChild.offsetHeight+20);
      const bottom=Math.min(size*.36,el.lastElementChild.offsetHeight+40);
      map.fitBounds(c.bounds,{padding:{top,bottom,left:14,right:14},duration:0,bearing:0,pitch:0});
    }
    function startPlayback(){
      if(sim.lapse || sim.sample || window.liveFilm?.active)return;
      systems=Object.keys(names).filter(sys=>c.show[sys]&&c.trains[sys].length);
      const service=systems.flatMap(sys=>c.trains[sys]);
      const start=Math.min(...service.map(t=>t.stops[0].dep));
      const end=Math.max(...service.map(t=>t.stops.at(-1).arr));
      if(c.day!==c.serviceDate()||!(end>start)){
        c.note(tr('需要今日班表，請開啟臺鐵或高鐵圖層。','Enable TRA or THSR with today’s timetable.','本日の台鉄または高鉄の時刻表を有効にしてください。'));
        return;
      }
      if($('tDay')?.getAttribute('aria-expanded')==='true')$('tDay').click();
      c.openTime(false);
      c.closeBoard();
      c.select(null);
      map.stop?.();
      view={center:map.getCenter(),zoom:map.getZoom(),pitch:map.getPitch?.()||0,bearing:map.getBearing?.()||0};
      c.setSim(start,0);
      sim.lapse={start,end};
      api.suspend();
      slider.min=start;slider.max=end;
      $('dayFirst').textContent=tr('首班 ','First ','始発 ')+format(start);
      $('dayLast').textContent=tr('末班 ','Last ','最終 ')+format(end);
      $('dayDate').textContent=c.day+' · '+tr('班表縮時','Timetable','時刻表再生');
      document.body.classList.add('in-lapse');
      document.querySelector('main').scrollIntoView({block:'start',behavior:'instant'});
      el.showModal();
      overview();
      position(start,true);
      play.focus();
    }
    function leave(){
      if(!sim.lapse)return;
      delete sim.lapse;
      document.body.classList.remove('in-lapse');
      el.close();
      c.goLive();
      map.resize?.();
      map.jumpTo(view);
      $('toolsBtn').focus({preventScroll:true});
    }
    $('startLapse').onclick=startPlayback;
    if($('td-help')){
      const open=document.createElement('button');
      open.id='tdLapse';open.textContent=title;open.type='button';open.setAttribute('aria-haspopup','dialog');
      open.onclick=startPlayback;
      $('td-help').after(open);
    }
    $('dayExit').onclick=leave;
    el.oncancel=e=>{e.preventDefault();leave();};
    play.onclick=()=>{
      const current=c.curSec();
      position(current>=sim.lapse.end?sim.lapse.start:current,!sim.x);
    };
    slider.oninput=()=>position(+slider.value,false);
    slider.onkeydown=e=>{if(e.key===' '){e.preventDefault();if(!e.repeat)play.click();}};
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&sim.lapse&&sim.x)position(c.curSec(),false);
    });
    window.addEventListener('resize',overview);
    api.lapseFrame=(ts,now,ctx,screen)=>{
      const counts={tra:0,thsr:0};
      ctx.save();
      ctx.strokeStyle='#15283c';ctx.lineWidth=1.25;
      for(const train of c.shown){
        if(now<train.stops[0].dep || now>train.stops.at(-1).arr)continue;
        counts[train.sys]++;
        const [x,y]=screen(train.x,train.y);
        ctx.fillStyle=train.sys==='thsr'?'#ff982e':'#63bbff';
        ctx.beginPath();
        ctx.arc(x,y,train.sys==='thsr'?4:3,0,2*Math.PI);
        ctx.fill();ctx.stroke();
      }
      ctx.restore();
      if(now===sim.lapse.end&&sim.x)position(now,false);
      if(ts-lastTick<100)return;
      lastTick=ts;
      display(now);
      $('dayCount').innerHTML=systems.map(sys=>'<span class="day-'+sys+'">'+names[sys]+' '+counts[sys]+'</span>').join('　');
    };
  }
  return api;
})();
