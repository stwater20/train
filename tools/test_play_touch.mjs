// node --test tools/test_play_touch.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';
import {walkControls} from '../live/play/controls.mjs';
import {createMotion} from '../live/play/motion.mjs';

let bindLook;
const skip=module.registerHooks?false:'Node 22.15+ needed for the browser import map';
if (!skip) {
  const url=new URL('../live/play/vendor/three-0.160.0.module.min.js',import.meta.url).href;
  const hook=module.registerHooks({resolve:(id,ctx,next)=>id==='three'?{url,shortCircuit:true}:next(id,ctx)});
  try { ({bindLook}=await import('../live/play/first-person.mjs')); }
  finally { hook.deregister(); }
}
function surface() {
  const captures=new Set();
  return Object.assign(new EventTarget(),{
    clientWidth:390,clientHeight:844,
    setPointerCapture:id=>captures.add(id),releasePointerCapture:id=>captures.delete(id),
    hasPointerCapture:id=>captures.has(id),querySelector:()=>({style:{}}),
    getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})
  });
}
function setup(t,mode='station'){
  const canvas=surface(),pad=surface();
  let now=0,frame,levels=0,resets=0,actions=0;
  t.mock.timers.enable({apis:['setTimeout']});
  const globals={
    window:new EventTarget(),document:Object.assign(new EventTarget(),{elementFromPoint:()=>canvas}),
    requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame:()=>frame=null
  };
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
    globalThis[key]=value;
  }
  const pans=[];
  const motion=createMotion(()=>{});
  motion.reset('tra',{id:'p',x:-3.2,y:0,z:33,yaw:0,mode:'station'},false);
  const stick=walkControls(pad,motion,()=>true,()=>{});
  const eye=bindLook(canvas,{
    mode:()=>mode,pan:(x,y)=>{pans.push([x,y]);stick.rotate(x);},
    tap:()=>()=>actions++,hover(){},level:()=>levels++,reset:()=>resets++
  });
  t.after(()=>eye.dispose());
  const event=(type,id,x,y,device='touch',target=canvas)=>{
    const e=new Event(type,{cancelable:true});
    for(const [key,value] of Object.entries({clientX:x,clientY:y,button:0,pointerType:device,pointerId:id,timeStamp:now}))
      Object.defineProperty(e,key,{value});
    target.dispatchEvent(e);
    if(['pointerup','pointercancel','lostpointercapture'].includes(type))target.releasePointerCapture(id);
  };
  const swipe=(dx,dy,device)=>{
    event('pointerdown',2,200,300,device);
    event('pointermove',2,200+dx,300+dy,device);
    event('pointerup',2,200+dx,300+dy,device);
    return pans.at(-1);
  };
  const wait=ms=>{now+=ms;t.mock.timers.tick(ms);};
  const tap=()=>{event('pointerdown',2,200,300);wait(30);event('pointerup',2,200,300);};
  return {canvas,eye,pans,motion,stick,pad,tap,event,swipe,wait,draw:()=>frame?.(now),
    actions:()=>actions,levels:()=>levels,resets:()=>resets};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' differs from '+b);

test('touch looks right and up with equal per-pixel gain in portrait and landscape', {skip},t=>{
  const {canvas,eye,swipe}=setup(t);
  near(swipe(107,0)[0],-.44);
  near(swipe(0,-107)[1],.44);
  canvas.clientWidth=844;canvas.clientHeight=390;
  near(swipe(107,0)[0],-.44);
  eye.configureLook({sensitivity:1.5,invertX:true});
  near(swipe(107,0)[0],.66);
  near(swipe(0,-107)[1],.66);
  eye.configureLook({invertY:true});
  near(swipe(0,-107,'pen')[1],-.66);
});

for(const [mode,speed] of [['walk',1],['sit',1],['zoom',.5],['cab',.6]])
  test(mode+' touch gain and unchanged desktop drag', {skip},t=>{
    const {swipe,eye}=setup(t,mode);
    near(swipe(107,0)[0],-.44*speed);
    eye.configureLook({sensitivity:2,invertY:true});
    const [x,y]=swipe(39,84.4,'mouse');
    near(x,mode==='cab'?.19:.44);
    near(y,mode==='cab'?.14:.235);
  });

test('a tap acts once, double tap only levels pitch, and drags or cancellations never board', {skip},t=>{
  const {tap,wait,event,actions,levels,resets,eye}=setup(t);
  tap();wait(251);
  assert.equal(actions(),1);
  tap();wait(80);tap();wait(300);
  assert.equal(actions(),1);assert.equal(levels(),1);assert.equal(resets(),0);
  event('pointerdown',1,100,100);event('pointerup',1,160,99);
  event('pointerdown',1,100,100);event('pointermove',1,106,100);event('pointerup',1,100,100);
  event('pointerdown',1,100,100);wait(500);event('pointerup',1,100,100);
  event('pointerdown',1,100,100);event('pointercancel',1,100,100);
  tap();eye.cancelLook();wait(400);
  tap();window.dispatchEvent(new Event('blur'));wait(400);
  tap();document.elementFromPoint=()=>null;wait(400);
  assert.equal(actions(),1);
  eye.dispose();tap();wait(400);
  assert.equal(actions(),1);
});

test('independent stick and camera captures, handover without a jump or accidental tap', {skip},t=>{
  const {pad,canvas,event,motion,draw,eye,pans,actions,wait}=setup(t);
  event('pointerdown',1,50,10,'touch',pad);
  event('pointerdown',2,200,200);
  event('pointermove',2,250,200);
  wait(17);draw();
  assert.ok(motion.self.z<33&&motion.self.yaw<0);
  event('pointerdown',3,20,140);
  event('pointermove',3,40,180);
  event('pointerup',2,250,200);
  event('lostpointercapture',2,250,200);
  assert.ok(eye.active&&pad.hasPointerCapture(1)&&canvas.hasPointerCapture(3));
  assert.equal(pans.length,1);
  event('pointermove',3,57,180);
  near(pans.at(-1)[0],-.044);
  event('pointerup',1,50,10,'touch',pad);
  assert.ok(eye.active);
  event('pointerup',3,57,180);wait(300);
  assert.ok(!eye.active);
  assert.equal(actions(),0);
});

test('vertical look interrupts guidance, focus loss does not resume the old drag', {skip},t=>{
  const {stick,event,pans,eye}=setup(t);
  stick.follow([{x:-2,z:1}]);
  event('pointerdown',1,100,100);event('pointermove',1,100,50);
  assert.equal(stick.guiding,false);
  document.dispatchEvent(new Event('visibilitychange'));
  event('pointermove',1,150,40);
  assert.equal(pans.length,1);
  assert.equal(eye.active,false);
});
