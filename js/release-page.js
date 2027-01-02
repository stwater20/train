(() => {
  'use strict';
  // Reading an older cached page must not re-enable a newer release's badge.
  const key = 'rail-updates-seen';
  const latest = document.body.dataset.version;
  function markRead() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', markRead);
    try {
      const seen = localStorage.getItem(key);
      if (!/^v\d+\.\d+\.\d+$/.test(seen) || latest.localeCompare(seen, 'en', {numeric:true}) > 0) {
        localStorage.setItem(key, latest);
      }
    } catch { /* The archive is also usable with storage disabled. */ }
  }
  document.addEventListener('visibilitychange', markRead);
  markRead();

  const root = document.documentElement;
  const theme = document.querySelector('header button');
  const paint = () => theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
  theme.hidden = false;
  paint();
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    paint();
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  });
})();
