// A flat N-scale workbench. All distances are physical millimetres. The x axis
// points right, y points down and positive headings turn clockwise in degrees.
import {MAX_CARS} from './layout.mjs?v=2027010501';
export const GAUGE_MM=9, BED_MM=24;
export const GAUGE_CAR_STEP=117, GAUGE_END=58;
// Keep at least half a car of travel on shuttles. On a loop the couplers
// must clear the front of the train when the last vehicle wraps around.
export function gaugeCapacity(route){
  if(!Number.isFinite(route?.length))return 0;
  const available=route.length-(route.closed?0:GAUGE_END);
  return Math.max(0,Math.min(MAX_CARS,Math.floor(available/GAUGE_CAR_STEP)));
}
const RAD=Math.PI/180,EPS=1e-7;
// Limit imported and editable projects alike so a completed build always fits
// the local format. A 512-piece layout is over 30 m even with only S62s.
const maxPieces=512,maxCode=131072;
const angle=a=>((a%360)+360)%360;
const finite=Number.isFinite;
const validId=id=>Number.isSafeInteger(id)&&id>0;
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const failure=(code,reason)=>({ok:false,code,reason});

// A compound turnout occupies one 248 mm straight. Two tangent arcs carry
// the other line 33 mm sideways and restore its original heading. A mirrored
// pair therefore makes a passing loop without stretching or trimming rails.
const run=248,offset=33;
const turnoutRadius=(run*run+offset*offset)/(4*offset);
const turnoutArc=2*Math.atan(offset/run)/RAD;
const parts=[];
for(const length of [62,124,248])
  parts.push({id:'S'+length,type:'straight',label:'直軌 '+length+' mm',length,radius:0,degrees:0});
for(const radius of [249,282,315])for(const sweep of [15,45])for(const sign of [-1,1]){
  const id=(sign<0?'L':'R')+radius+'-'+sweep;
  parts.push({id,type:'curve',label:(sign<0?'左彎':'右彎')+' R'+radius+' · '+sweep+'°',
    radius,degrees:sign*sweep,length:radius*sweep*RAD});
}
for(const sign of [-1,1])
  parts.push({id:sign<0?'TL':'TR',type:'turnout',label:(sign<0?'左':'右')+'道岔 248 mm',
    length:run,radius:turnoutRadius,degrees:sign*turnoutArc});
export const PARTS=Object.freeze(Object.fromEntries(parts.map(p=>[p.id,Object.freeze(p)])));
const known=id=>typeof id==='string'&&Object.hasOwn(PARTS,id);

function validSettings({width,height,minRadius,stock}){
  return finite(width)&&width>=BED_MM&&finite(height)&&height>=BED_MM&&
    finite(minRadius)&&minRadius>=0&&stock&&typeof stock==='object'&&!Array.isArray(stock)&&
    Object.entries(stock).every(([id,n])=>known(id)&&(n===null||Number.isSafeInteger(n)&&n>=0));
}
export function createGauge({width=1800,height=900,minRadius=249,stock={}}={}){
  if(!validSettings({width,height,minRadius,stock}))throw new RangeError('模型桌尺寸、最小半徑或庫存無效。');
  return {width,height,minRadius,stock:{...stock},pieces:[]};
}

export function billOfMaterials(board){
  const counts=new Map();
  for(const p of board.pieces)if(p)counts.set(p.part,(counts.get(p.part)||0)+1);
  return parts.map(({id:part})=>{
    const count=counts.get(part)||0,stock=board.stock?.[part]??null;
    return {part,count,stock,left:stock===null?null:stock-count};
  });
}

// The same analytic lines and circular arcs generate connector poses, preview
// points and train positions. A train never interpolates along polygon chords.
function point(seg,d){
  const a=seg.angle*RAD;
  if(!seg.turn)return {x:seg.x+d*Math.cos(a),y:seg.y+d*Math.sin(a),angle:seg.angle};
  const delta=seg.turn*d/seg.length,b=a+delta*RAD,r=seg.length/(seg.turn*RAD);
  return {x:seg.x+r*(Math.sin(b)-Math.sin(a)),y:seg.y+r*(Math.cos(a)-Math.cos(b)),angle:angle(seg.angle+delta)};
}
function makePath(start,length,turn=0,counter=false){
  const segments=[{...start,length,turn}];
  if(counter)segments.push({...point(segments[0],length),length,turn:-turn});
  const points=[start];
  for(const seg of segments){
    // Include every extremum so even a rotated arc respects the table edge.
    const n=Math.max(1,Math.ceil(Math.abs(seg.turn)/2));
    const samples=Array.from({length:n},(_,i)=>(i+1)/n);
    if(seg.turn){
      const axis=90*(seg.turn>0?Math.floor(seg.angle/90)+1:Math.ceil(seg.angle/90)-1);
      const t=(axis-seg.angle)/seg.turn;
      if(t>EPS&&t<1-EPS&&!samples.some(s=>Math.abs(s-t)<EPS))samples.push(t);
    }
    for(const t of samples.sort((a,b)=>a-b))points.push(point(seg,length*t));
  }
  return {segments,length:length*segments.length,points};
}
function shape(piece){
  const {id,part,x,y}=piece,spec=PARTS[part];
  const start={x,y,angle:angle(piece.angle??0)};
  const paths=[makePath(start,spec.length,spec.type==='curve'?spec.degrees:0)];
  if(spec.type==='turnout')paths.push(makePath(start,turnoutRadius*turnoutArc*RAD,spec.degrees,true));
  const ports=[{...start,angle:angle(start.angle+180)},...paths.map(p=>p.points.at(-1))]
    .map((pos,port)=>({...pos,id,port}));
  return {piece,paths,ports};
}
export function geometry(piece){
  if(!piece||!known(piece.part)||![piece.x,piece.y,piece.angle??0].every(finite))return null;
  const {ports,paths}=shape(piece);
  return {ports,paths:paths.map(path=>path.points)};
}

// Roadbeds have square ends right at the connectors. Test the swept strips,
// not circles around the ends: correctly coupled track shares an edge only.
function bounds(points){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const {x,y} of points){
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  return {left,right,top,bottom};
}
function footprint(item){
  if(item.bed)return item.bed;
  const quads=[];
  for(const path of item.paths){
    let last;
    for(const p of path.points){
      const dx=-Math.sin(p.angle*RAD)*BED_MM/2,dy=Math.cos(p.angle*RAD)*BED_MM/2;
      const edge=[{x:p.x+dx,y:p.y+dy},{x:p.x-dx,y:p.y-dy}];
      if(last){
        const polygon=[last[0],last[1],edge[1],edge[0]];
        quads.push({...bounds(polygon),polygon});
      }
      last=edge;
    }
  }
  return item.bed={...bounds(quads.flatMap(q=>q.polygon)),quads};
}
function overlaps(a,b){
  return a.right>b.left+EPS&&a.bottom>b.top+EPS&&b.right>a.left+EPS&&b.bottom>a.top+EPS;
}
function separated(a,b){
  for(let i=0;i<a.length;i++){
    const p=a[i],q=a[(i+1)%a.length],nx=p.y-q.y,ny=q.x-p.x;
    if(b.every(t=>(t.x-p.x)*nx+(t.y-p.y)*ny<=EPS))return true;
  }
  return false;
}
function collide(first,second){
  const a=footprint(first),b=footprint(second);
  if(!overlaps(a,b))return false;
  return a.quads.some(p=>b.quads.some(q=>overlaps(p,q)&&
    !separated(p.polygon,q.polygon)&&!separated(q.polygon,p.polygon)));
}

const key=p=>p.id+':'+p.port;
function joints(items){
  const ports=items.flatMap(item=>item.ports),links=[],mates=new Map();
  for(let i=0;i<ports.length;i++){
    const a=ports[i];
    if(mates.has(key(a)))continue;
    for(let j=i+1;j<ports.length;j++){
      const b=ports[j];
      if(a.id===b.id||Math.abs(a.x-b.x)>EPS||distance(a,b)>EPS||
        Math.abs(angle(a.angle-b.angle)-180)>EPS||mates.has(key(b)))continue;
      links.push({a,b});
      mates.set(key(a),b);mates.set(key(b),a);
      break;
    }
  }
  return {open:ports.filter(p=>!mates.has(key(p))),links,mates};
}
function validPiece(p){
  return p&&validId(p.id)&&known(p.part)&&[p.x,p.y,p.angle].every(finite)&&
    p.angle>=0&&p.angle<360&&(p.branch===0||p.branch===1&&PARTS[p.part].type==='turnout');
}
function constraints(board,item,others){
  const {part,id}=item.piece,spec=PARTS[part],box=footprint(item);
  if(spec.radius&&spec.radius<board.minRadius)
    return {id,...failure('radius','這段彎道小於設定的最小曲線半徑。')};
  if(box.left< -EPS||box.top< -EPS||box.right>board.width+EPS||box.bottom>board.height+EPS)
    return {id,...failure('bounds','軌道會超出桌面，請改方向或縮短直線。')};
  for(const other of others)if(collide(item,other))
    return {id,other:other.piece.id,...failure('collision','軌道會重疊，請換一個接頭或方向。')};
}
export function inspectGauge(board){
  const items=[],issues=[],ids=new Set();
  let minRadius=Infinity;
  if(!validSettings(board))issues.push(failure('settings','請檢查模型桌尺寸、最小半徑和庫存。'));
  for(const p of board.pieces){
    if(!validPiece(p)||ids.has(p.id)){
      issues.push({...failure('piece','軌道資料或編號有誤。'),id:p?.id});
      continue;
    }
    const item=shape(p),problem=constraints(board,item,items);
    if(problem)issues.push(problem);
    ids.add(p.id);items.push(item);
    const radius=PARTS[p.part].radius;
    if(radius)minRadius=Math.min(minRadius,radius);
  }
  const bom=billOfMaterials(board);
  for(const row of bom)if(row.left<0)issues.push({...failure('stock','已超過庫存。'),part:row.part});
  const {links,open}=joints(items);
  return {links,open,issues,bom,minRadius,closed:!!items.length&&!open.length&&!issues.length};
}

// A target identifies an existing open end. The optional port belongs to the
// new piece: choosing 1 or 2 builds backwards. Free x/y always specify port 0.
function connect(piece,port,target){
  const local=shape({...piece,x:0,y:0,angle:0}).ports[port];
  const heading=angle(target.angle+180-local.angle),a=heading*RAD;
  return {...piece,angle:heading,x:target.x-local.x*Math.cos(a)+local.y*Math.sin(a),
    y:target.y-local.x*Math.sin(a)-local.y*Math.cos(a)};
}
export function previewGauge(board,part,options={}){
  if(!known(part))return failure('part','找不到這款軌道。');
  if(board.pieces.length>=maxPieces)return failure('limit','桌上已有 512 段軌道。');
  if(!validSettings(board))return failure('settings','請檢查模型桌尺寸、最小半徑和庫存。');
  const {target,port=0,x,y,angle:heading=0,snap=12}=options;
  const maxPort=PARTS[part].type==='turnout'?2:1;
  if(!Number.isInteger(port)||port<0||port>maxPort)return failure('port','找不到這個接頭。');
  if(!target&&(![x,y,heading,snap].every(finite)||snap<0))return failure('pose','請在桌面選一個位置。');
  const items=board.pieces.map(shape),{open}=joints(items);
  let id=board.pieces.reduce((n,p)=>Math.max(n,p.id),0)+1;
  if(!validId(id)){
    id=1;
    while(board.pieces.some(p=>p.id===id))id++;
  }
  let piece={id,part,x,y,angle:angle(heading),branch:0},anchor;
  if(target){
    anchor=open.find(p=>p.id===target.id&&p.port===target.port);
    if(!anchor)return failure('occupied','這個接頭已被使用或移除。');
  }else if(snap){
    const focus=shape(piece).ports[port];
    let nearest=snap;
    for(const p of open){
      const d=distance(p,focus);
      if(d<=nearest){anchor=p;nearest=d;}
    }
  }
  if(anchor)piece=connect(piece,port,anchor);
  const item=shape(piece);
  const links=joints([{ports:open},item]).links.filter(l=>l.b.id===id);
  const draft={piece,ports:item.ports,paths:item.paths.map(p=>p.points),links};
  const left=billOfMaterials(board).find(t=>t.part===part).left;
  if(left!==null&&left<=0)return {...draft,...failure('stock','這款軌道已經用完。')};
  const reason=constraints(board,item,items);
  return reason?{...draft,...reason}:{...draft,ok:true,reason:''};
}
export function placeGauge(board,part,options){
  const plan=previewGauge(board,part,options);
  if(plan.ok)board.pieces.push(plan.piece);
  return plan;
}
export function removeGauge(board,id){
  const i=board.pieces.findIndex(p=>p.id===id);
  if(i<0)return failure('piece','找不到這段軌道。');
  return {ok:true,reason:'',piece:board.pieces.splice(i,1)[0]};
}
export function switchGauge(board,id){
  const piece=board.pieces.find(p=>p.id===id);
  if(!piece||PARTS[piece.part].type!=='turnout')return failure('turnout','請選擇一道道岔。');
  piece.branch=1-piece.branch;
  return {ok:true,reason:'',piece};
}

// The start port is the entrance to the first rail. A closed route can have
// unused siding ends elsewhere on the table. Rebuild after changing a switch.
export function gaugeRoute(board,{id=board.pieces[0]?.id,port=0}={}){
  const items=board.pieces.map(shape),byId=new Map(items.map(item=>[item.piece.id,item]));
  const {mates}=joints(items),segments=[],seen=new Set();
  let length=0,closed=false,reason='',entry=byId.get(id)?.ports[port],end=null;
  if(!entry)reason='請選擇一段軌道作為起點。';
  while(entry){
    if(seen.has(key(entry))){
      closed=entry.id===id&&entry.port===port;
      break;
    }
    seen.add(key(entry));
    const item=byId.get(entry.id),branch=item.piece.branch,path=item.paths[branch];
    const reverse=entry.port!==0;
    if(reverse&&entry.port!==branch+1){
      reason='道岔未切至這條路線。';
      break;
    }
    segments.push({id:entry.id,port:entry.port,branch,path,reverse,start:length,end:length+path.length});
    length+=path.length;
    end=item.ports[reverse?0:branch+1];
    entry=mates.get(key(end));
    if(!entry)reason='前方軌道尚未接通。';
  }
  return {segments,length,closed,end,reason};
}
export function sampleGauge(route,distance){
  if(!route?.length||!finite(distance))return null;
  if(route.closed)distance=((distance%route.length)+route.length)%route.length;
  if(distance<0||distance>route.length)return null;
  const step=route.segments.find(s=>distance<=s.end);
  let d=step.reverse?step.end-distance:distance-step.start;
  for(const seg of step.path.segments){
    if(d<=seg.length+EPS){
      const p=point(seg,Math.min(d,seg.length));
      if(step.reverse)p.angle=angle(p.angle+180);
      return {...p,id:step.id};
    }
    d-=seg.length;
  }
  return null;
}

// The starter's first rail is exactly the top-left straight of the example.
// Assemble it with ordinary placements so a manual build closes identically.
const half=['S248','S248','S248',...Array(4).fill('R282-45')];
export const OVAL_PARTS=Object.freeze([...half,...half]);
export function starterGauge(){
  const board=createGauge();
  placeGauge(board,OVAL_PARTS[0],{x:board.width/2-run*1.5,y:board.height/2-282});
  return board;
}
export function ovalGauge(){
  const board=starterGauge();
  for(const part of OVAL_PARTS.slice(1)){
    const plan=placeGauge(board,part,{target:{id:board.pieces.at(-1).id,port:1}});
    if(!plan.ok)throw new Error(plan.reason);
  }
  return board;
}

// G1 stores only stock and physical pieces. Derive every connector, collision
// and active path again on load. Base64url leaves the code safe in a fragment.
export function encodeGauge(board){
  if(!board||!Array.isArray(board.pieces)||board.pieces.length>maxPieces||
    !validSettings(board)||inspectGauge(board).issues.length)return null;
  const {width,height,minRadius,stock,pieces}=board;
  const data=[width,height,minRadius,stock,pieces.map(p=>[p.id,p.part,p.x,p.y,p.angle,p.branch])];
  return 'G1'+btoa(JSON.stringify(data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function decodeGauge(code){
  if(typeof code!=='string'||code.length>maxCode||!/^G1[\w-]+$/.test(code))return null;
  try{
    const payload=JSON.parse(atob(code.slice(2).replaceAll('-','+').replaceAll('_','/')));
    if(!Array.isArray(payload)||payload.length!==5)return null;
    const [width,height,minRadius,stock,rows]=payload;
    if(!Array.isArray(rows)||rows.length>maxPieces)return null;
    const board=createGauge({width,height,minRadius,stock});
    for(const row of rows){
      if(!Array.isArray(row)||row.length!==6)return null;
      const [id,part,x,y,angle,branch]=row;
      board.pieces.push({id,part,x,y,angle,branch});
    }
    return encodeGauge(board)===code?board:null;
  }catch{return null;}
}
