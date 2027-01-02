// Local hints only. The server still checks the actual track or spawn command.
import {COLS,ROWS,TILES,MAX_TRAINS,activeRail,editLayout,manualTrains,occupied,trainLayout,
  layoutPoses,tilePose,tileLength} from './layout.mjs?v=2027010302';

const size=COLS*ROWS,steps={N:-COLS,E:1,S:COLS,W:-1};
const sides=Object.keys(steps),opposite={N:'S',E:'W',S:'N',W:'E'};
function next(index,side){
  if(side==='W'&&index%COLS===0||side==='E'&&index%COLS===COLS-1)return -1;
  const i=index+steps[side];
  return i>=0&&i<size?i:-1;
}

// Include the unused branch of a turnout when building, just like the loose
// ends drawn on the table. Placing track must never switch it for a driver.
function ports(tiles,index){
  return sides.filter(side=>{
    const tile=tiles[next(index,side)];
    return tile&&tile.includes(opposite[side]);
  });
}

// When the straight path is blocked, look through empty cells for the closest
// loose end. Without a destination, leave as much space as possible to extend.
function bend(tiles,index,choices){
  if(choices.length<2)return choices[0];
  function room(side){
    let length=0;
    for(let i=next(index,side);tiles[i]===0;i=next(i,side))length++;
    return length;
  }
  choices.sort((a,b)=>room(b)-room(a));
  const seen=new Set([index]),queue=[];
  function visit(i,first){
    if(tiles[i]!==0||seen.has(i))return;
    seen.add(i);
    queue.push({i,first});
  }
  for(const side of choices)visit(next(index,side),side);
  for(const {i,first} of queue){
    const count=ports(tiles,i).length;
    if(count===1)return first;
    if(!count)for(const side of sides)visit(next(i,side),first);
  }
  return choices[0];
}

export function smartTrack(tiles,index){
  if(tiles?.length!==size||!Number.isInteger(index)||tiles[index]!==0)return null;
  const ends=ports(tiles,index);
  if(!ends.length){
    // A new line starts with two extendable ends. At the edge prefer a
    // perpendicular piece or a corner over a rail that runs off the board.
    return TILES.find(tile=>[...tile].every(side=>tiles[next(index,side)]===0))??null;
  }
  if(ends.length>2)return null;
  const [entry]=ends;
  let exit=ends[1];
  if(!exit){
    const choices=sides.filter(side=>{
      const i=next(index,side);
      return tiles[i]===0&&ports(tiles,i).length<2;
    });
    exit=choices.includes(opposite[entry])?opposite[entry]:bend(tiles,index,choices);
  }
  if(!exit)return null;
  return TILES.find(tile=>tile.includes(entry)&&tile.includes(exit))??null;
}

// A connected component of active rails is a circuit iff every edge has a
// matching neighbour. Prefer a free circuit, then a shared one, then open track.
function circuits(tiles,trains){
  const rails=tiles.map(activeRail),rank=[];
  for(let start=0;start<size;start++){
    if(!rails[start]||rank[start]!==undefined)continue;
    const line=new Set([start]);
    let closed=true;
    for(const i of line)for(const side of rails[i]){
      const j=next(i,side);
      if(rails[j]&&rails[j].includes(opposite[side]))line.add(j);
      else closed=false;
    }
    const value=closed?(trains.some(t=>line.has(t.index))?1:2):0;
    for(const i of line)rank[i]=value;
  }
  return rank;
}

export function findParking(board,me,consist){
  if(!me||board?.tiles?.length!==size||!Array.isArray(consist)||board.trains?.length>=MAX_TRAINS-1)return null;
  const trains=manualTrains(board);
  if(board.auto)trains.push(board.auto);
  if(trains.some(t=>!activeRail(board.tiles[t.index])))return null;
  const rank=circuits(board.tiles,trains);
  const cars=trains.flatMap(t=>layoutPoses(trainLayout(board,t))).filter(Boolean);
  const options=[],equipment=[];
  board.tiles.forEach((tile,index)=>{
    if(!tile)return;
    const p=tilePose(index,tile,tileLength(tile)/2);
    let distance=Infinity;
    for(const q of cars)distance=Math.min(distance,(p.x-q.x)**2+(p.z-q.z)**2);
    if(tile.length===4||board.structures?.[index]||board.signals?.[index]||board.sensor===index)
      equipment.push(index);
    options.push({index,distance});
  });
  options.sort((a,b)=>rank[b.index]-rank[a.index]||b.distance-a.distance);
  // editLayout drafts its own mutable parts. Check the tail as well as the
  // engine so an otherwise clear position won't leave a turnout locked.
  let fallback=null;
  for(const {index} of options){
    if(fallback!==null&&rank[index]<rank[fallback])break;
    const draft={...board};
    if(editLayout(draft,me,{action:'spawn',index,consist,swap:true}))continue;
    const train=trainLayout(draft,draft.trains.at(-1));
    if(!equipment.some(i=>occupied(train,i)))return index;
    fallback??=index;
  }
  return fallback;
}
