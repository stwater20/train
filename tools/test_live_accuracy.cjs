// node tools/test_live_accuracy.cjs — static network and deterministic replay, no HTTP.
'use strict';
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const code=readFileSync(__dirname+'/../js/live.js','utf8');
const net=require('../live/net.json');
const official=require('./data/trtc.json').services['淡水-廣慈/奉天宮'];
const red=net.metro.routes.find(r=>r.line==='R'&&r.stops[0]==='R28');
assert.deepEqual(red.stops.map(id=>net.st.trtc[id][0].replace('臺','台')),official.stops);
assert.deepEqual(red.run,official.run);
assert.deepEqual(red.dwell,official.dwell);
assert.equal(red.stops.at(-1),'R01');
assert.equal(red.run.at(-1),150);
const live={metro:[]}, sim={on:false};
const context={net,live,sim,path:(_sys,a,b)=>({a,b}),ease:f=>f,
  stPos:()=>[0,0],along:(_,f)=>({x:f,y:0,ang:0})};
vm.runInNewContext(code.slice(code.indexOf('function progress('),code.indexOf('/* ---------- 地圖（MapLibre')),context);
context.metroSetup();
const row={LineID:'R',StationID:'R02',DestinationStationID:'R28',
  StationName:{Zh_tw:'象山'},DestinationStationName:{Zh_tw:'淡水'},reportedAt:Date.now(),EstimateTime:1};
live.metro=[row];
assert.equal(context.metroTrains()[0].segment.join(','),'R01,R02');
live.metro=[{...row,EstimateTime:0}];
assert.equal(context.metroTrains()[0].fraction,1);
live.metro=[{...row,EstimateTime:null},{...row,EstimateTime:-1}];
assert.equal(context.metroTrains().length,0);

const train={sys:'tra',no:'100',stops:[
  {id:'a',arr:60,dep:60},{id:'b',arr:180,dep:190},{id:'c',arr:260,dep:260}
]};
function where(status,sec,at='b'){
  live.tra=new Map([['100',{status,at,delay:1}]]);
  assert.ok(context.place(train,sec+60));
  return [train.next,train.moving];
}
assert.deepEqual(where(0,120),[1,true]);   // approaching B
assert.deepEqual(where(1,120),[1,false]);  // at B
assert.deepEqual(where(2,120),[2,true]);   // departed B
assert.deepEqual(where(2,185),[2,true]);   // even if scheduled dwell has not ended
assert.deepEqual(where(1,210),[2,true]);   // an older report must not rewind a train
assert.deepEqual(where(2,120,'c'),[-1,false]);
assert.deepEqual(where(null,120),[1,true]);
sim.on=true;
assert.deepEqual(where(2,120),[1,false]);  // 180 s, unmodified timetable
console.log('R01 timings and direction, empty metro estimates, TRA approaching/dwell/departure and replay OK');
