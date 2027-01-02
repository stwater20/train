// node --test tools/test_play_private_room.mjs
import assert from 'node:assert/strict';
import module from 'node:module';
import test from 'node:test';
import {World} from '../live/play/world.mjs';
import {encodeBlueprint} from '../live/play/blueprint.mjs';
import {layoutMoving,trainForDriver} from '../live/play/layout.mjs';

const layout=(action,data)=>({type:'layout',action,...data});
test('legacy public clients cannot expand or import N3 and a private room has no map actions',()=>{
  const room=new World({}, {privateRoom:true}),map=new World({});
  let event;
  const receive=m=>{if(m.type!=='state')event=m;};
  const host=room.join(receive),seat=event.key;
  assert.equal(event.privateRoom,true);
  assert.equal(room.join(receive,seat),host);
  assert.ok(event.privateRoom&&event.resumed);
  for(const action of [{type:'visit',station:'6050'},{type:'drive',sys:'thsr',from:'0990',to:'1070'},
    layout('join',{v:3})]){
    room.send(host,action);
    assert.equal(event.type,'error');
  }
  assert.equal(room.layout,null);
  assert.equal(room.cars.size,0);
  assert.ok(!room.players.get(host).stop);
  room.send(host,layout('join',{v:4}));
  const expand=layout('expand',{revision:0,rows:12,loop:true});
  room.send(host,expand);
  const code=encodeBlueprint(room.layout);
  assert.ok(code.startsWith('N3'));
  const sender=map.join(receive);
  assert.ok(!('privateRoom' in event));
  map.send(sender,layout('join',{v:4}));
  for(const message of [expand,layout('restore',{revision:0,code})]){
    map.send(sender,message);
    assert.equal(event.type,'error');
    assert.equal(map.layout.tiles.length,96);
    assert.equal(map.layout.revision,0);
  }
  room.send(host,layout('leave'));
  assert.equal(room.layout.driver,null);
  assert.equal(room.layout.people.length,0);
  const next=room.join(receive);
  room.send(next,layout('join',{v:4}));
  assert.equal(room.layout.driver,next);
  assert.equal(encodeBlueprint(room.layout),code);
  map.send(sender,layout('leave'));
  assert.equal(map.layout,null);
});

const workerOpts={skip:!module.registerHooks&&'Node 22.15+ needed for the Worker import map'};
async function fixture(t){
  const hook=module.registerHooks({resolve(id,ctx,next){
    const found=next(id,ctx);
    return id.endsWith('net.json')?{...found,importAttributes:{type:'json'}}:found;
  }});
  let RailWorld;
  try{({RailWorld}=await import('../workers/rail-play/worker.js'));}
  finally{hook.deregister();}
  t.mock.timers.enable({apis:['setTimeout','Date'],now:1800000000000});
  const sockets=new Set(),records=new Map();
  const ctx={getWebSockets:()=>[...sockets].reverse(),getWebSocketAutoResponseTimestamp:()=>new Date(),
    storage:{put:(k,v)=>records.set(k,structuredClone(v)),delete:k=>records.delete(k)}};
  let worker;
  function wake(){
    clearTimeout(worker?.held);
    clearTimeout(worker?.tableTimer);
    t.mock.timers.tick(600000);
    worker=Object.assign(Object.create(RailWorld.prototype),{
      ctx,world:new World({}),clients:new Map(),sockets:new Map(),parked:new Set()
    });
    worker.restore(ctx,structuredClone(records));
  }
  function join(){
    const ws={send(raw){this.last=JSON.parse(raw);},close(){sockets.delete(this);},
      serializeAttachment(data){this.data=structuredClone(data);},
      deserializeAttachment(){return structuredClone(this.data);}};
    sockets.add(ws);
    const id=worker.world.join(m=>worker.send(ws,m));
    worker.clients.set(ws,{id,seen:Date.now()});
    worker.sockets.set(id,ws);
    const edit=(action,data)=>{
      ws.last=null;
      worker.webSocketMessage(ws,JSON.stringify(layout(action,data)));
      assert.equal(ws.last?.type,'layout',action+' '+ws.last?.message);
    };
    edit('join',{v:4});
    return {id,edit,ws,close:()=>worker.webSocketClose(ws)};
  }
  wake();
  worker.world.privateRoom=true;
  return {records,wake,join,sockets,world:()=>worker.world,board:()=>worker.world.layout,
    snapshot:()=>records.get('trip:room')};
}

test('an untouched invitation creates no permanent record even across hibernation',workerOpts,async t=>{
  const {records,wake,join,world,board}=await fixture(t);
  const a=join(),b=join();
  assert.equal(records.size,0);
  wake();
  assert.ok(world().privateRoom);
  assert.equal(board().driver,a.id);
  a.edit('release');
  b.edit('claim');
  wake();
  assert.equal(board().driver,b.id);
  b.close();a.close();
  t.mock.timers.tick(60000);
  assert.equal(records.size,0);
});

test('only shared equipment survives a cold restart, while live sockets keep their own cars',workerOpts,async t=>{
  const {records,wake,join,sockets,board,snapshot}=await fixture(t);
  const a=join(),b=join(),c=join();
  for(const rows of [12,16,20])b.edit('expand',{revision:board().revision,rows,loop:true});
  a.edit('decor',{index:239,kind:'trees',expected:null});
  b.edit('track',{index:0,tile:'NS',expected:0});
  b.edit('spawn',{index:17,engine:'steam',private:false});
  b.edit('place',{index:19});
  b.edit('reverse');
  b.edit('consist',{consist:['steam','tank']});
  c.edit('double');
  c.edit('spawn',{index:66,engine:'diesel'});
  assert.equal(snapshot().trains.length,1);
  assert.equal(records.size,1);
  for(const {id,ws} of [a,b,c]){
    const storage=JSON.stringify(snapshot());
    for(const personal of [id,ws.data.player.name,ws.data.player.key])assert.ok(!storage.includes(personal));
  }
  assert.equal(snapshot().driver,null);
  assert.equal(snapshot().trains[0].driver,null);
  wake();
  assert.ok(trainForDriver(board(),c.id).private);
  assert.equal(trainForDriver(board(),b.id).index,19);
  a.edit('power',{level:2});
  const original=snapshot();
  t.mock.timers.tick(2000);
  assert.equal(snapshot(),original,'motion alone must not write every second');
  assert.ok(board().speed>0);
  a.close();
  const {index,progress}=board();
  assert.equal(snapshot().index,index);
  assert.equal(snapshot().progress,progress);
  sockets.clear(); // No close callbacks for b and c.
  wake();
  const l=board();
  assert.equal(l.people.length,0);
  assert.equal(l.driver,null);
  assert.ok(!layoutMoving(l));
  assert.equal(l.trains.length,1);
  assert.equal(l.trains[0].driver,null);
  assert.equal(l.trains[0].index,19);
  assert.ok(l.trains[0].reverse);
  assert.deepEqual(l.trains[0].consist,['steam','tank']);
  assert.equal(l.index,index);
  assert.equal(l.progress,progress);
  assert.equal(l.tiles.length,240);
  assert.equal(l.tiles[0],'NS');
  assert.equal(l.decor[239],'trees');
  const next=join();
  assert.equal(board().driver,next.id);
  const code=encodeBlueprint(board());
  assert.ok(code.startsWith('N3')&&code.length>512);
  next.edit('restore',{revision:board().revision,code});
  assert.equal(encodeBlueprint(board()),code);
});

test('two twelve-car trains brake, resume and survive private room hibernation with their owners',workerOpts,async t=>{
  const {wake,join,sockets,board,snapshot}=await fixture(t);
  const a=join(),b=join();
  const passenger=['electric',...Array(11).fill('coach')];
  const freight=['steam',...Array(11).fill('container')];
  a.edit('consist',{consist:passenger});
  b.edit('spawn',{index:22,consist:freight,private:true});
  for(const client of [a,b]){
    assert.deepEqual(client.ws.last.layout.consist,passenger);
    assert.deepEqual(client.ws.last.layout.trains[0].consist,freight);
  }
  assert.equal(snapshot().trains.length,0);
  assert.deepEqual(snapshot().consist,passenger);
  b.edit('power',{level:3});
  t.mock.timers.tick(12000);
  assert.equal(board().trains[0].waiting,'train');
  assert.equal(board().trains[0].speed,0);
  a.edit('power',{level:3});
  t.mock.timers.tick(2000);
  assert.ok(board().trains[0].speed>0);
  for(const c of [a,b])c.edit('power',{level:0});
  t.mock.timers.tick(2000);
  wake();
  assert.deepEqual(trainForDriver(board(),a.id).consist,passenger);
  assert.deepEqual(trainForDriver(board(),b.id).consist,freight);
  sockets.clear();
  wake();
  assert.deepEqual(board().consist,passenger);
  assert.equal(board().trains.length,0);
  const visitor=join();
  assert.deepEqual(visitor.ws.last.layout.consist,passenger);
});

test('the last disconnect parks automation, the first returning driver takes the controls',workerOpts,async t=>{
  const {wake,board,join,snapshot}=await fixture(t);
  const a=join();
  a.edit('double');
  a.edit('auto',{index:66});
  t.mock.timers.tick(2000);
  assert.ok(board().auto.speed>0);
  a.close();
  assert.ok(!layoutMoving(board())&&!layoutMoving(snapshot()));
  const parked=structuredClone(snapshot().auto);
  wake();
  assert.deepEqual(board().auto,parked);
  assert.equal(board().driver,null);
  assert.ok(!layoutMoving(board()));
  const b=join();
  assert.equal(board().driver,b.id);
  assert.equal(board().level,0);
  assert.ok(board().auto.level>0);
});

test('current clients can extend public tables together without replacing the public map',()=>{
  const map=new World({});
  let event;
  const receive=m=>{if(m.type!=='state')event=m;};
  const a=map.join(receive),b=map.join(receive);
  for(const id of [a,b])map.send(id,layout('join',{v:4,maxRows:40}));
  for(let rows=12;rows<=40;rows+=4){
    map.send(b,layout('expand',{rows,loop:true,revision:map.layout.revision}));
    assert.equal(event.layout.tiles.length,rows*12);
  }
  map.send(a,layout('leave'));map.send(b,layout('leave'));
  assert.equal(map.layout,null);
});
