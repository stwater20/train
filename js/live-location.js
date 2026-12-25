/* 單次定位。只在這個頁面保留定位點，以現有路網計算直線距離。 */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const actions = $('mapActions');
  actions.insertAdjacentHTML('afterbegin', `
    <div id="nearby">
      <button id="locate" type="button" aria-expanded="false" aria-controls="nearPanel" title="定位並找附近車站" disabled>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/>
          <path d="M12 1v3M1 12h3M12 20v3M20 12h3"/>
        </svg>我的位置
      </button>
      <div id="mapHint" hidden>
        <span>定位找附近車站，或點列車追蹤</span>
        <button type="button" aria-label="關閉操作提示">×</button>
      </div>
      <section id="nearPanel" aria-labelledby="nearTitle" hidden>
        <header><h2 id="nearTitle">附近車站</h2><button id="nearClose" aria-label="關閉附近車站">×</button></header>
        <p id="nearStatus" role="status"></p>
        <div id="nearList"></div>
        <footer>
          <button id="nearSearch">搜尋站名</button>
          <button id="nearRefresh">重新定位</button>
          <button id="nearClear">清除位置</button>
        </footer>
      </section>
    </div>`);
  const locate = $('locate'), panel = $('nearPanel'), hint = $('mapHint'), list = $('nearList');
  const labels = {tra:'臺鐵',thsr:'高鐵',trtc:'北捷'};
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let map, stations, visit, marker, request = 0;
  const key = 'live-map-hint';
  function hideHint() {
    if (hint.hidden) return;
    hint.hidden = true;
    try { sessionStorage.setItem(key, '1'); } catch {}
  }
  function close() {
    hideHint();
    if (panel.hidden) return;
    request++; // 使用者已去查車時，遲到的定位回應不能把地圖拉走。
    panel.hidden = true;
    locate.setAttribute('aria-expanded','false');
    locate.removeAttribute('aria-busy');
  }
  function clearPin() {
    marker?.remove();
    marker = null;
    locate.classList.remove('pinned');
    $('nearStatus').textContent = '';
    list.replaceChildren();
  }
  function show(title, text, state) {
    $('nearTitle').textContent = title;
    $('nearStatus').textContent = text;
    $('nearSearch').hidden = state !== 'error' && state !== 'far';
    $('nearRefresh').hidden = state === 'pending';
    $('nearClear').hidden = !marker;
    locate.setAttribute('aria-busy', String(state === 'pending'));
    panel.hidden = false;
    locate.setAttribute('aria-expanded','true');
  }
  function fail(code) {
    const reason = {
      0:'這個瀏覽器無法定位，請直接輸入車站名稱。',
      1:'可在瀏覽器允許定位，或直接搜尋站名。',
      2:'目前收不到位置訊號，請再試一次或直接搜尋站名。',
      3:'定位逾時，請再試一次或直接搜尋站名。',
    };
    show(code === 1 ? '尚未允許定位' : '無法取得位置', reason[code] || reason[2], 'error');
    if (code === 0) $('nearRefresh').hidden = true;
  }
  const distanceLabel = d => d < 1000 ? Math.round(d) + ' 公尺' : (d / 1000).toFixed(1) + ' 公里';
  function closest(point) {
    const rows = [];
    for (const [sys,stops] of Object.entries(stations)) {
      for (const [id,[name,,,lon,lat]] of Object.entries(stops)) {
        if (sys === 'tra' && excluded.has(id)) continue;
        const distance = point.distanceTo(new maplibregl.LngLat(lon,lat));
        if (distance < 50000) rows.push({sys,id,name,distance});
      }
    }
    // 捷運轉乘站有多個站號，同一站只列一次。
    const unique = new Map();
    for (const r of rows.sort((a,b)=>a.distance-b.distance)) {
      const k = r.sys + r.name;
      if (!unique.has(k)) unique.set(k,r);
      if (unique.size === 3) break;
    }
    return [...unique.values()];
  }
  function found({latitude:lat,longitude:lon,accuracy}) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180) return fail(2);
    const point = new maplibregl.LngLat(lon,lat);
    const rows = closest(point);
    const dot = document.createElement('div');
    dot.className = 'location-dot';
    dot.setAttribute('role','img');
    dot.setAttribute('aria-label','我的位置');
    marker = new maplibregl.Marker({element:dot}).setLngLat(point).addTo(map);
    locate.classList.add('pinned');
    const range = Number.isFinite(accuracy) && accuracy > 0 ? '　± ' + distanceLabel(accuracy) : '';
    const coords = lat.toFixed(5) + ', ' + lon.toFixed(5) + range;
    if (rows.length) show('附近車站', coords, 'found');
    else show('我的位置', coords + '。50 公里內沒有收錄的車站，可改用站名搜尋。', 'far');
    for (const r of rows) {
      const row = document.createElement('button');
      row.className = r.sys;
      for (const text of [labels[r.sys], r.name, distanceLabel(r.distance), r.sys === 'trtc' ? '看地圖' : '查班次']) {
        const span = document.createElement('span');
        span.textContent = text;
        row.append(span);
      }
      row.onclick = () => { close(); visit(r.sys,r.id); };
      list.append(row);
    }
    // 把藍點放在目前看得到的地圖中央，避開手機下方清單和桌機側欄。
    const side = $('side').getBoundingClientRect(), box = panel.getBoundingClientRect();
    const mobile = innerWidth <= 760 && innerHeight > 500;
    const x = mobile ? 0 : ((side.width && innerWidth > 760 ? side.right : 0) + box.left - innerWidth) / 2;
    const top = document.querySelector('.bar').getBoundingClientRect().bottom + 50;
    const y = mobile ? (top + box.top - map.getContainer().clientHeight) / 2 : 0;
    const zoom = Math.max(9.5,Math.min(14.8, 14.2 - Math.log2(Math.max(350,rows[0]?.distance ?? 2000,accuracy || 0)/500)));
    map.stop().easeTo({center:point,zoom,offset:[x,y],duration:motion.matches?0:900});
  }
  function locateOnce() {
    const token = ++request;
    window.liveTraffic?.dismiss();
    hideHint();
    clearPin();
    show('正在定位…','請允許瀏覽器使用這次位置，找出附近的車站。','pending');
    if (!navigator.geolocation) return fail(0);
    try {
      navigator.geolocation.getCurrentPosition(
        p => { if (token === request) found(p.coords); },
        e => { if (token === request) fail(e.code); },
        {enableHighAccuracy:true,timeout:11000,maximumAge:0}
      );
    } catch { fail(2); }
  }
  hint.querySelector('button').onclick = () => { hideHint(); locate.focus({preventScroll:true}); };
  locate.onclick = () => panel.hidden ? locateOnce() : close();
  $('nearRefresh').onclick = locateOnce;
  $('nearClear').onclick = () => { clearPin(); close(); locate.focus({preventScroll:true}); };
  $('nearClose').onclick = () => { close(); locate.focus({preventScroll:true}); };
  $('nearSearch').onclick = () => { close(); $('q').focus(); };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) $('nearClose').click();
  });
  document.addEventListener('pointerdown',e => {
    if (!$('nearby').contains(e.target) && !e.target.closest('#railOpening')) close();
  });
  const excluded = new Set((actions.dataset.skip || '').split(','));
  window.liveLocation = {
    close,
    attach(m, st, onVisit) {
      map = m; stations = st; visit = onVisit;
      locate.disabled = false;
      const qs = new URLSearchParams(location.search);
      if (!/^\/(?:en\/|ja\/)?live\/$/.test(location.pathname) || location.hash || window.liveFilm?.active ||
          ['t','layer','from','to','3d'].some(k=>qs.has(k))) return;
      try { if (sessionStorage.getItem(key)) return; } catch {}
      hint.hidden = false;
    },
  };
})();
