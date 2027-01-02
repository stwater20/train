/* Career data is derived from the same XP, achievements and requirements as rewards. */
'use strict';
const xpNumber=n=>n.toLocaleString('en-US');
function unlockPlan(v){
  const req=v.req,rank=/^rank(\d+)$/.exec(req),xp=load('cabXP',0);
  if(rank){
    const target=RANKS[Number(rank[1])-1].xp;
    const gap=xpNumber(Math.max(0,target-xp));
    return {value:xp,max:target,label:L('還差 '+gap+' XP',gap+' XP left','あと '+gap+' XP'),
      how:L('完成任一條路線的正式班次。分數會轉成 XP，專業模式按 1.3 倍計算。','Finish a scored run on any line. Scores earn XP, with a 1.3× multiplier in Pro.','どの路線でも通常の乗務を完走すると、得点に応じて XP を獲得。上級では1.3倍です。')};
  }
  if(req.startsWith('gradeA_')){
    const line=req.slice(7),best=load(line==='hualien'?'cabBest':'cabBest_'+line,null);
    const max=tripPoints(ROUTES[line].stations.length);
    const goal=Math.ceil(max*GRADE_A);
    const current=best?best.grade+' · '+best.score:L('尚未完賽','No score yet','記録なし');
    return {value:Math.max(0,best?.score||0),max:goal,
      label:L('最佳 '+current+'　目標 '+goal+' 分','Best '+current+' · Target '+goal,'ベスト '+current+'　目標 '+goal+' 点'),
      how:L('用已解鎖列車開完全程，達到滿分的 72% 即可。新手難度也算。留意停車誤差與準點。','Finish the whole route with an available train and score 72% or more. Easy counts. Aim for accurate, on-time stops.','使用可能な車両で全区間を走り、満点の72%以上を獲得。初級でも達成できます。停車位置と時刻に注意しましょう。')};
  }
  if(req==='sunrise')return {env:'dawn',how:L('選日出時段開完阿里山祝山線，停準祝山站並避免延誤。','Finish the Alishan Line at dawn. Stop at Zhushan without a late arrival.','夜明けの阿里山線で祝山に遅れず停車し、完走します。')};
  if(req==='night')return {env:'night',how:L('在有夜間班次的路線選「夜間」，完成一趟正式駕駛。','Choose Night on a line that offers it and finish a scored trip.','「夜」が選べる路線で夜間の通常乗務を完走します。')};
  if(req==='pro_enoden')return {pro:true,how:L('難度選「專業」，從稻村崎開到江之島。完成全程即可，沒有評價限制。','Drive from Inamuragasaki to Enoshima on Pro. Any final grade counts.','上級で稲村ヶ崎から江ノ島まで完走します。評価は問いません。')};
  return {how:v.reqText};
}
function unlockNote(v){
  const p=unlockPlan(v);
  return `<div class="unlock-note">
    <strong>${v.reqText}</strong>
    ${p.max?`<progress value="${Math.min(p.max,p.value)}" max="${p.max}" aria-label="${p.label}"></progress>
      <div><b>${p.label}</b><span>${xpNumber(p.value)} / ${xpNumber(p.max)}</span></div>`:''}
    <p>${p.how}</p>
    <button type="button" class="take-duty" data-challenge="${v.req}">${L('開始挑戰','Start a run','挑戦する')}</button>
  </div>`;
}
function lockedIntro(kind){
  if(!['train','env'].includes(kind))return '';
  const entries=kind==='train'?TRAINS[ROUTE.key]:ROUTE.envs.map(k=>ENVS[k]);
  const available=kind==='train'?trainUnlocked:envUnlocked;
  if(entries.every(available))return '';
  const xp=load('cabXP',0),i=rankOf(xp);
  return `<div class="unlock-intro">
    <button type="button" data-dialog="collect">${RANKS[i].name} · ${xpNumber(xp)} XP　${L('查看晉升條件','Rank details','昇格条件')}</button>
    <p>${L('點選上鎖項目查看解鎖方式。單站練習和觀光模式不計入進度。','Select a locked option for instructions. Practice and sightseeing do not count.','ロック中の項目を選ぶと解除方法が表示されます。一駅練習と観光は対象外です。')}</p>
  </div>`;
}

function careerHTML(){
  const xp=load('cabXP',0),level=rankOf(xp),n=ACHS.filter(a=>ACH[a.id]).length;
  const all=allStations(),ns=all.filter(x=>STAMPS[x.st.name]).length;
  const ladder=RANKS.map((r,i)=>{
    const rewards=Object.entries(TRAINS).flatMap(([k,list])=>list.filter(t=>t.req==='rank'+(i+1)).map(t=>[k,t.name]));
    const names=rewards.map(([k,name])=>`<a href="${lobbyURL(LANG,k)}">${name}</a>`);
    if(i===3)names.push(ENVS.golden.name);
    const subtitle=names.join(' · ')||[L('可使用各線起始車種','Starter trains on all routes','各路線の初期車両'),L('傳奇司機員成就','Legendary driver badge','伝説の運転士の実績')][i===0?0:1];
    return `<li class="${i===level?'now':i<level?'past':'future'}" ${i===level?'aria-current="step"':''}>
      <i>${i+1}</i><div><strong>${r.name}</strong> <small>${xpNumber(r.xp)} XP</small>
      <p>${subtitle}</p></div></li>`;
  }).join('');
  const stats=[L('職級','Ranks','ランク'),L('成就','Badges','実績')+' '+n+'/'+ACHS.length,L('紀念章','Stamps','スタンプ')+' '+ns+'/'+all.length,L('備份','Backup','保存')];
  return `<div class="logbook">
    ${rankHTML(xp)}
    <div class="log-tabs">${stats.map((s,i)=>`<button type="button" data-log="${i}" aria-pressed="${!i}">${s}</button>`).join('')}</div>
    <section data-page="0">
      <p class="earned">${L('已完成 '+load('cabRuns',0)+' 班。每趟正式班次至少可得 20 XP，專業模式的分數乘 1.3 再取整數。行車任務每新增一顆星，再得 60 XP。',load('cabRuns',0)+' runs completed. Earn at least 20 XP per scored run. Pro multiplies the score by 1.3 before rounding. Each new mission star adds 60 XP.',load('cabRuns',0)+' 回完走。通常乗務は最低20 XP。上級は得点を1.3倍し四捨五入します。ミッションの新しい星ごとに60 XPを加算します。')}</p>
      ${load('cabRuns',0)>=10?`<div data-support-invite="runs10" hidden>
        <span>${L('謝謝你陪我們開了這麼多趟。','Thanks for driving with us!','いつも運転してくださり、ありがとうございます。')}</span>
        <a href="${LANG_PATH[LANG]}support/" target="_blank" rel="noopener">${SICON.coffee}${L('請作者喝杯咖啡','Buy us a coffee','コーヒー代で応援する')}</a>
      </div>`:''}
      <a class="guide-ref" href="${LANG_PATH[LANG]}careers/">${L('遊戲職級與台日鐵路實際職務有何不同？','Compare game levels with real railway jobs','ゲームのランクと実際の鉄道の仕事を比較')}</a>
      <ol class="career-path">${ladder}</ol>
      <button type="button" class="book-go" data-dialog="book">${L('每日勤務','Daily duty','本日の乗務')} · ${runBook.streak()} ${L('天','days','日')}</button>
      ${dutiesCollection()}
    </section>
    <section data-page="1" hidden>
      ${badgeAlbum.feature()}
      ${typeof showRailShare==='function'?`<button type="button" id="shareBadges" class="rs-entry" aria-haspopup="dialog" ${n?'':'disabled'}>
        <span>${L('分享我的成就','Share my badges','実績をシェア')}</span>
        <small>${n?L('挑選最多 3 枚已取得的徽章','Choose up to 3 earned badges','獲得した実績を3個まで選択'):L('取得第一枚徽章後即可分享','Earn a badge to start sharing','実績を獲得するとシェアできます')}</small></button>`:''}
      <div class="badge-filter">${[L('全部','All','すべて'),L('尚未取得','To earn','未獲得'),L('已取得','Earned','獲得済み'),L('零號列車','Train Zero','零号列車')].map((s,i)=>`<button type="button" data-badges="${i}" aria-pressed="${!i}">${s}</button>`).join('')}</div>
      ${achGridHTML()}
      <p class="empty-badges" hidden>${L('這個分類目前沒有成就。','No badges in this group yet.','この分類にはまだ実績がありません。')}</p>
    </section>
    <section data-page="2" hidden>${(ROUTE.journey?[ROUTE,...Object.values(ROUTES)]:Object.values(ROUTES)).map(r=>`<p class="eyebrow">${r.journey?recordTitle:r.name} · ${r.stations.filter(s=>STAMPS[s.name]).length}/${r.stations.length}</p><div class="stampgrid">${r.stations.map(stampHTML).join('')}</div>`).join('')}${sightsHTML()}</section>
    <section data-page="3" hidden></section>
  </div>`;
}

function bindCareer(area,dialog){
  const book=area.querySelector('.logbook');
  if(!book)return;
  window.showSupportInvite?.(book.querySelector('[data-support-invite]'));
  book.querySelector('#shareBadges')?.addEventListener('click',()=>showRailShare('badge'));
  book.querySelectorAll('[data-log]').forEach(b=>b.onclick=async()=>{
    book.querySelectorAll('[data-log]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
    book.querySelectorAll('[data-page]').forEach(t=>t.hidden=t.dataset.page!==b.dataset.log);
    const panel=book.querySelector('[data-page="3"]');
    if(b.dataset.log==='3'&&!panel.dataset.loaded){
      panel.textContent=L('載入中…','Loading…','読込中…');
      try{
        const m=await import('./progress-backup.js?v=2027010102');
        if(dialog.open&&panel.isConnected&&!panel.dataset.loaded){m.mount(panel,dialog);panel.dataset.loaded='1';}
      }catch{panel.textContent=L('備份工具載入失敗，請確認連線再試。','Check your connection and try again.','通信環境をご確認のうえ、再度お試しください。');}
    }
  });
  book.querySelectorAll('[data-badges]').forEach(b=>b.onclick=()=>{
    const filter=b.dataset.badges;
    book.querySelectorAll('[data-badges]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
    const cards=book.querySelectorAll('.ach');
    cards.forEach(c=>c.hidden=filter==='1'?c.classList.contains('on'):filter==='2'?!c.classList.contains('on'):
      filter==='3'&&!ACHS.find(a=>a.id===c.dataset.pin)?.zero);
    book.querySelectorAll('.pin-shelf').forEach(s=>s.hidden=!s.querySelector('.pin:not([hidden])'));
    book.querySelector('.empty-badges').hidden=[...cards].some(c=>!c.hidden);
  });
  dialog.addEventListener('close',()=>book.remove(),{once:true});
}
