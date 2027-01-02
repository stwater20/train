// Train selection is local to this ticket. Never change the game or its motion settings.
(() => {
  const scene = document.querySelector('.scene');
  const button = document.getElementById('motion');
  const canvas = scene.querySelector('canvas');
  const fleet = document.querySelector('.fleet');
  const choice = document.getElementById('trainChoice');
  const status = fleet.querySelector('[role="status"]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const first = scene.querySelector('img');
  const initialAlt = first.alt;
  let art, frame, playing, current = 'hualien';
  // Keep a direct link to the current painting across language changes.
  // Replacing the fragment leaves the Back button free to return to the game.
  function rememberScene() {
    const url = new URL(location.href);
    url.hash = current === 'hualien' ? '' : current;
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }
  function openScene() {
    const key = location.hash.slice(1);
    choice.value = Array.from(choice.options).some(o => o.value === key) ? key : 'hualien';
    selectTrain();
  }
  function paint(now) {
    art.tick(now);
    // A still poster gets the same finish, then releases the animation clock.
    if (playing || canvas.hidden) frame = requestAnimationFrame(paint);
  }
  function setPlaying(on) {
    cancelAnimationFrame(frame);
    playing = on;
    if (!art) return;
    art.pause(!playing);
    scene.classList.toggle('playing', playing);
    button.title = playing ? button.dataset.pause : button.dataset.play;
    button.setAttribute('aria-label', button.title);
    frame = requestAnimationFrame(paint);
  }
  function syncPreference() {
    let still = false;
    try {
      still = localStorage.getItem('cabStill') === 'true' || localStorage.getItem('supportStill') === 'true';
    } catch {}
    setPlaying(!reduce.matches && !still);
  }
  function show(image, option) {
    art?.dispose();
    current = option.value;
    scene.parentNode.dataset.env = option.dataset.env;
    scene.dataset.train = current;
    if (image !== first) {
      image.alt = current === 'hualien' ? initialAlt : option.text;
      scene.querySelector('img').replaceWith(image);
      status.textContent = option.text;
      rememberScene();
    }
    if (typeof createRailScene === 'function' && typeof supportFoil === 'function') {
      art = createRailScene(scene, current === 'n700st' ? 'thsr' : current, supportFoil);
    }
    button.hidden = !art;
    setPlaying(playing);
  }
  function selectTrain() {
    const option = choice.selectedOptions[0];
    status.classList.remove('error');
    status.textContent = '';
    if (option.value === current) return;
    // Only fetch the chosen painting. A slow response must not undo a newer choice.
    const image = new Image();
    image.onload = () => {
      if (choice.selectedOptions[0] === option && current !== option.value) show(image, option);
    };
    image.onerror = () => {
      if (choice.selectedOptions[0] !== option) return;
      choice.value = current;
      rememberScene();
      status.classList.add('error');
      status.textContent = status.dataset.error;
    };
    image.src = '/art/' + option.value + '.webp';
  }
  function step(delta) {
    choice.selectedIndex = (choice.selectedIndex + choice.length + delta) % choice.length;
    selectTrain();
  }
  button.addEventListener('click', () => {
    setPlaying(!playing);
    try { localStorage.setItem('supportStill', String(!playing)); } catch {}
  });
  choice.addEventListener('change', selectTrain);
  document.getElementById('prevTrain').addEventListener('click', () => step(-1));
  document.getElementById('nextTrain').addEventListener('click', () => step(1));
  reduce.addEventListener('change', syncPreference);
  syncPreference();
  choice.value = current;
  fleet.hidden = false;
  function start() {
    if (first.isConnected && first.naturalWidth) show(first, choice.options[0]);
  }
  if (first.complete) start();
  else first.addEventListener('load', start, {once:true});
  window.addEventListener('hashchange', openScene);
  if (location.hash) openScene();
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
