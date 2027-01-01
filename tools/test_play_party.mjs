// node --test tools/test_play_party.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {actShift, advanceShift, createShift, isPartyMode, leaveShift, shiftView} from '../live/play/shift.mjs';
import {carNumber, spawnAt, standAt, stepWalk} from '../live/play/walk.mjs';

function game(mode, count = 1, sys = 'tra', gather = false) {
  let now = 1800000000000;
  const train = {id:'party', sys, length:35, pos:0, speed:80, pace:3, level:2, gather};
  const crew = [];
  let serial = 0;
  function join() {
    const id = 'p' + serial++;
    const p = {id, name:id, pose:{...spawnAt(sys, crew.length), mode:'walk'}};
    crew.push(p);
    return p;
  }
  function leave(p) {
    leaveShift(train, p);
    crew.splice(crew.indexOf(p), 1);
    tick(0);
  }
  const state = () => shiftView(train);
  const tick = (ms = 200) => advanceShift(train, crew, now += ms);
  function to(sec) {
    const ms = train.shift.start + sec * 1000 - now;
    assert.ok(ms >= 0);
    tick(ms);
  }
  const send = (p, action, data) => actShift(train, crew, p, {action, ...data}, now);
  const act = (p, action, data) => {
    assert.equal(send(p, action, data), undefined, action);
    tick();
  };
  const held = p => state().items.find(o => o.held === p.id);
  function pick(p) {
    p.pose.z = state().items[0].z;
    act(p, 'take', {itemId:'cart'});
    return held(p).order;
  }
  function deliver(p, id = held(p).order) {
    Object.assign(p.pose, standAt(sys, id));
    act(p, 'deliver', {itemId:id});
  }
  for (let i = 0; i < count; i++) join();
  createShift(train, now, false, false, mode);
  tick(0);
  return {train, crew, join, leave, state, tick, to, send, act, held, pick, deliver};
}

test('party modes are explicit, legacy journey packets retain their shape', () => {
  for (const mode of ['rush','versus','survival','hide']) assert.ok(isPartyMode(mode));
  for (const mode of ['solo', undefined, 1, ['rush'], '__proto__']) {
    assert.ok(!isPartyMode(mode));
    const {state} = game(mode);
    assert.ok(!('mode' in state()) && !('roster' in state()));
    assert.equal(state().orders.length, 1, 'short route still affects legacy journeys');
  }
});

for (const mode of ['rush','versus','survival','hide']) {
  test(mode + ' waits for the host, blocks early actions and starts a fresh clock', () => {
    const {train, crew:[a,b], state, tick, send} = game(mode, 2, 'tra', true);
    tick(120000);
    assert.ok(state().waiting && !state().finished);
    assert.deepEqual(state().roster.map(r => r.id), [a.id,b.id]);
    b.pose.z = a.pose.z;
    assert.ok(send(a, 'shove'));
    assert.ok(send(a, 'take'));
    train.gather = false;
    tick(0);
    assert.ok(!state().waiting);
    assert.equal(state().start - state().time, 3000);
    assert.equal(state().endsAt - state().start, ['rush','versus'].includes(mode) ? 90000 : 60000);
    tick(2999);
    assert.ok(send(a, 'tag'));
    assert.ok(send(a, 'shove'));
    assert.ok(send(a, 'brace'));
    assert.ok(!b.pose.fallUntil);
    tick(1);
    assert.ok(send(a, 'brake'));
    assert.ok(send(a, 'resume'));
    assert.ok(send(a, 'restart'));
  });
}

for (const mode of ['versus','hide']) {
  test(mode + ' does not start without a second online player', () => {
    const {state, join, leave, tick} = game(mode);
    tick(95000);
    assert.equal(state().waiting, true);
    const b = join();
    tick(0);
    assert.equal(state().waiting, false);
    leave(b);
    assert.equal(state().waiting, true);
    assert.equal(state().roster.length, 1);
    join();
    tick(99000);
    assert.equal(state().start - state().time, 3000);
  });
}

test('rush reserves different destinations, returns dropped orders, and resumes after storage', () => {
  const g = game('rush', 3);
  const {train, crew:[a,b,c], tick, act, send, held, state, pick, leave} = g;
  g.to(0);
  const before = state();
  assert.deepEqual(new Set(before.orders.map(o => carNumber(o.z))), new Set([1,2,3]));
  const aa = pick(a), bb = pick(b), cc = pick(c);
  assert.equal(new Set([aa,bb,cc]).size, 3);
  assert.equal(state().orders.find(o => o.id === aa).assigned, a.id);
  assert.ok(before.orders.every(o => !o.assigned));
  train.shift = JSON.parse(JSON.stringify(train.shift));
  Object.assign(a.pose, standAt(train.sys, bb));
  tick();
  assert.ok(send(a, 'deliver', {itemId:bb}));
  assert.ok(send(a, 'deliver'));
  assert.equal(held(a).order, aa);
  assert.ok(send(a, 'pass', {target:b.id}));
  act(a, 'drop');
  assert.ok(!state().orders.find(o => o.id === aa).assigned);
  leave(c);
  assert.ok(!state().orders.find(o => o.id === cc).assigned);
  assert.equal(state().roster.length, 2);
  assert.equal(held(b).order, bb);
  assert.equal(state().items.filter(o => o.kind === 'bento').length, state().orders.filter(o => !o.done).length);
});

test('a real brace catch transfers the same order, repeat passes pay only once on delivery', () => {
  const g = game('rush', 2);
  const {crew:[a,b], pick, send, act, held, state, tick} = g;
  g.to(0);
  const id = pick(a);
  b.pose.z = -15;
  assert.ok(send(a, 'pass', {target:b.id}));
  a.pose.z = 8;
  b.pose.z = 6;
  act(b, 'brace');
  act(a, 'throw');
  tick();
  assert.equal(held(b)?.order, id);
  assert.ok(held(b).relay);
  assert.equal(state().orders.find(o => o.id === id).assigned, b.id);
  assert.equal(state().score, 0);
  act(b, 'pass', {target:a.id});
  act(a, 'pass');
  assert.equal(held(b).order, id);
  act(b, 'brace');
  b.pose.yaw = 0;
  act(b, 'throw');
  tick(600);
  assert.equal(state().score, 180);
  assert.equal(state().relays, 1);
  assert.equal(state().delivered, 1);
  assert.equal(state().roster[1].score, 180);
  g.to(90);
  assert.ok(state().awards.some(a => a.title === '接力好手'));
});

test('a missed throw releases its reservation only after landing', () => {
  const g = game('rush');
  const {crew:[p], pick, act, tick, state} = g;
  g.to(0);
  const id = pick(p);
  p.pose.yaw = Math.PI;
  act(p,'throw');
  assert.ok(state().orders.find(o => o.id === id).assigned);
  tick(1500);
  assert.ok(!state().orders.find(o => o.id === id).assigned);
  assert.equal(state().delivered, 0);
});

test('rush schedules rescue, a cart incident and a double-score finale', () => {
  const g = game('rush');
  const {crew:[p], state, act, to, train} = g;
  to(15);
  assert.ok(state().called > 3);
  to(25);
  assert.ok(state().smoke);
  p.pose.z = state().items.find(o => o.id === 'extinguisher').z;
  act(p, 'take', {itemId:'extinguisher'});
  p.pose.z = state().smoke.z;
  act(p, 'spray');
  assert.equal(state().score, 50);
  assert.ok(!state().smoke);
  to(26);
  act(p, 'spray');
  act(p, 'drop');
  assert.equal(state().score, 50);
  to(47.9);
  const z = state().items[0].z;
  to(48.1);
  assert.notEqual(state().items[0].z, z);
  assert.ok(state().items.some(o => o.kind === 'bento' && !o.cart));
  to(70);
  assert.equal(state().phase, 3);
  const id = g.pick(p);
  assert.ok(state().orders.find(o => o.id === id).urgent);
  g.deliver(p);
  assert.equal(state().score, 250);
  to(90);
  assert.ok(state().finished && train.arrived);
  assert.equal(train.speed, 0);
  assert.equal(train.level, 0);
  assert.ok(g.send(p, 'take'));
  assert.equal(state().stars, 0);
  assert.ok(state().awards.some(a => a.title === '全車救星'));
});

for (const [sys,count,stars] of [['tra',6,1],['thsr',8,2],['trtc',10,3]]) {
  test(sys + ' rush keeps a locked cart safe and grades deliveries at the deadline', () => {
    const g = game('rush', 1, sys);
    const {crew:[p], state, to} = g;
    to(0);
    g.act(p, 'lock');
    const z = state().items[0].z;
    for (let i = 0; i < count; i++) {
      to(1 + i * 8);
      g.pick(p);
      g.deliver(p);
      const s = state();
      assert.equal(s.items[0].z, z);
      assert.ok(s.items.every(o => o.kind !== 'bento' || o.cart));
      assert.equal(new Set(s.orders.map(o => o.id)).size, s.orders.length);
      assert.ok(s.items.length <= 9 && s.orders.length <= 9);
      assert.ok(!s.finished);
    }
    to(90);
    assert.ok(state().finished && state().won);
    assert.equal(state().stars, stars);
    assert.equal(state().delivered, count);
    assert.equal(state().goal, 6);
  });

  test(sys + ' solo rush is winnable at walking speed with a rescue and no teleporting', () => {
    const {crew:[p], state, tick, send, to} = game('rush', 1, sys);
    const dist = o => Math.hypot(o.x - p.pose.x, o.z - p.pose.z);
    const visited = new Set();
    const interact = (action, itemId) => {
      assert.equal(send(p, action, {itemId}), undefined, action);
      tick(500); // leave time for the player to read a new objective
    };
    to(0);
    interact('lock');
    while (!state().finished) {
      const s = state();
      const held = s.items.find(o => o.held === p.id);
      const order = s.orders.find(o => o.id === held?.order);
      if (held && !order && !s.smoke) {
        interact('drop');
        continue;
      }
      const kind = s.smoke ? 'extinguisher' : 'bento';
      const target = held ? order || s.smoke :
        s.items.filter(o => o.kind === kind).sort((a,b) => dist(a) - dist(b))[0];
      if (!target) tick();
      else if (dist(target) <= (held ? order ? 1.3 : 3 : 1.8)) {
        if (order) visited.add(carNumber(order.z));
        interact(held ? order ? 'deliver' : 'spray' : 'take', target.id);
      } else {
        const yaw = p.pose.z > target.z ? 0 : Math.PI;
        if (yaw !== p.pose.yaw) {
          p.pose.yaw = yaw;
          tick(500);
        } else {
          Object.assign(p.pose, stepWalk(sys, p.pose, {yaw, forward:1}, .2));
          tick(200);
        }
      }
    }
    assert.equal(visited.size, 3);
    assert.ok(state().won && state().awards.some(a => a.title === '全車救星'));
  });
}

test('versus balances teams, blocks enemy handoffs and keeps team credit across changes', () => {
  const g = game('versus', 4);
  const {crew:[a,b,c,d], send, act, state} = g;
  g.to(0);
  assert.deepEqual(state().roster.map(r => r.team), [0,1,0,1]);
  g.pick(a);
  assert.ok(send(a, 'pass', {target:b.id}));
  act(a, 'pass', {target:c.id});
  g.deliver(c);
  g.pick(b);
  g.deliver(b);
  const snapshot = state();
  assert.deepEqual(snapshot.teams,[150,100]);
  g.leave(d);
  const e = g.join();
  g.tick();
  assert.equal(state().roster.find(r => r.id === e.id).team, 1);
  g.pick(b);
  g.deliver(b);
  assert.deepEqual(snapshot.teams,[150,100]);
  g.to(90);
  assert.deepEqual(state().teams,[150,200]);
  assert.equal(state().winner, 1);
  assert.equal(state().score, 350);
  assert.equal(state().stars, 3);
});

test('versus resolves a draw and an empty team cannot win', () => {
  const tie = game('versus', 2);
  tie.to(90);
  assert.equal(tie.state().winner, null);
  assert.equal(tie.state().stars, 1);
  const g = game('versus', 2);
  g.to(0);
  g.pick(g.crew[0]);
  g.deliver(g.crew[0]);
  g.leave(g.crew[0]);
  g.to(90);
  assert.equal(g.state().winner, 1);
});

test('survival uses timed braces, mandatory moves and a changing target in all three cars', () => {
  const g = game('survival');
  const {crew:[p], state, to, send, act} = g;
  to(0);
  assert.ok(send(p, 'brace'));
  assert.ok(send(p, 'take'));
  const visited = new Set();
  while (state().nextImpact) {
    const {nextImpact, start, forceMove, impactCar} = state();
    visited.add(impactCar);
    const when = (nextImpact - start) / 1000;
    assert.equal(impactCar, carNumber(p.pose.z));
    if (forceMove) {
      assert.equal(nextImpact - state().time, 8000);
      assert.ok(send(p, 'brace'));
      p.pose.z = impactCar === 2 ? -12 : impactCar === 1 ? 12 : 3;
    } else {
      to(when - 2);
      act(p, 'brace');
    }
    to(when);
    assert.equal(state().roster[0].hp, 3);
    assert.equal(p.pose.braced, false);
  }
  assert.equal(visited.size, 3);
  to(60);
  assert.equal(state().winner, p.id);
  assert.equal(state().stars, 3);
  assert.ok(state().finished && state().won);
});

test('survival last standing, full elimination and reconnect grace', () => {
  const solo = game('survival');
  solo.to(60);
  assert.equal(solo.state().roster[0].hp, 0);
  assert.equal(solo.state().won, false);
  const g = game('survival', 2);
  const {crew:[a,b], state, to} = g;
  to(6);
  g.act(a, 'brace');
  to(22);
  assert.ok(state().roster.find(r => r.id === b.id).out);
  assert.equal(state().winner, a.id);
  assert.ok(state().finished && state().time < state().endsAt);
  assert.ok(g.send(b, 'shove'));
  const away = game('survival', 2);
  away.to(0);
  away.crew[0].awayAt = away.state().time;
  away.tick(3000);
  assert.ok(!away.state().finished);
  away.tick(2100);
  assert.equal(away.state().winner, away.crew[1].id);
});

test('hide chooses the nearest valid target and forbids early, distant, cross-door and repeat tags', () => {
  const g = game('hide', 4);
  const {crew:[a,b,c,d], state, to, send, act, train} = g;
  to(0);
  assert.ok(state().roster[0].seeker);
  assert.equal(state().tagAt - state().start, 10000);
  assert.deepEqual(state().items, []);
  a.pose.z = 1;
  b.pose.z = 2.5;
  c.pose.z = 1.7;
  d.pose.z = -11;
  assert.ok(send(a, 'tag'));
  to(10);
  assert.ok(send(b, 'tag'));
  assert.ok(send(a, 'tag', {target:d.id}));
  act(a, 'tag');
  assert.ok(c.pose.frozen && c.pose.out);
  assert.ok(!b.pose.out);
  assert.ok(send(a, 'tag', {target:c.id}));
  assert.ok(send(c, 'shove'));
  a.pose.z = -9.9;
  assert.ok(send(a, 'tag', {target:d.id}));
  a.pose.z = -12;
  act(a, 'tag', {target:d.id});
  a.pose.z = 19;
  b.pose.z = 20.5;
  act(a, 'tag');
  assert.ok(state().finished && train.arrived);
  assert.equal(state().winner, 0);
  assert.equal(state().roster[0].score, 300);
});

test('hide awards only online survivors at timeout or when the seeker leaves', () => {
  const g = game('hide', 2);
  g.to(60);
  assert.equal(g.state().winner, 1);
  assert.equal(g.state().awards[0].name, g.crew[1].name);
  const h = game('hide', 2);
  h.to(15);
  h.leave(h.crew[0]);
  assert.equal(h.state().winner, 1);
  assert.equal(h.state().roster.length, 1);
  const away = game('hide', 2);
  away.to(59);
  away.crew[1].awayAt = away.state().time;
  away.to(60);
  assert.equal(away.state().winner, 0);
});

test('a departing thrower does not leave stale missions or score from outside the room', () => {
  const g = game('rush', 2);
  g.to(0);
  const a = g.crew[0];
  const order = g.pick(a);
  a.pose.z = 7;
  g.act(a, 'throw');
  g.leave(a);
  assert.equal(g.state().orders.find(o => o.id === order).assigned, '');
  g.tick(1000);
  assert.equal(g.state().score, 0);
  assert.ok(g.state().roster.every(r => r.id !== a.id));
});

test('the seeker is stable across socket restoration, then rotates on a rematch', () => {
  const g = game('hide', 3);
  const {train, crew, tick, state} = g;
  const [a,b] = crew;
  assert.equal(state().roster.find(r => r.seeker).id, a.id);
  train.shift = JSON.parse(JSON.stringify(train.shift));
  crew.reverse();
  tick();
  assert.equal(state().roster.find(r => r.seeker).id, a.id);
  g.to(60);
  train.arrived = false;
  crew.reverse();
  createShift(train, state().time, false, false, 'hide');
  tick(0);
  assert.equal(state().roster.find(r => r.seeker).id, b.id);
});
