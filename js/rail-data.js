/* 即時地圖和誤點榜共用每日班表快取與車次回報。不需要載入地圖。 */
'use strict';
window.railData = (() => {
const API = 'https://rail-api.sectools.tw';
const TYPE = {   // 臺鐵車種簡碼 → 顏色、簡稱
  '1': ['#d33b3b', '太魯閣'], '2': ['#d33b3b', '普悠瑪'], '3': ['#e0603a', '自強'], '11': ['#e0603a', '自強'],
  '4': ['#f0a030', '莒光'], '5': ['#c9a76b', '復興'], '6': ['#4f8fe6', '區間'], '10': ['#3fb6c9', '區間快'], '7': ['#9a86d8', '普快'],
};
const tTra = t => TYPE[t.code] || ['#8fa1b3', t.typeName];

const hm = s => { s = ((s % 86400) + 86400) % 86400; return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0'); };
const toSec = t => { const [h, m] = t.split(':'); return h * 3600 + m * 60; };
function stopsOf(list,previous) {   // 先依站序展開跨午夜時刻，再換算成相對於今天零時的秒數
  let prev = 0;
  const offset = previous ? 86400 : 0;
  return list.map(s => {
    let a = toSec(s.ArrivalTime || s.DepartureTime), d = toSec(s.DepartureTime || s.ArrivalTime);
    while (a < prev - 3600) a += 86400;
    while (d < a) d += 86400;
    prev = d;
    return { id: s.StationID, name: s.StationName.Zh_tw, arr: a-offset, dep: d-offset };
  });
}

// 各來源按 Retry-After 冷卻。只在瀏覽器記錄屆期時間與原因，切頁或重整不會立即重送。
const waits = new Map();
const waitKey = p => 'rail-wait-' + p;
function retryAt(r) {
  const hint = r.headers.get('Retry-After')?.trim();
  if (!hint) return 0;
  const at = /^\d+$/.test(hint) ? Date.now() + Number(hint) * 1000 : Date.parse(hint);
  return Number.isFinite(at) && at > Date.now() ? at : 0;
}
async function api(p, signal) {
  // 票價路徑含起訖站，只在分頁記憶體內冷卻。
  const persist = !p.includes('/ODFare/');
  let wait = waits.get(p);
  if (persist) try {
    const saved = JSON.parse(localStorage.getItem(waitKey(p)));
    // 已取消站內額度，舊版留下的等待時間不再適用。
    if (saved?.reason !== 'budget' && saved?.retryAt > (wait?.retryAt || 0)) wait = saved;
  } catch {}
  if (wait?.retryAt > Date.now()) {
    const err = new Error('retry later');
    err.retryAt = wait.retryAt; err.limit = wait.limit; err.reason = wait.reason;
    throw err;
  }
  if (wait) {
    waits.delete(p);
    if (persist) try { localStorage.removeItem(waitKey(p)); } catch {}
  }
  let r;
  try { r = await fetch(API + p, { signal:signal || AbortSignal.timeout(12500) }); } catch (e) { const err = new Error('offline'); err.offline = !navigator.onLine; throw err; }
  if (r.ok) return r.json();
  const err = new Error(p + ' ' + r.status); err.status = r.status;
  try { const b = await r.json(); err.reason = b.reason; if (b.status === 429) err.limit = true; } catch (e) {}
  if (r.status === 429) err.limit = true;
  err.retryAt = retryAt(r);
  if (err.retryAt) {
    const next = {retryAt:err.retryAt, limit:!!err.limit, reason:err.reason};
    waits.set(p, next);
    if (persist) try { localStorage.setItem(waitKey(p), JSON.stringify(next)); } catch {}
  }
  throw err;
}
const serviceDate = (at=Date.now()) => new Date(at + 28800000).toISOString().slice(0,10);
const beforeDawn = (at=Date.now()) => (at + 28800000) % 86400000 < 4 * 3600000;
const previousDate = () => serviceDate(Date.now() - 86400000);

// All runs share one anonymized history file, with today's partial day omitted.
// A missing endpoint during a rolling deployment should never block the map.
let delaySummary;
function delayHistory() {
  const today=serviceDate();
  if(delaySummary?.date===today&&delaySummary.until>Date.now())return delaySummary.request;
  const entry=delaySummary={date:today,until:Infinity};
  entry.request=api('/history/delay').then(data=>{
    const end=Date.parse(today+'T00:00:00+08:00');
    const prior=n=>new Date(end-n*86400000+28800000).toISOString().slice(0,10);
    if(!data?.runs||data.to!==prior(1)||data.from!==prior(30)||serviceDate()!==today)
      throw Error('invalid history date');
    const runs={};
    for(const [no,item] of Object.entries(data.runs)) {
      if(!/^\d{1,6}$/.test(no)||!Number.isInteger(item?.days)||item.days<1||item.days>30||
        !Number.isInteger(item.onTime)||item.onTime<0||item.onTime>item.days||
        !Number.isFinite(item.avg)||item.avg<0||item.avg>9999)continue;
      runs[no]={days:item.days,onTime:item.onTime,avg:item.avg};
    }
    return {from:data.from,to:data.to,runs};
  }).catch(()=>{entry.until=Date.now()+60000;return null;});
  return entry.request;
}
function unpack(sys, records, stationName, previous=false) {
  return records.map(([no,code,detail,dir,from,head,list]) => ({
    sys, no, code, detail, typeName:detail.replace(/\(.*\)/,''), dir, from, head, previous,
    stops:stopsOf(list.map(([id,arr,dep]) => ({ StationID:id, StationName:{Zh_tw:stationName(id)},
      ArrivalTime:arr, DepartureTime:dep })),previous),
  }));
}
const time = value => typeof value==='string' && /^\d\d:[0-5]\d(?:$|:)/.test(value);
// Only accept the previous Taiwan service date. A successful empty timetable
// (usually THSR) differs from a missing backup. No station ID goes upstream.
const pendingNight = new Map();
async function overnightRows(sys) {
  if (!beforeDawn()) return null;
  const date = previousDate(), key = 'live-overnight-' + sys;
  const valid = data => data?.date === date && Array.isArray(data.rows) && data.rows.every(row =>
    Array.isArray(row) && /^\d{1,6}$/.test(row[0]) && typeof row[2]==='string' &&
    Array.isArray(row[6]) && row[6].length >= 2 && row[6].every(stop => Array.isArray(stop) &&
      /^\d+$/.test(stop[0]) && time(stop[1]||stop[2]) && time(stop[2]||stop[1])));
  const remember = data => {
    try { localStorage.setItem(key,JSON.stringify(data)); } catch {}
    return data.rows;
  };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (valid(saved)) return saved.rows;
    // Read before dailyRows can replace the last service day at midnight.
    const prior = JSON.parse(localStorage.getItem('live-day-' + sys));
    if (prior?.rows?.length && valid(prior)) {
      const rows = prior.rows.filter(row=>{
        const stops = row[6], last = stops.at(-1);
        const end = toSec(last[2] || last[1]);
        return end >= (sys==='tra' ? 20 : 24)*3600 || end < toSec(stops[0][2] || stops[0][1]);
      });
      return remember({date,rows});
    }
  } catch {}
  const request = sys + date;
  if (!pendingNight.has(request)) {
    pendingNight.set(request,api('/overnight/'+sys,AbortSignal.timeout(5500)).then(data=>{
      if (!valid(data) || previousDate() !== date) throw Error('invalid overnight timetable');
      return remember(data);
    }).finally(()=>pendingNight.delete(request)));
  }
  return pendingNight.get(request);
}
let snapshot;
function timetableSnapshot() {
  // 日期不同的快照只供明確標上日期的電影範例回放。
  if (!snapshot) snapshot = fetch('/live/timetable.json', {signal:AbortSignal.timeout(6000)})
    .then(r => r.json()).catch(e => { snapshot = null; throw e; });
  return snapshot;
}
async function dailyRows(sys, beforeFetch) {
  const rail = sys === 'tra';
  try {
    const day = JSON.parse(localStorage.getItem('live-day-' + sys));
    if (day?.date === serviceDate() && Array.isArray(day.rows) && day.rows.length) {
      return day.rows;
    }
  } catch {}
  if (document.documentElement.dataset.timetable === serviceDate()) try {
    const file = await timetableSnapshot();
    if (file.date === serviceDate() && file[sys]?.length) return file[sys];
  } catch {}
  if (beforeFetch) await beforeFetch();
  const data = await api(rail ? '/v3/Rail/TRA/DailyTrainTimetable/Today' : '/v2/Rail/THSR/DailyTimetable/Today');
  const date = serviceDate(), list = rail ? data?.TrainTimetables : data;
  if (!Array.isArray(list) || (rail && data.TrainDate!==date)) throw new Error('expired timetable');
  const valid = list.filter(t=>{
    const info = rail ? t?.TrainInfo : t?.DailyTrainInfo;
    return info?.TrainNo && !(+t.SuspendedFlag>0 || +info.SuspendedFlag>0) &&
      (t.TrainDate===date || (rail && t.TrainDate==null)) && Array.isArray(t.StopTimes) &&
      t.StopTimes.length>=2 && t.StopTimes.every(s=>s?.StationID &&
        time(s.ArrivalTime || s.DepartureTime) && time(s.DepartureTime || s.ArrivalTime));
  });
  const rows = valid.map(t => {
    const info = rail ? t.TrainInfo : t.DailyTrainInfo;
    return [info.TrainNo, String(info.TrainTypeCode || ''), info.TrainTypeName?.Zh_tw || '', info.Direction,
      info.StartingStationName?.Zh_tw || '', info.EndingStationName?.Zh_tw || '',
      t.StopTimes.filter(s=>!(+s.SuspendedFlag>0)).map(s => [s.StationID, s.ArrivalTime, s.DepartureTime])];
  }).filter(row=>row[6].length>=2);
  if (!rows.length) throw new Error('empty timetable');
  try { localStorage.setItem('live-day-' + sys, JSON.stringify({ date, rows, saved:Date.now() })); } catch {}
  return rows;
}

const escapeText = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localTime = ms => hm(ms / 1000 + 28800);
const fresh = (stamp,now=Date.now()) => stamp > 0 && stamp <= now + 120000 && now - stamp < 300000;
const timestamp = value => value && Date.parse(/[Zz]|[+-]\d\d:?\d\d$/.test(value) ? value : value+'+08:00');
async function readReports() {
  const d = await api('/v3/Rail/TRA/TrainLiveBoard');
  if (!Array.isArray(d?.TrainLiveBoards)) throw new Error('invalid board');
  const stamp=timestamp(d.UpdateTime), rows=new Map(), now=Date.now();
  if (!fresh(stamp,now)) return {stamp,rows,stale:true};
  for (const x of d.TrainLiveBoards) {
    const no=String(x?.TrainNo), raw=x?.DelayTime;
    if (!/^\d{1,6}$/.test(no) || !/^\d{1,4}$/.test(String(raw))) continue;
    const time=x.UpdateTime ? timestamp(x.UpdateTime) : stamp;
    if (!fresh(time,now) || time < rows.get(no)?.time) continue;
    rows.set(no,{no, time, delay:Number(raw), at:String(x.StationID??''), atName:String(x.StationName?.Zh_tw||''),
      status:/^[012]$/.test(String(x.TrainStationStatus)) ? Number(x.TrainStationStatus) : null,
      code:String(x.TrainTypeCode??''),typeName:x.TrainTypeName?.Zh_tw||'臺鐵'});
  }
  return {stamp,rows,stale:!rows.size && d.TrainLiveBoards.length>0};
}
function reportPlace(r) {
  if (!r.atName) return '站名待更新';
  return r.atName + (['進站中','停靠中','已離站'][r.status] || '回報');
}
// 同分鐘並列。過期、缺少誤點分鐘的車次不納入統計，也不當成準點。
function rank(rows) {
  const now=Date.now();
  const all=[...rows.values()].filter(r=>fresh(r.time,now)).sort((a,b)=>b.delay-a.delay || a.no-b.no);
  let n=0;
  return all.map((r,i)=>{
    if (!i || r.delay!==all[i-1].delay) n=i+1;
    return {...r,rank:r.delay>0?n:null};
  });
}
// 收藏的是車次號碼，僅存於本站瀏覽器，不隨分享連結送出。
const listKey='rail-tra-saved';
let saved=[];
function savedTrains(){
  try {
    const value=JSON.parse(localStorage.getItem(listKey)||'[]');
    if(Array.isArray(value)) saved=value.filter(n=>typeof n==='string' && /^\d{1,6}$/.test(n));
  } catch {}
  return saved;
}
function saveTrain(no){
  const selection=new Set(savedTrains());
  if(selection.has(no)) selection.delete(no);
  else selection.add(no);
  const list=[...selection];
  try { localStorage.setItem(listKey,JSON.stringify(list)); }
  catch { return false; }
  saved=list;
  return true;
}
return {API,api,serviceDate,beforeDawn,previousDate,overnightRows,dailyRows,timetableSnapshot,unpack,hm,toSec,tTra,readReports,delayHistory,rank,reportPlace,saveTrain,savedTrains,escapeText,localTime,fresh,listKey,timestamp};
})();
