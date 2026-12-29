'use strict';
const assert = require('node:assert/strict');
require('../track/rules.js');
const {levels,start,extend,plan,sample,hint} = globalThis.TrackRules;
assert.equal(levels.length,16);

// Drive the same one-step hints as the UI. Sum costs independently from the map.
function solve(l,path=[start(l)]) {
  for (let i=0; i<=l.rails+1; i++) {
    const next = hint(l,path);
    if (!next) return path;
    const snapshot = JSON.stringify(path);
    const result = extend(l,path,next);
    assert.equal(JSON.stringify(path),snapshot);
    assert.equal(result.error,'',l.name[0]);
    assert.notDeepEqual(result.path,path);
    path = result.path;
  }
  assert.fail('Hint loop in '+l.name[0]);
}
for (const [n,l] of levels.entries()) {
  const {rows} = l;
  assert.equal(l.name.length,3);
  assert.ok(l.name.every(Boolean));
  assert.equal(l.theme,['spring','coast','autumn','dusk'][n>>2]);
  assert.ok(rows.length<=8 && rows[0].length<=10 && rows.every(r=>r.length===rows[0].length));
  assert.match(rows.join(''),/^[.#H~SF123]+$/);
  for (const c of ['S','F']) assert.equal(rows.join('').split(c).length,2);
  const path = solve(l);
  assert.equal(new Set(path.map(String)).size,path.length);
  const summary = plan(l,path);
  assert.ok(summary.valid && summary.finished);
  assert.equal(summary.rails,path.length-1);
  assert.ok(summary.rails<=l.rails);
  const passengers = rows.join('').split('').reduce((s,t)=>s+(+t||0),0);
  assert.equal(summary.passengers,passengers);
  assert.equal(summary.total,passengers);
  assert.ok(passengers>=l.goal && l.goal>0);

  let ticks = 0, bridges = 0, turns = 0, loaded = 0, heading;
  const picked = [];
  for (let i=1;i<path.length;i++) {
    const [x,z] = path[i], t=rows[z][x], [a,b]=path[i-1];
    assert.equal(Math.abs(a-x)+Math.abs(b-z),1);
    assert.match(t,/^[.~123F]$/);
    assert.equal(t==='F',i===path.length-1);
    const direction = x-a+10*(z-b);
    if (i>1 && heading!==direction) { ticks+=30; turns++; }
    heading = direction;
    if (t==='~') { bridges++; ticks+=40; }
    ticks += 60;
    if (+t) {
      const wait = sample(l,path,ticks/100);
      assert.equal(wait.progress,i);
      assert.equal(wait.stopped,true);
      assert.deepEqual(wait.picked,picked);
      assert.equal(wait.passengers,loaded);
      ticks+=85+15*(+t);
      picked.push(i);
      loaded+=+t;
      assert.deepEqual(sample(l,path,ticks/100).picked,picked);
    }
  }
  assert.equal(summary.turns,turns);
  assert.equal(summary.bridges,bridges);
  assert.ok(bridges<=l.bridges);
  assert.equal(summary.duration,ticks/100);
  assert.ok(summary.duration<=l.par && l.par<=l.limit);
  let last = -1;
  for(let tick=0;tick<ticks;tick+=7){
    const frame = sample(l,path,tick/100);
    assert.equal(frame.phase,'run');
    assert.ok(frame.progress>=last && frame.progress<path.length-1);
    last = frame.progress;
  }
  const end = sample(l,path,summary.duration);
  assert.equal(end.phase,'won');
  assert.equal(end.stars,3);
  assert.equal(end.passengers,passengers);
  assert.deepEqual(end.picked,picked);
  assert.equal(end.progress,path.length-1);
  assert.equal(end.stopped,true);
  assert.deepEqual(sample(l,path,l.limit+5),end);
  assert.equal(sample({...l,limit:summary.duration},path,l.limit+5).phase,'won');
  assert.equal(sample({...l,limit:summary.duration-0.01},path,l.limit+5).reason,'timeout');
  assert.deepEqual(extend(l,path,path[2]).path,path.slice(0,3));
}

const first = levels[0], origin = [start(first)], line = solve(first);
assert.equal(plan(first,line).duration,4.15);
assert.equal(sample(first,origin,0).reason,'incomplete');
assert.equal(extend(first,line,[5,1]).error,'finished');
assert.equal(extend(first,origin,[1,1]).error,'adjacent');
assert.equal(extend(first,origin,[-1,2]).error,'bounds');
assert.equal(extend(first,origin,[0,3]).error,'blocked');
assert.equal(extend(first,origin,[0.5,2]).error,'bounds');
assert.equal(extend({...first,rails:0},origin,[1,2]).error,'rails');
assert.equal(extend(first,[],[0,2]).error,'invalid');
assert.equal(extend(first,[[0,2],[0,1]],[1,0]).error,'adjacent');
assert.equal(plan(first,[[0,2],[1,2],[0,2]]).error,'invalid');
assert.equal(sample(first,[[0,2],[5,2]],10).reason,'invalid');
assert.deepEqual(solve(first,[[0,2],[0,1],[1,1]]),line);
const detour = [[0,2],[0,1],[1,1],[2,1],[2,2],[3,2],[4,2],[5,2]];
assert.equal(sample(first,detour,8).stars,2);
const bypass = [[0,2],[1,2],[2,2],[2,3],[3,3],[4,3],[4,2],[5,2]];
assert.equal(sample(first,bypass,8).reason,'passengers');
const second = levels[1], partial = [[0,3],[0,2],[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1]];
assert.equal(sample(second,partial,second.limit).stars,1);
const bridge = levels[2], path = solve(bridge);
assert.equal(plan({...bridge,bridges:0},path).error,'bridges');
console.log('Track Rules OK. 16 maps, 48 stars, boarding, scoring, hints, track budgets and invalid moves.');
