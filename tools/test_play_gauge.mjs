// node --test tools/test_play_gauge.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {PARTS,GAUGE_MM,BED_MM,OVAL_PARTS,createGauge,starterGauge,ovalGauge,geometry,
  inspectGauge,previewGauge,placeGauge,removeGauge,switchGauge,billOfMaterials,
  gaugeRoute,gaugeCapacity,sampleGauge,encodeGauge,decodeGauge} from '../live/play/model-gauge.mjs';

test('test runs use whole cars and reserve space to turn around at the end of an open line',()=>{
  assert.equal(gaugeCapacity(gaugeRoute(createGauge())),0);
  assert.equal(gaugeCapacity(gaugeRoute(starterGauge())),1);
  assert.equal(gaugeCapacity(gaugeRoute(ovalGauge())),12);
  for(const n of [1,3,8,12]){
    const length=n*117;
    assert.equal(gaugeCapacity({length,closed:true}),n);
    assert.equal(gaugeCapacity({length,closed:false}),n-1);
    assert.equal(gaugeCapacity({length:length+58,closed:false}),n);
  }
});

const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
const at=(p,x,y,angle)=>{
  close(p.x,x);close(p.y,y);
  close(((p.angle-angle+540)%360)-180,0);
};
function put(board,part,options){
  const before=structuredClone(board);
  const plan=previewGauge(board,part,options);
  assert.deepEqual(board,before);
  const result=placeGauge(board,part,options);
  assert.ok(result.ok,result.reason);
  assert.deepEqual(result,plan);
  return result;
}
function reject(board,part,options,code){
  const before=structuredClone(board);
  const result=placeGauge(board,part,options);
  assert.equal(result.ok,false);
  assert.equal(result.code,code);
  assert.deepEqual(board,before);
}
const after=(id,port=1)=>({target:{id,port}});
const row=(board,part)=>billOfMaterials(board).find(r=>r.part===part);

test('straight parts use physical lengths, opposite-facing end ports and tangent headings',()=>{
  assert.equal(GAUGE_MM,9);
  assert.equal(BED_MM,24);
  for(const length of [62,124,248]){
    const p={part:'S'+length,x:25,y:35,id:7,angle:90};
    const {ports,paths}=geometry(p);
    assert.equal(ports.length,2);
    assert.equal(paths.length,1);
    at(ports[0],25,35,270);
    at(ports[1],25,35+length,90);
    at(paths[0][0],25,35,90);
    assert.equal(ports[1].id,p.id);
    assert.equal(ports[1].port,1);
    assert.equal(PARTS[p.part].length,length);
  }
});

test('each radius, sweep and handedness forms a true circle at a non-grid starting angle',()=>{
  for(const part of Object.values(PARTS).filter(p=>p.type==='curve')){
    const board=createGauge(),sign=Math.sign(part.degrees),a=11.125*Math.PI/180;
    const x=900+sign*Math.sin(a)*part.radius,y=450-sign*Math.cos(a)*part.radius;
    const count=360/Math.abs(part.degrees);
    for(let i=0;i<count;i++){
      const plan=placeGauge(board,part.id,i?after(i):{x,y,angle:11.125});
      assert.ok(plan.ok,part.id+' '+plan.reason);
      assert.equal(plan.links.length,i===0?0:i===count-1?2:1);
    }
    const status=inspectGauge(board),route=gaugeRoute(board);
    assert.deepEqual(status.issues,[]);
    assert.equal(status.minRadius,part.radius);
    assert.ok(status.closed&&route.closed);
    assert.equal(status.open.length,0);
    assert.equal(status.links.length,count);
    close(route.length,2*Math.PI*part.radius);
    for(const t of [-1.87,-.05,0,.00023,.12839,.251,.83,1,2.3]){
      const p=sampleGauge(route,route.length*t),heading=a+sign*2*Math.PI*t;
      close(p.x,900+sign*Math.sin(heading)*part.radius);
      close(p.y,450-sign*Math.cos(heading)*part.radius);
      close(Math.cos(p.angle*Math.PI/180),Math.cos(heading));
      close(Math.sin(p.angle*Math.PI/180),Math.sin(heading));
    }
  }
});

test('starter and identical hand-built oval agree, including position, inventory and closure',()=>{
  const board=starterGauge();
  assert.equal(board.pieces.length,1);
  at(board.pieces[0],528,168,0);
  for(let i=1;i<OVAL_PARTS.length;i++){
    const status=inspectGauge(board);
    assert.equal(status.open.length,2);
    assert.equal(status.closed,false);
    put(board,OVAL_PARTS[i],after(i));
  }
  assert.deepEqual(board,ovalGauge());
  assert.equal(row(board,'S248').count,6);
  assert.equal(row(board,'R282-45').count,8);
  assert.equal(row(board,'S62').left,null);
  const route=gaugeRoute(board);
  close(route.length,6*248+2*Math.PI*282);
  at(sampleGauge(route,0),528,168,0);
  at(sampleGauge(route,route.length/2),1272,732,180);
  at(sampleGauge(route,3*248+Math.PI*282/2),1554,450,90);
  at(sampleGauge(route,-route.length),528,168,0);
  assert.equal(sampleGauge(route,NaN),null);
  assert.equal(sampleGauge(route,Infinity),null);
});

test('free touch snaps to a nearby port, reverse builds rotate around the selected end',()=>{
  const b=starterGauge();
  const snap=put(b,'S124',{x:780,y:173,angle:153});
  at(snap.piece,776,168,0);
  assert.equal(snap.links.length,1);
  const backward=put(b,'S62',{...after(1,0),port:1});
  at(backward.piece,466,168,0);
  const curve=put(b,'L315-45',{...after(2),port:1});
  at(curve.ports[1],900,168,180);
  const reverse=gaugeRoute(b,{id:curve.piece.id,port:0});
  assert.deepEqual(reverse.segments.map(t=>t.id),[4,2,1,3]);
  assert.equal(reverse.closed,false);
  at(sampleGauge(reverse,reverse.length),466,168,180);
  assert.equal(sampleGauge(reverse,-.1),null);
  assert.equal(sampleGauge(reverse,reverse.length+.1),null);
  reject(b,'S62',after(1),'occupied');
  reject(b,'S62',{...after(3,0),port:2},'port');
  reject(b,'S62',after(1000),'occupied');
});

test('a visible gap is not a connection, and snap zero preserves a deliberate gap',()=>{
  const board=starterGauge();
  const next=put(board,'S62',{x:776.1,y:168,angle:0,snap:0});
  assert.equal(next.links.length,0);
  assert.equal(inspectGauge(board).open.length,4);
  assert.equal(gaugeRoute(board).length,248);
  removeGauge(board,next.piece.id);
  put(board,'S62',{x:789,y:168,angle:0});
  assert.equal(inspectGauge(board).open.length,4);
});

test('collisions check swept roadbeds along straights, curves and turnout branches',()=>{
  const b=createGauge();
  put(b,'S248',{x:500,y:300});
  reject(b,'S62',{x:600,y:270,angle:90},'collision');
  reject(b,'S248',{x:505,y:300,snap:0},'collision');
  reject(b,'S248',{x:500,y:323.99},'collision');
  put(b,'S248',{x:500,y:324});
  reject(b,'S62',{x:748,y:300,angle:90,snap:0},'collision');
  const c=createGauge();
  put(c,'R282-45',{x:900,y:150});
  reject(c,'S124',{x:1000,y:110,angle:90},'collision');
  const t=createGauge();
  put(t,'TR',{x:500,y:300});
  reject(t,'S62',{x:680,y:332,snap:0},'collision');
});

test('roadbed width, rotated arc extrema and minimum radius are enforced before committing',()=>{
  const b=createGauge({minRadius:282,width:1000,height:900});
  reject(b,'S62',{x:25,y:11.99},'bounds');
  put(b,'S62',{x:0,y:12});
  reject(b,'S62',{x:950,y:100},'bounds');
  reject(b,'L249-15',{x:250,y:250},'radius');
  put(b,'R282-15',{x:250,y:250});
  b.minRadius=315;
  assert.equal(inspectGauge(b).issues[0].code,'radius');
  b.minRadius=282;
  const arc=createGauge(),a=20*Math.PI/180;
  // The arc dips below the top boundary in between its two in-bounds ends.
  reject(arc,'R282-45',{x:700,y:11.999+282*(1-Math.cos(a)),angle:-20},'bounds');
  put(arc,'R282-45',{x:700,y:12+282*(1-Math.cos(a)),angle:-20});
});

test('inventory is returned on removal and reveals overspending if limits change',()=>{
  const board=createGauge({stock:{S62:1,TR:0,S248:null}});
  put(board,'S62',{x:500,y:200});
  assert.deepEqual(row(board,'S62'),{part:'S62',count:1,stock:1,left:0});
  reject(board,'S62',after(1),'stock');
  reject(board,'TR',after(1),'stock');
  put(board,'S248',after(1));
  board.stock.S62=0;
  assert.equal(inspectGauge(board).issues[0].code,'stock');
  assert.equal(encodeGauge(board),null);
  assert.ok(removeGauge(board,1).ok);
  assert.equal(row(board,'S62').left,0);
  assert.equal(removeGauge(board,1).ok,false);
  assert.equal(inspectGauge(board).issues.length,0);
  assert.equal(switchGauge(board,2).ok,false);
  board.stock.S62=1;
  put(board,'S62',{...after(2,0),port:1});
});

test('mirrored 248 mm turnouts close a passing loop at exactly 33 mm spacing in either direction',()=>{
  const b=createGauge();
  const start=put(b,'TR',{x:500,y:400});
  at(start.ports[1],748,400,0);
  at(start.ports[2],748,433,0);
  put(b,'S248',after(1));
  put(b,'S248',after(1,2));
  const finish=put(b,'TL',{...after(2),port:1});
  assert.equal(finish.links.length,2);
  assert.equal(inspectGauge(b).open.length,2);
  const direct=gaugeRoute(b);
  assert.deepEqual(direct.segments.map(s=>s.id),[1,2,4]);
  assert.equal(direct.length,744);
  at(sampleGauge(direct,372),872,400,0);
  assert.ok(switchGauge(b,1).ok);
  const stopped=gaugeRoute(b);
  assert.deepEqual(stopped.segments.map(s=>s.id),[1,3]);
  assert.match(stopped.reason,/道岔/);
  assert.ok(switchGauge(b,4).ok);
  const side=gaugeRoute(b),back=gaugeRoute(b,{id:4});
  assert.deepEqual(side.segments.map(s=>s.id),[1,3,4]);
  assert.ok(side.length>744);
  at(sampleGauge(side,side.length/2),872,433,0);
  close(back.length,side.length);
  for(const t of [.012,.22,.52,.82,.9]){
    const pos=sampleGauge(side,side.length*t);
    at(sampleGauge(back,back.length*(1-t)),pos.x,pos.y,pos.angle+180);
  }
  assert.deepEqual(decodeGauge(encodeGauge(b)),b);
});

test('independent circuits and unused sidings do not block a complete route',()=>{
  const b=ovalGauge();
  assert.ok(removeGauge(b,2).ok);
  const turnout=put(b,'TL',after(1));
  assert.equal(turnout.links.length,2);
  assert.equal(inspectGauge(b).closed,false);
  assert.ok(gaugeRoute(b).closed);
  switchGauge(b,turnout.piece.id);
  assert.equal(gaugeRoute(b).closed,false);
  switchGauge(b,turnout.piece.id);
  const first=put(b,'R249-45',{x:900,y:201}).piece;
  for(let n=1;n<8;n++)put(b,'R249-45',after(first.id+n-1));
  const inner=gaugeRoute(b,{id:first.id});
  assert.ok(inner.closed&&gaugeRoute(b).closed);
  close(inner.length,Math.PI*498);
});

test('G1 only restores valid material, geometry, exposed ends and switch states',()=>{
  const board=ovalGauge(),code=encodeGauge(board);
  assert.match(code,/^G1[\w-]+$/);
  assert.deepEqual(decodeGauge(code),board);
  assert.equal(encodeGauge(decodeGauge(code)),code);
  assert.deepEqual(decodeGauge(encodeGauge(createGauge())),createGauge());
  for(const bad of [null,{},[],0,'','G1','G2'+code.slice(2),code+'=',code.slice(0,-3),'G1'+'a'.repeat(140000)])
    assert.equal(decodeGauge(bad),null);
  for(const edit of [
    p=>p[0]=1,p=>p[2]=315,p=>p[3]={S248:1},p=>p[3]={bad:2},p=>p[4][0][0]=2,
    p=>p[4][0][1]='bad',p=>p[4][0][2]=-1,p=>p[4][0][3]=10,p=>p[4][0][4]=360,
    p=>p[4][0][5]=1,p=>p[4][0]=null,p=>p[4].push([15,'S62',550,168,0,0])
  ]){
    const p=JSON.parse(Buffer.from(code.slice(2),'base64url'));
    edit(p);
    assert.equal(decodeGauge('G1'+Buffer.from(JSON.stringify(p)).toString('base64url')),null);
  }
});

test('bad parameters and empty boards cannot silently introduce invalid pieces',()=>{
  assert.throws(()=>createGauge({stock:{S62:-1}}));
  assert.throws(()=>createGauge({width:NaN}));
  assert.throws(()=>createGauge({minRadius:-1}));
  const b=createGauge();
  assert.equal(inspectGauge(b).closed,false);
  assert.equal(gaugeRoute(b).length,0);
  assert.equal(sampleGauge(gaugeRoute(b),0),null);
  assert.equal(geometry({part:'constructor',x:1,y:1}),null);
  reject(b,'__proto__',{x:20,y:10},'part');
  reject(b,'S62',{x:20,y:Infinity},'pose');
  reject(b,'S62',{x:20,y:50,snap:-1},'pose');
  reject(b,'S62',{x:20,y:50,angle:'0'},'pose');
  assert.equal(encodeGauge({...b,pieces:[null]}),null);
});
