// node --test tools/test_play_network.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { project, trackLines } from '../live/play/map.mjs';
import { createNetwork } from '../live/play/network.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const net = read('../live/net.json');
const graph = createNetwork(net);
const passenger = read('./live_stations.json').tra;

test('station menu matches /live and every station connects within its railway or MRT line', () => {
  for (const sys of ['tra', 'thsr', 'trtc']) {
    const menu = graph.stations(sys);
    const ids = Object.keys(net.st[sys]).filter(id => sys !== 'tra' || passenger[id]?.n).sort();
    assert.deepEqual(menu.map(s => s.id), ids);
    for (const { id, name, lon, lat } of menu) {
      const [label, , vertex] = net.st[sys][id];
      assert.equal(name, label);
      assert.deepEqual([lon, lat], net.sys[sys].V[vertex]);
      const origin = sys === 'trtc' ? id.match(/^[A-Z]+/)[0] + '01' : ids[0];
      if (origin === id) continue;
      const r = graph.route(sys, origin, id);
      assert.ok(r, sys + ' ' + origin + ' → ' + id);
      assert.deepEqual(r.at(r.length), [lon, lat]);
      assert.deepEqual(r.stops.at(-1), { id, name, pos: r.length });
    }
  }
});

test('only real edges, exact coordinates, strictly ordered stops and clamped interpolation', () => {
  for (const [sys, from, to] of [
    ['tra', '0900', '1020'], ['tra', '1000', '7000'], ['tra', '4400', '6000'],
    ['tra', '3430', '3436'], ['tra', '7362', '7336'], ['tra', '1210', '1208'],
    ['thsr', '0990', '1070'], ['trtc', 'BL01', 'BL23'], ['trtc', 'BR01', 'BR24'],
    ['trtc', 'O21', 'O54'], ['trtc', 'G03A', 'G19'], ['trtc', 'R22A', 'R28'],
  ]) {
    const { V, E } = net.sys[sys];
    const edges = new Set();
    for (let i = 0; i < E.length; i += 2) {
      const a = V[E[i]], b = V[E[i + 1]];
      edges.add(a + '|' + b);
      edges.add(b + '|' + a);
    }
    const { points, stops, at, length } = graph.route(sys, from, to);
    assert.deepEqual(stops[0], { id: from, name: net.st[sys][from][0], pos: 0 });
    assert.deepEqual(stops.at(-1), { id: to, name: net.st[sys][to][0], pos: length });
    assert.deepEqual(at(-1), points[0]);
    assert.deepEqual(at(length + 1), points.at(-1));
    let last = -1;
    for (const { id, pos } of stops) {
      assert.ok(pos > last);
      assert.deepEqual(at(pos), V[net.st[sys][id][2]]);
      if (sys === 'tra') assert.ok(passenger[id].n);
      last = pos;
    }
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      assert.ok(edges.has(a + '|' + b));
      const metres = 111200 * Math.hypot((a[0] - b[0]) * Math.cos(23.75 * Math.PI / 180), a[1] - b[1]);
      const mid = at(total + metres / 2);
      for (let j = 0; j < 2; j++) assert.ok(Math.abs(mid[j] - (a[j] + b[j]) / 2) < 1e-9);
      total += metres;
    }
    assert.ok(Math.abs(length - total) < 1e-5);
    const back = graph.route(sys, to, from);
    assert.ok(Math.abs(length - back.length) < 1e-5);
  }
});

test('all HSR stops, Pingxi branch stops, no virtual duplicate at Taipei', () => {
  const ids = (...args) => graph.route(...args).stops.map(s => s.id);
  assert.deepEqual(ids('thsr', '0990', '1070'), Object.keys(net.st.thsr).sort());
  assert.deepEqual(ids('tra', '7360', '7336'),
    ['7360', '7350', '7330', '7331', '7332', '7333', '7334', '7335', '7336']);
  assert.deepEqual(ids('tra', '0990', '1010'), ['0990', '1000', '1010']);
});

test('rejects identical, disconnected, malformed, prototype and non-passenger station IDs', () => {
  for (const bad of [null, undefined, 1000, {}, ['1000'], '', 'constructor', '__proto__', 'toString']) {
    assert.deepEqual(graph.stations(bad), []);
    assert.equal(graph.route(bad, '1000', '1020'), null);
    assert.equal(graph.route('tra', bad, '1020'), null);
    assert.equal(graph.route('tra', '1020', bad), null);
  }
  assert.equal(graph.route('tra', '1000', '1000'), null);
  assert.equal(graph.route('tra', '1001', '1020'), null);
  assert.equal(graph.route('trtc', 'BL12', 'R10'), null);
  assert.equal(graph.route('trtc', 'BR01', 'BL01'), null);
  assert.equal(graph.route('thsr', '0990', '7000'), null);
});

test('weighted distance beats fewer edges and no invented link spans an invalid gap', () => {
  const V = [[121, 24], [121, 25], [121.01, 24], [121.02, 24], [121.03, 24], [121.03, 24]];
  const E = [0, 1, 1, 4, 0, 2, 2, 3, 3, 4, 4, 5, 0, 99];
  const tra = { a: ['start', '', 0], b: ['end', '', 4], c: ['zero', '', 5], d: ['missing', '', -1] };
  const g = createNetwork({ sys: { tra: { V, E } }, st: { tra } });
  assert.deepEqual(g.route('tra', 'a', 'b').points, [V[0], V[2], V[3], V[4]]);
  assert.equal(g.route('tra', 'b', 'c'), null);
  assert.equal(g.route('tra', 'a', 'd'), null);
});

// Retain parallel edges and branch lines, not just the tracks a few shortest
// routes happen to traverse. Check the coordinates passed to canvas itself.
test('player map draws exactly the original /live track segments', () => {
  class Trace {
    segments = [];
    moveTo(x,y) { this.from=[x,y]; }
    lineTo(x,y) { this.segments.push([this.from,[x,y]]); }
  }
  const layers=trackLines(net,Trace);
  for (const [key,{V,E}] of Object.entries(net.sys)) {
    const actual=layers.filter(l=>l.sys===key).flatMap(l=>l.path.segments);
    const expected=[];
    for(let i=0;i<E.length;i+=2)expected.push([project(V[E[i]]),project(V[E[i+1]])]);
    assert.deepEqual(actual.sort(),expected.sort(),key);
  }
});
