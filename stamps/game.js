(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stops = window.stampJourney;
  const lessons = window.railLessons;
  const lang = document.documentElement.lang.split('-')[0];
  const index = ['zh','en','ja'].indexOf(lang);
  const local = values => values[index];
  const t = (...values) => local(values);
  const short = s => lang==='en' ? s.en : s.name;
  const station = s => t(s.name+'站',s.en+' Station',s.name+'駅');
  const guidePath = s => (lang==='zh'?'':'/'+lang)+'/stamps/'+s.en.toLowerCase()+'/';
  const official = s => 'https://www.trc.com.tw/tra-tip-web/tip/tip00H/tipH41/viewStaInfo/'+s.id;
  const illustration = s => '/stamps/photos/'+s.id+'.webp';
  const pad = n => String(n).padStart(2,'0');
  const title = document.querySelector('h1').textContent;
  const icons = {
    star:'<path d="m12 2 3 6.5 7 1-5 5 .9 7-5.9-3.4-5.9 3.4.9-7-5-5 7-1Z" fill="currentColor"/>',
    stamp:'<path d="M5 15h14c-3.4-2-4.5-3.4-3.1-7a4.35 4.35 0 1 0-7.8 0C9.5 11.6 8.4 13 5 15Z"/><path d="M3 15h18v4H3zm2 7h14"/>',
    book:'<path fill="#d8553c" d="M4 20V5q0-3 3-3h12a1 1 0 0 1 1 1v15H6q-2 0-2 2Z"/><path d="M6 22a2 2 0 0 1 0-4h13v4Z" fill="#fff8de"/><path stroke="#ffdf86" d="M9 7h7m-6 4h5"/>',
    on:'<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 8.5q3 3.5 0 7M19 5q6 7 0 14"/>',
    off:'<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
    next:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    train:'<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M9 7h6m-7 8h.1m7.8 0h.1M8 18l-3 4m11-4 3 4"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    check:'<path d="m4 12 5 5L20 6"/>'
  };
  const icon = k => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
  function label(el,text) {
    el.title=text;
    el.setAttribute('aria-label',text);
  }
  const key='rail-stamps-v1';
  const saved = () => {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  };
  const state = saved();
  const book = {};
  const learned = {};
  function merge(data) {
    for (const s of stops) {
      const date = data?.book?.[s.id];
      if (typeof date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) book[s.id]=date;
      if (book[s.id] && data?.learned?.[s.id]===true) learned[s.id]=true;
    }
  }
  merge(state);
  const start=new URLSearchParams(location.search).get('start');
  const requested=stops.findIndex(s=>s.id===start);
  let current=requested>=0?requested:Math.max(0,stops.findIndex(s=>s.id===state.current));
  let muted=state.muted===true, busy=false, stored=true;
  const count=()=>Object.keys(book).length;
  function save() {
    try {
      merge(saved());
      localStorage.setItem(key,JSON.stringify({current:stops[current].id,muted,book,learned}));
      stored=true;
    } catch { stored=false; }
  }
  const memoryWarning = t('儲存空間無法使用，請下載集章冊留念。','Storage unavailable. Download your stamp book to keep it.','保存できません。スタンプ帳をダウンロードしてください。');

  // One-shot sound effects only. Start audio inside a user gesture.
  let audio;
  function effect(kind) {
    if (muted || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      if (audio.state==='suspended') audio.resume().catch(()=>{});
      const start=audio.currentTime;
      function tone(f,end,duration,volume,type='sine',delay=0) {
        const osc=audio.createOscillator(), gain=audio.createGain(), time=start+delay;
        osc.type=type;
        osc.frequency.setValueAtTime(f,time);
        osc.frequency.exponentialRampToValueAtTime(end,time+duration);
        gain.gain.setValueAtTime(.0001,time);
        gain.gain.linearRampToValueAtTime(volume,time+.009);
        gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
        osc.connect(gain).connect(audio.destination);
        osc.start(time); osc.stop(time+duration+.01);
      }
      if (kind==='ride') {
        for (const f of [590,750]) {
          tone(f*.89,f,.37,.073,'triangle');
          tone(f,f*1.03,.67,.08,'triangle',.22);
        }
      } else if (kind==='ink') {
        tone(200,38,.22,.54,'triangle');
        tone(1080,80,.084,.15,'square');
      } else if (kind==='miss') tone(320,130,.24,.13);
      else if (kind==='yes') tone(850,1330,.35,.12);
      else tone(600,440,.08,.08);
    } catch { /* The game also works when audio playback is unavailable. */ }
  }
  function speaker() {
    $('sound').innerHTML=icon(muted?'off':'on');
    label($('sound'),muted?t('開啟音效','Turn sound on','効果音をオン'):t('關閉音效','Turn sound off','効果音をオフ'));
  }

  const modal=$('modal'), content=$('content');
  const map=window.railMap(stops,short,ride);
  const challenge=t('挑戰蓋章','Stamp challenge','クイズに挑戦');
  const album=t('集章冊','Stamp book','スタンプ帳');
  const bonus=t('進階挑戰','Bonus challenge','応用クイズ');
  const stationGuide=t('車站導覽','Station guide','駅ガイド');
  const bento=t('鐵路便當','Bento','駅弁');
  const stars=()=>Object.keys(learned).length+' / '+stops.length;
  const done=t('已集章','Stamped','収集済み');
  const guide=t('玩法說明','How to play','遊び方');
  const openBook=t('查看集章冊','View stamp book','スタンプ帳を見る');
  const nextLabel=i=>t('前往'+stops[i].name,'Ride to '+short(stops[i]),short(stops[i])+'へ');
  function nextStop() {
    for (let n=1;n<stops.length;n++) {
      const i=(current+n)%stops.length;
      if (!book[stops[i].id]) return i;
    }
    return -1;
  }
  function photoCredit(container,s,full=false) {
    const meta = window.railPhotos[s.id];
    function link(title,url) {
      const a=document.createElement('a');
      a.href=url;
      a.textContent=title;
      a.target='_blank';
      a.rel='noopener noreferrer';
      return a;
    }
    const original=link((full?meta.title+' · ':'')+meta.author,meta.source);
    original.title=meta.title;
    container.className='photoCredit';
    container.replaceChildren(meta.year?meta.year+' · © ':'© ',original,' · ',link(meta.license,meta.licenseUrl),
      full?t(' · 已縮放為 WebP，縮圖依版面裁切',' · Resized to WebP, cropped in previews',' · WebP に縮小、プレビューは一部切り抜き'):'');
  }

  function render() {
    const s=stops[current], date=book[s.id], target=nextStop();
    $('count').textContent=count()+' / '+stops.length;
    $('number').textContent=pad(current+1);
    $('station').textContent=station(s);
    $('roman').textContent=(lang==='en'?s.name+'站':s.en)+' · '+local(s.line);
    $('status').innerHTML=date?icon('check')+done:icon('stamp')+t('未集章','Unstamped','未収集');
    $('status').classList.toggle('done',!!date);
    $('feature').textContent=local(s.title);
    $('story').textContent=local(s.story);
    $('more').href=guidePath(s);
    $('more').textContent=stationGuide;
    $('food').href=guidePath(s)+'#bento';
    $('food').textContent=bento;
    $('board').href=(lang==='zh'?'':'/'+lang)+'/live/tra/'+s.en.toLowerCase()+'/';
    $('board').innerHTML=icon('train')+t('車站時刻','Departures','時刻表');
    $('postcard').src=illustration(s);
    $('postcard').style.objectPosition='50% '+(window.railPhotos[s.id].focus||50)+'%';
    photoCredit($('credit'),s);
    $('postcard').alt=local(lessons[s.id].alt);
    label($('enlarge'),t('放大站景','Enlarge photo','駅の風景を拡大')+' · '+station(s));
    $('print').innerHTML=date?window.stationSeal(current):'';
    $('challenge').innerHTML=icon('stamp')+(date?t('再挑戰','Replay','もう一度'):challenge);
    $('challenge').classList.toggle('replay',!!date);
    $('next').hidden=!date;
    $('next').innerHTML=(target===-1?album:nextLabel(target))+icon('next');
    $('ticket').classList.toggle('finished',!!date);
    map.show(current,book,done);
  }

  function show(type,html) {
    modal.className='paper '+type;
    modal.querySelector('footer').hidden=type!=='help';
    content.innerHTML=html;
    if (!modal.open) modal.showModal();
    modal.scrollTop=0;
    const heading=$('dialogTitle');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
  }

  async function ride(i) {
    if (busy) return;
    if (modal.open) modal.close();
    if (i===current) {
      if (book[stops[i].id]) viewStamp();
      else quiz();
      return;
    }
    busy=true;
    effect('ride');
    $('game').classList.add('moving');
    for (const id of ['challenge','next','album','help','enlarge']) $(id).disabled=true;
    const trip=map.route(current,i);
    const next=stops[i];
    const preload = new Image();
    preload.src=illustration(next);
    $('message').textContent=short(stops[current])+' → '+short(next)+'  ·  '+trip.km.toFixed(1)+' km';
    if ($('atlas').getBoundingClientRect().top < -20) $('atlas').scrollIntoView({block:'start'});
    await map.travel(trip);
    current=i;
    if (start && location.protocol!=='file:') {
      const url=new URL(location.href);
      url.searchParams.delete('start');
      history.replaceState(null,'',url);
    }
    busy=false;
    $('stationInfo').scrollTop=0;
    save();
    render();
    $('message').textContent=t('抵達','Arrived at ','到着 ')+station(next);
    $('game').classList.remove('moving');
    for (const id of ['challenge','next','album','help','enlarge']) $(id).disabled=false;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('stationInfo').animate([{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:300});
    }
    effect('yes');
  }
  function onward() {
    const next=nextStop();
    if (next<0) openAlbum();
    else ride(next);
  }
  function quiz() { ask(current); }

  function ask(number,back) {
    const s=stops[number], order=[0,1,2], lesson=lessons[s.id];
    const choices=back?lesson.options:s.choices;
    for(let i=2;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    effect();
    show(back?'quiz bonusQuiz':'quiz',`
      <img class="questionPhoto" style="object-position:50% ${window.railPhotos[s.id].focus||50}%" src="${illustration(s)}" alt="${local(lesson.alt)}">
      <div id="quizCredit"></div>
      <p class="eyebrow">${station(s)} · ${back?bonus:t('在地小考','Local quiz','ご当地クイズ')}</p>
      <h2 id="dialogTitle">${local(back?lesson.task:s.question)}</h2>
      <div class="answers">${order.map((n,i)=>'<button><b>'+('ABC'[i])+'</b>'+local(choices[n])+'</button>').join('')}</div>
      <p id="hint" role="status"></p>`);
    photoCredit($('quizCredit'),s);
    content.querySelectorAll('.answers button').forEach((el,i)=>{
      el.onclick=()=>{
        if (order[i]===0) {
          effect('yes');
          if (back) solved(number,back);
          else stampPad();
          return;
        }
        effect('miss');
        el.disabled=true;
        $('hint').textContent=t('提示　','Hint · ','ヒント　')+local(back?lesson.tip:lesson.hint);
        content.querySelector('.answers button:not(:disabled)').focus({preventScroll:true});
        $('hint').scrollIntoView({block:'nearest'});
      };
    });
  }

  function solved(i,back) {
    const s=stops[i], lesson=lessons[s.id];
    learned[s.id]=true;
    save();
    const all=Object.keys(learned).length===stops.length;
    show('solved',`<p class="eyebrow">${station(s)} · ${bonus}</p>
      <div class="award">${icon('star')} ${stars()}</div>
      <h2 id="dialogTitle">${all?t('16 站全答對了！','All 16 solved!','全16駅クリア！'):t('答對了！','Correct!','正解！')}</h2>
      <p class="explain"><strong>${local(lesson.options[0])}</strong>${local(lesson.reason)}</p>
      <a class="reference" href="${lesson.source}" target="_blank" rel="noopener noreferrer">${t('官方延伸閱讀','Official source','公式資料')}</a>
      <div class="row"><button id="returnStamp" class="secondary">${t('回看站章','My stamp','スタンプへ')}</button>
        <button class="primary" id="returnBook">${album}${icon('next')}</button></div>`);
    $('returnStamp').onclick=back;
    $('returnBook').onclick=openAlbum;
  }

  function stampPad() {
    show('pad',`<p class="eyebrow">${station(stops[current])} · ${t('答對了！','Correct!','正解！')}</p>
      <h2 id="dialogTitle">${t('換你蓋章了！','Make your mark!','スタンプを押そう！')}</h2>
      <p class="explain">${local(lessons[stops[current].id].why)}</p>
      <button id="press">
        <span class="rubber" aria-hidden="true"><img src="/stamps/press.svg" alt=""></span>
        <span class="primary">${icon('stamp')}${t('用力蓋下去！','Press to stamp!','ポンと押す！')}</span>
      </button>`);
    $('press').onclick=()=>{
      $('press').disabled=true;
      $('press').classList.add('stamping');
      const s=stops[current], now=new Date();
      const first=!book[s.id];
      book[s.id] ||= [now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('-');
      save();
      render();
      const press=$('press');
      const strike=()=>{
        if (!modal.open || $('press')!==press) return;
        effect('ink');
        viewStamp(first);
      };
      setTimeout(strike,matchMedia('(prefers-reduced-motion: reduce)').matches?0:190);
    };
  }
  function viewStamp(fresh=false) {
    const s=stops[current], next=nextStop(), complete=next<0;
    const heading=complete?t('環島集章完成！','All 16 collected!','全駅制覇！'):
      fresh?t('收集到新章！','New stamp collected!','スタンプ獲得！'):station(s);
    receipt(current,heading,(fresh || complete?station(s)+' · ':'')+count()+' / '+stops.length,
      `${complete?'':'<button class="secondary" id="see">'+album+'</button>'}
       <button class="primary" id="continue">${complete?openBook:nextLabel(next)}${icon('next')}</button>`);
    if (fresh || complete) {
      const burst=document.createElement('div');
      burst.className='confetti';
      for (let i=0;i<28;i++) {
        const chip=document.createElement('i');
        chip.style.cssText='--angle:'+i*360/28+'deg;--radius:'+(100+Math.random()*138)+'px';
        burst.append(chip);
      }
      content.append(burst);
    }
    if ($('see')) $('see').onclick=openAlbum;
    $('continue').onclick=onward;
  }

  // These were the locations for the 2022 event. Do not present them as current.
  function stampHistory(s) {
    const location = ({
      1000:t('服務中心','visitor center','サービスセンター'),
      5120:t('行李房','baggage office','手荷物窓口'),
    })[s.id] || (['2260','6050','6070','7190','7290','7350'].includes(s.id)?
      t('售票窗口','ticket window','きっぷ売り場'):t('服務台','information desk','案内所'));
    const story=t(
      `臺鐵 2022 年「幸福美好 111」活動時，${station(s)}的紀念章就放在${location}。現在想蓋實體章，請先向車站確認。`,
      `During Taiwan Railway’s 2022 stamp rally, the stamp at ${station(s)} was at the ${location}. Ask station staff about availability today.`,
      `2022年の台鉄スタンプラリーでは、${station(s)}のスタンプは${location}にありました。現在の設置状況は駅でご確認ください。`);
    return `<details><summary>${t('這站的實體章曾放在哪裡？','Where was the physical stamp?','当時の駅スタンプはどこに？')}</summary>
      <p>${story} <a href="https://www.railway.gov.tw/tra-tip-web/tip/file/e58b6c12-3d4f-4807-870b-ceba80b82082" target="_blank" rel="noopener noreferrer">${t('臺鐵紀錄','Official list','台鉄の記録')} PDF</a></p></details>`;
  }

  async function download(button,note,generate) {
    button.disabled=true;
    try { await generate(); }
    catch { note.textContent=t('下載失敗，請再試一次。','Download failed. Please try again.','保存できませんでした。もう一度お試しください。'); }
    finally { button.disabled=false; }
  }

  function receipt(i,heading,subhead,actions,back) {
    const s=stops[i], date=book[s.id];
    show('result',`<p class="eyebrow">${subhead}</p>
      <h2 id="dialogTitle">${heading}</h2>
      <div class="imprint">${window.stationSeal(i)}</div>
      <p class="date">${date}</p>
      <div class="observe">
        <strong>${t('到站找一找','On your visit','駅で探そう')}</strong>
        <p>${local(lessons[s.id].look)}</p>
        <button id="bonus" class="${learned[s.id]?'earned':''}">${icon('star')}${learned[s.id]?t('進階再挑戰','Retry bonus','応用に再挑戦'):bonus}${icon('next')}</button>
      </div>
      <button id="post" class="post">${icon('download')}${t('下載這站的明信片','Save station postcard','絵はがきを保存')}</button>
      <p role="status" id="note">${stored?'':memoryWarning}</p>
      <div class="row">${actions}</div>
      <div class="resourceLinks">
        <a href="${guidePath(s)}" target="_blank" rel="noopener">${stationGuide}</a>
        <a href="${guidePath(s)}#bento" target="_blank" rel="noopener">${bento}</a>
        <a href="${official(s)}" target="_blank" rel="noopener noreferrer">${t('臺鐵官網','Taiwan Railway','台鉄公式')}</a>
      </div>
      ${stampHistory(s)}`);
    $('bonus').onclick=()=>ask(i,back||(()=>viewStamp()));
    $('post').onclick=e=>download(e.currentTarget,$('note'),()=>window.saveStationCard(s,i,date,lang,title));
  }

  function openAlbum() {
    effect();
    const cells=stops.map((s,i)=>{
      const seal=book[s.id]?window.stationSeal(i):'<span class="empty">'+pad(i+1)+'</span>';
      return '<button class="cell">'+seal+'<span>'+short(s)+'</span>'+(learned[s.id]?icon('star'):'')+'</button>';
    });
    show('book',`<p class="eyebrow" id="progress">${icon('star')} ${bonus}　${stars()}</p>
      <h2 id="dialogTitle">${album} <small>${count()} / ${stops.length}</small></h2>
      <div id="collection">${cells.join('')}</div>
      <p role="status" id="note">${stored?t('點已收集的章可放大，點空格搭車前往。','Select a stamp to enlarge it or an empty space to ride there.','スタンプはタップで拡大。空欄を押すとその駅へ出発します。'):memoryWarning}</p>
      <button class="primary" id="save" ${count()?'':'disabled'}>${icon('download')}${t('下載集章冊','Save stamp book','スタンプ帳を保存')}</button>`);
    content.querySelectorAll('.cell').forEach((el,i)=>{
      label(el,station(stops[i])+(book[stops[i].id]?' · '+done:'')+(learned[stops[i].id]?' · '+bonus+' ✓':''));
      el.onclick=()=>{
        if (!book[stops[i].id]) return ride(i);
        function revisit() {
          receipt(i,station(stops[i]),album,
            `<button class="secondary" id="back">${album}</button>
            <button class="primary" id="revisit">${i===current?t('再挑戰','Replay','もう一度'):nextLabel(i)}${icon('next')}</button>`,revisit);
          $('back').onclick=openAlbum;
          $('revisit').onclick=()=>i===current?quiz():ride(i);
        }
        revisit();
      };
    });
    $('save').onclick=e=>download(e.currentTarget,$('note'),()=>window.saveStampBook(stops,book,lang,title,learned));
  }

  function instructions() {
    effect();
    show('help',`<img class="master" src="/stamps/train.svg" alt="">
      <h2 id="dialogTitle">${guide}</h2>
      <ol>
        <li>${t('點地圖上的站名搭車，或從臺北出發。沿西部海線、南迴和東部幹線，收集 16 枚章。','Start at Taipei or select any station on the map. Collect 16 stamps along the west coast, South Link and eastern routes.','台北から出発するか、地図の駅名をタップ。海岸線、南廻線、東部幹線をめぐり、16個のスタンプを集めよう。')}</li>
        <li>${t('讀車站故事，按「挑戰蓋章」。答對問題後，按下印章，錯了也可以再試。','Read the story and start the stamp challenge. Answer the quiz, then press the stamp. You can retry as often as you like.','駅の物語を読んでクイズに挑戦。正解したらスタンプを押そう。何度でもやり直せます。')}</li>
        <li>${t('蓋好章後，玩進階挑戰就能拿星星。也可以從集章冊點選已蓋的章，再回來試試。','Try the bonus challenge after stamping to earn a star. Tap a collected stamp to come back later.','スタンプを押したら応用クイズで星を集めよう。スタンプ帳の印からも挑戦できます。')}</li>
        <li>${t('集章冊會存在這個瀏覽器，也能下載成圖片。想親自走訪，可以點開各站介紹和時刻。','Your stamps stay in this browser. Save the book as an image or open the links to plan a visit.','記録はこのブラウザに保存されます。画像を保存したり、紹介や時刻表で旅の計画を立てたりできます。')}</li>
      </ol>
      <p>${t('地圖為示意，站景為實拍。遊戲行程不代表直達班次。紀念章為遊戲原創，非官方站章。','The route uses a schematic map and real photographs. Trips may require transfers. The game stamps are original, unofficial designs.','地図は略図で、各駅の風景は実際の写真です。実際は乗り換えが必要な場合があります。スタンプはゲーム独自のものです。')}</p>
      <p class="sources">
        ${t('交通部','Ministry of Transportation and Communications, Taiwan','台湾交通部')}
        <a href="https://tdx.transportdata.tw/about/tdx" target="_blank" rel="noopener noreferrer">TDX</a>
        ${t('（2026）。臺鐵車站基本資料及路線站序、里程','(2026). Taiwan Railway stations, stop order and distances','（2026年）。台湾鉄道の駅情報、駅順と距離')}
        (Station / StationOfLine v3).
        ${t('資料依','Released under the','公開データは')}
        <a href="https://data.gov.tw/license" target="_blank" rel="noopener noreferrer">${t('政府資料開放授權條款第 1 版','Open Government Data License 1.0','政府資料開放授権条項 第1版')}</a>${t('公開，遵守條款即可利用。',' and available for use under its terms.','に従って利用できます。')}
      </p>`);
  }

  $('language').onchange=e=>{location.href=e.target.value;};
  $('close').onclick=()=>modal.close();
  modal.onclick=e=>{
    const r=modal.getBoundingClientRect();
    if (e.target===modal && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) modal.close();
  };
  label($('close'),t('關閉','Close','閉じる'));
  label($('help'),guide);
  $('help').onclick=instructions;
  $('sound').onclick=()=>{muted=!muted;speaker();save();effect();};
  $('albumName').textContent=album;
  label($('album'),album);
  $('album').insertAdjacentHTML('afterbegin',icon('book'));
  $('album').onclick=openAlbum;
  $('enlarge').onclick=()=>{
    const s=stops[current];
    show('landscape',`
      <p class="eyebrow">${pad(current+1)}　/　${stops.length}　 ·　 ${s.en.toUpperCase()}</p>
      <h2 id="dialogTitle">${station(s)}　${local(s.title)}</h2>
      <img src="${illustration(s)}" alt="${$('postcard').alt}">
      <div id="fullCredit"></div>
      <p>${local(s.story)}</p>`);
    photoCredit($('fullCredit'),s,true);
  };
  $('challenge').onclick=quiz;
  $('next').onclick=onward;
  window.addEventListener('storage',e=>{
    if (e.key===key) {merge(saved());if (!busy) render();}
  });
  speaker();
  if (requested>=0) save();
  render();
})();
