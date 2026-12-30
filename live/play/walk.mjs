// Shared between the browser and room. Metres in the car frame, with the
// floor at y=0, the front at -Z, and positive yaw turning towards -X.
const end = 9.2;
const reach = 1.9;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;

function layout(sys) {
  const metro = sys === 'trtc', high = sys === 'thsr';
  const aisleX = high ? -.256 : 0;
  const seats = [], bands = [];
  // Each band describes the free aisle between the two rows of seats. The
  // limits include passenger clearance at armrests, dividers and grab poles.
  function band(lo, hi, half) {
    bands.push(Object.freeze({ lo, hi, left: aisleX - half, right: aisleX + half }));
  }
  function seat(row, column, side, x, z, window) {
    const yaw = metro ? side * Math.PI / 2 : 0;
    seats.push(Object.freeze({
      id: row + column, row, column, side, x, z, yaw, window,
      label: row + '排 ' + column + '座',
    }));
  }
  if (metro) {
    // carriage.mjs: six longitudinal buckets in each of three bays per side.
    for (const [i, bay] of [-4.8, 0, 4.8].entries()) {
      band(bay - 1.76, bay + 1.76, .56);
      for (let k = 0; k < 6; k++) {
        const row = i * 6 + k + 1, z = bay + (k - 2.5) * .51;
        seat(row, 'A', -1, -1.014, z, true);
        seat(row, 'B', 1, 1.014, z, true);
      }
    }
    // Keep both folding tables clear even if someone opens one mid-stride.
    band(3.09, 3.84, .395);
  } else {
    // standard-coach.js: 16 rows, 2+2 on EMU3000 and 2+3 on 700T.
    const pitch = high ? 1.04 : .98, spacing = high ? .512 : .501;
    const outer = (high ? 1.575 : 1.34) - .285;
    const last = 7.5 * pitch;
    band(-last - .51, last + .57, high ? .065 : .095);
    for (let row = 1; row <= 16; row++) {
      const z = (row - 8.5) * pitch;
      const columns = high ? 'ABCDE' : 'ABCD';
      for (let i = 0; i < columns.length; i++) {
        const side = i < 2 ? -1 : 1;
        const k = i < 2 ? i : columns.length - 1 - i;
        seat(row, columns[i], side, side * (outer - k * spacing), z, k === 0);
      }
    }
  }
  return Object.freeze({ aisleX, seats: Object.freeze(seats), bands: Object.freeze(bands),
    wall: high ? 1.32 : 1.085, end });
}

const layouts = new Map(['tra', 'thsr', 'trtc'].map(sys => [sys, layout(sys)]));
export const cabinLayout = sys => layouts.get(sys);

function legalX(car, x, z) {
  x = clamp(x, -car.wall, car.wall);
  for (const b of car.bands) {
    if (z > b.lo && z < b.hi) x = clamp(x, b.left, b.right);
  }
  return x;
}

export function stepWalk(sys, pose, input, dt) {
  const car = cabinLayout(sys);
  const yaw = finite(input?.yaw, finite(pose?.yaw));
  let z = clamp(finite(pose?.z), -end, end);
  let x = legalX(car, finite(pose?.x, car.aisleX), z);
  const forward = clamp(finite(input?.forward), -1, 1);
  const right = clamp(finite(input?.right), -1, 1);
  const scale = (input?.run === true ? 3.4 : 1.9) * clamp(finite(dt), 0, 20) /
    Math.max(1, Math.hypot(forward, right));
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const dx = (right * cos - forward * sin) * scale;
  const dz = (-forward * cos - right * sin) * scale;
  // Short, separate axis sweeps let the walker slide along a seat back until
  // they reach the aisle. Test the crossed edge instead of snapping X into
  // the aisle, including after a delayed server tick.
  const steps = Math.ceil(Math.hypot(dx, dz) / .04);
  for (let i = 0; i < steps; i++) {
    x = legalX(car, x + dx / steps, z);
    let next = clamp(z + dz / steps, -end, end);
    for (const b of car.bands) {
      if (x >= b.left && x <= b.right) continue;
      if (z <= b.lo && next > b.lo) next = b.lo;
      if (z >= b.hi && next < b.hi) next = b.hi;
    }
    z = next;
  }
  return { x, z, yaw };
}

export function spawnAt(sys, index) {
  const { aisleX: x } = cabinLayout(sys);
  if (index === 0) return { x, z: 6.18, yaw: 0 };
  if (index === 1) return { x, z: 3.18, yaw: Math.PI };
  // Fill the aisle in 12-place passes. Stagger later arrivals so two avatars
  // never have the exact same origin, even in a full 128-player room.
  const k = Math.max(0, Math.floor(finite(index)) - 2);
  const stagger = (Math.floor(k / 12) * 5 % 12) / 12;
  const z = 1.9 - (k % 12 - stagger) * .94;
  return { x, z, yaw: Math.PI };
}

function resolveSeat(sys, seat) {
  const id = typeof seat === 'string' ? seat : seat?.id;
  return cabinLayout(sys)?.seats.find(s => s.id === id);
}

export function standAt(sys, seat) {
  const s = resolveSeat(sys, seat);
  if (!s) return null;
  return { x: cabinLayout(sys).aisleX, z: s.z, yaw: s.yaw };
}

export function canSit(sys, pose, seat) {
  const s = resolveSeat(sys, seat);
  if (!s || !Number.isFinite(pose?.x) || !Number.isFinite(pose?.z)) return false;
  return Math.hypot(s.x - pose.x, s.z - pose.z) <= reach;
}

export function nearSeat(sys, pose, side) {
  if (!Number.isFinite(pose?.x) || !Number.isFinite(pose?.z)) return null;
  let nearest = null, best = reach;
  for (const s of cabinLayout(sys)?.seats || []) {
    if (s.side !== side) continue;
    const distance = Math.hypot(s.x - pose.x, s.z - pose.z);
    if (distance <= best) { nearest = s; best = distance; }
  }
  return nearest;
}

export function seatEye(sys, seat) {
  const s = resolveSeat(sys, seat);
  if (!s) return null;
  if (sys === 'trtc') {
    return { x: s.x, y: 1.245, z: s.z, yaw: s.yaw, pitch: -.046, fov: 76 };
  }
  // Lean towards the glass in a window seat. Sit slightly taller at the
  // aisle, clearing the headrest in front without looking through it.
  return { x: s.x, y: s.window ? 1.21 : 1.30, z: s.z + .025,
    yaw: -s.side * (s.window ? 1.02 : .40), pitch: s.window ? -.035 : .02, fov: 75 };
}
