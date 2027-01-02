// node --test tools/test_play_fit.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {fitOval} from '../live/play/model-fit.mjs';
import {BED_MM,PARTS,geometry,inspectGauge,encodeGauge,decodeGauge,gaugeRoute,gaugeCapacity,sampleGauge} from '../live/play/model-gauge.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
function check(options){
  const result=fitOval(options);
  assert.ok(result.ok,result.reason);
  const {board,radius,footprint,length,capacity}=result;
  assert.equal(board.width,options.width);
  assert.equal(board.height,options.height);
  const report=inspectGauge(board);
  assert.deepEqual(report.issues,[]);
  assert.equal(report.closed,true);
  assert.equal(report.minRadius,radius);
  const restored=decodeGauge(encodeGauge(board));
  assert.deepEqual(restored,board);
  const route=gaugeRoute(restored);
  assert.equal(route.closed,true);
  assert.equal(route.segments.length,board.pieces.length);
  assert.equal(length,route.length);
  assert.equal(capacity,gaugeCapacity(route));
  assert.ok(capacity>0);
  assert.deepEqual(sampleGauge(route,length),sampleGauge(route,0));
  // Measure the actual roadbed, independently of the planner's dimensions.
  const points=board.pieces.flatMap(piece=>geometry(piece).paths.flat());
  for(const [axis,side] of [['x','width'],['y','height']]){
    const coordinates=points.map(p=>p[axis]);
    const low=Math.min(...coordinates)-BED_MM/2,high=Math.max(...coordinates)+BED_MM/2;
    near(high-low,footprint[side]);
    near(low,options[side]-high);
    assert.ok(low>=(options.margin??40)-1e-7);
  }
  return result;
}

test('automatic radius changes at the exact roadbed and safety margin boundaries',()=>{
  for(const [height,radius] of [[602,249],[667,249],[668,282],[733,282],[734,315]]){
    const fit=check({width:1800,height});
    assert.equal(fit.radius,radius);
    assert.ok(fit.footprint.width+80+62>1800);
    assert.equal(fit.footprint.height,radius*2+24);
    assert.deepEqual(fit.missing,[]);
  }
  const small=fitOval({width:1800,height:601});
  assert.equal(small.ok,false);
  assert.match(small.reason,/602/);
  assert.equal(fitOval({width:1800,height:733,radius:315}).ok,false);
});

test('a pure circle works at exact size, including zero and maximum margins',()=>{
  for(const [radius,margin] of [[249,0],[282,40],[315,200]]){
    const size=2*radius+24+2*margin;
    const fit=check({width:size,height:size+61,radius,margin});
    assert.equal(fit.board.pieces.length,8);
    near(fit.length,2*Math.PI*radius);
    assert.ok(fit.board.pieces.every(p=>p.part==='R'+radius+'-45'));
    assert.equal(fitOval({width:size-1,height:size,radius,margin}).ok,false);
  }
});

test('a portrait table turns the whole oval through 90 degrees without swapping the saved table',()=>{
  const wide=check({width:1800,height:900,radius:249});
  const tall=check({width:900,height:1800,radius:249});
  assert.deepEqual(wide.footprint,{width:1700,height:522});
  assert.deepEqual(tall.footprint,{width:522,height:1700});
  near(wide.length,2*Math.PI*249+2*1178);
  near(tall.length,wide.length);
  assert.equal(tall.board.pieces[0].angle,90);
  const ids=wide.board.pieces.map(p=>p.part);
  for(const part of ['S248','S124','S62'])assert.ok(ids.includes(part));
});

test('stock may use unlike straights for opposing sides and reverse left-hand curves',()=>{
  const stock=Object.freeze({S248:1,S124:2,S62:0,'R315-45':5,'L315-45':3,TL:0});
  const fit=check({width:1850,height:850,stock});
  assert.deepEqual(fit.missing,[]);
  assert.deepEqual(fit.board.stock,stock);
  assert.equal(fit.footprint.width,654+248);
  assert.deepEqual(fit.board.pieces.filter(p=>!PARTS[p.part].radius).map(p=>p.part),['S248','S124','S124']);
  assert.equal(gaugeRoute(fit.board).segments.filter(s=>s.reverse).length,3);
  const mirror=check({width:602,height:602,stock:{'R249-45':1,'L249-45':7}});
  assert.equal(gaugeRoute(mirror.board).segments.filter(s=>s.reverse).length,1);
  assert.deepEqual(mirror.missing,[]);
});

test('insufficient inventory yields a full editable plan and exact missing parts without altering input',()=>{
  const stock=Object.freeze({S248:1,S124:0,S62:0,'R282-45':3,'L282-45':0,TR:null});
  const fit=check({width:1102,height:668,stock});
  assert.deepEqual(fit.footprint,{width:1022,height:588});
  assert.deepEqual(fit.missing,[{part:'S62',count:2},{part:'S124',count:2},
    {part:'S248',count:1},{part:'R282-45',count:5}]);
  assert.deepEqual(fit.board.stock,{'L282-45':0,TR:null});
  assert.equal(stock.S248,1);
  assert.equal(stock['R282-45'],3);
});

test('the largest table works even when all straight track must be S62',()=>{
  const fit=check({width:4000,height:4000,margin:0,radius:249,stock:{S248:0,S124:0,S62:null}});
  assert.equal(fit.board.pieces.length,8+2*56);
  assert.equal(fit.footprint.width,522+56*62);
  assert.deepEqual(fit.missing,[]);
});

test('bad sizes, non-integer settings, unknown inventory and invalid quantities are rejected',()=>{
  const valid={width:1200,height:900};
  for(const opts of [undefined,null,{},...[{width:399},{width:4001},{width:700.1},{height:'900'},
    {height:Infinity},{radius:283},{radius:null},{margin:-1},{margin:200.1},{margin:0.1},
    {stock:null},{stock:[]},{stock:{S62:1.5}},{stock:{S123:8}},{stock:{S62:-1}}].map(o=>({...valid,...o}))]){
    const result=fitOval(opts);
    assert.equal(result.ok,false);
    assert.ok(result.reason);
  }
});

test('auto tries a tighter in-stock curve but a chosen radius never changes',()=>{
  const opts={width:1200,height:900,stock:{'R315-45':0,'L315-45':0,'R282-45':8}};
  assert.equal(check(opts).radius,282);
  const forced=check({...opts,radius:315});
  assert.equal(forced.radius,315);
  assert.deepEqual(forced.missing,[{part:'R315-45',count:8}]);
});
