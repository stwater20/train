import {COLS,TILES,activeRail} from './layout.mjs?v=2027010501';

const step={N:-COLS,E:1,S:COLS,W:-1};
const opposite={N:'S',E:'W',S:'N',W:'E'};
function neighbour(index,side,size){
  if(side==='W'&&index%COLS===0||side==='E'&&index%COLS===COLS-1)return null;
  const next=index+step[side];
  return next<0||next>=size?null:next;
}

// A turnout has three physical ports but only two that a train can use.
// On the selected route, a connected component is a circuit exactly when
// both ports of every rail in that component meet another selected port.
function countLoops(active){
  const seen=new Uint8Array(active.length);
  let loops=0;
  for(let start=0;start<active.length;start++){
    if(seen[start]||!active[start])continue;
    const line=[start];
    seen[start]=1;
    let closed=true;
    for(const index of line)for(const side of active[index]){
      const next=neighbour(index,side,active.length);
      if(next===null||!active[next]||!active[next].includes(opposite[side])){
        closed=false;
      }else if(!seen[next]){
        line.push(next);
        seen[next]=1;
      }
    }
    if(closed)loops++;
  }
  return loops;
}

export function inspectTrack(tiles){
  const active=tiles.map(activeRail),gaps=[],empty=new Map();
  let straight=0,curves=0,points=0;
  tiles.forEach((piece,index)=>{
    if(!active[index])return;
    if(piece.length===4)points++;
    else if(piece==='EW'||piece==='NS')straight++;
    else curves++;
    // Match the orange pins in model-view, including the unused branch.
    for(const side of piece.slice(0,3)){
      const target=neighbour(index,side,tiles.length);
      if(target!==null&&active[target]&&tiles[target].includes(opposite[side]))continue;
      const gap={index,side,target,tile:null};
      gaps.push(gap);
      if(target===null||tiles[target]!==0)continue;
      if(!empty.has(target))empty.set(target,[]);
      empty.get(target).push(gap);
    }
  });
  // Only a single missing ordinary rail has an unambiguous repair.
  for(const ends of empty.values()){
    if(ends.length!==2)continue;
    const tile=TILES.find(piece=>ends.every(end=>piece.includes(opposite[end.side])));
    for(const end of ends)end.tile=tile;
  }
  return {gaps,loops:countLoops(active),straight,curves,points};
}

export function repairSites(board,report=inspectTrack(board.tiles)){
  const used=new Set(),sites=[];
  for(const gap of report.gaps){
    const index=gap.target??gap.index;
    if(used.has(index))continue;
    used.add(index);
    const blocked=!!(board.decor?.[index]||board.structures?.[index]);
    const tile=blocked?null:gap.tile;
    const reason=gap.target===null?'軌端朝向桌外，請改用彎軌或移動路線。':
      blocked?'這格有造景或設施，請先移開再鋪軌。':
      board.tiles[index]?'兩片軌道的方向不合，請調整軌型。':
      tile?'虛線是建議補上的軌道。確認後就能接起兩端。':
      '可接續鋪軌，若是預留的支線就保留原樣。';
    sites.push({index,tile,reason});
  }
  // A closed physical line may still be unrunnable if one switch points
  // away from it. Test both ends together for an interlocked passing loop.
  if(report.points&&!report.loops){
    const tiles=board.tiles.slice(),fixes=[];
    for(let index=0;index<tiles.length;index++){
      if(tiles[index]?.length!==4)continue;
      const pair=board.siding&&(index===15||index===20)?[15,20]:[index];
      if(pair.length===2&&index===20)continue;
      const target=tiles[index][3]==='1'?'0':'1';
      for(const i of pair)tiles[i]=tiles[i].slice(0,3)+target;
      if(countLoops(tiles.map(activeRail))>0){
        fixes.push({index,points:true,reason:'切換此處道岔就能恢復環行。請等整列車通過再切換。'});
      }
      for(const i of pair)tiles[i]=board.tiles[i];
    }
    sites.unshift(...fixes);
  }
  for(const [key,mode] of Object.entries(board.signals||{})){
    if(mode==='red')sites.push({index:Number(key),signal:true,reason:'此處手動亮紅燈。切回自動閉塞，前方淨空後列車就能通過。'});
  }
  return sites;
}
