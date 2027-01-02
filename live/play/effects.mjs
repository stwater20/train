// One graph per tab, created inside a gesture. Each bus can be muted without
// suspending the others. The MP3s are decoded once, after the user opts in.
export function cabinEffects(button,asset){
  const Context=window.AudioContext||window.webkitAudioContext;
  let context,fx,enabled=true,settings={music:48,ambience:60,fx:70},savedFX=70;
  let room='',speed=0,inside=false,wet=false,arriving=false,lastStep=0,lastStride=0;
  const loops=new Map();
  if(!Context)button.hidden=true;
  function level(bus,value){
    if(bus.target===value)return;
    bus.target=value;
    bus.gain.setTargetAtTime(value,context.currentTime,.14);
  }
  async function track(name,value,rate=1){
    let bus=loops.get(name);
    if(!bus){
      if(!value)return;
      bus=context.createGain();
      bus.gain.value=0;
      bus.connect(context.destination);
      loops.set(name,bus);
      try{
        const path=asset('/live/play/audio/'+name+'.mp3');
        let bytes;
        if(path.startsWith('data:'))bytes=Uint8Array.from(atob(path.split(',')[1]),c=>c.charCodeAt(0)).buffer;
        else {
          const response=await fetch(path);
          if(!response.ok)throw Error(response.status);
          bytes=await response.arrayBuffer();
        }
        const source=context.createBufferSource();
        source.buffer=await context.decodeAudioData(bytes);
        source.loop=true;
        source.connect(bus);
        bus.source=source;
        source.start();
        mix();
      }catch(error){
        bus.disconnect();loops.delete(name);
        console.warn('Audio unavailable',name,error);
      }
      return;
    }
    if(!bus.source)return;
    level(bus,value);
    if(bus.rate!==rate){bus.rate=rate;bus.source.playbackRate.setTargetAtTime(rate,context.currentTime,.4);}
  }
  function mix(){
    if(!context)return;
    const music=settings.music/100,ambience=settings.ambience/100;
    const moving=Math.min(1,speed/86);
    // WebKit pauses gain ramps on a silent bus. The first short click
    // after unmuting must already have the selected level.
    if(fx.target!==settings.fx){
      fx.target=settings.fx;
      fx.gain.value=settings.fx/100;
    }
    track('valley',music*(room==='train'?.68:room==='party'?.42:.82));
    track('platform',ambience*(room==='station'||room==='title'?(inside?.22:wet?.36:.77):0));
    track('wheels',ambience*(arriving?.72:room==='train'&&moving?.29+.51*moving:0),arriving?.82:.68+.36*moving);
  }
  function unlock(){
    if(!Context||document.hidden)return;
    try{
      if(!context){
        context=new Context();
        fx=context.createGain();fx.connect(context.destination);
        mix();
      }
      if(context.state!=='running')context.resume().catch(()=>{});
    }catch{button.hidden=true;}
  }
  for(const event of ['pointerdown','touchend','keydown','click'])window.addEventListener(event,unlock,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)context?.suspend().catch(()=>{});
    else if(context)unlock();
  });
  window.addEventListener('pagehide',()=>context?.suspend().catch(()=>{}));
  window.addEventListener('pageshow',()=>{if(context)unlock();});
  button.onclick=()=>{
    if(enabled)savedFX=settings.fx;
    sound.onFx?.(enabled?0:savedFX);
    if(enabled)unlock();
  };
  function tone(shape,hz,endHz,duration,level,delay=0){
    const start=context.currentTime+delay;
    const source=context.createOscillator(),gain=context.createGain();
    source.type=shape;
    source.frequency.setValueAtTime(hz,start);
    source.frequency.exponentialRampToValueAtTime(endHz,start+duration);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(level,start+Math.min(.03,duration*.14));
    gain.gain.setValueAtTime(level,start+duration*.55);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(gain).connect(fx);
    source.start(start);source.stop(start+duration);
    source.onended=()=>{source.disconnect();gain.disconnect();};
  }
  function sound(action,kind){
    if(!enabled||!context||document.hidden||context.state!=='running')return;
    if(action==='step'||action==='stamp'||action==='photo'){
      const stamp=action==='stamp',photo=action==='photo';
      tone('sine',stamp?242:154,stamp?72:55,stamp?.16:.085,stamp?.32:.09);
      const start=context.currentTime;
      const noise=context.createBuffer(1,Math.ceil(context.sampleRate*.1),context.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*Math.exp(-i/(samples.length*.18));
      const click=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
      click.buffer=noise;filter.type='bandpass';filter.frequency.value=photo?4100:stamp?1550:670;
      gain.gain.value=photo?.26:stamp?.4:.19;
      click.connect(filter).connect(gain).connect(fx);click.start(start);
      if(photo)tone('triangle',1250,300,.048,.062,.073);
      if(stamp)tone('triangle',800,340,.058,.09,.122);
    }else if(action==='arrive'||action==='depart'||action==='board'){
      tone('sine',action==='board'?580:840,action==='board'?580:840,.42,.11);
      tone('sine',action==='depart'?1120:630,action==='depart'?1120:630,.58,.086,.18);
    }else if(action==='brake'||action==='push'||action==='shove'){
      tone('triangle',95,35,.38,.10);
      if(action==='brake')tone('sawtooth',870,183,.42,.023);
    }else if(action==='finished'||action==='deliver'){
      tone('sine',1250,1350,.23,.052);
      tone('sine',2600,2500,.15,.018);
    }else if(action==='spray'){
      const buf=context.createBuffer(1,Math.floor(context.sampleRate*.49),context.sampleRate);
      const channel=buf.getChannelData(0);
      for(let i=0;i<channel.length;i++)channel[i]=(Math.random()-.5)*.14*(1-i/channel.length);
      const source=context.createBufferSource();
      source.buffer=buf;source.connect(fx);source.start();
      source.onended=()=>source.disconnect();
    }else if(action==='crossing'){
      // A metal crossing bell, struck once per clapper stroke.
      tone('sine',936,932,.39,.045);
      tone('sine',2208,2203,.15,.012);
      tone('sine',3430,3390,.08,.006);
    }else if(action==='points'){
      tone('triangle',208,63,.056,.21);
      tone('square',390,81,.029,.026,.049);
      tone('triangle',307,65,.048,.16,.096);
    }else if(action==='detent'){
      tone('triangle',670,295,.022,.058);
    }else if(action==='horn'){
      tone('sawtooth',227,234,.68,.034);
      tone('triangle',304,309,.77,.058);
      tone('sine',463,468,.62,.022,.02);
    }else if(action==='throw'||action==='kick'){
      if(kind==='duck')tone('triangle',1130,480,.17,.046,.04);
      else tone('sine',190,52,.13,.065);
    }else{
      tone('triangle',540,180,.049,.038);
      if(action==='tray')tone('triangle',162,90,.09,.04,.27);
    }
  };

  sound.configure=values=>{
    settings={...values};enabled=values.fx>0;
    for(const b of [button,document.getElementById('partySound')]){
      if(!b)continue;
      b.setAttribute('aria-pressed',String(enabled));b.textContent=enabled?'音效開':'音效關';
    }
    mix();
  };
  sound.scene=(place,s,indoors,rain,inbound)=>{
    if(place!==room){
      if(place==='train')sound('board');
      if(place==='station')sound('arrive');
      lastStride=0;
    }
    if(!speed&&s>0&&place==='train')sound('depart');
    if(speed>0&&!s&&place==='train')sound('arrive');
    room=place;speed=s;inside=indoors;wet=rain;arriving=inbound;
    mix();
  };
  sound.step=p=>{
    if(!p?.stride||performance.now()>p.walkUntil)return;
    if(p.stride-lastStride>2.95&&performance.now()-lastStep>185){
      lastStep=performance.now();lastStride=p.stride;sound('step');
    }
  };
  return sound;
}
