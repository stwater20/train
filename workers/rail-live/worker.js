/* rail-live: browser -> edge cache -> singleton TdxGate -> TDX.
 * Taipei/New Taipei bus and freeway layers bypass TDX entirely.
 * Freeway data goes through a second object placed in Asia, see freeway.js.
 * The public API accepts fixed datasets only. Never fall back to an
 * unmetered upstream call if the binding is missing or unavailable.
 */
import { sources, sourceNames, dayTW, scheduleDate, scheduleReady } from './tdx.js';
import { num, time, readFreeway } from './freeway.js';
import { overnightExpiry, overnightKey } from './overnight.js';
export { TdxGate } from './tdx.js';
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
  [/^\/v3\/Rail\/TRA\/DailyTrainTimetable\/Today$/, 86400],
  [/^\/v2\/Rail\/THSR\/DailyTimetable\/Today$/, 86400],
  // 定期時刻表（路線頁用：每班車的行駛日；只在產生網站時抓）
  [/^\/v3\/Rail\/TRA\/GeneralTrainTimetable$/, 86400],
  [/^\/v2\/Rail\/THSR\/GeneralTimetable$/, 86400],
  // 起訖站票價（查路線用）
  [/^\/v3\/Rail\/TRA\/ODFare\/\d{4}\/to\/\d{4}$/, 86400],
  [/^\/v2\/Rail\/THSR\/ODFare\/\d{4}\/to\/\d{4}$/, 86400],
  // 靜態：車站、路線形狀、站序、站間時間
  [/^\/v3\/Rail\/TRA\/(Station|Line|StationOfLine|Shape)$/, 86400],
  [/^\/v2\/Rail\/THSR\/(Station|Shape)$/, 86400],
  [new RegExp(`^/v2/Rail/Metro/(Station|Line|StationOfLine|Shape|S2STravelTime|Frequency)/(${METRO})$`), 86400],
];

// 第一層快取：同一個 isolate 的記憶體（workers.dev 上 Cache API 不作用，靠這層擋住重複呼叫）
const MEM = new Map();


function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || 'https://train.sectools.tw').split(',').map(s => s.trim());
  const ok = allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Expose-Headers': 'Retry-After, X-Cache',
    'Vary': 'Origin',
  };
}

function gate(env,path,ttl=0) {
  const ns=env.TDX_GATE;
  return ns.get(ns.idFromName('rail-live')).fetch('https://tdx.internal'+path+'?ttl='+ttl);
}
async function shared(env,path,ttl) {
  const res=await gate(env,path,ttl);
  if(!res.ok) {
    const err=await res.json();
    throw Object.assign(new Error('TDX unavailable'),{status:err.status,reason:err.reason,
      retry:Number(res.headers.get('Retry-After'))||60});
  }
  return res;
}

// 地圖圖層使用固定來源、固定欄位。查詢字串不會建立新的上游請求。
const CITIES = new Set(('Taipei NewTaipei Taoyuan Taichung Tainan Kaohsiung Keelung Hsinchu HsinchuCounty ' +
  'MiaoliCounty ChanghuaCounty NantouCounty YunlinCounty Chiayi ChiayiCounty PingtungCounty ' +
  'YilanCounty HualienCounty TaitungCounty PenghuCounty KinmenCounty LienchiangCounty InterCity').split(' '));
const pending = new Map();

async function getData(url) {
  // 上游 .gz 也可能被 CDN 長時間快取。時效只由下方共用的圖層快取控制。
  const res = await fetch(url, { cache:'no-store',
    signal:AbortSignal.timeout(10500) });
  if (!res.ok) throw new Error(String(res.status));
  return res;
}

async function busFeed(city, env, ttl) {
  const local = city === 'Taipei' || city === 'NewTaipei';
  let data, updated, source, expires;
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
    const response=await shared(env, '/v2/Bus/RealTimeByFrequency/'+path,ttl);
    expires=Number(response.headers.get('X-Until'));
    data=await response.json();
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
  return { source, updated:updated || null, items, expires };
}

// 亞太區的共用物件負責抓取並保存上一份。物件無法使用時才由目前節點直接抓。
async function freewayFeed(env) {
  let res;
  try {
    const ns = env.TDX_GATE;
    res = await ns.get(ns.idFromName('freeway'), {locationHint:'apac'}).fetch('https://tdx.internal/freeway');
  } catch { return readFreeway(); }
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error('freeway unavailable'), {retry:data.retry});
  return data;
}

async function layer(url, env, ctx, head) {
  const freeway = url.pathname === '/layers/freeway';
  const city = url.pathname.match(/^\/layers\/bus\/([A-Za-z]+)$/)?.[1];
  if (!freeway && !CITIES.has(city)) return new Response('not found', {status:404, headers:head});
  const ttl = freeway || city === 'Taipei' || city === 'NewTaipei' ? 55 : 85;
  const key = new Request(url.origin + url.pathname + '?v=3');
  const cache = caches.default;
  let hit = await cache.match(key);
  if (!hit || +hit.headers.get('X-Until')<=Date.now()) {
    if (!pending.has(key.url)) {
      const request = (freeway ? freewayFeed(env) : busFeed(city, env, ttl))
        .then(({expires=Date.now()+ttl*1000,...data}) => Response.json(data, {headers:{
          'X-Until':String(expires),'Cache-Control':'public, max-age='+left(expires)}}))
        .catch(error => {
          const retry=error.retry||60;
          return Response.json({error:'upstream',status:error.status||502,reason:error.reason||'upstream'},
            {status:error.status===429?429:503,headers:{'Cache-Control':'public, max-age='+retry,
              'X-Until':String(Date.now()+retry*1000)}});
        })
        .then(r => { ctx.waitUntil(cache.put(key, r.clone())); return r; })
        .finally(() => pending.delete(key.url));
      pending.set(key.url, request);
    }
    hit = (await pending.get(key.url)).clone();
  }
  const response = new Response(hit.body, hit);
  for (const [k,v] of Object.entries(head)) response.headers.set(k,v);
  const age=Math.floor((Number(hit.headers.get('X-Until'))-Date.now())/1000);
  response.headers.set('Cache-Control',hit.ok ? 'private, max-age='+Math.max(0,Math.min(30,age)) : 'no-store');
  if(!hit.ok)response.headers.set('Retry-After',String(left(+hit.headers.get('X-Until'))));
  return response;
}
const left = exp => Math.max(1,Math.ceil((exp-Date.now())/1000));

// Only two writes per day in normal operation. A separate binding makes a
// verified timetable available to new visitors if the shared object goes down.
function ready(body,id,day){
  return typeof body==='string'&&scheduleReady(id,day,body.slice(0,32768),body.slice(-512));
}

// 同一個 isolate 內只讓第一個訪客更新資料。其他訪客等同一份文字，避免共用串流。
async function railData(key,path,ttl,env,ctx) {
  let body,error=0,reason,exp;
  const id=sourceNames.get(path);
  const day=id?.endsWith('Day')?dayTW(Date.now()):null;
  const backup=day&&env.RAIL_STATUS?'timetable-v1-'+id+'-'+day:null;
  const hit=await caches.default.match(key);
  if(hit && Number(hit.headers.get('X-Until'))>Date.now()) {
    exp=Number(hit.headers.get('X-Until'));
    error=Number(hit.headers.get('X-Upstream-Error'));
    reason=hit.headers.get('X-Reason');
    if(!error)body=await hit.text();
    return {body,error,reason,exp,state:'HIT'};
  }
  try {
    const res=await shared(env,path,ttl);
    exp=Number(res.headers.get('X-Until'));
    body=await res.text();
    if(backup&&res.headers.get('X-Save-Daily')===day&&body.length<=8000000&&exp>Date.now()+65000)
      ctx.waitUntil(Promise.resolve().then(()=>env.RAIL_STATUS.put(backup,body,{expiration:Math.floor(exp/1000)})).catch(()=>{}));
  }catch(e){
    error=e.status||502;
    reason=e.reason||'upstream';
    exp=Date.now()+(e.retry||60)*1000;
  }
  let restored=false;
  if(backup&&(error||!ready(body,id,day)))try{
    const saved=await env.RAIL_STATUS.get(backup,'text');
    if(day===dayTW(Date.now())&&ready(saved,id,day)){
      body=saved;
      exp=Date.parse(day+'T00:00:00+08:00')+86400000;
      error=0;reason=undefined;restored=true;
    }
  }catch{} // Preserve the original failure if the backup store is unreachable.
  const headers={'Cache-Control':'public, max-age='+left(exp),'X-Until':String(exp)};
  if(error){
    headers['X-Upstream-Error']=String(error);
    headers['X-Reason']=reason;
  }
  ctx.waitUntil(caches.default.put(key,new Response(body||'',{headers})));
  return {body,error,reason,exp,state:restored?'BACKUP':'MISS'};
}
// 狀態頁沿用地圖的回應。只記固定路徑的公開摘要，不儲存查詢、訪客資料或回應原文。
const recent = new Map(), due = new Map(), reports = new Map();

const safeLabel = s => typeof s === 'string' ? s.replace(/<[^>]*>/g,'').trim().slice(0,180) : '';
const recordKey = id => 'summary-v1-'+id;
function measure(id, result, at) {
  if (result.error) return {state:result.error===429?'limit':result.body?'stale':'down'};
  if (id.endsWith('Day')) {
    // 全日時刻表可能有數 MB，僅檢查服務日期與停靠資料，避免在免費 Worker 解開整份 JSON。
    const date=scheduleDate(result.body);
    if(!date)return {state:'invalid'};
    return {state:date===dayTW(at)?'ok':'stale',date};
  }
  const data = JSON.parse(result.body);
  if (id==='delay' || id==='arrivals') {
    const tra = id==='delay', rows = tra ? data.TrainLiveBoards : data;
    if (!Array.isArray(rows)) return {state:'invalid'};
    if (!rows.length) return {state:'empty'};
    const timeAt = time(tra ? data.UpdateTime : rows[0].UpdateTime);
    if (!timeAt || at-timeAt > (tra?5:3)*60000 || timeAt>at+120000) return {state:'stale',timeAt};
    if (!tra) {
      const counts = {};
      for (const r of rows) {
        const name = safeLabel(r.LineName?.Zh_tw);
        if (name && !Object.hasOwn(Object.prototype,name) && num(r.EstimateTime)!=null && +r.EstimateTime>=0)
          counts[name]=(counts[name]||0)+1;
      }
      const total = Object.values(counts).reduce((a,b)=>a+b,0);
      return {state:total?'ok':'empty',total,timeAt,counts};
    }
    const trains = new Map();
    for (const r of rows) {
      if (/^\d{1,6}$/.test(r.TrainNo) && num(r.DelayTime)!=null && +r.DelayTime>=0)
        trains.set(r.TrainNo,{no:String(r.TrainNo),min:+r.DelayTime,station:safeLabel(r.StationName?.Zh_tw)});
    }
    const late=[...trains.values()].filter(t=>t.min>=3).sort((a,b)=>b.min-a.min);
    return {state:trains.size?'ok':'empty',timeAt,total:trains.size,late:late.length,
      major:late.filter(t=>t.min>=10).length,top:late.slice(0,6)};
  }
  const alerts = Array.isArray(data)?data:data.Alerts;
  if (!Array.isArray(alerts)) return {state:'invalid'};
  // 通阻資料的發佈日可能早於今天。只排除已結束、尚未開始及明確寫明正常的公告。
  const active=alerts.filter(r=>!(time(r.StartTime)>at) && !(time(r.EndTime)>0 && time(r.EndTime)<at));
  const titles=active.map(r=>safeLabel(r.Title||r.Description)).filter(Boolean);
  if (active.length && !titles.length) return {state:'invalid'};
  const notices=titles.filter(s=>!/^(?:全線|目前|系統|各線)?(?:列車)?(?:(?:營運|運行|行車|運轉)?正常|正常營運)[。！!\s]*(?:[（(]Normal[）)])?$/i.test(s));
  return {state:'ok',notices:[...new Set(notices)].slice(0,6),normal:titles.length>0&&!notices.length,
    timeAt:time(data.UpdateTime||active[0]?.PublishTime||active[0]?.UpdateTime)};
}
async function archive(kv,id,now,period) {
  const key = recordKey(id);
  const prev = await kv.get(key,'json');
  const bucket = t => Math.floor(t / (period*60000));
  if (prev?.now && bucket(prev.now.at)>=bucket(now.at)) return;
  const today=dayTW(now.at), cutoff=dayTW(now.at-89*86400000);
  const days=prev?.days || {};
  for (const date of Object.keys(days)) if (date < cutoff) delete days[date];
  const d=days[today] ||= {n:0,ok:0};
  d.n++;
  if (now.state==='ok') d.ok++;
  else if (now.state!=='empty') d.issue=now.state;
  if (now.notices?.length) d.notice=now.notices[0];
  if (now.major) d.major=Math.max(d.major||0,now.major);
  const data={now,days};
  await kv.put(key,JSON.stringify(data),{expirationTtl:91*86400});
  reports.set(id,{at:Date.now(),data});
}
function observe(id,result,env,ctx) {
  const at=Date.now(), period=sources[id][1];
  let item;
  try { item=measure(id,result,at); } catch { item={state:'invalid'}; }
  const now={...item,at};
  if(result.error){now.retryUntil=result.exp;now.reason=result.reason;}
  recent.set(id,now);
  if (!env.RAIL_STATUS || due.get(id)>at) return;
  due.set(id,at+period*60000);
  ctx.waitUntil(archive(env.RAIL_STATUS,id,now,period).catch(()=>{due.set(id,at+120000);}));
}
async function checkSite(env) {
  const at=Date.now();
  const pages=[['home','/','<h1'],['map','/live/','id="map"'],['net','/live/net.json','"st"']];
  const pairs=await Promise.all(pages.map(async ([id,path,needle])=>{
    try {
      const r=await getData('https://train.sectools.tw'+path);
      return [id,(await r.text()).includes(needle)];
    } catch { return [id,false]; }
  }));
  const checks=Object.fromEntries(pairs);
  const now={at,checks,state:pairs.every(p=>p[1])?'ok':'down'};
  recent.set('site',now);
  if (env.RAIL_STATUS) await archive(env.RAIL_STATUS,'site',now,30);
  return now;
}
async function readStatus(env,head) {
  const at=Date.now(), kv=env.RAIL_STATUS;
  let missing=!kv;
  const items=await Promise.all(['site',...Object.keys(sources)].map(async id=>{
    let r=reports.get(id);
    if (kv && (!r || at-r.at>90000)) {
      try {
        r={at,data:await kv.get(recordKey(id),'json')};
        reports.set(id,r);
      } catch { missing=true; }
    }
    const data=r?.data||{}, local=recent.get(id);
    const now=local && local.at>(data.now?.at||0) ? local : data.now;
    return [id,{now,days:data.days||{}}];
  }));
  const rows=Object.fromEntries(items);
  if (!rows.site.now || at-rows.site.now.at>35*60000) {
    if (!pending.has('site')) pending.set('site',checkSite(env).catch(()=>recent.get('site')).finally(()=>pending.delete('site')));
    rows.site.now=await pending.get('site');
    rows.site.days=reports.get('site')?.data?.days||rows.site.days;
  }
  let usage;
  if(env.TDX_GATE)try{
    const res=await gate(env,'/usage');
    if(res.ok)usage=await res.json();
  }catch{} // Keep service history available during a gate outage.
  return Response.json({at,missing,rows,usage},{headers:{...head,'Cache-Control':'private, max-age=45'}});
}

// This endpoint never queries TDX. All callers share a daily summary, so
// neither train numbers nor visitor identifiers need to be passed to the API.
async function readHistory(env,head){
  const at=Date.now(), day=dayTW(at);
  const end=Date.parse(day+'T00:00:00+08:00')+86400000;
  try{
    if(reports.get('delayHistory')?.day!==day){
      const key='delayHistory:'+day;
      if(!pending.has(key))pending.set(key,gate(env,'/history/delay').then(async r=>{
        if(!r.ok)throw Error('history unavailable');
        return r.text();
      }).finally(()=>pending.delete(key)));
      reports.set('delayHistory',{day,body:await pending.get(key)});
    }
    return new Response(reports.get('delayHistory').body,{headers:{...head,
      'Content-Type':'application/json','Cache-Control':'private, max-age='+Math.max(0,Math.floor((end-Date.now())/1000))}});
  }catch{
    return Response.json({error:'history unavailable'},{status:503,headers:{...head,'Cache-Control':'no-store'}});
  }
}
// No date, station or train parameters. Even a cache miss never reaches TDX.
// Share each pending KV read; retry a miss after KV propagation, at most once
// per minute per isolate. Only two fixed keys are held in memory.
async function readOvernight(env,head,sys){
  const now=Date.now(), date=dayTW(now-86400000), end=overnightExpiry(date);
  const unavailable=()=>Response.json({error:'overnight unavailable'},{status:503,
    headers:{...head,'Cache-Control':'no-store','Retry-After':'60'}});
  if(now>=end||!env.RAIL_STATUS)return unavailable();
  const key='overnight:'+sys;
  let entry=reports.get(key);
  if(entry?.date!==date||entry.until<=now){
    entry={date,until:end};
    entry.body=Promise.resolve().then(async()=>{
      const data=await env.RAIL_STATUS.get(overnightKey(sys,date),'json');
      if(data?.date!==date||!Array.isArray(data.rows))throw Error('missing timetable');
      return JSON.stringify({date,rows:data.rows});
    }).catch(()=>{entry.until=Date.now()+60000;return null;});
    reports.set(key,entry);
  }
  const body=await entry.body;
  if(!body||Date.now()>=end)return unavailable();
  return new Response(body,{headers:{...head,'Content-Type':'application/json',
    'Cache-Control':'private, max-age='+Math.floor((end-Date.now())/1000)}});
}

export default {
  // 排程只檢查本站靜態頁與路網，不消耗交通 API。沒有訪客查詢的來源保持空白。
  async scheduled(event,env) { await checkSite(env); },
  async fetch(req,env,ctx) { return handle(req,env,ctx); }
};
async function handle(req, env, ctx) {
    const head = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: head });
    if (req.method !== 'GET') return new Response('method not allowed', { status: 405, headers: head });
    const url = new URL(req.url);
    if (url.pathname.startsWith('/layers/')) return layer(url, env, ctx, head);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, configured: !!(env.TDX_CLIENT_ID && env.TDX_CLIENT_SECRET && env.TDX_GATE), shared:!!env.TDX_GATE }, { headers: head });
    }
    if (url.pathname === '/status') return readStatus(env,head);
    if (url.pathname === '/history/delay') return readHistory(env,head);
    const overnight=url.pathname.match(/^\/overnight\/(tra|thsr)$/);
    if (overnight) return readOvernight(env,head,overnight[1]);
    // 只有訪客明確查詢單項服務才要求更新，沿用一般地圖的快取與限流。
    const detail=url.pathname.match(/^\/status\/([a-zA-Z]+)$/)?.[1];
    if (detail && Object.hasOwn(sources,detail)) {
      const response=await handle(new Request(url.origin+sources[detail][0]),env,ctx);
      await response.body?.cancel();
      const row=recent.get(detail);
      const retryAfter=row?.retryUntil>Date.now()?left(row.retryUntil):undefined;
      return Response.json({...row,retryAfter},{headers:{...head,'Cache-Control':'private, max-age=45'}});
    }
    const route = ROUTES.find(([re]) => re.test(url.pathname));
    if (!route) return new Response('not found', { status: 404, headers: head });
    const ttl = route[1];

    if([...url.searchParams.keys()].some(k=>k.startsWith('$')&&k!=='$format'))
      return Response.json({error:'unsupported query'},{status:400,headers:head});
    const day = url.pathname.endsWith('/Today') ? dayTW(Date.now()) : '';
    const key = new Request(url.origin + url.pathname + '?v=4&day=' + day);
    const old = MEM.get(key.url);
    let result = old, state = 'MEM';
    if (!old || old.exp <= Date.now()) {
      if (!pending.has(key.url)) {
        pending.set(key.url,railData(key,url.pathname,ttl,env,ctx)
          .then(data => {
            if (data.error && data.error!==429 && old?.body && !old.error && Date.now()-old.exp<120000)
              data.body = old.body;
            if (MEM.size >= 100 && !old) MEM.delete(MEM.keys().next().value);
            MEM.set(key.url,data);
            return data;
          })
          .finally(() => pending.delete(key.url)));
      }
      result = await pending.get(key.url);
      state = result.state;
    }
    const source = sourceNames.get(url.pathname);
    if (source && (state!=='MEM' || !recent.has(source))) observe(source,result,env,ctx);
    const {body,error} = result;
    if (error && !body) {
      return Response.json({error:'upstream',status:error,reason:result.reason}, {status:error===429?429:503, headers:{
        ...head,'Cache-Control':'no-store','Retry-After':String(left(result.exp))
      }});
    }
    if (error) state = 'STALE';
    const out = new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8' } });
    for (const [k, v] of Object.entries(head)) out.headers.set(k, v);
    const remaining = Math.max(0, Math.floor((result.exp - Date.now())/1000));
    out.headers.set('Cache-Control', error ? 'no-store' : 'private, max-age=' + Math.min(remaining, 60));
    out.headers.set('X-Cache', state);
    return out;
}
