/* live.js — 台灣列車即時動態地圖
   路網（軌道、車站）在 /live/net.json，由 tools/build_live.py 產生。
   即時資料經 rail-api.sectools.tw（TDX 唯讀代理）取得：
   - 臺鐵：每日時刻表 + TrainLiveBoard（進站、停靠或離站回報及誤點分鐘）→ 依「時刻表 + 誤點」推算位置
   - 高鐵：每日時刻表（沒有逐班即時位置，依時刻表推算）＋營運通告
   - 台北捷運：各站進站倒數 → 往回推算列車在哪兩站之間 */
'use strict';
(() => {
// A cached page may predate the language bundle. Keep its original controls usable.
const railLocale=window.railLocale||{lang:'zh-Hant',tr:x=>x,path:x=>x};
const mapText=(zh,en,ja)=>railLocale.lang==='en'?en:railLocale.lang==='ja'?ja:zh;
const {api, serviceDate, dailyRows, timetableSnapshot, timestamp, hm, toSec, tTra, readReports, rank, reportPlace, saveTrain, savedTrains, escapeText} = window.railData;
const $ = id => document.getElementById(id);
const cv = $('trains'), ctx = cv.getContext('2d');
const header = document.querySelector('.bar');
const DPR = () => Math.min(2, window.devicePixelRatio || 1);
const LON0 = 120.95, LAT0 = 23.75, KX = Math.cos(LAT0 * Math.PI / 180);
// 路線計算用的平面座標（經度乘 cos 緯度），畫面上的位置交給地圖投影
const proj = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0)];
const unproj = (x, y) => [x / KX + LON0, LAT0 - y];
const TW = [[119.95, 21.85], [122.05, 25.35]];
let W = 0, H = 0, net = null, follow = null, hover = null, last = 0, map = null;
let chase = false, zoomTo = 0;
const show = { tra: true, thsr: true, trtc: false };
$('t-trtc').checked = false;
/* ---------- 時間（台北時區，當天秒數） ---------- */
const nowSec = () => ((Date.now() / 1000 + 8 * 3600) % 86400);
// 回放：依時刻表看任何時段，可快轉（sim.on 時不套用即時誤點）
const sim = { on: false, base: 0, t0: 0, x: 1 };
function curSec() {
  if (!sim.on) return nowSec();
  const sec = sim.base + (performance.now() - sim.t0) / 1000 * sim.x;
  return sim.lapse ? Math.min(sec, sim.lapse.end) : sec % 86400;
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
  let pts, onTrack = false;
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
    else { onTrack = true; pts = []; for (let u = dst; u !== undefined; u = prev.get(u)) pts.push(g.V[u]); pts.reverse(); }
  }
  let cum = null;
  if (pts) { cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  const r = pts ? { pts, cum, len: cum[cum.length - 1], onTrack } : null;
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
const live = { tra: new Map(), traAt: 0, metro: [], metroAt: 0, alerts: {} };
/* 資料狀態燈：讓使用者知道現在看的是即時、延遲，還是暫時只能依時刻表推算 */
const feed = { tra: 'wait', metro: 'wait', tt: 'wait', ttErrors: {}, lastTraAt: 0 };
// 僅在管理員核實當月訂閱狀態後設定。改為 null 可提前撤下。
// serviceDate() 是台灣日期，期限不含 expires 當天。此狀態不推斷任何個別請求的失敗原因。
const verifiedQuotaMonth = {month:'2026-12', verified:'2026-12-29', expires:'2027-01-01'};
function quotaConfirmed(date = serviceDate()) {
  return !!verifiedQuotaMonth && date.slice(0,7) === verifiedQuotaMonth.month &&
    date >= verifiedQuotaMonth.verified && date < verifiedQuotaMonth.expires;
}
// 本站短期限流、離線等錯誤不屬於 TDX 的回應。
const quotaError = e => e?.reason === 'upstream' && (e.limit || quotaConfirmed());
const railSystems = ['tra', 'thsr'];
const blockedSchedules = (systems = railSystems.filter(sys => show[sys])) =>
  systems.filter(sys => !trains[sys].length && feed.ttErrors[sys]?.reason === 'upstream');
// 代理也會把多種非限流錯誤合併為 upstream。這時不宣稱已確認帳戶餘額。
const unknownOutage = systems => systems.some(sys => !quotaError(feed.ttErrors[sys]));
const outageTitle = mapText('TDX 無法提供時刻表','TDX timetables are unavailable','TDX の時刻表を取得できません');
const outageHint = mapText('上游服務未提供資料，請以營運單位公告為準。','The data provider did not return a timetable. Check the operator’s website.','データ配信に障害が発生しています。運行会社の公式サイトをご確認ください。');
function quotaWording() {
  if (quotaConfirmed()) {
    const date = verifiedQuotaMonth.verified;
    return {
      title:mapText('本站本月的 TDX 免費額度已用完','This month’s free TDX quota is exhausted','今月の TDX 無料利用枠を使い切りました'),
      hint:mapText(`訂閱狀態已於 ${date} 確認，本次資料中斷原因尚未確認。`,
        `Subscription checked on ${date}. The reason for this interruption is unconfirmed.`,
        `${date} に契約状況を確認しました。今回の配信停止の原因は未確認です。`),
    };
  }
  return {
    title:mapText('本站的 TDX 免費額度已達上限', 'This site has reached its free TDX quota', '当サイトの TDX 無料利用上限に達しました'),
    hint:mapText('可能是每分鐘查詢次數已滿，或本月免費額度已用完。','The per-minute or monthly limit may have been reached.','1分間の回数または月間の無料枠の上限に達した可能性があります。'),
  };
}
const supportText = mapText(
  '如果這張地圖曾幫你少等幾分鐘，歡迎小額贊助，幫我們加購 TDX 查詢額度，讓更多人查得到回家的車。謝謝！',
  'If this map has saved you a few minutes, a small donation helps us pay for more TDX queries. Thank you for keeping the map running.',
  'この地図が待ち時間の短縮に役立ったら、少額のご寄付で応援いただけると幸いです。TDX の追加利用料に充てます。ありがとうございます。');
const scheduleImpact = systems => {
  const name = systems.length === 2 ? mapText('臺鐵、高鐵','TRA and THSR','台鉄・台湾高鉄') :
    systems[0] === 'thsr' ? mapText('高鐵','THSR','台湾高鉄') : mapText('臺鐵','TRA','台鉄');
  return mapText(`無法取得${name}今天的時刻表。`, `Today’s ${name} timetable is unavailable.`, `本日の${name}の時刻表を取得できません。`);
};
function quotaImpact() {
  const limited = blockedSchedules();
  if (limited.length) return scheduleImpact(limited);
  if (sim.on) return '';
  if (show.tra && quotaError(feed.traError) && trains.tra.length)
    return mapText('臺鐵誤點暫停更新，位置依時刻表推算。','TRA delays are unavailable. Positions follow the timetable.','台鉄の遅延情報を取得できないため、時刻表から位置を推定しています。');
  if (show.trtc && quotaError(feed.metroError))
    return mapText('台北捷運進站倒數暫停更新。','Taipei Metro arrivals are unavailable.','台北MRTの到着情報を取得できません。');
  return '';
}
function quotaNotice(detail, systems = []) {
  const unknown = unknownOutage(systems);
  const {title:quotaTitle,hint:limitHint} = quotaWording();
  const links = [];
  if (!unknown) links.push(`<a href="https://sectools.tw/support" target="_blank" rel="noopener">${mapText('小額贊助','Donate','寄付する')}</a>`);
  if (systems.includes('tra')) links.push(`<a href="https://www.railway.gov.tw/tra-tip-web/tip/tip001/tip121/query" target="_blank" rel="noopener">${mapText('臺鐵官網','TRA','台鉄公式')}</a>`);
  if (systems.includes('thsr')) links.push(`<a href="https://irs.thsrc.com.tw/IMINT/" target="_blank" rel="noopener">${mapText('高鐵官網','THSR','台湾高鉄公式')}</a>`);
  links.push(`<a href="${railLocale.path('/status/')}">${mapText('服務狀態','Status','稼働状況')}</a>`);
  return `<span class="quota" data-original=""><strong>${unknown ? outageTitle : quotaTitle}</strong><span>${escapeText(detail)} ${unknown ? outageHint : limitHint}</span>${unknown ? '' : '<span class="appeal">'+supportText+'</span>'}<span class="quota-actions">${links.join('')}</span></span>`;
}

// The clock keeps ticking even if the selected networks have no current reports.
// Both buttons and the source list use the same state, independent of UI language.
const statusLabels = {
  live: mapText('即時','Live','ライブ'),
  loading: mapText('連線中','Loading','接続中'),
  replay: mapText('回放','Replay','再生中'),
  estimate: mapText('表定推估','Estimated','時刻表で推定'),
  partial: mapText('部分資料','Partial','一部のみ'),
  stale: mapText('資料延遲','Stale','更新遅れ'),
  unavailable: mapText('資料中斷','Offline','配信停止'),
  disabled: mapText('未選路網','No layers','路線未選択'),
  closed: mapText('已收班','Closed','運行終了'),
};
const sourceTitle = mapText('資料來源與更新時間','Sources and update times','データ提供元と更新時刻');
const sourceName = {
  tra: mapText('臺鐵','TRA','台鉄'),
  thsr: mapText('高鐵','THSR','台湾高鉄'),
  trtc: mapText('台北捷運','Taipei Metro','台北MRT')
};
function sourceState(sys) {
  if (sys === 'trtc') {
    if (sim.on) return 'replay';
    if (feed.metro === 'wait' && navigator.onLine) return 'loading';
    if (feed.metro !== 'ok' || !navigator.onLine || !live.metro.length) return 'unavailable';
    if (metroClosed()) return 'closed';
    const now = Date.now();
    return live.metro.some(row => row.StationID && metroSeconds(row,now) != null) ? 'live' : 'unavailable';
  }
  if (!(sim.sample || trains)[sys].length)
    return feed.ttErrors[sys] || feed.tt === 'down' ? 'unavailable' : 'loading';
  if (sim.on) return 'replay';
  if (sys === 'thsr') return 'estimate';
  if (feed.tra === 'wait' && navigator.onLine) return 'loading';
  if ((!navigator.onLine && live.tra.size) || feed.tra === 'stale' || (live.traAt && !window.railData.fresh(live.traAt))) return 'stale';
  return feed.tra === 'ok' && live.tra.size && navigator.onLine ? 'live' : 'estimate';
}
function mapState(sources) {
  if (sim.on) return 'replay';
  if (!sources.length) return 'disabled';
  const states = sources.map(s => s.state);
  if (states.includes('loading')) return 'loading';
  if (states.includes('unavailable')) return states.every(s => s === 'unavailable') ? 'unavailable' : 'partial';
  if (states.includes('stale')) return states.includes('live') ? 'partial' : 'stale';
  // THSR only offers a timetable. Its normal mode doesn't signal a failure.
  if (states.includes('live')) return sources.some(s => s.sys === 'tra' && s.state === 'estimate') ? 'partial' : 'live';
  return states.includes('estimate') ? 'estimate' : 'closed';
}
function sourceDetail({sys, state}) {
  const date = sim.sample?.date || ttDay;
  if (state === 'loading') return mapText('正在取得資料…','Fetching data…','データを取得中…');
  if (state === 'unavailable') return sys === 'trtc'
    ? mapText('暫無進站倒數，稍後自動重試。','No arrivals yet. Retrying automatically.','到着情報を自動で再取得します。')
    : mapText('無法取得時刻表，稍後自動重試。','Timetable unavailable. Retrying automatically.','時刻表を自動で再取得します。');
  if (state === 'closed') return mapText('今日營運已結束。','Service has ended for today.','本日の運行は終了しました。');
  if (state === 'replay') return sys === 'trtc'
    ? mapText('回放時隱藏捷運。','Metro is hidden during replay.','再生中はMRTを表示しません。')
    : date + mapText(' 時刻表，不含即時誤點。',' timetable without live delays.',' の時刻表。遅延は反映されません。');
  if (sys === 'thsr') return date + mapText(' 時刻表，未包含誤點。',' timetable without delay reports.',' の時刻表。遅延は反映されません。');
  if (state === 'estimate') return mapText('暫無誤點回報，位置依時刻表推算。','No delay reports. Positions follow the timetable.','遅延情報がないため、時刻表から位置を推定しています。');
  if (state === 'stale' && !navigator.onLine && live.tra.size)
    return mapText('目前離線，顯示最近一次誤點回報。','Offline. Showing the last delay reports.','オフラインのため、直近の遅延情報を表示しています。');
  if (state === 'stale') return mapText('誤點回報已過期，改依時刻表推算。','Delay reports expired. Positions follow the timetable.','遅延情報の期限切れのため、時刻表から位置を推定しています。');
  return sys === 'tra'
    ? mapText('依時刻表與誤點回報推算位置。','Positions use the timetable and reported delays.','時刻表と遅延情報から位置を推定しています。')
    : mapText('依各站進站倒數推算位置。','Positions use station arrival estimates.','各駅の到着予測から位置を推定しています。');
}
function sourceCaption({sys,state}) {
  const label = statusLabels[state];
  const stamp = sys === 'tra' ? live.traAt || feed.lastTraAt : live.metroAt;
  if (!stamp || !['live','stale'].includes(state)) return label;
  const day = new Date(stamp + 28800000).toISOString().slice(0,10);
  return label + ' · ' + (day === serviceDate() ? '' : day + ' ') + window.railData.localTime(stamp);
}
function renderSources() {
  const rows = feed.sources.map(source => `<li data-state="${source.state}"><strong>${sourceName[source.sys]}</strong>
    <b>${sourceCaption(source)}</b><p>${escapeText(sourceDetail(source))}</p></li>`);
  $('sourceList').innerHTML = rows.join('') || '<li>' + mapText('請在圖層選擇要看的路網。','Select a network under Layers.','レイヤーで路線を選択してください。') + '</li>';
}
function openSources() {
  let dialog = $('liveSources');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'liveSources';
    dialog.dataset.original = '';
    dialog.setAttribute('aria-labelledby','sourceTitle');
    dialog.innerHTML = `<div><header><h2 id="sourceTitle">${sourceTitle}</h2>
      <button id="sourceClose" type="button" autofocus aria-label="${mapText('關閉','Close','閉じる')}">×</button></header>
      <small>TDX · ${mapText('台北時間','Taipei time','台北時間')} (UTC+8)</small>
      <ul id="sourceList" data-original></ul>
      <a href="${railLocale.path('/status/')}">${mapText('查看營運與服務狀態','Check service status','運行・配信状況を見る')} →</a></div>`;
    document.body.append(dialog);
    $('sourceClose').onclick = () => dialog.close();
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.onkeydown = e => e.stopPropagation();
  }
  if (!feed.sources) feedUI();
  renderSources();
  dialog.showModal();
  if (feed.tt === 'down' && !blockedSchedules().some(sys => quotaError(feed.ttErrors[sys]))) loadTimetables();
}
function feedUI() {
  const el = $('feed'), timeline = $('tLive');
  feed.sources = Object.keys(show).filter(sys => show[sys]).map(sys => ({sys,state:sourceState(sys)}));
  const state = mapState(feed.sources);
  const cls = {live:'ok', replay:'sim', unavailable:'bad', partial:'warn', stale:'warn', estimate:'warn'}[state] || 'wait';
  const quota = quotaImpact(), unknown = unknownOutage(blockedSchedules());
  const label = quota && state === 'unavailable'
    ? unknown ? mapText('班表中斷','No schedule','時刻表なし') : mapText('額度受限','TDX limit','上限到達')
    : statusLabels[state];
  const tip = label + ' · ' + sourceTitle;
  const reports = feed.sources.filter(s => s.state === 'live' || s.state === 'stale');
  $('updated').textContent = reports.map(s => sourceName[s.sys] + ' ' + sourceCaption(s)).join(' / ') || label;
  el.className = 'feed ' + cls;
  el.querySelector('span').textContent = label;
  el.hidden = false;
  el.dataset.tip = quota ? (unknown ? quota + ' ' + outageHint : quotaWording().title + ' · ' + quota) : tip;
  timeline.classList.toggle('on',state === 'live');
  timeline.textContent = sim.on ? mapText('回到現在','Now','現在に戻る') : statusLabels[state];
  for (const button of [el,timeline]) {
    button.dataset.state = state;
    const back = button === timeline && sim.on;
    button.title = back ? timeline.textContent : button.textContent + ' · ' + sourceTitle;
    button.setAttribute('aria-label',button.title);
    if (back) button.removeAttribute('aria-haspopup');
    else button.setAttribute('aria-haspopup','dialog');
  }
  if ($('liveSources')?.open) renderSources();
  showAlerts();
}

let ttTimer, ttBusy = false, example = null, ttDay = serviceDate(), noticeActive = quotaConfirmed(ttDay);
const unpack = (sys,records,previous=false) => window.railData.unpack(sys,records,id=>net.st[sys][id]?.[0] || id,previous);
// Keep the service days independent. Replay and explicit daytime trip searches
// still use the complete timetable that starts today. Do not fold tonight's
// post-midnight stops back into this morning's map.
const nightRuns = {tra:[], thsr:[]}, morningTables = {}, nightUnavailable = {};
function mapTable(sys, at=curSec()) {
  const today = trains[sys];
  if (sim.on || at>=14400 || !window.railData.beforeDawn() || !nightRuns[sys]) return today;
  const prior = nightRuns[sys], reports = live.tra, minute = Math.floor(nowSec()/60);
  const old = morningTables[sys];
  if (old?.today===today && old.prior===prior && old.reports===reports && old.minute===minute) return old.rows;
  // Morning connections look ahead up to six hours. Anything starting at
  // noon or later belongs to a later search, never to yesterday's service.
  const rows = today.filter(t=>t.stops[0].dep<43200);
  for (const t of prior) {
    const delay = sys==='tra' ? reports.get(t.no)?.delay || 0 : 0;
    if (t.stops.at(-1).arr+delay*60>=minute*60-120) rows.push(t);
  }
  morningTables[sys] = {today,prior,reports,minute,rows};
  return rows;
}
const trainHash = t => t.sys+'-'+t.no+(t.previous ? '@'+window.railData.previousDate() : '');
const trainPattern = /^#(tra|thsr)-(\d{1,6})(?:@(\d{4}-\d\d-\d\d))?$/;
function checkServiceDay() {
  // Also expire an open notice if the tab was left in timetable replay.
  const active = quotaConfirmed();
  if (active !== noticeActive) {
    noticeActive = active;
    boardT = 0; lateT = -Infinity;
    feedUI();
    if (tab === 'trip' && $('tripOut').querySelector('.quota')) runTrip();
  }
  if (sim.on || ttBusy || ttDay === serviceDate()) return;
  ttDay = serviceDate();
  trains.tra = []; trains.thsr = []; nightRuns.tra = []; nightRuns.thsr = [];
  feed.ttErrors = {}; board.connection = null;
  live.tra.clear(); live.traAt = 0;
  if (follow && follow.sys !== 'trtc') select(null);
  boardT = 0; lateT = -Infinity;
  feed.tt = 'wait';
  feedUI();
  loadTimetables();
}
async function loadTimetables(ttTry = 0) {
  if (ttBusy) return;
  if (document.hidden) {
    document.addEventListener('visibilitychange', () => loadTimetables(ttTry), {once:true});
    return;
  }
  if (ttTry && (sim.on || !navigator.onLine)) {
    ttTimer = setTimeout(() => loadTimetables(ttTry), 30000);
    return;
  }
  clearTimeout(ttTimer); ttBusy = true;
  if (feed.tt === 'down' && !blockedSchedules().length) feed.tt = 'wait';
  const missing = ['tra','thsr'].filter(sys => show[sys] && !trains[sys].length);
  let fail;
  const retries = {};
  // During a recovery publish the timetable and clear its old outage notice
  // together. On the initial load show each operator as soon as it arrives.
  const incoming = ttTry ? {} : trains;
  // Only stagger remote timetable requests. Reading the day's local cache or
  // the shared snapshot should never hold back the other operator.
  let fetching = false;
  async function beforeFetch(sys) {
    if (fetching) await new Promise(resolve => setTimeout(resolve,650));
    fetching = true;
    if (!show[sys] || document.hidden) throw new Error('inactive');
  }
  try {
    await Promise.all(missing.map(async sys => {
      if (!show[sys] || document.hidden) return;
      const overnight = window.railData.overnightRows(sys).then(rows=>{
        if (rows) nightRuns[sys] = unpack(sys,rows,true);
        nightUnavailable[sys] = false;
      }).catch(()=>{nightUnavailable[sys] = true;});
      try { incoming[sys] = unpack(sys,await dailyRows(sys,()=>beforeFetch(sys))); }
      catch (e) {
        if (!show[sys] || document.hidden) return;
        fail = feed.ttErrors[sys] = e; retries[sys] = e.retryAt || 0;
        return;
      }
      finally { await overnight; }
      if (!ttTry && !matches.hidden && missing.some(k=>!trains[k].length)) suggest();
    }));
    if (fail) {
      try {
        const snapshot = await timetableSnapshot();
        // Older files can only be played explicitly, with their original date.
        if (!/^\d{4}-\d{2}-\d{2}$/.test(snapshot.date) || snapshot.date > serviceDate() ||
            !railSystems.every(sys => Array.isArray(snapshot[sys]) && snapshot[sys].length)) throw Error('invalid timetable snapshot');
        example = snapshot;
        if (example.date === serviceDate()) {
          for (const sys of missing) if (!incoming[sys]?.length) incoming[sys] = unpack(sys, example[sys]);
        }
      } catch {}
    }
  } finally { ttBusy = false; }
  if (ttTry) Object.assign(trains,incoming);
  for (const sys of missing) if (trains[sys].length) delete feed.ttErrors[sys];
  feed.tt = trains.tra.length || trains.thsr.length ? 'ok' : 'down';
  const absent = ['tra','thsr'].filter(sys => show[sys] && !trains[sys].length);
  if (absent.length && !fail) {
    ttTimer = setTimeout(() => loadTimetables(ttTry),1000);
    return;
  }
  if (fail) {
    if (absent.length) {
      if (!blockedSchedules().length) note((fail.limit ? '資料服務已達流量上限，' : '') + absent.map(sysLabel).join('、') + '時刻表暫時讀不到，稍後會重試');
      const backoff = Math.min(300000, (fail.limit ? 120000 : 60000) * (ttTry + 1));
      const retry = Math.min(...absent.map(sys => retries[sys] || 0)) - Date.now();
      ttTimer = setTimeout(() => loadTimetables(ttTry + 1), Math.min(2147483647, Math.max(backoff,retry)));
    } else note('使用今天已儲存的時刻表');
  }
  feedUI();
  if (sim.sample) return;
  boardT = 0; lateT = -Infinity;
  if (ttTry && !fail) note('時刻表已恢復');
  // 班表重試不可重開使用者已關閉的捷運圖層，或覆蓋手動調整的車站篩選。
  if (!ttTry || trainPattern.test(location.hash) && !follow) fromHash();
  else if (board.sys) { boardT = 0; renderBoard(); }
  recentUI();
  if (document.activeElement === input && !matches.hidden) suggest();
  const qs = new URLSearchParams(location.search);
  // 靜態路線頁的地圖連結與分享連結都使用同一組起訖站參數。
  const tp = [qs.get('from'), qs.get('to')];
  if (tp[0] && tp[1] && !location.hash && (!ttTry || tab === 'trip' &&
      $('tFrom').value === railLocale.tr(tp[0]) && $('tTo').value === railLocale.tr(tp[1]))) {
    const time = qs.get('depart');
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) $('tWhen').value = time;
    $('tFrom').value = railLocale.tr(tp[0]); $('tTo').value = railLocale.tr(tp[1]); setTab('trip');
    runTrip();
  } else if ($('tripOut').querySelector('.quota') && tab === 'trip') {
    runTrip();
  }
  if (tripWaiting && tab === 'trip') runTrip();
}
async function pollTra() {
  let retryAt = 0;
  try {
    const {stamp,rows,stale} = await readReports();
    recordChanges(live.tra,rows);
    live.tra = rows;
    live.traAt = stale ? 0 : stamp;
    feed.traError = null;
    const was = feed.tra;
    feed.tra = !stamp ? 'down' : stale ? 'stale' : 'ok';
    feed.lastTraAt = stamp > 0 && (!stale || Date.now() - stamp >= 300000) ? stamp : 0;
    if (was === 'down' && feed.tra==='ok' && rows.size) note('即時資料已恢復');
  } catch (e) {
    retryAt = e.retryAt;
    if (feed.tra !== 'down' && !quotaError(e) && trains.tra.length) note(e.limit ? '即時資料的呼叫次數暫時達到上限，先依時刻表推算位置' : '臺鐵即時資料暫時讀不到，先依時刻表推算位置');
    feed.tra = 'down'; feed.traError = e;
    // Do not leave old delays applied while reporting a timetable-only estimate.
    live.tra = new Map(); live.traAt = 0;
  }
  boardT = panelT = 0;
  lateT=-Infinity;
  feedUI();
  // 從榜單開啟晚點列車時，先取得回報再定位，避免因表訂已抵達而自動跳入回放。
  if (feed.tra === 'ok' && live.traAt) window.liveTrends?.record(live.tra, live.traAt);
  if(!sim.on && !follow && !ttBusy && trainPattern.exec(location.hash)?.[1]==='tra') fromHash();
  return retryAt;
}
async function pollMetro() {
  let retryAt = 0;
  try {
    const metro = await api('/v2/Rail/Metro/LiveBoard/TRTC');
    const now = Date.now();
    const current = metro.filter(row => {
      const at = row.reportedAt = timestamp(row.UpdateTime);
      return at > now - 180000 && at <= now + 120000;
    });
    if (!current.length) throw new Error('expired metro estimates');
    live.metro = current; live.metroAt = Math.max(...current.map(b => b.reportedAt)); feed.metro = 'ok';
    feed.metroError = null;
  }
  catch (e) {
    retryAt = e.retryAt;
    feed.metro = 'down'; feed.metroError = e;
    if (Date.now() - live.metroAt > 3 * 60e3) live.metro = [];   // 進站倒數過期就不畫捷運，免得亂跑
  }
  if (board.sys === 'trtc') boardT = 0;
  feedUI();
  return retryAt;
}
function previewTime(sample) {
  const previous = {...sim};
  if (sample) sim.sample = {date:example.date, tra:unpack('tra', example.tra), thsr:unpack('thsr', example.thsr)};
  setSim(7.5 * 3600, 10);
  return () => { delete sim.sample; Object.assign(sim, previous); statT = boardT = 0; timeUI(); feedUI(); };
}
function startExample() {
  if (!example || window.liveFilm.active) return;
  window.liveFilm.start();
  const restore = previewTime(true);
  // The film owns both the Escape key and its Exit button. Restore the
  // previous clock on any exit without changing today's train arrays.
  const exit = new MutationObserver(() => {
    if (window.liveFilm.active) return;
    exit.disconnect();
    restore();
  });
  exit.observe(document.body,{attributes:true,attributeFilter:['class']});
}
function healthCard(detail, systems) {
  const outage = unknownOutage(systems);
  const heading = outage ? mapText('班表中斷','No schedule','時刻表なし') :
    quotaConfirmed() ? mapText('本月額度用完','Quota used up','今月の枠終了') :
    mapText('TDX 免費額度受限','TDX limit','TDX 利用上限');
  const date = example && example.date < serviceDate() && systems.length ? example.date : '';
  const watch = date ? mapText(`${date} 回放`,`Replay ${date}`,`${date} 再生`) : '';
  const button = watch && window.liveFilm ?
    `<button type="button" class="health-example" title="${mapText('範例電影回放','Sample movie replay','サンプル映像を再生')}">${watch}</button>` : '';
  return `<span class="health-card" data-original=""><span class="health-row"><button type="button" class="health-toggle" aria-expanded="false">${heading}</button>${button}</span>`+
    `<span class="health-body" hidden>${quotaNotice(detail,systems)}</span></span>`;
}
function renderHealth(el, html) {
  if (!el || el.healthContent === html) return;
  el.healthContent = html;
  const expanded = !!el.querySelector('.health-toggle[aria-expanded=true]');
  el.innerHTML = html;
  const button = el.querySelector('.health-toggle');
  if (!button) return;
  const details = el.querySelector('.health-body');
  function toggle(value) {
    button.setAttribute('aria-expanded',String(value));
    details.hidden = !value;
  }
  toggle(expanded);
  button.onclick = () => toggle(details.hidden);
  const replay = el.querySelector('.health-example');
  if (replay) replay.onclick = startExample;
}
function showAlerts() {
  const msgs = sim.on ? [] : ['tra','thsr'].flatMap(sys => show[sys] && live.alerts[sys] || []);
  const el = $('alerts'), detail = sim.sample ? '' : quotaImpact();
  const html = detail ? healthCard(detail, blockedSchedules()) : '';
  // 保留焦點與讀屏位置，避免每次輪詢都重建贊助連結。
  const content = [html, ...msgs.map(escapeText)].filter(Boolean).join('　');
  renderHealth(el,content);
  el.hidden = !content;
  renderHealth($('quotaInfo'),html);
}
async function pollAlerts(sys) {
  try {
    const data = await api(sys === 'tra' ? '/v3/Rail/TRA/Alert' : '/v2/Rail/THSR/AlertInfo');
    live.alerts[sys] = (data.Alerts || data).filter(x => x.Title && !/正常/.test(x.Title))
      .slice(0,3).map(x => sysLabel(sys) + '：' + x.Title);
  } catch (e) {
    delete live.alerts[sys];
    return e.retryAt;
  } finally { showAlerts(); }
}
function note(t,duration=6000) { const el = $('note'); el.textContent = t; el.hidden = false; clearTimeout(note.t); note.t = setTimeout(() => el.hidden = true, duration); }

/* ---------- 位置推算 ---------- */
function progress(t, sec, s = t.stops) {   // 依時間找所在區段：{i, f}（i 站停靠中 f=-1；i→i+1 行駛中 f∈(0,1)）
  const n = s.length;
  for (const tt of sim.lapse ? [sec] : [sec, sec + 86400]) {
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
// One prediction per train/report pair. The original timetable remains intact
// for replay, crossed-out times and expiry. Times may extend past 24:00.
const predictions = new WeakMap();
function prediction(t, report) {
  const cached = predictions.get(t);
  if (cached?.report === report) return cached;
  const k = report.at ? t.stops.findIndex(s=>s.id===report.at) : -1;
  const delay = report.delay * 60;
  const sec = (report.time / 1000 + 28800) % 86400;
  let at = sec, stops = t.stops;
  if (k >= 0) {
    const expected = t.stops[k].dep + delay;
    at += Math.round((expected - at) / 86400) * 86400;
  }
  // A train still approaching or dwelling cannot already have departed.
  // Constrain only what was observed. Later dwell time can absorb the extra
  // wait. A departure update is not an actual departure timestamp.
  const approaching = report.status === 0, dwelling = report.status === 1;
  const floor = Math.ceil(at / 60) * 60;
  const adjust = k >= 0 && (approaching || dwelling) &&
    at > t.stops[k][approaching ? 'arr' : 'dep'] + delay;
  if (delay || adjust) {
    let extra = 0;
    stops = t.stops.map((s,i) => {
      let arr = s.arr + delay + extra, dep = s.dep + delay;
      if (adjust && k === i) {
        if (approaching) arr = floor;
        else dep = floor;
      }
      dep = Math.max(arr,dep);
      extra = dep - s.dep - delay;
      return {arr,dep};
    });
  }
  const result = {report,stops,k,at};
  // A newer feed timestamp for the same pass is not a second passage.
  // Keep the first anchor until the station, delay or report freshness changes.
  if (cached?.point && cached.report.at === report.at && report.status === 2 &&
      cached.report.delay === report.delay && report.time >= cached.report.time &&
      report.time - cached.report.time < 300000) result.point = cached.point;
  predictions.set(t,result);
  return result;
}
function estimatedStops(t, report) {
  return report ? prediction(t,report).stops : t.stops;
}
// An express can report passing a station it does not serve. Project that
// station onto the actual track of the reported leg, never a fallback chord
// or a distant parallel line. Compute once, outside subsequent render frames.
function passPoint(t, plan) {
  const {at,stops,report} = plan;
  const observed = progress(t,at,stops);
  if (!observed || observed.f < 0) return null;
  const i = observed.i, q = stPos(t.sys,report.at);
  if (!q) return null;
  const track = path(t.sys,t.stops[i].id,t.stops[i+1].id);
  if (!track?.onTrack || !track.len) return null;
  let best = (350 / 111000) ** 2, fraction;
  for (let j = 1; j < track.pts.length; j++) {
    const a = track.pts[j-1], b = track.pts[j];
    const x = b[0]-a[0], y = b[1]-a[1], len2 = x*x+y*y;
    if (!len2) continue;
    const u = Math.max(0,Math.min(1,((q[0]-a[0])*x+(q[1]-a[1])*y)/len2));
    const dist = (q[0]-a[0]-x*u)**2+(q[1]-a[1]-y*u)**2;
    if (dist >= best) continue;
    best = dist;
    fraction = (track.cum[j-1]+u*(track.cum[j]-track.cum[j-1]))/track.len;
  }
  if (!(fraction > 0 && fraction < 1)) return null;
  // Generous plausibility guard for a mismatched timestamp or route. Avoid
  // racing across tens of kilometres in the final seconds of a leg.
  const remainingMetres = (1-fraction)*track.len*111000;
  if (remainingMetres > (stops[i+1].arr-observed.t)*200/3.6) return null;
  return {i, fraction, time:observed.t, end:stops[i+1].arr};
}
// TrainStationStatus: 0 approaching, 1 at the platform, 2 departed.
function reportedProgress(t, now, report) {
  if (!report) return progress(t,now);
  const plan = prediction(t,report), k = plan.k;
  const pr = progress(t,now,plan.stops);
  if (!pr) return null;
  const clock = pr.t;
  pr.t -= report.delay * 60;
  if (!report.at || report.status == null) return pr;
  if (k < 0 && report.status === 2 && Number.isFinite(plan.at)) {
    if (plan.point === undefined) plan.point = passPoint(t,plan);
    const point = plan.point;
    if (point && point.i === pr.i && pr.f >= 0 && clock >= point.time) {
      const remaining = (point.end-clock)/(point.end-point.time);
      pr.fraction = 1 - (1-point.fraction)*remaining;
    }
    return pr;
  }
  if (k<pr.i || (k===pr.i && pr.f>=0)) return pr;
  if (!k && clock < plan.stops[0].dep) return pr;
  if (report.status===0 && k>0) {
    if (k===pr.i || (k===pr.i+1 && pr.f>=0)) return pr;
    return {i:k-1, f:1, t:pr.t};
  }
  const departed = report.status===2 && k<t.stops.length-1;
  return {i:k, f:departed ? 0 : -1, t:pr.t};
}
function place(t, now) {
  const L = t.sys === 'tra' && !sim.on ? live.tra.get(t.no) : null;
  t.live = L || null;
  t.delay = L ? L.delay : 0;
  const pr = reportedProgress(t, now, L);
  if (!pr) return false;
  t.pr = pr;
  t.fraction = pr.f < 0 ? 0 : pr.fraction ?? ease(pr.f);
  let p;
  if (pr.f < 0) { const q = stPos(t.sys, t.stops[pr.i].id); p = q && { x: q[0], y: q[1], ang: t.ang || 0 }; }
  else p = along(path(t.sys, t.stops[pr.i].id, t.stops[pr.i + 1].id), t.fraction);
  if (!p) return false;
  t.x = p.x; t.y = p.y; t.ang = p.ang; t.moving = pr.f >= 0;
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
// All metro views count from the source timestamp. Retire an "arriving"
// train after one minute instead of pinning it here until the feed expires.
function metroSeconds(row, now) {
  const age = Math.max(0,(now - row.reportedAt)/1000);
  if (!(age < 180) || !Number.isFinite(row.EstimateTime) || row.EstimateTime < 0 ||
      (row.ServiceStatus != null && row.ServiceStatus !== 0)) return null;
  const remaining = row.EstimateTime * 60 - age;
  return remaining <= -60 ? null : Math.max(0,remaining);
}
function metroTrains() {
  const out = [];
  const now = Date.now();
  for (const b of live.metro) {
    const seconds = metroSeconds(b,now);
    if (seconds == null || !b.DestinationStationName?.Zh_tw || !b.StationName?.Zh_tw) continue;
    const k = b.StationID, d = b.DestinationStationID || b.DestinationStaionID, line = b.LineID;
    const codes = net.metro.lines[line];
    if (!Array.isArray(codes) || k === d || !codes.includes(k) || !codes.includes(d)) continue;
    const idx = id => codes.indexOf(id);
    const up = idx(d) > idx(k);
    let r = metroRoutes.find(r => r.line === line && r.stops.indexOf(k) > 0 && r.stops.indexOf(d) > r.stops.indexOf(k));
    if (!r) r = metroRoutes.find(r => r.line === line && r.stops.indexOf(k) > 0 && (idx(r.stops[r.stops.length - 1]) > idx(r.stops[0])) === up);
    if (!r) continue;
    let rem = seconds, i = r.stops.indexOf(k);
    let pos = null, curve, fraction;
    while (i > 0) {
      const run = r.run[i - 1];
      if (rem <= run) {
        curve = path('trtc', r.stops[i - 1], r.stops[i]);
        fraction = ease(1 - rem / run);
        pos = along(curve, fraction); break;
      }
      rem -= run;
      const dw = r.dwell[i - 1] || 25;
      if (rem <= dw) { const q = stPos('trtc', r.stops[i - 1]); pos = q && { x: q[0], y: q[1], ang: 0 }; i--; break; }
      rem -= dw; i--;
    }
    if (!pos) continue;
    const leg = curve ? i-1 : i;
    const segment = r.stops.indexOf(d)>leg ? r.stops.slice(leg,leg+2) : null;
    // The reporting board may be several stations ahead. The tracked train
    // shows its immediate next stop, including any remaining platform time.
    const next = r.stops[leg+1], eta = Math.ceil((rem + (curve ? 0 : r.run[leg]))/60);
    const nextName = net.st.trtc[next]?.[0] || (next === k ? b.StationName.Zh_tw : next);
    out.push({sys:'trtc', line, dest:d, destName:b.DestinationStationName.Zh_tw, next, nextName, eta,
      boardSeconds:seconds, x:pos.x, y:pos.y, ang:pos.ang, id:line+d, curve, fraction, segment});
  }
  // 同一班車會出現在好幾站的看板上：同線同目的地、相距很近的合成一班（留下最接近的那筆）
  const keep = [];
  out.sort((a, b) => a.boardSeconds - b.boardSeconds);
  for (const t of out) if (!keep.some(o => o.line === t.line && o.dest === t.dest && Math.hypot(o.x - t.x, o.y - t.y) < 0.004)) keep.push(t);
  return keep;
}

/* ---------- 地圖（MapLibre + OpenFreeMap 底圖），列車畫在上層畫布 ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pxPerDeg = () => 512 * Math.pow(2, map.getZoom()) / 360;   // 跟舊版縮放門檻對應
function toScreen(x, y) { const p = map.project(unproj(x, y)); return [p.x, p.y]; }
function resize() {
  W = cv.clientWidth; H = cv.clientHeight;
  if (sim.on) feedUI();
  // Assigning even the same value clears the backing store on mobile rotation.
  const w = Math.floor(W * DPR()), h = Math.floor(H * DPR());
  if (cv.width !== w) cv.width = w;
  if (cv.height !== h) cv.height = h;
}
function overviewPadding() {
  if (innerWidth > 760) return {top:innerWidth < 1180 && innerHeight > 550 ? 180 : 100,bottom:85,left:$('side').offsetWidth + 24,right:60};
  if (innerHeight <= 500) return {top:95, bottom:75, left:$('side').offsetWidth, right:115};
  return {top:header.offsetHeight + 58, bottom:145, left:railLocale.lang === 'en' ? 54 : 18, right:44};
}
const fit = () => map.fitBounds(TW, {padding:overviewPadding(), duration:800});
/* 錨定廣告會貼在螢幕上緣或下緣。地圖區跟著縮短，按鈕都留在廣告外面，收起廣告就恢復 */
const AD_HANDLE = 26;   // 廣告上方收合鈕的高度
function adSpace() {
  let space = 0;
  for (const ad of document.querySelectorAll('ins[data-anchor-status]')) {
    const r = ad.getBoundingClientRect();
    if (!r.width || !r.height || r.height > innerHeight * .8) continue;
    const seen = r.top + r.height / 2 > innerHeight / 2 ? innerHeight - r.top : r.bottom;
    if (seen > -4) space = Math.max(space, seen + AD_HANDLE);
  }
  return Math.round(space);
}
let adShown = 0;
function yieldToAd() {
  const space = adSpace();
  if (space === adShown) return;
  // 還停在全台畫面的人，縮短後重新對齊
  const wide = map?.loaded && !follow && !board.sys && (() => {
    const home = map.cameraForBounds(TW, {padding:overviewPadding()}), a = home && map.project(home.center), b = map.project(map.getCenter());
    return a && Math.abs(home.zoom - map.getZoom()) < .1 && Math.hypot(a.x - b.x, a.y - b.y) < 30;
  })();
  adShown = space;
  document.documentElement.style.setProperty('--ad', space + 'px');
  document.body.classList.toggle('has-ad', space > 0);
  if (!map) return;
  map.resize();
  if (wide) fit();
}
{
  let timers = [];
  const check = () => { timers.forEach(clearTimeout); timers = [0,350,900].map(ms => setTimeout(yieldToAd, ms)); };   // 廣告滑入滑出需要一點時間
  const watched = new WeakSet();
  const look = () => {
    for (const ad of document.querySelectorAll('ins.adsbygoogle')) if (!watched.has(ad)) {
      watched.add(ad);
      new MutationObserver(check).observe(ad, {attributes:true, attributeFilter:['style','data-anchor-status']});
      ad.addEventListener('transitionend', check);
      check();
    }
  };
  // 廣告程式把錨定廣告放在 html 或 body 底下
  for (const root of [document.documentElement, document.body]) new MutationObserver(look).observe(root, {childList:true});
  addEventListener('resize', check); look();
  setInterval(() => { if (adShown) yieldToAd(); }, 1000);
}
function netGeo() {
  const line = (key, filter) => {
    const g = net.sys[key], f = [];
    for (let i = 0; i < g.E.length; i += 2) if (!filter || filter(i / 2)) f.push([g.V[g.E[i]], g.V[g.E[i + 1]]]);
    return f;
  };
  const feats = [
    { type: 'Feature', properties: { sys: 'tra', c: '#7d8898' }, geometry: { type: 'MultiLineString', coordinates: line('tra') } },
    { type: 'Feature', properties: { sys: 'thsr', c: '#f08a2e' }, geometry: { type: 'MultiLineString', coordinates: line('thsr') } },
  ];
  for (const [id, c] of Object.entries(net.metro.colors))
    feats.push({ type: 'Feature', properties: { sys: 'trtc', c }, geometry: { type: 'MultiLineString', coordinates: line('trtc', i => net.sys.trtc.C[i] === id) } });
  const st = [];
  for (const key of ['tra', 'thsr', 'trtc']) for (const [id, v] of Object.entries(net.st[key]))
    st.push({ type: 'Feature', properties: { sys: key, id, name: stationLabel(v) }, geometry: { type: 'Point', coordinates: [v[3], v[4]] } });
  return [{ type: 'FeatureCollection', features: feats }, { type: 'FeatureCollection', features: st }];
}
// 看全台時只標主要車站，名字離開軌道與誤點圈：[站碼, 文字對齊的錨點, 橫移, 縱移, 開始顯示的縮放層級]
const HUBS = [['1000','bottom',.4,-1.7,5],['1210','right',-1.7,-.2,5],['3300','right',-2.6,0,5],['4080','right',-2.2,0,5],['4220','right',-1.8,0,5],
  ['4400','right',-1.8,.2,5],['6000','left',1.7,.2,5],['7000','left',1.7,0,5],['7190','left',1.7,0,5],['0900','bottom',.6,-1.4,8],['1080','right',-1.9,-.6,8],
  ['3160','right',-1.9,0,8],['3360','right',-1.9,0,8],['3470','left',2,0,8],['5000','left',1.7,-.4,8],['6110','left',1.7,0,8],['5120','right',-1.7,0,8]];
const hubGeo = () => ({type:'FeatureCollection', features:HUBS.filter(([id]) => net.st.tra[id]).map(([id,anchor,,,z]) => {
  const v = net.st.tra[id];
  return {type:'Feature', properties:{id, name:stationLabel(v), z, anchor}, geometry:{type:'Point', coordinates:[v[3],v[4]]}};
})});
/* 底圖：自己配色的 OpenMapTiles 樣式（OpenFreeMap 向量圖磚，免金鑰）
   深色走藍綠夜景、淺色走紙感；鐵道由我們自己的圖層畫在最上面 */
const PAL = {
  // 深色：夜間調度台的石墨藍黑，道路壓暗，讓軌道與列車當主角
  dark: { bg: '#10141b', res: '#131821', park: '#121b1a', wood: '#111917', water: '#080b10', river: '#0c1119',
    bld: '#181e28', bld3: '#1c2330', minor: '#1a202a', major: '#232b37', majorCase: '#0d1117', moto: '#34302b', motoCase: '#14130f',
    rail: '#2a313c', city: '#f1f3f6', town: '#c2c9d3', vill: '#8d97a5', road: '#7a8492', poi: '#b8a37a', transit: '#ffc46b',
    halo: '#0c1016', water_t: '#4f6378', bound: '#3a4352', sky: '#0c1016', horizon: '#1d2430' },
  // 淺色：印刷時刻表的米白紙感
  light: { bg: '#f2efe8', res: '#ece8df', park: '#dfe6d3', wood: '#dbe3ce', water: '#c4d6e0', river: '#b8cdd9',
    bld: '#e4dfd4', bld3: '#e9e4d9', minor: '#ffffff', major: '#ffffff', majorCase: '#dcd5c8', moto: '#f3dfbb', motoCase: '#dcc39a',
    rail: '#c9c2b5', city: '#1a1f26', town: '#39414b', vill: '#66707b', road: '#7a7f86', poi: '#8b6a2b', transit: '#b05f00',
    halo: '#fbf9f4', water_t: '#56778a', bound: '#b4ada0', sky: '#e7e9ea', horizon: '#f6f3ec' },
};
const NAME = ['coalesce', ...(railLocale.lang==='en'?[['get','name:en'],['get','name:latin']]:railLocale.lang==='ja'?[['get','name:ja']]:[]), ['get', 'name:zh-Hant'], ['get', 'name:nonlatin'], ['get', 'name']];
function mapStyle(t) {
  const P = PAL[t], src = 'omt', z = (...s) => ['interpolate', ['exponential', 1.5], ['zoom'], ...s];
  const sym = (id, layer, minzoom, filter, size, color, extra = {}) => ({ id, type: 'symbol', source: src, 'source-layer': layer, minzoom, ...(filter ? { filter } : {}),
    layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': size, 'text-max-width': 8, ...(extra.layout || {}) },
    paint: { 'text-color': color, 'text-halo-color': P.halo, 'text-halo-width': 1.4, ...(extra.paint || {}) } });
  const road = (id, cls, color, width, minzoom = 5, extra = {}) => ({ id, type: 'line', source: src, 'source-layer': 'transportation', minzoom,
    filter: ['all', ['in', ['get', 'class'], ['literal', cls]], ['!=', ['get', 'brunnel'], 'tunnel']],
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width, ...extra } });
  return {
    version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { [src]: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>' } },
    sky: { 'sky-color': P.sky, 'horizon-color': P.horizon, 'fog-color': P.sky, 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.55 },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': P.bg } },
      { id: 'res', type: 'fill', source: src, 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['residential', 'suburb', 'neighbourhood', 'commercial', 'retail']]], paint: { 'fill-color': P.res } },
      { id: 'wood', type: 'fill', source: src, 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass', 'farmland']]], paint: { 'fill-color': P.wood, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 12, 0.8] } },
      { id: 'park', type: 'fill', source: src, 'source-layer': 'park', paint: { 'fill-color': P.park } },
      { id: 'water', type: 'fill', source: src, 'source-layer': 'water', filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'fill-color': P.water } },
      { id: 'river', type: 'line', source: src, 'source-layer': 'waterway', minzoom: 8, paint: { 'line-color': P.river, 'line-width': z(8, 0.5, 16, 4) } },
      { id: 'building', type: 'fill', source: src, 'source-layer': 'building', minzoom: 13, maxzoom: 15, paint: { 'fill-color': P.bld, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 1] } },
      road('minor', ['minor', 'service', 'track'], P.minor, z(12, 0.4, 18, 10), 12),
      road('major-case', ['primary', 'secondary', 'tertiary', 'trunk'], P.majorCase, z(8, 0.8, 18, 22), 8),
      road('major', ['primary', 'secondary', 'tertiary', 'trunk'], P.major, z(8, 0.4, 18, 18), 8),
      road('moto-case', ['motorway'], P.motoCase, z(6, 1, 18, 26), 6),
      road('moto', ['motorway'], P.moto, z(6, 0.6, 18, 20), 6, { 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.55, 10, 0.9] }),
      road('osm-rail', ['rail', 'transit'], P.rail, z(10, 0.4, 18, 3), 10, { 'line-dasharray': [3, 2] }),
      { id: 'building-3d', type: 'fill-extrusion', source: src, 'source-layer': 'building', minzoom: 14.5, filter: ['!', ['has', 'hide_3d']],
        paint: { 'fill-extrusion-color': P.bld3, 'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.5, ['get', 'render_height']], 'fill-extrusion-base': ['get', 'render_min_height'], 'fill-extrusion-opacity': 0.85 } },
      { id: 'boundary', type: 'line', source: src, 'source-layer': 'boundary', filter: ['==', ['get', 'admin_level'], 4], minzoom: 7, paint: { 'line-color': P.bound, 'line-width': 0.8, 'line-dasharray': [4, 3], 'line-opacity': 0.6 } },
      sym('water-name', 'water_name', 5, null, 12, P.water_t, { layout: { 'text-letter-spacing': 0.2 } }),
      { ...sym('road-name', 'transportation_name', 13, ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'tertiary', 'trunk', 'motorway']]], 12, P.road), layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'symbol-placement': 'line', 'text-rotation-alignment': 'map' } },
      sym('poi', 'poi', 15, ['<=', ['get', 'rank'], 14], 11.5, P.poi, { layout: { 'text-anchor': 'left', 'text-offset': [0.6, 0], 'text-field': ['concat', '● ', NAME] } }),
      sym('village', 'place', 11, ['in', ['get', 'class'], ['literal', ['village', 'suburb', 'neighbourhood', 'quarter', 'hamlet']]], 12, P.vill),
      sym('town', 'place', 9, ['==', ['get', 'class'], 'town'], z(8, 12, 14, 16), P.town),
      sym('city', 'place', 9.2, ['==', ['get', 'class'], 'city'], z(9, 15, 12, 20), P.city, { layout: { 'text-font': ['Noto Sans Bold'] } }),
    ],
  };
}
const theme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
function addNetLayers() {
  const [lines, st] = netGeo(), L = theme() === 'light';
  if (L) for (const f of lines.features) if (f.properties.sys === 'tra') f.properties.c = '#3a414c';
  // 路網由短線段組成，縮小地圖時不能讓引擎把短線段濾掉
  map.addSource('rail', { type: 'geojson', data: lines, tolerance: 0 });
  map.addSource('st', { type: 'geojson', data: st });
  const w = (a, b) => ['interpolate', ['linear'], ['zoom'], 6, a, 14, b];
  map.addLayer({ id: 'rail-glow', type: 'line', source: 'rail', paint: { 'line-color': ['get', 'c'], 'line-width': w(3, 10), 'line-opacity': L ? 0.1 : 0.16, 'line-blur': 3 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
  map.addLayer({ id: 'rail', type: 'line', source: 'rail', paint: { 'line-color': ['get', 'c'], 'line-width': w(1.2, 5), 'line-opacity': 0.95 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
  // 臺鐵畫成鐵道圖例的黑白相間（拉近才出現）
  map.addLayer({ id: 'rail-tie', type: 'line', source: 'rail', minzoom: 8, filter: ['==', ['get', 'sys'], 'tra'],
    paint: { 'line-color': L ? '#ffffff' : '#d7dde6', 'line-width': w(0.6, 2.6), 'line-dasharray': [3, 3], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0, 9, 0.85] } });
  map.addLayer({ id: 'st', type: 'circle', source: 'st', filter: ['any', ['==', ['get', 'sys'], 'thsr'], ['>=', ['zoom'], 10]],
    paint: { 'circle-radius': w(2, 5), 'circle-color': L ? '#ffffff' : '#10141b', 'circle-stroke-width': 1.5, 'circle-stroke-color': ['match', ['get', 'sys'], 'thsr', '#f08a2e', L ? '#3a414c' : '#d7dde6'] } });
  map.addLayer({ id: 'st-name', type: 'symbol', source: 'st',
    layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 12.5, 'text-offset': [0.8, 0], 'text-anchor': 'left', 'text-optional': true },
    paint: { 'text-color': L ? '#1a1f26' : '#f1f3f6', 'text-halo-color': L ? '#fbf9f4' : '#0c1016', 'text-halo-width': 1.6 } });
  map.addSource('hubs', { type: 'geojson', data: hubGeo() });
  map.addLayer({ id: 'hubs', type: 'symbol', source: 'hubs', maxzoom: 9.2, filter: ['<=', ['get', 'z'], ['zoom']],
    layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 12.5, 9, 15],
      'text-anchor': ['get', 'anchor'], 'text-justify': 'auto', 'text-offset': ['match', ['get', 'id'], ...HUBS.flatMap(([id,,x,y]) => [id, ['literal', [x,y]]]), ['literal', [1.7,0]]], 'text-padding': 3 },
    paint: { 'text-color': L ? '#1a1f26' : '#f1f3f6', 'text-halo-color': L ? '#fbf9f4' : '#0c1016', 'text-halo-width': 1.8 } });
  map.addSource('journey', {type:'geojson',tolerance:0,data:{type:'FeatureCollection', features:[]}});
  for (const [id, color, width] of [['journey-outline', L ? '#ffffff' : '#151e2b', w(5,12)], ['journey-line', ['get','color'], w(2.5,7)]]) {
    map.addLayer({id,type:'line',source:'journey',layout:{'line-cap':'round','line-join':'round'},
      paint:{'line-color':color,'line-width':width,'line-opacity':.94}}, 'st');
  }
  paintJourney(window.liveFilm?.active ? window.liveFilm.target : follow);
  setVisible();
  window.liveDesk?.restyle?.();
}
// 片中保留全程路線。一般追蹤只標出目前位置到下一停靠站，
// 在站內則預告出站後的路段。避免地圖引擎每一幀重建圖層。
const showEffects = () => window.liveFilm?.active || (window.liveBeat?.on && window.liveBeat.dj);
let journey = null;
function paintJourney(t, refresh = false) {
  const cinematic = !!showEffects();
  const leg = t?.pr?.i, pair = t?.segment;
  const now = performance.now();
  if (refresh && journey && journey.cinematic === cinematic &&
      (journey.t === t || (pair && journey.pair?.[0] === pair[0] && journey.pair[1] === pair[1])) &&
      journey.leg === leg && (cinematic || (journey.x === t?.x && journey.y === t?.y) || now - journey.at < 250)) return;
  const source = map.getSource('journey');
  if (!source) return;
  journey = {t, leg, pair, cinematic, at:now, x:t?.x, y:t?.y};
  const features = [];
  const coordinates = [];
  if (cinematic && t?.stops) {
    for (let i = 1; i < t.stops.length; i++) {
      const seg = path(t.sys, t.stops[i-1].id, t.stops[i].id);
      if (seg && seg.pts.length > 1) coordinates.push(seg.pts.map(([x,y]) => unproj(x,y)));
    }
  } else if (!cinematic && t) {
    const [a,b] = pair || [t.stops?.[leg]?.id, t.stops?.[leg + 1]?.id];
    const seg = a && b && path(t.sys,a,b);
    if (seg?.len) {
      const d = seg.len * (t.fraction ?? (t.moving ? ease(t.pr.f) : 0));
      const end = seg.cum.findIndex(v => v > d);
      if (end > 0) coordinates.push([unproj(t.x,t.y), ...seg.pts.slice(end).map(([x,y]) => unproj(x,y))]);
    }
  }
  if (coordinates.length) features.push({type:'Feature',properties:{color:trainColor(t)},geometry:{type:'MultiLineString',coordinates}});
  source.setData({type:'FeatureCollection', features});
}
/* 3D：真實地形（AWS Terrain Tiles，Terrarium 編碼）＋山體陰影，地圖傾斜；換深淺色時重新加回 */
let is3d = new URLSearchParams(location.search).get('3d') === '1';
function addTerrain() {
  if (!is3d || map.getSource('dem')) return;
  const L = theme() === 'light';
  const dem = { type: 'raster-dem', tiles: ['https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13,
    attribution: 'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank">AWS Terrain Tiles</a>' };
  map.addSource('dem', dem);
  map.addSource('dem-shade', { ...dem });
  map.addLayer({ id: 'hillshade', type: 'hillshade', source: 'dem-shade',
    paint: { 'hillshade-shadow-color': L ? '#a89e8a' : '#020306', 'hillshade-highlight-color': L ? '#ffffff' : '#5a6884', 'hillshade-accent-color': L ? '#8d8572' : '#0a0d14',
      'hillshade-exaggeration': L ? 0.5 : 0.85, 'hillshade-illumination-direction': 315 } }, map.getLayer('res') ? 'res' : undefined);
  map.setTerrain({ source: 'dem', exaggeration: terrainX() });
}
// 遠看時把地形加高，才看得出中央山脈；拉近恢復接近真實
const terrainX = () => map.getZoom() < 8 ? 2.6 : map.getZoom() < 10 ? 2 : 1.4;
let lastX = 0;
function retuneTerrain() { if (!is3d || !map.getTerrain || !map.getTerrain()) return; const x = terrainX(); if (x !== lastX) { lastX = x; map.setTerrain({ source: 'dem', exaggeration: x }); } }
function removeTerrain() {
  map.setTerrain(null);
  if (map.getLayer('hillshade')) map.removeLayer('hillshade');
  for (const id of ['dem', 'dem-shade']) if (map.getSource(id)) map.removeSource(id);
}
function set3d(on, fly = true) {
  is3d = on; $('z3d').classList.toggle('on', on); $('z3d').setAttribute('aria-pressed', on);
  const u = new URL(location.href); if (on) u.searchParams.set('3d', '1'); else u.searchParams.delete('3d'); history.replaceState(null, '', u);
  if (on) {
    addTerrain();
    if (fly && !chase) {   // 全台視角：從西南方斜看整座島，中央山脈一路排開
      const wide = map.getZoom() < 8.5 && !follow;
      const land = innerWidth > innerHeight;   // 橫向螢幕：讓島橫躺、從西邊看過去，山脈側面一路排開
      map.easeTo({ ...(wide ? { center: land ? [120.85, 23.7] : [121.0, 23.5], zoom: land ? 8.05 : 6.9 } : {}), pitch: wide ? 57 : 58,
        bearing: wide ? (land ? 108 : 15) : (map.getBearing() || -12), duration: 1800 });
    }
  }
  else { removeTerrain(); if (fly && !chase) map.easeTo({ pitch: 0, bearing: 0, duration: 900 }); }
}
function setVisible() {
  if (!map.getLayer('rail')) { feedUI(); return; }
  const on = Object.keys(show).filter(k => show[k]);
  const f = ['in', ['get', 'sys'], ['literal', on]];
  for (const id of ['rail-glow', 'rail']) map.setFilter(id, f);
  map.setLayoutProperty('rail-tie', 'visibility', show.tra ? 'visible' : 'none');
  map.setFilter('st', ['all', f, ['any', ['==', ['get', 'sys'], 'thsr'], ['>=', ['zoom'], 10]]]);
  map.setFilter('st-name', ['all', f, ['any', ['all', ['==', ['get', 'sys'], 'thsr'], ['>=', ['zoom'], 7.5]], ['all', ['==', ['get', 'sys'], 'tra'], ['>=', ['zoom'], 10.5]], ['>=', ['zoom'], 12.5]]]);
  feedUI();
}
function trainColor(t) { return t.sys === 'tra' ? tTra(t)[0] : t.sys === 'thsr' ? '#ff9a3c' : net.metro.colors[t.line]; }
// 依車種塗裝（俯視：車頂 body、兩側色帶 s1/s2、擋風玻璃 cab、車頭形狀 nose）
const LIVERY = {
  '1': { body: '#f3f3f1', s1: '#e8432a', s2: '#f59a26', cab: '#1c2430', nose: 'point' },    // 太魯閣
  '2': { body: '#f5f5f3', s1: '#d42430', s2: '#d42430', cab: '#1c2430', nose: 'point' },    // 普悠瑪
  '3': { body: '#efefec', s1: '#f07a1e', s2: '#2a2f38', cab: '#1c2430', nose: 'short' },    // 自強
  '11': { body: '#f4f3ef', s1: '#e8891a', s2: '#c4202f', cab: '#1c2430', nose: 'point' },   // 自強 3000
  '4': { body: '#e5652d', s1: '#ffffff', s2: null, cab: '#2a2420', nose: 'short' },         // 莒光
  '5': { body: '#e8edf1', s1: '#2c6db2', s2: null, cab: '#1c2430', nose: 'short' },         // 復興
  '6': { body: '#e6eaee', s1: '#2a5fb8', s2: '#f2c230', cab: '#1c2430', nose: 'short' },    // 區間
  '10': { body: '#e6eaee', s1: '#1d8fb2', s2: '#f2c230', cab: '#1c2430', nose: 'short' },   // 區間快
  '7': { body: '#3b6fa6', s1: '#f3f3f1', s2: null, cab: '#1c2430', nose: 'short' },         // 普快
};
function livery(t) {
  if (t.sys === 'thsr') return { body: '#f7f7f5', s1: '#f26a21', s2: '#2b2b2b', cab: '#1a1f27', nose: 'long' };
  if (t.sys === 'trtc') { const c = net.metro.colors[t.line] || '#888'; return { body: '#d8dde2', s1: c, s2: null, cab: '#1c2430', nose: 'short' }; }
  return LIVERY[t.code] || { body: '#e6e9ec', s1: tTra(t)[0], s2: null, cab: '#1c2430', nose: 'short' };
}
// 只有主動開啟 DJ 模式才改變地圖。所有動作以播放進度為時鐘，暫停時不繪製。
const tau = 2 * Math.PI;
function rhythmMap(m, focus, filming) {
  const light = theme() === 'light';
  const [x,y] = focus ? toScreen(focus.x,focus.y) : [W/2,H/2];
  const span = Math.hypot(W,H);
  const amp = m.strength, pulse = m.pulse, hue = 224 + 56 * Math.sin(tau*m.phrase);
  ctx.save();
  if (light) { ctx.fillStyle = 'rgba(14,16,59,.33)'; ctx.fillRect(0,0,W,H); }
  const glow = ctx.createRadialGradient(x,y,0,x,y,span*.62);
  glow.addColorStop(0,'rgba(27,8,72,0)');
  glow.addColorStop(.52,'hsla('+hue+',85%,48%,.12)');
  glow.addColorStop(1,'hsla('+(hue+42)+',92%,47%,'+(.35+amp*.35)+')');
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation = 'lighter';
  // 兩道波紋從目前的車輛向外傳遞，避免在拍點瞬間切換整張底圖的亮度。
  for (let j=0;j<2;j++) {
    const q = (m.bar+j/2)%1;
    const radius = (16+q*span*.44);
    ctx.strokeStyle = j ? '#ef87fe' : '#62eeff';
    ctx.globalAlpha = Math.sin(q*Math.PI) * (1-q) * (.24 + amp*.34);
    ctx.lineWidth = 1 + pulse*2;
    ctx.beginPath(); ctx.ellipse(x,y,radius,radius*(1-map.getPitch()/132),0,0,tau); ctx.stroke();
  }
  // 光點錨定在列車位置，隨地圖縮放。遠景只畫可見範圍的車輛。
  if (!filming || !focus) {
    ctx.globalAlpha = .26+amp*.47;
    const r = 5 + pulse*5;
    for (let i=0;i<shown.length;i+=Math.max(1,Math.ceil(shown.length/100))) {
      const t=shown[i], [u,v]=toScreen(t.x,t.y);
      if (u<0 || u>W || v<0 || v>H) continue;
      ctx.fillStyle = i%2 ? '#6348ec' : '#097cbb';
      ctx.beginPath(); ctx.arc(u,v,r,0,tau); ctx.fill();
    }
  }
  // 窄幅光譜沿兩側流動，振幅取自同一段音量包絡。
  const n = Math.min(58, Math.floor(H/13));
  ctx.lineCap='round'; ctx.lineWidth=2.3;
  for (let dir=0;dir<2;dir++) {
    const edge = dir ? W-3 : 3, sign = dir ? -1 : 1;
    for (let j=0;j<n;j++) {
      const t = j/n;
      const wave = .5 + .24*Math.sin(tau*(t*3-m.bar)) + .23*Math.sin(tau*(t*8+m.phrase*4+dir/3));
      const len = (5 + (amp*46+pulse*19)*wave)*Math.sin(t*Math.PI);
      ctx.strokeStyle = 'hsl('+(hue+110*t+dir*42)+',96%,65%)';
      ctx.globalAlpha = .28 + .58*wave;
      const py = H*(.14 + t*.72);
      ctx.beginPath(); ctx.moveTo(edge,py); ctx.lineTo(edge+len*sign,py); ctx.stroke();
    }
  }
  ctx.restore();
}

// DJ 模式的粒子只從車頭向外散開，沿線保留原本的路線顏色。
function djHeadlamp(c, pos, gap) {
  const m = window.liveBeat;
  if (!m?.on || !m.dj) return;
  const [hx,hy] = pos;
  const radius = Math.min(58, gap*(1.8 + m.strength*1.3) + 15*m.pulse);
  c.save();
  const lamp = c.createRadialGradient(hx,hy,0,hx,hy,radius);
  lamp.addColorStop(0,'#fffde5'); lamp.addColorStop(.25,'#8effff'); lamp.addColorStop(1,'#099dff00');
  c.globalAlpha = .42 + m.pulse*.48; c.fillStyle=lamp;
  c.fillRect(hx-radius,hy-radius,2*radius,2*radius);
  for (let i=0;i<24;i++) {
    const q = (m.bar*2 + i*.618)%1, a = i*2.4 + m.phrase*tau;
    const r = (1+q*5)*gap;
    c.globalAlpha=(1-q)*.9;
    c.fillStyle = i%2 ? '#ff87ca' : '#72f4ff';
    c.beginPath(); c.arc(hx+r*Math.cos(a),hy+r*Math.sin(a),(1.5+1.8*m.pulse)*(1-q),0,tau); c.fill();
  }
  c.restore();
}
// 光效只落在選取的列車附近，強度由原聲的音量或 YouTube 節拍決定。
function beatFx(r, nose, col, ang) {
  const music = window.liveBeat;
  if (!music?.on) return false;
  const k = music.strength * (music.dj ? 1 : .4), size = Math.min(16, r);
  ctx.save();
  ctx.rotate(ang);
  if (music.dj) djHeadlamp(ctx,[nose,0],Math.min(14,Math.max(7,r*.34)));
  const R = size * (3.2 + k);
  const g = ctx.createRadialGradient(0, 0, size * .5, 0, 0, R);
  g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00');
  ctx.fillStyle = g; ctx.globalAlpha = .48 + .45*k;
  ctx.fillRect(-R,-R,2*R,2*R);
  const len = size * (3.5 + k * 2.6), wide = size * (.8 + k * .5);
  const beam = ctx.createLinearGradient(nose, 0, nose + len, 0);
  beam.addColorStop(0,'#fffbd8'); beam.addColorStop(1,'#ffcd7400');
  ctx.globalAlpha = .42 + k * .48;
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(nose-1,-size*.22);
  ctx.lineTo(nose + len,-wide); ctx.lineTo(nose + len,wide); ctx.lineTo(nose-1,size*.22);
  ctx.fill(); ctx.restore();
  return true;
}
// 由列車所在里程向前、向後取樣，供電影視角逐節投影。端點外沿切線延伸。
function filmTrack(t, scale) {
  let {curve, fraction} = t;
  if (t.stops) {
    const i = Math.min(t.pr.i, t.stops.length - 2);
    curve = path(t.sys, t.stops[i].id, t.stops[i + 1].id);
    fraction = t.pr.i > i ? 1 : t.fraction;
  }
  return offset => {
    let p = t, d = offset * KX / scale;
    if (curve?.len) {
      const pos = fraction * curve.len + d;
      p = along(curve, pos / curve.len);
      d = pos - clamp(pos, 0, curve.len);
    }
    return toScreen(p.x + d * Math.cos(p.ang), p.y + d * Math.sin(p.ang));
  };
}
// 列車標籤最後再排，先保留選中車次與滑鼠指向車次的位置。
const labels = [];
function drawLabels() {
  const occupied = [], light = theme() === 'light';
  labels.sort((a,b) => b.priority - a.priority);
  ctx.textBaseline = 'middle';
  for (const {t, x, y, priority, col} of labels) {
    ctx.font = (priority ? '700 ' : '600 ') + '12px -apple-system,"PingFang TC",sans-serif';
    const txt = label(t), width = ctx.measureText(txt).width + 19;
    const locations = [[x+7,y-29],[x-width-7,y-29],[x+7,y+7],[x-width-7,y+7]];
    const pos = locations.find(([l,r]) => l >= 3 && l+width <= W-3 && r >= 3 && r+22 <= H-3 &&
      !occupied.some(b => b.x < l+width+3 && b.x+b.w+3 > l && Math.abs(b.y-r)<25));
    if (!pos) continue;
    const [left,top] = pos;
    occupied.push({x:left,y:top,w:width});
    ctx.fillStyle = priority ? '#12233a' : light ? 'rgba(255,253,249,.96)' : 'rgba(16,20,28,.92)';
    ctx.strokeStyle = light ? '#162c442a' : '#ffffff36'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(left,top,width,22,6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(left+4,top+5,3,12,1.5); ctx.fill();
    ctx.fillStyle = priority || !light ? '#f7fbff' : '#1a1f26';
    ctx.fillText(txt,left+10,top+11);
  }
  labels.length = 0;
}
function drawTrain(t, sel, filming, point = toScreen(t.x, t.y)) {
  const [x, y] = point;
  if (x < -60 || y < -60 || x > W + 60 || y > H + 60) return;
  // 畫面上的行進方向：投影一個前方一點點的位置（地圖旋轉、傾斜都算進去）
  const [x2, y2] = toScreen(t.x + Math.cos(t.ang || 0) * 1e-4, t.y + Math.sin(t.ang || 0) * 1e-4);
  const ang = Math.atan2(y2 - y, x2 - x);
  const s = pxPerDeg(), metro = t.sys === 'trtc', col = trainColor(t);
  if (sel && s > 9000 && (filming || (chase && window.liveBeat?.dj))) {
    const width = filming || innerWidth <= 760 ? W : W - 364 - (innerWidth > 1030 ? $('side').offsetWidth + 24 : 0);
    window.liveFilm.drawConsist(ctx, t, livery(t), filmTrack(t, s), map.getZoom(), map.getPitch(), width, djHeadlamp);
    return;
  }
  const late = t.sys === 'tra' && t.live && t.delay >= 3 ? (t.delay >= 10 ? '#ff4d4d' : '#ffb23e') : null;
  const guess = !sim.on && t.sys === 'tra' && !t.live;
  ctx.save(); ctx.translate(x, y);
  const edge = sel ? (theme() === 'light' ? '#111' : '#fff') : (theme() === 'light' ? 'rgba(20,20,20,.55)' : 'rgba(0,0,0,.7)');
  if (s < 2600) {
    // 遠看：導航式箭頭（白邊、實心、尖端朝行進方向），不拖尾巴
    const r = metro ? clamp(s / 460, 3.2, 5) : clamp(s / 110, 4.6, 7.5);
    if (late) { ctx.strokeStyle = late; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 1.75, 0, 7); ctx.stroke(); }
    if (sel && showEffects() && !beatFx(r, r * 1.45, col, ang)) { const g = ctx.createRadialGradient(0, 0, r, 0, 0, r * 3.6); g.addColorStop(0, col + '66'); g.addColorStop(1, col + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 3.6, 0, 7); ctx.fill(); }
    ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(r * 1.45, 0); ctx.lineTo(-r * 0.95, r * 0.95); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r * 0.95, -r * 0.95); ctx.closePath();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
    ctx.fillStyle = col; ctx.fill();
    ctx.shadowColor = 'transparent';
    if (guess) ctx.setLineDash([2, 2]);
    ctx.lineJoin = 'round'; ctx.strokeStyle = sel ? (theme() === 'light' ? '#111' : '#fff') : 'rgba(255,255,255,.92)'; ctx.lineWidth = sel ? 2.2 : 1.3; ctx.stroke(); ctx.setLineDash([]);
  } else {
    // 近看：依車種塗裝畫出整列車（車頂、側邊色帶、車廂接縫、車頭）；地圖傾斜時跟著縮短
    const k = Math.hypot(x2 - x, y2 - y) / (1e-4 * s / KX) || 1, lv = livery(t);
    const L = (metro ? clamp(s * 0.0036, 18, 44) : clamp(s * 0.0052, 26, 72)) * clamp(k, 0.45, 1.2), w = clamp(L * 0.24, 7, 13);
    const nl = lv.nose === 'long' ? w * 1.9 : lv.nose === 'point' ? w * 1.1 : w * 0.55;
    if (sel && showEffects()) beatFx(L / 2, L / 2, col, ang);
    ctx.rotate(ang);
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(-L / 2 + w * 0.3, -w / 2); ctx.lineTo(L / 2 - nl, -w / 2);
      ctx.bezierCurveTo(L / 2 - nl * 0.35, -w / 2, L / 2, -w * 0.18, L / 2, 0);
      ctx.bezierCurveTo(L / 2, w * 0.18, L / 2 - nl * 0.35, w / 2, L / 2 - nl, w / 2);
      ctx.lineTo(-L / 2 + w * 0.3, w / 2); ctx.quadraticCurveTo(-L / 2, w / 2, -L / 2, w * 0.2); ctx.lineTo(-L / 2, -w * 0.2); ctx.quadraticCurveTo(-L / 2, -w / 2, -L / 2 + w * 0.3, -w / 2);
    };
    ctx.save(); ctx.translate(1.5, 2.5); body(); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fill(); ctx.restore();   // 影子
    if ((sel || late) && showEffects()) { ctx.save(); ctx.shadowColor = sel ? col : late; ctx.shadowBlur = 14; body(); ctx.fillStyle = lv.body; ctx.fill(); ctx.restore(); }
    body(); ctx.fillStyle = lv.body; ctx.fill();
    ctx.save(); body(); ctx.clip();
    ctx.fillStyle = lv.s1; ctx.fillRect(-L / 2, -w / 2, L, w * 0.2); ctx.fillRect(-L / 2, w * 0.3, L, w * 0.2);   // 兩側色帶
    if (lv.s2) { ctx.fillStyle = lv.s2; ctx.fillRect(-L / 2, -w * 0.3, L, w * 0.08); ctx.fillRect(-L / 2, w * 0.22, L, w * 0.08); }
    ctx.fillStyle = 'rgba(0,0,0,.28)';   // 車廂接縫
    const cars = metro ? 3 : lv.nose === 'long' ? 4 : 3;
    for (let i = 1; i < cars; i++) ctx.fillRect(-L / 2 + (L * i) / cars - 0.6, -w / 2, 1.2, w);
    ctx.fillStyle = lv.cab;   // 車頭擋風玻璃
    ctx.beginPath(); ctx.moveTo(L / 2 - nl * 0.85, -w * 0.36); ctx.quadraticCurveTo(L / 2 - nl * 0.15, -w * 0.28, L / 2 - 1, 0); ctx.quadraticCurveTo(L / 2 - nl * 0.15, w * 0.28, L / 2 - nl * 0.85, w * 0.36); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (guess) ctx.setLineDash([3, 3]);
    body(); ctx.strokeStyle = late && !sel ? late : edge; ctx.lineWidth = sel ? 2.2 : late ? 2 : 1; ctx.stroke(); ctx.setLineDash([]);
    if (t.moving !== false && showEffects()) {   // 車頭燈打在前方軌道上
      const g = ctx.createRadialGradient(L / 2 + w * 0.6, 0, 0, L / 2 + w * 0.6, 0, w * 1.6);
      g.addColorStop(0, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L / 2 + w * 0.6, 0, w * 1.6, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  if (!filming && (sel || hover === t || (!follow && s > (metro ? 9000 : 3200)))) {
    labels.push({t,x,y,priority:sel ? 2 : hover === t ? 1 : 0,col});
  }
}
const label = t => t.sys === 'tra' ? `${railLocale.tr(tTra(t)[1])} ${t.no}` : t.sys === 'thsr' ? railLocale.tr('高鐵')+' '+t.no : railLocale.tr('往')+' '+railLocale.tr(t.destName);

/* 鏡頭：追蹤時每格把中心移向列車；追蹤視角再把地圖轉成列車朝上、傾斜、拉近 */
const lerpDeg = (a, b, k) => { let d = ((b - a) % 360 + 540) % 360 - 180; return a + d * k; };
function camera(ts) {
  if (!follow || !shown.includes(follow)) return;
  const c = map.getCenter(), [lon, lat] = unproj(follow.x, follow.y), mobile = innerWidth <= 760;
  const fp = $('follow'), bottom = mobile && !fp.hidden && !minimal ? Math.min(fp.offsetHeight, H * .62) : 0;
  const top = mobile && !minimal ? header.offsetHeight + 8 : 0;
  const left = minimal || mobile || innerWidth <= 1030 ? 0 : $('side').offsetWidth + 24;
  const pad = { top: chase ? top + Math.max(0,H - bottom - top) * .38 : top, bottom, left, right: mobile || minimal ? 0 : 364 };
  const o = { center: [c.lng + (lon - c.lng) * 0.18, c.lat + (lat - c.lat) * 0.18], padding: pad };
  if (zoomTo) { const z = map.getZoom(); o.zoom = z + (zoomTo - z) * 0.08; if (Math.abs(zoomTo - z) < 0.02) zoomTo = 0; }
  if (window.liveFilm?.chaseCamera(ts, chase ? follow : null, o)) {
    zoomTo = 0;
    o.center = [lon,lat];
    o.padding.top = top;
  } else if (chase) {
    o.bearing = lerpDeg(map.getBearing(), 90 + (follow.ang || 0) * 180 / Math.PI, 0.06);
    o.pitch = map.getPitch() + (62 - map.getPitch()) * 0.06;
  }
  map.jumpTo(o);
}

// 只合併螢幕上擠在一起的標記。時刻表、追蹤與統計仍保留每一班車。
// 保留當幀實際繪製的位置給 hit，避免點中群組底下的列車。
const markers = [];
const ringColors = [['tra','#4f8fe6'],['thsr','#f08a2e'],['trtc','#17967f']];
function mapMarkers(focus) {
  markers.length = 0;
  const z = map.getZoom(), cluster = z < 10.5 && !showEffects();
  const gap = clamp(77 - z * 5, 30, 46);
  const focused = focus && shown.includes(focus);
  for (const t of shown) {
    if (t === focus) continue;
    const [x,y] = toScreen(t.x,t.y);
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    let near, best = gap * gap;
    if (cluster) for (const m of markers) {
      const d = (m.x-x)**2 + (m.y-y)**2;
      if (d < best) { best = d; near = m; }
    }
    if (!near) { markers.push({x,y,t}); continue; }
    const group = near.group ||= [near.t];
    group.push(t);
    near.x += (x-near.x) / group.length;
    near.y += (y-near.y) / group.length;
  }
  if (focused) {
    const [x,y] = toScreen(focus.x,focus.y);
    markers.push({x,y,t:focus});
  }
}
function drawCluster({x,y,group}) {
  // 外圈按臺鐵、高鐵、北捷的班數分段，數字是目前開啟的圖層合計。
  const n = group.length, r = n < 10 ? 11 : n < 100 ? 13 : 15;
  const count = {tra:0,thsr:0,trtc:0};
  for (const t of group) count[t.sys]++;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.beginPath(); ctx.arc(0,0,r,0,2*Math.PI);
  ctx.fillStyle = '#15283c'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
  let angle = -Math.PI/2;
  ctx.lineWidth = 2.5;
  for (const [sys,color] of ringColors) {
    if (!count[sys]) continue;
    const end = angle + count[sys]/n*2*Math.PI;
    ctx.beginPath(); ctx.arc(0,0,r,angle,end); ctx.strokeStyle = color; ctx.stroke();
    angle = end;
  }
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.font = '700 12px system-ui,sans-serif';
  ctx.fillText(String(n),0,.5);
  ctx.restore();
}
let shown = [], expireAt=0;
// At island scale trains move much less than a pixel per second. Leave full
// resolution intact and sleep between samples until the next user/camera move.
const handheld = matchMedia('(pointer: coarse), (max-width: 760px)');
let frameRequest = 0, sleepTimer = 0;
function wakeMap() {
  clearTimeout(sleepTimer);
  if (!frameRequest && ready && !document.hidden) frameRequest = requestAnimationFrame(frame);
}
function scheduleFrame() {
  if (!document.hidden) {
    const overview = handheld.matches && !follow && !chase && !showEffects() &&
      !map.isMoving?.() && (!sim.on || sim.x <= 1);
    if (overview && sim.on && sim.x === 0) sleepTimer = setTimeout(wakeMap, 460);
    else if (overview && map.getZoom() < 10.5) sleepTimer = setTimeout(wakeMap, eco ? 300 : 160);
    else wakeMap();
  }
}
function frame(ts) {
  frameRequest = 0;
  if (document.hidden) return;
  // The opaque intro entirely covers the map. A close event wakes it at once.
  // Keep sampling if a train reminder/follow was active when replay was opened.
  if ($('railOpening')?.open && !follow) {
    sleepTimer = setTimeout(wakeMap, 500);
    return;
  }
  scheduleFrame();
  if (ts - last < (eco ? 65 : 33)) return; last = ts;
  if (!net || !map) return;
  const now = curSec();
  shown = [];
  if (live.traAt && Date.now() - live.traAt >= 300000) {
    live.tra.clear(); live.traAt = 0;
    if (feed.tra === 'ok') { feed.tra = 'stale'; feedUI(); }
  }
  if (ts >= expireAt) {
    expireAt=ts+1000;
    checkServiceDay();
    const clock=Date.now();
    const hadReports = live.tra.size > 0;
    for (const [no,r] of live.tra) if (!window.railData.fresh(r.time,clock)) live.tra.delete(no);
    if (hadReports && !live.tra.size) {
      live.traAt = 0;
      feed.tra = 'stale';
      feedUI();
    }
    if (show.trtc && feed.metro === 'ok' && !sim.on &&
        feed.sources?.some(s => s.sys === 'trtc' && s.state !== sourceState('trtc'))) feedUI();
  }
  if (live.metro.length && Date.now() - live.metroAt >= 180000) {
    live.metro = []; feed.metro = 'down'; feedUI();
  }
  if (show.tra) for (const t of sim.sample?.tra || mapTable('tra',now)) if ((t === follow || sim.on || live.tra.has(t.no) || live.traAt === 0 || withinWindow(t, now)) && place(t, now)) shown.push(t);
  if (show.thsr) for (const t of sim.sample?.thsr || mapTable('thsr',now)) if (place(t, now)) shown.push(t);
  if (show.trtc && !sim.on && live.metro.length) {
    const m = metroTrains();
    if (follow && follow.sys === 'trtc') { const f = m.find(t => t.line === follow.line && t.dest === follow.dest && Math.hypot(t.x - follow.x, t.y - follow.y) < 0.01); if (f) follow = f; }
    shown.push(...m);
  }
  if (follow?.sys === 'trtc' && !shown.includes(follow)) {
    select(null);
    note('目前沒有這班捷運的進站預估，已停止追蹤');
  }
  if (!follow && chase) leaveChase();
  const filming = window.liveFilm?.active;
  if (filming) window.liveDesk?.suspend?.();
  window.liveTraffic?.pause(sim.on,!!filming);
  window.liveBeat?.update(ts, filming ? !!window.liveFilm.target : !!follow);
  if (filming) window.liveFilm.frame(ts, shown, now, sim, feed.tt);
  else camera(ts);
  document.querySelector('main').classList.toggle('following', !!follow);
  $('fCam').classList.toggle('on', chase);
  const camLabel=chase?mapText('回到俯瞰',phone.matches?'Map':'Overview','俯瞰に戻る'):mapText('追蹤視角','Follow','追跡視点');
  if($('fCam').textContent!==camLabel)$('fCam').textContent=camLabel;
  ctx.setTransform(DPR(), 0, 0, DPR(), 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (sim.lapse) {
    markers.length = 0;
    window.liveDesk.lapseFrame(ts, now, ctx, toScreen);
    return;
  }
  const focus = filming ? window.liveFilm.target : follow;
  if (window.liveBeat?.on && window.liveBeat.dj) rhythmMap(window.liveBeat,focus,filming);
  if (!filming && showEffects() && !eco && !reduceMotion.matches) stationGlow(ts);
  if (!filming) paintJourney(focus && shown.includes(focus) ? focus : null, true);
  if (filming) markers.length = 0;
  else mapMarkers(focus);
  if (focus) ctx.globalAlpha = filming ? .22 : .54;
  else if (!filming && !sim.on && window.liveDesk?.hasAreas) ctx.globalAlpha = .38;
  if (filming) {
    for (const t of shown) if (t !== focus) drawTrain(t, false, true);
  } else {
    for (const m of markers) {
      if (m.group) drawCluster(m);
      else if (m.t !== focus) drawTrain(m.t, false, false, [m.x,m.y]);
    }
  }
  ctx.globalAlpha = 1;
  if (!filming && !sim.on && !focus) window.liveDesk?.drawAreas?.(ctx,W,H);
  if (focus && shown.includes(focus)) {
    drawTrain(focus, true, filming);
  }
  if (!filming) { drawLabels(); stats(); panel(); renderBoard(); renderLate(); }
  if (ts >= reminderAt) {
    reminderAt = ts + 500;
    window.liveReminder?.update(follow, {now,sim,mapText,hm,stationLabel,net,live,trains,serviceDate,findTrain,note,feed,estimatedStops});
  }

}
// 有列車停靠的車站亮起來：一圈慢慢擴散的光
function stationGlow(ts) {
  const s = pxPerDeg(); if (s < 700) return;
  const lt = theme() === 'light';
  for (const t of shown) {
    if (t.moving !== false || t.sys === 'trtc') continue;
    const [x, y] = toScreen(t.x, t.y);
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    const ph = ((ts / 1600) + (t.no ? +t.no % 7 / 7 : 0)) % 1, R = clamp(s / 120, 10, 34);
    const col = t.sys === 'thsr' ? '255,154,60' : lt ? '196,106,0' : '255,196,107';
    const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.1);
    g.addColorStop(0, `rgba(${col},${lt ? .28 : .35})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.1, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(${col},${(1 - ph) * 0.8})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, R * (0.5 + ph * 0.9), 0, 7); ctx.stroke();
  }
}
// 追蹤視角傾斜時，天空依（回放）時間換成清晨、白天、黃昏、夜晚
let skyKey = '';
function skyByTime() {
  if (!map || !map.setSky || map.getPitch() < 15) return;
  const h = curSec() / 3600, lt = theme() === 'light';
  const k = h < 5 || h >= 19.5 ? 'night' : h < 7 ? 'dawn' : h < 16.5 ? 'day' : 'dusk';
  if (k + lt === skyKey) return; skyKey = k + lt;
  const P = PAL[lt ? 'light' : 'dark'];
  const sky = { night: ['#070a12', '#1a2234'], dawn: ['#2b3152', '#f0a070'], day: [lt ? '#bcd6ea' : '#16324a', lt ? '#f4efe6' : '#3d6a8a'], dusk: ['#2e2340', '#f2864e'] }[k];
  map.setSky({ 'sky-color': sky[0], 'horizon-color': sky[1], 'fog-color': P.sky, 'sky-horizon-blend': 0.55, 'horizon-fog-blend': 0.65, 'fog-ground-blend': 0.5 });
}
setInterval(skyByTime, 1500);
// 臺鐵沒有即時資料的車次：只在時刻表行駛時間內、而且已經發車時顯示（虛線）
// Only the active tail of an overnight train can use yesterday's clock.
// Never wrap this morning's service into tomorrow's results.
function serviceClock(stops,now) {
  return now + 86400 <= stops[stops.length-1].arr && now < stops[0].dep ? now + 86400 : now;
}
function withinWindow(t,now) {
  const clock = serviceClock(t.stops,now);
  return clock > t.stops[0].dep + 60 && clock < t.stops[t.stops.length-1].arr - 60;
}
function enterChase() {
  chase = true; zoomTo = Math.max(map.getZoom(), 14.6);
  if(phone.matches)panels.follow(0);
}
function leaveChase() {
  chase = false; zoomTo = 0;
  if($('follow').classList.contains('low'))panels.follow(1);
  if (!window.liveFilm?.active) window.liveFilm?.resetCamera();
  map.easeTo({ pitch: is3d ? 58 : 0, bearing: is3d ? -12 : 0, zoom: Math.min(map.getZoom(), 12.5), padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 900 });
}

/* ---------- 文字面板 ---------- */
let statT = 0, reminderAt = 0;
function stats() {
  if (performance.now() - statT < 1000) return; statT = performance.now();
  commutes.refresh();
  refreshTrip();
  window.liveCommute?.update();
  window.liveDesk?.refresh();
  refreshDeparture();
  const tra = shown.filter(t => t.sys === 'tra'), late = tra.filter(t => t.live && t.delay >= 3);
  const services = sim.sample || trains;
  $('sTra').textContent = show.tra && services.tra.length ? tra.length : '—';
  lateCard(sim.on || !show.tra || !services.tra.length || !live.tra.size ? null : tra, late);
  $('sThsr').textContent = show.thsr && services.thsr.length ? shown.filter(t => t.sys === 'thsr').length : '—';
  $('sTrtc').textContent = sim.on || !show.trtc || !live.metro.length ? '—' : shown.filter(t => t.sys === 'trtc').length;
  const [lon,lat] = follow && shown.includes(follow) ? unproj(follow.x, follow.y) : map.getCenter().toArray();
  window.liveScore?.scene(lon, lat, curSec(), follow?.sys === 'trtc');
  timeUI();
  if(tab==='info'&&(saved.tra.size||saved.thsr.size)&&!$('side').classList.contains('folded'))drawSaved();
  emptyState();
}
// 誤點分布：三段長度依班數，顏色和地圖上的外圈一致
function lateCard(tra, late) {
  $('sLate').textContent = tra ? late.length : '—';
  $('lateMix').hidden = !tra;
  if (!tra) {
    $('lateText').textContent = sim.on ? mapText('回放不含即時誤點','Replay has no live delays','再生中は遅延を表示しません')
      : mapText('看完整誤點榜','See the full list','遅延一覧を見る');
    return;
  }
  const known = tra.filter(t => t.live).length, hard = late.filter(t => t.delay >= 10).length;
  [known - late.length, late.length - hard, hard].forEach((n,i) => $('lateMix').children[i].style.flexGrow = n);
  $('lateText').textContent = mapText(`3–9 分 ${late.length - hard} 班・10 分以上 ${hard} 班・有回報 ${known} 班`,
    `${late.length - hard} at 3–9 min · ${hard} at 10+ min · ${known} reporting`, `3〜9分 ${late.length - hard}本・10分以上 ${hard}本・報告あり ${known}本`);
}
function metroClosed() { return live.metro.length > 0 && live.metro.every(b => b.ServiceStatus === 3); }
function emptyState() {
  const el = $('empty'), ready = trains.tra.length || trains.thsr.length;
  const moving = shown.length;
  el.hidden = !ready || blockedSchedules().length > 0 || moving > 0 || !!follow || tab !== 'info' || !!board.sys;
  if (el.hidden) return;
  const noLayers = !show.tra || !show.thsr;
  if (noLayers) { el.hidden = true; return; }
  const now = curSec(), all = [...trains.tra, ...trains.thsr];
  const next = all.filter(t => t.stops[0].dep > now).sort((a, b) => a.stops[0].dep - b.stops[0].dep)[0]
    || all.slice().sort((a, b) => a.stops[0].dep - b.stops[0].dep)[0];
  firstTrain = next;
  $('eTitle').textContent = sim.on ? `${hm(now)} 沒有列車在跑` : '現在是深夜收班時段';
  $('eText').textContent = (sim.on ? '' : `現在 ${hm(now)}，臺鐵與高鐵的末班車都已經到站${metroClosed() ? '，台北捷運也已收班' : ''}。`) +
    (next ? `第一班車是 ${next.stops[0].name} ${hm(next.stops[0].dep)} 發車的${next.sys === 'tra' ? tTra(next)[1] : '高鐵'} ${next.no} 次。` : '');
}
// 時間軸上方的曲線：依今天的時刻表，每 10 分鐘有幾班車在路上
let flowKey = '';
function trainFlow() {
  const all = [...trains.tra, ...trains.thsr], key = trains.tra.length + ':' + trains.thsr.length;
  if (key === flowKey || !all.length) return;
  flowKey = key;
  const n = new Array(145).fill(0);
  for (const t of all) {
    const a = Math.ceil(t.stops[0].dep / 600), b = Math.floor(t.stops[t.stops.length - 1].arr / 600);
    for (let i = a; i <= b; i++) n[i % 144]++;
  }
  n[144] = n[0];
  const top = Math.max(...n);
  $('tFlow').firstElementChild.setAttribute('d', 'M0 20' + n.map((v,i) => `L${i} ${(20 - 19 * v / top).toFixed(1)}`).join('') + 'L144 20Z');
}
let firstTrain = null, sliding = 0;
function timeUI() {
  const now = curSec();
  if (!window.liveTimeline && $('tFlow')) trainFlow();
  $('tClock').textContent = hm(now);
  window.liveTimeline?.refresh();
  if (performance.now() - sliding > 800) $('tSlider').value = Math.floor(now);
  document.querySelectorAll('.speed button').forEach(b => b.classList.toggle('on', sim.on && +b.dataset.x === sim.x));
  document.body.classList.toggle('replay', sim.on);

}
function setSim(sec, x = sim.x) { sim.on = true; sim.base = ((sec % 86400) + 86400) % 86400; sim.t0 = performance.now(); sim.x = x; boardT = 0; statT = 0; lateT=-Infinity; feedUI(); }
function goLive() {
  const url = new URL(location.href);
  url.searchParams.delete('t'); url.searchParams.delete('x');
  history.replaceState(null, '', url);
  sim.on = false; sim.x = 1; boardT = 0; statT = 0; lateT=-Infinity;
  checkServiceDay(); showAlerts();
  $('bList').scrollTop = 0;
  feedUI();
}
// Pick the actual simulated leg, including stations skipped by express trains.
// TRA station numbers decrease south of Hualien. Never map a northbound
// service onto southbound game geometry.
const gameStops = {
  tra: ['7000','6250','6240','6230','6220','6210'],
  thsr: ['0990','1000','1010','1020','1030','1035','1040','1043','1047','1050','1060','1070']
};
function gameLeg(t) {
  if(t.sys==='trtc'){
    if(t.segment?.length!==2 || !/^(R|G|BL|BR|O)$/.test(t.line))return null;
    const [from,to]=t.segment;
    const branch=[from,to].find(code=>code==='G03A'||code==='R22A');
    return {from,to,part:t.fraction||0,line:(branch||t.line).toLowerCase()};
  }
  const stops=gameStops[t.sys], pr=t.pr;
  if(!pr || pr.i+1>=t.stops.length)return null;
  const a=t.stops[pr.i].id, b=t.stops[pr.i+1].id;
  const start=stops.indexOf(a), end=stops.indexOf(b);
  if(start<0)return null;
  // A train bound for a station south of Fengtian can still be on the modelled section.
  const beyond=t.sys==='tra' && /^6\d{3}$/.test(b) && +b<6210;
  if(end<=start&&!beyond)return end>=0 ? {reverse:true}:null;
  let distance=pr.f<0 ? 0 : path(t.sys,a,b)?.len*t.fraction;
  if(!Number.isFinite(distance))return null;
  for(let i=start;i<(beyond?stops.length-1:end);i++){
    const from=stops[i],to=stops[i+1];
    const len=path(t.sys,from,to)?.len;
    if(!len)break;
    if(distance<len)return {from,to,part:distance/len};
    distance-=len;
  }
  return null;
}
function gameLinks(t,running){
  const container=$('mapSim');
  if(!container)return;
  const seg=running&&gameLeg(t), modes=$('mapSimModes'), info=$('mapSimInfo');
  window.railAdventure?.update(t,running,seg);
  container.hidden=false;
  modes.hidden=!seg||!!seg.reverse;
  if(modes.hidden){
    info.textContent=seg?.reverse
      ?mapText('模擬器目前只開放南下方向','Only southbound runs are modelled.','シミュレーターは現在、南行きのみ対応しています。')
      :mapText('此區間目前無法進入模擬器','No simulation for this section.','この区間はシミュレーターの対象外です。');
    return;
  }
  const metro=t.sys==='trtc';
  const name=id=>stationLabel(net.st[t.sys][id]);
  const headline=mapText('模擬體驗','Simulator','シミュレーター')+' · '+name(seg.from)+' → '+name(seg.to);
  if(info.textContent!==headline)info.textContent=headline;
  const params=new URLSearchParams({
    src:t.sys,run:metro?t.line:t.no,from:seg.from,to:seg.to,
    part:Math.min(999,Math.round(seg.part*1000)),at:Math.floor(curSec()),replay:sim.on?'1':'0'
  });
  if(t.sys==='tra'&&seg.to==='6210')params.set('extended','1');
  if(metro){
    params.set('line',seg.line);
    params.set('start',seg.from);
    params.set('end',t.dest);
  }
  const url=railLocale.path(metro?'/metro/drive/':t.sys==='thsr'?'/thsr/':'/hualien/');
  const labels=[mapText('駕駛','Drive','運転'),mapText('搭乘','Ride','乗車'),mapText('電影','Cinema','シネマ')];
  modes.querySelectorAll('a').forEach((link,i)=>{
    if(link.textContent!==labels[i])link.textContent=labels[i];
    link.href=url+'?'+params+'&live='+link.dataset.mode;
  });
}
// Keep the original information and all its controls in the expanded sheet.
// The compact readout uses the same service clock as the stop list.
const followCard=$('follow'), followMore=$('followMore');
$('overviewMore').querySelector('summary').textContent=mapText('圖例與更多','Legend and more','凡例・その他');
$('followMore').querySelector('summary').textContent=mapText('分享與更多','Share and more','共有・その他');
$('playTools').querySelector('summary').textContent=mapText('視聽與遊戲','Media and games','映像・音楽・ゲーム');
followMore.ontoggle=()=>{
  if(followMore.open)followMore.scrollIntoView({block:'nearest'});
};
function followPart(tag,id,parent){
  const el=document.createElement(tag);
  el.id=id;el.dataset.original='';
  parent.append(el);
  return el;
}
const brief=followPart('div','fBrief',followCard.querySelector('.focusCard'));
brief.setAttribute('aria-live','polite');
brief.setAttribute('aria-atomic','true');
const briefLabel=followPart('span','fBriefLabel',brief);
const briefStation=followPart('strong','fBriefStation',brief);
const briefTime=followPart('strong','fBriefTime',brief);
const briefState=followPart('span','fBriefState',brief);
const details=followPart('button','fDetails',followCard.querySelector('.fact'));
details.type='button';
details.setAttribute('aria-controls','fStops photoButton followMore');
const story=followPart('a','fStory',followCard);
$('mapSim').before(story);
// Transfer stations have a single guide shared by their different line codes.
const metroGuide={BL11:'G12',BL12:'R10',BL14:'O07',BL15:'BR10',BL23:'BR24',G10:'R08',
  G14:'R11',G16:'BR11',O05:'G09',O06:'R07',O08:'G15',O11:'R13',R05:'BR09'};
function briefUpdate(t,stop,caption,arrival,status,late=false){
  const metro=t.sys==='trtc',id=stop?.id,v=net.st[t.sys]?.[id];
  const name=v?stationLabel(v):stop?.name||'';
  for(const [el,text] of [[briefLabel,caption],[briefStation,name],[briefTime,arrival],[briefState,status]]){
    if(el.textContent!==text)el.textContent=text;
  }
  briefState.classList.toggle('late',late);
  const key=t.sys+'-'+id;
  if(story.dataset.stop===key)return;
  story.dataset.stop=key;
  // Match build_live_stations.py. Non-passenger points have no station page.
  const slug=metro?String(metroGuide[id]||id).toLowerCase():
    (v?.[1]||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  story.hidden=!v||!slug||t.sys==='tra'&&['1001','5170','5998','5999','7140'].includes(String(id));
  if(story.hidden){story.removeAttribute('href');return;}
  story.href=railLocale.path(metro?'/metro/station/'+slug+'/':'/live/'+t.sys+'/'+slug+'/');
  story.textContent=mapText('沿線故事 · '+name+'站指南','Along the line · '+name+' station guide','沿線を知る · '+name+'駅ガイド');
}
let panelT = 0, panelKey = '';
function panel() {
  const el = $('follow');
  if (!follow) { el.hidden = true; return; }
  if (performance.now() - panelT < 500) return; panelT = performance.now();
  el.hidden = false;
  const t = follow;
  gameLinks(t,shown.includes(t));
  if ($('fMovie')) $('fMovie').hidden = !shown.includes(t);
  $('stageTrack').hidden = t.sys === 'trtc' || !shown.includes(t) || t.next < 0 || t.pr.f < 0;
  if (t.sys === 'trtc') {
    briefUpdate(t,{id:t.next,name:t.nextName},mapText('下一站','Next stop','次の駅'),
      t.eta<=0?mapText('進站中','Arriving','まもなく'):mapText('約 '+t.eta+' 分',t.eta+' min','約 '+t.eta+' 分'),
      mapText('進站預估','Estimate','到着予測'));
    $('fRefund').hidden = true;
    $('fTitle').innerHTML = `<b class="dot" style="background:${net.metro.colors[t.line]}"></b>台北捷運　往${t.destName}`;
    $('fNext').textContent = t.eta <= 0 ? `${t.nextName} 進站中` : `下一站 ${t.nextName}・約 ${t.eta} 分鐘`;
    $('fDelay').textContent = '位置由各站進站倒數推算'; $('fStops').innerHTML = '';
    return;
  }
  const isTra = t.sys === 'tra', type = isTra ? tTra(t) : ['#ff9a3c', '高鐵'];
  const key = t.sys + t.no;
  $('fTitle').innerHTML = `<b class="dot" style="background:${type[0]}"></b>${type[1]} ${t.no} 次　往${t.head}`;
  const d = t.delay || 0, running = shown.includes(t), nx = running && t.next >= 0 ? t.stops[t.next] : null;
  const times = estimatedStops(t,t.live);
  const now = running ? t.pr.t + d * 60 : curSec(), notYet = !running && now < times[0].dep;
  const departing=nx&&t.pr.f<0&&t.pr.i===t.next;
  const stop=notYet?t.stops[0]:nx||t.stops.at(-1);
  const nextTime=nx ? times[t.next] : times[0];
  const minutesLeft=nx&&!departing?Math.ceil((nextTime.arr-now)/60):0;
  const caption=notYet?mapText('起站發車','Departs from','始発駅を出発'):departing?mapText('本站開車','Departs','発車'):
    minutesLeft>0?mapText('下一站 · 約 '+minutesLeft+' 分後','Next · ~'+minutesLeft+' min','次の駅 · 約'+minutesLeft+'分後'):
    nx?mapText('下一站預計到達','Next arrival','次の到着予定'):mapText('終點站','Last stop','終着駅');
  const estimate=nx||notYet?hm(departing||notYet?nextTime.dep:nextTime.arr):mapText('已抵達','Arrived','到着済');
  const status=sim.on?mapText('回放','Replay','再生中'):!isTra||!t.live?mapText('依時刻表','Scheduled','時刻表'):
    d>0?mapText('誤點 '+d+' 分',d+' min late',d+' 分遅れ'):mapText('準點','On time','定刻');
  briefUpdate(t,stop,caption,estimate,status,!sim.on&&isTra&&t.live&&d>0);
  $('fNext').textContent = notYet ? `${hm(times[0].dep)} 從${t.stops[0].name}發車` : nx ? (t.pr.f < 0 && t.pr.i === t.next ? `停靠 ${nx.name}\n${hm(nextTime.dep)} 開車` : `下一站 ${nx.name}\n預計 ${hm(nextTime.arr)} 到站`) : '已抵達終點';
  $('fDelay').textContent = sim.on ? `時刻表回放・${hm(curSec())}` : !isTra ? '依時刻表推算（高鐵未提供逐班即時位置）' : !t.live ? '尚無即時資料，依時刻表推算' :
    (d > 0 ? '誤點 '+d+' 分鐘' : '準點')+'・'+reportPlace(t.live)+' · '+window.railData.localTime(t.live.time);
  $('fDelay').className = isTra && t.live && d > 0 ? (d >= 10 ? 'late hard' : 'late') : '';
  $('fRefund').hidden = !(isTra && t.live && d >= 45);
  if (running && t.next >= 0 && t.pr.f >= 0) {
    const strip = $('stageTrack');
    strip.hidden = false;
    const from = t.stops[t.pr.i], leg = key + ':' + t.pr.i;
    if (strip.dataset.leg !== leg) {
      strip.dataset.leg = leg;
      [from, nx].forEach((stop, i) => {
        const button = i ? strip.lastElementChild : strip.firstElementChild;
        const station = net.st[t.sys][stop.id];
        const name = station ? stationLabel(station) : stop.name;
        button.textContent = name;
        button.disabled = !station;
        button.title = mapText(`查看${name}班次`, `Departures at ${name}`, `${name}の発車案内`);
        button.onclick = () => openBoard(t.sys, stop.id, false, i ? {train:t,stop} : null);
      });
    }
    strip.style.setProperty('--fraction', Math.round(t.fraction*1000)/10 + '%');
  }
  const nextKey = [key, t.next, d, t.live?.time, sim.on, notYet, running].join(':');
  if (panelKey !== nextKey) {
    panelKey = nextKey;
    $('fStops').innerHTML = t.stops.map((s, i) => {
      const past = !notYet && (i < t.next || t.next < 0 || !running), cur = running && i === t.next;
      const time = i === 0 ? s.dep : s.arr;
      const when = i === 0 ? times[i].dep : times[i].arr;
      const est = !past && when !== time ? `<em>估 ${hm(when)}</em>` : '';
      const name = escapeText(s.name);
      const stop = !past && i > 0 && net.st[t.sys][s.id] ?
        `<button class="connect-stop" type="button" data-stop="${i}" title="${mapText('查看轉乘班次','View connections','乗り換えを見る')}">${name}</button>` : `<span>${name}</span>`;
      return `<li class="${past ? 'past' : ''}${cur ? ' cur' : ''}">${stop}<time>${hm(time)}</time>${est}</li>`;
    }).join('');
    const list = $('fStops'), cur = list.querySelector('.cur'); if (cur) list.scrollTop = cur.offsetTop - list.clientHeight / 2;
  }
}
function select(t) {
  if (t) window.liveLocation?.close();
  if (t && board.sys) closeBoard();
  if (!t && follow) {
    $('follow').hidden = true;
    map.setPadding({top:0, bottom:0, left:0, right:0});
  }
  if (!t || t.sys === 'trtc') {
    if (/^#(tra|thsr)-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  }
  $('backBoard').hidden = true;
  if (t !== follow && chase) leaveChase();
  if (t !== follow) {
    if (t) {
      panels.follow(1,t);
      window.setLivePhoto?.(t);
      $('follow').style.setProperty('--series',trainColor(t));
      $('fShare').textContent = t.sys === 'trtc' ? '分享下一站' : '分享這班車';
      $('fShare').hidden = t.sys === 'trtc' && !net.st.trtc[t.next];
      if (innerWidth <= 760 && !$('music').hidden) $('music').classList.add('mini');
    }
    followMore.open = false;
    paintJourney(t);
  }
  // Compute pickup availability in the same frame as the new service card.
  follow = t; panelKey = ''; panelT = statT = -Infinity;
  showSave();
  if (t && t.sys !== 'trtc') history.replaceState(null, '', '#' + trainHash(t));
  if (t && map.getZoom() < 10.5) zoomTo = 11.2;
}
function openMetro(id) {
  openBoard('trtc', id);
}
// 線路頁帶來的範圍 #area-西,南,東,北。開啟時直接從那條線開始，不先載入全台底圖。
let areaShown = '';
function areaView() {
  const m = location.hash.match(/^#area-([\d.]+),([\d.]+),([\d.]+),([\d.]+)$/);
  if (!m) return null;
  const [w,s,e,n] = m.slice(1).map(Number);
  if (!(w>118 && s>21 && e<123 && n<26 && w<=e && s<=n)) return null;
  const padding = overviewPadding();
  if (innerWidth>760) padding.left = $('side').getBoundingClientRect().right + 40;   // 不讓側欄蓋住線路西端
  padding.right += 40;
  return {bounds:[[w,s],[e,n]], fit:{padding, maxZoom:14}};
}
function fromHash() {
  const hash = location.hash;
  if (hash==='#delays' || hash==='#refund' || hash==='#trip') {
    if (board.sys) closeBoard();
    if (follow) select(null);
    setTab(hash==='#delays'?'late':hash.slice(1));
    return;
  }
  if (hash === '#taipei') {
    closeBoard(); select(null);
    if (!show.trtc) $('t-trtc').click();
    map.flyTo({ center: [121.535, 25.05], zoom: 12.2, duration: 1200 });
    return;
  }
  if (hash.startsWith('#area-')) {
    const view = hash !== areaShown && areaView();
    areaShown = '';
    if (view) { closeBoard(); select(null); map.fitBounds(view.bounds, {...view.fit, duration:900}); }
    return;
  }
  const metro = hash.match(/^#st-trtc-(\w+)$/);
  if (metro && net.st.trtc[metro[1]]) { openMetro(metro[1]); return; }
  const sm = hash.match(/^#st-(tra|thsr)-(\w+)$/);
  if (sm) { if (net.st[sm[1]][sm[2]]) openBoard(sm[1], sm[2]); return; }
  const m = hash.match(trainPattern);
  if (!m) return;
  const [,sys,no,date] = m;
  const previous = date && date!==serviceDate();
  if (previous && (date!==window.railData.previousDate() || !window.railData.beforeDawn())) {
    return note(mapText('此跨日班次已過，請重新查詢。','This overnight service has ended. Check again.','この日付の列車は運行を終了しました。再検索してください。'));
  }
  const table = date ? (previous ? nightRuns[sys] : trains[sys]) : mapTable(sys);
  const t = table.find(t => t.no===no) || (!date && trains[sys].find(t=>t.no===no));
  if (previous && !t) return note(mapText('查不到這班跨日列車，請回車站頁更新。','Overnight train unavailable. Refresh the station page.','前日発の列車が見つかりません。駅のページで再検索してください。'));
  if (t && t.sys==='tra' && !sim.on && feed.tra==='wait' && !progress(t,curSec())) return;
  if (t) findTrain(t.no, t.sys, t);
}

/* ---------- 車站動態看板：接下來每班車的時間、誤點、現在到哪 ---------- */
const board = { sys: null, id: null, kind: 'all', dir: 'all' };
const norm = n => (n || '').normalize('NFKC').trim().toLowerCase().replace(/^台/, '臺').replace(/(?:車?站|駅|(?: main)? station)$/,'').replace(/[ ’'’-]/g,'');
const stationLabel = v => railLocale.lang==='en' && v[1] ? v[1] : railLocale.lang==='ja'?v[0].replace(/^臺/,'台'):v[0];
// 常用站只保存系統與站碼。附近站依車站座標的直線距離排序，不假設站內可轉乘。
const pinKey = 'live-stations';
function pins() {
  try {
    const saved = JSON.parse(localStorage.getItem(pinKey) || '[]');
    return saved.filter(x => ['tra','thsr','trtc'].includes(x?.sys) &&
      typeof x.id === 'string' && Object.hasOwn(net.st[x.sys], x.id)).slice(0,6);
  } catch { return []; }
}
function showPins() {
  const el = $('pinnedStations'), saved = pins();
  departureStamp = '';
  if (!el) return;
  el.hidden = !saved.length;
  el.replaceChildren();
  for (const {sys,id} of saved) {
    const button = document.createElement('button');
    button.textContent = (sys === 'trtc' ? id : railLocale.tr(sysLabel(sys))) + ' ' + stationLabel(net.st[sys][id]);
    button.onclick = () => openBoard(sys,id);
    el.append(button);
  }
}
function updatePin() {
  const selected = pins().some(x => x.sys === board.sys && x.id === board.id);
  $('pinStation').setAttribute('aria-pressed', String(selected));
  $('pinStation').lastElementChild.textContent = selected ? mapText('已釘選','Saved','保存済み') : mapText('釘選','Save','保存');
}
$('pinStation')?.addEventListener('click', () => {
  const {sys,id} = board;
  if (!sys) return;
  const saved = pins(), pos = saved.findIndex(x => x.sys === sys && x.id === id);
  if (pos >= 0) saved.splice(pos, 1);
  else if (saved.length === 6) return note(mapText('最多可釘選 6 站，請先取消一站。','Remove a saved station first (limit 6).','保存できる駅は6駅までです。'));
  else saved.unshift({sys,id});
  try { localStorage.setItem(pinKey,JSON.stringify(saved)); }
  catch { return note(mapText('瀏覽器無法儲存常用站。','Could not save stations.','駅を保存できません。')); }
  updatePin();
  showPins();
});
const stationDistance = (a,b) => 111200 * Math.hypot((a[3]-b[3])*KX, a[4]-b[4]);
function stationTools(sys, id, swap) {
  if (!$('stationTools')) return;
  updatePin();
  const nearby = $('nearbyLines'), station = net.st[sys][id], options = [];
  for (const key of ['tra','thsr','trtc']) {
    for (const [code, point] of Object.entries(net.st[key])) {
      if ((key === sys && (sys !== 'trtc' || code === id)) || swap === key+'-'+code) continue;
      const distance = stationDistance(station,point);
      if (distance < 500) options.push({key, code, point, distance});
    }
  }
  nearby.replaceChildren();
  for (const {key, code, point, distance} of options.sort((a,b) => a.distance - b.distance).slice(0,4)) {
    const button = document.createElement('button');
    const line = key === 'trtc' ? code : railLocale.tr(sysLabel(key));
    const name = stationLabel(point);
    button.textContent = line + (norm(point[0]) === norm(station[0]) ? '' : ' ' + name);
    if (key === 'trtc') button.style.setProperty('--route', net.metro.colors[code.replace(/[0-9].*/, '')]);
    const meters = Math.round(distance);
    button.title = line + ' ' + name + ' · ' + mapText(`直線約 ${meters} 公尺`, `${meters} m away`, `直線約 ${meters} m`);
    button.setAttribute('aria-label',button.title);
    button.onclick = () => openBoard(key,code);
    nearby.append(button);
  }
}
function metroBoard() {
  const now = Date.now(), list = $('bList');
  const arrivals = sim.on ? [] : live.metro.filter(r => r.StationID === board.id &&
    metroSeconds(r,now) != null && r.DestinationStationName?.Zh_tw)
    .sort((a,b) => metroSeconds(a,now) - metroSeconds(b,now));
  $('board').classList.remove('no-timetable');
  $('bLive').hidden = !sim.on;
  $('bCount').textContent = '';
  $('bSource').textContent = mapText('北捷進站倒數','Metro arrivals','到着案内') +
    (arrivals.length ? ' · ' + window.railData.localTime(Math.max(...arrivals.map(r => r.reportedAt))) : '');
  let html = arrivals.map(r => {
    const dest = net.st.trtc[r.DestinationStationID || r.DestinationStaionID];
    const name = dest ? stationLabel(dest) : r.DestinationStationName.Zh_tw;
    const mins = Math.ceil(metroSeconds(r,now)/60);
    const due = mins ? mapText(`約 ${mins} 分`, `~${mins} min`, `約 ${mins} 分`) : mapText('進站中','Arriving','まもなく');
    const heading = mapText('往 ' + name,'To ' + name,name + ' 方面');
    return `<li class="metro-arrival" data-original=""><span>${escapeText(heading)}</span><strong>${due}</strong></li>`;
  }).join('');
  if (!html) {
    const message = sim.on ? mapText('回放不含北捷進站倒數。','Metro arrivals are available only in live mode.','再生中は到着情報を表示できません。') :
      feed.metro === 'wait' ? mapText('正在讀取進站倒數…','Loading arrivals…','到着情報を取得中…') :
      mapText('目前沒有本站的進站資訊。','No arrivals reported for this station.','この駅の到着情報はありません。');
    const limited = !sim.on && quotaError(feed.metroError);
    html = `<li class="none" data-original="">${limited ? quotaNotice(mapText('台北捷運進站倒數暫停更新。','Taipei Metro arrivals are unavailable.','台北MRTの到着情報を取得できません。')) : message}</li>`;
  }
  if (html !== board.html) { list.innerHTML = html; board.html = html; }
}
$('fStops').addEventListener('click', e => {
  const button = e.target.closest('button[data-stop]');
  if (!button || !follow?.stops) return;
  const stop = follow.stops[Number(button.dataset.stop)];
  if (stop) openBoard(follow.sys, stop.id, false, {train:follow,stop});
});
function connectionTime() {
  const panel = $('connectionTime'), trip = board.connection;
  if (!panel) return null;
  panel.hidden = !trip || board.sys === 'trtc' || blockedSchedules([board.sys]).length > 0;
  if (panel.hidden) return null;
  const {train, stop} = trip;
  const report = !sim.on && train.sys === 'tra' && live.tra.get(train.no);
  const time = estimatedStops(train,report)[train.stops.indexOf(stop)].arr;
  const eta = hm(time);
  const label = mapText(`${train.no} 次預計 ${eta} 到站`,`${train.no} ETA ${eta}`,`${train.no} 列車 ${eta} 到着予定`);
  panel.firstElementChild.textContent = label;
  return time;
}
if ($('connectionGap')) {
  const select = $('connectionGap');
  select.setAttribute('aria-label',mapText('最少轉乘時間','Minimum transfer time','最低乗換時間'));
  select.add(new Option(mapText('全部班次','All trains','全列車'),0));
  for (const min of [5,10,15,30]) {
    select.add(new Option(mapText(`預留 ${min} 分`, `Allow ${min} min`, `乗換 ${min} 分`), min));
  }
  select.onchange = () => { boardT = 0; $('bList').scrollTop = 0; renderBoard(); };
}
function openBoard(sys, id, restore = false, connection = null) {
  if (!net?.st[sys]?.[id]) return;
  if (minimal) minimalMode(false);
  window.liveLocation?.close();
  if (!restore) {
    panels.board(1);
    if (connection !== board.connection && $('connectionGap')) $('connectionGap').value = '10';
    board.connection = connection;
    board.dir = board.kind = 'all';
    document.querySelectorAll('#board .seg button').forEach(b => b.classList.toggle('on', b.dataset.v === 'all'));
  }
  $('bList').scrollTop = 0;
  document.querySelector('main').classList.add('boarding');
  if (innerWidth <= 760 && !$('music').hidden) $('music').classList.add('mini');
  board.sys = sys; board.id = id; boardT = 0;
  select(null);
  const v = net.st[sys][id];
  input.value = railLocale.tr(sysLabel(sys)) + ' ' + stationLabel(v);
  const metro = sys === 'trtc';
  $('bTitle').textContent = metro ? id + ' ' + stationLabel(v) : input.value + (railLocale.lang==='en'?' Station':railLocale.lang==='ja'?'駅':'站');
  $('board').classList.toggle('metro-board', metro);
  if (metro) connectionTime();
  $('board').querySelector('[data-g="dir"]').hidden = metro;
  $('board').querySelector('.bnote').hidden = metro;
  if (!board.pin) {
    const label = document.createElement('span');
    label.className = 'station-pin';
    label.setAttribute('aria-hidden', 'true');
    board.pin = new maplibregl.Marker({element:label, anchor:'bottom', offset:[0,-20]});
  }
  board.pin.getElement().textContent = input.value;
  board.pin.setLngLat([v[3],v[4]]).addTo(map);
  const other = sys === 'tra' ? 'thsr' : 'tra';
  const sameName = !metro && Object.entries(net.st[other]).find(([,st]) => norm(st[0]) === norm(v[0]) && stationDistance(v,st) < 500);
  $('bSwap').hidden = !sameName;
  if (sameName) {
    $('bSwap').textContent = '切換' + sysLabel(other);
    $('bSwap').onclick = () => openBoard(other, sameName[0], false, board.connection);
  }
  if (!show[sys]) $('t-' + sys).click();
  stationTools(sys, id, sameName && other+'-'+sameName[0]);
  window.liveWeather?.station({sys,id,name:stationLabel(v),lon:v[3],lat:v[4],mapText});
  // 高鐵沒有對號／區間之分，方向叫南下、北上
  const kindSeg = document.querySelector('#board [data-g="kind"]'), dirBtns = document.querySelectorAll('#board [data-g="dir"] button');
  kindSeg.hidden = sys !== 'tra';
  if (sys === 'thsr' && board.kind !== 'all') { board.kind = 'all'; kindSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === 'all')); }
  dirBtns[1].textContent = sys === 'thsr' ? '南下' : '順行'; dirBtns[2].textContent = sys === 'thsr' ? '北上' : '逆行';
  $('board').hidden = false;
  history.replaceState(null, '', `#st-${sys}-${id}`);
  remember({ k: 'st', sys, id, name: v[0] });
  renderBoard();
  const offset = innerWidth <= 760 ? [0, (header.offsetHeight - $('board').offsetHeight) / 2] : [-32, 0];
  map.easeTo({ center: [v[3], v[4]], zoom: Math.max(map.getZoom(), metro ? 15 : 12), duration: 650, offset });
}
function closeBoard() {
  board.pin?.remove();
  document.querySelector('main').classList.remove('boarding');
  board.sys = null;
  $('board').hidden = true;
  if (/^#st-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
}
// Index each immutable timetable once. A new service day or recovery replaces
// its array, so neither the station board nor saved trips reuse yesterday's runs.
const stopsByTable = new WeakMap();
function trainsAt(sys,id,at) {
  const table = mapTable(sys,at);
  let byStation = stopsByTable.get(table);
  if (!byStation) {
    byStation = new Map();
    for (const t of table) t.stops.forEach((stop,i) => {
      if (!byStation.has(stop.id)) byStation.set(stop.id,[]);
      const rows = byStation.get(stop.id);
      if (rows.at(-1)?.t !== t) rows.push({t,i});
    });
    stopsByTable.set(table,byStation);
  }
  return byStation.get(id) || [];
}
let boardT = 0;
function renderBoard() {
  if (!board.sys || $('board').hidden) return;
  if (boardT && performance.now() - boardT < (sim.on && sim.x > 1 ? 1000 : 5000)) return;
  boardT = performance.now();
  if (board.sys === 'trtc') return metroBoard();
  const now = curSec(), rows = [], eta = connectionTime();
  const gap = eta == null ? 0 : Number($('connectionGap').value);
  const relative = sec => ((sec - now + 129600) % 86400) - 43200;
  const incoming = gap ? relative(eta) : 0;
  for (const {t,i} of trainsAt(board.sys,board.id)) {
    if (board.dir !== 'all' && String(t.dir) !== board.dir) continue;
    const reserved = t.sys === 'thsr' || !/區間|普快/.test(tTra(t)[1]);
    if (board.kind === 'res' && !reserved) continue;
    if (board.kind === 'local' && reserved) continue;
    const L = !sim.on && t.sys === 'tra' ? live.tra.get(t.no) : null, d = L ? L.delay : 0;
    const st = t.stops[i], dep = i === t.stops.length - 1 ? st.arr : st.dep;
    const times = estimatedStops(t,L)[i];
    const when = i === t.stops.length - 1 ? times.arr : times.dep;
    // 跨午夜：時刻表時間可能大於一天
    const rel = relative(when);
    if (gap && (t === board.connection.train || i === t.stops.length - 1 || rel - incoming < gap*60)) continue;
    if (rel < -120 || rel > Math.max(0,incoming) + 4 * 3600) continue;
    let status, cls = '';
    const on = place(t, now);
    if (on && t.next >= 0 && t.next > i) { status = '已開走'; cls = 'gone'; }
    else if (on && t.next < 0) { status = i === t.stops.length - 1 ? '已到站' : '已開走'; cls = 'gone'; }
    else if (on && t.next === i && t.pr.f < 0) { status = '停靠中'; cls = 'here'; }
    else if (on) {
      const at = t.stops[t.next], name = stationLabel(net.st[t.sys][at.id] || [at.name]);
      status = t.pr.f < 0 ? mapText(at.name + '停靠中', 'at ' + name, name + 'に停車中') : mapText(at.name + '前', 'before ' + name, name + 'の手前');
    }
    else if (rel > 0) status = '未發車';
    else { status = '已開走'; cls = 'gone'; }
    if ((gap && cls === 'gone') || (status === '已開走' && rel < -60)) continue;
    rows.push({ t, i, st, dep, when, d, rel, status, cls, L });
  }
  rows.sort((a, b) => a.rel - b.rel);
  const el = $('bList');
  $('bSource').textContent = sim.on ? statusLabels.replay + ' · ' + hm(now)
    : board.sys === 'thsr' ? mapText('高鐵時刻表','THSR timetable','台湾高鉄の時刻表')
    : sourceCaption({sys:'tra',state:sourceState('tra')});
  $('bLive').hidden = !sim.on;
  const limited = blockedSchedules([board.sys]);
  if (!sim.on && window.railData.beforeDawn() && nightUnavailable[board.sys])
    $('bSource').textContent += mapText(' · 跨日班表未取得',' · Overnight data unavailable',' · 前日発の情報なし');
  $('board').classList.toggle('no-timetable', limited.length > 0);
  $('bCount').textContent = limited.length ? '—' : gap ?
    mapText(`轉乘 ${rows.length} 班`,`${rows.length} connections`,`乗換 ${rows.length} 本`) : '4 小時內 ' + rows.length + ' 班';
  if (limited.length) $('bSource').textContent = mapText('無班表資料','Timetable unavailable','時刻表なし');
  $('board').querySelector('.bnote').hidden = !!limited.length;
  const focused = el.contains(document.activeElement) && document.activeElement.dataset.no;
  const html = rows.map(r => {
    const t = r.t, type = t.sys === 'tra' ? tTra(t) : ['#ff9a3c', '高鐵'], last = r.i === t.stops.length - 1;
    const delay = r.L ? (r.d > 0 ? `<b class="late${r.d >= 10 ? ' hard' : ''}">晚 ${r.d} 分</b>` : '<b class="ok">準點</b>') : t.sys === 'thsr' || sim.on ? '' : '<b class="na">無即時</b>';
    const wait = Math.ceil(r.rel / 60);
    const buffer = Math.floor((r.rel - incoming)/60);
    const mins = gap ? mapText(`轉乘 ${buffer} 分`,`${buffer} min transfer`,`乗換 ${buffer} 分`) : r.cls === 'gone' ? '' : r.rel > 60 ? mapText(wait + ' 分後', 'in ' + wait + ' min', wait + '分後') : r.cls === 'here' ? '' : last ? '即將抵達' : '即將開車';
    return `<li data-sys="${t.sys}" data-no="${t.no}" class="${r.cls}" role="button" tabindex="0">
      <time>${hm(r.when)}${r.when !== r.dep ? `<s>${hm(r.dep)}</s>` : ''}</time>
      <span class="bt"><i class="dot" style="background:${type[0]}"></i>${type[1]} <strong>${t.no}</strong><small>${last ? '終點站' : '往' + t.head}</small></span>
      <span class="bs">${delay}<small>${mins ? mins + mapText('・',' · ','・') : ''}${r.status}</small></span></li>`;
  }).join('') || (limited.length ? `<li class="none">${quotaNotice(scheduleImpact(limited), limited)}</li>` :
    `<li class="none">${trains[board.sys].length ? '接下來 4 小時沒有符合條件的列車' : feed.tt === 'wait' ? '正在讀取班次…' : '時刻表暫時無法取得，稍後自動重試'}</li>`);
  if (html !== board.html) {
    board.html = html;
    el.innerHTML = html;
    if (focused) Array.from(el.children).find(row => row.dataset.no === focused)?.focus({preventScroll:true});
  }
}
function recentItems() {
  try {
    const list = JSON.parse(localStorage.getItem('live-recent') || '[]');
    if (!Array.isArray(list)) return [];
    return list.filter(x => {
      if (x?.k === 'trip') return [x.from,x.to,x.label].every(v => typeof v === 'string' && v.length);
      if (x?.k === 'tr') return railSystems.includes(x.sys) && /^\d+$/.test(x.no) && typeof x.label === 'string';
      return x?.k === 'st' && ['tra','thsr','trtc'].includes(x.sys) && typeof x.id === 'string' &&
        (!net || Object.hasOwn(net.st[x.sys],x.id));
    }).slice(0,6);
  } catch { return []; }
}
function remember(item) {
  try {
    const kf = x => x.k === 'st' ? x.sys + x.id : x.k === 'trip' ? 'trip' + x.from + x.to : 'tr' + x.sys + x.no;
    const key = kf(item);
    let list = recentItems().filter(x => kf(x) !== key);
    list.unshift(item); list = list.slice(0, 6);
    localStorage.setItem('live-recent', JSON.stringify(list));
  } catch (e) {}
  recentUI();
}
function recentUI() {
  departureStamp = '';
  const list = recentItems();
  chips($('recent'), mapText('最近查過','Recent','最近の検索'), list.slice(0,4).map(x => [
    x.k === 'st' ? sysLabel(x.sys) + ' ' + (net?.st[x.sys]?.[x.id] ? stationLabel(net.st[x.sys][x.id]) : x.name) : x.label, () => {
      if (x.k === 'st') openBoard(x.sys, x.id);
      else if (x.k === 'trip') planTrip(x.from, x.to);
      else findTrain(x.no, x.sys);
    }]));
  const seen = new Set(list.slice(0,4).filter(x => x.sys === 'tra').map(x => x.id));
  chips($('hubs'), mapText('常用車站','Stations','主な駅'), !net ? [] : ['1000','1020','3300','4220','4400','7000','1210','6000']
    .filter(id => net.st.tra[id] && !seen.has(id)).slice(0,5).map(id => [stationLabel(net.st.tra[id]), () => openBoard('tra', id)]));
}
// A departure is always for the service date in memory. Never wrap a last
// train into a new day or mix the film's sample timetable into a station board.
let departureStamp = '';
function refreshDeparture() {
  const el = $('departPreview');
  if (!el || !net || compactMap.matches || tab !== 'info' || $('side').classList.contains('folded')) return;
  const now = curSec();
  const tick = [Math.floor(now / 5),sim.on,!!sim.sample,show.tra,show.thsr,trains.tra.length,trains.thsr.length,live.traAt,ttDay].join(':');
  if (tick === departureStamp) return;
  departureStamp = tick;
  if (sim.sample || (!sim.on && ttDay !== serviceDate())) { el.hidden = true; return; }
  const candidates = [...pins(), ...recentItems().filter(x=>x.k==='st'),
    {sys:'tra', id:'1000'}, {sys:'thsr', id:'1000'}];
  let next;
  for (const {sys,id} of candidates) {
    if (!railSystems.includes(sys) || !show[sys] || !net.st[sys][id]) continue;
    next = upcomingAt(sys,id,now);
    if (next) break;
  }
  el.hidden = !next;
  if (!next) return;
  const {sys,id} = next;
  const source = sim.on ? mapText('回放','Replay','再生') :
    next.report ? mapText('預計','Est.','見込') : mapText('表定','Scheduled','時刻表');
  const dest = next.t.stops.at(-1);
  const head = document.createElement('span'), line = document.createElement('strong'), time = document.createElement('time');
  head.textContent = savedOperator(sys) + ' · ' + stationLabel(net.st[sys][id]) +
    ' · ' + mapText('下一班','Next train','次の列車') + ' (' + source + ')';
  line.textContent = next.t.no + mapText(' 次往 ',' to ',' 号　') +
    stationLabel(net.st[sys][dest.id] || [dest.name]) + mapText('','','行き');
  time.textContent = hm(next.dep);
  el.replaceChildren(head,line,time);
  el.onclick = () => openBoard(sys,id);
}
function hasDeparted(t,report,i,now) {
  if (!report) return false;
  const {k,stops} = prediction(t,report);
  // Some origin rows appear long before the scheduled start.
  return k > i || (k === i && report.status === 2 && (i > 0 || now >= stops[0].dep));
}
function upcomingAt(sys,id,now) {
  let next;
  for (const {t,i} of trainsAt(sys,id)) {
    if (i === t.stops.length - 1) continue;
    const report = !sim.on && sys === 'tra' && live.tra.get(t.no);
    const times = estimatedStops(t,report);
    const dep = times[i].dep - (serviceClock(times,now)-now);
    if (dep < now || dep > now + 4*3600 || (next && dep >= next.dep)) continue;
    if (hasDeparted(t,report,i,now)) continue;
    next = {sys,id,t,dep,report};
  }
  return next;
}
function chips(box, title, items) {
  box.hidden = !items.length;
  const head = document.createElement('span');
  head.textContent = title;
  box.replaceChildren(head, ...items.map(([text,open]) => {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = text; button.onclick = open;
    return button;
  }));
}
function planTrip(from, to) { $('tFrom').value = from; $('tTo').value = to; setTab('trip'); runTrip(); }
// 還沒查之前，先給幾條最常查的路線
function tripPicks() {
  const name = id => stationLabel(net.st.tra[id]);
  const box = $('tripPicks');
  if (box) chips(box, mapText('常查路線','Popular routes','よく検索される区間'), [['1000','4400'],['1000','7000'],['1000','3300'],['1000','1210'],['3300','4400'],['4400','6000']]
    .map(([a,b]) => [name(a) + ' → ' + name(b), () => planTrip(name(a), name(b))]));
}
$('bList').onclick = e => {
  const li = e.target.closest('li[data-no]'); if (!li) return;
  const {sys, id} = board, scroll = $('bList').scrollTop, previous = sim.on ? {sec:curSec(), x:sim.x} : null;
  findTrain(li.dataset.no, li.dataset.sys);
  const resumeLive = !previous && sim.on;
  $('backBoard').hidden = false;
  $('backBoard').textContent = '回到' + sysLabel(sys) + net.st[sys][id][0] + '站' + (resumeLive ? '即時看板' : '看板');
  $('backBoard').onclick = () => {
    if (resumeLive) goLive();
    if (previous) setSim(previous.sec, previous.x);
    openBoard(sys, id, true);
    $('bList').scrollTop = scroll;
    $('bClose').focus({preventScroll:true});
  };
};
$('bList').onkeydown = e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.click(); }
};
$('bClose').onclick = closeBoard;
$('bLive').onclick = () => { goLive(); renderBoard(); };
document.querySelectorAll('#board .seg button').forEach(b => b.onclick = () => {
  const g = b.parentElement.dataset.g; board[g] = b.dataset.v; boardT = 0;
  $('bList').scrollTop = 0;
  b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  renderBoard();
});

/* ---------- 分頁：概況／查路線／誤點榜／退費 ---------- */
let tab = 'info';
function foldSide(folded) {
  $('side').classList.toggle('folded', folded);
  if (folded) $('side').classList.remove('tall');
  $('fold').setAttribute('aria-expanded', String(!folded));
  $('fold').setAttribute('aria-label', folded ? '展開面板' : '收合面板');
}
/* 手機的面板從下方拉出。拖把手停在最近的高度，點一下則展開或收合 */
const phone = matchMedia('(max-width:760px) and (min-height:501px)');
function sheet(el, grip, {snaps, pick, tap}) {
  let from = null, moved = false, frame = 0;
  const heightAt = y => clamp(from.h + from.y - y, from.heights[0], from.heights[2]);
  function draw() {
    frame = 0;
    el.classList.add('dragging');
    if (from.compact) el.classList.remove(from.compact);
    el.style.height = heightAt(from.last) + 'px';
  }
  grip.addEventListener('pointerdown', e => {
    if (!phone.matches || e.button || !e.isPrimary || from) return;
    // 每次手勢只量一次。快速拖曳時同一幀可收到多筆事件，避免寫入高度後立刻強制重排。
    const compact = ['folded','low'].find(name => el.classList.contains(name));
    from = {id:e.pointerId, y:e.clientY, h:el.offsetHeight, heights:snaps(), compact,
      at:e.timeStamp, last:e.clientY, v:0};
    moved = false;
    grip.setPointerCapture(e.pointerId);
  });
  grip.addEventListener('pointermove', e => {
    if (from?.id !== e.pointerId) return;
    if (!moved && Math.abs(e.clientY - from.y) < 6) return;
    moved = true;
    const dt = Math.max(1, e.timeStamp - from.at);
    const speed = (e.clientY - from.last) / dt;
    from.v += (speed - from.v) * Math.min(1, dt / 40);
    from.last = e.clientY; from.at = e.timeStamp;
    if (!frame) frame = requestAnimationFrame(draw);
  });
  function end(e) {
    if (!from || (e.pointerId != null && from.id !== e.pointerId)) return;
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    if (moved) {
      el.classList.remove('dragging'); el.style.height = '';
      if (e.type === 'pointerup') {
        // 停住才放開時，以實際位置為準。只有快速甩動才加上慣性。
        const speed = e.timeStamp - from.at < 80 ? clamp(from.v,-1.6,1.6) : 0;
        const goal = heightAt(e.clientY) - speed * 130;
        const all = from.heights;
        pick(all.reduce((best,h,i) => Math.abs(h - goal) < Math.abs(all[best] - goal) ? i : best, 0));
      } else if (from.compact) el.classList.add(from.compact);
    }
    from = null;
  }
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
  grip.addEventListener('lostpointercapture', end);
  addEventListener('resize', end);
  addEventListener('blur', end);
  grip.addEventListener('click', e => { if (moved && e.detail) { moved = false; e.preventDefault(); return; } tap(); });
}
const roof = () => $('map').offsetHeight - 78;   // 與 CSS 的最高位置一致，留下搜尋列
const safeBottom = () => parseFloat(getComputedStyle($('side')).paddingBottom);
sheet($('side'), $('fold'), {
  snaps:() => [78 + safeBottom(), Math.min($('map').offsetHeight * .56, 520), roof()],
  pick:i => { foldSide(i === 0); $('side').classList.toggle('tall', i === 2); },
  tap:() => { $('side').classList.remove('tall'); foldSide(!$('side').classList.contains('folded')); },
});
const panels = {};
for (const id of ['follow','board']) {
  const el = $(id), grip = el.querySelector('.grip');
  const size = i => { el.classList.toggle('low', i === 0); el.classList.toggle('tall', i === 2); grip.setAttribute('aria-expanded', String(i > 0)); };
  if(id==='follow'){
    const pick=(i,service=follow)=>{
      if(i===2 && el.classList.contains('tall'))return;
      size(i);
      el.scrollTop=0;
      if(i!==2)followMore.open=false;
      details.textContent=i===2?mapText('收合','Less','折りたたむ'):
        service?.sys==='trtc'?mapText('詳情','Details','詳細'):mapText('各站時間','Stops','停車駅');
      details.setAttribute('aria-expanded',String(i===2));
      if(i===2){
        const list=$('fStops'),cur=list.querySelector('.cur');
        if(cur)list.scrollTop=cur.offsetTop-list.clientHeight/2;
      }
    };
    details.onclick=()=>pick(el.classList.contains('tall')?chase?0:1:2);
    sheet(el,grip,{
      snaps:()=>[69+Math.max(10,safeBottom()),Math.min(250,Math.max(182,innerHeight*.29)),Math.min(roof()-8,innerHeight*.76)],
      pick,tap:()=>pick(el.classList.contains('low')||el.classList.contains('tall')?1:2)
    });
    panels.follow=pick;pick(1);
    continue;
  }
  sheet(el, grip, {
    snaps:() => [110+Math.max(12,safeBottom()), Math.min(innerHeight * .62, 555, roof()-8), roof()],
    pick:size, tap:() => size(el.classList.contains('low') || el.classList.contains('tall') ? 1 : 2)
  });
  panels[id] = size; size(1);
}
// 矮螢幕即使沒有底部面板，橫向縮到 760px 以下也需要讓出定位與地圖工具。
const compactMap = matchMedia('(max-width:760px)');
foldSide(compactMap.matches);
compactMap.addEventListener('change', () => foldSide(compactMap.matches));
phone.addEventListener('change', () => foldSide(compactMap.matches));
function setTab(k) {
  tab = k;
  foldSide(false);
  document.querySelectorAll('.tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === k); b.setAttribute('aria-selected', String(b.dataset.tab === k)); });
  document.querySelectorAll('.pane').forEach(p => p.hidden = p.dataset.pane !== k);
  if (/^#(delays|refund|trip)$/.test(location.hash) && k!==(location.hash==='#delays'?'late':location.hash.slice(1)))
    history.replaceState(null,'',location.pathname+location.search);
  if (k === 'info') drawSaved();
  if (k === 'trip') commutes.refresh();
  if (k === 'late') { lateT = -Infinity; renderLate(); }
  if (innerWidth <= 760 && !$('music').hidden) $('music').classList.add('mini');
}
// 手機上再點一次目前的分頁就收起來
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  if (phone.matches && b.dataset.tab === tab && !$('side').classList.contains('folded')) foldSide(true);
  else setTab(b.dataset.tab);
});
$('fRefund').onclick = () => { if (innerWidth <= 760) select(null); setTab('refund'); };

/* 查路線：兩站之間接下來的臺鐵、高鐵班次、時間、票價 */
const mins = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} 小時 ${m % 60} 分` : `${m} 分`; };
// 路線頁與查路線共用同一份參考票價，來回只存一筆。開啟分享連結不會自動補查票價。
let fareIndex;
const fareKey = ({sys,a,b}) => [sys,...[a,b].sort()].join('-');
const fareCache = new Map();
function referenceFare(index, row) {
  const fare = index?.[fareKey(row)];
  if (row.sys === 'thsr') return fare && {adult:fare.std, free:fare.free, biz:fare.biz};
  const values = fare?.[row.t.code];
  return values && {adult:values[0], half:values[1]};
}
// 只在按下查價按鈕時補查缺漏。重複查詢共用同一個 Promise，失敗時也保留冷卻期。
function fetchFare(row, requested) {
  const key = fareKey(row), saved = fareCache.get(key);
  if (saved?.until > Date.now()) return saved.data;
  if (!requested) return;
  const [sys,a,b] = key.split('-');
  const path = sys === 'tra' ? '/v3/Rail/TRA' : '/v2/Rail/THSR';
  const entry = {until:Date.now()+120000};
  entry.data = api(`${path}/ODFare/${a}/to/${b}`).then(data => {
    const records = sys === 'tra' ? data?.ODFares : data;
    if (!Array.isArray(records) || !records.length) return [];
    entry.until = Date.now()+86400000;
    return records;
  }).catch(e => {
    entry.until = Math.max(entry.until, e.retryAt || 0);
    return [];
  });
  fareCache.set(key, entry);
  return entry.data;
}
function ticketFare(records, row) {
  if (row.sys === 'thsr') {
    const g = c => records[0]?.Fares?.find(x => x.TicketType === 1 && x.FareClass === 1 && x.CabinClass === c)?.Price;
    return {adult:g(1), free:g(3), biz:g(2)};
  }
  // 向 TDX 只查站碼較小到較大的方向，反向乘車時須對調順逆行。
  const dir = row.a > row.b ? 1-row.t.dir : row.t.dir;
  const options = records.filter(o => String(o.TrainType) === String(row.t.code)).sort((x,y) => x.TravelDistance-y.TravelDistance);
  const match = options.find(o => o.Direction === dir) || options[0];
  const g = k => match?.Fares?.find(x => x.TicketType === 1 && x.FareClass === k)?.Price;
  return {adult:g(1), half:g(3)};
}
// 城市名對到臺鐵、高鐵站名不同的地方：高雄的高鐵站是左營，雲林的臺鐵大站是斗六
const CITY_ST = { '高雄': { thsr: '左營' }, '雲林': { tra: '斗六' } };
const hsPrefix = /^(?:[台臺][灣湾]高[鐵鉄]|高[鐵鉄]|thsr|hsr)\s*/i;
const traPrefix = /^(?:[台臺][鐵鉄]|tra(?!in))\s*/i;
const metroPrefix = /^(?:[台臺]北捷運|北捷|捷運|[台臺]北MRT|MRT|TRTC)\s*/i;
const stationKeys = {tra:new Map(),thsr:new Map()}, searchStations = [];
const stationKey = value => norm(value).replace(/_/g,'');
function stationIds(q) {
  q = q.normalize('NFKC').trim();
  const hs = hsPrefix.test(q), tra = traPrefix.test(q), n = stationKey(q.replace(hsPrefix,'').replace(traPrefix,''));
  if (!n) return {};
  const alias = CITY_ST[({kaohsiung:'高雄',yunlin:'雲林'})[n]||n] || {};
  const pick = sys => stationKeys[sys].get(n) || stationKeys[sys].get(alias[sys]);
  return {tra:hs ? null : pick('tra'), thsr:tra ? null : pick('thsr')};
}
function fillStations() {
  const names = new Set();
  for (const sys of ['tra','thsr','trtc']) for (const [id,v] of Object.entries(net.st[sys])) {
    const zh = stationKey(v[0]), en = stationKey(v[1]), title = stationLabel(v);
    const popular = ['臺北','新竹','臺中','高雄','左營','花蓮'].includes(zh);
    searchStations.push({sys,id,title,zh,en,popular,code:sys==='trtc'?id.toLowerCase():''});
    if (sys==='trtc') continue;
    const keys = stationKeys[sys];
    for (const key of [zh,en]) if (key && !keys.has(key)) keys.set(key,id);
    names.add(sys==='tra'?title:railLocale.tr('高鐵')+' '+title);
  }
  $('stList').innerHTML = [...names].map(n => `<option value="${n}">`).join('');
}
function fitTrip(A, B) {
  const coords = ['tra','thsr'].flatMap(sys => A[sys] && B[sys] ?
    [net.st[sys][A[sys]], net.st[sys][B[sys]]] : []);
  if (!coords.length || follow || board.sys) return;
  const bounds = new maplibregl.LngLatBounds();
  for (const station of coords) bounds.extend([station[3],station[4]]);
  const side = $('side').getBoundingClientRect();
  const low = phone.matches;   // 面板在下面；其他版面都在左邊
  const top = low ? header.offsetHeight + 56 : H < 420 ? 95 : 124;
  const bottom = low ? Math.min(H - side.top + 20, H - top - 90) : 80;
  map.fitBounds(bounds,{padding:{top,bottom,left:low ? 25 : side.right + 18,right:low ? 62 : 115},
    maxZoom:12,duration:400});
}
function tripRows(A,B,from) {
  const rows = [];
  const now = curSec(), upcoming = from >= Math.floor(now/60)*60;
  for (const sys of ['tra', 'thsr']) {
    const a = A[sys], b = B[sys]; if (!a || !b || a === b) continue;
    for (const {t,i} of trainsAt(sys,a,from)) {
      const j = t.stops.findIndex(x => x.id === b);
      if (j <= i) continue;
      const report = !sim.on && sys === 'tra' && feed.tra !== 'stale' && live.tra.get(t.no);
      if (upcoming && hasDeparted(t,report,i,now)) continue;
      const times = estimatedStops(t,report), delay = report?.delay || 0;
      const dep = times[i].dep, arr = times[j].arr;
      // Only looping replay can wrap this morning's departures into tomorrow.
      const difference = dep - serviceClock(times,from);
      const rel = sim.on ? (difference + 86400) % 86400 : difference;
      if (rel < 0 || rel > 6 * 3600) continue;
      rows.push({ t, delay, sys, a, b, dep, arr, rel, dur: arr - dep });
    }
  }
  // Compare within each system so a faster HSR service never hides TRA options.
  const best = {};
  for (const row of rows) best[row.sys] = Math.min(best[row.sys] ?? Infinity,row.dur);
  return rows.filter(r => r.dur < Math.max(best[r.sys] * 2.5, best[r.sys] + 3600));
}

// Keep station IDs locally so the same commute works in all three languages.
// The saved board uses the loaded timetable and reports only, including in replay.
const commutes = (() => {
  const key = 'live-commutes';
  const panel = document.createElement('details');
  panel.className = 'commute';
  panel.hidden = true;
  panel.dataset.original = '';
  const heading = document.createElement('summary');
  const list = document.createElement('div');
  panel.append(heading, list);
  $('trip').before(panel);
  let pairs = [], stamp = '', updateSave;
  const id = a => (a.tra || '') + '/' + (a.thsr || '');
  const same = (a,b) => id(a) === id(b);
  const index = (a,b) => pairs.findIndex(([x,y]) => same(a,x) && same(b,y) || same(a,y) && same(b,x));
  function label(a) {
    for (const sys of railSystems) {
      if (!a[sys]) continue;
      const name = stationLabel(net.st[sys][a[sys]]);
      if (same(stationIds(name),a)) return name;
      if (!a.tra || !a.thsr) return savedOperator(sys) + ' ' + name;
    }
    return '';
  }
  function load() {
    if (!net) return;
    const valid = a => a && railSystems.every(k => a[k] == null ||
      typeof a[k] === 'string' && Object.hasOwn(net.st[k],a[k])) && !!label(a);
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      pairs = data.slice(0,4).filter(p => Array.isArray(p) && p.length === 2 && p.every(valid) &&
        railSystems.some(k => p[0][k] && p[1][k] && p[0][k] !== p[1][k]));
    } catch { pairs = []; }
    render();
  }
  function change(a,b) {
    const i = index(a,b);
    if (i < 0 && pairs.length >= 4) {
      note(mapText('最多收藏 4 條路線，請先移除一條。','Remove a route first (limit 4).','保存できる区間は4件までです。'));
      return;
    }
    const next = i < 0 ? [[a,b], ...pairs] : pairs.filter((_,n) => n !== i);
    try { localStorage.setItem(key,JSON.stringify(next)); }
    catch { note(mapText('請允許瀏覽器儲存網站資料。','Allow site storage to save routes.','保存するにはサイトデータの保存を許可してください。')); return; }
    pairs = next;
    if (!pairs.length) panel.open = false;
    render();
    if (i < 0) panel.closest('.pane').scrollTop = 0;
  }
  function refresh() {
    if (!net || !pairs.length || !panel.open || tab !== 'trip' || panel.closest('.pane').hidden) return;
    const minute = Math.floor(curSec()/60);
    const tick = [minute,sim.on,feed.tt,trains.tra.length,trains.thsr.length,live.traAt].join(':');
    if (stamp === tick) return;
    stamp = tick;
    pairs.forEach(([a,b],i) => {
      const line = list.children[i].querySelector('small');
      const next = tripRows(a,b,minute*60).sort((x,y) => x.rel-y.rel)[0];
      const systems = railSystems.filter(k => a[k] && b[k] && a[k] !== b[k]);
      const prefix = sim.on ? mapText('回放','Replay','再生') : mapText('下一班','Next','次発');
      line.textContent = next ? prefix + ' · ' + hm(next.dep) + ' ' + savedOperator(next.sys) + ' ' + next.t.no +
        (next.delay ? ' +' + next.delay + mapText(' 分',' min','分') : mapText(' 表訂',' scheduled',' 時刻表')) :
        feed.tt === 'wait' ? mapText('載入中','Loading','読込中') :
        systems.some(k => !trains[k].length) ? mapText('時刻表未取得','Timetable unavailable','時刻表なし') :
        mapText('6 小時內無直達車','No direct train within 6 h','6時間以内の直通列車なし');
    });
  }
  function render() {
    stamp = '';
    panel.hidden = !pairs.length;
    heading.textContent = mapText('常用路線','My routes','保存した区間') + ' · ' + pairs.length;
    list.replaceChildren();
    for (const [a,b] of pairs) {
      const row = document.createElement('div');
      const from = label(a), to = label(b);
      function button(text,action) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = text; btn.onclick = action;
        row.append(btn);
        return btn;
      }
      function open(x,y) {
        panel.open = false;
        $('tWhen').value = '';
        planTrip(x,y);
        panel.closest('.pane').scrollTop = 0;
        heading.focus({preventScroll:true});
      }
      const name = from + ' → ' + to;
      button(name,() => open(from,to)).append(document.createElement('small'));
      const back = button(mapText('回程','Return','復路'),() => open(to,from));
      back.setAttribute('aria-label',back.textContent + ' ' + to + ' → ' + from);
      const remove = button('×',() => {
        change(a,b);
        (pairs.length ? heading : $('tFrom')).focus({preventScroll:true});
      });
      remove.setAttribute('aria-label',mapText('移除 ','Remove ','削除 ') + name);
      list.append(row);
    }
    refresh();
    if ($('saveTrip')) updateSave?.();
  }
  function bind(btn,a,b) {
    updateSave = () => {
      const saved = index(a,b) >= 0;
      btn.setAttribute('aria-pressed', String(saved));
      btn.textContent = saved ? mapText('已收藏','Saved','保存済み') : mapText('收藏路線','Save','区間保存');
    };
    updateSave();
    btn.onclick = () => change(a,b);
  }
  panel.ontoggle = refresh;
  window.addEventListener('storage', e => { if (!e.key || e.key === key) load(); });
  return {load,bind,refresh,pairs:()=>pairs,label};
})();

let tripRequest = 0, activeTrip;
const tripStamp = () => [sim.on,feed.tra,live.traAt,live.tra.size,trains.tra.length,trains.thsr.length].join('/');
// Keep the selected departure window and paid-for fare results. Neither a
// live report nor an expired delay should trigger a lookup or move the map.
function refreshTrip() {
  const result=activeTrip;
  if(!result || result.loading || tab!=='trip')return;
  if(result.day!==ttDay){
    activeTrip=null;
    window.liveCommute?.route(null);
    $('tripOut').textContent=mapText('日期已變更，請重新查詢。','The date changed. Search again.','日付が変わりました。もう一度検索してください。');
    return;
  }
  const stamp=tripStamp();
  if(result.stamp===stamp)return;
  result.stamp=stamp;
  const rows=tripRows(result.A,result.B,toSec(result.route.depart));
  const old=result.rows;
  const same=result.replay===sim.on && rows.length===old.length &&
    rows.every((r,i)=>r.t===old[i].t&&r.delay===old[i].delay&&r.dep===old[i].dep&&r.arr===old[i].arr);
  if(same)return;
  const previous=new Map(old.map(r=>[r.t,r]));
  for(const row of rows){
    const matched=previous.get(row.t);
    row.price=matched?.price||referenceFare(result.index,row);
    row.checked=matched?.checked;
  }
  old.splice(0,old.length,...rows);
  result.replay=sim.on;
  result.limited=blockedSchedules(result.systems);
  const out=$('tripOut'), focused=document.activeElement;
  const operator=out.querySelector('[aria-pressed=true]')?.dataset.op;
  const pane=out.closest('.pane'), top=pane.scrollTop;
  drawTrips(result,$('sortTrip')?.value||'time',rows.some(r=>r.sys===operator)?operator:'all');
  pane.scrollTop=top;
  if(focused && !focused.isConnected){
    const {no,sys,op}=focused.dataset;
    const target=no ? Array.from(out.querySelectorAll('[data-no]')).find(b=>b.dataset.no===no&&b.dataset.sys===sys) :
      op ? out.querySelector('[aria-pressed=true]') : $(focused.id);
    (target||$('sortTrip')).focus({preventScroll:true});
  }
}
// 時刻表還沒到就按了查詢，載好後自動補查
let tripWaiting = false;
const noTimetable = () => mapText('今日時刻表暫時無法取得。','Today’s timetable is unavailable.','本日の時刻表を取得できません。');
async function runTrip() {
  activeTrip=null;
  window.liveCommute?.route(null);
  const request = ++tripRequest;
  tripWaiting = !net || feed.tt === 'wait';
  if (tripWaiting) { $('tripOut').innerHTML = '<p class="hint">時刻表載入中，好了就會列出班次。</p>'; return; }
  if (feed.tt === 'down' && !blockedSchedules(railSystems).length) { $('tripOut').innerHTML = '<p class="hint">' + noTimetable() + '</p>'; return; }
  const A = stationIds($('tFrom').value), B = stationIds($('tTo').value), out = $('tripOut');
  if ((!A.tra && !A.thsr) || (!B.tra && !B.thsr)) { out.innerHTML = '<p class="hint">找不到這個車站，可以從下拉選單挑。</p>'; return; }
  if (['tra','thsr'].every(k => !A[k] || !B[k] || A[k] === B[k])) {
    out.innerHTML = '<p class="hint">請選同一鐵路系統內兩個不同的車站。</p>'; return;
  }
  const from = $('tWhen').value ? toSec($('tWhen').value) : Math.floor(curSec()/60)*60;
  $('tWhen').value = hm(from);
  const list = tripRows(A,B,from);
  const systems = railSystems.filter(sys => A[sys] && B[sys] && A[sys] !== B[sys]);
  const limited = blockedSchedules(systems);
  if (!list.length && limited.length) { out.innerHTML = quotaNotice(scheduleImpact(limited), limited); return; }
  if (!list.length && systems.some(sys => !trains[sys].length)) {
    out.textContent = mapText('今日時刻表暫時無法取得。','Today’s timetable is unavailable.','本日の時刻表を取得できません。');
    return;
  }
  if (!list.length) { out.innerHTML = `<p class="hint">接下來 6 小時沒有直達車。臺鐵、高鐵站名不同時（例如高鐵台中在烏日）可以試試看「高鐵」開頭的站名。</p>`; return; }
  remember({ k: 'trip', from: $('tFrom').value.trim(), to: $('tTo').value.trim(), label: `${$('tFrom').value.trim()}→${$('tTo').value.trim()}` });
  const results = activeTrip = {rows:list, A, B, limited, systems, loading:true, day:ttDay, stamp:tripStamp(),
    replay:sim.on,route:{from:$('tFrom').value.trim(),to:$('tTo').value.trim(),depart:hm(from)}};
  drawTrips(results, 'time', 'all');
  fitTrip(A, B);
  fareIndex ||= fetch('/live/fares.json', {signal:AbortSignal.timeout(6000)})
    .then(r => r.ok ? r.json() : null).catch(() => null);
  const index = await fareIndex;
  if (request !== tripRequest) return;
  results.index=index;
  if (!index) fareIndex = null; // 暫時斷線時，下一次路線查詢再試一次靜態檔
  for (const r of list) r.price = referenceFare(index, r);
  const redraw = () => drawTrips(results, $('sortTrip')?.value || 'time', out.querySelector('[aria-pressed=true]')?.dataset.op || 'all');
  results.lookup = async operator => {
    results.loading = true;
    if (operator) redraw();
    const missing = list.filter(r => !Number.isFinite(r.price?.adult) && (!operator || operator === 'all' || r.sys === operator));
    await Promise.all([...new Set(missing.map(r => r.sys))].map(async sys => {
      const rows = missing.filter(r => r.sys === sys);
      const records = await fetchFare(rows[0], !!operator);
      if (!records) return;
      for (const r of rows) {
        r.price = ticketFare(records, r);
        r.checked = true;
      }
    }));
    if (request !== tripRequest) return;
    results.loading = false;
    redraw();
  };
  await results.lookup(); // 初次顯示只套用已查過的票價
}
function drawTrips(results, sort, operator) {
  window.liveCommute?.route(results,operator);
  const {rows, loading} = results;
  const source=(results.replay ? mapText('回放 ','replay ','再生 ') : '') + results.route.depart;
  const filtered = rows.filter(r => operator === 'all' || operator === r.sys);
  const price = r => r.price?.adult ?? Infinity;
  const ordered = filtered.sort((a,b) =>
    (sort === 'fare' ? price(a) - price(b) : sort === 'fast' ? a.dur - b.dur : 0) || a.rel - b.rel);
  const ex = (key, label) => `<option value="${key}" ${sort === key ? 'selected' : ''}>${label}</option>`;
  const controls = ['all','tra','thsr'].map(k => {
    const own = k === 'all' ? rows : rows.filter(r => r.sys === k), low = Math.min(...own.map(price));
    const unavailable = results.limited.includes(k);
    const facts = unavailable ? mapText('無班表資料','Timetable unavailable','時刻表なし') :
      !own.length ? '無直達車' : k === 'all' ? '依出發時間' : '最快 <span>' + mins(Math.min(...own.map(r => r.dur))) + '</span>';
    const fare = k !== 'all' && Number.isFinite(low) ? `<small>${mapText(`NT$ ${low.toLocaleString('en-US')} 起`,`NT$ ${low.toLocaleString('en-US')}+`,`NT$ ${low.toLocaleString('en-US')}〜`)}</small>` : '';
    return `<button type="button" data-op="${k}" class="${k}" aria-pressed="${operator===k}" ${own.length ? '' : 'disabled'}><b>${k==='all'?'全部':sysLabel(k)}<em>${unavailable ? '—' : own.length}</em></b><small>${facts}</small>${fare}</button>`;
  }).join('');
  const cards = ordered.map(r => {
    const t = r.t, type = r.sys === 'tra' ? tTra(t) : ['#ff9a3c','高鐵'];
    const delay = r.delay > 0 ? `<strong class="journey-late">晚 ${r.delay} 分</strong>` : '';
    const fareText = Number.isFinite(price(r)) ? `NT$ ${price(r).toLocaleString('en-US')}` : loading ? '查價中…' : r.checked ? '暫無票價' : '—';
    const alt = r.sys === 'tra' ? [['半票',r.price?.half]] : [['自由座',r.price?.free],['商務',r.price?.biz]];
    const fares = alt.filter(([,p])=>Number.isFinite(p)).map(([name,p]) => name+' '+p).join(' · ');
    const {dep,arr} = r;
    return `<li><button type="button" data-sys="${r.sys}" data-no="${t.no}" style="--series:${type[0]}">
      <span class="fare-service"><b>${type[1]} ${t.no}</b>往${t.head} ${delay}</span>
      <span class="cost">${fareText}</span>
      <span class="connection"><time>${hm(dep)}</time><span>${mins(r.dur)}</span><time>${hm(arr)}${Math.floor(arr/86400)>Math.floor(dep/86400)?'<sup>+1</sup>':''}</time></span>
      <small>${net.st[r.sys][r.a][0]} 至 ${net.st[r.sys][r.b][0]}</small><small>${fares}</small>
    </button></li>`;
  }).join('');
  const operators = [...new Set(rows.map(r => r.sys))];
  const canCheck = !loading && filtered.some(r => !Number.isFinite(price(r)) && !r.checked);
  const fareInfo = loading ? '正在查詢票價' : filtered.some(r => Number.isFinite(price(r)))
    ? mapText('全票參考價','Indicative adult fares','大人運賃の目安') : canCheck ? '' : '暫無票價';
  $('tripOut').innerHTML = `${results.limited.length ? quotaNotice(scheduleImpact(results.limited), results.limited) : ''}<div class="compare" role="group" aria-label="${mapText('鐵路系統','Operator','鉄道会社')}">${controls}</div>
    <div class="trip-info"><p class="trip-source">${mapText(`${source}起 6 小時`,`6 hours from ${source}`,`${source}から6時間`)}${fareInfo?' · '+fareInfo:''}${rows.some(r => r.delay>0)?' · 已計入誤點':''}</p>
    <select id="sortTrip" aria-label="班次排序">${ex('time','出發早')}${ex('fast','時間短')}${ex('fare','票價低')}</select>
    <button type="button" id="saveTrip" data-original></button>
    <button type="button" id="tripShare">分享路線</button></div>
    ${canCheck ? `<div class="sortbar"><button type="button" id="tripFare">${mapText('查詢未列出的票價','Look up missing fares','未表示の運賃を調べる')}</button></div>` : ''}
    <ol class="triplist">${cards||'<li class="hint">'+mapText('此時段無直達班次','No direct service in this period','この時間帯は直通列車がありません')+'</li>'}</ol>
    <p class="book">${operators.includes('tra') ? '<a href="https://www.railway.gov.tw/tra-tip-web/tip/tip001/tip121/query" target="_blank" rel="noopener">臺鐵訂票</a>' : ''}${operators.includes('thsr') ? '<a href="https://irs.thsrc.com.tw/IMINT/" target="_blank" rel="noopener">高鐵訂票</a>' : ''}</p>
    <small class="bnote">票價與時刻以營運單位公告為準。選取未發車的班次會進入時刻表回放。</small>`;
  commutes.bind($('saveTrip'),results.A,results.B);
  $('tripShare').onclick = () => shareMap(results.route.from + ' 至 ' + results.route.to, '', results.route);
  if (canCheck) $('tripFare').onclick = () => results.lookup(operator);
  $('sortTrip').onchange = e => { drawTrips(results, e.target.value, operator); $('sortTrip').focus({preventScroll:true}); };
  document.querySelectorAll('#tripOut [data-op]').forEach(button => button.onclick = () => {
    drawTrips(results, sort, button.dataset.op);
    document.querySelector('#tripOut [aria-pressed=true]').focus({preventScroll:true});
  });
}
function followFromList(el, sys, k) {
  const pane = el.closest('.pane'), y = pane.scrollTop;
  const prev = sim.on ? {sec:curSec(), x:sim.x} : null;
  findTrain(el.dataset.no,sys);
  if (!follow) return;
  $('backBoard').hidden = false;
  $('backBoard').textContent = k === 'trip' ? '返回查詢結果' : '返回誤點榜';
  $('backBoard').onclick = () => {
    select(null);
    if (prev) setSim(prev.sec, prev.x);
    else if (sim.on) goLive();
    setTab(k);
    pane.scrollTop = y;
    if (k === 'trip') fitTrip(stationIds($('tFrom').value), stationIds($('tTo').value));
    const previousRow = k==='late' ? pane.querySelector('[data-no="'+el.dataset.no+'"]') : el;
    previousRow?.focus({preventScroll:true});
  };
}
$('trip').onsubmit = e => { e.preventDefault(); runTrip(); };
$('tSwap').onclick = () => {
  const a = $('tFrom').value;
  $('tFrom').value = $('tTo').value;
  $('tTo').value = a;
  if ($('tFrom').value && $('tTo').value) runTrip();
};
$('tripOut').onclick = e => {
  const btn = e.target.closest('button[data-no]');
  if (btn) followFromList(btn, btn.dataset.sys, 'trip');
};

/* 即時地圖的精簡榜單只列可以定位的車次；完整榜單也收錄沒有班表的回報。 */
let lateT = -Infinity, lateMin='1', previousRank='';
const rankOptions=[...document.querySelectorAll('.rank-chips button')];
// Saved TRA numbers are shared with /delays/. THSR has its own namespace:
// the same number can refer to two different trains. Never persist location,
// live estimates or day-specific schedules in these lists.
const thsrSavedKey='rail-thsr-saved';
function readHighSpeed(){
  try{
    const list=JSON.parse(localStorage.getItem(thsrSavedKey)||'[]');
    if(Array.isArray(list))return list.filter(no=>typeof no==='string'&&/^\d{1,6}$/.test(no));
  }catch{}
  return [];
}
const saved={tra:new Set(savedTrains()),thsr:new Set(readHighSpeed())};
const savedBox=$('savedRuns');
let showAllSaved=false, savedHTML='', changes=new Map();
function recordChanges(previous,rows){
  const next=new Map();
  for(const no of saved.tra){
    const a=previous.get(no), b=rows.get(no);
    if(!a||!b||!window.railData.fresh(a.time))continue;
    if(b.time>a.time&&b.delay!==a.delay)next.set(no,b.delay-a.delay);
    else if(b.time===a.time&&changes.has(no))next.set(no,changes.get(no));
  }
  changes=next;
}
function savedSummary(sys,no,t,now){
  const run={sys,no,t,sort:3,status:'',delta:'',place:'',late:false};
  const scheduled=mapText('表訂','Scheduled','時刻表');
  if(!t){
    run.place=trains[sys].length?mapText('今日班表無此車次','Not listed today','本日の設定なし'):
      feed.tt==='wait'?mapText('正在讀取班次…','Loading…','読込中…'):
      quotaError(feed.ttErrors[sys])?mapText('TDX 免費額度已滿','TDX quota reached','TDX 利用上限'):
      mapText('無法取得班表','Timetable unavailable','時刻表なし');
    return run;
  }
  const r=!sim.on&&show.tra&&sys==='tra'&&feed.tra==='ok'&&live.tra.get(no);
  const report=r&&window.railData.fresh(r.time)?r:null;
  const d=report?.delay||0, sec=now-d*60;
  const p=reportedProgress(t,now,report), last=t.stops.length-1;
  const i=p?(p.f<0?p.i:p.i+1):sec<t.stops[0].dep?0:last;
  const leaving=i<last&&(i===0||p&&p.f<0&&i===p.i);
  const stop=t.stops[i], name=stationLabel(net.st[sys][stop.id]||[stop.name]);
  const time=hm(estimatedStops(t,report)[i][leaving?'dep':'arr']);
  run.place=leaving?mapText(time+' '+name+' 發','Dep. '+name+' '+time,name+' '+time+'発'):
    mapText(time+' '+name+' 到','Arr. '+name+' '+time,name+' '+time+'着');
  run.sort=p?0:i===0?1:2;
  run.status=sim.on?mapText('回放','Replay','再生'):
    !report?scheduled:d?mapText('晚 '+d+' 分','+'+d+' min',d+'分遅れ'):mapText('準點','On time','定刻');
  run.late=!!d;
  if(!p){
    if(!report)run.status=i===0?mapText('表訂未發','Upcoming','発車前'):mapText('表訂已到','Past service','到着予定時刻後');
    run.status+=mapText(' · 回放',' · Replay','・再生');
  }
  else if(report&&changes.has(no)){
    const change=changes.get(no), val=(change>0?'+':'−')+Math.abs(change);
    run.delta=mapText('較上次 '+val+' 分',val+' min vs last','前回比 '+val+'分');
  }
  return run;
}
// Read from the same timetable and reports as the map. Never call place()
// here: it mutates the position of the train currently being followed.
function savedServices(){
  const runs=[], now=curSec();
  for(const sys of railSystems){
    if(!saved[sys].size)continue;
    const remaining=new Set(saved[sys]);
    for(const t of trains[sys]){
      if(remaining.delete(t.no))runs.push(savedSummary(sys,t.no,t,now));
      if(!remaining.size)break;
    }
    for(const no of remaining)runs.push(savedSummary(sys,no,null,now));
  }
  return runs.sort((a,b)=>a.sort-b.sort);
}
function savedOperator(sys){
  return sys==='tra'?mapText('台鐵','TRA','台鉄'):mapText('高鐵','THSR','台湾高鉄');
}
function drawSaved(){
  if(!savedBox||!net)return;
  const rows=savedServices();
  savedBox.hidden=!rows.length;
  if(rows.length<=2)showAllSaved=false;
  if(!rows.length){savedBox.replaceChildren();savedHTML='';return;}
  const heading=mapText('我的車次','My trains','保存した列車');
  const more=showAllSaved?mapText('收合','Show less','閉じる'):mapText('看全部','Show all','すべて表示');
  const html='<div class="saved-head"><h2 id="savedHeading">'+heading+' <small>'+rows.length+'</small></h2>'+
    (rows.length>2?'<button type="button" data-saved-more aria-expanded="'+showAllSaved+'">'+more+'</button>':'')+'</div>'+
    rows.slice(0,showAllSaved?rows.length:2).map(({sys,no,t,status,place,delta,late})=>{
      const title=savedOperator(sys)+' '+no;
      const remove=mapText('移除收藏 ','Remove ','保存から削除 ')+title;
      return '<div class="saved-run '+sys+'"><button type="button" data-saved-open="'+sys+'-'+no+'"'+(t?'':' disabled')+'>'+
        '<span><b>'+title+'</b><small>'+escapeText(place)+'</small></span>'+
        '<span class="'+(late?'late':'')+'">'+escapeText(status)+(delta?'<small>'+escapeText(delta)+'</small>':'')+'</span>'+
        '</button><button type="button" data-saved-remove="'+sys+'-'+no+'" aria-label="'+remove+'" title="'+remove+'">×</button></div>';
    }).join('');
  if(savedHTML===html)return;
  const active=savedBox.contains(document.activeElement)?document.activeElement.dataset:null;
  savedBox.innerHTML=savedHTML=html;
  if(active){
    const target=active.savedOpen?'[data-saved-open="'+active.savedOpen+'"]':active.savedRemove?'[data-saved-remove="'+active.savedRemove+'"]':'[data-saved-more]';
    (savedBox.querySelector(target)||savedBox.querySelector('button:enabled'))?.focus({preventScroll:true});
  }
}
function showSave(){
  const button=$('fSave');
  button.hidden=!railSystems.includes(follow?.sys);
  if(button.hidden)return;
  const on=saved[follow.sys].has(follow.no);
  button.setAttribute('aria-pressed',String(on));
  button.textContent=on?mapText('已收藏','Saved','保存済み'):mapText('收藏','Save','保存');
  button.title=(on?mapText('取消收藏 ','Remove ','保存から削除 '):mapText('收藏 ','Save ','保存 '))+savedOperator(follow.sys)+' '+follow.no;
}
function toggleSaved(sys,no){
  if(!railSystems.includes(sys)||!/^\d{1,6}$/.test(no))return;
  const next=new Set(saved[sys]), adding=!next.delete(no);
  if(adding)next.add(no);
  try{
    if(sys==='tra'){
      if(!saveTrain(no))throw Error('storage');
      changes.delete(no);
    }else localStorage.setItem(thsrSavedKey,JSON.stringify([...next]));
  }catch{
    return note(mapText('無法儲存收藏，請允許瀏覽器儲存網站資料。','Allow site storage to save trains.','保存するにはサイトデータの保存を許可してください。'));
  }
  saved[sys]=next;
  showSave();drawSaved();lateT=-Infinity;
  note(adding?mapText('已加入「概況」裡的「我的車次」','Saved to My trains in Overview','概要の「保存した列車」に追加しました'):
    mapText('已從收藏移除','Removed from My trains','保存から削除しました'),2400);
}
$('fSave').onclick=()=>{if(follow)toggleSaved(follow.sys,follow.no);};
if(savedBox)savedBox.onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const {savedMore,savedOpen,savedRemove}=button.dataset;
  if(savedMore!==undefined){showAllSaved=!showAllSaved;drawSaved();return;}
  const [sys,no]=(savedOpen||savedRemove).split('-');
  if(savedRemove)toggleSaved(sys,no);
  else findTrain(no,sys);
};
window.addEventListener('storage',e=>{
  if(e.key!==null&&e.key!==window.railData.listKey&&e.key!==thsrSavedKey)return;
  saved.tra=new Set(savedTrains());saved.thsr=new Set(readHighSpeed());
  for(const no of changes.keys())if(!saved.tra.has(no))changes.delete(no);
  showSave();drawSaved();lateT=-Infinity;
  if(document.activeElement===input&&!input.value.trim())suggest();
});
$('openLate').onclick=()=>{setTab('late');setRankMin('3');};
function setRankMin(min) {
  lateMin=min;
  rankOptions.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.min===min)));
  $('fullRank').href=railLocale.path('/delays/')+(min==='1'?'':'#min='+min);
  $('lateOut').closest('.pane').scrollTop=0;
  lateT=-Infinity;
  renderLate();
}
rankOptions.forEach(b=>b.onclick=()=>setRankMin(b.dataset.min));
$('shareLate').onclick=()=>window.railShare('台鐵誤點排行榜｜台灣鐵道',$('fullRank').href);
function rankContent() {
  const hint=s=>'<p class="hint">'+s+'</p>';
  if(sim.on)return hint('回放不含即時誤點。')+'<button class="random" data-live>回到即時</button>';
  if(!show.tra)return hint('臺鐵圖層已關閉。')+'<button class="random" data-enable>顯示臺鐵</button>';
  if(feed.tra==='wait')return hint('正在讀取臺鐵車次…');
  if(blockedSchedules(['tra']).length)return quotaNotice(scheduleImpact(['tra']), ['tra']);
  if(!live.tra.size && quotaError(feed.traError))return quotaNotice(quotaImpact());
  if(!live.tra.size)return hint(feed.tra==='down'?'暫時無法更新，稍後會自動重試。':feed.tra==='stale'?'資料已過期，等待更新中。':'目前沒有可用的車次回報。');
  const active=new Map(shown.filter(t=>t.sys==='tra'&&t.live).map(t=>[t.no,t]));
  const all=rank(live.tra), saved=savedTrains();
  const rows=all.filter(r=>active.has(r.no) && (lateMin==='saved'?saved.includes(r.no):r.delay>=Number(lateMin)));
  const at=window.railData.localTime(live.traAt);
  const status='<p class="rank-time">'+at+(feed.tra==='down'?' 上次回報，更新中斷':' 更新')+' · '+rows.length+' 班可追蹤</p>';
  if(!rows.length)return status+hint(lateMin==='saved'?'目前沒有行駛中的收藏車次。點臺鐵列車即可收藏。':'目前沒有符合條件的行駛中列車。');
  return status+'<ol class="latelist">'+rows.map(r=>{
    const t=active.get(r.no), next=t.next>=0?t.stops[t.next]:null;
    const times=next&&estimatedStops(t,t.live)[t.next];
    const eta=next?(t.pr.f<0?next.name+' '+hm(times.dep)+' 開':next.name+' 估 '+hm(times.arr)+' 到'):'終點站';
    const type=tTra(t);
    return '<li><button type="button" data-no="'+r.no+'"><span class="rank-no">'+(r.rank||'—')+'</span>'+
      '<span class="rank-trip"><b>'+escapeText(type[1])+' '+r.no+' 次</b>　往'+escapeText(t.head)+'</span>'+
      '<strong class="'+(r.delay>=10?'hard':r.delay?'late':'ok')+'">'+(r.delay?'晚 '+r.delay+' 分':'準點')+'</strong>'+
      '<small>'+escapeText(reportPlace(r))+' · '+escapeText(eta)+'</small></button></li>';
  }).join('')+'</ol>';
}
function renderLate(){
  if(tab!=='late' || performance.now()-lateT<5000)return;
  lateT=performance.now();
  const markup=rankContent();
  if(markup===previousRank)return;
  previousRank=markup;
  const out=$('lateOut'), no=out.contains(document.activeElement)?document.activeElement.dataset.no:null;
  out.innerHTML=markup;
  if(no)out.querySelector('[data-no="'+no+'"]')?.focus({preventScroll:true});
}
$('lateOut').onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.hasAttribute('data-live'))goLive();
  else if(button.hasAttribute('data-enable'))$('t-tra').click();
  else if(button.dataset.no)return followFromList(button,'tra','late');
  lateT=-Infinity;
  renderLate();
};

/* ---------- 操作 ---------- */
function hit(sx, sy) {
  let best = null, bd = 24;
  for (const m of markers) {
    const d = Math.hypot(m.x - sx, m.y - sy);
    if (m.t === follow && d < 12) return m;
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
function expandCluster(group) {
  if (board.sys) closeBoard();
  if (follow) select(null);
  if (!minimal && phone.matches) foldSide(true);
  const bounds = new maplibregl.LngLatBounds();
  for (const t of group) bounds.extend(unproj(t.x,t.y));
  const padding = minimal ? {left:48,right:48,top:48,bottom:48} : overviewPadding();
  const view = map.cameraForBounds(bounds,{padding,maxZoom:13,bearing:map.getBearing()});
  // Offset just this zoom, without changing the map's persistent padding.
  const offset = [(padding.left-padding.right)/2,(padding.top-padding.bottom)/2];
  map.getCanvas().title = '';
  map.easeTo({center:bounds.getCenter(), zoom:Math.max(map.getZoom()+1.2, view?.zoom ?? 12),
    offset, duration:reduceMotion.matches ? 0 : 480});
}
$('zin').onclick = () => map.zoomIn();
$('zout').onclick = () => map.zoomOut();
$('zfit').onclick = () => { closeBoard(); select(null); if (location.hash) history.replaceState(null, '', location.pathname + location.search); map.easeTo({ pitch: is3d ? 58 : 0, bearing: is3d ? -12 : 0, duration: 0 }); fit(); };
$('z3d').onclick = () => set3d(!is3d);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let eco = false, minimal = false;
try { eco = localStorage.getItem('live-eco') === '1'; } catch {}
function minimalMode(on) {
  minimal = on;
  document.body.classList.toggle('map-only', on);
  $('mapRestore').hidden = !on;
  if (on) {
    window.liveLocation?.close();
    if ($('toolsBtn').getAttribute('aria-expanded') === 'true') $('toolsBtn').click();
    $('mapRestore').focus({preventScroll:true});
  } else $('toolsBtn').focus({preventScroll:true});
}
if ($('mapOnly') && $('mapRestore') && $('eco')) {
  $('mapOnly').textContent = mapText('只看地圖','Map only','地図だけ表示');
  $('mapRestore').textContent = mapText('顯示操作列','Show controls','操作を表示');
  $('mapOnly').onclick = () => minimalMode(true);
  $('mapRestore').onclick = () => minimalMode(false);
  $('eco').textContent = mapText('省電模式','Power saver','省電力');
  $('eco').setAttribute('aria-pressed',String(eco));
  $('eco').onclick = () => {
    eco = !eco;
    $('eco').setAttribute('aria-pressed',String(eco));
    try { localStorage.setItem('live-eco',eco ? '1' : '0'); } catch {}
  };
}
document.addEventListener('keydown', e => {
  if (sim.lapse) return;
  if (minimal && e.key === 'Escape') minimalMode(false);
  if (!minimal && e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey &&
    !e.target.closest('input,textarea,select,dialog,[contenteditable]') && !window.liveFilm?.active) {
    e.preventDefault(); input.focus();
  }
});
// 打開工具時先顯示查車功能。結束操作後收合視聽與遊戲，保留新視窗的焦點。
{
  const btn = $('toolsBtn'), panel = $('toolsPanel'), play = $('playTools');
  const close = (restore = false) => {
    if (panel.hidden) return;
    panel.hidden = true;
    play.open = false;
    btn.setAttribute('aria-expanded', 'false');
    if (restore) btn.focus({preventScroll:true});
  };
  btn.onclick = () => {
    if (!panel.hidden) return close(true);
    panel.hidden = false;
    panel.scrollTop = 0;
    btn.setAttribute('aria-expanded', 'true');
  };
  play.ontoggle = () => {
    if (play.open && !panel.hidden) panel.scrollTop = Math.max(0, play.offsetTop - 8);
  };
  function outside(e) {
    if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close();
  }
  document.addEventListener('click',outside);
  document.addEventListener('focusin',outside);
  document.addEventListener('keydown',e => { if (e.key === 'Escape') close(true); });
  // Native dialogs restore focus to the element active when showModal runs.
  // Their menu item will be hidden by then, so remember the visible trigger.
  panel.addEventListener('click',e => {
    if (e.target.closest('button[aria-haspopup="dialog"]')) btn.focus({preventScroll:true});
  },true);
  panel.addEventListener('click',e => {
    const item = e.target.closest('#railTools button,#playTools button,#playTools a');
    if (!item) return;
    close(panel.contains(document.activeElement) || document.activeElement === document.body);
    if (item.id === 'musicBtn' && !$('music').hidden) $('mClose').focus({preventScroll:true});
  });
  $('mClose').addEventListener('click',() => {
    if (!window.liveFilm?.active) btn.focus({preventScroll:true});
  });
  // 語言、深淺色和贊助在窄螢幕移到選單第一列，配樂在所有尺寸均留在同一個位置。
  const slim = matchMedia('(max-width:580px)'), quick = $('quick');
  const extras = [header.querySelector('.rail-lang'), $('theme'), header.querySelector('.sponsor')].filter(Boolean);
  const arrange = () => {
    if (slim.matches) quick.append(...extras);
    else { header.insertBefore(extras[0], btn.parentElement); for (const x of extras.slice(1)) header.insertBefore(x, x.matches('.sponsor') ? null : btn.parentElement); }
    quick.hidden = !slim.matches;
  };
  slim.addEventListener('change', arrange); arrange();
}
// 手機的時間軸平常只留時刻，展開後才有拖曳與快轉
function openTime(on) {
  document.querySelector('.timebar').classList.toggle('open', on);
  $('tMore')?.setAttribute('aria-expanded', String(on));
  $('tMore')?.setAttribute('aria-label', on ? mapText('收合時間軸','Close timeline','時間軸を閉じる') : mapText('展開時間軸','Open timeline','時間軸を開く'));
}
if ($('tMore')) $('tMore').onclick = () => openTime(!document.querySelector('.timebar').classList.contains('open'));
$('tClock').onclick = () => { if (phone.matches) $('tMore')?.click(); };
$('ztpe').onclick = () => { location.hash = 'taipei'; fromHash(); };
$('fClose').onclick = () => select(null);
$('feed').onclick = openSources;
window.addEventListener('online', feedUI);
window.addEventListener('offline', feedUI);
$('theme').onclick = () => {
  const t = theme() === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]').content = t === 'light' ? '#f2efe8' : '#0c1016';
  try { localStorage.setItem('theme', t); } catch (e) {}
  themeIcon();
  if (!map) return;
  map.once('style.load', () => {
    skyKey = '';
    if (net && !map.getSource('rail')) addNetLayers();
    addTerrain(); window.liveTraffic?.restore();
  });
  map.setStyle(mapStyle(t), { diff: false });
};
const themeIcon = () => { $('theme').innerHTML = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${
  theme() === 'light' ? '<path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2z"/>' : '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/>'}</svg>`; };
themeIcon();
$('fCam').onclick = () => chase ? leaveChase() : enterChase();
function shareMap(title, hash='', query={}) {
  const link = new URL('/live/',location.origin);
  link.hash=hash;
  for (const [k,v] of Object.entries(query)) link.searchParams.set(k,v);
  if (sim.on && !sim.sample && !hash.startsWith('st-trtc-')) {
    link.searchParams.set('t',hm(curSec()));
    link.searchParams.set('x',sim.x);
  }
  window.railShare(title + '｜台灣鐵道',link);
}
$('bShare').onclick = () => shareMap($('bTitle').textContent, 'st-'+board.sys+'-'+board.id);
$('fShare').onclick = () => {
  if (!follow) return;
  if (follow.sys==='trtc') return shareMap('北捷 '+follow.nextName,'st-trtc-'+follow.next);
  shareMap(label(follow),trainHash(follow));
};
$('mapShare').onclick = () => {
  $('toolsBtn').click();
  if (board.sys) return $('bShare').click();
  if (follow && !$('fShare').hidden) return $('fShare').click();
  if (tab==='late') return $('shareLate').click();
  if (!$('tripOut').closest('.pane').hidden && $('tripShare')) return $('tripShare').click();
  const stop=location.hash.match(/^#st-trtc-(\w+)$/)?.[1];
  if (stop && net?.st.trtc[stop]) return shareMap('北捷 '+net.st.trtc[stop][0],'st-trtc-'+stop);
  shareMap('列車即時地圖', location.hash==='#taipei'?'taipei':'');
};
for (const k of ['tra', 'thsr', 'trtc']) $('t-' + k).onchange = e => {
  show[k] = e.target.checked;
  setVisible(); showAlerts();
  if (follow && follow.sys === k && !show[k]) select(null);
  if (net && k !== 'trtc' && show[k] && !trains[k].length) loadTimetables();
};
/* 車站與車次共用搜尋。候選項保存系統別，避免同名站、同號車選錯。 */
const input = $('q'), matches = $('matches');
// Status and clear controls change the available space even without a resize.
if (window.ResizeObserver) {
  const placeholder = input.placeholder;
  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    const hint = width < 90 ? mapText('搜尋','Find','検索')
      : width < 140 ? mapText('站名或車次','Station/train','駅・列車') : placeholder;
    if (input.placeholder !== hint) input.placeholder = hint;
  }).observe(input);
}
let choices = [], active = -1, searchText = '', composing = false;
const sysLabel = sys => sys === 'trtc' ? mapText('北捷','MRT','台北MRT') : sys === 'thsr' ? '高鐵' : '臺鐵';
const stripNo = no => String(no).replace(/^0+(?=\d)/, '');
const clearSearch = document.createElement('button');
clearSearch.type = 'button';
clearSearch.className = 'clear-search';
clearSearch.textContent = '×';
clearSearch.setAttribute('aria-label',mapText('清除搜尋','Clear search','検索をクリア'));
clearSearch.onmousedown = e => e.preventDefault();
clearSearch.onclick = () => {
  input.value = '';
  if (document.activeElement === input) suggest();
  else input.focus();
};
input.after(clearSearch);
const routeHelp = mapText('也可以查兩站，例如「台北到花蓮」','Try a trip, e.g. Taipei to Hualien','「台北から花蓮まで」で経路を検索');
function routeQuery(raw) {
  const explicit = raw.split(/\s*(?:→|->|至|到|往|から|\bto\b)\s*/i);
  // Treat spaces or a dash as a route only if both sides are real stations.
  // This keeps names such as "Taipei Main Station" and "台北-環島" searchable.
  const prefix = explicit.length===1 && (raw.match(hsPrefix) || raw.match(traPrefix))?.[0] || '';
  const parts = explicit.length===1 ? raw.slice(prefix.length).split(/\s*[-–—]\s*|\s+/) : explicit;
  if (parts.length !== 2) return null;
  const [from,to] = [prefix+parts[0],parts[1].replace(/\s*まで$/, '')];
  if (!from || !to) return explicit.length===1 ? null : [];
  const a = stationIds(from), b = stationIds(to);
  const systems = railSystems.filter(sys => a[sys] && b[sys] && a[sys] !== b[sys]);
  if (!systems.length) return explicit.length===1 ? null : [];
  return [{sys:'route',from,to,title:from+' → '+to,detail:systems.map(sys => railLocale.tr(sysLabel(sys))).join(' / ')}];
}

// A prefix can point to both 108 and 0108. Index both spellings, then prefer
// what the passenger actually typed. Live status is always read at display time.
const numbersByTable = new WeakMap();
function numberPrefix(sys,q) {
  const table = trains[sys];
  const early = !sim.on && window.railData.beforeDawn() ? mapTable(sys) : table;
  let prefixes = numbersByTable.get(table);
  if (!prefixes) {
    prefixes = new Map();
    for (const t of table) {
      const full = String(t.no), short = stripNo(full);
      if (!/^\d{1,6}$/.test(full)) continue;
      for (const no of full===short ? [full] : [full,short]) {
        for (let i=1;i<=no.length;i++) {
          const key = no.slice(0,i);
          if (!prefixes.has(key)) prefixes.set(key,[]);
          prefixes.get(key).push(t);
        }
      }
    }
    numbersByTable.set(table,prefixes);
  }
  const matches = prefixes.get(q) || [];
  if (early===table) return matches;
  const yesterday = early.filter(t=>t.previous && (t.no.startsWith(q) || stripNo(t.no).startsWith(q)));
  return yesterday.concat(matches.filter(t=>!yesterday.some(other=>other.no===t.no)));
}
const trainTypes = new WeakMap();
function typeKeys(t) {
  if (!trainTypes.has(t)) {
    const name = tTra(t)[1];
    trainTypes.set(t, [name,t.typeName,railLocale.tr(name)].map(norm));
  }
  return trainTypes.get(t);
}
function numberMatches(sysOnly,q,type) {
  const systems = sysOnly ? [sysOnly] : railSystems;
  const pending = !sysOnly && feed.tt==='wait' && systems.some(sys=>!trains[sys].length);
  const number = stripNo(q);
  let hits = systems.flatMap(sys=>numberPrefix(sys,q));
  if (!hits.length && q!==number && systems.every(sys=>trains[sys].length))
    hits = systems.flatMap(sys=>numberPrefix(sys,number));
  const exact = [], equivalent = [], partial = [];
  for (const t of hits) {
    if (type && !typeKeys(t).includes(type)) continue;
    if (t.no===q) exact.push(t);
    else if (stripNo(t.no)===number) equivalent.push(t);
    else if (partial.length<8) partial.push(t);
  }
  return [...exact,...equivalent,...partial].slice(0,8).map(t=>{
    const {sys,no} = t;
    const report = sys==='tra' && !sim.on && feed.tra==='ok' && live.tra.get(no);
    const delay = report && window.railData.fresh(report.time) ? report.delay : null;
    const status = delay > 0 ? mapText('晚 '+delay+' 分','+'+delay+' min',delay+'分遅れ')
      : delay === 0 ? mapText('準點','On time','定刻') : '';
    return {sys,no,title:mapText(no+' 次',no,no+' 列車'),detail:railLocale.tr(t.from)+' → '+railLocale.tr(t.head),
      time:hm(t.stops[0].dep),status,late:delay>0,pending,rank:no===q?0:stripNo(no)===number?1:2};
  });
}
function candidates(raw) {
  if (!net) return [];
  raw = raw.normalize('NFKC');
  const route = routeQuery(raw);
  if (route) return route;
  const sysOnly = metroPrefix.test(raw) ? 'trtc' : hsPrefix.test(raw) ? 'thsr' : traPrefix.test(raw) ? 'tra' : null;
  const q = stationKey(raw.replace(metroPrefix,'').replace(hsPrefix,'').replace(traPrefix,'')
    .replace(/^(?:train(?:\s+no\.?)?|no\.?|#|列車)\s*(?=\d)/i,'').replace(/(\d)\s*(?:次|列車|號|号)$/, '$1'));
  if (/^\d+$/.test(q) && sysOnly!=='trtc') return numberMatches(sysOnly,q);
  const typed = q.match(/^([^\d]+?)(?:號|号|車)?(\d+)$/);
  if (typed && (!sysOnly || sysOnly==='tra')) {
    const hits = numberMatches('tra',typed[2],typed[1]);
    if (hits.length) return hits;
  }
  const out = [];
  if (!raw) for (const r of savedServices().filter(r=>r.t).slice(0,3)) {
    out.push({sys:r.sys, no:r.no, title:r.no, detail:r.place, status:r.status, late:r.late, saved:true, rank:-2});
  }
  if (!raw) for (const {sys,id} of pins()) {
    out.push({sys, id, title:stationLabel(net.st[sys][id]), detail:mapText('常用站','Saved','よく使う駅'), rank:-1});
  }
  const english = /[a-z]/.test(q);
  const alias = q && railSystems.includes(sysOnly) && stationIds(raw)[sysOnly];
  for (const {sys,id,title,zh,en,popular,code} of searchStations) {
    if (sysOnly && sysOnly !== sys) continue;
    if (!q && (sys==='trtc' ? !sysOnly : !popular)) continue;
    if (!q && out.some(it=>it.id===id && it.sys===sys)) continue;
    const n = english ? en : zh;
    const byCode = q && code.startsWith(q);
    if (id!==alias && !byCode && !n.includes(q)) continue;
    const rank = n===q || id===alias || (byCode && code===q) ? 0 : byCode || n.startsWith(q) ? 1 : 2;
    out.push({sys,id,title,detail:sys==='trtc'?id:'車站動態',rank});
  }
  if (q && out.length<8 && (!sysOnly || sysOnly==='tra')) {
    for (const t of shown) {
      if (t.sys!=='tra' || !typeKeys(t).some(name=>name.includes(q))) continue;
      out.push({sys:'tra', no:t.no, title:label(t), detail:railLocale.tr(t.from)+' → '+railLocale.tr(t.head), rank:3});
      if (out.length===8) break;
    }
  }
  return out.sort((a,b) => a.rank - b.rank).slice(0,8);
}
function closeChoices() {
  matches.hidden = true;
  active = -1;
  input.removeAttribute('aria-activedescendant');
  input.setAttribute('aria-expanded', 'false');
}
function fitChoices() {
  if (matches.hidden || !window.visualViewport) return;
  const viewport = window.visualViewport;
  const room = viewport.offsetTop + viewport.height - matches.getBoundingClientRect().top - 10;
  matches.style.maxHeight = Math.max(48,Math.min(410,room))+'px';
}
window.visualViewport?.addEventListener('resize',fitChoices);
window.visualViewport?.addEventListener('scroll',fitChoices);
const sameNumber = () => choices[0]?.time && choices[0].rank<2 && choices[1]?.rank===choices[0].rank;
function suggest() {
  if (composing) return;
  active = -1;
  input.removeAttribute('aria-activedescendant');
  const raw = searchText = input.value.trim();
  choices = candidates(raw);
  const content = document.createDocumentFragment();
  if (!choices.length || !raw || sameNumber()) {
    const hint = document.createElement('p');
    hint.className = 'search-hint';
    hint.setAttribute('role','status');
    const number = /\d/.test(raw.normalize('NFKC'));
    hint.textContent = sameNumber()
      ? mapText('車次相同，請選臺鐵或高鐵。','Same train number. Choose TRA or THSR.','同じ列車番号です。台鉄か台湾高鉄を選んでください。')
      : !net || (number && !choices.length && feed.tt === 'wait')
      ? mapText('正在載入車站與班次…','Loading stations and trains…','駅と列車を読み込み中…')
      : number && blockedSchedules().length ? $('feed').dataset.tip
      : number && feed.tt === 'down' ? noTimetable()
      : (raw ? mapText('查無符合的結果。','No matches. ','該当する結果がありません。') : '') + routeHelp;
    content.append(hint);
  }
  for (const [i, item] of choices.entries()) {
    const row = document.createElement('div');
    row.id = 'match-' + i;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', 'false');
    row.className = item.sys;
    const category = item.sys === 'route' ? mapText('路線','Trip','経路') : sysLabel(item.sys);
    for (const text of [category, item.title, item.detail]) {
      const span = document.createElement('span');
      span.textContent = text;
      row.append(span);
    }
    if (item.time||item.saved) {
      row.classList.add('service');
      const meta = document.createElement('small');
      meta.textContent = item.saved?mapText('已收藏','Saved','保存済み'):mapText('始發 ','Dep. ','始発 ') + item.time;
      row.children[1].append(meta);
      if (item.status) {
        const status = document.createElement('small');
        status.className = item.late ? 'late' : 'ontime';
        status.textContent = item.status;
        row.children[2].append(status);
      }
    }
    row.onclick = () => choose(item);
    content.append(row);
  }
  matches.replaceChildren(content);
  if (matches.hidden) {
    matches.hidden = false;
    fitChoices();
  }
  matches.scrollTop = 0;
  input.setAttribute('aria-expanded', 'true');
}
function choose(item) {
  closeChoices();
  input.blur();
  if (item.sys === 'route') {
    window.liveLocation?.close();
    closeBoard();
    select(null);
    input.value = item.title;
    $('tWhen').value = '';
    planTrip(item.from,item.to);
    $('tripOut').closest('.pane').scrollTop = 0;
  }
  else if (item.id) openBoard(item.sys, item.id);
  else findTrain(item.no, item.sys);
}
input.onfocus = () => { input.select(); suggest(); };
input.addEventListener('compositionstart', () => { composing = true; closeChoices(); });
input.addEventListener('compositionend', () => {
  composing = false;
  if (document.activeElement===input) suggest();
});
input.oninput = e => {
  if (!e.isComposing && (matches.hidden || input.value.trim()!==searchText)) suggest();
};
input.onclick = () => { if (matches.hidden) suggest(); };
matches.onmousedown = e => e.preventDefault();
input.onblur = () => { composing = false; closeChoices(); };
input.onkeydown = e => {
  if (composing || e.isComposing) return;
  if (e.key === 'Escape') return closeChoices();
  if (!['ArrowUp','ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  if (matches.hidden) suggest();
  if (!choices.length) return;
  const step = e.key === 'ArrowDown' ? 1 : -1;
  active = (active < 0 ? (step === 1 ? 0 : choices.length - 1) : (active + step + choices.length) % choices.length);
  const row = $('match-'+active);
  for (const option of matches.querySelectorAll('[role=option]')) option.setAttribute('aria-selected', String(row === option));
  input.setAttribute('aria-activedescendant', row.id);
  row.scrollIntoView({block:'nearest'});
};
$('find').onsubmit = e => {
  e.preventDefault();
  if (composing) return;
  const raw = input.value.trim();
  if (matches.hidden || raw!==searchText) suggest();
  if (active >= 0) return choose(choices[active]);
  const first = choices[0];
  if (raw && first && (!first.no || (first.rank<2 && !first.pending && !sameNumber()))) return choose(first);
  if (document.activeElement!==input) input.focus();
};
function findTrain(raw, sys, specific) {
  const q = stripNo(raw);
  const hits = (sys ? [sys] : railSystems).flatMap(k=>numberPrefix(k,q));
  const t = specific || hits.find(t=>t.no===raw) || hits.find(t=>stripNo(t.no)===q);
  if (!t && blockedSchedules(sys ? [sys] : undefined).length) return note($('feed').dataset.tip);
  if (!t) return note('找不到 ' + q + ' 次（只列今天的車次）');
  const tonight = !sim.on && !t.previous && window.railData.beforeDawn() && t.stops[0].dep>=14400;
  const located = !tonight && place(t,curSec());
  if (t.previous && !located) {
    return note(mapText('這班跨日列車目前無法定位。','This overnight train cannot be located right now.','現在、この列車の位置を確認できません。'));
  }
  closeBoard();
  input.value = railLocale.tr(sysLabel(t.sys)) + ' ' + t.no;
  remember({ k: 'tr', sys:t.sys, no: t.no, label: (t.sys === 'tra' ? tTra(t)[1] : '高鐵') + ' ' + t.no });
  show[t.sys] = true; $('t-' + t.sys).checked = true; setVisible();
  if (!located) {
    const dep = t.stops[0].dep;
    setSim(dep - 60, sim.on ? sim.x : 10); place(t, curSec());
    note('已切換回放 · ' + hm(dep) + ' 從' + t.stops[0].name + '發車');
  }
  select(t); map.jumpTo({ center: unproj(t.x, t.y), zoom: Math.max(map.getZoom(), 11.2) });
}
$('tLive').onclick = () => sim.on ? goLive() : openSources();
$('tSlider').oninput = e => { sliding = performance.now(); setSim(+e.target.value, sim.on ? sim.x : 1); };
document.querySelectorAll('.speed button').forEach(b => b.onclick = () => setSim(curSec(), +b.dataset.x));
$('eFirst').onclick = () => { if (firstTrain) { setSim(firstTrain.stops[0].dep - 90, 30); fit(); } };
$('ePeak').onclick = () => { setSim(7.5 * 3600, 10); fit(); };
addEventListener('hashchange', fromHash);
$('randomF').onclick = () => {
  if (!shown.length) {
    if (blockedSchedules().length) {
      const panel = $('quotaInfo').getClientRects().length ? $('quotaInfo') : $('alerts');
      const toggle = panel.querySelector('.health-toggle');
      if (toggle) {
        if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
        toggle.focus();
        return;
      }
    }
    if (!railSystems.some(sys=>show[sys] && trains[sys].length))
      return note(mapText('目前沒有可追蹤的列車，請確認圖層與資料狀態。','No trains to follow. Check layers and data availability.','追跡できる列車がありません。レイヤーと配信状況をご確認ください。'));
    return note('現在沒有列車在跑，可以先拖曳時間軸');
  }
  const t = shown[Math.floor(Math.random() * shown.length)];
  select(t); map.jumpTo({ center: unproj(t.x, t.y) }); zoomTo = 13;
};

/* ---------- 啟動 ---------- */
// 地圖程式或路網沒載到時，先自動再試一次，仍失敗就說明原因並提供重新載入
let ready = false;
function loadTrouble(text) {
  if (ready) return;
  if (window.liveMapLoad) return window.liveMapLoad.fail(text);
  const box = $('loading'), message = document.createElement('p'), button = document.createElement('button');
  message.textContent = text;
  button.type = 'button';
  button.textContent = mapText('重新載入','Reload','再読み込み');
  button.onclick = () => location.reload();
  box.classList.add('trouble');
  box.replaceChildren(message, button);
}
const script = src => new Promise((ok,no) => {
  const el = document.createElement('script');
  el.src = src; el.onload = ok; el.onerror = () => no(new Error('failed ' + src));
  document.head.append(el);
});
async function mapLibrary() {
  if (window.maplibregl) return;
  window.liveMapLoad?.step(1, mapText('切換備用地圖來源','Trying a backup source','予備の配信元に接続中'));
  const file = 'maplibre-gl@4.7.1/dist/maplibre-gl.js';
  await script('https://cdn.jsdelivr.net/npm/' + file).catch(() => script('https://unpkg.com/' + file + '?retry'));
  if (!window.maplibregl) throw new Error('map library missing');
  // 樣式和程式來自同一個來源，程式沒載到時樣式多半也沒有
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css';
  document.head.prepend(css);
}
async function readNetwork() {
  const url = '/live/net.json?v=' + (document.documentElement.dataset.net || '');
  const read = async (address, options) => {
    const r = await fetch(address, options);
    if (!r.ok) throw new Error('network ' + r.status);
    return r.json();
  };
  try { return await (window.liveNetwork ||= read(url)); }
  catch {
    window.liveMapLoad?.step(2, mapText('重新讀取鐵道路網','Retrying rail network','路線を再読み込み中'));
    await new Promise(r => setTimeout(r, 1200));
    return window.liveNetwork = read(url + '&retry=1', {cache:'reload'});
  }
}
const slow = !window.liveMapLoad && setTimeout(() => loadTrouble(mapText('地圖載入得比較久，請檢查網路，或重新載入看看。',
  'The map is taking a while. Check your connection or try reloading.', '読み込みに時間がかかっています。通信環境を確認するか、再読み込みしてください。')), 15000);
(async () => {
  await mapLibrary();
  window.liveMapLoad?.step(2, mapText('正在讀取鐵道路網','Loading rail network','路線を読み込み中'));
  // ?from=臺北&to=新竹：打開查路線
  // ?t=07:30：直接從那個時間開始看時刻表回放（可分享尖峰時段的畫面）
  const qt = new URLSearchParams(location.search).get('t');
  if (qt && /^([01]?\d|2[0-3]):[0-5]\d$/.test(qt)) {
    const x = new URLSearchParams(location.search).get('x');
    setSim(toSec(qt), /^(0|1|10|30|60)$/.test(x) ? Number(x) : 1);
  }
  const start = areaView();
  if (start) areaShown = location.hash;
  map = new maplibregl.Map({
    container: 'map', style: mapStyle(theme()), bounds: start ? start.bounds : TW,
    fitBoundsOptions: start ? start.fit : {padding:overviewPadding()},
    maxPitch: 70, attributionControl: { compact: true },
    localIdeographFontFamily: '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif',
  });
  resize(); map.on('resize', resize); map.on('zoomend', retuneTerrain);
  window.liveFilm?.attach({
    map, hm, label, paint:paintJourney, coords:t => unproj(t.x, t.y), follow:() => follow,
    quota:() => blockedSchedules().length ? quotaNotice(quotaImpact(),blockedSchedules()) : '',
    canReplay:() => show.tra || show.thsr, retry:() => loadTimetables(), example:() => example?.date,
    preview:previewTime,
  });
  // 使用者自己拖曳地圖就放開追蹤
  map.on('dragstart', e => { if (e.originalEvent && follow) select(null); });
  map.on('click', e => {
    if (!follow && !board.sys && window.liveTraffic?.active && window.liveTraffic.hit(e.point)) return;
    const marker = hit(e.point.x, e.point.y);
    if (marker?.group) return expandCluster(marker.group);
    if (marker) { if (minimal) minimalMode(false); return select(marker.t); }
    const f = map.getLayer('st') && map.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ['st', 'st-name'] })[0];
    if (f) return openBoard(f.properties.sys, String(f.properties.id));
    if (phone.matches && !follow) foldSide(true);
    select(null);
  });
  map.on('mousemove', e => {
    const marker = hit(e.point.x, e.point.y), n = marker?.group?.length;
    hover = n ? null : marker?.t;
    const canvas = map.getCanvas();
    canvas.style.cursor = marker ? 'pointer' : '';
    if (!n) { canvas.title = ''; return; }
    const split = ringColors.map(([sys])=>{
      const k = marker.group.filter(t=>t.sys===sys).length;
      return k ? railLocale.tr(sysLabel(sys))+' '+k : '';
    }).filter(Boolean);
    canvas.title = split.join(' · ')+' — '+mapText('點一下放大','Click to zoom','クリックで拡大');
  });
  // 底圖出處會被時間軸蓋住的寬度，先收成按鈕，點一下展開
  if (innerWidth < 1400) map.on('sourcedata', function fold() {
    const box = document.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact');
    if (!box) return;
    box.classList.remove('maplibregl-compact-show'); box.removeAttribute('open');
    map.off('sourcedata', fold);
  });
  // 等樣式就緒就先畫路網，底圖圖磚慢或讀不到時仍看得到列車
  const [n] = await Promise.all([readNetwork(), new Promise(r => map.once('style.load', r))]);
  if (window.liveMapLoad) {
    window.liveMapLoad.step(3, mapText('正在標示車站與軌道','Drawing stations and tracks','駅と線路を描画中'));
    // Give the browser a chance to paint before constructing the route graph.
    if (!document.hidden) await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve,0)));
  }
  net = n;
  for (const k of ['tra', 'thsr', 'trtc']) buildGraph(k);
  metroSetup();
  addNetLayers(); fillStations(); showPins(); tripPicks(); commutes.load(); recentUI();
  window.liveLocation?.attach(map, net.st, (sys,id) => {
    if (sys !== 'trtc') return openBoard(sys,id);
    openMetro(id);
  });
  window.liveTraffic?.attach(map, sim.on);
  if (is3d) set3d(true);
  ready = true;
  if (window.liveMapLoad) window.liveMapLoad.done();
  else { clearTimeout(slow); $('loading').hidden = true; }
  map.on('move', wakeMap);
  map.on('resize', wakeMap);
  document.addEventListener('visibilitychange', wakeMap);
  document.addEventListener('close', wakeMap, true);
  document.addEventListener('click', wakeMap, true);
  document.addEventListener('input', wakeMap, true);
  wakeMap();
  // 同一來源同時最多一筆請求。隱藏、離線和回放期間不輪詢。
  function schedule(fn, enabled, healthy, interval, initial) {
    let due = Date.now() + initial, busy = false, failures = 0;
    async function run() {
      if (busy || Date.now() < due || document.hidden || sim.on || !navigator.onLine || !enabled()) return;
      busy = true;
      let retryAt;
      try { retryAt = await fn(); }
      finally {
        failures = healthy() ? 0 : failures + 1;
        due = Math.max(retryAt || 0,Date.now() + Math.min(interval * 2 ** Math.min(failures,3), Math.max(interval,300000)));
        busy = false;
      }
    }
    document.addEventListener('visibilitychange',run);
    window.addEventListener('online',run);
    if (!initial) run();
    setInterval(run, 3000);
  }
  // 先讀臺鐵誤點。短暫查看地圖不查公告，北捷只在開啟圖層、定位到捷運站或選台北時更新。
  schedule(pollTra, () => show.tra, () => feed.tra === 'ok', 60000, 0);
  schedule(pollMetro, () => show.trtc, () => feed.metro === 'ok', 60000, 0);
  for (const sys of ['tra','thsr']) {
    schedule(() => pollAlerts(sys), () => show[sys] && feed.tt === 'ok' && (!show.tra || feed.tra === 'ok'),
      () => true, 1800000, sys === 'tra' ? 75000 : 105000);
  }
  window.liveTimeline?.attach({trains,show,sim,setSim,goLive,curSec,hm,mapText,serviceDay:()=>ttDay});
  const common = {net,trains,live,feed,sim,show,mapText,stationLabel,hm,serviceDate,curSec,estimatedStops,hasDeparted,metroSeconds,
    findTrain,select,note,setTab,openBoard,board,goLive,railLocale};
  window.liveCommute?.attach({...common,map,stationIds,planTrip,follow:()=>follow,day:()=>ttDay,tab:()=>tab,commutes});
  window.railAdventure?.init({...common,gameLeg,gameStops,setSim,path,map,get shown(){return shown;},
    get day(){return ttDay;},get follow(){return follow;}});
  window.liveDesk?.attach({...common,map,path,unproj,pins,foldSide,closeBoard,bounds:TW,
    setSim,openTime,get day(){return ttDay;},get follow(){return follow;},get shown(){return shown;}});
  await loadTimetables();
})().catch(e => {
  console.error(e);
  loadTrouble(/webgl/i.test(e?.message) ? mapText('這個瀏覽器沒有開啟 WebGL，無法顯示地圖。請更新瀏覽器，或開啟硬體加速。','This browser cannot show the map because WebGL is off. Update it or turn on hardware acceleration.',
    'WebGL が無効なため地図を表示できません。ブラウザを更新するか、ハードウェアアクセラレーションを有効にしてください。') : mapText('地圖沒有載入完成，可能是網路中斷或外部服務暫時無法連線。','The map could not be loaded. Your connection or an outside service may be down.',
    '地図を読み込めませんでした。通信が途切れたか、外部サービスに接続できない可能性があります。'));
});
})();
