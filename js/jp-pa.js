/* Japanese PA practice. Readings are shared by ruby, speech and replay. */
(() => {
  if (NATIVE !== 'ja') return;
  const $=id=>document.getElementById(id);
  const kana = {
    '稲村ヶ崎':'いなむらがさき','七里ヶ浜':'しちりがはま','鎌倉高校前':'かまくらこうこうまえ','腰越':'こしごえ','江ノ島':'えのしま','藤沢':'ふじさわ',
    '新木場':'しんきば','葛西臨海公園':'かさいりんかいこうえん','舞浜':'まいはま','新浦安':'しんうらやす','市川塩浜':'いちかわしおはま','蘇我':'そが',
    '京急蒲田':'けいきゅうかまた','糀谷':'こうじや','大鳥居':'おおとりい','穴守稲荷':'あなもりいなり','天空橋':'てんくうばし',
    '羽田空港第3':'はねだくうこうだいさん','羽田空港第1・第2':'はねだくうこうだいいち・だいに',
    '東京':'とうきょう','品川':'しながわ','新大阪':'しんおおさか','北品川':'きたしながわ','新馬場':'しんばんば','青物横丁':'あおものよこちょう',
    '鮫洲':'さめず','立会川':'たちあいがわ','浦賀':'うらが','神田':'かんだ','秋葉原':'あきはばら','御徒町':'おかちまち','上野':'うえの',
    '鶯谷':'うぐいすだに','日暮里':'にっぽり','西日暮里':'にしにっぽり','田端':'たばた','駒込':'こまごめ','上野・池袋方面':'うえの・いけぶくろほうめん',
    '御茶ノ水':'おちゃのみず','四ツ谷':'よつや','新宿':'しんじゅく','高尾':'たかお'
  };
  const terms = {
    '次':'つぎ','終点':'しゅうてん','行き':'ゆき','普通':'ふつう','快速':'かいそく','内回り':'うちまわり',
    '各駅停車':'かくえきていしゃ','新幹線':'しんかんせん','最後部':'さいこうぶ','開き':'ひらき','閉':'し','乗務員交代':'じょうむいんこうたい',
    '快特':'かいとく','通過':'つうか','待':'ま','右側':'みぎがわ','左側':'ひだりがわ',
    '乗り換え':'のりかえ','湘南':'しょうなん','注意':'ちゅうい','通話':'つうわ','遠慮':'えんりょ'
  };
  const names = {...kana, ...terms};
  // Match longer names first (北品川 before 品川). These are static dictionary
  // entries, never URL or station data supplied by a player.
  const words = new RegExp('('+Object.keys(names).sort((a,b)=>b.length-a.length).join('|')+')','g');
  const titles = {
    welcome:L('行先','Destination','行先'), next:L('下一站','Next stop','次の駅'), approach:L('進站','Approach','到着前'),
    stop:L('停靠','Arrival','到着'), doors:L('關門','Doors','ドア'), transfer:L('轉乘','Transfer','乗換'),
    handover:L('交班無線電','Crew radio','乗務員無線'), manners:L('乘車禮儀','Etiquette','マナー')
  };
  function message(kind, st=STATIONS[S.next]){
    const n=nm(st), last=st===STATIONS.at(-1)&&!ROUTE.continues;
    const line=(ja,zh,en)=>({kind,ja,zh,en,spoken:ja.replace(words,w=>names[w]),station:kind==='welcome'?STATIONS[0]:st});
    switch(kind){
      case 'welcome':{
        const d=nm(ROUTE.dest||STATIONS.at(-1));
        if(ROUTE.key==='yamanote') return line('内回り、'+d.ja+'です。','內環，往'+d.zh+'。','Inner loop for '+d.en+'.');
        const service={
          keikyu:['普通、','普通車，','Local '], keiyo:['各駅停車、','各站停車，','Local '],
          chuo:['快速、','快速，','Rapid '], shinkansen:['新幹線、','新幹線，','Shinkansen ']
        }[ROUTE.key]||['','',''];
        return line(service[0]+d.ja+'行きです。',service[1]+'開往'+d.zh+'。',(service[2]||'Bound ')+'for '+d.en+'.');
      }
      case 'next':
        return line(last?'次は終点、'+n.ja+'です。':'次は、'+n.ja+'です。','下一站，'+(last?'終點站':'')+n.zh+'。',(last?'Last stop, ':'Next stop, ')+n.en+'.');
      case 'approach':
        return line(last?'まもなく終点、'+n.ja+'。':'まもなく、'+n.ja+'です。','即將抵達'+(last?'終點站':'')+n.zh+'。','Approaching '+n.en+(last?', the last stop.':'.'));
      case 'stop':{
        if(last) return line('終点、'+n.ja+'です。','終點站'+n.zh+'。',n.en+', the last stop.');
        if(st.overtake) return line(n.ja+'です。快特の通過を待ちます。',n.zh+'站，等候快特通過。',n.en+'. Waiting for a limited express to pass.');
        if(st.platformCars===3&&CARS()==='4')return line('腰越です。右側のドアが開きます。最後部のドアは開きません。','腰越站，右側開門。最後一輛車不開門。','Koshigoe. Doors open on the right, except in the last car.');
        const right=platformRight(st);
        return line(n.ja+'です。ドアは'+(right?'右側':'左側')+'です。',n.zh+'站，'+(right?'右':'左')+'側開門。',n.en+'. Doors on the '+(right?'right':'left')+'.');
      }
      case 'doors':return line('ドアが閉まります。ご注意ください。','車門即將關閉，請注意。','Doors closing. Please stand clear.');
      case 'manners':return line('通話はご遠慮ください。','請避免在車內通話。','Please refrain from making calls.');
      case 'handover':return line(n.ja+'で乗務員交代です。',n.zh+'站交班，列車繼續行駛。','Crew change at '+n.en+'. The train continues.');
      case 'transfer':
        if(n.ja==='江ノ島')return line('湘南モノレールはお乗り換えです。','本站可轉乘湘南單軌電車。','Change for the Shonan Monorail.');
        if(n.ja==='舞浜')return line('ディズニーリゾートラインはお乗り換えです。','本站可轉乘迪士尼度假區線。','Change for the Disney Resort Line.');
        return null;
    }
  }

  // No recordings or user progress are stored. Lessons follow the actual PA
  // events, so passing a station without stopping cannot create an arrival.
  const log=[];
  let enabled=subsOn&&(new URLSearchParams(location.search).get('pa')==='1'||load('cabJpLesson',false));
  const title=L('日文廣播學習','Japanese PA practice','車内放送を学ぶ');
  const guide='<a href="'+LANG_PATH[LANG]+'japan/guide/#announcements" target="_blank" rel="noopener">'+L('列車種別與廣播用語','Service types & phrases','列車種別と放送用語')+'</a>';
  const strip=$('tripStrip'), bar=document.createElement('div');
  bar.className='jp-pa';
  strip.before(bar);
  bar.append(strip);
  bar.insertAdjacentHTML('beforeend','<button class="pa-switch" type="button" aria-label="'+title+'" title="'+title+'">'+L('日文字幕','JP subs','ふりがな')+'</button><div class="pa-line" role="status" aria-live="polite" aria-atomic="true"></div>');
  const toggle=bar.querySelector('button.pa-switch'), display=bar.querySelector('.pa-line');
  function paint(target,m){
    target.replaceChildren();
    if(!m){
      target.textContent=L('廣播開始後會顯示假名和翻譯。暫停可重聽。','Read along with the next announcement. Pause to replay.','次の放送からふりがなと英訳を表示。一時停止で再生できます。');
      return;
    }
    const jp=document.createElement('span'),translation=document.createElement('span');
    jp.lang='ja';
    for(const token of m.ja.split(words)){
      if(!Object.hasOwn(names,token)){jp.append(token);continue;}
      const ruby=document.createElement('ruby'),rt=document.createElement('rt');
      rt.textContent=names[token]; ruby.append(token,rt); jp.append(ruby);
    }
    translation.lang=LANG==='zh'?'zh-Hant':'en';
    translation.textContent=LANG==='zh'?m.zh:m.en;
    target.classList.toggle('long',m.ja.length>=18);
    target.append(jp,translation);
  }
  function sync(){
    bar.classList.toggle('learning',!!enabled);
    toggle.setAttribute('aria-pressed',String(!!enabled));
    if(enabled) paint(display,log.at(-1));
    else display.replaceChildren();
    document.querySelectorAll('.jp-lesson').forEach(el=>el.checked=enabled);
  }
  function change(on){
    if(on&&!subsOn){
      setSubs(true);
      if($('subsTog'))$('subsTog').checked=true;
    }
    enabled=on;
    save('cabJpLesson',on);
    if(on)annEl.hidden=true;
    sync();
  }
  toggle.onclick=()=>change(!enabled);
  function capture(m){
    if(!m.kind||!titles[m.kind]||S.express||S.tour)return false;
    log.push(m);
    if(log.length>64)log.shift();
    if(enabled&&subsOn){
      paint(display,m);
      return true;
    }
    return false;
  }
  const pick=()=>'<label class="toggle"><input type="checkbox" class="jp-lesson" '+(enabled?'checked':'')+'> '+title+'</label>';
  function bindSettings(area){
    area.querySelector('.jp-lesson').onchange=e=>change(e.target.checked);
  }
  function settingsHTML(){
    return '<div class="pickrow pa-settings"><span class="lab">'+L('日語','Japanese','日本語')+'</span><div>'+pick()+'<small>'+L('假名與中譯顯示在車窗下方。暫停時可重聽日文。','Furigana and English below the cab window. Pause to replay Japanese.','運転画面の下にふりがなと英訳を表示。一時停止で聞き直せます。')+'</small>'+guide+'</div></div>';
  }
  function context(m){
    if(m.kind==='handover')return L('「乗務員交代」是交班，列車會繼續行駛。','The next crew takes over. The train continues.','乗務員が交代し、列車は先へ進みます。');
    if(m.ja.includes('終点'))return L('「終点」是本班終點。「折り返し」指列車改往反方向，本段不含回程。','This service ends here. 折り返し means reversing direction for a return trip, outside this run.','終点はこの列車の最後の駅です。反対方向に戻る「折り返し」は運転区間に含みません。');
    return '';
  }
  function pause(card){
    if(S.express||S.tour)return;
    const panel=document.createElement('section');
    panel.className='pa-review';
    panel.innerHTML=pick()+'<div class="pa-line" aria-live="polite"></div><div class="pa-controls"></div><small></small>'+guide;
    card.append(panel);
    bindSettings(panel);
    const controls=panel.querySelector('.pa-controls'),preview=panel.querySelector('.pa-line');
    if(!log.length){paint(preview);return;}
    const select=document.createElement('select');
    select.setAttribute('aria-label',L('本班廣播紀錄','Announcements on this run','この運転の放送履歴'));
    for(let i=log.length-1;i>=0;i--){
      const m=log[i];
      const name=stName(m.station);
      select.add(new Option((i+1)+' · '+titles[m.kind]+' · '+(name.length>9&&m.station.no?m.station.no:name),i));
    }
    select.onchange=()=>{
      const m=log[select.value];
      paint(preview,m);
      panel.querySelector('small').textContent=context(m);
    };
    select.onchange();
    const replay=document.createElement('button');
    replay.type='button';
    replay.className='btn';
    replay.textContent=L('重聽日文','Replay in Japanese','聞き直す');
    const supported='speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
    const fail=()=>{replay.disabled=true;replay.textContent=L('無法播放語音','Speech unavailable','音声再生不可');};
    if(!supported)fail();
    else if(!voiceOn){
      replay.disabled=true;
      replay.textContent=L('語音已關閉','Voice off','音声オフ');
    }
    replay.onclick=()=>{
      if(!voiceOn||!S.paused)return;
      try{speechSynthesis.cancel();speak(log[select.value].spoken,'ja-JP');}catch{fail();}
    };
    controls.append(select,replay);
  }
  window.jpPA={message,capture,settingsHTML,bindSettings,pause,start(){log.length=0;sync();},subtitlesOff(){if(enabled)change(false);}};
})();
