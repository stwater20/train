/* The YouTube API and player are only requested after a valid song selection. */
'use strict';

let trainYoutubeApi;
function loadTrainYouTube(){
  if(window.YT?.Player)return Promise.resolve();
  if(trainYoutubeApi)return trainYoutubeApi;
  trainYoutubeApi=new Promise((resolve,reject)=>{
    const script=document.createElement('script'),prior=window.onYouTubeIframeAPIReady;
    const timer=setTimeout(fail,15000);
    function finish(){
      clearTimeout(timer);script.onerror=null;
      if(window.onYouTubeIframeAPIReady===complete)window.onYouTubeIframeAPIReady=prior;
    }
    function complete(){
      finish();resolve();
      if(typeof prior==='function')prior();
    }
    function fail(){
      finish();script.remove();trainYoutubeApi=null;reject(new Error('YouTube unavailable'));
    }
    window.onYouTubeIframeAPIReady=complete;
    script.onerror=fail;script.src='https://www.youtube.com/iframe_api';document.head.append(script);
  });
  return trainYoutubeApi;
}

function createScenicMusic(overlay,controls,show){
  const demo='cg827JeX9ws';
  const scores=[
    ['hills',L('越過山稜','Over the Ridge','山稜を越えて')],
    ['city',L('站前午後','Station Lo-fi','駅前の午後')],
    ['coast',L('海線末班','Coastal Night','海辺の終電')]
  ];
  const audio=new Audio();
  audio.loop=true;audio.preload='none';audio.volume=.45;
  const toggle=document.createElement('button');
  toggle.type='button';toggle.id='filmMusic';toggle.textContent='YouTube';
  toggle.setAttribute('aria-controls','filmMusicEditor');
  toggle.setAttribute('aria-expanded','false');
  toggle.title=L('選擇 YouTube 配樂','Choose a YouTube soundtrack','YouTube の曲を選ぶ');
  toggle.setAttribute('aria-label',toggle.title);
  controls.querySelector('#filmExit').before(toggle);
  const dock=document.createElement('aside');
  dock.className='film-music';dock.hidden=true;dock.setAttribute('aria-label',toggle.title);
  dock.innerHTML=`
    <div class="film-music-heading">
      <b>YouTube</b>
      <button type="button" id="filmMusicStop" hidden>${L('停止配樂','Stop music','音楽を停止')}</button>
      <button type="button" id="filmMusicClose" aria-label="${L('收起選曲','Close picker','選曲を閉じる')}">×</button>
    </div>
    <form id="filmMusicEditor" hidden>
      <div class="film-music-request">
        <input id="filmMusicUrl" type="text" inputmode="url" autocomplete="off" autocapitalize="off"
          spellcheck="false" maxlength="2048" aria-label="${L('YouTube 影片網址','YouTube video URL','YouTube 動画の URL')}"
          placeholder="${L('貼上 YouTube 連結','Paste a YouTube link','YouTube の URL を貼り付け')}">
        <button type="submit" id="filmMusicPlay">${L('播放','Play','再生')}</button>
      </div>
      <button type="button" id="filmMusicDemo"><span>${L('試聽','Try','試聴')}</span> Midnight Drift</button>
      <small>${L('選曲播放後才會連線至 YouTube。','YouTube connects only when you play a video.','再生時のみ YouTube に接続します。')}</small>
      <div class="film-scores">
        <small>${L('鐵道原聲','Rail soundtracks','オリジナル曲')}</small>
        ${scores.map(([id,name])=>`<button type="button" data-score="${id}" aria-pressed="false">${name}</button>`).join('')}
        <input type="range" min="0" max="100" value="45" id="filmScoreVolume" hidden aria-label="${L('配樂音量','Music volume','音楽の音量')}">
      </div>
    </form>
    <div id="filmMusicPlayer" hidden></div>
    <div class="film-music-state" role="status"></div>`;
  overlay.append(dock);
  const editor=dock.querySelector('form'),input=dock.querySelector('input');
  const close=dock.querySelector('#filmMusicClose'),stop=dock.querySelector('#filmMusicStop');
  const video=dock.querySelector('#filmMusicPlayer'),label=dock.querySelector('.film-music-state');
  const title=dock.querySelector('b');
  const volume=dock.querySelector('#filmScoreVolume');
  const presets=dock.querySelectorAll('[data-score]');
  volume.oninput=()=>{audio.volume=Number(volume.value)/100;};
  let score='',videoId='';
  let player,request=0,watchdog,ready=false,paused=false,resume=false;
  function sync(){
    dock.hidden=video.hidden&&editor.hidden;
    close.hidden=editor.hidden;
    stop.hidden=video.hidden&&!score;
    volume.hidden=!score;
    for(const b of presets)b.setAttribute('aria-pressed',String(b.dataset.score===score));
    toggle.setAttribute('aria-expanded',String(!editor.hidden));
    input.removeAttribute('aria-invalid');
    overlay.classList.toggle('music-open',!dock.hidden);
    overlay.classList.toggle('music-playing',!video.hidden);
    toggle.textContent=score?title.textContent:'YouTube';
    toggle.classList.toggle('soundtrack',!!score);
    if(!dock.hidden)show();
  }
  function dismiss(){
    if(editor.hidden)return false;
    editor.hidden=true;
    if(video.hidden)label.textContent='';
    sync();
    toggle.focus({preventScroll:true});
    return true;
  }
  toggle.onclick=()=>{
    if(dismiss())return;
    editor.hidden=false;sync();
    if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  };
  close.onclick=dismiss;
  function parse(value){
    const raw=value.trim();
    const valid=id=>/^[A-Za-z0-9_-]{11}$/.test(id);
    if(valid(raw))return {id:raw,start:0};
    let url;
    try{url=new URL(raw);}catch{return null;}
    if(!['http:','https:'].includes(url.protocol)||url.port||url.username||url.password)return null;
    let id;
    if(url.hostname==='youtu.be')id=url.pathname.match(/^\/([\w-]{11})\/?$/)?.[1];
    else if(/^(?:(?:www|music|m)\.)?youtube\.com$|^(?:www\.)?youtube-nocookie\.com$/.test(url.hostname)){
      id=url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/)?.[1];
    }
    if(!valid(id))return null;
    const time=url.searchParams.get('t')||url.searchParams.get('start')||url.hash.slice(1).replace(/^t=/,'');
    const m=time.match(/^(?:(\d{1,3})h)?(?:(\d{1,5})m)?(?:(\d{1,7})s?)?$/);
    const start=m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):0;
    return {id,start};
  }
  function dispose(){
    request++;clearTimeout(watchdog);
    ready=resume=false;videoId='';
    player?.destroy?.();player=null;
    if(score){
      audio.pause();audio.removeAttribute('src');audio.load();
      score='';
    }
    video.replaceChildren();video.hidden=true;
    title.textContent='YouTube';label.textContent='';
  }
  function end(){
    dispose();editor.hidden=true;input.value='';paused=false;sync();
  }
  stop.onclick=()=>{dispose();editor.hidden=true;sync();toggle.focus({preventScroll:true});};
  const tap=L('請點影片開始播放','Tap the video to play','動画をタップして再生');
  function fail(message,song){
    dispose();editor.hidden=false;label.textContent=message;sync();
    if(song){
      const link=document.createElement('a');
      link.href='https://www.youtube.com/watch?v='+song.id+(song.start?'&t='+song.start+'s':'');
      link.textContent=L('在 YouTube 開啟','Open in YouTube','YouTube で開く');
      link.target='_blank';link.rel='noopener noreferrer';
      label.append(' ',link);
    }
  }
  function resumeScore(){
    const token=request;
    audio.play().catch(err=>{
      if(request===token&&err.name!=='AbortError')fail(L('原聲無法播放，請再試一次。','Please retry playing this soundtrack.','もう一度再生してください。'));
    });
  }
  for(const b of presets)b.onclick=()=>{
    dispose();score=b.dataset.score;
    audio.src='/live/music/'+score+'.mp3';
    title.textContent=b.textContent;editor.hidden=true;sync();
    toggle.focus({preventScroll:true});
    if(!paused)resumeScore();
  };
  async function play(value){
    const song=parse(value);
    if(!song){
      label.textContent=L('請貼上有效的 YouTube 影片網址。','Enter a valid YouTube video URL.','YouTube 動画の URL を確認してください。');
      input.setAttribute('aria-invalid','true');input.focus();return;
    }
    dispose();
    const token=request;
    videoId=song.id;
    title.textContent=song.id===demo?'Midnight Drift':'YouTube';
    label.textContent=L('正在載入 YouTube…','Loading YouTube…','YouTube を読み込み中…');
    editor.hidden=true;video.hidden=false;sync();toggle.focus({preventScroll:true});
    const unavailable=L('無法載入 YouTube，請檢查連線再試。','YouTube could not load. Check your connection and retry.','YouTube を読み込めません。接続をご確認ください。');
    try{
      await loadTrainYouTube();
      if(token!==request)return;
      const mount=document.createElement('div');video.append(mount);
      watchdog=setTimeout(()=>{if(token===request)fail(unavailable,song);},16000);
      player=new YT.Player(mount,{
        width:'100%',height:'100%',videoId:song.id,
        playerVars:{autoplay:0,playsinline:1,controls:1,origin:location.origin,rel:0,start:song.start},
        events:{
          onReady({target}){
            if(token!==request)return;
            clearTimeout(watchdog);ready=true;
            target.getIframe?.()?.setAttribute('title',title.textContent);
            resume=paused;label.textContent=paused?L('電影已暫停','Film paused','一時停止中'):tap;
            if(!paused)target.playVideo();
          },
          onStateChange({data,target}){
            if(token!==request)return;
            if(data===1&&paused){resume=true;target.pauseVideo();return;}
            if(data===1||data===2)label.textContent='';
            if(data===3)label.textContent=L('緩衝中…','Buffering…','読み込み中…');
            if(data===0)label.textContent=L('播放完畢','Video ended','再生終了');
          },
          onAutoplayBlocked(){if(token===request)label.textContent=tap;},
          onError({data}){
            if(token!==request)return;
            if(data===101||data===150)fail(L('這部影片不允許嵌入播放。','This video cannot be embedded.','埋め込みが許可されていません。'),song);
            else fail(L('影片無法播放。','Video unavailable.','この動画は再生できません。')+' ('+data+')',song);
          }
        }
      });
    }catch{if(token===request)fail(unavailable,song);}
  }
  editor.onsubmit=e=>{e.preventDefault();play(input.value);};
  dock.querySelector('#filmMusicDemo').onclick=()=>{input.value='';play(demo);};
  function pause(value){
    if(paused===value)return;
    paused=value;
    if(score){if(paused)audio.pause();else resumeScore();return;}
    if(!ready)return;
    if(paused){
      resume=[1,3].includes(player.getPlayerState());
      if(resume)player.pauseVideo();
    }else if(resume){resume=false;player.playVideo();}
  }
  // Use media time (including pauses and seeks), never the simulation clock.
  // The YouTube iframe exposes playback time only, not waveform data.
  function clock(){
    if(paused)return null;
    if(score&&!audio.paused)return {id:score,time:audio.currentTime,bpm:{hills:82,city:94,coast:68}[score]};
    if(ready&&player.getPlayerState()===1){
      const time=player.getCurrentTime?.();
      if(Number.isFinite(time))return {id:videoId,time,bpm:videoId===demo?100:120};
    }
    return null;
  }
  // Only local music can continue between routes. Never trigger a third-party
  // request from query parameters or stored state.
  function snapshot(){
    return score?{score,volume:audio.volume,time:audio.currentTime}:null;
  }
  function restore(state){
    const track=[...presets].find(b=>b.dataset.score===state?.score);
    if(!track)return;
    volume.value=Number.isFinite(state.volume)?Math.round(state.volume*100):45;
    volume.oninput();track.click();
    if(Number.isFinite(state.time)&&state.time>=0)audio.currentTime=state.time;
  }
  function active(){
    return !!score||!!(videoId&&(!ready||player.getPlayerState()!==0));
  }
  return {end,pause,clock,active,snapshot,restore,isEditing:()=>!editor.hidden,dismiss};
}
