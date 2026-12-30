// Short, local sound effects. Unlock only on a real gesture in this tab.
export function cabinEffects(button){
  let context,enabled=true;
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)button.hidden=true;
  function unlock(){
    if(!enabled||!Context)return;
    try{
      context??=new Context();
      if(context.state==='suspended')context.resume().catch(()=>{});
    }catch{button.hidden=true;}
  }
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,unlock,{once:true});
  button.onclick=()=>{
    enabled=!enabled;
    button.setAttribute('aria-pressed',String(enabled));
    button.textContent=enabled?'音效開':'音效關';
    if(enabled)unlock();
    else context?.suspend().catch(()=>{});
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
    source.connect(gain).connect(context.destination);
    source.start(start);source.stop(start+duration);
    source.onended=()=>{source.disconnect();gain.disconnect();};
  }
  return (action,kind)=>{
    if(!enabled||!context||document.hidden||context.state!=='running')return;
    if(action==='brake'||action==='push'||action==='shove'){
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
      source.buffer=buf;source.connect(context.destination);source.start();
      source.onended=()=>source.disconnect();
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
}
