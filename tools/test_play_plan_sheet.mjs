// node --test tools/test_play_plan_sheet.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {PARTS,createGauge,placeGauge,starterGauge,ovalGauge,switchGauge} from '../live/play/model-gauge.mjs';
import {planSheet} from '../live/play/model-plan-sheet.mjs';

const labels=svg=>[...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map(m=>m[1]);
function sheet(board){
  const before=structuredClone(board),svg=planSheet(board);
  assert.deepEqual(board,before);
  assert.match(svg,/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="297mm" height="210mm"/);
  assert.ok(svg.endsWith('</svg>'));
  assert.doesNotMatch(svg,/Infinity|NaN|undefined|<!|<script|<foreignObject|href=|url\(|\son\w+=/i);
  for(const s of ['9 mm','道床寬 24 mm','比例尺','列印非 1:1','採購前請確認實物','train.sectools.tw/n-gauge/'])
    assert.ok(svg.includes(s),s);
  return svg;
}

test('default oval uses the real arc length, all 14 pieces and the outside face of the roadbed',()=>{
  const board=ovalGauge(),svg=sheet(board),values=labels(svg);
  assert.equal(planSheet(board),svg);
  for(const label of ['1800 × 900 mm','1800 mm','900 mm','3259.9 mm','282 mm','0 處',
    '含道床占地 1332 × 588 mm','上 156 mm','下 156 mm','左 234 mm','右 234 mm'])
    assert.ok(values.includes(label),label);
  const i=values.indexOf('小計');
  assert.deepEqual(values.slice(i+1,i+14),[
    'S248','直軌','248','6','1488','R282-45','右彎 45°','221.5','8','1771.9','合計','14','3259.9'
  ]);
  assert.equal(svg.match(/stroke-width="24"/g).length,14);
  // First piece starts at (528,168) and uses two rails 9 mm apart.
  assert.ok(svg.includes('M528 163.5L776 163.5')&&svg.includes('M528 172.5L776 172.5'));
});

test('straight, open and empty boards have no artificial curve radius',()=>{
  for(const board of [starterGauge(),createGauge()]){
    const values=labels(sheet(board));
    assert.ok(values.includes('無彎道'));
    assert.ok(values.includes(board.pieces.length?'2 處':'0 處'));
    assert.ok(values.includes(board.pieces.length?'含道床占地 248 × 24 mm':'0 mm'));
  }
});

test('extreme and rotated desktops preserve one uniform scale for rails and distances',()=>{
  for(const [width,height] of [[400,400],[400,4000],[4000,400],[4000,4000],[901,1801]]){
    const board=createGauge({width,height});
    assert.ok(placeGauge(board,'S248',{x:100,y:100,angle:height>width?90:0}).ok);
    const svg=sheet(board),values=labels(svg);
    assert.ok(values.includes(width+' mm')&&values.includes(height+' mm'));
    assert.ok(values.includes('含道床占地 '+(height>width?'24 × 248':'248 × 24')+' mm'));
    const [,scale]=svg.match(/id="tracks" transform="scale\(([\d.]+)\)"/);
    assert.ok(+scale>0&&width*scale<=922.001&&height*scale<=602.001);
    assert.ok(values.some(v=>/^每格 \d+ mm/.test(v)));
  }
});

test('all seventeen types fit in the parts table and turnouts count once',()=>{
  const board=createGauge({width:1250,height:1750});
  const types=Object.keys(PARTS);
  for(const [i,id] of types.entries()){
    assert.ok(placeGauge(board,id,{x:45+400*(i%3),y:145+280*Math.floor(i/3)}).ok,id);
  }
  const svg=sheet(board),values=labels(svg);
  assert.ok(values.includes('36 處'));
  assert.ok(values.includes('249 mm'));
  assert.ok(values.includes('2701.9 mm'));
  const start=values.indexOf('小計')+1;
  for(const [i,id] of types.entries()){
    assert.equal(values[start+5*i],id);
    assert.equal(values[start+5*i+3],'1');
  }
  assert.equal(svg.match(/stroke-width="24"/g).length,types.length+2);
  assert.ok(switchGauge(board,board.pieces.at(-1).id).ok);
  assert.equal(planSheet(board),svg);
});

test('untrusted descriptive fields are ignored and invalid dimensions and part keys are rejected',()=>{
  const board=starterGauge(),expected=sheet(board);
  const payload='"></text><script>alert(1)</script><text x="';
  board.name=board.pieces[0].label=payload;
  assert.equal(sheet(board),expected);
  assert.throws(()=>planSheet({...board,width:payload}),RangeError);
  assert.throws(()=>planSheet({...board,pieces:[{...board.pieces[0],part:payload}]}),RangeError);
  assert.throws(()=>planSheet({...board,pieces:[{...board.pieces[0],x:NaN}]}),RangeError);
});
