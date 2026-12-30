'use strict';

(() => {
  const finder = document.querySelector('.finder');
  if (!finder) return;

  const query = finder.querySelector('#q');
  const area = finder.querySelector('#area');
  const price = finder.querySelector('#price');
  const count = document.getElementById('count');
  const empty = document.getElementById('empty');

  const fold = text => text.normalize('NFKC').toLowerCase().replaceAll('臺', '台').trim();
  const compact = text => text.replace(/\s+/g, '');
  const entries = Array.from(document.querySelectorAll(price ? 'article.dish' : 'article.store'), card => ({
    card,
    area: card.dataset.area,
    price: Number(card.dataset.price),
    words: compact(fold(card.dataset.words)),
  }));

  // Accept a short station name, a full station name, or a name plus a location.
  // Keep 站 in addresses such as 站前北路 and keep the original wording in the URL.
  function searchTerms(text) {
    return fold(text)
      .replace(/(\p{L})\s*(?:火?[車车]站|站|駅|驛)(?=$|\s|b?\d)/gu, '$1')
      .replace(/([a-z])\s+sta(?:tion|\.)?(?=$|\s)/g, '$1')
      .split(/\s+/).filter(Boolean);
  }

  function filter() {
    const terms = searchTerms(query.value);
    const limit = price?.value ? Number(price.value) : Infinity;
    let visible = 0;
    for (const entry of entries) {
      const show = (!area.value || entry.area === area.value)
        && (!price || entry.price <= limit)
        && terms.every(term => entry.words.includes(term));
      entry.card.hidden = !show;
      if (show) visible++;
    }
    count.textContent = visible;
    empty.hidden = visible !== 0;
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    query.value = (params.get('q') || '').slice(0, query.maxLength);
    for (const select of [area, price]) {
      if (!select) continue;
      const wanted = fold(params.get(select.id) || '');
      select.value = [...select.options].find(option => fold(option.value) === wanted)?.value || '';
    }
    filter();
  }

  function update() {
    filter();
    const url = new URL(location.href);
    for (const control of [query, area, price]) {
      if (!control) continue;
      if (control.value) url.searchParams.set(control.id, control.value);
      else url.searchParams.delete(control.id);
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  query.addEventListener('input', event => {
    if (!event.isComposing) update();
  });
  query.addEventListener('compositionend', update);
  area.addEventListener('change', update);
  price?.addEventListener('change', update);
  finder.addEventListener('submit', event => {
    event.preventDefault();
    update();
  });
  finder.addEventListener('reset', event => {
    event.preventDefault();
    query.value = area.value = '';
    if (price) price.value = '';
    update();
    query.focus();
  });
  window.addEventListener('popstate', restore);
  restore();
  finder.hidden = false;
})();
