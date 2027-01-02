// Simulation shared by the Worker and the local preview. Call tick() every
// 500 ms while moving. All positions are metres and speeds are km/h.
import {changeCabin, emptyCabin, cabinState} from './interactions.mjs';
import {resolveSeat, stepWalk, spawnAt, spawnStation, canSit, standAt} from './walk.mjs';
import {createShift, advanceShift, actShift, leaveShift, letGo, shiftView, isPartyMode} from './shift.mjs';
import {crowdAt} from './crowd.mjs';
import {COLS,ROWS,MAX_ROWS,createLayout, advanceLayout, editLayout, releaseLayout, activeRail, layoutMoving, manualTrains, trainForDriver, resumeAuto} from './layout.mjs?v=2027010501';
import {restoreLayout} from './blueprint.mjs?v=2027010501';
const targets = { tra: [0, 45, 90, 130], thsr: [0, 100, 220, 300], trtc: [0, 30, 55, 80] };
const names = ['石虎', '山羌', '藍鵲', '黑熊', '水鹿', '白鷺', '飛鼠', '海豚'];

const seatHeld = 30000;    // A lost connection keeps its place aboard for this long.
const boardingBrake = 15000;
const capacity = 4;
const stops = ['6070','6050']; // 池上、關山
const clothing = ['outfit','hat','bag'];

// The status endpoint and lobby use exactly the same gate as boarding.
export function accepting(train, count, now=Date.now()){
  if (!train || train.arrived) return false;
  if (train.explore) return !!train.docked;
  const s=train.shift;
  if (!s?.mode) return true;
  return count<capacity && (s.waiting || now < s.start || s.mode==='rush' || s.mode==='versus');
}

function roundState(train) {
  const view=shiftView(train);
  if (view.mode) view.votes=[...(train.votes || [])];
  return view;
}

// A distant hider must not appear on the seeker's formation display or in
// motion events. The same policy applies to reconnects and live updates.
function visibleTo(viewer, player, shift, now){
  if(viewer===player || shift?.mode!=='hide' || shift.finished || shift.waiting) return true;
  if(player.pose.out) return false;
  if(!viewer.pose.seeker) return true;
  return now>=shift.tagAt && Math.abs(player.pose.z-viewer.pose.z)<=(player.pose.braced?2:6);
}

function sendToCrew(world, members, shift, now, packet){
  if(shift?.mode!=='hide'){
    const msg=packet(Array.from(members,person));
    for (const p of members) world.receivers.get(p.id)(msg);
  } else {
    const crew=[...members];
    for(const p of crew) world.receivers.get(p.id)(packet(crew.filter(q=>visibleTo(p,q,shift,now)).map(person)));
  }
}

// A phone can deliver everything it queued during a dead spot in one burst.
// Allow that burst and 20 messages a second after it.
export function allowMessage(client, now) {
  client.quota = Math.min(80, (client.quota ?? 80) + (now - (client.countedAt ?? now)) / 50);
  client.countedAt = now;
  return --client.quota >= 0;
}

function appearance(p) {
  // Existing passengers keep their generated clothes (and driver uniform)
  // until they opt into exploring or choose an outfit.
  if (!clothing.some(k => p[k] !== undefined)) return {};
  return {outfit:p.outfit ?? 0, hat:p.hat ?? 0, bag:p.bag ?? 0};
}

function person(p) {
  return {id:p.id, name:p.name, driver:!!p.train, brakeUntil:p.train ? 0 : p.brakeUntil || 0,
    ...appearance(p), ...(p.stop && {station:p.stop}), ...(p.awayAt&&{away:true}), ...p.pose};
}

// Only an actual guess needs NPC positions. Nothing on the map tick, in a
// movement packet or on a sleeping Worker has to simulate a virtual crowd.
function spot(world,p,group,train,target,now) {
  const reply=world.receivers.get(p.id);
  const reject=message=>reply({type:'error',message});
  const seconds=deadline=>Math.ceil((deadline-now)/1000);
  if(!p.stop&&!train?.explore)return reject('請先進入漫遊車站或列車。');
  if(now<p.spotUntil)return reject('再等 '+seconds(p.spotUntil)+' 秒才能猜。');
  if(typeof target!=='string'||!target||target===p.id)return reject('請選擇其他旅客。');
  // Bound socket state and wait for space instead of evicting a valid lock.
  if(p.spotHits)p.spotHits=p.spotHits.filter(([,until])=>until>now);
  if(p.spotHits?.length>=10)return reject('找得太快了！再等 '+seconds(p.spotHits[0][1])+' 秒。');
  const cab=target==='cab';
  let other;
  if(cab){
    if(!train?.explore)return reject('上車後才能觀察駕駛室。');
    if(p.pose.mode==='cab')return reject('你正在駕駛室，不能猜自己。');
    other=[...group].find(q=>q!==p&&!q.awayAt&&q.pose.mode==='cab');
  }else{
    if(p.pose.mode==='cab')return reject('請先回到車廂觀察旅客。');
    const player=world.players.get(target);
    if(player&&group.has(player)&&!player.awayAt&&player.pose.mode!=='cab')other=player;
    const q=other?.pose || (target.startsWith('npc-')&&
      crowdAt(p.stop?{station:p.stop}:{train:true,people:group},now).find(n=>n.id===target));
    if(!q)return reject('找不到這位旅客，請重新選擇。');
    const a=p.pose;
    if((a.y<0)!==(q.y<0))return reject('請到同一層再觀察。');
    if(Math.hypot(a.x-q.x,(a.y||0)-(q.y||0),a.z-q.z)>14)return reject('請靠近到 14 公尺內再猜。');
  }
  if(other){
    if(p.handover?.driver===other.id&&p.handover.train===train?.id&&p.handover.until>now)
      return reject('剛才已確認這位司機，'+seconds(p.handover.until)+' 秒後再猜。');
    // Key the lock by the actual passenger even when the guess used 'cab'.
    const hits=p.spotHits??=[];
    const repeat=hits.find(([id])=>id===other.id);
    if(repeat)return reject('已找到這位旅客，'+seconds(repeat[1])+' 秒後再猜。');
    hits.push([other.id,now+60000]);
    p.spotScore=(p.spotScore||0)+1;
    world.receivers.get(other.id)({type:'seen',by:p.name});
  }else p.spotUntil=now+5000;
  reply({type:'spotted',found:!!other,target,...(other&&{name:other.name}),
    score:p.spotScore||0,wait:other?60000:5000});
}

function startPose(sys, index) {
  return {...spawnAt(sys,index), mode:index ? 'walk' : 'cab', seat:null, seq:0};
}

function move(p,sys,m,now) {
  if(p.pose.mode!=='walk' && p.pose.mode!=='station') return '請先站到走道。';
  if(!Number.isSafeInteger(m.seq) || m.seq<=0 ||
    ![m.forward,m.right].every(v=>Number.isFinite(v)&&Math.abs(v)<=1) ||
    !Number.isFinite(m.yaw) || Math.abs(m.yaw)>1e6 ||
    !Number.isFinite(m.dt) || m.dt<=0 || m.dt>.25 ||
    (m.run!==undefined && typeof m.run!=='boolean')) return '移動資料無效。';
  if(m.seq<=p.pose.seq) return false;
  // Real time only, even on a 12× train. The client stops walking after
  // 1.5 seconds without an answer, so a short stall never pulls it back.
  const start=Math.max(now-1500,p.walkUntil??0);
  const ms=Math.min(1000*m.dt,Math.max(0,now-start));
  p.walkUntil=start+ms;
  const next=stepWalk(sys,p.pose,m,ms/1000);
  next.yaw=Math.atan2(Math.sin(next.yaw),Math.cos(next.yaw));
  Object.assign(p.pose,next,{seq:m.seq});
  if(p.pose.braced && (m.forward||m.right))p.pose.braced=false;
}

// The owner keeps the route open. A passenger can take the empty driving
// seat without taking ownership of the owner's connection or journey.
function pilot(car) {
  for(const p of car.members)if(p.pose?.mode==='cab'&&!p.awayAt)return p;
  return car.driver;
}

function bend(path,s) {
  if(!path?.at)return 0;
  const a=path.at(s-50),b=path.at(s),c=path.at(s+50);
  const x=(b[0]-a[0])*.915,y=b[1]-a[1],u=(c[0]-b[0])*.915,v=c[1]-b[1];
  const sine=(x*v-y*u)/(Math.hypot(x,y)*Math.hypot(u,v)||1);
  return Math.max(-1,Math.min(1,sine*4));
}

function place(p,car,m) {
  const {sys}=car.driver.train;
  const pose=p.pose;
  if(m.mode==='sit') {
    if(pose.mode!=='walk') return '請先站到走道。';
    const seat=resolveSeat(sys,m.seat);
    if(!seat || !canSit(sys,pose,seat)) return '請走近座位再坐下。';
    for(const other of car.members)if(other.pose.seat===seat.id)return '這個座位有人了。';
    Object.assign(pose,{x:seat.x,z:seat.z,yaw:seat.yaw,mode:'sit',seat:seat.id});
  } else {
    if(m.mode!=='walk' && m.mode!=='cab')return '找不到這個位置。';
    if(m.mode==='cab'){
      if(!p.train&&!car.driver.train.shift&&!car.driver.train.explore)return '只有司機員能進入駕駛室。';
      for(const other of car.members)if(other!==p&&other.pose.mode==='cab'){
        if(!other.awayAt){
          if(car.driver.train.explore){
            // A refused handover discloses an operator. It must not turn
            // into a free point, or block guesses about other people.
            p.handover={driver:other.id,train:car.driver.train.id,until:Date.now()+60000};
            return '駕駛座有人值勤，這位司機 60 秒內不計分。';
          }
          return '駕駛座有人了，等他回到車廂再接手。';
        }
        other.pose.mode='walk';
      }
    }
    // Preserve the driver's last aisle position across cab visits.
    if(pose.mode==='sit')Object.assign(pose,standAt(sys,pose.seat));
    pose.mode=m.mode;
    pose.seat=null;
  }
  if(pose.braced)pose.braced=false;
}

function advance(train, now) {
  // The client only selects a power level. Integrate in simulated seconds
  // with a short step so stop distance is independent of socket traffic.
  let dt = Math.max(0, Math.min(15, (now - train.last) / 1000)) * (train.pace || 1);
  train.last = now;
  const accel = train.sys === 'thsr' ? 0.65 : 0.95;
  const brake = 1.1;
  let v = train.speed / 3.6;
  while (dt > 0 && (v > 0 || train.level)) {
    const h = Math.min(dt, 0.25);
    const remaining = train.length - train.pos;
    const limit = Math.sqrt(2 * brake * remaining);
    const target = Math.min(targets[train.sys][train.level] / 3.6, limit);
    const next = Math.max(v - brake * h, Math.min(target, v + accel * h));
    train.pos += h * (v + next) / 2;
    if (train.length - train.pos <= 0.05) {
      train.pos = train.length;
      train.speed = train.level = 0;
      train.arrived = true;
      return;
    }
    v = next;
    dt -= h;
  }
  train.speed = v * 3.6;
}

export class World {
  constructor(graph, {privateRoom=false}={}) {
    this.graph = graph;
    this.privateRoom = privateRoom;
    this.players = new Map();
    this.receivers = new Map();
    this.cars = new Map();
    this.stations = new Map(stops.map(id => [id,new Set()]));
    this.layout = null;
  }

  // The key is sent only to its owner. It is the proof needed to return to
  // the same place, even while the server still sees the old connection.
  find(key) {
    if (key) for (const p of this.players.values()) if (p.key === key) return p;
  }

  join(receive, key) {
    const back = this.find(key);
    if (back) {
      const {id, name} = back;
      delete back.awayAt;
      // A resumed tab may load a different client release. Wait for the
      // new socket's layout join before sending it four-letter tiles.
      if(!this.privateRoom)delete back.layoutV2;
      this.receivers.set(id, receive);
      receive({type: 'hello', id, name, key, missions:true, resumed:true, spotScore:back.spotScore||0,
        ...(this.privateRoom&&{privateRoom:true}), ...(back.layout&&{layout:true}), ...appearance(back)});
      this.tick();
      this.showCabin(back);
      if(back.layout)this.joinLayout(back,Date.now());
      return id;
    }
    const id = crypto.randomUUID();
    const name = names[parseInt(id[0], 16) % names.length] + '・' + id.slice(1, 5).toUpperCase();
    const p = {id, name, key: crypto.randomUUID(), train: null, ride: null, lastReact: 0};
    this.restore(p, receive);
    receive({type: 'hello', id, name, key: p.key, missions:true, spotScore:0,
      ...(this.privateRoom&&{privateRoom:true}), ...appearance(p)});
    this.tick();
    return id;
  }

  showCabin(p) {
    const id = p.train?.id || p.ride, now = Date.now();
    const cabin = this.cars.get(id)?.driver?.train?.cabin;
    if (cabin) this.receivers.get(p.id)({type:'cabin', id, time:now, ...cabinState(cabin,now)});
  }

  // Without its owner's socket a restored car has no route to follow.
  settle() {
    for (const [id, car] of this.cars) if (!car.driver) {
      for (const p of car.members) p.ride = p.pose = null;
      this.cars.delete(id);
    }
    if(this.layout){
      const l=this.layout={...createLayout(),...this.layout};
      l.people=[...this.players.values()].filter(p=>p.layout&&!p.awayAt).map(({id,name})=>({id,name}));
      if(!l.people.length&&!this.privateRoom)this.layout=null;
      else {
        // The worker may have slept at a signal. Never charge a train for
        // wall-clock time when the simulation was suspended.
        l.time=Date.now();
        for(const t of manualTrains(l)){
          if(t.driver&&!l.people.some(p=>p.id===t.driver))releaseLayout(l,t.driver);
        }
        if(l.auto&&!manualTrains(l).some(t=>t.driver))releaseLayout(l);
        resumeAuto(l);
      }
    }
  }

  restore(player, receive) {
    this.players.set(player.id, player);
    this.receivers.set(player.id, receive);
    if(player.train||player.ride)this.mount(player);
    else if(player.stop)this.stations.get(player.stop).add(player);
    else if(player.layout)this.layout??=createLayout();
  }

  // One shared model table. Keep the board out of both the public map and
  // individual socket attachments. Only its builders receive these packets.
  publishLayout(){
    const l=this.layout;
    this.lastLayoutSync=l.time;
    const msg={type:'layout',time:l.time,layout:{...l,tiles:l.tiles.slice(),people:l.people.slice()}};
    let legacy;
    for(const {id} of l.people){
      // Version one renders two-letter pieces only. Never expose the
      // unselected branch as an exit (or accept stale edits over a switch).
      if(!this.players.get(id).layoutV2){
        legacy??={...msg,layout:{...msg.layout,tiles:l.tiles.map(activeRail),level:l.dwellUntil||l.waiting?0:l.level}};
        this.receivers.get(id)(legacy);
      }else this.receivers.get(id)(msg);
    }
  }

  joinLayout(p,now){
    const l=this.layout??=createLayout(now);
    advanceLayout(l,now);
    if(!l.people.length){l.driver=p.id;resumeAuto(l);}
    p.layout=true;
    if(!l.people.some(q=>q.id===p.id))l.people.push({id:p.id,name:p.name});
    this.publishLayout();
  }

  exitLayout(p,hold=false){
    if(!p.layout)return;
    const l=this.layout;
    advanceLayout(l,Date.now());
    if(trainForDriver(l,p.id))releaseLayout(l,p.id);
    l.people=l.people.filter(q=>q.id!==p.id);
    if(!hold){delete p.layout;delete p.layoutV2;}
    if(l.people.length)this.publishLayout();
    else if(!this.privateRoom&&![...this.players.values()].some(q=>q.layout))this.layout=null;
  }

  tickLayout(now=Date.now()){
    const l=this.layout;
    if(!l||!layoutMoving(l)||now-this.lastLayoutSync<900)return;
    advanceLayout(l,now);
    this.publishLayout();
  }

  tableAction(p,m,now,error){
    if(m.action==='join'){
      if(this.privateRoom&&m.v!==4)return error('請更新遊戲後再加入私人模型室。');
      if(p.train||p.ride||p.stop)return error('請先回到出發畫面，再加入模型桌。');
      p.maxRows=m.v===4&&m.maxRows===MAX_ROWS?MAX_ROWS:this.privateRoom?20:ROWS;
      if(this.layout?.tiles.length>COLS*p.maxRows)return error('這張桌面已擴建，請重新整理後加入。');
      p.layoutV2=m.v===2||m.v===3||m.v===4;
      return this.joinLayout(p,now);
    }
    if(!p.layout)return error('請先加入模型桌。');
    if(m.action==='leave'||m.type==='leave'){
      this.exitLayout(p);
      return this.receivers.get(p.id)({type:'layout',time:now,layout:null});
    }
    if(!this.privateRoom&&m.action==='restore'&&typeof m.code==='string'&&/^N[34]/.test(m.code))
      return error('請在新模型室開啟加大作品。');
    const l=this.layout;
    if(m.action==='expand'&&l.people.some(q=>m.rows>(this.players.get(q.id)?.maxRows??(this.privateRoom?20:ROWS))))
      return error('同桌有人使用較舊的版本，請先重新整理遊戲再擴建。');
    const moving=layoutMoving(l);
    advanceLayout(l,now);
    const reason=m.action==='restore'?restoreLayout(l,p.id,m):editLayout(l,p.id,m);
    if(!reason||moving&&!layoutMoving(l))this.publishLayout();
    if(reason)error(reason);
  }

  exitStation(p) {
    if (!p.stop) return;
    this.stations.get(p.stop).delete(p);
    delete p.stop;
    p.pose = null;
  }

  visit(p, stop, arriving = false) {
    if (p.stop === stop) return;
    this.exitStation(p);
    const crowd = this.stations.get(stop);
    const occupied = [...crowd].map(q => q.pose);
    let index = 0, spawn;
    do { spawn = spawnStation(index++, arriving); }
    while (index < 128 && occupied.some(q => Math.hypot(q.x-spawn.x, q.z-spawn.z) < .7));
    p.stop = stop;
    for (const key of clothing) p[key] ??= 0;
    p.pose = {...spawn, mode:'station', seat:null, seq:0};
    crowd.add(p);
  }

  mount(p) {
    const id=p.train?.id||p.ride;
    let car=this.cars.get(id);
    if(!car)this.cars.set(id,car={members:new Set()});
    car.members.add(p);
    if(p.train){
      car.driver=p;
      const {sys,from,to,shift}=p.train;
      if(shift&&!car.path)car.path=this.graph.route(sys,from,to);
    }
    // On wake a passenger socket may be restored before its driver.
    if(car.driver){
      const occupied=new Set();
      for(const member of car.members){
        if(member.pose?.mode==='walk')occupied.add(member.pose.z);
      }
      let index=1;
      for(const member of car.members){
        if(member.pose)continue;
        if(member.train)member.pose=startPose(member.train.sys,0);
        else {
          // Reuse free locations after someone leaves, without spawning
          // exactly inside a player who boarded later.
          do { member.pose=startPose(car.driver.train.sys,index++); }
          while(index<=128 && occupied.has(member.pose.z));
          occupied.add(member.pose.z);
        }
      }
    }
  }

  get moving() {
    return !!(this.layout&&layoutMoving(this.layout))||this.trainsMoving;
  }

  get trainsMoving() {
    for (const {train} of this.players.values()) {
      if(train?.shift?.mode){
        if(!train.shift.finished&&!train.shift.waiting)return true;
        continue;
      }
      if (train && (train.speed || train.level || train.shift?.active || train.shift?.canResume)) return true;
    }
    return false;
  }

  // Milliseconds until the next held place is given up.
  get holding() {
    let wait;
    for (const {awayAt} of this.players.values()) if (awayAt) {
      const left = awayAt + seatHeld - Date.now();
      if (wait === undefined || left < wait) wait = left;
    }
    return wait;
  }

  advanceCar(car,now){
    const train=car.driver.train;
    const s=train.shift;
    if(s?.mode){
      // The party clock is wall time. A short metro hop and a cross-island
      // route both get a complete round, independent of power and pace.
      if(!s.finished){
        const ratio=s.waiting?0:Math.min(1,Math.max(0,(now-s.start)/Math.max(1,s.endsAt-s.start)));
        train.pos=train.length*ratio;
        train.last=now;
        train.speed=ratio>0 ? targets[train.sys][2]*Math.min(1,ratio*14,(1-ratio)*14):0;
        advanceShift(train,car.members,now,bend(car.path,train.pos));
        if(s.finished)train.pos=train.length;
      }
      const {roster}=s;
      for(const player of car.members){
        const role=roster.find(r=>r.id===player.id);
        player.pose.seeker=!!role?.seeker;
        player.pose.out=!!role?.out;
        player.pose.frozen=!!(s.waiting || s.finished || now<s.start || role?.out || role?.seeker&&now<s.tagAt);
        if(player.pose.frozen)player.walkUntil=now;
      }
      return;
    }
    advance(train,now);
    if(train.shift)advanceShift(train,car.members,now,bend(car.path,train.pos));
  }

  sendShift(car,now){
    const t=car.driver.train;
    const shift=roundState(t);
    sendToCrew(this,car.members,shift,now,people=>({type:'shift',id:t.id,time:now,shift,people}));
  }

  // The moving props need more frequent updates than the Taiwan map.
  // Keep these packets on the train even when many trains share the Worker.
  animate(){
    const now=Date.now();
    for(const car of this.cars.values()){
      if(!car.driver?.train?.shift?.active)continue;
      this.advanceCar(car,now);
      this.sendShift(car,now);
    }
  }

  tick() {
    const now = Date.now();
    // Nothing is left to hold once the train itself has gone.
    for (const p of this.players.values())
      if (p.awayAt && (now - p.awayAt >= seatHeld || !p.train && !p.ride && !p.stop && !p.layout)) this.remove(p);
    this.tickLayout(now);
    const trains=[], personal=new Map();
    for (const car of [...this.cars.values()]) {
      const {driver:p,members}=car;
      if (!p?.train) continue;
      this.advanceCar(car,now);
      if(p.train.shift?.mode&&p.train.arrived&&p.train.votes?.length){
        const present=[...members].filter(m=>!m.awayAt);
        if(present.length && present.every(m=>p.train.votes.includes(m.id))){
          const mode=p.train.shift.mode;
          p.train.votes=[];
          p.train.gather=present.length<2 && (mode==='hide'||mode==='versus');
          this.cars.delete(p.train.id);
          Object.assign(p.train,{pos:0,speed:0,level:2,arrived:false,last:now,id:crypto.randomUUID()});
          this.cars.set(p.train.id,car);
          let index=0;
          for (const member of members){
            member.pose={...startPose(p.train.sys,index++),mode:'walk'};
            if(member!==p)member.ride=p.train.id;
            delete member.shiftStats;
          }
          createShift(p.train,now,false,false,mode);
          this.advanceCar(car,now);
        }
      }
      const {id, sys, from, to, pos, speed, level, arrived} = p.train;
      const riders=[];
      for(const rider of members)if(rider!==p)
        riders.push({id:rider.id,name:rider.name,...(rider.awayAt&&{away:true})});
      const train={id, sys, from, to, driver:p.id, name:p.name, pos, speed, level, pace:p.train.pace||1, arrived, riders};
      if(p.awayAt)train.away=true;
      // A lone driver in the starting cab has no private movement to report.
      if(p.train.shift){
        train.pilot=pilot(car).id;
        train.risk=p.train.shift.risk;
        if(p.train.shift.mode)Object.assign(train,{mode:p.train.shift.mode,gather:!!p.train.gather,
          closed:!accepting(p.train,members.size,now),waiting:!!p.train.shift.waiting,endsAt:p.train.shift.endsAt});
        personal.set(id,{index:trains.length,members,shift:roundState(p.train)});
      }
      else if(p.train.explore){
        Object.assign(train,{explore:true,docked:!!p.train.docked,pilot:pilot(car).id,
          closed:!accepting(p.train,members.size,now)});
        personal.set(id,{index:trains.length,members});
      }
      else if(!riders.length&&p.pose.mode==='cab'&&!p.pose.seq)train.people=[person(p)];
      else personal.set(id,{index:trains.length,members});
      trains.push(train);
    }
    let online=0;
    for(const p of this.players.values())if(!p.awayAt)online++;
    const msg={type:'state', time:now, online, trains};
    for(const p of this.players.values()){
      if(!p.stop&&!personal.has(p.train?.id||p.ride))this.receivers.get(p.id)(msg);
    }
    for(const [id,crowd] of this.stations){
      if(!crowd.size)continue;
      const here=[...crowd].filter(p=>!p.awayAt);
      const local={...msg,station:{id,people:here.map(person)}};
      for(const p of here)this.receivers.get(p.id)(local);
    }
    for(const {index,members,shift} of personal.values()){
      sendToCrew(this,members,shift,now,people=>{
        const local={...msg,trains:trains.slice()};
        local.trains[index]={...trains[index],people};
        if(shift)local.trains[index].shift=shift;
        return local;
      });
    }
  }

  disembark(p) {
    this.exitLayout(p);
    this.exitStation(p);
    const id=p.train?.id||p.ride;
    const car=this.cars.get(id);
    if ((p.train?.shift?.mode || p.train?.explore) && car.members.size>1) this.handOver(car);
    if (p.train) {
      for (const rider of car.members) {
        rider.ride=rider.pose=null;
        delete rider.shiftStats;
      }
      this.cars.delete(id);
    }else if(car){
      if(car.driver?.train?.shift)leaveShift(car.driver.train,p);
      car.members.delete(p);
    }
    p.ride=p.train=p.pose=null;
    delete p.shiftStats;
  }

  // The connection is gone but the player may return with the same key.
  // Hands and the driving seat are free for the others in the meantime.
  drop(id, since = Date.now()) {
    const p = this.players.get(id);
    const car = this.cars.get(p?.train?.id || p?.ride);
    if (!car?.driver && !p?.stop && !p?.layout) return this.leave(id);
    p.awayAt = since;
    this.receivers.set(id, () => {});
    this.exitLayout(p,true);
    if (car?.driver) letGo(car.driver.train, p);
    this.tick();
  }

  // The train belongs to its crew. Prefer whoever is already driving, then
  // the passenger who has been aboard the longest.
  handOver(car) {
    const from = car.driver;
    const crew = [...car.members].filter(p => p !== from);
    const here = crew.filter(p => !p.awayAt);
    const next = here.find(p => p.pose.mode === 'cab') || here[0] || crew[0];
    if (!next) return;
    next.train = from.train;
    from.ride = next.train.id;
    next.ride = from.train = null;
    car.driver = next;
  }

  remove(p) {
    if (p.train) this.handOver(this.cars.get(p.train.id));
    this.disembark(p);
    this.players.delete(p.id);
    this.receivers.delete(p.id);
  }

  leave(id) {
    const p = this.players.get(id);
    if (!p) return;
    this.disembark(p);
    this.players.delete(id);
    this.receivers.delete(id);
    this.tick();
  }

  send(id, m) {
    const p = this.players.get(id);
    if (!p) return;
    const error = message => this.receivers.get(id)({type: 'error', message});
    const now = Date.now();
    if(m?.type==='layout'||(p.layout&&m?.type==='leave'))return this.tableAction(p,m,now,error);
    if(this.privateRoom&&m?.type!=='ping')return error('私人模型室只開放模型桌操作。');
    if(p.layout&&m?.type!=='ping'&&m?.type!=='dress')return error('請先離開模型桌。');
    const trainId=p.train?.id||p.ride,car=this.cars.get(trainId);
    const train=car?.driver?.train;
    const party=train?.shift?.mode;
    const driving=train&&pilot(car)===p;
    const group=p.stop ? this.stations.get(p.stop) : car?.members;
    const signal=msg=>{for(const other of group)this.receivers.get(other.id)(msg);};
    const updatePerson=()=>{
      const update={type:'person',id:p.stop||trainId,time:now,person:person(p)};
      for(const other of group)
        if(visibleTo(other,p,train?.shift,now))this.receivers.get(other.id)(update);
    };
    let boarding = [];
    switch (m?.type) {
      case 'ping': return this.receivers.get(id)({type: 'pong'});
      case 'spot': return spot(this,p,group,train,m.target,now);
      case 'dress': {
        const fields=clothing.filter(k=>m[k]!==undefined);
        if(!fields.length||fields.some(k=>!Number.isInteger(m[k])||m[k]<0||m[k]>3))
          return error('請選擇有效的造型。');
        for(const k of fields)p[k]=m[k];
        if(group)return updatePerson();
        return;
      }
      case 'visit':
        if(p.train||p.ride)return error('請先下車再前往月台。');
        if(!this.stations.has(m.station))return error('請選擇池上或關山車站。');
        this.visit(p,m.station);
        break;
      case 'drive': {
        if (p.train || p.ride) return error('請先離開目前的列車。');
        const {sys, from, to} = m;
        if (typeof sys !== 'string' || !Object.hasOwn(targets, sys) ||
            typeof from !== 'string' || typeof to !== 'string' || from === to)
          return error('請選擇同一路網內的不同車站。');
        if(m.explore!==undefined && typeof m.explore!=='boolean')return error('探索模式無效。');
        if(m.explore && (sys!=='tra'||p.stop!==from||!this.stations.has(to)||m.mode||m.mission))
          return error('請從目前月台搭乘往池上或關山的列車。');
        const path = this.graph.route(sys, from, to);
        if (!path || !Number.isFinite(path.length) || path.length <= 0) return error('這兩站之間沒有可行駛的路線。');
        if(m.mode!==undefined&&!isPartyMode(m.mode))return error('找不到這個遊戲模式。');
        this.exitStation(p);
        p.train = {id: crypto.randomUUID(), sys, from, to, length: path.length, pos: 0,
          speed: 0, level: 2, pace: 1, arrived: false, last: now};
        if(m.explore){
          Object.assign(p.train,{explore:true,docked:true,level:0,pace:12});
          p.pose={...startPose(sys,0),mode:'walk'};
        }else if(m.mode){
          p.train.gather=m.gather===true;
          createShift(p.train,now,false,false,m.mode);
          p.pose={...startPose(sys,0),mode:'walk'};
        }else if(m.mission==='bento'){
          p.train.pace=3;
          createShift(p.train,now,m.risk===true);
          p.pose={...startPose(sys,0),mode:'walk'};
        }
        this.mount(p);
        break;
      }
      case 'board': {
        if (p.train || p.ride) return error('請先離開目前的列車。');
        const driver = this.cars.get(m.id)?.driver;
        if (!driver) return error('這班列車已離開。');
        if (driver.train.arrived) return error('這班列車已到終點。');
        if(driver.train.explore){
          if(!driver.train.docked)return error('這班列車已經離站。');
          if(p.stop&&p.stop!==driver.train.from)return error('請前往列車停靠的車站。');
        }
        if(!accepting(driver.train,this.cars.get(m.id).members.size,now))return error('這局已開打或客滿，換一班車吧。');
        if (driver.train.out?.includes(p.id.slice(0,8))) return error('車主請你下車了，換一班車吧。');
        this.exitStation(p);
        if(driver.train.explore)for(const key of clothing)p[key]??=0;
        p.ride = m.id;
        p.brakeUntil = Math.max(p.brakeUntil || 0, now + boardingBrake);
        this.mount(p);
        boarding=[p];
        break;
      }
      case 'depart':
        if(!p.train?.explore||!train.docked||train.arrived)return error('請由車主在月台發車。');
        Object.assign(train,{docked:false,last:now,level:2,pace:12});
        break;
      case 'begin':
        if(!party||!p.train||!train.gather)return error('由房主開始遊戲。');
        if((party==='hide'||party==='versus')&&[...car.members].filter(m=>!m.awayAt).length<2)
          return error('至少需要兩位線上玩家。');
        train.gather=false;
        break;
      case 'kick': {
        if (!p.train) return error('只有車主可以請人下車。');
        const rider = this.players.get(m.id);
        if (rider === p || !car.members.has(rider)) return error('這位玩家已經下車了。');
        // Short IDs keep the owner's socket attachment small.
        train.out = [...(train.out || []), rider.id.slice(0,8)].slice(-24);
        this.disembark(rider);
        this.receivers.get(rider.id)({type:'kicked'});
        break;
      }
      case 'return': {
        if(party){
          if(!train.shift.finished)return error('這一局還沒結束。');
          train.votes??=[];
          if(!train.votes.includes(id))train.votes.push(id);
          break;
        }
        if (!p.train) return error('由車主決定要不要開回程。');
        if (!train.arrived || !train.shift) return error('抵達終點後才能開回程。');
        const {sys, from, to, shift} = train;
        const path = this.graph.route(sys, to, from);
        // A new ID makes every client draw the new route from its first metre.
        p.train = {...train, id: crypto.randomUUID(), from:to, to:from, length:path.length, pos:0,
          speed:0, level:2, arrived:false, last:now};
        createShift(p.train, now, shift.risk);
        this.cars.delete(trainId);
        this.cars.set(p.train.id, car);
        car.path = path;
        for (const member of car.members) {
          member.pose.carry = '';
          if (member !== p) member.ride = p.train.id;
        }
        boarding = car.members;
        break;
      }
      case 'move':
      case 'place': {
        if(!car?.driver&&!p.stop)return error('請先上車。');
        if(p.stop&&m.type==='place')return error('上車後才能選擇座位。');
        if(party&&m.type==='place')return error('派對對局中請留在走道。');
        if(party&&p.pose.frozen)return;
        if(p.pose.fallUntil>now){
          if(m.type==='place')return error('先站穩再換位置。');
          return;
        }
        if(m.type==='place'&&m.mode!=='walk'&&p.pose.carry)return error('先把手上的東西放下。');
        const oldMode=p.pose.mode;
        const reason=m.type==='move'?move(p,train?.sys||'tra',m,now):place(p,car,m);
        if(reason===false)return;
        if(reason)return error(reason);
        if(m.type==='place'&&(train.shift||train.explore)&&(oldMode==='cab'||p.pose.mode==='cab'))break;
        return updatePerson();
      }
      case 'shift': {
        if(!train?.shift)return error('請先加入便當任務。');
        if(now-p.lastTask<120)return error('慢一點，等手上的動作完成。');
        p.lastTask=now;
        this.advanceCar(car,now);
        const reason=actShift(train,car.members,p,m,now);
        if(reason)return error(reason);
        if(m.action==='brake'||m.action==='resume'||m.action==='tag')break;
        return this.sendShift(car,now);
      }
      case 'gesture': {
        if(!car?.driver&&!p.stop)return error('請先上車。');
        if(party&&p.pose.frozen)return;
        if(!['jump','dance'].includes(m.gesture))return error('不支援這個動作。');
        if(!p.stop&&p.pose.mode!=='walk'||p.pose.fallUntil>now||p.pose.braced)return error('請先站到走道。');
        if(now-p.lastGesture<400)return error('請稍候再做動作。');
        p.lastGesture=now;
        return signal({type:'gesture',id:p.stop||trainId,actor:p.id,gesture:m.gesture,time:now});
      }
      case 'interact': {
        const train=car?.driver?.train;
        if(!train)return error('請先上車。');
        if(party)return error('自由搭車時可使用車廂道具。');
        if(now-p.lastInteraction<160)return error('慢一點，再試一次。');
        const cabin=train.cabin??=emptyCabin();
        const reason=changeCabin(cabin,m,now,train.sys,p.pose.mode==='cab'?null:p.pose,p.id);
        if(reason)return error(reason);
        p.lastInteraction=now;
        // Do not broadcast toy positions to the rest of Taiwan or advance
        // the movement clock every time a passenger touches a switch.
        const event={type:'cabin',id:train.id,by:p.name,actor:p.id,action:m.action,
          time:now,...cabinState(cabin,now)};
        return signal(event);
      }
      case 'pace':
        if(party)return error('派對列車自動巡航。');
        if(train?.docked)return error('請先由車主發車。');
        if (!driving || train.arrived) return error('只有行駛中的司機員可以調整倍速。');
        if (![1,3,12].includes(m.pace)) return error('不支援這個倍速。');
        this.advanceCar(car,now);
        train.pace=m.pace;
        break;
      case 'power':
        if(party)return error('派對列車自動巡航。');
        if(train?.docked)return error('請先由車主發車。');
        if (!driving) return error('只有司機員可以操作列車。');
        if (!Number.isInteger(m.level) || m.level < 0 || m.level > 3) return error('請選擇有效的速度。');
        this.advanceCar(car,now);
        if (train.arrived) return error('已抵達終點，請重新發車。');
        train.level = m.level;
        // A deliberate stop after an emergency stays a stop.
        if (train.shift && !m.level) train.shift.canResume = false;
        break;
      case 'leave': {
        if (!p.train && !p.ride && !p.stop) return error('你目前沒有搭乘列車。');
        if(train?.explore)this.advanceCar(car,now);
        const stop = train?.explore && (train.arrived ? train.to : train.docked ? train.from : null);
        this.disembark(p);
        if(stop)this.visit(p,stop,true);
        break;
      }
      case 'react': {
        if (!trainId&&!p.stop) return error('請先上車。');
        if (!['wave', 'heart', 'clap', 'bell'].includes(m.icon)) return error('不支援這個表情。');
        if (now - p.lastReact < 900) return error('請稍候再傳送。');
        p.lastReact = now;
        return signal({type:'react',id:p.stop||trainId,name:p.name,icon:m.icon,actor:p.id,time:now});
      }
      default: return error('不支援這個操作。');
    }
    this.tick();
    for(const rider of boarding)this.showCabin(rider);
  }
}
