// Timed games use the server's wall clock. Store the small set of roles and
// deadlines on the shift so restoring a room cannot reroll a team or a hazard.
import {carNumber} from './walk.mjs';

export const isPartyMode = mode => ['rush', 'versus', 'survival', 'hide'].includes(mode);
// A crouching runner can be discovered by sweeping the aisle, but a seeker
// needs to be much closer to tag them before they start running again.
export const tagReach = pose => pose.braced ? 1.1 : 1.9;
const deliveries = s => s.mode === 'rush' || s.mode === 'versus';
const duration = s => deliveries(s) ? 90000 : 60000;
const role = (s, id) => s.roster.find(r => r.id === id);
const alive = s => s.roster.filter(r => !r.out);
// The eight-second gaps before a forced evacuation give even an end-car
// player enough time to sprint the full 19.2 m to the next coach.
const impacts = [7,15,22,27,35,40,48,53,57];

function schedule(s, now) {
  s.start = now + 3000;
  s.endsAt = s.start + duration(s);
  s.tagAt = s.mode === 'hide' ? s.start + 10000 : 0;
  s.nextImpact = s.mode === 'survival' ? s.start + impacts[0] * 1000 : 0;
  s.waveAt = s.start;
}

export function createParty(train, s, mode, now) {
  Object.assign(s, {
    mode, waiting:!!train.gather || mode === 'versus' || mode === 'hide',
    phase:1, goal:mode === 'rush' ? 6 : 0, stars:0, won:false, winner:null,
    teams:[0,0], roster:[], relays:0, impactCar:mode === 'survival' ? 2 : 0, forceMove:false,
    single:false, risk:false, canResume:false, brakeUntil:0, nextSmoke:0
  });
  schedule(s, now);
  s.more = deliveries(s);
  if (!s.more) s.items = [];
}

export function partyView(s) {
  const {mode, start, endsAt, waiting, phase, goal, stars, won, winner,
    nextImpact, impactCar, forceMove, tagAt, relays} = s;
  return {mode, start, endsAt, waiting, phase, goal, stars, won, winner,
    nextImpact, impactCar, forceMove, tagAt, relays, teams:[...s.teams], roster:s.roster.map(r => ({...r}))};
}

function syncRoster(s, crew) {
  // A reconnect may change socket iteration order. Retain existing roles,
  // filling vacancies before assigning another player to the larger side.
  s.roster = s.roster.filter(r => crew.some(p => p.id === r.id));
  for (const {id} of crew) {
    if (role(s, id)) continue;
    const online = s.roster.filter(r => crew.some(p => p.id === r.id && !p.awayAt));
    const team = s.mode === 'versus' && online.filter(r => !r.team).length > online.length / 2 ? 1 : 0;
    s.roster.push({id, team, score:0, hp:s.mode === 'survival' ? 3 : 0, seeker:false, out:false});
  }
}

function prepare(s, crew) {
  const online = s.roster.filter(r => crew.some(p => p.id === r.id && !p.awayAt));
  if (s.mode === 'survival') s.multiplayer = online.length > 1;
  if (s.mode === 'hide') {
    const seeker = online[(s.round - 1) % online.length];
    for (const r of s.roster) {
      r.seeker = r.id === seeker.id;
      r.team = r.seeker ? 0 : 1;
    }
  }
  if (s.mode === 'versus') {
    // Someone may leave the lobby while the other team still has two players.
    for (const [i, r] of online.entries()) r.team = i % 2;
  }
}

export function givePoints(s, id, points) {
  s.score += points;
  if (!s.mode) return;
  const r = role(s, id);
  if (!r) return;
  r.score += points;
  if (s.mode === 'versus') s.teams[r.team] += points;
}

export function teammates(s, a, b) {
  const sender = role(s, a);
  return a !== b && deliveries(s) && !!sender && sender.team === role(s, b)?.team;
}

function finish(train, crew, now) {
  const s = train.shift;
  if (s.finished) return;
  s.finished = train.arrived = true;
  train.speed = train.level = s.speed = 0;
  s.more = s.active = false;
  s.noticeAt = now;
  const present = crew.filter(p => !p.awayAt);
  const award = (title, id) => {
    const name = crew.find(p => p.id === id)?.name;
    if (name) s.awards.push({title, name});
  };
  if (deliveries(s)) {
    for (const [key, title] of [['delivery','便當達人'], ['relay','接力好手'], ['rescue','全車救星'], ['chaos','最大亂源']]) {
      const leader = s.leaders[key];
      if (leader && present.some(p => p.name === leader.name)) s.awards.push({title, name:leader.name});
    }
    if (s.mode === 'rush') {
      s.stars = [s.goal, s.goal + 2, s.goal + 4].filter(n => s.delivered >= n).length;
      s.won = s.stars > 0;
      s.notice = (s.won ? '達標！' : '時間到！') + '送達 ' + s.delivered + ' 份便當';
      return;
    }
    const [a,b] = s.teams;
    const playing = new Set(present.map(p => role(s, p.id).team));
    s.winner = playing.size < 2 ? [...playing][0] ?? null : a === b ? null : a > b ? 0 : 1;
    s.won = s.winner !== null;
    s.stars = s.won ? 3 : 1;
    s.notice = s.won ? (s.winner ? '藍' : '橘') + '隊獲勝！' : '兩隊平手！';
    return;
  }
  for (const p of crew) if (p.awayAt) role(s, p.id).out = true;
  const standing = alive(s);
  if (s.mode === 'hide') {
    const runners = standing.filter(r => !r.seeker);
    s.winner = !standing.length ? null : runners.length ? 1 : 0;
    s.won = s.winner !== null;
    s.stars = s.won ? 3 : 0;
    s.notice = !s.won ? '本局結束' : s.winner ? '躲藏隊勝利！' : '全員落網！';
    for (const r of standing.filter(r => r.team === s.winner)) award(r.seeker ? '追捕高手' : '隱身達人', r.id);
    return;
  }
  s.nextImpact = 0;
  s.forceMove = false;
  const hp = Math.max(0, ...standing.map(r => r.hp));
  const leaders = standing.filter(r => r.hp === hp);
  s.won = leaders.length > 0;
  s.stars = hp;
  s.winner = leaders.length === 1 ? leaders[0].id : null;
  s.notice = !s.won ? '全員淘汰' : s.winner ? '生存挑戰成功！' : '生存挑戰平手！';
  for (const r of leaders) award('生存高手', r.id);
}

function impact(s, crew) {
  const hit = [];
  const cars = [];
  for (const p of crew) {
    const r = role(s, p.id);
    if (r.out) continue;
    const car = carNumber(p.pose.z);
    if (car === s.impactCar && (s.forceMove || !p.pose.braced)) {
      hit.push(p.name);
      if (--r.hp === 0) r.out = true;
    } else givePoints(s, p.id, 10);
    // A brace absorbs one impact only. Each new warning needs a decision.
    p.pose.braced = false;
    if (!r.out) cars.push(car);
  }
  s.notice = s.impactCar + ' 車衝擊！' + (hit.length ? hit.join('、') + ' 扣 1 心' : '全員閃過！');
  s.noticeAt = s.nextImpact;
  if (cars.length) {
    const alternatives = cars.filter(n => n !== s.impactCar);
    const targets = alternatives.length ? alternatives : cars;
    s.impactCar = targets[(s.nextImpact - s.start) / 1000 % targets.length];
  }
  const elapsed = (s.nextImpact - s.start) / 1000;
  const next = impacts.find(t => t > elapsed);
  s.nextImpact = next ? s.start + next * 1000 : 0;
  s.forceMove = next - elapsed === 8;
}

export function advanceParty(train, crew, now) {
  const s = train.shift;
  syncRoster(s, crew);
  if (s.finished) return false;
  if (s.waiting || s.time < s.start) {
    const min = s.mode === 'versus' || s.mode === 'hide' ? 2 : 1;
    const waiting = !!train.gather || crew.filter(p => !p.awayAt).length < min;
    if (waiting || s.waiting) schedule(s, now);
    s.waiting = waiting;
    if (waiting) return false;
    prepare(s, crew);
    if (now < s.start) return false;
  }
  const left = s.endsAt - now;
  const elapsed = now - s.start;
  s.phase = left <= 20000 ? 3 : elapsed >= duration(s) / 3 ? 2 : 1;
  if (!deliveries(s)) {
    // Tolerate short reconnects without letting a missing player win.
    for (const p of crew) if (p.awayAt && now - p.awayAt > 5000) role(s, p.id).out = true;
  }
  if (s.mode === 'survival') {
    // At most one minute of events, including any missed while hibernating.
    const limit = s.multiplayer ? 1 : 0;
    while (s.nextImpact && now >= s.nextImpact && alive(s).length > limit) impact(s, crew);
    if (alive(s).length <= limit) finish(train, crew, now);
  }
  if (s.mode === 'hide' && (!alive(s).some(r => r.seeker) || !alive(s).some(r => !r.seeker)))
    finish(train, crew, now);
  if (left <= 0) finish(train, crew, now);
  return !s.finished && deliveries(s);
}

export function partyGate(s, p, action, now) {
  const r = role(s, p.id);
  if (s.finished || now >= s.endsAt) return '本局已結束。';
  if (s.waiting || now < s.start) return '等倒數結束再出發。';
  if (p.awayAt || !r || r.out) return '目前僅能觀戰。';
  if (s.mode === 'hide') {
    if (!r.seeker && action === 'brace') return;
    if (!r.seeker || action !== 'tag') return '只有鬼可以抓人。';
    if (now < s.tagAt) return '先讓大家躲好！';
  } else if (s.mode === 'survival') {
    if (!['brace','shove'].includes(action)) return '生存戰只能扶穩或推人。';
    if (action === 'brace' && s.forceMove) return '強烈衝擊！必須換車廂。';
    if (action === 'brace' && !p.pose.braced && (!s.nextImpact || now < s.nextImpact - 3000))
      return '衝擊前 3 秒才能扶穩。';
  } else if (['tag','restart','brake','resume'].includes(action)) return '限時送餐中無法使用這個動作。';
}

export function tag(train, crew, p, target, now) {
  const s = train.shift;
  const dist = q => Math.hypot(p.pose.x - q.pose.x, p.pose.z - q.pose.z);
  const q = crew.filter(q => q !== p && !q.awayAt && role(s, q.id)?.out === false &&
    (target == null || q.id === target) && carNumber(q.pose.z) === carNumber(p.pose.z) && dist(q) <= tagReach(q.pose))
    .sort((a,b) => dist(a) - dist(b))[0];
  if (!q) return '靠近同車廂的玩家再抓人。';
  role(s, q.id).out = true;
  q.pose.out = q.pose.frozen = true;
  givePoints(s, p.id, 100);
  s.notice = p.name + ' 抓到了 ' + q.name + '！';
  s.noticeAt = now;
  if (!alive(s).some(r => !r.seeker)) finish(train, crew, now);
}
