/* One quiet period per browser, across languages. Existing support links stay available. */
(() => {
  'use strict';
  const key = 'trainSupportInvites', day = 86400000;
  function read() {
    try {
      const state = JSON.parse(localStorage.getItem(key) || '{}');
      return state && typeof state === 'object' ? state : null;
    } catch { return null; }
  }
  function remember(state, days) {
    try {
      localStorage.setItem(key, JSON.stringify({...state, until: Date.now() + days * day}));
      return true;
    } catch { return false; }
  }

  function milestone(note) {
    return note.dataset.supportInvite === 'updates' ? note.closest('article').id : true;
  }
  // Only count a note once the link is actually in view. The logbook can
  // be opened again, or closed before the player scrolls down to the note.
  let observer;
  function showSupportInvite(note) {
    observer?.disconnect();
    observer = null;
    if (!note || !note.isConnected || !window.IntersectionObserver) return;
    const kind = note.dataset.supportInvite;
    const value = milestone(note);
    const eligible = state => state && !(state.until > Date.now()) && state[kind] !== value;
    note.hidden = !eligible(read());
    if (note.hidden) return;
    observer = new IntersectionObserver(([entry], current) => {
      if (current !== observer || !note.isConnected || document.hidden || entry.intersectionRatio < 0.5) return;
      current.disconnect();
      observer = null;
      const state = read();
      note.hidden = !eligible(state) || !remember({...state, [kind]:value}, 14);
    }, {threshold:0.5});
    observer.observe(note.querySelector('a'));
  }
  window.showSupportInvite = showSupportInvite;
  const note = () => document.querySelector('[data-support-invite]');
  showSupportInvite(note());
  // Recheck a pending impression when its tab comes to the foreground.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && observer) showSupportInvite(note());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) showSupportInvite(note());
  });
  window.addEventListener('storage', event => {
    if (event.key === key) showSupportInvite(note());
  });

  function clicked(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const invite = link.closest('[data-support-invite]');
    if (invite) {
      remember({...read(), [invite.dataset.supportInvite]:milestone(invite)}, 90);
    } else if (link.origin === 'https://sectools.tw' && /^\/(?:en\/)?support(?:\/ja)?\/?$/.test(link.pathname)) {
      remember(read(), 90);
    }
  }
  document.addEventListener('click', clicked, true);
  document.addEventListener('auxclick', clicked, true);
})();
