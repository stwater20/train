// Size a single oval in physical millimetres, including the roadbed. A blank
// inventory entry means unlimited stock, as in the precision workbench.
import {BED_MM,PARTS,createGauge,placeGauge,billOfMaterials,gaugeRoute,gaugeCapacity} from './model-gauge.mjs?v=2027010501';

const radii=[315,282,249],straightParts=['S248','S124','S62'];
const unit=PARTS.S62.length;
const inRange=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const fail=reason=>({ok:false,reason});

// Each shorter denomination divides the previous one exactly. Assign the
// longest pieces first across BOTH sides before using up the shorter pieces.
// For instance a single S248 on one side can face two S124s on the other.
function straights(length,stock){
  const remaining=[length,length],sides=[[],[]];
  for(const part of straightParts){
    const size=PARTS[part].length;
    let available=stock[part]??Infinity;
    for(let side=0;side<2;side++){
      const count=Math.min(available,Math.floor(remaining[side]/size));
      sides[side].push(...Array(count).fill(part));
      available-=count;
      remaining[side]-=size*count;
    }
  }
  return remaining[0]||remaining[1]?null:sides;
}

export function fitOval(options){
  const {width,height,radius=0,margin=40,stock={}}=options??{};
  if(!inRange(width,400,4000)||!inRange(height,400,4000))
    return fail('桌面寬度與深度請填 400～4000 mm 的整數。');
  if(!inRange(margin,0,200))return fail('每邊留白請填 0～200 mm 的整數。');
  if(radius!==0&&!radii.includes(radius))return fail('請選自動、R249、R282 或 R315。');
  const short=Math.min(width,height),long=Math.max(width,height);
  const r=radius||radii.find(v=>2*v+BED_MM+2*margin<=short);
  const diameter=2*(r||249)+BED_MM;
  if(!r||short<diameter+2*margin)
    return fail('含道床與兩側留白，R'+(r||249)+' 需要桌面短邊至少 '+(diameter+2*margin)+' mm。');
  let board;
  try{board=createGauge({width,height,stock});}
  catch{return fail('請檢查軌道品項與庫存數量。');}
  const inventory=board.stock;
  const limit=Math.floor((long-diameter-2*margin)/unit)*unit;
  let length=limit,sides=straights(length,inventory);
  while(!sides&&length>unit){
    length-=unit;
    sides=straights(length,inventory);
  }
  // When no pair can be built, show the shopping list for the full oval.
  // A table with less than one straight of room gets a circle instead.
  if(!sides){
    length=limit;
    sides=straights(length,{});
  }

  // Enter a mirrored curve from port 1 when mixing left and right stock.
  // Start on the better-stocked hand so the first free placement uses port 0.
  const right='R'+r+'-45',left='L'+r+'-45';
  const nr=Math.min(inventory[right]??8,8),nl=Math.min(inventory[left]??8,8);
  const clockwise=nr>=nl,main=clockwise?right:left,mirror=clockwise?left:right;
  const reversed=Math.min(8-Math.max(nr,nl),Math.min(nr,nl));
  const turns=[...Array(8-reversed).fill(main),...Array(reversed).fill(mirror)];
  const vertical=height>width,offset=clockwise?r:-r;
  const start=vertical?{x:width/2+offset,y:(height-length)/2,angle:90}:
    {x:(width-length)/2,y:height/2-offset,angle:0};
  board.stock={};
  let target;
  for(const part of [...sides[0],...turns.slice(0,4),...sides[1],...turns.slice(4)]){
    const reverse=part===mirror;
    const plan=placeGauge(board,part,target?{target,port:reverse?1:0}:start);
    if(!plan.ok)return fail(plan.reason);
    target={id:plan.piece.id,port:reverse?0:1};
  }
  const route=gaugeRoute(board);
  if(!route.closed||route.segments.length!==board.pieces.length)
    return fail(route.reason||'環線未接通，請調整軌道尺寸。');
  const missing=[];
  board.stock=inventory;
  for(const {part,left} of billOfMaterials(board)){
    if(left<0){
      missing.push({part,count:-left});
      // Keep the recommendation editable and saveable without pretending
      // the player owns the missing pieces or changing their input stock.
      delete board.stock[part];
    }
  }
  const footprint={width:diameter+(vertical?0:length),height:diameter+(vertical?length:0)};
  // In auto mode try a tighter bend only if it eliminates the shopping
  // list. Otherwise keep the widest possible radius as the recommendation.
  if(!radius&&missing.length){
    for(const smaller of radii.filter(candidate=>candidate<r)){
      const alternate=fitOval({...options,radius:smaller});
      if(alternate.ok&&!alternate.missing.length)return alternate;
    }
  }
  return {ok:true,board,radius:r,footprint,length:route.length,capacity:gaugeCapacity(route),missing};
}
