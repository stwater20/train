import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CAR_SPACING,createLayout,layoutPoses,tileLength} from '../live/play/layout.mjs';
import {blocks,stations,dccPose,dccOccupancy,dccSettings,createDCCState,commandDCC,
  startDCC,emergencyDCC,stepDCC} from '../live/play/model-dcc.mjs';

const layout=createLayout(0);
const length=layout.tiles.reduce((sum,tile)=>sum+tileLength(tile),0);
function configure(state,i,prefs){
  const t=state.trains[i];
  return commandDCC(state,t.address,'configure',{...t,...prefs});
}
function checkClear(state){
  const owners=dccOccupancy(state);
  const seen=new Set();
  for(const t of state.trains){
    const edge=(t.cars-1)*CAR_SPACING/2+.28;
    for(let j=0;j<=2*t.cars;j++){
      const offset=edge*(j/t.cars-1);
      const distance=(t.position+offset+length)%length;
      const i=blocks.findLastIndex(b=>b.start<=distance);
      assert.equal(owners[i],t.address,'a car entered another decoder’s occupied block');
      seen.add(i);
    }
  }
  assert.equal(owners.filter(Boolean).length,seen.size);
}

test('short addresses are independent and validated atomically',()=>{
  const s=createDCCState(),[a,b]=s.trains;
  assert.equal(commandDCC(s,77,'speed',60),false);
  assert.equal(commandDCC(s,b.address,'speed',127),false);
  assert.equal(commandDCC(s,a.address,'speed',32.5),false);
  assert.equal(configure(s,1,{address:a.address,dwell:23}),false);
  assert.equal(b.dwell,3);
  assert.equal(configure(s,1,{address:127,dwell:23}),true);
  assert.equal(commandDCC(s,8,'F0'),false);
  assert.equal(commandDCC(s,127,'F0'),true);
  assert.ok(a.light&&!b.light);
  assert.equal(commandDCC(s,127,'speed',126),true);
  stepDCC(s,.5);
  assert.equal(a.speed,0);assert.ok(b.speed>0&&b.speed<2.15);
  assert.equal(commandDCC(s,127,'reverse'),false);
  commandDCC(s,127,'speed',0);
  assert.ok(b.speed>0);
  stepDCC(s,1);
  assert.equal(commandDCC(s,127,'reverse'),true);
  assert.ok(!a.reverse&&b.reverse);
});

test('both station detectors centre the train and release it on the programmed schedule',()=>{
  const s=createDCCState(),[a,b]=s.trains;
  configure(s,0,{dwell:2});
  startDCC(s);stepDCC(s,2);
  assert.equal(a.station,0);assert.equal(b.station,1);
  for(const t of s.trains){
    const p=layoutPoses({...layout,...dccPose(t)})[1];
    const target=stations[t.station].index;
    assert.ok(Math.hypot(p.x-target%12,p.z-Math.floor(target/12))<1e-7);
    assert.equal(t.speed,0);assert.ok(t.wait>0);
  }
  stepDCC(s,a.wait-.04);
  assert.equal(a.station,0);
  stepDCC(s,.2);
  assert.ok(a.speed>0);assert.equal(a.station,null);
  assert.ok(b.wait>0);
  commandDCC(s,b.address,'speed',0);stepDCC(s,6);
  assert.equal(b.wait,0);assert.equal(b.speed,0);
  assert.ok(a.speed>0);
});

test('disabled sensors are bypassed and an enabled detector also works in reverse',()=>{
  const s=createDCCState(),[a]=s.trains;
  configure(s,0,{stops:0});
  commandDCC(s,a.address,'speed',120);stepDCC(s,3);
  assert.ok(a.position>stations[0].center);assert.equal(a.wait,0);
  emergencyDCC(s);configure(s,0,{stops:1,dwell:10});
  commandDCC(s,a.address,'reverse');
  commandDCC(s,a.address,'speed',120);stepDCC(s,3);
  assert.equal(a.station,0);assert.ok(a.wait>7);
  configure(s,0,{stops:0});stepDCC(s,.3);
  assert.ok(a.speed>0&&a.position<stations[0].center);
});

test('different departure times on a shared start, cancelled by emergency stop',()=>{
  const s=createDCCState(),[a,b]=s.trains;
  configure(s,0,{delay:4});configure(s,1,{delay:9});
  startDCC(s);stepDCC(s,3);
  assert.ok(!a.speed&&!b.speed&&a.wait>0&&b.wait>0);
  stepDCC(s,1.5);
  assert.ok(a.speed>0&&b.wait>4);
  emergencyDCC(s);stepDCC(s,10);
  assert.ok(!a.speed&&!b.speed&&!a.wait&&!b.wait);
});

test('fast train brakes for a stopped consist and follows automatically when the block clears',()=>{
  for(const reverse of [false,true]){
    const s=createDCCState(),[a,b]=s.trains;
    for(let i=0;i<2;i++){
      configure(s,i,{stops:0});
      if(reverse)commandDCC(s,s.trains[i].address,'reverse');
    }
    commandDCC(s,a.address,'speed',126);
    for(let i=0;i<800;i++){stepDCC(s,.02);checkClear(s);}
    assert.ok(a.blocked&&a.step===126&&a.speed===0);
    const pos=a.position;
    commandDCC(s,b.address,'speed',90);
    for(let i=0;i<250;i++){stepDCC(s,.02);checkClear(s);}
    assert.notEqual(pos,a.position);
  }
});

test('opposing routes stop short of one another, then allow one train to back out',()=>{
  const s=createDCCState(),[a,b]=s.trains;
  for(let i=0;i<2;i++)configure(s,i,{stops:0,cruise:126});
  commandDCC(s,b.address,'reverse');
  startDCC(s);
  for(let i=0;i<900;i++){stepDCC(s,.02);checkClear(s);}
  assert.ok(a.blocked&&b.blocked);
  assert.equal(commandDCC(s,b.address,'reverse'),true);
  commandDCC(s,b.address,'speed',126);
  stepDCC(s,3);checkClear(s);
  assert.ok(a.speed>0&&b.speed>0);
});

test('long run wraps smoothly, with no orphaned cars or overlapping block reservations',()=>{
  const s=createDCCState(),seen=new Set();
  startDCC(s);
  for(let i=0;i<5000;i++){
    stepDCC(s,.041);checkClear(s);
    for(const t of s.trains){
      const p=dccPose(t);
      assert.ok(p.progress>=0&&p.progress<tileLength(layout.tiles[p.index]));
      assert.ok(layoutPoses({...layout,...p}).every(Boolean));
      seen.add(p.index);
    }
  }
  assert.equal(seen.size,layout.tiles.filter(Boolean).length);
  emergencyDCC(s);const parked=JSON.stringify(s);
  stepDCC(s,300);assert.equal(JSON.stringify(s),parked);
});

test('restore only safe settings, never movement or duplicate decoder addresses',()=>{
  const s=createDCCState();
  configure(s,0,{address:52,dwell:16,stops:1,cruise:117});
  commandDCC(s,52,'F0');commandDCC(s,52,'reverse');
  startDCC(s);stepDCC(s,.7);
  const saved=dccSettings(s);
  const restored=createDCCState(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(dccSettings(restored),saved);
  assert.ok(restored.trains.every(t=>!t.step&&!t.speed&&!t.wait));
  assert.deepEqual(createDCCState({trains:[{address:2,stops:-1},{address:2,dwell:99}]}),createDCCState());
});

test('a decoder remembers the car count without accepting moving or invalid replacements',()=>{
  const s=createDCCState(),[a,b]=s.trains;
  for(const cars of [0,13,-1,2.5,NaN,'8',null]){
    assert.equal(configure(s,0,{cars,address:45}),false);
    assert.equal(a.address,3);assert.equal(a.cars,3);
  }
  assert.ok(configure(s,0,{cars:12}));
  assert.ok(configure(s,1,{cars:1}));
  startDCC(s);stepDCC(s,.1);
  assert.equal(configure(s,0,{cars:6}),false);
  assert.equal(a.cars,12);
  assert.equal(configure(s,0,{dwell:15}),true);
  assert.deepEqual(createDCCState(dccSettings(s)).trains.map(t=>t.cars),[12,1]);
  assert.deepEqual(createDCCState({trains:[{cars:30},{}]}).trains.map(t=>t.cars),[3,3]);
  emergencyDCC(s);
  assert.ok(configure(s,0,{cars:1}));
  b.position=3.5;
  checkClear(s);
  assert.equal(configure(s,1,{cars:12}),false);
  assert.equal(b.cars,1);
});

test('long and single-unit trains reserve all intermediate blocks on curves and across the loop seam',()=>{
  for(const cars of [[12,12],[1,12],[12,1],[4,9]]){
    for(const reverse of [true,false]){
      const s=createDCCState({trains:cars.map((n,i)=>({cars:n,reverse,cruise:i?70:126,stops:0}))});
      const seen=new Set();
      startDCC(s);
      for(let tick=0;tick<1500;tick++){
        stepDCC(s,.02);checkClear(s);
        if(tick%5)continue;
        for(const t of s.trains){
          const p=dccPose(t);
          const poses=layoutPoses({...layout,...p,consist:Array(t.cars).fill('coach')});
          assert.equal(poses.length,t.cars);assert.ok(poses.every(Boolean));
          seen.add(p.index);
        }
      }
      assert.equal(seen.size,layout.tiles.filter(Boolean).length);
    }
  }
});
