// Offline, fake Taiwan clock. One daily fetch feeds both the normal cache and
// the previous-day, read-only board. 31 Dec → 1 Jan exercises year rollover.
import assert from 'node:assert/strict';
import {overnightTimetable} from '../workers/rail-live/overnight.js';
import {TdxGate, sources} from '../workers/rail-live/tdx.js';
import worker from '../workers/rail-live/worker.js';

const date='2027-12-31', midnight=Date.parse('2028-01-01T00:00:00+08:00');
let now=midnight-60000;
Date.now=()=>now;
function trip(no,dep,arr,extra=[]){
  const info={TrainNo:no,TrainTypeCode:'3',TrainTypeName:{Zh_tw:'自強'},Direction:1,
    StartingStationName:{Zh_tw:'板橋'},EndingStationName:{Zh_tw:'汐止'},Note:'omit'};
  return {TrainDate:date,TrainInfo:info,DailyTrainInfo:info,StopTimes:[
    {StationID:'1020',DepartureTime:dep},...extra,{StationID:'1030',ArrivalTime:arr}
  ]};
}
const cross=trip('152','23:39','00:23',[
  {StationID:'1000',ArrivalTime:'23:59',DepartureTime:'00:05'},
  {StationID:'1010',ArrivalTime:'00:10',SuspendedFlag:1}
]);
const cancelled=trip('22','23:40','00:05');
cancelled.TrainInfo.SuspendedFlag=1;
const invalid={...trip('88','23:53','00:20'),TrainDate:'2027-12-30'};
const tra={TrainDate:date,TrainTimetables:[
  cross,trip('12','22:30','23:59'),trip('13','23:00','24:13'),trip('14','18:56','20:00'),
  trip('15','18:56','19:59'),cancelled,invalid,cross,null,trip('16','23:16','23:10'),
  trip('bad','23:50','00:08'),trip('17','13:60','20:30'),trip('18','23:99','00:38')
]};
const thsr=[trip('0108','22:30','23:36'),invalid];
const packed=overnightTimetable('tra',date,tra);
assert.deepEqual(packed.rows.map(row=>row[0]),['152','12','13','14']);
assert.deepEqual(packed.rows[0],['152','3','自強',1,'板橋','汐止',[
  ['1020','23:39','23:39'],['1000','23:59','00:05'],['1030','00:23','00:23']]]);
assert.equal(overnightTimetable('thsr',date,[...thsr,cross]).rows.length,1);
assert.throws(()=>overnightTimetable('tra','2028-01-01',tra));
assert.throws(()=>overnightTimetable('thsr',date,[invalid]));
assert.throws(()=>overnightTimetable('tra',date,{TrainDate:date,TrainTimetables:[]}));

const tasks=[],writes=[],reads=[],store=new Map(),sqlite=new Map();
const ctx={storage:{kv:{get:k=>structuredClone(sqlite.get(k)),put:(k,v)=>sqlite.set(k,structuredClone(v))}},
  waitUntil(p){tasks.push(p)}};
const env={TDX_CLIENT_ID:'mock',TDX_CLIENT_SECRET:'mock',RAIL_STATUS:{
  async get(k,type){reads.push(k);const value=store.get(k);return type==='json'?JSON.parse(value||'null'):value},
  async put(k,v,options){writes.push([k,options.expiration]);store.set(k,v)}
}};
const gate=new TdxGate(ctx,env);
const daily=sys=>gate.fetch(new Request('https://tdx.internal'+sources[sys+'Day'][0]+'?ttl=86400'));
let requests=0;
globalThis.fetch=async url=>{
  if(url.endsWith('/token'))return Response.json({access_token:'test'});
  requests++;
  return Response.json(url.includes('THSR')?thsr:tra);
};
const origin='https://train.sectools.tw';
const edge=(suffix,method='GET')=>worker.fetch(new Request('https://edge.test/overnight/'+suffix,
  {method,headers:{origin}}),env,ctx);
await Promise.all([daily('tra'),daily('tra'),daily('thsr')]);
await Promise.all(tasks.splice(0));
assert.equal(requests,2);
const exp=midnight/1000+14400;
const key='overnight-v1-tra-'+date;
assert.deepEqual(writes.sort(),[['overnight-v1-thsr-'+date,exp],[key,exp]]);
assert.equal((await edge('tra')).status,503);
assert.equal(reads.length,0,'prior to midnight no KV lookups');
now=midnight;
assert.equal((await edge('tra','POST')).status,405);
assert.equal((await edge('tra/2027-12-30')).status,404);
assert.equal((await edge('trtc')).status,404);
const [one,two]=await Promise.all([edge('tra'),edge('tra?date=2025-01-01')]);
assert.equal(one.headers.get('Access-Control-Allow-Origin'),origin);
assert.equal(one.headers.get('Cache-Control'),'private, max-age=14400');
assert.deepEqual(await one.json(),packed);
assert.deepEqual(await two.json(),packed);
assert.deepEqual(reads,[key],'all visitors share the same date and read');
assert.deepEqual(await (await edge('thsr')).json(),{date,rows:[]});
now=midnight+14400000;
assert.equal((await edge('tra')).status,503,'04:00 cutoff even if still memoized');
now=midnight+86400000;
const nextKey='overnight-v1-tra-2028-01-01';
store.set(nextKey,store.get(key));
const unavailable=await edge('tra');
assert.equal(unavailable.status,503,'reject a mismatched date even if saved under correct key');
assert.equal(unavailable.headers.get('Retry-After'),'60');
store.set(nextKey,JSON.stringify({date:'2028-01-01',rows:[]}));
assert.equal((await edge('tra')).status,503);
assert.equal(reads.length,3,'bounded retry on a miss');
now+=60000;
assert.deepEqual(await (await edge('tra')).json(),{date:'2028-01-01',rows:[]});
assert.equal(requests,2,'neither cache misses nor repeated reads call TDX');
console.log('Overnight timetable OK: late TRA, THSR, service date, shared reads, expiry and zero extra TDX calls.');
