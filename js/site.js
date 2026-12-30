/* site.js — 關於遊戲、網站連結與結算畫面
   GitHub 星星數只在 10 顆以上才顯示，結果在瀏覽器存 6 小時，避免每次開頁都打 GitHub API。 */
'use strict';

const GH_REPO='stwater20/train', GH_URL='https://github.com/'+GH_REPO;
const stUrl=(campaign,path='')=>'https://sectools.tw/'+path+'?utm_source=train-game&utm_medium=referral&utm_campaign='+campaign;
const projectHost=LANG==='en'?'https://sectools.tw/en':'https://sectools.tw';
const starThanks=L('喜歡這個專案嗎？歡迎到 GitHub 給我們一顆星，謝謝！',
  'If you enjoy this project, we’d appreciate a star on GitHub. Thank you!',
  '気に入っていただけたら、GitHub でスターを付けていただけるとうれしいです。応援ありがとうございます。');
const SICON={
  coffee:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 8h13v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM16 9h2a3.5 3.5 0 1 1 0 7h-2.8M7 5V2m5 3V2"/></svg>',
  gh:'<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>',
  star:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36 6.3 20.36l1.09-6.35-4.62-4.5 6.38-.93z"/></svg>',
  shield:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3l7 3v5.2c0 4.4-2.9 8.2-7 9.8-4.1-1.6-7-5.4-7-9.8V6z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>',
  info:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M12 11v6M12 7.4v.1"/></svg>',
  close:'<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M7 7l10 10M17 7L7 17"/></svg>',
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
/* 每種結算畫面共用。放在主要按鈕之後，不影響重玩。 */
function supportHTML(){
  return `<a class="promo gift" href="${projectHost}/support" target="_blank" rel="noopener noreferrer">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>
    <span><b>${L('小額贊助','Make a small donation','少額で応援')}</b><small>${L('喜歡這趟車嗎？歡迎支持網站維護與新路線。','Enjoyed the ride? Help keep the site running and add new lines.','楽しんでいただけたら、サイトの運営と新路線の追加を応援してください。')}</small></span></a>`;
}
const starCount='<i class="ghn" data-ghstars hidden></i>';

/* ---------- 主選單「關於」分頁 ---------- */
function aboutHTML(){
  const feats=[
    [L('13 條經典路線','13 classic routes','定番の13路線'), L('台灣有高鐵、花東線、平溪線、阿里山祝山線、捷運淡水線與桃園機捷。日本可開江之電、京急本線與空港線、京葉線、山手線、中央線快速及東海道新幹線。','Drive six lines in Taiwan and seven in Japan, from the Hualien valley and Shifen Old Street to the Enoden and Tokaido Shinkansen.','台湾は台湾高鉄・花東線・平渓線・阿里山祝山線・淡水線・桃園空港MRTの6路線。日本は江ノ電・京急本線と空港線・京葉線・山手線・中央線快速・東海道新幹線の7路線です。')],
    [L('看懂號誌','Reading signals','信号の見方'), L('在京急本線辨認編組牌，換到山手線看車內號誌。列車性能、時刻和防護動作依遊戲簡化。','Read car-count boards on the Keikyū Main Line and cab signals on the Yamanote Line. Train performance, timetables and protection are simplified for play.','京急本線では編成両数の標識、山手線では車内信号を確認。車両性能、ダイヤ、保安装置の動作はゲーム用に簡略化しています。')],
    [L('輕鬆上手','Easy to start','気軽に遊べる'), L('新手教學一步步帶你開；觀光模式自動駕駛、解說沿線景點；隨時拍照分享。','A step-by-step tutorial, a sightseeing mode that drives for you with landmark notes, and photos to share.','ステップごとのチュートリアル、自動運転で沿線を案内する観光モード、写真の共有。')],
    [L('哪裡都能玩','Plays anywhere','どこでも'), L('手機、平板、電腦都能玩，可安裝成 App；支援中文、English、日本語。','Phones, tablets and computers, installable as an app; Chinese, English and Japanese.','スマホ・タブレット・PC 対応、アプリとして追加可能。中文・English・日本語。')],
  ];
  return `<div class="aboutpane">
    <div class="ab-hero"><img src="${ICON_SRC}" alt="" width="64" height="64"><div><b>${L('列車駕駛模擬器','Train Driving Simulator','電車運転シミュレーター')}</b><small>${L('免安裝・免費遊玩・原始碼公開','A free 3D train driving game with publicly available source code','無料・ソースコード公開の3D電車運転ゲーム')}</small></div></div>
    <p class="story">${L('從駕駛室的視角操作主控制器與煞車，守速限、看號誌、趕上時刻表，把車頭停在月台的停車位置標上。停得越準、越準點，分數越高。',
                         'Drive from the cab: work the master controller and brake, keep to the limits, read the signals, run to time and stop the front of the train on the platform mark. The closer and the more punctual, the higher your score.',
                         '運転台からマスコンとブレーキを操作し、制限速度と信号を守り、時刻表どおりに走って停止位置目標に先頭を合わせて止めよう。正確で定時なほど高得点。')}</p>
    <ul class="ab-feats">${feats.map(([b,s])=>`<li><b>${b}</b><span>${s}</span></li>`).join('')}</ul>
    <p class="story">${L('共同作者','Created by','共同制作')} · ${L('陳勝舢','Sheng-Shan Chen','陳勝舢')}、蔡宗霖</p>
    <a class="ghcard" href="${GH_URL}" target="_blank" rel="noopener"><span class="ghicon">${SICON.gh}</span><span><b>GitHub</b><small>${starThanks}</small></span><span class="ghstar" data-ghstars hidden></span></a>
    <details class="howto-box"><summary>${L('資料與隱私','Data and privacy','データとプライバシー')}</summary>
      <p class="story">${L('遊戲進度、偏好設定與查車紀錄會儲存在這台裝置的瀏覽器，清除網站資料也會移除這些紀錄。即時地圖的「定位」會透過瀏覽器取得當次位置，在裝置上比對附近車站。備份在本機加密與還原，GitHub Issue 回報會公開。地圖、GitHub 星數與 YouTube 播放器會向各服務供應商發出連線請求。','Progress, preferences and recent train searches are saved in this browser. Clearing site data removes them. Locate requests a single position through the browser and matches nearby stations on this device. Maps, GitHub star counts and the YouTube player make requests to their respective providers.','進行状況や設定、列車の検索履歴はこのブラウザに保存され、サイトデータの消去で削除されます。現在地機能はブラウザから一度だけ位置を取得し、端末上で最寄り駅を探します。地図、GitHub のスター数、YouTube の再生には各提供元への通信が発生します。')}</p>
      <a href="${LANG_PATH[LANG]}privacy/">${L('遊戲資料與隱私','Game data & privacy','ゲームデータとプライバシー')}</a>
      <a href="${projectHost}/privacy-policy" target="_blank" rel="noopener">SecTools.tw · ${L('隱私權政策','Privacy policy','プライバシーポリシー')}</a>
    </details>
    <a class="ab-link" href="${LANG_PATH[LANG]}report/?route=${ROUTE.metro?'metro':ROUTE.key}" target="_blank" rel="noopener">${L('回報問題・許願新路線','Report a bug or request a line','不具合の報告・路線のリクエスト')}</a>
    ${typeof promoHTML==='function'?promoHTML():''}
  </div>`;
}

/* ---------- 結算畫面：請玩家按星星 ---------- */
function ghPromoHTML(where){
  return `<a class="promo gh" href="${GH_URL}" target="_blank" rel="noopener" data-where="${where||''}"><span class="ghicon">${SICON.star}</span>
    <span><b>${L('喜歡這個遊戲嗎？','Enjoying the game?','楽しめましたか？')}</b><small>${L('歡迎在 GitHub 給我們一顆星，謝謝！','We’d appreciate a star on GitHub. Thank you!','GitHub のスターで応援していただけるとうれしいです。')}</small></span><span class="ghstar">${SICON.gh}${starCount}</span></a>`;
}
