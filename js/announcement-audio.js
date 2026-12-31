// Standalone announcement lessons. The page owns one speech stream, never a queue of lessons.
(() => {
  'use strict';

  // Same voice identifiers as the driving cab in extras.js. Respect an explicit
  // voice choice, but leave the cab's autoplay and mute settings untouched.
  const novelty = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox)/i;
  const preferred = {ja:/Kyoko|O-?ren|Otoya|Hattori|Google 日本語/i, zh:/美佳|Mei-?Jia|Google 國語/i, en:/Samantha|Alex|Google US English/i};
  const tag = lang => (lang || '').toLowerCase().replace(/_/g, '-');

  function choose(voices, lang) {
    const target = tag(lang), base = target.split('-')[0];
    let saved;
    try { saved = JSON.parse(window.localStorage.getItem('cabVoices'))?.[base]; } catch {}
    let best, score = -1;
    for (const v of voices) {
      const locale = tag(v.lang);
      if (base === 'zh') {
        // Taiwan Mandarin lessons should not silently switch to Cantonese.
        if (!/^(zh|cmn)(-hant)?(-tw)?$/.test(locale)) continue;
      } else if (locale.split('-')[0] !== base) continue;
      if (saved === JSON.stringify([v.lang, v.name, v.voiceURI])) return v;
      const rank = (novelty.test(v.name) ? 0 : 16)
        + (locale === target || (base === 'zh' && locale.endsWith('-tw')) ? 8 : 0)
        + (v.localService ? 4 : 0) + (preferred[base]?.test(v.name) ? 2 : 0) + (v.default ? 1 : 0);
      if (rank > score) { best = v; score = rank; }
    }
    return best;
  }

  window.createAnnouncementAudio = function ({onChange = () => {}, onError = () => {}} = {}) {
    let synth, Utterance;
    try { synth = window.speechSynthesis; Utterance = window.SpeechSynthesisUtterance; } catch {}
    const supported = typeof synth?.speak === 'function' && typeof synth.cancel === 'function' && typeof Utterance === 'function';
    let lines = [], state = 'idle', index = 0, one = false, rate = 1;
    let active = null, timer, generation = 0, disposed = false;
    let offset = 0, between = false;
    const getState = () => ({state, index, one});
    function change(next) {
      state = next;
      onChange(getState());
    }
    function voices() {
      try { return synth.getVoices() || []; } catch { return []; }
    }
    // Trigger lazy voice discovery now. Re-read at each utterance, even on
    // devices where voiceschanged is absent or comes after the first tap.
    if (supported) voices();

    function cancel() {
      generation++;
      clearTimeout(timer);
      if (active) {
        // Some engines dispatch an end/error synchronously inside cancel().
        active = null;
        try { synth.cancel(); } catch {}
      }
    }
    function fail(reason) {
      const lang = lines[index]?.lang;
      cancel();
      offset = 0;
      between = false;
      const id = generation;
      change('idle');
      if (id === generation) onError(reason, lang);
    }
    function report(code) {
      if (['voice-unavailable', 'language-unavailable'].includes(code)) fail('no-voice');
      else if (['not-allowed', 'NotAllowedError', 'SecurityError'].includes(code)) fail('blocked');
      else fail('failed');
    }

    function speak() {
      if (!supported) return fail('unsupported');
      const line = lines[index], {lang} = line;
      const available = voices(), voice = choose(available, lang);
      // An empty list can still mean the OS exposes a default voice by lang.
      if (!voice && available.length) return fail('no-voice');
      const id = generation, start = offset, text = line.spoken.slice(start);
      if (!text) return fail('failed');
      let u;
      try {
        u = new Utterance(text);
        u.lang = voice ? voice.lang.replace(/_/g, '-') : lang;
        if (voice) u.voice = voice;
        u.rate = rate;
      } catch (e) { return report(e.name); }
      active = u;
      u.onboundary = event => {
        // Preserve the last word, not a guessed character from elapsed time.
        const pos = event.charIndex;
        if (active === u && Number.isInteger(pos) && pos > 0 && pos < text.length &&
            !/[\uDC00-\uDFFF]/.test(text[pos]) && text.slice(pos).trim()) offset = start + pos;
      };
      u.onerror = event => { if (active === u) report(event.error); };
      u.onend = () => {
        if (active !== u) return;
        clearTimeout(timer);
        active = null;
        offset = 0;
        if (one || index + 1 === lines.length) return change('ended');
        between = true;
        timer = setTimeout(() => {
          if (generation !== id || !between || state !== 'playing') return;
          between = false;
          index++;
          speak();
        }, 240);
      };
      change('playing');
      if (active !== u) return;
      // Some mobile engines return neither end nor error when audio is denied.
      timer = setTimeout(() => {
        if (active === u) fail('failed');
      }, 10000 + Math.ceil(text.length * 650 / rate));
      try {
        // First speak must run in the user's click handler on iOS.
        if (synth.paused) synth.resume();
        synth.speak(u);
      } catch (e) { if (active === u) report(e.name); }
    }

    function play(i = 0, single = false) {
      if (disposed || !Number.isInteger(i) || i < 0 || i >= lines.length) return;
      cancel();
      index = i;
      one = !!single;
      offset = 0;
      between = false;
      speak();
    }
    function pause() {
      if (disposed || state !== 'playing') return;
      // Native pause is a no-op or cancels outright on some mobile engines.
      // Re-enter speech on the resume tap, at the last known word or sentence.
      cancel();
      change('paused');
    }
    function resume() {
      if (disposed || state !== 'paused') return;
      if (between) { between = false; index++; }
      speak();
    }
    function stop() {
      if (disposed) return;
      cancel();
      index = offset = 0;
      between = one = false;
      change('idle');
    }
    function load(next) {
      if (disposed) return;
      lines = Array.isArray(next) ? next.map(({lang, text, reading}) => ({
        lang, spoken: (lang === 'ja-JP' && reading?.trim()) || (text || '').trim()
      })) : [];
      stop();
    }
    function setRate(value) {
      if (disposed || !Number.isFinite(Number(value))) return rate;
      const next = Math.min(2, Math.max(0.5, Number(value)));
      if (rate !== next) {
        rate = next;
        if (state === 'playing' && !between) play(index, one);
        else if (state === 'paused') offset = 0;
      }
      return rate;
    }
    function destroy() {
      if (disposed) return;
      disposed = true;
      cancel();
      lines = [];
      state = 'idle';
      index = 0;
      one = false;
      window.removeEventListener?.('pagehide', stop);
    }
    window.addEventListener?.('pagehide', stop);
    return {supported, getState, load, play, pause, resume, stop, setRate, destroy};
  };
})();
