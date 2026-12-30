import assert from 'node:assert/strict';
import * as module from 'node:module';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { createMotion, bodyMotion } from '../live/play/motion.mjs';

const origin={id:'me',x:0,z:2,yaw:0,mode:'walk',seq:0};
const input={forward:1,right:0,run:false};
const stamp=1800000000000;
const fallen={...origin,z:1,fallAt:stamp,fallUntil:stamp+1550,fallDir:-1};

test('hits discard stale predicted movement and recover on the server deadline',()=>{
  const out=[],client=createMotion(m=>out.push(m));
  client.reset('tra',origin,true);
  client.advance(input,.08,50);
  client.advance(input,.05,100);
  assert.ok(client.self.z<2);
  client.emote('me','jump',140);
  client.accept(fallen,200,stamp);
  assert.equal(client.self.z,fallen.z);
  assert.equal(client.self.gesture,null);
  const before=out.length;
  client.advance(input,.08,330);
  client.flush(330);
  assert.equal(out.length,before);
  assert.equal(client.self.z,fallen.z);
  assert.equal(bodyMotion(client.self,700).fall,1);
  client.snapshot([fallen],950,stamp+650);
  assert.equal(client.self.downUntil,1750);
  assert.equal(bodyMotion(client.self,1750).down,false);
  client.advance(input,.08,1750);
  assert.ok(client.self.z<1);
  assert.equal(out.length,before+1);
});

test('late joiners see the remaining fall and an action does not loop on stale packets',()=>{
  const client=createMotion(()=>{});
  client.reset('tra',origin,true);
  const other={...fallen,id:'other'};
  client.snapshot([origin,other],100,stamp+1330);
  const p=client.others[0];
  assert.equal(p.downUntil,320);
  const blend=bodyMotion(p,100).fall;
  assert.ok(blend>0&&blend<1);
  const spray={...other,effectAt:stamp+2010,effect:'spray',carry:'extinguisher'};
  client.snapshot([origin,spray],810,stamp+2040);
  assert.equal(bodyMotion(p,900).action,'spray');
  client.snapshot([origin,spray],1900,stamp+3100);
  assert.equal(bodyMotion(p,1900).action,null);
  assert.equal(bodyMotion(p,1900).carry,'extinguisher');
});

test('bracing allows looking around and releases on translation',()=>{
  const client=createMotion(()=>{});
  client.reset('tra',{...origin,braced:true},true);
  client.advance({...input,forward:0,turn:1},.08,80);
  assert.equal(bodyMotion(client.self,90).braced,true);
  client.advance(input,.08,200);
  assert.equal(bodyMotion(client.self,210).braced,false);
});

// Reuse the optional Node + Three.js environment from test_play_view.mjs.
const require=module.createRequire(import.meta.url);
let T,canvas,skip;
try{
  T=require('three');
  canvas=require('@napi-rs/canvas');
  if(!module.registerHooks)skip='Node 22.15+ required';
}catch(err){
  if(err.code!=='MODULE_NOT_FOUND')throw err;
  skip='Install three and @napi-rs/canvas for rig checks';
}
test('animated hit volumes, heading-independent impact, eye and recovery', {skip}, async t=>{
  const url=pathToFileURL(require.resolve('three')).href;
  const hook=module.registerHooks({
    resolve:(id,ctx,next)=>id==='three'?{shortCircuit:true,url}:next(id,ctx)
  });
  t.after(()=>hook.deregister());
  const {peopleInCoach}=await import('../live/play/travellers.mjs');
  const previous=globalThis.document;
  globalThis.document={createElement:()=>canvas.createCanvas(1,1)};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const group=new T.Group();
  const coach=peopleInCoach(group,'tra');
  const me={...origin,z:3};
  const p={...origin,id:'other',name:'藍鵲',z:0,yaw:Math.PI};
  const people={self:me,others:[p]};
  const update=now=>{
    const eye=coach.pose(me,now);
    coach.update(people,true,.06,now);
    group.updateMatrixWorld(true);
    return eye;
  };
  const normal=update(0);
  const mesh=group.getObjectByName('rider-other').children.find(o=>o.isSkinnedMesh);
  const ray=new T.Raycaster(new T.Vector3(0,1.2,3),new T.Vector3(0,0,-1));
  const [hit]=ray.intersectObject(mesh,false);
  assert.equal(hit.object.userData.action,'shove');
  assert.equal(hit.object.userData.itemId,p.id);
  const head=mesh.skeleton.bones[2],centre=new T.Vector3();
  for(const dir of [-1,1])for(const yaw of [0,Math.PI/2,Math.PI]){
    const fall={fallDir:dir,downAt:100,downUntil:1650};
    Object.assign(p,fall,{yaw});
    Object.assign(me,fall);
    let eye;
    for(let time=100;time<=800;time+=50)eye=update(time);
    assert.ok(eye.y>.25&&eye.y<.55&&Math.abs(eye.roll)<.24);
    assert.equal(mesh.userData.action,undefined);
    centre.set(0,.185,0).applyMatrix4(head.matrixWorld);
    assert.ok(centre.z*dir>.5&&centre.y>.19&&centre.y<.44);
    assert.equal(update(1700).y,normal.y);
    assert.equal(mesh.userData.action,'shove');
  }
  coach.update({self:me,others:[]},true,.06,1800);
  assert.equal(group.children.length,0);
});
