/* /live/ 的片頭。先畫本機的地形與路網，底下的互動地圖可同時載入。 */
'use strict';
(() => {
// A cached page may predate the language bundle. Keep its original controls usable.
const railLocale=window.railLocale||{lang:'zh-Hant',tr:x=>x,path:x=>x};
  const query = new URLSearchParams(location.search);
  const key = 'live-opening-seen';
  const manual = query.get('intro') === '1';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!manual) {
    if (reduced || location.hash || ['t', 'from', 'to', '3d','layer'].some(k => query.has(k))) return;
    try { if (sessionStorage.getItem(key)) return; } catch {}
  }
  try { sessionStorage.setItem(key, '1'); } catch {}

  const scene = document.createElement('dialog');
  scene.id = 'railOpening';
  scene.setAttribute('aria-labelledby', 'openingName');
  scene.innerHTML = `
    <canvas class="sky" aria-hidden="true"></canvas>
    <div class="island" aria-hidden="true">
      <img src="/live/relief.webp" width="1024" height="1792" alt="" fetchpriority="high">
      <canvas width="1024" height="1792"></canvas>
    </div>
    <div class="viaduct" aria-hidden="true">
      <svg viewBox="0 0 580 26">
        <defs>
          <pattern id="carWindows" width="78" height="26" patternUnits="userSpaceOnUse">
            <path fill="#091929" d="M0 7h78v7H0zM4 4h5v16H4z"/>
            <path fill="#ffd589" d="M5 7h3v6H5zm8 1h5v4h-5zm8 0h5v4h-5zm8 0h5v4h-5zm8 0h5v4h-5zm8 0h5v4h-5zm8 0h5v4h-5zm8 0h5v4h-5zm8 0h5v4h-5z"/>
            <path stroke="#1d2831" stroke-width="2" d="M1 4v18"/>
          </pattern>
          <linearGradient id="paint" x2="0" y2="1">
            <stop stop-color="#b9cfde"/><stop offset=".25" stop-color="#516675"/><stop offset=".7" stop-color="#93a4a6"/><stop offset="1" stop-color="#2b3648"/>
          </linearGradient>
        </defs>
        <path fill="#061121" d="M28 20h482v6H28z"/>
        <path fill="url(#paint)" d="M1 20C5 16 24 4 40 4h454c21 0 32 12 49 14l2 5H2z"/>
        <path stroke="#ed944c" stroke-width="3" fill="none" d="M2 20Q23 16 40 16h452q24 0 50 5"/>
        <path fill="url(#carWindows)" d="M38 4h454v16H38z"/>
        <path fill="#041323" d="M496 6q18 0 32 10l-21-3zM11 14 31 6v6z"/>
        <path stroke="#d2d9cb" d="M43 4h450"/>
        <path stroke="#fff6c8" stroke-width="2" d="M531 17l9 2"/>
        <path stroke="#f55" stroke-width="2" d="M8 17l6-2"/>
      </svg>
    </div>
    <div class="openingTop">
      <a href="/" aria-label="回列車駕駛模擬器首頁"><img width="30" height="30" src="/icons/icon.svg" alt="">SecTools.tw</a>
      <time></time>
      <button id="openingAudio" aria-pressed="false">
        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-linecap="round" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 7v4M6 4v10M10 2v14M14 6v6"/></svg>
        <span>開啟配樂</span>
      </button>
    </div>
    <div class="openingCopy">
      <div class="filmKicker">TAIWAN RAIL LIVE</div>
      <h2 id="openingName" tabindex="-1" autofocus>台灣鐵道</h2>
      <p>臺鐵<span></span>高鐵<span></span>台北捷運</p>
      <div class="openingActions">
        <button id="watchFilm"><svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M4 2.5v13L15.5 9Z"/></svg>電影視角</button>
        <button id="skipOpening">直接看地圖</button>
      </div>
    </div>
    <a class="reliefSource" target="_blank" rel="noopener" href="https://registry.opendata.aws/terrain-tiles/">Terrain © Mapzen · NASA · NOAA</a>`;
  document.body.append(scene);
  scene.showModal();
  const get = s => scene.querySelector(s);
  const toggle = get('#openingAudio');
  toggle.onclick = () => document.getElementById('scorePlay').click();
  const clock = get('time');
  const time = new Intl.DateTimeFormat('en-GB', { timeZone:'Asia/Taipei', timeStyle:'medium' });
  function updateTime() { clock.textContent = 'TPE  ' + time.format(new Date()); }
  updateTime();
  const tick = setInterval(updateTime, 1000);

  // 畫遠山、聚落和近景橋墩。固定亂數種子，只有尺寸改變才重畫。
  const sky = get('.sky');
  function landscape() {
    const w = scene.clientWidth, h = scene.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    sky.width = w * scale; sky.height = h * scale;
    const c = sky.getContext('2d');
    c.scale(scale, scale);
    let seed = 81;
    function rand() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    for (let i = 0; i < w * h / 2050; i++) {
      const x = rand() * w, y = rand() * h * .79;
      c.fillStyle = 'rgba(212,238,255,' + rand() * .65 + ')';
      c.beginPath(); c.arc(x, y, .3 + rand() ** 4, 0, Math.PI * 2); c.fill();
    }
    const unit = Math.min(Math.max(.64, w / 1000), h / 690, 1.4);
    const base = Math.round(.93 * h);
    for (let j = 0; j < 4; j++) {
      c.fillStyle = ['#314960','#1f374d','#10253c','#071729'][j];
      c.beginPath(); c.moveTo(0, h);
      let r = 0;
      for (let x = 0; x < w + 2; x += 2) {
        r = .94 * r + (rand() - .5) * 4;
        const y = base + (j - 2.5) * 27 * unit + unit *
          (Math.sin(x / 86 + j * 3) * (23 - j * 4) + Math.sin(x / 28 + j) * 6 + r);
        c.lineTo(x, y);
      }
      c.lineTo(w, h); c.fill();
      if (j === 2) {
        for (let n = 0; n < w / 5; n++) {
          const x = rand() * w, y = base - (rand() * 10 + 23 + Math.cos(x / 77) * 12) * unit;
          c.fillStyle = 'rgba(255,200,121,' + rand() ** 2 + ')';
          c.fillRect(x, y, 2, 1);
        }
      }
    }
    c.fillStyle = '#030c17'; c.fillRect(0, base, w, 7);
    for (let x = 20; x < w; x += 126) {
      c.fillRect(x, base + 6, 11, h - base);
      c.fillRect(x - 4, base + 6, 19, 6);
    }
  }
  landscape();
  const observer = new ResizeObserver(landscape);
  observer.observe(scene);

  let raf;
  // 和高程圖相同的 Web Mercator 瓦片座標。先把發光路線畫好，再逐段顯影。
  function drawLines(net) {
    if (!scene.open) return;
    const canvas = get('.island canvas');
    const overlay = canvas.cloneNode();
    const ink = canvas.getContext('2d'), g = overlay.getContext('2d');
    function pixel([lon, lat]) {
      return [((lon + 180) / 360 * 512 - 426) * 256,
        ((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * 256 - 218) * 256];
    }
    for (const key of ['tra', 'thsr', 'trtc']) {
      const {V, E} = net.sys[key], stations = V.map(pixel);
      g.beginPath();
      for (let i = 0; i < E.length; i += 2) {
        g.moveTo(...stations[E[i]]);
        g.lineTo(...stations[E[i + 1]]);
      }
      g.shadowColor = '#ffac52'; g.shadowBlur = 16;
      g.lineCap = 'round'; g.lineWidth = key === 'trtc' ? 2 : 5;
      g.strokeStyle = key === 'thsr' ? '#fff7d9' : '#ffc470'; g.stroke();
    }
    const hubs = [1000,1210,7190,3300,7000,4080,6000,4400].map(id => {
      const [name,,,lon,lat] = net.st.tra[id];
      return [railLocale.tr(name), ...pixel([lon,lat]), lon > 121 || id === 6000 ? 1 : -1];
    });
    const start = performance.now();
    let last = 0;
    function expose(ts) {
      if (!scene.open) return;
      if (ts - last < 33) { raf = requestAnimationFrame(expose); return; }
      last = ts;
      const front = reduced ? 2200 : 180 + Math.max(0, ts - start - 140) * .55;
      ink.clearRect(0, 0, 1024, 1792);
      ink.save();
      ink.beginPath(); ink.rect(0, 0, 1024, front); ink.clip();
      ink.drawImage(overlay, 0, 0);
      ink.restore();
      for (const [name, x, y, side] of hubs) {
        const k = Math.min(1, (front - y) / 120);
        if (k <= 0) continue;
        ink.save();
        ink.globalAlpha = k; ink.translate(x, y);
        ink.fillStyle = '#fffce5'; ink.shadowColor = '#ffab48'; ink.shadowBlur = 22;
        ink.beginPath(); ink.arc(0, 0, 10, 0, Math.PI * 2); ink.fill();
        ink.strokeStyle = '#ffe5a7'; ink.lineWidth = 2;
        ink.beginPath(); ink.arc(0, 0, 18 + k * 7, 0, Math.PI * 2); ink.stroke();
        const end = side > 0 ? 880 : Math.max(154, x - 125);
        ink.beginPath(); ink.moveTo(24 * side, 0); ink.lineTo(end - x, 0); ink.stroke();
        ink.shadowColor = '#041529'; ink.shadowBlur = 9;
        ink.font = '500 49px "PingFang TC","Noto Sans TC",sans-serif';
        ink.textAlign = side > 0 ? 'left' : 'right';
        ink.fillText(name, end - x + 16 * side, 16);
        ink.restore();
      }
      if (front < 1792) raf = requestAnimationFrame(expose);
    }
    raf = requestAnimationFrame(expose);
  }
  window.liveNetwork = fetch('/live/net.json?v=' + document.documentElement.dataset.net).then(r => r.json());
  window.liveNetwork.then(drawLines, () => {});

  const close = () => scene.close();
  const timer = !manual && setTimeout(close, 6200);
  scene.addEventListener('keydown', () => clearTimeout(timer));
  scene.addEventListener('pointerdown', () => clearTimeout(timer));
  get('#skipOpening').onclick = close;
  get('#watchFilm').onclick = () => { close(); window.liveFilm.start(); };
  scene.onclose = () => {
    clearTimeout(timer); clearInterval(tick); cancelAnimationFrame(raf);
    observer.disconnect();
    if (reduced || !scene.animate) return scene.remove();
    // 先交還焦點與操作權，再讓最後一幀淡出。
    scene.inert = true;
    Object.assign(scene.style, {display:'block', pointerEvents:'none', zIndex:50});
    scene.animate([{opacity:1}, {opacity:0}], {duration:540, easing:'ease-out', fill:'forwards'})
      .finished.finally(() => scene.remove());
  };
})();
