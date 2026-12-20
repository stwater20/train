/* rail-live：TDX 運輸資料流通服務的唯讀代理（Cloudflare Worker）
 *
 * 金鑰不放在網頁裡。Worker 用環境變數 TDX_CLIENT_ID、TDX_CLIENT_SECRET（Cloudflare 後台設成「密鑰 Secret」）
 * 向 TDX 換 access token，再依白名單抓資料。快取由同一邊緣節點共用，
 * 命中快取仍會計入 Worker 請求。上游限流時暫停該來源，避免連續重送。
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
/** @type {Array<[RegExp, number]>} */
const ROUTES = [
  // 即時
  [/^\/v3\/Rail\/TRA\/TrainLiveBoard$/, 60],            // 臺鐵各車次目前所在車站與誤點
  [/^\/v3\/Rail\/TRA\/StationLiveBoard$/, 30],
  [/^\/v2\/Rail\/TRA\/LiveTrainDelay$/, 30],
  [new RegExp(`^/v2/Rail/Metro/LiveBoard/(${METRO})$`), 60],   // 捷運各站進站倒數
  [/^\/v2\/Rail\/Metro\/LivePosition\/KLRT$/, 15],
  // 通阻
  [/^\/v3\/Rail\/TRA\/Alert$/, 600],
  [/^\/v2\/Rail\/THSR\/AlertInfo$/, 600],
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

// 地圖圖層使用固定來源、固定欄位。查詢字串不會建立新的上游請求。
const CITIES = new Set(('Taipei NewTaipei Taoyuan Taichung Tainan Kaohsiung Keelung Hsinchu HsinchuCounty ' +
  'MiaoliCounty ChanghuaCounty NantouCounty YunlinCounty Chiayi ChiayiCounty PingtungCounty ' +
  'YilanCounty HualienCounty TaitungCounty PenghuCounty KinmenCounty LienchiangCounty InterCity').split(' '));
const pending = new Map();
const num = x => x == null || x === '' || !Number.isFinite(+x) ? null : +x;
function time(value) {
  if (!value) return null;
  const s = String(value).replaceAll('/', '-').replace(' ', 'T');
  return Date.parse(/[Zz]|[+-]\d\d:?\d\d$/.test(s) ? s : s + '+08:00') || null;
}

async function getData(url, auth) {
  // 上游 .gz 也可能被 CDN 長時間快取。時效只由下方共用的圖層快取控制。
  const res = await fetch(url, { cache:'no-store', headers:auth ? { authorization:'Bearer ' + auth } : {},
    signal:AbortSignal.timeout(10500) });
  if (!res.ok) throw new Error(String(res.status));
  return res;
}

async function busFeed(city, env, ctx) {
  const local = city === 'Taipei' || city === 'NewTaipei';
  let data, updated, source;
  if (local) {
    const bucket = city === 'Taipei' ? 'blobbus' : 'ntpcbus';
    const r = await getData('https://tcgbusfs.blob.core.windows.net/' + bucket + '/GetBusData.gz');
    const bytes = new Uint8Array(await r.arrayBuffer());
    const body = new Response(bytes);
    const d = bytes[0] === 31 && bytes[1] === 139
      ? await new Response(body.body.pipeThrough(new DecompressionStream('gzip'))).json() : await body.json();
    data = d.BusInfo;
    updated = time(d.EssentialInfo?.UpdateTime);
    source = 'TaipeiBus';
  } else {
    const path = city === 'InterCity' ? 'InterCity' : 'City/' + city;
    const url = TDX + '/api/basic/v2/Bus/RealTimeByFrequency/' + path + '?$format=JSON';
    data = await (await getData(url, await token(env, ctx))).json();
    source = 'TDX';
  }
  if (!Array.isArray(data)) throw new Error('invalid bus feed');
  const items = [];
  for (const b of data) {
    const at = time(local ? b.DataTime : b.GPSTime);
    if (!local) updated = Math.max(updated || 0, time(b.UpdateTime) || at || 0);
    const lon = num(local ? b.Longitude : b.BusPosition?.PositionLon);
    const lat = num(local ? b.Latitude : b.BusPosition?.PositionLat);
    if (!at || !(lon >= 118 && lon <= 123 && lat >= 21 && lat <= 27)) continue;
    if (b.DutyStatus != null && +b.DutyStatus !== 1 || +b.BusStatus === 99) continue;
    const id = local ? b.BusID : b.PlateNumb;
    if (!id || !b.RouteID || b.RouteID === '0') continue;
    items.push({ id, route:String(b.RouteID), line:b.RouteName?.Zh_tw || '',
      dir:num(local ? b.GoBack : b.Direction), lon, lat, az:num(b.Azimuth), speed:num(b.Speed), at });
  }
  return { source, updated:updated || null, items };
}

async function freewayFeed() {
  const xml = await (await getData('https://tisvcloud.freeway.gov.tw/history/motc20/LiveTraffic.xml')).text();
  // 高公局標準 XML。只接受路段編號與數字欄位，不轉送標記。
  const updated = time(xml.match(/<UpdateTime>([^<]+)<\/UpdateTime>/)?.[1]);
  const items = [];
  for (const [,row] of xml.matchAll(/<LiveTraffic>([\s\S]*?)<\/LiveTraffic>/g)) {
    const id = row.match(/<SectionID>(\d+)<\/SectionID>/)?.[1];
    const speed = num(row.match(/<TravelSpeed>(-?\d+)<\/TravelSpeed>/)?.[1]);
    const level = num(row.match(/<CongestionLevel>(-?\d+)<\/CongestionLevel>/)?.[1]);
    const seconds = num(row.match(/<TravelTime>(-?\d+)<\/TravelTime>/)?.[1]);
    const at = time(row.match(/<DataCollectTime>([^<]+)<\/DataCollectTime>/)?.[1]) || updated;
    if (id && level != null) items.push({ id, speed, level, seconds, at });
  }
  if (!updated || !items.length) throw new Error('invalid traffic feed');
  return { source:'NFB', updated, items };
}

async function layer(url, env, ctx, head) {
  const freeway = url.pathname === '/layers/freeway';
  const city = url.pathname.match(/^\/layers\/bus\/([A-Za-z]+)$/)?.[1];
  if (!freeway && !CITIES.has(city)) return new Response('not found', {status:404, headers:head});
  const ttl = freeway || city === 'Taipei' || city === 'NewTaipei' ? 55 : 85;
  const key = new Request(url.origin + url.pathname + '?v=2');
  const cache = caches.default;
  let hit = await cache.match(key);
  if (!hit) {
    if (!pending.has(key.url)) {
      const request = (freeway ? freewayFeed() : busFeed(city, env, ctx))
        .then(data => Response.json(data, {headers:{'Cache-Control':'public, max-age=' + ttl}}))
        .catch(error => Response.json({error:'upstream', status:Number(error.message) || 502},
          {status:503, headers:{'Cache-Control':'public, max-age=' + (error.message === '429' ? 120 : 60)}}))
        .then(r => { ctx.waitUntil(cache.put(key, r.clone())); return r; })
        .finally(() => pending.delete(key.url));
      pending.set(key.url, request);
    }
    hit = (await pending.get(key.url)).clone();
  }
  const response = new Response(hit.body, hit);
  for (const [k,v] of Object.entries(head)) response.headers.set(k,v);
  response.headers.set('Cache-Control',hit.ok ? 'private, max-age=30' : 'no-store');
  return response;
}
// 同一個 isolate 內只讓第一個訪客更新資料。其他訪客等同一份文字，避免共用串流。
async function railData(key, upstream, ttl, env, ctx) {
  let body, error = 0;
  const hit = await caches.default.match(key);
  if (hit) {
    error = Number(hit.headers.get('X-Upstream-Error'));
    if (!error) body = await hit.text();
    const remaining = Math.max(0, Number(hit.headers.get('X-Until')) - Date.now());
    return {body, error, exp:Date.now() + Math.min(remaining,ttl*1000), state:'HIT'};
  }
  try {
    const res = await getData(upstream, await token(env,ctx));
    body = await res.text();
  } catch (e) {
    error = Number(e.message) || 502;
    ttl = error === 429 ? 120 : 60;
  }
  const exp = Date.now() + ttl * 1000;
  // 負快取只存狀態碼。舊資料只能作為故障時的備援，不能更新其時間戳。
  const headers = {'Cache-Control':'public, max-age=' + ttl,'X-Until':String(exp)};
  if (error) headers['X-Upstream-Error'] = String(error);
  ctx.waitUntil(caches.default.put(key, new Response(body || '',{headers})));
  return {body, error, exp, state:'MISS'};
}
export default {
  async fetch(req, env, ctx) {
    const head = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: head });
    if (req.method !== 'GET') return new Response('method not allowed', { status: 405, headers: head });
    const url = new URL(req.url);
    if (url.pathname.startsWith('/layers/')) return layer(url, env, ctx, head);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, configured: !!(env.TDX_CLIENT_ID && env.TDX_CLIENT_SECRET) }, { headers: head });
    }
    const route = ROUTES.find(([re]) => re.test(url.pathname));
    if (!route) return new Response('not found', { status: 404, headers: head });
    const ttl = route[1];

    const q = new URLSearchParams({ $format: 'JSON' });
    for (const k of KEEP) if (url.searchParams.has(k)) q.set(k, url.searchParams.get(k));
    const upstream = `${TDX}/api/basic${url.pathname}?${q}`;
    const day = url.pathname.endsWith('/Today') ? new Date(Date.now()+28800000).toISOString().slice(0,10) : '';
    const key = new Request(url.origin + url.pathname + '?' + q + '&v=3&day=' + day);
    const old = MEM.get(key.url);
    let result = old, state = 'MEM';
    if (!old || old.exp <= Date.now()) {
      if (!pending.has(key.url)) {
        pending.set(key.url,railData(key,upstream,ttl,env,ctx)
          .then(data => {
            if (data.error && old?.body) data.body = old.body;
            if (MEM.size >= 100 && !old) MEM.delete(MEM.keys().next().value);
            MEM.set(key.url,data);
            return data;
          })
          .finally(() => pending.delete(key.url)));
      }
      result = await pending.get(key.url);
      state = result.state;
    }
    const {body,error} = result;
    if (error && !body) {
      return Response.json({error:'upstream',status:error}, {status:502, headers:{
        ...head,'Cache-Control':'no-store','Retry-After':String(Math.max(1, Math.ceil((result.exp - Date.now())/1000)))
      }});
    }
    if (error) state = 'STALE';
    const out = new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8' } });
    for (const [k, v] of Object.entries(head)) out.headers.set(k, v);
    const remaining = Math.max(0, Math.floor((result.exp - Date.now())/1000));
    out.headers.set('Cache-Control', error ? 'no-store' : 'private, max-age=' + Math.min(remaining, 60));
    out.headers.set('X-Cache', state);
    return out;
  },
};
