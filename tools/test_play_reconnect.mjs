// node --test tools/test_play_reconnect.mjs
// Dropped connections, handing over a train, removing a passenger and the return trip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World, allowMessage } from '../live/play/world.mjs';

const routes = {route:(sys, from, to) => ({length:from < to ? 7000 : 7100})};
function setup(t) {
  let now = 1800000000000;
  t.mock.method(Date, 'now', () => now);
  const world = new World(routes);
  const join = key => {
    const msgs = [];
    const id = world.join(m => msgs.push(structuredClone(m)), key);
    const last = type => msgs.findLast(m => m.type === type);
    return {id, msgs, last, hello:last('hello'), send:m => world.send(id, m), me:() => world.players.get(id),
      train:() => last('state').trains[0], error:() => last('error')?.message};
  };
  const wait = ms => {
    for (let end = now + ms; now < end;) { now = Math.min(end, now + 500); world.tick(); }
  };
  const owner = join(), a = join(), b = join();
  owner.send({type:'drive', sys:'tra', from:'a', to:'b', mission:'bento'});
  const id = owner.train().id;
  for (const p of [a, b]) p.send({type:'board', id});
  return {world, join, wait, owner, a, b, id};
}

test('messages queued during a dead spot get through, a sustained flood does not', () => {
  const client = {};
  let now = 1000;
  for (let i = 0; i < 300; i++) assert.ok(allowMessage(client, now += 100));
  now += 6000;
  for (let i = 0; i < 60; i++) assert.ok(allowMessage(client, now), 'six seconds of walking at once');
  let sent = 0;
  while (allowMessage(client, now += 10) && sent < 1000) sent++;
  assert.ok(sent < 60, 'a flood was accepted for ' + sent + ' messages');
});

test('a player returns to the same seat, score and hands within 30 seconds', t => {
  const {world, join, wait, owner, a, id} = setup(t);
  wait(10000);
  owner.send({type:'shift', action:'take', itemId:'bento0'});
  owner.send({type:'interact', action:'disco'});
  const before = {...owner.me().pose};
  assert.equal(before.carry, 'bento');
  world.drop(owner.id);
  assert.equal(a.last('state').online, 2);
  assert.equal(a.train().away, true);
  assert.equal(a.train().driver, owner.id);
  assert.ok(a.train().shift.items.every(o => !o.held), 'nobody else could deliver a held box');
  const pos = a.train().pos;
  wait(29000);
  assert.ok(a.train().pos > pos, 'the train stopped without its owner');
  const again = join(owner.hello.key);
  assert.equal(again.id, owner.id);
  assert.equal(again.hello.resumed, true);
  assert.equal(again.train().id, id);
  assert.equal(again.train().driver, owner.id);
  assert.equal(again.train().away, undefined);
  assert.equal(again.last('cabin').props.disco, true);
  assert.deepEqual([again.me().pose.x, again.me().pose.z], [before.x, before.z]);
  wait(60000);
  assert.equal(a.train().driver, owner.id);
  assert.equal(a.last('state').online, 3);
});

test('an absent owner hands the running train to its crew with everything on it', t => {
  const {world, join, wait, owner, a, b, id} = setup(t);
  b.send({type:'place', mode:'cab'});
  assert.equal(a.train().pilot, b.id);
  wait(20000);
  const {score, round} = a.train().shift;
  world.drop(owner.id);
  wait(30500);
  // The passenger in the driving seat comes first, ahead of an earlier boarder.
  assert.equal(a.train().id, id);
  assert.equal(a.train().driver, b.id);
  assert.deepEqual(a.train().riders.map(p => p.id), [a.id]);
  assert.deepEqual([a.train().shift.score, a.train().shift.round], [score, round]);
  assert.equal(world.players.has(owner.id), false);
  const late = join(owner.hello.key);
  assert.equal(late.hello.resumed, undefined);
  assert.notEqual(late.id, owner.id);
  b.send({type:'power', level:3});
  assert.equal(a.train().level, 3);
  world.drop(b.id);
  wait(30500);
  assert.equal(a.train().driver, a.id);
  a.send({type:'leave'});
  assert.deepEqual(a.last('state').trains, []);
});

test('a train ends after everyone has gone, and a dropped driver does not block the cab', t => {
  const {world, wait, owner, a, b} = setup(t);
  const watcher = b;
  b.send({type:'leave'});
  owner.send({type:'place', mode:'cab'});
  a.send({type:'place', mode:'cab'});
  assert.match(a.error(), /駕駛座有人/);
  world.drop(owner.id);
  a.send({type:'place', mode:'cab'});
  assert.equal(watcher.train().pilot, a.id);
  assert.ok(world.holding > 29000);
  world.drop(a.id);
  assert.equal(watcher.last('state').trains.length, 1);
  wait(31000);
  assert.deepEqual(watcher.last('state').trains, []);
  assert.equal(world.holding, undefined);
  assert.equal(world.moving, false);
  assert.equal(world.players.size, 1);
});

test('a dead connection found after two minutes is not held again, and choosing to leave ends the trip', t => {
  const {world, owner, a, b} = setup(t);
  world.drop(owner.id, Date.now() - 120000);
  assert.equal(a.train().driver, a.id);
  world.drop(b.id);
  a.send({type:'leave'});
  assert.deepEqual(a.last('state').trains, []);
  assert.equal(world.players.has(b.id), false, 'a seat was held on a train that has ended');
  assert.equal(world.holding, undefined);
});

test('only the owner can remove a passenger, who cannot come back to the same train', t => {
  const {owner, a, b, id, wait} = setup(t);
  a.send({type:'kick', id:b.id});
  assert.match(a.error(), /車主/);
  owner.send({type:'kick', id:owner.id});
  owner.send({type:'kick', id:'constructor'});
  assert.match(owner.error(), /已經下車/);
  a.send({type:'shift', action:'take', itemId:'bento0'});
  owner.send({type:'kick', id:a.id});
  assert.ok(a.last('kicked'));
  assert.deepEqual(owner.train().riders.map(p => p.id), [b.id]);
  assert.ok(owner.train().shift.items.every(o => !o.held));
  a.send({type:'board', id});
  assert.match(a.error(), /請你下車/);
  // A new passenger cannot pull the brake the moment they step aboard.
  wait(9000);
  b.send({type:'shift', action:'brake'});
  assert.match(b.error(), /秒才能拉急煞/);
  wait(7000);
  b.send({type:'shift', action:'brake'});
  assert.equal(owner.train().speed, 0);
  assert.equal(owner.train().shift.brakes, 1);
});

test('the owner drives the same crew back after arriving', t => {
  const {world, wait, owner, a, b, id} = setup(t);
  a.send({type:'place', mode:'sit', seat:'8B'});
  owner.send({type:'return'});
  assert.match(owner.error(), /抵達終點/);
  owner.send({type:'interact', action:'disco'});
  for (let i = 0; i < 60 && !owner.train().arrived; i++) wait(5000);
  assert.equal(owner.train().shift.finished, true);
  b.send({type:'return'});
  assert.match(b.error(), /車主/);
  owner.send({type:'return'});
  const back = b.train();
  assert.notEqual(back.id, id);
  assert.deepEqual([back.from, back.to, back.pos, back.arrived, back.pace], ['b', 'a', 0, false, 3]);
  assert.deepEqual(back.riders.map(p => p.id), [a.id, b.id]);
  assert.deepEqual([back.shift.round, back.shift.score, back.shift.finished], [2, 0, false]);
  assert.equal(b.last('cabin').id, back.id);
  wait(5000);
  assert.ok(b.train().pos > 0);
  b.send({type:'leave'});
  assert.equal(owner.train().riders.length, 1);
});

test('restored passengers without an owner go back to the platform', t => {
  const {a, world} = setup(t);
  const again = new World(routes), msgs = [];
  again.restore(structuredClone({...world.players.get(a.id)}), m => msgs.push(m));
  again.settle();
  again.tick();
  assert.equal(again.cars.size, 0);
  assert.deepEqual(msgs.at(-1).trains, []);
  again.send(a.id, {type:'drive', sys:'tra', from:'a', to:'b', mission:'bento'});
  assert.equal(msgs.at(-1).trains.length, 1);
});
