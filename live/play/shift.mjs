// A delivery round lives on the train, never on a client. All distances use
// carriage coordinates in metres. Only the train itself runs in accelerated
// time: walking, falls, cart motion and the trajectory of a throw do not.
import { cabinLayout, stepWalk, trainEnd, seatId, resolveSeat, coachPitch, carNumber, seatNumber } from './walk.mjs';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const moving = o => !o.held && !o.cart && (o.y || o.vx || o.vy || o.vz);
const round = n => Math.round(n * 1000) / 1000;
const size = { // half-length, height, mass
  bento:[.11,.10,.55], cart:[.45,.9,19], case:[.12,.45,5], extinguisher:[.095,.42,3]
};
const brakeDelay = 8000;      // Everyone waits for the brake to reset. The train then restarts itself.
const passengerBrake = 45000; // A passenger's own wait between two emergency stops.
const cruise = {tra:90, thsr:220, trtc:55};
const lastCall = 25;          // No new orders this many seconds before the terminal.

// Real seconds to the terminal at cruising speed, including accelerated time.
function timeLeft(train) {
  const speed = Math.max(train.speed, cruise[train.sys]) / 3.6 * (train.pace || 1);
  return (train.length - train.pos) / speed;
}

function announce(s, text, now) {
  s.notice = text;
  s.noticeAt = now;
}

function object(kind, x, z, id = kind) {
  return {id, kind, x, y:0, z, vx:0, vy:0, vz:0};
}

function stack(item, cart) {
  item.x = cart.x;
  item.y = .90 + .10 * Math.floor(item.slot / 3);
  item.z = cart.z + (.26 - .26 * (item.slot % 3));
  item.vz = cart.vz;
}

function unstack(s, item) {
  if (!item.cart) return;
  delete item.cart;
  const top = s.items.find(o => o.cart && o.slot === item.slot + 3);
  if (top) {
    top.slot = item.slot;
    stack(top, s.items[0]);
  }
}

function random(s) {
  s.seed = (Math.imul(s.seed, 1103515245) + 12345) >>> 0;
  return s.seed >>> 16;
}

// Every order brings one bento, stacked on the lowest free place on the cart.
function addOrders(train, s, seats) {
  const cart = s.items[0];
  // Only recent deliveries are needed for the report on a long journey.
  const old = s.orders.filter(o => o.done).slice(0, -3);
  s.orders = s.orders.filter(o => !old.includes(o));
  for (const {id, x, z} of seats) {
    const used = s.items.filter(o => o.cart).map(o => o.slot);
    let slot = 0;
    while (used.includes(slot)) slot++;
    const box = {...object('bento', cart.x, 0, 'bento' + s.called++), slot, cart:true};
    stack(box, cart);
    s.items.push(box);
    s.orders.push({id, x, z, done:false});
  }
}

// More passengers get hungry along the way. A quick crew is called sooner.
function nextOrders(train, s, now) {
  const open = s.orders.filter(o => !o.done);
  const wave = s.risk ? 3 : 2, wait = now - s.waveAt;
  s.more = timeLeft(train) > lastCall;
  if (!s.more || open.length + wave > (s.risk ? 6 : 4) ||
      wait < (open.length < 2 ? 7000 : s.risk ? 20000 : 30000)) return;
  const metro = train.sys === 'trtc', seats = [];
  while (seats.length < wave) {
    const r = random(s);
    const seat = resolveSeat(train.sys, seatId(1 + r % 3,
      2 + (r >>> 2) % (metro ? 16 : 14) + (metro ? 'AB' : 'BC')[(r >>> 7) % 2]));
    // Keep marked rows apart so a throw can only match one of them.
    if ([...open, ...seats].every(o => Math.abs(o.z - seat.z) > 1.2)) seats.push(seat);
  }
  addOrders(train, s, seats);
  s.waveAt = now;
  announce(s, '新訂單！' + seats.map(o => carNumber(o.z) + ' 車 ' + seatNumber(o.id)).join('、'), now);
}

// A single round has no journey: it is the practice coach before departure.
export function createShift(train, now, risk = false, single = false) {
  const {aisleX} = cabinLayout(train.sys);
  const metro = train.sys === 'trtc';
  const full = risk === true ? 5 : 3, left = timeLeft(train);
  const count = single ? full : Math.max(1, Math.min(full, Math.floor(left / 12)));
  const number = (train.shift?.round || 0) + 1;
  // Per-train variation, reproducible across hibernation. Start with one easy
  // delivery between the two spawn points and alternate sides of the aisle.
  let seed = number;
  for (const c of train.id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  const odd = seed % 2;
  const rows = [[2,metro?13:12],[3,2+odd],[1,(metro?17:15)-odd],[1,7-odd],[3,10+odd]];
  const seats = rows.slice(0, count).map(([car,row], i) =>
    resolveSeat(train.sys, seatId(car, row + (metro ? 'AB' : 'BC')[i % 2])));
  const cart = {...object('cart', aisleX, 4.6), locked:false};
  const items = [cart, object('case', aisleX, 1.6), object('extinguisher', aisleX, -1.5)];
  const s = train.shift = {
    risk:risk === true, single, round:number, items, orders:[], called:0, more:!single && left > lastCall,
    waveAt:now, seed, smoke:null, smokes:0, spray:null, score:0,
    delivered:0, falls:0, brakes:0, notice:'', noticeAt:0, finished:false, awards:[],
    active:false, time:now, start:now, speed:train.speed, offset:train.pos,
    brakeUntil:train.shift?.brakeUntil || 0, canResume:!!train.shift?.canResume,
    nextSmoke:single || left > 45 ? now + 18000 + seed % 12000 : 0,
    smokeZ:(seed%3-1)*coachPitch+(odd?-3.8:.5), leaders:{}
  };
  addOrders(train, s, seats);
  return s;
}

function credit(s, p, category) {
  // Keep only the best per category, regardless of how many players board.
  if (s.finished) return;
  if (p.shiftStats?.round !== s.round) p.shiftStats = {round:s.round};
  const count = p.shiftStats[category] = (p.shiftStats[category] || 0) + 1;
  if (count > (s.leaders[category]?.count || 0))
    s.leaders[category] = {name:p.name, count};
}

function finish(s, now) {
  if (s.finished) return;
  s.finished = true;
  const all = s.delivered === s.called;
  if (all && !s.smoke) s.score += 100;
  for (const [category, title] of [['delivery','便當達人'],['rescue','全車救星'],['chaos','最大亂源']]) {
    const leader = s.leaders[category];
    if (leader) s.awards.push({title, name:leader.name});
  }
  announce(s, (all ? '便當全數送達！' : '列車抵達終點！') + '本輪共 ' + s.score + ' 分', now);
}

function held(s, p) {
  return s.items.find(o => o.held === p.id);
}

function carry(item, pose) {
  item.x = pose.x - .42 * Math.sin(pose.yaw);
  item.y = pose.braced ? .75 : 1.10;
  item.z = clamp(pose.z - .42 * Math.cos(pose.yaw), .2-trainEnd, trainEnd-.2);
}

function release(s, p, item) {
  carry(item, p.pose);
  delete item.held;
  p.pose.carry = '';
  item.vx = item.vy = item.vz = 0;
  s.active = true;
}

export function letGo(train, p) {
  const item = train?.shift && p.pose && held(train.shift, p);
  if (item) release(train.shift, p, item);
}

export function leaveShift(train, p) {
  letGo(train, p);
  delete p.shiftStats;
}

function deliver(s, p, order, box, now, thrown = false) {
  if (box.held) p.pose.carry = '';
  s.items.splice(s.items.indexOf(box), 1);
  order.done = true;
  s.delivered++;
  const points = (s.risk ? 160 : 100) + (thrown ? 30 : 0);
  s.score += points;
  credit(s, p, 'delivery');
  announce(s, p.name + (thrown ? ' 把便當投進 ' : ' 送到 ') + carNumber(order.z)+' 車 '+seatNumber(order.id) + '！+' + points, now);
  if (s.delivered === s.called) {
    if (s.single) finish(s, now);
    else if (!s.more) announce(s, '全數送達！到站結算', now);
  }
}

function fall(train, p, dir, now) {
  const s = train.shift, pose = p.pose;
  if (p.awayAt || pose.mode !== 'walk' || pose.braced || now < pose.fallUntil + 900) return false;
  const item = held(s, p);
  if (item) {
    release(s, p, item);
    item.vz = dir * 1.8;
  }
  // Sweep the same geometry as walking, so even a knocked-over player in a
  // doorway cannot be pushed through a seat or out of the car.
  const {x, z} = stepWalk(train.sys, pose, {yaw:0, forward:-dir}, .52);
  Object.assign(pose, {x, z, fallAt:now, fallUntil:now + 1550, fallDir:dir});
  s.active = true;
  if (!s.finished) {
    s.falls++;
    s.score = Math.max(0, s.score - 5);
  }
  return true;
}

function spill(s, box, impulse) {
  unstack(s, box);
  box.vz = impulse * (.7 + box.slot * .08);
  box.vy = .7 + box.slot * .23;
  box.vx = box.slot % 2 ? .65 : -.65;
  s.active = true;
}

function emergency(train, members, p, now) {
  const s = train.shift;
  if (train.arrived || train.speed < 5) return '時速達 5 公里才能急煞。';
  if (s.brakeUntil > now) return '緊急煞車正在復位。';
  // The owner can always stop the train. Passengers cannot keep it from arriving.
  if (!p.train && p.brakeUntil > now) return '再等 ' + Math.ceil((p.brakeUntil - now) / 1000) + ' 秒才能拉急煞。';
  const impulse = -clamp(train.speed / 12, 2.4, 8);
  train.speed = train.level = s.speed = 0;
  s.canResume = true;
  s.brakeUntil = now + brakeDelay;
  p.brakeUntil = now + passengerBrake;
  s.active = true;
  if (!s.finished) s.brakes++;
  credit(s, p, 'chaos');
  for (const item of s.items) {
    if (item.held || item.locked) continue;
    if (item.cart) {
      if (!s.items[0].locked) spill(s, item, impulse * 1.5);
    } else item.vz = Math.max(-10, item.vz + impulse);
  }
  let count = 0;
  for (const member of members) if (fall(train, member, -1, now)) count++;
  announce(s, p.name + ' 拉下緊急煞車！' + (count ? count + ' 人跌倒' : '大家都站穩了'), now);
}

const meanings = {bento:'便當', case:'行李箱', extinguisher:'滅火器'};
export function actShift(train, members, p, m, now) {
  const s = train.shift, pose = p.pose;
  if (!s || !pose || ![...members].includes(p)) return '請先上車。';
  if (pose.fallUntil > now) return '先爬起來再試！';
  if (now - pose.effectAt < 160) return '慢一點，再試一次。';
  const {action, itemId} = m;
  if (!['brake','resume','restart'].includes(action) && pose.mode !== 'walk') return '請先站到走道。';
  const item = held(s, p), cart = s.items[0];
  const near = (obj, range) => dist(pose, obj) <= range;
  switch (action) {
    case 'restart':
      if (!s.single || !s.finished) return '到站後由車主開回程。';
      for (const member of members) member.pose.carry = '';
      createShift(train, now, s.risk, true);
      announce(train.shift, '新一批便當上車了！', now);
      break;
    case 'brake': {
      const reason = emergency(train, members, p, now);
      if (reason) return reason;
      break;
    }
    case 'resume':
      if (!s.canResume || train.level || train.arrived) return '目前無須解除緊急煞車。';
      train.level = 2;
      s.canResume = false;
      announce(s, p.name + ' 解除緊急煞車，恢復巡航', now);
      break;
    case 'brace':
      pose.braced = !pose.braced;
      if (item) carry(item, pose);
      break;
    case 'take': {
      if (item) return '雙手已滿，先放下手中的物品。';
      const rank = o => dist(pose, o) + (o.kind === 'bento' ? 0 : 3);
      const pick = s.items.filter(o => o !== cart && !o.held && near(o, 2) &&
        (itemId == null || o.id === itemId || itemId === 'cart' && o.cart))
        .sort((a, b) => rank(a) - rank(b))[0];
      if (!pick) return '走到物品 2 公尺內再拿。';
      unstack(s, pick);
      delete pick.thrownBy;
      pick.vx = pick.vy = pick.vz = 0;
      pick.held = p.id;
      pose.carry = pick.kind;
      carry(pick, pose);
      announce(s, p.name + ' 拿起了' + meanings[pick.kind], now);
      break;
    }
    case 'deliver': {
      if (s.finished) return '這批訂單已結算。';
      if (item?.kind !== 'bento') return '先從餐車拿一份便當。';
      const order = s.orders.filter(o => !o.done && (itemId == null || itemId === o.id) && near(o, 1.35))
        .sort((a, b) => dist(pose, a) - dist(pose, b))[0];
      if (!order) return '靠近點餐座位的標記再送餐。';
      deliver(s, p, order, item, now);
      break;
    }
    case 'throw':
    case 'drop': {
      if (!item) return '先拿起一件物品。';
      if (m.pitch !== undefined && (!Number.isFinite(m.pitch) || Math.abs(m.pitch) > Math.PI / 2)) return '投擲角度無效。';
      release(s, p, item);
      if (action === 'throw') {
        const pitch = clamp((m.pitch || 0) + .35, -.65, 1.1);
        const power = item.kind === 'bento' ? 7 : 5.7;
        item.vx = -Math.sin(pose.yaw) * power * Math.cos(pitch);
        item.vz = -Math.cos(pose.yaw) * power * Math.cos(pitch);
        item.vy = Math.sin(pitch) * power;
        item.thrownBy = p.id;
      }
      break;
    }
    case 'push':
    case 'lock':
      if (!near(cart, 2)) return '走到餐車 2 公尺內再操作。';
      if (action === 'lock') {
        cart.locked = !cart.locked;
        cart.vz = 0;
        announce(s, p.name + (cart.locked ? ' 鎖住了餐車' : ' 鬆開餐車輪鎖'), now);
      } else {
        cart.locked = false;
        cart.vz = Math.cos(pose.yaw) >= 0 ? -4.8 : 4.8;
        cart.pushedBy = p.id;
        s.active = true;
        announce(s, p.name + ' 把餐車推了出去！', now);
      }
      for (const box of s.items) if (box.cart) stack(box, cart);
      break;
    case 'shove': {
      if (now - p.lastShove < 1800) return '稍等一下再推人。';
      const other = [...members].filter(v => v !== p && !v.awayAt && v.pose.mode === 'walk' &&
        (m.target == null || v.id === m.target) && near(v.pose, 1.8))
        .sort((a, b) => dist(pose, a.pose) - dist(pose, b.pose))[0];
      if (!other) return '靠近走道上的玩家再推。';
      if (!fall(train, other, other.pose.z < pose.z ? -1 : 1, now)) return '對方正扶穩或剛爬起來。';
      p.lastShove = now;
      credit(s, p, 'chaos');
      announce(s, p.name + ' 推倒了 ' + other.name, now);
      break;
    }
    case 'spray': {
      if (item?.kind !== 'extinguisher') return '先拿起紅色滅火器。';
      if (now - s.spray?.at < 700) return '滅火器正在加壓。';
      const {x, z, yaw} = pose;
      s.spray = {x, z, yaw, at:now};
      s.active = true;
      if (s.smoke && near(s.smoke, 3.2)) {
        s.smoke = null;
        if (!s.single) {
          const r = random(s);
          s.nextSmoke = now + 40000 + r % 25000;
          s.smokeZ = (r % 3 - 1) * coachPitch + (r & 4 ? -3.8 : .5);
        }
        if (!s.finished) s.score += 50;
        credit(s, p, 'rescue');
        announce(s, p.name + ' 排除了濃煙！' + (s.finished ? '' : '+50'), now);
      } else announce(s, s.smoke ? '再靠近冒煙處一些！' : p.name + ' 噴了滿地泡沫', now);
      for (const v of members) {
        if (v === p || !near(v.pose, 3.2)) continue;
        const facing = (x - v.pose.x) * Math.sin(yaw) + (z - v.pose.z) * Math.cos(yaw);
        if (facing > .55 * dist(pose, v.pose) && fall(train, v, v.pose.z < z ? -1 : 1, now))
          credit(s, p, 'chaos');
      }
      break;
    }
    default: return '找不到這個車廂動作。';
  }
  pose.effect = action;
  pose.effectAt = now;
}

// Restrict floor motion to the aisle. The cart is guided by its casters.
// Short steps keep fast-moving luggage from tunnelling through the end walls.
function integrate(o, sys, dt, accel, lateral) {
  const cart = o.kind === 'cart';
  const x0 = cabinLayout(sys).aisleX;
  const end = trainEnd - size[o.kind][0];
  const half = sys === 'trtc' ? .46 : sys === 'thsr' ? .065 : .09;
  const drag = cart ? .95 : o.kind === 'bento' ? 3.8 : 2.1;
  const friction = v => Math.sign(v) * Math.max(0, Math.abs(v) - drag * dt);
  o.vz += accel * dt;
  if (!cart) o.vx += lateral * dt;
  if (o.y === 0 && o.vy === 0) {
    o.vz = friction(o.vz);
    o.vx = friction(o.vx);
  } else {
    o.vy -= 9.81 * dt;
    o.y += dt * o.vy;
    if (o.y <= 0) {
      o.y = 0;
      o.vy = o.vy < -1.4 ? -.24 * o.vy : 0;
      delete o.thrownBy;
    } else if (o.y > 2.15 - size[o.kind][1]) {
      o.y = 2.15 - size[o.kind][1];
      o.vy = -Math.abs(o.vy) * .46;
    }
  }
  o.z += o.vz * dt;
  o.x += o.vx * dt;
  if (Math.abs(o.z) >= end) {
    o.z = Math.sign(o.z) * end;
    o.vz *= -.42;
    delete o.thrownBy;
  }
  if (Math.abs(o.x - x0) > half) {
    o.x = x0 + Math.sign(o.x - x0) * half;
    o.vx *= -.34;
  }
  if (Math.abs(o.vz) < .003) o.vz = 0;
  if (Math.abs(o.vx) < .003) o.vx = 0;
  if (!o.vz) delete o.pushedBy;
}

// Along the narrow aisle use a one-dimensional impulse. A locked cart has
// infinite effective mass and a suitcase can knock another object forward.
function collide(a, b) {
  const [ra, ha, ma] = size[a.kind], [rb, hb, mb] = size[b.kind];
  const dz = b.z - a.z;
  if (Math.abs(dz) >= ra + rb || Math.abs(a.x - b.x) > .3 ||
      a.y >= b.y + hb || b.y >= a.y + ha) return;
  const velocity = a.vz - b.vz;
  if (velocity * dz <= 0) return;
  const ia = a.locked ? 0 : 1 / ma, ib = b.locked ? 0 : 1 / mb;
  const impulse = 1.32 * velocity / (ia + ib);
  a.vz -= ia * impulse;
  b.vz += ib * impulse;
  delete a.thrownBy;
  delete b.thrownBy;
}

function contact(train, members, o, now) {
  if (Math.abs(o.vz) < 1.7 || o.y > 1.77) return;
  const dir = Math.sign(o.vz), s = train.shift;
  const author = o.pushedBy || o.thrownBy;
  for (const p of members) {
    const v = p.pose;
    if (p.id === author || v.mode !== 'walk' || Math.abs(o.x - v.x) > .43 ||
        (v.z - o.z) * dir < 0 || Math.abs(v.z - o.z) > size[o.kind][0] + .22) continue;
    if (v.braced) {
      o.vz = 0;
      if (o.kind === 'cart') {
        o.locked = true;
        credit(s, p, 'rescue');
        announce(s, p.name + ' 攔住了餐車！', now);
      }
    } else if (fall(train, p, dir, now)) {
      o.vz *= o.kind === 'cart' ? .55 : -.32;
      const sender = members.find(m => m.id === author);
      if (sender) credit(s, sender, 'chaos');
      announce(s, p.name + ' 被' + (meanings[o.kind] || '餐車') + ' 撞倒了！', now);
    } else continue;
    delete o.thrownBy;
    return;
  }
}

function step(train, members, dt, accel, lateral, now) {
  const s = train.shift;
  const loose = s.items.filter(o => !o.cart && !o.held);
  for (const o of loose) {
    if (o.locked) continue;
    integrate(o, train.sys, dt, accel, lateral);
    contact(train, members, o, now);
  }
  for (let i = 0; i < loose.length; i++)
    for (let j = i + 1; j < loose.length; j++) collide(loose[i], loose[j]);
  for (const o of loose) {
    if (s.finished || o.kind !== 'bento' || !o.thrownBy || o.y < .62) continue;
    const order = s.orders.find(a => !a.done && Math.abs(a.z - o.z) < .45);
    const player = members.find(p => p.id === o.thrownBy);
    if (order && player) deliver(s, player, order, o, now, true);
  }
}

export function advanceShift(train, members, now, curve = 0) {
  const s = train.shift, crew = [...members];
  const dt = Math.max(0, (now - s.time) / 1000);
  const cart = s.items[0];
  const accel = dt ? clamp((train.speed - s.speed) / (3.6 * dt * (train.pace || 1)), -1.1, .95) : 0;
  const lateral = clamp(curve, -1, 1) * Math.min(5, (train.speed / 40) ** 2);
  if (train.level || train.arrived) s.canResume = false;
  else if (s.canResume && now >= s.brakeUntil) {
    train.level = 2;
    s.canResume = false;
    announce(s, '煞車復位，列車自動復駛', now);
  }
  if (!s.finished && !train.arrived) {
    if (!s.single) nextOrders(train, s, now);
    const early = !s.smokes && train.pos - s.offset >= .20 * (train.length - s.offset);
    if (s.nextSmoke && (now >= s.nextSmoke || early) && (s.more || !s.smokes)) {
      s.smoke = {x:cabinLayout(train.sys).aisleX, z:s.smokeZ};
      s.nextSmoke = 0;
      s.smokes++;
      announce(s, carNumber(s.smoke.z)+' 車冒煙了！拿紅色滅火器，靠近濃煙再噴。', now);
    }
    const box = s.items.filter(o => o.cart).sort((a, b) => b.slot - a.slot)[0];
    if (box && !cart.locked && Math.abs(lateral) > (s.risk ? 2.1 : 3.1) &&
        now - (s.curveAt ?? s.start) > 9000) {
      spill(s, box, -3.4);
      s.curveAt = now;
      announce(s, '急彎！一盒便當滑下車了，記得鎖住餐車。', now);
    }
  }
  // Bound catch-up on wake. A suspended tab or an empty railway should not
  // create an unbounded simulation backlog on the shared Worker.
  if (s.active || !cart.locked && accel < -.95 || Math.abs(lateral) > 2.1) {
    let remaining = Math.min(2, dt);
    while (remaining > 1e-7) {
      const h = Math.min(remaining, .02);
      remaining -= h;
      step(train, crew, h, accel, lateral, now - Math.round(remaining * 1000));
    }
  }
  for (const o of s.items) {
    if (o.cart) stack(o, cart);
    if (o.held) {
      const owner = crew.find(m => m.id === o.held);
      if (owner) carry(o, owner.pose);
      else delete o.held;
    }
  }
  s.time = now;
  s.speed = train.speed;
  s.active = s.items.some(moving) || crew.some(m => m.pose.fallUntil > now) || now < s.spray?.at + 950;
  if (train.arrived) finish(s, now);
}

// Keep internal physics, credit and timer fields off the wire. All nested
// values are copied, so a later step cannot mutate an already sent snapshot.
export function shiftView(train) {
  const s = train.shift;
  const {time, round:number, risk, score, delivered, called, more, brakes, falls, active, finished,
    brakeUntil, canResume, notice, noticeAt, smoke, spray} = s;
  return {
    time, round:number, risk, score, delivered, called, more, brakes, falls, active, finished,
    brakeUntil, canResume, notice, noticeAt, smoke:smoke && {...smoke}, spray:spray && {...spray},
    awards:s.awards.map(a => ({...a})), orders:s.orders.map(o => ({...o})),
    items:s.items.map(({id,kind,x,y,z,vx,vy,vz,held,cart,locked}) => ({
      id, kind, x:round(x), y:round(y), z:round(z), vx:round(vx), vy:round(vy), vz:round(vz),
      ...(held && {held}), ...(cart && {cart}), ...(locked !== undefined && {locked})
    }))
  };
}
