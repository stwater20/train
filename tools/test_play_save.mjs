// node --test tools/test_play_save.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayout,makeAuto,sidingPlan,TURNOUTS,MAX_TRAINS,MAX_CARS,editLayout} from '../live/play/layout.mjs';
import {encodeBlueprint,decodeBlueprint,restoreLayout} from '../live/play/blueprint.mjs';
import {World} from '../live/play/world.mjs';

function example(){
  const l=createLayout(1700000000000);
  for(const {index,tile} of sidingPlan())l.tiles[index]=tile.length===4?tile.slice(0,3)+'1':tile;
  return Object.assign(l,{
    driver:'private-key',people:[{id:'private-key',name:'不公開的名字'}],time:1234567,revision:42,
    speed:1.5,level:3,target:86,dwellUntil:555,siding:true,sensor:29,reverse:true,
    progress:.17895670914,consist:['steam','coach','container','tank','coach'],freight:true,
    auto:{...makeAuto(17,'E',.86),reverse:true,speed:.3,waiting:'red'},
    signals:{30:'auto',46:'red'},structures:{78:'bridge',34:'tunnel',49:'turntable'},
    decor:{0:'trees',1:'shop',2:'home',3:'station',4:'field'}
  });
}

test('share code fits a Worker frame, round-trips equipment and excludes personal data and controls',()=>{
  const l=example(),code=encodeBlueprint(l),copy=decodeBlueprint(code);
  assert.match(code,/^N1[\w-]+$/);
  const message={type:'layout',action:'restore',revision:Number.MAX_SAFE_INTEGER,code};
  assert.ok(Buffer.byteLength(JSON.stringify(message))<=512);
  assert.equal(new URL('https://example.test/live/play/#model='+code).hash.slice(7),code);
  assert.deepEqual(copy,{...l,driver:null,people:[],revision:0,time:0,level:0,target:0,dwellUntil:0,speed:0,
    auto:{...makeAuto(17,'E',.86),reverse:true}});
  assert.equal(encodeBlueprint(copy),code);
  assert.equal(encodeBlueprint({...l,people:[],driver:null,time:50,level:0,speed:0}),code);
  assert.deepEqual(decodeBlueprint(encodeBlueprint(createLayout(0))),createLayout(0));
});

test('all turnout orientations and dense tracks survive',()=>{
  const l=createLayout(0),options=TURNOUTS.flatMap(t=>[t,t.slice(0,3)+'1']);
  l.tiles=l.tiles.map((_,i)=>i===l.index?'EW':options[i%options.length]);
  assert.deepEqual(decodeBlueprint(encodeBlueprint(l)),l);
});

test('long mixed trains keep the same link sizes across every N1–N4 layout format',()=>{
  const l=createLayout(0);
  l.driver='host';
  const send=(action,data,id=l.driver)=>assert.equal(editLayout(l,id,{action,...data}),undefined);
  const train=(length,seed)=>[['electric','diesel','steam'][seed%3],
    ...Array.from({length:length-1},(_,i)=>['coach','container','tank'][(i+seed)%3])];
  function roundTrip(prefix){
    const code=encodeBlueprint(l);
    assert.equal(code.slice(0,2),prefix);
    const copy=decodeBlueprint(code);
    assert.deepEqual(copy.consist,l.consist);
    assert.deepEqual(copy.trains.map(t=>t.consist),l.trains.map(t=>t.consist));
    assert.equal(encodeBlueprint(copy),code);
    const packet=JSON.stringify({type:'layout',action:'restore',revision:Number.MAX_SAFE_INTEGER,code});
    assert.ok(packet.length<=(prefix==='N1'||prefix==='N2'?512:1600));
    return code.length;
  }
  const length=roundTrip('N1');
  for(let n=1;n<=MAX_CARS;n++)for(let seed=0;seed<3;seed++){
    send('consist',{consist:train(n,seed)});
    assert.equal(roundTrip('N1'),length);
  }
  send('spawn',{index:22,consist:train(MAX_CARS,0),private:false},'guest');
  roundTrip('N2');
  for(let rows=12;rows<=40;rows+=4){
    send('expand',{rows,revision:l.revision,loop:true});
    if(l.trains.length<MAX_TRAINS-1)
      send('spawn',{index:(rows-4)*12+8,consist:train(MAX_CARS,rows),private:false},'driver-'+rows);
    roundTrip(rows>20?'N4':'N3');
  }
  assert.equal(l.trains.length,MAX_TRAINS-1);
});

function fleet(){
  const l=createLayout(1000);
  l.driver='driver-a';l.people=[{id:l.driver,name:'私人的暱稱'}];
  l.auto=makeAuto(70,'S',.5);
  l.trains=[[76,'E'],[49,'N'],[16,'W'],[20,'W'],[34,'S']].map(([index,exit],i)=>{
    const driver='guest-'+i;
    l.people.push({id:driver,name:'同桌玩家 '+i});
    return {...makeAuto(index,exit,.2+i*.125),key:i+1,driver,reverse:i%2===0,
      consist:i===2?['steam','coach','tank','coach','container']:['diesel','tank'],
      speed:.65,level:3,target:86,waiting:'signal',dwellUntil:5000};
  });
  return l;
}

test('N2 preserves all parked train positions and consists but drops player data and driving commands',()=>{
  const l=fleet();
  assert.equal(l.trains.length+1,MAX_TRAINS);
  for(let n=1;n<MAX_TRAINS;n++){
    const live={...l,trains:l.trains.slice(-n)};
    const code=encodeBlueprint(live);
    assert.match(code,/^N2[\w-]+$/);
    const message={type:'layout',action:'restore',revision:Number.MAX_SAFE_INTEGER,code};
    assert.ok(Buffer.byteLength(JSON.stringify(message))<=512);
    const copy=decodeBlueprint(code);
    const parked=live.trains.map(t=>({...t,driver:null,speed:0,level:0,target:0,waiting:'',dwellUntil:0}));
    assert.deepEqual(copy,{...createLayout(0),auto:l.auto,trains:parked});
    assert.equal(encodeBlueprint(copy),code);
    assert.equal(decodeBlueprint(code.slice(0,-1)),null);
    assert.equal(decodeBlueprint('N1'+code.slice(2)),null);
  }
});

test('saved and shared works omit private trains without changing the live fleet',()=>{
  const l=fleet();
  for(const i of [0,2,3])l.trains[i].private=true;
  const before=structuredClone(l);
  const code=encodeBlueprint(l);
  assert.deepEqual(l,before);
  assert.equal(code,encodeBlueprint({...l,trains:[l.trains[1],l.trains[4]]}));
  assert.deepEqual(decodeBlueprint(code).trains.map(t=>t.key),[2,5]);
  for(const t of l.trains)t.private=true;
  const original=encodeBlueprint({...l,trains:[]});
  assert.match(original,/^N1/);
  assert.equal(encodeBlueprint(l),original);
  assert.equal(encodeBlueprint({...l,private:true}),null);
});

test('a solo driver of an additional train can restore a work, and N1 replaces the whole fleet',()=>{
  const l=fleet(),id=l.trains[1].driver;
  l.trains[1].private=true;
  const m={code:encodeBlueprint(l),revision:l.revision};
  const before=structuredClone(l);
  assert.ok(restoreLayout(l,id,m));
  assert.deepEqual(l,before);
  l.people=l.people.filter(p=>p.id===id);
  l.driver=null;
  for(const t of l.trains)if(t.driver!==id)t.driver=null;
  assert.equal(restoreLayout(l,id,m),undefined);
  assert.equal(l.driver,id);
  assert.ok(!l.trains.some(t=>t.key===2));
  assert.ok(l.trains.every(t=>t.driver===null&&!t.level));
  assert.equal(restoreLayout(l,id,{code:encodeBlueprint(createLayout()),revision:l.revision}),undefined);
  assert.deepEqual(l.trains,[]);
  assert.equal(l.auto,null);
  assert.equal(l.driver,id);
});

test('restore is atomic and requires the sole current driver and a matching revision',()=>{
  const l=example(),m={revision:l.revision,code:encodeBlueprint(createLayout(0))};
  function reject(id,message){
    const before=structuredClone(l);
    assert.ok(restoreLayout(l,id,message));
    assert.deepEqual(l,before);
  }
  reject('someone',m);
  reject(l.driver,{...m,revision:41});
  reject(l.driver,{...m,code:'broken'});
  l.people.push({id:'guest'});
  reject(l.driver,m);
  l.people.pop();
  const {driver,people,time,revision}=l;
  assert.equal(restoreLayout(l,l.driver,m),undefined);
  assert.deepEqual(l,{...createLayout(time),driver,people,revision:revision+1});
  reject(l.driver,m);
});

test('malformed, truncated and noncanonical codes never create a layout',()=>{
  const code=encodeBlueprint(example());
  for(const input of [null,{},[code],5,'','N1','A'.repeat(10000),code+'=',code.slice(1),code+'\n',
    code.replace('N1','N2'),code.slice(0,6)+'&'+code.slice(7)]){
    assert.equal(decodeBlueprint(input),null);
  }
  for(let i=2;i<code.length;i++)
    assert.equal(decodeBlueprint(code.slice(0,i)+(code[i]==='a'?'b':'a')+code.slice(i+1)),null);
});

// Recompute the non-secret error check to exercise structural validation itself.
function modified(code,change){
  const bytes=Buffer.from(code.slice(2),'base64url');
  change(bytes);
  let n=0;
  for(const b of bytes.subarray(0,-2))n=(n*31+b)%65521;
  bytes.writeUInt16BE(n,bytes.length-2);
  return code.slice(0,2)+bytes.toString('base64url');
}
test('packed rolling stock rejects unused bits, empty couplings and unknown cars',()=>{
  const l=createLayout(0);
  l.consist=['diesel',...Array(11).fill('tank')];
  const code=encodeBlueprint(l);
  for(const change of [
    b=>b[194]|=16,b=>b[198]|=7,b=>b[198]&=~(7<<3),b=>b[198]|=7<<3,
    b=>{b[194]=128;b.writeUInt32BE(1,195);}
  ])assert.equal(decodeBlueprint(modified(code,change)),null);
});
test('N2 rejects duplicate slots, invalid cars and overlapping or invalid train positions',()=>{
  const code=encodeBlueprint(fleet());
  for(const change of [
    b=>b[219]=0,b=>b[219]=MAX_TRAINS,b=>b[219]=2,b=>b[220]=4,b=>b[222]=42,
    b=>b.copy(b,225,199,209),b=>b.copy(b,225,209,219),b=>b.copy(b,225,241,251),
    b=>b[225]=99,b=>b[226]=9,b=>b.writeDoubleBE(NaN,227)
  ])assert.equal(decodeBlueprint(modified(code,change)),null,change.toString());
});

test('invalid trains, linked points, sensors and structure placement are rejected before mutation',()=>{
  const code=encodeBlueprint(example());
  for(const change of [
    b=>b[0]=255,b=>b[1]=22,b=>b[30]=1,b=>b[192]=13,b=>b[193]|=128,
    b=>b[194]=5,b=>b[195]=0,b=>b[199]=99,b=>b[200]=0,
    b=>b.writeDoubleBE(NaN,201),b=>b.writeDoubleBE(-1,201),b=>b.writeDoubleBE(2,201),
    b=>b.copy(b,209,199,209),b=>b[2*49+1]=7,b=>b[2*79+1]=2
  ])assert.equal(decodeBlueprint(modified(code,change)),null,change.toString());
});

test('a local World rejects a shared-table restore and publishes the authorized replacement',()=>{
  const world=new World({}),messages=[];
  const a=world.join(m=>messages.push(structuredClone(m))),b=world.join(()=>{});
  const send=(id,action,payload={})=>world.send(id,{type:'layout',action,...payload});
  for(const id of [a,b])send(id,'join',{v:2});
  const m={revision:0,code:encodeBlueprint(example())};
  send(a,'restore',m);
  assert.equal(messages.at(-1).type,'error');
  send(b,'leave');
  send(a,'restore',m);
  const l=messages.at(-1).layout;
  assert.equal(l.revision,1);
  assert.equal(l.driver,a);
  assert.equal(l.people.length,1);
  assert.equal(l.target,0);
  assert.equal(encodeBlueprint(l),m.code);
});
