// Use the real Traditional Chinese captions. A sample stays on this page.
(() => {
  const links = [...document.querySelectorAll('.sets a')];
  const pages = links.map(link => document.querySelector(link.hash));
  const mobile = matchMedia('(max-width: 760px)');
  function revealChoice(page) {
    if (!mobile.matches) return;
    const scroller = page.querySelector('.grid');
    const selected = scroller.querySelector('[aria-pressed="true"]');
    const a = scroller.getBoundingClientRect(), b = selected.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right) scroller.scrollLeft += b.left - a.left;
  }
  function selectSet() {
    const current = location.hash === '#work' ? 1 : 0;
    pages.forEach((page, i) => {
      page.hidden = current !== i;
      if (i === current) links[i].setAttribute('aria-current', 'true');
      else links[i].removeAttribute('aria-current');
    });
    revealChoice(pages[current]);
    document.querySelector('.try').href = links[current].hash;
  }

  // Swap in place, even when someone uses the browser's back button.
  links.forEach(a => a.addEventListener('click', e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    selectSet();
  }));
  addEventListener('popstate', selectSet);
  addEventListener('hashchange', selectSet);
  pages.forEach(page => {
    const choices = [...page.querySelectorAll('.grid button')];
    // Retry a thumbnail once if a network interruption broke the horizontal strip.
    for (const btn of choices) {
      const img = btn.querySelector('img');
      const retry = () => { img.src = img.src; };
      if (img.complete && !img.naturalWidth) retry();
      else img.addEventListener('error', retry, {once: true});
    }
    const panel = page.querySelector('.scene');
    const sticker = panel.querySelector('img');
    let index = choices.findIndex(b => b.getAttribute('aria-pressed') === 'true');
    function show(next) {
      choices[index].setAttribute('aria-pressed', 'false');
      index = (next + choices.length) % choices.length;
      const btn = choices[index], source = btn.querySelector('img');
      btn.setAttribute('aria-pressed', 'true');
      panel.querySelector('p').textContent = btn.dataset.message;
      sticker.src = source.src;
      sticker.alt = source.alt;
      const take = page.querySelector('.take');
      take.search = '?sticker=' + source.src.split('/').pop().split('.')[0];
      page.querySelector('.flip b').textContent = String(index + 1).padStart(2, '0');
    }
    choices.forEach((b, i) => b.addEventListener('click', () => {
      show(i);
      const rect = panel.getBoundingClientRect();
      if (rect.top < -4 || rect.bottom > innerHeight) {
        page.scrollIntoView({block:'start'});
      }
    }));
    page.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
      show(index + Number(b.dataset.step));
      revealChoice(page);
    }));
  });
  document.documentElement.classList.add('ready');
  selectSet();
})();
