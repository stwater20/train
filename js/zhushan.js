/* Both Zhushan services share the same streak. Only a stop at the
   terminus settles a departure. Opening the film never changes it. */
'use strict';
window.zhushan=(()=>{
  const key='cabZhushanMisses', chances=[60,80,100];
  const service=()=>ROUTE.key==='alishan'&&(!ROUTE.journey||ROUTE.journey.id==='sunrise')&&ENV.key==='dawn';
  const loadFilm=()=>import('./zhushan-film.js?v=2026123081');
  let latest;
  function misses(){
    const n=latest??load(key,0);
    return Number.isInteger(n)&&n>=0&&n<chances.length?n:0;
  }
  function forecast(){
    $('sunriseForecast')?.remove();
    if(!service())return;
    const n=misses(),chance=chances[n];
    const note=[
      L('沒看到的話，下一班提高到 80%。','Clouded over? Your next chance rises to 80%.','雲に隠れたら、次の列車は80%に。'),
      L('如果又遇上厚雲，下一班一定看得到。','Cloudy again? The next sunrise is guaranteed.','また曇りなら、次の列車は必ず見られます。'),
      L('連兩趟都遇上厚雲，這班一定看得到。','After two cloudy trips, a sunrise is guaranteed.','2回続けて曇り。今回は必ず見られます。')
    ][n];
    ovCard.querySelector('.depart-buttons').insertAdjacentHTML('beforebegin',`
      <div id="sunriseForecast" role="status">
        ${liIcon('dusk')}<span>${L('在祝山看見日出的機率','Sunrise chance at Zhushan','祝山で日の出が見える確率')}</span>
        <b>${chance}%</b><small>${note}</small>
      </div>`);
  }
  function depart(){
    if(!service()||S.practice||observingRun()||S.sunrise)return;
    const n=misses();
    S.sunrise={clear:Math.random()*100<chances[n],misses:n};
    applyEnv();
    // Cache the small, self-contained scene while the train climbs.
    loadFilm().catch(()=>{});
  }
  function arrive(){
    const trip=S.sunrise;
    if(!trip||S.phase!=='end'||observingRun()||S.practice)return;
    const stop=S.log.at(-1);
    const arrived=stop?.name==='祝山'&&!stop.miss;
    if(arrived&&!trip.settled){
      trip.settled=true;
      latest=trip.clear?0:Math.min(trip.misses+1,chances.length-1);
      save(key,latest);
    }
    if($('sunriseNext'))return;
    const next=`<div id="sunriseNext">${L('下一班看見日出的機率','Next sunrise chance','次の列車で日の出が見える確率')} <b>${chances[misses()]}%</b></div>`;
    $('ovGo').closest('.btnrow').insertAdjacentHTML('beforebegin',next);
    if(!arrived)return;
    const title=trip.clear?L('超級隱藏彩蛋','Super Secret Easter Egg','超隠しイベント'):
      L('這班的日出被雲遮住了','The sunrise is behind the clouds','今朝の太陽は雲の向こう');
    const action=trip.clear?L('下車看日出','Step out for sunrise','降りてご来光を見る'):
      L('下車看雲海','Step out above the clouds','降りて雲海を見る');
    ovCard.querySelector('.grade, h2').insertAdjacentHTML('afterend',`
      <button id="sunriseFilm" type="button" aria-haspopup="dialog" class="${trip.clear?'clear':'cloudy'}">
        <span><small>${title}</small><strong>${action}</strong></span>
        <span>${liIcon('film')}${L('電影模式','Cinema','シネマ')}</span>
      </button>`);
    ov.scrollTop=0;
    const button=$('sunriseFilm');
    button.onclick=async()=>{
      if(S.viewingSunrise||button.disabled)return;
      button.disabled=true;
      try{
        const film=await loadFilm();
        if(button.isConnected&&S.sunrise===trip&&S.phase==='end')film.openLookout(trip.clear);
      }catch(error){
        console.warn('Zhushan cinema unavailable',error);
        button.querySelector('small').textContent=L('載入失敗，點此重試','Could not load. Tap to retry.','読み込みに失敗。タップで再試行');
      }finally{button.disabled=false;}
    };
  }
  // A preview doesn't create a run, roll the weather or settle a ticket.
  async function preview(magic){
    const loading=$('loading');
    loading.hidden=false;
    ov.inert=true;
    try{
      const film=await loadFilm();
      const screen=film.openLookout(!magic,{preview:true,magic});
      routeScene?.pause(true);
      screen.addEventListener('close',()=>{
        routeScene?.pause(ovCard.classList.contains('motion-off'));
        const url=new URL(location.href);
        url.searchParams.delete('cinema');
        history.replaceState(history.state,'',url);
        $('ovGo')?.focus({preventScroll:true});
      },{once:true});
    }catch(error){
      console.warn('Zhushan preview unavailable',error);
      const message=$('cabError');
      message.textContent=L('電影載入失敗，請重新整理再試一次。','Could not load the film. Reload to try again.','映像を読み込めません。ページを再読み込みしてください。');
      message.hidden=false;
    }finally{loading.hidden=true;ov.inert=false;}
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if(window.FORCE_ROUTE!=='alishan'||!window.cabBooted||OG_MODE||S.phase!=='title'||loadingCab)return;
    const cinema=new URLSearchParams(location.search).get('cinema');
    if(['sunrise','magic'].includes(cinema)&&service()&&!document.querySelector('dialog[open]'))preview(cinema==='magic');
  },{once:true});
  window.addEventListener('storage',e=>{
    if(e.key!==key&&e.key!==null)return;
    latest=undefined;
    if(S.phase==='title'&&curOv==='title')forecast();
    const next=document.querySelector('#sunriseNext b');
    if(next)next.textContent=chances[misses()]+'%';
  });
  return {forecast,depart,arrive};
})();
