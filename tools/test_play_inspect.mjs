// node --test tools/test_play_inspect.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';
import {COLS,ROWS,MAX_ROWS,TILES,TURNOUTS,createLayout,doublePlan,sidingPlan,editLayout} from '../live/play/layout.mjs';
import {inspectTrack,repairSites} from '../live/play/model-inspect.mjs';

const blank=(rows=ROWS)=>Array(COLS*rows).fill(0);

test('empty, single and double circuits count physical pieces once and never change the board',()=>{
  assert.deepEqual(inspectTrack(blank()),{gaps:[],loops:0,straight:0,curves:0,points:0});
  const {tiles}=createLayout(0);
  assert.deepEqual(inspectTrack(tiles),{gaps:[],loops:1,straight:24,curves:4,points:0});
  for(const {index,tile} of doublePlan())tiles[index]=tile;
  assert.deepEqual(inspectTrack(Object.freeze(tiles)),{gaps:[],loops:2,straight:40,curves:8,points:0});
});

test('the same repair is offered from both loose ends for all six ordinary track shapes',()=>{
  const {tiles}=createLayout(0);
  for(const tile of TILES){
    const target=tiles.indexOf(tile),broken=tiles.slice();
    broken[target]=0;
    const {gaps,loops}=inspectTrack(Object.freeze(broken));
    assert.equal(loops,0);
    assert.equal(gaps.length,2);
    assert.ok(gaps.every(g=>g.target===target&&g.tile===tile));
    assert.notEqual(gaps[0].index,gaps[1].index);
  }
});

test('never suggest a rail for a single end, a three or four way junction or occupied ground',()=>{
  const tiles=blank(),at=i=>inspectTrack(tiles).gaps.filter(g=>g.target===i);
  tiles[40]='EW';
  assert.deepEqual(at(41),[{index:40,side:'E',target:41,tile:null}]);
  tiles[29]='WES0'; // Its south port is physically present even when not selected.
  assert.deepEqual(at(41),[
    {index:29,side:'S',target:41,tile:'WN'},
    {index:40,side:'E',target:41,tile:'WN'}
  ]);
  tiles[42]='EW';
  assert.equal(at(41).length,3);
  assert.ok(at(41).every(g=>g.tile===null));
  tiles[53]='NS';
  assert.equal(at(41).length,4);
  assert.ok(at(41).every(g=>g.tile===null));
  tiles[41]='NS';
  assert.deepEqual(at(41),[
    {index:40,side:'E',target:41,tile:null},
    {index:42,side:'W',target:41,tile:null}
  ]);
});

test('a connected siding needs both switches aligned to run, while broken unused track still shows pins',()=>{
  const {tiles}=createLayout(0);
  for(const {index,tile} of sidingPlan())tiles[index]=tile;
  assert.deepEqual(inspectTrack(tiles),{gaps:[],loops:1,straight:26,curves:6,points:2});
  tiles[15]='WES1';
  assert.deepEqual(inspectTrack(tiles),{gaps:[],loops:0,straight:26,curves:6,points:2});
  tiles[20]='EWS1';
  assert.equal(inspectTrack(tiles).loops,1);
  tiles[27]=0;
  assert.equal(inspectTrack(tiles).loops,0);
  tiles[15]='WES0';tiles[20]='EWS0';
  const {gaps,loops}=inspectTrack(tiles);
  assert.equal(loops,1);
  assert.deepEqual(gaps,[
    {index:15,side:'S',target:27,tile:'NE'},
    {index:28,side:'W',target:27,tile:'NE'}
  ]);
});

test('all four table edges report null and never connect the end of a row to the next row',()=>{
  const tiles=blank(MAX_ROWS);
  tiles[0]='WN';tiles[11]='EW';tiles[12]='EW';tiles[479]='ES';
  const {gaps}=inspectTrack(tiles);
  assert.deepEqual(gaps.filter(g=>g.target===null).map(g=>[g.index,g.side]),[
    [0,'W'],[0,'N'],[11,'E'],[12,'W'],[479,'E'],[479,'S']
  ]);
  assert.ok(gaps.every(g=>g.tile===null));
  tiles[0]=0;tiles[1]='EW';tiles[12]='NS';
  assert.equal(inspectTrack(tiles).gaps.filter(g=>g.target===0&&g.tile==='ES').length,2);
});

test('a full 480-cell table counts short circuits independently, including the last cell',()=>{
  const tiles=blank(MAX_ROWS).map((_,i)=>[['ES','SW'],['NE','WN']][Math.floor(i/COLS)%2][i%2]);
  assert.deepEqual(inspectTrack(tiles),{gaps:[],loops:120,straight:0,curves:480,points:0});
  tiles[479]=0;
  const {gaps,loops}=inspectTrack(tiles);
  assert.equal(loops,119);
  assert.deepEqual(gaps,[
    {index:467,side:'S',target:479,tile:'WN'},
    {index:478,side:'E',target:479,tile:'WN'}
  ]);
});

test('physical gaps match every orange pin drawn by model-view, in order',
  {skip:!module.registerHooks&&'Node 22.15+ needed for the Three.js import map'},async()=>{
    const url=new URL('../live/play/vendor/three-0.160.0.module.min.js',import.meta.url).href;
    const hook=module.registerHooks({resolve:(id,ctx,next)=>id==='three'?{url,shortCircuit:true}:next(id,ctx)});
    try{
      const {openEnds}=await import('../live/play/model-view.mjs');
      const options=[0,...TILES,...TURNOUTS.flatMap(p=>[p,p.slice(0,3)+'1'])];
      const tiles=blank(MAX_ROWS).map((_,i)=>options[(i*13+Math.floor(i/COLS))%options.length]);
      const offsets={E:[.45,0],W:[-.45,0],N:[0,-.45],S:[0,.45]};
      assert.deepEqual(inspectTrack(tiles).gaps.map(({index,side})=>[
        index%COLS+offsets[side][0],Math.floor(index/COLS)+offsets[side][1]
      ]),openEnds(tiles));
    }finally{hook.deregister();}
  });

test('one repair per missing piece, scenery blocks the suggestion, stale repair is refused',()=>{
  const b=createLayout(0);
  b.tiles[17]=0;
  assert.deepEqual(repairSites(b).map(s=>[s.index,s.tile]),[[17,'EW']]);
  const patch={action:'track',tile:'EW',index:17,expected:0,revision:b.revision};
  b.decor[17]='home';
  assert.equal(repairSites(b)[0].tile,null);
  assert.ok(editLayout(b,1,patch));
  delete b.decor[17];
  assert.equal(editLayout(b,2,{action:'track',tile:0,index:16,expected:'EW'}),undefined);
  assert.ok(editLayout(b,1,patch));
  assert.equal(b.tiles[17],0);
});

test('show switch changes only when they restore a closed circuit',()=>{
  const b=createLayout(0);
  for(const {index,tile} of sidingPlan())b.tiles[index]=tile;
  b.tiles[15]='WES1';
  const sites=repairSites(b);
  assert.deepEqual(sites.map(s=>s.index),[15,20]);
  for(const {index} of sites){
    const copy={...b};
    assert.equal(editLayout(copy,1,{action:'switch',index,expected:b.tiles[index],revision:b.revision}),undefined);
    assert.equal(inspectTrack(copy.tiles).loops,1);
    assert.equal(repairSites(copy).length,0);
  }
});

test('releasing a manual stop preserves the block signal and never changes a stale or automatic signal',()=>{
  const b=createLayout(0);
  b.signals[18]='red';
  assert.ok(repairSites(b)[0].signal);
  const release={action:'signal',index:18,release:true,revision:0};
  assert.ok(editLayout(b,1,{...release,revision:1}));
  assert.equal(b.signals[18],'red');
  assert.equal(editLayout(b,1,release),undefined);
  assert.equal(b.signals[18],'auto');
  assert.ok(editLayout(b,1,{...release,revision:b.revision}));
  assert.equal(b.signals[18],'auto');
  assert.equal(repairSites(b).length,0);
});
