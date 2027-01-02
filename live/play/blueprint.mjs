// N1 records only the physical layout and train positions. Session identity,
// speed, controls and timers never leave the table. Keep these ordinals stable.
import {createLayout,validateLayout,makeAuto} from './layout.mjs';

const rails=[0,'EW','NS','NE','ES','SW','WN',
  ...['WEN','WES','EWN','EWS','NSE','NSW','SNE','SNW'].flatMap(t=>[t+'0',t+'1'])];
const scenery=[null,'home','shop','trees','station','field'];
const structures=[null,'bridge','tunnel','turntable'];
const signals=[null,'auto','red'];
const stock=[null,'electric','diesel','steam','coach','container','tank'];
const edges='NESW';
// 96 pairs of rail/accessory bytes, sensor, flags, five cars, two 10-byte
// poses and two check bytes. The URL-safe string fits one 512-byte WS frame.
const length=221;
function check(bytes){
  let value=0;
  for(let i=0;i<length-2;i++)value=(value*31+bytes[i])%65521;
  return value;
}
function text(bytes){
  return 'N1'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function encodeBlueprint(l){
  if(!l||validateLayout(l))return null;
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
  v.setUint16(length-2,check(b));
  return text(b);
}

export function decodeBlueprint(code){
  if(typeof code!=='string'||code.length!==297||!/^N1[A-Za-z0-9_-]+$/.test(code))return null;
  const raw=atob(code.slice(2).replaceAll('-','+').replaceAll('_','/')+'=');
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
  l.consist=Array.from(b.slice(194,199),n=>stock[n]).filter(Boolean);
  l.freight=l.consist.some(car=>car==='container'||car==='tank');
  l.index=b[199];l.exit=edges[b[200]];l.progress=v.getFloat64(201);
  if(b[193]&4){
    l.auto=makeAuto(b[209],edges[b[210]],v.getFloat64(211));
    l.auto.reverse=!!(b[193]&8);
  }
  // Re-encoding also checks unused fields, padding and reserved bits.
  return encodeBlueprint(l)===code?l:null;
}

export function restoreLayout(l,id,m){
  if(!id||l.driver!==id)return '只有駕駛能載入作品。';
  if(l.people.length!==1||l.people[0].id!==id)return '請等其他玩家離桌後再載入作品。';
  if(m.revision!==l.revision)return '桌面已更新，請重新確認後再載入。';
  const next=decodeBlueprint(m.code);
  if(!next)return '作品格式不正確，請檢查分享連結。';
  Object.assign(l,next,{driver:id,people:l.people,time:l.time,revision:l.revision+1});
}
