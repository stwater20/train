/* 首訪、?intro=1 與手動重播共用同一段片頭，首訪倒數由頁首負責。 */
'use strict';
(() => {
// A cached page may predate the language bundle. Keep its original controls usable.
const railLocale=window.railLocale||{lang:'zh-Hant',tr:x=>x,path:x=>x};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const replay = document.getElementById('replayOpening');
  const original = document.getElementById('railOpening');
  if (original?.open) animate(original);
  if (replay && window.railIntro?.showModal) {
    replay.hidden = false;
    replay.onclick = () => {
      if (document.getElementById('railOpening')) return;
      const scene = window.railIntro.cloneNode(true);
      const image = scene.querySelector('[data-src]');
      image.src = image.dataset.src;
      document.body.append(scene);
      scene.showModal();
      animate(scene);
    };
  }

  function animate(scene) {
    const get = s => scene.querySelector(s);
    const toggle = get('#openingAudio');
    toggle.disabled = false;
    if (document.getElementById('liveAudio')?.paused === false) {
      toggle.setAttribute('aria-pressed','true');
      toggle.querySelector('span').textContent = railLocale.tr('暫停配樂');
    }
    get('#watchFilm').disabled = false;
    toggle.onclick = () => document.getElementById('scorePlay').click();
    const clock = get('time');
    const time = new Intl.DateTimeFormat('en-GB', { timeZone:'Asia/Taipei', timeStyle:'medium' });
    function updateTime() { clock.textContent = 'TPE  ' + time.format(new Date()); }
    updateTime();
    const tick = setInterval(updateTime, 1000);

    // 畫遠山、聚落和近景橋墩。固定亂數種子，只有尺寸改變才重畫。
    const sky = get('.sky');
    let previousWidth, previousHeight, previousScale;
    function landscape() {
      const w = scene.clientWidth, h = scene.clientHeight;
      const scale = Math.min(devicePixelRatio, 2);
      if (w === previousWidth && h === previousHeight && scale === previousScale) return;
      previousWidth = w; previousHeight = h; previousScale = scale;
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
    window.liveNetwork?.then(drawLines, () => {});

    get('#watchFilm').onclick = () => { scene.close(); window.liveFilm.start(); };
    get('#skipOpening').onclick = () => scene.close();
    scene.onclose = () => {
      clearInterval(tick); cancelAnimationFrame(raf);
      observer.disconnect();
      // The opener lives in a now-collapsed menu. Keep Cinema's exit focused
      // when the user switches directly from the opening into Cinema.
      if (scene !== original && document.activeElement === document.body && !window.liveFilm?.active)
        document.getElementById('toolsBtn')?.focus({preventScroll:true});
      if (reduced || !scene.animate) return scene.remove();
      // 先交還焦點與操作權，再讓最後一幀淡出。
      scene.inert = true;
      Object.assign(scene.style, {display:'block', pointerEvents:'none', zIndex:50});
      scene.animate([{opacity:1}, {opacity:0}], {duration:540, easing:'ease-out', fill:'forwards'})
        .finished.finally(() => scene.remove());
    };
  }
})();
