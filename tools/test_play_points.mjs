// node --test tools/test_play_points.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import module from 'node:module';
import {World} from '../live/play/world.mjs';
import {TILES,TURNOUTS,activeRail,advanceLayout,createLayout,editLayout,layoutPose,layoutPoses,
  occupied,predictLayout,sidingPlan,sidingReason,tileLength,tilePose} from '../live/play/layout.mjs';

const near=(a,b,epsilon=1e-7)=>assert.ok(Math.abs(a-b)<epsilon,a+' ≈ '+b);
function table(t){
  let now=1800000000000;
  t.mock.method(Date,'now',()=>now);
  const world=new World({});
  const wait=ms=>{now+=ms;world.tick();};
  function connect(v=2,key){
    const inbox=[];
    const id=world.join(m=>inbox.push(structuredClone(m)),key);
    const send=(action,fields)=>world.send(id,{type:'layout',action,...fields});
    const last=type=>inbox.findLast(m=>m.type===type);
    const l=()=>last('layout')?.layout;
    const edit=(action,fields)=>{
      send(action,fields);
      assert.equal(inbox.at(-1).type,'layout',inbox.at(-1).message);
      return l();
    };
    const deny=(action,fields)=>{
      send(action,fields);
      assert.equal(inbox.at(-1).type,'error',action+' must be refused');
    };
    const join=()=>edit('join',v?{v}:{});
    if(!key)join();
    return {id,edit,deny,last,l,join,key:last('hello').key};
  }
  const host=connect(),guest=connect();
  return {world,host,guest,connect,wait};
}

test('eight turnouts, both selections, both directions: a disconnected branch cannot be entered',()=>{
  assert.equal(TILES.length,6);
  assert.equal(new Set(TURNOUTS).size,8);
  const steps={N:-12,E:1,S:12,W:-1},opposite={N:'S',E:'W',S:'N',W:'E'};
  for(const points of TURNOUTS)for(const side of [0,1]){
    const tile=points.slice(0,3)+side;
    const rail=activeRail(tile);
    assert.ok(TILES.includes(rail)&&rail.includes(points[0])&&rail.includes(points[1+side]));
    near(tileLength(tile),side?Math.PI/4:1);
    const index=42;
    for(const edge of tile.slice(0,3)){
      const l=createLayout(0);
      l.tiles.fill(0);
      l.tiles[index]=tile;
      l.index=index+steps[edge];
      l.tiles[l.index]='NS'.includes(edge)?'NS':'EW';
      l.exit=opposite[edge];
      const pose=layoutPose(l,.51);
      if(!rail.includes(edge)){
        assert.equal(pose,null);
        assert.equal(tilePose(index,tile,0,edge),null);
        l.level=3;
        advanceLayout(l,5000);
        assert.ok(l.blocked&&!l.speed&&!l.target);
        near(l.progress,.73);
        assert.equal(editLayout(l,'b',{action:'switch',index,expected:tile}),undefined);
        assert.ok(!l.blocked&&layoutPose(l,.28));
      }else{
        const exit=rail.replace(edge,'');
        assert.deepEqual(tilePose(index,tile,.01,exit),tilePose(index,rail,.01,exit));
        near(pose.x,tilePose(index,rail,.01,exit).x);
        near(pose.z,tilePose(index,rail,.01,exit).z);
        assert.ok(layoutPose(l,-.28));
      }
    }
  }
});

test('siding preview is pure, construction is atomic and linked switches lock under every car',t=>{
  const {host,guest}=table(t);
  const demo=host.l(),saved=structuredClone(demo);
  assert.equal(demo.tiles.filter(Boolean).length,28);
  const plan=sidingPlan(demo);
  assert.deepEqual(plan.map(p=>p.index),[15,20,27,28,29,30,31,32]);
  assert.equal(sidingReason(demo),'');
  assert.deepEqual(demo,saved);
  host.edit('place',{index:16});
  assert.ok(occupied(guest.l(),15)&&sidingReason(guest.l()));
  guest.deny('siding',{revision:0});
  host.edit('place',{index:79});
  host.edit('track',{index:28,tile:'EW',expected:0});
  guest.deny('siding',{revision:1});
  guest.edit('track',{index:28,tile:0,expected:'EW'});
  guest.deny('siding',{revision:0});
  guest.edit('track',{index:5,tile:'SNE0',expected:0});
  const l=guest.edit('siding',{revision:3});
  assert.equal(l.tiles[5],'SNE0');
  assert.ok(l.siding);
  for(const {index,tile} of plan)assert.equal(l.tiles[index],tile);
  assert.match(sidingReason(l),/已安裝/);
  guest.deny('siding',{revision:l.revision});
  guest.edit('switch',{index:15,expected:'WES0'});
  assert.equal(host.l().tiles[20],'EWS1');
  host.deny('switch',{index:20,expected:'EWS0'});
  host.edit('place',{index:15});
  guest.deny('switch',{index:15,expected:'WES1'});
  guest.deny('switch',{index:20,expected:'EWS1'});
  guest.deny('track',{index:20,expected:'EWS1',tile:'EWS0'});
  host.edit('place',{index:79});
  guest.edit('switch',{index:20,expected:'EWS1'});
  assert.equal(host.l().tiles[15],'WES0');
  guest.edit('track',{index:15,tile:'EW',expected:'WES0'});
  assert.ok(!host.l().siding);
  guest.edit('track',{index:15,tile:'WES0',expected:'EW'});
  guest.edit('switch',{index:20,expected:'EWS0'});
  assert.equal(host.l().tiles[15],'WES0');
  assert.equal(host.l().tiles[20],'EWS1');
});

test('track and sensor edits enforce a single pickup on physical straight track',t=>{
  const {guest}=table(t);
  for(const tile of ['NE0','NSN0','WEN2','WES','WE','__proto__',1,null]){
    assert.equal(activeRail(tile),0);
    guest.deny('track',{index:5,tile,expected:0});
  }
  guest.deny('switch',{index:15,expected:'EW'});
  for(const index of ['19',-1,96,null,13,42])guest.deny('sensor',{index,expected:null});
  guest.deny('sensor',{index:15});
  guest.edit('sensor',{index:15,expected:null});
  guest.deny('siding',{revision:1});
  guest.deny('sensor',{index:16,expected:null});
  guest.edit('sensor',{index:16,expected:15});
  guest.edit('siding',{revision:2});
  guest.deny('sensor',{index:15,expected:16});
  assert.equal(guest.edit('sensor',{index:16,expected:16}).sensor,null);
  guest.edit('sensor',{index:29,expected:null});
  assert.equal(guest.edit('track',{index:29,tile:0,expected:'EW'}).sensor,null);
});

test('only the driver controls the dial and stationary rolling stock, old gears stay usable',t=>{
  const {host,guest,wait}=table(t);
  guest.deny('throttle',{speed:43});
  guest.deny('stock',{freight:true});
  for(const speed of [undefined,NaN,Infinity,null,{},-1,'43',43.2,87])host.deny('throttle',{speed});
  host.deny('stock',{freight:1});
  assert.equal(host.edit('stock',{freight:true}).freight,true);
  for(const speed of [1,26,43,54,74,86]){
    host.edit('throttle',{speed});
    host.deny('stock',{freight:false});
    wait(2000);
    near(guest.l().speed*40,speed);
    assert.equal(guest.l().target,speed);
  }
  for(const level of [3,2,1,0]){
    host.edit('power',{level});
    wait(2000);
    assert.equal(guest.l().target,[0,26,54,86][level]);
    near(guest.l().speed*40,guest.l().target);
  }
  assert.equal(host.edit('stock',{freight:false}).freight,false);
});

test('a siding pickup brakes at its exact centre for four seconds then accelerates without input',t=>{
  const {world,host,guest,wait}=table(t);
  guest.edit('siding',{revision:0});
  guest.edit('switch',{index:15,expected:'WES0'});
  guest.edit('sensor',{index:29,expected:null});
  host.edit('place',{index:14});
  const start=host.edit('throttle',{speed:43});
  // 0.5 straight, two quarter circles, a full straight then another 0.5.
  const speed=43/40;
  const arrival=start.time+1000*((2+Math.PI/2)/speed+speed/2*(1/1.55+1/3.6));
  wait(3000);
  const before=guest.l();
  const predicted=predictLayout(before,arrival+100);
  near(predicted.speed,0);
  near(predicted.progress,.5);
  wait(1000);
  const l=guest.l();
  assert.deepEqual(l,host.l());
  assert.equal(l.index,29);
  near(l.progress,.5);
  assert.equal(l.speed,0);
  assert.equal(l.target,43);
  assert.ok(world.moving);
  near(l.dwellUntil,arrival+4000,.001);
  host.deny('stock',{freight:true});
  wait(3000);
  near(guest.l().progress,.5);
  const justLeft=predictLayout(guest.l(),l.dwellUntil+100);
  near(justLeft.speed,.155);
  assert.equal(justLeft.dwellUntil,0);
  wait(1000);
  assert.equal(guest.l().dwellUntil,0);
  assert.ok(guest.l().speed>0);
  wait(4000);
  assert.ok([20,21,22].includes(guest.l().index)&&!guest.l().blocked);
});

test('manual braking or loss of the driver cancels a pending departure',t=>{
  const {host,guest,world,wait}=table(t);
  guest.edit('sensor',{index:81,expected:null});
  for(const end of ['power','throttle','release','disconnect']){
    host.edit('place',{index:79});
    host.edit('throttle',{speed:86});
    wait(2000);
    assert.ok(guest.l().dwellUntil);
    if(end==='disconnect')world.drop(host.id);
    else host.edit(end,{speed:0,level:0});
    const stopped=guest.l();
    assert.equal(stopped.dwellUntil,0);
    assert.equal(stopped.target,0);
    assert.equal(world.moving,false);
    wait(8000);
    near(world.layout.progress,.5);
    if(end==='release')host.edit('claim');
  }
});

test('reversing stops the leading coach and long updates agree with short browser frames',()=>{
  for(const reverse of [false,true])for(const target of [1,40,86]){
    const l={...createLayout(0),sensor:reverse?76:81,reverse,level:1,target};
    const frames=structuredClone(l);
    if(target===86){
      const atStop=predictLayout(l,2000);
      const lead=layoutPoses(atStop)[reverse?2:0];
      near(lead.x,atStop.sensor%12);
      near(lead.z,6);
      assert.ok(atStop.dwellUntil>2000);
    }
    advanceLayout(l,135000);
    for(let t=15;t<=135000;t+=15)advanceLayout(frames,t);
    near(layoutPose(l).x,layoutPose(frames).x);
    near(layoutPose(l).z,layoutPose(frames).z);
    near(l.dwellUntil,frames.dwellUntil);
    near(l.speed,frames.speed);
  }
});

test('legacy and resumed clients never see turnout codes before advertising v2',t=>{
  const {host,guest,connect}=table(t);
  const old=connect(0);
  guest.edit('siding',{revision:0});
  assert.deepEqual(old.l().tiles,host.l().tiles.map(activeRail));
  old.deny('track',{index:15,expected:'EW',tile:0});
  guest.edit('switch',{index:15,expected:'WES0'});
  assert.equal(old.l().tiles[15],'SW');
  old.edit('track',{index:5,tile:'NS',expected:0});
  assert.equal(host.l().tiles[5],'NS');
  const back=connect(2,guest.key);
  assert.ok(back.l().tiles.every(tile=>tile===0||TILES.includes(tile)));
  back.join();
  assert.deepEqual(back.l(),host.l());
  assert.equal(back.l().tiles[20],'EWS1');
});

test('a Worker checkpoint retains track, pairs, pickup and stock but cannot restart unattended',
  {skip:!module.registerHooks&&'Node 22.15+ needed for the Worker import map'},async t=>{
  const hook=module.registerHooks({resolve(id,ctx,next){
    const found=next(id,ctx);
    return id.endsWith('net.json')?{...found,importAttributes:{type:'json'}}:found;
  }});
  let RailWorld;
  try{({RailWorld}=await import('../workers/rail-play/worker.js'));}
  finally{hook.deregister();}
  const {world,host,guest,wait}=table(t);
  host.edit('stock',{freight:true});
  guest.edit('siding',{revision:0});
  guest.edit('switch',{index:15,expected:'WES0'});
  guest.edit('sensor',{index:81,expected:null});
  host.edit('throttle',{speed:86});
  wait(2000);
  assert.ok(world.layout.dwellUntil);
  const store=new Map();
  const ctx={storage:{put:(key,value)=>store.set(key,structuredClone(value)),delete:key=>store.delete(key)},
    getWebSockets:()=>[...world.players.values()].map(player=>({serializeAttachment(){},
      deserializeAttachment:()=>({player:structuredClone(player),seen:Date.now()})}))};
  const worker=Object.assign(Object.create(RailWorld.prototype),{world,ctx});
  worker.scheduleLayout();
  clearTimeout(worker.tableTimer);
  const wake=Object.assign(Object.create(RailWorld.prototype),{
    ctx,world:new World({}),clients:new Map(),sockets:new Map(),parked:new Set()
  });
  wake.restore(ctx,store);
  const l=wake.world.layout;
  assert.equal(l.driver,host.id);
  assert.ok(l.freight&&l.siding);
  assert.equal(l.sensor,81);
  assert.equal(l.tiles[15],'WES1');
  assert.equal(l.tiles[20],'EWS1');
  assert.ok(!l.level&&!l.speed&&!l.target&&!l.dwellUntil&&!wake.tableTimer);
});
