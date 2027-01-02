// node --test tools/test_play_assist.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {COLS,ROWS,MAX_TRAINS,TILES,createLayout,doublePlan,editLayout,layoutPoses,
  occupied,trainForDriver,trainLayout,validateLayout} from '../live/play/layout.mjs';
import {findParking,smartTrack} from '../live/play/model-assist.mjs';

const blank=()=>Array(COLS*ROWS).fill(0);
const consist=['steam','coach','coach'];

test('a single gap restores each of the six track shapes without touching neighbours',()=>{
  const {tiles}=createLayout(0);
  for(const tile of TILES){
    const i=tiles.indexOf(tile),gap=tiles.slice();
    gap[i]=0;
    assert.equal(smartTrack(Object.freeze(gap),i),tile);
    assert.equal(smartTrack(tiles,i),null);
  }
});

test('one physical port extends straight, including the inactive branch of a turnout',()=>{
  const tiles=blank();
  tiles[40]='EW';
  assert.equal(smartTrack(tiles,41),'EW');
  tiles[40]=0;
  tiles[29]='WES0';
  assert.equal(smartTrack(tiles,41),'NS');
  assert.equal(tiles[29],'WES0');
  tiles[40]='EW';
  assert.equal(smartTrack(tiles,41),'WN');
  tiles[42]='EW';
  assert.equal(smartTrack(tiles,41),null);
});

test('start a new line in an empty field without pointing off the board',()=>{
  const tiles=blank();
  assert.equal(smartTrack(tiles,41),'EW');
  assert.equal(smartTrack(tiles,0),'ES');
  assert.equal(smartTrack(tiles,11),'SW');
  assert.equal(smartTrack(tiles,12),'NS');
});

test('never wrap rows, and bend towards a reachable open end',()=>{
  const tiles=blank();
  tiles[48]='EW';
  for(const i of [-1,96,1.5])assert.equal(smartTrack(tiles,i),null);
  assert.equal(smartTrack(tiles,47),'NS');
  tiles[46]='EW';
  tiles[23]='NS';
  assert.equal(smartTrack(tiles,47),'WN');
  tiles[35]='EW'; // Not connected to 47, and blocks the way north.
  assert.equal(smartTrack(tiles,47),'SW');
  tiles[59]='EW';
  assert.equal(smartTrack(tiles,47),null);
  tiles[10]='EW';
  assert.equal(smartTrack(tiles,11),'SW');
});

test('avoid laying a dead straight into a perpendicular track or a three-way junction',()=>{
  const tiles=blank();
  tiles[40]='EW';
  tiles[42]='NS';
  tiles[29]='EW';
  assert.equal(smartTrack(tiles,41),'SW');
  tiles[42]=0;
  tiles[30]=tiles[54]='NS';
  assert.equal(smartTrack(tiles,41),'SW');
});

function park(board,id,cars=consist){
  const before=structuredClone(board),index=findParking(board,id,cars);
  assert.deepEqual(board,before,'parking lookup changed a live snapshot');
  assert.notEqual(index,null);
  assert.equal(occupied(board,index),false);
  assert.equal(editLayout(board,id,{action:'spawn',index,consist:cars,swap:true}),undefined);
  assert.equal(validateLayout(board),'');
  return trainLayout(board,trainForDriver(board,id));
}

test('park far from traffic on a closed circuit even with a more distant open line',()=>{
  const board=createLayout(0);
  board.tiles.fill('EW',0,COLS);
  const train=park(board,'guest');
  assert.ok(train.index>=COLS);
  for(const p of layoutPoses(train))for(const q of layoutPoses(board))
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>4);
});

test('choose a free second circuit, and use only active turnout paths for routing',()=>{
  const board=createLayout(0);
  editLayout(board,'guest',{action:'double'});
  const inner=doublePlan().map(p=>p.index);
  const branched=structuredClone(board);
  branched.tiles[27]='WEN1';
  assert.ok(inner.includes(park(board,'guest').index));
  assert.ok(!inner.includes(park(branched,'guest').index));
});

test('keep the full consist off points and equipment when a clear spot is available',()=>{
  const board=createLayout(0);
  editLayout(board,'guest',{action:'siding',revision:0});
  board.signals[25]='red';
  board.sensor=37;
  const train=park(board,'guest',['diesel','container','tank','tank','container']);
  for(const i of [15,20,25,37])assert.equal(occupied(train,i),false);
});

test('allow a stopped shared driver to swap, but never evict a moving or private train',()=>{
  const board=createLayout(0);
  board.driver='owner';
  board.level=1;
  assert.equal(findParking(board,'owner',consist),null);
  board.level=0;
  park(board,'owner');
  assert.equal(board.driver,null);
  assert.equal(findParking(board,'owner',consist),null);
});

test('respect automatic freight, occupied cars and the six manual train limit',()=>{
  const board=createLayout(0);
  board.driver='host';
  editLayout(board,'host',{action:'double'});
  assert.equal(editLayout(board,'host',{action:'auto',index:26}),undefined);
  for(let i=1;i<MAX_TRAINS;i++)park(board,'guest'+i);
  assert.equal(findParking(board,'extra',consist),null);
});

test('a single engine can use tile zero, but incomplete consists and invalid requests fail',()=>{
  const board=createLayout(0);
  board.tiles=blank();
  assert.equal(findParking(board,'guest',consist),null);
  board.tiles[board.index]=board.tiles[0]='EW';
  assert.equal(findParking(board,'guest',consist),null);
  assert.equal(findParking(board,'guest',['coach']),null);
  assert.equal(findParking(board,null,['steam']),null);
  assert.equal(park(board,'guest',['steam']).index,0);
  assert.equal(findParking(board,'extra',['steam']),null);
});
