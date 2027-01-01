// Sample the active renderer's own animation clock. No benchmark, polling
// loop or device identifiers. Only the player's explicit choice is saved.
(() => {
  'use strict';
  if (window.railFX) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)').matches;
  const {deviceMemory: memory, hardwareConcurrency: cores} = navigator;
  const small = memory <= 2 || cores <= 2;
  const start = small ? 0 : touch || memory <= 4 || cores <= 4 ? 1 : 2;
  const modes = ['eco', 'standard', 'fine'];
  const key = 'railLightMode';
  let mode = 'auto';
  try {
    const saved = localStorage.getItem(key);
    if (modes.includes(saved)) mode = saved;
  } catch {}
  let level = mode === 'auto' ? start : modes.indexOf(mode);
  let prev = null, elapsed = 0, count = 0, late = 0, good = 0, slow = 0;
  let scene, recovery = 5;

  function clearWindow() { elapsed = count = late = 0; }
  function reset() {
    prev = null;
    good = slow = 0;
    clearWindow();
  }
  function notify() {
    document.documentElement.dataset.railFx = modes[level];
    window.dispatchEvent(new Event('railfxchange'));
  }
  function select(value) {
    if (value !== 'auto' && !modes.includes(value)) return;
    mode = value;
    level = value === 'auto' ? start : modes.indexOf(value);
    try { localStorage.setItem(key, mode); } catch {}
    reset();
    recovery = 5;
    notify();
  }
  function sample(now, view = 'scene') {
    if (mode !== 'auto' || document.hidden) return;
    // Ignore shader warmup, page restores, deliberate idle timers and
    // camera changes. A single slow frame never changes the quality.
    if (view !== scene) {
      scene = view;
      reset();
    }
    const dt = prev === null ? 0 : now - prev;
    prev = now;
    if (dt <= 0) return;
    if (dt > 500) { reset(); return; }
    elapsed += dt;
    count++;
    // The live map draws at most 30 frames per second by design.
    const map = view === 'map';
    if (dt > (map ? 55 : 36)) late++;
    if (elapsed < 1600) return;
    const fps = count * 1000 / elapsed;
    const busy = late / count;
    clearWindow();
    slow = fps < (map ? 21 : 26) || busy > .38 ? slow + 1 : 0;
    good = fps >= (map ? 28 : level ? 51 : 41) && busy < .05 ? good + 1 : 0;
    // A light poster or a mostly static deck is not a benchmark for a
    // moving outdoor scene. Reserve upward changes for the latter.
    const ceiling = view === 'poster' || view === 'deck' ? start : small ? 1 : 2;
    let next = level;
    if (level && (slow >= 2 || fps < 17 && busy > .5)) next--;
    else if (level < ceiling && good >= recovery) next++;
    if (next === level) return;
    // Give a hot phone time to cool down before retrying costly passes.
    if (next < level) recovery = Math.min(24, recovery * 2);
    level = next;
    reset();
    notify();
  }
  window.railFX = Object.freeze({
    get level() { return level; },
    get reduced() { return motion.matches; },
    get mode() { return mode; },
    sample, select, reset
  });
  document.addEventListener('visibilitychange', reset);
  motion.addEventListener?.('change', notify);
  notify();
})();
