(() => {
  'use strict';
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
