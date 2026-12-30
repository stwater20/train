import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../live/play/world.mjs';
import { emptyCabin, changeCabin, cabinState, toyPose, lifetime } from '../live/play/interactions.mjs';

test('only occupants can change their shared carriage, late boarding replays the state', t=>{
  let now=1800000000000;
  t.mock.method(Date,'now',()=>now);
  const world=new World({route:()=>({length:5000})});
  function connect(){
    const msgs=[];
    const id=world.join(m=>msgs.push(m));
    return {id,msgs,send:m=>world.send(id,m),last:()=>msgs.at(-1)};
  }
  const driver=connect(),passenger=connect(),other=connect(),late=connect();
  const drive={type:'drive',sys:'tra',from:'7000',to:'6000'};
  driver.send(drive);
  const id=driver.last().trains[0].id;
  other.send(drive);
  const board={type:'board',id};
  passenger.send(board);
  const op=(action,extra={})=>({type:'interact',id,action,...extra});
  const count=driver.msgs.length;
  late.send(op('wiper'));
  assert.equal(late.last().type,'error');
  other.send(op('light'));
  assert.notEqual(other.last().id,id);
  assert.equal(driver.msgs.length,count);
  for(const msg of [op('power'),op('constructor'),op('throw',{kind:'box',x:NaN}),
    op('throw',{kind:'ball',x:9}),op('throw',{kind:'toString',x:0}),op('kick',{itemId:100})]){
    passenger.send(msg);assert.equal(passenger.last().type,'error');
  }
  const outsider=other.msgs.length;
  for(const action of ['tray','shadeL','shadeR','wiper','disco','horn']){
    now+=200;passenger.send(op(action));
    assert.equal(driver.last().type,'cabin');
    assert.deepEqual(passenger.last(),driver.last());
    assert.equal(driver.last().id,id);
    assert.equal(driver.last().action,action);
    if(action!=='horn')assert.equal(driver.last().props[action],true);
  }
  driver.send(op('horn'));assert.equal(driver.last().type,'error');
  now+=200;
  passenger.send(op('throw',{kind:'duck',x:-.27,born:0,origin:[5,5,5]}));
  assert.equal(driver.last().items[0].born,now);
  assert.equal(driver.last().items[0].origin,undefined);
  assert.equal(other.msgs.length,outsider);
  const state=driver.last();
  late.send(board);
  assert.deepEqual(late.last().props,state.props);
  assert.deepEqual(late.last().items,state.items);
  assert.equal(late.last().action,undefined);
  assert.equal(driver.last().trains[0].cabin,undefined);
  now+=350;
  late.send(op('kick',{itemId:state.items[0].id}));
  assert.deepEqual(driver.last(),passenger.last());
  assert.equal(driver.last().items[0].origin.length,3);
  now+=lifetime;
  passenger.send(op('kick',{itemId:state.items[0].id}));
  assert.equal(passenger.last().type,'error');
  passenger.send(op('clear'));
  assert.deepEqual(driver.last().props,emptyCabin().props);
  assert.deepEqual(driver.last().items,[]);
  driver.send({type:'leave'});
  now+=1000;
  passenger.send(op('horn'));assert.equal(passenger.last().type,'error');
});

test('repeated kicks preserve the position at impact on all three systems',()=>{
  for(const sys of ['tra','thsr','trtc'])for(const kind of ['ball','duck','box']){
    const cabin=emptyCabin();
    changeCabin(cabin,{action:'throw',kind,x:.9},0,sys);
    for(const now of [240,525,802,1426,3500]){
      const before=toyPose(cabin.items[0],now,sys);
      assert.equal(changeCabin(cabin,{action:'kick',itemId:1},now,sys),null);
      const after=toyPose(cabinState(cabin,now).items[0],now,sys);
      for(const k of ['x','h','z'])assert.ok(Math.abs(before[k]-after[k])<.00051);
    }
    assert.equal(toyPose(cabin.items[0],10000,sys).h,0);
    assert.deepEqual(cabinState(cabin,3500+lifetime).items,[]);
  }
});

test('toy count and retained socket state stay bounded when the aisle is full',()=>{
  const cabin=emptyCabin(),now=1800000000000;
  for(let i=0;i<200;i++)changeCabin(cabin,{action:'throw',kind:'duck',x:-.77},now+i*200,'tra');
  assert.equal(cabin.items.length,12);
  for(const item of cabin.items)changeCabin(cabin,{action:'kick',itemId:item.id},now+40000,'tra');
  assert.ok(JSON.stringify(cabin).length<1500);
  assert.equal(cabin.items.at(-1).id,200);
});
