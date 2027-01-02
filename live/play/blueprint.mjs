// Record only the physical layout and shared train positions. Session identity,
// speed, controls and timers never leave the table. Keep these ordinals stable.
import {COLS,ROWS,ROW_STEP,MAX_ROWS,createLayout,validateLayout,makeAuto,MAX_TRAINS,MAX_CARS,trainForDriver} from './layout.mjs?v=2027010501';

const rails=[0,'EW','NS','NE','ES','SW','WN',
  ...['WEN','WES','EWN','EWS','NSE','NSW','SNE','SNW'].flatMap(t=>[t+'0',t+'1'])];
const scenery=[null,'home','shop','trees','station','field'];
const structures=[null,'bridge','tunnel','turntable'];
const signals=[null,'auto','red'];
const stock=[null,'electric','diesel','steam','coach','container','tank'];
const edges='NESW';
// N1: 96 pairs of rail/accessory bytes, sensor, flags, five cars, two
// 10-byte poses and two check bytes. N2 inserts 16 bytes per additional
// train before the check. N3 extends just the cell pairs. Each extra
// section costs 96 bytes, more than five extra trains (80 bytes), so
// the byte count identifies the number of sections unambiguously.
// N4 extends each index into a spare bit of its adjacent flag byte,
// keeping N1–N3 identical, including their null sensor convention.
const metadata=29,trainLength=16,baseCells=COLS*ROWS,sectionBytes=COLS*ROW_STEP*2;
const baseLength=baseCells*2+metadata,maxLength=COLS*MAX_ROWS*2+metadata+trainLength*(MAX_TRAINS-1);
const version=(cells,extra)=>cells>255?'N4':cells>baseCells?'N3':extra?'N2':'N1';
const encodedLength=n=>2+Math.ceil(n*4/3);
function check(bytes){
  let value=0;
  for(let i=0;i<bytes.length-2;i++)value=(value*31+bytes[i])%65521;
  return value;
}
function text(bytes){
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}

// Keep the same five bytes for every train. Original 1–5 car codes are
// byte-for-byte unchanged. Longer trains set the high flag and pack up to
// twelve 3-bit stock IDs into the remaining 36 payload bits, zero padded.
function writeStock(view,at,consist){
  if(consist.length<=5){
    consist.forEach((part,i)=>view.setUint8(at+i,stock.indexOf(part)));
    return;
  }
  const packed=consist.reduceRight((n,part)=>n*8+stock.indexOf(part),0);
  view.setUint8(at,128+Math.floor(packed/2**32));
  view.setUint32(at+1,packed);
}
function readStock(view,at){
  const first=view.getUint8(at);
  if(!(first&128))return Array.from({length:5},(_,i)=>stock[view.getUint8(at+i)]).filter(Boolean);
  let packed=(first&15)*2**32+view.getUint32(at+1);
  const consist=[];
  for(let i=0;packed&&i<MAX_CARS;i++){
    consist.push(stock[packed%8]);
    packed=Math.floor(packed/8);
  }
  return consist;
}
export function encodeBlueprint(l){
  // Always serialize the original table, never a driver's private cab view.
  if(!l||l.private||l.auto?.private||validateLayout(l))return null;
  const cells=l.tiles.length,meta=cells*2,trains=l.trains.filter(t=>!t.private);
  const length=meta+metadata+trainLength*trains.length;
  const b=new Uint8Array(length),v=new DataView(b.buffer);
  for(let i=0;i<cells;i++){
    b[i*2]=rails.indexOf(l.tiles[i]);
    b[i*2+1]=l.tiles[i]?structures.indexOf(l.structures[i]??null)+4*signals.indexOf(l.signals[i]??null):
      scenery.indexOf(l.decor[i]??null);
  }
  const sensor=l.sensor??cells;
  b[meta]=sensor;
  b[meta+1]=((sensor>>>8)<<4)|(l.siding?1:0)|(l.reverse?2:0)|(l.auto?4:0)|(l.auto?.reverse?8:0);
  writeStock(v,meta+2,l.consist);
  function pose(train,at){
    b[at]=train.index;
    b[at+1]=edges.indexOf(train.exit)|((train.index>>>8)<<2);
    v.setFloat64(at+2,train.progress);
  }
  pose(l,meta+7);
  if(l.auto)pose(l.auto,meta+17);
  trains.forEach((train,i)=>{
    const at=meta+metadata-2+i*trainLength;
    b[at]=train.key|(train.reverse?128:0);
    writeStock(v,at+1,train.consist);
    pose(train,at+6);
  });
  v.setUint16(length-2,check(b));
  return version(cells,trains.length)+text(b);
}

export function decodeBlueprint(code){
  if(typeof code!=='string'||code.length>encodedLength(maxLength)||!/^N[1234][A-Za-z0-9_-]+$/.test(code))return null;
  const length=Math.floor((code.length-2)*3/4);
  if(length<baseLength||encodedLength(length)!==code.length)return null;
  const meta=baseCells*2+Math.floor((length-baseLength)/sectionBytes)*sectionBytes,cells=meta/2;
  const extra=(length-meta-metadata)/trainLength;
  if(!Number.isInteger(extra)||extra>=MAX_TRAINS||code.slice(0,2)!==version(cells,extra))return null;
  const raw=atob(code.slice(2).replaceAll('-','+').replaceAll('_','/'));
  const b=Uint8Array.from(raw,c=>c.charCodeAt(0)),v=new DataView(b.buffer);
  if(b.length!==length||v.getUint16(length-2)!==check(b))return null;
  const l=createLayout(0);
  for(let i=0;i<cells;i++){
    const rail=b[2*i],part=b[2*i+1];
    if(rail>=rails.length||part>=(rail?12:scenery.length))return null;
    l.tiles[i]=rails[rail];
    if(!rail&&part)l.decor[i]=scenery[part];
    if(rail&&part%4)l.structures[i]=structures[part%4];
    if(rail&&part>=4)l.signals[i]=signals[part>>2];
  }
  const sensor=b[meta]+((b[meta+1]&16)<<4);
  l.sensor=sensor===cells?null:sensor;
  l.siding=!!(b[meta+1]&1);
  l.reverse=!!(b[meta+1]&2);
  function stockAndPose(train,at){
    train.consist=readStock(v,at);
    train.freight=train.consist.some(car=>car==='container'||car==='tank');
    train.index=b[at+5]+((b[at+6]&4)<<6);train.exit=edges[b[at+6]&3];train.progress=v.getFloat64(at+7);
  }
  stockAndPose(l,meta+2);
  if(b[meta+1]&4){
    l.auto=makeAuto(b[meta+17]+((b[meta+18]&4)<<6),edges[b[meta+18]&3],v.getFloat64(meta+19));
    l.auto.reverse=!!(b[meta+1]&8);
  }
  for(let at=meta+metadata-2;at<length-2;at+=trainLength){
    const train={key:b[at]&127,reverse:!!(b[at]&128),driver:null,
      speed:0,level:0,target:0,blocked:false,dwellUntil:0,waiting:''};
    stockAndPose(train,at+1);
    l.trains.push(train);
  }
  // Re-encoding also checks unused fields, padding and reserved bits.
  return encodeBlueprint(l)===code?l:null;
}

export function restoreLayout(l,id,m){
  if(!id||!trainForDriver(l,id))return '只有駕駛能載入作品。';
  if(l.people.length!==1||l.people[0].id!==id)return '請等其他玩家離桌後再載入作品。';
  if(m.revision!==l.revision)return '桌面已更新，請重新確認後再載入。';
  const next=decodeBlueprint(m.code);
  if(!next)return '作品格式不正確，請檢查分享連結。';
  Object.assign(l,next,{driver:id,people:l.people,time:l.time,revision:l.revision+1});
}
