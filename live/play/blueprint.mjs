// Record only the physical layout and shared train positions. Session identity,
// speed, controls and timers never leave the table. Keep these ordinals stable.
import {createLayout,validateLayout,makeAuto,MAX_TRAINS,trainForDriver} from './layout.mjs';

const rails=[0,'EW','NS','NE','ES','SW','WN',
  ...['WEN','WES','EWN','EWS','NSE','NSW','SNE','SNW'].flatMap(t=>[t+'0',t+'1'])];
const scenery=[null,'home','shop','trees','station','field'];
const structures=[null,'bridge','tunnel','turntable'];
const signals=[null,'auto','red'];
const stock=[null,'electric','diesel','steam','coach','container','tank'];
const edges='NESW';
// N1: 96 pairs of rail/accessory bytes, sensor, flags, five cars, two
// 10-byte poses and two check bytes. N2 inserts 16 bytes per additional
// train before the check. Even six manual trains fit a 512-byte WS frame.
const baseLength=221,trainLength=16;
const encodedLength=n=>2+Math.ceil(n*4/3);
function check(bytes){
  let value=0;
  for(let i=0;i<bytes.length-2;i++)value=(value*31+bytes[i])%65521;
  return value;
}
function text(bytes){
  const version=bytes.length===baseLength?'N1':'N2';
  return version+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function encodeBlueprint(l){
  // Always serialize the original table, never a driver's private cab view.
  if(!l||l.private||l.auto?.private||validateLayout(l))return null;
  const trains=l.trains.filter(t=>!t.private),length=baseLength+trainLength*trains.length;
  const b=new Uint8Array(length),v=new DataView(b.buffer);
  for(let i=0;i<96;i++){
    b[i*2]=rails.indexOf(l.tiles[i]);
    b[i*2+1]=l.tiles[i]?structures.indexOf(l.structures[i]??null)+4*signals.indexOf(l.signals[i]??null):
      scenery.indexOf(l.decor[i]??null);
  }
  b[192]=l.sensor??96;
  b[193]=(l.siding?1:0)|(l.reverse?2:0)|(l.auto?4:0)|(l.auto?.reverse?8:0);
  l.consist.forEach((part,i)=>b[194+i]=stock.indexOf(part));
  function pose(train,at){
    b[at]=train.index;
    b[at+1]=edges.indexOf(train.exit);
    v.setFloat64(at+2,train.progress);
  }
  pose(l,199);
  if(l.auto)pose(l.auto,209);
  trains.forEach((train,i)=>{
    const at=baseLength-2+i*trainLength;
    b[at]=train.key|(train.reverse?128:0);
    train.consist.forEach((part,j)=>b[at+1+j]=stock.indexOf(part));
    pose(train,at+6);
  });
  v.setUint16(length-2,check(b));
  return text(b);
}

export function decodeBlueprint(code){
  if(typeof code!=='string'||code.length>encodedLength(baseLength+trainLength*(MAX_TRAINS-1))||
    !/^N[12][A-Za-z0-9_-]+$/.test(code))return null;
  const length=Math.floor((code.length-2)*3/4);
  if(length<baseLength||encodedLength(length)!==code.length||(length-baseLength)%trainLength||
    (code[1]==='1')!==(length===baseLength))return null;
  const raw=atob(code.slice(2).replaceAll('-','+').replaceAll('_','/'));
  const b=Uint8Array.from(raw,c=>c.charCodeAt(0)),v=new DataView(b.buffer);
  if(b.length!==length||v.getUint16(length-2)!==check(b))return null;
  const l=createLayout(0);
  for(let i=0;i<96;i++){
    const rail=b[2*i],part=b[2*i+1];
    if(rail>=rails.length||part>=(rail?12:scenery.length))return null;
    l.tiles[i]=rails[rail];
    if(!rail&&part)l.decor[i]=scenery[part];
    if(rail&&part%4)l.structures[i]=structures[part%4];
    if(rail&&part>=4)l.signals[i]=signals[part>>2];
  }
  l.sensor=b[192]===96?null:b[192];
  l.siding=!!(b[193]&1);
  l.reverse=!!(b[193]&2);
  function stockAndPose(train,at){
    train.consist=Array.from(b.slice(at,at+5),n=>stock[n]).filter(Boolean);
    train.freight=train.consist.some(car=>car==='container'||car==='tank');
    train.index=b[at+5];train.exit=edges[b[at+6]];train.progress=v.getFloat64(at+7);
  }
  stockAndPose(l,194);
  if(b[193]&4){
    l.auto=makeAuto(b[209],edges[b[210]],v.getFloat64(211));
    l.auto.reverse=!!(b[193]&8);
  }
  for(let at=baseLength-2;at<length-2;at+=trainLength){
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
