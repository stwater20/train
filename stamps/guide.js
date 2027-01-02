(() => {
  const seal = document.getElementById('seal');
  if (window.stationSeal) seal.innerHTML = window.stationSeal(Number(seal.dataset.index));
  // The workshop ships with the bento catalogue. Only offer its share URL when published.
  const mix = document.querySelector('[data-recipe]');
  const catalogue = document.querySelector('#bento h2 a');
  if (mix && catalogue) {
    const endpoint = new URL('make/', catalogue.href);
    fetch(catalogue.href).then(response => response.ok ? response.text() : '').then(html => {
      if (!html.includes('href="' + endpoint.pathname + '"')) return;
      endpoint.hash = mix.dataset.recipe;
      mix.setAttribute('href', endpoint.pathname + endpoint.hash);
      mix.hidden = false;
    }).catch(() => {}); // The directory and station stories also work offline.
  }
  const viewer = document.querySelector('#viewer');
  if (viewer?.showModal) {
    for (const link of document.querySelectorAll('.snapshot .zoom')) {
      link.setAttribute('aria-haspopup','dialog');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const figure = document.createElement('figure');
        const photo = link.querySelector('img').cloneNode();
        photo.loading = 'eager';
        figure.append(photo,link.nextElementSibling.cloneNode(true));
        viewer.querySelector('div').replaceChildren(figure);
        viewer.showModal();
      });
    }
    viewer.querySelector('button').onclick = () => viewer.close();
    viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
  }
  const copy = document.getElementById('share');
  const input = document.getElementById('shareURL');
  const caption = copy.textContent;
  let timer;
  copy.hidden = false;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(input.value);
      input.hidden = true;
      copy.textContent = copy.dataset.copied;
      clearTimeout(timer);
      timer = setTimeout(() => { copy.textContent = caption; }, 2400);
    } catch {
      input.hidden = false;
      input.focus();
      input.select();
    }
  };
})();
