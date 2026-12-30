import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnAt,stepWalk} from '../live/play/walk.mjs';
import {createMotion} from '../live/play/motion.mjs';

const origin={id:'me',...spawnAt('tra',0),mode:'walk',seq:0,seat:null};
const input={forward:1,right:0,run:false};
test('continuous input is predicted immediately and reconciles after delayed replies',()=>{
  const out=[],client=createMotion(m=>out.push(m));
  client.reset('tra',origin,true);
  let server={...origin};
  function ack(packet){
    Object.assign(server,stepWalk('tra',server,packet,packet.dt),{seq:packet.seq});
    client.accept(server);
  }
  for(let i=0;i<60;i++){
    client.advance(input,1/60,i*1000/60);
    if(i===0)assert.ok(client.self.z<origin.z);
    if(out.length>2)ack(out.shift());
  }
  client.flush(1000);
  assert.ok(Math.abs(client.self.z-origin.z+1.9)<.0001);
  while(out.length)ack(out.shift());
  assert.equal(client.self.z,server.z);
  assert.ok(server.seq<=11);
  client.accept(origin);
  assert.equal(client.self.z,server.z);
});
test('turning for a second stays under the socket budget',()=>{
  const out=[],client=createMotion(m=>out.push(m));
  client.reset('tra',origin,true);
  for(let i=0;i<120;i++){
    client.rotate(.03);
    client.advance({...input,forward:0},1/120,i*1000/120);
  }
  client.flush(1000);
  assert.ok(out.length<=11);
  assert.ok(Math.abs(Math.sin(out.at(-1).yaw)-Math.sin(3.6))<1e-6);
});
test('remote events survive periodic position updates, occupied seats and departing players disappear',()=>{
  const client=createMotion(()=>{});
  client.reset('tra',origin,true);
  const seat=client.nearby(-1);
  assert.ok(seat);
  const other={id:'player',name:'薯條',mode:'sit',seat:seat.id,x:seat.x,z:seat.z,yaw:0,seq:0};
  client.snapshot([origin,other]);
  assert.notEqual(client.nearby(-1)?.id,seat.id);
  client.emote('player','dance',300);
  client.snapshot([origin,other]);
  assert.equal(client.others[0].gesture,'dance');
  assert.ok(client.others[0].until>300);
  client.snapshot([origin]);
  assert.equal(client.others.length,0);
  assert.equal(client.nearby(-1).id,seat.id);
});
