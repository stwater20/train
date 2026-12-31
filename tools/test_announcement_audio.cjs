// node tools/test_announcement_audio.cjs — no real voices, browser, network or delays.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../js/announcement-audio.js'), 'utf8');
const voice = (lang, name, localService = true) => ({lang, name, voiceURI:'test:'+name, localService});
const tw = voice('zh_TW', 'Mei-Jia'), jp = voice('ja-JP','Kyoko'), us = voice('en-US','Samantha');
const lines = [
  {lang:'ja-JP', text:'次は、品川です。', reading:'つぎは、しながわです。'},
  {lang:'zh-TW', text:'下一站，品川。', reading:''},
  {lang:'en-US', text:'Next stop, Shinagawa.', reading:''},
];
function mock({supported = true, voices = [us, jp, tw], chosen = {}, privateMode = false} = {}) {
  const changes = [], errors = [], spoken = [], timers = new Map(), events = {};
  let serial = 0, active, cancelled = 0;
  const synth = {
    voices, getVoices() { return this.voices; },
    speak(u) { assert(!active, 'overlapping speech'); active = u; spoken.push(u); },
    cancel() {
      cancelled++;
      const previous = active;
      active = null;
      // WebKit-like synchronous interruption, followed by a late event in tests.
      previous?.onerror({error:'interrupted'});
    },
    resume() { this.paused = false; }
  };
  const win = {
    get localStorage() { if (privateMode) throw Error('storage denied'); return {getItem:key => key === 'cabVoices' ? JSON.stringify(chosen) : null}; },
    speechSynthesis: supported ? synth : undefined,
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    addEventListener(name, cb) { events[name] = cb; },
    removeEventListener(name, cb) { if (events[name] === cb) delete events[name]; }
  };
  const timer = (fn, ms) => { timers.set(++serial, {fn, ms}); return serial; };
  vm.runInNewContext(source, {window:win, setTimeout:timer, clearTimeout:id => timers.delete(id)});
  const audio = win.createAnnouncementAudio({onChange:s => changes.push({...s}), onError:(reason, lang) => errors.push([reason, lang])});
  const pending = () => {
    assert.equal(timers.size, 1);
    const [id, task] = timers.entries().next().value;
    return () => { timers.delete(id); task.fn(); };
  };
  audio.load(lines);
  return {audio, synth, errors, changes, spoken, events, timers, pending,
    current:() => active, count:() => cancelled, tick:() => pending()(),
    end() { const u = active; active = null; u.onend(); },
    state(state, index, one = false) { assert.deepEqual(changes.at(-1), {state,index,one}); }
  };
}

{
  const m = mock({voices:[voice('en-US','Eddy'), voice('zh-HK','HK'), voice('en-GB','UK'), voice('ja-JP','network',false), us,tw,jp]});
  const a = m.audio;
  m.state('idle',0);
  m.synth.paused = true;
  a.play();
  assert.equal(m.synth.paused,false);
  assert.equal(m.spoken.length,1,'first utterance in same call stack');
  for (let i = 0; i < lines.length; i++) {
    m.state('playing',i);
    assert.equal(m.current().text,lines[i].reading || lines[i].text);
    assert.equal(m.current().voice,[jp,tw,us][i]);
    assert.equal(m.current().lang,lines[i].lang);
    m.end();
    if(i<2) m.tick();
  }
  m.state('ended',2);
  assert.equal(m.timers.size,0);
  a.play(1,true);
  m.end();
  m.state('ended',1,true);
  assert.equal(m.timers.size,0);
  assert.equal(m.count(),0);
  assert.deepEqual(m.errors,[]);
}
{
  const m = mock(), a = m.audio;
  a.play(2,true);
  const first=m.current();
  first.onboundary({charIndex:5});
  a.pause();
  m.state('paused',2,true);
  assert(!m.current());
  a.resume();
  assert.equal(m.current().text,'stop, Shinagawa.');
  first.onend();
  first.onerror({error:'not-allowed'});
  m.state('playing',2,true);
  const second=m.current();
  a.setRate(0.75);
  assert.equal(m.current().rate,0.75);
  assert.equal(m.current().text,lines[2].text);
  second.onend();
  a.play(0);
  m.end();
  const delayed = m.pending();
  a.pause();
  delayed();
  assert(!m.current());
  a.resume();
  m.state('playing',1);
  m.end();
  const delayed2 = m.pending();
  a.load([lines[2]]);
  a.play();
  delayed2();
  assert.equal(m.current().text,lines[2].text);
  const latest=m.current();
  m.events.pagehide();
  latest.onend();
  m.state('idle',0);
  a.load([]);
  a.play();
  a.play(-1);
  assert(!m.current());
  a.load(lines);
  a.play();
  const stale=m.current();
  a.destroy();
  a.destroy();
  stale.onend();
  stale.onerror({error:'canceled'});
  a.play();
  assert.equal(m.timers.size,0);
  assert(!m.current());
  assert(!m.events.pagehide);
  assert.deepEqual(m.errors,[]);
}
{
  const m = mock({voices:[], privateMode:true});
  m.audio.play();
  assert.equal(m.current().lang,'ja-JP');
  assert(!m.current().voice);
  m.synth.voices=[tw];
  m.end();
  m.tick();
  assert.equal(m.current().voice,tw);
  m.end();
  m.tick();
  m.state('idle',2);
  assert.deepEqual(m.errors,[['no-voice','en-US']]);
  m.synth.voices.push(voice('en-GB','British'));
  m.audio.play(2);
  assert.equal(m.current().lang,'en-GB');
  m.tick();
  assert.deepEqual(m.errors.at(-1),['failed','en-US']);
  assert(!m.current());
}
{
  const m = mock({supported:false});
  assert.equal(m.audio.supported,false);
  m.audio.play(0);
  assert.deepEqual(m.errors,[['unsupported','ja-JP']]);
  m.state('idle',0);
}
{
  const other = voice('ja-JP','Other');
  const m = mock({voices:[jp,other], chosen:{ja:JSON.stringify([other.lang,other.name,other.voiceURI])}});
  m.audio.play();
  assert.equal(m.current().voice,other);
  m.current().onerror({error:'language-unavailable'});
  m.state('idle',0);
  m.synth.speak = () => { const e = Error(); e.name='NotAllowedError'; throw e; };
  m.audio.play(0,true);
  m.state('idle',0,true);
  assert.deepEqual(m.errors,[['no-voice','ja-JP'],['blocked','ja-JP']]);
  assert.equal(m.timers.size,0);
}
console.log('Announcement playback: multilingual voices, sequencing, stale events, pause, rate, cleanup and failure recovery OK');
