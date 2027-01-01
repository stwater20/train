// Start a local server with node tools/play_local.mjs --port 8811
// node tools/test_play_sound.cjs 8811   (optionally ENGINE=chromium or ENGINE=webkit)
// Observe the live Web Audio graph without fetching audio outside the game,
// changing output levels, simulating a user activation or capturing a microphone.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:'+Number(process.argv[2]||8811)+'/live/play/';

function observeAudio(){
  const contexts=new Set(),outputs=new Map(),destinations=new WeakMap();
  const assets=new WeakMap(),starts=[],events=[];
  const fetchBytes=Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer=async function(...args){
    const bytes=await fetchBytes.apply(this,args);
    const match=this.url.match(/\/audio\/(\w+)\.mp3/);
    if(match)assets.set(bytes,match[1]);
    return bytes;
  };
  const proto=(window.AudioContext||window.webkitAudioContext).prototype;
  const decode=proto.decodeAudioData;
  proto.decodeAudioData=function(bytes,...rest){
    const result=decode.call(this,bytes,...rest);
    result.then(buffer=>assets.set(buffer,assets.get(bytes)),()=>{});
    return result;
  };
  // The original connection still goes directly to destination. A parallel
  // analyser samples each post-gain bus without adding any audible output.
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(node,...rest){
    const result=connect.call(this,node,...rest);
    if(node===this.context.destination&&!outputs.has(this)){
      const ctx=this.context;
      if(!contexts.has(ctx)){
        contexts.add(ctx);
        ctx.addEventListener('statechange',()=>events.push(ctx.state));
      }
      const analyser=ctx.createAnalyser();
      analyser.fftSize=4096;
      connect.call(this,analyser);
      outputs.set(this,{name:'fx',analyser,samples:new Float32Array(analyser.fftSize),peak:0});
    }
    if(this instanceof AudioBufferSourceNode)destinations.set(this,node);
    return result;
  };
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    const result=start.apply(this,args);
    const name=assets.get(this.buffer);
    if(this.loop&&outputs.has(destinations.get(this))){
      const output=outputs.get(destinations.get(this));
      output.name=name;
      output.source=this;
    }
    starts.push(this.loop?name:'sample');
    return result;
  };
  const tone=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(...args){
    const result=tone.apply(this,args);
    starts.push('tone');
    return result;
  };
  function sample(){
    for(const record of outputs.values()){
      const {analyser,samples}=record;
      analyser.getFloatTimeDomainData(samples);
      let sum=0;
      for(const value of samples)sum+=value*value;
      record.rms=Math.sqrt(sum/samples.length);
      record.peak=Math.max(record.peak,record.rms);
    }
  }
  function meter(){
    sample();
    requestAnimationFrame(meter);
  }
  requestAnimationFrame(meter);
  window.readMix=(reset=false)=>{
    sample();
    const buses={};
    for(const [bus,r] of outputs){
      buses[r.name]={gain:bus.gain.value,rms:r.rms,peak:r.peak,rate:r.source?.playbackRate.value};
      if(reset)r.peak=0;
    }
    return {states:[...contexts].map(c=>c.state),events,starts,buses};
  };
}

const read=(p,reset=false)=>p.evaluate(reset=>window.readMix(reset),reset);
async function audible(p,...names){
  await p.waitForFunction(names=>{
    const m=window.readMix();
    return m.states[0]==='running'&&names.every(name=>m.buses[name]?.peak>.0001);
  },names,{timeout:9000});
}
function verifyGain(m,name,expected){
  const gain=m.buses[name].gain;
  assert.ok(Math.abs(gain-expected)<.012,name+' expected gain '+expected+', got '+gain);
}
async function silent(p){
  for(const id of ['musicLevel','ambienceLevel','fxLevel'])assert.equal(await p.inputValue('#'+id),'0');
  // A disconnected, completed one-shot in WebKit can retain its last
  // computed AudioParam.value. Read the gain of running loops and the
  // actual post-gain signal on every channel, including the idle FX bus.
  await p.waitForFunction(()=>Object.entries(window.readMix().buses)
    .every(([name,b])=>(name==='fx'||b.gain<.0001)&&b.rms<.00002),null,{timeout:4500});
  await read(p,true);
  await p.waitForTimeout(300);
  for(const [name,b] of Object.entries((await read(p)).buses)){
    assert.ok(b.peak<.00002,name+' leaked audio while muted');
  }
}
async function prefs(p){
  await p.tap('#tripMenu');
  await p.tap('#tripPrefs');
  await p.waitForSelector('#preferences[open]');
}
async function run(engine){
  const name=engine.name(),chrome=engine===chromium;
  const browser=await engine.launch(chrome?{channel:'chrome',args:['--enable-unsafe-swiftshader']}:{});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW'});
  const errors=[];
  p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(/Audio unavailable|NotAllowedError|AudioContext was not allowed/.test(m.text()))errors.push(m.text());});
  await p.addInitScript(observeAudio);
  try{
    await p.goto(origin);
    await p.waitForSelector('#startTrip:enabled');
    assert.deepEqual((await read(p)).states,[],'audio started before a gesture');
    await p.tap('[data-stop="6070"]');
    await audible(p,'valley','platform');
    let m=await read(p,true);
    console.log(name,'first tap',m);
    assert.deepEqual(m.states,['running']);
    await p.tap('#startTrip');
    await p.waitForSelector('#tour[data-stage=station]');
    await audible(p,'wheels','fx');
    await p.waitForSelector('#goTrain:enabled');
    await p.waitForTimeout(1100);
    m=await read(p,true);
    verifyGain(m,'valley',.48*.82);
    verifyGain(m,'platform',.60*.77);
    verifyGain(m,'wheels',0);
    const count=m.starts.length;
    await p.tap('#takePhoto');
    await audible(p,'fx');
    assert.deepEqual((await read(p)).starts.slice(count).sort(),['sample','tone','tone']);

    await prefs(p);
    const volumes=[];
    for(const [id,fraction] of [['musicLevel',.23],['ambienceLevel',.35],['fxLevel',.43]]){
      const range=p.locator('#'+id),r=await range.boundingBox();
      await range.tap({position:{x:r.width*fraction,y:r.height/2}});
      const value=Number(await range.inputValue())/100;
      assert.ok(Math.abs(value-fraction)<.08,id+' did not respond to touch');
      volumes.push(value);
    }
    await p.waitForTimeout(1050);
    m=await read(p);
    verifyGain(m,'valley',volumes[0]*.82);
    verifyGain(m,'platform',volumes[1]*.77);
    verifyGain(m,'fx',volumes[2]);
    await p.tap('#silence');
    await silent(p);
    await p.tap('#silence');
    await audible(p,'valley','platform');
    await p.waitForTimeout(900);
    await p.tap('#closePrefs');
    await p.tap('#takePhoto');
    await audible(p,'fx');
    m=await read(p);
    verifyGain(m,'valley',volumes[0]*.82);
    verifyGain(m,'platform',volumes[1]*.77);
    verifyGain(m,'fx',volumes[2]);
    await prefs(p);
    await p.tap('#silence');
    await silent(p);
    const mutedStarts=(await read(p)).starts.length;
    await p.tap('#closePrefs');
    await p.tap('#takePhoto');
    await silent(p);
    assert.equal((await read(p)).starts.length,mutedStarts,'new sound while muted');
    console.log(name,'volume, mute, restore, muted shutter passed',volumes);

    await p.reload();
    await p.waitForSelector('#startTrip:enabled, #stationGuide:visible');
    if(await p.locator('#startTrip').isVisible())await p.tap('#startTrip');
    await p.waitForSelector('#tour[data-stage=station]');
    await prefs(p);
    await silent(p);
    assert.deepEqual((await read(p)).starts,[],'muted settings did not survive reload');
    await p.tap('#defaults');
    await audible(p,'valley','platform');
    await p.tap('#closePrefs');
    await p.tap('#goTrain:enabled');
    await p.waitForSelector('#tour[data-stage=aboard]');
    await p.waitForTimeout(1350);
    m=await read(p,true);
    verifyGain(m,'platform',0);
    verifyGain(m,'valley',.48*.68);
    await p.tap('#quickPlay');
    await audible(p,'wheels','fx');
    await p.waitForTimeout(1100);
    m=await read(p);
    console.log(name,'moving train',m);
    assert.deepEqual(m.states,['running']);
    assert.ok(m.buses.wheels.gain>.15&&m.buses.wheels.rate>.66);
    assert.ok(m.buses.platform.rms<.00002,'platform ambience still audible on the train');
    for(const name of ['valley','platform','wheels'])assert.equal(m.starts.filter(s=>s===name).length,1,'duplicate loop '+name);
    assert.deepEqual(errors,[]);
    console.log('PASS',name);
  }catch(e){
    console.error(name,errors,await read(p).catch(()=>null));throw e;
  }finally{await browser.close();}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    if(!process.env.ENGINE||engine.name()===process.env.ENGINE)await run(engine);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
