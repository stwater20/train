// Pages builds and Git tags advance independently. Never substitute the newest
// tag for a missing match, or show an old entry from the release journal.
(() => {
  'use strict';
  const selector = 'a[data-site-version]';
  const cacheKey = 'rail-site-version-v1';
  const version = /^v(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)$/;
  const valid = value => typeof value === 'string' && version.test(value);

  async function lookup() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const options = {cache:'no-store', signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer'};
    try {
      const build = await fetch('/build.json', options);
      if (!build.ok) return;
      const {sha} = await build.json();
      if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha)) return;
      try {
        const saved = JSON.parse(localStorage.getItem(cacheKey));
        if (saved?.sha === sha) {
          if (valid(saved.tag)) return saved.tag;
          if (saved.retryAfter > Date.now()) return;
        }
      } catch { /* Storage may be unavailable. */ }

      const response = await fetch('https://api.github.com/repos/stwater20/train/tags?per_page=100', options);
      const tags = response.ok ? await response.json() : null;
      const tag = Array.isArray(tags) && tags.find(row => row?.commit?.sha === sha && valid(row.name))?.name;
      // Keep just the current deployment. A new push may still be waiting for its tag.
      const entry = tag ? {sha, tag} : {sha, retryAfter:Date.now() + 60000};
      try { localStorage.setItem(cacheKey, JSON.stringify(entry)); } catch {}
      if (tag) return tag;
    } catch { /* Raw local builds, offline visits and API errors keep the static link. */ }
    finally { clearTimeout(timeout); }
  }

  if (!('IntersectionObserver' in window)) return;
  let pending;
  const visible = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting && entry.target.isConnected)) return;
    visible.disconnect();
    pending = lookup();
    pending.then(render);
  });
  function render(tag) {
    if (!tag) return;
    for (const link of document.querySelectorAll(selector)) {
      link.textContent = tag;
      link.href = 'https://github.com/stwater20/train/tree/' + tag;
    }
  }
  function mount() {
    if (pending) return pending.then(render);
    visible.disconnect();
    document.querySelectorAll(selector).forEach(link => visible.observe(link));
  }
  // The simulator replaces the entire lobby (including its footer) after each trip.
  const card = document.getElementById('ovCard');
  if (card) new MutationObserver(mount).observe(card, {childList:true});
  mount();
})();
