/* Rail missions reuse the map's current day, loaded train objects and canvases.
   No second clock, network polling, account, location or uploaded ride history. */
'use strict';
window.railAdventure=(()=>{
  const $=id=>document.getElementById(id);
  const {escapeText:esc}=window.railData;
  const passKey='live-passport-v1',photoKey='live-film-days';
  let c,tr,dialog,play,selected,shot,lastTrain;
  const text=(a,b,d)=>tr(a,b,d);
  const today=()=>c.serviceDate();
  const dateIndex=()=>Math.floor(Date.parse(today())/86400000);
  const station=(sys,id)=>c.net.st[sys]?.[id]?c.stationLabel(c.net.st[sys][id]):id;
  const pair=(sys,from,to)=>station(sys,from)+' → '+station(sys,to);
  const kind=t=>t.sys==='trtc'?'metro':t.sys==='thsr'?'hsr':String(t.code||'tra');
  const category=code=>({
    hsr:text('高鐵','THSR','台湾高鉄'),metro:text('台北捷運','Taipei Metro','台北メトロ'),
    1:text('太魯閣','Taroko','太魯閣'),2:text('普悠瑪','Puyuma','普悠瑪'),
    3:text('自強','Tze-Chiang','自強'),11:text('自強 3000','Tze-Chiang 3000','自強 3000'),
    4:text('莒光','Chu-Kuang','莒光'),5:text('復興','Fu-Hsing','復興'),
    6:text('區間','Local','区間'),10:text('區間快','Fast Local','区間快'),7:text('普快','Ordinary','普通')
  })[code]||text('臺鐵','TRA','台鉄');
  const service=t=>category(kind(t))+' '+(t.line||t.no);
  const valid=t=>t&&today()===c.day&&!c.sim.sample&&
    (t.sys==='trtc'?c.shown.includes(t):c.trains[t.sys].includes(t));
  const unavailable=()=>text('請先載入今天的班表。','Load today’s timetable first.','本日の時刻表を読み込んでください。');
  const localError=()=>text('無法儲存。請允許此網站使用瀏覽器儲存空間。','Storage unavailable. Allow this site to save data.','ブラウザでこのサイトのデータ保存を許可してください。');
  function read(key,fallback=[]){
    try{
      const result=JSON.parse(localStorage.getItem(key));
      return Array.isArray(result)===Array.isArray(fallback)&&result&&typeof result==='object'?result:fallback;
    }catch{return fallback;}
  }
  function save(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
  }
  function message(label){
    const el=$('adMessage');
    if(el){el.textContent=label;el.hidden=!label;}
  }

  // Use only equivalent consecutive calls. An express that passes the game's
  // platform is never scored as if it had stopped there.
  function leg(t,index){
    if(!t||!c.gameStops[t.sys]||!/^\d{1,6}$/.test(t.no))return null;
    const a=t.stops[index],b=t.stops[index+1],ids=c.gameStops[t.sys];
    if(!a||!b||ids.indexOf(b.id)<1||ids.indexOf(b.id)!==ids.indexOf(a.id)+1)return null;
    const duration=b.arr-a.dep;
    if(!Number.isInteger(duration)||duration<60||duration>7200)return null;
    return {t,index,from:a.id,to:b.id,dep:a.dep,duration};
  }
  function findStage(t){
    if(!t||!c.gameStops[t.sys])return null;
    const live=c.shown.includes(t)&&leg(t,t.pr?.i);
    if(live)return live;
    for(let i=0;i<t.stops.length-1;i++){
      const candidate=leg(t,i);
      if(candidate)return candidate;
    }
    return null;
  }
  function challenge(){
    if(c.day!==today()||c.sim.sample)return null;
    const preferred=findStage(selected);
    if(preferred)return preferred;
    const live=c.shown.map(t=>leg(t,t.pr?.i)).filter(Boolean);
    const options=live.length?live:[...c.trains.tra,...c.trains.thsr].map(findStage).filter(Boolean);
    return options.length?options[dateIndex()%options.length]:null;
  }
  function clock(stage){
    const {t,index,duration,dep}=stage;
    const here=!c.sim.on&&c.shown.includes(t)&&t.pr?.i===index&&t.pr.f>=0&&t.pr.f<.9;
    // Both games display whole seconds. Sample location and time at the
    // same instant so a fractional second can't shift the arrival minute.
    const elapsed=here?Math.floor(duration*t.pr.f):0;
    const current=here&&c.gameLeg({...t,pr:{...t.pr,f:elapsed/duration}});
    const inMotion=current&&Number.isFinite(current.part)&&elapsed<=duration-30;
    return {elapsed:inMotion?elapsed:0,replay:inMotion?'0':'1',
      part:inMotion?Math.round(current.part*1000):0,
      at:Math.floor((inMotion?t.pr.t+t.delay*60:dep)%86400)};
  }
  function start(stage,when){
    if(!valid(stage.t))return message(unavailable());
    const {t,from,to,duration}=stage,{part,at,replay,elapsed}=when;
    const signature=[t.sys,t.no,from,to,part,at,replay].join('/');
    try{sessionStorage.setItem('live-race-ticket',JSON.stringify({signature,day:today(),elapsed,duration}));}
    catch{return message(localError());}
    const query=new URLSearchParams({src:t.sys,run:t.no,from,to,live:'challenge',part,at,replay});
    if(t.sys==='tra'&&to==='6210')query.set('extended','1');
    location.assign(c.railLocale.path(t.sys==='thsr'?'/thsr/':'/hualien/')+'?'+query);
  }
  function raceCard(){
    const stage=challenge();
    const out=$('adRace');
    if(!stage){
      out.textContent=c.day===today()&&!c.sim.sample&&c.feed.tt==='ok'?
        text('今天的班表沒有可挑戰的南下停站區間。','No matching southbound stop pairs today.','本日のダイヤに対象の南行区間はありません。'):unavailable();
      return;
    }
    const {t,from,to,duration}=stage,when=clock(stage);
    const best=read('live-race-best',{});
    const subtitle=selected&&t!==selected?
      text('所選班次沒有支援的停站區間，試試這班。','This service has no matching stop pair. Try this run.','選択した列車に対象区間がないため、別の列車を提案します。'):'';
    out.innerHTML=`
      <div class="ad-kicker">${esc(service(t))} · ${when.replay==='1'?text('今日班表重跑','Timetable replay','本日のダイヤ再生'):text('接手行駛中的列車','Take over in motion','走行中の列車を引き継ぐ')}</div>
      <h3>${esc(pair(t.sys,from,to))}</h3>
      <div class="ad-clock">${c.hm(when.at)} <i></i> ${c.hm(when.at+duration-when.elapsed)}</div>
      ${subtitle?'<small>'+subtitle+'</small>':''}
      <p>${text('在下一站準點停車開門，與這班車的推估進度比較。','Match this train’s estimated progress. Stop and open the doors on time.','この列車の推定位置に合わせて運転し、次の駅で定刻に停車・開扉します。')}</p>
      <button id="adRaceStart" class="ad-action" type="button">${text('單站準點挑戰','Drive one stop','次の駅まで挑戦')} →</button>
      ${best.day===today()&&Number.isFinite(best.score)?'<small>'+text('今日最佳','Today’s best','本日最高')+' · '+best.score+' / 100</small>':''}`;
    $('adRaceStart').onclick=()=>start(stage,when);
  }

  function photoDays(){
    return read(photoKey).filter(v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v));
  }
  function target(){
    const rows=[...c.trains.tra,...c.trains.thsr].filter(t=>t.stops.length>1);
    const pool=[...new Set(rows.map(kind))].sort();
    if(!pool.length||c.day!==today()||c.sim.sample)return null;
    const code=pool[dateIndex()%pool.length];
    const active=c.shown.find(t=>kind(t)===code);
    return {code,train:active||rows.find(t=>kind(t)===code),replay:!active};
  }
  function enterFilm(t,replay){
    if(!valid(t))return message(unavailable());
    dialog.close();
    if(replay){
      const a=t.stops[0],b=t.stops[1];
      c.setSim((a.dep+b.arr)/2,1);
    }
    if(t.sys==='trtc')c.select(t);
    else c.findTrain(t.no,t.sys);
    window.liveFilm.start(true);
  }
  function photoCard(){
    const goal=target(),out=$('adPhoto');
    if(!goal){out.textContent=unavailable();return;}
    const done=photoDays().includes(today());
    out.innerHTML=`<div class="ad-kicker">${done?'✓ ':''}${text('每日攝影','Daily photo','本日の撮影')}${done?text(' · 已集章',' · Stamped',' · 取得済み'):''}</div>
      <h3>${esc(category(goal.code))}</h3>
      <p>${text('在電影視角拍下指定車種，就能解鎖今天的攝影章。','Capture this train type in cinema view to earn today’s stamp.','シネマで指定の列車を撮影し、今日のスタンプを集めよう。')}</p>
      <button type="button" id="adShoot">${goal.replay?text('回放拍攝','Open replay','再生して撮影'):text('前往拍攝','Find train','撮影する')} · ${esc(goal.train.no)}</button>`;
    $('adShoot').onclick=()=>enterFilm(goal.train,goal.replay);
  }
  // WebGL is copied inside a render event, before the drawing buffer is
  // discarded. No preserveDrawingBuffer, map reload or DOM capture.
  function capture(){
    const film=window.liveFilm,t=film?.target;
    if(!t||shot.disabled)return;
    shot.disabled=true;
    const date=c.sim.sample?.date||c.day,clock=c.hm(c.curSec());
    const goal=target(),canEarn=goal&&goal.code===kind(t)&&valid(t);
    const source=c.sim.on?text('回放','Replay','再生'):text('推估位置','Estimated','推定位置');
    const stationText=$('filmStation').textContent;
    const map=c.map;
    const fail=setTimeout(()=>{map.off('render',copy);shot.disabled=false;},3000);
    function copy(){
      clearTimeout(fail);shot.disabled=false;
      if(!film.active||film.target!==t&&t.sys!=='trtc')return;
      const overlay=$('trains'),w=overlay.width,h=overlay.height;
      if(!w||!h)return;
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      const scale=Math.min(1,1800/Math.max(w,h));
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
      const width=canvas.width,height=canvas.height;
      const font=Math.max(12,Math.round(Math.min(width,height)*.038));
      ctx.drawImage(map.getCanvas(),0,0,width,height);
      ctx.drawImage(overlay,0,0,width,height);
      const fade=ctx.createLinearGradient(0,height-6*font,0,height);
      fade.addColorStop(0,'#030f1a00');fade.addColorStop(1,'#030f1afb');
      ctx.fillStyle=fade;ctx.fillRect(0,height-6*font,width,6*font);
      ctx.fillStyle='#ffd18c';ctx.font='600 '+font+'px system-ui';
      ctx.fillText(date+'  '+clock+'  ·  '+source,font,height-3.4*font,width-2*font);
      ctx.fillStyle='#fff';ctx.font='650 '+Math.round(font*1.22)+'px system-ui';
      ctx.fillText(service(t)+'   '+stationText,font,height-1.8*font,width-2*font);
      ctx.font=Math.max(10,Math.round(font*.62))+'px system-ui';
      ctx.fillText('train.sectools.tw   ·   TDX   ·   OpenFreeMap   ·   © OpenMapTiles   © OpenStreetMap contributors',font,height-.6*font,width-2*font);
      let href;
      try{href=canvas.toDataURL('image/jpeg',.92);}catch{}
      const success=href&&canEarn&&today()===date;
      const stored=success&&save(photoKey,[today(),...photoDays().filter(x=>x!==today())].slice(0,366));
      const caption=!href?text('無法讀取地圖畫面，請重試。','Unable to capture this map. Try again.','撮影できません。もう一度お試しください。'):
        success?(stored?text('已獲得今日攝影章','Daily photo stamp earned','撮影スタンプ獲得'):localError()):
        goal?text('今日指定車種','Today’s target','本日の対象')+' · '+category(goal.code):source;
      const viewer=document.createElement('dialog');
      viewer.dataset.original='';
      viewer.className='rail-mission film-photo';
      viewer.setAttribute('aria-label',caption);
      viewer.innerHTML=`<h2>${esc(caption)}</h2><div class="ad-row"><button type="button">${text('回到取景','Back to camera','撮影に戻る')}</button></div>`;
      viewer.querySelector('button').onclick=()=>viewer.close();
      if(href){
        const img=new Image();img.src=href;img.alt=service(t)+' · '+stationText;
        viewer.querySelector('h2').after(img);
        const a=document.createElement('a');a.href=href;a.className='ad-action';
        a.download='Taiwan-Rail-'+date+'-'+(t.no||t.line)+'.jpg';
        a.textContent=text('下載照片','Download photo','写真を保存');
        viewer.querySelector('.ad-row').append(a);
      }
      viewer.onclose=()=>viewer.remove();
      document.body.append(viewer);viewer.showModal();
    }
    map.once('render',copy);
    map.triggerRepaint();
  }

  function stops(t){
    if(!t)return [];
    const ids=t.sys==='trtc'?t.segment||[]:t.stops.map(s=>s.id);
    return ids.filter(id=>Object.hasOwn(c.net.st[t.sys],id));
  }
  function rides(){
    return read(passKey).filter(r=>r&&['tra','thsr','trtc'].includes(r.sys)&&
      ['from','to'].every(k=>typeof r[k]==='string'&&Object.hasOwn(c.net.st[r.sys],r[k]))&&
      /^\d{4}-\d\d-\d\d$/.test(r.date)&&/^(\d{1,6}|BR|BL|R|G|O)$/.test(r.run)&&
      /^(\d{1,3}|hsr|metro|tra)$/.test(r.code));
  }
  function passport(){
    const saved=rides(),nodes=new Set(),types=new Set(),routes=new Set();
    for(const r of saved){
      for(const id of [r.from,r.to])nodes.add(r.sys+':'+id);
      types.add(r.code);
      routes.add(r.sys+':'+[r.from,r.to].sort().join('-'));
    }
    const badges=[
      ['01',text('初搭','First ride','初乗車'),saved.length>0],
      ['10',text('十站','10 stations','10駅'),nodes.size>=10],
      ['03',text('三車種','3 types','3車種'),types.size>=3],
      ['05',text('五路線','5 routes','5区間'),routes.size>=5],
      ['◎',text('攝影師','Photo','撮影'),photoDays().length>0]
    ];
    $('adPassport').innerHTML=`
      <div class="ad-summary"><div><b>${nodes.size}</b>${text('車站','Stations','駅')}</div>
        <div><b>${types.size}</b>${text('車種','Train types','車種')}</div>
        <div><b>${routes.size}</b>${text('路線','Routes','区間')}</div></div>
      <ol class="ad-stamps">${badges.map(([symbol,caption,earned])=>`<li class="${earned?'earned':''}"><b aria-hidden="true">${symbol}</b>
        <span>${earned?'✓ ':''}${caption}</span></li>`).join('')}</ol>
      <p>${text('選取列車後可手動登記搭過的區間。只存在本機，往返算同一路線。','Select a train to log your ride on this device. Return trips count as one route.','地図で列車を選び、乗車区間を手動で記録します。この端末にのみ保存し、往復は同一区間に数えます。')}</p>
      <div id="adLog"></div>
      <details ${saved.length?'':'hidden'}><summary>${text('搭乘紀錄','Ride history','乗車記録')} · ${saved.length}</summary><ul class="ad-history"></ul></details>`;
    for(const r of saved){
      const row=document.createElement('li'),label=service({sys:r.sys,code:r.code,no:r.run});
      row.innerHTML=`<div>${esc(pair(r.sys,r.from,r.to))}<small>${esc(label)} · ${esc(r.date)}</small></div>
        <button type="button">${text('移除','Remove','削除')}</button>`;
      row.querySelector('button').onclick=()=>{
        const latest=rides(),i=latest.findIndex(v=>JSON.stringify(v)===JSON.stringify(r));
        if(i>=0)latest.splice(i,1);
        if(!save(passKey,latest))return message(localError());
        passport();
        const list=$('adPassport').querySelector('details');
        list.open=true;
        message(text('已移除紀錄','Ride removed','削除しました'));
      };
      $('adPassport').querySelector('ul').append(row);
    }
    const ids=stops(selected);
    if(ids.length<2)return;
    const t=selected;
    const out=$('adLog');
    out.innerHTML=`<h3>${esc(service(t))}</h3>
      <div class="ad-row">
        <label>${text('上車','Board','乗車')}<select id="adFrom"></select></label>
        <label>${text('下車','Get off','下車')}<select id="adTo"></select></label>
      </div><button type="button" class="ad-action" id="adSave">${text('我搭過這段','Log this ride','乗車を記録')}</button>`;
    const from=$('adFrom'),to=$('adTo');
    const option=i=>new Option(station(t.sys,ids[i]),i);
    for(let i=0;i<ids.length-1;i++)from.add(option(i));
    from.onchange=()=>{
      to.replaceChildren();
      for(let i=+from.value+1;i<ids.length;i++)if(ids[i]!==ids[+from.value])to.add(option(i));
      to.selectedIndex=to.options.length-1;
      $('adSave').disabled=!to.value;
    };
    from.onchange();
    $('adSave').onclick=()=>{
      const entry={date:today(),sys:t.sys,from:ids[+from.value],to:ids[+to.value],run:t.line||t.no,code:kind(t)};
      const recent=rides();
      if(recent.some(r=>JSON.stringify(entry)===JSON.stringify(r)))return message(text('今天已記錄這段行程。','Already logged today.','本日は記録済みです。'));
      if(!save(passKey,[entry,...recent]))return message(localError());
      passport();
      message(text('已記入護照','Added to passport','記録しました')+' · '+pair(entry.sys,entry.from,entry.to));
    };
  }
  function open(){
    selected=c.follow;
    dialog.innerHTML=`
      <header><h2 id="adTitle">${text('鐵道任務','Rail missions','鉄道ミッション')}</h2>
        <form method="dialog"><button aria-label="${text('關閉','Close','閉じる')}">×</button></form></header>
      <div class="ad-row ad-tabs">
        <button type="button" aria-pressed="true" aria-controls="adTasks">${text('今日任務','Daily events','今日の課題')}</button>
        <button type="button" aria-pressed="false" aria-controls="adPassport">${text('鐵道護照','Rail passport','乗車手帳')}</button>
      </div>
      <section id="adTasks"><div id="adRace"></div><div id="adPhoto"></div></section>
      <section id="adPassport" hidden></section>
      <div id="adMessage" role="status" hidden></div>`;
    const tabs=dialog.querySelectorAll('.ad-tabs button');
    tabs.forEach(btn=>btn.onclick=()=>{
      message('');
      for(const b of tabs){
        b.setAttribute('aria-pressed',String(b===btn));
        $(b.getAttribute('aria-controls')).hidden=b!==btn;
      }
    });
    raceCard();photoCard();passport();
    dialog.showModal();
  }
  function update(t,running,seg){
    if(!play||lastTrain===t&&t.sys!=='trtc')return;
    lastTrain=t;
    const ids=stops(t);
    const from=ids[0],to=t.sys==='trtc'?seg?.to||ids.at(-1):ids.at(-1)===from?ids.at(-2):ids.at(-1);
    play.hidden=!from||!to||from===to;
    if(!play.hidden){
      const url='/live/play/?'+new URLSearchParams({src:t.sys,run:t.line||t.no,from,to});
      if(play.getAttribute('href')!==url)play.href=url;
    }
  }
  function init(context){
    c=context;tr=c.mapText;
    dialog=document.createElement('dialog');
    dialog.id='railMissions';
    dialog.className='rail-mission';
    dialog.dataset.original='';
    dialog.setAttribute('aria-labelledby','adTitle');
    dialog.onclose=()=>{
      if(document.activeElement===document.body)$('toolsBtn').focus({preventScroll:true});
    };
    document.body.append(dialog);
    $('liveAdventure').onclick=open;
    const bar=document.createElement('div');
    bar.id='adFollow';bar.dataset.original='';
    bar.innerHTML=`<button type="button" aria-haspopup="dialog" id="adOpen">${text('任務與護照','Missions & log','課題と手帳')}</button>
      <a id="adPlay" hreflang="zh-Hant" hidden>${text('列車大亂鬥','Multiplayer · 中文','列車バトル・中国語')} ↗</a>`;
    $('mapSim').append(bar);
    $('adOpen').onclick=open;
    play=$('adPlay');
    const controls=document.querySelector('#film .filmControls');
    if(!controls)return;
    shot=document.createElement('button');
    shot.type='button';shot.id='adCamera';shot.dataset.original='';
    const label=text('拍攝紀念照','Take a souvenir photo','記念撮影');
    shot.title=label;shot.setAttribute('aria-label',label);
    shot.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg>';
    shot.onclick=capture;
    controls.prepend(shot);
  }
  return {init,update};
})();
