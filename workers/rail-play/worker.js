// One shared map. No train or passenger outlives the human driving that train.
import net from '../../live/net.json';
import { createNetwork } from '../../live/play/network.mjs';
import { World } from '../../live/play/world.mjs';

// Hibernation attachments are limited to 2 KiB. Store the toy field names
// once for the whole carriage. A rider stores only their own pose and role.
function attachment(player, seen) {
  const train=player.train, cabin=train?.cabin;
  if(!cabin?.items.length)return {player, seen};
  const keys=[...new Set(cabin.items.flatMap(Object.keys))];
  const items=cabin.items.map(item=>keys.map(key=>item[key]));
  return {player:{...player,train:{...train,cabin:{...cabin,items}}},keys,seen};
}

function unpack({player, keys, seen}) {
  if(keys){
    const cabin=player.train.cabin;
    cabin.items=cabin.items.map(row=>{
      const item={};
      keys.forEach((key,i)=>{if(row[i]!==undefined)item[key]=row[i];});
      return item;
    });
  }
  return {player,seen};
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/ws') return new Response('Not found', {status: 404});
    if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('WebSocket required', {status: 426});
    const origin = request.headers.get('Origin');
    const local = ['localhost', '127.0.0.1'].includes(url.hostname) &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    if (origin !== 'https://train.sectools.tw' && !local) return new Response('Forbidden', {status: 403});
    // URL parameters never select a different world.
    return env.WORLD.get(env.WORLD.idFromName('taiwan'), {locationHint: 'apac'}).fetch(request);
  }
};

export class RailWorld {
  constructor(ctx) {
    this.ctx = ctx;
    this.world = new World(createNetwork(net));
    this.clients = new Map();
    this.sockets = new Map();
    for (const ws of ctx.getWebSockets()) {
      const {player, seen} = unpack(ws.deserializeAttachment());
      this.clients.set(ws, {id: player.id, seen, window: 0, count: 0});
      this.sockets.set(player.id, ws);
      this.world.restore(player, msg => this.send(ws, msg));
    }
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    this.schedule();
  }

  fetch() {
    this.prune();
    if (this.clients.size >= 128) return new Response('線上人數已滿', {status: 503});
    const [client, ws] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws);
    const id = this.world.join(msg => this.send(ws, msg));
    this.clients.set(ws, {id, seen: Date.now(), window: 0, count: 0});
    this.sockets.set(id, ws);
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
    ws.serializeAttachment(attachment(this.world.players.get(id),seen));
  }

  schedule() {
    // Save only the human's current role and train for hibernation. No route
    // polylines, personal data or trip history are written to a database.
    for (const ws of this.clients.keys()) this.save(ws);
    if (this.timer || !this.world.moving) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.prune();
      this.world.tick();
      this.schedule();
    }, 500);
  }

  prune() {
    const now = Date.now();
    for (const [ws, client] of this.clients) {
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0;
      if (now - Math.max(client.seen, ping) > 120000) this.remove(ws, 1001, 'Timeout');
    }
  }

  webSocketMessage(ws, raw) {
    const client = this.clients.get(ws);
    if (!client) return;
    const now = Date.now();
    if (now - client.window >= 1000) { client.window = now; client.count = 0; }
    // 10 Hz walking plus changes of seat, the controller and social actions.
    if (++client.count > 20) return this.remove(ws, 1008, 'Rate limit');
    if (typeof raw !== 'string' || raw.length > 512) return this.remove(ws, 1009, 'Invalid frame');
    let msg;
    try { msg = JSON.parse(raw); }
    catch { return this.send(ws, {type: 'error', message: '無法讀取操作。'}); }
    client.seen = now;
    this.world.send(client.id, msg);
    // Local actions do not tick the whole railway. Only shared cabin changes
    // need to refresh the driver's attachment as well as the sender's.
    if(['move','place','gesture','react','interact','ping'].includes(msg?.type)){
      this.save(ws);
      if(msg.type==='interact'){
        const {ride}=this.world.players.get(client.id);
        const driver=this.world.cars.get(ride)?.driver;
        if(driver)this.save(this.sockets.get(driver.id));
      }
      return;
    }
    this.schedule();
  }

  remove(ws, code, reason) {
    const client = this.clients.get(ws);
    if (!client) return;
    this.clients.delete(ws);
    this.sockets.delete(client.id);
    this.world.leave(client.id);
    try { ws.close(code, reason); } catch { /* socket already closed */ }
    this.schedule();
  }

  webSocketClose(ws) { this.remove(ws, 1000, ''); }
  webSocketError(ws) { this.remove(ws, 1011, 'Connection error'); }
}
