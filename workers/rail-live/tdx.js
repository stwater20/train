// A single SQLite Durable Object coordinates every TDX data request, including
// optional bus layers. It has no public URL. Only the Worker passes validated
// paths, never a visitor's headers, search string, URL or coordinates.
const TDX = 'https://tdx.transportdata.tw';
const MINUTE = 60000, DAY = 86400000, TW = 8 * 3600000;
const POINT = 150000000, CALL = POINT / 1500, CHUNK = 512*1024;
export const dayTW = at => new Date(at+TW).toISOString().slice(0,10);
const midnight = at => Math.floor((at+TW)/DAY)*DAY - TW;
const cost = row => row.calls * CALL + row.bytes;
const empty = () => ({calls:0, bytes:0});
const points = row => cost(row)/POINT;
const setting = (s,fallback) => s != null && s !== '' && Number.isFinite(+s) && +s>=0 ? +s : fallback;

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
const typical = {traDay:4500000,thsrDay:325000,delay:50000,arrivals:160000,bus:500000};

function budget(env, usage, now) {
  const day=dayTW(now), monthKey=day.slice(0,7);
  const month=usage.months[monthKey] || empty();
  const today=usage.days[day] || {...empty(),bySource:{}};
  // Count Taiwan calendar days including today, regardless of host timezone.
  const date=new Date(now+TW);
  const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0));
  const remaining=last.getUTCDate()-date.getUTCDate()+1;
  const normal=setting(env.TDX_MONTHLY_POINTS,2.4);
  const total=monthKey===env.TDX_PARTIAL_MONTH ?
    Math.min(normal,setting(env.TDX_PARTIAL_POINTS,normal)) : normal;
  const daily=Math.max(0,(total-points(month)+points(today))/remaining);
  const available=Math.min(total-points(month),daily-points(today));
  const mode=available*POINT<CALL?'paused':
    points(month)>=total*.8 || points(today)>=daily*.8 ? 'saving':'normal';
  return {day,since:usage.since,mode,cooldownUntil:usage.until>now?usage.until:0,
    month:{...month,budget:total,points:points(month)},
    today:{...today,budget:daily,points:points(today)}};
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
  if(result.status) {
    headers['Retry-After']=String(Math.max(1,Math.ceil((result.exp-Date.now())/1000)));
    return Response.json({status:result.status,reason:result.reason},{status:result.status===429?429:503,headers});
  }
  return new Response(result.body,{headers});
}

export class TdxGate {
  constructor(ctx,env) {
    this.kv=ctx.storage.kv;
    this.env=env;
    this.pending=new Map();
    this.reserving=new Set();
  }
  usage() {
    return this.kv.get('usage') || {since:Date.now(),days:{},months:{},window:[],until:0};
  }
  async fetch(req) {
    const url=new URL(req.url), path=url.pathname;
    if(path==='/usage')return Response.json(budget(this.env,this.usage(),Date.now()));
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
    if(!this.pending.has(key)){
      this.pending.set(key,this.refresh(path,id,ttl).finally(()=>this.pending.delete(key)));
    }
    return response(await this.pending.get(key));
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
  check(path,id,now,reserve) {
    const usage=this.usage();
    if(usage.until>now)return failure(429,'upstream',usage.until);
    const {mode,today,month,day}=budget(this.env,usage,now);
    const primary=id==='delay';
    const estimate=this.kv.get('size:'+path) ?? typical[id] ?? 20000;
    const limit=primary||isDay(id)?1:.8;
    const remaining=Math.min(month.budget*limit-points(month),today.budget*limit-points(today));
    const tomorrow=midnight(now)+DAY;
    // Pending responses may be much smaller than their reservations. Don't
    // lock other feeds out for the day before the bytes are reconciled.
    if(mode==='paused' || remaining*POINT<CALL+estimate)
      return failure(429,'budget',this.reserving.size?now+MINUTE:tomorrow);
    if(!isDay(id)){
      let reserved=0;
      for(const key of ['traDay','thsrDay']){
        const name=sources[key][0];
        const meta=this.kv.get('meta:'+name);
        if(this.reserving.has(name)||(!meta?.status&&meta?.exp===tomorrow))continue;
        const amount=CALL+(this.kv.get('size:'+name)??typical[key]);
        if(reserved+amount<=today.budget*POINT-3*CALL)reserved+=amount;
      }
      // Keep capacity for later visitors. Unused allowance rolls forward
      // each hour, with a starting burst for short commuter sessions.
      const hour=Math.floor((now-midnight(now))/3600000);
      const timetable=['traDay','thsrDay'].reduce((n,k)=>n+cost(today.bySource[k]||empty()),0);
      const pool=Math.max(0,today.budget*POINT-reserved-timetable);
      const unlocked=Math.min(pool,Math.max(3*CALL,pool*(.2+.8*(hour+1)/24)));
      if(cost(today)-timetable+CALL+estimate>unlocked)
        return failure(429,'budget',this.reserving.size?now+MINUTE:midnight(now)+(hour+1)*3600000);
    }
    usage.window=usage.window.filter(t=>t>now-MINUTE);
    if(usage.window.length>=(primary?5:4))return failure(429,'rate',usage.window[0]+MINUTE+1000);
    if(!reserve)return null;
    for(const d of Object.keys(usage.days))if(d<dayTW(now-31*DAY))delete usage.days[d];
    for(const m of Object.keys(usage.months))if(m<dayTW(now-DAY).slice(0,7))delete usage.months[m];
    usage.window.push(now);
    record(usage,now,id,1,estimate);
    this.kv.put('usage',usage);
    this.reserving.add(path);
    return {estimate,day};
  }
  async refresh(path,id,ttl) {
    const blocked=this.check(path,id,Date.now(),false);
    if(blocked)return blocked;
    let ticket, start, bytes, result;
    try {
      const auth=await this.token();
      start=Date.now();
      ticket=this.check(path,id,start,true);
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
      let exp=Date.now()+ttl*1000;
      if(isDay(id)){
        const sample=new TextDecoder().decode(body.slice(0,32768));
        const date=sample.match(/"TrainDate"\s*:\s*"(\d{4}-\d\d-\d\d)"/)?.[1];
        // An old service day or empty midnight publication must not stick all day.
        exp=Math.min(midnight(start)+DAY,date===ticket.day&&/"StopTimes"\s*:\s*\[\s*\{/.test(sample)?
          Infinity:Date.now()+10*MINUTE);
      }
      result={body,exp};
    } catch(e) {
      if(ticket && bytes==null)bytes=0;
      const now=Date.now(), limited=e.status===429;
      if(e.status===401)this.kv.delete('token');
      result=failure(limited?429:502,'upstream',limited?retryAt(e.headers?.get('Retry-After'),now):now+MINUTE);
    }
    this.reserving.delete(path);
    const usage=this.usage();
    if(ticket && bytes!=null)record(usage,start,id,0,bytes-ticket.estimate);
    if(result.status===429)usage.until=Math.max(usage.until,result.exp);
    this.kv.put('usage',usage);
    if(result.status)this.kv.put('meta:'+path,result);
    else {
      this.kv.put('size:'+path,bytes);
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
