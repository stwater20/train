/* lobby.js — 出發大廳，沿用遊戲的路線、時刻表和解鎖條件 */
'use strict';

const LINES={
  hualien:['TW','01','HUALIEN',L('花東線','Hualien Line','花東線'),L('花蓮','Hualien','花蓮')],
  thsr:['TW','05','THSR',L('台灣高鐵','Taiwan HSR','台湾高鉄'),L('西部走廊','West coast','西部縦貫')],
  pingxi:['TW','06','PINGXI',L('平溪線','Pingxi Line','平渓線'),L('新北','New Taipei','新北')],
  alishan:['TW','02','ALISHAN',L('阿里山祝山線','Alishan Line','阿里山祝山線'),L('嘉義','Chiayi','嘉義')],
  tamsui:['TW','03','TAMSUI',L('捷運淡水線','Tamsui Line','淡水線'),L('台北','Taipei','台北')],
  airport:['TW','04','TAOYUAN',L('桃園機場捷運','Airport MRT','桃園空港MRT'),L('桃園','Taoyuan','桃園')],
  enoden:['JP','01','ENODEN',ROUTES.enoden.name,L('鎌倉','Kamakura','鎌倉')],
  keiyo:['JP','02','KEIYO',ROUTES.keiyo.name,L('東京灣','Tokyo Bay','東京湾')],
  haneda:['JP','03','HANEDA',ROUTES.haneda.name,L('羽田機場','Haneda','羽田空港')],
  shinkansen:['JP','04','TOKAIDO',ROUTES.shinkansen.name,L('東京','Tokyo','東京')],
  keikyu:['JP','05','KEIKYU',ROUTES.keikyu.name,L('東京','Tokyo','東京')],
  yamanote:['JP','06','YAMANOTE',ROUTES.yamanote.name,L('東京','Tokyo','東京')],
  chuo:['JP','07','CHUO',ROUTES.chuo.name,L('東京','Tokyo','東京')],
};
// The Yilan rides share one route name. Keep them in travel order
// even when they come from different sets of generated journey data.
const tripCover=trip=>'/art/taiwan/'+trip.id+'.webp'+(trip.coverVersion?'?v='+trip.coverVersion:'');
const routeStages=ROUTE.journey?.stage?
  ISLAND_DATA.filter(t=>t.line===ROUTE.journey.line).sort((a,b)=>a.stage-b.stage):
  ['yilan','north'].includes(ROUTE.journey?.chain)?
  ISLAND_DATA.filter(t=>t.chain===ROUTE.journey.chain).sort((a,b)=>a.stations[0][2]-b.stations[0][2]):[];
function tripHeader(trip){
  if(trip.stage)return ['TW','TRA '+trip.stage+'/'+routeStages.length,'TAIWAN',ROUTE.name,trip.stations[0][LANG==='en'?1:0]];
  if(trip.id==='northHualien')return ['TW','NL 04','NORTH LINK',ROUTE.name,L('立霧溪','Liwu River','立霧渓')];
  if(trip.id==='northChongde')return ['TW','NL 03','NORTH LINK',ROUTE.name,L('清水斷崖','Qingshui Cliffs','清水断崖')];
  if(trip.id==='northHeping')return ['TW','NL 02','NORTH LINK',ROUTE.name,L('漢本海岸','Hanben coast','漢本海岸')];
  if(trip.chain==='north')return ['TW','NL 01','NORTH LINK',ROUTE.name,L('東澳溪','Dong’ao River','東澳渓')];
  const stage=routeStages.indexOf(trip);
  if(stage>=0)return ['TW','YL '+(stage+1)+'/'+routeStages.length,'YILAN',ROUTE.name,
    [L('基隆河','Keelung River','基隆河'),L('山城','Valley','山あい'),L('東北角','Coast','海岸'),L('蘭陽平原','Lanyang Plain','蘭陽平野'),L('蘭陽溪','Lanyang River','蘭陽渓'),L('冬山河','Dongshan River','冬山河')][stage]];
  const area={past:L('歷史想像','Historical','歴史再現')};
  return ['TW','R'+String(ISLAND_DATA.indexOf(trip)+1).padStart(2,'0'),'TAIWAN',ROUTE.name,
    area[trip.group]||(ROUTE.key==='alishan'?L('嘉義','Chiayi','嘉義'):L('特色路線','Scenic','風景路線'))];
}
const [REGION,LINE_NO,POSTMARK,LINE_NAME,LINE_AREA]=ROUTE.metro?['TW',ROUTE.badge,'METRO',ROUTE.name,ROUTE.metro==='c'?'高雄':'北北基桃']:
  ROUTE.journey?tripHeader(ROUTE.journey):LINES[ROUTE.key];
const regionName=k=>k==='TW'?L('台灣','Taiwan','台湾'):L('日本','Japan','日本');
const lobbyLabel={
  book:L('乘務中心','Duty desk','乗務センター'),
  duties:serviceLabels.duties,practice:serviceLabels.practice,approach:hsrApproach?.title,
  go:L('出發大廳','Departures','出発ロビー'),collect:L('司機手帳','Driver logbook','乗務手帳'),
  tutorial:L('新手教學','Tutorial','入門ガイド'),help:L('操作說明','How to play','操作説明'),
  settings:L('設定','Settings','設定'),about:L('關於遊戲','About','ゲーム概要'),
  train:L('列車車種','Train','車両'),env:L('天氣與時段','Weather & time','天気と時間帯'),
  diff:L('駕駛難度','Difficulty','難易度'),style:L('畫面風格','Visual style','グラフィック'),
  lines:L('選擇路線','Choose a route','路線を選択'),stops:L('停靠車站','Station stops','停車駅'),
};
const lobbyPaths={
  speaker:'M3 9h4l6-5v16l-6-5H3zM16 8a6 6 0 0 1 0 8m3-11a10.5 10.5 0 0 1 0 14',
  track:'M9 3 5 21M15 3l4 18M6 6h12M5 11h14M3 17h18',
  signal:'M12 17v5m-4 0h8M8 6a4 4 0 0 1 8 0v7a4 4 0 1 1-8 0zM11 6h2m-2 6h2',
  staff:'M6 9 3 6l9-4 9 4-3 3H6Zm1 0v3a5 5 0 0 0 10 0V9M4 22v-1c0-2 2-3 4-3l4 4 4-4c2 0 4 1 4 3v1',
  handle:'M3 4h18M12 4v3m-5 3a2 2 0 0 1 2-3h6a2 2 0 0 1 2 3l-4 9a1.5 1.5 0 0 1-2 0z',
  search:'M16.5 16.5 21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  star:'M12 2.8 15 9l6.8 1-4.9 4.8 1.2 6.8L12 18.4l-6.1 3.2 1.2-6.8L2.2 10 9 9Z',
  seat:'M6 3a2 2 0 0 1 2 2l1 8h8a2 2 0 0 1 0 4H7a2 2 0 0 1-2-2L4 5a2 2 0 0 1 2-2ZM8 17l-1 4m9-4 1 4M12 10h6',
  duty:'M8 4H4v17h16V4h-4M8 2h8v4H8zM8 11h8m-8 5h6',
  practice:'M4 11a8 8 0 1 1 2 7M4 5v6h6M12 8v5l3 2',
  camera:'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',

  go:'M5 3.5Q12 1.5 19 3.5V15Q19 18 16 18H8Q5 18 5 15Z M5 11h14M9 14.5h.1m5.8 0h.1M9 18l-3 3m9-3 3 3M9 6h6',
  collect:'M7 4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5a5 5 0 0 1-10 0ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v4m-4 3h8m-6-3h4l2 3H8z',
  tutorial:'M2 9l10-5 10 5-10 5zM6 11v5q6 5 12 0v-5m4-2v7',
  help:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  globe:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM2.5 12h19M12 2.5q-8 9.5 0 19 8-9.5 0-19Z',
  down:'M6 9l6 6 6-6',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',
  settings:'M10 2h4l.7 2.6 2 .9 2.5-1.2 2.1 3.6-2 2 .1 2.3 2.2 1.7-1.9 3.8-2.8-.8-1.9 1.4-.4 3.2h-5l-.5-3.2-1.9-1.4-2.8.8-2-3.8 2.2-1.7.1-2.3-2-2 2.1-3.6 2.5 1.2 2-.9ZM15.5 11.8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 8.5q3.5 3.5 0 7M19 5.5q6 6.5 0 13',
  mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  stops:'M6 18h12a3 3 0 0 0 0-6H6a3 3 0 0 1 0-6h12M6 18a2.4 2.4 0 1 1-4.8 0A2.4 2.4 0 1 1 6 18Zm16.8-12A2.4 2.4 0 1 1 18 6a2.4 2.4 0 1 1 4.8 0Z',
  station:'M4 19V8l8-5 8 5v11M2 20h20M8 20v-5h8v5M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM12 6v6l4 2',
  play:'M6 4Q6 2 8 3l13 8q1.5 1 0 2L8 21q-2 1-2-1Z',pause:'M6 5h3v14H6zM15 5h3v14h-3z',
  film:'M2 5h14v14H2z M16 10l6-4v12l-6-4z',
  tour:'M1.8 15.8l2.6-9A2 2 0 0 1 6.5 5H9a1 1 0 0 1 1 1v10m4 0V6a1 1 0 0 1 1-1h2.5a2 2 0 0 1 2.1 1.8l2.6 9M10 16a4.1 4.1 0 1 1-8.2 0 4.1 4.1 0 0 1 8.2 0Zm12.2 0a4.1 4.1 0 1 1-8.2 0 4.1 4.1 0 0 1 8.2 0ZM10 9h4m-4 4h4M6 5V3m12 0v2',
  diff:'M3 18a10 10 0 1 1 18 0H3ZM12 14l4-5M5 13h1m1-5 1 1m4-4v1m7 7h-1M13 14a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
  style:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.5 4.5l1.8 1.8m11.4 11.4 1.8 1.8M4.5 19.5l1.8-1.8M17.7 6.3l1.8-1.8',
  dusk:'M6 16a6 6 0 1 1 12 0M12 2v3M3 7l2 2m16-2-2 2M2 16h20M6 20h12',
  night:'M20.8 14A9 9 0 0 1 10 3.2 9.1 9.1 0 1 0 20.8 14Z',
  rain:'M5 15a4 4 0 0 1 1-8 6 6 0 0 1 11.5 1 3.5 3.5 0 1 1 1 7M9 14l-2 6m7-7-2 6m5-2-1.5 5',
  mist:'M4 6h16M2 10h20M5 14h14M3 18h18',
  check:'M5 12l4 4L19 6',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3',
  share:'M12 15V2m-5 5 5-5 5 5M6 10H3v11h18V10h-3',
};
function liIcon(key){
  const solid=key==='play'||key==='pause';
  return `<svg class="li-icon" viewBox="0 0 24 24" aria-hidden="true" fill="${solid?'currentColor':'none'}" stroke="currentColor" stroke-width="${solid?0:1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${lobbyPaths[key]}"/></svg>`;
}
// Share a cache key with the early poster preload, independently of UI updates.
const artVersion='?v='+document.getElementById('routeArt').dataset.rev;
const painting=k=>new URL('art/'+k+'.webp'+artVersion,siteRoot).href;
// 路線列與換線選單用小縮圖（tools/route_thumbs.py 產生），主圖只在進入該路線時下載。
const cardPainting=k=>painting('thumbs/'+(k==='thsr'&&isN700ST()?'n700st':k));

const trainLogo=`<svg viewBox="0 0 64 64" aria-hidden="true"><image width="64" height="64" href="/icons/icon.svg?v=2026122106"/></svg>`;

const homeLabel=L('回首頁','Home','ホームに戻る');
const homeLobby=location.pathname.replace(/index\.html$/,'')===LANG_PATH[LANG];
function homeMapLink(){
  return `<a class="home-map" data-live-entry="quick" href="${LANG_PATH[LANG]}live/">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
    </svg>${L('查車次・看誤點','Trains & delays','列車・遅延情報')}
  </a>`;
}
// One exposure and one activation per position per document. Rebuilding
// the lobby after a drive must not turn a second tap into a new visit.
const homeMapEvents=new Set();
function observeHomeMapLinks(signal){
  const links=ovCard.querySelectorAll('a[data-live-entry]');
  function record(link,action){
    const name='train_home_live_'+link.dataset.liveEntry+'_'+action;
    if(homeMapEvents.has(name)||typeof window.zaraz?.track!=='function')return;
    homeMapEvents.add(name);
    // Keep links native even if analytics is blocked or the request fails.
    try{Promise.resolve(window.zaraz.track(name)).catch(()=>{});}catch{}
  }
  function activate(event){
    if(!event.isTrusted||event.defaultPrevented||event.button!==(event.type==='click'?0:1))return;
    record(event.currentTarget,'view');
    record(event.currentTarget,'click');
  }
  for(const link of links){
    link.addEventListener('click',activate,{signal});
    link.addEventListener('auxclick',activate,{signal});
  }
  if(!window.IntersectionObserver)return;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!document.hidden&&entry.intersectionRatio>=.5&&entry.target.isConnected)record(entry.target,'view');
    }
  },{threshold:.5});
  function watch(){
    observer.disconnect();
    if(!document.hidden)for(const link of links)observer.observe(link);
  }
  document.addEventListener('visibilitychange',watch,{signal});
  window.addEventListener('load',watch,{once:true,signal});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  watch();
}
function announcementLink(){
  return LANG_PATH[LANG]+'announcements/?line='+(ROUTE.metro?'tamsui':ROUTE.key);
}
function lobbyVersion(){
  return `<a class="lobby-version" href="${LANG_PATH[LANG]}updates/" title="${L('更新紀錄','Release notes','更新履歴')}"><span>${L('更新','Updates','更新')}</span></a>`;
}
function lobbyHeader(){
  const brand=L('列車駕駛模擬器','Train Simulator','電車運転シミュレーター');
  const root=LANG_PATH[LANG];
  const item=(url,label)=>`<a href="${root}${url}/">${label}</a>`;
  const menu=L('選單','Menu','メニュー'), guide=L('駕駛指南','Learn','運転ガイド');
  return `<header class="lobby-head"><div class="platform">
    <div class="lobby-brand">
      <a class="lobby-logo" href="${lobbyURL(LANG)}" aria-label="${homeLabel}" title="${homeLabel}">
        <svg class="rail-symbol" aria-hidden="true" viewBox="0 0 64 60"><use href="/icons/rail-mark.svg?v=2026122106#train"/></svg>
        <div>${window.FORCE_ROUTE||ROUTE.metro?brand:`<h1>${brand}</h1>`}<small>${LANG==='en'?'TAIWAN & JAPAN':'TRAIN SIMULATOR'}</small></div>
      </a>
      ${lobbyVersion()}
    </div>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="lobbyLinks" id="navToggle"><i></i>${menu}</button>
    <nav class="station-nav" id="lobbyLinks" aria-label="${menu}">
      <button type="button" data-dialog="lines">${lobbyLabel.lines}${liIcon('down')}</button>
      <a href="${root}live/" class="nav-map">${L('即時地圖','Live map','列車マップ')}</a>
      <div class="guide-group">
        <button id="guideToggle" type="button" aria-controls="guideLinks" aria-expanded="false">${guide}${liIcon('down')}</button>
        <div id="guideLinks">
          <section>
            <h2>${guide}</h2>
            ${item('games',L('鐵道遊樂室','Railway arcade','鉄道の遊び場'))}
            ${item('about',L('遊戲介紹與影片','Game preview & videos','ゲーム紹介・動画'))}
            <button type="button" id="ovTut">${lobbyLabel.tutorial}</button>
            <button type="button" data-dialog="help">${lobbyLabel.help}</button>
            ${item('cab',L('駕駛設備介紹','Inside the cab','運転台の機器'))}
            <a href="${root}report/?route=${ROUTE.metro?'metro':ROUTE.key}">${L('問題回報','Report an issue','不具合の報告')}</a>
          </section>
          <section>
            <h2>${L('鐵道知識','Rail guides','鉄道ガイド')}</h2>
            <a href="${announcementLink()}">${L('車上廣播教學','Onboard announcements','車内放送の練習')}</a>
            ${item('etiquette',L('台日乘車禮儀','Train etiquette','乗車マナー'))}
            ${item('careers',L('鐵路職務與職級','Railway careers','鉄道の仕事'))}
            ${item('trains',L('列車圖鑑','Train guide','車両図鑑'))}
            ${item('museum',L('鐵道歷史館','History','鉄道の歴史'))}
            ${item('stickers/teaser',L('靠窗的約定・LINE 貼圖','Conductor LINE stickers','車掌のLINEスタンプ'))}
          </section>
        </div>
      </div>
      <button type="button" class="career-link" data-dialog="collect"><span>${L('司機手帳','Logbook','乗務手帳')}</span><b>Lv.${rankOf(load('cabXP',0))+1}</b></button>
    </nav>

    ${homeLobby?homeMapLink():''}
    <div class="lobby-tools">
      <button id="siteTheme" type="button" aria-label="${L('切換淺色／深色','Light / dark mode','ライト／ダーク')}" title="${L('切換淺色／深色','Light / dark mode','ライト／ダーク')}"></button>
      <button id="trainSound" type="button" aria-label="${L('列車音效','Train sounds','走行音')}"></button>
      <button type="button" data-dialog="settings" aria-label="${lobbyLabel.settings}" title="${lobbyLabel.settings}">${liIcon('settings')}</button>
      <label>${liIcon('globe')}<span>${LANGS[LANG]}</span>${liIcon('down')}
        <select id="lobbyLang" aria-label="Language">${Object.entries(LANGS).map(([k,v])=>`<option value="${k}" ${k===LANG?'selected':''}>${v}</option>`).join('')}</select>
      </label>
    </div>
  </div></header>`;
}

/* 車站紀念章，依路線切換戳記 */
function postmark(){
  // 各線的小圖依序是縱谷、林木與日出、關渡大橋、飛機、富士山、摩天輪、鋼橋。
  const landmark={
    hualien:'M20 53l19-21 14 14 12-6 15 14M29 43l8-2 3 4 5-5m2 13 7-8 M66 32a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
    // 天燈與山稜
    pingxi:'M20 53l15-14 9 8 7-6M66 41l14 12M50 47q-7-13-3-21q6-4 14-1q5 9-1 22zM50 47h10M54 51h3M34 34q-3-6-1-10 3-2 7 0 2 5-1 10zM70 33q-2-5-1-8 3-1 5 0 1 4-1 8z',
    alishan:'M22 51l8-14 8 14H22m8 0v5m5-9 9-18 8 16m-8-8v15m4 0 14-11 15 10M53 40a8 8 0 1 1 15-3M60 23v-3m10 8 5-3m-25 3-4-3',
    tamsui:'M20 52h60M22 51Q49 10 78 51M24 56V43h52v13M31 41v10m7-16v16m8-19v19m8-19v19m8-16v16m7-10v10',
    airport:'M24 42l4-2 10 3 9-5-12-9 6-2 17 6 9-4q10-2 5 4L60 40 51 52h-6l5-10-13 5h-6zM65 50h11M22 51h7',
    enoden:'M20 53l13-6 13-17h8l13 17 13 6M36 44l6-1 4-5 5 3 4-2 7 3M26 37h11m24-4h10',
    keiyo:'M57 57a16 16 0 1 1 8 0M61 26v32M45 42h32M50 31l22 22m0-22L50 53M52 57l9-15 9 15M21 51h13V40h6v11h7',
    haneda:'M22 53h56M35 52l3-14h12l3 14M33 38l-3-8h28l-3 8zM44 30v-6M59 39l17-8m-9 4-6-5m9 4-2 6',
    thsr:'M14 48L27 40Q35 34 43 34H75M23 47H75M14 48Q13 52 29 52H75M29 42H44L49 35M53 41H75M22 56H74',
    shinkansen:'M20 51h58L60 37q-5-4-11-4H22m0 9h39l-8-6H39v6m-15 5h46M30 55h43',
    yamanote:'M51 23C75 24 75 54 51 55C23 55 24 23 51 23ZM38 26l5 6m15-8-3 8M35 48l7-6m21 6-7-6',
    chuo:'M21 49h58M24 48v-8h52v8M30 58q3-22 20-22t20 22M34 37V25h30v12M41 27v7m9-7v7m8-7v7',
    keikyu:'M21 51h58M24 52V41l10-7h32l10 7v11M26 41h48M26 51l9-11 10 11 10-11 10 11 9-10M32 52v7m36-7v7',
  };

  return `<svg class="postmark" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor">
    <g transform="rotate(13 50 50)"><defs><path id="lobbyArc" d="M14 51a36 36 0 0 1 72 0"/><path id="lobbyBase" d="M8 51a42 42 0 0 0 84 0"/></defs>
    <circle cx="50" cy="50" r="47" stroke-width="3.2"/><circle cx="50" cy="50" r="43.5"/><circle cx="50" cy="50" r="32" stroke-width="1.6"/>
    <g stroke="none" fill="currentColor"><text><textPath href="#lobbyArc" startOffset="50%">${POSTMARK}</textPath></text>
    <text><textPath href="#lobbyBase" startOffset="50%">${REGION==='TW'?'TAIWAN':'JAPAN'}</textPath></text>
    <circle cx="12" cy="50" r="2.7"/><circle cx="88" cy="50" r="2.7"/></g>
    <path stroke-width="2.4" stroke-linejoin="round" d="${landmark[ROUTE.key]} M23 60h54m-49 5h44m-40 5h35M40 75h20"/>
    <path fill="currentColor" d="M24 54h40l9 4H24zM34 51h13v5H34zm15 0h13v5H49z"/></g>
  </svg>`;
}

// Let the browser handle the link. Only an explicit change of line gets a
// cross-document dissolve. No animation on reload, back, or paused posters.
let requestedLine;
document.addEventListener('click',event=>{
  const link=event.target.closest?.('a.line-card,a.pick-target,.trip-matches a');
  requestedLine=null;
  if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||
    event.altKey||event.shiftKey||link.hasAttribute('aria-current')||link.target||
    link.origin!==location.origin||link.hasAttribute('download'))return;
  if(link.href===location.href)return;
  requestedLine=link.href;
  link.closest('dialog')?.close();
});
window.addEventListener('pageswap',event=>{
  if(event.viewTransition&&(!requestedLine||event.activation?.entry?.url!==requestedLine||
    reduceMotion.matches||ovCard.classList.contains('motion-off')||curOv!=='title'))
    event.viewTransition.skipTransition();
  requestedLine=null;
});
window.addEventListener('pageshow',()=>{requestedLine=null;});

function revealPoster(root){
  const image=root.querySelector('img');
  // A failed request must not keep a view transition alive indefinitely.
  if(!image.complete)setTimeout(()=>{
    if(root.isConnected&&root.classList.contains('warming'))document.documentElement.classList.add('poster-timeout');
  },750);
  function show(){
    if(image.naturalWidth)root.classList.remove('warming');
  }
  function failed(){
    image.hidden=true;
    root.classList.remove('warming');
  }
  if(image.complete){image.naturalWidth?show():failed();return;}
  image.addEventListener('error',failed,{once:true});
  image.addEventListener('load',()=>{
    if(image.decode)image.decode().then(show,show);
    else show();
  },{once:true});
}

let routeScene;
function scenery(){
  const valley=ROUTE.key==='hualien'&&TRAIN.key!=='emu800';
  const hero=valley?'depot/'+TRAIN.key+'-valley':isN700ST()?'n700st':ROUTE.key;
  // Use a finished route preview until the animation's first painted frame.
  const preview=!ROUTE.journey&&typeof lobbyFitting==='function'&&lobbyFitting(ROUTE.key,TRAIN.key);
  const thumb=ROUTE.journey?tripCover(ROUTE.journey):valley?painting('depot/'+TRAIN.key):cardPainting(ROUTE.key);
  return `<div class="landscape warming${preview?' fitted':''}" data-train="${TRAIN.key}" aria-hidden="true"
      style="background-image:url('${thumb}')">
    <img fetchpriority="high" decoding="async" src="${ROUTE.journey?tripCover(ROUTE.journey):painting(hero)}" alt="">
    <canvas hidden></canvas>
    <div class="sky-light"></div>
  </div>`;
}

// Miniature line diagrams share a scale and a train, but each follows its own track.
function entryMap(kind){
  const diagrams={
    japan:`<path d="M12 16h70l30 26h59l27-26h48M5 74h96l33-32h90" stroke="#7599ad"/>
      <path d="M93 67C56 67 70 12 114 12H153C188 12 184 67 145 67Z" stroke="#84b33a" stroke-width="5"/>
      <path d="M0 43h154l37-22h65" stroke="#df7827" stroke-width="4"/>
      <path d="M83 0v81M144 0v81" stroke="#639cae" opacity=".55"/>
      <g stroke="#699335" fill="var(--panel)"><circle cx="74" cy="43" r="6"/><circle cx="114" cy="12" r="4"/><circle cx="153" cy="12" r="4"/><circle cx="145" cy="67" r="5"/><circle cx="175" cy="31" r="6"/></g>`,
    fare:`<path d="M0 36h65m89 0h98M9 49h54m91 0h90M65 36l26-24h77l28 24M65 49l26 23h77l28-23" opacity=".53"/>
      <path d="M0 43h145q12 0 22-10l13-12q8-7 18-7h56" stroke="#179e98" stroke-width="4"/>
      <path d="M152 43q9 0 18 8l13 11q8 7 18 7h51" stroke="#db902d" stroke-width="4"/>
      <path d="M81 18v14M75 18h12M204 22v13m-6 0h12"/>
      <circle cx="81" cy="14" r="5" fill="#55c9b6"/><circle cx="204" cy="39" r="5" fill="#e79834"/>`,
    metro:`<path d="M57 0v86m121-86v86M0 23h252M0 64h252" opacity=".28"/>
      <path d="M32 86 95 21h81L202-5" stroke="#d5455e" stroke-width="5"/>
      <path d="M0 12h40l31 31h188" stroke="#318bd8" stroke-width="5"/>
      <path d="M0 68h151l31-31v-39" stroke="#219b78" stroke-width="5"/>
      <g fill="var(--panel)"><circle cx="74" cy="43" r="6"/><circle cx="95" cy="21" r="5"/><circle cx="109" cy="68" r="5"/><circle cx="176" cy="43" r="6"/><circle cx="182" cy="15" r="6"/></g>`
  };
  return `<svg class="entry-map" viewBox="0 0 252 84" aria-hidden="true" stroke="currentColor" stroke-width="3" stroke-linejoin="round" fill="none">
    ${diagrams[kind]}
    <g class="mini-car"><rect x="89" y="36" width="38" height="14" rx="6" fill="#fff9e9" stroke="#1d3648"/>
    <path d="M95 43h26" stroke="${({japan:'#dd732a',fare:'#14988c',metro:'#318bd8'})[kind]}" stroke-width="6"/>
    <path d="M103 38v10m10-10v10" stroke="#1d3648" stroke-width="2"/></g>
  </svg>`;
}
function heroHTML(){
  const heading=window.FORCE_ROUTE?'h1':'h2';
  return `<section class="journey" data-line="${ROUTE.key}" data-env="${ENV.key}">
    ${scenery()}
    <div class="platform"><div class="journey-copy">
      <div class="line-code"><b>${REGION} ${LINE_NO}</b>${regionName(REGION)}<span></span>${LINE_AREA}
        <button type="button" data-dialog="lines" class="pick-line" aria-haspopup="dialog">${L('換路線','Routes','路線変更')}${liIcon('down')}</button>
      </div>
      <div class="line-title"><${heading}>${LINE_NAME}</${heading}>${postmark()}</div>
      <div class="termini"><span>${stName(STATIONS[0])}</span><small>${L('至','to','〜')}</small><span>${stName(STATIONS.at(-1))}</span></div>
      <div class="line-stats">
        <button type="button" data-dialog="stops" aria-haspopup="dialog" title="${L('時刻表與停車練習','Timetable & stop practice','時刻表・停車練習')}">${liIcon('station')}${STATIONS.length} ${L('站','stations','駅')}</button>
        <span>${liIcon('stops')}${END/1000} km</span>
        <span>${liIcon('clock')}<span id="rideTime"></span></span>
      </div>
      ${hasIntercity?' <button type="button" id="depotTicket" data-dialog="train" aria-haspopup="dialog"></button>':''}
      <div class="depart-buttons">
        <button type="button" id="ovGo">${liIcon('go')}${L('開始駕駛','Start driving','運転開始')}</button>
        <button type="button" id="ovRide">${liIcon('seat')}${rideLabel}</button>
      </div>
      ${hsrApproach?hsrApproach.button():''}
      <div class="more-rides">
        <button type="button" data-dialog="duties">${liIcon('duty')}${lobbyLabel.duties}</button>
        <button type="button" data-dialog="practice">${liIcon('practice')}${lobbyLabel.practice}</button>
        <button type="button" id="ovFilm" title="${L('全景自動放映','Watch the scenery','車窓を楽しむ')}">${liIcon('film')}${L('電影模式','Cinema','シネマ')}</button>
        <button type="button" id="ovTour" title="${L('自動駕駛，沿途欣賞風景','Ride along with automatic driving','自動運転で沿線の景色を楽しめます')}">${liIcon('tour')}${L('觀光模式','Sightseeing','観光モード')}</button>
      </div>
      ${zeroTrain.button()}
      <p id="cabError" role="alert" hidden></p>
    </div></div>
    <a class="scene-preview" href="${LANG_PATH[LANG]}about/">${liIcon('film')}${L('遊戲實景','Game preview','ゲーム紹介')}</a>
    <button type="button" id="sceneMotion"></button>
  </section>`;
}
const envIcon=key=>({showers:'rain',dawn:'dusk',golden:'dusk',first:'dusk',clear:'sun',morning:'sun'})[key]||key;
const visualStyles=[
  {key:'block',name:L('方塊','Blocky','ブロック'),desc:L('像積木一樣的方塊世界','A world built from blocks','積み木のようなブロックの世界')},
  {key:'smooth',name:L('寫實','Realistic','リアル'),desc:L('山丘和樹木的輪廓更自然','Smoother hills and trees','なめらかな山や木')},
];
function currentPicks(){
  return {train:TRAIN,env:ENV,diff:DIFF,style:visualStyles.find(v=>v.key===STYLE)};
}
function picksHTML(){
  const trainHint=THSR&&!isN700ST()?L('可選 N700ST','Try N700ST','N700ST も選択可'):
    TRAIN.cars?L(TRAIN.cars+' 輛',TRAIN.cars+' cars',TRAIN.cars+'両'):'';
  return Object.entries(currentPicks()).map(([k,v])=>`<button type="button" data-dialog="${k}" aria-haspopup="dialog">
    ${liIcon(k==='train'?'go':k==='env'?envIcon(v.key):k)}
    <span><small>${lobbyLabel[k]}${k==='train'&&trainHint?' · '+trainHint:''}</small><b>${v.name}${k==='env'?' <time>'+fmtClock(BASE_CLOCK).slice(0,5)+'</time>':''}</b></span>
    ${liIcon('down')}</button>`).join('');
}
function vehicleLinks(train=TRAIN,compact=false){
  const source=vehicleSource(train);
  if(!source)return '';
  const link=(url,label)=>url?`<a href="${url.replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer" aria-label="${train.name} · ${label}">${label}</a>`:'';
  return `<section class="stock-links" data-stock="${train.key}">
    ${compact?'':'<p>'+source.note+'</p>'}
    <span>${source.title}</span>
    ${link(source.url,L('看實車','Real train','実車を見る'))}
    ${link(source.interior,L('車廂照片','Interior','車内写真'))}
    ${link(source.cab,L('駕駛台','Cab','運転台'))}
  </section>`;
}
// Only show the game's own unbranded renders on tickets and selection buttons.
// Original photographs and their credits are available through the guide.
function modelPreview(train){
  return `<img width="960" height="540" fetchpriority="low" src="${painting('models/'+train.key)}" alt="">`;
}
const traStock={
  chu:['E200','#c85f2f',L('1 輛機車牽引 8 輛客車','1 locomotive + 8 coaches','機関車1両＋客車8両')],
  ppush:['E1000','#dc6b2e',L('首尾動力車，12 輛客車','2 power cars + 12 coaches','両端に機関車、客車12両')],
  emu3000:['EMU3000','#546171',L('城際電聯車','Intercity EMU','都市間電車')],
  puyuma:['TEMU2000','#c92a41',L('空氣彈簧傾斜式','Air-spring tilt','空気ばね式車体傾斜')],
  taroko:['TEMU1000','#e58634',L('滾柱式傾斜列車','Roller tilt','コロ式振り子')],
  emu800:['EMU800','#235884'],emu900:['EMU900','#77a336'],emu500:['EMU500','#344696']
};
function depotTicket(t){
  const [code,accent,intercity]=traStock[t.key];
  const name=intercity?t.name:L('區間車','Local','区間車');
  return `<span class="depot-photo" style="--stripe:${accent}">${modelPreview(t)}</span>
    <span><b>${name}</b><small>${code} · ${L(t.cars+' 輛',t.cars+' cars',t.cars+'両')}</small></span>
    <strong>${L('選車','Change','車両変更')}${liIcon('down')}</strong>`;
}
function intercityPicker(fleet){
  const valley=ROUTE.key==='hualien';
  const hint=valley?L('彎道雙層限速牌，普悠瑪、太魯閣看上方紅框，其餘看下方白牌。','On paired signs, Puyuma and Taroko follow the red rim above. Other trains follow the white disc below.','普悠瑪号と太魯閣号は曲線標識の上段（赤枠）、ほかの列車は下段（白）を確認。'):
    L('這段旅程沿用全站停靠的遊戲時刻表。','All trains use the all-stops game timetable.','この区間はゲーム用の各駅停車ダイヤです。');
  const group=(heading,keys)=>{
    const items=keys.map(key=>fleet.find(v=>v.key===key)).filter(Boolean);
    return `<section class="depot-group"><h3>${heading}</h3>${items.map(v=>{
      const [code,accent,type]=traStock[v.key];
      const title=type?v.name:code;
      const locked=!trainUnlocked(v),current=v===TRAIN;
      const detail=L('性能與實車','Specs & photos','性能と実車');
      const url=LANG_PATH[LANG]+'trains/'+trainSlug(v)+'/';
      return `<div class="depot-unit" style="--stripe:${accent}">
        <button type="button" data-train="${v.key}" class="lobby-choice" aria-pressed="${current}" ${locked?'data-locked="true" aria-expanded="false" aria-controls="unlock-'+v.key+'"':''}>
          <span class="depot-photo">${modelPreview(v)}${current?liIcon('check'):''}</span>
          <span class="depot-label">
            ${type?`<small class="depot-code">${code}</small>`:''}
            <b>${title}</b><small>${formationText(v)}</small>
            ${locked?`<small class="unlock-hint">${liIcon('lock')}${unlockPlan(v).label}</small>`:''}
          </span>
        </button>
        ${locked?'<div class="lock-details" hidden id="unlock-'+v.key+'">'+unlockNote(v)+'</div>':''}
        <details><summary aria-label="${title} · ${detail}" title="${detail}"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6m0-10v.2"/></svg></summary>
        <p>${type?type+' · ':''}${specText(v)}</p>
        ${vehicleLinks(v,true)}${type?`<a class="depot-guide" href="${url}">${L('看列車圖鑑','Train guide','車両図鑑')}</a>`:''}</details>
      </div>`;
    }).join('')}</section>`;
  };
  return `<div class="depot">
    ${group(L('城際列車','Intercity','都市間列車'),['puyuma','taroko','emu3000','ppush','chu'])}
    <div class="depot-local">
    ${group(L('區間車','Local trains','区間車'),['emu800','emu900','emu500'])}
    ${lockedIntro('train')}
    <p>${hint}</p>
    <p>${L('車型與停站為遊戲設定，實際編組依班次而異。','Models and stops are simulated. Actual formations vary.','車両と停車駅はゲーム用です。実際の編成は列車により異なります。')}</p>
    <p><a class="depot-guide" target="_blank" rel="noopener" href="https://github.com/stwater20/train/blob/main/art/depot/CREDITS.md">${L('插畫與攝影來源','Illustration and photo credits','イラスト・写真出典')}</a></p></div></div>`;
}
// Subset of the local catalogue (tools/data/japan_{train,index}_photos.json).
function japanPicker(fleet){
  // Guide slug, Commons title, photographer and terms for the linked reference.
  const pictures={
    e233:['e233keiyo','Series-E233-5000-502F'],
    k209:['k209','Series209-500-Keiyo-Line','MaedaAkihiko','by-sa/4.0'],
    k201:['k201','JRE201 K4 Shiomi 20110611','Rsa','by-sa/3.0'],
    k205:['k205','JRE 205-KeiyouLine Commuter Special Rapid','basser','CC0'],
    e233chuo:['e233chuo','JRE Series-E233-T4'],
    e235:['e235','Series-E235-0 9'],
    n700s:['n700s','Series-N700S-J2'],
    kk1000:['kk1000','Keikyu-Type1000-501'],
    kk2100:['kk2100','Keikyu-Type2100-73'],
    kk600:['kk600','Keikyu-Type600-608-8'],
    kk800:['kk800','Keikyu-Type800-820F-Lot1981-1'],
    e10:['enoden10','Enoden type 10','Kirin7739','by/4.0'],
    e300:['enoden300','Enoden Koshigoe Series300'],
    e500:['enoden500','江ノ電 501F 七里ヶ浜ー稲村ヶ崎','Kirin7739','by-sa/4.0'],
    e1000:['enoden1000','Enoden-1001','Nagara373']
  };
  if(!fleet.every(t=>pictures[t.key]))return '';
  const rows=fleet.map(v=>{
    const [slug,title,author='MaedaAkihiko',terms='by-sa/4.0']=pictures[v.key];
    const license=terms==='CC0'?terms:'CC '+terms.toUpperCase().replace('/',' ');
    const licenseURL='https://creativecommons.org/'+(terms==='CC0'?'publicdomain/zero/1.0':'licenses/'+terms)+'/';
    const original='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(title.replaceAll(' ','_'))+'.jpg';
    const current=v===TRAIN,locked=!trainUnlocked(v);
    const formation=formationText({cars:v.cars||ROUTE.cars,length:v.length||ROUTE.trainLen});
    const hint=locked&&v.req.startsWith('rank')?unlockPlan(v).label:v.reqText;
    const more=L('規格與參考','Specs & references','性能・参考資料');
    return `<div class="jp-unit">
      <button type="button" data-train="${v.key}" class="lobby-choice" aria-pressed="${current}" ${locked?'aria-expanded="false" data-locked="true" aria-controls="unlock-'+v.key+'"':''}>
        <span class="depot-photo">${modelPreview(v)}${current?liIcon('check'):''}</span>
        <span class="depot-label">
          <b>${v.name}</b><small>${formation}</small>
          ${locked?`<small class="unlock-hint">${liIcon('lock')}${hint}</small>`:''}
        </span>
      </button>
      ${locked?'<div class="lock-details" hidden id="unlock-'+v.key+'">'+unlockNote(v)+'</div>':''}
      <details>
        <summary aria-label="${v.name} · ${more}"><span translate="no">${liIcon('camera')}${L('實車資料','Real train','実車資料')}</span>
          <b><span>${more}</span><span>${L('詳情','Details','詳細')}</span>${liIcon('down')}</b>
        </summary>
        <div class="jp-notes">
          <p>${specText(v)}</p>
          ${vehicleLinks(v,true)}
          <a class="depot-guide" href="${LANG_PATH[LANG]}trains/${slug}/">${L('看列車圖鑑','Train guide','車両図鑑')}</a>
          <p class="jp-license">${L('參考照片攝影','Reference photo by','参考写真の撮影')} <span translate="no">${author}</span> ·
            <a href="${original}" target="_blank" rel="noopener noreferrer" translate="no">${title}</a>
            (Wikimedia Commons) · <a href="${licenseURL}" target="_blank" rel="license noopener noreferrer" translate="no">${license}</a></p>
        </div>
      </details>
    </div>`;
  });
  return lockedIntro('train')+'<div class="depot jp-depot">'+rows.join('')+'</div>';
}
function optionsHTML(kind){
  const options={train:TRAINS[ROUTE.key],env:ROUTE.envs.map(k=>ENVS[k]),diff:Object.values(DIFFS),style:visualStyles};
  const selected=currentPicks()[kind];
  if(kind==='train'&&hasIntercity)return intercityPicker(options.train);
  if(kind==='train'&&japanRoute){
    const picker=japanPicker(options.train);
    if(picker)return picker;
  }
  if(kind==='train'&&THSR){
    const choices=TRAINS.thsr.map(v=>{
      const st=v.key==='n700st';
      const features=st?L('扁平長車鼻、橘黑雙線','Low nose, orange and black stripes','低い先頭部とオレンジ・黒の帯'):L('橘色腰帶繞過鼻尖','Orange band around the nose','先端を回り込むオレンジの帯');
      return `<button type="button" data-train="${v.key}" class="lobby-choice hsr-choice" aria-pressed="${v===selected}">
        <img alt="" src="${painting(st?v.key:'thsr')}">
        <span><b>${v.name}</b><small>${features}</small><small>${formationText(v)}</small></span>
        ${v===selected?liIcon('check'):''}
      </button>${vehicleLinks(v,true)}`;
    });
    return choices.join('')+`<p class="hsr-note">${L('最高營運時速皆為 300 公里。','Both trains have a top service speed of 300 km/h.','どちらも営業最高速度は300km/hです。')} ${TRAINS.thsr[1].note}</p>`;
  }
  return lockedIntro(kind)+options[kind].map((v,index)=>{
    const locked=kind==='train'?!trainUnlocked(v):kind==='env'?!envUnlocked(v):false;
    const detail=kind==='train'?specText(v):kind==='env'?v.key==='showers'?L('晴 → 雨 → 放晴','Sun → rain → sun','晴れ → 雨 → 晴れ'):fmtClock(v.clock).slice(0,5):v.desc;
    const badge=locked?unlockPlan(v):null;
    const row=`<button type="button" data-${kind}="${v.key}" class="lobby-choice" aria-pressed="${v===selected}" ${locked?'aria-expanded="false" aria-controls="unlock-'+index+'" data-locked="true"':''}>
      ${kind==='env'&&routeScene?'<canvas width="280" height="144" aria-hidden="true" hidden></canvas>':''}
      <span><b>${v.name}</b><small>${detail}</small>${locked?'<small class="unlock-hint">'+(badge.label||v.reqText)+' · '+L('如何解鎖？','How to unlock','解除方法')+'</small>':''}</span>${locked?liIcon('lock'):v===selected?liIcon('check'):''}
    </button>`;
    const details=locked?'<div class="lock-details" hidden id="unlock-'+index+'">'+unlockNote(v)+'</div>':'';
    return row+details+(kind==='train'?vehicleLinks(v,true):'');
  }).join('');
}

/* 主圖下緣的一排路線，點了就換 */
function lineRowHTML(){
  return `<div class="platform line-row">
    <nav class="line-shelf" aria-label="${lobbyLabel.lines}">
      ${routeStages.map(t=>{
        const lang=LANG==='en'?1:0;
        const leg=t.stations[0][lang]+'–'+t.stations.at(-1)[lang];
        return `<a class="line-card" data-journey="${t.id}" href="${lobbyURL(LANG,t.base,t.id)}" aria-label="${LINE_NAME} · ${leg}" ${t===ROUTE.journey?'aria-current="page"':''}>
          <img draggable="false" alt="" width="88" height="57" src="${tripCover(t)}"><b>${leg}</b></a>`;
      }).join('')}
      ${Object.entries(LINES).map(([key,[region,,,name]])=>{
        const stations=ROUTES[key].stations;
        return `<a class="line-card" href="${lobbyURL(LANG,key)}" data-route="${key}" data-region="${region}" title="${stName(stations[0])} ${L('至','to','〜')} ${stName(stations.at(-1))}" ${!routeStages.length&&key===ROUTE.key?'aria-current="page"':''}>
          <img draggable="false" alt="" width="88" height="57" src="${cardPainting(key)}"><b>${name}</b></a>`;
      }).join('')}
    </nav>
    <span class="shelf-position" aria-hidden="true"><i></i></span>
    <button type="button" id="prevLines" aria-label="${L('往前瀏覽路線','Previous routes','前の路線')}">${liIcon('left')}</button>
    <button type="button" id="nextLines" aria-label="${L('往後瀏覽路線','Next routes','次の路線')}">${liIcon('right')}</button>
  </div>`;
}
// The dialog uses the same station and rolling stock data as the simulator.
// Only aliases unavailable in the current language need a separate lookup.
const lineAliases={
  hualien:'花東線 台鐵 臺鐵 TRA',pingxi:'平溪線 平渓線 台鐵 TRA',alishan:'阿里山 祝山 森林鐵路',
  tamsui:'台北捷運 淡水信義線 北捷 MRT',thsr:'台灣高鐵 台湾高鉄 HSR High Speed Rail',
  airport:'桃園機場捷運 桃園空港 機捷 MRT',enoden:'江之電 江ノ電 江ノ島電鉄',
  keiyo:'JR京葉線',haneda:'羽田機場 羽田空港 京急空港線 Keikyu',shinkansen:'東海道新幹線',
  keikyu:'京急本線',yamanote:'JR山手線',chuo:'JR中央線 中央快速線'
};
function lineSearchKey(value){
  return String(value??'').normalize('NFKD').toLowerCase().replace(/臺/g,'台')
    .replace(/[\u0300-\u036f\s’'・.‐‑–-]/g,'');
}
const tripLabel=()=>{
  const n=typeof ISLAND_DATA==='undefined'?79:ISLAND_DATA.length+2;
  return L('台灣鐵道旅行・全 '+n+' 段','Taiwan rail trips · '+n+' sections','台湾の鉄道旅・全'+n+'区間');
};
function linePickerHTML(){
  const label=L('搜尋路線、車站或車型','Search routes, stations or trains','路線・駅・車両を検索');
  const filters={all:L('全部','All','すべて'),TW:regionName('TW'),JP:regionName('JP'),saved:L('收藏','Saved','お気に入り')};
  return `<div class="pick-tools">
    <label>${liIcon('search')}<input id="lineSearch" type="search" enterkeyhint="search" autocomplete="off" maxlength="80" aria-label="${label}" placeholder="${label}"></label>
    <div class="pick-filters">${Object.entries(filters).map(([key,text])=>`<button type="button" data-filter="${key}" aria-pressed="${key==='all'}">${text}</button>`).join('')}</div>
  </div>
  <div class="pick-results">
    <a class="trip-directory" href="${lobbyURL(LANG,'taiwan')}">${tripLabel()}</a>
    <div class="trip-matches"></div>
    <nav class="pick-list" aria-label="${lobbyLabel.lines}">${['TW','JP'].map(region=>`
      <h3 data-group="${region}">${regionName(region)}</h3>
      ${Object.entries(LINES).filter(([,v])=>v[0]===region).map(([key,[,no,,name]])=>{
        const stops=ROUTES[key].stations, current=key===ROUTE.key&&!ROUTE.journey, tag=current?'button':'a';
        return `<div class="pick-row" data-line="${key}">
          <${tag} class="pick-target" ${current?'type="button" aria-current="page"':'href="'+lobbyURL(LANG,key)+'"'}>
            <img alt="" width="80" height="54" src="${cardPainting(key)}">
            <span><b>${name}${current?liIcon('check'):''}</b>
            <small>${stName(stops[0])} ${L('至','to','〜')} ${stName(stops.at(-1))}</small>
            <small class="pick-detail">${stops.length} ${L('站','stops','駅')} · ${stops.at(-1).pos/1000} km</small></span>
          </${tag}>
          <button type="button" class="pick-save" aria-label="${L('收藏','Save','お気に入り')} ${name}">${liIcon('star')}</button>
        </div>`;
      }).join('')}`).join('')}</nav>
    <div class="pick-empty" hidden><p></p><button type="button">${L('顯示所有路線','Show all routes','全路線を表示')}</button></div>
  </div>
  <span class="pick-status" role="status"></span>`;
}
function bindLinePicker(area,dialog){
  const input=area.querySelector('#lineSearch'), list=area.querySelector('.pick-results');
  // Mobile keyboards can cover the results without changing the layout viewport.
  const viewport=window.visualViewport;
  if(viewport){
    const fit=()=>{
      const compact=viewport.scale===1&&innerHeight-viewport.height>90;
      dialog.toggleAttribute('data-keyboard',compact);
      if(compact){
        dialog.style.setProperty('--pick-top',viewport.offsetTop+4+'px');
        dialog.style.setProperty('--pick-height',Math.max(0,viewport.height-8)+'px');
      }
    };
    viewport.addEventListener('resize',fit);
    viewport.addEventListener('scroll',fit);
    dialog.addEventListener('close',()=>{
      viewport.removeEventListener('resize',fit);
      viewport.removeEventListener('scroll',fit);
      dialog.removeAttribute('data-keyboard');
      dialog.style.removeProperty('--pick-top');
      dialog.style.removeProperty('--pick-height');
    },{once:true});
    fit();
  }
  const fav=new Set(load('cabFavoriteRoutes',[]).filter(k=>typeof k==='string'&&Object.hasOwn(LINES,k)));
  const entries=Array.from(list.querySelectorAll('.pick-row'),row=>{
    const key=row.dataset.line, [region,no,stamp,name,place]=LINES[key], route=ROUTES[key];
    const names=[key,region+no,stamp,name,place,route.name,lineAliases[key]].map(lineSearchKey);
    const items=[
      ...route.stations.map(st=>({label:stName(st),terms:[st.name,st.ja,st.en,st.no].map(lineSearchKey)})),
      ...lineFleets[key].map(train=>({label:train.name,train,terms:[
        train.name,train.key==='e1000'?'1000形':train.key,traStock[train.key]?.[0],
        ...(TRA_SERVICE[train.key]||[]),train.key==='ppush'?'PP自強號':''
      ].map(lineSearchKey)}))
    ];
    const detail=row.querySelector('.pick-detail'), initial=detail.textContent;
    const star=row.querySelector('.pick-save');
    star.setAttribute('aria-pressed',fav.has(key));
    star.title=star.getAttribute('aria-label');
    star.onclick=()=>{
      if(fav.has(key))fav.delete(key);else fav.add(key);
      save('cabFavoriteRoutes',[...fav]);
      star.setAttribute('aria-pressed',fav.has(key));
      if(filter==='saved'){
        const idx=entries.filter(e=>!e.row.hidden).findIndex(e=>e.key===key);
        update(false);
        const buttons=list.querySelectorAll('.pick-row:not([hidden]) .pick-save');
        (buttons[idx]||buttons[idx-1]||list.querySelector('.pick-empty button')).focus();
      }
    };
    const target=row.querySelector('.pick-target');
    return {row,key,region,names,items,detail,initial,target,href:target.getAttribute('href')};
  });
  let filter='all';
  function update(reset=true){
    const query=lineSearchKey(input.value), groups={TW:0,JP:0};
    let stock;
    for(const {row,key,region,names,items,detail,initial,target,href} of entries){
      const match=items.find(item=>item.terms.some(s=>s.includes(query)));
      const byLine=names.some(s=>s.includes(query));
      row.hidden=!(filter==='all'||filter===region||filter==='saved'&&fav.has(key))||(!byLine&&!match);
      if(row.hidden)continue;
      groups[region]++;
      if(key==='hualien'){
        stock=!byLine&&match.train;
        if(href)target.href=stock?href+'?train='+trainSlug(stock):href;
        else target.onclick=()=>{
          dialog.close();
          if(stock){
            if(trainUnlocked(stock)){pickTrain(stock);updateDeparture();}
            else{openLobbyDialog('train');$('lobbyPanel').querySelector('[data-train="'+stock.key+'"]').click();}
          }
        };
      }
      detail.textContent=byLine?initial:match.label;
      detail.classList.toggle('matched',!byLine);
    }
    const matches=list.querySelector('.trip-matches'), taiwan=filter==='TW'||filter==='all';
    list.querySelector('.trip-directory').hidden=!taiwan||!!query;
    const regional=stock&&intercityFleet.includes(stock);
    const sections=taiwan&&query&&typeof ISLAND_DATA!=='undefined'?ISLAND_DATA.filter(t=>
      (regional&&intercityTrips.includes(t.id))||[t.id,...t.name,...t.stations.flatMap(st=>st.slice(0,2))].some(v=>lineSearchKey(v).includes(query))):[];
    matches.innerHTML=sections.map(t=>{
      const name=st=>st[LANG==='en'?1:0];
      const car=regional&&intercityTrips.includes(t.id)?'?train='+trainSlug(stock):'';
      return `<a href="${lobbyURL(LANG,t.base,t.id)}${car}">${L(...t.name)} · ${name(t.stations[0])} — ${name(t.stations.at(-1))}</a>`;
    }).join('');
    const count=groups.TW+groups.JP+sections.length;
    for(const h of list.querySelectorAll('[data-group]'))h.hidden=!groups[h.dataset.group];
    for(const b of area.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',filter===b.dataset.filter);
    const empty=list.querySelector('.pick-empty');
    empty.hidden=count>0;
    if(!count)empty.querySelector('p').textContent=filter==='saved'&&!fav.size?
      L('點路線旁的星號，就能收藏在這台裝置。','Tap a star to save a route on this device.','星を押すと、この端末に路線を保存できます。'):
      L('找不到符合的路線，試試其他站名或車型。','No routes found. Try another station or train.','該当する路線がありません。別の駅名や車両名で検索してください。');
    area.querySelector('.pick-status').textContent=L(count+' 條路線',count+(count===1?' route':' routes'),count+' 路線');
    if(reset)list.scrollTop=0;
  }
  if(ROUTE.key!=='hualien')list.querySelector('[aria-current]')?.addEventListener('click',()=>dialog.close());
  list.querySelector('.pick-empty button').onclick=()=>{input.value='';filter='all';update();input.focus();};
  for(const b of area.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;update();};
  input.oninput=()=>update();
  input.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229||!['Enter','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    const results=list.querySelectorAll('.pick-row:not([hidden]) .pick-target');
    if(e.key==='Enter'&&results.length===1)results[0].click();
    else results[0]?.focus();
  };
  update();
  if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
}
function timetableHTML(){
  const practice=L('練習','Practice','練習');
  return `<div class="stop-plan">
    <p><b>${LINE_NAME}</b> · ${L('模擬時刻表','Simulator timetable','ゲーム内時刻表')}</p>
    <table><thead><tr>
      <th scope="col">${L('車站','Station','駅名')}</th><th scope="col">km</th>
      <th scope="col">${L('到站','Arrival','着')}</th><th scope="col">${L('發車','Departure','発')}</th>
      <th scope="col">${L('停車','Stop','停車')}</th>
    </tr></thead>
    <tbody>${STATIONS.map((st,i)=>`<tr>
      <th scope="row">${stName(st)}</th><td>${(st.pos/1000).toFixed(1)}</td>
      <td>${i?'<time>'+fmtClock(BASE_CLOCK+st.arr)+'</time>':'—'}</td>
      <td>${i<STATIONS.length-1?'<time>'+fmtClock(BASE_CLOCK+st.dep)+'</time>':'—'}</td>
      <td>${i?`<button type="button" data-practice="${i}" aria-label="${practice} · ${stName(st)}">${practice}</button>`:''}</td>
    </tr>`).join('')}</tbody></table>
  </div>`;
}

// Keep the timetable, practice start and viewing notes on the same station
// indices. Dwell at the previous stop is not part of the running time.
function stopListHTML(){
  const heading=L('遊戲時刻 · 選站查看沿途風景與月台','Game times · Select a stop for scenery and platforms','ゲーム内時刻・駅を選んで車窓とホームを確認');
  const rows=STATIONS.map((st,i)=>{
    const km=(st.pos-STATIONS[0].pos)/1000;
    return `<li><button class="stop-point" type="button" data-stop-index="${i}" aria-expanded="false" aria-controls="stopReading">
      <span>${stName(st)}</span><small>${Number(km.toFixed(2))} km</small>
      <time>${fmtClock(BASE_CLOCK+(i?st.arr:st.dep))}</time>${liIcon('down')}
    </button></li>`;
  }).join('');
  return `<p class="stop-heading">${heading}</p><div class="stop-board">
    <ol class="lobby-stops">${rows}</ol><section id="stopReading" class="stop-reading" aria-live="polite" hidden></section></div>
    <button type="button" class="plan-link" data-dialog="stops" aria-haspopup="dialog">${liIcon('clock')}${L('查看時刻與停車練習','Timetable & stop practice','時刻表・停車練習')}</button>`;
}
function stopReadingHTML(i){
  const st=STATIONS[i],prev=STATIONS[i-1],next=STATIONS[i+1];
  const from=prev||st,to=prev?st:next;
  const sec=to.arr-from.dep;
  const duration=L(`${Math.floor(sec/60)} 分 ${sec%60} 秒`,`${Math.floor(sec/60)} min ${sec%60} s`,`${Math.floor(sec/60)}分${sec%60}秒`);
  const clock=seconds=>fmtClock(BASE_CLOCK+seconds);
  const rail=L('月台','Platform','ホーム');
  const facts=st.note||(!ROUTE.journey&&!ROUTE.metro&&FACTS[st.name]?.t);
  // Each stretch owns its points once. A departure has no preceding stretch.
  // The tour's opening narration already appears in the trip summary.
  const summary=ROUTE.journey&&L(...ROUTE.journey.desc);
  const sights=(TOUR_POI[ROUTE.key]||[]).filter(([at,,,copy])=>
    copy&&copy!==summary&&at<=st.pos&&(!prev||at>prev.pos));
  const place=stName(st),sign=st.no||st.code;
  const side={L:L('看左邊','Left window','左側'),R:L('看右邊','Right window','右側'),F:L('看前方','Ahead','前方')};
  const entry=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
  const approach=prev?i:i+1;
  const destinations=ROUTE.metro?'':sights.map(([,dir,name,copy])=>`<p><strong>${name}</strong>${side[dir]?`<small>${side[dir]}</small>`:''}<br>${copy}</p>`).join('');
  return `<h3>${sign?`<small>${sign}</small> `:''}${place}</h3>
    <dl>${prev?entry(L('到站','Arrive','着'),clock(st.arr)):''}
      ${next?entry(L('發車','Depart','発'),clock(st.dep)):''}
      ${entry(rail,platformName(st))}</dl>
    <p class="stop-leg">${stName(from)} → ${stName(to)} · ${(to.pos-from.pos).toLocaleString(LANG==='zh'?'zh-TW':LANG)} m · ${duration}</p>
    ${facts&&(ROUTE.metro||!sights.some(p=>p[3]===facts))?`<p>${facts}</p>`:''}
    ${destinations}
    <button type="button" class="stop-trial" data-trial-index="${approach}">${liIcon('practice')}${L('練習停靠','Practise stopping at','停車練習')} ${stName(STATIONS[approach])}</button>`;
}
function bindStopBoard(){
  const board=$('lineNotes').querySelector('.stop-board'),reading=$('stopReading');
  if(!board||STATIONS.length<2)return;
  const compact=matchMedia('(max-width:720px)');
  let active;
  function place(){
    if(!active&&!compact.matches){show(board.querySelector('[data-stop-index="1"]'));return;}
    // Move the same reading pane under the expanded stop on a phone.
    const host=active&&compact.matches?active.parentElement:board;
    if(active){
      if(compact.matches)active.removeAttribute('aria-disabled');
      else active.setAttribute('aria-disabled','true');
    }
    if(reading.parentElement!==host)host.append(reading);
  }
  function show(button){
    if(active===button&&!compact.matches)return;
    active?.removeAttribute('aria-disabled');
    active?.setAttribute('aria-expanded','false');
    active=active===button?null:button;
    active?.setAttribute('aria-expanded','true');
    reading.hidden=!active;
    if(active)reading.innerHTML=stopReadingHTML(Number(active.dataset.stopIndex));
    place();
  }
  board.onclick=e=>{
    const trial=e.target.closest('[data-trial-index]');
    if(trial){startGame(false,{mode:'practice',stop:Number(trial.dataset.trialIndex)});return;}
    const b=e.target.closest('[data-stop-index]');
    if(!b)return;
    const before=b.getBoundingClientRect().top;
    show(b);
    if(compact.matches){
      const delta=b.getBoundingClientRect().top-before;
      if(delta)ovCard.closest('.overlay')?.scrollBy({top:delta,behavior:'instant'});
      if(active)active.parentElement.scrollIntoView({block:'nearest'});
    }
  };
  place();
  compact.addEventListener('change',place,{signal:stopLayout.signal});
}
let stopLayout;
function updateDeparture(){
  const landscape=ovCard.querySelector('.landscape');
  if((THSR||ROUTE.key==='hualien')&&landscape.dataset.train!==TRAIN.key){
    routeScene?.dispose();
    landscape.outerHTML=scenery();
    const next=ovCard.querySelector('.landscape');
    if(THSR)ovCard.querySelector('.line-card[aria-current] img').src=cardPainting(ROUTE.key);
    revealPoster(next);
    routeScene=createRailScene(next,ROUTE.key);
    $('sceneMotion').hidden=!routeScene;
    motionState(ovCard.classList.contains('motion-off'));
  }
  const mins=Math.round(STATIONS.at(-1).arr/60);
  $('rideTime').textContent=L('約 '+mins+' 分鐘','~'+mins+' min','約'+mins+'分');
  if(hsrApproach)$('approachTime').textContent=hsrApproach.duration();
  ovCard.querySelector('.journey').dataset.env=ENV.key;
  window.zhushan?.forecast();
  $('cabPicks').innerHTML=picksHTML();
  if($('depotTicket')){
    $('depotTicket').innerHTML=depotTicket(TRAIN);
    for(const a of ovCard.querySelectorAll('.edition-links a')){
      const url=new URL(a.href);
      if(ROUTE.extended)url.searchParams.set('extended','1');
      url.searchParams.set('train',trainSlug(TRAIN));
      a.href=url.href;
    }
  }
  stopLayout?.abort();
  stopLayout=new AbortController();
  $('lineNotes').innerHTML=stopListHTML()+routeNotesHTML();
  bindStopBoard();
  if(ROUTE.journey&&LANG==='zh'){
    const article={yilanWest:3483,yilanHills:3508,yilanCoast:3509,yilanPlain:3511,yilanLuodong:3512,yilanSuao:3513,
      northNanao:3519,northHeping:3520,northChongde:3521,northHualien:3522}[ROUTE.journey.id];
    if(article)$('lineNotes').insertAdjacentHTML('beforeend',`<a class="full-line" href="https://sectools.tw/archives/${article}" target="_blank" rel="noopener">${stName(STATIONS[0])}到${stName(STATIONS.at(-1))}的遊戲圖文遊記</a>`);
  }
  if(isN700ST())$('lineNotes').insertAdjacentHTML('beforeend',`<p class="story">${TRAIN.note}</p><a class="full-line" href="https://www.thsrc.com.tw/event/thsr20/n700st/index.html" target="_blank" rel="noopener">${L('看台灣高鐵 N700ST 實車','See the real THSR N700ST','台湾高鉄 N700ST の実車を見る')}</a>`);
  if(ROUTE.key==='hualien')$('lineNotes').insertAdjacentHTML('beforeend',`<p class="story">${L(
    '吉安出站後持續爬坡，木瓜溪橋前減速至 '+LIMITS[2].v+' km/h。過橋後往志學下坡，注意惰行時的速度。',
    'Climb out of Ji’an, slow to '+LIMITS[2].v+' km/h before the Mugua River and watch your coasting speed downhill to Zhixue.',
    '吉安を出ると上り坂。木瓜渓の手前で'+LIMITS[2].v+' km/hに減速し、志学までの下り坂では惰行中の速度に注意。'
  )}</p><a class="full-line" href="https://www.ey.gov.tw/File/96FF49170F750F87#page=175" target="_blank" rel="noopener">${L('參考運轉圖 4.2-4 · 坡度、限速與號誌配置為模擬估算','Reference chart 4.2-4 · Grades, limits and signals are simulated','参考運転曲線 4.2-4・勾配・制限区間・信号の配置は推定')}</a>`);
  if(ROUTE.key==='pingxi'&&!ROUTE.journey)$('lineNotes').insertAdjacentHTML('beforeend',`<p class="story">${L(
    '路線、橋梁、隧道與河道取自 OpenStreetMap，地形取自公開的數值高程資料。坡度由高程估算，速限由彎道半徑估算。時刻、號誌與街景細節為遊戲設定。',
    'Track, bridges, tunnels and river follow OpenStreetMap. The terrain comes from open elevation data. Grades are estimated from that data and speed limits from curve radius. Timings, signals and street details are simulated.',
    '線路・橋・トンネル・川は OpenStreetMap、地形は公開標高データに基づきます。勾配は標高から、制限速度は曲線半径からの推定です。時刻・信号・街並みの細部はゲーム用の設定です。'
  )} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a></p>`);
  if(REGION==='JP'){
    $('lineNotes').insertAdjacentHTML('beforeend',`<a class="full-line" href="${LANG_PATH[LANG]}japan/line/${ROUTE.key}/">${L('日本路網圖、各站與轉乘','Japan map, stations & transfers','路線図・駅・乗換案内')}</a>`);
    const lesson=['chuo','keikyu','haneda'].includes(ROUTE.key)?'?line='+ROUTE.key+'#stops':'#announcements';
    $('lineNotes').insertAdjacentHTML('beforeend',`<a class="full-line pa-guide" href="${LANG_PATH[LANG]}japan/guide/${lesson}">${L('日本列車種別與車內廣播','Japanese train types & announcements','列車種別と車内放送')}</a>`);
    if(ROUTE.tokyoJR)$('lineNotes').insertAdjacentHTML('beforeend',`<p class="story">${L('彎道依日本國土交通省公開圖資調整。坡度、速限、性能、時刻與沿線景觀為模擬設定。','Curves follow the published alignment. Grades, speed limits, train performance, timings and scenery are simulated.','線形は公開データをもとに調整。勾配・制限速度・車両性能・時刻・沿線風景はゲーム用の設定です。')} <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html">国土交通省 N02-25</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>`);
  }
  const guide={airport:'a',tamsui:'r'}[ROUTE.key];
  if(guide) $('lineNotes').insertAdjacentHTML('beforeend',`<a class="full-line" href="${LANG_PATH[LANG]}metro/${guide}/">${L('查看全線站序與區間駕駛','Full line & section simulator','全駅の案内と区間運転')}</a>`);
}
function syncSound(){
  const b=$('trainSound');
  b.setAttribute('aria-pressed',sfxOn);
  b.title=b.getAttribute('aria-label');
  b.innerHTML=liIcon(sfxOn?'sound':'mute');
}
const SUN='<svg class="li-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON='<svg class="li-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>';
// 淺色／深色：整個網站共用 localStorage theme（駕駛中固定深色駕駛室）
function bindTheme(){
  const b=$('siteTheme'); if(!b) return;
  const paint=()=>{const light=document.documentElement.dataset.theme==='light'; b.innerHTML=light?MOON:SUN;
    const m=document.querySelector('meta[name=theme-color]'); if(m) m.content=light?'#f4f6f5':'#0b1016';};
  b.onclick=()=>{const t=document.documentElement.dataset.theme==='light'?'dark':'light'; document.documentElement.dataset.theme=t; try{localStorage.setItem('theme',t)}catch(e){} paint();};
  paint();
}
function bindCatalogue(){
  bindTheme();
  const shelf=ovCard.querySelector('.line-shelf'), prev=$('prevLines'), next=$('nextLines');
  const slider=shelf.nextElementSibling.firstElementChild;
  // 兩端還有路線時才出現箭頭
  function arrows(){
    const width=shelf.scrollWidth;
    if(!width||!shelf.clientWidth)return;
    const ratio=Math.min(1,shelf.clientWidth/width);
    slider.parentElement.hidden=ratio>=1;
    slider.style.width=(100*ratio)+'%';
    slider.style.transform='translateX('+(100*Math.max(0,Math.min(width-shelf.clientWidth,shelf.scrollLeft))/shelf.clientWidth)+'%)';
    prev.hidden=shelf.scrollLeft<=4;
    next.hidden=shelf.scrollLeft+shelf.clientWidth>=shelf.scrollWidth-4;
  }
  const scrollCards=direction=>shelf.scrollBy({left:direction*shelf.clientWidth*.7,behavior:reduceMotion.matches?'instant':'smooth'});
  prev.onclick=()=>scrollCards(-1);
  next.onclick=()=>scrollCards(1);
  shelf.onscroll=arrows;
  const current=shelf.querySelector('[aria-current]');
  shelf.scrollLeft=current.offsetLeft-(shelf.clientWidth-current.offsetWidth)/2;
  new ResizeObserver(arrows).observe(shelf);
  arrows();
  if(ROUTE.journey&&!current.dataset.journey)current.removeAttribute('aria-current');
  else current.onclick=e=>e.preventDefault();
}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function motionState(paused){
  ovCard.classList.toggle('motion-off',paused);
  routeScene?.pause(paused);
  const b=$('sceneMotion');
  b.title=paused?L('播放插畫動畫','Play animation','アニメーションを再生'):L('暫停插畫動畫','Pause animation','アニメーションを一時停止');
  b.setAttribute('aria-label',b.title);
  b.innerHTML=liIcon(paused?'play':'pause');
}
reduceMotion.addEventListener('change',()=>{ if(curOv==='title' && $('sceneMotion')) motionState(reduceMotion.matches || load('cabStill',false)); });

const lightingLevels = () => [
  ['auto',L('自動','Auto','自動')],
  ['eco',L('省電','Eco','省電力')],
  ['standard',L('標準','Standard','標準')],
  ['fine',L('細緻','High','高精細')]
];
function lightingPicker(){
  if(!window.railFX)return '';
  const title=L('光影與效能','Lighting & performance','光とパフォーマンス');
  return `<fieldset class="fx-picker">
    <legend>${title}</legend>
    <div>${lightingLevels().map(([id,name])=>`<label>
      <input type="radio" name="railLight" value="${id}"${railFX.mode===id?' checked':''}>
      <span>${name}</span></label>`).join('')}</div>
    <small id="fxHint"></small>
  </fieldset>`;
}
function showLightingHint(){
  const hint=$('fxHint');
  if(!hint||!window.railFX)return;
  const level=lightingLevels()[railFX.level+1][1];
  hint.textContent={
    auto:L(`目前為${level}。行駛時依畫面流暢度調整光影，保留清晰的儀表與號誌。`,
      `Now on ${level}. Lighting adapts to frame rate while gauges and signals stay clear.`,
      `現在は「${level}」。計器や信号の見やすさを保ちながら、走行中の負荷に合わせて光と影を調整します。`),
    eco:L('減少反光和陰影更新，適合手機發熱或電量偏低時使用。','Fewer reflections and shadow updates to reduce power use.','反射と影の更新を抑え、消費電力を節約します。'),
    standard:L('保留環境光與近景陰影，減少遠處細節。','Keep ambient light and nearby shadows with less distant detail.','環境光や近くの影を残し、遠景の描画を軽くします。'),
    fine:L('加強材質反光和動態陰影。手機較耗電，若卡頓可切回自動。','Detailed reflections and shadows use more power. Switch to Auto if needed.','反射と影を細かく描きます。動きが重い場合は自動に戻してください。')
  }[railFX.mode];
}
window.addEventListener('railfxchange',showLightingHint);

function openLobbyDialog(kind,tab=0){
  const dialog=$('lobbyDialog'), area=$('lobbyPanel');
  const fromTicket=kind==='train'&&document.activeElement?.id==='depotTicket';
  const panels={
    book:()=>'',
    duties:dutiesHTML,practice:practiceHTML,
    approach:()=>hsrApproach.panel(),
    lines:linePickerHTML,
    settings:()=>lightingPicker()+settingsHTML()+adHTML('settings'),
    collect:()=>careerHTML()+adHTML('collect'),
    stops:()=>timetableHTML()+routeNotesHTML()+sightsHTML(),
    help:()=>{
      const template=document.createElement('template');
      template.innerHTML=drivingManual();
      template.content.querySelector('#ovGo').remove();
      return template.content.querySelector('.help').outerHTML;
    },
  };
  dialog.dataset.kind=kind;
  $('lobbyHeading').textContent=lobbyLabel[kind];
  area.innerHTML=panels[kind]?panels[kind]():optionsHTML(kind);
  if(kind==='book')runBook.bind(area,dialog,tab);
  if(kind==='env') routeScene?.previews(area);
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  area.scrollTop=0;
  if(kind==='lines') bindLinePicker(area,dialog);
  if(kind==='approach') hsrApproach.bind(area,dialog);
  if(kind==='duties'||kind==='practice'||kind==='stops') bindServiceDialog(area,dialog);
  if(kind==='settings'){
    showLightingHint();
    area.querySelectorAll('input[name="railLight"]').forEach(button=>{
      button.onchange=()=>{ if(button.checked)window.railFX.select(button.value); };
    });
    $('sfxTog').onchange=e=>{ setSfx(e.target.checked); syncSound(); };
    $('voiceTog').onchange=e=>setVoice(e.target.checked);
    bindVoiceChoices(area);
    $('subsTog').onchange=e=>setSubs(e.target.checked);
    window.jpPA?.bindSettings(area);
    if(typeof bindLayoutPick==='function')bindLayoutPick();
    if(typeof bindNextPick==='function')bindNextPick();
    $('ovHelp2').onclick=()=>openLobbyDialog('help');
    area.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{ if(b.dataset.lang!==LANG) setLang(b.dataset.lang); });
    const ib=$('ovInstall');
    if(ib){
      ib.hidden=!window.__installPrompt;
      ib.onclick=()=>{ window.__installPrompt?.prompt(); window.__installPrompt=null; ib.hidden=true; };
    }
  }
  if(kind==='collect')bindCareer(area,dialog,tab);
  for(const b of area.querySelectorAll('[data-challenge]'))b.onclick=()=>{
    const req=b.dataset.challenge;
    if(req==='night')setEnv('night');
    if(req==='sunrise')setEnv('dawn');
    if(req==='pro_enoden')setDiff('pro');
    dialog.close();
    updateDeparture();
    startGame(false,{mode:'regular'});
  };
  area.querySelectorAll('.lobby-choice').forEach(b=>b.onclick=()=>{
    if(b.hasAttribute('data-locked')){
      const detail=$(b.getAttribute('aria-controls')),show=detail.hidden;
      for(const locked of area.querySelectorAll('[data-locked]')){
        $(locked.getAttribute('aria-controls')).hidden=true;
        locked.setAttribute('aria-expanded','false');
      }
      detail.hidden=!show;b.setAttribute('aria-expanded',String(show));
      if(show)detail.scrollIntoView({block:'nearest'});
      return;
    }
    const k=b.dataset[kind];
    if(kind==='diff') setDiff(k);
    if(kind==='env'){
      setEnv(k);
      // 使用者自行選時段後，重新整理不應跳回分享者的設定。
      const url=new URL(location.href);
      if(url.searchParams.has('weather')){
        url.searchParams.delete('weather');
        history.replaceState(history.state,'',url);
      }
    }
    if(kind==='train'){
      pickTrain(TRAINS[ROUTE.key].find(t=>t.key===k));
    }
    if(kind==='style' && k!==STYLE) setStyle(k);
    dialog.close();
    updateDeparture();
    (fromTicket?$('depotTicket'):$('cabPicks').querySelector('[data-dialog="'+kind+'"]')).focus({preventScroll:true});
  });
  if(adsOn()) setTimeout(adFill,60);
}

const japanRoute=['yamanote','chuo','keiyo','shinkansen','keikyu','haneda','enoden'].includes(ROUTE.key);
// Model gallery links can request any stock on the current line. A metro
// interval supplies its own service and stock. Keep the unlock check below.
let requestedTrain=!ROUTE.metro&&selectedStock();

// Keep each one-tap launch intact, alongside its independently shareable guide.
function gameTile(launch,slug){
  const tile=document.createElement('article'),home=document.createElement('a');
  const title=launch.querySelector('strong').textContent;
  home.className='game-home';
  home.href=LANG_PATH[LANG]+'games/'+slug+'/';
  const label=L('遊戲首頁','Game page','ゲーム紹介');
  home.setAttribute('aria-label',title+' · '+label);
  home.innerHTML=liIcon('help')+label;
  launch.classList.add('game-launch');
  launch.dataset.action=L('開始','Play','開始');
  launch.setAttribute('aria-label',L('開始','Play','開始')+' · '+title);
  launch.replaceWith(tile);
  tile.append(launch,home);
  return tile;
}

function playShelf(){
  const games=[
    ['track','track/',L('森町鐵道','Forest Rails','森町鉄道'),
      L('鋪軌載客，限時抵達終點。','Lay track, pick up passengers and beat the clock.','線路を敷き、乗客を乗せて時間内に終点へ。')],
    ['dispatch','dispatch/',L('夜班調度室','Night Dispatch','夜の運行指令室'),
      L('從港口到雪山，跟著節拍挑戰六個夜班。','Guide trains through six shifts, from port to mountain.','港から雪山まで、リズムに乗って6つの夜勤に挑戦。')],
    ['lofi','lofi/',L('鐵道放映室','Railway Lo-fi','鉄道シアター'),
      L('聽 Lo-fi，沿海灣、縱谷與雪山慢行。','A train, a clock and music by the sea, in the fields or in the snow.','海、田園、雪山を走る列車を眺めながら、音楽でひと息。')],
    ['zero','hualien/?zero=1',L('零號列車','Train Zero','零号列車'),
      L('突破音速，或選無盡模式繞行到天亮。','Break the sound barrier or ride until dawn.','音速を超えて、朝までエンドレス運転。')],
    ['bento','bento/make/',L('鐵路便當','Railway bento','鉄道弁当'),
      L('挑主菜、排配菜，做一盒自己的鐵路便當。','Pack a railway bento with your favorite sides.','主菜とおかずを詰めて、自分だけの駅弁を作ろう。')],
    ['models','trains/models/',L('列車模型館','Model trains','鉄道模型館'),
      L('轉動模型，細看車身塗裝。','Spin each model to explore its shape and livery.','模型を回して、車両の形や塗装を見てみよう。')]
  ];
  return `<section class="platform play-shelf" aria-labelledby="playTitle">
    <h2 id="playTitle" class="hall-title">${L('鐵道遊樂室','Railway arcade','鉄道の遊び場')}<a href="${LANG_PATH[LANG]}games/">${L('全部遊戲','All games','すべて見る')}</a></h2>
    <div>${games.map(([key,link,title,note])=>`<a class="${key}-entry" data-game="${key}" href="${LANG_PATH[LANG]}${link}">
      <div><img alt="" loading="lazy" decoding="async" width="640" height="300" src="/art/${key==='zero'||key==='bento'?'guide/'+key+'.webp':'lobby/'+key+'.jpg'}${artVersion}"></div>
      <span><strong>${title}</strong><small>${note}</small></span>
    </a>`).join('')}</div>
  </section>`;
}

// The static edition links directly to both shots. In the lobby keep the
// current frame visible while decoding the requested one, even on a slow link.
function showRideBook(source){
  const book=source.cloneNode(true);
  book.classList.add('platform');
  const figure=book.querySelector('figure'),label=figure.querySelector('figcaption span');
  const views=label.textContent;
  let caption=views,request=0;
  label.setAttribute('aria-live','polite');
  const buttons=Array.from(figure.querySelectorAll('a'),(link,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.innerHTML=liIcon(i?'diff':'film');
    button.append(link.textContent);
    button.setAttribute('aria-pressed',String(!i));
    button.onclick=async()=>{
      const id=++request;
      const current=figure.querySelector('img');
      if(current.src===link.href&&current.naturalWidth){label.textContent=caption;return;}
      const next=new Image(880,495);
      next.alt=link.dataset.alt;
      next.src=link.href;
      label.textContent=L('載入中…','Loading…','読込中…');
      try{await next.decode();}
      catch{
        if(id===request)label.textContent=L('圖片未載入，請再點一次','Tap to retry','再度選択してください');
        return;
      }
      if(id!==request)return;
      current.replaceWith(next);
      for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
      caption=link.dataset.caption||views;
      label.textContent=caption;
    };
    link.replaceWith(button);
    return button;
  });
  ovCard.querySelector('.play-shelf').before(book);
}

function showLobby(){
  const request=requestedTrain;
  requestedTrain=null;
  if(request && trainUnlocked(request))configureTrain(request);
  buildSchedule(DIFF.timeK,TRAIN,ENV);
  routeScene?.dispose();
  routeScene=null;
  if(ROUTE.metro) return showMetroLobby();
  // Old ?trip= links carry the parent line's static article. Only a
  // dedicated trip page supplies its own summary, tips and neighbouring legs.
  const dedicatedTrip=ROUTE.journey&&ROUTE.journey.id===window.FORCE_TRIP;
  const about=!ROUTE.journey||dedicatedTrip?document.querySelector('.app .about'):null;
  const summary=dedicatedTrip&&about?.querySelector(':scope > p:first-of-type');
  if(ROUTE.journey&&!dedicatedTrip)document.title=LINE_NAME+' · '+stName(STATIONS[0])+' — '+stName(STATIONS.at(-1))+' | SecTools.tw';
  ov.scrollTop=0;
  ovCard.className='lobby';
  ovCard.innerHTML=`${lobbyHeader()}
    <main>
      ${typeof photoStickers!=='undefined'?photoStickers.arrival():''}
      ${challengeHTML()}
      ${heroHTML()}
      ${lineRowHTML()}
      <div class="prepare"><div id="cabPicks" class="platform"></div></div>
      ${summary?`<div class="platform line-intro travel-summary">${summary.outerHTML}</div>`:
        ROUTE.journey?`<p class="platform travel-summary">${ROUTE.journey.group==='past'?L('歷史想像・現無客運　','Historical trip · No service · ','歴史再現・現在運休　'):''}${L(...ROUTE.journey.desc)}${ROUTE.journey.note?' '+L(...ROUTE.journey.note):''}</p>`:''}
      ${runBook.desk()}
      ${badgeAlbum.shortcut()}
      ${homeLobby?'':playShelf()}
      <h2 class="platform hall-title" id="travelTitle">${L('查車與轉乘','Maps & journey planning','時刻・乗換案内')}</h2>
      <div class="platform lobby-entries" role="group" aria-labelledby="travelTitle">
        <a class="live-entry" ${homeLobby?'data-live-entry="card"':''} href="${LANG_PATH[LANG]}live/">
          <svg viewBox="0 0 52 40" width="48" aria-hidden="true" fill="none" stroke-width="3">
            <path stroke="#8796a5" d="M30 3c-6 6-14 8-15 16s9 10 8 18"/>
            <path stroke="#f08a2e" d="M37 4c-5 8-12 9-12 17s7 9 6 16" opacity=".8"/>
            <circle cx="21" cy="14" r="5" fill="#e0603a" stroke="#f3f5ec" stroke-width="2"/>
            <circle cx="27" cy="29" r="5" fill="#4f8fe6" stroke="#f3f5ec" stroke-width="2"/>
            <circle cx="21" cy="14" r="10" stroke="#e0603a" stroke-width="1.5" opacity=".45"/>
          </svg>
          <span><strong>${L('台鐵・高鐵即時動態','Live Taiwan train map','台湾の列車マップ')}</strong>
          <small>${L('看地圖追蹤列車位置、查詢誤點','Find departures and follow trains','台湾鉄道・高鉄の時刻と運賃')}</small></span>
          <svg class="live-preview" viewBox="0 0 252 84" aria-hidden="true" fill="none">
            <path d="M9 76L56 29 115 57 148 38 187 61 229 21M72 0l48 84m82 0L158 0M43 0l51 84M139 84L92 0" stroke="currentColor" stroke-width=".9" opacity=".23"/>
            <path d="M0 15h45q10 0 17 7l28 28q7 7 18 7h53q10 0 17 7l23 23" stroke="#279881" stroke-width="3"/>
            <path d="M17 87l21-22q8-8 21-8h49q11 0 20-9l18-18q8-8 19-8h88" stroke="#db8741" stroke-width="4"/>
            <g fill="var(--panel)" stroke="#db8741" stroke-width="3"><circle cx="54" cy="57" r="5"/><circle cx="107" cy="57" r="6"/><circle cx="169" cy="22" r="5"/><circle cx="226" cy="22" r="5"/></g>
            <g class="moving-train" transform="translate(85 57)"><rect x="0" y="-6" width="32" height="12" rx="6" fill="#fff8ee" stroke="#162d42" stroke-width="1.6"/><rect x="4" y="-3" width="21" height="6" rx="2" fill="#e98932"/><path d="M22-4v8M11-5V5" stroke="#162d42" stroke-width="2"/></g>
          </svg>
          <b>${L('看地圖','Open map','地図を見る')}</b>
        </a>
        <a class="japan-entry" href="${LANG_PATH[LANG]}japan/">
          <svg viewBox="0 0 52 44" width="48" aria-hidden="true" fill="none" stroke-width="3.5">
            <path stroke="#83b339" d="M11 25C11 14 18 5 28 5s14 8 14 16-5 18-17 18S11 33 11 25Z"/>
            <path stroke="#dc6b24" d="M2 22h23l9-8h16"/>
            <g fill="var(--panel)" stroke="currentColor" stroke-width="2"><circle cx="11" cy="22" r="4"/><circle cx="41" cy="14" r="4"/><circle cx="25" cy="39" r="3.5"/></g>
          </svg>
          <span><strong>${L('日本鐵道路網','Japan rail map','日本の鉄道路線図')}</strong>
          <small>${L('找東京圈轉乘與機場路線','Tokyo transfers, airports and 3D routes','首都圏の乗換・空港アクセスと3D運転')}</small></span>
          ${entryMap('japan')}
          <b>${L('查轉乘','Explore','乗換案内')}</b>
        </a>
        <a class="fare-entry" href="${LANG_PATH[LANG]}live/route/">
          <svg viewBox="0 0 52 44" width="48" aria-hidden="true" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 11h40v7a4 4 0 0 0 0 8v7H6v-7a4 4 0 0 0 0-8Z" stroke="#358ca7"/>
            <path d="M16 14v2m0 5v2m0 5v2" stroke="#358ca7"/>
            <path d="M24 22h14" stroke="#e59c42"/>
            <circle cx="24" cy="22" r="2" fill="var(--panel)" stroke="currentColor"/>
            <circle cx="38" cy="22" r="2" fill="var(--panel)" stroke="currentColor"/>
          </svg>
          <span><strong>${L('台鐵・高鐵時刻與票價','Taiwan routes & fares','台湾の時刻表と運賃')}</strong>
          <small>${L('從出發站到目的地，比較車程與票價','Compare trip times and fares','所要時間と運賃を比較')}</small></span>
          ${entryMap('fare')}
          <b>${L('查路線','Routes','経路検索')}</b>
        </a>
        <div class="metro-entry"><a href="${LANG_PATH[LANG]}metro/">
          <span class="route-bars" aria-hidden="true"><i></i><i></i><i></i></span>
          <span><strong>${L('捷運・機捷・高雄輕軌','Metro & light rail','MRT・高雄ライトレール')}</strong>
          <small>${L('查站名、找轉乘，選一段自己開','Choose a section to drive','駅・乗換検索と区間運転')}</small></span>
          ${entryMap('metro')}
          <b>${L('捷運導覽','Explore','路線一覧')}</b>
        </a></div>
      </div>
      ${homeLobby?playShelf():''}
      <h2 class="platform hall-title">${L('鐵道資訊與指南','Rail information & guides','鉄道情報とガイド')}</h2>
      <nav class="platform rail-pages" aria-label="${L('鐵道資訊與指南','Rail information and guides','鉄道情報とガイド')}">
        <a href="${LANG_PATH[LANG]}delays/">${liIcon('clock')}${L('誤點榜','Delays','遅延情報')}</a>
        <a href="${LANG_PATH[LANG]}status/">${liIcon('signal')}${L('營運狀態','Status','運行状況')}</a>
        <a href="${LANG_PATH[LANG]}trains/${japanRoute?'japan/':''}">${liIcon('go')}${L('列車圖鑑','Train guide','車両図鑑')}</a>
        <a href="${LANG_PATH[LANG]}museum/${japanRoute?'japan/':''}">${liIcon('station')}${L('鐵道歷史館','History','鉄道の歴史')}</a>
        <a href="${LANG_PATH[LANG]}cab/">${liIcon('diff')}${L('駕駛設備','Cab controls','運転台')}</a>
        <a href="${announcementLink()}">${liIcon('speaker')}${L('車上廣播','Train audio','車内放送')}</a>
        <a href="${LANG_PATH[LANG]}etiquette/">${liIcon('handle')}${L('乘車禮儀','Etiquette','乗車マナー')}</a>
        <a href="${LANG_PATH[LANG]}careers/">${liIcon('staff')}${L('鐵路職務','Careers','鉄道の仕事')}</a>
      </nav>
      <section class="platform route-guide"><h2>${LINE_NAME} · ${lobbyLabel.stops}</h2><div id="lineNotes"></div></section>
      <div class="platform lobby-note"></div>
    </main>
    <footer class="platform">
      <div class="project-support">
        <a href="${GH_URL}" class="project-star" rel="noopener" target="_blank">
          ${SICON.gh}<span>${LANG==='zh'?starThanks.replace('？','？<br class="star-break">'):starThanks}</span>
        </a>
        <a href="${projectHost}/support" class="project-gift" rel="noopener noreferrer" target="_blank">
          ${SICON.coffee}${L('小額贊助','Donate','少額で応援')}
        </a>
        <button id="ovShareSite" type="button">${liIcon('share')}${L('推薦給朋友','Invite a friend','友だちに教える')}</button>
      </div>
      <nav class="edition-links" aria-label="Language"></nav>
      <a href="${LANG_PATH[LANG]}about/">${lobbyLabel.about}</a>
      <a href="${LANG_PATH[LANG]}report/?route=${ROUTE.metro?'metro':ROUTE.key}">${L('問題回報','Report an issue','不具合の報告')}</a>
      <a href="${LANG_PATH[LANG]}privacy/">${L('遊戲資料與隱私','Game data & privacy','ゲームデータとプライバシー')}</a>
      <a href="${projectHost}/privacy-policy" target="_blank" rel="noopener">${L('隱私權政策','Privacy policy','プライバシーポリシー')}</a>
      <a href="${LANG_PATH[LANG]}thanks/">${L('特別致謝','Special thanks','スペシャルサンクス')}</a>
      <a href="${LANG_PATH[LANG]}stickers/">${L('LINE 貼圖','LINE stickers','LINEスタンプ')}</a>
      <a href="${LANG_PATH[LANG]}greetings/">${L('節慶賀圖','Holiday cards','グリーティングカード')}</a>
      ${homeLobby&&window.playHomeIntro?`<button data-home-replay type="button">${liIcon('film')}${L('重播片頭','Replay intro','オープニング再生')}</button>`:''}
      <div class="site-credit">
        <a href="${stUrl('lobby')}" rel="noopener" target="_blank">${L('由 <b>SecTools.tw</b> 設計與維護','Designed and maintained by <b>SecTools.tw</b>','設計・運営 <b>SecTools.tw</b>')}</a>
        <a data-site-version href="${GH_URL}/tags" rel="noopener" target="_blank">${L('版本紀錄','Versions','バージョン')}</a>
      </div>
    </footer>
    <dialog id="lobbyDialog" aria-labelledby="lobbyHeading">
      <header><h2 id="lobbyHeading"></h2><button type="button" aria-label="${L('關閉','Close','閉じる')}">${SICON.close}</button></header>
      <div id="lobbyPanel"></div>
    </dialog>`;
  for(const link of ovCard.querySelectorAll('.play-shelf [data-game]')){
    gameTile(link,link.dataset.game);
  }
  // Reuse the localized HTML so the lobby and the no-script edition
  // show the same route information and answer the same questions.
  const intro=ovCard.querySelector('.lobby-note');
  if(about){
    const book=about.querySelector('.ride-book');
    if(book)showRideBook(book);
    if(!dedicatedTrip){
      const guide=document.createElement('section');
      guide.className='line-intro';
      for(const node of about.querySelectorAll(':scope > h2:first-child, :scope > p:first-of-type'))guide.append(node.cloneNode(true));
      intro.append(guide);
    }
    const note=about.querySelector('.route-note');
    if(note)intro.append(note.cloneNode(true));
    const faq=about.querySelector('.faq');
    if(faq){
      const list=document.createElement('section');
      list.className='lobby-faq';
      const title=document.createElement('h2');
      title.textContent=faq.previousElementSibling.textContent;
      list.append(title);
      for(const question of faq.querySelectorAll('dt')){
        const item=document.createElement('details'),label=document.createElement('summary'),answer=document.createElement('p');
        label.textContent=question.textContent;
        answer.textContent=question.nextElementSibling.textContent;
        item.append(label,answer);list.append(item);
      }
      intro.append(list);
    }
  }
  for(const link of document.querySelectorAll('.app .seolinks a[hreflang]')){
    const a=link.cloneNode(true);
    if(ROUTE.journey)a.href=editionURL(a.hreflang.split('-')[0]);
    if(a.hreflang===document.documentElement.lang)a.setAttribute('aria-current','page');
    ovCard.querySelector('.edition-links').append(a);
  }
  updateDeparture();
  bindCatalogue();
  syncSound();
  const hero=ovCard.querySelector('.landscape');
  revealPoster(hero);
  if(!ROUTE.journey&&typeof createRailScene==='function') routeScene=createRailScene(hero,ROUTE.key);
  $('sceneMotion').hidden=!routeScene;
  motionState(reduceMotion.matches||load('cabStill',false));
  $('sceneMotion').onclick=()=>{
    const pause=!ovCard.classList.contains('motion-off');
    save('cabStill',pause);
    motionState(pause);
  };
  $('trainSound').onclick=()=>{ setSfx(!sfxOn); syncSound(); };
  $('lobbyLang').onchange=e=>setLang(e.target.value);
  bindNavigation();
  const dialog=$('lobbyDialog');
  dialog.querySelector('header button').onclick=()=>dialog.close();
  dialog.onclick=e=>{ if(e.target===dialog) dialog.close(); };
  ovCard.onclick=e=>{
    const b=e.target.closest('[data-dialog]');
    if(b) openLobbyDialog(b.dataset.dialog,Number(b.dataset.tab)||0);
  };
  $('ovGo').onclick=()=>startGame();
  $('ovTut').onclick=startTutorial;
  $('ovTour').onclick=()=>startTour();
  $('ovFilm').onclick=()=>startTour(false,true);
  $('ovExpress').onclick=zeroTrain.open;
  $('ovRide').onclick=()=>startTour(true);
  if(request && !trainUnlocked(request)){
    openLobbyDialog('train');
    dialog.querySelector('[data-train="'+request.key+'"]')?.click();
  }
  bindShareTitle();
  if(AU.ready) audioTick(0);
}
/* 當班路線簡介與駕駛重點 */
function routeNotesHTML(){
    if(ROUTE.journey){
      const trip=ROUTE.journey;
      const source=trip.source?`<a class="rail-source" href="${trip.source}" target="_blank" rel="noopener noreferrer">${L('查閱路線資料','Route reference','路線資料を見る')}</a>`:'';
      if(window.FORCE_TRIP===trip.id)return source?`<p class="story">${source}</p>`:'';
      return `<p class="story">${L('沿線地景、時刻、坡度與限速採遊戲設定。','Scenery, schedules, grades and speeds are simulated.','景観、ダイヤ、勾配、速度はゲーム用の設定です。')}
        ${source}</p>`;
    }
    const AL=ROUTE.key==='alishan', first=stName(STATIONS[0]), last=stName(STATIONS[STATIONS.length-1]), mids=STATIONS.slice(1,-1).map(stName).join(L('、',', ','、')), hhmm=fmtClock(BASE_CLOCK).slice(0,5);
    const JP=!!ROUTE.japan, TS=ROUTE.key==='tamsui', KY=ROUTE.key==='keiyo', KK=ROUTE.key==='keikyu', AP=ROUTE.key==='airport';
    const story = ROUTE.key==='yamanote'
      ? L('從東京開往上野方向。秋葉原上方是總武線的鋼橋，御徒町出站便要準備為上野煞車。出站後看左邊，公園樹影一路延伸到鶯谷。','Head north from Tokyo under the Sobu tracks at Akihabara. Start preparing for Ueno as you leave Okachimachi. The park is on your left towards Uguisudani.','東京から内回りで秋葉原の総武線高架下へ。御徒町を出たらすぐ上野停車の準備を。上野から鶯谷にかけて左手に公園の緑が続きます。')
      : ROUTE.key==='pingxi'
      ? L(`${ENV.word} ${hhmm}，從三貂嶺開出 ${CARS()} 輛編組的 DR1000 柴油客車，沿基隆河谷往菁桐爬升約 110 公尺。單線彎道一個接一個，途經${mids}。進十分站前，鐵軌會穿過老街，記得慢行、鳴笛。柴油車加速慢，上坡別太早收動力。`,
          `Take the ${hhmm} ${CARS()}-car DR1000 diesel out of Sandiaoling ${ENV.word} and climb about 110 m up the Keelung River valley to Jingtong. The single track bends all the way via ${mids}. Before Shifen it runs right through the old street, so slow down and sound the horn. Diesels build speed slowly: keep the power on uphill.`,
          `${ENV.word} ${hhmm}、${CARS()}両編成のDR1000形気動車で三貂嶺を出発。基隆河の谷に沿い、菁桐まで約110 m登ります。カーブの続く単線で${mids}に停車。十分駅の手前では線路が老街を通り抜けるので、徐行して警笛を。気動車は加速が緩やかなので、上り坂では早めにノッチを切らないようにしましょう。`)
      : ROUTE.key==='chuo'
      ? L('駕駛橘帶快速列車。神田後向左轉彎，沿神田川抵達御茶之水。接著沿外濠前進，停靠四谷後開往新宿。','Take the orange-striped Rapid around the left bend after Kanda. Follow the river to Ochanomizu and the outer moat towards Yotsuya, then head to Shinjuku.','オレンジ帯の快速で神田を出ると左カーブ。神田川沿いの御茶ノ水から外濠をたどり、四ツ谷に停車して新宿を目指します。')
      : THSR
      ? L(`駕駛 ${TRAIN.name} 從南港南下，沿台北地下段、苗栗丘陵與嘉南平原開往左營。全程約 348 公里，各站停靠。請看車內 ATC 限速，高速時預留數公里煞車。站距及線形依路網近似，坡度、速限及時刻為遊戲設定。`,
        `Drive the ${TRAIN.name} south from Nangang to Zuoying via the tunnels of Taipei and the Chianan Plain. All stops, about 348 km. Follow cab ATC and brake several kilometres ahead. Alignment is approximate. Grades, speed codes and times are simulated.`,
        `南港から左営まで約348km、${TRAIN.name}型で全駅に停車します。車内のATCを確認し、数キロ手前から減速しましょう。線形と駅間距離は概算、勾配・速度制限・時刻はゲーム用です。`)
      : ROUTE.key==='haneda'
      ? L('從京急蒲田的高架月台出發。過糀谷後收電下坡，停靠地下的大鳥居，再回到地面。離開穴守稻荷後，經天空橋進入羽田機場，先停第三航廈。','Leave Keikyū Kamata on the viaduct. Descend to Ōtorii, resurface at Anamori-inari and head underground for Tenkūbashi and the airport. Terminal 3 comes first.','京急蒲田の高架を出発。糀谷の先で下り坂に入り、地下の大鳥居に停車。穴守稲荷で地上に戻り、天空橋から羽田空港へ向かいます。')
      : ROUTE.key==='shinkansen'
      ? L('駕駛 16 輛編組的 N700S，從東京開往品川。這一段是市區慢行區間，留意沿線限速，提早為 400 公尺長的列車減速。','Take a 16-car N700S from Tokyo to Shinagawa. Follow the urban speed limits and leave enough braking distance for the 400 m train.','16両編成のN700Sで東京から品川へ。都心区間の速度制限を守り、全長400メートルの列車を早めに減速しましょう。')
      : AP
      ? L(`你是${ENV.word} ${hhmm} 從長庚醫院出發、開往老街溪的機場捷運普通車司機，你的班開到${last}換手。先在林口台地的高樓之間奔馳，接著一路下坡（最陡 40‰）往山鼻、坑口，左手邊是桃園平原的埤塘和機場跑道；最後鑽進地底，停進有月台門的第一航廈站。`,
          `You're driving the ${hhmm} Airport MRT commuter train from Chang Gung Memorial Hospital bound for Laojie River ${ENV.word}; your shift hands over at ${last}. You race between the towers of the Linkou plateau, then run downhill at up to 40‰ via Shanbi and Kengkou with the ponds of the Taoyuan plain and the airport runways on your left, before diving underground into Terminal 1, a station with platform screen doors.`,
          `${ENV.word} ${hhmm} 長庚医院発 老街渓行きの空港MRT普通車を担当し、${last}で乗務員交代です。林口台地の高層住宅の間を走り抜け、最急 40‰ の下り勾配で山鼻・坑口へ。左手には桃園平野のため池と空港の滑走路。最後は地下に潜り、ホームドアのある第一ターミナル駅に停車します。`)
      : KK
      ? L(`你是${ENV.word} ${hhmm} 從品川出發、開往浦賀的京急普通車司機，你的班開到${last}換手。從高架的品川出發後，下到地面經過北品川的平交道，再爬上高架；在鮫洲要停下來等快特通過。`,
          `You're driving the ${hhmm} Keikyū local from Shinagawa bound for Uraga ${ENV.word}; your shift hands over at ${last}. From elevated Shinagawa you drop to street level past the Kita-shinagawa crossings, climb back onto the viaduct, and wait at Samezu for a limited express to overtake.`,
          `${ENV.word} ${hhmm} 品川発 浦賀行きの京急普通列車を担当し、${last}で乗務員交代です。高架の品川を出て地上に下り、北品川の踏切を抜けて再び高架へ。鮫洲では快特の通過待ちをします。`)
      : KY
      ? L(`你是${ENV.word} ${hhmm} 從新木場出發、開往蘇我的京葉線各站停車司機，你的班開到${last}換手。高架雙線沿著東京灣，途經${mids}；右邊看得到葛西臨海公園的摩天輪和海，對向列車不時從右邊開過。`,
          `You're driving the ${hhmm} Keiyō Line local from Shin-Kiba bound for Soga ${ENV.word}; your shift hands over at ${last}. It's elevated double track along Tokyo Bay via ${mids}, with the Kasai Ferris wheel and the sea on your right and oncoming trains passing by.`,
          `${ENV.word} ${hhmm} 新木場発 蘇我行きの京葉線各駅停車を担当し、${last}で乗務員交代です。東京湾沿いの高架複線を${mids}と進み、右手には葛西臨海公園の観覧車と海、対向列車がすれ違います。`)
      : TS
      ? L(`你是${ENV.word} ${hhmm} 從北投開往淡水的捷運司機，今天用手動駕駛模式上線。途經${mids}，左邊是關渡平原、淡水河和觀音山，右邊是大屯山。雙線區間，對向列車會從右邊開過。`,
          `You're driving the ${hhmm} metro train from Beitou to Tamsui ${ENV.word} in manual mode, calling at ${mids}. The Guandu plain, the Tamsui River and Guanyin Mountain are on your left, the Datun mountains on your right, and oncoming trains pass on the right.`,
          `${ENV.word} ${hhmm} 北投発 淡水行きのMRTを手動運転で担当します。${mids}に停車し、左手には関渡平原・淡水河・観音山、右手には大屯山。複線なので対向列車が右側を通過します。`)
      : JP
      ? L(`你是${ENV.word} ${hhmm} 從稻村崎出發、開往藤澤的江之電司機，你的班開到江之島換手。左手邊是相模灣，天氣好時前方看得到江之島和富士山。途經${mids}；腰越之後是和汽車共用道路的路面區間，速度要放慢。`,
          `You're driving the ${hhmm} Enoden train from Inamuragasaki bound for Fujisawa ${ENV.word}; your shift hands over at Enoshima. Sagami Bay is on your left, and on a clear day Enoshima and Mt Fuji rise ahead. You'll call at ${mids}; after Koshigoe the line runs down the middle of the street alongside cars, so take it slow.`,
          `${ENV.word} ${hhmm} 稲村ヶ崎発 藤沢行きの江ノ電を運転し、江ノ島で交代します。左手には相模湾、晴れていれば前方に江の島と富士山。${mids}に停車し、腰越の先は車と道路を共有する併用軌道なので、速度を落として進みましょう。`)
      : AL
      ? L(`你是${ENV.word} ${hhmm} 從阿里山開出的祝山線列車司機，載著旅客上山。途經${mids}，終點是海拔 2,451 公尺、全台最高的祝山車站。全線上坡、彎道又急，要守住速限，也要把車停準。`,
          `You're driving the ${hhmm} Zhushan Line train out of Alishan ${ENV.word}, carrying passengers up the mountain via ${mids} to Zhushan, at 2,451 m the highest station in Taiwan. It's uphill all the way with tight curves: keep to the limits and stop on the mark.`,
          `${ENV.word} ${hhmm} 阿里山発の祝山線列車の運転士として、乗客を山の上へ運びます。${mids}を経て、終点は標高 2,451 m、台湾で最も高い祝山駅。ずっと上り勾配で急カーブも多いので、制限速度を守りつつ停止位置にぴたりと止めましょう。`)
      : L(`你是${ENV.word} ${hhmm} 從${first}開往玉里的${TRAIN.name}司機，你的班開到${last}換手。沿途停靠${mids}。把車頭停在月台上藍色「${CARS()}」停車位置標前面，誤差越小分數越高，也別忘了趕上時刻表。`,
          `You're the driver of the ${hhmm} ${TRAIN.name} from ${first} ${ENV.word}, bound for Yuli, calling at ${mids}; your shift hands over at ${last}. Stop the front of the train at the blue “${CARS()}” board on each platform — the closer, the higher your score — and keep to the timetable.`,
          `${ENV.word} ${hhmm} ${first}発 玉里行きの${TRAIN.name}の運転士です。${mids}に停車し、${last}で乗務員交代。ホームの青い「${CARS()}」停止位置目標に先頭を合わせて止めるほど高得点。時刻表も守りましょう。`);
    return `<p class="story">${story}</p>${vehicleLinks()}<details class="howto-box"><summary>${L('駕駛重點','Driving tips','運転のポイント')}</summary><ul class="howto">
        <li>${TRAIN.master?'<kbd>W</kbd> ↑ / <kbd>S</kbd> ↓ · '+metroControls.note():L('<kbd>W</kbd> <kbd>↑</kbd> 推向動力檔 P1–P5，<kbd>S</kbd> <kbd>↓</kbd> 拉向煞車檔 B1–B8','<kbd>W</kbd> <kbd>↑</kbd> toward power P1–P5, <kbd>S</kbd> <kbd>↓</kbd> toward brake B1–B8','<kbd>W</kbd> <kbd>↑</kbd> で力行 P1–P5、<kbd>S</kbd> <kbd>↓</kbd> でブレーキ B1–B8')}</li>
        <li>${ATC?L('看車內 ATC 限速，顯示提高後再加速。','Follow the ATC indication in the cab.','車内のATC速度を確認します。'):ROUTE.mrt?L('依駕駛台 ATP 速限行駛，顯示速度提高後即可加速。','Follow the ATP speed in the cab. Accelerate when the displayed limit rises.','運転台のATP制限速度に従い、表示が上がってから加速します。'):TRA_LINE?traLimitTip:L(`速限要等整列車尾端通過限速區才解除（列車長 ${TRAIN_LEN} m）`,`A limit ends only when the rear of the train (${TRAIN_LEN} m) has passed`,`制限は最後尾（列車長 ${TRAIN_LEN} m）が抜けるまで続きます`)}</li>
        ${TRA_LINE?`<li>${traBoardTip}</li>`:''}
        ${KK?`<li>${L('彎道後的黑底數字是編組輛數。車頭到達「'+CARS()+'」牌就代表本班車尾出彎，請再確認目前限速。','The black boards after curves show car counts. When the cab reaches “'+CARS()+'”, the rear has cleared. Check the new limit.','カーブの先の黒い標識は編成両数です。先頭が「'+CARS()+'」に達すると最後尾が通過します。次の制限速度を確認しましょう。')}</li>`:''}
        <li>${ROUTE.key==='pingxi'?L('最高 50 km/h，急彎降到 30 km/h，十分老街 25 km/h。最陡 27‰，上坡保持動力。','Top speed 50 km/h, 30 km/h on the tightest bend and 25 km/h through Shifen Old Street. Keep power on for grades up to 27‰.','最高50 km/h、急カーブは30 km/h、十分老街は25 km/h。最急27‰の上り坂では力行を続けましょう。'):TRA_LINE?L('留意沿線閉塞號誌。前車占用區間時，黃燈前減至 45 km/h，紅燈前停車等候。','Watch the block signals. Slow to 45 km/h by yellow. Stop before red and wait for the block to clear.','先行列車に注意。閉塞信号機の黄は 45 km/h 以下、赤は手前で停車。'):ROUTE.tokyoJR?L('進站前提早收電，注意停車位置和整列車的長度。','Coast early and allow enough braking distance for the full train.','早めに惰行に移り、編成の長さに合わせて停止位置を確認しましょう。'):KK ? L('品川出站急彎限速 45 km/h，北品川一帶是地面區間有平交道；鮫洲停車時會有快特從左邊超車','45 km/h on the sharp curve out of Shinagawa, level crossings at street level around Kita-shinagawa, and an express overtakes you at Samezu','品川を出てすぐの急カーブは 45 km/h、北品川付近は地上区間で踏切あり。鮫洲では快特が左側を追い抜きます')
             : AP ? L('最高 100 km/h；林口台地下坡最陡 40‰，放 N 也會一直加速，要用煞車控速；終點前進入隧道，限速 60 km/h','Top speed 100 km/h; the descent off the Linkou plateau is up to 40‰, so you speed up even in N — hold your speed with the brake; 60 km/h into the tunnel before the end','最高 100 km/h。林口台地の下りは最急 40‰ で、N でも加速するのでブレーキで抑速を。終点手前のトンネルは 60 km/h')
             : KY ? L('最高 100 km/h，高架雙線沒有平交道；10 輛編成長 200 m，月台很長','Top speed 100 km/h on elevated double track with no level crossings; 10 cars, 200 m long','最高 100 km/h、踏切のない高架複線。10両・全長 200 m')
             : TS ? L('最高 80 km/h，雙線區間沒有平交道；淡水站前限速 35 km/h','Top speed 80 km/h, double track with no level crossings; 35 km/h into Tamsui','最高 80 km/h、複線で踏切なし。淡水駅手前は 35 km/h')
             : JP ? L('最高 45 km/h，路面區間 25 km/h；鎌倉高校前站旁就是知名的平交道，記得鳴笛','Top speed 45 km/h, 25 km/h on the street section; the famous level crossing is right by Kamakura-Kōkōmae — sound the horn','最高 45 km/h、併用軌道は 25 km/h。鎌倉高校前駅のすぐ横に有名な踏切があるので警笛を')
             : AL ? L('遊戲中最陡上坡 62‰，最高 30 km/h。上坡滑行時注意速度變化。','In this simulation grades reach 62‰ and the maximum is 30 km/h. Watch your speed while coasting uphill.','ゲーム上の最急勾配は 62‰、最高速度は 30 km/h。上り坂での惰行中は速度の変化に注意。')
                 : L('進入較低速限區間前，先留足煞車距離。','Allow enough braking distance before entering a lower speed zone.','速度制限区間の手前で余裕をもって減速しましょう。')}</li>
        <li>${ROUTE.mrt?L('停妥後按 <kbd>空白鍵</kbd> 開門。','Press <kbd>Space</kbd> to open the doors at a stop.','停車後 <kbd>Space</kbd> でドアを開けます。'):(w=>L('停妥後按 <kbd>空白鍵</kbd> 開門；經過「'+w+'」標時按 <kbd>H</kbd> 鳴笛有加分','Press <kbd>Space</kbd> to open the doors once stopped; press <kbd>H</kbd> after a 「'+w+'」 board to sound the horn for a bonus','停車後 <kbd>Space</kbd> でドア開扉。「'+w+'」標識の後で <kbd>H</kbd> の警笛を鳴らすと加点'))((JP||ROUTE.jpSign)?'笛':'鳴')}</li>
        <li>${ROUTE.key==='pingxi'?L('關門後等車長吹哨。按 <kbd>C</kbd> 或點提示喚呼「出發 All Right！」。','After the doors close, wait for the conductor’s whistle. Press <kbd>C</kbd> or tap the prompt to call out.','ドアが閉まったら車掌の笛を待ち、<kbd>C</kbd> または画面のボタンで喚呼します。'):TRA_LINE?L('花蓮站等左前方開車燈亮起，其餘站等車長吹哨。按 <kbd>C</kbd> 或點提示喚呼「出發 All Right！」。','Wait for the lamp on the left at Hualien and the whistle at other stops. Press <kbd>C</kbd> or tap the prompt to call out.','花蓮駅では左前方の発車合図灯、途中駅では車掌の笛を確認。<kbd>C</kbd> または画面のボタンで喚呼します。'):ROUTE.mrt?L('確認車門關妥即可起步。進站前逐步減少煞車力，讓列車平穩停靠。','Depart once the doors close. Ease off the brakes for a smooth stop.','ドアが閉まれば発車できます。停車直前にブレーキを緩めましょう。'):L('關門後等車掌發車信號再起步；出現「👉 指差喚呼」提示時按 <kbd>C</kbd> 加分；煞車放輕、停下前放到 B3 以下，乘客比較舒服','After the doors close, wait for the conductor’s signal; press <kbd>C</kbd> when a “👉 Point & call” cue appears; brake gently and ease to B3 or less just before stopping for a smoother ride','ドア閉後は車掌の発車合図を待って起動。「👉 指差喚呼」が出たら <kbd>C</kbd> で加点。停止直前は B3 以下に緩めると乗り心地が良くなります')}</li>
      </ul></details>`;
}

function bindNavigation(){
  const menu=$('navToggle'), guide=$('guideToggle'), head=menu.closest('header');
  const narrow=matchMedia('(max-width: 840px)');
  const expanded=b=>b.getAttribute('aria-expanded')==='true';
  function close(focus=false){
    const target=expanded(menu)?menu:expanded(guide)?guide:null;
    for(const b of [menu,guide])b.setAttribute('aria-expanded','false');
    if(focus&&target)target.focus({preventScroll:true});
  }
  for(const b of [menu,guide])b.onclick=()=>{
    const show=!expanded(b);close();
    b.setAttribute('aria-expanded',String(show));
    if(show&&b===menu)$('lobbyLinks').scrollTop=0;
  };
  head.onkeydown=e=>{
    if(e.key==='Escape'&&(expanded(menu)||expanded(guide))){
      e.preventDefault();e.stopPropagation();close(true);
    }
  };
  head.onfocusout=e=>{if(e.relatedTarget&&!head.contains(e.relatedTarget))close();};
  ovCard.onpointerdown=e=>{if(!head.contains(e.target))close();};
  head.addEventListener('click',e=>{
    const control=e.target.closest('a,button,label');
    if(control&&control!==menu&&control!==guide)close(control.hasAttribute('data-dialog'));
  },true);
  const sync=()=>{close();guide.hidden=narrow.matches;};
  sync();
  const signal=bindLobbyVersion();
  narrow.addEventListener('change',sync,{signal});
  if(homeLobby){
    // Anchor the shortcut to the scene on phones, below any challenge banner.
    const mobile=matchMedia('(max-width:720px)'), link=head.querySelector('.home-map');
    const preview=ovCard.querySelector('.scene-preview'), tools=head.querySelector('.lobby-tools');
    const place=()=> (mobile.matches?preview:tools).before(link);
    place();
    mobile.addEventListener('change',place,{signal});
    observeHomeMapLinks(signal);
  }
}
// Both lobby headers are discarded on return from a trip.
let lobbyListeners;
function bindLobbyVersion(){
  lobbyListeners?.abort();
  lobbyListeners=new AbortController();
  return lobbyListeners.signal;
}
