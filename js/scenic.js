/* A scenic screening uses the same physics, weather, doors and stops as the tour. */
'use strict';
const scenic=(()=>{
  const stage=document.querySelector('.stage');
  const labels=[L('自動運鏡','Auto','自動'),L('前方','Ahead','前方'),L('左窗','Left','左窓'),L('右窗','Right','右窓'),
    L('車外','Exterior','車外'),L('月台','Platform','ホーム'),L('路側','Trackside','沿線'),L('空拍','Aerial','空撮'),L('自由','Free','自由')];
  const angles=THSR?[0,4,1,2,3,5,6,7,8]:[0,1,2,3,4,5,6,7,8],players=new Map();
  const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const allowedWeather=r=>r.envs.filter(k=>ENVS[k]&&envUnlocked(ENVS[k]));
  const chainKey='cinemaNext';
  const lens={yaw:-42,distance:16,height:5,zoom:110};
  let overlay,controls,music,panel,mode=0,sleep,elapsed=0,player=null,opening=false;
  let hooks={},previousWeather,anchor=null,sites,beat=null,cut=0,pending=null;
  function show(){
    if(!S.film)return;
    overlay.classList.remove('quiet');
    clearTimeout(sleep);
    if(S.paused||!panel.hidden)return;
    sleep=setTimeout(()=>{
      if(music.isEditing()||!panel.hidden||document.activeElement?.tagName==='SELECT')return;
      if(controls.matches(':focus-within')&&controls.querySelector(':focus-visible'))return;
      overlay.classList.add('quiet');
    },3400);
  }
  function syncPauseButton(){
    $('filmPause').textContent=S.paused?L('播放','Play','再生'):L('暫停','Pause','一時停止');
  }
  function pause(){
    S.paused=!S.paused;
    music.pause(S.paused);
    hooks.onPause?.(S.paused);
    syncPauseButton();
    show();
  }
  function angle(i){
    mode=i;tilt=0;
    $('filmAngle').textContent=labels[mode];
    $('filmShot').value=String(mode);
    $('filmLens').hidden=mode!==8;
    $('filmAuto').hidden=mode!==0;
    elapsed=0;anchor=beat=null;cut=0;
    show();
  }
  function exit(){
    if(!S.film)return;
    if(hooks.onExit){hooks.onExit();return;}
    $('tourExit').click();
    $('ovFilm')?.focus({preventScroll:true});
  }
  function setPanel(open){
    if(open)music.dismiss();
    panel.hidden=!open;
    $('filmSettings').setAttribute('aria-expanded',String(open));
    overlay.classList.toggle('film-edit',open);
    show();
  }
  function weather(key){
    if(ENV.key===key||!allowedWeather(ROUTE).includes(key))return;
    ENV=ENVS[key];BASE_CLOCK=ENV.clock;applyEnv();
  }
  function syncLeg(){
    if(hooks.replay||!STATIONS[S.next])return;
    const i=S.next-1;
    $('filmStation').value=String(i);
    $('filmLeg').textContent=stName(STATIONS[i])+' — '+stName(STATIONS[S.next]);
    $('filmPrev').disabled=i===0;
    $('filmNextStop').disabled=S.next>=STATIONS.length-1;
  }
  function jump(i,site){
    if(hooks.replay||!STATIONS[i]||!STATIONS[i+1])return;
    const st=STATIONS[i],paused=S.paused;
    // Only start between stations for an explicitly requested trackside view.
    const pos=site?.view?.at??(site?Math.max(st.pos,site.pos-95):st.pos);
    // A seek stays on the same departure, including its weather at Zhushan.
    const sunrise=S.sunrise;
    S=fresh();
    S.sunrise=sunrise;
    Object.assign(S,{film:true,filmOrigin:site?.name||stName(st),excerpt:true,paused,phase:'run',tour:true,next:i+1,t:st.dep,pos,lead:null,sig:signalAhead(pos,null)});
    tourSeen={};beginService({mode:'tour'});driveStart();extrasStart();
    if(site){
      S.v=Math.min(currentLimit()*.22,Math.sqrt((STATIONS[i+1].pos-pos)*.58),22);
      S.depOK=true;S.depHold=0;S.eff=S.notch=0;
      S.t+=(STATIONS[i+1].arr-st.dep)*(pos-st.pos)/(STATIONS[i+1].pos-st.pos);
      angle(site.view?.mode??6);
      // Start on the selected window, even when the film is paused. A short
      // river crossing can disappear before the normal camera pan completes.
      if(site.view)R3x.yaw=R3x.yawT=mode===2?-1.31:mode===3?1.31:0;
    }
    anchor=site||null;elapsed=0;
    syncLeg();
    show();
  }
  function initPanel(){
    const station=document.createElement('select');
    station.id='filmStation';station.setAttribute('aria-label',L('從哪站觀賞','Start from station','開始駅'));
    STATIONS.slice(0,-1).forEach((st,i)=>station.add(new Option(stName(st),i)));
    station.onchange=()=>jump(+station.value);
    panel=document.createElement('aside');
    panel.className='film-director';panel.id='filmDirector';panel.hidden=true;
    const heading=L('放映設定','Screening','上映設定');
    panel.setAttribute('aria-label',heading);
    panel.innerHTML=`
      <div class="film-director-title"><b>${heading}</b><button type="button" id="filmDone">${L('完成','Done','完了')}</button></div>
      <label>${L('鏡位','Camera','カメラ')}<select id="filmShot"></select></label>
      <div id="filmLens"></div>
      <div id="filmAuto">
        <label><input type="checkbox" id="filmSync">${L('跟著配樂切鏡','Cut to music','音楽に合わせる')}</label>
        <div id="filmTempo"><label>BPM <input type="number" id="filmBpm" min="50" max="220" value="100"></label>
          <button type="button" id="filmBeat">${L('對齊重拍','Set downbeat','拍を合わせる')}</button>
        </div>
        <small id="filmSyncHint"></small>
      </div>
      <div id="filmTrip">
        <div id="filmLeg" role="status"></div>
        <div id="filmSeek" role="group" aria-label="${L('切換區間','Change section','区間を選ぶ')}">
          <button type="button" id="filmPrev">${L('上一段','Previous','前の区間')}</button>
          <button type="button" id="filmRestart">${L('重播這段','Restart','区間再生')}</button>
          <button type="button" id="filmNextStop">${L('下一段','Next','次の区間')}</button>
        </div>
        <label id="filmFrom">${L('出發站','Start at','出発駅')}</label>
        <label>${L('沿線景點','Scenic spots','沿線の見どころ')}<select id="filmSite"></select></label>
        <label>${L('時段與天氣','Time & weather','時間・天候')}<select id="filmWeather"></select></label>
        <label><input type="checkbox" id="filmLoop">${L('連續放映','Play next route','連続上映')}</label>
        <div id="filmQueue" hidden>
          <label>${L('下一條','Next route','次の路線')}<select id="filmNext"></select></label>
          <label><input type="checkbox" id="filmRotate" checked>${L('每條路線換個天色','Vary weather by route','路線ごとに天候を変更')}</label>
          <small>${L('換線後需重新選擇 YouTube。','Select YouTube again on the next route.','路線変更後は YouTube を再選択してください。')}</small>
          <button type="button" id="filmSkip">${L('現在換線','Play next now','今すぐ次へ')}</button>
        </div>
        <small role="status" id="filmError"></small>
      </div>`;
    overlay.append(panel);
    if(THSR){controls.prepend(station);$('filmFrom').hidden=true;}
    else $('filmFrom').append(station);
    $('filmSettings').onclick=()=>setPanel(panel.hidden);
    $('filmDone').onclick=()=>{setPanel(false);$('filmSettings').focus({preventScroll:true});};
    $('filmMusic').addEventListener('click',()=>setPanel(false));
    angles.forEach(i=>$('filmShot').add(new Option(labels[i],i)));
    $('filmShot').onchange=e=>angle(+e.target.value);
    for(const [key,name,min,max,unit] of [
      ['yaw',L('方位','Orbit','角度'),-180,180,'°'],['distance',L('距離','Distance','距離'),5,68,' m'],
      ['height',L('高度','Height','高さ'),2,46,' m'],['zoom',L('焦距','Zoom','ズーム'),65,280,'%']
    ]){
      const row=document.createElement('label'),input=document.createElement('input'),value=document.createElement('output');
      Object.assign(input,{type:'range',min,max,value:lens[key],id:'film-'+key});
      input.oninput=()=>{lens[key]=+input.value;value.textContent=lens[key]+unit;};
      input.oninput();row.append(name,input,value);$('filmLens').append(row);
    }
    $('filmSync').onchange=()=>{
      beat=null;cut=0;
      $('filmTempo').hidden=!$('filmSync').checked;
      $('filmSyncHint').textContent=quiet()?L('已開啟減少動態效果。','Reduced motion is on.','視差効果を減らす設定です。'):
        $('filmSync').checked?L('以播放時間與 BPM 估算，每 16 拍換鏡。','Cuts every 16 beats using playback time and BPM.','再生時間と BPM から 16 拍ごとに切替。'):'';
    };
    $('filmBpm').onchange=e=>{
      const bpm=clamp(Math.round(+e.target.value),50,220);
      e.target.value=bpm;
      if(beat){beat.bpm=bpm;beat.phrase=null;}
    };
    $('filmBeat').onclick=()=>{
      const now=music.clock();
      if(now)beat={id:now.id,bpm:+$('filmBpm').value,offset:now.time,phrase:0,last:now.time};
      $('filmSyncHint').textContent=now?L('已設為第一拍。','Downbeat set.','拍を合わせました。'):L('先播放原聲或 YouTube。','Play a score or YouTube first.','先に音楽を再生してください。');
    };
    $('filmPrev').onclick=()=>jump(S.next-2);
    $('filmRestart').onclick=()=>jump(S.next-1);
    $('filmNextStop').onclick=()=>jump(S.next);
    $('filmSite').onchange=e=>{
      if(e.target.value==='')return;
      const site=sites[+e.target.value];
      if(site)jump(STATIONS.findIndex(st=>st.pos>(site.view?.at??site.pos))-1,site);
      e.target.selectedIndex=0;setPanel(false);
    };
    $('filmWeather').onchange=e=>weather(e.target.value);
    ROUTE_KEYS.forEach(k=>$('filmNext').add(new Option(ROUTES[k].name,k)));
    $('filmLoop').onchange=e=>{$('filmQueue').hidden=!e.target.checked;if(e.target.checked)panel.scrollTop=panel.scrollHeight;};
    $('filmSkip').onclick=()=>advance();
  }
  function init(){
    overlay=document.createElement('div');
    overlay.className='scenic';overlay.hidden=true;
    overlay.innerHTML=`<a class="film-mark" href="${LANG_PATH[LANG]}">SecTools.tw</a>
      <div class="film-ctrl"><button type="button" id="filmPause"></button>
      <button type="button" id="filmAngle" title="${L('切換鏡位','Change camera','カメラ切替')}"></button>
      <button type="button" id="filmRate">1×</button>
      <button type="button" id="filmSettings" aria-expanded="false" aria-controls="filmDirector">${L('設定','Settings','設定')}</button>
      <button type="button" id="filmPhoto" aria-label="${L('拍照','Take photo','撮影')}" title="${L('拍照','Take photo','撮影')}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="19" height="19" aria-hidden="true"><path d="M4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>
      </button>
      <button type="button" id="filmExit">${L('離開','Exit','終了')}</button></div>
      <div class="film-info"><b>${ROUTE.name}</b><span id="filmTo"></span></div>`;
    stage.append(overlay);
    controls=overlay.querySelector('.film-ctrl');
    music=createScenicMusic(overlay,controls,show);
    initPanel();
    $('filmPause').onclick=pause;
    $('filmRate').onclick=()=>{
      tourSpeed=tourSpeed===1?2:tourSpeed===2?4:1;
      $('filmRate').textContent=tourSpeed+'×';
      hooks.onRate?.(tourSpeed);
    };
    $('filmPhoto').onclick=()=>{setPanel(false);openPhoto();};
    $('filmExit').onclick=exit;
    $('filmAngle').onclick=()=>angle(angles[(angles.indexOf(mode)+1)%angles.length]);
    overlay.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')show();});
    overlay.addEventListener('pointerdown',show);
    window.addEventListener('resize',show);
    overlay.addEventListener('focusin',show);
    overlay.addEventListener('focusout',()=>{if(S.film)show();});
    overlay.addEventListener('click',e=>{if(e.target===overlay)setPanel(false);show();});
    window.addEventListener('keydown',e=>{
      if(!S.film||e.ctrlKey||e.metaKey||e.altKey||$('photoModal'))return;
      e.stopImmediatePropagation();show();
      if(e.key==='Escape'&&e.repeat){e.preventDefault();return;}
      if(e.key==='Escape'&&music.dismiss()){e.preventDefault();return;}
      if(e.key==='Escape'&&!panel.hidden){e.preventDefault();$('filmDone').click();return;}
      if(e.target.closest?.('.run-reel')){
        if(e.key==='Escape'){e.preventDefault();exit();}
        if(e.key===' '){e.preventDefault();if(!e.repeat)pause();}
        return;
      }
      if(e.target.closest?.('input,textarea'))return;
      if(e.key==='Tab'||e.target.tagName==='SELECT'||(e.target.closest?.('button,a')&&['Enter',' '].includes(e.key)))return;
      e.preventDefault();
      if(e.repeat)return;
      if(e.key==='Escape')exit();
      if(e.key===' '||e.key.toLowerCase()==='p')pause();
      if(e.key==='ArrowLeft')angle(2);
      if(e.key==='ArrowRight')angle(3);
      if(e.key==='ArrowUp')angle(1);
      if(e.key==='ArrowDown')angle(4);
      if(e.key.toLowerCase()==='a')angle(0);
      if(e.key.toLowerCase()==='k')$('filmPhoto').click();
    },true);
  }
  // Route scripts use a different track, stations and world origin per page.
  // One consumable ticket carries only the settings for the selected next leg.
  function advance(){
    if(!S.film||hooks.replay||!$('filmLoop').checked)return false;
    const route=$('filmNext').value;
    if(!ROUTE_KEYS.includes(route))return false;
    const rotate=$('filmRotate').checked;
    const weatherKeys=allowedWeather(ROUTES[route]);
    const current=weatherKeys.indexOf(ENV.key);
    const nextWeather=weatherKeys[rotate?(current+1)%weatherKeys.length:Math.max(0,current)];
    const ticket={route,rotate,weather:nextWeather,expires:Date.now()+60000,mode,rate:tourSpeed,
      score:music.snapshot(),sync:$('filmSync').checked,lens};
    try{
      sessionStorage.setItem(chainKey,JSON.stringify(ticket));
      const url=new URL(lobbyURL(LANG,route),location.href);
      url.searchParams.set('cinema','1');
      location.replace(url.href);
      S.paused=true;S.phase='end';
      return true;
    }catch{
      $('filmError').textContent=L('瀏覽器無法儲存連播設定。','Session storage unavailable.','連続上映の設定を保存できません。');
      return false;
    }
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const url=new URL(location.href);
    if(url.searchParams.get('cinema')!=='1')return;
    try{
      const ticket=JSON.parse(sessionStorage.getItem(chainKey));
      sessionStorage.removeItem(chainKey);
      url.searchParams.delete('cinema');
      history.replaceState(history.state,'',url.href);
      if(ticket?.route!==ROUTE.key||!Number.isFinite(ticket.expires)||Date.now()>ticket.expires)return;
      pending=ticket;
      startTour(false,true).finally(()=>{pending=null;});
    }catch{pending=null;}
  });
  function begin(options={}){
    if(!overlay)init();
    S.film=true;hooks=options;opening=true;previousWeather=ENV;
    document.body.classList.add('screening');
    overlay.hidden=false;
    player=players.get(TRAIN.key);
    const ticket=hooks.replay?null:pending;
    if(ticket){
      weather(ticket.weather);
      if([1,2,4].includes(ticket.rate))tourSpeed=ticket.rate;
      for(const input of $('filmLens').querySelectorAll('input')){
        const v=ticket.lens?.[input.id.slice(5)];
        if(Number.isFinite(v)){input.value=v;input.oninput();}
      }
      music.restore(ticket.score);
    }
    $('filmRate').textContent=tourSpeed+'×';
    syncPauseButton();
    $('filmTrip').hidden=$('filmStation').hidden=!!hooks.replay;
    syncLeg();
    panel.scrollTop=0;
    $('filmSync').checked=!quiet()&&ticket?.sync!==false;
    $('filmSync').disabled=quiet();
    $('filmSync').onchange();
    $('filmWeather').replaceChildren();
    allowedWeather(ROUTE).forEach(k=>$('filmWeather').add(new Option(ENVS[k].name,k)));
    $('filmWeather').value=ENV.key;
    $('filmNext').value=ROUTE_KEYS[(ROUTE_KEYS.indexOf(ROUTE.key)+1)%ROUTE_KEYS.length];
    $('filmLoop').checked=!!ticket;$('filmQueue').hidden=!ticket;
    $('filmRotate').checked=ticket?.rotate!==false;
    $('filmError').textContent='';
    sites=CROSSINGS.map(pos=>({pos,crossing:true,name:L('平交道','Crossing','踏切')+' · '+(pos/1000).toFixed(2)+' km'}));
    for(const [pos,side,name,,shot] of TOUR_POI[ROUTE.key]||[]){
      if(pos<=0||pos>=END)continue;
      // The default 95 m run-up is inside the tunnel at Houtong.
      let view=null;
      if(shot?.at>0&&shot.at<END){
        if(lineCameras)view={...shot,mode:shot.lens?6:side==='L'?2:side==='R'?3:1};
        else if(R3x.tokyoArt||R3x.coastArt)view=shot;
      }
      const existing=sites.find(p=>Math.abs(p.pos-pos)<15);
      if(existing)Object.assign(existing,{name,view});
      else sites.push({pos,side,name,view});
    }
    // A second composition at this crossing uses the same landmark for
    // photo collection. It does not add a duplicate passenger announcement.
    if(JR_CITY&&R3x.tokyoArt)sites.push({pos:765,side:'L',view:{at:763,mode:6},
      name:L('從竜閑櫻橋看列車過河','Trains from Ryukan Sakura Bridge','竜閑さくら橋から見る列車')});
    if(!sites.length)sites.push({pos:END/2,name:L('路線中點','Midpoint','中間地点')});
    sites.sort((a,b)=>a.pos-b.pos);
    $('filmSite').replaceChildren(new Option(L('選擇景點','Pick a location','場所を選択'),''));
    sites.forEach((site,i)=>$('filmSite').add(new Option(site.name,i)));
    overlay.querySelector('.film-info b').textContent=TRAIN.name.startsWith(ROUTE.name)?TRAIN.name:ROUTE.name+' · '+TRAIN.name;
    for(const child of document.querySelector('.app').children)if(child!==stage&&!child.inert){child.inert=true;child.dataset.filmInert='';}
    const initial=hooks.mode??ticket?.mode;
    angle(angles.includes(initial)?initial:quiet()?1:0);
    resize();
  }
  function end(){
    if(!overlay||overlay.hidden)return;
    setPanel(false);music.end();
    overlay.hidden=true;clearTimeout(sleep);
    document.body.classList.remove('screening');
    document.querySelectorAll('.app > [data-film-inert]').forEach(x=>{x.inert=false;delete x.dataset.filmInert;});
    S.film=false;S.paused=false;hooks={};anchor=beat=null;
    if(ENV!==previousWeather){
      ENV=previousWeather;BASE_CLOCK=ENV.clock;buildSchedule(DIFF.timeK,TRAIN,ENV);applyEnv();
    }
    if(R3?.cam&&R3.cam.zoom!==1){R3.cam.zoom=1;R3.cam.updateProjectionMatrix();}
    if(player)player.forEach(g=>g.visible=false);
    for(const board of R3?.stopBoards||[])for(const child of board.parent.children)child.visible=true;
    R3x.yaw=R3x.yawT=0;
    resize();
  }
  // Hold framing across pauses, seeks and buffering. Only automatic shots cut
  // to music, in four-bar phrases with a minimum gap after each cut.
  function rhythm(atStation,underground){
    if(mode||quiet()||!$('filmSync').checked)return 0;
    const now=music.clock();
    if(!now){
      if(!music.active())beat=null;
      return beat?beat.shot||1:0;
    }
    if(beat?.id!==now.id){
      beat={id:now.id,offset:0,bpm:now.bpm,last:now.time,phrase:null};
      $('filmBpm').value=now.bpm;cut=0;
    }
    const phrase=Math.floor((now.time-beat.offset)*beat.bpm/960);
    if(beat.phrase!==null&&phrase===beat.phrase+1&&now.time-beat.last>=4){
      cut++;beat.last=now.time;anchor=null;
      beat.shot=atStation?(cut%2?5:4):underground?(cut%2?4:1):[1,4,2,7,1,6,3,4][cut%8];
    }
    if(now.time<beat.last||Math.abs(phrase-beat.phrase)>1)beat.last=now.time;
    beat.phrase=phrase;
    return beat.shot||1;
  }
  function inTunnel(pos){
    if(THSR)return R3x.highSpeed.inside(pos);
    if(HANEDA)return airportTunnel(pos);
    if(PINGXI||SHENAO||lineCameras)return railTunnel(pos);
    if(AP)return pos>4500;
    return ROUTE.metro&&R3x.tubes.some(([a,b])=>pos>=a&&pos<=b);
  }
  // Keep the tripod in world coordinates while the train rolls past. Far
  // from a platform, follow the locomotive until a platform comes into view.
  function tripod(shot,station){
    if(shot===5){
      if(S.pos<station.pos-115||S.pos>station.pos+TRAIN_LEN+25)return null;
      // Move behind both stopping boards, below the timber rafters.
      if(AL)return {pos:station.pos+.28,lat:-3.83,height:PT+2.61};
      return {pos:station.pos+4,lat:(platformRight(station)?1:-1)*3.1,height:2.85};
    }
    if(JP&&S.pos>=ROUTE.seasideCrossing-58&&S.pos<=ROUTE.seasideCrossing+TRAIN_LEN+24){
      anchor=sites.find(p=>p.pos===ROUTE.seasideCrossing);
      return {pos:ROUTE.seasideCrossing+1.75,lat:20.6,height:4.55,seaside:true};
    }
    if(JR_CITY&&R3x.tokyoArt&&S.pos>=725&&S.pos<=765+TRAIN_LEN+15){
      anchor=sites.find(p=>p.pos===765&&p.view?.mode===6);
      return {pos:781,lat:-24.31,height:.26,sotobori:true};
    }
    if(!anchor||S.pos>anchor.pos+TRAIN_LEN+36||S.pos<anchor.pos-190){
      anchor=sites.find(site=>site.pos>S.pos+15&&site.pos<S.pos+165)||
        {pos:S.pos+clamp(S.v*4,28,155)};
    }
    const side=anchor.side==='R'?1:-1;
    if(anchor.crossing)return {pos:anchor.pos-1,lat:-7.5,height:2.25};
    if(inTunnel(anchor.pos))return {pos:anchor.pos,lat:-2.45,height:2.55};
    return {pos:anchor.pos,lat:side*(AL?7:15),height:AL?6:10};
  }
  function outside(camera,shot,station,underground,framing){
    if(!player){player=R3.makeTrain(TRAIN.key);players.set(TRAIN.key,player);}
    if(player[0].userData.stack){
      let steam=player[0].getObjectByName('stack-steam');
      if(!steam){
        steam=trainSteam(THREE,player[0]);player[0].add(steam);
      }
      steam.visible=!quiet()&&!underground;
      const u=steam.material.uniforms;
      u.clock.value=S.t%100;u.speed.value=clamp(S.v,0,14);
      u.level.value=clamp(R3.hemi.intensity,.22,1);
    }
    const fixed=!framing&&(shot===5||shot===6)&&tripod(shot,station);
    let lat,advance,behind,height,aim=AL?1.65:2.25,zoom=1;
    let aimX=0;
    if(framing){
      const [ds,x,h,ts,tx,th,fov]=framing.lens;
      lat=x;advance=framing.at+ds-S.pos;height=h;
      behind=S.pos-framing.at-ts;aimX=tx;aim=th;
      const portrait=Math.max(1,1.27/camera.aspect);
      zoom=Math.tan(camera.fov*Math.PI/360)/(Math.tan(fov*Math.PI/360)*portrait);
    }else if(fixed){
      lat=fixed.lat;advance=fixed.pos-S.pos;height=fixed.height;
      if(JR_CITY&&Math.abs(fixed.pos-765)<23)height=Math.min(height,6.2);
      behind=clamp(S.pos-fixed.pos,4,Math.max(5,TRAIN_LEN-5));
      // Track the nose on approach, ease the pan as the train fills the shot.
      zoom=1+clamp((Math.abs(advance+behind)-12)/42,0,2.25);
      // Hold a single hillside composition as the train crosses the road.
      if(fixed.seaside){behind=-advance+1.75;aim=2.53;zoom=1.12;}
      if(fixed.sotobori){
        behind=S.pos-761;aim=-.53;
        zoom=camera.aspect<1?1.28:1.04;
      }
    }else if(shot===8){
      const a=lens.yaw*Math.PI/180;
      lat=Math.sin(a)*lens.distance;advance=Math.cos(a)*lens.distance-5;
      height=lens.height;behind=5;zoom=lens.zoom/100;
      if(underground){
        // Confine the lens to the tube and stay outside the carriage.
        lat=(lat<0?-1:1)*clamp(Math.abs(lat),2.1,2.6);
        advance=Math.max(3,advance);height=Math.min(4.4,height);
      }else if(Math.abs(lat)<2.2&&advance<1&&advance>-TRAIN_LEN)height=Math.max(5.2,height);
    }else if(shot===7&&!underground&&!inTunnel(S.pos+70)&&!inTunnel(S.pos-75)){
      const span=clamp(TRAIN_LEN*.4,17,60);
      lat=-span*.78;advance=span*.9;behind=span*.62;height=12+span*.27;aim=3;
      // Look out to sea from above the residential side, and keep the lens
      // over the tracks on tightly built streets instead of inside a tower.
      if(SHENAO&&S.pos>4440){
        lat=20;advance=15;behind=11;height=15;aim=6;
      }else if(PINGXI){
        // Stay clear of the wooded banks. Both decks share the frame at Shifen.
        const crossing=smooth(4810,4890,S.pos)*(1-smooth(4970,5050,S.pos));
        lat=3+crossing*5;advance=24;behind=12;height=16+crossing*3;aim=1.6;
      }else if(ROUTE.mountain||AL&&!ROUTE.journey){
        lat=6;advance=20;behind=16;height=16;aim=3;
      }else if(JP){
        const overBeach=S.pos>1370&&S.pos<2650;
        lat=overBeach?7:9.5;advance=18;behind=12;height=overBeach?14:16.5;aim=3.4;
      }else if(ROUTE.key==='keikyu'){
        lat=-6.3;advance=17;behind=13;height=14;aim=4;
      }else if(KY){
        lat=-24;advance=33;behind=20;height=19;aim=3.8;
      }else if(ROUTE.key==='chuo'&&S.pos>2150&&S.pos<2350){
        lat=-16;advance=37;behind=8;height=24;aim=2;
      }else if(JR_CITY||BULLET||HANEDA){
        lat=HANEDA?-8:12;advance=24;behind=16;height=17;aim=4;
        if(JR_CITY){
          // Descend beside the train *before* the lens reaches the expressway.
          // Hold below its beams until the line of sight clears the far edge.
          const under=smooth(639,718,S.pos)*(1-smooth(800,870,S.pos));
          height-=10.6*under;advance-=7*under;aim-=1.6*under;
        }
      }
      zoom=1+clamp((1.1-camera.aspect)*.5,0,.35);
    }else{
      const across=THSR&&!quiet()&&!underground&&!inTunnel(S.pos+160)&&!inTunnel(S.pos-160)&&
        Math.abs(station.pos-S.pos)>480&&!R3.streams.some(t=>t.front>S.pos-440&&t.front<S.pos+190);
      if(across){
        lat=6.82;advance=6.7;behind=7.2;height=3.7;
      }else{
        const platform=quiet()?0:1-smooth(6,22,Math.abs(station.pos-S.pos));
        lat=THSR?-2.8-platform*2.15:underground?-2.3:AL?-2.8:-3.24;
        advance=THSR?5.3:4.6;behind=THSR?6.1:3.2;height=AL?2.7:3.27;aim=AL?1.7:2.36;
        // Keep the camera inside the catenary supports beside the viaduct.
        if(BULLET)lat=-2.72;
        if(KY){
          // Ease inside the Arakawa arch hangers before the lens reaches them.
          const lensPos=S.pos+advance;
          lat+=1.04*smooth(855,889,lensPos)*(1-smooth(1031,1065,lensPos));
        }
      }
      zoom=1+clamp((1.34-camera.aspect)*.39,0,.29);
    }
    if(AL&&routeTubes?.length&&inTunnel(S.pos+advance)){
      lat=(lat<0?-1:1)*clamp(Math.abs(lat),1.9,2.25);
      height=Math.min(3.5,height);
    }
    const center=fr(S.pos+advance);
    camera.position.set(center.x+center.rx*lat,center.y+height,center.z+center.rz*lat);
    const target=fr(S.pos-behind);
    camera.lookAt(target.x+target.rx*aimX,target.y+aim,target.z+target.rz*aimX);
    player.forEach((g,i)=>{
      const s=S.pos-(g.userData.center??(i+.5)*R3.LIVERY.len);
      g.visible=true;place(g,s,0,0);
      g.rotation.order='YXZ';
      if(TRAIN.tilt)g.rotation.z=bodyTilt(s);
      g.rotation.x=Math.atan2(visElev(s+10)-visElev(s-10),20);
    });
    R3.glare.visible=false;
    return zoom;
  }
  // Position-based shots keep the landmark in frame at different tour speeds.
  // The normal cycle resumes outside each sequence. Numbers use the lens menu.
  const kanda=ROUTE.tokyoJR?[[565,693,1],[693,747,2,765,-30,elevAt(765)-1],[747,834,6],[834,941,1]]:[];
  const trip=ROUTE.journey;
  // On a scenic approach start the pan before reaching a landmark. Release
  // the camera at its centre rather than trying to look through the rear wall.
  const lineCameras=ROUTE.key==='hualien'||!!trip;
  const cameraLead=42;
  const lineShots=lineCameras?TOUR_POI[ROUTE.key].filter(p=>p[4]).map(([at,side,,,view])=>view.lens?
    [view.at-cameraLead,view.at+68,6]:side==='F'?
    [at-105,at+100,1]:[at-clamp(Math.abs(view.x)*2.8,72,145),at+7,side==='L'?2:3,at,view.x,visElev(at)+view.h]):[];
  const fallback=ROUTE.key==='hualien'||trip?.chain==='yilan'||trip?.chain==='north'?[]:SHENAO?[[810,970,1],[1080,1210,1],[2200,2267,1],[2920,3090,2],
    [3750,3920,7],[4110,4225,2],[4420,4510,1],[4545,4600,2],[4600,4657,7],[4657,END,2]]:ROUTE.journey?
    [[END*.12,END*.17,1],[END*.4,END*.47,ROUTE.coast?3:7],[END*.75,END*.82,3]]:({
    enoden:[[425,530,1],[530,710,2],[710,842,7],[1380,1622,1],[1622,1680,7],[1680,1810,2],
      [1810,1850,1],[1850,1942,6],[1942,2130,1],[2130,2300,7],[2300,2460,2],[2460,2580,1],[3100,3550,1]],
    keiyo:[[690,1100,1],[1100,1620,3,1600,211,49.5],[1620,1790,1],[2280,2550,7],[2590,2790,1],[2790,2970,3,2875,48,4.5],[3690,3970,1],[3970,4370,3]],
    yamanote:[...kanda,[1370,1730,2],[1730,1970,1],[2590,2870,7],[2930,3110,1],[3110,3220,2],[3420,3670,2],[3870,4250,2]],
    chuo:[...kanda,[1610,2210,1],[2210,2310,7],[2310,2700,3],[4380,4730,1],[4730,5370,3],[5370,5525,3,5495,35,elevAt(5495)-4],[5525,5680,1]],
    keikyu:[[170,760,1],[1020,1190,3,1170,48,1.8],[1190,1240,3],[1240,1400,1],[1400,1466,2,1440,-31,elevAt(1440)-.8],[2410,2700,1],[2750,2820,2]],
    haneda:[[200,558,1],[1200,1570,1],[2270,2618,1],[3030,3560,1],[4230,4650,1],[6100,6490,1]],
    shinkansen:[[315,532,3],[600,925,2],[2600,3260,1],[3260,3780,3,3780,254,73],[3780,4350,1],[5590,5850,3,5800,64,8.5],[5970,6430,1]],
    alishan:[[1340,1540,3],[3010,3200,1]],
    tamsui:[[2700,2770,1],[2770,3050,2,3045,-491,13],[3050,3310,2],[4200,4500,2]],
    pingxi:[[4580,4730,3,4690,60,31],[4730,4860,1],[4860,4980,7],
      [5660,6020,1],[6020,6110,3],[6110,6275,1],[6275,6325,2,6293,-51,elevAt(6293)+3.2],
      [11117,11182,2,11172,-10,elevAt(11172)+3.2],[11292,11356,7],[12796,12848,3,12852,19,elevAt(12852)+9],[12848,12887,2,12872,-10,elevAt(12872)+3.2]],
    airport:[[2960,3440,2],[4180,4560,1]],
    thsr:[[38000,39400,3],[97000,98750,2],[218000,219700,3],[271000,272800,2]]
  })[ROUTE.key]||[];
  const takes=lineShots.concat(fallback);
  let tilt=0;
  function view(dt){
    if(!S.film)return;
    const camera=R3.cam;
    if(opening){opening=false;requestAnimationFrame(show);}
    if(!S.paused)elapsed+=Math.min(dt||0,.1);
    const period=elapsed%58;
    const atStation=S.doors||S.v<4||STATIONS[S.next]?.pos-S.pos<130;
    const underground=inTunnel(S.pos);
    const station=STATIONS.reduce((a,b)=>Math.abs(a.pos-S.pos)<Math.abs(b.pos-S.pos)?a:b);
    if(lineCameras&&mode===6&&anchor?.view?.lens&&S.pos>anchor.view.at+TRAIN_LEN+20)angle(0);
    let shot=mode||rhythm(atStation,underground);
    const still=quiet();
    const approach=!S.doors&&((KY||KK)&&S.v>3||JP&&S.pos>=1850&&S.pos<1942||SHENAO&&S.pos>4545||PINGXI&&S.v>1);
    // A planned fly-by inside an underground station stays inside the
    // clear envelope. Never choose the aerial fallback inside a tunnel.
    const boreShot=trip?.network&&underground&&lineShots.find(([a,b,m])=>m===6&&S.pos>=a&&S.pos<b);
    const take=!shot&&!still&&(!underground||boreShot)&&!hooks.replay&&(!atStation||approach||lineCameras&&S.v>1&&!S.doors)&&
      (boreShot||takes.find(([a,b])=>S.pos>=a&&S.pos<b));
    if(take)shot=take[2];
    const framedSite=lineCameras&&shot===6&&(take?sites.find(site=>site.view?.at===take[0]+cameraLead):anchor);
    const framing=framedSite?.view?.lens?framedSite.view:null;
    if(!shot&&!still){
      if(THSR&&isN700ST()&&elapsed<11)shot=4;
      else if(!atStation&&!underground){
        if(period>37&&period<49&&Math.abs(station.pos-S.pos)>300&&!inTunnel(S.pos+470)&&!inTunnel(S.pos-500))shot=7;
        else if(period>=11&&period<20)shot=2;
        else if(period>=26&&period<35)shot=3;
      }
    }
    R3.stopBoards.forEach((board,i)=>{
      const visible=shot<4||Math.abs(STATIONS[i].pos-S.pos)>24;
      for(const child of board.parent.children)child.visible=visible;
    });
    let zoom=1;
    if(shot>=4)zoom=outside(camera,shot,station,underground,framing);
    else if(player&&player[0].visible)player.forEach(g=>g.visible=false);
    if(take&&take.length>3&&camera.aspect<1){
      // A portrait screen otherwise frames mostly sky and the near parapet.
      const lead=smooth(take[0],take[0]+74,S.pos);
      const tail=1-smooth(take[1]-90,take[1],S.pos);
      zoom+=Math.min(.86,(1-camera.aspect)*1.5)*lead*tail;
    }
    if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
    const target=shot===2?-1:shot===3?1:0;
    let next=target*(mode?1.31:1.05),pitch=0;
    if(take&&take.length>3){
      // Aim at the actual world point on a curve. Allow for the two stages
      // of camera easing, especially as a fast train draws level with it.
      const [,,,pos,side,height]=take;
      const g=fr(pos),x=g.x+side*g.rx,z=g.z+side*g.rz;
      const f=fr(S.pos+(S.paused?0:Math.min(36,S.v*.9)));
      const dx=x-f.x,dz=z-f.z;
      next=Math.atan2(dx*f.rx+dz*f.rz,dx*f.dx+dz*f.dz);
      pitch=Math.atan2(height-camera.position.y,Math.hypot(dx,dz))+.027;
    }
    const ease=still||S.paused?1:1-Math.exp(-(dt||0)*1.35);
    R3x.yawT=(R3x.yawT||0)+(next-(R3x.yawT||0))*ease;
    if(still||S.paused)R3x.yaw=R3x.yawT;
    tilt=shot>=4?0:tilt+(pitch-tilt)*ease;
    if(Math.abs(tilt)>.0001)camera.rotateX(tilt);
    const st=STATIONS[S.next];
    if(!st)return;
    const text=framedSite?.name||(shot===6&&anchor?.name?anchor.name:stName(STATIONS[S.next-1])+'　—　'+stName(st));
    if($('filmTo').textContent!==text)$('filmTo').textContent=text;
    if(!hooks.replay&&$('filmStation').value!==String(S.next-1))syncLeg();
  }
  return {begin,end,view,pause,advance};
})();
