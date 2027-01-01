// Shared between the browser and room. Metres in the car frame, with the
// floor at y=0, the front at -Z, and positive yaw turning towards -X.
// Z is continuous across both gangways. Keep the original coordinates and
// unprefixed seat IDs in the dining car so parked trips can be restored.
export const coachPitch = 20;
export const trainEnd = coachPitch + 9.2;
export const carNumber = z => z < -coachPitch / 2 ? 1 : z > coachPitch / 2 ? 3 : 2;
export const seatId = (car, number) => car === 2 ? number : car + '-' + number;
export const seatNumber = id => id.split('-').at(-1);
const reach = 1.9;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;

// Both stations use the same metre-scale layout. Keep the two platforms
// separate at street level: the tunnel floor is the only way across the rails.
const clearance = .24;
const ramps = [[-5.7,-2.9],[9,11.8]];
const furniture = [
  [-5.8,-4.4,18,20],   // stamp desk
  [-15,-13,.5,5.5],    // shop counter
  [-12,-9,-5.7,-4.7],  // hall bench
  [12.95,13.65,10.65,11.35], // binoculars
  [-5.7,-4.7,24,27]    // platform bench
];
const rampAt = x => ramps.some(([left,right]) => x >= left + clearance && x <= right - clearance);

export function spawnStation(index = 0, arriving = false) {
  const row = Math.floor(index / 4);
  // Stand side by side on arrival so the next passenger's head never
  // fills the view of the station sign when friends leave together.
  if(arriving)return {x:[-2.3,-3.15,-1.45,-.6][row%4],y:0,
    z:index<16?[1,-1,3,5][index%4]:6+(index%4)+4*Math.floor((index-16)/16),yaw:Math.PI/2};
  return {x:[-3.2,-2.35,-1.5,-.65][index%4],y:0,z:35.05-row,yaw:-.23};
}

function onPlatform(x, z) {
  const c = clearance;
  const platform = Math.abs(z) <= 36 - c &&
    (x >= -6 + c && x <= -c || x >= 7.4 + c && x <= 14 - c);
  const hall = x >= -15 + c && x <= -c && z >= -6 + c && z <= 7 - c;
  if (!platform && !hall) return false;
  if (z < -8 && z > -22 - c &&
      ramps.some(([left,right]) => x > left - c && x < right + c)) return false;
  return !furniture.some(([l,r,a,b]) => x > l-c && x < r+c && z > a-c && z < b+c);
}

function inTunnel(x,z) {
  if (z >= -8 || z < -26 + clearance) return false;
  return rampAt(x) || z <= -22 - clearance && x >= -5.7 + clearance && x <= 11.8 - clearance;
}

function stepStation(pose, dx, dz, yaw) {
  let {x,z} = pose;
  let below = pose.y < 0;
  if (!(below ? inTunnel(x,z) : onPlatform(x,z))) return spawnStation();
  // Walk into a ramp from its upper landing only. The same X,Z coordinates
  // at its foot may also describe a player standing on the roof of the tunnel.
  const steps = Math.ceil(Math.hypot(dx,dz) / .05);
  for (let i=0; i<steps; i++) {
    const nextX = x + dx / steps;
    if (below ? inTunnel(nextX,z) : onPlatform(nextX,z)) x = nextX;
    const nextZ = z + dz / steps;
    const enter = !below && z >= -8 && nextZ < -8 && rampAt(x);
    if (enter || below && nextZ < -8) {
      if (inTunnel(x,nextZ)) { z = nextZ; below = true; }
    } else if (onPlatform(x,nextZ)) { z = nextZ; below = false; }
  }
  const y = below ? -4.3 * Math.min(1, (-z - 8) / 14) : 0;
  return {x,y,z,yaw};
}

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
    wall: high ? 1.32 : 1.085, end:9.2 });
}

const layouts = new Map(['tra', 'thsr', 'trtc'].map(sys => [sys, layout(sys)]));
export const cabinLayout = sys => layouts.get(sys);

const trains = new Map();
for (const [sys, car] of layouts) {
  const bands = [], seats = new Map();
  for (const n of [1,2,3]) {
    const offset = (n-2)*coachPitch;
    for (const b of car.bands) bands.push({...b, lo:b.lo+offset, hi:b.hi+offset});
    for (const s of car.seats) {
      const id = seatId(n,s.id);
      seats.set(id, Object.freeze({...s,id,z:s.z+offset,label:n+' 車 '+s.label}));
    }
    if (n < 3) bands.push({lo:offset+car.end, hi:offset+coachPitch-car.end,
      left:car.aisleX-.375, right:car.aisleX+.375});
  }
  trains.set(sys,{...car,bands,byId:seats,seats:[...seats.values()]});
}
export const trainSeats = sys => trains.get(sys)?.seats || [];

function legalX(car, x, z) {
  x = clamp(x, -car.wall, car.wall);
  for (const b of car.bands) {
    if (z > b.lo && z < b.hi) x = clamp(x, b.left, b.right);
  }
  return x;
}

export function stepWalk(sys, pose, input, dt) {
  const yaw = finite(input?.yaw, finite(pose?.yaw));
  const forward = clamp(finite(input?.forward), -1, 1);
  const right = clamp(finite(input?.right), -1, 1);
  const scale = (input?.run === true ? 3.4 : 1.9) * clamp(finite(dt), 0, 20) /
    Math.max(1, Math.hypot(forward, right));
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const dx = (right * cos - forward * sin) * scale;
  const dz = (-forward * cos - right * sin) * scale;
  if (pose?.mode === 'station') return stepStation(pose, dx, dz, yaw);
  const car = trains.get(sys);
  let z = clamp(finite(pose?.z), -trainEnd, trainEnd);
  let x = legalX(car, finite(pose?.x, car.aisleX), z);
  // Short, separate axis sweeps let the walker slide along a seat back until
  // they reach the aisle. Test the crossed edge instead of snapping X into
  // the aisle, including after a delayed server tick.
  const steps = Math.ceil(Math.hypot(dx, dz) / .04);
  for (let i = 0; i < steps; i++) {
    x = legalX(car, x + dx / steps, z);
    let next = clamp(z + dz / steps, -trainEnd, trainEnd);
    for (const b of car.bands) {
      if (x >= b.left && x <= b.right) continue;
      if ((z <= b.lo && next > b.lo) || (z >= b.hi && next < b.hi)) {
        // Guide a thumbstick running slightly off-centre into the next aisle.
        // A deliberate sideways move still stops against the partition.
        const edge=clamp(x,b.left,b.right);
        if (Math.abs(dx)<.45*Math.abs(dz) && Math.abs(edge-x)<.36) {
          x+=clamp(edge-x,-.036,.036);
          if (x===edge) continue;
        }
        next=dz>0?b.lo:b.hi;
      }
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

export function resolveSeat(sys, seat) {
  const id = typeof seat === 'string' ? seat : seat?.id;
  return trains.get(sys)?.byId.get(id);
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
  for (const s of trainSeats(sys)) {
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
