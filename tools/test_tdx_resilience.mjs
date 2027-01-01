// No network. Use a simulated Taiwan clock, two Worker edges, and the same
// synchronous storage semantics as the shared SQLite object.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {withGate} from './tdx_mock.mjs';
import {dayTW,sources} from '../workers/rail-live/tdx.js';
import worker from '../workers/rail-live/worker.js';

const DAY=86400000, minute=60000;
const start=Date.parse('2027-01-01T00:00:00+08:00');
let now=start+10*DAY;
Date.now=()=>now;
const auth={TDX_CLIENT_ID:'test',TDX_CLIENT_SECRET:'test'};
const data=new Map();
const env=withGate({...auth,TDX_MONTHLY_BUDGET:'20'},data);
const gate=(path,e=env)=>e.TDX_GATE.get('rail-live').fetch('https://tdx.internal'+path+'?ttl=60');
const readUsage=async(e=env)=>(await gate('/usage',e)).json();
const train=id=>sources[id][0];
const run=(id,e)=>gate(train(id),e);
const lifetime=response=>(Number(response.headers.get('X-Until'))-now)/1000;
const tasks=[];
globalThis.caches={default:{async match(){},async put(){}}};
const edge=async(e,path,id=0)=>{
  const result=await worker.fetch(new Request('https://edge'+id+'.test'+path),e,{waitUntil(p){tasks.push(p)}});
  await Promise.all(tasks.splice(0));
  return result;
};
let sample=()=>[],calls=0;
globalThis.fetch=async url=>{
  if(url.endsWith('/token'))return Response.json({access_token:'secret-token'});
  assert.ok(url.startsWith('https://tdx.transportdata.tw/api/basic/'));
  calls++;
  const result=sample(url);
  return result instanceof Response?result:Response.json(result);
};

data.set('usage',{window:[],days:{},since:start-DAY,until:0,months:{'2027-01':{calls:15000,bytes:0}}});
const f=(await readUsage()).forecast;
assert.equal(f.projected,31);
assert.equal(f.depletionDay,'2027-01-21');
assert.equal(f.remaining,10);
assert.equal(f.saving,true,'predicted budget shortfall');
for(const raw of [undefined,'','0','-2','invalid','Infinity']){
  const test=withGate({...auth,TDX_MONTHLY_BUDGET:raw,TDX_MONTHLY_POINTS:1},data);
  const a=(await readUsage(test)).forecast;
  assert.deepEqual([a.budget,a.remaining,a.depletionDay,a.saving],[null,null,null,false]);
}
assert.equal(lifetime(await run('tra')),1800,'notices slowed');
assert.equal(lifetime(await run('arrivals')),120,'metro slowed');
assert.equal(lifetime(await run('delay')),60,'TRA kept fresh');
now+=minute;
assert.equal(lifetime(await run('arrivals')),60,'metro still shared');
assert.equal(calls,3);
const beyond=withGate({...auth,TDX_MONTHLY_BUDGET:1},data);
assert.ok((await run('delay',beyond)).ok,'no hard cutoff when budget reached');
assert.equal((await readUsage(beyond)).forecast.remaining,0);
now=Date.parse('2027-02-01T00:00:00+08:00');
assert.deepEqual([(await readUsage()).month.points,(await readUsage()).forecast.saving],[0,false]);
sample=()=>new Response(null,{status:429,headers:{'Retry-After':'180'}});
const normal=withGate(auth);
assert.equal((await run('arrivals',normal)).status,429);
assert.equal((await readUsage(normal)).mode,'limited');
now+=181000;
sample=()=>[];
assert.equal((await readUsage(normal)).mode,'normal');
assert.equal(lifetime(await run('arrivals',normal)),120,'conserve after a 429 without configured budget');
now+=30*minute;
assert.equal(lifetime(await run('arrivals',normal)),60);

// A shared current-day backup stored separately can survive an object outage.
now=start+1000;
const backups=new Map(),puts=[];
const RAIL_STATUS={
  async get(k,type){return type==='json'?JSON.parse(backups.get(k)||'null'):backups.get(k)},
  async put(k,v,options){backups.set(k,v);if(k.startsWith('timetable-'))puts.push([k,options.expiration])}
};
const envWithBackup=withGate({...auth,RAIL_STATUS});
const timetable=url=>{
  const info={TrainNo:'176',StartingStationName:{Zh_tw:'臺北'},EndingStationName:{Zh_tw:'板橋'}};
  const TrainDate=dayTW(now);
  const StopTimes=[{StationID:'1000',DepartureTime:'09:21'},{StationID:'1020',ArrivalTime:'09:31'}];
  return url.includes('THSR')?[{TrainDate,DailyTrainInfo:info,StopTimes}]:
    {TrainDate,TrainTimetables:[{TrainInfo:info,StopTimes}]};
};
sample=timetable;
for(const id of ['traDay','thsrDay']){
  const before=calls;
  const results=await Promise.all([1,2,3].map(i=>edge(envWithBackup,train(id),i)));
  assert.equal(calls,before+1);
  const fresh=await results[0].text();
  const restored=await edge({RAIL_STATUS},train(id),4);
  assert.equal(restored.headers.get('X-Cache'),'BACKUP');
  assert.equal(await restored.text(),fresh);
  assert.equal(calls,before+1);
}
assert.deepEqual(puts,[['timetable-v1-traDay-2027-01-01',(start+DAY)/1000],['timetable-v1-thsrDay-2027-01-01',(start+DAY)/1000]]);
sample=()=>({TrainDate:dayTW(now),TrainTimetables:[{StopTimes:[{}]}]});
const corrupt=await edge(withGate({...auth,RAIL_STATUS}),train('traDay'),7);
assert.equal(corrupt.headers.get('X-Cache'),'BACKUP','incomplete same-day data must not mask the backup');
assert.deepEqual(await corrupt.json(),timetable(train('traDay')));
now+=DAY;
backups.set('timetable-v1-traDay-2027-01-02',backups.get('timetable-v1-traDay-2027-01-01'));
assert.equal((await edge({RAIL_STATUS},train('traDay'),5)).status,503,'yesterday cannot become today');
sample=()=>({TrainDate:dayTW(now),StopTimes:[]});
await edge(envWithBackup,train('traDay'),6);
assert.equal(puts.length,2,'empty publication never copied');
now+=10*minute;
sample=timetable;
assert.deepEqual(await (await edge(envWithBackup,train('traDay'),8)).json(),timetable(train('traDay')));
assert.equal(puts.length,3,'late valid publication can replace an empty midnight response');

// Discard malformed trains and mixed-in yesterday rows before browser caching.
const mixed={},local=new Map();
runInNewContext(readFileSync(new URL('../js/rail-data.js',import.meta.url),'utf8'),{
  window:mixed,Date,AbortSignal,document:{documentElement:{dataset:{}}},
  localStorage:{getItem:key=>local.get(key),setItem:(key,value)=>local.set(key,value)},
  fetch:async url=>{
    const [valid]=timetable(url);
    return Response.json([{...valid,TrainDate:dayTW(now-DAY)},null,
      {...valid,StopTimes:[...valid.StopTimes,{StationID:'1010'}]},valid]);
  }
});
const today=await mixed.railData.dailyRows('thsr');
assert.equal(today.length,1);
assert.equal(today[0][0],'176');
assert.equal(JSON.parse(local.get('live-day-thsr')).rows.length,1);

// Duplicate, malformed, stale and missing reports must not become observations.
now=start+DAY/2;
const reports=new Map();
const envWithHistory=withGate(auth,reports);
const stamp=(delta=0)=>new Date(now+delta).toISOString();
sample=()=>({UpdateTime:stamp(),TrainLiveBoards:[
  {TrainNo:'0042',DelayTime:2,StationID:'anything',Detail:'private'},
  {TrainNo:'0042',DelayTime:10,UpdateTime:stamp(-5000)},
  {TrainNo:'3',DelayTime:3},{TrainNo:'4',DelayTime:null},
  {TrainNo:'5',DelayTime:0,UpdateTime:stamp(-5*minute)},
  {TrainNo:'6',DelayTime:0,UpdateTime:stamp(3*minute)},
  {TrainNo:'bad',DelayTime:12}
]});
const history=async()=>(await edge(envWithHistory,'/history/delay')).json();
await run('delay',envWithHistory);
assert.deepEqual((await history()).runs,{},'exclude unfinished day');
now+=DAY;
sample=()=>({UpdateTime:stamp(),TrainLiveBoards:[{TrainNo:'0042',DelayTime:19}]});
await run('delay',envWithHistory);
now+=minute;
sample=()=>({UpdateTime:stamp(),TrainLiveBoards:[{TrainNo:'0042',DelayTime:7}]});
await run('delay',envWithHistory);
now+=DAY;
sample=()=>({UpdateTime:stamp(-6*minute),TrainLiveBoards:[{TrainNo:'0042',DelayTime:0}]});
await run('delay',envWithHistory);
now+=DAY;
const before=calls;
const summary=await history();
assert.deepEqual(summary,{from:'2026-12-05',to:'2027-01-03',runs:{
  '0042':{days:2,onTime:1,avg:4.5},'3':{days:1,onTime:0,avg:3}
}});
assert.deepEqual(await (await gate('/history/delay',withGate(auth,reports))).json(),summary,'survives restart');
assert.equal(calls,before,'history never queries TDX');
assert.ok(!/private|secret|StationID/.test(JSON.stringify(summary)));
assert.equal((await edge(envWithHistory,'/history/delay/0042')).status,404);

// Frontend accepts validated aggregates only, shares the same in-flight request
// and discards an expired response following a date change.
let reads=0;
const window={};
runInNewContext(readFileSync(new URL('../js/rail-data.js',import.meta.url),'utf8'),{
  window,Date,AbortSignal,fetch:async url=>{
    assert.equal(url,'https://rail-api.sectools.tw/history/delay');
    reads++;
    return Response.json({...summary,runs:{...summary.runs,'7':{days:2,onTime:3,avg:1},broken:{days:1}}});
  }
});
const read=window.railData.delayHistory;
const [first,second]=await Promise.all([read(),read()]);
assert.deepEqual(JSON.parse(JSON.stringify(first)),summary);
assert.equal(first,second);
assert.equal(reads,1);
now+=DAY;
assert.equal(await read(),null,'yesterday’s summary expired');
assert.equal(reads,2);
now=start+31*DAY;
assert.deepEqual((await history()).runs,{'0042':{days:1,onTime:0,avg:7}});
now+=DAY;
assert.deepEqual((await history()).runs,{});
console.log('Forecast, pressure recovery, timetable backup and sampled, prior-day delay history OK');
