// One shared map and isolated, link-only model tables.
import net from '../../live/net.json';
import { createNetwork } from '../../live/play/network.mjs';
import { createLayout,layoutMoving,manualTrains,trainForDriver } from '../../live/play/layout.mjs?v=2027010501';
import { World, allowMessage, accepting } from '../../live/play/world.mjs';

// The private tables never request a route. Only build the read-only
// Taiwan graph if the public world actually needs it.
let network;
const routes={route(...args){return (network??=createNetwork(net)).route(...args);}};

// Reassignment, manual placement and changes to a stopped consist must
// survive a hibernation even when the other train is still in motion.
function boardKey(l) {
  return JSON.stringify([l.revision,l.auto?.waiting,l.auto?.blocked,...manualTrains(l).map(t=>
    [t.key,t.driver,t.reverse,t.consist,t.waiting,t.blocked,!!(t.speed||t.level)])]);
}

function parked(t) {
  return {...t,speed:0,dwellUntil:0,level:t.waiting?t.level:0,target:t.waiting?t.target:0};
}

const {people,time,...emptyTable}=createLayout(0);
const pristine=JSON.stringify(emptyTable);

// Keep session details on the socket. While moving, the simulation timer
// keeps the object awake. Parked cabins are checkpointed once on entering
// idle, never on every physics frame.
function attachment(player,seen) {
  if(!player.train)return {player,seen};
  const {shift,cabin,...route}=player.train;
  return {player:{...player,train:route},seen};
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const room=(name='taiwan')=>env.WORLD.get(env.WORLD.idFromName(name), {locationHint: 'apac'});
    // Read-only arrivals board. Viewing a home or map page must never
    // allocate a player, consume a seat, or receive passenger identifiers.
    if (url.pathname === '/status' && request.method === 'GET') return room().fetch(request);
    if (url.pathname !== '/ws') return new Response('Not found', {status: 404});
    if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('WebSocket required', {status: 426});
    const origin = request.headers.get('Origin');
    const local = ['localhost', '127.0.0.1'].includes(url.hostname) &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    if (origin !== 'https://train.sectools.tw' && !local) return new Response('Forbidden', {status: 403});
    // Never fall back to the public map for a malformed invitation.
    const rooms=url.searchParams.getAll('room');
    if(rooms.length>1||rooms.length&&!/^[0-9a-f]{32}$/.test(rooms[0]))
      return new Response('Invalid room',{status:400});
    return room(rooms.length?'model:'+rooms[0]:'taiwan').fetch(request);
  }
};

export class RailWorld {
  constructor(ctx) {
    this.ctx = ctx;
    this.world = new World(routes);
    this.clients = new Map();
    this.sockets = new Map();
    this.parked=new Set();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    ctx.blockConcurrencyWhile(async()=>{
      const records=await ctx.storage.list({prefix:'trip:'});
      this.restore(ctx,records);
    });
  }

  restore(ctx,records) {
    // The shared table has no owner socket. Restore its rails and locomotive
    // once, then let settle() rebuild membership and drop a missing driver.
    this.world.privateRoom=records.has('trip:room');
    const table=records.get('trip:room')||records.get('trip:layout');
    if(table){
      this.world.layout={...table};
      const {time,...board}=table;
      this.savedLayout=JSON.stringify(board);
      this.savedKey=boardKey(table);
    }
    for (const ws of ctx.getWebSockets()) {
      const {player,seen,keys,privateRoom,drive}=ws.deserializeAttachment();
      if(privateRoom)this.world.privateRoom=true;
      if(player.train){
        const key='trip:'+player.train.id;
        const saved=records.get(key);
        if(saved){
          Object.assign(player.train,saved);
          this.parked.add(key);
        }else if(keys){
          // Socket accepted by the previous version.
          player.train.cabin.items=player.train.cabin.items.map(row=>
            Object.fromEntries(keys.map((k,i)=>[k,row[i]])));
        }
      }
      this.clients.set(ws, {id: player.id, seen});
      this.sockets.set(player.id, ws);
      this.world.restore(player, msg => this.send(ws, msg));
      // Drivers and personal stock last only as long as their own socket.
      // The durable room record is safe to reopen even after an abrupt loss.
      if(privateRoom&&player.layout&&drive){
        const l=this.world.layout;
        if(drive.train)l.trains.push(drive.train);
        const t=manualTrains(l).find(t=>(t.key??0)===drive.key);
        if(t){
          t.driver=player.id;
          if(drive.signal)Object.assign(t,drive.signal);
        }
      }
    }
    this.world.settle();
    const l=this.world.layout;
    if(l?.people.length&&(this.world.privateRoom||table&&boardKey(l)!==this.savedKey))this.world.publishLayout();
    for(const key of records.keys())if(key!=='trip:layout'&&key!=='trip:room'&&!this.parked.has(key))ctx.storage.delete(key);
    this.schedule();
  }

  fetch(request) {
    this.prune();
    const url = new URL(request.url);
    if (url.pathname === '/status') {
      let available=0;
      for (const {driver, members} of this.world.cars.values()) {
        if (accepting(driver?.train,members.size) && [...members].some(p => !p.awayAt)) available++;
      }
      return Response.json({online:this.clients.size, available, full:this.clients.size>=128},{
        headers:{'Access-Control-Allow-Origin':'https://train.sectools.tw',
          'Cache-Control':'public, max-age=5'}
      });
    }
    // A returning player keeps the same seat, also when a phone changes
    // networks before Cloudflare notices that its old connection is dead.
    if(url.searchParams.has('room'))this.world.privateRoom=true;
    const seat = url.searchParams.get('seat');
    if (this.clients.size >= 128 && !this.world.find(seat)) return new Response('線上人數已滿', {status: 503});
    const [client, ws] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws);
    const id = this.world.join(msg => this.send(ws, msg), seat);
    const old = this.sockets.get(id);
    if (old) {
      this.clients.delete(old);
      try { old.close(4001, 'Continued elsewhere'); } catch { /* already gone */ }
    }
    this.clients.set(ws, {id, seen: Date.now()});
    this.sockets.set(id, ws);
    this.save(ws);
    this.schedule();
    return new Response(null, {status: 101, webSocket: client});
  }

  send(ws, msg) {
    // Encode each shared snapshot once, regardless of passenger count.
    if (msg !== this.lastMessage) {
      this.lastMessage = msg;
      this.encoded = JSON.stringify(msg);
    }
    try { ws.send(this.encoded); }
    catch { /* close/error callback removes a disconnected socket */ }
  }

  save(ws) {
    const {id,seen}=this.clients.get(ws);
    const data=attachment(this.world.players.get(id),seen);
    if(this.world.privateRoom){
      data.privateRoom=true;
      const t=trainForDriver(this.world.layout,id);
      if(t){
        data.drive={key:t.key??0};
        if(t.private)data.drive.train=parked(t);
        if(t.waiting)data.drive.signal={waiting:t.waiting,level:t.level,target:t.target};
      }
    }
    ws.serializeAttachment(data);
  }

  checkpoint(driver) {
    const {id,cabin,shift}=driver.train;
    if(!cabin&&!shift)return;
    const key='trip:'+id;
    this.ctx.storage.put(key,{cabin,shift});
    this.parked.add(key);
  }

  scheduleLayout() {
    const l=this.world.layout;
    const rolling=l&&layoutMoving(l);
    if(rolling){
      // Keep a tabletop train off the Taiwan map's simulation clock. In
      // particular, don't purge checkpoints or wake unrelated sockets.
      if(!this.tableTimer)this.tableTimer=setTimeout(()=>{
        this.tableTimer=null;
        this.prune();
        this.world.tickLayout();
        this.scheduleLayout();
      },1000);
      if(boardKey(l)===this.savedKey)return;
    }else if(this.tableTimer){
      clearTimeout(this.tableTimer);
      this.tableTimer=null;
    }
    if(!l){
      if(this.savedLayout)this.ctx.storage.delete('trip:layout');
      this.savedLayout=null;
      this.savedKey=null;
      return;
    }
    // Checkpoint construction even during a run, but never write the
    // changing coordinates each second or resume a moving train unattended.
    const {people,time,...board}=l;
    board.level=board.speed=board.target=board.dwellUntil=0;
    if(l.waiting)Object.assign(board,{level:l.level,target:l.target});
    board.trains=l.trains.map(parked);
    if(board.auto)board.auto=parked(board.auto);
    if(this.world.privateRoom){
      for(const t of manualTrains(l)){
        const ws=this.sockets.get(t.driver);
        if(ws)this.save(ws);
      }
      board.trains=board.trains.filter(t=>!t.private);
      for(const t of manualTrains(board))Object.assign(t,{driver:null,level:0,target:0,waiting:''});
      if(board.auto)Object.assign(board.auto,{level:0,target:0,waiting:''});
    }
    const snapshot=JSON.stringify(board);
    this.savedKey=boardKey(l);
    if(snapshot===this.savedLayout)return;
    if(this.world.privateRoom&&!this.savedLayout&&snapshot===pristine)return;
    this.ctx.storage.put(this.world.privateRoom?'trip:room':'trip:layout',{...board,time});
    this.savedLayout=snapshot;
  }

  schedule(changed) {
    this.scheduleLayout();
    const wait=this.world.holding;
    if(wait===undefined){
      // Everyone is back. Let the object sleep.
      clearTimeout(this.held);
      this.held=null;
    }else if(!this.held)this.held=setTimeout(()=>{
      this.held=null;
      this.world.tick();
      this.schedule();
    },Math.max(0,wait)+20);
    if(this.timer)return;
    if(!this.world.trainsMoving){
      for(const ws of this.clients.keys())this.save(ws);
      const live=new Set();
      for(const {driver} of this.world.cars.values()){
        if(!driver?.train)continue;
        const key='trip:'+driver.train.id;
        live.add(key);
        if(!this.parked.has(key)||changed===driver.train.id)this.checkpoint(driver);
      }
      for(const key of this.parked)if(!live.has(key)){
        this.ctx.storage.delete(key);
        this.parked.delete(key);
      }
      return;
    }
    // No checkpoint is needed during motion. Drop records from prior stops.
    for(const key of this.parked)this.ctx.storage.delete(key);
    this.parked.clear();
    this.nextMap=Date.now()+500;
    const step=()=>{
      const now=Date.now();
      if(now>=this.nextMap){
        this.prune();
        this.world.tick();
        this.nextMap=now+500;
      }else this.world.animate();
      if(!this.world.trainsMoving){
        this.timer=null;
        this.world.tick();
        this.schedule();
        return;
      }
      const fast=Array.from(this.world.cars.values()).some(c=>c.driver?.train?.shift?.active);
      this.timer=setTimeout(step,fast?100:Math.max(1,this.nextMap-now));
    };
    this.timer=setTimeout(step,100);
  }

  prune() {
    const now = Date.now();
    for (const [ws, client] of this.clients) {
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0;
      const last = Math.max(client.seen, ping);
      if (now - last > 120000) this.remove(ws, 1001, 'Timeout', last);
    }
  }

  webSocketMessage(ws, raw) {
    const client = this.clients.get(ws);
    if (!client) return;
    const now = Date.now();
    // 10 Hz walking plus changes of seat, the controller and social actions.
    if (!allowMessage(client, now)) return this.remove(ws, 1008, 'Rate limit');
    if (typeof raw !== 'string' || raw.length > (this.world.privateRoom?1600:512))
      return this.remove(ws, 1009, 'Invalid frame');
    let msg;
    try { msg = JSON.parse(raw); }
    catch { return this.send(ws, {type: 'error', message: '無法讀取操作。'}); }
    client.seen = now;
    const player=this.world.players.get(client.id);
    const before=player.train?.id||player.ride;
    const atTable=player.layout;
    this.world.send(client.id,msg);
    if(msg?.type==='layout'||atTable&&msg?.type==='leave'){
      if(atTable!==player.layout||msg.action==='join'||this.world.privateRoom&&
        (msg.action==='release'||msg.action==='store'))this.save(ws);
      if(msg.action==='place'&&trainForDriver(this.world.layout,client.id))this.savedKey=null;
      this.scheduleLayout();
      return;
    }
    if(['move','gesture','react','ping'].includes(msg?.type)){
      if(!this.timer)this.save(ws);
      return;
    }
    this.schedule(before||player.train?.id||player.ride);
  }

  remove(ws, code, reason, since) {
    const client = this.clients.get(ws);
    if (!client) return;
    this.clients.delete(ws);
    this.sockets.delete(client.id);
    const trip=this.world.players.get(client.id)?.ride;
    this.world.drop(client.id, since);
    try { ws.close(code, reason); } catch { /* socket already closed */ }
    this.schedule(trip);
  }

  webSocketClose(ws) { this.remove(ws, 1000, ''); }
  webSocketError(ws) { this.remove(ws, 1011, 'Connection error'); }
}
