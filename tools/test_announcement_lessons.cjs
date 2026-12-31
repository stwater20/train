// node tools/test_announcement_lessons.cjs
// Evaluate the game's own route and PA functions without DOM, voice or network.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');

const lessons = JSON.parse(execFileSync('python3', ['-B', '-c',
  'from announcement_lessons import LESSONS; import json; print(json.dumps(LESSONS))'
], {cwd:__dirname, encoding:'utf8'}));
const js = name => fs.readFileSync(require.resolve('../js/'+name+'.js'), 'utf8');
const data = js('data');
function part(src, start, end) {
  const a = src.indexOf(start), b = src.indexOf(end, a);
  assert(a >= 0 && b > a, 'Missing PA fixture boundary: '+ start);
  return src.slice(a, b);
}
const lines = vm.runInNewContext([
  js('thsr-track'), js('tokyo-track'),
  part(data,'const CARS =', 'let ROUTE ='),
  part(data,'const TRA_SERVICE=', 'const TRAINS ='),
  data.match(/const platformRight=.+/)[0],
  part(js('extras'), 'const nm =', '/* 每個畫格'),
  part(js('jp-pa'), 'const kana =', 'const log='),
  `let ROUTE, STATIONS, THSR;
   const S = {next:1}, ENV = {key:'dawn'}, TRAIN = {key:'emu800'};
   Object.values(ROUTES).map(r => {
     ROUTE = r; STATIONS = r.stations; THSR = r.key === 'thsr';
     const jp = !!(r.japan || r.jpSign);
     window.jpPA = jp ? {message} : null;
     const events = {departure:[], next:[], arrival:[], transfer:[], handover:[], pass:[]};
     const emit = (kind, ...messages) => {
       events[kind].push({
         text:messages.map(m => jp ? m.ja : m.zh).join(''),
         reading:messages.map(m => jp ? m.spoken : '').join('')
       });
     };
     emit('departure', ANN.welcome());
     STATIONS.forEach((st, i) => {
       if (!i) return;
       const last = i === STATIONS.length-1;
       const approach = ANN.approach(st,last);
       if (i > 1 || jp) emit('next', ANN.next(st,last));
       emit('arrival', approach);
       if (jp) {
         const stop = message('stop',st);
         emit(st.overtake ? 'pass' : 'arrival', stop);
         emit('arrival', approach, stop);
       }
       const transfer = ANN.transfer(st);
       if (transfer) {
         emit('transfer', transfer);
         emit('transfer', approach, transfer);
       }
       if (r.continues && last) emit('handover', ANN.handover(st));
     });
     return {key:r.key, lang:jp ? 'ja-JP' : 'zh-TW', events};
   });`
].join('\n'), {L:zh => zh, window:{}});
const triple = values => {
  assert.equal(values.length,3);
  for (const s of values) assert.equal(typeof s === 'string' && s.trim().length > 0,true);
};
assert.equal(lines.length, 13);
assert.deepEqual(new Set(lessons.map(l => l.route)), new Set(lines.map(r => r.key)));
for (const route of lines) {
  const scenes = lessons.filter(l => l.route === route.key);
  assert(scenes.length >= 3,route.key);
  assert.equal(new Set(scenes.map(l => l.kind)).size, scenes.length);
  for (const {kind,title,tip,lines} of scenes) {
    triple(title);
    triple(tip);
    assert(lines.length);
    for (const line of lines) {
      triple(line.translation);
      assert.equal(line.lang,route.lang);
      const jp = line.lang === 'ja-JP';
      assert.equal(line.text,line.translation[jp ? 2 : 0]);
      if (jp) assert.match(line.reading,/^[ぁ-んァ-ヶー、。・]+$/u);
      else assert.equal(line.reading,'');
    }
    const text = lines.map(l=>l.text).join(''), reading = lines.map(l=>l.reading).join('');
    assert(route.events[kind]?.some(m => m.text === text && m.reading === reading),
      route.key+' '+kind+' does not match in-game PA: '+text+' '+reading);
  }
}
console.log(lines.length+' routes, '+lessons.length+' lessons, '+lessons.flatMap(l=>l.lines).length+' sentences match the game.');
