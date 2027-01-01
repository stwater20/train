// Shared by the renderer and the room. Sampling a clock never advances a
// simulation, opens a socket or reserves a seat. Distances are in metres.
import {coachPitch,resolveSeat,seatId} from './walk.mjs';

const left=Math.PI/2, right=-left;
const ease=x=>x*x*(3-2*x);
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*ease(Math.min(1,t));

// Each stop is [x, z, seconds standing, direction while waiting, gesture].
// The four short paths near the train nose leave the view from the entrance
// populated even while everyone else is shopping or crossing the tracks.
const platform=[
  [[-.86,22.2,3.4,right],[-.9,27.9,2.7,2.9,'wave']],
  [[-1.8,29.5,3.8,-.45],[-1.65,23.6,4.9,left]],
  [[-2.66,21.8,5.6,2.7,'wave'],[-2.9,26.4],[-2.7,30,2.2,right]],
  [[-3.8,27.8,4.8,left],[-3.6,22.8,2.1,.6]],
  // Stamp desk, train doors and the open side of the waiting room.
  [[-3.35,19,6,left,'heart'],[-3.15,14],[-3.5,9,2.7,.1]],
  [[-1.8,20.2,5.6,right],[-2.1,14,1.9,left],[-2,1.5,5.5,right]],
  [[-.83,6.5,3.5,2.8,'wave'],[-.74,18.7,4.7,right]],
  [[-5,6.15,1.5],[-7.9,3.6],[-11.75,3.5,6.3,left]],
  [[-12.21,1.15,6.2,left,'wave'],[-12.38,4.9,5.3,left]],
  [[-10.5,-3.9,5.4,2.85],[-8.4,-2.05,2.7,right]],
  [[-13.7,-2.8,4.6,right],[-11,-1],[-8.4,-.45,3.7,2.8]],
  [[-9,1.4,3.2,left],[-4.75,1.4],[-4.9,-5.4,3.6,.3]],
  [[-.9,-5.5,3.8,Math.PI,'wave'],[-.97,3.7,2.85,right]],
  // Main platform beyond the nearest ramp and the far end over the tunnel.
  [[-2,-5.7,3.9,0],[-2.1,-19,5.2,right],[-2.12,-31,2.5,Math.PI]],
  [[-.8,-33,2.5,2.8],[-.8,-12.8,5.3,right]],
  [[-4.3,-24.1,3.2,.5],[-4.9,-33.4,4.4,left]],
  // Two staggered lanes through the ramps, plus a mural stop.
  [[-3.8,-6.6,3.3,0],[-3.8,-23.3],[9.84,-23.3],[9.84,-5.2,2.6,Math.PI]],
  [[10.98,-3.9,2.1,0],[10.98,-24.7],[-4.82,-24.7],[-4.82,-7.1,4.1,2.9]],
  [[-.8,-25.31,6.1,.15],[3.1,-25.43,4.5,0,'heart'],[7.2,-25.35,5.3,-.35]],
  // Platform two, lookout and the return path.
  [[8.28,-28.4,4.1,left],[8.1,-4.15],[8.23,12.6,4.8,left]],
  [[11.82,6.7,4.7,right],[12.1,11,6.1,right,'wave'],[11.6,18.2,1.6,-.1]],
  [[9.37,-1,3.8,Math.PI],[9.58,16.3,4.1,right]],
  [[10.7,24.8,3.2,0],[10.2,32.1,3.9,left],[12.9,32,4.3,right]],
  [[12.95,-30.1,2.7,.6],[12.95,-11.2,2.45,right],[13.2,5.9,4.6,right]]
];

function route(points,index,tunnel=false) {
  const speed=1.03+(index*37%83)/100;
  const loop=[...points,...points.slice(1,-1).reverse()];
  let period=0;
  const legs=loop.map(([x,z,wait=0,look,gesture],i)=>{
    const [toX,toZ]=loop[(i+1)%loop.length];
    const dx=toX-x,dz=toZ-z,travel=Math.hypot(dx,dz)*1000/speed;
    const leg={x,z,dx,dz,look,gesture,yaw:Math.atan2(-dx,-dz),
      start:period,depart:period+wait*1000,travel};
    leg.end=period=leg.depart+travel;
    return leg;
  });
  return {legs,period,speed,tunnel};
}
const paths=platform.map((points,i)=>route(points,i,i>=16&&i<=18));

const walkers=[],seats=[];
for (const car of [1,2,3]) {
  const z=(car-2)*coachPitch;
  walkers.push(route([[0,z-8.1,2.4,left],[0,z-3.6,.85,right],[0,z-.65,3.3,right,'wave']],car));
  walkers.push(route([[0,z+.68,3.8,left],[0,z+8.2,2.3,right]],car+3));
  // Leave free rows by both spawns so standing passengers can sit down.
  for (const number of ['2A','4D','7B','10A','14D','16B']) seats.push(seatId(car,number));
}

function sample(path,index,now,offset) {
  const {period,legs,tunnel,speed}=path;
  const elapsed=((now+offset+index*3869)%period+period)%period;
  const i=legs.findIndex(leg=>elapsed<leg.end);
  const leg=legs[i],last=legs[(i+legs.length-1)%legs.length];
  const walking=elapsed>=leg.depart;
  const progress=walking?(elapsed-leg.depart)/leg.travel:0;
  const x=leg.x+leg.dx*progress,z=leg.z+leg.dz*progress;
  const y=tunnel&&z< -8?-4.3*Math.min(1,(-z-8)/14):0;
  const age=elapsed-leg.start;
  const yaw=walking?turn(leg.look??last.yaw,leg.yaw,(elapsed-leg.depart)/280):
    turn(last.yaw,leg.look??leg.yaw,age/410)+.086*Math.sin(age*.002);
  const pose={x,y,z,yaw,walking,speed:walking?speed:0,stride:progress*leg.travel*speed*.004};
  if (!walking&&leg.gesture&&age>=450&&age<1950) {
    pose.gesture=leg.gesture;
    pose.gestureAt=now-age+450;
    pose.until=pose.gestureAt+1500;
  }
  return pose;
}

function traveller(place,i) {
  // Give a few travellers the starter gear so new players blend in too.
  const style=i===1||i===11||i===19?28:(i*29+7)%64;
  return {id:'npc-'+place+'-'+i,name:'旅客',outfit:style&3,hat:(style>>2)&3,
    bag:style>>4,driver:false,seq:0,seat:null};
}

export function crowdAt(room,now) {
  const station=room.station;
  if (station==='6070'||station==='6050') {
    const offset=station==='6070'?0:7719;
    return paths.map((path,i)=>({...traveller(station,i),station,mode:'station',...sample(path,i,now,offset)}));
  }
  if (!room.train) return [];
  const occupied=new Set();
  for (const p of room.people||[]) {
    const seat=p.pose?.seat??p.seat;
    if (seat&&!p.id?.startsWith('npc-'))occupied.add(seat);
  }
  const crowd=walkers.map((path,i)=>({...traveller('train',i),mode:'walk',...sample(path,i,now,5291)}));
  for (const [i,seat] of seats.entries()) {
    if (occupied.has(seat))continue;
    const {x,z,yaw}=resolveSeat('tra',seat);
    crowd.push({...traveller('train',walkers.length+i),mode:'sit',seat,x,y:0,z,yaw,walking:false});
  }
  return crowd;
}
