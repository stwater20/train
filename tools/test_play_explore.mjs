// node --test tools/test_play_explore.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import module from 'node:module';
import {serialize} from 'node:v8';
import {createNetwork} from '../live/play/network.mjs';
import {World, accepting} from '../live/play/world.mjs';
import {createMotion} from '../live/play/motion.mjs';
import {walkControls} from '../live/play/controls.mjs';
import {spawnStation, stepWalk, nearSeat} from '../live/play/walk.mjs';

const graph = createNetwork(JSON.parse(readFileSync(new URL('../live/net.json', import.meta.url))));
const outbound = {sys:'tra', from:'6070', to:'6050', explore:true};
const inbound = {...outbound, from:'6050', to:'6070'};
const move = {seq:1, yaw:0, dt:.2, forward:1, right:0, run:true};
const near = (actual, expected, delta=1e-6) => assert.ok(Math.abs(actual - expected) < delta,
  actual + ' not close to ' + expected);

function room(t) {
  let now = 1800000000000;
  t.mock.method(Date, 'now', () => now);
  const world = new World(graph);
  const wait = (ms, tick=true) => {
    now += ms;
    if (tick) world.tick();
  };
  function join(key) {
    const messages = [];
    const receive = m => messages.push(structuredClone(m));
    const id = world.join(receive, key);
    const send = (type, data) => world.send(id, {type,...data});
    const last = type => messages.findLast(m => m.type === type);
    const state = () => last('state');
    const station = () => state().station;
    const train = () => state().trains[0];
    const self = () => (station() || train()).people.find(p => p.id === id);
    const visit = (station='6070') => send('visit',{station});
    const reject = (type,data) => {
      const before = messages.length;
      send(type,data);
      assert.equal(messages.length, before + 1, type);
      assert.equal(messages.at(-1).type, 'error', type);
    };
    return {id,send,receive,reject,messages,last,state,station,train,self,visit,player:() => world.players.get(id)};
  }
  return {world,wait,join};
}

function walk(p, x, z) {
  const dx = x - p.x, dz = z - p.z;
  const input = {yaw:Math.atan2(-dx,-dz), forward:1, run:true};
  Object.assign(p,stepWalk('tra',p,input,Math.hypot(dx,dz)/3.4));
}

test('street level is separated by rails, the underpass connects the platforms in both directions', () => {
  const p = {...spawnStation(), mode:'station'};
  assert.deepEqual(spawnStation(), {x:-3.2,y:0,z:35.05,yaw:-.23});
  walk(p,-3.2,0);
  walk(p,13,0);
  near(p.x,-.24,.051);
  assert.equal(p.y,0);
  walk(p,-4.3,-7);
  walk(p,-4.3,-15);
  near(p.y,-2.15);
  walk(p,10,-15);
  near(p.x,-3.14,.051);
  walk(p,-4.3,-24);
  near(p.y,-4.3);
  walk(p,10.4,-24);
  near(p.x,10.4);
  walk(p,10.4,-15);
  near(p.y,-2.15);
  walk(p,10.4,0);
  near(p.y,0);
  walk(p,-7,0);
  near(p.x,7.64,.051);
  walk(p,10.4,-7);
  walk(p,10.4,-24);
  walk(p,-4.3,-24);
  walk(p,-4.3,0);
  near(p.x,-4.3);
  near(p.y,0);
  near(p.z,0);
  // The path above the tunnel is solid. There is no fall into the rear of a ramp.
  walk(p,-1,0);
  walk(p,-1,-24);
  walk(p,-4.3,-24);
  near(p.y,0);
  walk(p,-4.3,-16);
  near(p.z,-22.24,.051);
  near(p.y,0);
});

test('platform furnishings, shop and hall are solid at an angle and during a delayed step', () => {
  for (const [x,z,target,edge] of [[-1,19,-5,-4.16],[-1,25,-5,-4.46],[-1,3,-14,-12.76],
    [-1,-5,-12,-8.76],[10,11,14,12.71],[-1,8,-14,-5.76]]) {
    const p = {mode:'station',x,y:0,z};
    walk(p,target,z);
    near(p.x,edge,.051);
  }
  const p = {mode:'station',x:-2,y:0,z:28};
  walk(p,-5,25);
  near(p.x,-4.46,.051);
  near(p.z,25);
  walk(p,-2,25);
  walk(p,-2,40);
  near(p.z,35.76,.051);
  walk(p,-2,-30);
  walk(p,-2,-40);
  near(p.z,-35.76,.051);
});

test('station broadcasts, clothing, emotes and authoritative movement stay local', t => {
  const {world,join} = room(t);
  const a=join(), b=join(), other=join(), lobby=join();
  for(const station of ['6000',6070,'__proto__',null])a.reject('visit',{station});
  for(const outfit of [-1,4,.5,'1',null])a.reject('dress',{outfit,hat:1,bag:1});
  a.send('dress',{outfit:3,hat:2,bag:1});
  a.visit();b.visit();other.visit('6050');
  assert.deepEqual(a.station(),b.station());
  assert.equal(a.station().id,'6070');
  assert.equal(a.station().people.length,2);
  assert.equal(other.station().people.length,1);
  assert.equal(lobby.station(),undefined);
  assert.equal(world.moving,false);
  assert.equal(a.self().station,'6070');
  assert.equal(a.self().mode,'station');
  assert.notEqual(a.self().x,b.self().x);
  assert.deepEqual([a.self().outfit,a.self().hat,a.self().bag],[3,2,1]);
  const counts=[other.messages.length,lobby.messages.length];
  a.send('move',{...move,x:22,y:999,z:-77,actor:other.id,id:'6050'});
  const msg=b.last('person');
  assert.equal(msg.id,'6070');
  assert.deepEqual(a.last('person'),msg);
  near(msg.person.x,-3.2);
  near(msg.person.y,0);
  near(msg.person.z,35.05-.68);
  const before=b.messages.length;
  a.send('move',move);
  assert.equal(b.messages.length,before);
  a.reject('move',{...move,dt:1,seq:2});
  a.reject('place',{mode:'cab'});
  a.send('gesture',{gesture:'jump'});
  a.send('react',{icon:'heart'});
  a.send('dress',{bag:3});
  assert.equal(b.last('gesture').actor,a.id);
  assert.equal(b.last('react').id,'6070');
  assert.equal(b.last('person').person.bag,3);
  assert.deepEqual([other.messages.length,lobby.messages.length],counts);
  b.visit('6050');
  assert.equal(a.station().people.length,1);
  assert.deepEqual(b.station(),other.station());
  b.send('leave');
  assert.equal(b.station(),undefined);
  assert.equal(b.player().pose,null);
  assert.equal(other.station().people.length,1);
  assert.equal(world.moving,false);
});

test('returning to a station preserves the outfit and exact pose through a short disconnect and restore', t => {
  const {world,wait,join} = room(t);
  const a=join(),b=join();
  a.visit();b.visit();
  a.send('dress',{outfit:2,bag:1,hat:3});
  a.send('move',move);
  const before=a.last('person').person;
  world.drop(a.id);
  assert.equal(b.station().people.length,1);
  assert.equal(world.moving,false);
  wait(18000);
  const again=join(a.last('hello').key);
  assert.equal(again.id,a.id);
  assert.equal(again.last('hello').hat,3);
  assert.deepEqual(again.self(),before);
  const revived = new World(graph);
  for(const p of [b,again])revived.restore(structuredClone(p.player()),p.receive);
  revived.settle();
  revived.tick();
  assert.equal(again.station().people.length,2);
  assert.deepEqual(again.self(),before);
  assert.equal(revived.moving,false);
  world.drop(a.id);
  wait(31000);
  assert.equal(world.players.has(a.id),false);
  assert.equal(world.stations.get('6070').size,1);
  assert.equal(world.holding,undefined);
});

test('delayed client replies reapply pending inputs through both ramps with matching ground height', t => {
  const {wait,join} = room(t);
  const a=join();
  a.visit();
  const pending=[];
  const client=createMotion(m=>{a.send(m.type,m);pending.push(a.last('person'));});
  client.reset('tra',a.self(),true);
  let seq=0;
  const ack=()=>{
    const m=pending.shift();
    assert.equal(m.person.seq,++seq);
    client.accept(m.person, Date.now(), m.time);
  };
  function go(yaw,steps) {
    client.rotate(yaw-client.self.yaw);
    for(let i=0;i<steps;i++){
      wait(100,false);
      client.advance({forward:1,right:0,run:true},.1,Date.now());
      if(pending.length>3)ack();
      for(const axis of ['x','y','z'])near(client.self[axis],a.player().pose[axis]);
    }
  }
  go(0,174); // -3.2 lies within the west ramp
  near(client.self.y,-4.3);
  go(-Math.PI/2,40);
  go(Math.PI,62);
  while(pending.length)ack();
  near(client.self.y,0);
  assert.ok(client.self.x>9 && client.self.z>-8);
  assert.equal(client.nearby(),undefined);
  client.change('sit','9B');
  assert.equal(client.self.mode,'station');
});

test('a docked trip consumes no motion timer, departs once and crosses the real route in about 42 seconds', t => {
  const {world,wait,join}=room(t);
  const a=join(), b=join(), late=join();
  a.reject('drive',outbound);
  a.visit(); b.visit();
  for(const proposal of [inbound,{...outbound,sys:'thsr'},{...outbound,to:'7000'},
    {...outbound,mode:'rush'},{...outbound,mission:'bento'}])a.reject('drive',proposal);
  a.send('dress',{outfit:3,hat:1,bag:2});
  a.send('drive',outbound);
  const {id}=a.train();
  assert.equal(a.station(),undefined);
  assert.equal(a.self().mode,'walk');
  assert.equal(a.self().station,undefined);
  assert.equal(a.self().outfit,3);
  assert.equal(a.train().shift,undefined);
  assert.equal(a.train().explore,true);
  assert.equal(a.train().docked,true);
  assert.equal(a.train().closed,false);
  assert.equal(world.moving,false);
  assert.ok(accepting(a.player().train,1));
  assert.equal(b.station().people.length,1);
  assert.equal(b.train().people,undefined);
  a.reject('power',{level:3});
  a.reject('pace',{pace:1});
  a.reject('visit',{station:'6050'});
  wait(300000);
  assert.equal(a.train().pos,0);
  b.send('board',{id});
  assert.equal(b.self().mode,'walk');
  assert.equal(b.station(),undefined);
  b.reject('depart');
  b.send('place',{mode:'cab'});
  assert.equal(a.train().pilot,b.id);
  a.reject('place',{mode:'cab'});
  a.send('depart');
  assert.equal(world.moving,true);
  assert.equal(a.train().docked,false);
  assert.equal(a.train().closed,true);
  assert.equal(a.train().pos,0);
  assert.equal(a.train().pace,12);
  assert.ok(!accepting(a.player().train,2));
  late.reject('board',{id});
  a.reject('depart');
  a.reject('power',{level:1});
  b.send('power',{level:3});
  assert.equal(b.train().level,3);
  b.send('power',{level:2});
  b.send('place',{mode:'walk'});
  assert.equal(a.train().pilot,a.id);
  const seat=nearSeat('tra',b.self(),1);
  assert.ok(seat);
  b.send('place',{mode:'sit',seat:seat.id});
  assert.equal(b.last('person').person.mode,'sit');
  b.send('place',{mode:'walk'});
  let ms=0;
  while(!a.train().arrived&&ms<50000){wait(500);ms+=500;}
  assert.ok(ms>=41000&&ms<=43000,'journey '+ms+' ms');
  assert.equal(a.train().arrived,true);
  assert.equal(world.moving,false);
  a.send('leave');
  assert.equal(a.station().id,'6050');
  near(a.self().x,-2.3);
  near(a.self().z,1);
  near(a.self().yaw,Math.PI/2);
  assert.equal(a.self().hat,1);
  assert.equal(b.train().driver,b.id);
  b.send('leave');
  assert.equal(a.station().people.length,2);
  assert.ok(Math.abs(a.self().z-b.self().z)>=1.5);
  assert.equal(world.cars.size,0);
  a.send('drive',inbound);
  assert.equal(a.train().to,'6070');
});

test('docked handover keeps boarding open, moving handover sends the leaver to the lobby', t => {
  const {world,wait,join}=room(t);
  const a=join(), b=join(), c=join();
  a.visit();a.send('drive',outbound);
  const id=a.train().id;
  b.send('board',{id});
  c.visit('6050');
  c.reject('board',{id});
  a.send('leave');
  assert.equal(a.station().id,'6070');
  assert.equal(b.train().driver,b.id);
  assert.equal(b.train().closed,false);
  a.send('board',{id});
  b.send('depart');
  wait(3000);
  b.send('leave');
  assert.equal(b.station(),undefined);
  assert.equal(a.train().driver,a.id);
  assert.equal(a.train().id,id);
  assert.ok(world.moving);
  a.send('leave');
  assert.equal(world.cars.size,0);
  assert.equal(world.moving,false);
});

// Match the browser import map and Worker's JSON binding without requiring
// an installed copy of Three.js or connecting to a deployed service.
const skip = module.registerHooks ? false : 'Node 22.15+ needed for the browser and Worker import maps';
let directions, RailWorld;
if (!skip) {
  const vendor = new URL('../live/play/vendor/three-0.160.0.module.min.js', import.meta.url).href;
  const hook = module.registerHooks({
    resolve(id,ctx,next) {
      if (id === 'three') return {shortCircuit:true, url:vendor};
      if (id.endsWith('net.json')) return {...next(id,ctx), importAttributes:{type:'json'}};
      return next(id,ctx);
    }
  });
  try {
    ({directions} = await import('../live/play/tour.mjs'));
    ({RailWorld} = await import('../workers/rail-play/worker.js'));
  } finally { hook.deregister(); }
}

test('real guide controls finish every route with delayed movement replies, including restarts by both ramps', {skip}, t => {
  let frame;
  const stub = {addEventListener(){},querySelector:()=>({style:{}})};
  const globals = {
    window:stub,document:stub,
    requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame:()=>{frame=null;}
  };
  for (const [key,value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>old ? Object.defineProperty(globalThis,key,old) : delete globalThis[key]);
    globalThis[key]=value;
  }
  const places=['stamp','hall','shop','passage','vista','train'];
  const origins=[spawnStation(),spawnStation(0,true),
    ...places.map(k=>({...directions(spawnStation(),k).at(-1),y:k==='passage'?-4.3:0})),
    {x:-13.8,z:6.3,y:0,yaw:1}, {x:-13.8,z:-5.3,y:0,yaw:1},
    {x:-4.3,z:-15,y:-2.15,yaw:0}, {x:10.4,z:-15,y:-2.15,yaw:0},
    {x:12.8,z:-15,y:0,yaw:1}, {x:8.4,z:-32,y:0,yaw:1}, {x:-4.3,z:-24,y:0,yaw:0}];
  let now;
  t.mock.method(Date,'now',()=>1800000000000+Math.floor(now));
  for (const [fps,delay] of [[60,120],[15,300]]) {
    for (const origin of origins) for (const key of places) {
      now=1000;
      const world=new World(graph);
      let reply;
      const id=world.join(m=>{reply=m;});
      world.send(id,{type:'visit',station:'6070'});
      const server=Object.assign(world.players.get(id).pose,origin);
      const path=directions(server,key), end=path.at(-1), queue=[];
      const hint=JSON.stringify({origin,key,fps,delay});
      const motion=createMotion(input=>{
        assert.ok(Math.abs(input.forward)<=1 && Math.abs(input.right)<=1,'invalid movement packet '+hint);
        assert.ok(input.dt>0 && input.dt<=.25 && Number.isFinite(input.yaw),'invalid frame '+hint);
        world.send(id,input);
        assert.equal(reply.type,'person',reply.message||hint);
        assert.equal(reply.person.seq,input.seq,hint);
        queue.push({pose:reply.person,due:now+delay});
      });
      motion.reset('tra',{id,...server},true);
      const guide=walkControls(stub,motion,()=>true,()=>{});
      guide.follow(path);
      while (frame && now<50000) {
        const draw=frame;
        frame=null;
        draw(now);
        now+=1000/fps;
        while (queue.length && queue[0].due<=now) motion.accept(queue.shift().pose,now,now);
      }
      assert.ok(!guide.guiding && !frame,'guide did not finish '+hint);
      assert.ok(Math.hypot(server.x-end.x,server.z-end.z)<.3,'missed destination '+hint);
      near(server.y,key==='passage'?-4.3:0);
      const angle=server.yaw-end.yaw;
      assert.ok(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<.1,'wrong facing '+hint);
    }
  }
});

test('Worker socket attachments restore platform visitors and a docked train without a movement timer', {skip}, () => {
  const sockets=[],saved=new Map();
  const ctx={
    getWebSockets:()=>[...sockets].reverse(),
    storage:{put:(key,value)=>saved.set(key,structuredClone(value)),delete:key=>saved.delete(key)}
  };
  function wake() {
    const worker=Object.assign(Object.create(RailWorld.prototype),{
      ctx,world:new World(graph),clients:new Map(),sockets:new Map(),parked:new Set()
    });
    worker.restore(ctx,saved);
    return worker;
  }
  let worker=wake();
  function connect() {
    const ws={
      send(){},
      serializeAttachment(data) {
        assert.ok(serialize(data).length<2048,'socket attachment exceeds the Worker limit');
        this.data=structuredClone(data);
      },
      deserializeAttachment(){return structuredClone(this.data);}
    };
    sockets.push(ws);
    const id=worker.world.join(m=>worker.send(ws,m));
    worker.clients.set(ws,{id,seen:Date.now()});
    worker.sockets.set(id,ws);
    worker.save(ws);
    return {id,player:()=>worker.world.players.get(id),
      send:(type,data)=>worker.webSocketMessage(ws,JSON.stringify({type,...data}))};
  }
  const host=connect(), guest=connect(), visitor=connect();
  for(const p of [host,guest,visitor])p.send('visit',{station:'6070'});
  host.send('drive',outbound);
  const id=host.player().train.id;
  guest.send('board',{id});
  guest.send('place',{mode:'cab'});
  host.send('interact',{action:'disco'});
  visitor.send('dress',{hat:3,bag:2,outfit:1});
  visitor.send('move',move);
  const expected=structuredClone(visitor.player().pose);
  assert.equal(saved.size,1);
  assert.ok(!worker.timer);
  worker=wake();
  assert.ok(!worker.timer);
  assert.equal(host.player().train.id,id);
  assert.ok(host.player().train.docked && host.player().train.cabin.props.disco);
  assert.equal(guest.player().ride,id);
  assert.equal(guest.player().pose.mode,'cab');
  assert.equal(visitor.player().stop,'6070');
  assert.equal(visitor.player().hat,3);
  assert.deepEqual(visitor.player().pose,expected);
  assert.equal(worker.world.stations.get('6070').size,1);
  guest.send('leave');
  host.send('leave');
  assert.equal(worker.world.stations.get('6070').size,3);
  assert.equal(saved.size,0);
});
