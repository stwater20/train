// The tabletop uses tile widths for distance and server milliseconds for time.
// Progress is measured from the entry edge towards exit even while reversing.
export const COLS=12, ROWS=8, CAR_SPACING=.61;
// Extra boards attach to the south edge. Column count and all existing cell
// numbers stay fixed so mounted equipment and moving trains keep their poses.
export const ROW_STEP=4, MAX_ROWS=40;
export const validSize=n=>Number.isInteger(n)&&n>=COLS*ROWS&&n<=COLS*MAX_ROWS&&
  (n-COLS*ROWS)%(COLS*ROW_STEP)===0;
export const MAX_TRAINS=6, MAX_CARS=12;
export const BRIDGE_HEIGHT=.18;
const passenger=['electric','coach','coach'], goods=['diesel','container','tank'];
const engines=['electric','diesel','steam'], wagons=['coach','container','tank'];
const scenery=['home','shop','trees','station','field'];
const straight=t=>t==='EW'||t==='NS';
const cars=l=>l.consist?.length||3;
const separation=.8;
export function validConsist(c){
  if(!Array.isArray(c)||c.length<1||c.length>MAX_CARS||!engines.includes(c[0]))return false;
  for(let i=1;i<c.length;i++)if(!wagons.includes(c[i]))return false;
  return true;
}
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
const valid=(l,i)=>Number.isInteger(i)&&i>=0&&i<l.tiles.length;
const overhang=.27;
const acceleration=1.55,braking=3.6,dwell=4000;

export function createLayout(now=Date.now()){
  const tiles=Array(COLS*ROWS).fill(0);
  for(const {index,tile} of loopPlan(1,6,1,10))tiles[index]=tile;
  return {tiles,driver:null,people:[],index:79,exit:'E',progress:.5,time:now,
    speed:0,level:0,reverse:false,blocked:false,revision:0,
    target:0,siding:false,freight:false,sensor:null,dwellUntil:0,waiting:'',
    consist:passenger.slice(),trains:[],auto:null,signals:{},decor:{},structures:{}};
}

export function makeAuto(index,exit,progress){
  return {index,exit,progress,reverse:false,consist:goods.slice(),freight:true,
    speed:0,level:1,target:40,blocked:false,dwellUntil:0,waiting:''};
}

// Train 01 stays at the top level for existing tables, N1 works and clients.
// Never copy the track grid, people or clocks into a parked vehicle.
export function trainLayout(l,train){
  return {...train,tiles:l.tiles,time:l.time,sensor:l.sensor,signals:l.signals,structures:l.structures};
}
export function autoLayout(l){return l.auto?trainLayout(l,l.auto):null;}
export function manualTrains(l){return [l,...(l.trains||[])];}
export function trainForDriver(l,id){
  if(l&&id)return manualTrains(l).find(t=>t.driver===id);
}
function trainState({key=0,driver,index,exit,progress,reverse,consist,freight,speed,level,target,blocked,dwellUntil,waiting,private:personal,paint}){
  return {key,driver,index,exit,progress,reverse,consist,freight,speed,level,target,blocked,dwellUntil,waiting,private:!!personal,...(paint&&{paint})};
}
export function focusLayout(l,key){
  const selected=l.trains?.find(t=>t.key===key);
  if(!selected)return l;
  return {...l,...trainState(selected),trains:l.trains.map(t=>t===selected?trainState(l):t)};
}
function traffic(l){
  const extras=(l.trains||[]).map(t=>trainLayout(l,t));
  if(l.auto)extras.push(autoLayout(l));
  return extras;
}

export function layoutMoving(l){
  const running=p=>!!(p&&(p.speed||p.level&&!p.waiting));
  return running(l)||running(l?.auto)||!!l?.trains?.some(running);
}

function bridgeAt(l,index){
  if(!l.structures||!straight(l.tiles[index]))return null;
  if(l.structures[index]==='bridge')return index;
  const step=l.tiles[index]==='EW'?1:COLS;
  for(const center of [index-step,index+step]){
    if(l.structures[center]==='bridge'&&l.tiles[center]===l.tiles[index])return center;
  }
  return null;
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

// Unlike a running train, a new consist cannot wrap around a short circuit
// and put its last car on top of its engine. Count each rail at most once.
const tooShort='軌道不夠長，請縮短編組或延長軌道。';
function fits(l,length){
  const rear=(length-1)*CAR_SPACING+overhang;
  const full=rear+overhang;
  if(tileLength(l.tiles[l.index])-l.progress+1e-8<overhang&&
      !neighbour(l.tiles,l.index,l.exit,false))return false;
  let p=l,d=l.progress;
  while(d+1e-8<full){
    p=neighbour(l.tiles,p.index,p.exit,true);
    if(!p)return d+1e-8>=rear;
    d+=tileLength(l.tiles[p.index]);
    if(p.index===l.index)return d-l.progress+1e-8>=full;
  }
  return true;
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
  l.waiting='';
}

// The rear coach leads when backing up. An engine placed on a short siding
// can run by itself until the other coaches fit behind it.
function leadOffset(l){
  if(!l.reverse)return 0;
  for(let i=cars(l)-1;i>0;i--)if(!trace(l,-i*CAR_SPACING).gap)return -i*CAR_SPACING;
  return 0;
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

// Follow the actual route ahead, comparing each oncoming car's centre in
// our direction of travel. Neighbouring parallel rails never share a block.
function obstruction(l,lead,range,others){
  let {index,exit,progress}=lead?trace(l,lead):l;
  const start=index,sign=l.reverse?-1:1;
  const traffic=[];
  for(const otherTrain of others)for(let i=0;i<cars(otherTrain);i++){
    const p=trace(otherTrain,-i*CAR_SPACING);
    if(!p.gap)traffic.push(p);
  }
  let ahead=0,reason='',limit=Infinity;
  while(ahead<=range+separation){
    const length=tileLength(l.tiles[index]);
    const signal=l.signals?.[index];
    if(signal==='red'||signal==='auto'&&others.some(t=>covers(t,index))){
      const d=ahead+sign*(.5-progress);
      if(d>0&&d-.34<limit){reason='signal';limit=d-.34;}
    }
    for(const p of traffic)if(p.index===index){
      const local=p.exit===exit?p.progress:length-p.progress;
      const d=ahead+sign*(local-progress);
      if(d>=0&&d-separation<limit){reason='train';limit=d-separation;}
    }
    if(index===start&&ahead>0)break;
    ahead+=l.reverse?progress:length-progress;
    const next=neighbour(l.tiles,index,exit,l.reverse);
    if(!next)break;
    index=next.index;exit=next.exit;
    progress=l.reverse?tileLength(l.tiles[index]):0;
  }
  return limit<=range+1e-9?{reason,d:Math.max(limit,0)}:null;
}

function motion(l,lead,dt,others){
  const v=l.speed,target=l.level?(l.target||speeds[l.level])/40:0;
  const accel=target>v?acceleration:-braking;
  const duration=(target-v)/accel,ramp=Math.min(dt,duration);
  const speed=dt<duration?v+accel*ramp:target;
  const travel=(v+speed)*.5*ramp+target*(dt-ramp);
  const range=travel+speed*speed/(2*braking);
  const sensor=target&&l.sensor!=null?sensorAhead(l,lead,range):0;
  if(others.length||l.signals&&Object.keys(l.signals).length){
    const block=obstruction(l,lead,range,others);
    if(block&&(!sensor||block.d<=sensor)){
      if(block.d<1e-7)return {travel:0,speed:0,waiting:block.reason};
      const slowed=approach(v,target,block.d,dt);
      if(slowed.arrival)return {travel:block.d,speed:0,waiting:block.reason};
      return slowed;
    }
  }
  if(sensor)return approach(v,target,sensor,dt);
  return {travel,speed,arrival:0};
}

// Advance against the clock at receipt, never the sender's frame time.
function advanceTrain(l,now,others=[]){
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
    const {travel,speed,arrival,waiting}=motion(l,lead,(now-start)/1000,others);
    const gap=limit(l,travel,lead);
    Object.assign(l,trace(l,(l.reverse?-1:1)*Math.max(0,travel-gap)));
    if(gap){stop(l);l.blocked=true;return;}
    l.speed=speed;
    l.waiting=l.level&&waiting||'';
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

export function advanceLayout(l,now){
  if(!l.auto&&!l.trains?.length)return advanceTrain(l,now);
  if(!Number.isFinite(now)||now<=l.time)return;
  const extras=traffic(l);
  // Apply identical right of way on the server and every local camera,
  // even if the viewer is following a different locomotive.
  const fleet=[l,...extras.slice(0,l.trains?.length||0)].sort((a,b)=>(a.key??0)-(b.key??0));
  if(l.auto)fleet.push(extras.at(-1));
  const routes=fleet.map(train=>[train,fleet.filter(t=>t!==train)]);
  // Bound each step to less than a quarter tile even at full power. Each
  // train must clear the other's last position before entering its block.
  while(l.time<now){
    const tick=Math.min(now,l.time+100);
    for(const [train,others] of routes)advanceTrain(train,tick,others);
    if(fleet.every(t=>!t.speed&&!t.dwellUntil&&(!t.level||t.waiting))){
      l.time=now;break;
    }
  }
  function compact({tiles,time,sensor,signals,structures,...state}){return state;}
  if(l.auto)l.auto=compact(extras.pop());
  if(extras.length)l.trains=extras.map(compact);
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
  if(p.gap)return null;
  const pose=tilePose(p.index,l.tiles[p.index],p.progress,p.exit);
  const bridge=bridgeAt(l,p.index);
  if(bridge!=null){
    const dir=Math.sign(bridge-p.index)*('ES'.includes(p.exit)?1:-1);
    pose.y=BRIDGE_HEIGHT*(dir<0?1-p.progress:dir>0?p.progress:1);
    pose.pitch=dir*Math.atan(BRIDGE_HEIGHT);
  }
  return pose;
}

export function layoutPoses(layout,now=layout.time){
  const l=now>layout.time?predictLayout(layout,now):layout;
  return Array.from({length:cars(l)},(_,i)=>layoutPose(l,-i*CAR_SPACING));
}

function covers(l,index){
  for(let i=0;i<cars(l);i++){
    const d=-i*CAR_SPACING;
    if(trace(l,d).index===index||trace(l,d-overhang).index===index||
       trace(l,d+overhang).index===index)return true;
  }
  return false;
}

export function occupied(l,index){
  return covers(l,index)||traffic(l).some(t=>covers(t,index));
}

export function signalRed(l,index){
  return l.signals?.[index]==='red'||l.signals?.[index]==='auto'&&occupied(l,Number(index));
}

export function releaseLayout(l,id=l.driver){
  const train=trainForDriver(l,id);
  if(train?.private){
    l.trains=l.trains.filter(t=>t!==train);
    changed(l);
  }else if(train){stop(train);train.driver=null;}
  if(l.auto&&!manualTrains(l).some(t=>t.driver))stop(l.auto);
}

function structureArea(l,index,kind){
  if(!valid(l,index)||!straight(l.tiles[index]))return null;
  if(kind!=='bridge')return [index];
  const horizontal=l.tiles[index]==='EW';
  if(horizontal&&(index%COLS===0||index%COLS===COLS-1))return null;
  const step=horizontal?1:COLS;
  const area=[index-step,index,index+step];
  return area.every(i=>l.tiles[i]===l.tiles[index])?area:null;
}

function equipmentReason(l){
  const used=new Set();
  for(const [key,kind] of Object.entries(l.structures)){
    if(!['bridge','tunnel','turntable'].includes(kind))return '請選擇有效的設施。';
    const area=structureArea(l,Number(key),kind);
    if(!area)return kind==='bridge'?'橋梁需要連續三格同方向的直軌。':'請選擇一段直軌。';
    for(const i of area){
      if(used.has(i))return '設施不能重疊，請先移開原有設施。';
      used.add(i);
    }
    if(kind==='turntable'&&(l.signals[key]||l.sensor===Number(key)))return '請先移開號誌或感應器。';
  }
  return '';
}

function tooClose(l){
  if(!l.auto&&!l.trains?.length)return false;
  const previous=[];
  for(const t of [l,...traffic(l)]){
    const poses=layoutPoses(t).filter(Boolean);
    if(poses.some(p=>previous.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<.69)))return true;
    previous.push(...poses);
  }
  return false;
}

// Validate physical data at the blueprint boundary. Authoritative controls,
// identities and clocks are reconstructed separately, never imported.
export function validateLayout(l){
  if(!Array.isArray(l?.tiles)||!validSize(l.tiles.length))return '作品軌道無效。';
  for(const tile of l.tiles)if(tile!==0&&!rails.has(tile))return '作品軌道無效。';
  for(const part of [l.decor,l.structures,l.signals]){
    if(!part||typeof part!=='object'||Array.isArray(part)||
      !Object.keys(part).every(k=>valid(l,Number(k))&&String(Number(k))===k))return '零件位置無效。';
  }
  for(const [i,kind] of Object.entries(l.decor)){
    if(l.tiles[i]||!scenery.includes(kind))return '場景只能放在空地。';
  }
  for(const [i,mode] of Object.entries(l.signals)){
    if(!straight(l.tiles[i])||!['auto','red'].includes(mode))return '號誌位置無效。';
  }
  if(l.sensor!==null&&(!valid(l,l.sensor)||!straight(l.tiles[l.sensor])))return '感應器位置無效。';
  if(typeof l.siding!=='boolean'||l.siding&&
    !sidingPlan().every(({index,tile})=>l.tiles[index]===(tile.length===4?
      tile.slice(0,3)+l.tiles[15][3]:tile)))return '待避線連動異常。';
  const reason=equipmentReason(l);
  if(reason)return reason;
  const keys=new Set([0]);
  if(!Array.isArray(l.trains)||l.trains.length>=MAX_TRAINS)return '列車數量無效。';
  for(const t of l.trains){
    if(!Number.isInteger(t?.key)||t.key<1||t.key>=MAX_TRAINS||keys.has(t.key))return '列車編號無效。';
    keys.add(t.key);
  }
  const fleet=manualTrains(l);
  if(l.auto)fleet.push(l.auto);
  for(const train of fleet){
    const rail=activeRail(l.tiles[train.index]);
    if(!validConsist(train.consist)||typeof train.reverse!=='boolean'||
       !valid(l,train.index)||!rail||typeof train.exit!=='string'||train.exit.length!==1||
       !rail.includes(train.exit)||!Number.isFinite(train.progress)||
       train.progress<0||train.progress>tileLength(rail))return '列車位置或編組無效。';
    // Legacy tables allow an engine on an isolated tile while the rest of
    // its short formation waits for new rails. Long trains always fit whole.
    if(cars(train)>5&&!fits(trainLayout(l,train),cars(train)))return tooShort;
  }
  if(l.auto!==null&&(!l.auto||l.auto.consist.join()!==goods.join()))return '自動列車編組無效。';
  return tooClose(l)?'兩列車需要保持距離。':'';
}

// Match the active train's direction on the same circuit. On a separate
// line both operators start eastbound whenever the track allows it.
function placement(l,index,automatic=false,length=automatic?3:cars(l)){
  const rail=activeRail(l.tiles[index]);
  if(!rail)return null;
  let exit=rail==='EW'?'E':rail[1];
  if(automatic){
    // Follow the direction of traffic on this circuit, including an inner
    // loop occupied only by the automatic freight train.
    search: for(const train of [l,...traffic(l)]){
      let p=train;
      for(let i=0;i<l.tiles.length;i++){
        if(p.index===index){exit=train.reverse?other(rail,p.exit):p.exit;break search;}
        p=neighbour(l.tiles,p.index,p.exit,false);
        if(!p||p.index===train.index)break;
      }
    }
  }
  const pose={index,exit,progress:tileLength(rail)/2};
  const test={tiles:l.tiles,...pose};
  if(automatic||length>5){
    if(fits(test,length))return pose;
    test.exit=other(rail,exit);
    return fits(test,length)?{...pose,exit:test.exit}:null;
  }
  const behind=-(length-1)*CAR_SPACING;
  const missing=trace(test,behind).gap||0;
  test.exit=other(rail,exit);
  const alt=trace(test,behind).gap||0;
  if(alt<missing)pose.exit=test.exit;
  return pose;
}

function deploy(l,index){
  if(!valid(l,index)||occupied(l,index))return null;
  const p=placement(l,index,true);
  if(!p)return null;
  const auto=makeAuto(index,p.exit,p.progress);
  return tooClose({...l,auto})?null:auto;
}

// A line is closed when both ends of every active rail meet another rail.
// Share this ordering between garage placement and automatic freight trains.
export function circuitRanks(tiles,trains){
  const rank=[];
  for(let start=0;start<tiles.length;start++){
    if(!activeRail(tiles[start])||rank[start]!==undefined)continue;
    const line=new Set([start]);
    let closed=true;
    for(const i of line)for(const side of activeRail(tiles[i])){
      const next=neighbour(tiles,i,side,false);
      if(next)line.add(next.index);
      else closed=false;
    }
    const value=closed?(trains.some(t=>line.has(t.index))?1:2):0;
    for(const i of line)rank[i]=value;
  }
  return rank;
}

export function autoIndex(l){
  if(l.auto)return -1;
  const rank=circuitRanks(l.tiles,manualTrains(l));
  const distance=i=>Math.hypot(i%COLS-l.index%COLS,(i/COLS|0)-(l.index/COLS|0));
  return l.tiles.map((_,i)=>i).filter(i=>l.tiles[i]).sort((a,b)=>{
    // Keep the original starting point on the standard inner circuit.
    return rank[b]-rank[a]||Number(b===66)-Number(a===66)||distance(b)-distance(a);
  }).find(i=>deploy(l,i))??-1;
}

function loopPlan(top,bottom,west,east){
  const plan=[];
  for(const row of [top,bottom]){
    const [left,right]=row===top?['ES','SW']:['NE','WN'];
    for(let x=west;x<=east;x++)plan.push({index:row*COLS+x,tile:x===west?left:x===east?right:'EW'});
  }
  for(let row=top+1;row<bottom;row++)for(const x of [west,east])plan.push({index:row*COLS+x,tile:'NS'});
  return plan;
}

export function doublePlan(){return loopPlan(2,5,2,9);}
export function expandPlan(rows){
  if(!Number.isInteger(rows)||!validSize(rows*COLS)||rows>=MAX_ROWS)return [];
  return loopPlan(rows,rows+ROW_STEP-2,1,COLS-2);
}

export function doubleReason(l){
  const plan=doublePlan();
  if(plan.every(p=>l.tiles[p.index]===p.tile))return '已安裝第二環線。';
  if(plan.some(p=>l.tiles[p.index]||l.decor[p.index]))return '第二環線範圍已有零件，請先清空。';
  return '';
}

export function sidingPlan(){
  return [{index:15,tile:'WES0'},{index:20,tile:'EWS0'},
    ...['NE','EW','EW','EW','EW','WN'].map((tile,i)=>({index:27+i,tile}))];
}

export function sidingReason(l){
  if(l.siding)return '已安裝待避線，點兩端任一道岔就能切換。';
  if(!l.tiles.slice(15,21).every(t=>t==='EW'))return '請先恢復北側六格橫軌。';
  if(l.tiles.slice(27,33).some(Boolean)||sidingPlan().some(p=>l.decor[p.index]))return '待避線用地已有零件，請先移開。';
  if([15,20].some(i=>l.sensor===i||l.signals[i]||l.structures[i]||bridgeAt(l,i)!=null))
    return '請先移開道岔位置的設施。';
  if(occupied(l,15)||occupied(l,20))return '列車佔用道岔位置，請先移開列車。';
  return '';
}

export function resumeAuto(l){
  if(l.auto&&manualTrains(l).some(t=>t.driver)&&!l.auto.blocked&&!l.auto.level)throttle(l.auto,40);
}

function wakeTraffic(l){
  l.waiting='';
  for(const t of l.trains||[])t.waiting='';
  if(l.auto)l.auto.waiting='';
}

function changed(l){
  l.revision++;
  wakeTraffic(l);
  for(const t of manualTrains(l))if(t.blocked&&!limit(trainLayout(l,t),.0001))t.blocked=false;
  if(l.auto?.blocked&&!limit(autoLayout(l),.0001)){
    l.auto.blocked=false;
    resumeAuto(l);
  }
}

function switchPoints(l,index){
  const tile=l.tiles[index];
  if(!valid(l,index)||tile?.length!==4)return '請選擇電動道岔。';
  const pair=l.siding&&(index===15||index===20)?[15,20]:[index];
  if(pair.some(i=>occupied(l,i)))return '列車正通過道岔，請等整列通過再切換。';
  for(const i of pair)l.tiles[i]=l.tiles[i].slice(0,3)+(tile[3]==='1'?'0':'1');
  changed(l);
}

function throttle(l,speed){
  l.target=speed;
  l.level=speed===86?3:speed>=54?2:speed>0?1:0;
  l.waiting='';
  if(speed)l.blocked=false;
  else l.dwellUntil=0;
}

function equipment(l,m,id){
  const {index,kind,action}=m;
  if(!valid(l,index))return '請選擇有效的格子。';
  if(action==='decor'){
    if((l.decor[index]??null)!==m.expected)return '這格的場景已變更，請再試一次。';
    if(l.tiles[index])return '請在沒有軌道的空地布置場景。';
    if(kind==='')delete l.decor[index];
    else if(scenery.includes(kind))l.decor[index]=kind;
    else return '找不到這款場景。';
    return changed(l);
  }
  if(!straight(l.tiles[index]))return '請選擇一段直軌。';
  if(action==='signal'){
    if(l.structures[index]==='turntable')return '轉車台上不能設置號誌。';
    const mode=l.signals[index];
    if(m.release===true){
      if(mode!=='red'||m.revision!==l.revision)return '號誌已變動，請再確認。';
      l.signals[index]='auto';
    }else if(mode==='red')delete l.signals[index];
    else l.signals[index]=mode?'red':'auto';
    return changed(l);
  }
  if(action==='rotate'){
    if(l.structures[index]!=='turntable')return '請先裝設轉車台。';
    if(occupied(l,index)){
      const train=trainForDriver(l,id);
      if(!train||train.index!==index||train.speed||train.level||cars(train)!==1||
         manualTrains(l).some(t=>t!==train&&covers(trainLayout(l,t),index))||l.auto&&covers(autoLayout(l),index))
        return '請將自己的單節機車停穩在轉車台中央再旋轉。';
      train.progress=.5;
      train.exit={N:'E',E:'S',S:'W',W:'N'}[train.exit];
      train.blocked=false;
    }
    l.tiles[index]=l.tiles[index]==='EW'?'NS':'EW';
    return changed(l);
  }
  if(!['','bridge','tunnel','turntable'].includes(kind))return '請選擇有效的設施。';
  const before=l.structures[index];
  if(kind===''||kind===before)delete l.structures[index];
  else l.structures[index]=kind;
  const reason=equipmentReason(l);
  if(reason)return reason;
  const area=structureArea(l,index,before==='bridge'?'bridge':kind);
  if(manualTrains(l).some(t=>(t.speed||t.level||t.driver!==id)&&area.some(i=>covers(trainLayout(l,t),i)))||
     l.auto&&area.some(i=>covers(autoLayout(l),i)))
    return '請等列車離開設施範圍。';
  return changed(l);
}

// Validate geometry changes on a draft. Adding a rail or coupling a car
// can extend a short consist into another train's space on an adjacent tile.
export function editLayout(l,id,m){
  const draft={...l,tiles:l.tiles.slice(),decor:{...l.decor},structures:{...l.structures},
    signals:{...l.signals},trains:(l.trains||[]).map(t=>({...t})),auto:l.auto&&{...l.auto}};
  const reason=apply(draft,id,m);
  if(reason)return reason;
  if(tooClose(draft))return '兩列車距離太近，請先移開列車。';
  Object.assign(l,draft);
}

function apply(l,id,m){
  const {index,tile}=m;
  if(['decor','signal','structure','rotate'].includes(m.action))return equipment(l,m,id);
  if(m.action==='expand'){
    if(!id)return '請先加入模型桌。';
    if(!Number.isSafeInteger(m.revision)||m.revision!==l.revision)return '桌面已變動，請重新確認擴建範圍。';
    if(m.loop!==undefined&&typeof m.loop!=='boolean')return '請選擇空桌或環線。';
    const rows=l.tiles.length/COLS;
    if(!validSize(l.tiles.length)||m.rows!==rows+ROW_STEP||m.rows>MAX_ROWS)
      return '每次可擴建四列，最多二十列。';
    l.tiles.push(...Array(COLS*ROW_STEP).fill(0));
    if(m.loop)for(const p of expandPlan(rows))l.tiles[p.index]=p.tile;
    // The separate loop has no north-facing ports. Keep pending signals,
    // blocked trains and timers unchanged on the existing lines.
    l.revision++;
    return;
  }
  if(m.action==='double'){
    if(m.revision!==undefined&&m.revision!==l.revision)return '桌面已變動，請再確認第二環線位置。';
    const reason=doubleReason(l);
    if(reason)return reason;
    for(const p of doublePlan())l.tiles[p.index]=p.tile;
    return changed(l);
  }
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
    if(!valid(l,index)||!straight(l.tiles[index])||l.structures[index]==='turntable')return '請在直軌上放置感應器。';
    l.sensor=l.sensor===index?null:index;
    return changed(l);
  }
  if(m.action==='track'||m.action==='switch'){
    if(m.revision!==undefined&&m.revision!==l.revision)return '軌道配置已改變，請再確認修補位置。';
    if(!valid(l,index))return '請選擇有效的格子。';
    if(m.expected!==l.tiles[index])return '這格剛被改過，請確認軌道再試。';
    if(m.action==='switch')return switchPoints(l,index);
    if(tile!==0&&!rails.has(tile))return '請選擇有效的軌道。';
    if(tile===m.expected)return;
    if(tile.length===4&&m.expected.length===4&&tile.slice(0,3)===m.expected.slice(0,3))
      return switchPoints(l,index);
    if(occupied(l,index))return '列車正停靠或經過這格，請先移開列車。';
    if(l.decor[index]||l.structures[index]||bridgeAt(l,index)!=null)return '請先移開這格的場景或設施。';
    delete l.signals[index];
    if(l.siding&&sidingPlan().some(p=>p.index===index))l.siding=false;
    if(l.sensor===index)l.sensor=null;
    l.tiles[index]=tile;
    return changed(l);
  }
  const train=trainForDriver(l,id);
  if(m.action==='claim'||m.action==='spawn'){
    if(!id)return '請先加入模型桌。';
    if(train){
      if(m.action==='claim'&&(train.key??0)===(m.key??0))return;
      if(train.private||!m.swap||train.speed||train.level)return '請先停車並交棒，或收回自己的列車。';
      train.driver=null; // atomic with this change, discarded on failure
    }
    if(m.action==='claim'){
      const next=manualTrains(l).find(t=>(t.key??0)===(m.key===undefined?0:m.key));
      if(!next||next.private)return '請選擇共用的空車。';
      if(next.driver)return '這列車已有駕駛，請選其他車。';
      next.driver=id;
    }else{
      if(l.trains.length>=MAX_TRAINS-1)return '桌上已有六列車，請先收車或接手空車。';
      const engine=m.engine===undefined?'electric':m.engine;
      const consist=m.consist===undefined?(engine==='diesel'?goods:[engine,'coach','coach']):m.consist;
      if(!validConsist(consist)||!engines.includes(engine)||m.private!==undefined&&typeof m.private!=='boolean')
        return '請選擇車庫中的有效編組。';
      if(!valid(l,index)||!l.tiles[index]||occupied(l,index))return '請點選沒有列車的軌道。';
      let key=1;
      while(l.trains.some(t=>t.key===key))key++;
      const pose=placement(l,index,true,consist.length);
      if(!pose)return '這段軌道太短，請改用較短的編組或再鋪幾格。';
      if(m.paint!=null&&(!Number.isInteger(m.paint)||m.paint<1||m.paint>4||m.private===false))
        return '請從收藏車盒選一列私人車。';
      const next={...makeAuto(index,pose.exit,pose.progress),key,driver:id,private:m.private!==false,
        ...(m.paint&&{paint:m.paint}),
        consist:consist.slice(),freight:consist.some(c=>c==='container'||c==='tank')};
      stop(next);
      l.trains.push(next);
      changed(l);
    }
    resumeAuto(l);
    return;
  }
  if(!train||m.key!==undefined&&m.key!==(train.key??0))return '只能操作自己駕駛的列車。';
  switch(m.action){
    case 'release':
      if(train.private)return '私人列車請用收車帶回車庫。';
      return releaseLayout(l,id);
    case 'store':
      if(train===l)return '示範車請停車並交棒。';
      if(train.level||train.speed)return '請停穩再收車。';
      l.trains=l.trains.filter(t=>t!==train);
      changed(l);
      if(l.auto&&!manualTrains(l).some(t=>t.driver))stop(l.auto);
      return;
    case 'auto':
      if(l.auto)return '自動列車已經上軌。';
      l.auto=deploy(l,index);
      if(!l.auto)return '請選擇能放下三節車的空軌道。';
      return changed(l);
    case 'autoOff':
      if(!l.auto)return '桌上沒有自動列車。';
      l.auto=null;
      return changed(l);
    case 'consist':
      if(train.speed||train.level)return '請先停穩再更換編組。';
      if(!validConsist(m.consist))return '請選一部機車及最多'+(MAX_CARS-1)+'節車廂。';
      if(m.consist.length>cars(train)&&!fits(trainLayout(l,train),m.consist.length))return tooShort;
      train.consist=m.consist.slice();
      train.freight=train.consist.some(car=>car==='container'||car==='tank');
      return changed(l);
    case 'power':
      if(!Number.isInteger(m.level)||m.level<0||m.level>3)return '請選擇有效的速度。';
      return throttle(train,speeds[m.level]);
    case 'throttle':
      if(!Number.isInteger(m.speed)||m.speed<0||m.speed>86)return '請選擇 0 至 86 公里整數時速。';
      return throttle(train,m.speed);
    case 'stock':
      if(train.speed||train.level)return '請先停穩再切換車種。';
      if(typeof m.freight!=='boolean')return '請選擇有效的車種。';
      train.freight=m.freight;
      train.consist=(train.freight?goods:passenger).slice();
      return wakeTraffic(l);
    case 'reverse':
      if(train.speed||train.level)return '請先停穩再換向。';
      train.reverse=!train.reverse;
      train.blocked=false;
      return;
    case 'place': {
      if(!valid(l,index)||!l.tiles[index])return '請選擇有軌道的格子。';
      const pose=placement(trainLayout(l,train),index);
      if(!pose)return tooShort;
      stop(train);
      Object.assign(train,pose);
      train.reverse=train.blocked=false;
      wakeTraffic(l);
      return;
    }
    case 'reset':
      if(l.people.length!==1)return '只有一人在桌時才能恢復示範環線。';
      Object.assign(l,createLayout(l.time),{people:l.people,driver:id,revision:l.revision+1});
      return;
    default: return '不支援這個模型操作。';
  }
}
