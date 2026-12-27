/* Opt-in hourly forecast. Only fixed station coordinates leave this page. */
'use strict';
window.liveWeather = (() => {
  const HOUR = 3600000;
  const cache = new Map(), pending = new Map();
  const api = 'https://api.met.no/weatherapi/locationforecast/2.0/compact?';
  let button, dialog, selected, request = 0, cooldown = 0;

  // MET timestamps are UTC. The station clock is independent of replay and device time zones.
  function clock(ms) {
    const iso = new Date(ms + 8 * HOUR).toISOString();
    return iso.slice(5,10).replace('-','/') + ' ' + iso.slice(11,16);
  }
  function hourly(series) {
    const rows = [];
    for (const r of series) {
      const time = Date.parse(r?.time), now = r?.data?.instant?.details;
      const next = r?.data?.next_1_hours;
      if (!Number.isFinite(time) || !Number.isFinite(now?.air_temperature)) continue;
      const {air_temperature:temp, wind_speed:wind} = now;
      rows.push({time, temp, wind, mm:next?.details?.precipitation_amount, code:next?.summary?.symbol_code});
    }
    return rows;
  }
  function upcoming(rows) {
    const start = Math.floor(Date.now() / HOUR) * HOUR;
    return rows.filter(r => r.time >= start && r.time < start + 6 * HOUR);
  }
  async function load(key) {
    const cached = cache.get(key);
    if (cached?.until > Date.now()) return cached;
    if (pending.has(key)) return pending.get(key);
    if (cooldown > Date.now()) return {until:cooldown};
    const job = (async () => {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 6000);
      let wait = 60000;
      try {
        const result = await fetch(api + key, {
          signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'
        });
        if (!result.ok) {
          const retry = result.headers.get('Retry-After');
          if (result.status === 429) wait = 15 * 60000;
          const delay = /^\d+$/.test(retry) ? Number(retry)*1000 : Date.parse(retry)-Date.now();
          if (Number.isFinite(delay) && delay < 8.64e15-Date.now()) wait = Math.max(wait, delay);
          // Server-wide throttling also applies when the next tap is a different station.
          if ([429,503].includes(result.status)) cooldown = Math.max(cooldown, Date.now() + wait);
          throw new Error();
        }
        const {properties} = await result.json();
        const rows = hourly(properties.timeseries);
        if (!upcoming(rows).length) throw new Error();
        const until = Math.max(Date.now() + HOUR, Date.parse(result.headers.get('Expires')) || 0);
        return {rows, updated:Date.parse(properties.meta?.updated_at), until};
      } catch {
        return {until:Date.now() + wait};
      } finally { clearTimeout(timer); }
    })();
    pending.set(key, job);
    const entry = await job;
    pending.delete(key);
    cache.set(key,entry);
    return entry;
  }

  const cloud = '<path d="M7 17h11a4 4 0 0 0 .3-8A6.5 6.5 0 0 0 6 8a4.6 4.6 0 0 0 1 9Z"/>';
  const svg = (path, label) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${path}</svg>`;
  function symbol(code, t) {
    if (typeof code !== 'string') return '';
    if (code.includes('thunder')) return svg(cloud+'<path d="m13 13-3 6h4l-2 4"/>',t('雷雨','Thunderstorm','雷雨'));
    if (/snow|sleet/.test(code)) return svg(cloud+'<path d="M8 21h.3m4 0h.3m4 0h.3"/>',t('雨雪','Snow or sleet','雪・みぞれ'));
    if (code.includes('rain')) return svg(cloud+'<path d="m9 19-1 3m5-3-1 3m5-3-1 3"/>',t('有雨','Rain','雨'));
    if (code === 'fog') return svg('<path d="M3 7h18M6 12h12M3 17h18"/>',t('霧','Fog','霧'));
    if (/partlycloudy|fair/.test(code)) return svg('<path d="M4 12a5 5 0 1 1 8-6M8 1v1M1 8h1"/><g transform="translate(4 6) scale(.8)">'+cloud+'</g>',t('晴時多雲','Partly cloudy','晴れ時々曇り'));
    if (code === 'cloudy') return svg(cloud,t('多雲','Cloud cover','曇り'));
    if (!code.startsWith('clearsky')) return '';
    return svg(code.endsWith('night') ? '<path d="M20 14A10 10 0 0 1 10 4a8 8 0 1 0 10 10Z"/>' :
      '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
      t('晴','Clear','晴れ'));
  }
  function mount(tools,t) {
    button = document.createElement('button');
    button.id = 'stationWeather';
    button.type = 'button';
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML = svg(cloud) + '<span>' + t('天氣','Weather','天気') + '</span>';
    tools.append(button);
    dialog = document.createElement('dialog');
    dialog.id = 'weatherDialog';
    dialog.dataset.original = '';
    dialog.setAttribute('aria-labelledby','weatherTitle');
    dialog.innerHTML = `
      <header>
        <h2 id="weatherTitle"></h2>
        <button type="button" aria-label="${t('關閉','Close','閉じる')}">×</button>
      </header>
      <p role="status"></p>
      <table hidden>
        <thead><tr><th scope="col">${t('台灣時間','Taiwan time','台湾時間')}</th>
          <th scope="col">${t('氣溫','Temp.','気温')}</th>
          <th scope="col">${t('降水','Precip.','降水量')}</th>
          <th scope="col">${t('風速','Wind','風速')}</th></tr></thead>
        <tbody></tbody>
      </table>
      <footer>
        <p>${t('降水量為該整點起一小時的預報。','Precipitation covers the hour starting at each time shown.','降水量は表示時刻から1時間の予報です。')}</p>
        <a href="https://api.met.no/doc/locationforecast/HowTO" target="_blank" rel="noopener noreferrer">MET Norway</a> ·
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
        <p>${t('僅使用車站座標，不讀取你的定位。','Uses station coordinates only. Your location stays private.','駅の座標のみを使用し、現在地は取得しません。')}</p>
      </footer>`;
    document.body.append(dialog);
    dialog.querySelector('button').onclick = () => dialog.close();
    button.onclick = open;
  }
  async function open() {
    const {key, name, mapText:t} = selected;
    if (!key) return;
    const turn = ++request;
    const status = dialog.querySelector('[role=status]'), table = dialog.querySelector('table');
    dialog.querySelector('h2').textContent = name + t('周邊天氣',' · Weather','周辺の天気');
    table.hidden = true;
    status.textContent = t('正在讀取逐時預報…','Loading hourly forecast…','時間別予報を取得中…');
    dialog.showModal();
    const {rows, updated, until} = await load(key);
    if (turn !== request || !dialog.open) return;
    const hours = upcoming(rows || []);
    if (!hours.length) {
      const retry = clock(until);
      status.textContent = t(`暫時無法取得預報，台灣時間 ${retry} 後可重新查詢。`,
        `Forecast unavailable. Check again after ${retry} Taiwan time.`,`予報を取得できません。台湾時間 ${retry} 以降に再度ご確認ください。`);
      return;
    }
    status.textContent = t('逐時預報','Hourly forecast','時間別予報') +
      (Number.isFinite(updated) ? ' · ' + t('更新於 ','Updated ','更新 ') + clock(updated) + ' UTC+8' : '');
    const amount = (v,unit) => Number.isFinite(v) && v >= 0 ? v.toFixed(1) + ' ' + unit : '—';
    table.querySelector('tbody').innerHTML = hours.map(r => `
      <tr><th scope="row"><span>${clock(r.time).slice(0,5)}</span> ${clock(r.time).slice(6)}</th>
        <td>${symbol(r.code,t)}${Math.round(r.temp)}°C</td>
        <td class="${r.mm > 0 ? 'wet' : ''}">${amount(r.mm,'mm')}</td><td>${amount(r.wind,'m/s')}</td></tr>`).join('');
    table.hidden = false;
  }
  function station({sys,id,name,lon,lat,mapText:t}) {
    const tools = document.getElementById('stationTools');
    if (!tools) return;
    if (!button) mount(tools,t);
    const valid = Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    const key = valid && `lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`;
    if (selected?.sys === sys && selected.id === id && selected.key === key) return;
    request++;
    if (dialog.open) dialog.close();
    selected = {sys,id,name,key,mapText:t};
    button.hidden = !valid;
    button.title = t(`查詢${name}周邊天氣`,`Weather near ${name}`,`${name}周辺の天気`);
    button.setAttribute('aria-label',button.title);
  }
  return {station};
})();
