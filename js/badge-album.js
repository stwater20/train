// The album reads run records. Only gameplay and the import of earlier line
// records award badges. A tracked goal is a local display preference.
'use strict';
const badgeAlbum=(()=>{
  const groups=[
    ['funny',L('搞笑成就','Comic relief','おもしろ実績')],
    ['routes',L('跨線挑戰','Line challenges','路線チャレンジ')],
    ['duty',L('乘務紀錄','On duty','乗務記録'),'grad firstDuty weekDuty runs10 runs30 rank3 rank5 garage streak3'],
    ['tw',L('台灣巡禮','Taiwan','台湾の旅'),'first pingxi zhushan tamsui airport thsr fengtian sunrise'],
    ['jp',L('日本巡禮','Japan','日本の旅'),'enoshima keiyo keikyu haneda yamanote chuo shinkansen komagome'],
    ['zero',L('零號列車','Train Zero','零号列車')],
    ['skill',L('駕駛技術','Driving skills','運転技術'),'perfect sniper perfect3 gradeS proS clean ontime horn century overtake redrun skip calls smooth obstacle'],
    ['discover',L('探索與收藏','Discovery','探索と収集')],
    ['secret',L('沿線祕密','Secrets','沿線の秘密')]
  ];
  const series=new Map(groups.flatMap(([key,,ids])=>ids?ids.split(' ').map(id=>[id,key]):[]));
  const category=a=>a.funny?'funny':a.legs?'routes':a.zero?'zero':series.get(a.id)??(a.hidden?'secret':'discover');
  const label=a=>groups.find(([key])=>key===category(a))[1];
  const serial=a=>'Nº '+String(ACHS.indexOf(a)+1).padStart(2,'0');
  const date=a=>{
    const stamp=Number(ACH[a.id]);
    if(!Number.isFinite(stamp)||stamp<946684800000||stamp>Date.now()+86400000)return '';
    return new Date(stamp).toLocaleDateString(LANG==='zh'?'zh-TW':LANG,{year:'numeric',month:'short',day:'numeric'});
  };
  const secret=a=>a.hidden&&!ACH[a.id];
  const title=a=>secret(a)?L('隱藏成就','Secret','隠し実績'):a.name;
  const byId=id=>ACHS.find(a=>a.id===id);
  const owned=a=>!!ACH[a.id];
  const tracked=()=>byId(load('cabBadgeGoal',''));
  const goalName=a=>title(a)+(secret(a)?' · '+serial(a):'');
  const goalLabel=L('追蹤中','Tracking','追跡中');
  const albumName=L('成就冊','Badge album','実績帳');
  const earnedLabel=L('已取得','Earned','獲得済み');
  function progress(a){
    if(owned(a)||!a.prog||secret(a))return '';
    const [n,max]=a.prog();
    if(!(max>0&&Number.isFinite(n)))return '';
    return `<span class="pin-progress"><progress max="${max}" value="${n}" aria-label="${title(a)}"></progress><small>${n}/${max}${a.id.startsWith('rank')?' XP':''}</small></span>`;
  }
  function pin(a,fresh=false){
    const earned=owned(a);
    const state=earned?liIcon('check'):liIcon('lock');
    return `<button type="button" class="ach pin${earned?' on':''}${fresh?' new':''}" data-pin="${a.id}" aria-haspopup="dialog">
      <span class="pin-id">${serial(a)}${state}</span>
      ${railBadge(a,earned,fresh)}<span class="an">${title(a)}</span>
      ${earned?`<small>${fresh?L('新取得','Just earned','新規獲得'):date(a)||earnedLabel}</small>`:progress(a)||`<small>${secret(a)?L('查看線索','View clue','ヒントを見る'):L('看解鎖條件','How to earn','獲得条件')}</small>`}
    </button>`;
  }
  const recent=(a,b)=>Number(ACH[b.id]||0)-Number(ACH[a.id]||0);
  function ratio(a){
    if(owned(a))return -1;
    if(secret(a)||!a.prog)return 0;
    const [n,max]=a.prog();
    return max>0?n/max:0;
  }
  function grid(ids,order='group'){
    if(ids)return `<div class="achs pin-grid new-pins">${ACHS.filter(a=>ids.includes(a.id)).map(a=>pin(a,true)).join('')}</div>`;
    if(order!=='group'){
      const list=[...ACHS];
      if(order==='latest')list.sort(recent);
      if(order==='near'){
        const ratios=new Map(list.map(a=>[a,ratio(a)]));
        list.sort((a,b)=>ratios.get(b)-ratios.get(a));
      }
      return `<div class="achs pin-grid">${list.map(a=>pin(a)).join('')}</div>`;
    }
    return groups.map(([key,heading])=>{
      const items=ACHS.filter(a=>category(a)===key);
      if(!items.length)return '';
      const count=items.filter(owned).length;
      return `<section class="pin-shelf"><h3>${heading}<small>${count===items.length?'✓ ':''}${count} / ${items.length}</small></h3>
        <div class="achs pin-grid">${items.map(a=>pin(a)).join('')}</div></section>`;
    }).join('');
  }

  function recommendation(){
    const pending=ACHS.filter(a=>!owned(a));
    // Starter trains already count toward the garage, even on a blank save.
    const next=pending.filter(a=>a.id!=='garage'&&ratio(a)>0).sort((a,b)=>ratio(b)-ratio(a))[0];
    return next||['wakeUpCall','grad','perfect','photo','airLink'].map(byId).find(a=>a&&!owned(a))||pending[0];
  }
  function features(){
    const latest=ACHS.filter(owned).sort(recent)[0];
    const goal=tracked();
    const focus=goal&&!owned(goal)?goal:recommendation();
    function entry(a,caption,sub){
      if(!a)return '';
      return `<button type="button" class="pin-feature" data-feature="${a.id}" aria-haspopup="dialog">
        ${railBadge(a,owned(a),false)}
        <span><small>${caption}</small><b>${title(a)}</b>${sub}</span>${liIcon('down')}</button>`;
    }
    return entry(focus,focus===goal?goalLabel:L('下一個目標','Up next','次の目標'),focus?progress(focus):'')+
      entry(latest,L('最近取得','Latest badge','最近の実績'),latest?`<small>${date(latest)}</small>`:'');
  }
  function shortcut(){
    const goal=tracked(),show=goal&&!owned(goal);
    return `<div id="albumShortcut" class="platform"><button type="button" data-dialog="collect" data-tab="1">
      ${liIcon('collect')}<b>${albumName}</b><span>${ACHS.filter(owned).length} / ${ACHS.length}</span>
      <strong>${show?goalLabel+' · '+goalName(goal):L('搞笑成就・跨線挑戰','Comic relief & line challenges','おもしろ実績・路線チャレンジ')}</strong>${liIcon('down')}
    </button></div>`;
  }
  function result(){
    const goal=tracked();
    const url=lobbyURL(LANG,ROUTE.metro?undefined:ROUTE.key,ROUTE.journey?.id)+'?badges=all'+(ROUTE.extended?'&extended=1':'');
    return `<div class="pin-result">${goal&&!owned(goal)?`<button type="button" class="pin-focus" data-feature="${goal.id}" aria-haspopup="dialog">
      ${railBadge(goal,false,false)}<span>${goalLabel} · ${goalName(goal)}${progress(goal)}</span></button>`:''}
      <a href="${url}">${albumName}　${ACHS.filter(owned).length} / ${ACHS.length} →</a></div>`;
  }
  function mount(panel){
    const n=ACHS.filter(owned).length;
    const filters=[L('全部','All','すべて'),L('未取得','To earn','未獲得'),earnedLabel,L('零號列車','Train Zero','零号列車'),L('搞笑','Funny','おもしろ'),L('跨線','Lines','路線')];
    const find=L('搜尋名稱、條件或編號','Find a badge, goal or number','名前・条件・番号で検索');
    const share=L('分享成就','Share badges','実績をシェア');
    const order=L('排列方式','Sort by','並び順');
    panel.innerHTML=`<div class="pin-cover">
      <div><small>${n===ACHS.length?L('全數取得','Collection complete','全実績獲得'):L('成就收集進度','Badge collection','実績の収集状況')}</small>
      <strong>${n} <span>/ ${ACHS.length}</span></strong></div>
      <div class="pin-meter"><progress max="${ACHS.length}" value="${n}" aria-label="${albumName}"></progress>${Math.floor(n*100/ACHS.length)}%</div>
      <button type="button" id="shareBadges" aria-label="${share}" aria-haspopup="dialog" ${n?'':'disabled'}>${liIcon('share')}<span>${share}</span></button>
    </div>
    <div class="pin-features">${features()}</div>
    <div class="pin-tools">
      <div class="badge-filter">${[0,1,2,4,5,3].map(i=>`<button type="button" data-badges="${i}" aria-pressed="${i===0}">${filters[i]}</button>`).join('')}</div>
      <div class="pin-find">
        <label>${liIcon('search')}<input type="search" maxlength="100" autocomplete="off" aria-label="${find}" placeholder="${L('搜尋成就或條件','Search badges','実績を検索')}"></label>
        <select aria-label="${order}"><option value="group">${L('依分類','By series','分類順')}</option>
          <option value="near">${L('接近完成','Closest first','達成間近')}</option>
          <option value="latest">${L('最近取得','Newest first','新着順')}</option>
          <option value="serial">${L('依編號','By number','番号順')}</option>
        </select>
      </div>
    </div>
    <div class="pin-match" role="status"></div>
    <div class="empty-badges" hidden>${L('沒有符合的成就。','No matching badges.','該当する実績はありません。')}
      <button type="button">${L('顯示全部','Show all','すべて表示')}</button></div>
    <div class="pin-catalog">${grid()}</div>`;
    panel.querySelector('#shareBadges').onclick=()=>showRailShare('badge');
    const buttons=panel.querySelectorAll('[data-badges]');
    const input=panel.querySelector('input'),sort=panel.querySelector('select');
    const catalog=panel.querySelector('.pin-catalog'),empty=panel.querySelector('.empty-badges');
    let filter=0;
    const normalize=s=>s.normalize('NFKC').toLowerCase().trim();
    const index=new Map(ACHS.map(a=>[a.id,normalize([serial(a),label(a),title(a),secret(a)?'':a.desc].join(' '))]));
    function refresh(){
      const query=normalize(input.value),goal=tracked();
      let shown=0;
      for(const c of catalog.querySelectorAll('.pin')){
        const a=byId(c.dataset.pin);
        const ok=[true,!owned(a),owned(a),a.zero,a.funny,a.legs][filter];
        c.hidden=!(ok&&index.get(a.id).includes(query));
        if(!c.hidden)shown++;
        c.classList.toggle('is-goal',!owned(a)&&a===goal);
      }
      for(const shelf of catalog.querySelectorAll('.pin-shelf'))shelf.hidden=!shelf.querySelector('.pin:not([hidden])');
      empty.hidden=shown>0;
      panel.querySelector('.pin-match').textContent=shown&&(filter||query||sort.value!=='group')?
        L(`共 ${shown} 枚`,`${shown} badge${shown===1?'':'s'}`,`${shown} 件`):'';
    }
    for(const b of buttons)b.onclick=()=>{
      filter=Number(b.dataset.badges);
      for(const t of buttons)t.setAttribute('aria-pressed',String(t===b));
      refresh();
    };
    input.oninput=refresh;
    sort.onchange=()=>{catalog.innerHTML=grid(null,sort.value);refresh();};
    empty.querySelector('button').onclick=()=>{input.value='';buttons[0].click();input.focus();};
    panel.addEventListener('goalchange',()=>{
      panel.querySelector('.pin-features').innerHTML=features();
      refresh();
    });
    refresh();
  }
  // Single-line and multi-line goals link to the actual, localised departures.
  const routeFor={first:'hualien',zhushan:'alishan',enoshima:'enoden',fengtian:'hualien',komagome:'yamanote',
    sunrise:'alishan',overtake:'keikyu',horn:'hualien',freeWash:'hualien',rain:'hualien',night:'hualien'};
  const clues={
    yellow:L('京急線的對向車，偶爾會換一件外套。','Watch the colours of oncoming Keikyu trains.','京急線ですれ違う電車の色に注目。'),
    taroko:L('花東線上，留意迎面而來的白色車頭。','Look for a white train coming the other way on the Hualien Line.','花東線の対向列車に白い先頭車がいるかも。'),
    monkey:L('阿里山的石頭上，有位不買票的常客。','Look for a fare dodger on the rocks at Alishan.','阿里山の岩の上に、切符を持たない常連客が。'),
    planeover:L('往機場的路上，抬頭看看。','Look up on the way to the airport.','空港へ向かう途中、空を見上げて。'),
    wish:L('晴朗的夜空值得多看一會兒。','Keep watching a clear night sky.','晴れた夜空をしばらく眺めよう。'),
    noisy:L('沿線居民對喇叭聲很敏感。','Neighbours have sensitive ears.','沿線の住民は警笛の音に敏感。'),
    zero:L('停車誤差的最後一位也很重要。','Even the last decimal of your stop error matters.','停止誤差の最後の桁まで気を配ろう。'),
    hacker:L('試試看駕駛台的時鐘有多耐按。','How many taps can the cab clock take?','運転台の時計は何回タップできる？'),
    zeroOverride:L('零號列車的訊號異常時，別放棄控制權。','Stay in control when Train Zero loses its signal.','零号列車の信号に異常があっても、操作を諦めずに。')
  };
  function routes(a){
    const id=a.id;
    if(!owned(a)&&S.phase==='title'&&(id==='grad'||a.funny&&id!=='freeWash')){
      return `<button type="button" class="pin-link pin-start">${id==='grad'?lobbyLabel.tutorial:L('開始駕駛','Start driving','運転開始')} →</button>`;
    }
    if(secret(a))return '';
    if(['weekDuty','firstDuty'].includes(id))return `<a class="pin-link" href="${lobbyURL(LANG)}?duty=today">${L('每日勤務','Daily duty','本日の乗務')} →</a>`;
    const flag={allroutes:'done_',proall:'pro_',sall:'S_',sgold:'S_'}[id];
    const list=a.legs?.flat()||(flag||id==='tourall'?ROUTE_KEYS:[]);
    if(list.length){
      const tours=id==='tourall'?load('cabTours',{}):null;
      const done=a.at||(k=>tours?tours[k]:FLAGS[flag+k]);
      const links=keys=>keys.map(k=>`<a href="${lobbyURL(LANG,k)}" class="${done(k)?'done':''}"><span>${LINES[k][3]}</span>${done(k)?'✓':'→'}</a>`).join('');
      return `<div class="pin-legs">${id==='dualGold'?a.legs.map(keys=>`<b>${regionName(LINES[keys[0]][0])} ${keys.some(done)?'✓':''}</b>${links(keys)}`).join(''):links(list)}</div>`;
    }
    const key=routeFor[id]||(ROUTE_KEYS.includes(id)?id:'');
    if(!key||owned(a))return '';
    const options={fengtian:'extended=1',komagome:'extended=1',night:'weather=night',freeWash:'weather=rain',rain:'weather=rain',sunrise:'weather=dawn'}[id];
    return `<a class="pin-link" href="${lobbyURL(LANG,key)}${options?'?'+options:''}">${LINES[key][3]} →</a>`;
  }
  function show(a){
    if(document.getElementById('pinDetail'))return;
    const dlg=document.createElement('dialog'),earned=owned(a);
    dlg.id='pinDetail';dlg.setAttribute('aria-labelledby','pinName');
    const text=secret(a)?a.hint||clues[a.id]||L('留意沿線風景和偶發事件。','Look out for surprises along the line.','沿線の風景やイベントに注目。'):a.desc;
    const status=earned?[earnedLabel,date(a)].filter(Boolean).join(' · '):secret(a)?L('線索','Clue','ヒント'):L('解鎖條件','How to earn','獲得条件');
    dlg.innerHTML=`<div class="pin-portrait">
      <span>${label(a)}　/　${serial(a)}</span>
      <button type="button" aria-label="${L('關閉','Close','閉じる')}" autofocus>${SICON.close}</button>
      ${railBadge(a,earned,false)}
    </div><div class="pin-paper">
      <small>${status}</small>
      <h2 id="pinName">${title(a)}</h2><p>${text}</p>${progress(a)}
      ${a.funny&&!earned?`<p class="pin-mode">${L('請選「開始駕駛」，教學、練習和觀光不計。','Choose Start driving. Tutorials, practice and sightseeing don’t count.','「運転開始」を選択。入門・練習・観光は対象外です。')}</p>`:''}
      ${earned?`<button type="button" class="pin-share">${L('分享這枚勳章','Share this badge','この実績をシェア')}</button>`:'<button type="button" class="pin-track"></button>'}
      ${routes(a)}
    </div>`;
    dlg.querySelector('button').onclick=()=>dlg.close();
    dlg.querySelector('.pin-share')?.addEventListener('click',()=>{dlg.close();showRailShare('badge',null,a.id);});
    dlg.querySelector('.pin-start')?.addEventListener('click',()=>{
      dlg.close();
      document.getElementById('lobbyDialog').close();
      if(a.id==='grad')startTutorial();
      else startGame(false,{mode:'regular'});
    });
    const track=dlg.querySelector('.pin-track');
    if(track){
      const following=tracked()===a;
      track.textContent=following?L('取消追蹤','Stop tracking','追跡をやめる'):L('設為下一個目標','Track this badge','次の目標にする');
      track.onclick=()=>{
        save('cabBadgeGoal',following?'':a.id);
        dlg.close();
        document.querySelector('.logbook [data-page="1"]')?.dispatchEvent(new Event('goalchange'));
        const link=document.getElementById('albumShortcut');
        if(link)link.outerHTML=shortcut();
        const focus=document.querySelector('.pin-result .pin-focus');
        if(focus&&following)focus.remove();
      };
    }
    dlg.addEventListener('keydown',e=>e.stopPropagation());
    dlg.onclose=()=>dlg.remove();
    dlg.onclick=e=>{if(e.target===dlg)dlg.close();};
    document.body.append(dlg);dlg.showModal();
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest?.('[data-pin],[data-feature]');
    if(!el)return;
    const a=byId(el.dataset.pin||el.dataset.feature);
    if(a)show(a);
  });
  return {grid,mount,shortcut,result};
})();
