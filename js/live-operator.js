// The operator directory works offline. Only following a link starts the live map.
(() => {
  'use strict';
  const directory = document.querySelector('.op-index');
  if (!directory) return;
  const system = directory.dataset.system;
  if (system !== 'tra' && system !== 'thsr') return;
  const lookup = directory.querySelector('.op-lookup');
  const number = directory.querySelector('#op-number');
  number.addEventListener('input', () => number.setCustomValidity(''));
  lookup.addEventListener('submit', event => {
    event.preventDefault();
    // TDX TrainNo is four digits for THSR. TRA does not pad its numbers.
    const n = number.value.normalize('NFKC').trim().replace(/^0+(?=\d)/, '');
    if (!/^[1-9]\d{0,3}$/.test(n)) {
      number.setCustomValidity(number.dataset.invalid);
      number.reportValidity();
      return;
    }
    const target = new URL(lookup.action);
    target.hash = system + '-' + (system === 'thsr' ? n.padStart(4, '0') : n);
    location.assign(target);
  });
  lookup.hidden = false;

  const filter = directory.querySelector('#op-filter');
  const count = directory.querySelector('[role=status] b');
  const empty = directory.querySelector('#op-empty');
  const fold = value => value.normalize('NFKC').toLowerCase()
    .replace(/臺/g, '台').replace(/[\s’'\-]/g, '');
  const stationNames = new Set();
  const areas = Array.from(directory.querySelectorAll('.op-area'), area => ({
    area,
    rows: Array.from(area.querySelectorAll('[data-terms]'), row => {
      const [zh, en, slug, ...city] = row.dataset.terms.split('|').map(fold);
      const names = [zh, en, slug];
      names.forEach(name => stationNames.add(name));
      return {row, names, city};
    })
  }));
  function update() {
    const query = fold(filter.value).replace(/(?:車?站|駅|(?:main)?station)$/, '');
    // "Taipei Station" should open just that stop, not every station in New Taipei.
    const exact = query && stationNames.has(query);
    let total = 0;
    for (const {area, rows} of areas) {
      let matches = 0;
      for (const {row, names, city} of rows) {
        row.hidden = exact ? !names.includes(query) :
          !names.some(name => name.includes(query)) && !city.some(name => name.includes(query));
        if (!row.hidden) matches++;
      }
      area.hidden = !matches;
      total += matches;
    }
    count.textContent = String(total);
    empty.hidden = total !== 0;
  }
  filter.addEventListener('input', update);
  window.addEventListener('pageshow', update);
  directory.querySelector('.op-filter').hidden = false;
  update();
})();
