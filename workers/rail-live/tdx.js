// A single SQLite Durable Object coordinates every TDX data request, including
// optional bus layers. It has no public URL. Only the Worker passes validated
// paths, never a visitor's headers, search string, URL or coordinates.
import { Freeway } from './freeway.js';
import { recordDelays, delayHistory } from './delay-history.js';
import { overnightExpiry, overnightKey, overnightTimetable } from './overnight.js';
const TDX = 'https://tdx.transportdata.tw';
const MINUTE = 60000, DAY = 86400000, TW = 8 * 3600000;
const POINT = 150000000, CALL = POINT / 1500, CHUNK = 512*1024;
export const dayTW = at => new Date(at+TW).toISOString().slice(0,10);
const midnight = at => Math.floor((at+TW)/DAY)*DAY - TW;
const cost = row => row.calls * CALL + row.bytes;
const empty = () => ({calls:0, bytes:0});
const points = row => cost(row)/POINT;

export const sources = {
  delay:['/v3/Rail/TRA/TrainLiveBoard',10],
  arrivals:['/v2/Rail/Metro/LiveBoard/TRTC',10],
  tra:['/v3/Rail/TRA/Alert',20],
  thsr:['/v2/Rail/THSR/AlertInfo',20],
  trtc:['/v2/Rail/Metro/Alert/TRTC',20],
  traDay:['/v3/Rail/TRA/DailyTrainTimetable/Today',30],
  thsrDay:['/v2/Rail/THSR/DailyTimetable/Today',30],
};
export const sourceNames = new Map(Object.entries(sources).map(([id,[path]])=>[path,id]));
const sourceOf = path => sourceNames.get(path) ||
  (path.startsWith('/v2/Bus/')?'bus':path.includes('/ODFare/')?'fare':'other');
const isDay = id => id==='traDay'||id==='thsrDay';

// A site-specific estimate. The optional target is not an account balance or
// hard cap. Use at least one day as the denominator to tame midnight spikes.
function forecast(usage, now, env) {
  const day=dayTW(now), key=day.slice(0,7);
  const start=Date.parse(key+'-01T00:00:00+08:00');
  const end=Date.UTC(+day.slice(0,4),+day.slice(5,7),1)-TW;
  const elapsed=now-Math.max(usage.since,start);
  const spent=points(usage.months[key]||empty());
  const rate=spent/Math.max(1,elapsed/DAY);
  const projected=spent?spent+rate*((end-now)/DAY):null;
  const setting=Number(env.TDX_MONTHLY_BUDGET);
  const budget=Number.isFinite(setting)&&setting>0?setting:null;
  const remaining=budget?Math.max(0,budget-spent):null;
  const depletionDay=remaining>0&&projected>budget?dayTW(now+DAY*(remaining/rate)):null;
  const low=budget!==null&&(spent>=budget*0.8||(elapsed>=DAY&&projected>budget));
  const pressureUntil=usage.pressureUntil>now?usage.pressureUntil:0;
  return {projected,budget,remaining,depletionDay,partial:usage.since>start,
    asOf:now,perDay:rate,saving:low||!!pressureUntil,pressureUntil};
}

function summary(usage, now, env) {
  const day=dayTW(now);
  const month=usage.months[day.slice(0,7)] || empty();
  const today=usage.days[day] || {...empty(),bySource:{}};
  const limited=usage.until>now;
  return {day,since:usage.since,mode:limited?'limited':'normal',cooldownUntil:limited?usage.until:0,
    forecast:forecast(usage,now,env),month:{...month,points:points(month)},
    today:{...today,points:points(today)}};
}

// Keep the 60-second TRA feed, daily timetables and the last rolling-minute
// slot for TRA. Slow optional TDX feeds without treating them as outages.
function cacheSeconds(id,ttl,saving) {
  if(!saving||id==='delay'||isDay(id)||ttl>=86400)return ttl;
  if(id==='arrivals'||id==='bus')return 120;
  if(['tra','thsr','trtc'].includes(id))return 1800;
  return Math.min(86400,ttl*2);
}

export function scheduleDate(sample) {
  if(!/"StopTimes"\s*:\s*\[\s*\{/.test(sample))return null;
  return sample.match(/"TrainDate"\s*:\s*"(\d{4}-\d\d-\d\d)"/)?.[1]||null;
}

// Bound the work on multi-MB timetables. The client validates each train
// after decoding. Here, reject empty or wrong-shaped midnight publications
// before either daily cache keeps them for the whole day.
export function scheduleReady(id,day,head,tail) {
  const shape=id==='traDay'
    ? /^\s*\{/.test(head)&&/\}\s*$/.test(tail)&&/"TrainTimetables"\s*:\s*\[/.test(head)&&/"TrainInfo"\s*:/.test(head)
    : /^\s*\[/.test(head)&&/\]\s*$/.test(tail)&&/"DailyTrainInfo"\s*:/.test(head);
  const stations=/"StationID"\s*:\s*"?\d/g;
  return shape&&scheduleDate(head)===day&&/"TrainNo"\s*:\s*"?\d/.test(head)&&
    stations.test(head)&&stations.test(head)&&/"(?:Arrival|Departure)Time"\s*:\s*"\d\d:\d\d/.test(head);
}

function record(usage, now, id, calls, bytes) {
  const day=dayTW(now);
  const month=usage.months[day.slice(0,7)] ||= empty();
  const today=usage.days[day] ||= {...empty(),bySource:{}};
  for (const row of [month,today,today.bySource[id] ||= empty()]) {
    row.calls+=calls;
    row.bytes+=bytes;
  }
}

function retryAt(value, now) {
  const seconds=Number(value);
  const at=Number.isFinite(seconds)?now+seconds*1000:Date.parse(value);
  return Math.max(now+120000,at||0);
}

const failure=(status,reason,exp)=>({status,reason,exp});
function response(result) {
  const headers={'X-Until':String(result.exp),'Content-Type':'application/json'};
  if(result.saveDay)headers['X-Save-Daily']=result.saveDay;
  if(result.status) {
    headers['Retry-After']=String(Math.max(1,Math.ceil((result.exp-Date.now())/1000)));
    return Response.json({status:result.status,reason:result.reason},{status:result.status===429?429:503,headers});
  }
  return new Response(result.body,{headers});
}

export class TdxGate {
  constructor(ctx,env) {
    this.ctx=ctx;
    this.kv=ctx.storage.kv;
    this.env=env;
    this.pending=new Map();
  }
  usage() {
    return this.kv.get('usage') || {since:Date.now(),days:{},months:{},window:[],until:0};
  }
  async fetch(req) {
    const url=new URL(req.url), path=url.pathname;
    // 名為 freeway 的另一個物件只處理國道路況，不使用 TDX 額度
    if(path==='/freeway'){
      this.freeway||=new Freeway(this.kv);
      return this.freeway.get().then(data=>Response.json(data),
        error=>Response.json({error:'upstream',retry:error.retry||30},{status:503}));
    }
    if(path==='/usage')return Response.json(summary(this.usage(),Date.now(),this.env));
    if(path==='/history/delay')return Response.json(delayHistory(this.kv,Date.now()));
    const ttl=Number(url.searchParams.get('ttl'));
    if(!/^\/v[23]\/(Rail|Bus)\//.test(path)||!(ttl>0&&ttl<=86400))return new Response(null,{status:404});
    const now=Date.now(), id=sourceOf(path);
    const cached=this.kv.get('meta:'+path);
    if(cached?.exp>now) {
      if(cached.status)return response(cached);
      const chunks=[];
      for(let i=0;i<cached.parts;i++){
        const chunk=this.kv.get('body:'+i+':'+path);
        if(!chunk)break;
        chunks.push(chunk);
      }
      if(chunks.length===cached.parts)return response({...cached,body:new Blob(chunks)});
    }
    const key=isDay(id)?path+dayTW(now):path;
    const first=!this.pending.has(key);
    if(first){
      this.pending.set(key,this.refresh(path,id,ttl).finally(()=>this.pending.delete(key)));
    }
    const result=await this.pending.get(key);
    // Only the leading edge writes the additional daily backup.
    return response(first?result:{...result,saveDay:undefined});
  }

  async token() {
    const old=this.kv.get('token');
    if(old?.exp>Date.now())return old.value;
    if(!this.authorizing)this.authorizing=this.authorize().finally(()=>{this.authorizing=null;});
    return this.authorizing;
  }
  async authorize() {
    const {TDX_CLIENT_ID,TDX_CLIENT_SECRET}=this.env;
    if(!TDX_CLIENT_ID||!TDX_CLIENT_SECRET)throw new Error('credentials');
    const r=await fetch(TDX+'/auth/realms/TDXConnect/protocol/openid-connect/token',{
      method:'POST',signal:AbortSignal.timeout(5000),redirect:'manual',
      headers:{'content-type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({grant_type:'client_credentials',client_id:TDX_CLIENT_ID,client_secret:TDX_CLIENT_SECRET})
    });
    if(!r.ok)throw r;
    const data=await r.json();
    if(!data.access_token)throw new Error('missing token');
    const exp=Date.now()+Math.max(1,(data.expires_in||86400)-600)*1000;
    this.kv.put('token',{value:data.access_token,exp});
    return data.access_token;
  }
  // SQLite KV operations are synchronous: check and reserve before yielding
  // to network I/O. A restart cannot erase a request already sent upstream.
  // Five requests per rolling minute, the last one kept for TRA delays.
  check(id,now,reserve) {
    const usage=this.usage();
    if(usage.until>now)return failure(429,'upstream',usage.until);
    usage.window=usage.window.filter(t=>t>now-MINUTE);
    if(usage.window.length>=(id==='delay'?5:4))return failure(429,'rate',usage.window[0]+MINUTE+1000);
    if(!reserve)return null;
    for(const d of Object.keys(usage.days))if(d<dayTW(now-31*DAY))delete usage.days[d];
    for(const m of Object.keys(usage.months))if(m<dayTW(now-DAY).slice(0,7))delete usage.months[m];
    usage.window.push(now);
    record(usage,now,id,1,0);
    this.kv.put('usage',usage);
    return {day:dayTW(now),saving:forecast(usage,now,this.env).saving};
  }
  async refresh(path,id,ttl) {
    const blocked=this.check(id,Date.now(),false);
    if(blocked)return blocked;
    let ticket, start, bytes, result;
    try {
      const auth=await this.token();
      start=Date.now();
      ticket=this.check(id,start,true);
      if(ticket.status)return ticket;
      const r=await fetch(TDX+'/api/basic'+path+'?$format=JSON',{
        cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(10500),
        headers:{authorization:'Bearer '+auth,'Accept-Encoding':'gzip'}});
      const wire=Number(r.headers.get('Content-Length'));
      if(wire>0)bytes=wire;
      if(!r.ok){
        bytes??=await r.arrayBuffer().then(data=>data.byteLength,()=>0);
        throw r;
      }
      const body=await r.arrayBuffer();
      bytes??=body.byteLength;
      let exp=Date.now()+cacheSeconds(id,ttl,ticket.saving)*1000, saveDay;
      if(isDay(id)){
        const decoder=new TextDecoder();
        if(scheduleReady(id,ticket.day,decoder.decode(body.slice(0,32768)),decoder.decode(body.slice(-512))))saveDay=ticket.day;
        // An old service day or empty midnight publication must not stick all day.
        exp=Math.min(midnight(start)+DAY,saveDay?Infinity:Date.now()+10*MINUTE);
      }else if(id==='delay'){
        try{ recordDelays(this.kv,body,Date.now()); }
        catch{} // A broken history sample must never interrupt the live feed.
      }
      result={body,exp,saveDay};
    } catch(e) {
      const now=Date.now(), limited=e.status===429;
      if(e.status===401)this.kv.delete('token');
      result=failure(limited?429:502,'upstream',limited?retryAt(e.headers?.get('Retry-After'),now):now+MINUTE);
    }
    const usage=this.usage();
    if(ticket && bytes)record(usage,start,id,0,bytes);
    if(result.status===429){
      usage.until=Math.max(usage.until,result.exp);
      usage.pressureUntil=usage.until+30*MINUTE;
    }
    this.kv.put('usage',usage);
    // A slow response crossing midnight cannot replace the next day's cache.
    if(isDay(id)&&ticket?.day&&ticket.day!==dayTW(Date.now()))return failure(502,'upstream',Date.now()+1000);
    if(result.status)this.kv.put('meta:'+path,result);
    else {
      // Decode only once per validated service day in the shared object.
      // This separate, optional copy must never delay or fail today's feed.
      if(result.saveDay&&this.env.RAIL_STATUS&&result.body.byteLength<=8*1024*1024){
        const sys=id==='traDay'?'tra':'thsr', date=result.saveDay;
        const save=Promise.resolve().then(()=>{
          const raw=JSON.parse(new TextDecoder().decode(result.body));
          const compact=overnightTimetable(sys,date,raw);
          return this.env.RAIL_STATUS.put(overnightKey(sys,date),JSON.stringify(compact),
            {expiration:overnightExpiry(date)/1000});
        }).catch(()=>{});
        this.ctx.waitUntil?.(save);
      }
      // A full TRA timetable exceeds the single-row limit on some runtimes.
      // Split bytes, not text. SQLite commits these synchronous writes together.
      const parts=Math.ceil(result.body.byteLength/CHUNK);
      if(parts<=32){
        for(let i=0;i<parts;i++)
          this.kv.put('body:'+i+':'+path,result.body.slice(i*CHUNK,(i+1)*CHUNK));
        this.kv.put('meta:'+path,{exp:result.exp,parts});
      }
    }
    return result;
  }
}
