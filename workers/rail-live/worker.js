/* rail-live：TDX 運輸資料流通服務的唯讀代理（Cloudflare Worker）
 *
 * 金鑰不放在網頁裡。Worker 用環境變數 TDX_CLIENT_ID、TDX_CLIENT_SECRET（Cloudflare 後台設成「密鑰 Secret」）
 * 向 TDX 換 access token，再依白名單抓資料、放進 Cloudflare 快取。所有訪客共用同一份快取，
 * 對 TDX 的呼叫次數只跟快取時間有關，跟訪客人數無關。
 *
 * 用法：GET https://<worker>/v3/Rail/TRA/TrainLiveBoard
 *      GET https://<worker>/v2/Rail/Metro/LiveBoard/TRTC
 *      GET https://<worker>/health
 * 只接受白名單裡的路徑；查詢參數只保留 $select、$filter、$top，其餘丟掉（避免被拿來繞快取）。
 */

const TDX = 'https://tdx.transportdata.tw';
const TOKEN_URL = TDX + '/auth/realms/TDXConnect/protocol/openid-connect/token';
const METRO = 'TRTC|KRTC|TYMC|KLRT|NTMC|NTALRT|NTDLRT|NTRT';

// [路徑正規式, 快取秒數]
const ROUTES = [
  // 即時
  [/^\/v3\/Rail\/TRA\/TrainLiveBoard$/, 30],            // 臺鐵各車次目前所在車站與誤點
  [/^\/v3\/Rail\/TRA\/StationLiveBoard$/, 30],
  [/^\/v2\/Rail\/TRA\/LiveTrainDelay$/, 30],
  [new RegExp(`^/v2/Rail/Metro/LiveBoard/(${METRO})$`), 20],   // 捷運各站進站倒數
  [/^\/v2\/Rail\/Metro\/LivePosition\/KLRT$/, 15],
  // 通阻
  [/^\/v3\/Rail\/TRA\/Alert$/, 120],
  [/^\/v2\/Rail\/THSR\/AlertInfo$/, 120],
  [new RegExp(`^/v2/Rail/Metro/Alert/(${METRO})$`), 120],
  // 每日時刻表（推算位置用）
  [/^\/v3\/Rail\/TRA\/DailyTrainTimetable\/Today$/, 1800],
  [/^\/v2\/Rail\/THSR\/DailyTimetable\/Today$/, 1800],
  // 定期時刻表（路線頁用：每班車的行駛日；只在產生網站時抓）
  [/^\/v3\/Rail\/TRA\/GeneralTrainTimetable$/, 86400],
  [/^\/v2\/Rail\/THSR\/GeneralTimetable$/, 86400],
  // 起訖站票價（查路線用）
  [/^\/v3\/Rail\/TRA\/ODFare\/\w+\/to\/\w+$/, 86400],
  [/^\/v2\/Rail\/THSR\/ODFare\/\w+\/to\/\w+$/, 86400],
  // 靜態：車站、路線形狀、站序、站間時間
  [/^\/v3\/Rail\/TRA\/(Station|Line|StationOfLine|Shape)$/, 86400],
  [/^\/v2\/Rail\/THSR\/(Station|Shape)$/, 86400],
  [new RegExp(`^/v2/Rail/Metro/(Station|Line|StationOfLine|Shape|S2STravelTime|Frequency)/(${METRO})$`), 86400],
];
const KEEP = ['$select', '$filter', '$top'];
// 第一層快取：同一個 isolate 的記憶體（workers.dev 上 Cache API 不作用，靠這層擋住重複呼叫）
const MEM = new Map();
let TOKEN = null;

function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || 'https://train.sectools.tw').split(',').map(s => s.trim());
  const ok = allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Vary': 'Origin',
  };
}

async function token(env, ctx) {
  if (TOKEN && TOKEN.exp > Date.now()) return TOKEN.value;
  const cache = caches.default;
  const key = new Request('https://rail-live.internal/token');
  const hit = await cache.match(key);
  if (hit) {
    const value = (await hit.json()).access_token;
    TOKEN = { value, exp: Date.now() + 30 * 60e3 };
    return value;
  }
  if (!env.TDX_CLIENT_ID || !env.TDX_CLIENT_SECRET) throw new Error('missing TDX_CLIENT_ID / TDX_CLIENT_SECRET');
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env.TDX_CLIENT_ID, client_secret: env.TDX_CLIENT_SECRET }),
  });
  if (!res.ok) throw new Error('token ' + res.status);
  const data = await res.json();
  // token 有效一天；提早 10 分鐘換新
  const ttl = Math.max(60, (data.expires_in || 86400) - 600);
  TOKEN = { value: data.access_token, exp: Date.now() + ttl * 1000 };
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify({ access_token: data.access_token }), { headers: { 'Cache-Control': `max-age=${ttl}` } })));
  return data.access_token;
}

export default {
  async fetch(req, env, ctx) {
    const head = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: head });
    if (req.method !== 'GET') return new Response('method not allowed', { status: 405, headers: head });
    const url = new URL(req.url);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, configured: !!(env.TDX_CLIENT_ID && env.TDX_CLIENT_SECRET) }, { headers: head });
    }
    const route = ROUTES.find(([re]) => re.test(url.pathname));
    if (!route) return new Response('not found', { status: 404, headers: head });
    const ttl = route[1];

    const q = new URLSearchParams({ $format: 'JSON' });
    for (const k of KEEP) if (url.searchParams.has(k)) q.set(k, url.searchParams.get(k));
    const upstream = `${TDX}/api/basic${url.pathname}?${q}`;
    const cache = caches.default;
    const key = new Request(upstream);
    let body, state = 'MEM';
    const mem = MEM.get(upstream);
    if (mem && mem.exp > Date.now()) body = mem.body;
    if (!body) {
      const hit = await cache.match(key);
      if (hit) { body = await hit.text(); state = 'HIT'; MEM.set(upstream, { body, exp: Date.now() + ttl * 1000 }); }
    }
    if (!body) {
      state = 'MISS';
      try {
        const t = await token(env, ctx);
        let up;
        for (let i = 0; i < 3; i++) {   // TDX 限流（429）就稍等再試
          up = await fetch(upstream, { headers: { authorization: `Bearer ${t}`, 'accept-encoding': 'br,gzip' } });
          if (up.status !== 429) break;
          await new Promise(r => setTimeout(r, 1200 * (i + 1)));
        }
        if (!up.ok) {
          if (mem) { body = mem.body; state = 'STALE'; }   // TDX 暫時出錯就先給舊資料
          else return new Response(JSON.stringify({ error: 'upstream', status: up.status }), { status: 502, headers: { ...head, 'content-type': 'application/json' } });
        } else {
          body = await up.text();
          MEM.set(upstream, { body, exp: Date.now() + ttl * 1000 });
          ctx.waitUntil(cache.put(key, new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${ttl}` } })));
        }
      } catch (e) {
        if (mem) { body = mem.body; state = 'STALE'; }
        else return new Response(JSON.stringify({ error: String(e.message || e) }), { status: 503, headers: { ...head, 'content-type': 'application/json' } });
      }
    }
    const out = new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8' } });
    for (const [k, v] of Object.entries(head)) out.headers.set(k, v);
    out.headers.set('Cache-Control', `public, max-age=${Math.min(ttl, 60)}`);
    out.headers.set('X-Cache', state);
    return out;
  },
};
