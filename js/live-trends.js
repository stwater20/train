// Compare only public TRA reports already received by the map. No query or selection history.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  if (!$('lateOut') || !window.railData) return;
  const {fresh, escapeText, localTime} = window.railData;
  const lang = window.railLocale?.lang || document.documentElement.lang;
  const t = (zh,en,ja) => lang==='en' ? en : lang==='ja' ? ja : zh;
  const dayOf = ms => Math.floor((ms+28800000)/86400000);
  const dayLabel = day => new Date(day*86400000).toISOString().slice(0,10);
  const key = day => 'live-tra-trends-v1-'+(day%3);
  // Three rotating calendar-day slots. Bound synchronous storage even on an always-on map.
  const cap = 4000;
  let memoryOnly = false, lastMinute = -1;
  const days = new Map();
  function valid(row, day) {
    return Array.isArray(row) && row.length===4 && Number.isSafeInteger(row[0]) &&
      dayOf(row[0])===day && row[0]<=Date.now()+120000 &&
      typeof row[1]==='string' && /^\d{1,6}$/.test(row[1]) &&
      Number.isInteger(row[2]) && row[2]>=0 && row[2]<=9999 &&
      typeof row[3]==='string' && row[3].length<=24;
  }
  function load() {
    const today = dayOf(Date.now());
    for (const day of days.keys()) if (day<today-2 || day>today) days.delete(day);
    if (memoryOnly) return;
    for (let d=today; d>=today-2; d--) {
      try {
        const raw = localStorage.getItem(key(d));
        let data;
        if (raw && raw.length<400000) try { data=JSON.parse(raw); } catch {}
        if (Array.isArray(data) && data.length && data.length<=cap && data.every(r=>valid(r,d))) {
          days.set(d,data);
        } else {
          days.delete(d);
          if (raw) localStorage.removeItem(key(d));
        }
      } catch { memoryOnly=true; return; }
    }
  }
  load();
  function record(rows,stamp) {
    const now=Date.now(), minute=Math.floor(stamp/60000);
    if (!fresh(stamp,now) || minute<=lastMinute || !rows?.size) return;
    const incoming=new Map();
    for (const [no,r] of rows) {
      const time=r.time ?? stamp, d=dayOf(time);
      const row=[time,String(no),r.delay,String(r.atName || r.at || '').slice(0,24)];
      if (!fresh(time,now) || !valid(row,d) || d>dayOf(now)) continue;
      if (!incoming.has(d)) incoming.set(d,[]);
      incoming.get(d).push(row);
    }
    if (!incoming.size) return;
    lastMinute=minute;
    load();
    for (const [d, batch] of incoming) {
      const existing=days.get(d) || [];
      const latest=new Map(existing.map(r=>[r[1],r[0]]));
      const added=batch.filter(([time,no])=>time>(latest.get(no)||0));
      if (!added.length) continue;
      const data=existing.concat(added).sort((a,b)=>a[0]-b[0]).slice(-cap);
      days.set(d,data);
      if (!memoryOnly) try { localStorage.setItem(key(d),JSON.stringify(data)); }
      catch { memoryOnly=true; }
    }
    if (dialog.open) render();
  }

  const title=t('台鐵誤點走勢','TRA delay trends','台鉄の遅延推移');
  const unit=t('分','min','分');
  const choose=t('加入車次','Add','列車追加');
  $('lateOut').insertAdjacentHTML('beforebegin',`
    <button id="openTrends" data-original type="button" aria-haspopup="dialog" aria-controls="trendDialog">
      <svg aria-hidden="true" width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
        <path d="M2 2v16h18M5 13l5-6 4 3 6-7"/></svg>
      ${t('比較誤點走勢','Compare delays','遅延の推移を比較')}
    </button>`);
  const dialog=document.createElement('dialog');
  dialog.id='trendDialog';
  dialog.setAttribute('aria-labelledby','trendTitle');
  dialog.setAttribute('data-original','');
  dialog.innerHTML=`
    <div class="trendHead"><h2 id="trendTitle">${title}</h2><button type="button" id="trendClose" aria-label="${t('關閉','Close','閉じる')}">×</button></div>
    <section id="trendContent">
      <div id="trendControls">
        <div class="trendDate"><label for="trendDay">${t('本機回報日期','Local reports','端末の記録日')}</label><select id="trendDay"></select></div>
        <div id="trendTrains"></div>
        <div id="trendPlot" data-original></div>
        <p id="trendHint"></p>
        <details id="trendDetails">
          <summary>${t('逐筆回報','Report log','報告一覧')}</summary>
          <div id="trendLog" tabindex="0" data-original></div>
        </details>
      </div>
      <p id="trendEmpty">${t('這台裝置還沒有台鐵回報。請開啟台鐵圖層，留在即時地圖等待更新。','No TRA reports on this device yet. Keep the TRA layer on in live mode to collect reports.','この端末に報告はありません。台鉄レイヤーをオンにしてリアルタイムの地図でお待ちください。')}</p>
      <div class="trendSource">
        <p>${t('只顯示此瀏覽器收到的台鐵回報，時間為台灣時間。最多保留近 3 天，每天最新 4,000 筆。','Only TRA reports received by this browser, in Taiwan time. Up to 3 days and 4,000 latest reports per day.','このブラウザで受信した台鉄の報告のみを台湾時間で表示。直近3日間、各日最新4,000件まで保存します。')}</p>
        <p id="trendVolatile" hidden>${t('瀏覽器儲存空間無法使用，新回報僅留在這個分頁。','Storage unavailable. New reports stay in this tab only.','保存できないため、新しい報告はこのタブでのみ表示します。')}</p>
        <button type="button" id="trendClear">${t('清除本機紀錄','Clear local reports','端末の記録を消去')}</button>
      </div>
    </section>`;
  document.body.append(dialog);
  const pick=$('trendDay'), controls=$('trendTrains');
  let selected=[], log=[], lines=new Map();
  function render() {
    const dates=[...days.keys()].sort((a,b)=>b-a);
    $('trendControls').hidden=!dates.length;
    $('trendEmpty').hidden=!!dates.length;
    $('trendClear').hidden=!dates.length;
    $('trendVolatile').hidden=!memoryOnly;
    if (!dates.length) {
      controls.replaceChildren();
      pick.replaceChildren();
      $('trendPlot').replaceChildren();
      $('trendLog').replaceChildren();
      selected=[]; log=[]; lines.clear();
      return;
    }
    const day=dates.includes(+pick.value)?+pick.value:dates[0];
    pick.replaceChildren(...dates.map(d=>new Option(dayLabel(d),d,false,d===day)));
    lines.clear();
    for (const row of days.get(day)) {
      if (!lines.has(row[1])) lines.set(row[1],[]);
      lines.get(row[1]).push(row);
    }
    const trains=[...lines.keys()].sort((a,b)=>Number(a)-Number(b));
    selected=selected.map(no=>lines.has(no)?no:'');
    if (!selected.some(Boolean)) {
      const top=trains.reduce((a,b)=>lines.get(a).at(-1)[2]>=lines.get(b).at(-1)[2]?a:b);
      selected=[top,'',''];
    }
    log=[];
    selected.forEach((no,i)=>{
      let card=controls.children[i];
      if (!card) {
        card=document.createElement('div');
        card.className='trendSeries series'+i;
        card.innerHTML=`<select aria-label="${t('比較車次','Train','列車番号')} ${i+1}"></select><strong></strong><small></small>`;
        controls.append(card);
        card.querySelector('select').onchange=e=>{selected[i]=e.target.value;render();};
      }
      const blank=new Option(choose,'',false,!no);
      blank.disabled=!!no && selected.filter(Boolean).length===1;
      const options=trains.filter(n=>n===no || !selected.includes(n));
      card.querySelector('select').replaceChildren(blank,...options.map(n=>new Option(n,n,false,n===no)));
      const series=lines.get(no) || [];
      log.push(...series);
      const last=series.at(-1);
      card.querySelector('strong').textContent=last ? last[2]+' '+unit : '';
      card.querySelector('small').textContent=last ? [localTime(last[0]),last[3]].filter(Boolean).join(' · ') : '';
    });
    log.sort((a,b)=>b[0]-a[0]);
    $('trendHint').textContent=log.length===1 ?
      t('目前只有一筆回報，收到下一筆後即可比較。','One report so far. Wait for another update to see changes.','現在は1件のみです。次の更新をお待ちください。') :
      t('數值為各車次最後一次回報。缺少資料的時段不連線。','Values show the last delay for each train. Gaps indicate missing reports.','数値は各列車の最新の遅延です。報告がない時間帯は線が途切れます。');
    draw();
    renderLog();
  }
  function draw() {
    const plot=$('trendPlot');
    const w=Math.max(220,Math.floor(plot.clientWidth)), h=w<400?174:204;
    const end=log[0][0], start=log.at(-1)[0], span=end-start;
    const peak=Math.max(...log.map(r=>r[2]));
    const step=Math.max(1,Math.ceil(peak/4));
    const x=time=>span ? 38+(w-62)*(time-start)/span : w/2;
    const y=v=>h-29-(h-48)*v/(step*4);
    const ticks=span>=360000 && w>400?4:span>=180000?2:span?1:0;
    let svg=`<svg role="img" aria-label="${title} (${unit})" viewBox="0 0 ${w} ${h}">`;
    for (let i=0;i<=4;i++) {
      const v=i*step, pos=y(v);
      svg+=`<path d="M34 ${pos}H${w-16}" stroke="var(--stroke-2)"/><text x="28" y="${pos+4}" text-anchor="end">${v}</text>`;
    }
    for (let i=0;i<=ticks;i++) {
      const time=i===0?start:i===ticks?end:Math.round((start+span*i/ticks)/60000)*60000;
      svg+=`<text x="${x(time)}" y="${h-7}" text-anchor="middle">${localTime(time)}</text>`;
    }
    const overlaps=new Map();
    for (const [time,,delay] of log) {
      const k=time+'/'+delay;
      overlaps.set(k,(overlaps.get(k)||0)+1);
    }
    selected.forEach((no,i)=>{
      if (!no) return;
      const points=lines.get(no);
      let path='', dots='';
      points.forEach(([time,,delay],n)=>{
        const a=x(time), b=y(delay);
        const gap=!n || time-points[n-1][0]>150000;
        path+=(gap?'M':'L')+a+' '+b;
        if (points.length<50 || gap || n===points.length-1 || points[n+1][0]-time>150000) {
          // Concentric points keep simultaneous, equal delays visible on the same scale.
          const k=time+'/'+delay, remaining=overlaps.get(k)-1;
          overlaps.set(k,remaining);
          dots+=`<circle cx="${a}" cy="${b}" r="${3.5+remaining*3}"><title>${no} · ${localTime(time)} · ${delay} ${unit}</title></circle>`;
        }
      });
      svg+=`<g class="series${i}" fill="var(--series)"><path stroke="var(--series)" stroke-width="2.5" stroke-linejoin="round" d="${path}" fill="none"/>${dots}</g>`;
    });
    plot.innerHTML=svg+'</svg>';
  }
  function renderLog() {
    if (!$('trendDetails').open) return;
    $('trendLog').innerHTML=log.map(([time,no,delay,station])=>`
      <div class="series${selected.indexOf(no)}"><time>${localTime(time)}</time><b>${no}</b><span>${escapeText(station)||'—'}</span><strong>${delay} ${unit}</strong></div>`).join('');
  }
  $('openTrends').onclick=()=>{
    load();
    dialog.showModal();
    render();
    dialog.scrollTop=0;
  };
  $('trendClose').onclick=()=>dialog.close();
  pick.onchange=render;
  $('trendDetails').ontoggle=renderLog;
  $('trendClear').onclick=()=>{
    if (!confirm(t('清除此瀏覽器的所有誤點走勢紀錄？','Clear all delay reports in this browser?','このブラウザの遅延記録をすべて消去しますか？'))) return;
    try { for (let i=0;i<3;i++) localStorage.removeItem(key(i)); }
    catch { memoryOnly=true; }
    days.clear();
    render();
  };
  window.addEventListener('resize',()=>{if (dialog.open && log.length) draw();});
  window.addEventListener('storage',e=>{
    if (e.key && !e.key.startsWith('live-tra-trends-v1-')) return;
    load();
    if (dialog.open) render();
  });
  window.liveTrends={record};
})();
