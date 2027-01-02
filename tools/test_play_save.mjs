// node --test tools/test_play_save.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayout,makeAuto,sidingPlan,TURNOUTS} from '../live/play/layout.mjs';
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
  return 'N1'+bytes.toString('base64url');
}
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
