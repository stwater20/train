// Offline. Exercise the production world model against the full live map.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNetwork} from '../live/play/network.mjs';
import {World} from '../live/play/world.mjs';

const net = JSON.parse(readFileSync(new URL('../live/net.json', import.meta.url)));
const graph = createNetwork(net);
let now = 1800000000000;
Date.now = () => now;
let world = new World(graph);
function join() {
  const messages = [];
  const receive = m => messages.push(m);
  const id = world.join(receive);
  assert.equal(messages[0].type, 'hello');
  assert.equal(messages[0].id, id);
  return {
    id, messages, receive,
    send: m => world.send(id, m),
    last: () => messages.at(-1),
    train: () => messages.at(-1).trains[0],
    reject(m) { this.send(m); assert.equal(this.last().type, 'error'); }
  };
}
function tick(dt = 500) {
  now += dt;
  world.tick();
}
const a = join(), b = join(), c = join();
assert.equal(a.last().online, 3);
assert.deepEqual(a.last().trains, []);
assert.equal(world.moving, false);
const drive = {type: 'drive', sys: 'tra', from: '7000', to: '6220'};
for (const bad of [null, 'drive', {type: 'other'}, {type: 'power', level: 2},
  {...drive, from: 'toString'}, {...drive, sys: '__proto__'}, {...drive, from: drive.to},
  {...drive, from: 7000}, {...drive, from: '1001'}, {...drive, sys: 'trtc', from: 'BL01', to: 'R20'},
  {type: 'board'}, {type: 'react', icon: 'heart'}]) a.reject(bad);

a.send({...drive, pos: 100000, speed: 999, driver: b.id, riders: [b.id]});
const train = a.train();
assert.equal(train.driver, a.id);
assert.equal(train.speed, 0);
assert.equal(train.pace, 1);
assert.equal(train.pos, 0);
assert.deepEqual(train.riders, []);
assert.equal(world.moving, true);
assert.deepEqual(a.last(), b.last());
a.reject(drive);
b.send({type: 'board', id: train.id});
assert.equal(a.train().riders[0].id, b.id);
b.reject(drive);
b.reject({type: 'power', level: 0, driver: a.id});
b.reject({type:'pace',pace:12});
a.reject({type:'pace',pace:0});
a.reject({type: 'power', level: 4});
b.reject({type: 'react', icon: '<script>'});
b.send({type: 'react', icon: 'wave'});
assert.equal(a.last().type, 'react');
assert.deepEqual(a.last(), b.last());
assert.equal(c.last().type, 'state');
b.reject({type: 'react', icon: 'wave'});

tick();
assert.ok(Math.abs(a.train().pos-.95*.5*.5/2)<.0001);
assert.ok(Math.abs(a.train().speed-.95*.5*3.6)<.0001);
a.send({type:'pace',pace:3});
assert.equal(b.train().pace,3);
a.send({type:'pace',pace:12});
assert.deepEqual(a.last(), b.last());
a.send({type: 'power', level: 0});
tick(1500);
assert.equal(b.train().speed, 0);
assert.equal(world.moving, false);
const stopped = a.train().pos;
// A dormant Worker rebuilds the world solely from live socket attachments.
const resumed = new World(graph);
for (const p of [a, b, c]) resumed.restore(structuredClone(world.players.get(p.id)), p.receive);
world = resumed;
tick(30000);
assert.equal(a.train().pos, stopped);
assert.equal(a.train().riders[0].id, b.id);
a.send({type: 'power', level: 3});
tick(5000);
assert.equal(b.train().speed, 130);
c.send({...drive, sys: 'thsr', from: '0990', to: '1070'});
assert.equal(a.last().trains.length, 2);
world.leave(a.id);
assert.equal(b.last().online, 2);
assert.equal(b.last().trains.length, 1);
assert.equal(b.train().driver, c.id);
const second = b.train().id;
b.send({type: 'board', id: second});
assert.equal(c.train().riders.length, 1);
b.send({type: 'leave'});
assert.equal(c.train().riders.length, 0);
b.send({type: 'board', id: second});
c.send({type: 'leave'});
assert.deepEqual(b.last().trains, []);
b.reject({type: 'board', id: second});
assert.equal(world.moving, false);

// Complete real routes on each network, including the entire high-speed line.
for (const [sys, from, to, cap] of [
  ['tra', '7360', '7336', 130], ['thsr', '0990', '1070', 300], ['trtc', 'BL01', 'BL23', 80]
]) {
  b.send({type: 'drive', sys, from, to});
  b.send({type: 'pace',pace:12});
  b.send({type: 'power', level: 3});
  const route = graph.route(sys, from, to);
  let pos = 0;
  for (let i = 0; i < 2000 && world.moving; i++) {
    tick();
    const train = c.train();
    assert.ok(train.pos >= pos && train.pos <= route.length);
    assert.ok(train.speed >= 0 && train.speed <= cap + 1e-6);
    assert.deepEqual(b.last(), c.last());
    pos = train.pos;
  }
  assert.equal(c.train().arrived, true);
  assert.equal(c.train().speed, 0);
  assert.equal(pos, route.length);
  c.reject({type: 'board', id: b.train().id});
  b.send({type: 'leave'});
}
world.leave(b.id);
assert.equal(c.last().online, 1);
assert.deepEqual(c.last().trains, []);
console.log('Rail world OK: shared map, authority, co-riding, reactions, recovery, all three rail systems.');
