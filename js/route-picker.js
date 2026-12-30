// Index only the city directory, so every option has a static timetable to open.
(() => {
  const root = document.getElementById('od-picker');
  if (!root) return;
  const from = root.querySelector('#od-from'), to = root.querySelector('#od-to');
  const swap = root.querySelector('#od-swap'), view = root.querySelector('#od-view');
  const pairs = new Map();
  for (const link of document.querySelectorAll('[data-od-city] a')) {
    const city = link.closest('[data-od-city]').dataset.odCity;
    const key = link.pathname.split('/').filter(Boolean).pop();
    if (!key.startsWith(city + '-')) continue;
    if (!pairs.has(city)) pairs.set(city, new Map());
    pairs.get(city).set(key.slice(city.length + 1), link);
  }
  if (![...from.options].every(o => pairs.has(o.value)) || !pairs.size) return;
  function update() {
    view.href = pairs.get(from.value).get(to.value).href;
    swap.disabled = !pairs.get(to.value)?.has(from.value);
  }
  function destinations(preferred) {
    const links = pairs.get(from.value);
    to.replaceChildren(...Array.from(links, ([key, a]) => new Option(a.textContent, key)));
    if (links.has(preferred)) to.value = preferred;
    update();
  }
  from.onchange = () => destinations(to.value);
  to.onchange = update;
  swap.onclick = () => {
    const origin = from.value;
    from.value = to.value;
    destinations(origin);
  };
  destinations('kaohsiung');
  root.hidden = false;
})();
