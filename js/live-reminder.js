// A single page-local reminder. Use the map's clock and reports, never a second poll or a replay clock.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const list = $('fStops');
  if (!list || !$('find')) return;
  const bell = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 6-2.5 8h17C20.5 15 18 15 18 9ZM10 20q2 2 4 0M12 2v1"/></svg>';
  const day = 86400;
  let ctx, tr, dialog, chip, active, editing, current, lastRow, lastKey;
  const clock = () => Date.parse(ctx.serviceDate()+'T00:00:00+08:00') / 1000;
  const name = (t,s) => {
    const station = ctx.net.st[t.sys][s.id];
    return station ? ctx.stationLabel(station) : s.name;
  };
  const trainName = t => (t.sys === 'thsr' ? tr('高鐵','THSR','台湾高鉄') : tr('臺鐵','TRA','台鉄'))+' '+t.no;
  const report = t => {
    if (t.sys !== 'tra' || !ctx.live.traAt) return null;
    const row = ctx.live.tra.get(t.no);
    return row && window.railData.fresh(row.time) ? row : null;
  };
  // pr.t is the schedule time after delay correction, possibly beyond 24:00.
  function trip(t) {
    const offset = t.pr && t.pr.t+(t.delay || 0)*60-ctx.now > day/2 ? day : 0;
    return {t, start:clock()-offset};
  }
  function timing({t,start}) {
    const now = clock()+ctx.now-start;
    const row = start===clock() ? report(t) : null;
    const times = ctx.estimatedStops(t,row);
    const at = row?.at ? t.stops.findIndex(s => s.id===row.at) : -1;
    const passed = row?.status === 0 ? at-1 : at;
    const first = times.findIndex((s,i) => i>Math.max(0,passed) && s.arr>now);
    return {first,now,times,row};
  }
  const eta = (entry,info) => info.times[entry.i].arr;
  const reminderLabel = () => tr('到站提醒','Arrival reminder','到着通知');
  const source = info => info.row
    ? tr('含誤點 '+info.row.delay+' 分鐘','Delay included · '+info.row.delay+' min','遅れ '+info.row.delay+'分を反映')
    : tr('依時刻表估算','Timetable estimate','時刻表による推定');

  function mount() {
    chip = document.createElement('button');
    chip.id = 'reminderCurrent';
    chip.type = 'button';
    chip.hidden = true;
    chip.innerHTML = bell+'<span></span>';
    chip.setAttribute('aria-haspopup','dialog');
    chip.onclick = () => { if (active) open(active); };
    $('find').append(chip);
    dialog = document.createElement('dialog');
    dialog.id = 'reminderDialog';
    dialog.dataset.original = '';
    dialog.setAttribute('aria-labelledby','reminderTitle');
    dialog.innerHTML = `
      <header>${bell}<h2 id="reminderTitle" data-original></h2><button id="reminderClose" type="button" aria-label="${tr('關閉','Close','閉じる')}">×</button></header>
      <p id="reminderTrip" data-original></p>
      <p id="reminderDue" data-original hidden></p>
      <form id="reminderForm">
        <div class="reminderFields">
          <label>${tr('提醒車站','Station','通知する駅')}<select id="reminderStop" data-original></select></label>
          <label>${tr('到站前','Notify before','到着の何分前')}<select id="reminderLead"></select></label>
        </div>
        <p id="reminderEstimate" data-original aria-live="polite"></p>
        <p>${tr('請保持此頁開啟並留在前景。回放時暫停提醒，關閉或重新整理頁面後取消。','Keep this page open in the foreground. Replays pause reminders. Closing or refreshing clears them.','このページを開いたまま最前面でご利用ください。再生中は通知を一時停止し、再読み込みやページを閉じると解除します。')}</p>
        <button id="reminderSave" data-original type="submit"></button>
      </form>
      <footer><button id="reminderTrack" type="button">${tr('追蹤這班車','Track train','列車を追跡')}</button><button id="reminderCancel" type="button">${tr('取消提醒','Cancel reminder','通知を解除')}</button></footer>`;
    document.body.append(dialog);
    for (const n of [1,3,5,10,15,30]) $('reminderLead').add(new Option(n+tr(' 分鐘',' min','分'),n));
    $('reminderStop').onchange = () => { editing.i = +$('reminderStop').value; preview(); };
    $('reminderLead').onchange = () => { editing.lead = +$('reminderLead').value; preview(); };
    $('reminderForm').onsubmit = event => {
      event.preventDefault();
      if (!editing || !preview()) return;
      active = {...editing};
      dialog.close();
      ctx.note(tr('已設定到站提醒','Arrival reminder set','到着通知を設定しました')+' · '+name(active.t,active.t.stops[active.i]));
      tick();
    };
    $('reminderClose').onclick = () => dialog.close();
    $('reminderCancel').onclick = () => { active = null; chip.hidden = true; dialog.close(); };
    $('reminderTrack').onclick = () => {
      const {t} = editing;
      dialog.close();
      if (!ctx.sim.on) ctx.findTrain(t.no,t.sys);
    };
    list.addEventListener('click', event => {
      const button = event.target.closest('.stopReminder');
      if (!button || ctx.sim.on) return;
      const t = current;
      const i = +button.dataset.index;
      if (!t?.stops?.[i]) return;
      open({...trip(t), i, lead: active?.t===t && active.i===i ? active.lead : 5});
    });
  }

  function open(entry, due=false) {
    editing = {...entry,due};
    const {t,i,lead} = entry;
    const info = timing(entry);
    if (!due && !ctx.sim.on && (info.first<0 || i<info.first)) return;
    $('reminderTitle').textContent = reminderLabel();
    $('reminderForm').hidden = due;
    $('reminderCancel').hidden = due || active?.t!==t;
    $('reminderTrack').hidden = ctx.sim.on || entry.start!==clock() || (current===t && !$('follow').hidden);
    $('reminderDue').hidden = !due;
    if (due) {
      $('reminderTrip').textContent = trainName(t)+' · '+name(t,t.stops[i]);
      $('reminderDue').textContent = ctx.hm(eta(entry,info))+tr(' 預計到站',' ETA',' 到着予定')+' · '+source(info);
    }
    if (!due) {
      const stops = $('reminderStop');
      stops.replaceChildren();
      t.stops.forEach((s,j) => {
        if (j>=info.first || j===i) stops.add(new Option(name(t,s),j));
      });
      stops.value = i;
      $('reminderLead').value = lead;
      $('reminderSave').textContent = active ? tr('取代目前提醒','Replace current reminder','現在の通知を変更') : tr('設定提醒','Set reminder','通知を設定');
      preview();
    }
    if (!dialog.open) dialog.showModal();
  }
  function preview() {
    const {t,i,lead} = editing;
    const info = timing(editing);
    const arrival = eta(editing,info);
    const expired = info.first<0 || i<info.first;
    const paused = ctx.sim.on;
    const label = trainName(t)+' · '+name(t,t.stops[i]);
    if ($('reminderTrip').textContent!==label) $('reminderTrip').textContent = label;
    const when = arrival-lead*60 <= info.now ? tr('立即提醒','Notify now','今すぐ通知')
      : ctx.hm(arrival-lead*60)+tr(' 提醒',' reminder',' に通知');
    const text = paused ? tr('回放中，請回到即時地圖。','Paused during replay. Return to live view.','再生中です。ライブ表示に戻ってください。')
      : expired ? tr('這一站已過，請改選下一站。','This stop has passed. Choose a later stop.','通過済みです。次の停車駅を選んでください。')
      : [ctx.hm(arrival)+tr(' 預計到站',' ETA',' 到着予定'),source(info),when].join(' · ');
    if ($('reminderEstimate').textContent!==text) $('reminderEstimate').textContent = text;
    $('reminderSave').disabled = paused || expired;
    return !paused && !expired;
  }
  function tick() {
    if (!active) return;
    const info = timing(active);
    const arrival = eta(active,info);
    const remaining = arrival-info.now;
    const paused = ctx.sim.on;
    const label = reminderLabel()+' · '+trainName(active.t)+' · '+name(active.t,active.t.stops[active.i]);
    const time = paused ? tr('暫停','Paused','停止中') : ctx.hm(arrival);
    if (chip.lastChild.textContent!==time) chip.lastChild.textContent = time;
    if (chip.title!==label) { chip.title = label; chip.setAttribute('aria-label',label); }
    chip.hidden = false;
    const passed = info.first<0 || active.i<info.first;
    if (paused || document.hidden || (!passed && remaining>active.lead*60)) return;
    const entry = active;
    active = null;
    chip.hidden = true;
    if (!passed && remaining>0) open(entry,true);
  }

  function update(t,options) {
    ctx = options;
    tr = ctx.mapText;
    current = t;
    if (!dialog) mount();
    tick();
    if (dialog.open && !editing.due) preview();
    if (!t?.stops || !list.firstElementChild) return;
    const first = ctx.sim.on ? -1 : timing(trip(t)).first;
    const selected = active?.t===t ? active.i : -1;
    const key = first+':'+selected;
    if (lastRow===list.firstElementChild && lastKey===key) return;
    lastRow = list.firstElementChild;
    lastKey = key;
    Array.from(list.children).forEach((li,i) => {
      li.querySelector('.stopReminder')?.remove();
      if (first<0 || i<first || !t.stops[i]) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.index = i;
      button.className = 'stopReminder';
      button.innerHTML = bell;
      button.title = reminderLabel()+' · '+name(t,t.stops[i]);
      button.setAttribute('aria-label',button.title);
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-pressed',String(i===selected));
      li.append(button);
    });
  }
  window.liveReminder = {update};
})();
