/* extras.js — 成就、最佳紀錄、車內廣播、開門音、旅客評語與分享 */
'use strict';

/* ---------- storage ---------- */
function load(key,def){ try{ const v=localStorage.getItem(key); if(v==null) return def;
    const d=JSON.parse(v);
    if(key.startsWith('cabBest')&&(!Number.isSafeInteger(d?.score)||!['S','A','B','C','D'].includes(d.grade)))return def;
    if(typeof def==='number' && (!Number.isFinite(d)||Math.abs(d)>Number.MAX_SAFE_INTEGER))return def;
    if(def && typeof def==='object' && (!d||typeof d!=='object'||Array.isArray(d)!==Array.isArray(def)))return def;
    return d; }catch(e){ return def; } }
// Watching another run may change the viewer's settings, never their record.
function observingRun(){ return !!(S?.express||S?.liveLink||S?.replay); }
function save(key,v){
  if(/^cab(?:Ach|Flags|Stamps|Best|XP|Runs|TrainSeen|Streak|EnvDone|EnvSeen|Tours|Duties|Practice)/.test(key)&&observingRun()){
    if(key!=='cabAch'||!S.express||S.phase!=='end')return;
  }
  try{ localStorage.setItem(key,JSON.stringify(v)); }catch(e){}
}

/* ---------- achievements ---------- */
const ACHS=[
  {id:'zeroPass',zero:true,icon:'🎫',name:L('百倍通行證','Century Pass','百倍乗車券'),desc:L('零號列車以 50 倍模式完賽，解鎖 100 倍。','Finish Train Zero at ×50 to unlock ×100.','零号列車の50倍モードを完走し、100倍を解放。')},
  {id:'zeroSonic',zero:true,icon:'⚡',name:L('突破音障','Sonic Boom','音速突破'),desc:L('駕駛零號列車突破音速並完賽。','Break the sound barrier and finish Train Zero.','零号列車で音速を超えて完走。')},
  {id:'zeroCentury',zero:true,icon:'💯',name:L('時空旅人','Time Traveller','時空の旅人'),desc:L('達到 100 倍極速並完賽，解鎖 500 倍與 1,000 倍。','Max out ×100 and finish to unlock ×500 and ×1,000.','100倍で最高速を出して完走し、500倍と1,000倍を解放。')},
  {id:'zeroKilo',zero:true,icon:'🌠',name:L('千倍快車','Thousand Express','千倍特急'),desc:L('以 1,000 倍達到極速並完賽，解鎖萬倍終幕。','Reach the ×1,000 cap and finish to unlock ×10,000.','1,000倍で最高速に達して完走し、10,000倍を解放。')},
  {id:'zeroFinale',zero:true,icon:'🎞️',name:L('散場之前','Before the credits','終幕の前に'),desc:L('駕駛零號列車達到 10,000 倍，迎接終幕。','Reach ×10,000 and roll the closing credits.','零号列車で10,000倍に達し、エンドロールへ。')},
  {id:'zeroOverride',zero:true,hidden:true,icon:'🛡️',name:L('最後一道防線','Last Line of Defence','最後の砦'),desc:L('零號列車遭遇駭客入侵，手動接管並完賽。','Recover control during a Train Zero intrusion and finish the run.','零号列車で信号の乗っ取りを阻止し、手動で復帰して完走。')},
  {id:'grad',    icon:'🎓', name:L('新手畢業','Graduate','卒業'),   desc:L('完成新手教學','Finish the tutorial','チュートリアルを完了')},
  {id:'first',   icon:'🚃', name:L('首航','Maiden run','初乗務'),       desc:L('第一次把花東線開到壽豐','Drive the Hualien line all the way to Shoufeng','花東線で寿豊まで走り切る')},
  {id:'pingxi',  icon:'🏮', name:L('點亮天燈','Light the lantern','天灯をともす'), desc:L('把平溪線開到菁桐','Drive the Pingxi Line to Jingtong','平渓線で菁桐まで走り切る')},
  {id:'zhushan', icon:'⛰️', name:L('登上祝山','Summit','祝山到達'),   desc:L('把阿里山小火車開到海拔 2,451 m 的祝山','Take the Alishan train up to Zhushan at 2,451 m','阿里山の列車で標高 2,451 m の祝山へ')},
  {id:'enoshima', icon:'🌊', name:L('抵達江之島','Made it to Enoshima','江ノ島到着'), desc:L('把江之電開到江之島','Drive the Enoden all the way to Enoshima','江ノ電で江ノ島まで走り切る')},
  {id:'tamsui', icon:'🚇', name:L('抵達淡水','Made it to Tamsui','淡水到着'), desc:L('把捷運開到淡水','Drive the metro all the way to Tamsui','MRTで淡水まで走り切る')},
  {id:'airport', icon:'✈️', name:L('飛向機場','Off to the airport','空港へ'), desc:L('把機場捷運開到機場第一航廈','Drive the Airport MRT to Terminal 1','空港MRTで第一ターミナルまで')},
  {id:'keiyo', icon:'🎡', name:L('灣岸通勤','Bayside commuter','ベイエリア通勤'), desc:L('把京葉線開到市川鹽濱','Drive the Keiyō Line to Ichikawashiohama','京葉線で市川塩浜まで走り切る')},
  {id:'keikyu', icon:'🔴', name:L('紅色電車','The red train','赤い電車'), desc:L('把京急線開到立會川','Drive the Keikyū line to Tachiaigawa','京急線で立会川まで走り切る')},
  ...['haneda','yamanote','chuo','shinkansen','thsr'].map(id=>({id, icon:'🚆', name:ROUTES[id].name,
    desc:L('完成全程，抵達','Complete a run to ','完走して到着・')+stName(ROUTES[id].stations.at(-1))})),
  {id:'sunrise', icon:'🌄', name:L('祝山看日出','Sunrise at Zhushan','祝山のご来光'), desc:L('開日出列車準點抵達祝山','Reach Zhushan on time with the sunrise train','ご来光列車で祝山に定時到着')},
  {id:'perfect', icon:'🎯', name:L('一公分都不差','Spot on','ピタ止め'), desc:L('任一站停車誤差 0.5 m 以內','Stop within 0.5 m at any station','どこかの駅で誤差 0.5 m 以内')},
  {id:'sniper',  icon:'📏', name:L('人體尺規','Human ruler','人間定規'),   desc:L('每一站停車誤差都在 1 m 以內','Stop within 1 m at every station','全駅で誤差 1 m 以内')},
  {id:'ontime',  icon:'⏱️', name:L('分秒不差','Like clockwork','定時運転'), desc:L('每一站都準點到達','Arrive on time at every station','全駅に定時到着')},
  {id:'clean',   icon:'🧼', name:L('零扣分','Clean sheet','減点ゼロ'),     desc:L('一整班沒有任何扣分','A whole run with no penalties','一度も減点なしで完走')},
  {id:'horn',    icon:'📯', name:L('喇叭手','Horn master','警笛マスター'),     desc:L('一班車經過的每個平交道都有鳴笛','Sound the horn before every level crossing on a run','すべての踏切の手前で警笛')},
  {id:'gradeS',  icon:'🏆', name:L('S 級司機員','S-rank driver','Sランク運転士'), desc:L('拿到 S 評價','Get an S grade','S評価を獲得')},
  {id:'proS',    icon:'💎', name:L('專業司機員','Pro driver','プロ運転士'), desc:L('專業模式拿到 S 評價','Get an S grade in Pro mode','上級モードで S 評価')},
  {id:'stamps', prog:()=>[allStations().filter(({st})=>STAMPS[st.name]).length,allStations().length],  icon:'📮', name:L('集章達人','Stamp collector','スタンプラリー達人'), desc:L('集滿全部車站紀念章','Collect every station stamp','全駅のスタンプを集める')},
  {id:'redrun',  icon:'🚨', name:L('紅燈戰士','Red-light runner','信号無視'),   desc:L('……闖過紅燈（不太光彩）','…passed a red signal (not proud of it)','……赤信号を冒進（自慢にならない）')},
  {id:'skip',    icon:'💨', name:L('過站不停','Express service','通過列車'),   desc:L('錯過一個車站（旅客很錯愕）','Miss a station (passengers were not amused)','駅を通過してしまう（乗客びっくり）')},
  {id:'night',   icon:'🌙', name:L('夜班司機','Night shift','夜勤'),     desc:L('在夜間開完一班','Finish a run at night','夜の運転を完走')},
  {id:'rain',    icon:'☔', name:L('風雨無阻','Rain or shine','雨にも負けず'), desc:L('雨天拿到 B 以上評價','Get a B or better in the rain','雨の日に B 以上')},
  {id:'overtake', icon:'🚄', name:L('待避完成','Stand aside','待避完了'), desc:L('京急鮫洲站準點，讓快特先走','Be on time at Samezu and let the express overtake','京急・鮫洲に定時到着し快特を待避')},
  {id:'allroutes', icon:'🗾', name:L('全線制霸','Every line','全線制覇'), desc:L('每條路線都開完一次','Finish every line','全路線を完走'), prog:()=>[ROUTE_KEYS.filter(k=>FLAGS['done_'+k]).length,ROUTE_KEYS.length]},
  {id:'proall',  icon:'🎖️', name:L('專業全線制霸','Pro on every line','上級で全線制覇'), desc:L('每條路線都用專業模式開完','Finish every line in Pro mode','全路線を上級モードで完走'), prog:()=>[ROUTE_KEYS.filter(k=>FLAGS['pro_'+k]).length,ROUTE_KEYS.length]},
  {id:'runs10',  icon:'🔟', name:L('十班老手','Ten runs','10回乗務'),   desc:L('累計開完 10 班','Finish 10 runs','累計 10 回運転'), prog:()=>[Math.min(10,load('cabRuns',0)),10]},
  {id:'runs30',  icon:'🛤️', name:L('鐵道人生','Life on the rails','鉄道人生'), desc:L('累計開完 30 班','Finish 30 runs','累計 30 回運転'), prog:()=>[Math.min(30,load('cabRuns',0)),30]},
  {id:'rank3', prog:()=>[Math.min(RANKS[2].xp,load('cabXP',0)),RANKS[2].xp],   icon:'🧢', name:L('資深司機員','Senior driver','ベテラン運転士'), desc:L('司機員等級達到「資深司機員」','Reach the Senior driver rank','ランク「ベテラン運転士」に到達')},
  {id:'rank5', prog:()=>[Math.min(RANKS[4].xp,load('cabXP',0)),RANKS[4].xp],   icon:'👑', name:L('傳奇司機員','Legendary driver','伝説の運転士'), desc:L('司機員等級達到最高級','Reach the top driver rank','最高ランクに到達')},
  {id:'garage',  icon:'🏬', name:L('車庫收藏家','Full depot','車両コンプリート'), desc:L('解鎖全部車種','Unlock every train','すべての車両を解除'), prog:()=>{ const all=Object.values(lineFleets).flat(); return [all.filter(trainUnlocked).length,all.length]; }},
];
const ROUTE_KEYS=Object.keys(ROUTES);
// Branch journeys borrow physics and rolling stock, but keep their own records.
const recordRoute=ROUTE.journey?'trip-'+ROUTE.journey.id:ROUTE.key;
const recordTitle=ROUTE.journey?ROUTE.name+' · '+stName(STATIONS[0])+' → '+stName(STATIONS.at(-1)):ROUTE.name;
/* ---------- 司機員等級：每班的得分累積成經驗值 ---------- */
const RANKS=[
  {xp:0,     icon:'🔰', name:L('見習司機員','Trainee','見習い運転士')},
  {xp:1500,  icon:'🚃', name:L('司機員','Driver','運転士')},
  {xp:5000,  icon:'🧢', name:L('資深司機員','Senior driver','ベテラン運転士')},
  {xp:12000, icon:'🎖️', name:L('主任司機員','Chief driver','主任運転士')},
  {xp:25000, icon:'👑', name:L('傳奇司機員','Legendary driver','伝説の運転士')},
];
const rankOf=xp=>{ let i=0; RANKS.forEach((r,k)=>{ if(xp>=r.xp) i=k; }); return i; };
function rankHTML(xp,gain){
  const i=rankOf(xp), r=RANKS[i], nx=RANKS[i+1];
  const pct=nx?Math.round((xp-r.xp)/(nx.xp-r.xp)*100):100;
  return `<div class="rank"><span class="ri">${liIcon('collect')}</span><div class="rb"><div class="rt"><b>${r.name}</b><small>Lv.${i+1}${gain?` · <em>+${gain} XP</em>`:''}</small><small class="rn">${nx?L(`還差 ${nx.xp-xp} XP 升到「${nx.name}」`,`${nx.xp-xp} XP to “${nx.name}”`,`「${nx.name}」まで ${nx.xp-xp} XP`):L('最高等級','Top rank','最高ランク')}</small></div><div class="rbar"><i style="width:${pct}%"></i></div></div></div>`;
}
let ACH=load('cabAch',{});
let lastNew=[];
function unlockAch(id){
  const a=ACHS.find(x=>x.id===id);
  if(a?.zero){
    if(!S.express||S.phase!=='end'||(S.endless?!(S.laps>=1):S.pos!==END))return false;
  }else if(S.practice||observingRun())return false;
  if(ACH[id]) return false;
  ACH[id]=Date.now(); save('cabAch',ACH); lastNew.push(id);
  if(a && S.phase==='run') toast(L('解鎖成就 · ','Achievement · ','実績解除 · ')+a.name,'good');
  return true;
}
function achGridHTML(highlight){return badgeAlbum.grid(highlight);}

/* ---------- sound & announcements ---------- */
let voiceOn=load('cabVoice',true);
function setVoice(on){ voiceOn=on; save('cabVoice',on); if(!on) try{ speechSynthesis.cancel(); }catch(e){} }
/* ---------- 車內廣播：語音照路線的當地語言（臺鐵、林鐵說國語，江之電說日語）再加英語；字幕照介面語言 ---------- */
const NATIVE = (ROUTE.japan||ROUTE.jpSign) ? 'ja' : 'zh';
const annEl=document.createElement('div'); annEl.className='ann'; annEl.hidden=true; annEl.setAttribute('aria-live','polite');
document.querySelector('.stage').appendChild(annEl);
let annTimer=0;
let subsOn=load('cabSubs',true);
function setSubs(on){ subsOn=on; save('cabSubs',on); if(!on){annEl.hidden=true;window.jpPA?.subtitlesOff();} }
/* 字幕：第一行是實際播出的語言（日本路線日語、台灣路線國語），第二行是翻譯（介面語言；介面同語言時給英文） */
/* 字幕只用一條細長的跑馬燈：介面語言、只取第一句，不擋畫面 */
const firstSentence=t=>{ const m=String(t).match(/^.*?[。．！？!?]|^.*?\.(\s|$)/); return (m?m[0]:t).trim(); };
function caption(icon,text){
  if(!subsOn) return;
  const t=firstSentence(text);
  annEl.innerHTML=`<span class="ai">${icon}</span><span class="at">${t}</span>`; annEl.hidden=false;
  clearTimeout(annTimer); annTimer=setTimeout(()=>annEl.hidden=true, 2600+t.length*(LANG==='en'?45:110));
}
/* m = {zh, en, ja}；radio=true 表示行車調度無線電，只出字幕不播語音 */
/* cap=false：只播語音、不上字幕（歡迎詞、禮儀這類比較長的廣播） */
function annSay(m, radio, cap){
  if(!window.jpPA?.capture(m) && cap!==false) caption(radio?'📻':'📢', (m[LANG]||m.zh||m.en||m.ja||'').replace(/^【[^】]*】/,''));
  if(radio || !voiceOn || !('speechSynthesis' in window)) return;
  // Keep the route's own PA first, then a translation when appropriate.
  try{
    speechSynthesis.cancel();
    speak(m.spoken||m[NATIVE],NATIVE==='ja'?'ja-JP':'zh-TW');
    const second=LANG!==NATIVE?LANG:NATIVE==='zh'?'en':null;
    if(second&&m[second]&&m[second]!==m[NATIVE])speak(m[second],second==='en'?'en-US':second==='ja'?'ja-JP':'zh-TW');
  }catch(e){}
}
/* 語音：挑對的聲音（中文優先台灣國語），手機第一次要在點擊時先「暖機」才會出聲 */
let VOICES=[];
const voiceChoice=load('cabVoices',{}),voiceAvailable=!!(window.speechSynthesis&&window.SpeechSynthesisUtterance);
const voiceKey=v=>JSON.stringify([v.lang,v.name,v.voiceURI]);
const voiceBase=lang=>lang.toLowerCase().split(/[-_]/)[0];
function loadVoices(){
  try{ VOICES=speechSynthesis.getVoices()||[]; }catch{ VOICES=[]; }
  // Chrome and some Android devices populate the list after the dialog opens.
  document.getElementById('cabVoices')?.refresh?.();
}
if(voiceAvailable){
  loadVoices();
  if(speechSynthesis.addEventListener)speechSynthesis.addEventListener('voiceschanged',loadVoices);
  else speechSynthesis.onvoiceschanged=loadVoices;
}
/* 避開 macOS 的趣味聲音（Eddy、Flo、Grandma…），優先用標準的女聲／男聲 */
const NOVELTY=/^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox)/i;
const PREF={'ja-jp':/Kyoko|O-?ren|Otoya|Hattori|Google 日本語/i, 'zh-tw':/美佳|Mei-?Jia|Meijia|Google 國語/i, 'en-us':/Samantha|Alex|Google US English/i};
function pickVoice(lang,automatic=false){
  const L2=lang.toLowerCase(), base=L2.split('-')[0];
  const choice=voiceChoice[base];
  if(!automatic&&choice){
    const selected=VOICES.find(v=>voiceBase(v.lang)===base&&voiceKey(v)===choice);
    if(selected)return selected;
  }
  const ok=VOICES.filter(v=>!NOVELTY.test(v.name));
  const same=ok.filter(v=>v.lang.toLowerCase().replace('_','-')===L2);
  const fam= base==='zh' ? ok.filter(v=>/zh[-_](tw|hk|hant)/i.test(v.lang)) : ok.filter(v=>v.lang.toLowerCase().startsWith(base));
  const pool=same.length?same:fam;
  return pool.find(v=>PREF[L2]&&PREF[L2].test(v.name)) || pool.find(v=>v.localService) || pool[0] || null;
}
function speak(txt,lang,preview){
  if(!txt||!voiceAvailable||voiceChoice[voiceBase(lang)]==='off')return;
  const u=new SpeechSynthesisUtterance(txt),v=pickVoice(lang);
  u.lang=v?.lang.replace('_','-')||lang;
  if(v)u.voice=v;
  u.rate=lang.startsWith('ja')?1.0:0.95;
  if(preview){u.onend=preview;u.onerror=preview;}
  speechSynthesis.speak(u);
}
function bindVoiceChoices(area){
  const panel=area.querySelector('#cabVoices'),toggle=area.querySelector('#voiceTog');
  const notice=panel.querySelector('small');
  const help=L('廣播先用當地語言，指差喚呼也會使用所選聲音。','Announcements start in the local language. Driver calls use the same voices.','放送は現地の言語から始まります。指差喚呼にも選んだ声を使います。');
  const noVoice=L('裝置未提供可選的語音，廣播將嘗試使用系統預設。','No voices listed. Announcements will try the system default.','選べる音声がないため、システム標準の音声で放送を試みます。');
  const failed=L('無法試聽這個聲音，請換一個或檢查裝置的語音設定。','Preview unavailable. Try another voice or check your device settings.','試聴できません。別の音声を選ぶか端末の音声設定をご確認ください。');
  if(!voiceAvailable){
    toggle.checked=false;toggle.disabled=true;
    notice.textContent=L('這個瀏覽器不支援語音，可使用廣播字幕。','Speech is unavailable in this browser. Announcement subtitles are available.','このブラウザーでは音声を利用できません。放送字幕をご利用ください。');
    return;
  }
  let active=null;
  function reset(){
    if(!active)return;
    active.button.textContent=L('試聽','Preview','試聴');
    active=null;
  }
  function stop(){
    if(!active)return;
    reset();
    try{speechSynthesis.cancel();}catch{}
  }
  const dialog=area.closest('dialog');
  dialog.addEventListener('close',stop,{once:true});
  const languages=[
    ['zh-TW',L('中文','Chinese','中国語'),'列車即將開車，請留意車門。'],
    ['ja-JP',L('日文','Japanese','日本語'),'まもなく発車します。閉まるドアにご注意ください。'],
    ['en-US',L('英文','English','英語'),'The train is about to depart. Please stand clear of the doors.']
  ];
  const refreshers=languages.map(([lang,name,sample])=>{
    const base=voiceBase(lang),row=document.createElement('div');
    const label=document.createElement('label'),select=document.createElement('select');
    const button=document.createElement('button');
    label.textContent=name;label.htmlFor=select.id='cabVoice-'+base;
    button.type='button';button.textContent=L('試聽','Preview','試聴');
    button.setAttribute('aria-label',L('試聽或停止','Play or stop','試聴・停止')+' · '+name);
    row.append(label,select,button);panel.append(row);
    select.onchange=()=>{
      stop();
      voiceChoice[base]=select.value;save('cabVoices',voiceChoice);
      notice.textContent=VOICES.length?help:noVoice;
      button.disabled=select.options.length===2||select.value==='off';
    };
    button.onclick=()=>{
      const playing=active?.button===button;
      stop();if(playing)return;
      const token=active={button};
      button.textContent=L('停止','Stop','停止');
      notice.textContent=help;
      const done=e=>{
        if(active!==token)return;
        reset();
        if(e.type==='error'&&!['interrupted','canceled'].includes(e.error))notice.textContent=failed;
      };
      try{speechSynthesis.cancel();speak(sample,lang,done);}catch{done({type:'error'});}
    };
    return ()=>{
      const voices=VOICES.filter(v=>voiceBase(v.lang)===base),auto=pickVoice(lang,true);
      const system=voices.length?L('自動','Auto','自動')+(auto?' · '+auto.name:''):L('系統預設','System default','端末標準');
      select.replaceChildren(new Option(system,''),new Option(L('關閉','Off','オフ'),'off'));
      for(const v of voices){
        const online=v.localService===false?L(' · 線上',' · Online',' · オンライン'):'';
        select.add(new Option(v.name+' · '+v.lang+online,voiceKey(v)));
      }
      select.value=voiceChoice[base]||'';
      // Keep a missing device preference for when it becomes available again.
      if(select.selectedIndex<0)select.value='';
      button.disabled=!voices.length||select.value==='off';
    };
  });
  panel.refresh=()=>{
    panel.hidden=!voiceOn;
    notice.textContent=VOICES.length?help:noVoice;
    refreshers.forEach(refresh=>refresh());
  };
  toggle.addEventListener('change',()=>{stop();panel.refresh();});
  loadVoices();
}
function unlockSpeech(){ if(!voiceOn || !('speechSynthesis' in window)) return; try{ const u=new SpeechSynthesisUtterance(' '); u.volume=0; speechSynthesis.speak(u); }catch(e){} }
// A metro run stores display names in the UI language. Speak the names on
// the bilingual platform signs even when the selected UI is English.
const nm = st => {
  const place=ROUTE.metro&&typeof metroPlaces!=='undefined'&&metroPlaces[st.slug];
  if(place)return {zh:place[0],en:place[1],ja:LANG==='ja'?st.ja||place[0]:place[0]};
  return {zh:st.name,en:st.en||st.code||st.name,ja:st.ja||st.name};
};
const ANN = {
  welcome(){
    if(window.jpPA)return window.jpPA.message('welcome');
    const n=nm(STATIONS[1]), t=ROUTE.dest?{zh:ROUTE.dest.name,ja:ROUTE.dest.ja,en:ROUTE.dest.en}:nm(STATIONS[STATIONS.length-1]);
    const service=TRA_SERVICE[TRAIN.key];
    if(service){
      const [zh,en,ja]=service,dest=ROUTE.journey?nm(STATIONS.at(-1)):t;
      return {zh:`歡迎搭乘臺鐵${zh}，本列車開往${dest.zh}，下一站，${n.zh}。`,
        en:`Welcome aboard the ${en} to ${dest.en}. Next stop, ${n.en}.`,
        ja:`${ja}、${dest.ja}行きです。次は${n.ja}です。`};
    }
    if(ROUTE.journey){
      const [zh,en,ja]=ROUTE.journey.name, end=nm(STATIONS.at(-1));
      return {zh:`歡迎搭乘${zh}，本班列車開往${end.zh}，下一站，${n.zh}。`, en:`Welcome aboard the ${en} to ${end.en}. Next stop, ${n.en}.`, ja:`${ja}、${end.ja}行きです。次は${n.ja}です。`};
    }
    if(ROUTE.metro){
      if(ROUTE.metro==='c')return {
        zh:`歡迎搭乘高雄輕軌${ROUTE.forward?'順行':'逆行'}列車，下一站，${n.zh}。`,
        en:`Welcome aboard Kaohsiung Light Rail. This tram runs ${ROUTE.forward?'clockwise':'counterclockwise'}. Next stop, ${n.en}.`,
        ja:`高雄ライトレール、${ROUTE.forward?'時計回り':'反時計回り'}です。次は${n.ja}です。`};
      const line=typeof metroLineNames!=='undefined'&&metroLineNames[ROUTE.metro];
      const zh=line?.[0]||(LANG==='zh'?ROUTE.name:'捷運');
      return {zh:`歡迎搭乘${zh}${ROUTE.planned?'模擬列車':''}，開往${t.zh}，下一站${n.zh}。`,en:`This train is bound for ${t.en}. The next stop is ${n.en}.`,ja:`${t.ja}行きです。次は${n.ja}です。`};
    }
    if(ROUTE.key==='yamanote')return {ja:'山手線内回り、上野・池袋方面行きです。次は神田です。',en:'Yamanote Line inner loop for Ueno and Ikebukuro. Next stop, Kanda.',zh:'山手線內環，往上野、池袋方向。下一站，神田。'};
    if(ROUTE.key==='chuo')return {ja:'中央線快速、高尾行きです。次は神田です。',en:'Chuo Line Rapid for Takao. Next stop, Kanda.',zh:'中央線快速，開往高尾。下一站，神田。'};
    if(ROUTE.key==='haneda'||ROUTE.key==='shinkansen') return {ja:`${ROUTE.key==='haneda'?'京急空港線':'東海道新幹線'}、${t.ja}行きです。次は${n.ja}です。`,en:`This train is bound for ${t.en}. Next stop, ${n.en}.`,zh:`本列車開往${t.zh}，下一站，${n.zh}。`};
    if(ROUTE.japan) return {ja:`本日も江ノ電をご利用いただきまして、ありがとうございます。この電車は${t.ja}行きです。次は${n.ja}です。`, en:`Thank you for riding the Enoden. This train is bound for ${t.en}. The next station is ${n.en}.`, zh:`感謝您今天搭乘江之電。本列車開往${t.zh}，下一站${n.zh}。`};
    if(ROUTE.key==='keikyu') return {ja:`本日も京急線をご利用いただきまして、ありがとうございます。この電車は普通、浦賀行きです。次は${n.ja}です。`, en:`This is a local train bound for Uraga. The next station is ${n.en}, station number ${STATIONS[1].no}.`, zh:`感謝搭乘京急線。本列車為普通車，開往浦賀，下一站${n.zh}。`};
    if(ROUTE.key==='keiyo') return {ja:`本日もJR東日本をご利用いただきまして、ありがとうございます。この電車は京葉線、各駅停車、蘇我行きです。次は${n.ja}です。`, en:`This is the Keiyō Line local train bound for Soga. The next station is ${n.en}.`, zh:`感謝搭乘 JR 東日本。本列車為京葉線各站停車，開往蘇我，下一站${n.zh}。`};
    if(THSR) return {zh:`歡迎搭乘台灣高鐵。本班列車開往左營，下一站，${n.zh}。`,en:`Welcome aboard Taiwan High Speed Rail to Zuoying. The next stop is ${n.en}.`,ja:`台湾高鉄、左営行きです。次は${n.ja}です。`};
    if(ROUTE.key==='airport') return {zh:`歡迎搭乘桃園機場捷運，本列車為普通車，開往${t.zh}，下一站${n.zh}。`, en:`Welcome aboard the Taoyuan Airport MRT. This commuter train is bound for ${t.en}. The next station is ${n.en}.`, ja:`桃園空港MRTをご利用いただきありがとうございます。この電車は普通車、${t.ja}行きです。次は${n.ja}です。`};
    if(ROUTE.key==='tamsui') return {zh:`歡迎搭乘台北捷運，本列車開往${t.zh}，下一站${n.zh}。`, en:`Welcome aboard the Taipei Metro. This train is bound for ${t.en}. The next station is ${n.en}.`, ja:`台北MRTをご利用いただきありがとうございます。この電車は${t.ja}行きです。次は${n.ja}です。`};
    if(ROUTE.key==='pingxi') return {zh:`歡迎搭乘臺鐵平溪線區間車，本列車開往${t.zh}，下一站，${n.zh}。沿途彎道多，請坐穩扶好。`, en:`Welcome aboard the Pingxi Line local train to ${t.en}. The next station is ${n.en}. There are many curves ahead, so please hold on.`, ja:`平渓線の区間車、${t.ja}行きです。次は${n.ja}です。カーブが続きますので、手すりにおつかまりください。`};
    if(ROUTE.key==='alishan') return {zh:`歡迎搭乘阿里山林業鐵路祝山線${ENV.key==='dawn'?'日出列車':''}。沿途坡陡彎多，請坐穩扶好；山上氣溫低，請注意保暖。下一站${n.zh}。`, en:`Welcome aboard the Alishan Forest Railway Zhushan Line. The line is steep and curvy, so please stay seated, and keep warm in the mountain air. The next station is ${n.en}.`, ja:`阿里山森林鉄道 祝山線にご乗車ありがとうございます。急勾配と急カーブが続きますので、お席にお掛けください。山の上は冷えますので暖かくしてお過ごしください。次は${n.ja}です。`};
    return {zh:`各位旅客您好，歡迎搭乘臺鐵區間車。本列車開往${t.zh}，下一站${n.zh}。車門關閉時請勿強行上下車。`, en:`Welcome aboard this Taiwan Railway local train to ${t.en}. The next station is ${n.en}.`, ja:`台湾鉄道の区間車をご利用いただきありがとうございます。この列車は${t.ja}行きです。次は${n.ja}です。`}; },
  next(st,last){
    if(window.jpPA)return window.jpPA.message('next',st);
    const n=nm(st); if(ROUTE.continues) last=false;
    if(ROUTE.key==='keikyu') return {ja:`次は${n.ja}、${n.ja}。`, en:`The next station is ${n.en}, station number ${st.no}.`, zh:`下一站，${n.zh}。`};
    if(ROUTE.key==='keiyo') return {ja:`次は${n.ja}、${n.ja}。`, en:`The next station is ${n.en}.`, zh:`下一站，${n.zh}。`};
    if(ROUTE.japan||ROUTE.jpSign) return {ja:`次は${last?'終点、':''}${n.ja}です。`, en:`The next station is ${n.en}${last?', the last stop':''}.`, zh:`下一站，${last?'終點':''}${n.zh}。`};
    return {zh:`下一站，${n.zh}${last?'，本列車終點站':''}。`, en:`The next station is ${n.en}${last?', the terminal station':''}.`, ja:`次は${last?'終点、':''}${n.ja}です。`}; },
  approach(st,last){
    if(window.jpPA)return window.jpPA.message('approach',st);
    const n=nm(st);
    if(ROUTE.tokyoJR||ROUTE.key==='shinkansen'||ROUTE.key==='haneda') return {ja:`まもなく、${last&&!ROUTE.continues?'終点、':''}${n.ja}です。`,en:`Approaching ${n.en}.`,zh:`即將抵達${n.zh}。`};
    if(ROUTE.key==='keikyu') return st.overtake
      ? {ja:`まもなく${n.ja}です。この電車は、快特の待ち合わせのため、しばらく停車いたします。`, en:`We will soon arrive at ${n.en}. This train will wait here for a limited express to pass.`, zh:`即將抵達${n.zh}。本列車在此等候快特通過，將停車一段時間。`}
      : {ja:`まもなく${n.ja}、${n.ja}です。`, en:`We will soon arrive at ${n.en}.`, zh:`即將抵達${n.zh}。`};
    if(ROUTE.key==='keiyo'){ const R=st.plat==='I'; return {ja:`まもなく、${n.ja}、${n.ja}。お出口は${R?'右':'左'}側です。`, en:`We will soon arrive at ${n.en}. The doors on the ${R?'right':'left'} side will open.`, zh:`即將抵達${n.zh}，${R?'右':'左'}側車門開啟。`}; }
    if(ROUTE.japan) return (last && !ROUTE.continues)
      ? {ja:`まもなく終点、${n.ja}です。湘南モノレールはお乗り換えです。お出口は左側です。お忘れ物のないようご注意ください。`, en:`We will soon arrive at ${n.en}, the last stop. Please change here for the Shonan Monorail. The doors on the left side will open. Please take all your belongings with you.`, zh:`即將抵達終點${n.zh}，轉乘湘南單軌電車的旅客請在本站下車。左側車門開啟，請別忘了隨身物品。`}
      : {ja:`まもなく、${n.ja}です。お出口は左側です。`, en:`We will soon arrive at ${n.en}. The doors on the left side will open.`, zh:`即將抵達${n.zh}，左側車門開啟。`};
    if(ROUTE.key==='tamsui') return last
      ? {zh:`終點站${n.zh}到了，請全部旅客下車，別忘了您的隨身物品。`, en:`This is the terminal station, ${n.en}. All passengers please leave the train, and remember your belongings.`, ja:`終点、${n.ja}です。お忘れ物のないようご注意ください。`}
      : {zh:`${n.zh}站到了，下車時請小心月台間隙。`, en:`Arriving at ${n.en}. Please mind the gap when you exit the train.`, ja:`まもなく${n.ja}です。お降りの際は足元にご注意ください。`};
    if(ROUTE.key==='alishan' && !ROUTE.journey && last) return {zh:`祝山站快到了，海拔 2,451 公尺，是全台最高的火車站。下車後步行就能到觀日平台，請小心腳步。`, en:`We are arriving at Zhushan, 2,451 m above sea level — the highest station in Taiwan. The sunrise viewing platform is a short walk away. Please watch your step.`, ja:`まもなく祝山です。標高 2,451 m、台湾で最も高い駅です。展望台へは歩いてすぐです。足元にお気をつけください。`};
    const station=ROUTE.metro&&n.zh.endsWith('站')?n.zh:n.zh+'站';
    return (last && !ROUTE.continues)
      ? {zh:`本列車即將抵達終點站${n.zh}，請帶好隨身行李，下車時請注意月台間隙，謝謝搭乘。`, en:`We are arriving at ${n.en}, the terminal station. Please take all your belongings and mind the gap. Thank you for travelling with us.`, ja:`まもなく終点${n.ja}です。お忘れ物のないよう、また足元にご注意ください。ご乗車ありがとうございました。`}
      : {zh:`${station}快到了，要下車的旅客請準備，下車時請注意月台間隙。`, en:`We are now arriving at ${n.en}. Please mind the gap when leaving the train.`, ja:`まもなく${n.ja}です。お降りの際は足元にご注意ください。`}; },
  late(min){ return {zh:`本列車目前延誤約 ${min} 分鐘，造成您的不便，敬請見諒。`, en:`This train is running about ${min} minute${min>1?'s':''} late. We apologise for the inconvenience.`, ja:`ただいまこの電車は約${min}分遅れております。ご迷惑をおかけしております。`}; },
  doors(){
    if(window.jpPA)return window.jpPA.message('doors');
    if(ROUTE.japan||ROUTE.jpSign) return {ja:'ドアが閉まります。ご注意ください。', en:'The doors are closing. Please stand clear.', zh:'車門即將關閉，請注意。'};
    if(ROUTE.mrt) return {zh:'車門即將關閉，請勿強行進出。', en:'The doors are closing. Please do not force your way in or out.', ja:'ドアが閉まります。無理な乗り降りはおやめください。'};
    return {zh:'車門即將關閉，請勿強行上下車。', en:'The doors are closing. Please do not force your way in or out.', ja:'ドアが閉まります。無理な乗り降りはおやめください。'}; },
  manners(){
    if(window.jpPA)return window.jpPA.message('manners');
    if(ROUTE.japan||ROUTE.jpSign) return {ja:'車内では、携帯電話はマナーモードに設定の上、通話はご遠慮ください。優先席付近では、混雑時には電源をお切りください。', en:'Please set your mobile phone to silent mode and refrain from talking on the phone. Near the priority seats, please turn your phone off when the train is crowded.', zh:'車內請將手機設為靜音，並請勿講電話；車廂擁擠時，博愛座附近請關機。'};
    if(ROUTE.mrt) return {zh:'捷運車廂內禁止飲食，請將博愛座讓給需要的旅客。', en:'Eating and drinking are not allowed on the Metro. Please offer the priority seats to those who need them.', ja:'MRT車内での飲食は禁止です。優先席は必要な方にお譲りください。'};
    if(ROUTE.key==='alishan') return {zh:'沿途彎道多，請勿將頭手伸出窗外，也請小心不要讓物品掉出車外。', en:'There are many curves ahead. Please keep your head and hands inside the windows and take care not to drop anything outside.', ja:'カーブが続きます。窓から顔や手を出さないでください。物を落とさないようご注意ください。'};
    return {zh:'為了您的安全，行車中請勿倚靠車門，並請照顧好身邊的小朋友。', en:'For your safety, please do not lean against the doors while the train is moving, and keep an eye on young children.', ja:'安全のため、走行中はドアに寄りかからないでください。お子様から目を離さないようお願いします。'}; },
  transfer(st){
    if(window.jpPA)return window.jpPA.message('transfer',st);
    if(ROUTE.metro==='c'){
      // https://www.krtc.com.tw/Service/faq_more?id=dadec737e1d14ac6931194ab8a2d755d
      const link=['C3','C24'].includes(st.code)?['捷運紅線','the MRT Red Line','MRT紅線']:
        ['C14','C32'].includes(st.code)?['捷運橘線','the MRT Orange Line','MRT橘線']:
        ['C18','C20','C30'].includes(st.code)?['台鐵','Taiwan Railway','台鉄']:null;
      return link&&{zh:`轉乘${link[0]}的旅客請在本站下車。`,en:`Change here for ${link[1]}.`,ja:`${link[2]}はお乗り換えです。`};
    }
    if(ROUTE.metro&&st.transfer&&!ROUTE.planned&&typeof metroLineNames!=='undefined'){
      const names=st.transfer.split('、');
      const lines=Object.entries(METRO.lines).filter(([,line])=>names.includes(line.name)).map(([key])=>metroLineNames[key]);
      if(lines.length&&lines.every(Boolean)){
        const zh=lines.map(line=>line[0]).join('、');
        const en=lines.map(line=>line[1]).join(' and ');
        return {zh:`轉乘${zh}的旅客請在本站下車。`,en:`Change here for ${en}.`,ja:`${st.transfer}はお乗り換えです。`};
      }
    }
    if(st.transfer&&!ROUTE.planned) return {zh:`轉乘${st.transfer}的旅客請在本站下車。`,en:`Change here for ${st.transfer}.`,ja:`${st.transfer}はお乗り換えです。`};
    const T={ '機場第一航廈':{zh:'前往第一航廈的旅客請在本站下車，搭乘飛機的旅客請預留報到時間。',en:'Passengers for Terminal 1, please get off here. If you are flying today, please allow time to check in.',ja:'第一ターミナルをご利用のお客様はお降りください。ご搭乗のお客様はお早めに手続きを。'},
              '江之島':{ja:'湘南モノレールはお乗り換えです。',en:'Please change here for the Shonan Monorail.',zh:'轉乘湘南單軌電車的旅客請在本站下車。'},
              '舞濱':{ja:'ディズニーリゾートラインはお乗り換えです。',en:'Please change here for the Disney Resort Line.',zh:'轉乘迪士尼度假區線的旅客請在本站下車。'},
              '新木場':{ja:'東京メトロ有楽町線、りんかい線はお乗り換えです。',en:'Please change here for the Tokyo Metro Yūrakuchō Line and the Rinkai Line.',zh:'轉乘有樂町線、臨海線的旅客請在本站下車。'} };
    return T[st.name]||null; },
  handover(st){
    if(window.jpPA)return window.jpPA.message('handover',st);
    const n=nm(st); return {zh:`【行車無線電】下一站${n.zh}換手，交班前請確認列車狀態。`, en:`[Radio] Crew change at ${n.en}. Check the train before handing over.`, ja:`【無線】次の${n.ja}で乗務員交代です。引き継ぎ前に車両状態を確認してください。`}; },
  altitude(m){ return {zh:`列車目前在海拔約 ${m.toLocaleString()} 公尺的地方。`, en:`We are now at about ${m.toLocaleString()} m above sea level.`, ja:`ただいま標高およそ ${m.toLocaleString()} m を走行中です。`}; },
};
/* 每個畫格呼叫：歡迎廣播、即將到站、延誤致歉、海拔、無線電 */
function extrasTick(dt){
  if(S.express)return;
  if(S.phase!=='run' || S.paused || S.coachHold) return;
  const A=S.ann||(S.ann={t:0, welcomed:false, appr:{}, alt:{}, lateSaid:-999, sig:0, street:false});
  A.t+=dt;
  // Original short departure cues. Avoid competing with the door warning.
  if(!S.practice && A.departAt===undefined){
    A.departAt=0;
    if(!S.doors&&S.next===1&&S.pos<20)platformChime(true);
  }
  if(S.doors&&S.next<STATIONS.length-1&&S.dwell<5.7&&A.departAt!==S.next){
    A.departAt=S.next;
    if(S.dwell>3.5)platformChime(true);
  }
  if(!S.practice && !A.welcomed && A.t>4 && S.next===1 && !S.doors&&!A.appr[1]){
    A.welcomed=true; annSay(ANN.welcome(),false,false);
    // Japanese destination and first stop are separate, short announcements.
    if(window.jpPA)A.firstStopAt=A.t+7;
  }
  if(A.firstStopAt&&A.t>=A.firstStopAt){
    A.firstStopAt=0;
    if(S.next===1&&!S.doors&&!A.appr[1])annSay(ANN.next(STATIONS[1],STATIONS.length===2));
  }
  const st=STATIONS[S.next];
  if(A.lateMinutes&&S.t-A.lateSaid>7){
    if(!S.doors&&!A.appr[S.next])annSay(ANN.late(A.lateMinutes));
    A.lateMinutes=0;
  }
  if(st && !S.doors && !A.appr[S.next]){ const d=st.pos-S.pos; if(S.v>1 && d>0 && d<Math.max(150,S.v*22)){ A.appr[S.next]=true; annSay(ANN.approach(st, S.next===STATIONS.length-1)); } }
  if(ROUTE.key==='alishan'&&!ROUTE.journey) [2300,2400].forEach(m=>{ if(!A.alt[m] && altitude(S.pos)>=m){ A.alt[m]=true; annSay(ANN.altitude(m)); } });
  if(S.sig.aspect==='R' && S.sig.pos-S.pos<1200 && A.sig!==S.sig.number){
    const n=A.sig=S.sig.number;
    annSay({zh:'【行車調度】前車尚未出清，請在第 '+n+' 號閉塞號誌前停車等候。',en:'[Dispatcher] Block occupied. Stop before signal '+n+' and wait.',ja:'【指令】先行列車が在線中です。第'+n+'号閉塞信号機の手前で停止してください。'});
  }
  // 關門前 3 秒：關門廣播
  if(S.doors && S.dwell<3.4 && A.doorAt!==S.next && S.next<STATIONS.length-1){ A.doorAt=S.next; annSay(ANN.doors()); }
  // 發車後一陣子：車內禮儀／安全廣播（每班兩次）
  if(!S.doors && S.v>4 && !A.appr[S.next] && st && st.pos-S.pos>Math.max(300,S.v*35)){ A.runT=(A.runT||0)+dt; if(A.runT>22 && (A.manners||0)<2 && A.lastMan!==S.next){ A.lastMan=S.next; A.manners=(A.manners||0)+1; A.runT=0; annSay(ANN.manners(),false,false); } } else A.runT=0;
  // 轉乘資訊（接近時）
  if(st && !S.doors && A.appr[S.next] && !A.xfer?.[S.next]){ const t=ANN.transfer(st); A.xfer=A.xfer||{}; if(t){ const d=st.pos-S.pos; if(d<Math.max(60,S.v*8)){ A.xfer[S.next]=true; annSay(t); } } }
  // 換手前的無線電（列車還要繼續開的路線）
  if(ROUTE.continues && S.next===STATIONS.length-1 && !A.hand && !S.doors && STATIONS[S.next].pos-S.pos<600){ A.hand=true; annSay(ANN.handover(STATIONS[S.next]),true); }
  if(ROUTE.street && !A.street && S.pos>ROUTE.street.s-250){ A.street=true; annSay({zh:'【司機提醒】前方進入路面併用軌道，和汽車共用道路，限速 25 km/h，注意行人。',en:'[Driver note] Street running ahead: sharing the road with cars at 25 km/h. Watch for pedestrians.',ja:'【運転メモ】この先は併用軌道。車と道路を共有し 25 km/h、歩行者に注意。'},true); }
}
/* ---------- game hooks (game.js 會呼叫) ---------- */
function extrasStart(){
  window.jpPA?.start();
  clearTimeout(factTimer);
  factEl.hidden=true;
  lastNew=[];

}
function extrasStop(st,err){
  platformChime(false);
  if(!S.tour && Math.abs(err)<=0.5) unlockAch('perfect');
  if(!observingRun() && !S.tour && typeof eggStop==='function') eggStop(err);
  if(!S.tour && Math.abs(err)<=3) giveStamp(st);
  // A short station ID fits even the shortest stop, before the door warning.
  const n=nm(st);
  annSay(window.jpPA?.message('stop',st)||{zh:`${n.zh}。`,en:`This is ${n.en}.`,ja:`${n.ja}です。`},false,false);
  if(!S.passenger||st.spot) showFact(st);
}
function extrasDepart(){
  factEl.hidden=true;
  const st=STATIONS[S.next]; if(!st) return;
  const last=S.next===STATIONS.length-1, A=S.ann||{};
  annSay(ANN.next(st,last));
  const prev=STATIONS[S.next-1], late=S.t-(prev?prev.dep:0);
  if(late>60 && S.t-(A.lateSaid||-999)>150){ A.lateSaid=S.t; A.lateMinutes=Math.max(1,Math.round(late/60)); }
}
function extrasEnd(grade){
  if(observingRun())return {observer:true};
  const log=S.log, P=S.pens;
  const stopsAll=S.log.filter(r=>!r.miss);
  giveStamp(STATIONS[0]);
  if(ROUTE.key==='keikyu'){ unlockAch('keikyu'); if(grade==='S'||grade==='A') setFlag('gradeA_keikyu'); }
  if(ROUTE.key==='airport'){ unlockAch('airport'); if(grade==='S'||grade==='A') setFlag('gradeA_airport'); }
  if(ROUTE.key==='keiyo'){ unlockAch('keiyo'); if(grade==='S'||grade==='A') setFlag('gradeA_keiyo'); }
  if(ROUTE.key==='tamsui'){ unlockAch('tamsui'); if(grade==='S'||grade==='A') setFlag('gradeA_tamsui'); }
  if(ROUTE.japan) unlockAch('enoshima');
  else if(recordRoute==='alishan'){ unlockAch('zhushan'); const z=stopsAll.find(r=>r.name==='祝山'); if(ENV.key==='dawn' && z && z.trank!=='延誤') unlockAch('sunrise'); }
  else if(ROUTE.key==='hualien') unlockAch('first');
  else if(recordRoute==='pingxi') unlockAch('pingxi');
  if(['haneda','yamanote','chuo','shinkansen','thsr'].includes(ROUTE.key))unlockAch(ROUTE.key);
  const stops=log.filter(r=>!r.miss);
  if(stops.length===STATIONS.length-1 && stops.every(r=>Math.abs(r.err)<=1)) unlockAch('sniper');
  if(stops.length===STATIONS.length-1 && stops.every(r=>r.trank==='準點')) unlockAch('ontime');
  if(!Object.values(P).some(v=>v>0)) unlockAch('clean');
  if(CROSSINGS.length && S.horns===CROSSINGS.length) unlockAch('horn');
  if(grade==='S') unlockAch('gradeS');
  if(P.spad>0) unlockAch('redrun');
  if(P.miss>0) unlockAch('skip');
  if(ROUTE.key==='hualien' && (grade==='S'||grade==='A')) setFlag('gradeA_hualien');
  if(ROUTE.key==='enoden' && DIFF.key==='pro') setFlag('pro_enoden');
  if(DIFF.key==='pro' && grade==='S') unlockAch('proS');
  setFlag('done_'+recordRoute); if(DIFF.key==='pro') setFlag('pro_'+recordRoute);
  if(ENV.key==='night') unlockAch('night');
  if((ENV.key==='rain'||S.ranInRain) && 'SAB'.includes(grade)) unlockAch('rain');
  if(ROUTE.key==='keikyu'){ const sm=stopsAll.find(r=>r.name==='鮫洲'); if(sm && sm.trank==='準點') unlockAch('overtake'); }
  if(ROUTE_KEYS.every(k=>FLAGS['done_'+k])) unlockAch('allroutes');
  if(ROUTE_KEYS.every(k=>FLAGS['pro_'+k])) unlockAch('proall');
  const runsNow=load('cabRuns',0)+1; if(runsNow>=10) unlockAch('runs10'); if(runsNow>=30) unlockAch('runs30');
  const xp0=load('cabXP',0), gain=Math.max(20,Math.round(S.score*(DIFF.key==='pro'?1.3:1)))+(S.job?.result?.xp||0), xp1=xp0+gain; save('cabXP',xp1);
  const r0=rankOf(xp0), r1=rankOf(xp1); for(let k=2;k<=r1+1;k++) setFlag('rank'+k);
  if(r1>=2) unlockAch('rank3'); if(r1>=4) unlockAch('rank5');
  if(Object.values(lineFleets).flat().every(trainUnlocked)) unlockAch('garage');
  if(typeof moreEnd==='function') moreEnd(grade, stopsAll);
  const newTrains=Object.values(lineFleets).flat().filter(t=>t.req && trainUnlocked(t) && !load('cabTrainSeen_'+t.key,false));
  newTrains.forEach(t=>save('cabTrainSeen_'+t.key,true));
  const bk=bestKey(), best=load(bk,null), sc=Math.round(S.score);
  const isBest = !best || sc>best.score;
  if(isBest) save(bk,{score:sc, grade, at:Date.now()});
  const runs=load('cabRuns',0)+1; save('cabRuns',runs);
  return {isBest, best:isBest?{score:sc,grade}:best, runs, newTrains, xp0, xp1, gain, rankUp:r1>r0?RANKS[r1]:null};
}

/* ---------- passenger comments ---------- */
function passengerSays(grade){
  const P=S.pens, out=[];
  if(P.spad>0) out.push([L('「剛剛那個是紅燈吧？我看到了喔。」','“That was a red light, wasn’t it? I saw that.”','「今の赤信号だったよね？見てたよ。」'),L('坐第一排的鐵道迷','railfan in the front row','最前列の鉄道ファン')]);
  if(P.miss>0) out.push([L('「欸欸欸我要下車啦——」','“Hey, hey, hey — that was my stop!”','「ちょっと、降りるんですけど——！」'),L('錯過站的阿姨','auntie who missed her stop','降り損ねたおばさん')]);
  if(P.eb>0) out.push([L('「我的珍奶……整杯灑出來了。」','“My bubble tea… it’s everywhere.”','「タピオカミルクティーが……全部こぼれた。」'),L('車廂裡的大學生','university student','車内の大学生')]);
  const AL=recordRoute==='alishan';
  const ok={
    S:[L('「停得比我停機車還準，這司機是機器人吧？」','“Parks better than I park my scooter. Is the driver a robot?”','「バイクの駐輪より正確。運転士ってロボット？」'),L('通勤的高中生','commuting high-schooler','通学中の高校生')],
    A:[L('「很穩，連咖啡都沒晃到。」','“So smooth my coffee didn’t even ripple.”','「すごく滑らか。コーヒーも揺れなかった。」'),L('趕上班的工程師','engineer on the way to work','出勤中のエンジニア')],
    B:[L('「還可以啦，今天沒遲到就好。」','“Not bad. At least I’m not late today.”','「まあまあかな。遅刻しなかったし。」'),L('去市場的阿伯','uncle heading to the market','市場へ行くおじさん')],
    C:[L('「有點晃，但風景很漂亮。」','“A bit bumpy, but what a view.”','「ちょっと揺れたけど、景色は最高。」'), AL?L('上山看日出的背包客','backpacker heading up for the sunrise','ご来光目当てのバックパッカー'):recordRoute==='pingxi'?L('要去放天燈的情侶','couple off to release a sky lantern','天灯を上げに行くカップル'):recordRoute==='hualien'?L('來花蓮玩的觀光客','tourist visiting Hualien','花蓮観光の旅行者'):L('坐在窗邊的旅客','passenger by the window','窓側の乗客')],
    D:[L('「司機是不是第一天上班？」','“Is it the driver’s first day?”','「運転士さん、今日が初日？」'),L('抱著小孩的媽媽','mum holding a toddler','子連れのお母さん')],
  }[grade];
  out.push(ok);
  if(typeof comfortSays==='function'){ const cs=comfortSays(); if(cs) out.unshift(cs); }
  return out.slice(0,2).map(([q,who])=>`<blockquote class="say">${q}<cite>— ${who}</cite></blockquote>`).join('');
}

/* ---------- 在地推薦：官方觀光網站（依語言） ---------- */
const LINKS={
  hualien:{zh:'https://hualien.travel/zh-tw/', en:'https://eng.taiwan.net.tw/', ja:'https://jp.taiwan.net.tw/', name:L('花蓮觀光資訊網','Taiwan Tourism','台湾観光')},
  erv:    {zh:'https://www.erv-nsa.gov.tw/', en:'https://www.erv-nsa.gov.tw/en/', ja:'https://www.erv-nsa.gov.tw/ja/', name:L('花東縱谷國家風景區','East Rift Valley National Scenic Area','花東縦谷国家風景区')},
  ndhu:   {zh:'https://www.ndhu.edu.tw/', en:'https://www.ndhu.edu.tw/', ja:'https://www.ndhu.edu.tw/', name:L('國立東華大學','National Dong Hwa University','国立東華大学')},
  alinsa: {zh:'https://www.ali-nsa.net/', en:'https://www.ali-nsa.net/en/', ja:'https://www.ali-nsa.net/ja/', name:L('阿里山國家風景區','Alishan National Scenic Area','阿里山国家風景区')},
  afrch:  {zh:'https://afrch.forest.gov.tw/', en:'https://afrch.forest.gov.tw/En', ja:'https://afrch.forest.gov.tw/Ja', name:L('阿里山林業鐵路及文化資產管理處','Alishan Forest Railway','阿里山林業鉄道')},
  keikyuweb:{zh:'https://www.keikyu.co.jp/', en:'https://www.keikyu.co.jp/', ja:'https://www.keikyu.co.jp/', name:L('京急電鐵官方網站','Keikyū official site','京急電鉄 公式サイト')},
  shinagawa:{zh:'https://www.gotokyo.org/tc/', en:'https://www.gotokyo.org/en/', ja:'https://shinagawa-kanko.or.jp/', name:L('東京觀光官方網站','GO TOKYO','しながわ観光協会')},
  jreast: {zh:'https://www.jreast.co.jp/multi/zh-CHT/', en:'https://www.jreast.co.jp/multi/en/', ja:'https://www.jreast.co.jp/', name:L('JR 東日本','JR East','JR東日本')},
  gotokyo:{zh:'https://www.gotokyo.org/tc/', en:'https://www.gotokyo.org/en/', ja:'https://www.gotokyo.org/jp/', name:L('東京觀光官方網站','GO TOKYO','東京の観光公式サイト')},
  kasai:  {zh:'https://www.tokyo-park.or.jp/park/kasairinkai/', en:'https://www.tokyo-park.or.jp/park/kasairinkai/', ja:'https://www.tokyo-park.or.jp/park/kasairinkai/', name:L('葛西臨海公園','Kasai Rinkai Park','葛西臨海公園')},
  tymetro:{zh:'https://www.tymetro.com.tw/', en:'https://www.tymetro.com.tw/tymetro-new/en/', ja:'https://www.tymetro.com.tw/tymetro-new/jp/', name:L('桃園捷運','Taoyuan Metro','桃園MRT')},
  taoyuan:{zh:'https://travel.tycg.gov.tw/', en:'https://travel.tycg.gov.tw/en-us', ja:'https://travel.tycg.gov.tw/ja-jp', name:L('桃園觀光導覽網','Taoyuan Travel','桃園観光ガイド')},
  metro:  {zh:'https://www.metro.taipei/', en:'https://english.metro.taipei/', ja:'https://english.metro.taipei/', name:L('台北捷運','Taipei Metro','台北MRT')},
  newtaipei:{zh:'https://newtaipei.travel/zh-tw', en:'https://newtaipei.travel/en', ja:'https://newtaipei.travel/ja', name:L('新北市觀光旅遊網','New Taipei City Travel','新北市観光旅遊網')},
  enoden: {zh:'https://www.enoden.co.jp/tc/', en:'https://www.enoden.co.jp/en/', ja:'https://www.enoden.co.jp/', name:L('江之電官方網站','Enoden official site','江ノ電 公式サイト')},
  kamakura:{zh:'https://www.japan.travel/tw/', en:'https://www.japan.travel/en/', ja:'https://www.trip-kamakura.com/', name:L('日本國家旅遊局','Japan National Tourism Organization','鎌倉市観光協会')},
  fujisawa:{zh:'https://www.japan.travel/tw/', en:'https://www.japan.travel/en/', ja:'https://www.fujisawa-kanko.jp/', name:L('日本國家旅遊局','Japan National Tourism Organization','藤沢市観光協会')},
  tra:    {zh:'https://www.railway.gov.tw/', en:'https://www.railway.gov.tw/tra-tip-web/tip?lang=en_US', ja:'https://www.railway.gov.tw/tra-tip-web/tip?lang=en_US', name:L('臺鐵','Taiwan Railway','台湾鉄道')},
};
const linkOf=k=>LINKS[k][LANG]||LINKS[k].zh;

/* ---------- 到站小知識與沿線景點 ---------- */
const FACTS={
  '長庚醫院':{link:'tymetro', t:L('車站就在林口長庚紀念醫院旁，是林口台地上最大的醫學中心，直達車也會停靠。','The station sits beside Linkou Chang Gung Memorial Hospital, the largest medical centre on the Linkou plateau. Express trains stop here too.','林口長庚記念病院のすぐ横の駅。林口台地最大の医療センターで、直達車も停車します。')},
  '林口':{link:'taoyuan', t:L('林口新市鎮的高樓林立，車站旁就是三井 OUTLET PARK 林口。','Linkou new town is a forest of towers, and the Mitsui Outlet Park Linkou is right beside the station.','林口ニュータウンの高層住宅が並び、駅の隣は三井アウトレットパーク林口。')},
  '山鼻':{link:'taoyuan', t:L('從林口台地往下坡最陡約 49‰，天氣好時可以一路看到桃園平原和機場。','The descent off the Linkou plateau reaches about 49‰, and on a clear day you can see across the Taoyuan plain to the airport.','林口台地からの下り勾配は最大約 49‰。晴れた日は桃園の平野と空港まで見渡せます。')},
  '坑口':{link:'taoyuan', t:L('桃園有「千塘之鄉」之稱，平原上到處是灌溉用的埤塘。','Taoyuan is known as the “land of a thousand ponds” — irrigation ponds dot the plain.','桃園は「千の溜め池の郷」と呼ばれ、平野のあちこちに灌漑用のため池があります。')},
  '機場第一航廈':{link:'taoyuan', t:L('地下車站設有全高月台門，出站就是桃園國際機場第一航廈。','An underground station with full-height platform screen doors, right below Taoyuan International Airport Terminal 1.','全面ホームドアの地下駅。改札を出ると桃園国際空港 第一ターミナルです。')},
  '三貂嶺':{link:'newtaipei', t:L('車站夾在山壁和基隆河之間，沒有公路可以直接開到站前。','The station sits between a cliff and the Keelung River, with no road to its door.','駅は山の斜面と基隆河に挟まれ、駅前まで車で入れる道路はありません。')},
  '大華':{link:'newtaipei', t:L('大華站附近的溪床有許多壺穴，是河水帶著砂石旋轉磨出來的。','The riverbed near Dahua is dotted with potholes ground out by swirling stones.','大華駅付近の川床には、渦に巻かれた石が削った甌穴が数多く見られます。')},
  '十分':{link:'newtaipei', t:L('十分是平溪線列車交會的車站。鐵軌穿過老街，步行可到靜安吊橋，往下游走則是十分瀑布。','Trains pass each other at Shifen. The track runs through the old street, with Jing’an Bridge nearby and Shifen Waterfall downstream.','十分は平渓線の列車が行き違う駅です。線路は老街を通り抜け、近くに静安吊橋、下流には十分瀑布があります。')},
  '望古':{link:'newtaipei', t:L('望古站早年因煤礦而設，附近有望古瀑布步道。','Wanggu Station grew up around a coal mine. The Wanggu Waterfall trail is nearby.','望古駅は炭鉱とともに生まれた駅。近くに望古瀑布の遊歩道があります。')},
  '嶺腳':{link:'newtaipei', t:L('嶺腳瀑布離車站步行約十多分鐘，瀑布下有一座深潭。','Lingjiao Waterfall and its deep pool are a short walk from the station.','駅から歩いて行ける嶺脚瀑布には、深い滝つぼがあります。')},
  '平溪':{link:'newtaipei', t:L('平溪老街沿著坡地展開，鐵路橋從街屋上方通過。','Pingxi Old Street climbs the hillside, and the railway bridge passes above its houses.','平渓老街は坂に沿って延び、鉄道橋が家並みの上を渡ります。')},
  '菁桐':{link:'newtaipei', t:L('平溪線的終點，留有日治時期的木造站房。遊客習慣把願望寫在竹筒上，掛在鐵道旁。','The end of the line still has its Japanese-era wooden station. Visitors write wishes on bamboo tubes and hang them beside the track.','平渓線の終点。日本統治時代の木造駅舎が残り、願い事を書いた竹筒が線路脇に吊るされています。')},
  '花蓮':{link:'hualien', t:L('花蓮的扁食、麻糬都是在地名產，從花蓮往北就是太魯閣。','Hualien is known for its wontons and mochi, and Taroko Gorge lies just to the north.','花蓮名物はワンタン（扁食）とお餅。北へ行けば太魯閣渓谷です。')},
  '吉安':{link:'hualien', t:L('吉安舊稱「七腳川」，日治時期在這裡設立吉野移民村。附近的慶修院是當年留下的日式佛寺。','Ji’an was once called Chikasuan. In the Japanese era the Yoshino immigrant village was founded here; nearby Qingxiu Temple is a Japanese-style temple from that time.','吉安は旧名を「七脚川」といい、日本統治時代に吉野移民村が置かれました。近くの慶修院は当時の日本式寺院です。')},
  '志學':{link:'ndhu', t:L('國立東華大學的校園就在志學一帶。','The campus of National Dong Hwa University is right around Zhixue.','志学駅の周辺には国立東華大学のキャンパスがあります。')},
  '平和':{link:'erv', t:L('壽豐鄉的小站，四周是稻田，往西望就是中央山脈。','A small station in Shoufeng Township surrounded by rice paddies, with the Central Mountain Range to the west.','寿豊郷の小さな駅。周りは田んぼで、西には中央山脈が見えます。')},
  '壽豐':{link:'erv', t:L('壽豐鄉有鯉魚潭、雲山水，還有以黃金蜆出名的立川漁場。','Shoufeng Township is home to Liyu Lake, the Yunshanshui ponds and Lichuan Aquafarm, famous for golden clams.','寿豊郷には鯉魚潭や雲山水、黄金シジミで知られる立川漁場があります。')},
  '品川':{link:'keikyuweb', t:L('京急品川站目前是高架車站，往羽田機場與橫濱方向的列車都從這裡出發；這一帶正在進行改成地面車站的立體交叉工程。','Keikyū Shinagawa is currently an elevated station where trains leave for Haneda Airport and Yokohama; a grade-separation project will rebuild it at ground level.','京急品川駅は現在高架駅で、羽田空港・横浜方面の列車が発着します。連続立体交差事業で地上駅になる計画です。')},
  '北品川':{link:'shinagawa', t:L('北品川站的前身是開業時的品川（八ツ山）站，1924 年往南移了約 200 公尺後改名。站旁就是舊東海道的品川宿。','Kita-shinagawa was the line’s original Shinagawa (Yatsuyama) station, moved about 200 m south and renamed in 1924. The old Tōkaidō post town of Shinagawa-juku is right here.','北品川駅は開業時の品川（八ツ山）駅が1924年に約200m南へ移転・改称したもの。旧東海道の品川宿がすぐそばです。')},
  '新馬場':{link:'shinagawa', t:L('新馬場站是 1976 年高架化時，由北馬場站和南馬場站合併而成。旁邊就是品川神社和目黑川。','Shimbamba was created in 1976 when Kita-bamba and Minami-bamba stations were merged as part of the elevation work. Shinagawa Shrine and the Meguro River are right beside it.','新馬場駅は1976年の高架化で北馬場駅と南馬場駅が統合されて誕生。品川神社と目黒川がすぐそばです。')},
  '青物橫丁':{link:'shinagawa', t:L('站名來自江戶時代附近農民在這裡擺攤賣蔬菜（青物）的市集。','The name recalls the Edo-period market where local farmers sold their vegetables (aomono).','駅名は、江戸時代に近くの農民が青物（野菜）を売った市に由来します。')},
  '鮫洲':{link:'keikyuweb', t:L('鮫洲只停普通車，常在這裡等快特通過；這裡也是鮫洲運轉免許試驗場的最近車站。','Only local trains stop at Samezu, often waiting here for an express to overtake. It is also the station for the Samezu driver licence test centre.','鮫洲駅は普通列車のみ停車し、ここで快特の通過待ちをすることも。鮫洲運転免許試験場の最寄り駅です。')},
  '立會川':{link:'shinagawa', t:L('立會川附近有濱川砲台遺址，據說年輕的坂本龍馬曾在這裡擔任警備。列車繼續開往浦賀，你的班在這裡換手。','Near Tachiaigawa is the site of the Hamagawa battery, where a young Sakamoto Ryōma is said to have stood guard. The train continues to Uraga — your shift hands over here.','立会川駅の近くには浜川砲台跡があり、若き坂本龍馬が警備に就いたと伝えられます。列車は浦賀へ向かい、ここで乗務員交代です。')},
  '新木場':{link:'gotokyo', t:L('新木場一帶是木材批發的集散地，站名就是從「木場」來的。可以在這裡轉乘有樂町線和臨海線。','Shin-Kiba grew up around the timber trade — hence “kiba”, lumberyard. Change here for the Yūrakuchō and Rinkai lines.','新木場は材木問屋が集まる街で、駅名もそこから。有楽町線・りんかい線に乗り換えられます。')},
  '葛西臨海公園':{link:'kasai', t:L('站前就是葛西臨海公園，有高 117 公尺的「鑽石與花大摩天輪」和葛西臨海水族園。','Right outside is Kasai Rinkai Park, with the 117 m Diamond and Flower Ferris Wheel and the Tokyo Sea Life Park aquarium.','駅前は葛西臨海公園。高さ 117 m の「ダイヤと花の大観覧車」や葛西臨海水族園があります。')},
  '舞濱':{link:'gotokyo', t:L('舞濱站是東京迪士尼度假區的最近車站，月台上常見拿著紀念品的遊客。','Maihama is the nearest station to Tokyo Disney Resort, and the platforms are full of visitors carrying souvenirs.','舞浜駅は東京ディズニーリゾートの最寄り駅。お土産を持った人たちでにぎわいます。')},
  '新浦安':{link:'gotokyo', t:L('新浦安是填海造地發展起來的住宅區，高樓公寓沿著東京灣排開。','Shin-Urayasu is a residential district built on reclaimed land, its tower blocks lined up along Tokyo Bay.','新浦安は埋め立て地に広がる住宅街。高層マンションが東京湾沿いに並びます。')},
  '市川鹽濱':{link:'jreast', t:L('市川鹽濱位在東京灣邊的臨海地區，附近倉庫與物流中心林立。列車繼續開往蘇我，你的班在這裡換手。','Ichikawashiohama sits in the bayside logistics district. The train continues to Soga — your shift hands over here.','市川塩浜は倉庫や物流センターが並ぶ臨海部の駅。列車は蘇我へ向かい、ここで乗務員交代です。')},
  '北投':{link:'metro', t:L('北投以溫泉聞名，從北投站轉新北投支線一站就到溫泉區。','Beitou is famous for its hot springs — change here for the one-stop Xinbeitou branch line.','北投は温泉で有名。北投駅で新北投支線に乗り換えて一駅で温泉街です。')},
  '復興崗':{link:'metro', t:L('站名來自旁邊的復興崗校區（國防大學政治作戰學院）。','The station is named after the neighbouring Fuxinggang campus of National Defense University.','駅名は隣接する国防大学の復興崗キャンパスに由来します。')},
  '忠義':{link:'metro', t:L('忠義站附近有忠義山親山步道，爬上去可以眺望關渡平原和淡水河。','Near Zhongyi is the Zhongyi Mountain trail, with views over the Guandu plain and the Tamsui River.','忠義駅の近くには忠義山の登山道があり、関渡平原と淡水河を見渡せます。')},
  '關渡':{link:'metro', t:L('關渡有關渡宮和關渡自然公園，紅色的關渡大橋就橫跨在淡水河上。','Guandu has Guandu Temple and Guandu Nature Park, and the red Guandu Bridge spans the Tamsui River.','関渡には関渡宮と関渡自然公園があり、赤い関渡大橋が淡水河に架かっています。')},
  '竹圍':{link:'newtaipei', t:L('從竹圍到淡水，沿著淡水河有河濱自行車道，對岸就是觀音山。','From Zhuwei to Tamsui a riverside bike path follows the Tamsui River, with Guanyin Mountain across the water.','竹囲から淡水まで淡水河沿いにサイクリングロードが続き、対岸には観音山がそびえます。')},
  '紅樹林':{link:'newtaipei', t:L('車站旁就是淡水河紅樹林自然保留區，可以看到成片的水筆仔。','Right by the station is the Tamsui River Mangrove Nature Reserve, with wide stands of mangroves.','駅のすぐ横は淡水河マングローブ自然保留区。一面のマングローブが見られます。')},
  '淡水':{link:'newtaipei', t:L('淡水老街、紅毛城和漁人碼頭都在附近，淡水河口的夕陽非常有名。','Tamsui Old Street, Fort San Domingo and Fisherman’s Wharf are nearby, and the sunset over the river mouth is famous.','淡水老街、紅毛城、漁人碼頭がすぐ近く。淡水河口の夕日はとても有名です。')},
  '稻村崎':{link:'kamakura', t:L('稻村崎是突出海面的岬角，從這裡隔著相模灣可以望見江之島，天氣好時還有富士山，夕陽很有名。','Inamuragasaki is a cape jutting into the sea. From here you look across Sagami Bay to Enoshima — and Mt Fuji on clear days. Famous for sunsets.','稲村ヶ崎は海に突き出た岬。相模湾越しに江の島、晴れた日には富士山も見え、夕日の名所です。')},
  '七里濱':{link:'kamakura', t:L('七里濱有一整片長長的沙灘，衝浪的人很多。江之電和臺鐵平溪線在 2013 年簽了觀光合作協定，後來也升級為友好協定。','Shichirigahama is a long beach popular with surfers. Enoden and Taiwan’s Pingxi Line signed a tourism partnership in 2013, later upgraded to a friendship agreement.','七里ヶ浜は長い砂浜でサーファーに人気。江ノ電と台湾の平渓線は2013年に観光連携協定を結び、のちに友好協定へと発展しました。')},
  '鎌倉高校前':{link:'enoden', t:L('車站旁的平交道因為《灌籃高手》動畫片頭而出名，月台就面對大海。拍照時請注意安全、別擋到交通。','The level crossing by this station became famous from the Slam Dunk anime opening, and the platform faces the sea. If you take photos, stay safe and keep clear of traffic.','駅横の踏切はアニメ『SLAM DUNK』のオープニングで有名に。ホームは海に面しています。撮影は安全と交通マナーを守って。')},
  '腰越':{link:'fujisawa', t:L('腰越漁港以魩仔魚（しらす）出名。從這站往江之島，電車會開進大街和汽車一起走。','Koshigoe fishing port is known for shirasu (whitebait). From here to Enoshima the train runs right down the street with the cars.','腰越漁港はしらすで有名。ここから江ノ島までは、電車が道路の真ん中を車と一緒に走ります。')},
  '江之島':{link:'fujisawa', t:L('走過弁天橋就是江之島，可以參拜江島神社、登上江之島展望燈塔（Sea Candle）。','Cross the Benten Bridge to Enoshima island for Enoshima Shrine and the Sea Candle observation tower.','弁天橋を渡れば江の島。江島神社への参拝や、展望灯台「シーキャンドル」へどうぞ。')},
  '阿里山':{link:'alinsa', t:L('阿里山車站海拔 2,216 公尺，是前往森林遊樂區、巨木群與春天賞櫻的起點。','Alishan station (2,216 m) is the gateway to the forest recreation area, the giant trees and the spring cherry blossoms.','標高 2,216 m の阿里山駅は、森林遊楽区や巨木群、春の桜めぐりの起点です。')},
  '對高岳':{link:'afrch', t:L('對高岳在祝山線上，四周是高大的柳杉和紅檜林，空氣裡都是木頭香。','Duigaoyue sits on the Zhushan Line among tall cedars and Taiwan red cypress — the air smells of wood.','対高岳は祝山線の駅。スギやタイワンベニヒノキの森に囲まれ、木の香りが漂います。')},
  '祝山':{link:'alinsa', t:L('祝山車站海拔 2,451 公尺，是全台灣海拔最高的火車站。天氣好時可以在觀日平台看玉山日出與雲海。','At 2,451 m, Zhushan is Taiwan’s highest railway station. On clear mornings the viewing platform looks over a sea of clouds to sunrise above Yushan.','標高 2,451 m の祝山駅は台湾で最も高い駅。晴れた朝は展望台から雲海と玉山のご来光が望めます。')},
};
const factEl=document.createElement('div'); factEl.className='fact'; factEl.hidden=true; factEl.setAttribute('role','status');
document.querySelector('.stage').appendChild(factEl);
let factTimer=0;
function factLink(f){ return `<a href="${linkOf(f.link)}" target="_blank" rel="noopener">${LINKS[f.link].name}</a>`; }
function showFact(st){
  const f=FACTS[st.name]; if(!f&&!st.note) return;
  clearTimeout(factTimer);
  if(st.spot){
    if(tourCapEl) tourCapEl.hidden=true;
    factEl.innerHTML=stationFeature(st);
    factEl.hidden=false;
    return;
  }
  factEl.innerHTML=`<span class="eyebrow">${L('到站小知識','Station notes','駅の豆知識')} · ${stName(st)}</span><p>${st.note||f.t}</p><p class="more">${st.note?'':factLink(f)}</p>`;
  factEl.hidden=false; factTimer=setTimeout(()=>factEl.hidden=true, 10000);
}
/* 標題畫面：沿線景點清單 */
function sightsHTML(){
  const rows=STATIONS.filter(st=>FACTS[st.name]).map(st=>{ const f=FACTS[st.name]; return `<li><b>${stName(st)}</b><span>${f.t}</span>${factLink(f)}</li>`; }).join('');
  if(!rows&&!ROUTE.journey)return '';
  const journey=ROUTE.journey?`<li><b>${recordTitle}</b><span>${L(...ROUTE.journey.desc)}</span></li>`:'';
  return `<details class="achbox sights"><summary>${L('沿線景點與在地推薦','Along the line: places to visit','沿線の見どころ')}</summary><ul>${journey}${rows}</ul></details>`;
}
/* 結算畫面：去現場搭一次 */
function rideRealHTML(){
  if(ROUTE.journey)return ''; // The journey guide and next segment are shown by tripContinuation().
  if(ROUTE.metro){
    const last=STATIONS.at(-1);
    return `${last.spot?stationFeature(last):''}<p><a href="/metro/${ROUTE.metro}/">${ROUTE.name}・${ROUTE.planned?'規劃站點':'沿線車站與轉乘'}</a></p>`;
  }
  if(ROUTE.tokyoJR)return `<a class="promo ride" href="${LANG_PATH[LANG]}japan/line/${ROUTE.key}/">${ROUTE.name} · ${L('路線圖與轉乘','Map and transfers','路線図・乗換案内')}</a>`;
  if(THSR)return `<a class="promo ride" href="https://www.thsrc.com.tw/" target="_blank" rel="noopener">${TRAIN.name} · ${L('台灣高鐵官網','Taiwan High Speed Rail','台湾高鉄公式サイト')}</a>`;
  if(['haneda','shinkansen'].includes(ROUTE.key)){
    const site=ROUTE.key==='haneda'?'https://www.keikyu.co.jp/ride/kakueki/':'https://global.jr-central.co.jp/en/';
    return `<a class="promo ride" href="${site}" target="_blank" rel="noopener">${ROUTE.name} · ${L('官方網站','Official website','公式サイト')}</a>`;
  }
  const AL=ROUTE.key==='alishan', JPR=!!ROUTE.japan, TS=ROUTE.key==='tamsui', KY=ROUTE.key==='keiyo', KK=ROUTE.key==='keikyu', AP=ROUTE.key==='airport', k=AP?'tymetro':KK?'keikyuweb':KY?'jreast':TS?'metro':JPR?'enoden':AL?'afrch':'tra';
  return `<a class="promo ride" href="${linkOf(k)}" target="_blank" rel="noopener"><span>${AP?'✈️':KK?'🔴':KY?'🎡':TS?'🚇':JPR?'🌊':AL?'🌄':'🚉'}</span>
    <span><b>${L('到現場搭一次！','Ride it for real','実際に乗ってみよう')}</b><small>${AP?L('桃園機場捷運的時刻與票價','Airport MRT timetables and fares','空港MRTの時刻表と運賃'):KK?L('京急電鐵的路線與車票','Keikyū routes and tickets','京急電鉄の路線ときっぷ'):KY?L('JR 東日本的路線與車票','JR East routes and tickets','JR東日本の路線ときっぷ'):TS?L('台北捷運的路線圖與票價','Taipei Metro maps and fares','台北MRTの路線図と運賃'):JPR?L('江之電的路線、車票與沿線景點','Enoden routes, tickets and sights','江ノ電の路線・きっぷ・沿線観光'):AL?L('阿里山林鐵的時刻與訂票','Alishan Forest Railway timetables and tickets','阿里山林業鉄道の時刻表ときっぷ'):L('臺鐵花東線的時刻與訂票','Taiwan Railway timetables and tickets','台湾鉄道の時刻表ときっぷ')}</small></span></a>`;
}

/* ---------- overlay fragments ---------- */
function settingsHTML(){
  return `<div class="pickrow"><span class="lab">${L('聲音','Sound','サウンド')}</span><div class="toggles"><label class="toggle"><input type="checkbox" id="sfxTog"${sfxOn?' checked':''}> ${L('列車音效','Train sounds','走行音')}</label>
    <label class="toggle"><input type="checkbox" id="voiceTog"${voiceOn?' checked':''}> ${L('車內語音廣播','Onboard announcements','車内放送')}</label>
    <label class="toggle"><input type="checkbox" id="subsTog"${subsOn?' checked':''}> ${L('顯示廣播字幕','Show announcement subtitles','放送の字幕を表示')}</label></div></div>
    <div class="pickrow" id="cabVoices"><span class="lab">${L('廣播與喚呼聲音','Announcement and driver voices','放送と喚呼の音声')}</span><small role="status"></small></div>
    ${window.jpPA?.settingsHTML()||''}
    ${typeof nextPickHTML==='function'?nextPickHTML():''}
    ${typeof layoutPickHTML==='function'?layoutPickHTML():''}
    <div class="pickrow"><span class="lab">${L('語言','Language','言語')}</span>${langPickHTML()}</div>
    <div class="pickrow"><span class="lab">${L('其他','More','その他')}</span><div class="btnrow"><button class="btn" id="ovHelp2" type="button">${L('操作說明','How to drive','操作説明')}</button>${('standalone' in navigator || window.matchMedia)?`<button class="btn" id="ovInstall" type="button" hidden>${L('📲 安裝到主畫面','📲 Install app','📲 ホーム画面に追加')}</button>`:''}</div></div>`;
}
function endExtrasHTML(info,grade){
  if(info.observer)return '<p>'+L('觀賞模式不計入駕駛紀錄。','Viewing does not affect your driving record.','観覧中は運転記録に反映されません。')+'</p>';
  const got=lastNew.map(id=>ACHS.find(a=>a.id===id)).filter(Boolean);
  return `${passengerSays(grade)}
    <div class="recs">${info.isBest?`<span class="nb">🎉 ${L('新紀錄！','New best!','自己ベスト更新！')}</span>`:`<span>${L('最佳紀錄','Best','ベスト')} <b>${info.best.score}${L(' 分（',' pts (',' 点（')}${info.best.grade}${L('）',')','）')}</b></span>`}<span>${L('第 ','Run #','')}<b>${info.runs}</b>${L(' 班','',' 回目')}</span></div>
    ${info.xp1!=null?rankHTML(info.xp1,info.gain):''}
    ${typeof newEnvHTML==='function'?newEnvHTML():''}
    ${info.rankUp?`<div class="unlock rankup">${info.rankUp.icon} ${L('升級！','Promoted! ','昇格！')}<b>${info.rankUp.name}</b><small>${L('更高的等級會解鎖更多車種','Higher ranks unlock more trains','ランクが上がると車両が増えます')}</small></div>`:''}
    ${(info.newTrains||[]).length?`<div class="unlock">🎉 ${L('解鎖新列車','New trains unlocked','新しい車両を解除')}<b>${info.newTrains.map(t=>t.name).join('、')}</b><small>${L('回到該路線，在「列車車種」選擇新列車。','Open Train on the relevant line to select it.','該当する路線の「車両」から選べます。')}</small></div>`:''}
    ${got.length?`<div class="newach"><p class="eyebrow">${L('本班解鎖成就','Unlocked this run','今回解除した実績')}</p>${achGridHTML(lastNew).replace('class="achs"','class="achs only-new"')}</div>`:''}
    ${badgeAlbum.result()}
    ${rideRealHTML()}
    ${typeof ghPromoHTML==='function'?ghPromoHTML('end'):''}
    ${promoHTML(true)}`;
}
function shareText(grade){
  const rows=S.log.map(r=>r.miss?`${nameOf(r.name)} ${L('過站','overran','通過')}`:`${nameOf(r.name)} ${fmtErr(r.err)} ${trWord(r.trank)}`).join('\n');
  return `${ROUTE.key==='airport'?'✈️':ROUTE.key==='alishan'?'🌲':recordRoute==='pingxi'?'🏮':ROUTE.japan?'🌊':ROUTE.key==='tamsui'?'🚇':ROUTE.key==='keiyo'?'🎡':ROUTE.key==='keikyu'?'🔴':'🚃'} ${ROUTE.title}｜${stName(STATIONS[0])}→${stName(STATIONS[STATIONS.length-1])}（${ENV.name}）\n${L('評價','Grade','評価')} ${grade}・${Math.round(S.score)} ${L('分','pts','点')}\n${rows}\n${typeof shareUrl==='function'?shareUrl():'https://train.sectools.tw'+LANG_PATH[LANG]}`;
}
function bindEndExtras(grade){
  const b=document.getElementById('ovShare'); if(!b) return;
  b.addEventListener('click',async()=>{
    if(typeof openShare==='function'){ openShare(grade,S.score); return; }
    const txt=shareText(grade);
    try{
      if(navigator.share){ await navigator.share({text:txt}); return; }
      await navigator.clipboard.writeText(txt); b.firstChild.textContent=L('已複製成績！','Copied!','コピーしました！');
    }catch(e){ b.firstChild.textContent=L('複製失敗','Copy failed','コピー失敗'); }
  });
}

/* ---------- 每條路線各自的最佳紀錄（舊紀錄屬於花東線） ---------- */
function bestKey(){ return ROUTE.key==='hualien' ? 'cabBest' : 'cabBest_'+recordRoute; }

/* ---------- 製作與維護 ---------- */
function promoHTML(after){
  const url='https://sectools.tw/?utm_source=train-game&utm_medium=referral&utm_campaign='+(after?'end':'title');
  if(after) return `<a class="promo cta" href="${url}" target="_blank" rel="noopener">
    <span class="sticon">${typeof SICON!=='undefined'?SICON.shield:'🛡️'}</span><span><b>${L('由 SecTools.tw 製作與維護','Made and maintained by SecTools.tw','制作・運営：SecTools.tw')}</b><small>${L('我們也做免費的線上資安工具，有空可以看看','We also build free online security tools — have a look sometime','無料のオンラインセキュリティツールも作っています')}</small></span></a>`;
  return `<a class="promo" href="${url}" target="_blank" rel="noopener">
    <span class="sticon">${typeof SICON!=='undefined'?SICON.shield:'🛡️'}</span><span><small>${L('本遊戲由','This game is','このゲームは')}</small><b>${L('SecTools.tw 製作與維護','made and maintained by SecTools.tw','SecTools.tw が制作・運営')}</b><small>${L('也來看看我們的線上資安工具','Check out our free online security tools','無料のオンラインセキュリティツールもどうぞ')}</small></span></a>`;
}

/* ---------- 解鎖旗標與車種 ---------- */
let FLAGS=load('cabFlags',{});
// Give returning players the badges for routes completed before the logbook launched.
for(const id of ['haneda','chuo','yamanote','shinkansen']){
  if(!ACH[id]&&Number.isSafeInteger(FLAGS['done_'+id])){
    ACH[id]=FLAGS['done_'+id];save('cabAch',ACH);
  }
}
function setFlag(k){ if(!observingRun()&&!FLAGS[k]){ FLAGS[k]=Date.now(); save('cabFlags',FLAGS); } }
function trainUnlocked(t){
  if(!t.req)return true;
  if(/^rank\d$/.test(t.req))return rankOf(load('cabXP',0))+1>=+t.req.slice(4);
  return !!FLAGS[t.req]||!!ACH[t.req];
}
if(!trainUnlocked(TRAIN))configureTrain(TRAINS[ROUTE.key][0]);
function pickTrain(t){
  if(!trainUnlocked(t))return;
  configureTrain(t);
  setCabDescription();
  if(typeof R3!=='undefined' && R3) R3.updateStopBoards();
  save(trainPreference,t.key);
  if(THSR || hasIntercity || new URLSearchParams(location.search).has('train')){
    const url=new URL(location.href);
    url.searchParams.set('train',trainSlug(t));
    history.replaceState(history.state,'',url);
  }
  if(typeof drawFrame==='function') drawFrame();
  if(typeof auRetune==='function') auRetune();
}
/* ---------- 車站紀念章（在地特色） ---------- */
const STAMP_ART={'長庚醫院':'🏥','林口':'🏙️','山鼻':'⛰️','坑口':'🌾','機場第一航廈':'✈️','品川':'🚉','北品川':'🏯','新馬場':'⛩️','青物橫丁':'🥬','鮫洲':'🚗','立會川':'⚓','新木場':'🪵','葛西臨海公園':'🎡','舞濱':'🎢','新浦安':'🏙️','市川鹽濱':'⚓','北投':'♨️','復興崗':'🎖️','忠義':'⛰️','關渡':'🌉','竹圍':'🚲','紅樹林':'🌿','淡水':'🌇','三貂嶺':'🥾','大華':'🪨','十分':'🏮','望古':'💧','嶺腳':'💦','平溪':'🌉','菁桐':'🎋','花蓮':'🏞️','吉安':'⛩️','志學':'🎓','平和':'🌾','壽豐':'🐚','阿里山':'🌸','對高岳':'🌲','祝山':'🌄','稻村崎':'🌅','七里濱':'🏄','鎌倉高校前':'🏀','腰越':'🐟','江之島':'🗼'};
let STAMPS=load('cabStamps',{});
function allStations(){ return Object.values(ROUTES).flatMap(r=>r.stations.map(st=>({st,route:r}))); }
function giveStamp(st){
  if(observingRun()||STAMPS[st.name]) return false;
  STAMPS[st.name]=Date.now(); save('cabStamps',STAMPS);
  toast(L('📮 蓋到「','📮 Stamp collected: ','📮 スタンプ獲得：「')+stName(st)+L('」車站紀念章！','','」'),'good');
  if(allStations().every(x=>STAMPS[x.st.name])) unlockAch('stamps');
  return true;
}
function stampHTML(st){
  const got=!!STAMPS[st.name], d=got?new Date(STAMPS[st.name]):null;
  return `<div class="stamp${got?' got':''}" title="${stName(st)}"><span class="sa">${got?STAMP_ART[st.name]||'🚉':'？'}</span><span class="sn">${stName(st)}</span><span class="sd">${got?(d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate()):L('停車誤差 3 m 內蓋章','stop within 3 m','誤差 3 m 以内で押印')}</span></div>`;
}
function stampBookHTML(){
  const all=allStations(), n=all.filter(x=>STAMPS[x.st.name]).length;
  return `<details class="achbox stamps"><summary>${L('車站紀念章','Station stamps','駅スタンプ帳')} ${n}/${all.length}</summary>
    ${Object.values(ROUTES).map(r=>`<p class="eyebrow">${r.name}</p><div class="stampgrid">${r.stations.map(stampHTML).join('')}</div>`).join('')}</details>`;
}

/* ---------- 視覺回饋：停車結果、結算分數與彩帶 ---------- */
const RANK_STYLE={'完美':['#ffd34d','PERFECT'],'優秀':['#46d483','GREAT'],'良好':['#7fb8ff','GOOD'],'普通':['#c6d0d3','OK'],'勉強':['#ff8a70','CLOSE']};
function stopFX(rank,pp,trank,tp,err){
  const st=document.querySelector('.stage'); const el=document.createElement('div'); const [col,en]=RANK_STYLE[rank]||['#fff',''];
  el.className='stopfx'; el.style.setProperty('--c',col);
  el.innerHTML=`<small>${en}</small><b>${trWord(rank)}</b><span>${fmtErr(err)} · +${pp}　${trWord(trank)} +${tp}</span>`;
  st.appendChild(el); setTimeout(()=>el.remove(),2300);
}
function endFX(grade,score){
  const g=document.querySelector('.grade span'); if(g && !matchMedia('(prefers-reduced-motion: reduce)').matches){ const t0=performance.now(), unit=g.textContent.replace(/^-?\d+/,'');
    const tick=now=>{ const k=Math.min(1,(now-t0)/1100), e=1-Math.pow(1-k,3); g.textContent=Math.round(score*e)+unit; if(k<1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  const gb=document.querySelector('.grade b'); if(gb){ gb.classList.add('pop'); gb.dataset.g=grade; }
  if((grade==='S'||grade==='A') && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const box=document.createElement('div'); box.className='confetti'; const cols=['#ffb23e','#46d483','#7fb8ff','#ff8a70','#ffd34d','#e07aa0'];
    for(let i=0;i<(grade==='S'?90:45);i++){ const p=document.createElement('i'); p.style.left=Math.random()*100+'%'; p.style.background=cols[i%cols.length]; p.style.animationDelay=(Math.random()*0.6)+'s'; p.style.animationDuration=(1.8+Math.random()*1.4)+'s'; p.style.setProperty('--x',(Math.random()*160-80)+'px'); p.style.setProperty('--r',(Math.random()*720-360)+'deg'); box.appendChild(p); }
    document.getElementById('ov').appendChild(box); setTimeout(()=>box.remove(),4200);
  }
}
