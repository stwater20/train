// Simulation shared by the Worker and the local preview. Call tick() every
// 500 ms while moving. All positions are metres and speeds are km/h.
import {changeCabin, emptyCabin, cabinState} from './interactions.mjs';
import {resolveSeat, stepWalk, spawnAt, canSit, standAt} from './walk.mjs';
import {createShift, advanceShift, actShift, leaveShift, letGo, shiftView} from './shift.mjs';
const targets = { tra: [0, 45, 90, 130], thsr: [0, 100, 220, 300], trtc: [0, 30, 55, 80] };
const names = ['石虎', '山羌', '藍鵲', '黑熊', '水鹿', '白鷺', '飛鼠', '海豚'];

const seatHeld = 30000;    // A lost connection keeps its place aboard for this long.
const boardingBrake = 15000;

// A phone can deliver everything it queued during a dead spot in one burst.
// Allow that burst and 20 messages a second after it.
export function allowMessage(client, now) {
  client.quota = Math.min(80, (client.quota ?? 80) + (now - (client.countedAt ?? now)) / 50);
  client.countedAt = now;
  return --client.quota >= 0;
}

function person(p) {
  return {id:p.id, name:p.name, driver:!!p.train, brakeUntil:p.train ? 0 : p.brakeUntil || 0, ...p.pose};
}

function startPose(sys, index) {
  return {...spawnAt(sys,index), mode:index ? 'walk' : 'cab', seat:null, seq:0};
}

function move(p,sys,m,now) {
  if(p.pose.mode!=='walk') return '請先站到走道。';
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
      if(!p.train&&!car.driver.train.shift)return '只有司機員能進入駕駛室。';
      for(const other of car.members)if(other!==p&&other.pose.mode==='cab'){
        if(!other.awayAt)return '駕駛座有人了，等他回到車廂再接手。';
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
  constructor(graph) {
    this.graph = graph;
    this.players = new Map();
    this.receivers = new Map();
    this.cars = new Map();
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
      this.receivers.set(id, receive);
      receive({type: 'hello', id, name, key, missions:true, resumed:true});
      this.tick();
      this.showCabin(back);
      return id;
    }
    const id = crypto.randomUUID();
    const name = names[parseInt(id[0], 16) % names.length] + '・' + id.slice(1, 5).toUpperCase();
    const p = {id, name, key: crypto.randomUUID(), train: null, ride: null, lastReact: 0};
    this.restore(p, receive);
    receive({type: 'hello', id, name, key: p.key, missions:true});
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
  }

  restore(player, receive) {
    this.players.set(player.id, player);
    this.receivers.set(player.id, receive);
    if(player.train||player.ride)this.mount(player);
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
    for (const {train} of this.players.values()) {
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
    advance(train,now);
    if(train.shift)advanceShift(train,car.members,now,bend(car.path,train.pos));
  }

  sendShift(car,now){
    const t=car.driver.train;
    const event={type:'shift',id:t.id,time:now,shift:shiftView(t),people:Array.from(car.members,person)};
    for(const rider of car.members)this.receivers.get(rider.id)(event);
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
      if (p.awayAt && (now - p.awayAt >= seatHeld || !p.train && !p.ride)) this.remove(p);
    const trains=[], personal=new Map();
    for (const car of this.cars.values()) {
      const {driver:p,members}=car;
      if (!p?.train) continue;
      this.advanceCar(car,now);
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
        personal.set(id,{index:trains.length,members,shift:shiftView(p.train)});
      }
      else if(!riders.length&&p.pose.mode==='cab'&&!p.pose.seq)train.people=[person(p)];
      else personal.set(id,{index:trains.length,members});
      trains.push(train);
    }
    let online=0;
    for(const p of this.players.values())if(!p.awayAt)online++;
    const msg={type:'state', time:now, online, trains};
    for(const p of this.players.values()){
      if(!personal.has(p.train?.id||p.ride))this.receivers.get(p.id)(msg);
    }
    for(const {index,members,shift} of personal.values()){
      const local={...msg,trains:trains.slice()};
      local.trains[index]={...trains[index],people:Array.from(members,person)};
      if(shift)local.trains[index].shift=shift;
      for(const p of members)this.receivers.get(p.id)(local);
    }
  }

  disembark(p) {
    const id=p.train?.id||p.ride;
    const car=this.cars.get(id);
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
  }

  // The connection is gone but the player may return with the same key.
  // Hands and the driving seat are free for the others in the meantime.
  drop(id, since = Date.now()) {
    const p = this.players.get(id);
    const car = this.cars.get(p?.train?.id || p?.ride);
    if (!car?.driver) return this.leave(id);
    p.awayAt = since;
    this.receivers.set(id, () => {});
    letGo(car.driver.train, p);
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
    const trainId=p.train?.id||p.ride,car=this.cars.get(trainId);
    const train=car?.driver?.train;
    const driving=train&&pilot(car)===p;
    const signal=msg=>{for(const other of car.members)this.receivers.get(other.id)(msg);};
    let boarding = [];
    switch (m?.type) {
      case 'ping': return this.receivers.get(id)({type: 'pong'});
      case 'drive': {
        if (p.train || p.ride) return error('請先離開目前的列車。');
        const {sys, from, to} = m;
        if (typeof sys !== 'string' || !Object.hasOwn(targets, sys) ||
            typeof from !== 'string' || typeof to !== 'string' || from === to)
          return error('請選擇同一路網內的不同車站。');
        const path = this.graph.route(sys, from, to);
        if (!path || !Number.isFinite(path.length) || path.length <= 0) return error('這兩站之間沒有可行駛的路線。');
        p.train = {id: crypto.randomUUID(), sys, from, to, length: path.length, pos: 0,
          speed: 0, level: 2, pace: 1, arrived: false, last: now};
        if(m.mission==='bento'){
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
        if (driver.train.out?.includes(p.id.slice(0,8))) return error('車主請你下車了，換一班車吧。');
        p.ride = m.id;
        p.brakeUntil = Math.max(p.brakeUntil || 0, now + boardingBrake);
        this.mount(p);
        boarding=[p];
        break;
      }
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
        if(!car?.driver)return error('請先上車。');
        if(p.pose.fallUntil>now){
          if(m.type==='place')return error('先站穩再換位置。');
          return;
        }
        if(m.type==='place'&&m.mode!=='walk'&&p.pose.carry)return error('先把手上的東西放下。');
        const oldMode=p.pose.mode;
        const reason=m.type==='move'?move(p,car.driver.train.sys,m,now):place(p,car,m);
        if(reason===false)return;
        if(reason)return error(reason);
        if(train.shift&&m.type==='place'&&(oldMode==='cab'||p.pose.mode==='cab'))break;
        return signal({type:'person',id:trainId,time:now,person:person(p)});
      }
      case 'shift': {
        if(!train?.shift)return error('請先加入便當任務。');
        if(now-p.lastTask<120)return error('慢一點，等手上的動作完成。');
        p.lastTask=now;
        this.advanceCar(car,now);
        const reason=actShift(train,car.members,p,m,now);
        if(reason)return error(reason);
        if(m.action==='brake'||m.action==='resume')break;
        return this.sendShift(car,now);
      }
      case 'gesture': {
        if(!car?.driver)return error('請先上車。');
        if(!['jump','dance'].includes(m.gesture))return error('不支援這個動作。');
        if(p.pose.mode!=='walk'||p.pose.fallUntil>now||p.pose.braced)return error('請先站到走道。');
        if(now-p.lastGesture<400)return error('請稍候再做動作。');
        p.lastGesture=now;
        return signal({type:'gesture',id:trainId,actor:p.id,gesture:m.gesture,time:now});
      }
      case 'interact': {
        const train=car?.driver?.train;
        if(!train)return error('請先上車。');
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
        if (!driving || train.arrived) return error('只有行駛中的司機員可以調整倍速。');
        if (![1,3,12].includes(m.pace)) return error('不支援這個倍速。');
        this.advanceCar(car,now);
        train.pace=m.pace;
        break;
      case 'power':
        if (!driving) return error('只有司機員可以操作列車。');
        if (!Number.isInteger(m.level) || m.level < 0 || m.level > 3) return error('請選擇有效的速度。');
        this.advanceCar(car,now);
        if (train.arrived) return error('已抵達終點，請重新發車。');
        train.level = m.level;
        // A deliberate stop after an emergency stays a stop.
        if (train.shift && !m.level) train.shift.canResume = false;
        break;
      case 'leave':
        if (!p.train && !p.ride) return error('你目前沒有搭乘列車。');
        this.disembark(p);
        break;
      case 'react': {
        if (!trainId) return error('請先上車。');
        if (!['wave', 'heart', 'clap', 'bell'].includes(m.icon)) return error('不支援這個表情。');
        if (now - p.lastReact < 900) return error('請稍候再傳送。');
        p.lastReact = now;
        return signal({type:'react',id:trainId,name:p.name,icon:m.icon,actor:p.id,time:now});
      }
      default: return error('不支援這個操作。');
    }
    this.tick();
    for(const rider of boarding)this.showCabin(rider);
  }
}
