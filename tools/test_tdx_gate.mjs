// No network. Simulate multiple edge locations, an object restart and midnight.
import assert from 'node:assert/strict';
import {withGate} from './tdx_mock.mjs';
import {dayTW,sources} from '../workers/rail-live/tdx.js';
import worker from '../workers/rail-live/worker.js';
let now=Date.parse('2026-12-22T08:00:00+08:00');
Date.now=()=>now;
const auth={TDX_CLIENT_ID:'test',TDX_CLIENT_SECRET:'test'};
const store=new Map();
// 停用的額度設定可能還留在 Cloudflare，不可再擋查詢。
const old={TDX_MONTHLY_POINTS:'0',TDX_PARTIAL_MONTH:'2026-12',TDX_PARTIAL_POINTS:'0'};
let env=withGate({...auth,...old},store);
const calls=[];
let tokens=0;
const oldDay=dayTW(now);
const padding='臺'.repeat(1500000);
const match=id=>sources[id][0];
globalThis.fetch=async (url,opts)=>{
  if(url.endsWith('/token')){tokens++;return Response.json({access_token:'test'});}
  assert.ok(url.startsWith('https://tdx.transportdata.tw/api/basic/'));
  assert.equal(opts.headers['Accept-Encoding'],'gzip');
  assert.equal(opts.redirect,'manual');
  const path=new URL(url).pathname.slice('/api/basic'.length);
  calls.push(path);
  if(path===match('traDay')){
    const StopTimes=[{StationID:'1000',DepartureTime:'09:15'},{StationID:'1020',ArrivalTime:'09:28'}];
    return Response.json({TrainDate:dayTW(now),TrainTimetables:[{TrainInfo:{TrainNo:'101'},StopTimes}],padding},
      {headers:{'Content-Length':'100000'}});
  }
  if(path===match('arrivals'))return new Response(null,{status:429,headers:{'Retry-After':'360'}});
  if(path===match('delay'))return Response.json({TrainLiveBoards:[]});
  return Response.json([]);
};
const gate=(path,ttl=60)=>env.TDX_GATE.get('rail-live').fetch('https://tdx.internal'+path+'?ttl='+ttl);
const usage=()=>gate('/usage').then(r=>r.json());
const ctx={waitUntil(){}};
globalThis.caches={default:{async match(){},async put(){}}};
const edge=(path,n=0,bindings=env)=>worker.fetch(new Request('https://edge'+n+'.example'+path),bindings,ctx);
assert.equal((await edge(match('delay')+'?$filter=1')).status,400);
assert.equal((await edge('/v3/Rail/TRA/ODFare/XYZ/to/1234')).status,404);
assert.equal((await edge(match('delay'),55,auth)).status,503);
assert.equal(calls.length,0,'missing binding fails closed');
assert.deepEqual([(await usage()).mode,(await usage()).today.points],['normal',0]);
const results=await Promise.all(Array.from({length:6},(_,n)=>edge(match('traDay')+'?utm='+n,n)));
for(const res of results)assert.ok((await res.json()).padding===padding);
assert.equal(tokens,1);
assert.equal(calls.length,1,'one shared cold miss');
env=withGate({...auth,...old},store);
assert.ok((await (await edge(match('traDay'),9)).json()).padding===padding);
assert.equal(calls.length,1,'persisted chunks');
assert.equal((await usage()).today.bytes,100000);
assert.equal((await usage()).today.bySource.traDay.calls,1);
const group=await Promise.all(['tra','thsr','trtc'].map(id=>gate(match(id))));
assert.ok(group.every(r=>r.ok));
const fourth=await gate('/v2/Bus/RealTimeByFrequency/City/Taichung');
assert.equal((await fourth.json()).reason,'rate');
assert.ok((await gate(match('delay'))).ok,'reserved TRA slot');
assert.equal(calls.length,5);
assert.equal(tokens,1);
now+=61000;
const over=await edge(match('arrivals'));
assert.equal(over.status,429);
assert.equal(over.headers.get('Retry-After'),'360');
assert.match(over.headers.get('Access-Control-Expose-Headers'),/Retry-After/);
assert.equal((await edge('/layers/bus/Taichung')).status,429);
assert.equal((await gate(match('delay'))).status,429);
assert.equal((await usage()).cooldownUntil,now+360000);
assert.equal((await usage()).mode,'limited');
assert.equal((await usage()).month.calls,6);
assert.equal(calls.length,6,'shared upstream cooldown');
now+=360001;
assert.deepEqual([(await usage()).mode,(await usage()).cooldownUntil],['normal',0]);
assert.ok((await gate(match('delay'))).ok);
now=Date.parse('2026-12-23T00:00:01+08:00');
assert.equal((await usage()).today.calls,0);
assert.equal((await usage()).month.calls,7);
assert.notEqual((await (await edge(match('traDay'),9)).json()).TrainDate,oldDay);
assert.equal(calls.length,8);
now=Date.parse('2027-01-01T00:00:01+08:00');
assert.equal((await usage()).month.calls,0);
// 整天每分鐘都有人看：誤點與看板不因用量中斷。
calls.length=0;
const plain=globalThis.fetch;
globalThis.fetch=async(url,opts)=>url.endsWith(match('arrivals')+'?$format=JSON')?Response.json([{}]):plain(url,opts);
for(let i=0;i<1440;i++){
  for(const id of ['delay','arrivals'])assert.ok((await gate(match(id))).ok,id+' at minute '+i);
  now+=60001;
}
globalThis.fetch=plain;
assert.equal(calls.length,1440);
assert.ok((await usage()).month.calls===2880);
assert.ok((await usage()).month.points>1.92,'usage is still recorded');
console.log('Global rate, shared cache and cooldown, daily/monthly rollover, protected TRA slot and uncapped day OK');
// A bodyless 429 must not keep the large timetable reservation after retry.
now=Date.parse('2026-12-22T00:00:00+08:00');
env=withGate(auth);
const success=globalThis.fetch;
globalThis.fetch=async (url,opts)=>url.includes('DailyTrain')?new Response(null,{status:429}):success(url,opts);
assert.equal((await gate(match('traDay'))).status,429);
assert.equal((await usage()).today.bytes,0);
assert.equal((await usage()).today.calls,1);
now+=121000;
globalThis.fetch=success;
assert.ok((await gate(match('traDay'))).ok);
console.log('Late publication and empty 429 OK');
