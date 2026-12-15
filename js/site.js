/* site.js — 網站外框：標題畫面的介紹卡與右上角連結、主選單「關於」分頁、結算畫面的 GitHub 星星
   GitHub 星星數只在 10 顆以上才顯示，結果在瀏覽器存 6 小時，避免每次開頁都打 GitHub API。 */
'use strict';

const GH_REPO='stwater20/train', GH_URL='https://github.com/'+GH_REPO;
const stUrl=(campaign,path='')=>'https://sectools.tw/'+path+'?utm_source=train-game&utm_medium=referral&utm_campaign='+campaign;
const SICON={
  gh:'<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>',
  star:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36 6.3 20.36l1.09-6.35-4.62-4.5 6.38-.93z"/></svg>',
  shield:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3l7 3v5.2c0 4.4-2.9 8.2-7 9.8-4.1-1.6-7-5.4-7-9.8V6z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>',
  info:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M12 11v6M12 7.4v.1"/></svg>',
  close:'<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M7 7l10 10M17 7L7 17"/></svg>',
  out:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8 16L16 8M9.5 8H16v6.5"/></svg>',
  /* 主選單分頁的線條圖示 */
  go:'<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="14" rx="4"/><path d="M5 10.5h14M9 21l1.6-4M15 21l-1.6-4"/></g><circle cx="9" cy="13.6" r="1.1" fill="currentColor"/><circle cx="15" cy="13.6" r="1.1" fill="currentColor"/></svg>',
  collect:'<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="M8.6 13.8L7.5 21l4.5-2.6 4.5 2.6-1.1-7.2"/></g></svg>',
  settings:'<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.5" cy="7" r="2.4"/><circle cx="9.5" cy="17" r="2.4"/></g></svg>',
  about:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path stroke="currentColor" stroke-width="2.1" stroke-linecap="round" d="M12 11v5.4M12 7.6v.1"/></svg>',
};
const ICON_SRC='/icons/icon.svg';

/* ---------- GitHub 星星數 ---------- */
let ghAsk=null;   // 每次開頁最多問 GitHub 一次
function ghStars(cb){
  try{ const c=JSON.parse(localStorage.getItem('ghStars')||'null'); if(c && Date.now()-c.t<6*3600e3){ cb(c.n); return; } }catch(e){}
  if((typeof OG_MODE!=='undefined' && OG_MODE) || !window.fetch) return;
  if(!ghAsk) ghAsk=fetch('https://api.github.com/repos/'+GH_REPO,{headers:{Accept:'application/vnd.github+json'}})
    .then(r=>r.ok?r.json():null).then(j=>{ if(!j) return null; const n=j.stargazers_count|0; try{ localStorage.setItem('ghStars',JSON.stringify({n,t:Date.now()})); }catch(e){} return n; }).catch(()=>null);
  ghAsk.then(n=>{ if(n!=null) cb(n); });
}
function paintStars(){
  ghStars(n=>{ if(n<10) return; const s=n>=1000?(n/1000).toFixed(1).replace(/\.0$/,'')+'k':String(n);
    document.querySelectorAll('[data-ghstars]').forEach(el=>{ el.textContent=s; el.hidden=false; }); });
}
const starCount='<i class="ghn" data-ghstars hidden></i>';

/* ---------- 標題畫面：右上角連結列與介紹卡 ---------- */
function siteBarHTML(){
  return `<button type="button" class="glasspill sb-about" data-open-about>${SICON.info}<span>${L('關於','About','概要')}</span></button>
    <a class="glasspill sb-gh" href="${GH_URL}" target="_blank" rel="noopener" aria-label="${L('在 GitHub 給星星','Star on GitHub','GitHub でスター')}">${SICON.gh}<span>${L('給顆星','Star','スター')}</span>${starCount}</a>
    <a class="glasspill sb-st" href="${stUrl('topbar','tools')}" target="_blank" rel="noopener">${SICON.shield}<span>SecTools.tw</span></a>`;
}
function introHTML(){
  return `<button type="button" class="intro-x" data-intro-off aria-label="${L('關閉介紹','Hide intro','紹介を閉じる')}">${SICON.close}</button>
    <div class="intro-head"><img src="${ICON_SRC}" alt="" width="56" height="56"><div><p class="intro-eye">${L('免安裝・免費・開源','Free · No install · Open source','無料・インストール不要・オープンソース')}</p><h2>${L('在瀏覽器裡開火車','Drive real lines in your browser','ブラウザで電車を運転')}</h2></div></div>
    <p>${L('從駕駛室的 3D 視角推拉主控制器，守速限、看號誌、趕上時刻表，把車頭停在月台的停車位置標上。',
          'Work the master controller from a 3D cab view: keep to the limits, read the signals, run to time, and stop right on the platform mark.',
          '運転台からの3D視点でマスコンを操作し、制限速度と信号を守って定時運転、停止位置目標にぴたりと止めよう。')}</p>
    <ul class="intro-chips"><li>${L('台灣 4 線','4 lines in Taiwan','台湾 4 路線')}</li><li>${L('日本 3 線','3 lines in Japan','日本 3 路線')}</li><li>${L('新手教學','Tutorial','チュートリアル')}</li><li>${L('觀光模式','Sightseeing','観光モード')}</li><li>${L('手機也能玩','Plays on phones','スマホ対応')}</li></ul>
    <div class="intro-cta">
      <a class="gbtn gbtn-gh" href="${GH_URL}" target="_blank" rel="noopener">${SICON.star}<span>${L('到 GitHub 給顆星','Star on GitHub','GitHub でスター')}</span>${starCount}</a>
      <a class="gbtn" href="${stUrl('intro','tools')}" target="_blank" rel="noopener">${SICON.shield}<span>${L('更多免費工具','More free tools','無料ツール')}</span>${SICON.out}</a>
    </div>
    <p class="intro-by">${L('由 <a href="'+stUrl('intro')+'" target="_blank" rel="noopener">SecTools.tw</a> 製作與維護，原始碼公開在 GitHub。','Made by <a href="'+stUrl('intro')+'" target="_blank" rel="noopener">SecTools.tw</a>. Source code on GitHub.','制作：<a href="'+stUrl('intro')+'" target="_blank" rel="noopener">SecTools.tw</a>。ソースコードは GitHub で公開中。')}</p>`;
}
function introOff(){ try{ return localStorage.getItem('cabIntroOff')==='1'; }catch(e){ return false; } }
function mountSiteChrome(){
  const ov=document.getElementById('ov'); if(!ov || document.getElementById('siteBar')) return;
  const bar=document.createElement('nav'); bar.id='siteBar'; bar.className='sitebar'; bar.setAttribute('aria-label',L('網站連結','Site links','サイトリンク')); bar.innerHTML=siteBarHTML();
  const intro=document.createElement('aside'); intro.id='siteIntro'; intro.className='intro glass'; intro.innerHTML=introHTML(); intro.hidden=introOff();
  ov.appendChild(bar); ov.appendChild(intro);
  intro.querySelector('[data-intro-off]').addEventListener('click',()=>{ intro.hidden=true; try{ localStorage.setItem('cabIntroOff','1'); }catch(e){} });
  bar.querySelector('[data-open-about]').addEventListener('click',()=>{ const t=document.querySelector('.menutab[data-tab="about"]'); if(t){ t.click(); t.focus({preventScroll:true}); } });
  paintStars();
  /* 主選單、結算畫面重畫時，把新出現的星星數補上 */
  const card=document.getElementById('ovCard'); if(card && window.MutationObserver) new MutationObserver(()=>{ if(card.querySelector('[data-ghstars][hidden]')) paintStars(); }).observe(card,{childList:true});
}

/* ---------- 主選單「關於」分頁 ---------- */
function aboutHTML(){
  const feats=[
    [L('7 條路線','7 lines','7 路線'), L('台灣：花東線、阿里山祝山線、台北捷運淡水線、桃園機場捷運。日本：江之電、京急本線、JR 京葉線。','Taiwan: Hualien Line, Alishan Zhushan Line, Taipei Metro Tamsui Line, Taoyuan Airport MRT. Japan: Enoden, Keikyū Main Line, JR Keiyō Line.','台湾：花東線・阿里山祝山線・台北MRT淡水線・桃園空港MRT。日本：江ノ電・京急本線・JR京葉線。')],
    [L('貼近真實','True to life','リアルな運転'), L('真實車種性能、號誌與 ATP、車掌發車信號、指差喚呼、車內廣播。','Real train performance, signals and ATP, the conductor’s go signal, point-and-call, onboard announcements.','実車に近い性能、信号と ATP、車掌の発車合図、指差喚呼、車内放送。')],
    [L('輕鬆上手','Easy to start','気軽に遊べる'), L('新手教學一步步帶你開；觀光模式自動駕駛、解說沿線景點；隨時拍照分享。','A step-by-step tutorial, a sightseeing mode that drives for you with landmark notes, and photos to share.','ステップごとのチュートリアル、自動運転で沿線を案内する観光モード、写真の共有。')],
    [L('哪裡都能玩','Plays anywhere','どこでも'), L('手機、平板、電腦都能玩，可安裝成 App；支援中文、English、日本語。','Phones, tablets and computers, installable as an app; Chinese, English and Japanese.','スマホ・タブレット・PC 対応、アプリとして追加可能。中文・English・日本語。')],
  ];
  return `<div class="aboutpane">
    <div class="ab-hero"><img src="${ICON_SRC}" alt="" width="64" height="64"><div><b>${L('火車駕駛模擬','Train Driving Simulator','電車運転シミュレーター')}</b><small>${L('免安裝・免費・開源的 3D 火車駕駛遊戲','A free, open-source 3D train driving game','無料・オープンソースの3D電車運転ゲーム')}</small></div></div>
    <p class="story">${L('從駕駛室的視角操作主控制器與煞車，守速限、看號誌、趕上時刻表，把車頭停在月台的停車位置標上。停得越準、越準點，分數越高。',
                         'Drive from the cab: work the master controller and brake, keep to the limits, read the signals, run to time and stop the front of the train on the platform mark. The closer and the more punctual, the higher your score.',
                         '運転台からマスコンとブレーキを操作し、制限速度と信号を守り、時刻表どおりに走って停止位置目標に先頭を合わせて止めよう。正確で定時なほど高得点。')}</p>
    <ul class="ab-feats">${feats.map(([b,s])=>`<li><b>${b}</b><span>${s}</span></li>`).join('')}</ul>
    <a class="ghcard" href="${GH_URL}" target="_blank" rel="noopener"><span class="ghicon">${SICON.gh}</span><span><b>${L('在 GitHub 給我們一顆星','Give us a star on GitHub','GitHub でスターをお願いします')}</b><small>${L('原始碼公開。喜歡的話按個 ⭐，是我們繼續加新路線的最大動力！','The code is open. A ⭐ is what keeps new lines coming!','ソースコード公開中。⭐ が新路線追加のいちばんの励みです！')}</small></span><span class="ghstar">${SICON.star}${starCount}</span></a>
    <a class="ab-link" href="${GH_URL}/issues" target="_blank" rel="noopener">${L('回報問題・許願新路線','Report a bug or request a line','不具合の報告・路線のリクエスト')} ${SICON.out}</a>
    ${typeof promoHTML==='function'?promoHTML():''}
  </div>`;
}

/* ---------- 結算畫面：請玩家按星星 ---------- */
function ghPromoHTML(where){
  return `<a class="promo gh" href="${GH_URL}" target="_blank" rel="noopener" data-where="${where||''}"><span class="ghicon">${SICON.star}</span>
    <span><b>${L('喜歡這個遊戲嗎？','Enjoying the game?','楽しめましたか？')}</b><small>${L('到 GitHub 給顆星，讓更多人看到','Star it on GitHub so more people find it','GitHub でスターを付けて応援してください')}</small></span><span class="ghstar">${SICON.gh}${starCount}</span></a>`;
}

document.addEventListener('DOMContentLoaded',mountSiteChrome);
if(document.readyState!=='loading') mountSiteChrome();
