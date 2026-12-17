'use strict';
// Read only the playback clock. All media stays inside YouTube's player.
function createTrack(){
  const panel=$('video'),status=$('trackState'),choice=$('track');
  let player,ready=false,running=false,previous=0,timeout,session=0;
  const selected=()=>choice.value==='yt';
  function label(text,busy=false){
    status.textContent=text;status.classList.toggle('busy',busy);
  }
  function close(){
    session++;clearTimeout(timeout);running=ready=false;
    player?.destroy();player=null;panel.hidden=true;
    panel.replaceChildren();label('');
  }
  function fallback(){
    close();choice.value='local';$('bpm').textContent=config().bpm;
    if(mode==='run')sound.start(beat);
    label('已改用內建配樂');
    const link=document.createElement('a');
    link.href='https://www.youtube.com/watch?v=cg827JeX9ws';
    link.target='_blank';link.rel='noopener';link.textContent='到 YouTube 聽原曲';
    status.append(link);
  }
  function volume(){
    if(ready)muted?player.mute():player.unMute();
  }
  function resume(){
    if(!ready)return;
    label('等待播放',true);
    player.playVideo();
  }
  function pause(){
    running=false;
    if(ready)player.pauseVideo();
  }
  function open(){
    const id=session;
    panel.hidden=false;
    const mount=document.createElement('div');panel.append(mount);
    label('載入 YouTube',true);
    timeout=setTimeout(fallback,15000);
    function setup(){
      if(id!==session)return;
      player=new YT.Player(mount,{
        videoId:'cg827JeX9ws',width:'100%',height:'100%',
        playerVars:{origin:location.origin,playsinline:1,controls:1,rel:0},
        events:{
          onReady(){
            if(id!==session)return;
            clearTimeout(timeout);ready=true;volume();
            if(mode==='run')resume();
          },
          onAutoplayBlocked(){if(id===session)label('請點影片播放')},
          onError(){if(id===session)fallback()},
          onStateChange({data}){
            if(id!==session)return;
            running=data===1&&mode==='run';
            if(data===1){
              if(!running){pause();return}
              previous=player.getCurrentTime();label('播放中');
            }else if(data===0&&mode==='run'){
              player.seekTo(0,true);resume();
            }else if(data===3)label('緩衝中',true);
            else label('請點影片播放');
          }
        }
      });
      player.getIframe().title='Midnight Drift · SOUNDYXI';
    }
    if(window.YT?.Player){setup();return}
    window.onYouTubeIframeAPIReady=setup;
    let script=document.getElementById('yt-api');
    if(!script){
      script=document.createElement('script');script.id='yt-api';
      script.src='https://www.youtube.com/iframe_api';
      document.head.append(script);
    }
    script.onerror=()=>{script.remove();if(id===session)fallback()};
  }
  function seconds(){
    if(!running)return 0;
    const now=player.getCurrentTime(),delta=now-previous;
    previous=now;
    // Seeking must never reverse the simulation or skip a junction.
    return delta>0&&delta<.5?delta:0;
  }
  choice.onchange=()=>{
    close();$('bpm').textContent=selected()?100:config().bpm;
    if(mode==='run'){
      sound.stop();sound.start(beat);
      if(selected())open();
    }
    choice.blur();
  };
  return {selected,open,close,seconds,pause,resume,volume};
}
