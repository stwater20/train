'use strict';
// The simulation and the musical sequencer use a shared, pausable clock in beats.
function createScore(){
  let ctx,bus,noise,meter,bins,muted=false,step=0,playing=false;
  function spectrum(){
    if(!meter||!playing||muted)return null;
    meter.getByteFrequencyData(bins);
    return bins;
  }
  function unlock(){
    if(muted||!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();
      bus=ctx.createGain();bus.gain.value=.52;
      meter=ctx.createAnalyser();meter.fftSize=512;
      bins=new Uint8Array(meter.frequencyBinCount);
      const limiter=ctx.createDynamicsCompressor();bus.connect(limiter).connect(meter).connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate*.18,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    ctx.resume().catch(()=>{});
  }
  function note(hz,t,len,volume,wave='sine',slide=0){
    if(!ctx||muted||!playing)return;
    const gain=ctx.createGain();
    if(wave==='noise'){
      const src=ctx.createBufferSource(),high=ctx.createBiquadFilter();
      high.type='highpass';high.frequency.value=hz;src.buffer=noise;
      src.connect(high).connect(gain);src.start(t);src.stop(t+len);
    }else{
      const src=ctx.createOscillator();src.type=wave;
      src.frequency.setValueAtTime(hz,t);
      if(slide)src.frequency.exponentialRampToValueAtTime(slide,t+.11);
      src.connect(gain);src.start(t);src.stop(t+len+.01);
    }
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,t+len);gain.connect(bus);
  }
  const freq=midi=>440*2**((midi-69)/12);
  function tick(beat,sec,stage){
    if(!ctx||muted||!playing)return;
    if(step<beat*4-1)step=Math.ceil(beat*4);
    while(step/4<=beat+.13/sec){
      const n=step++,q=n%16,bar=Math.floor(n/16);
      const t=ctx.currentTime+Math.max(.006,(n/4-beat)*sec);
      const root=[50,46,53,48][(bar>>1)%4]+stage*2;
      const third=(bar>>1)%4===0?3:4;
      if(q%4===0)note(150,t,.32,.67,'sine',40);
      if(q%4===2)note(6800,t,.088,.12,'noise');
      if(q===4||q===12)note(1400,t,.16,.16,'noise');
      if([0,6,10,14].includes(q))note(freq(root-12),t,sec*.94,.34,'triangle');
      if(!q)for(const i of [0,third,7,14])note(freq(root+i),t,4*sec,.14);
      if(!(q%2)){
        const interval=[12,19,24,14,12,12+third,19,26][(q/2+bar%4)%8];
        note(freq(root+interval),t,sec*.84,.095,'triangle');
        if(bar%2)note(freq(root+interval),t+sec*.37,sec*.6,.028);
      }
    }
  }
  function fx(type,id=0){
    if(!ctx||muted||!playing)return;
    const t=ctx.currentTime+.006;
    const melody={flip:[67+id*2],sync:[74,81],miss:[44,39],hit:[72,76,79+id],end:[62,69,74,77,81],hold:[55]}[type];
    melody.forEach((m,i)=>note(freq(m),t+i*.082,.48,.25,'triangle'));
  }
  function start(beat){
    unlock();playing=true;step=Math.ceil(beat*4);
    if(bus)bus.gain.setTargetAtTime(muted?0:.52,ctx.currentTime,.015);
  }
  function stop(){playing=false;if(bus)bus.gain.setTargetAtTime(0,ctx.currentTime,.012)}
  function mute(off,beat){
    muted=off;
    if(!off&&playing)start(beat);
    if(bus)bus.gain.setTargetAtTime(off?0:.52,ctx.currentTime,.012);
  }
  return {tick,start,stop,mute,fx,spectrum};
}
