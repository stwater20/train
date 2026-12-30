'use strict';

(() => {
  const finder = document.querySelector('.finder');
  if (!finder) return;

  const query = finder.querySelector('#q');
  const area = finder.querySelector('#area');
  const price = finder.querySelector('#price');
  const station = finder.querySelector('#station');
  const kind = finder.querySelector('#kind');
  const photos = document.getElementById('photos');
  const selectors = [area, station, price, kind].filter(Boolean);
  const rides = Array.from(document.querySelectorAll('.ride-suggestions a'));
  const count = document.getElementById('count');
  const empty = document.getElementById('empty');
  const results = count.closest('.results');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      results.classList.toggle('away', !entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(finder);
  }

  const fold = text => text.normalize('NFKC').toLowerCase().replaceAll('臺', '台')
    .replaceAll('駅', '站').replaceAll('澤', '沢').replaceAll('橫', '横').replaceAll('濱', '浜')
    .replaceAll('廣', '広').replaceAll('鐵', '鉄').replaceAll('弁', '便').replaceAll('戶','戸')
    .replaceAll('靜','静').replaceAll('壽','寿').replaceAll('鮭魚','鮭').trim();
  const compact = text => text.replace(/[\s‐‑-]+/g, '');
  const entries = Array.from(document.querySelectorAll(price ? 'article.dish' : 'article.store'), card => ({
    card,
    photographed: !!photos && !!card.querySelector('.meal-photo'),
    areas: card.dataset.area.split(' '),
    stops: card.dataset.stations.split(' '),
    price: card.dataset.price ? Number(card.dataset.price) : Infinity,
    words: compact(fold(card.dataset.words)),
  }));

  // Accept a short station name, a full station name, or a name plus a location.
  // Keep 站 in addresses such as 站前北路 and keep the original wording in the URL.
  function searchTerms(text) {
    return fold(text)
      .replace(/(\p{L})\s*(?:火?[車车]站|站|駅|驛)(?=$|\s|b?\d)/gu, '$1')
      .replace(/([a-z])\s+sta(?:tion|\.)?(?=$|\s)/g, '$1')
      .split(/\s+/).map(compact).filter(Boolean);
  }

  function filter() {
    if (station) {
      for (const opt of station.options) {
        // A multi-stop bento can be sold in several regions. Keep the selected stop in the active region.
        opt.disabled = opt.hidden = !!(opt.value && area.value && opt.dataset.region !== area.value);
        if (opt.disabled && opt.selected) station.value = '';
      }
    }
    const terms = searchTerms(query.value);
    const limit = price?.value ? Number(price.value) : Infinity;
    let visible = 0;
    const matches = new Set();
    for (const entry of entries) {
      const show = (!area.value || entry.areas.includes(area.value))
        && (!station?.value || entry.stops.includes(station.value))
        && (!kind?.value || entry.card.dataset.kind.split(' ').includes(kind.value))
        && (!photos?.checked || entry.photographed)
        && (!price || entry.price <= limit)
        && terms.every(term => entry.words.includes(term));
      entry.card.hidden = !show;
      if (show) {
        visible++;
        entry.stops.forEach((stop,i) => {
          if ((!area.value || entry.areas[i] === area.value) && (!station?.value || stop === station.value)) matches.add(stop);
        });
      }
    }
    // A single ticket, with the actual in-game endpoints, rather than an ad on each item.
    const serves = (link, match) => link.dataset.stops.split(' ').some(stop => matches.has(stop) && match(stop));
    const chosen = station?.value;
    const selected = rides.find(link => serves(link, stop => chosen ? chosen === stop : terms.includes(fold(stop)))) ||
      rides.find(link => serves(link, stop => terms.some(term => fold(stop).includes(term)))) ||
      rides.find(link => serves(link, () => true));
    rides.forEach(link => link.hidden = link !== selected);
    count.textContent = visible;
    empty.hidden = visible !== 0;
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    if (photos) photos.checked = params.get('photos') === '1';
    query.value = (params.get('q') || '').slice(0, query.maxLength);
    for (const select of selectors) {
      const wanted = fold(params.get(select.id) || '');
      select.value = [...select.options].find(option => fold(option.value) === wanted)?.value || '';
    }
    filter();
  }

  function update() {
    filter();
    const url = new URL(location.href);
    for (const control of [query, ...selectors]) {
      if (control.value) url.searchParams.set(control.id, control.value);
      else url.searchParams.delete(control.id);
    }
    if (photos?.checked) url.searchParams.set('photos', '1');
    else if (photos) url.searchParams.delete('photos');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  query.addEventListener('input', event => {
    if (!event.isComposing) update();
  });
  query.addEventListener('compositionend', update);
  if (photos) {
    photos.parentElement.hidden = false;
    photos.addEventListener('change', update);
  }
  selectors.forEach(select => select.addEventListener('change', update));
  finder.addEventListener('submit', event => {
    event.preventDefault();
    update();
  });
  finder.addEventListener('reset', event => {
    event.preventDefault();
    query.value = '';
    if (photos) photos.checked = false;
    selectors.forEach(select => select.value = '');
    update();
    query.focus();
  });
  window.addEventListener('popstate', restore);
  restore();
  finder.hidden = false;
})();
