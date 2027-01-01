// Integration tests for public train summaries, private movement messages and rematches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World, accepting } from '../live/play/world.mjs';

function setup(t,mode,length=50){
  let now=1800000000000;
  t.mock.method(Date,'now',()=>now);
  const world=new World({route:()=>({length})});
  const wait=ms=>{now+=ms;world.tick();};
  const connect=key=>{
    const msgs=[],id=world.join(event=>msgs.push(structuredClone(event)),key);
    const send=(type,data)=>world.send(id,{type,...data});
    const last=type=>msgs.findLast(m=>m.type===type);
    const train=()=>last('state').trains[0];
    const self=()=>train().people.find(p=>p.id===id);
    return {msgs,id,last,send,train,self};
  };
  const host=connect();
  host.send('drive',{sys:'tra',from:'a',to:'b',mode,gather:true});
  const board=()=>{
    const guest=connect();
    guest.send('board',{id:host.train().id});
    return guest;
  };
  return {world,host,wait,connect,board};
}
const walk=seq=>({seq,yaw:0,forward:1,right:0,dt:.2,run:true});
for(const mode of ['rush','versus','hide','survival']){
  test(mode+' starts when the host is ready, freezes countdown and rotates a full crew into a new round',t=>{
    const {host,world,wait,board}=setup(t,mode);
    const initial=host.train().id;
    assert.equal(world.moving,false);
    const a=board(),b=board(),c=board(),late=board();
    assert.match(late.last('error').message,/客滿/);
    assert.equal(late.train().people,undefined);
    assert.equal(late.train().shift,undefined);
    assert.equal(late.train().closed,true);
    assert.equal(accepting(world.players.get(host.id).train,4),false);
    a.send('begin');
    assert.ok(host.train().gather);
    wait(20000);
    host.send('begin');
    assert.equal(world.moving,true);
    assert.equal(host.train().gather,false);
    a.send('move',walk(1));
    wait(1400);
    assert.equal(a.self().seq,0);
    wait(1700);
    a.send('move',walk(2));wait(200);
    assert.equal(a.self().seq,2);
    host.send('pace',{pace:12});host.send('place',{mode:'cab'});
    host.send('power',{level:0});
    wait(18000);
    assert.equal(host.train().arrived,false,'the real journey must not override the party duration');
    assert.equal(host.train().pace,1);
    assert.equal(host.self().mode,'walk');
    wait(75000);
    assert.equal(world.moving,false);
    assert.equal(host.train().shift.finished,true);
    for(const voter of [a,b,c,a])voter.send('return');
    assert.deepEqual(host.train().shift.votes,[a.id,b.id,c.id]);
    host.send('return');
    assert.notEqual(host.train().id,initial);
    assert.equal(world.cars.size,1);
    assert.equal(host.train().shift.round,2);
    assert.equal(host.train().shift.votes.length,0);
    for(const p of [a,b,c]){
      assert.equal(p.train().id,host.train().id);
      assert.equal(p.self().seq,0);
      assert.equal(p.train().shift.finished,false);
    }
    if(mode==='hide')assert.ok(a.self().seeker);
  });
}
test('hide conceals motion packets, crouching changes discovery and capture range, moving reveals again',t=>{
  const {host,wait,board}=setup(t,'hide');
  const b=board();host.send('begin');wait(3100);
  b.send('move',walk(1));
  assert.equal(host.last('person'),undefined);
  assert.ok(host.self().frozen);
  b.send('shift',{action:'brace'});
  assert.deepEqual(host.last('shift').people.map(p=>p.id),[host.id]);
  wait(10000);
  assert.equal(host.train().people.length,1);
  assert.ok(b.self().braced);
  assert.ok(board().last('error'));
  b.send('move',{...walk(2),forward:-1});
  assert.equal(host.last('person').person.braced,false);
  wait(200);
  assert.equal(host.train().people.length,2);
  b.send('shift',{action:'brace'});
  for(let i=1;i<=2;i++){wait(220);host.send('move',walk(i));}
  wait(200);
  assert.equal(host.train().people.length,2);
  host.send('shift',{action:'tag'});
  assert.equal(host.train().shift.finished,false);
  host.send('move',walk(3));wait(220);
  host.send('shift',{action:'tag'});
  assert.equal(b.train().shift.winner,0);
  assert.equal(b.train().shift.finished,true);
});
test('lobby transfer, reconnect, late boarding and vote after teammate departure',t=>{
  const {world,host,wait,board,connect}=setup(t,'rush');
  const a=board();
  host.send('leave');
  assert.equal(a.train().driver,a.id);
  a.send('begin');wait(3600);
  const b=board();
  world.drop(b.id);wait(2400);
  const online=connect(b.last('hello').key);
  assert.ok(online.last('hello').resumed);
  assert.equal(online.train().id,a.train().id);
  wait(90000);
  a.send('return');
  online.send('leave');
  assert.equal(a.train().shift.round,2);
  assert.equal(a.train().riders.length,0);
});
