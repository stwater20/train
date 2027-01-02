// node --test tools/test_play_fleet.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';
import {World} from '../live/play/world.mjs';
import {advanceLayout,createLayout,editLayout,focusLayout,layoutMoving,layoutPoses,
  manualTrains,MAX_TRAINS,occupied,predictLayout,trainForDriver,trainLayout,validateLayout} from '../live/play/layout.mjs';

function table(t){
  let now=1800000000000;
  t.mock.method(Date,'now',()=>now);
  const world=new World({});
  function join(seat){
    let last,board,key;
    const id=world.join(msg=>{
      last=structuredClone(msg);
      if(msg.type==='hello')key=msg.key;
      if(msg.type==='layout')board=last.layout;
    },seat);
    function send(action,data){
      last=null;
      world.send(id,{type:'layout',action,...data});
    }
    function edit(action,data){
      send(action,data);
      assert.equal(last?.type,'layout',action+' '+last?.message);
    }
    function reject(action,data){
      const before=structuredClone(world.layout);
      send(action,data);
      assert.equal(last?.type,'error',action+' must be refused');
      assert.deepEqual(world.layout,before,action+' left a partial edit');
    }
    edit('join',{v:4});
    return {id,key,edit,reject,board:()=>board,mine:()=>trainForDriver(board,id)};
  }
  return {world,join,wait(ms){now+=ms;world.tick();}};
}

test('shared engines stay parked until claimed, and a failed swap leaves both seats intact',t=>{
  const {join,wait}=table(t);
  const a=join(),b=join(),c=join();
  assert.equal(a.mine().driver,a.id);
  assert.equal(b.mine(),undefined);
  assert.deepEqual(c.board().trains,[]);
  b.edit('spawn',{index:17,engine:'steam',private:false});
  const key=b.mine().key;
  assert.equal(b.mine().consist[0],'steam');
  c.reject('spawn',{index:17,engine:'electric'});
  c.reject('claim',{key});
  a.reject('claim',{key,swap:true});
  a.reject('spawn',{index:17,swap:true});
  for(const [action,data] of [['power',{level:2}],['throttle',{speed:35}],['place',{index:14}],
    ['consist',{consist:['diesel']}],['stock',{freight:true}],['reverse'],['store'],['release']])
    a.reject(action,{key,...data});
  b.reject('power',{key:0,level:3});
  b.edit('release',{key});
  assert.equal(c.board().trains[0].driver,null);
  c.edit('claim',{key});
  b.reject('claim',{key});
  b.reject('power',{key,level:2});
  c.edit('throttle',{key,speed:37});
  a.edit('power',{key:0,level:3});
  wait(1000);
  assert.deepEqual([a.mine().target,c.mine().target],[86,37]);
  assert.ok(a.mine().speed>c.mine().speed&&c.mine().speed>0);
  c.reject('store',{key});
  c.reject('spawn',{index:76,swap:true});
  c.edit('release',{key});
  assert.equal(a.mine().target,86);
  assert.equal(a.board().trains[0].speed,0);
  a.reject('claim',{key,swap:true});
  a.edit('power',{level:0});
  wait(1000);
  a.edit('claim',{key,swap:true});
  assert.equal(a.board().driver,null);
  assert.equal(a.mine().key,key);
  b.edit('claim',{key:0});
  a.edit('store',{key});
  assert.deepEqual(b.board().trains,[]);
  assert.equal(b.mine().driver,b.id);
  assert.deepEqual(a.board(),c.board());
});

test('private trains protect the whole consist, share the rails, and return to the garage on exit',t=>{
  const {join,world}=table(t);
  const a=join(),b=join(),c=join();
  for(const invalid of [{index:96},{index:0},{index:79},{index:17,engine:'coach'},
    {index:17,consist:['steam','steam']},{index:17,private:'yes'}])b.reject('spawn',invalid);
  b.edit('spawn',{index:17,consist:['diesel','tank','container','coach','coach']});
  const key=b.mine().key;
  assert.equal(b.mine().private,true);
  assert.equal(b.mine().exit,'W');
  b.reject('release',{key});
  b.reject('spawn',{index:75,swap:true});
  a.reject('claim',{key,swap:true});
  c.reject('claim',{key});
  c.reject('store',{key});
  for(const index of [17,18,19,20]){
    assert.ok(occupied(a.board(),index));
    c.reject('track',{index,expected:'EW',tile:0});
  }
  c.edit('track',{index:0,expected:0,tile:'NE'});
  assert.equal(b.board().tiles[0],'NE');
  b.edit('consist',{key,consist:['steam']});
  b.edit('structure',{index:17,kind:'turntable'});
  c.reject('rotate',{index:17});
  b.edit('rotate',{index:17});
  assert.equal(b.mine().exit,'N');
  assert.equal(a.mine().exit,'E');
  assert.deepEqual(a.mine().consist,['electric','coach','coach']);
  b.edit('store',{key});
  assert.equal(a.board().trains.length,0);
  b.edit('spawn',{index:75,private:true,engine:'diesel'});
  b.edit('leave');
  assert.deepEqual(c.board().trains,[]);
  c.edit('spawn',{index:75});
  world.drop(c.id);
  assert.deepEqual(a.board().trains,[]);
  assert.equal(a.board().tiles[0],'NE');
});

test('a new vehicle replaces the current seat only after its entire formation fits',t=>{
  const {join}=table(t);
  const a=join(),b=join();
  b.edit('track',{index:0,expected:0,tile:'EW'});
  a.reject('spawn',{index:0,engine:'steam',swap:true});
  assert.equal(a.board().driver,a.id);
  a.edit('spawn',{index:0,consist:['steam'],swap:true});
  assert.equal(a.mine().private,true);
  assert.equal(b.board().driver,null);
  b.edit('claim',{key:0});
  b.edit('power',{level:2});
  assert.equal(a.mine().target,0);
  assert.equal(a.board().target,54);
  assert.equal(a.board().people.length,2);
});

test('three trains queue behind the last coach and all camera views predict the same departure',()=>{
  const l={...createLayout(0),driver:'a'};
  for(const [id,index] of [['b',76],['c',17]]){
    assert.equal(editLayout(l,id,{action:'spawn',index,engine:'steam'}),undefined);
    assert.equal(editLayout(l,id,{action:'power',level:3}),undefined);
  }
  for(let i=0;i<80;i++){
    advanceLayout(l,l.time+100);
    assert.equal(validateLayout(l),'');
  }
  assert.equal(layoutMoving(l),false);
  for(const train of l.trains)assert.equal(train.waiting,'train');
  const poses=manualTrains(l).map(t=>layoutPoses(trainLayout(l,t)));
  for(const i of [1,2])assert.ok(Math.abs(poses[i-1].at(-1).x-poses[i][0].x-.8)<1e-7);
  assert.equal(editLayout(l,'a',{action:'power',level:3}),undefined);
  const before=structuredClone(l);
  const predictions=manualTrains(l).map(t=>predictLayout(focusLayout(l,t.key??0),l.time+1500));
  assert.deepEqual(l,before);
  advanceLayout(l,l.time+1500);
  for(const view of predictions)for(const train of manualTrains(l)){
    const other=trainForDriver(view,train.driver);
    assert.ok(other.speed>0);
    assert.deepEqual(layoutPoses(trainLayout(l,train)),layoutPoses(trainLayout(view,other)));
  }
});

test('opposing trains brake on a curve and the remaining train restarts when its path clears',t=>{
  const {join,wait}=table(t);
  const a=join(),b=join();
  b.edit('spawn',{index:17});
  b.edit('reverse');
  for(const driver of [a,b])driver.edit('power',{level:3});
  for(let i=0;i<5;i++){
    wait(1000);
    assert.equal(validateLayout(a.board()),'');
  }
  for(const driver of [a,b]){
    assert.equal(driver.mine().waiting,'train');
    assert.equal(driver.mine().speed,0);
  }
  assert.equal(layoutMoving(a.board()),false);
  b.edit('power',{level:0});
  b.edit('store');
  assert.ok(layoutMoving(a.board()));
  wait(1000);
  assert.ok(a.mine().speed>0&&!a.mine().waiting);
});

test('a builder can hold an inner train at a signal while the outer train keeps going',t=>{
  const {join,wait}=table(t);
  const a=join(),b=join(),builder=join();
  builder.edit('double');
  b.edit('spawn',{index:66,private:false});
  builder.edit('signal',{index:68});
  builder.edit('signal',{index:68});
  for(const driver of [a,b])driver.edit('power',{level:3});
  wait(3000);
  assert.equal(b.mine().waiting,'signal');
  assert.equal(b.mine().speed,0);
  assert.equal(b.mine().target,86);
  assert.ok(a.mine().speed>0);
  builder.edit('signal',{index:68});
  wait(1000);
  assert.ok(b.mine().speed>0&&!b.mine().waiting);
});

test('two circuits and an automatic freight train continue while another driver reconnects',t=>{
  const {join,world,wait}=table(t);
  const a=join(),b=join(),c=join();
  c.edit('double');
  b.edit('spawn',{index:17,engine:'steam',private:false});
  const key=b.mine().key;
  a.edit('auto',{index:66});
  c.reject('spawn',{index:66});
  c.edit('spawn',{index:29,engine:'electric'});
  for(const p of [a,b,c])p.edit('throttle',{speed:40});
  for(let i=0;i<35;i++){
    wait(1000);
    const l=b.board();
    assert.equal(validateLayout(l),'');
    assert.ok([...manualTrains(l),l.auto].every(t=>t.speed>0));
  }
  world.drop(b.id);
  assert.equal(a.board().trains[0].driver,null);
  assert.equal(a.board().trains[0].speed,0);
  assert.ok(a.mine().speed&&c.mine().speed&&a.board().auto.speed);
  const d=join();
  d.edit('claim',{key});
  const back=join(b.key);
  assert.equal(back.id,b.id);
  assert.equal(back.mine(),undefined);
  back.reject('claim',{key});
  d.edit('power',{key,level:1});
  world.drop(a.id);
  wait(1000);
  assert.equal(c.board().driver,null);
  assert.ok(c.mine().speed&&d.mine().speed&&c.board().auto.speed);
  assert.deepEqual(c.board(),back.board());
});

test('a full table keeps the automatic route independent and reuses only an empty number',()=>{
  const l={...createLayout(0),driver:'a'};
  assert.equal(editLayout(l,'a',{action:'double'}),undefined);
  const spawn=(id,index)=>editLayout(l,id,{action:'spawn',index,engine:'diesel'});
  for(const [i,index] of [75,58,21,17,37].entries())assert.equal(spawn(String(i),index),undefined);
  assert.equal(manualTrains(l).length,MAX_TRAINS);
  assert.ok(spawn('more',29));
  assert.equal(editLayout(l,'a',{action:'auto',index:66}),undefined);
  const key=trainForDriver(l,'2').key;
  assert.equal(editLayout(l,'2',{action:'store',key}),undefined);
  assert.equal(spawn('more',29),undefined);
  assert.equal(trainForDriver(l,'more').key,key);
  assert.ok(editLayout(l,'2',{action:'power',key,level:3}));
  assert.equal(trainForDriver(l,'more').target,0);
  assert.equal(validateLayout(l),'');
});

test('Worker checkpoints parked trains alongside moving trains and recovers lost sockets on wake',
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
  const ctx={getWebSockets:()=>sockets.slice().reverse(),getWebSocketAutoResponseTimestamp:()=>new Date(),
    storage:{put:(key,value)=>saved.set(key,structuredClone(value)),delete:key=>saved.delete(key)}};
  let worker;
  function wake(){
    if(worker)clearTimeout(worker.tableTimer);
    t.mock.timers.tick(600000);
    worker=Object.assign(Object.create(RailWorld.prototype),{
      ctx,world:new World({}),clients:new Map(),sockets:new Map(),parked:new Set()
    });
    worker.restore(ctx,structuredClone(saved));
  }
  function connect(){
    const ws={send(raw){this.last=JSON.parse(raw);},close(){},
      serializeAttachment(data){this.data=structuredClone(data);},
      deserializeAttachment(){return structuredClone(this.data);}};
    sockets.push(ws);
    const id=worker.world.join(m=>worker.send(ws,m));
    worker.clients.set(ws,{id,seen:Date.now()});
    worker.sockets.set(id,ws);
    function edit(action,data){
      worker.webSocketMessage(ws,JSON.stringify({type:'layout',action,...data}));
      assert.equal(ws.last.type,'layout',action+' '+ws.last.message);
    }
    edit('join',{v:4});
    return {id,edit,ws};
  }
  wake();
  const a=connect(),b=connect(),c=connect();
  const board=()=>worker.world.layout,checkpoint=()=>saved.get('trip:layout');
  b.edit('spawn',{index:17,engine:'steam',private:false});
  c.edit('double');
  c.edit('spawn',{index:66,engine:'diesel'});
  a.edit('power',{level:2});
  const initial=checkpoint();
  t.mock.timers.tick(2000);
  assert.equal(checkpoint(),initial,'no storage writes for motion alone');
  b.edit('place',{index:20});
  b.edit('reverse');
  b.edit('consist',{consist:['steam','tank']});
  const parked=trainForDriver(checkpoint(),b.id);
  assert.equal(parked.index,20);
  assert.ok(parked.reverse);
  assert.deepEqual(parked.consist,['steam','tank']);
  assert.equal(parked.tiles,undefined);
  assert.equal(saved.size,1);
  c.edit('power',{level:3});
  t.mock.timers.tick(1000);
  assert.ok(trainForDriver(board(),c.id).speed>0);
  wake();
  assert.equal(layoutMoving(board()),false);
  assert.equal(board().time,Date.now());
  assert.equal(trainForDriver(board(),c.id).target,0);
  assert.deepEqual(trainForDriver(board(),b.id),parked);
  sockets.splice(1,2);
  wake();
  assert.equal(board().driver,a.id);
  assert.equal(board().trains.length,1);
  assert.equal(board().trains[0].driver,null);
  assert.deepEqual(a.ws.last.layout.trains,board().trains);
  assert.deepEqual(checkpoint().trains,board().trains);
  assert.ok(!worker.tableTimer);
});
