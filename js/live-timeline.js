/* 表定運行列數。只讀本次地圖載入的當日班表，不查詢即時資料。 */
'use strict';
window.liveTimeline = (() => {
  // One 10-minute series drives both the narrow ribbon and the 30-minute detail.
  const TICK = 600, TICKS = 144, STEP = 3 * TICK, N = TICKS / 3;
  function sample(trains) {
    const counts = new Uint32Array(TICKS);
    for (const {stops} of trains) {
      if (stops.length < 2) continue;
      // 表定發車起算，到終點即不計。跨日的到站時間已加 86400 秒。
      const start = Math.ceil(stops[0].dep / TICK);
      const end = Math.ceil(stops[stops.length - 1].arr / TICK);
      for (let i = start; i < Math.min(end, start + TICKS); i++) counts[i % TICKS]++;
    }
    return counts;
  }

  function attach({trains, show, sim, setSim, curSec, hm, mapText: t, serviceDay}) {
    const bar = document.querySelector('.timebar'), clock = document.getElementById('tClock');
    if (!bar || !clock || document.getElementById('tDay')) return;
    const more = document.getElementById('tMore');
    const ribbon = bar.querySelector('#tFlow path');
    const phone = matchMedia('(max-width:760px) and (min-height:501px)');
    const label = t('全天班次分布','Daily train activity','時間帯別の運行本数');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'tDay';
    toggle.title = label;
    toggle.setAttribute('aria-controls','tDayPanel');
    toggle.setAttribute('aria-expanded','false');
    toggle.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 15V9m4.5 6V3M11 15V7m4.5 8V5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
    clock.replaceWith(toggle);
    // The mobile shell's plain clock used to forward its click to the chevron.
    // The new clock button owns that action, including clicks on the icon.
    if (more) clock.onclick = null;
    toggle.prepend(clock);
    const pause = document.createElement('button');
    pause.id = 'tPause';
    pause.type = 'button';
    pause.setAttribute('aria-keyshortcuts','Space');
    toggle.after(pause);

    const panel = document.createElement('section');
    panel.hidden = true;
    panel.id = 'tDayPanel';
    panel.dataset.original = '';
    panel.setAttribute('aria-label',label);
    panel.innerHTML = `
      <div class="td-head"><strong>${t('表定行駛列數','Scheduled trains','時刻表上の運行本数')}</strong>
        <span class="td-count"></span>
        <button type="button" aria-label="${t('收合','Collapse','閉じる')}">×</button>
      </div>
      <div class="td-data">
        <div class="td-legend"><span></span><span></span></div>
        <div class="td-plot">
          <div class="td-bars" aria-hidden="true"></div>
          <input type="range" min="0" max="47" step="1" aria-label="${label}" aria-describedby="td-help">
        </div>
        <div class="td-axis" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
        <p id="td-help">${t('每半小時取樣，點選圖表回放。','Tap a half-hour sample to replay.','30分ごとの棒を選ぶと再生します。')}</p>
      </div>
      <p class="td-empty"></p>`;
    bar.append(panel);
    const find = s => panel.querySelector(s);
    const slider = find('input'), chart = find('.td-bars'), total = find('.td-count');
    const data = find('.td-data'), empty = find('.td-empty');
    const names = [t('台鐵','TRA','台鉄'), t('高鐵','THSR','台湾高鉄')];
    const legend = panel.querySelectorAll('.td-legend span');
    const systems = ['tra','thsr'];
    const cache = new WeakMap();
    let counts, sources, current = -1, preview = -1, speed = 1;

    function describe(index) {
      const [tra, thsr] = counts.map(c => c?.[index] || 0);
      const sum = tra + thsr;
      const units = t(`${sum} 列`,`${sum} ${sum === 1 ? 'train' : 'trains'}`,`${sum} 本`);
      const text = hm(index * STEP) + ' · ' + units;
      total.textContent = text;
      legend.forEach((node, i) => {
        node.hidden = !show[systems[i]];
        node.textContent = names[i] + ' ' + (counts[i]?.[index] ?? t('無班表','unavailable','データなし'));
      });
      return [text, ...Array.from(legend).filter(node => !node.hidden).map(node => node.textContent)].join(', ');
    }
    function plot() {
      const max = Math.max(1, ...Array.from({length:N}, (_,i) => (counts[0]?.[i] || 0) + (counts[1]?.[i] || 0)));
      chart.innerHTML = Array.from({length:N}, (_,i) => {
        const [tra, thsr] = counts.map(c => (c?.[i] || 0) * 100 / max);
        return `<span><i style="height:${tra}%"></i><i style="height:${thsr}%"></i></span>`;
      }).join('');
    }
    function drawRibbon(series) {
      if (!ribbon) return;
      const sums = Array.from({length:TICKS + 1}, (_,i) =>
        (series[0]?.[i % TICKS] || 0) + (series[1]?.[i % TICKS] || 0));
      const high = Math.max(1, ...sums);
      ribbon.setAttribute('d', 'M0 20' + sums.map((n,i)=>`L${i} ${(20 - 19 * n / high).toFixed(1)}`).join('') + 'L144 20Z');
    }
    function refresh() {
      const sec = curSec(), paused = sim.on && sim.x === 0;
      if (!sim.on) speed = 1;
      else if (sim.x > 0) speed = sim.x;
      pause.hidden = !sim.on;
      const action = paused ? t('繼續回放','Resume replay','再生を再開') : t('暫停回放','Pause replay','一時停止');
      if (pause.title !== action) {
        pause.title = action;
        pause.setAttribute('aria-label', action);
        pause.classList.toggle('paused', paused);
      }
      const clockLabel = hm(sec) + ' · ' + label;
      if (toggle.getAttribute('aria-label') !== clockLabel) toggle.setAttribute('aria-label', clockLabel);
      const today = !sim.sample && serviceDay() === window.railData.serviceDate();
      const next = systems.map(k => show[k] && today && trains[k].length ? trains[k] : null);
      const key = [show.tra, show.thsr, today, ...next];
      if (!sources || key.some((v,i) => v !== sources[i])) {
        sources = key;
        current = preview = -1;
        data.hidden = total.hidden = !next.some(Boolean);
        empty.hidden = !data.hidden;
        if (data.hidden) {
          ribbon?.removeAttribute('d');
          empty.textContent = !show.tra && !show.thsr
            ? t('請先開啟台鐵或高鐵圖層。','Turn on TRA or THSR in Layers.','台鉄または台湾高鉄を表示してください。')
            : t('尚無今日時刻表可供回放。','Today’s timetable is unavailable.','本日の時刻表がありません。');
          return;
        }
        const series = next.map(rows => {
          if (!rows) return null;
          if (!cache.has(rows)) cache.set(rows, sample(rows));
          return cache.get(rows);
        });
        drawRibbon(series);
        counts = series.map(c => c?.filter((_,i) => i % 3 === 0));
        if (!panel.hidden) plot();
      }
      if (panel.hidden) return;
      const index = Math.floor(sec / STEP);
      if (data.hidden || current === index) return;
      chart.children[current]?.classList.remove('now');
      current = index;
      chart.children[index].classList.add('now');
      slider.value = index;
      slider.setAttribute('aria-valuetext',describe(index));
      if (preview >= 0) describe(preview);
    }

    function expandRail() {
      if (more && phone.matches && !bar.classList.contains('open')) more.click();
    }
    function disclose(open, focus = true) {
      if (open) expandRail();
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      bar.classList.toggle('day-open', open);
      preview = current = -1;
      sources = null;
      refresh();
      if (focus) (open && !data.hidden ? slider : toggle).focus({preventScroll:true});
    }
    toggle.onclick = () => disclose(panel.hidden);
    more?.addEventListener('click', () => {
      if (!panel.hidden && !bar.classList.contains('open')) disclose(false, false);
    });
    phone.addEventListener('change', () => { if (!panel.hidden) expandRail(); });
    find('button').onclick = () => disclose(false);
    pause.onclick = () => {
      if (sim.x > 0) speed = sim.x;
      setSim(curSec(), sim.x === 0 ? speed : 0);
      refresh();
    };
    function clearPreview() {
      if (preview < 0) return;
      chart.children[preview]?.classList.remove('preview');
      preview = -1;
      if (current >= 0) describe(current);
    }
    function seek() {
      clearPreview();
      setSim(slider.valueAsNumber * STEP, sim.on ? sim.x : 1);
      refresh();
    }
    slider.oninput = seek;
    // Native range inputs don't fire input if the selected bin is already active.
    slider.onclick = () => {
      if (!sim.on || Math.abs(curSec() - slider.valueAsNumber * STEP) >= 1) seek();
    };
    slider.onpointermove = e => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const rect = slider.getBoundingClientRect();
      const i = Math.max(0, Math.min(N - 1, Math.floor((e.clientX - rect.left) * N / rect.width)));
      if (preview === i) return;
      chart.children[preview]?.classList.remove('preview');
      chart.children[preview = i].classList.add('preview');
      describe(i);
    };
    slider.onpointerleave = clearPreview;
    document.addEventListener('pointerdown', e => {
      if (!panel.hidden && !bar.contains(e.target)) disclose(false, false);
    });
    document.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || window.liveFilm?.active) return;
      if (!panel.hidden && e.key === 'Escape') { disclose(false); return; }
      if (e.target !== slider && e.target !== document.body && e.target.id !== 'tSlider') return;
      if (!sim.on && (panel.hidden || data.hidden)) return;
      const scrub = e.target === document.body && ['ArrowLeft','ArrowRight'].includes(e.key);
      if ((!scrub && e.key !== ' ') || !bar.offsetWidth || getComputedStyle(bar).visibility !== 'visible') return;
      e.preventDefault();
      if (scrub) {
        setSim(curSec() + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? STEP : 300), sim.x);
        refresh();
      } else if (!e.repeat) pause.click();
    });
    window.liveTimeline.refresh = refresh;
    refresh();
  }
  return {attach, refresh() {}};
})();
