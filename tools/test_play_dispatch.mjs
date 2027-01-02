// node --test tools/test_play_dispatch.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';
import {World} from '../live/play/world.mjs';
import {advanceLayout,autoIndex,autoLayout,BRIDGE_HEIGHT,CAR_SPACING,createLayout,
  doublePlan,doubleReason,editLayout,layoutMoving,layoutPose,layoutPoses,makeAuto,MAX_CARS,
  occupied,predictLayout,releaseLayout,signalRed,sidingReason,validateLayout} from '../live/play/layout.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≈ '+b);
function setup(){
  const l={...createLayout(0),driver:'a'};
  const send=(action,data,id='a')=>{
    const reason=editLayout(l,id,{action,...data});
    assert.equal(reason,undefined,action+' '+reason);
    assert.equal(validateLayout(l),'');
  };
  const deny=(action,data,id='a')=>{
    const before=structuredClone(l);
    assert.ok(editLayout(l,id,{action,...data}),action+' must be refused');
    assert.deepEqual(l,before,'partial changes from refused '+action);
  };
  const wait=ms=>advanceLayout(l,l.time+ms);
  return {l,send,deny,wait};
}

test('manual consists validate engine and rolling stock, including in reverse',()=>{
  const {l,send,deny,wait}=setup();
  for(const consist of [[],null,'steam',['tank'],['electric','steam'],['diesel','invalid'],
    ['electric',...Array(MAX_CARS).fill('coach')]])deny('consist',{consist});
  deny('consist',{consist:['steam']},'guest');
  send('consist',{consist:['steam','coach','tank','container','coach']});
  assert.ok(l.freight);
  assert.equal(layoutPoses(l).length,5);
  assert.ok(occupied(l,76));
  deny('track',{index:76,tile:0,expected:'EW'},'guest');
  send('track',{index:75,tile:0,expected:'EW'},'guest');
  send('reverse');
  send('throttle',{speed:86});
  deny('consist',{consist:['steam']});
  wait(4000);
  assert.ok(l.blocked);
  near(layoutPoses(l).at(-1).x,3.5+.27);
  send('consist',{consist:['diesel']});
  assert.equal(layoutPoses(l).length,1);
  assert.equal(l.freight,false);
  send('stock',{freight:true});
  assert.deepEqual(l.consist,['diesel','container','tank']);
});

test('a twelve-car train protects the rear beyond a bend and stops tail first at a gap',()=>{
  const {l,send,deny,wait}=setup();
  const consist=['electric',...Array(11).fill('coach')];
  send('consist',{consist});
  assert.equal(MAX_CARS,12);
  assert.equal(layoutPoses(l).filter(Boolean).length,12);
  assert.ok(occupied(l,61));
  deny('track',{index:61,tile:0,expected:'NS'},'guest');
  send('track',{index:49,tile:0,expected:'NS'},'guest');
  send('reverse');
  send('power',{level:3});
  wait(3000);
  assert.equal(l.speed,0);
  assert.ok(l.blocked);
  near(layoutPoses(l).at(-1).z,4.5+.27);
  send('consist',{consist:consist.slice(0,6)});
  assert.ok(!l.blocked);
  assert.ok(!occupied(l,61));
  send('track',{index:61,tile:0,expected:'NS'},'guest');
  deny('consist',{consist});
  send('reverse');
  send('power',{level:3});
  wait(1700);
  assert.ok(l.speed>0);
  deny('consist',{consist});
});

test('a short circuit cannot put a sixth car over the engine, or accept a failed seat swap',()=>{
  const {l,send,deny}=setup();
  const short=['steam',...Array(4).fill('coach')],long=[...short,'tank'];
  for(const [index,tile] of [[39,'ES'],[40,'SW'],[51,'NE'],[52,'WN']])
    send('track',{index,tile,expected:0});
  deny('spawn',{index:39,consist:long,swap:true});
  send('consist',{consist:long});
  deny('place',{index:39});
  send('consist',{consist:short});
  send('place',{index:39});
  deny('consist',{consist:long});
  assert.ok(validateLayout({...l,consist:long}));
  send('consist',{consist:['steam']});
  assert.equal(layoutPoses(l).length,1);
});

test('long placement chooses the side that fits the entire train and keeps the tail on the rail',()=>{
  const {l,send,deny}=setup();
  const consist=['diesel',...Array(11).fill('tank')];
  for(let i=0;i<7;i++)send('track',{index:i,tile:'EW',expected:0});
  send('consist',{consist});
  deny('place',{index:0});
  send('track',{index:7,tile:'EW',expected:0});
  send('place',{index:0});
  assert.equal(l.exit,'W');
  assert.ok(layoutPoses(l).every(Boolean));
  deny('track',{index:7,tile:0,expected:'EW'},'guest');
  send('place',{index:7});
  assert.equal(l.exit,'E');
  deny('track',{index:0,tile:0,expected:'EW'},'guest');
});

test('a following train brakes behind the last coach, starts again and cannot be placed over another car',()=>{
  const {l,send,deny,wait}=setup();
  deny('auto',{index:79});
  deny('auto',{index:80});
  deny('auto',{index:76},'guest');
  send('auto',{index:76});
  assert.equal(l.auto.tiles,undefined);
  assert.equal(autoIndex(l),-1);
  assert.ok(layoutMoving(l));
  deny('auto',{index:18});
  deny('autoOff',{},'guest');
  wait(3000);
  assert.equal(l.auto.waiting,'train');
  assert.equal(l.auto.speed,0);
  assert.equal(layoutMoving(l),false);
  near(layoutPose(autoLayout(l)).x,7-2*CAR_SPACING-.8);
  deny('place',{index:l.auto.index});
  deny('track',{index:l.auto.index,tile:0,expected:'EW'});
  deny('consist',{consist:['electric','coach','coach','coach']});
  send('power',{level:3});
  wait(1000);
  assert.ok(l.auto.speed>0&&!l.auto.waiting);
  send('autoOff');
  assert.equal(autoLayout(l),null);
});

test('opposing traffic stops on a bend without passing through a train, removing the block lets the driver continue',()=>{
  const {l,send,wait}=setup();
  send('auto',{index:20});
  send('reverse');
  send('throttle',{speed:86});
  for(let i=0;i<150;i++){
    wait(100);
    assert.equal(validateLayout(l),'');
  }
  assert.equal(l.waiting,'train');
  assert.equal(l.auto.waiting,'train');
  assert.equal(l.speed+l.auto.speed,0);
  assert.equal(layoutMoving(l),false);
  send('autoOff');
  assert.ok(layoutMoving(l));
  wait(500);
  assert.ok(l.speed>0);
});

test('red signals override an automatic train, release restores power, and automatic lamps follow occupancy',()=>{
  const {l,send,deny,wait}=setup();
  deny('signal',{index:4});
  deny('signal',{index:13});
  send('signal',{index:79},'guest');
  assert.equal(l.signals[79],'auto');
  assert.ok(signalRed(l,79));
  send('signal',{index:81},'guest');
  assert.ok(!signalRed(l,81));
  send('signal',{index:81},'guest');
  send('power',{level:3});
  wait(4000);
  assert.ok(signalRed(l,81));
  assert.equal(l.waiting,'signal');
  assert.equal(l.speed,0);
  near(layoutPose(l).x,9-.34);
  assert.equal(l.target,86);
  assert.ok(signalRed(l,79),'tail coach still occupies the signal tile');
  send('signal',{index:81},'guest');
  assert.ok(!signalRed(l,81)&&layoutMoving(l));
  wait(800);
  assert.ok(l.speed>0&&!signalRed(l,79));
  send('power',{level:0});
  wait(1000);
  send('double');
  send('auto',{index:66});
  send('signal',{index:68});
  send('signal',{index:68});
  wait(5000);
  assert.equal(l.auto.waiting,'signal');
  near(layoutPose(autoLayout(l)).x,8-.34);
  send('signal',{index:68});
  wait(600);
  assert.ok(l.auto.speed>0&&!l.auto.waiting);
});

test('independent circuits keep moving in parallel, prediction is pure, disconnect parks both',()=>{
  const {l,send,deny,wait}=setup();
  assert.ok(autoIndex(l)>=0);
  assert.equal(doubleReason(l),'');
  assert.equal(doublePlan().length,20);
  deny('double',{revision:1});
  send('double',{revision:0},'guest');
  assert.equal(l.tiles.filter(Boolean).length,48);
  assert.ok(doubleReason(l)&&sidingReason(l));
  deny('double');
  assert.equal(autoIndex(l),66);
  send('auto',{index:66});
  send('throttle',{speed:69});
  const initial=structuredClone(l),future=predictLayout(l,1400);
  assert.deepEqual(l,initial);
  wait(1400);
  assert.deepEqual(l,future);
  for(let i=0;i<120;i++){
    wait(1000);
    assert.equal(validateLayout(l),'');
    assert.ok(l.speed>0&&l.auto.speed>0&&!l.blocked&&!l.auto.blocked);
  }
  releaseLayout(l);
  assert.ok(!layoutMoving(l));
  assert.equal(l.target+l.speed+l.auto.target+l.auto.speed,0);
  const parked=layoutPoses(autoLayout(l));
  wait(20000);
  assert.deepEqual(layoutPoses(autoLayout(l)),parked);
  send('claim',{},'guest');
  assert.ok(layoutMoving(l));
  wait(1000);
  assert.equal(l.auto.speed,1);
});

test('bridge ramps use the direction of travel and reserve the entire footprint',()=>{
  const {l,send,deny}=setup();
  deny('structure',{index:14,kind:'bridge'});
  deny('structure',{index:0,kind:'unknown'});
  send('structure',{index:17,kind:'bridge'},'guest');
  deny('structure',{index:16,kind:'tunnel'});
  deny('structure',{index:19,kind:'bridge'});
  deny('track',{index:18,tile:0,expected:'EW'});
  send('place',{index:17});
  near(layoutPose(l).y,BRIDGE_HEIGHT);
  near(layoutPose(l,-1).y,BRIDGE_HEIGHT/2);
  near(layoutPose(l,1).y,BRIDGE_HEIGHT/2);
  assert.ok(layoutPose(l,-1).pitch>0&&layoutPose(l,1).pitch<0);
  send('structure',{index:17,kind:''});
  send('structure',{index:16,kind:'tunnel'});
  send('structure',{index:37,kind:'bridge'});
  send('place',{index:37});
  near(layoutPose(l).y,BRIDGE_HEIGHT);
  near(layoutPose(l,.75).y,BRIDGE_HEIGHT*.75);
  for(const index of [11,12])send('track',{index,tile:'EW',expected:0});
  deny('structure',{index:11,kind:'bridge'});
});

test('turntable rotates an empty rail or a stationary uncoupled engine only',()=>{
  const {l,send,deny}=setup();
  send('structure',{index:79,kind:'turntable'});
  deny('sensor',{index:79,expected:null});
  deny('signal',{index:79});
  deny('rotate',{index:79});
  send('consist',{consist:['steam']});
  send('throttle',{speed:12});
  deny('rotate',{index:79});
  send('throttle',{speed:0});
  for(const exit of ['S','W','N','E']){
    send('rotate',{index:79});
    assert.equal(l.exit,exit);
    assert.equal(l.tiles[79],'NS'.includes(exit)?'NS':'EW');
    near(layoutPose(l).x,7);near(layoutPose(l).z,6);
  }
  send('place',{index:16});
  send('rotate',{index:79},'guest');
  assert.equal(l.tiles[79],'NS');
  assert.equal(l.index,16);
});

test('scenery edits compare the old value and reject track or kit overlap without partial edits',()=>{
  const {l,send,deny}=setup();
  deny('decor',{index:79,kind:'trees',expected:null});
  deny('decor',{index:30,kind:'castle',expected:null});
  let expected=null;
  for(const kind of ['home','shop','trees','station','field']){
    send('decor',{index:30,kind,expected},'guest');
    expected=kind;
    assert.equal(l.decor[30],kind);
  }
  deny('decor',{index:30,kind:'',expected:'shop'});
  deny('track',{index:30,tile:'EW',expected:0});
  deny('double');
  deny('siding',{revision:l.revision});
  send('decor',{index:30,kind:'',expected});
  send('double');
});

test('invalid imported geometry cannot put equipment outside the board or overlap trains',()=>{
  const l=createLayout(0);
  for(const changes of [
    {tiles:[]},{tiles:l.tiles.with(42,'BAD')},{signals:{4:'auto'}},{signals:{79:'green'}},
    {structures:{18:'bridge',17:'tunnel'}},{structures:{'-1':'tunnel'}},{decor:{79:'shop'}},
    {siding:true},{sensor:0},{exit:'N'},{progress:NaN},{index:0},{consist:['tank']},
    {auto:makeAuto(79,'E',.5)},{auto:makeAuto(14,'N',.5)},{auto:makeAuto(8,'S',.5)}
  ])assert.ok(validateLayout({...l,...changes}),JSON.stringify(changes));
});

test('Worker sleeps at two red signals, resumes only attended automation and parks on disconnect',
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
    const send=(action,data)=>worker.webSocketMessage(ws,JSON.stringify({type:'layout',action,...data}));
    send('join',{v:3});
    return {id,send,ws};
  }
  wake();
  const a=connect(),b=connect();
  b.send('double');
  for(const index of [68,81,68,81])b.send('signal',{index});
  a.send('auto',{index:66});
  a.send('power',{level:3});
  t.mock.timers.tick(4000);
  const board=()=>worker.world.layout;
  for(const l of [board(),saved.get('trip:layout')]){
    assert.equal(l.waiting,'signal');
    assert.equal(l.auto.waiting,'signal');
    assert.equal(l.target,86);
    assert.equal(l.auto.target,40);
  }
  assert.ok(!worker.tableTimer);
  wake();
  assert.ok(!worker.tableTimer);
  assert.equal(board().driver,a.id);
  assert.equal(board().time,Date.now());
  b.send('signal',{index:68});
  b.send('signal',{index:81});
  assert.ok(worker.tableTimer);
  const checkpoint=saved.get('trip:layout');
  t.mock.timers.tick(1000);
  assert.ok(board().auto.speed>0&&board().speed>0);
  assert.equal(saved.get('trip:layout'),checkpoint,'moving both trains should not write every tick');
  // A restart during a run must not fast-forward the train by ten minutes.
  wake();
  assert.equal(board().time,Date.now());
  assert.equal(board().level,0);
  assert.equal(board().auto.target,40);
  assert.ok(worker.tableTimer);
  t.mock.timers.tick(1000);
  assert.ok(board().auto.speed>0);
  sockets.shift();
  wake();
  assert.equal(board().driver,null);
  assert.equal(b.ws.last.layout.driver,null,'let remaining guests claim the vacant controls');
  assert.ok(!worker.tableTimer&&!layoutMoving(board()));
  b.send('claim');
  assert.equal(board().driver,b.id);
  assert.ok(worker.tableTimer);
  assert.equal(saved.get('trip:layout').driver,b.id,'persist a new driver while automation is running');
  wake();
  assert.equal(board().driver,b.id);
  assert.ok(worker.tableTimer);
  b.send('place',{index:16});
  assert.equal(saved.get('trip:layout').index,16);
  b.send('reverse');
  assert.ok(saved.get('trip:layout').reverse);
  b.send('stock',{freight:true});
  wake();
  assert.equal(board().driver,b.id);
  assert.equal(board().index,16);
  assert.ok(board().reverse&&board().freight);
  assert.ok(worker.tableTimer);
  t.mock.timers.tick(1000);
  assert.ok(board().auto.speed>0);
  sockets.shift();
  worker.webSocketClose(b.ws);
  assert.ok(!worker.tableTimer);
  assert.equal(board().auto.level,0);
  t.mock.timers.tick(31000);
  assert.ok(!saved.has('trip:layout'));
});
