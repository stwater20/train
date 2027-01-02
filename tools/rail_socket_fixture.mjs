// Run via workerd test tools/test_rail_world.capnp, with no external requests.
import worker from '../workers/rail-play/worker.js';
export { RailWorld } from '../workers/rail-play/worker.js';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function join(env, query) {
  const req = new Request('https://rail-play.sectools.tw/ws?' + query, {
    headers: {Origin: 'https://train.sectools.tw', Upgrade: 'websocket'}
  });
  const res = await worker.fetch(req, env);
  if (res.status !== 101) throw new Error('WebSocket upgrade returned ' + res.status);
  const socket = res.webSocket, messages = [];
  socket.addEventListener('message', e => { messages.push(JSON.parse(e.data)); });
  socket.addEventListener('close', e => { messages.push({type:'closed',code:e.code}); });
  socket.accept();
  async function waitFor(pred) {
    for (let i = 0; i < 100; i++) {
      const found = messages.find(pred);
      if (found) return found;
      await delay(30);
    }
    throw new Error('Timeout waiting for ' + pred + ' after ' + JSON.stringify(messages.slice(-3)));
  }
  const {id,key,resumed}=await waitFor(m => m.type === 'hello');
  return {id,key,resumed,socket,waitFor,send:m=>socket.send(JSON.stringify(m)),clear:()=>{ messages.length=0; }};
}

// Use the same two sockets as the legacy ride, so stale role or carriage
// data on the previous service cannot silently survive a change of train.
async function bentoService(owner, guest) {
  const clients = [owner, guest];
  const both = pred => Promise.all(clients.map(c => c.waitFor(pred)));
  const action = (player, action, fields={}) => player.send({type:'shift',action,...fields});
  const place = (player, mode) => player.send({type:'place',mode});
  const carries = (s, id) => s.items.some(item => item.kind==='bento' && item.held===id);
  clients.forEach(c => c.clear());
  owner.send({type:'leave'});
  await both(m => m.online===2 && !m.trains.length);
  owner.send({type:'drive',sys:'thsr',from:'0990',to:'1070',mission:'bento',risk:true});
  const initial = await owner.waitFor(m => m.trains?.[0]?.shift);
  const train = initial.trains[0];
  if (train.shift.orders.length!==5 || !train.shift.risk || train.pace!==3)
    throw new Error('Missing risk delivery round');
  await guest.waitFor(m => m.trains?.[0]?.id===train.id && !m.trains[0].shift);
  guest.send({type:'board', id:train.id});
  await both(m => m.trains?.[0]?.people?.length===2 && m.trains[0].shift?.round===1);

  action(owner, 'take', {itemId:'bento0'});
  await both(m => m.type==='shift' && carries(m.shift,owner.id));
  place(owner,'cab');
  await owner.waitFor(m => m.type==='error' && m.message.includes('放下'));
  place(guest,'cab');
  await both(m => {
    const t = m.trains?.[0];
    return t?.pilot===guest.id && t.driver===owner.id && carries(t.shift,owner.id) &&
      t.people.find(p => p.id===guest.id)?.mode==='cab' &&
      t.people.find(p => p.id===owner.id)?.carry==='bento';
  });
  owner.send({type:'power',level:1});
  await owner.waitFor(m => m.type==='error' && m.message.includes('司機'));
  guest.send({type:'power',level:3});
  await both(m => m.trains?.[0]?.level===3 && m.trains[0].speed>=5);

  // The pilot is safely out of the aisle. From the spawn point the throw
  // crosses the first open row, so the Worker should award exactly one bonus.
  action(owner,'throw');
  await both(m => {
    const s = m.shift || m.trains?.[0]?.shift;
    return s?.delivered===1 && s.score===190 && s.orders[0].done && !carries(s,owner.id);
  });
  place(guest,'walk');
  await both(m => m.trains?.[0]?.shift?.delivered===1 && m.trains[0].pilot===owner.id);
  place(owner,'cab');
  await both(m => m.trains?.[0]?.people?.some(p => p.id===owner.id && p.mode==='cab'));
  action(guest,'lock');
  await both(m => m.shift?.items[0].locked);
  await delay(180);
  action(guest,'take',{itemId:'bento1'});
  await both(m => m.shift && carries(m.shift,guest.id));
  await delay(180);
  action(guest,'brace');
  await both(m => m.shift && m.people.some(p => p.id===guest.id && p.braced));
  action(owner,'brake');
  await both(m => {
    const t = m.trains?.[0];
    return t?.shift?.canResume && t.speed===0 && t.level===0 && t.shift.brakes===1 &&
      t.shift.falls===0 && carries(t.shift,guest.id);
  });
  // Let the loose luggage stop, then release the brake before it resets.
  await both(m => m.trains?.[0]?.shift?.canResume && !m.trains[0].shift.active);
  action(guest,'resume');
  await both(m => {
    const t = m.trains?.[0];
    return t?.shift?.brakes===1 && !t.shift.canResume && t.level===2 && t.speed>0 &&
      t.shift.score===190 && t.pilot===owner.id && carries(t.shift,guest.id);
  });
}

export default {
  async test(ctrl, env) {
    const url = 'https://rail-play.sectools.tw/ws';
    async function boardCount(online,available){
      const res=await worker.fetch(new Request('https://rail-play.sectools.tw/status'),env);
      const v=await res.json();
      if(res.headers.get('Access-Control-Allow-Origin')!=='https://train.sectools.tw' ||
         v.online!==online || v.available!==available || v.full || Object.keys(v).length!==3)
        throw new Error('Incorrect public status: '+JSON.stringify(v));
    }
    await boardCount(0,0);
    const check = async (uri, origin, expected) => {
      const res = await worker.fetch(new Request(uri, {
        headers: origin ? {Origin: origin, Upgrade: 'websocket'} : {}
      }), env);
      if (res.status !== expected) throw new Error('Expected ' + expected + ', got ' + res.status);
    };
    await check(url, null, 426);
    await check(url + '/bad', 'https://train.sectools.tw', 404);
    await check(url, 'https://train.sectools.tw.invalid', 403);
    await check(url, 'http://localhost:8080', 403);
    await check('http://localhost:8787/ws', 'http://localhost.invalid:8080', 403);
    const room='room='+'a'.repeat(32);
    for(const query of ['room=', 'room=a', 'room='+'A'.repeat(32), room+'&'+room])
      await check(url+'?'+query,'https://train.sectools.tw',400);
    const owner=await join(env,room),guest=await join(env,room),other=await join(env,'room='+'b'.repeat(32));
    for(const c of [owner,guest,other]){
      await c.waitFor(m=>m.type==='hello'&&m.privateRoom===true);
      c.send({type:'layout',action:'join',v:4});
    }
    await owner.waitFor(m=>m.layout?.people.length===2);
    guest.send({type:'layout',action:'expand',revision:0,rows:12});
    await owner.waitFor(m=>m.layout?.tiles.length===144);
    await other.waitFor(m=>m.layout?.people.length===1&&m.layout.tiles.length===96);
    await boardCount(0,0);
    for(const c of [owner,guest,other])c.socket.close();

    // Unrelated URL parameters must still lead to the same empty world.
    const a = await join(env, 'source=a'), b = await join(env, 'source=b');
    await a.waitFor(m=>m.type==='hello'&&!('privateRoom' in m));
    await a.waitFor(m => m.online === 2 && !m.trains.length);
    await boardCount(2,0);
    b.send({type: 'ping'});
    await b.waitFor(m => m.type === 'pong');
    a.send({type: 'drive', sys: 'thsr', from: '0990', to: '1070'});
    const state = await b.waitFor(m => m.trains?.length);
    await boardCount(2,1);
    if(state.trains[0].pace!==1)throw new Error('New train must start at 1×');
    b.send({type: 'board', id: state.trains[0].id});
    const aboard=await a.waitFor(m => m.trains?.[0]?.riders.length === 1);
    const people=aboard.trains[0].people;
    if(people.length!==2 || people.find(p=>p.id===a.id)?.mode!=='cab' ||
       people.find(p=>p.id===b.id)?.mode!=='walk')throw new Error('Wrong initial positions');
    a.send({type:'place',mode:'walk'});
    const driver=await b.waitFor(m=>m.type==='person'&&m.person.id===a.id&&m.person.mode==='walk');
    const forward={type:'move',seq:1,forward:1,right:0,yaw:0,dt:.1,run:false};
    a.send(forward);
    b.send({...forward,yaw:Math.PI});
    const one=await b.waitFor(m=>m.type==='person'&&m.person.id===a.id&&m.person.seq===1);
    const two=await a.waitFor(m=>m.type==='person'&&m.person.id===b.id&&m.person.seq===1);
    if(!(one.person.z<driver.person.z&&two.person.z>people.find(p=>p.id===b.id).z))throw new Error('Two-way walking failed');
    b.send({type:'gesture',gesture:'jump'});
    await a.waitFor(m=>m.type==='gesture'&&m.gesture==='jump'&&m.actor===b.id);
    b.send({type:'place',mode:'sit',seat:'12B'});
    await a.waitFor(m=>m.type==='person'&&m.person.id===b.id&&m.person.seat==='12B');
    b.send({type:'place',mode:'walk'});
    await b.waitFor(m=>m.type==='person'&&m.person.id===b.id&&m.person.mode==='walk'&&m.person.z!==two.person.z);
    b.send({type: 'power', level: 0});
    await b.waitFor(m => m.type === 'error');
    b.send({type:'pace',pace:12});
    await b.waitFor(m => m.type === 'error' && m.message.includes('倍速'));
    a.send({type:'pace',pace:3});
    await b.waitFor(m => m.trains?.[0]?.pace === 3);
    b.send({type:'interact',action:'throw',kind:'duck',x:.42});
    const toss=await a.waitFor(m=>m.type==='cabin'&&m.action==='throw');
    if(toss.items[0]?.kind!=='duck'||toss.id!==state.trains[0].id||toss.actor!==b.id||
       toss.items[0].start?.length!==2)throw new Error('Wrong toy or train');
    a.send({type:'interact',action:'kick',itemId:toss.items[0].id});
    await b.waitFor(m=>m.type==='cabin'&&m.action==='kick'&&m.items[0].origin.length===3);
    b.send({type: 'react', icon: 'wave'});
    await a.waitFor(m => m.type === 'react' && m.icon === 'wave'&&m.actor===b.id);
    const moving = await b.waitFor(m => m.trains?.[0]?.pos > .01);
    await a.waitFor(m => m.type==='state'&&m.time === moving.time && m.trains[0].pos === moving.trains[0].pos);
    // Exercise the real 2 KiB socket attachment limit with mixed origins,
    // a relay and twelve active toys, then send another pose from the owner.
    for(let i=0;i<11;i++){
      await delay(115);
      (i%2?a:b).send({type:'interact',action:'throw',kind:'ball',x:-.86});
    }
    await a.waitFor(m=>m.type==='cabin'&&m.items.length===12&&m.relay);
    a.send({...forward,seq:2});
    await b.waitFor(m=>m.type==='person'&&m.person.id===a.id&&m.person.seq===2);
    await bentoService(a,b);
    // The owner's phone drops off. The seat, train and score must survive.
    b.clear();
    a.socket.close(1000, 'bye');
    const held=await b.waitFor(m => m.type==='state' && m.online === 1 && m.trains[0]?.away);
    if(held.trains[0].driver!==a.id||!held.trains[0].shift.score)throw new Error('The held train changed');
    if(JSON.stringify(held).includes(a.key))throw new Error('A seat key reached another player');
    await boardCount(1,1);
    const c=await join(env,'seat='+a.key);
    if(c.id!==a.id||c.key!==a.key||!c.resumed)throw new Error('Did not return to the same seat');
    await b.waitFor(m => m.type==='state' && m.online === 2 && m.trains[0]?.driver===a.id && !m.trains[0].away);
    // A phone can return on another network while its old socket looks alive.
    let d=await join(env,'seat='+a.key);
    if(d.id!==a.id)throw new Error('Could not take over the stale connection');
    await c.waitFor(m => m.type==='closed' && m.code===4001);
    await boardCount(2,1);
    const e=await join(env,'seat=not-a-key');
    if(e.resumed||e.id===a.id)throw new Error('An unknown key must join as a new player');
    e.socket.close(1000);
    // Two and a half seconds of queued walking arrive at once. Stay aboard.
    d.send({type:'place',mode:'walk'});
    await d.waitFor(m => m.trains?.[0]?.people?.some(p=>p.id===a.id&&p.mode==='walk'));
    d.clear();
    for(let i=0;i<40;i++)d.send({type:'move',seq:100+i,forward:0,right:0,yaw:i/10,dt:.1,run:false});
    await d.waitFor(m => m.type==='person' && m.person.id===a.id && m.person.seq===139);
    // A sustained flood is still cut off, and frees the place in the end.
    for(let i=0;i<140;i++)b.send({type:'place',mode:'walk'});
    await b.waitFor(m=>m.type==='closed'&&m.code===1008);
    await d.waitFor(m=>m.type==='state'&&m.online===1&&m.trains[0]?.riders[0]?.away);
    // A train with nobody left on it is held but no longer advertised.
    d.socket.close(1000);
    // Nobody is left to report when the server has handled the close.
    await new Promise(resolve=>setTimeout(resolve,300));
    await boardCount(0,0);
    d=await join(env,'seat='+a.key);
    if(d.id!==a.id||!d.resumed)throw new Error('The empty train was not held');
    await boardCount(1,1);
    d.send({type:'leave'});
    await d.waitFor(m=>m.type==='state'&&!m.trains.length);
    await boardCount(1,0);
    // An open socket or a pending timer would keep this test process alive.
    d.socket.close(1000);
  }
};
