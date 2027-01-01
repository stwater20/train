// node --test tools/test_play_crowd.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {serialize} from 'node:v8';
import {World} from '../live/play/world.mjs';
import {crowdAt} from '../live/play/crowd.mjs';
import {carNumber,resolveSeat,spawnStation,stepWalk} from '../live/play/walk.mjs';

const start=1800000000000;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,(a.y||0)-(b.y||0));
const route={sys:'tra',from:'6070',to:'6050',explore:true};

for(const station of ['6070','6050'])test(station+' has stable identities, legal paths, pauses and a populated entrance',()=>{
  const room={station},spawn=spawnStation();
  const first=crowdAt(room,start);
  assert.deepEqual(first,crowdAt(room,start));
  assert.ok(first.some(p=>p.outfit===0&&p.hat===3&&p.bag===1));
  assert.ok(new Set(first.map(p=>[p.outfit,p.hat,p.bag].join('/'))).size>=20);
  const ids=first.map(q=>q.id),walked=new Set(),paused=new Set(),seen=new Set();
  assert.equal(new Set(ids).size,24);
  first[0].z=-100;
  let previous;
  for(let now=start;now<start+160000;now+=500){
    const people=crowdAt(room,now);
    assert.deepEqual(people.map(q=>q.id),ids);
    const visible=people.filter(p=>{
      const x=spawn.x-p.x,z=spawn.z-p.z;
      return z>=4&&z<=14&&Math.abs(Math.atan2(x,z)-spawn.yaw)<.36;
    });
    assert.ok(visible.length>=3&&visible.length<=5);
    for(const [i,p] of people.entries()){
      assert.ok(p.id.startsWith('npc-')&&p.name==='旅客'&&p.station===station&&p.mode==='station');
      assert.ok([p.hat,p.bag,p.outfit].every(n=>Number.isInteger(n)&&n>=0&&n<=3));
      assert.ok(Number.isFinite(p.yaw));
      assert.ok(distance(stepWalk('tra',p,{},0),p)<.0001,'walked through a wall '+p.id);
      if(previous)assert.ok(distance(previous[i],p)<1.01,'jumped '+p.id);
      (p.walking?walked:paused).add(p.id);
      if(p.x< -10&&p.z>2)seen.add('shop');
      if(p.x< -9&&p.z< -1)seen.add('hall');
      if(p.y< -4)seen.add('passage');
      if(p.x>11&&Math.abs(p.z-11)<2)seen.add('vista');
      if(p.gesture&&p.until>now)seen.add('gesture');
    }
    previous=people;
  }
  assert.equal(walked.size,24);
  assert.equal(paused.size,24);
  assert.equal(seen.size,5);
});

test('each coach has two circulating and six seated visitors, and human seats always take priority',()=>{
  const room={train:true};
  const people=crowdAt(room,start);
  assert.equal(new Set(people.map(p=>p.id)).size,24);
  const sitting=people.filter(p=>p.mode==='sit');
  assert.equal(new Set(sitting.map(p=>p.seat)).size,18);
  for(const p of sitting)assert.equal(distance(p,resolveSeat('tra',p.seat)),0);
  for(const car of [1,2,3]){
    const here=people.filter(p=>carNumber(p.z)===car);
    assert.equal(here.filter(p=>p.mode==='walk').length,2);
    assert.equal(here.filter(p=>p.mode==='sit').length,6);
  }
  const occupied=crowdAt({...room,people:[{seat:sitting[2].seat},{pose:{seat:sitting[8].seat}}]},start);
  assert.deepEqual(occupied,people.filter(p=>p!==sitting[2]&&p!==sitting[8]));
  assert.deepEqual(crowdAt({},start),[]);
  assert.deepEqual(crowdAt({station:'invalid'},start),[]);
});

function setup(t) {
  let now=start;
  t.mock.method(Date,'now',()=>now);
  const world=new World({route:()=>({length:11945})});
  const wait=ms=>{now+=ms;world.tick();};
  function join(station='6070',key){
    const messages=[];
    const id=world.join(m=>messages.push(structuredClone(m)),key);
    const send=(type,data)=>world.send(id,{type,...data});
    const last=()=>messages.at(-1);
    const spot=target=>{send('spot',{target,found:true,score:900});return last();};
    const reject=(target,match)=>{
      const reply=spot(target);
      assert.equal(reply.type,'error');
      if(match)assert.match(reply.message,match);
    };
    if(station)send('visit',{station});
    const player=()=>world.players.get(id);
    return {id,key:messages[0].key,last,player,messages,send,spot,reject};
  }
  return {world,wait,join};
}

test('human results are private and the one-minute per-player cooldown survives a reconnect',t=>{
  const {world,join,wait}=setup(t);
  const a=join(),b=join(),c=join(),other=join('6050');
  assert.equal(a.messages[0].spotScore,0);
  a.reject(a.id);
  a.reject(other.id);
  a.reject('cab');
  a.reject('__proto__');
  a.reject(null);
  const count=c.messages.length;
  assert.deepEqual(a.spot(b.id),{type:'spotted',found:true,target:b.id,name:b.player().name,score:1,wait:60000});
  assert.deepEqual(b.last(),{type:'seen',by:a.player().name});
  assert.equal(c.messages.length,count);
  assert.equal(a.spot(c.id).score,2);
  a.reject(b.id,/已找到/);
  world.drop(a.id);
  wait(1500);
  const back=join(null,a.key);
  assert.equal(back.messages[0].type,'hello');
  assert.equal(back.messages[0].resumed,true);
  assert.equal(back.messages[0].spotScore,2);
  wait(58499);
  back.reject(b.id,/已找到/);
  wait(1);
  assert.equal(back.spot(b.id).score,3);
  assert.equal(world.moving,false);
  assert.ok(!back.messages.some(m=>m.station?.people.some(p=>p.id.startsWith('npc-'))));
});

test('station guesses use real server range and floor for humans and simulated visitors',t=>{
  const {join,wait}=setup(t);
  const a=join(),b=join();
  const npcs=crowdAt({station:'6070'},Date.now());
  a.reject(npcs.find(p=>p.y===0&&p.z<1).id,/14/);
  a.reject(npcs.find(p=>p.y<0).id,/同一層/);
  a.reject(crowdAt({station:'6050'},Date.now())[0].id);
  const p=a.player().pose,q=b.player().pose;
  Object.assign(q,{x:p.x,z:p.z-14.01});
  a.reject(b.id,/14/);
  Object.assign(q,{x:p.x,z:p.z-14});
  assert.equal(a.spot(b.id).found,true);
  Object.assign(p,{x:-4,z:-24,y:0});
  Object.assign(q,{x:-4,z:-24,y:-4.3});
  a.reject(b.id,/同一層/);
  Object.assign(p,spawnStation());
  const guest=npcs[0];
  assert.deepEqual(a.spot(guest.id),{type:'spotted',found:false,target:guest.id,score:1,wait:5000});
  wait(4999);
  const c=join();
  a.reject(c.id,/再等/);
  a.reject(guest.id,/再等/);
  wait(1);
  assert.equal(a.spot(c.id).score,2);
});

test('the cab checks the actual operator rather than ownership, and cannot bypass a prior hit',t=>{
  const {join,wait}=setup(t);
  const a=join(),b=join(),c=join();
  a.send('drive',route);
  const id=a.player().train.id;
  for(const rider of [b,c])rider.send('board',{id});
  assert.equal(a.spot('cab').found,false);
  b.send('place',{mode:'cab'});
  b.reject('cab',/不能猜自己/);
  assert.equal(b.player().spotUntil,undefined);
  a.reject('cab',/再等/);
  wait(5000);
  a.player().pose.z=-28;
  a.reject(b.id);
  assert.deepEqual(a.spot('cab'),{type:'spotted',found:true,target:'cab',name:b.player().name,score:1,wait:60000});
  assert.equal(b.last().type,'seen');
  b.send('place',{mode:'walk'});
  a.player().pose.z=3;
  a.reject(b.id,/已找到/);
  assert.equal(a.spot(c.id).score,2);
  c.send('place',{mode:'cab'});
  a.reject('cab',/已找到/);
  wait(60000);
  assert.equal(a.spot('cab').score,3);
});

test('a cab handover cannot be used to score for free and offline riders are flagged',t=>{
  const {join,wait,world}=setup(t);
  const a=join(),b=join(),c=join();
  a.send('drive',route);
  const id=a.player().train.id;
  for(const p of [b,c])p.send('board',{id});
  b.send('place',{mode:'cab'});
  a.send('place',{mode:'cab'});
  a.reject('cab',/已確認/);
  assert.equal(a.spot(c.id).score,1);
  world.drop(c.id);
  const rider=()=>a.last().trains[0].people.find(p=>p.id===c.id);
  assert.equal(rider().away,true);
  join(null,c.key);
  assert.ok(!rider().away);
  b.send('place',{mode:'walk'});
  a.reject(b.id,/已確認/);
  wait(60000);
  assert.equal(a.spot(b.id).score,2);
});

test('an occupied seat removes its visitor for both rendering and guesses, other trains remain isolated',t=>{
  const {join}=setup(t);
  const a=join(),b=join(),other=join();
  a.send('drive',route);
  b.send('board',{id:a.player().train.id});
  other.send('drive',route);
  const seat=crowdAt({train:true},Date.now()).find(p=>p.seat==='14D');
  a.send('place',{mode:'sit',seat:seat.seat});
  assert.equal(a.player().pose.mode,'sit');
  b.reject(seat.id);
  b.reject(other.id);
  b.reject(crowdAt({train:true},Date.now()).find(p=>p.z< -17).id,/14/);
  a.send('place',{mode:'walk'});
  assert.equal(b.spot(seat.id).found,false);
});

test('the recent-hits list is bounded, fills without evicting valid locks, then allows new targets',t=>{
  const {join,wait}=setup(t);
  const a=join(),others=Array.from({length:11},()=>join());
  for(const [i,p] of others.slice(0,10).entries()){
    assert.equal(a.spot(p.id).score,i+1);
    wait(100);
  }
  a.reject(others[10].id,/再等/);
  a.reject(others[0].id,/再等/);
  a.reject(crowdAt({station:'6070'},Date.now())[0].id,/再等/);
  const player=a.player();
  a.send('drive',route);
  player.train.out=Array(24).fill('abcd1234');
  assert.ok(serialize({player,seen:Date.now()}).length<2048);
  a.send('leave');
  Object.assign(player.pose,spawnStation());
  wait(59000);
  assert.equal(a.spot(others[10].id).score,11);
});

test('the guessing game is unavailable in the lobby, on regular rides and in party mode',t=>{
  const {join}=setup(t);
  const a=join(null),b=join(null);
  a.reject(b.id,/漫遊/);
  for(const mode of [undefined,'rush']){
    a.send('drive',{...route,explore:false,mode});
    b.send('board',{id:a.player().train.id});
    a.reject(b.id,/漫遊/);
    b.reject('cab',/漫遊/);
    b.send('leave');
    a.send('leave');
  }
});
