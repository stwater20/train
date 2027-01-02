// Respect the lobby's still-image setting without changing it from this page.
(() => {
  const scene = document.querySelector('.scene');
  const button = document.getElementById('motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function setPlaying(playing) {
    scene.classList.toggle('playing', playing);
    button.title = playing ? button.dataset.pause : button.dataset.play;
    button.setAttribute('aria-label', button.title);
  }
  function syncPreference() {
    let still = false;
    try {
      still = localStorage.getItem('cabStill') === 'true' || localStorage.getItem('supportStill') === 'true';
    } catch {}
    setPlaying(!reduce.matches && !still);
  }
  syncPreference();
  button.hidden = false;
  button.addEventListener('click', () => {
    const pause = scene.classList.contains('playing');
    setPlaying(!pause);
    try { localStorage.setItem('supportStill', String(pause)); } catch {}
  });
  reduce.addEventListener('change', syncPreference);
})();

// Share the localized game lobby, never the donation page.
(() => {
  const button = document.getElementById('copy');
  const label = button.querySelector('span');
  const link = document.querySelector('.actions input');
  const initial = label.textContent;
  let reset;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link.value);
      label.textContent = button.dataset.copied;
      clearTimeout(reset);
      reset = setTimeout(() => { label.textContent = initial; }, 3000);
    } catch {
      link.hidden = false;
      link.focus();
      link.select();
    }
  });
})();
