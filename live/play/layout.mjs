// The tabletop uses tile widths for distance and server milliseconds for time.
// Progress is measured from the entry edge towards exit even while reversing.
export const COLS=12, ROWS=8, CAR_SPACING=.61;
export const TILES=['EW','NS','NE','ES','SW','WN'];
// Common edge, through edge, diverging edge, selected branch (0 or 1).
export const TURNOUTS=['WEN0','WES0','EWN0','EWS0','NSE0','NSW0','SNE0','SNW0'];
const rails=new Map(TILES.map(tile=>[tile,tile]));
for(const points of TURNOUTS){
  for(const side of [0,1]){
    const code=points.slice(0,3)+side;
    rails.set(code,TILES.find(tile=>tile.includes(points[0])&&tile.includes(points[1+side])));
  }
}
export const activeRail=tile=>rails.get(tile)||0;
const speeds=[0,26,54,86];
const directions={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
const opposite={N:'S',E:'W',S:'N',W:'E'};
const other=(tile,edge)=>tile[0]===edge?tile[1]:tile[0];
const valid=i=>Number.isInteger(i)&&i>=0&&i<COLS*ROWS;
const overhang=.27;
const acceleration=1.55,braking=3.6,dwell=4000;

export function createLayout(now=Date.now()){
  const tiles=Array(COLS*ROWS).fill(0);
  for(const row of [1,6])tiles.fill('EW',row*COLS+2,row*COLS+10);
  for(let row=2;row<6;row++)tiles[row*COLS+1]=tiles[row*COLS+10]='NS';
  tiles[13]='ES';tiles[22]='SW';tiles[73]='NE';tiles[82]='WN';
  return {tiles,driver:null,people:[],index:79,exit:'E',progress:.5,time:now,
    speed:0,level:0,reverse:false,blocked:false,revision:0,
    target:0,siding:false,freight:false,sensor:null,dwellUntil:0};
}

export function tileLength(tile){
  tile=activeRail(tile);
  return !tile?0:tile==='EW'||tile==='NS'?1:Math.PI/4;
}

// A radius of half a tile puts the curve centre on a corner. Both endpoints
// are tangent to their straight neighbours, regardless of travel direction.
export function tilePose(index,tile,progress,exit=activeRail(tile)[1]){
  tile=activeRail(tile);
  if(!tile||!tile.includes(exit))return null;
  const [ex,ez]=directions[exit], [ax,az]=directions[other(tile,exit)];
  const x=index%COLS, z=Math.floor(index/COLS);
  if(opposite[exit]===other(tile,exit)){
    return {x:x+(progress-.5)*ex,z:z+(progress-.5)*ez,yaw:Math.atan2(-ex,-ez)};
  }
  const s=Math.sin(progress*2), c=Math.cos(progress*2);
  return {x:x+.5*(ax*(1-s)+ex*(1-c)),z:z+.5*(az*(1-s)+ez*(1-c)),
    yaw:Math.atan2(ax*c-ex*s,az*c-ez*s)};
}

function neighbour(tiles,index,exit,back){
  const edge=back?other(activeRail(tiles[index]),exit):exit;
  const [dx,dz]=directions[edge],col=index%COLS+dx;
  const next=index+dx+dz*COLS;
  const entry=opposite[edge],rail=activeRail(tiles[next]);
  if(col<0||col>=COLS||!rail||!rail.includes(entry))return null;
  return {index:next,exit:back?entry:other(rail,entry)};
}

// Trace signed distance along the existing orientation. A missing connection
// returns the untravelled distance so a fast frame cannot jump over a gap.
function trace(layout,distance){
  if(!Number.isFinite(distance))return {gap:Infinity};
  const {tiles}=layout;
  let {index,exit,progress}=layout;
  progress+=distance;
  let lap=0;
  for(;;){
    const length=tileLength(tiles[index]);
    if(progress>=0&&progress<=length)return {index,exit,progress};
    const back=progress<0;
    const next=neighbour(tiles,index,exit,back);
    if(!next)return {gap:back?-progress:progress-length};
    const step=back?tileLength(tiles[next.index]):length;
    progress+=back?step:-step;
    exit=next.exit;
    index=next.index;
    // Every occupied tile has degree two or less. Returning to the first
    // tile proves the entire route is a loop, including for negative offsets.
    lap+=step;
    if(index===layout.index)progress%=lap;
  }
}

function stop(l){
  l.level=l.speed=l.target=l.dwellUntil=0;
}

// The rear coach leads when backing up. An engine placed on a short siding
// can run by itself until the other coaches fit behind it.
function leadOffset(l){
  if(!l.reverse)return 0;
  if(!trace(l,-2*CAR_SPACING).gap)return -2*CAR_SPACING;
  return trace(l,-CAR_SPACING).gap?0:-CAR_SPACING;
}

function limit(l,travel,lead=leadOffset(l)){
  return trace(l,lead+(l.reverse?-1:1)*(travel+overhang)).gap||0;
}

// Look only as far as the train might need to brake during this update.
// Passing the pickup from a standing start must not trigger it again until
// the next lap. Check a returning tile once in case the pickup was behind us.
function sensorAhead(l,lead,range){
  let {index,exit,progress}=lead?trace(l,lead):l;
  const start=index;
  let ahead=0;
  while(ahead<=range){
    if(index===l.sensor){
      const d=ahead+(l.reverse?progress-.5:.5-progress);
      if(d>1e-10&&d<=range+1e-10)return d;
    }
    if(index===start&&ahead>0)break;
    ahead+=l.reverse?progress:tileLength(l.tiles[index])-progress;
    if(ahead>range)break;
    const next=neighbour(l.tiles,index,exit,l.reverse);
    if(!next)break;
    index=next.index;
    exit=next.exit;
    progress=l.reverse?tileLength(l.tiles[index]):0;
  }
  return 0;
}

// Solve the intersection of the power curve and v²=2bd analytically. This
// keeps the 4 s dwell aligned on a 60 Hz display and the 1 Hz room clock.
// A pickup added within stopping distance needs a shorter emergency ramp.
function approach(v,target,d,dt){
  let start=0,peak=v;
  if(!v||d>v*v/(2*braking)+1e-10){
    peak=Math.min(target,Math.sqrt(braking*(v*v+2*acceleration*d)/(acceleration+braking)));
    const ramp=(peak-v)/(peak>=v?acceleration:-braking);
    const cruise=d-(v+peak)*ramp*.5-peak*peak/(2*braking);
    start=ramp+Math.max(0,cruise)/peak;
  }
  const duration=start?peak/braking:2*d/v;
  const arrival=start+duration;
  if(dt>=arrival-1e-5)return {travel:d,speed:0,arrival};
  const left=arrival-dt;
  const speed=peak*left/duration;
  return {travel:d-.5*speed*left,speed,arrival:0};
}

function motion(l,lead,dt){
  const v=l.speed,target=l.level?(l.target||speeds[l.level])/40:0;
  const accel=target>v?acceleration:-braking;
  const duration=(target-v)/accel,ramp=Math.min(dt,duration);
  const speed=dt<duration?v+accel*ramp:target;
  const travel=(v+speed)*.5*ramp+target*(dt-ramp);
  if(target&&l.sensor!=null){
    const d=sensorAhead(l,lead,travel+speed*speed/(2*braking));
    if(d)return approach(v,target,d,dt);
  }
  return {travel,speed,arrival:0};
}

// Advance against the clock at receipt, never the sender's frame time.
export function advanceLayout(l,now){
  if(!Number.isFinite(now)||now<=l.time)return;
  let start=l.time,previousStop=false;
  l.time=now;
  if(!l.level&&!l.speed)return;
  while(start<now){
    if(l.dwellUntil){
      if(now<l.dwellUntil)return;
      start=Math.max(start,l.dwellUntil);
      l.dwellUntil=0;
    }
    const lead=leadOffset(l);
    const {travel,speed,arrival}=motion(l,lead,(now-start)/1000);
    const gap=limit(l,travel,lead);
    Object.assign(l,trace(l,(l.reverse?-1:1)*Math.max(0,travel-gap)));
    if(gap){stop(l);l.blocked=true;return;}
    l.speed=speed;
    if(!arrival)return;
    l.dwellUntil=start+arrival*1000+dwell;
    // After two pickups on an unchanged loop, additional laps repeat the
    // same run from rest. A long suspension need only simulate the last lap.
    if(previousStop&&l.dwellUntil<now){
      const period=l.dwellUntil-start;
      l.dwellUntil+=Math.floor((now-l.dwellUntil)/period)*period;
    }
    previousStop=true;
  }
}

// Predict without mutating the packet. Freeze on a lost connection instead
// of driving on for minutes until the browser gets a replacement snapshot.
export function predictLayout(layout,now=layout.time){
  const copy={...layout};
  advanceLayout(copy,Math.min(now,layout.time+2000));
  return copy;
}

export function layoutPose(layout,offset=0,now=layout.time){
  const l=now>layout.time?predictLayout(layout,now):layout;
  const p=trace(l,offset);
  return p.gap?null:tilePose(p.index,l.tiles[p.index],p.progress,p.exit);
}

export function layoutPoses(layout,now=layout.time){
  const l=now>layout.time?predictLayout(layout,now):layout;
  return [0,-CAR_SPACING,-2*CAR_SPACING].map(d=>layoutPose(l,d));
}

export function occupied(l,index){
  for(let i=0;i<3;i++){
    const d=-i*CAR_SPACING;
    if(trace(l,d).index===index||trace(l,d-overhang).index===index||
       trace(l,d+overhang).index===index)return true;
  }
  return false;
}

export function releaseLayout(l){
  stop(l);
  l.driver=null;
}

export function sidingPlan(){
  return [{index:15,tile:'WES0'},{index:20,tile:'EWS0'},
    ...['NE','EW','EW','EW','EW','WN'].map((tile,i)=>({index:27+i,tile}))];
}

export function sidingReason(l){
  if(l.siding)return '已安裝待避線，點兩端任一道岔就能切換。';
  if(!l.tiles.slice(15,21).every(t=>t==='EW'))return '請先恢復北側六格橫軌。';
  if(l.tiles.slice(27,33).some(Boolean))return '待避線用地已有軌道，請先移開。';
  if([15,20].includes(l.sensor))return '請先移開道岔位置的感應器。';
  if(occupied(l,15)||occupied(l,20))return '列車佔用道岔位置，請先移開列車。';
  return '';
}

function changed(l){
  l.revision++;
  if(l.blocked&&!limit(l,.0001))l.blocked=false;
}

function switchPoints(l,index){
  const tile=l.tiles[index];
  if(!valid(index)||tile?.length!==4)return '請選擇電動道岔。';
  const pair=l.siding&&(index===15||index===20)?[15,20]:[index];
  if(pair.some(i=>occupied(l,i)))return '列車正通過道岔，請等整列通過再切換。';
  for(const i of pair)l.tiles[i]=l.tiles[i].slice(0,3)+(tile[3]==='1'?'0':'1');
  changed(l);
}

function throttle(l,speed){
  l.target=speed;
  l.level=speed===86?3:speed>=54?2:speed>0?1:0;
  if(speed)l.blocked=false;
  else l.dwellUntil=0;
}

// The caller establishes membership and advances the clock before invoking
// this function. Return a localized refusal, or mutate the shared snapshot.
export function editLayout(l,id,m){
  const {index,tile}=m;
  if(m.action==='siding'){
    if(m.revision!==l.revision)return '桌面剛剛變動了，請重新確認待避線位置。';
    const reason=sidingReason(l);
    if(reason)return reason;
    for(const part of sidingPlan())l.tiles[part.index]=part.tile;
    l.siding=true;
    return changed(l);
  }
  if(m.action==='sensor'){
    if(m.expected!==l.sensor)return '感應器位置已變更，請再確認。';
    if(!valid(index)||!['EW','NS'].includes(l.tiles[index]))return '請在直軌上放置感應器。';
    l.sensor=l.sensor===index?null:index;
    return changed(l);
  }
  if(m.action==='track'||m.action==='switch'){
    if(!valid(index))return '請選擇有效的格子。';
    if(m.expected!==l.tiles[index])return '這格剛被改過，請確認軌道再試。';
    if(m.action==='switch')return switchPoints(l,index);
    if(tile!==0&&!rails.has(tile))return '請選擇有效的軌道。';
    if(tile===m.expected)return;
    if(tile.length===4&&m.expected.length===4&&tile.slice(0,3)===m.expected.slice(0,3))
      return switchPoints(l,index);
    if(occupied(l,index))return '列車正停靠或經過這格，請先移開列車。';
    if(l.siding&&sidingPlan().some(p=>p.index===index))l.siding=false;
    if(l.sensor===index)l.sensor=null;
    l.tiles[index]=tile;
    return changed(l);
  }
  if(m.action==='claim'){
    if(l.driver&&l.driver!==id)return '已有駕駛，請等對方交棒。';
    l.driver=id;
    return;
  }
  if(l.driver!==id)return '只有駕駛可以操作列車。';
  switch(m.action){
    case 'release': return releaseLayout(l);
    case 'power':
      if(!Number.isInteger(m.level)||m.level<0||m.level>3)return '請選擇有效的速度。';
      return throttle(l,speeds[m.level]);
    case 'throttle':
      if(!Number.isInteger(m.speed)||m.speed<0||m.speed>86)return '請選擇 0 至 86 公里整數時速。';
      return throttle(l,m.speed);
    case 'stock':
      if(l.speed||l.level)return '請先停穩再切換車種。';
      if(typeof m.freight!=='boolean')return '請選擇有效的車種。';
      l.freight=m.freight;
      return;
    case 'reverse':
      if(l.speed||l.level)return '請先停穩再換向。';
      l.reverse=!l.reverse;
      l.blocked=false;
      return;
    case 'place': {
      if(!valid(index)||!l.tiles[index])return '請選擇有軌道的格子。';
      stop(l);
      const rail=activeRail(l.tiles[index]);
      l.index=index;l.progress=tileLength(rail)/2;
      l.reverse=l.blocked=false;
      l.exit=rail==='EW'?'E':rail[1];
      // Prefer an orientation that keeps all three cars on the track.
      const alt={...l,exit:other(rail,l.exit)};
      if((trace(l,-2*CAR_SPACING).gap||0)>(trace(alt,-2*CAR_SPACING).gap||0))l.exit=alt.exit;
      return;
    }
    case 'reset':
      if(l.people.length!==1)return '只有一人在桌時才能恢復示範環線。';
      Object.assign(l,createLayout(l.time),{people:l.people,driver:id,revision:l.revision+1});
      return;
    default: return '不支援這個模型操作。';
  }
}
