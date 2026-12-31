// node --test tools/test_play_shift.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../live/play/world.mjs';
import { spawnAt, standAt, cabinLayout, carNumber, resolveSeat } from '../live/play/walk.mjs';
import { createShift, advanceShift, actShift, leaveShift, shiftView } from '../live/play/shift.mjs';

function game(sys = 'tra', risk = false, single = false) {
  let now = 1800000000000;
  const train = {id:'train', sys, length:60000, pos:0, speed:75, pace:3, level:2};
  const crew = new Set();
  const join = () => {
    const id = 'p' + crew.size;
    const p = {id, name:id, pose:{...spawnAt(sys, crew.size), mode:'walk'}};
    crew.add(p);
    return p;
  };
  const tick = (ms = 200, bend = 0) => {
    now += ms;
    advanceShift(train, crew, now, bend);
  };
  const send = (p, action, data) => actShift(train, crew, p, {action,...data}, now);
  const doIt = (p, action, data) => {
    assert.equal(send(p, action, data), undefined, action);
    tick();
  };
  createShift(train, now, risk, single);
  return {train, crew, join, tick, send, doIt, state:() => shiftView(train)};
}

for (const sys of ['tra','thsr','trtc']) {
  test(sys + ': finish a practice round, get credit and play again', () => {
    const {join, doIt, send, state, train, tick} = game(sys, sys !== 'tra', true);
    const driver = join();
    const before = state();
    assert.equal(before.orders.length, before.risk ? 5 : 3);
    assert.equal(new Set(before.orders.map(o => o.id)).size, before.orders.length);
    assert.deepEqual(new Set(before.orders.map(o=>carNumber(o.z))),new Set([1,2,3]));
    assert.ok(send(driver, 'restart'));
    for (const order of before.orders) {
      Object.assign(driver.pose, spawnAt(sys, 0));
      doIt(driver, 'take', {itemId:'cart'});
      driver.pose.z = order.z > 0 ? -8 : 8;
      assert.ok(send(driver, 'deliver', {itemId:order.id}));
      Object.assign(driver.pose, standAt(sys, order.id));
      doIt(driver, 'deliver', {itemId:order.id});
      assert.equal(driver.pose.carry, '');
      assert.ok(send(driver, 'deliver', {itemId:order.id}));
    }
    const after = state();
    assert.equal(after.finished, true);
    assert.equal(after.score, before.risk ? 900 : 400);
    assert.equal(after.items.length, 3);
    assert.equal(after.awards[0].name, driver.name);
    assert.equal(before.orders[0].done, false);
    assert.ok(before.items.every(o => !o.held));
    doIt(driver, 'restart');
    assert.equal(state().round, 2);
    assert.equal(state().score, 0);
    assert.ok(!state().finished);
    train.arrived = true;
    tick(500);
    assert.ok(state().finished);
  });

  test(sys + ': new orders keep coming until the terminal', () => {
    for (const risk of [false, true]) {
      const {join, doIt, send, state, train, tick} = game(sys, risk);
      const p = join(), seen = new Set();
      let waves = 0, called = state().called;
      assert.equal(called, risk ? 5 : 3);
      for (let i = 0; i < 400 && !train.arrived; i++) {
        const s = state(), open = s.orders.filter(o => !o.done);
        const boxes = s.items.filter(o => o.kind === 'bento');
        assert.equal(boxes.length, open.length, 'one bento for each open order');
        assert.equal(new Set(s.items.map(o => o.id)).size, s.items.length);
        assert.equal(new Set(boxes.filter(o => o.cart).map(o => o.x + ',' + o.y + ',' + o.z)).size, boxes.length);
        assert.ok(open.length <= 6 && s.orders.length <= 9);
        for (const [k, o] of open.entries()) {
          assert.deepEqual([o.x, o.z], [resolveSeat(sys, o.id).x, resolveSeat(sys, o.id).z]);
          assert.ok(open.every((v, j) => j === k || Math.abs(v.z - o.z) > .9), 'a throw can match two rows');
        }
        if (s.called > called) { waves++; called = s.called; assert.match(s.notice, /新訂單/); }
        if (open.length) {
          Object.assign(p.pose, spawnAt(sys, 0));
          doIt(p, 'take', {itemId:'cart'});
          Object.assign(p.pose, standAt(sys, open[0].id));
          doIt(p, 'deliver', {itemId:open[0].id});
          seen.add(open[0].id);
        }
        // An early finish would leave most of the route without a job.
        assert.equal(state().finished, false);
        train.pos = Math.min(train.length, train.pos + train.length / 150);
        if (train.pos === train.length) { train.arrived = true; train.speed = train.level = 0; }
        tick(1500);
      }
      const end = state();
      assert.ok(waves >= 5, 'only ' + waves + ' waves');
      assert.ok(seen.size > 8 && end.finished && end.delivered === end.called);
      assert.equal(end.score, end.called * (risk ? 160 : 100) + (end.smoke ? 0 : 100));
      assert.ok(send(p, 'restart'));
    }
  });
}

test('short hops get fewer orders and the last seconds are left for delivering', () => {
  const now = 1800000000000;
  const hop = (sys, length) => createShift({id:'hop', sys, length, pos:0, speed:0, pace:3, level:2}, now, false);
  assert.equal(hop('trtc', 366).orders.length, 1);
  assert.equal(hop('trtc', 366).more, false);
  assert.equal(hop('trtc', 366).nextSmoke, 0);
  assert.equal(hop('tra', 2000).orders.length, 2);
  assert.equal(hop('tra', 11900).orders.length, 3);
  const {train, tick, state} = game();
  train.pos = train.length - 1000;
  tick(40000);
  assert.equal(state().called, 3);
  assert.equal(state().more, false);
});

test('passengers cannot hold the train with the emergency brake, its owner always can', () => {
  const {train, join, send, tick, state} = game();
  const owner = join(), guest = join(), other = join();
  owner.train = train;
  assert.equal(send(guest, 'brake'), undefined);
  assert.equal(train.speed, 0);
  // Nobody presses resume: the train restarts by itself.
  for (let i = 0; i < 85; i++) tick(100);
  assert.equal(train.level, 2);
  assert.equal(state().canResume, false);
  train.speed = 75;
  assert.match(send(guest, 'brake'), /秒才能拉急煞/);
  assert.equal(send(other, 'brake'), undefined);
  tick(8100);
  train.speed = 75;
  assert.equal(send(owner, 'brake'), undefined);
  tick(8100);
  train.speed = 75;
  assert.equal(send(owner, 'brake'), undefined);
  tick(30000);
  train.speed = 75;
  assert.equal(send(guest, 'brake'), undefined);
});

test('a pushed trolley carries its whole stack into the rear car',()=>{
  const {join,doIt,tick,state}=game();
  const p=join();
  p.pose.z=3.1;
  p.pose.yaw=Math.PI;
  doIt(p,'push');
  for(let i=0;i<20;i++)tick(100);
  const stack=state().items.filter(item=>item.kind==='cart'||item.kind==='bento');
  assert.equal(stack.length,4);
  assert.ok(stack.every(o=>carNumber(o.z)===3));
});

test('taking a lower bento immediately drops the box above onto the cart', () => {
  const {join, send, state} = game('tra', true);
  const a = join();
  const before = state().items.find(o => o.id === 'bento0');
  assert.equal(send(a, 'take', {itemId:'bento0'}), undefined);
  const after = state().items.find(o => o.id === 'bento3');
  assert.equal(after.y, before.y);
  assert.equal(after.z, before.z);
});

test('exclusive pickup, authoritative position and cooldown, and disconnect drops a recoverable box', () => {
  const {join, crew, send, doIt, tick, state, train} = game();
  const a = join(), b = join();
  assert.ok(send(a, 'take', {itemId:'extinguisher', x:0, z:-1.5}));
  assert.ok(send(a, 'take', {itemId:'constructor'}));
  assert.ok(send(a, '__proto__'));
  assert.ok(send({...a}, 'take'));
  assert.equal(send(a, 'take', {itemId:'bento0'}), undefined);
  assert.ok(send(a, 'drop'));
  assert.ok(send(b, 'take', {itemId:'bento0'}));
  tick();
  assert.ok(send(a, 'throw', {pitch:NaN}));
  assert.equal(state().items.find(o => o.id === 'bento0').held, a.id);
  leaveShift(train, a);
  crew.delete(a);
  tick(1600);
  const box = state().items.find(o => o.id === 'bento0');
  assert.equal(box.y, 0);
  assert.equal(box.held, undefined);
  b.pose.z = box.z;
  doIt(b, 'take', {itemId:'bento0'});
  assert.equal(b.pose.carry, 'bento');
  doIt(b, 'drop');
  assert.ok(!b.pose.carry);
});

test('throwing a delivery across a marked row awards a bonus once even with a slow frame', () => {
  const {join, doIt, tick, state} = game();
  const a = join();
  doIt(a, 'take');
  doIt(a, 'throw');
  assert.equal(state().delivered, 0);
  tick(1100);
  assert.equal(state().score, 130);
  assert.equal(state().delivered, 1);
  assert.equal(state().orders[0].done, true);
  assert.ok(!state().active);
  tick(2000);
  assert.equal(state().score, 130);
});

test('unlocked cart spills in an emergency, unbraced occupants fall and drop held items', () => {
  const {join, doIt, tick, state, train, send} = game();
  const a = join(), b = join(), c = join();
  c.pose.mode = 'sit';
  doIt(a, 'take');
  doIt(b, 'brace');
  doIt(b, 'brake');
  assert.equal(train.speed, 0);
  assert.equal(train.level, 0);
  assert.equal(state().canResume, true);
  assert.equal(state().brakes, 1);
  assert.equal(state().falls, 1);
  assert.ok(a.pose.fallUntil > state().time);
  assert.equal(a.pose.carry, '');
  assert.ok(state().items.every(o => !o.cart));
  assert.ok(send(a, 'brace'));
  doIt(b, 'resume');
  assert.equal(train.level, 2);
  assert.ok(!state().canResume);
  train.speed = 75;
  assert.ok(send(b, 'brake'));
  tick(3000);
  for (let k = 0; k < 100; k++) tick(100);
  assert.ok(!state().active);
  for (const o of state().items) {
    assert.ok(Math.abs(o.z) <= 9.2 && Math.abs(o.x) <= .09);
    assert.equal(o.y, 0);
  }
});

test('wheel lock protects cart on sharp turns and emergency stops', () => {
  for (const locked of [true, false]) {
    const {train, join, tick, state, doIt} = game('thsr', true);
    const a = join();
    if (locked) doIt(a, 'lock');
    train.speed = 180;
    tick(10000, 1);
    assert.equal(state().items.filter(o => o.cart).length, locked ? 5 : 4);
    doIt(a, 'brake');
    assert.equal(state().items.filter(o => o.cart).length, locked ? 5 : 0);
    if (locked) assert.equal(state().items[0].z, 4.6);
  }
});

test('a braced player catches a moving cart, otherwise it bowls them over', () => {
  for (const brace of [true, false]) {
    const {join, doIt, tick, state} = game('trtc');
    const a = join(), b = join();
    if (brace) doIt(b, 'brace');
    doIt(a, 'push');
    tick(350);
    assert.equal(state().items[0].locked, brace);
    assert.equal(state().falls, brace ? 0 : 1);
    assert.equal(!!b.pose.fallUntil, !brace);
  }
});

test('shove respects distance, seated, braced and recently fallen players', () => {
  const {join, send, doIt, tick, state} = game('thsr');
  const a = join(), b = join();
  assert.ok(send(a, 'shove', {target:b.id}));
  b.pose.z = 5;
  b.pose.mode = 'sit';
  assert.ok(send(a, 'shove'));
  b.pose.mode = 'walk';
  doIt(b, 'brace');
  assert.ok(send(a, 'shove'));
  doIt(b, 'brace');
  doIt(a, 'shove', {target:b.id});
  assert.ok(b.pose.fallUntil > state().time);
  assert.equal(b.pose.x, cabinLayout('thsr').aisleX);
  tick(1700);
  assert.ok(send(a, 'shove'));
  tick(1000);
  b.pose.z = 5;
  doIt(a, 'shove');
  assert.equal(state().falls, 2);
});

test('smoke is cleared with the actual extinguisher and cannot be farmed for points', () => {
  const {join, send, doIt, tick, state} = game();
  const a = join();
  tick(31000);
  assert.ok(state().smoke);
  assert.ok(send(a, 'spray'));
  a.pose.z = -1.5;
  doIt(a, 'take', {itemId:'extinguisher'});
  a.pose.z = 8;
  doIt(a, 'spray');
  assert.ok(state().smoke);
  tick(800);
  a.pose.z = state().smoke.z;
  doIt(a, 'spray');
  assert.equal(state().smoke, null);
  assert.equal(state().score, 50);
  assert.ok(state().spray.at);
  tick(1000);
  doIt(a, 'spray');
  assert.equal(state().score, 50);
});

test('World isolates physics packets, late joins receive the same live task, passengers can swap into the cab', t => {
  let now = 1800000000000;
  t.mock.method(Date, 'now', () => now);
  const world = new World({route:() => ({length:7000})});
  function join() {
    const msgs = [];
    const id = world.join(m => msgs.push(structuredClone(m)));
    return {id, msgs, send:m => world.send(id, m), last:() => msgs.at(-1)};
  }
  const a = join(), b = join(), outsider = join();
  a.send({type:'drive', sys:'tra', from:'a', to:'b', mission:'bento'});
  const id = a.last().trains[0].id;
  assert.equal(outsider.last().trains[0].shift, undefined);
  a.send({type:'shift', action:'take'});
  const snapshot = a.last().shift;
  b.send({type:'board', id});
  assert.deepEqual(b.last().trains[0].shift, snapshot);
  a.send({type:'place', mode:'cab'});
  assert.equal(a.last().type, 'error');
  b.send({type:'place', mode:'cab'});
  assert.equal(a.last().trains[0].pilot, b.id);
  outsider.send({type:'shift', action:'brake', id});
  assert.equal(outsider.last().type, 'error');
  const n = outsider.msgs.length;
  now += 500;
  a.send({type:'shift', action:'throw'});
  assert.equal(b.last().type, 'shift');
  now += 600;
  world.animate();
  assert.equal(b.last().shift.delivered, 1);
  assert.deepEqual(a.last(), b.last());
  assert.equal(outsider.msgs.length, n);
});
