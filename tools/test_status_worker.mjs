import assert from 'node:assert/strict';
import worker from '../workers/rail-live/worker.js';
const origin='https://rail-api.sectools.tw', website='https://train.sectools.tw';
const cache=new Map(), store=new Map(), tasks=[];
globalThis.caches={default:{
  async match(r){return cache.get(r.url)?.clone()},
  async put(q,r){cache.set(q.url,r)}
}};
import {withGate} from './tdx_mock.mjs';
let clock=Date.now();
Date.now=()=>clock;
const env=withGate({TDX_CLIENT_ID:'test',TDX_CLIENT_SECRET:'test',RAIL_STATUS:{
  async get(k){return JSON.parse(store.get(k)||'null')},
  async put(k,v){store.set(k,v)}
}});
const ctx={waitUntil(p){tasks.push(p)}};
const call=async path=>{
  const r=await worker.fetch(new Request(origin+path,{headers:{Origin:website}}),env,ctx);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'),website);
  await Promise.all(tasks.splice(0));
  return r;
};
const read=async p=>(await call(p)).json();
let upstream=0, websites=0;
const now=new Date().toISOString();
globalThis.fetch=async url=>{
  if (url.startsWith(website+'/')) { websites++;return new Response('<h1 id="map">"st"'); }
  upstream++;
  if(url.endsWith('token')) return Response.json({access_token:'hidden'});
  if(url.includes('TrainLiveBoard'))return Response.json({UpdateTime:now,TrainLiveBoards:[
    {TrainNo:'176',DelayTime:11,StationName:{Zh_tw:'臺北'},Internal:'secret'},
    {TrainNo:'177',DelayTime:2},{TrainNo:'178',DelayTime:null},{TrainNo:'179',DelayTime:3}]});
  if(url.includes('DailyTrainTimetable'))return Response.json({TrainDate:'2020-01-01',TrainTimetables:[{StopTimes:[{}]}]});
  if(url.includes('THSR/Daily')) return new Response('',{status:429});
  if(url.includes('THSR')) return Response.json([{Title:'全線營運正常(Normal)'}]);
  if(url.includes('Metro/Alert')) return Response.json({Alerts:[{Title:'正常營運'}]});
  if(url.includes('Metro/LiveBoard'))return Response.json([{UpdateTime:now,EstimateTime:20,LineName:{Zh_tw:'板南線'}}]);
  if(url.includes('TRA/Alert'))return Response.json({Alerts:[{Title:'通車',EndTime:'2020-01-01T01:00:00+08:00'},{Title:'行車不正常'}]});
  throw new Error('unexpected fetch');
};
await worker.scheduled({},env);
assert.equal(websites,3);
assert.equal(upstream,0);
assert.equal((await read('/status')).rows.site.now.state,'ok');
assert.equal((await call('/status/constructor')).status,404);
assert.equal((await call('/status/unknown')).status,404);
assert.equal(upstream,0,'status must not poll TDX');
assert.equal((await call('/v3/Rail/TRA/TrainLiveBoard?$top=1')).status,400);
assert.equal((await read('/status')).rows.delay.now,undefined);
await read('/v3/Rail/TRA/TrainLiveBoard');
const d=await read('/status/delay');
assert.deepEqual([d.late,d.major,d.total,d.top[0].no],[2,1,3,'176']);
assert.equal(upstream,2,'same cache as map');
assert.equal((await read('/status/traDay')).state,'stale');
assert.equal((await read('/status/trtc')).normal,true);
clock+=61000;
assert.equal((await read('/status/thsr')).normal,true);
assert.deepEqual((await read('/status/tra')).notices,['行車不正常']);
assert.equal((await read('/status/arrivals')).counts['板南線'],1);
clock+=61000;
assert.equal((await read('/status/thsrDay')).state,'limit');
const n=upstream;
const result=await read('/status');
assert.equal(n,upstream);
assert.equal(Object.values(result.rows.delay.days)[0].n,1);
assert.equal(Object.values(result.rows.tra.days)[0].notice,'行車不正常');
assert.ok(!/hidden|secret|TDX_CLIENT|Internal/.test(JSON.stringify(result)));
assert.equal((await read('/health')).configured,true);
console.log('Site probes, sampled history, safe summaries, alerts, throttling and cache reuse OK');
