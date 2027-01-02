const key='rail-travel-controls-v1';
const audioDefaults={music:48,ambience:60,fx:70};
const defaults={sensitivity:1,invertX:false,invertY:false,...audioDefaults};
const $=id=>document.getElementById(id);
export function preferences({view,sound,stop}){
  const values={...defaults};
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    for(const k of Object.keys(defaults)){
      if(typeof saved?.[k]===typeof defaults[k])values[k]=saved[k];
    }
  }catch{}
  const prefs=document.createElement('dialog');
  prefs.id='preferences';
  prefs.setAttribute('aria-labelledby','prefsTitle');
  const slider=(id,k,label)=>`<label for="${id}">${label}<output id="${id}Text"></output></label>
    <input type="range" id="${id}" data-setting="${k}" ${k==='sensitivity'?'min="0.4" max="1.8" step="0.1"':'min="0" max="100" step="1"'}>`;
  prefs.innerHTML=`<div class="row"><h2 id="prefsTitle">視角與聲音</h2><button id="closePrefs" aria-label="關閉設定"><svg><use href="#close"/></svg></button></div>
    <div id="lookPrefs">
      <p>左手搖桿走路，右手往想看的方向滑。雙點畫面讓視線回到水平。</p>
      ${slider('lookSpeed','sensitivity','轉頭速度')}
      <div class="row"><button id="flipX" data-setting="invertX">左右反向</button><button id="flipY" data-setting="invertY">上下反向</button></div>
      <hr>
    </div>
    ${slider('musicLevel','music','背景音樂')}
    ${slider('ambienceLevel','ambience','月台與列車環境音')}
    ${slider('fxLevel','fx','操作音效')}
    <div class="row"><button id="silence">全部靜音</button><button id="defaults">恢復預設</button></div>`;
  document.body.append(prefs);
  let before;
  function apply(){
    for(const el of prefs.querySelectorAll('[data-setting]')){
      const k=el.dataset.setting;
      if(el.type==='range'){
        el.value=values[k];
        values[k]=el.valueAsNumber;
        $(el.id+'Text').textContent=k==='sensitivity'?values[k].toFixed(1)+'×':values[k]+'%';
      }else el.setAttribute('aria-pressed',String(values[k]));
    }
    $('silence').textContent=values.music+values.ambience+values.fx?'全部靜音':'恢復聲音';
    if(!prefs.open||!$('lookPrefs').hidden)view()?.configureLook(values);
    sound.configure(values);
    try{localStorage.setItem(key,JSON.stringify(values));}catch{}
  }
  for(const el of prefs.querySelectorAll('[data-setting]')){
    const k=el.dataset.setting;
    if(el.type==='range'){
      el.oninput=()=>{values[k]=el.valueAsNumber;apply();};
      if(k==='fx')el.onchange=()=>sound('stamp');
    }else el.onclick=()=>{values[k]=!values[k];apply();};
  }
  $('silence').onclick=()=>{
    const {music,ambience,fx}=values;
    if(music+ambience+fx){
      before={music,ambience,fx};
      Object.assign(values,{music:0,ambience:0,fx:0});
    }else Object.assign(values,before||audioDefaults);
    apply();
  };
  $('defaults').onclick=()=>{Object.assign(values,$('lookPrefs').hidden?audioDefaults:defaults);apply();};
  $('closePrefs').onclick=()=>prefs.close();
  prefs.onclick=e=>{
    const r=prefs.getBoundingClientRect();
    if(e.target===prefs&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))prefs.close();
  };
  sound.onFx=level=>{values.fx=level;apply();};
  apply();
  function show(audioOnly){
    if(!audioOnly){stop();view()?.cancelLook();}
    $('lookPrefs').hidden=audioOnly;
    $('prefsTitle').textContent=audioOnly?'音量設定':'視角與聲音';
    prefs.showModal();
  }
  return {apply,open:()=>show(false),openAudio:()=>show(true),get active(){return prefs.open;}};
}
