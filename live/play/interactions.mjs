// Only state changes cross the socket. Toys replay from the same timestamps
// on every client, including when a passenger boards in the middle of a throw.
import { trainEnd } from './walk.mjs';
export const toggles = ['light','disco','wiper','shadeL','shadeR','tray'];
export const toys = ['ball','duck','box'];
export const lifetime = 8000;
export function emptyCabin(){
  return {props:{light:true,disco:false,wiper:false,shadeL:false,shadeR:false,tray:false},
    items:[],serial:0};
}

// Launch from the player's hand. Keep the rebound on the aisle side of
// seat backs, and turn it back towards the other players near the end doors.
function destination(pose,z){
  const limit=trainEnd-.7;
  const sign=z>limit-.9?-1:z<.9-limit?1:Math.cos(pose.yaw)>0?-1:1;
  return Math.round(Math.max(-limit,Math.min(limit,z+sign*3.1))*1000);
}

export function changeCabin(cabin, message, now, sys, pose, actor){
  const {action,kind,x,itemId}=message;
  const recent=cabin.items.filter(item=>now-item.born<lifetime);
  if(toggles.includes(action)){
    // Avoid fast light flashes or a flood of horns, even with many people.
    if(action==='light'||action==='disco'){
      if(now-cabin.lightingAt<1000)return '燈光切換中，稍等一下。';
      cabin.lightingAt=now;
      if(action==='light')cabin.props.disco=false;
      cabin.props[action]=!cabin.props[action];
      if(cabin.props.disco)cabin.props.light=true;
    }else cabin.props[action]=!cabin.props[action];
  }else if(action==='throw'){
    if(!toys.includes(kind)||!Number.isFinite(x)||Math.abs(x)>1)return '請選擇有效的道具和方向。';
    if(recent.length>=12)recent.shift();
    const item={id:++cabin.serial,kind,x:Math.round(x*100)/100,born:now};
    if(pose){
      const side=pose.x+(sys==='thsr'?.256:0);
      item.start=[Math.round((side-.38*Math.sin(pose.yaw))*1000),
        Math.round((pose.z-.38*Math.cos(pose.yaw))*1000)];
      item.end=destination(pose,pose.z);
    }
    recent.push(item);
    if(kind==='ball'&&actor)cabin.relay={id:item.id,actor,count:0,best:cabin.relay?.best||0};
  }else if(action==='kick'){
    const item=recent.find(v=>v.id===itemId);
    if(!item)return '道具已經滾走了。';
    // Preserve the point of impact even for rapid consecutive kicks. Store
    // only millimetres, never client-supplied coordinates or old trajectories.
    const pos=toyPose(item,now,sys);
    if(pose){
      if(Math.hypot(pose.x+(sys==='thsr'?.256:0)-pos.x,pose.z-pos.z)>4.4)return '走近一點再踢！';
      item.end=destination(pose,pos.z);
    }
    delete item.start;
    item.origin=[pos.x,pos.h,pos.z].map(v=>Math.round(v*1000));
    item.born=now;
    // Only alternating players can build a streak on the same ball.
    if(actor&&item.kind==='ball'){
      const relay=cabin.relay;
      const count=relay?.id===item.id?relay.count+Number(actor!==relay.actor):0;
      cabin.relay={id:item.id,actor,count,best:Math.max(count,relay?.best||0)};
    }
  }else if(action==='horn'){
    if(now-cabin.hornAt<1400)return '喇叭還在響。';
    cabin.hornAt=now;
  }else if(action==='clear'){
    recent.length=0;
    cabin.props=emptyCabin().props;
    delete cabin.relay;
  }else return '沒有這項車內操作。';
  cabin.items=recent;
  return null;
}

export function cabinState(cabin,now){
  const items=cabin.items.filter(v=>now-v.born<lifetime).map(v=>({...v}));
  const relay=cabin.relay;
  return {props:{...cabin.props},items,
    relay:relay&&{count:items.some(v=>v.id===relay.id)?relay.count:0,best:relay.best,id:relay.id}};
}

const gravity=9.81;
export const specs = {
  ball: { clearance: .177, bounce: .71, glide: 2.85 },
  duck: { clearance: .12, bounce: .54, glide: 1.52 },
  box:  { clearance: .054, bounce: .35, glide: .78 },
};

// Evaluate every bounce from server time. No integration drift or dependence
// on how many frames a passenger saw before boarding the train.
export function toyPose(item,now,sys) {
  const t=Math.max(0,(now-item.born)/1000),metro=sys==='trtc';
  const origin=item.origin && {x:item.origin[0]/1000,h:item.origin[1]/1000,z:item.origin[2]/1000};
  const {id,kind,x}=item;
  const {bounce,glide}=specs[kind];
  const slot=(id-1)%12;
  const seed=slot%6*2+Math.floor(slot/6);
  const lane=metro ? .46 : .044;
  const rest=item.end==null?3.92-seed*.42:item.end/1000;
  const from=origin?.z??(item.start?item.start[1]/1000:5.56);
  const start=origin?.h??1.06, peak=Math.max(start,1.51+.018*seed);
  const vy=Math.sqrt(2*gravity*(peak-start)), impact=Math.sqrt(2*gravity*peak);
  const hit=(vy+impact)/gravity;
  let h=start+vy*t-gravity*t*t/2,dt=t-hit;
  if(dt>=0){
    let v=impact*bounce;
    while(v>.22 && dt>=2*v/gravity){dt-=2*v/gravity;v*=bounce;}
    h=v>.22 ? v*dt-gravity*dt*dt/2 : 0;
  }
  // Friction slows the toy after its first landing. Vary the final position
  // by ID so a dozen throws can rest along the same narrow aisle.
  const reach=(kind==='ball'?1.8:kind==='duck'?.84:.37)*
    (item.end==null?1:Math.sign(rest-from)*Math.min(1,Math.abs(rest-from)/2.5));
  const u=Math.min(1,t/hit),roll=Math.min(1,Math.max(0,(t-hit)/glide));
  const z=from+(rest-reach-from)*u+reach*roll*(2-roll);
  const side=x*lane;
  // Above the seat backs a throw may fan out. Keep the landing between
  // the armrests on the narrower intercity trains.
  const room=metro ? .32 : .24*Math.min(1,Math.max(0,(h-1.32)*5));
  const lateral=(origin?.x??(item.start?item.start[0]/1000:0))*(1-u)+side*u+room*x*Math.sin(Math.PI*u);
  return {h,z,x:lateral,moving:roll<1||h>0};
}
