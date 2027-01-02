// Station guides stay static until a traveller requests departures.
(() => {
  'use strict';
  const box = document.getElementById('stationDepartures');
  const station = box?.dataset.station?.match(/^(tra|thsr)-(\d+)$/);
  if (!station) return;
  const [,sys,id] = station, tra = sys === 'tra';
  const button = box.querySelector('button'), results = document.getElementById('stationResults');
  const lang = document.documentElement.lang;
  const say = (zh,en,ja) => lang === 'en' ? en : lang === 'ja' ? ja : zh;
  const tr = text => window.railLocale?.tr(text) || text;
  const base = say('/live/#','/en/live/#','/ja/live/#') + sys + '-';
  const minute = 60000;
  let day, trains, reports, checkedAt, expiry, cooldown, lastHTML;

  // One TRA feed serves every station in this tab for a minute. The shared
  // client separately caches today's timetable and honours Retry-After.
  async function trainReports(data) {
    const key = 'station-tra-reports';
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved?.day === day && saved.at <= Date.now() && Date.now() - saved.at < minute) {
        return {stamp:saved.stamp, rows:new Map(saved.rows)};
      }
    } catch {}
    const board = await data.readReports();
    try {
      sessionStorage.setItem(key, JSON.stringify({day, at:Date.now(), stamp:board.stamp, rows:[...board.rows]}));
    } catch {}
    return board;
  }

  async function stationTrains(data) {
    const rows = await data.dailyRows(sys);
    const runs = data.unpack(sys, rows.filter(row => row[6].some(([sid],i,list) =>
      sid === id && i < list.length - 1)), sid => sid);
    // A daily record usually supplies a translated destination via the locale
    // bundle. Consult the local network file only for an unknown terminus.
    const missing = runs.filter(t => !t.head || (lang === 'en' && /[\u3400-\u9fff]/.test(tr(t.head))));
    if (missing.length) {
      try {
        const response = await fetch('/live/net.json?v=' + (document.documentElement.dataset.net || ''), {signal:AbortSignal.timeout(5000)});
        const stations = (await response.json()).st[sys];
        for (const train of missing) {
          const dest = stations[train.stops.at(-1).id];
          train.head = dest?.[lang === 'en' ? 1 : 0] || train.head;
        }
      } catch {}
    }
    return runs;
  }

  function departures(data, now, current) {
    const rows = [];
    for (const t of trains) {
      const no = String(t.no);
      if (!/^\d{1,6}$/.test(no)) continue;
      const i = t.stops.findIndex(stop => stop.id === id);
      const dep = t.stops[i].dep;
      // Keep overnight times above 24:00 for sorting. A report from an
      // overnight run before dawn is not evidence for this evening's train.
      const report = current && !(now < 14400 && t.stops[0].dep >= 14400) && reports.rows.get(no);
      const live = report && data.fresh(report.time) && Number.isInteger(report.delay) &&
        report.delay >= 0 && report.delay < 1440;
      if (live) {
        const at = t.stops.findIndex(stop => stop.id === report.at);
        if (at > i || (at === i && report.status === 2)) continue;
      }
      const delay = live ? report.delay : null;
      const when = dep + (delay || 0) * 60;
      if (when >= now) rows.push({t,no,dep,when,delay,reportTime:live ? report.time : null});
    }
    return rows.sort((a,b) => a.when - b.when || a.no - b.no).slice(0,3);
  }

  function empty(message) {
    lastHTML = null;
    results.innerHTML = '<p class="dep-empty">' + message + '</p>';
  }

  function show() {
    clearTimeout(expiry);
    if (!checkedAt) return;
    const data = window.railData, now = Date.now();
    if (data.serviceDate() !== day) {
      checkedAt = null;
      empty(say('已跨日，請重新查詢今天的班次。','A new day has started. Check today’s trains again.','日付が変わりました。再検索してください。'));
      return;
    }
    const current = tra && reports?.rows.size && data.fresh(reports.stamp,now);
    const local = Math.floor((now / minute + 480) % 1440) * 60;
    const rows = departures(data, local, current);
    if (!rows.length) {
      empty(say('今天的時刻表已無後續發車。','No more departures on today’s timetable.','本日の時刻表にこの後の発車はありません。'));
      expiry = setTimeout(show, (86400 - local) * 1000 - now % minute + 50);
      return;
    }
    const esc = data.escapeText;
    const stamp = current ? reports.stamp : checkedAt;
    const clock = new Date(stamp + 28800000).toISOString().slice(0,10) + ' ' + data.localTime(stamp);
    const source = !tra ? say('高鐵時刻表，不含誤點','THSR schedule only, no delay data','台湾高鉄の時刻表・遅延情報なし')
      : current ? say('臺鐵回報','TRA reports','台鉄の運行情報')
      : say('暫無近期回報，僅列表定時間','No recent reports. Scheduled times only.','最新情報なし・時刻表のみ');
    const note = local < 14400 ? '<p class="dep-note">' +
      say('不含前一天發車的跨日列車。','Overnight trains that started yesterday are not included.','前日に始発駅を出た夜行列車は含みません。')+'</p>' : '';
    const list = rows.map(({t,no,dep,when,delay}) => {
      const late = delay > 0;
      const state = !tra ? say('表定','Scheduled','時刻表')
        : delay == null ? say('無回報','No report','情報なし')
        : late ? say('晚 '+delay+' 分',delay+' min late',delay+'分遅れ')
        : say('準點','On time','定刻');
      const name = tr(t.head);
      const dest = name ? say('往'+name,'To '+name,name+'行き') : say('查看停靠站','View stops','停車駅を見る');
      const type = tra ? tr(data.tTra(t)[1]) : tr('高鐵');
      const nextDay = when >= 86400 ? say('次日','Next day','翌日') : '';
      return '<li><a href="'+base+no+'"><span>'+
        (nextDay ? '<small class="dep-day">'+nextDay+'</small>' : '')+'<time>'+data.hm(when)+'</time>'+
        (late ? '<small>'+say('原定 ','Due ','定刻 ')+data.hm(dep)+'</small>' : '')+'</span>'+
        '<span><strong>'+esc(dest)+'</strong><small>'+esc(type)+' '+no+'</small></span>'+
        '<span class="dep-state'+(late?' dep-late':'')+'">'+state+'</span></a></li>';
    }).join('');
    const html = '<p class="dep-source">'+source+' · '+clock+say('（台灣時間）',' (Taiwan time)','（台湾時間）')+'</p><ol>'+list+'</ol>'+note;
    if (lastHTML !== html) {
      results.innerHTML = html;
      lastHTML = html;
    }
    // Advance the local clock and expire old estimates without polling.
    const stamps = rows.map(row => row.reportTime).filter(Boolean);
    if (current) stamps.push(reports.stamp);
    const until = Math.min(minute - now % minute, ...stamps.map(t => t + 5 * minute - now));
    expiry = setTimeout(show, until + 50);
  }

  async function load() {
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = say('查詢中…','Checking…','検索中…');
    results.setAttribute('aria-busy','true');
    checkedAt = null;
    clearTimeout(expiry);
    lastHTML = null;
    results.replaceChildren();
    let retry = Date.now() + minute;
    try {
      if (!window.railData) await import('/js/rail-data.js?v=2027010201');
      const data = window.railData;
      if (day !== data.serviceDate()) {
        day = data.serviceDate();
        trains = null;
      }
      trains ||= await stationTrains(data);
      reports = tra && trains.length ? await trainReports(data).catch(() => null) : null;
      checkedAt = Date.now();
      show();
    } catch (error) {
      retry = error.retryAt || Date.now() + 15000;
      empty(say('暫時無法取得今天的班次，請稍後重試。','Today’s timetable is unavailable. Try again later.','本日の時刻表を取得できません。しばらくしてから再検索してください。'));
    } finally {
      results.removeAttribute('aria-busy');
      const tick = () => {
        const sec = Math.ceil((retry - Date.now()) / 1000);
        button.disabled = sec > 0;
        button.textContent = sec > 0 ? say(sec+' 秒後更新','Refresh in '+sec+'s',sec+'秒後に更新')
          : say('更新班次','Refresh','発車案内を更新');
        if (sec > 0) cooldown = setTimeout(tick,1000);
      };
      clearTimeout(cooldown);
      tick();
    }
  }

  button.addEventListener('click',load);
  window.addEventListener('pageshow',show);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) show(); });
  // Labels and localized URLs in this status region are already translated.
  results.dataset.original = '';
  box.hidden = false;
  box.closest('.station-head')?.classList.add('has-board');
})();
