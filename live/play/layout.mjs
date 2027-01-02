// The tabletop uses tile widths for distance and server milliseconds for time.
// Progress is measured from the entry edge towards exit even while reversing.
export const COLS=12, ROWS=8, CAR_SPACING=.61;
export const TILES=['EW','NS','NE','ES','SW','WN'];
const speeds=[0,.65,1.35,2.15];
const directions={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
const opposite={N:'S',E:'W',S:'N',W:'E'};
const other=(tile,edge)=>tile[0]===edge?tile[1]:tile[0];
const valid=i=>Number.isInteger(i)&&i>=0&&i<COLS*ROWS;
const overhang=.27;

export function createLayout(now=Date.now()){
  const tiles=Array(COLS*ROWS).fill(0);
  for(const row of [1,6])tiles.fill('EW',row*COLS+2,row*COLS+10);
  for(let row=2;row<6;row++)tiles[row*COLS+1]=tiles[row*COLS+10]='NS';
  tiles[13]='ES';tiles[22]='SW';tiles[73]='NE';tiles[82]='WN';
  return {tiles,driver:null,people:[],index:79,exit:'E',progress:.5,time:now,
    speed:0,level:0,reverse:false,blocked:false,revision:0};
}

export function tileLength(tile){
  return !tile?0:tile==='EW'||tile==='NS'?1:Math.PI/4;
}

// A radius of half a tile puts the curve centre on a corner. Both endpoints
// are tangent to their straight neighbours, regardless of travel direction.
export function tilePose(index,tile,progress,exit=tile?.[1]){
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

// Trace signed distance along the existing orientation. A missing connection
// returns the untravelled distance so a fast frame cannot jump over a gap.
function trace(layout,distance){
  if(!Number.isFinite(distance))return {gap:Infinity};
  const {tiles}=layout;
  let {index,exit,progress}=layout;
  progress+=distance;
  let lap=0;
  for(;;){
    const tile=tiles[index],length=tileLength(tile);
    if(progress>=0&&progress<=length)return {index,exit,progress};
    const back=progress<0;
    const edge=back?other(tile,exit):exit;
    const [dx,dz]=directions[edge],col=index%COLS+dx;
    const next=index+dx+dz*COLS;
    const entry=opposite[edge];
    if(col<0||col>=COLS||!tiles[next]||!tiles[next].includes(entry)){
      return {gap:back?-progress:progress-length};
    }
    const step=back?tileLength(tiles[next]):length;
    progress+=back?step:-step;
    exit=back?entry:other(tiles[next],entry);
    index=next;
    // Every occupied tile has degree two or less. Returning to the first
    // tile proves the entire route is a loop, including for negative offsets.
    lap+=step;
    if(index===layout.index)progress%=lap;
  }
}

function stop(l){
  l.level=l.speed=0;
}

// The rear coach leads when backing up. An engine placed on a short siding
// can run by itself until the other coaches fit behind it.
function limit(l,travel){
  if(!l.reverse)return trace(l,travel+overhang).gap||0;
  const cars=!trace(l,-2*CAR_SPACING).gap?2:!trace(l,-CAR_SPACING).gap?1:0;
  return trace(l,-(travel+overhang+cars*CAR_SPACING)).gap||0;
}

// Advance against the clock at receipt, never the sender's frame time.
export function advanceLayout(l,now){
  const dt=(now-l.time)/1000;
  if(!Number.isFinite(dt)||dt<=0)return;
  l.time=now;
  if(!l.level&&!l.speed)return;
  const target=speeds[l.level], accel=target>l.speed?1.55:-3.6;
  const duration=(target-l.speed)/accel, ramp=Math.min(dt,duration);
  const speed=dt<duration?l.speed+accel*ramp:target;
  const travel=(l.speed+speed)*.5*ramp+target*(dt-ramp);
  l.speed=speed;
  const gap=limit(l,travel);
  const next=trace(l,(l.reverse?-1:1)*Math.max(0,travel-gap));
  Object.assign(l,next);
  if(gap){stop(l);l.blocked=true;}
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

function occupied(l,index){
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

// The caller establishes membership and advances the clock before invoking
// this function. Return a localized refusal, or mutate the shared snapshot.
export function editLayout(l,id,m){
  const {index,tile}=m;
  if(m.action==='track'){
    if(!valid(index)||(tile!==0&&!TILES.includes(tile)))return '請選擇有效的軌道和格子。';
    if(m.expected!==l.tiles[index])return '這格剛被改過，請確認軌道再試。';
    if(tile===m.expected)return;
    if(occupied(l,index))return '列車正停靠或經過這格，請先移開列車。';
    l.tiles[index]=tile;
    l.revision++;
    if(l.blocked&&!limit(l,.0001))l.blocked=false;
    return;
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
      l.level=m.level;
      if(l.level)l.blocked=false;
      return;
    case 'reverse':
      if(l.speed||l.level)return '請先停穩再換向。';
      l.reverse=!l.reverse;
      l.blocked=false;
      return;
    case 'place': {
      if(!valid(index)||!l.tiles[index])return '請選擇有軌道的格子。';
      stop(l);
      const rail=l.tiles[index];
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
