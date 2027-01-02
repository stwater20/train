// Both the lobby and the issue preview read the same public, newest-first manifest.
(() => {
  'use strict';
  const key = 'rail-updates-seen';
  const valid = v => typeof v === 'string' && /^v\d+\.\d+\.\d+$/.test(v);
  const current = fetch('/releases.json', {mode:'same-origin', cache:'no-cache', referrerPolicy:'no-referrer'})
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      const list = data?.releases;
      if (!Array.isArray(list) || !valid(list[0]?.version)) return null;
      const feature = list.find(r => valid(r?.version) && ['major','minor'].includes(r.level)
        && Array.isArray(r.items) && r.items.length);
      return {version:list[0].version, feature:feature?.version};
    })
    .catch(() => null);

  function unread(version) {
    if (!version) return false;
    let seen;
    try { seen = localStorage.getItem(key); } catch { return false; }
    return !valid(seen) || version.localeCompare(seen, 'en', {numeric:true}) > 0;
  }

  async function bind(link, signal) {
    const release = await current;
    if (!release || signal.aborted) return;
    link.querySelector('span').textContent = release.version;
    const fresh = link.querySelector('b');
    const sync = () => {
      fresh.hidden = !unread(release.feature);
      link.setAttribute('aria-label', [link.title, release.version, fresh.hidden ? '' : fresh.textContent].join(' ').trim());
    };
    sync();
    // An updates tab can be opened separately or navigated back from via bfcache.
    window.addEventListener('storage', e => { if (!e.key || e.key === key) sync(); }, {signal});
    window.addEventListener('pageshow', sync, {signal});
  }
  window.railRelease = {current, bind};
})();
