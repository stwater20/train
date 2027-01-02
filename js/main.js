/* main.js — 主迴圈與啟動 */
'use strict';

/* ---------- loop ---------- */
let last=performance.now(), accum=0, lastStill=0;
function frame(now){
  // Don't animate the hidden poster while geometry, signs and shaders load.
  if(loadingCab||document.hidden||S.deckOpen){last=now;requestAnimationFrame(frame);return;}
  const dt=Math.min(0.1,(now-last)/1000); last=now;
  // 大廳只更新可見的路線插畫。發車後釋放海報畫布，交給 3D 駕駛台。
  if(S.phase==='title' && !OG_MODE){
    try{ routeScene?.tick(now); }
    catch(error){
      // 畫布資源不足時沿用靜態海報，不能讓大廳插畫中斷行車迴圈。
      console.warn('Route illustration unavailable',error);
      routeScene?.dispose();
      routeScene=null;
      $('sceneMotion').hidden=true;
    }
    requestAnimationFrame(frame);
    return;
  }
  if(routeScene){ routeScene.dispose(); routeScene=null; }
  if(!S.paused && (S.phase==='run'||S.replay)) window.railFX?.sample(now);
  if((S.paused||S.phase==='end')&&!S.film&&!S.replay&&now-lastStill<120){
    requestAnimationFrame(frame);return;
  }
  lastStill=now;
  if(S.replay){runBook.tick(dt);audioTick(dt);render(dt);requestAnimationFrame(frame);return;}
  if(S.phase==='run' && !S.paused && !S.coachHold){ accum+=dt*(S.tour&&typeof tourSpeed!=='undefined'?tourSpeed:1); while(accum>=1/60){ if(S.tour) tourDrive(); step(1/60); accum-=1/60; if(S.phase!=='run') break; } }
  else accum=0;
  if(S.phase==='run'&&!S.tour&&!S.paused)runBook.sample();
  if(typeof ogTick==='function') ogTick();
  if(S.tour && typeof tourTickPOI==='function') tourTickPOI();
  tutTick(); extrasTick(dt); audioTick(dt); render(dt); hud(now);
  requestAnimationFrame(frame);
}
/* 頁面上固定的文字：[選擇器, 屬性, English, 日本語] */
const STATIC_TEXT=[
  ['#roSpeedLab','text','Speed','速度'],
  ['#bHelp','aria-label','How to drive','操作説明'], ['#bFull','aria-label','Full screen','全画面'],
  ['#clock','prev','Time','時刻'], ['#score','prev','Score','得点'],
  ['#view','aria-label','View from the cab','運転台からの前方視界'],
  ['#hDistLab','text','To stop','停止位置'], ['#bPause2','aria-label','Pause','一時停止'], ['#bShot','aria-label','Photo and stickers','写真とスタンプ'], ['#route','aria-label','Route progress','路線の進捗'],
  ['#gauge','aria-label','Speedometer','速度計'], ['.accbar .lab','text','Acceleration m/s²','加減速度 m/s²'],
  ['#roDist','prev','Distance to stop','停止位置まで'], ['#roLimit','prev','Speed limit','制限速度'], ['#roSig','prev','Signal','信号'],
  ['#roAhead','prev','Ahead','前方'], ['#roSched','prev','Scheduled arrival','到着予定'],
  ['#lever','aria-label','Master controller','マスコン'],
  ['#bUp','html','▲ Power<kbd>W / ↑</kbd>','▲ 力行<kbd>W / ↑</kbd>'], ['#bDown','html','▼ Brake<kbd>S / ↓</kbd>','▼ ブレーキ<kbd>S / ↓</kbd>'],
  ['#bDoor','html','Doors<kbd>Space</kbd>','ドア開<kbd>Space</kbd>'], ['#bEB','html','Emergency<kbd>E</kbd>','非常ブレーキ<kbd>E</kbd>'],
  ['#bHorn','html','Horn<kbd>H</kbd>','警笛<kbd>H</kbd>'], ['#bCall','html','Point & call<kbd>C</kbd>','指差喚呼<kbd>C</kbd>'], ['#bPause','html','Pause<kbd>P</kbd>','一時停止<kbd>P</kbd>'], ['#bN','html','Neutral<kbd>N</kbd>','N に戻す<kbd>N</kbd>'],
  ['.keys','html','Keys: <kbd>W</kbd>/<kbd>↑</kbd> power　<kbd>S</kbd>/<kbd>↓</kbd> brake　<kbd>N</kbd> neutral　<kbd>E</kbd> emergency　<kbd>Space</kbd> doors　<kbd>H</kbd> horn　<kbd>C</kbd> point & call　<kbd>K</kbd> photo　<kbd>I</kbd> layout　<kbd>P</kbd> pause　<kbd>?</kbd> help',
                   'キー：<kbd>W</kbd>/<kbd>↑</kbd> 力行　<kbd>S</kbd>/<kbd>↓</kbd> ブレーキ　<kbd>N</kbd> 中立　<kbd>E</kbd> 非常　<kbd>Space</kbd> ドア　<kbd>H</kbd> 警笛　<kbd>C</kbd> 指差喚呼　<kbd>K</kbd> 撮影　<kbd>I</kbd> 画面切替　<kbd>P</kbd> 一時停止　<kbd>?</kbd> 説明'],
  ['.foot','html','Made and maintained by <a href="https://sectools.tw/tools?utm_source=train-game&amp;utm_medium=referral" target="_blank" rel="noopener">SecTools.tw</a> · source on <a href="https://github.com/stwater20/train" target="_blank" rel="noopener">GitHub</a> · distances and gradients are stylised',
                   '制作・運営：<a href="https://sectools.tw/tools?utm_source=train-game&amp;utm_medium=referral" target="_blank" rel="noopener">SecTools.tw</a> · ソースは <a href="https://github.com/stwater20/train" target="_blank" rel="noopener">GitHub</a> · 距離と勾配はゲーム用に簡略化しています'],
];
function applyStaticText(){
  if(LANG==='zh') return;
  const k=LANG==='en'?2:3;
  STATIC_TEXT.forEach(r=>{ const el=document.querySelector(r[0]); if(!el) return;
    if(r[1]==='html') el.innerHTML=r[k]; else if(r[1]==='text') el.textContent=r[k];
    else if(r[1]==='prev'){ const lab=el.parentElement.querySelector('.lab'); if(lab) lab.textContent=r[k]; }
    else el.setAttribute(r[1],r[k]); });
  const err=document.getElementById('roErr'); if(err){ const lab=err.parentElement; lab.firstChild.textContent=L('','Stop error ','停止誤差 '); }
  // meta description 由 tools/build_pages.py 依語言與路線寫好，這裡不再改寫（以前會蓋成舊的通用文字）
}
function setCabDescription(){
  const train=TRA_LINE?ROUTE.train:TRAIN.name;
  const details=' · '+stName(STATIONS[0])+' → '+stName(STATIONS.at(-1))+' · '+ROUTE.desc;
  const sub=$('hSub'), route=document.createElement('span');
  route.textContent=details;
  sub.replaceChildren(train,route);
  sub.title=sub.textContent;
}
function boot(data){
  applyStaticText();
  if(ROUTE.tokyoJR){
    const source=document.querySelector('.rail-source');
    source.href='https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html';
    source.textContent='MLIT N02-25 · CC BY 4.0';
  }
  if(CAB_SIGNAL){
    document.body.classList.add('cab-signal');
    $('hLim').dataset.protection=PROTECTION;
    $('roSig').previousElementSibling.textContent=L('車門連鎖','Door interlock','ドア連動');
  }
  rideUI(); setPassenger(false); serviceUI();
  for(const [id,icon,key] of [['bShot','camera','K'],['bFull','full'],['bPause2','pause','P'],['bHelp','help','?']]){
    const b=$(id), label=b.getAttribute('aria-label');
    b.title=key?label+' ('+key+')':label;
    b.innerHTML=liIcon(icon)+(id==='bHelp'?'<span>'+label+'</span>':'');
  }
  const brand=document.querySelector('.brand');
  brand.insertAdjacentHTML('afterbegin',`<a id="cabHome" href="${lobbyURL(LANG)}" aria-label="${homeLabel}" title="${homeLabel}">${trainLogo}</a>`);
  $('cabHome').onclick=e=>{
    if(S.phase!=='run'||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(!S.paused)togglePause();
    $('ovTitle')?.focus();
  };
  $('trainMark').innerHTML=`<svg viewBox="0 0 27 13" fill="currentColor" aria-hidden="true">
    <path d="M0 2Q0 1 2 1H19Q22 1 23 3L27 9V11H0Z"/>
    <path fill="var(--bg)" d="M2 3h4v4H2zm6 0h4v4H8zm6 0h4v4h-4zm6 0h1l3 4h-4z"/>
    <path d="M3 11h5v2H3zm15 0h5v2h-5z"/></svg>`;
  document.querySelector('.ld-logo').outerHTML=trainLogo.replace('<svg ','<svg class="ld-logo" ');
  if(data && data.S && typeof data.S==='object'){
    S=Object.assign(fresh(),data.S);
    if(TRAIN.master&&!S.express){
      for(const key of ['notch','eff'])if(S[key]!==-9)S[key]=clamp(S[key],-TRAIN.master.brake,TRAIN.master.power.length-1);
    }
  }
  // The static H1 describes the landing page. The in-game readout is
  // only a label and must not replace it with the last visited route.
  const cabLabel=document.createElement('div');
  cabLabel.id='hTitle';cabLabel.className='cab-title';
  $('hTitle').replaceWith(cabLabel);
  cabLabel.innerHTML=`<span>${ROUTE.title}</span><span>${LINE_NAME}</span><span>${REGION} ${LINE_NO}</span>`;
  setCabDescription();
  let autoTut=false; try{ autoTut=localStorage.getItem('cabAutoTut')==='1'; localStorage.removeItem('cabAutoTut'); }catch(e){}
  if(S.phase==='title') showOverlay('title');
  else if(S.phase==='end') showOverlay('end');
  else if(S.paused) showOverlay('pause');
  else hideOverlay();
  resize(); renderLever();
  window.cabBooted=true; // index.html 的載入檢查用
  document.getElementById('loading').classList.remove('failed');
  document.getElementById('ldFail')?.setAttribute('hidden','');
  document.getElementById('loading').hidden=true;
  if(OG_MODE || S.phase!=='title') prepareCab().then(()=>R3?.prepareView?.());
  else if(new URLSearchParams(location.search).get('zero')==='1' && $('ovExpress')) zeroTrain.open(new URLSearchParams(location.search).get('endless')==='1');
  else if(autoTut && ROUTE.key==='hualien') startTutorial();
  requestAnimationFrame(t=>{ last=t; frame(t); });
}

function loadEngine(){
  return new Promise(resolve=>{
    const script=document.createElement('script');
    script.fetchPriority='low';
    script.src=document.getElementById('engineSrc').href;
    script.onload=script.onerror=()=>resolve();
    document.head.appendChild(script);
  });
}
// Keep the valley's station and track builders off the front page until
// departure. Download in parallel, execute in order and retry failed files
// individually so that a retry never redeclares a loaded global constant.
const valleyScripts=new Map();
function loadValley(){
  return Promise.all(['yilan','yilan-landmarks','yilan-plain','north-track','valley-track',
    'north-stations','huabei-stations','valley-stations','north-river','valley-river','north','valley'
  ].map(key=>{
    if(!valleyScripts.has(key))valleyScripts.set(key,new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.async=false;
      const rev=key==='valley'?'2027010218':['valley-stations','valley-river'].includes(key)?'2027010211':'2026123173';
      script.src=new URL('js/'+key+'.js?v='+rev,siteRoot);
      script.onload=resolve;
      script.onerror=()=>{valleyScripts.delete(key);reject(new Error('Missing scenery: '+key))};
      document.head.appendChild(script);
    }));
    return valleyScripts.get(key);
  }));
}
let loadingCab=false, engineReady=loadEngine();
async function prepareCab(approach){
  loadingCab=true;
  const TIPS=[L('停車誤差 3 m 內可以蓋到車站紀念章','Stop within 3 m to collect the station stamp','誤差 3 m 以内で駅スタンプ獲得'),
    ATC?L('看車內 ATC 速限，顯示提高後再加速','Accelerate only when the cab ATC limit rises.','車内のATC速度が上がってから加速します。'):ROUTE.mrt?L('確認車門關閉即可起步，行駛時看車內 ATP 速限','Depart once the doors close. Follow the ATP speed in the cab.','ドアが閉まれば発車できます。車内のATP制限速度に従いましょう。'):TRA_LINE?traLimitTip:L('速限要等整列車尾端通過才解除','A limit ends only when the rear of the train has passed','制限は最後尾が抜けるまで続きます'),
    TRAIN.master?metroControls.note():L('雨天軌道濕滑，起步用 P2–P3 比較不會空轉','On wet rails, start with P2–P3 to avoid wheel slip','雨の日は P2–P3 で起動すると空転しにくい'),
    !WHISTLES.length?L('確認目前速限提高後再加速','Wait for the speed limit to rise before accelerating.','車内の制限速度が上がってから加速しましょう。'):L('平交道前的鳴笛標過後按 H 鳴笛有加分','Sound the horn after the whistle board for a bonus','汽笛標識の後で警笛を鳴らすと加点'),
    L('專業模式拿到好成績可以解鎖新車種','Good results in Pro mode unlock new trains','上級モードの好成績で新車両が解除されます')];
  const ld=document.getElementById('loading'), tip=document.getElementById('ldTip');
  if(ld){ ld.querySelector('.ld-title').textContent=ROUTE.title; tip.textContent=approach?hsrApproach.brief(approach):TIPS[(Math.random()*TIPS.length)|0]; }
  const stages=[
    L('載入路線地圖與列車','Loading map and train','路線図と車両を読み込み中'),
    L('繪製沿線地形','Drawing the landscape','沿線の地形を描画中'),
    L('鋪設軌道與架線','Building tracks and wires','線路と架線を設置中'),
    L('設置車站與號誌','Placing stations and signals','駅と信号を配置中'),
    L('組裝列車','Assembling trains','車両を組み立て中'),
    L('設定駕駛台與燈光','Setting up the cab and lights','運転台と照明を準備中'),
    L('計算視野與光影','Preparing visible surfaces','視界と光を調整中'),
    L('載入可見材質','Uploading textures','テクスチャを転送中'),
    L('繪製第一個畫面','Drawing the first frame','最初の画面を描画中')
  ];
  // The last three stages depend on the camera the player selected.
  // Only a completed WebGL draw earns 100%.
  const bounds=[4,12,22,36,50,58,64,84,95,100];
  const bar=ld.querySelector('.ld-bar');
  let step=ld.querySelector('.ld-step');
  if(!step){
    step=document.createElement('div');step.className='ld-step';
    bar.before(step);
    const route=document.createElement('div');
    route.className='ld-route';
    route.setAttribute('aria-hidden','true');
    route.append(document.createElement('i'));
    ld.querySelector('.ld-in').prepend(route);
  }
  bar.setAttribute('role','progressbar');
  bar.setAttribute('aria-label',L('載入進度','Loading progress','読み込みの進捗'));
  let shown=-1,sliceStart=performance.now();
  const progress=value=>{
    bar.setAttribute('aria-valuenow',Math.floor(value));
    bar.style.setProperty('--progress',value+'%');
  };
  const stage=(i,part=0)=>{
    if(shown!==i){
      step.textContent=(i+1)+' / '+stages.length+'　'+stages[i];
      shown=i;
    }
    progress(bounds[i]+part*(bounds[i+1]-bounds[i]));
  };
  // Always paint a new stage. Within one stage only yield once its work
  // has used the frame budget. No timer pads a fast device's loading time.
  const paint=(i,part=0)=>{
    if(i===shown&&performance.now()-sliceStart<12)return;
    stage(i,part);
    return new Promise(resolve=>requestAnimationFrame(()=>setTimeout(()=>{
      sliceStart=performance.now();
      resolve();
    },0)));
  };
  stage(0);
  const slow=setTimeout(()=>{tip.textContent=L('連線較慢，仍在讀取這條路線的檔案。','Still downloading this route. Your connection may be slow.','路線データの読み込みに時間がかかっています。');},5500);
  ld.classList.add('preparing');ld.hidden=false;
  if(curOv==='title') ov.inert=true;
  // 3D 招牌是畫在 canvas 上的，要先把會用到的中文字形載入，不然會用到系統字型而跑版
  const glyphs=STATIONS.map(s=>s.name+s.en).join('')+Object.values(SIGHTS).flat().join('')+'開車站鳴◀▶→‰L0123456789.';
  const fl=document.fonts ? Promise.all(['700 100px "Noto Sans TC"','500 30px "Noto Sans TC"'].map(f=>document.fonts.load(f,glyphs))).then(()=>document.fonts.ready) : Promise.resolve();
  let filesReady=false;
  // 模型檔一直沒回應時也要結束等待，不能停在載入畫面
  const inTime=p=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('Cab files timed out')),20000))]);
  try{
    const fontsReady=Promise.race([fl.catch(()=>{}), new Promise(r=>setTimeout(r,2000))]);
    // Only fetch the selected landscape. A slow connection can still start with the built-in scenery.
    const modulePath=VALLEY||THSR||AL||ROUTE.journey?'./hualien.js?v=2027010211':PINGXI?'./pingxi-scene.js?v=2027010206':
      HANEDA||BULLET||JR_CITY?'./tokyo-scene.js?v=2027010102':
      JP||KY||KK?'./coastal-japan.js?v=2027010102':
      TS||AP||ROUTE.metro?'./metro-horizon.js?v=2027010225':null;
    const artReady=modulePath&&(STYLE==='smooth'||PINGXI) ? Promise.race([
      import(modulePath).then(m=>m.prepare()).catch(err=>console.warn('Route artwork unavailable',err)),
      new Promise(resolve=>setTimeout(resolve,6000))
    ]) : null;
    const [[,,buildArt],fleet,,way,,kanto,,stops,,tra]=await Promise.all([
      Promise.race([Promise.all([engineReady,fontsReady,artReady]),new Promise(r=>setTimeout(()=>r([]),12000))]),
      THSR||BULLET?inTime(import('./n700st.js?v=2027010206')):null,
      inTime(loadCoaches()),
      JP?inTime(import('./enoden-way.js?v=2026123162')):null,
      JP?inTime(import('./enoden-desk.js?v=2027010206')).then(m=>{window.buildEnodenDesk=m.buildEnodenDesk;window.drawEnodenFrame=m.drawEnodenFrame;})
        .catch(err=>console.warn('Using the standard desk',err)):null,
      JP||KY||KK?inTime(import('./kanto-way.js?v=2027010206'))
        .catch(err=>console.warn('Using the standard track',err)):null,
      KY||KK?inTime(import('./kanto-desk.js?v=2027010206')).then(m=>{window.buildKantoDesk=m.buildKantoDesk;})
        .catch(err=>console.warn('Using the standard desk',err)):null,
      (KY||KK)&&STYLE!=='block'?inTime(import('./kanto-stops.js?v=2027010102'))
        .catch(err=>console.warn('Using the standard station signs',err)):null,
      VALLEY?inTime(loadValley()):null,
      TRA_LINE&&STYLE!=='block'?Promise.race([
        import('./tra-wayside.js?v=2027010218').catch(err=>console.warn('Using standard signals',err)),
        new Promise(resolve=>setTimeout(resolve,4500))
      ]):null,
    ]);
    clearTimeout(slow);
    filesReady=true;
    if(window.THREE){
      await paint(1);
      await init3D(buildArt,fleet,way,kanto,stops,paint,tra);
    }
  }catch(err){ console.error(err); R3=null; }
  clearTimeout(slow);
  loadingCab=false;
  ov.inert=false;
  // Resolve after the first actual draw, including in a passenger or cinema view.
  if(R3){
    R3.onFirstFrame=()=>{
      progress(100);
      ld.hidden=true;
      ld.classList.remove('preparing');
    };
    R3.prepareView=async()=>{
      R3.prepareView=null;
      loadingCab=true;
      try{
        await paint(6);
        await prepareFirstFrame(paint);
      }catch(error){
        // The lobby is already closed. Offer a working retry in the loader.
        console.error(error);
        R3=null;
        S.paused=true;
        ld.classList.remove('preparing');
        ld.classList.add('failed');
        const fail=$('ldFail');
        fail.querySelector('p').textContent=L('無法繪製第一個畫面，請重新載入。','Could not draw the first frame. Please reload.','最初の画面を描画できませんでした。再読み込みしてください。');
        fail.hidden=false;
        fail.querySelector('button').focus();
      }finally{
        loadingCab=false;
      }
    };
  }
  else {
    ld.hidden=true;
    ld.classList.remove('preparing');
    const msg=!filesReady
      ? L('有檔案沒有載入，請確認網路後重新整理頁面。','Some files did not load. Check your connection and reload the page.','一部のファイルを読み込めませんでした。接続を確認して再読み込みしてください。')
      : window.THREE
      ? L('無法啟動 3D 畫面，請確認瀏覽器支援 WebGL。','3D is unavailable. Check WebGL support in your browser.','3Dを起動できません。WebGL の設定をご確認ください。')
      : L('3D 引擎載入失敗，請確認網路後重試。','The 3D engine could not load. Check your connection and try again.','3Dエンジンを読み込めません。接続を確認して再試行してください。');
    const error=document.getElementById('cabError');
    if(error){
      error.hidden=false;error.textContent=msg+' ';
      const retry=document.createElement('button');
      retry.className='btn';retry.type='button';retry.textContent=L('重新載入','Reload','再読み込み');
      retry.onclick=()=>location.reload();error.append(retry);
      error.scrollIntoView({block:'nearest'});
    }
    if(!window.THREE) engineReady=loadEngine();
  }
  return !!R3;
}
boot({});
if(!ROUTE.metro){
  const query=new URLSearchParams(location.search);
  if(query.get('duty')==='today')openLobbyDialog('book');
  else if(query.has('badges')&&!query.has('live')){
    openLobbyDialog('collect',1);
    const group=query.get('badges'),filter=group==='funny'?4:group==='routes'?5:0;
    if(filter)$('lobbyPanel').querySelector('[data-badges="'+filter+'"]').click();
  }
}
if(typeof startLiveLink==='function')startLiveLink();

/* 安裝成 App（PWA）與全螢幕 */
if('serviceWorker' in navigator && location.protocol==='https:') window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); window.__installPrompt=e; const b=document.getElementById('ovInstall'); if(b) b.hidden=false; });
{ const fb=document.getElementById('bFull'); const can=document.fullscreenEnabled||document.webkitFullscreenEnabled;
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  if(fb && can && !standalone){ fb.hidden=false; fb.addEventListener('click',()=>{ const d=document; if(d.fullscreenElement||d.webkitFullscreenElement){ (d.exitFullscreen||d.webkitExitFullscreen).call(d); } else { const el=d.documentElement; (el.requestFullscreen||el.webkitRequestFullscreen).call(el).catch?.(()=>{}); } }); } }
