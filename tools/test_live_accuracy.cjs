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

// Real route geometry, controlled clock. An observation should not change the
// unmodified timetable, leak into replay or affect another service.
const env = {net,sim:{on:false},live:{metro:[],tra:new Map()},feed:{tra:'ok'},curSec:()=>180};
function section(a,b){
  const i=code.indexOf(a), j=code.indexOf(b,i+1);
  assert.ok(i>=0 && j>i,a);
  return code.slice(i,j);
}
vm.runInNewContext(section('const LON0 =','let W =') + section('const G =','/* ---------- 資料') +
  section('function progress(','/* ---------- 地圖（MapLibre') + section('function serviceClock(', 'function enterChase(') +
  section('function hasDeparted(', 'function chips(') + section('function tripRows(','// Keep station IDs'),env);
env.buildGraph('tra');
const stamp=sec=>Date.parse('2027-01-01T00:00:00+08:00')+sec*1000;
const rail=(no,rows)=>({sys:'tra',no,stops:rows.map(([id,arr,dep=arr])=>({id,arr,dep}))});
const express=rail('176',[['1210',59040],['1100',61260,61620],['1080',62220]]);
const report=(at,status,sec,delay=0)=>({at,status,delay,time:stamp(sec)});
const pass=report('1190',2,59880);
const atPass=env.reportedProgress(express,59880,pass);
assert.equal(atPass.i,0);
assert.ok(atPass.fraction>0 && atPass.fraction<1);
const track=env.path('tra','1210','1100'),point=env.along(track,atPass.fraction);
const [x,y]=vm.runInNewContext("stPos('tra','1190')",env);
assert.ok(Math.hypot(x-point.x,y-point.y)*111000<350);
const before=env.reportedProgress(express,59939,pass);
const after=env.reportedProgress(express,59940,report('1190',2,59940));
assert.ok(after.fraction>before.fraction && (after.fraction-before.fraction)*track.len*111000<60);
assert.equal(env.reportedProgress(express,59940,report('7000',2,59940)).fraction,undefined,'off route');
assert.equal(env.reportedProgress(express,61200,report('1190',2,61200)).fraction,undefined,'infeasible speed');
assert.equal(env.reportedProgress(express,59940,report('1190',2,59960)).fraction,undefined,'future timestamp');
assert.equal(env.reportedProgress(express,61380,report('1100',0,61200)).f,-1,'older approach cannot override dwell');

// A newer station observation overrides impossible past ETAs, and a long
// stop can absorb a late arrival. Departures do not invent extra delay.
const stillHere=report('1100',1,61710,1);
const times=env.estimatedStops(express,stillHere);
assert.equal(times[1].dep,61740);
assert.equal(times[2].arr,62340);
assert.equal(env.estimatedStops(express,stillHere),times);
assert.equal(env.reportedProgress(express,61715,stillHere).f,-1);
assert.equal(env.reportedProgress(express,61745,stillHere).i,1);
assert.equal(env.estimatedStops(express,report('1100',2,61710,1))[2].arr,62280);
assert.equal(env.estimatedStops(express,report('1100',0,61300))[1].arr,61320);
assert.equal(env.estimatedStops(express,report('1100',0,61300))[2].arr,62220);
assert.equal(env.estimatedStops(express,null)[2].arr,62220);
const night=rail('1048',[['0990',86280],['0970',86820,86880],['0960',87120]]);
env.trainsAt=(sys,id)=>sys==='tra'?[night,express].map(t=>({t,i:t.stops.findIndex(s=>s.id===id)})).filter(r=>r.i>=0):[];
assert.ok(env.withinWindow(night,180));
assert.equal(env.upcomingAt('tra','0970',180).dep,480);
assert.equal(env.tripRows({tra:'0970'},{tra:'0960'},180)[0].rel,300);
assert.equal(env.tripRows({tra:'0970'},{tra:'0960'},900).length,0);
assert.equal(env.tripRows({tra:'0970'},{tra:'0960'},86280)[0].rel,600);
const delayed=report('0970',0,86400+502,1);
assert.equal(env.estimatedStops(night,delayed)[1].arr,86940);
env.live.tra.set('1048',delayed);
assert.ok(env.place(night,505));
assert.equal(env.estimatedStops(night,delayed)[night.next].arr-(night.pr.t+night.delay*60),35);
env.live.tra.set('176',report('1100',2,61500));
env.curSec=()=>61500;
assert.equal(env.tripRows({tra:'1100'},{tra:'1080'},61500).length,0);
assert.equal(env.upcomingAt('tra','1100',61500),undefined);
env.sim.on=true;
assert.equal(env.tripRows({tra:'1100'},{tra:'1080'},61500).length,1);
assert.ok(env.place(night,505));
assert.equal(night.live,null);
assert.equal(night.next,2);

// Count down consistently across refreshes, both directions and intermediate
// stops. Invalid reports must never interrupt the animation loop.
sim.on=false;
const at=stamp(36000);
assert.equal(context.metroSeconds({...row,reportedAt:at,EstimateTime:2},at+61000),59);
assert.equal(context.metroSeconds({...row,reportedAt:at,EstimateTime:2},at-30000),120);
assert.equal(context.metroSeconds({...row,reportedAt:at,EstimateTime:0},at+60000),null);
for(const [dest,leg] of [['R28','R07,R08'],['R01','R14,R13']]){
  live.metro=[{...row,StationID:'R10',DestinationStationID:dest,reportedAt:Date.now(),EstimateTime:5}];
  const train=context.metroTrains()[0];
  assert.equal(train.segment.join(','),leg);
  assert.equal(train.next,train.segment[1]);
  assert.ok(train.eta>0 && train.eta<5);
}
live.metro=[{...row,DestinationStationID:'0'},{...row,ServiceStatus:3}];
assert.equal(context.metroTrains().length,0);
console.log('Express pass geometry, repeated reports, station constraints, overnight ETAs and metro countdowns OK');
