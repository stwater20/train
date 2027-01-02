// node --test tools/test_play_expand.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayout,editLayout,expandPlan,occupied,advanceLayout,layoutPoses,autoIndex,
  BRIDGE_HEIGHT,COLS,MAX_ROWS,MAX_TRAINS,validSize,validateLayout} from '../live/play/layout.mjs';
import {smartTrack,findParking} from '../live/play/model-assist.mjs';
import {encodeBlueprint,decodeBlueprint,restoreLayout} from '../live/play/blueprint.mjs';

function table(){
  return {...createLayout(0),driver:'host',people:[{id:'host'}]};
}
function edit(l,action,options={},id=l.driver){
  assert.equal(editLayout(l,id,{action,...options}),undefined);
}
function expand(l,loop){
  edit(l,'expand',{revision:l.revision,rows:l.tiles.length/COLS+4,loop},'builder');
}
function rail(l,index,tile){
  edit(l,'track',{expected:l.tiles[index],index,tile});
}

test('builders can add four empty rows without stopping traffic or overwriting previous work',()=>{
  const l=table();
  l.people.push({id:'builder'});
  edit(l,'siding',{revision:l.revision});
  edit(l,'sensor',{index:16,expected:null});
  edit(l,'signal',{index:17});
  edit(l,'decor',{index:95,kind:'station',expected:null});
  edit(l,'auto',{index:49});
  edit(l,'spawn',{index:34,consist:['steam']},'builder');
  edit(l,'power',{level:3});
  advanceLayout(l,350);
  assert.ok(l.speed>0);
  for(let rows=12;rows<=MAX_ROWS;rows+=4){
    const before=structuredClone(l);
    expand(l);
    assert.equal(l.tiles.length,COLS*rows);
    assert.deepEqual(l,{...before,revision:before.revision+1,tiles:before.tiles.concat(Array(48).fill(0))});
    edit(l,'decor',{index:rows*COLS-1,kind:'trees',expected:null});
    assert.equal(validateLayout(l),'');
  }
});

test('stale, repeated, malformed and over-limit requests leave the entire table unchanged',()=>{
  const l=table();
  const first={action:'expand',revision:0,rows:12};
  function reject(message,id='builder'){
    const before=structuredClone(l);
    assert.ok(editLayout(l,id,message));
    assert.deepEqual(l,before);
  }
  reject(first,null);
  for(const rows of [undefined,null,0,4,8,10,12.1,'12',16,20,24,Infinity])reject({...first,rows});
  for(const revision of [undefined,null,'0',-1,1])reject({...first,revision});
  for(const loop of [null,1,'true',{}])reject({...first,loop});
  expand(l,false);
  reject(first);
  reject({...first,rows:16});
  reject({...first,revision:l.revision});
  expand(l,true);
  expand(l,true);
  while(l.tiles.length<MAX_ROWS*COLS)expand(l,true);
  reject({...first,rows:MAX_ROWS+4,revision:l.revision});
  assert.deepEqual(expandPlan(MAX_ROWS),[]);
  for(const index of [-1,480,491,Number.NaN,'100']){
    reject({action:'track',index,tile:'NS',expected:0});
    reject({action:'decor',index,kind:'home',expected:null});
    reject({action:'spawn',index});
  }
});

test('optional new circuit matches the preview and is ready for a second driver and automatic trains',()=>{
  const l=table();
  l.people.push({id:'builder'});
  // Keep a track pointing south right on the seam. The new loop cannot join it.
  rail(l,88,'NS');
  for(const rows of [8,12,16]){
    const before=l.tiles.slice(),start=before.length,plan=expandPlan(rows);
    assert.equal(plan.length,22);
    expand(l,true);
    assert.deepEqual(l.tiles.slice(0,start),before);
    assert.equal(l.tiles.slice(start).filter(Boolean).length,plan.length);
    for(const {index,tile} of plan)assert.equal(l.tiles[index],tile);
    assert.deepEqual(l.tiles.slice(-COLS),Array(COLS).fill(0));
    assert.equal(l.tiles[start+1],'ES');
    assert.equal(l.tiles[start+10],'SW');
    assert.equal(l.tiles[start+25],'NE');
    assert.equal(l.tiles[start+34],'WN');
    const consist=['steam','coach','tank','container','coach'];
    const index=findParking(l,'builder',consist);
    assert.ok(index>=start);
    edit(l,'spawn',{index,consist},'builder');
    edit(l,'power',{level:3},'builder');
    advanceLayout(l,l.time+30000);
    assert.ok(l.trains[0].speed>0&&l.trains[0].index>=start);
    edit(l,'power',{level:0},'builder');
    advanceLayout(l,l.time+2000);
    edit(l,'store',{},'builder');
    assert.ok(autoIndex(l)>=start);
    edit(l,'auto',{index:autoIndex(l)});
    advanceLayout(l,l.time+30000);
    assert.ok(l.auto.speed>0&&l.auto.index>=start);
    edit(l,'autoOff');
  }
});

test('smart track, bridge gradients, occupancy and driving work across the old edge',()=>{
  const l=table();
  for(let i=36;i<96;i+=COLS)rail(l,i,'NS');
  assert.equal(smartTrack(l.tiles,96),null);
  expand(l);
  for(const index of [96,108,120]){
    const tile=smartTrack(l.tiles,index);
    assert.equal(tile,'NS');
    rail(l,index,tile);
  }
  assert.equal(smartTrack(l.tiles,132),'NE');
  edit(l,'structure',{index:96,kind:'bridge'});
  edit(l,'place',{index:84});
  edit(l,'power',{level:3});
  advanceLayout(l,1000);
  assert.equal(l.index,96);
  assert.ok(occupied(l,84)&&occupied(l,96));
  const [engine,middle,tail]=layoutPoses(l);
  assert.equal(engine.y,BRIDGE_HEIGHT);
  assert.ok(middle.y>0&&middle.y<engine.y&&tail.z<7);
  assert.ok(editLayout(l,l.driver,{action:'track',index:96,tile:0,expected:'NS'}));
  advanceLayout(l,2000);
  assert.ok(!occupied(l,84));
  assert.ok(layoutPoses(l).every(t=>t.z>7.5));
});

test('smart placement cannot wrap left or right through a row boundary',()=>{
  const l=table();
  expand(l);
  rail(l,108,'EW');
  assert.equal(smartTrack(l.tiles,107),'NS');
  rail(l,108,0);
  rail(l,119,'EW');
  assert.equal(smartTrack(l.tiles,120),'NS');
  assert.equal(smartTrack(l.tiles,132),'NE');
  assert.equal(smartTrack(l.tiles,143),'WN');
  assert.equal(smartTrack(l.tiles,144),null);
});

test('all N3 lengths round-trip with sensor at 96, scenery, structures, switches and up to six shared trains',()=>{
  const l=table();
  expand(l);
  rail(l,96,'EW');
  edit(l,'sensor',{index:96,expected:null});
  rail(l,97,'WES0');
  edit(l,'switch',{index:97,expected:'WES0'});
  rail(l,108,'NS');
  edit(l,'structure',{index:108,kind:'turntable'});
  edit(l,'rotate',{index:108});
  rail(l,109,'EW');
  edit(l,'structure',{index:109,kind:'tunnel'});
  edit(l,'signal',{index:109});
  edit(l,'decor',{index:110,kind:'field',expected:null});
  for(let rows=12;rows<=MAX_ROWS;rows+=4){
    if(rows>12)expand(l);
    const board=structuredClone(l),end=board.tiles.length;
    for(let i=end-24;i<end;i++)rail(board,i,'EW');
    if(rows>24)edit(board,'sensor',{index:end-2,expected:96});
    edit(board,'auto',{index:end-20});
    edit(board,'place',{index:end-1});
    for(let n=0;n<MAX_TRAINS;n++){
      if(n)edit(board,'spawn',{index:end-1-2*n,consist:['steam'],private:false},'guest'+n);
      const code=encodeBlueprint(board);
      assert.match(code,rows>20?/^N4[\w-]+$/:/^N3[\w-]+$/);
      const copy=decodeBlueprint(code);
      assert.equal(encodeBlueprint(copy),code);
      for(const key of ['tiles','signals','structures','decor','sensor','index','auto'])
        assert.deepEqual(copy[key],board[key]);
      assert.equal(copy.trains.length,n);
      assert.ok(copy.trains.every((t,i)=>t.driver===null&&t.index===board.trains[i].index));
      assert.deepEqual(copy.people,[]);
      assert.equal(copy.driver,null);
      assert.equal(decodeBlueprint('N2'+code.slice(2)),null);
      assert.equal(decodeBlueprint(code.slice(0,-1)),null);
      if(rows===40&&n===5)assert.ok(JSON.stringify({type:'layout',action:'restore',revision:Number.MAX_SAFE_INTEGER,code}).length<1600);
      if(rows===20&&n===5){
        assert.equal(code.length,788);
        const m={type:'layout',action:'restore',revision:Number.MAX_SAFE_INTEGER,code};
        assert.ok(Buffer.byteLength(JSON.stringify(m))<1024);
        assert.equal(decodeBlueprint(code+'a'),null);
      }
    }
  }
});

test('N3 excludes a private train and restores the complete table only on a matching revision',()=>{
  const l=table(),small=encodeBlueprint(l);
  expand(l,true);
  const large=encodeBlueprint(l);
  edit(l,'spawn',{index:99,consist:['diesel']},'guest');
  assert.equal(encodeBlueprint(l),large);
  const next=table();
  assert.ok(restoreLayout(next,'host',{revision:1,code:large}));
  assert.deepEqual(next,table());
  assert.equal(restoreLayout(next,'host',{revision:0,code:large}),undefined);
  assert.deepEqual(next.tiles,l.tiles);
  assert.deepEqual(next.trains,[]);
  assert.equal(next.sensor,null);
  assert.equal(restoreLayout(next,'host',{revision:1,code:small}),undefined);
  assert.deepEqual(next,{...table(),revision:2});
});

test('old N1 and N2 works remain byte-identical',()=>{
  const l=table();
  const n1='N1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAEAAQABAAEAAQABAAEAAQAFAAAAAAACAAAAAAAAAAAAAAAAAAAAAAACAAAAAAACAAAAAAAAAAAAAAAAAAAAAAACAAAAAAACAAAAAAAAAAAAAAAAAAAAAAACAAAAAAACAAAAAAAAAAAAAAAAAAAAAAACAAAAAAADAAEAAQABAAEAAQABAAEAAQAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAABBAQAAE8BP-AAAAAAAAAAAAAAAAAAAAAAqiY';
  const n2='N2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAEAAQABAAEAAQABAAEAAQAFAAAAAAACAAAAAAAAAAAAAAAAAAAAAAACAAAAAAACAAAAAAAAAAAAAAAAAAAAAAACAAAAAAACAAAAAAAAAAAAAAAAAAAAAAACAAAAAAACAAAAAAAAAAAAAAAAAAAAAAACAAAAAAADAAEAAQABAAEAAQABAAEAAQAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAABBAQAAE8BP-AAAAAAAAAAAAAAAAAAAAAAAQMAAAAAEQM_4AAAAAAAAB6d';
  assert.equal(encodeBlueprint(l),n1);
  edit(l,'spawn',{index:17,consist:['steam'],private:false},'guest');
  assert.equal(encodeBlueprint(l),n2);
  for(const code of [n1,n2]){
    assert.equal(encodeBlueprint(decodeBlueprint(code)),code);
    assert.equal(decodeBlueprint('N3'+code.slice(2)),null);
  }
});

test('layouts must be dense and made of whole four-row sections',()=>{
  const l=table();
  for(const n of [0,95,97,108,143,145,216,239,241,528]){
    assert.equal(validSize(n),false);
    const malformed={...l,tiles:l.tiles.concat(Array(n).fill(0)).slice(0,n)};
    assert.ok(validateLayout(malformed));
    assert.equal(encodeBlueprint(malformed),null);
    assert.equal(smartTrack(malformed.tiles,0),null);
    assert.equal(findParking(malformed,'guest',['steam']),null);
  }
  l.tiles.length=144;
  assert.ok(validateLayout(l));
  assert.equal(encodeBlueprint(l),null);
});
