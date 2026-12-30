// node --test tools/test_play_walk.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { cabinLayout, stepWalk, standAt, spawnAt, nearSeat, canSit, seatEye } from '../live/play/walk.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≈ ' + b);
const systems = ['tra', 'thsr', 'trtc'];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('seat centres match the actual EMU3000, 700T and longitudinal metro layouts', () => {
  const tra = cabinLayout('tra'), hsr = cabinLayout('thsr'), metro = cabinLayout('trtc');
  assert.deepEqual([tra.seats.length, hsr.seats.length, metro.seats.length], [64, 80, 36]);
  assert.deepEqual([tra.aisleX, hsr.aisleX, metro.aisleX], [0, -.256, 0]);
  for (const [car, positions, pitch] of [
    [tra, [-1.055, -.554, .554, 1.055], .98],
    [hsr, [-1.29, -.778, .266, .778, 1.29], 1.04],
  ]) {
    for (const s of car.seats) {
      near(s.z, (s.row - 8.5) * pitch);
      near(s.x, positions['ABCDE'.indexOf(s.column)]);
      near(s.yaw, 0);
    }
  }
  for (const s of metro.seats) {
    const bay = Math.floor((s.row - 1) / 6) - 1;
    near(s.z, bay * 4.8 + ((s.row - 1) % 6 - 2.5) * .51);
    near(s.x, s.side * 1.014);
    near(-Math.sin(s.yaw), -s.side);
  }
});

for (const sys of systems) {
  const car = cabinLayout(sys);
  test(sys + ' passengers face the driver, spawn in bounds and have reachable seats', () => {
    const driver = spawnAt(sys, 0), passenger = spawnAt(sys, 1);
    near(driver.z - passenger.z, 3);
    near(driver.yaw, 0);
    near(passenger.yaw, Math.PI);
    const places = new Set();
    for (let i = 0; i < 128; i++) {
      const p = spawnAt(sys, i);
      assert.deepEqual(stepWalk(sys, p, {}, .1), p);
      places.add(p.x + '/' + p.z);
    }
    assert.equal(places.size, 128);
    assert.equal(new Set(car.seats.map(s => s.id)).size, car.seats.length);
    for (const s of car.seats) {
      const p = standAt(sys, s);
      assert.deepEqual(standAt(sys, s.id), p);
      assert.deepEqual(stepWalk(sys, p, {}, 0), p);
      assert.ok(canSit(sys, p, s.id));
      assert.ok(!canSit(sys, { ...p, z: p.z + 2 }, s));
      assert.equal(nearSeat(sys, p, s.side).row, s.row);
      const eye = seatEye(sys, s.id);
      assert.ok(Object.values(eye).every(Number.isFinite));
      assert.ok(eye.y > 1 && eye.y < 1.4);
      if (sys !== 'trtc') assert.equal(Math.sign(eye.yaw), -s.side);
    }
    assert.equal(nearSeat(sys, driver, -1).side, -1);
    assert.equal(nearSeat(sys, driver, 1).side, 1);
  });

  test(sys + ' walking, running, diagonal speed, yaw and sliding along seats', () => {
    const a = spawnAt(sys, 0), b = spawnAt(sys, 1);
    near(stepWalk(sys, a, { forward: 1 }, 1).z, a.z - 1.9);
    near(stepWalk(sys, b, { forward: 1, run: true }, 1).z, b.z + 3.4);
    const vestibule = { x: 0, z: 8.99, yaw: 0 };
    const diagonal = stepWalk(sys, vestibule, { forward: 1, right: 1 }, .2);
    near(distance(vestibule, diagonal), .38);
    near(diagonal.x, vestibule.z - diagonal.z);
    near(stepWalk(sys, vestibule, { forward: 1, yaw: Math.PI / 2 }, .25).x, -.475);
    near(stepWalk(sys, vestibule, { right: 1, yaw: Math.PI / 2 }, .2).z, 8.61);
    for (const side of [-1, 1]) {
      const across = stepWalk(sys, a, { right: side }, 1);
      assert.ok(Math.abs(across.x - car.aisleX) < (sys === 'trtc' ? .58 : .1));
      const slide = stepWalk(sys, across, { forward: 1, right: side }, .5);
      near(slide.x, across.x);
      near(slide.z, across.z - .95 / Math.SQRT2);
      const wall = stepWalk(sys, vestibule, { right: side }, 2);
      assert.ok(Math.abs(wall.x) >= 1 && Math.abs(wall.x) < 1.34);
      const stop = stepWalk(sys, wall, { forward: 1, run: true }, 8);
      near(stop.x, wall.x);
      assert.ok(stop.z > 6.4 && stop.z < 8.5, 'must stop behind the last row');
      const center = stepWalk(sys, stop, { right: -side }, Math.abs(stop.x - car.aisleX) / 1.9);
      near(center.x, car.aisleX);
      const front = stepWalk(sys, center, { forward: 1, run: true }, 14);
      near(front.z, -29.2);
      near(stepWalk(sys, front, { forward: -1, run: true }, 19).z, 29.2);
    }
  });
}

test('metro doorways allow lateral movement, the folding table limits entry', () => {
  const start = { x: 0, z: 2.4, yaw: 0 };
  const door = stepWalk('trtc', start, { right: 1 }, .5);
  near(door.x, .95);
  const blocked = stepWalk('trtc', door, { forward: -1 }, 1);
  assert.ok(blocked.z > 3 && blocked.z < 3.2);
  const tray = stepWalk('trtc', { ...start, z: 3.4 }, { right: 1 }, 1);
  assert.ok(tray.x < .41);
});

test('invalid seats, forged coordinates and non-finite inputs do not create movement or reach', () => {
  const p = spawnAt('tra', 0);
  assert.equal(canSit('tra', p, { id: '1A', ...p }), false);
  assert.equal(canSit('tra', p, '__proto__'), false);
  assert.equal(standAt('tra', '1E'), null);
  assert.equal(seatEye('tra', 'constructor'), null);
  assert.equal(nearSeat('tra', p, 0), null);
  assert.equal(nearSeat('tra', { x: 0, z: -100 }, 1), null);
  assert.deepEqual(stepWalk('tra', p, { yaw: NaN, forward: Infinity, right: '1' }, .5), p);
  assert.deepEqual(stepWalk('tra', p, { forward: 1 }, -1), p);
  assert.deepEqual(stepWalk('tra', p, { forward: 1 }, Infinity), p);
});
