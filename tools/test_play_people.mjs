// node --test tools/test_play_people.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../live/play/world.mjs';
import {cabinLayout, canSit, spawnAt, standAt} from '../live/play/walk.mjs';

const walk={type:'place',mode:'walk'};
const cab={type:'place',mode:'cab'};
const movement={type:'move',seq:1,forward:1,right:0,yaw:0,run:false,dt:.1};

function setup(t,sys='tra'){
  let now=1800000000000;
  t.mock.method(Date,'now',()=>now);
  const graph={route:()=>({length:500000})};
  let world=new World(graph);
  function join(){
    const messages=[];
    const receive=m=>messages.push(m);
    const id=world.join(receive);
    return {id,messages,receive,send:m=>world.send(id,m),last:()=>messages.at(-1),
      reject(m){const count=messages.length;world.send(id,m);
        assert.equal(messages.length,count+1);assert.equal(messages.at(-1).type,'error');}};
  }
  const driver=join(),a=join(),b=join(),outside=join();
  const drive={type:'drive',sys,from:'a',to:'b'};
  driver.send(drive);
  const id=driver.last().trains[0].id;
  outside.send(drive);
  a.send({type:'board',id});
  b.send({type:'board',id});
  return {driver,a,b,outside,id,join,advance:ms=>{now+=ms;},world:()=>world,
    restore(){
      const old=world;world=new World(graph);
      for(const player of [outside,b,a,driver]){
        world.restore(structuredClone(old.players.get(player.id)),player.receive);
      }
      world.tick();
    }
  };
}

test('passengers see movements only in their car, never absolute client positions',t=>{
  const {driver,a,b,outside,id,join,world}=setup(t);
  const people=a.last().trains[0].people;
  assert.equal(people.length,3);
  assert.equal(people.find(p=>p.driver).mode,'cab');
  assert.equal(outside.last().trains.find(v=>v.id===id).people,undefined);
  const postCount=outside.messages.length;
  a.send({...movement,x:1000,z:8888,actor:b.id,id:'fake'});
  const msg=a.last();
  assert.equal(msg.type,'person');
  assert.equal(msg.id,id);
  assert.equal(msg.person.id,a.id);
  assert.ok(Math.abs(msg.person.z-(spawnAt('tra',1).z-.19))<1e-7);
  assert.equal(msg.person.x,0);
  assert.deepEqual(msg,b.last());assert.deepEqual(msg,driver.last());
  assert.equal(outside.messages.length,postCount);
  const delivered=b.messages.length;
  a.send(movement);
  assert.equal(b.messages.length,delivered);
  a.send({type:'gesture',gesture:'jump',actor:outside.id});
  assert.equal(b.last().actor,a.id);
  a.reject({type:'gesture',gesture:'dance'});
  b.reject({type:'gesture',gesture:'unknown'});
  assert.equal(outside.messages.length,postCount);
  const late=join();
  late.reject(movement);late.reject(walk);
  late.send({type:'board',id});
  assert.deepEqual(late.last().trains[0].people.find(p=>p.id===a.id),msg.person);
  assert.equal(world().players.get(driver.id).train.pos,0);
});

test('movement accepts 10 Hz input, rejects invalid fields and caps catch-up independently of train pace',t=>{
  const {driver,a,b,advance}=setup(t);
  driver.reject(movement);
  for(const patch of [{dt:0},{dt:-.1},{dt:1},{dt:Infinity},{yaw:NaN},{run:1},
    {forward:1.01},{right:'1'},{seq:0},{seq:1.5},{seq:Number.MAX_SAFE_INTEGER+1}]){
    a.reject({...movement,...patch});
  }
  driver.send({type:'pace',pace:12});
  for(let seq=1;seq<=10;seq++){
    advance(100);
    a.send({...movement,seq});
    assert.equal(b.last().person.seq,seq);
  }
  assert.ok(Math.abs(a.last().person.z-(spawnAt('tra',1).z-1.9))<1e-6);
  advance(30000);
  const start=a.last().person.z;
  for(let seq=11;seq<99;seq++)a.send({...movement,seq,run:true,dt:.25});
  assert.ok(Math.abs(start-a.last().person.z-3.4*1.5)<1e-6);
  assert.equal(a.last().person.seq,98);
  a.send({...walk,x:0,z:9});
  assert.equal(a.last().person.z,b.last().person.z);
  assert.ok(Math.abs(start-a.last().person.z-3.4*1.5)<1e-6);
});

for(const sys of ['tra','trtc','thsr'])test(sys+': exclusive seats, hibernation order and disembarking',t=>{
  const {driver,a,b,id,restore,world}=setup(t,sys);
  b.send({...movement,yaw:Math.PI,dt:.25});
  const neighbor=b.last().person;
  const seat=cabinLayout(sys).seats.find(s=>canSit(sys,spawnAt(sys,1),s)&&canSit(sys,neighbor,s));
  assert.ok(seat);
  const sit={type:'place',mode:'sit',seat:seat.id};
  b.reject(cab);
  b.reject({...sit,seat:'1A'});
  b.reject({...sit,seat:'__proto__'});
  a.send(sit);
  assert.equal(driver.last().person.seat,seat.id);
  b.reject(sit);
  a.reject(movement);
  driver.send(walk);
  driver.send({...movement,seq:3});
  const position=driver.last().person;
  driver.send(cab);
  driver.send(walk);
  assert.deepEqual(driver.last().person,position);
  restore();
  const people=driver.last().trains.find(v=>v.id===id).people;
  assert.equal(people.find(p=>p.id===a.id).seat,seat.id);
  assert.deepEqual(people.find(p=>p.id===driver.id),position);
  b.reject(sit);
  a.send(walk);
  assert.equal(a.last().person.z,standAt(sys,seat).z);
  b.send(sit);
  assert.equal(a.last().person.seat,seat.id);
  b.send({type:'leave'});
  a.send(sit);
  assert.equal(driver.last().person.id,a.id);
  world().leave(driver.id);
  assert.equal(world().players.get(a.id).pose,null);
  assert.equal(world().cars.has(id),false);
  a.reject(walk);
});

for(const sys of ['tra','thsr','trtc'])test(sys+': opposite gangways, seat IDs, late join and parked train recovery',t=>{
  const {a,b,advance,world,join,id,restore}=setup(t,sys);
  const sit=seat=>({type:'place',mode:'sit',seat});
  a.reject(sit('1-9B'));
  b.reject(sit('3-9B'));
  for(let seq=1;seq<=67;seq++){
    advance(100);
    a.send({...movement,run:true,seq});
    if(seq<=53)b.send({...movement,run:true,yaw:Math.PI,seq});
  }
  a.reject(sit('9B'));
  a.send(sit('1-9B'));b.send(sit('3-9B'));
  const poses=()=>[a,b].map(p=>world().players.get(p.id).pose.seat);
  assert.deepEqual(poses(),['1-9B','3-9B']);
  restore();
  assert.deepEqual(poses(),['1-9B','3-9B']);
  const late=join();
  late.send({type:'board',id});
  const people=late.last().trains.find(train=>train.id===id).people;
  assert.deepEqual(people.map(p=>p.seat).filter(Boolean).sort(),poses());
  a.send(walk);b.send(walk);
  assert.ok(b.last().person.z>18);
  assert.ok(world().players.get(a.id).pose.z< -18);
});

test('throw origin follows the actor, alternating kicks retain their relay',t=>{
  const {driver,a,b,advance,restore,id}=setup(t,'thsr');
  const seated=cabinLayout('thsr').seats.find(s=>canSit('thsr',spawnAt('thsr',1),s));
  a.send({type:'place',mode:'sit',seat:seated.id});
  a.send({type:'interact',action:'throw',kind:'ball',x:.2,actor:b.id,start:[0,0]});
  const thrown=driver.last();
  assert.equal(thrown.actor,a.id);
  assert.deepEqual(thrown.items[0].start,[Math.round((seated.x+.256)*1000),Math.round((seated.z-.38)*1000)]);
  const kick={type:'interact',action:'kick',itemId:thrown.items[0].id};
  advance(170);
  b.send(kick);
  assert.equal(driver.last().actor,b.id);
  assert.equal(driver.last().relay.count,1);
  restore();
  advance(170);
  a.send(kick);
  assert.equal(driver.last().relay.count,2);
  assert.equal(driver.last().id,id);
});
