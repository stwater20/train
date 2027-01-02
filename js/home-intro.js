// Runs before the lobby markup. Deep links and returns from a game never wait
// for the opening, and no scenery is requested until the dialog is shown.
(() => {
  'use strict';
  const doc = document;
  if (!window.HTMLDialogElement?.prototype.showModal ||
      getComputedStyle(doc.documentElement).getPropertyValue('--home-intro-ready').trim() !== '1') return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'home-intro-seen';
  const [title, skip] = ({
    en: ['Train Simulator','Skip'],
    ja: ['電車運転シミュレーター','スキップ']
  })[doc.documentElement.lang.slice(0,2)] || ['列車駕駛模擬器','跳過片頭'];
  function play() {
    if (doc.querySelector('dialog[open]')) return;
    const scene = doc.createElement('dialog');
    scene.id = 'homeIntro';
    scene.setAttribute('aria-labelledby', 'homeIntroTitle');
    scene.innerHTML = `
      <div class="hi-bay" aria-hidden="true">
        <img width="1672" height="941" data-src="/art/lofi/bay.webp" alt="">
        <div class="hi-beacon"></div><div class="hi-surf"></div>
      </div>
      <div class="hi-shade" aria-hidden="true"></div>
      <div class="hi-span" aria-hidden="true">
        <div class="hi-train">
          <img width="2172" height="724" data-src="/art/lofi/train.webp" alt="">
          <div class="hi-lamp"></div>
        </div>
        <div class="hi-bridge"></div>
      </div>
      <div class="hi-title">
        <div lang="en">TAIWAN<span aria-hidden="true"></span>JAPAN</div>
        <h2 id="homeIntroTitle">${title}</h2>
      </div>
      <div class="hi-bar">
        <span lang="en"><svg viewBox="0 0 64 60" width="35" height="33" aria-hidden="true"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>SecTools.tw</span>
        <button type="button" id="skipHomeIntro" autofocus>${skip}
          <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="#ffffff4d" stroke-width="1.7"/>
            <circle cx="12" cy="12" r="10" stroke="#ffe4a8" stroke-width="1.7" pathLength="1" transform="rotate(-90 12 12)"/>
            <path d="m9 8 5.5 4L9 16zm5.5 0H16v8h-1.5z" fill="currentColor"/>
          </svg>
        </button>
      </div>`;
    // Keep the title and controls usable on a slow connection. Never show
    // a disconnected headlight or a lighthouse floating over the fallback.
    for (const img of scene.querySelectorAll('img')) {
      img.onload = () => img.parentElement.classList.add('ready');
      img.src = img.dataset.src;
    }
    const controller = new AbortController();
    const options = {signal: controller.signal};
    const timer = setTimeout(finish, 4600);
    function finish() {
      clearTimeout(timer);
      controller.abort();
      if (scene.open) scene.close();
      scene.remove();
    }
    scene.querySelector('button').onclick = finish;
    scene.onclose = finish;
    scene.onanimationend = e => {
      if (e.animationName === 'hi-end') finish();
    };
    // The browser makes the lobby inert, but the simulator also binds global
    // keyboard shortcuts. Keep those out of this dialog, including on replay.
    for (const type of ['keydown','keyup']) {
      window.addEventListener(type, event => event.stopImmediatePropagation(), {...options,capture:true});
    }
    for (const type of ['pagehide','hashchange','popstate']) window.addEventListener(type, finish, options);
    doc.body.append(scene);
    try { scene.showModal(); } catch { finish(); }
  }
  window.playHomeIntro = play;
  doc.addEventListener('click', event => {
    if (event.target.closest('[data-home-replay]')) play();
  });
  if (!/^\/(?:en\/|ja\/)?(?:index\.html)?$/.test(location.pathname) ||
      location.search || location.hash || motion.matches ||
      doc.referrer.startsWith(location.origin + '/') ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  for (const store of ['localStorage','sessionStorage']) {
    try { if (window[store].getItem(key)) return; } catch {}
  }
  try { localStorage.setItem(key,'1'); } catch {
    try { sessionStorage.setItem(key,'1'); } catch { return; }
  }
  play();
})();
