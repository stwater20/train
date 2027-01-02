// node --test tools/test_play_layout.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';
import {serialize} from 'node:v8';
import {World} from '../live/play/world.mjs';
import {CAR_SPACING,TILES,createLayout,tileLength,tilePose,layoutPose,
  layoutPoses,predictLayout,advanceLayout} from '../live/play/layout.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≈ '+b);
const samePose=(a,b)=>{
  near(a.x,b.x);near(a.z,b.z);near(Math.cos(a.yaw-b.yaw),1);
};

test('all six pieces join their neighbours at edge centres with continuous tangents',()=>{
  const edges={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
  assert.equal(tileLength(0),0);
  assert.equal(tilePose(8,0,0),null);
  for(const tile of TILES)for(const exit of tile){
    const entry=tile.replace(exit,'');
    const [x,z]=edges[entry],[dx,dz]=edges[exit];
    const length=tileLength(tile);
    near(length,tile==='NS'||tile==='EW'?1:Math.PI/4);
    const a=tilePose(29,tile,0,exit),b=tilePose(29,tile,length,exit);
    near(a.x,5+x/2);near(a.z,2+z/2);
    near(b.x,5+dx/2);near(b.z,2+dz/2);
    near(Math.sin(a.yaw),x);near(Math.cos(a.yaw),z);
    near(-Math.sin(b.yaw),dx);near(-Math.cos(b.yaw),dz);
    const m=tilePose(29,tile,length/2,exit);
    if(length<1)near(Math.hypot(m.x-5-(x+dx)/2,m.z-2-(z+dz)/2),.5);
  }
});

test('three car centres follow both directions around the 28-piece demo without changing orientation',()=>{
  const l=createLayout(0);
  assert.equal(l.tiles.length,96);
  assert.equal(l.tiles.filter(Boolean).length,28);
  layoutPoses(l).forEach((pose,i)=>samePose(pose,{x:7-i*CAR_SPACING,z:6,yaw:-Math.PI/2}));
  for(const n of [-20,-1,1,20])for(const offset of [-2.1,0,4.9,17.02])
    samePose(layoutPose(l,offset+n*(24+Math.PI)),layoutPose(l,offset));
  const curve=layoutPose(l,2.5+Math.PI/8);
  samePose(curve,{x:9.5+Math.SQRT1_2/2,z:5.5+Math.SQRT1_2/2,yaw:-Math.PI/4});
  assert.equal(layoutPose(l,NaN),null);
});

test('arrival time predictions match the simulation through acceleration, cruising and braking',()=>{
  for(const reverse of [false,true]){
    const once={...createLayout(0),level:3,reverse},many=structuredClone(once);
    const predicted=predictLayout(once,1350);
    assert.equal(once.speed,0);
    assert.equal(once.time,0);
    assert.deepEqual(predictLayout(once,20000),predictLayout(once,2000));
    for(let t=10;t<=1350;t+=10)advanceLayout(many,t);
    samePose(layoutPose(predicted),layoutPose(many));
    near(predicted.speed,many.speed);
    for(let t=1360;t<=60000;t+=10)advanceLayout(many,t);
    advanceLayout(once,60000);
    samePose(layoutPose(once),layoutPose(many));
    near(once.speed,2.15);
    once.level=0;
    advanceLayout(once,60600);
    assert.equal(once.speed,0);
  }
});

function setup(t){
  let now=1800000000000;
  t.mock.method(Date,'now',()=>now);
  const world=new World({});
  function connect(key){
    const messages=[];
    const id=world.join(m=>messages.push(structuredClone(m)),key);
    const last=type=>messages.findLast(m=>m.type===type);
    const send=(action,data)=>world.send(id,{type:'layout',action,...data});
    const reject=(action,data)=>{
      send(action,data);
      assert.equal(messages.at(-1).type,'error',action);
    };
    return {id,send,reject,last,messages,board:()=>last('layout')?.layout};
  }
  const host=connect(),guest=connect(),outside=connect();
  host.send('join');guest.send('join');
  return {world,host,guest,outside,connect,wait(ms){now+=ms;world.tick();}};
}

test('only members see the table and only the active operator drives or restores the demo',t=>{
  const {world,host,guest,outside}=setup(t);
  assert.equal(host.board().driver,host.id);
  assert.equal(guest.board().people.length,2);
  assert.ok(!JSON.stringify(guest.board()).includes(host.last('hello').key));
  outside.reject('claim');
  outside.reject('track',{index:10,tile:'EW',expected:0});
  guest.reject('power',{level:1});guest.reject('place',{index:79});
  guest.reject('release');guest.reject('reverse');guest.reject('claim');
  host.reject('reset');
  guest.send('track',{index:3,tile:'EW',expected:0});
  host.reject('track',{index:3,tile:'NE',expected:0});
  host.reject('track',{index:3,tile:'NE'});
  assert.equal(host.board().tiles[3],'EW');
  assert.equal(host.board().revision,1);
  for(const index of [-1,96,'4',3.2,null])host.reject('track',{index,tile:'NS',expected:0});
  for(const tile of [null,'EN',true,1,['NS']])host.reject('track',{index:4,tile,expected:0});
  for(const level of [null,'1',-1,.5,4])host.reject('power',{level});
  host.reject('place',{index:4});
  host.send('power',{level:1});
  host.send('release');
  assert.equal(guest.board().driver,null);
  assert.equal(world.moving,false);
  guest.send('claim');host.reject('claim');
  host.send('leave');
  assert.equal(host.board(),null);
  guest.send('reset');
  assert.equal(guest.board().tiles[3],0);
  assert.equal(guest.board().driver,guest.id);
  assert.equal(guest.board().people.length,1);
  assert.equal(outside.board(),undefined);
  world.send(guest.id,{type:'leave'});
  assert.equal(world.layout,null);
  assert.equal(world.moving,false);
  world.send(guest.id,{type:'visit',station:'6070'});
  guest.reject('join');
  assert.equal(guest.last('state').station.id,'6070');
});

test('construction protects the entire consist and the leading end stops short of a gap in either direction',t=>{
  const {world,host,guest,wait}=setup(t);
  for(const index of [78,79])guest.reject('track',{index,tile:0,expected:'EW'});
  host.send('power',{level:3});
  assert.ok(world.moving&&!world.trainsMoving);
  host.reject('reverse');
  wait(1000);
  assert.ok(host.board().speed>0);
  guest.send('track',{index:81,tile:'NS',expected:'EW'});
  wait(5000);
  assert.equal(host.board().blocked,true);
  assert.equal(world.moving,false);
  near(layoutPose(host.board()).x,8.5-.27);
  guest.send('track',{index:81,tile:'EW',expected:'NS'});
  assert.equal(host.board().blocked,false);
  const parked=layoutPoses(host.board());
  host.send('reverse');
  assert.deepEqual(layoutPoses(host.board()),parked);
  guest.send('track',{index:75,tile:0,expected:'EW'});
  host.send('power',{level:3});
  wait(5000);
  near(layoutPoses(guest.board())[2].x,3.5+.27);
  assert.equal(guest.board().blocked,true);
  assert.deepEqual(host.board(),guest.board());
  assert.equal(world.moving,false);
});

test('an isolated rail accepts the engine but never wraps into the next row',t=>{
  const {host,wait}=setup(t);
  for(const index of [11,12])host.send('track',{index,tile:'EW',expected:0});
  host.send('place',{index:11});
  assert.equal(layoutPoses(host.board()).filter(Boolean).length,1);
  assert.equal(layoutPose(host.board(),1),null);
  host.send('power',{level:3});
  wait(3000);
  assert.equal(host.board().index,11);
  near(layoutPose(host.board()).x,11.23);
  assert.equal(host.board().blocked,true);
});

test('disconnect stops the model, releases control and retains the shared board for 30 seconds',t=>{
  const {world,host,guest,connect,wait}=setup(t);
  host.send('track',{index:0,tile:'NE',expected:0});
  host.send('power',{level:2});
  wait(1500);
  world.drop(host.id);
  assert.equal(guest.board().speed,0);
  assert.equal(guest.board().driver,null);
  guest.send('claim');
  const back=connect(host.last('hello').key);
  assert.equal(back.id,host.id);
  assert.equal(back.last('hello').layout,true);
  assert.equal(back.board().driver,guest.id);
  back.send('join');
  assert.equal(back.board().people.length,2);
  world.drop(guest.id);world.drop(back.id);
  wait(29000);
  const again=connect(host.last('hello').key);
  assert.equal(again.board().tiles[0],'NE');
  assert.equal(again.board().driver,again.id);
  world.drop(again.id);wait(31000);
  assert.equal(world.layout,null);
  assert.equal(world.holding,undefined);
});

test('Worker checkpoints a single shared board, wakes without a missing driver and lets an idle table sleep',
  {skip:!module.registerHooks&&'Node 22.15+ needed for the Worker import map'},async t=>{
  const hook=module.registerHooks({resolve(id,ctx,next){
    const found=next(id,ctx);
    return id.endsWith('net.json')?{...found,importAttributes:{type:'json'}}:found;
  }});
  let RailWorld;
  try{({RailWorld}=await import('../workers/rail-play/worker.js'));}
  finally{hook.deregister();}
  t.mock.timers.enable({apis:['setTimeout','Date'],now:1800000000000});
  const sockets=[],saved=new Map();
  const ctx={getWebSockets:()=>sockets.slice().reverse(),getWebSocketAutoResponseTimestamp:()=>null,
    storage:{put:(key,value)=>saved.set(key,structuredClone(value)),delete:key=>saved.delete(key)}};
  function wake(){
    const worker=Object.assign(Object.create(RailWorld.prototype),{
      ctx,world:new World({}),clients:new Map(),sockets:new Map(),parked:new Set()
    });
    worker.restore(ctx,structuredClone(saved));
    t.after(()=>clearTimeout(worker.tableTimer));
    return worker;
  }
  let worker=wake();
  function connect(){
    const messages=[];
    const ws={send:raw=>messages.push(JSON.parse(raw)),serializeAttachment(data){
      assert.ok(serialize(data).length<2048);
      assert.ok(!JSON.stringify(data).includes('tiles'));
      this.data=structuredClone(data);
    },deserializeAttachment(){return structuredClone(this.data);}};
    sockets.push(ws);
    const id=worker.world.join(m=>worker.send(ws,m));
    worker.clients.set(ws,{id,seen:Date.now()});
    worker.sockets.set(id,ws);
    const send=(action,data)=>worker.webSocketMessage(ws,JSON.stringify({type:'layout',action,...data}));
    send('join');
    return {id,send,messages};
  }
  const a=connect(),b=connect();
  a.send('power',{level:3});
  assert.ok(worker.tableTimer&&!worker.timer);
  const checkpoint=saved.get('trip:layout');
  b.messages.length=0;
  t.mock.timers.tick(1000);
  assert.equal(b.messages.length,1);
  assert.equal(b.messages[0].type,'layout');
  near(b.messages[0].layout.speed,1.55);
  assert.equal(saved.get('trip:layout'),checkpoint,'one write per movement tick');
  b.send('track',{index:0,tile:'ES',expected:0});
  assert.equal(saved.size,1);
  assert.equal(saved.get('trip:layout').level,0);
  a.send('place',{index:0});
  assert.ok(!worker.tableTimer);
  worker=wake();
  assert.equal(worker.world.layout.driver,a.id);
  assert.equal(worker.world.layout.people.length,2);
  assert.equal(worker.world.layout.tiles[0],'ES');
  assert.equal(worker.world.layout.index,0);
  sockets.shift();
  worker=wake();
  assert.equal(worker.world.layout.driver,null);
  assert.equal(worker.world.layout.speed,0);
  b.send('claim');
  assert.equal(worker.world.layout.driver,b.id);
  b.send('leave');
  assert.equal(saved.size,0);
  assert.ok(!worker.tableTimer&&!worker.timer);
});
