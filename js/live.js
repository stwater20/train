/* live.js — 台灣列車即時動態地圖
   路網（軌道、車站）在 /live/net.json，由 tools/build_live.py 產生。
   即時資料經 rail-api.sectools.tw（TDX 唯讀代理）取得：
   - 臺鐵：每日時刻表 + TrainLiveBoard（每班車剛離開哪一站、誤點幾分）→ 依「時刻表 + 誤點」推算位置
   - 高鐵：每日時刻表（沒有逐班即時位置，依時刻表推算）＋營運通告
   - 台北捷運：各站進站倒數 → 往回推算列車在哪兩站之間 */
'use strict';
(() => {
const API = 'https://rail-api.sectools.tw';
const $ = id => document.getElementById(id);
const cv = $('map'), ctx = cv.getContext('2d');
const DPR = () => Math.min(2, window.devicePixelRatio || 1);
const LON0 = 120.95, LAT0 = 23.75, KX = Math.cos(LAT0 * Math.PI / 180);
const proj = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0)];
const view = { x: 0, y: 0, s: 200 };          // s：每度幾個 CSS 像素
let W = 0, H = 0, net = null, follow = null, hover = null, last = 0;
const show = { tra: true, thsr: true, trtc: true };
const TYPE = {   // 臺鐵車種簡碼 → 顏色、簡稱
  '1': ['#d33b3b', '太魯閣'], '2': ['#d33b3b', '普悠瑪'], '3': ['#e0603a', '自強'], '11': ['#e0603a', '自強'],
  '4': ['#f0a030', '莒光'], '5': ['#c9a76b', '復興'], '6': ['#4f8fe6', '區間'], '10': ['#3fb6c9', '區間快'], '7': ['#9a86d8', '普快'],
};
const tTra = t => TYPE[t.code] || ['#8fa1b3', t.typeName];

/* ---------- 時間（台北時區，當天秒數） ---------- */
const nowSec = () => ((Date.now() / 1000 + 8 * 3600) % 86400);
const hm = s => { s = ((s % 86400) + 86400) % 86400; return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0'); };
const toSec = t => { const [h, m] = t.split(':'); return h * 3600 + m * 60; };
function stopsOf(list) {   // 跨午夜的時間往後加一天
  let prev = 0;
  return list.map(s => {
    let a = toSec(s.ArrivalTime || s.DepartureTime), d = toSec(s.DepartureTime || s.ArrivalTime);
    while (a < prev - 3600) a += 86400;
    while (d < a) d += 86400;
    prev = d;
    return { id: s.StationID, name: s.StationName.Zh_tw, arr: a, dep: d };
  });
}

/* ---------- 路網：鄰接表與最短路徑 ---------- */
const G = {};
function buildGraph(key) {
  const g = net.sys[key], V = g.V.map(v => proj(v[0], v[1])), adj = V.map(() => []);
  for (let i = 0; i < g.E.length; i += 2) {
    const a = g.E[i], b = g.E[i + 1], w = Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1]);
    adj[a].push([b, w]); adj[b].push([a, w]);
  }
  G[key] = { V, adj, E: g.E, C: g.C, paths: new Map() };
}
class Heap {   // 最小堆積（最短路徑用）
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() {
    const a = this.a, top = a[0], end = a.pop();
    if (a.length) { a[0] = end; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } }
    return top;
  }
}
function path(key, a, b) {   // 站 a → 站 b 的折線（投影座標）與累積長度
  const g = G[key], k = a + '|' + b;
  if (g.paths.has(k)) return g.paths.get(k);
  const sa = net.st[key][a], sb = net.st[key][b];
  let pts;
  if (!sa || !sb) pts = null;
  else if (sa[2] < 0 || sb[2] < 0) pts = [proj(sa[3], sa[4]), proj(sb[3], sb[4])];
  else {
    const src = sa[2], dst = sb[2], dist = new Map([[src, 0]]), prev = new Map(), heap = new Heap();
    heap.push(0, src);
    while (heap.size) {
      const [d, u] = heap.pop();
      if (u === dst) break;
      if (d > (dist.get(u) ?? Infinity)) continue;
      for (const [v, w] of g.adj[u]) { const nd = d + w; if (nd < (dist.get(v) ?? Infinity)) { dist.set(v, nd); prev.set(v, u); heap.push(nd, v); } }
    }
    if (!dist.has(dst)) pts = [proj(sa[3], sa[4]), proj(sb[3], sb[4])];
    else { pts = []; for (let u = dst; u !== undefined; u = prev.get(u)) pts.push(g.V[u]); pts.reverse(); }
  }
  let cum = null;
  if (pts) { cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  const r = pts ? { pts, cum, len: cum[cum.length - 1] } : null;
  g.paths.set(k, r);
  return r;
}
function along(p, f) {   // 折線上比例 f 的點與行進方向
  if (!p) return null;
  const d = Math.max(0, Math.min(1, f)) * p.len;
  let i = 1; while (i < p.cum.length - 1 && p.cum[i] < d) i++;
  const a = p.pts[i - 1], b = p.pts[i] || a, seg = (p.cum[i] - p.cum[i - 1]) || 1, t = (d - p.cum[i - 1]) / seg;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
const ease = f => f - Math.sin(2 * Math.PI * f) / (2 * Math.PI) * 0.55;   // 起步加速、進站減速
const stPos = (key, id) => { const s = net.st[key][id]; return s && proj(s[3], s[4]); };

/* ---------- 資料 ---------- */
const trains = { tra: [], thsr: [], trtc: [] };
const live = { tra: new Map(), traAt: 0, metro: [], metroAt: 0, alerts: [] };
async function api(p) { const r = await fetch(API + p, { cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); }

async function loadTimetables() {
  try {
    const d = await api('/v3/Rail/TRA/DailyTrainTimetable/Today');
    trains.tra = d.TrainTimetables.map(t => ({
      sys: 'tra', no: t.TrainInfo.TrainNo, code: t.TrainInfo.TrainTypeCode, typeName: t.TrainInfo.TrainTypeName.Zh_tw.replace(/\(.*\)/, ''),
      head: t.TrainInfo.EndingStationName.Zh_tw, stops: stopsOf(t.StopTimes),
    }));
  } catch (e) { note('臺鐵時刻表暫時讀不到，稍後再試'); }
  try {
    const d = await api('/v2/Rail/THSR/DailyTimetable/Today');
    trains.thsr = d.map(t => ({ sys: 'thsr', no: t.DailyTrainInfo.TrainNo, head: t.DailyTrainInfo.EndingStationName.Zh_tw, stops: stopsOf(t.StopTimes) }));
  } catch (e) { note('高鐵時刻表暫時讀不到'); }
  fromHash();
}
async function pollTra(retry = true) {
  try {
    const d = await api('/v3/Rail/TRA/TrainLiveBoard');
    live.tra = new Map(d.TrainLiveBoards.map(x => [x.TrainNo, { delay: x.DelayTime || 0, at: x.StationID, atName: x.StationName.Zh_tw, status: x.TrainStationStatus }]));
    live.traAt = Date.now(); $('updated').textContent = '更新 ' + hm(nowSec());
  } catch (e) { if (retry) setTimeout(() => pollTra(false), 6000); else note('臺鐵即時資料暫時讀不到'); }
}
async function pollMetro(retry = true) {
  try { live.metro = await api('/v2/Rail/Metro/LiveBoard/TRTC'); live.metroAt = Date.now(); } catch (e) { if (retry) setTimeout(() => pollMetro(false), 5000); }
}
async function pollAlerts() {
  const msgs = [];
  try { const a = await api('/v2/Rail/THSR/AlertInfo'); a.forEach(x => { if (x.Title && !/正常/.test(x.Title)) msgs.push('高鐵：' + x.Title); }); } catch (e) {}
  try { const a = await api('/v3/Rail/TRA/Alert'); (a.Alerts || []).slice(0, 3).forEach(x => { if (x.Title && !/正常/.test(x.Title)) msgs.push('臺鐵：' + x.Title); }); } catch (e) {}
  const el = $('alerts'); el.hidden = !msgs.length; el.textContent = msgs.join('　');
}
function note(t) { const el = $('note'); el.textContent = t; el.hidden = false; clearTimeout(note.t); note.t = setTimeout(() => el.hidden = true, 6000); }

/* ---------- 位置推算 ---------- */
function progress(t, sec) {   // 依時間找所在區段：{i, f}（i 站停靠中 f=-1；i→i+1 行駛中 f∈(0,1)）
  const s = t.stops, n = s.length;
  for (const tt of [sec, sec + 86400]) {
    if (tt < s[0].dep - 60 || tt > s[n - 1].arr + 90) continue;
    if (tt <= s[0].dep) return { i: 0, f: -1, t: tt };
    for (let i = 0; i < n - 1; i++) {
      if (tt <= s[i].dep) return { i, f: -1, t: tt };
      if (tt < s[i + 1].arr) return { i, f: (tt - s[i].dep) / Math.max(30, s[i + 1].arr - s[i].dep), t: tt };
    }
    return { i: n - 1, f: -1, t: tt };
  }
  return null;
}
function place(t, now) {
  const L = t.sys === 'tra' ? live.tra.get(t.no) : null;
  t.live = L || null;
  t.delay = L ? L.delay : 0;
  const pr = progress(t, now - t.delay * 60);
  if (!pr) return false;
  // 即時資料說它已經通過某站，就不讓推算位置落在那站之前
  if (L && L.at) {
    const k = t.stops.findIndex(s => s.id === L.at);
    if (k > pr.i) { pr.i = k; pr.f = k < t.stops.length - 1 ? 0.02 : -1; }
  }
  t.pr = pr;
  let p;
  if (pr.f < 0) { const q = stPos(t.sys, t.stops[pr.i].id); p = q && { x: q[0], y: q[1], ang: t.ang || 0 }; }
  else p = along(path(t.sys, t.stops[pr.i].id, t.stops[pr.i + 1].id), ease(pr.f));
  if (!p) return false;
  t.x = p.x; t.y = p.y; t.ang = p.ang;
  t.next = pr.f < 0 ? (pr.i < t.stops.length - 1 ? pr.i : -1) : pr.i + 1;
  return true;
}

/* 捷運：從「往 d 方向、k 站還有 e 分鐘到」往回推 */
let metroRoutes = null;
function metroSetup() {
  metroRoutes = [];
  for (const r of net.metro.routes) {
    metroRoutes.push(r);
    // 反方向：站序倒過來，行駛時間同一組
    metroRoutes.push({ id: r.id + 'r', line: r.line, stops: [...r.stops].reverse(), run: [...r.run].reverse(), dwell: [...r.dwell.slice(1), 0].reverse() });
  }
}
function metroTrains() {
  const out = [], idx = id => (net.metro.lines[id.match(/^[A-Z]+/)[0]] || []).indexOf(id);
  const el = (Date.now() - live.metroAt) / 1000;
  for (const b of live.metro) {
    if (b.ServiceStatus !== 0 && b.ServiceStatus !== undefined) continue;
    const k = b.StationID, d = b.DestinationStationID || b.DestinationStaionID, line = b.LineID;
    if (!k || !d || k === d) continue;
    const up = idx(d) > idx(k);
    let r = metroRoutes.find(r => r.line === line && r.stops.indexOf(k) > 0 && r.stops.indexOf(d) > r.stops.indexOf(k));
    if (!r) r = metroRoutes.find(r => r.line === line && r.stops.indexOf(k) > 0 && (idx(r.stops[r.stops.length - 1]) > idx(r.stops[0])) === up);
    if (!r) continue;
    let rem = b.EstimateTime * 60 + 30 - el, i = r.stops.indexOf(k);
    if (rem < 0) rem = 0;
    let pos = null;
    while (i > 0) {
      const run = r.run[i - 1];
      if (rem <= run) { pos = along(path('trtc', r.stops[i - 1], r.stops[i]), ease(1 - rem / run)); break; }
      rem -= run;
      const dw = r.dwell[i - 1] || 25;
      if (rem <= dw) { const q = stPos('trtc', r.stops[i - 1]); pos = q && { x: q[0], y: q[1], ang: 0 }; i--; break; }
      rem -= dw; i--;
    }
    if (!pos) continue;
    out.push({ sys: 'trtc', line, dest: d, destName: b.DestinationStationName.Zh_tw, next: k, nextName: b.StationName.Zh_tw, eta: b.EstimateTime, x: pos.x, y: pos.y, ang: pos.ang, id: line + d });
  }
  // 同一班車會出現在好幾站的看板上：同線同目的地、相距很近的合成一班（留下最接近的那筆）
  const keep = [];
  out.sort((a, b) => a.eta - b.eta);
  for (const t of out) if (!keep.some(o => o.line === t.line && o.dest === t.dest && Math.hypot(o.x - t.x, o.y - t.y) < 0.004)) keep.push(t);
  return keep;
}

/* ---------- 繪圖 ---------- */
const toScreen = (x, y) => [(x - view.x) * view.s + W / 2, (y - view.y) * view.s + H / 2];
const toWorld = (sx, sy) => [(sx - W / 2) / view.s + view.x, (sy - H / 2) / view.s + view.y];
function resize() {
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * DPR(); cv.height = H * DPR();
}
function fit() {
  const a = proj(119.95, 25.35), b = proj(122.05, 21.85);
  view.x = (a[0] + b[0]) / 2; view.y = (a[1] + b[1]) / 2;
  view.s = Math.min(W / (b[0] - a[0]), H / (b[1] - a[1])) * 0.92;
}
function drawNet() {
  const s = view.s;
  const lines = [['tra', '#4e5d6c', Math.max(1, Math.min(3, s / 220))], ['thsr', '#e5822b', Math.max(1.4, Math.min(3.5, s / 180))]];
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [key, col, w] of lines) {
    if (!show[key]) continue;
    const g = G[key]; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
    for (let i = 0; i < g.E.length; i += 2) { const a = toScreen(...g.V[g.E[i]]), b = toScreen(...g.V[g.E[i + 1]]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
  }
  if (show.trtc) {
    const g = G.trtc, w = Math.max(1, Math.min(4, s / 300));
    for (const [line, col] of Object.entries(net.metro.colors)) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
      for (let i = 0; i < g.E.length; i += 2) if (g.C[i / 2] === line) { const a = toScreen(...g.V[g.E[i]]), b = toScreen(...g.V[g.E[i + 1]]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
      ctx.stroke();
    }
  }
  // 車站
  const big = s > 900, names = s > 2600;
  ctx.font = '12px -apple-system,"PingFang TC","Microsoft JhengHei",sans-serif'; ctx.textBaseline = 'middle';
  for (const key of ['tra', 'thsr', 'trtc']) {
    if (!show[key] || (key === 'trtc' && s < 1800) || (key === 'tra' && !big)) continue;
    const r = key === 'thsr' ? 3.5 : 2.2;
    for (const st of Object.values(net.st[key])) {
      const [x, y] = toScreen(...proj(st[3], st[4]));
      if (x < -40 || y < -20 || x > W + 40 || y > H + 20) continue;
      ctx.fillStyle = '#0b1016'; ctx.strokeStyle = key === 'thsr' ? '#e5822b' : '#9fb0bf'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
      if (names || (key === 'thsr' && s > 500)) { ctx.fillStyle = '#9fb0bf'; ctx.fillText(st[0], x + 6, y); }
    }
  }
  if (!big && show.tra) {   // 縮小時只標主要車站
    ctx.fillStyle = '#7d8d9c';
    for (const id of ['1000', '1080', '1210', '3300', '4220', '4400', '7000', '6000', '7190', '0900', '4080']) {
      const st = net.st.tra[id]; if (!st) continue; const [x, y] = toScreen(...proj(st[3], st[4]));
      ctx.fillText(st[0], x + 6, y);
    }
  }
}
function drawTrain(t) {
  const [x, y] = toScreen(t.x, t.y);
  if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
  const s = view.s, r = t.sys === 'trtc' ? Math.max(2.5, Math.min(6, s / 500)) : Math.max(3, Math.min(7, s / 160));
  let col;
  if (t.sys === 'tra') col = tTra(t)[0]; else if (t.sys === 'thsr') col = '#ff9a3c'; else col = net.metro.colors[t.line];
  const sel = follow && follow === t;
  ctx.save(); ctx.translate(x, y);
  if (t.sys === 'tra' && t.live && t.delay >= 3) {   // 誤點 3 分以上：外圈橘／紅
    ctx.strokeStyle = t.delay >= 10 ? '#ff4d4d' : '#ffb23e'; ctx.lineWidth = t.delay >= 10 ? 2.2 : 1.6;
    ctx.beginPath(); ctx.arc(0, 0, r + 2.5, 0, 7); ctx.stroke();
  }
  if (t.sys !== 'trtc' && !t.live) { ctx.setLineDash([2, 2]); }
  ctx.rotate(t.ang || 0);
  ctx.fillStyle = col; ctx.strokeStyle = sel ? '#fff' : '#0b1016'; ctx.lineWidth = sel ? 2.5 : 1.3;
  ctx.beginPath(); ctx.moveTo(r * 1.5, 0); ctx.lineTo(-r, r * 0.9); ctx.lineTo(-r, -r * 0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  if ((s > 3200 && t.sys !== 'trtc') || sel || hover === t) {
    ctx.fillStyle = sel ? '#fff' : '#cfd9e2'; ctx.font = (sel ? '700 ' : '') + '12px -apple-system,"PingFang TC",sans-serif';
    ctx.fillText(label(t), x + r + 6, y - r - 4);
  }
}
const label = t => t.sys === 'tra' ? `${tTra(t)[1]} ${t.no}` : t.sys === 'thsr' ? `高鐵 ${t.no}` : `往${t.destName}`;

let shown = [];
function frame(ts) {
  requestAnimationFrame(frame);
  if (ts - last < 33) return; last = ts;
  if (!net) return;
  const now = nowSec();
  shown = [];
  if (show.tra) for (const t of trains.tra) if ((live.tra.has(t.no) || live.traAt === 0 || withinWindow(t, now)) && place(t, now)) shown.push(t);
  if (show.thsr) for (const t of trains.thsr) if (place(t, now)) shown.push(t);
  if (show.trtc && live.metro.length) {
    const m = metroTrains();
    if (follow && follow.sys === 'trtc') { const f = m.find(t => t.line === follow.line && t.dest === follow.dest && Math.hypot(t.x - follow.x, t.y - follow.y) < 0.01); if (f) follow = f; }
    shown.push(...m);
  }
  if (follow && shown.includes(follow)) {
    // 手機版追蹤面板在下方：把列車放在面板上面那一塊的中間
    const fp = $('follow'), oy = innerWidth <= 760 && !fp.hidden ? fp.offsetHeight / 2 / view.s : 0;
    view.x += (follow.x - view.x) * 0.15; view.y += (follow.y + oy - view.y) * 0.15;
  }
  document.querySelector('main').classList.toggle('following', !!follow);
  ctx.setTransform(DPR(), 0, 0, DPR(), 0, 0);
  ctx.fillStyle = '#0b1016'; ctx.fillRect(0, 0, W, H);
  drawNet();
  for (const t of shown) if (t !== follow) drawTrain(t);
  if (follow && shown.includes(follow)) drawTrain(follow);
  stats(); panel();
}
// 臺鐵沒有即時資料的車次：只在時刻表行駛時間內、而且已經發車時顯示（虛線）
const withinWindow = (t, now) => !live.tra.has(t.no) && now > t.stops[0].dep + 60 && now < t.stops[t.stops.length - 1].arr - 60;

/* ---------- 文字面板 ---------- */
let statT = 0;
function stats() {
  if (performance.now() - statT < 1000) return; statT = performance.now();
  const tra = shown.filter(t => t.sys === 'tra'), late = tra.filter(t => t.live && t.delay >= 3);
  $('sTra').textContent = tra.length; $('sLate').textContent = late.length;
  $('sThsr').textContent = shown.filter(t => t.sys === 'thsr').length;
  $('sTrtc').textContent = shown.filter(t => t.sys === 'trtc').length;
}
let panelT = 0, panelKey = '';
function panel() {
  const el = $('follow');
  if (!follow) { if (!el.hidden) { el.hidden = true; history.replaceState(null, '', location.pathname); } return; }
  if (performance.now() - panelT < 500) return; panelT = performance.now();
  el.hidden = false;
  const t = follow;
  if (t.sys === 'trtc') {
    $('fTitle').innerHTML = `<b class="dot" style="background:${net.metro.colors[t.line]}"></b>台北捷運　往${t.destName}`;
    $('fNext').textContent = t.eta <= 0 ? `${t.nextName} 進站中` : `下一站 ${t.nextName}・約 ${t.eta} 分鐘`;
    $('fDelay').textContent = '位置由各站進站倒數推算'; $('fStops').innerHTML = ''; $('fPlay').hidden = !/^R/.test(t.next || '');
    $('fPlay').href = '/tamsui/';
    return;
  }
  const isTra = t.sys === 'tra', type = isTra ? tTra(t) : ['#ff9a3c', '高鐵'];
  const key = t.sys + t.no;
  $('fTitle').innerHTML = `<b class="dot" style="background:${type[0]}"></b>${type[1]} ${t.no} 次　往${t.head}`;
  const d = t.delay || 0, nx = t.next >= 0 ? t.stops[t.next] : null;
  $('fNext').textContent = nx ? (t.pr.f < 0 && t.pr.i === t.next ? `停靠 ${nx.name}・${hm(nx.dep + d * 60)} 開` : `下一站 ${nx.name}・預計 ${hm(nx.arr + d * 60)} 到`) : '已抵達終點';
  $('fDelay').textContent = !isTra ? '依時刻表推算（高鐵未提供逐班即時位置）' : !t.live ? '尚無即時資料，依時刻表推算' : d > 0 ? `誤點 ${d} 分鐘・剛通過 ${t.live.atName}` : `準點・剛通過 ${t.live.atName}`;
  $('fDelay').className = isTra && t.live && d > 0 ? (d >= 10 ? 'late hard' : 'late') : '';
  if (panelKey !== key + t.next) {
    panelKey = key + t.next;
    $('fStops').innerHTML = t.stops.map((s, i) => {
      const past = i < t.next || t.next < 0, cur = i === t.next;
      const time = i === 0 ? s.dep : s.arr;
      const est = !past && d > 0 ? `<em>${hm(time + d * 60)}</em>` : '';
      return `<li class="${past ? 'past' : ''}${cur ? ' cur' : ''}"><span>${s.name}</span><time>${hm(time)}</time>${est}</li>`;
    }).join('');
    const list = $('fStops'), cur = list.querySelector('.cur'); if (cur) list.scrollTop = cur.offsetTop - list.clientHeight / 2;
    // 在花東線花蓮—壽豐一帶的臺鐵列車，可以直接開遊戲那一段
    const ids = t.stops.map(s => s.id);
    $('fPlay').hidden = !(isTra && ids.includes('7000') && ids.some(x => ['7010', '7020', '7030', '7040', '7050', '7060', '7070', '7080'].includes(x)));
    $('fPlay').href = '/hualien/';
  }
}
function select(t) {
  follow = t; panelKey = '';
  if (t && t.sys !== 'trtc') history.replaceState(null, '', '#' + t.sys + '-' + t.no);
  if (t && view.s < 900) view.s = 1400;
}
function fromHash() {
  if (location.hash === '#taipei') { follow = null; const p = proj(121.53, 25.05); view.x = p[0]; view.y = p[1]; view.s = 5200; return; }
  const m = location.hash.match(/^#(tra|thsr)-(\w+)$/);
  if (!m) return;
  const t = trains[m[1]].find(t => t.no === m[2]);
  if (t) { select(t); if (place(t, nowSec())) { view.x = t.x; view.y = t.y; } }
}

/* ---------- 操作：拖曳、縮放、點選 ---------- */
const ptrs = new Map(); let pinch = 0, moved = false;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.offsetX, e.offsetY]); moved = false; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId);
  if (!p) { hover = hit(e.offsetX, e.offsetY); cv.style.cursor = hover ? 'pointer' : 'grab'; return; }
  const dx = e.offsetX - p[0], dy = e.offsetY - p[1];
  if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
  if (ptrs.size === 1) { if (moved) { view.x -= dx / view.s; view.y -= dy / view.s; if (follow) follow = null; } }
  else if (ptrs.size === 2) {
    ptrs.set(e.pointerId, [e.offsetX, e.offsetY]);
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch); pinch = d; return;
  }
  ptrs.set(e.pointerId, [e.offsetX, e.offsetY]);
});
const up = e => { const was = ptrs.size; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; if (was === 1 && !moved) { const t = hit(e.offsetX, e.offsetY); select(t); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
function zoomAt(sx, sy, k) {
  const [wx, wy] = toWorld(sx, sy);
  view.s = Math.max(120, Math.min(60000, view.s * k));
  if (!follow) { view.x = wx - (sx - W / 2) / view.s; view.y = wy - (sy - H / 2) / view.s; }
}
function hit(sx, sy) {
  let best = null, bd = 16;
  for (const t of shown) { const [x, y] = toScreen(t.x, t.y), d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = t; } }
  return best;
}
$('zin').onclick = () => zoomAt(W / 2, H / 2, 1.6);
$('zout').onclick = () => zoomAt(W / 2, H / 2, 1 / 1.6);
$('zfit').onclick = () => { follow = null; fit(); };
$('ztpe').onclick = () => { location.hash = 'taipei'; fromHash(); };
$('fClose').onclick = () => select(null);
$('fShare').onclick = async () => {
  const url = location.href;
  try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); note('已複製這班車的追蹤連結'); } } catch (e) {}
};
for (const k of ['tra', 'thsr', 'trtc']) $('t-' + k).onchange = e => { show[k] = e.target.checked; if (follow && follow.sys === k && !show[k]) select(null); };
$('find').onsubmit = e => {
  e.preventDefault();
  const q = $('q').value.trim().replace(/^0+(?=\d)/, '');
  const t = trains.tra.find(t => t.no === q) || trains.thsr.find(t => t.no.replace(/^0+/, '') === q);
  if (!t) return note('找不到 ' + q + ' 次（只列今天的車次）');
  if (!place(t, nowSec())) return note(q + ' 次目前不在路上：' + hm(t.stops[0].dep) + ' 從' + t.stops[0].name + '發車');
  show[t.sys] = true; $('t-' + t.sys).checked = true;
  select(t); view.x = t.x; view.y = t.y;
};
addEventListener('resize', () => { resize(); });
addEventListener('hashchange', fromHash);

/* ---------- 啟動 ---------- */
(async () => {
  resize(); fit();
  requestAnimationFrame(frame);
  net = await (await fetch('/live/net.json?v=' + (document.documentElement.dataset.net || ''))).json();
  for (const k of ['tra', 'thsr', 'trtc']) buildGraph(k);
  metroSetup();
  $('loading').hidden = true;
  // 錯開請求：TDX 每秒呼叫次數有限，代理快取還沒資料時一次全打會被擋
  const later = ms => new Promise(r => setTimeout(r, ms));
  await Promise.all([pollTra(), later(400).then(pollMetro), later(800).then(loadTimetables)]);
  later(1500).then(pollAlerts);
  setInterval(() => { if (!document.hidden) pollTra(); }, 30000);
  setInterval(() => { if (!document.hidden) pollMetro(); }, 20000);
  setInterval(() => { if (!document.hidden) pollAlerts(); }, 180000);
})();
})();
